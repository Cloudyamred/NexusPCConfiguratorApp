import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { PCNode, getNodePorts, NODE_WIDTH, NODE_HEADER_HEIGHT, type PCNodeState, type PortDef, type ConnectedSpecs } from "./PCNode";
import { Dashboard, type NetworkInfo, type BuildResult } from "./Dashboard";
import { AddPCPopup } from "./AddPCPopup";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { useStore, getComponentById } from "./store";
import { calculateBuild, saveBuild, loadBuild, listBuilds, deleteBuild } from "./api";
import { exportBuildPdf } from "./exportPdf";
import { Maximize2, Keyboard, GripHorizontal, Wifi, ChevronDown, Plus, Undo2, Redo2, Save, FolderOpen, Trash2, X as XIcon } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { WelcomeBanner } from "./WelcomeBanner";
import { TutorialOverlay, TUTORIAL_STORAGE_KEY } from "./TutorialOverlay";
import { useSoundFx } from "./useSoundFx";
import { useHistory, type HistorySnapshot } from "./useHistory";

// ── Edge type ──
interface EdgeState {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  compatible: boolean | null;
}

// ── Port position calculation ──
function getPortPosition(
  node: PCNodeState,
  portId: string,
  ports: PortDef[],
  hasSelectedComponent: boolean
): { x: number; y: number; side: "left" | "right" } {
  const port = ports.find((p) => p.id === portId);
  const side = port?.side ?? "right";
  const sidePorts = ports.filter((p) => p.side === side);
  const idx = sidePorts.findIndex((p) => p.id === portId);
  const totalHeight = hasSelectedComponent ? 180 : 80;
  const spacing = totalHeight / (sidePorts.length + 1);
  const top = NODE_HEADER_HEIGHT + spacing * (idx + 1);

  return {
    x: node.x + (side === "left" ? 0 : NODE_WIDTH),
    y: node.y + top + 6,
    side,
  };
}

// ── Graph traversal: find all nodes connected to a given node ──
function findConnectedGroup(startNodeId: string, edges: EdgeState[]): Set<string> {
  const visited = new Set<string>();
  const queue = [startNodeId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const edge of edges) {
      // Skip group-network edges — router nodes should NOT be pulled into groups
      if (edge.sourcePortId === "group-network" || edge.targetPortId === "group-network") continue;
      if (edge.sourceNodeId === curr && !visited.has(edge.targetNodeId)) {
        queue.push(edge.targetNodeId);
      }
      if (edge.targetNodeId === curr && !visited.has(edge.sourceNodeId)) {
        queue.push(edge.sourceNodeId);
      }
    }
  }
  return visited;
}

// ── Port compatibility map: which port IDs can connect to which ──
const PORT_COMPAT: Record<string, string[]> = {
  // Motherboard ↔ components
  "mobo-cpu":     ["cpu-mobo"],
  "mobo-ram":     ["ram-mobo"],
  "mobo-gpu":     ["gpu-mobo"],
  "mobo-storage": ["storage-mobo"],
  "mobo-case":    ["case-mobo"],
  "mobo-psu":     ["psu-mobo"],
  // CPU
  "cpu-mobo":     ["mobo-cpu"],
  "cpu-cooler":   ["cooler-cpu"],
  // GPU
  "gpu-mobo":     ["mobo-gpu"],
  "gpu-monitor":  ["monitor-gpu"],
  // RAM / Storage / PSU
  "ram-mobo":     ["mobo-ram"],
  "storage-mobo": ["mobo-storage"],
  "psu-mobo":     ["mobo-psu"],
  // Case ↔ Motherboard
  "case-mobo":    ["mobo-case"],
  // Case accessory ports
  "case-fan-port": ["fan-case"],
  "case-rgb-port": ["rgb-case"],
  "case-acc1":    ["kb-case", "mouse-case"],
  "case-acc2":    ["kb-case", "mouse-case"],
  "case-acc3":    ["kb-case", "mouse-case"],
  // CPU Cooler
  "cooler-cpu":   ["cpu-cooler"],
  // Case Fan / RGB
  "fan-case":     ["case-fan-port"],
  "rgb-case":     ["case-rgb-port"],
  // Monitor
  "monitor-gpu":  ["gpu-monitor"],
  // Peripherals → Case accessory slots
  "kb-case":      ["case-acc1", "case-acc2", "case-acc3"],
  "mouse-case":   ["case-acc1", "case-acc2", "case-acc3"],
  // Router → any case accessory slot OR group network (for networking)
  "router-dev1":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  "router-dev2":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  "router-dev3":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  "router-dev4":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  // Group network port → Router device slots (reverse wiring)
  "group-network": ["router-dev1", "router-dev2", "router-dev3", "router-dev4"],
};

function arePortsCompatible(srcPortId: string, tgtPortId: string): boolean {
  const allowed = PORT_COMPAT[srcPortId];
  if (!allowed) return false;
  return allowed.includes(tgtPortId);
}

function isPortOccupied(portNodeId: string, portId: string, edges: EdgeState[]): boolean {
  return edges.some(
    (e) =>
      (e.sourceNodeId === portNodeId && e.sourcePortId === portId) ||
      (e.targetNodeId === portNodeId && e.targetPortId === portId)
  );
}

// ── Find all connected groups (for rendering) ──
function findAllGroups(nodes: PCNodeState[], edges: EdgeState[]): string[][] {
  const visited = new Set<string>();
  const groups: string[][] = [];
  // Exclude router nodes from ever forming part of a build group
  const buildNodes = nodes.filter((n) => n.category !== "router");
  for (const node of buildNodes) {
    if (visited.has(node.id)) continue;
    const group = findConnectedGroup(node.id, edges);
    group.forEach((id) => visited.add(id));
    if (group.size > 1) groups.push([...group]);
  }
  return groups;
}

let nodeIdCounter = 0;
function genId() {
  return `n${++nodeIdCounter}-${Date.now()}`;
}

// Group color palette (soft, transparent)
const GROUP_COLORS = [
  "rgba(0,128,128,0.06)",
  "rgba(99,102,241,0.06)",
  "rgba(245,158,11,0.06)",
  "rgba(236,72,153,0.06)",
  "rgba(34,197,94,0.06)",
  "rgba(168,85,247,0.06)",
];
const GROUP_BORDER_COLORS = [
  "rgba(0,128,128,0.2)",
  "rgba(99,102,241,0.2)",
  "rgba(245,158,11,0.2)",
  "rgba(236,72,153,0.2)",
  "rgba(34,197,94,0.2)",
  "rgba(168,85,247,0.2)",
];

export function SandboxPage() {
  // ── Canvas state ──
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.85);
  const [nodes, setNodes] = useState<PCNodeState[]>([]);
  const [edges, setEdges] = useState<EdgeState[]>([]);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [buildResults, setBuildResults] = useState<BuildResult[]>([]);
  const [showShortcuts, setShowShortcuts] = useState(false);

  // ── Build persistence (save/load) ──
  const [saveLoadOpen, setSaveLoadOpen] = useState(false);
  const [savedBuilds, setSavedBuilds] = useState<any[]>([]);
  const [saveName, setSaveName] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // ── Sound effects ──
  const { sfxDrop, sfxZoom, sfxConnect } = useSoundFx();

  // ── Undo / Redo ──
  const { pushState, undo, redo, canUndo, canRedo } = useHistory();

  /** Capture the current canvas state as a snapshot for the history stack */
  const getSnapshot = useCallback((): HistorySnapshot => ({
    nodes: nodesRef.current.map((n) => ({ ...n })),
    edges: edgesRef.current.map((e) => ({ ...e })),
    componentMap: { ...nodeComponentMapRef.current },
  }), []);

  /** Push current state onto history (call BEFORE mutations) */
  const pushUndo = useCallback(() => {
    pushState(getSnapshot());
  }, [pushState, getSnapshot]);

  // Welcome banner + tutorial state
  const [showWelcome, setShowWelcome] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);

  // Initialise / reset tutorial step whenever showTutorial toggles
  useEffect(() => {
    if (showTutorial) {
      setTutorialStep(0);
    } else {
      setTutorialStep(null);
    }
  }, [showTutorial]);

  // Group metadata: name + category per group (keyed by anchor node ID)
  const [groupMeta, setGroupMeta] = useState<Record<string, { name: string; category: string }>>({});

  // Track which group header name is being edited (anchor id or null)
  const [editingGroupName, setEditingGroupName] = useState<string | null>(null);

  // Spring physics: track which nodes are currently being dragged (disables spring on those nodes)
  const [draggingNodeIds, setDraggingNodeIds] = useState<Set<string>>(new Set());

  // Drag state
  const draggingNodeRef = useRef<string | null>(null);
  const dragStartRef = useRef<{ mx: number; my: number; nx: number; ny: number }>({ mx: 0, my: 0, nx: 0, ny: 0 });

  // Group drag state
  const draggingGroupRef = useRef<{ nodes: { id: string; startX: number; startY: number }[] } | null>(null);

  // Pan state
  const panningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  // Auto-pan: track cursor position for edge-of-screen auto-panning during drag
  const autoPanMouseRef = useRef({ x: 0, y: 0 });
  const autoPanRafRef = useRef<number | null>(null);

  // Edge drawing state
  const [drawingEdge, setDrawingEdge] = useState<{
    sourceNodeId: string;
    sourcePortId: string;
    sourceSide: "left" | "right";
    mouseX: number;
    mouseY: number;
  } | null>(null);

  // ── Magnetic snap target ──
  const SNAP_RADIUS = 45; // canvas px
  const [snapTarget, setSnapTarget] = useState<{
    nodeId: string;
    portId: string;
    x: number;
    y: number;
    side: "left" | "right";
  } | null>(null);

  // Component map
  const nodeComponentMapRef = useRef<Record<string, string>>({});
  const calcTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nodesRef = useRef<PCNodeState[]>([]);
  nodesRef.current = nodes;

  const edgesRef = useRef<EdgeState[]>([]);
  edgesRef.current = edges;

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panOffsetRef = useRef(panOffset);
  panOffsetRef.current = panOffset;

  const components = useStore((s) => s.components);
  const templates = useStore((s) => s.templates);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Stable ref for zoom sound (so wheel effect doesn't need re-registration)
  const sfxZoomRef = useRef(sfxZoom);
  sfxZoomRef.current = sfxZoom;

  // ── Wheel zoom with native event (non-passive) ──
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.92 : 1.08;
      const currentZoom = zoomRef.current;
      const newZoom = Math.min(2, Math.max(0.15, currentZoom * delta));
      const currentPan = panOffsetRef.current;

      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      setPanOffset({
        x: cx - ((cx - currentPan.x) * newZoom) / currentZoom,
        y: cy - ((cy - currentPan.y) * newZoom) / currentZoom,
      });
      setZoom(newZoom);
      sfxZoomRef.current(e.deltaY > 0 ? "out" : "in");
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ── Auto-pan when dragging near screen edges ──
  // Runs continuously via rAF. When a drag is active and cursor sits within
  // EDGE_ZONE of any viewport edge, it pans the canvas AND repositions the
  // dragged node/group so both move together — no extra mouse-move needed.
  useEffect(() => {
    const EDGE_ZONE = 80;
    const PAN_SPEED = 12;

    function autoPanTick() {
      const isDraggingNode = draggingNodeRef.current;
      const isDraggingGroup = draggingGroupRef.current;

      if (!isDraggingNode && !isDraggingGroup) {
        autoPanRafRef.current = requestAnimationFrame(autoPanTick);
        return;
      }

      const { x: mx, y: my } = autoPanMouseRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      let dx = 0;
      let dy = 0;

      if (mx < EDGE_ZONE) dx = PAN_SPEED * ((EDGE_ZONE - mx) / EDGE_ZONE);
      else if (mx > w - EDGE_ZONE) dx = -PAN_SPEED * ((mx - (w - EDGE_ZONE)) / EDGE_ZONE);
      if (my < EDGE_ZONE) dy = PAN_SPEED * ((EDGE_ZONE - my) / EDGE_ZONE);
      else if (my > h - EDGE_ZONE) dy = -PAN_SPEED * ((my - (h - EDGE_ZONE)) / EDGE_ZONE);

      if (dx !== 0 || dy !== 0) {
        // 1. Pan the viewport
        panOffsetRef.current = {
          x: panOffsetRef.current.x + dx,
          y: panOffsetRef.current.y + dy,
        };
        setPanOffset({ ...panOffsetRef.current });

        // 2. Shift drag anchor so the delta formula stays correct
        dragStartRef.current.mx -= dx;
        dragStartRef.current.my -= dy;

        // 3. Recompute node positions (same formula as handleCanvasMouseMove)
        const currentZoom = zoomRef.current;
        const moveDx = (mx - dragStartRef.current.mx) / currentZoom;
        const moveDy = (my - dragStartRef.current.my) / currentZoom;

        if (isDraggingGroup) {
          const groupNodes = isDraggingGroup.nodes;
          setNodes((prev) =>
            prev.map((n) => {
              const gn = groupNodes.find((g) => g.id === n.id);
              if (gn) return { ...n, x: gn.startX + moveDx, y: gn.startY + moveDy };
              return n;
            })
          );
        } else if (isDraggingNode) {
          const nodeId = isDraggingNode;
          setNodes((prev) =>
            prev.map((n) =>
              n.id === nodeId
                ? { ...n, x: dragStartRef.current.nx + moveDx, y: dragStartRef.current.ny + moveDy }
                : n
            )
          );
        }
      }

      autoPanRafRef.current = requestAnimationFrame(autoPanTick);
    }

    autoPanRafRef.current = requestAnimationFrame(autoPanTick);
    return () => {
      if (autoPanRafRef.current) cancelAnimationFrame(autoPanRafRef.current);
    };
  }, []);

  // ── Determine iGPU status for motherboard nodes ──
  const moboIgpuMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    nodes.forEach((node) => {
      if (node.category !== "motherboard") return;
      // Find CPU connected to this motherboard via edges
      const cpuEdge = edges.find(
        (e) =>
          (e.targetNodeId === node.id && e.targetPortId === "mobo-cpu") ||
          (e.sourceNodeId === node.id && e.sourcePortId === "mobo-cpu")
      );
      if (cpuEdge) {
        const cpuNodeId = cpuEdge.targetNodeId === node.id ? cpuEdge.sourceNodeId : cpuEdge.targetNodeId;
        const cpuCompId = nodeComponentMapRef.current[cpuNodeId];
        if (cpuCompId) {
          const cpuComp = components.find((c) => c.id === cpuCompId);
          if (cpuComp?.specs?.has_igpu === true) {
            map[node.id] = true;
          }
        }
      }
    });
    return map;
  }, [nodes, edges, components]);

  // ── Port states (derived synchronously from edges + nodes, no setState loop) ──
  // NOTE: Must be declared BEFORE allMoboGreen which depends on it.
  const portStates = useMemo(() => {
    const states: Record<string, Record<string, string>> = {};

    // Initialize all ports with defaults
    nodes.forEach((node) => {
      states[node.id] = {};
      const ports = getNodePorts(node.category, node.subType);
      ports.forEach((port) => {
        let portType = port.type;
        // iGPU override: if this is a motherboard with iGPU CPU, GPU port becomes accessory
        if (node.category === "motherboard" && port.id === "mobo-gpu" && moboIgpuMap[node.id]) {
          portType = "accessory";
        }
        states[node.id][port.id] = portType === "mandatory" ? "red" : "blue";
      });
    });

    // Apply edge-based states
    edges.forEach((edge) => {
      if (edge.compatible === true) {
        if (states[edge.sourceNodeId]) states[edge.sourceNodeId][edge.sourcePortId] = "green";
        if (states[edge.targetNodeId]) states[edge.targetNodeId][edge.targetPortId] = "green";
      } else if (edge.compatible === false) {
        const srcNode = nodes.find((n) => n.id === edge.sourceNodeId);
        const tgtNode = nodes.find((n) => n.id === edge.targetNodeId);
        if (srcNode) {
          const port = getNodePorts(srcNode.category, srcNode.subType).find((p) => p.id === edge.sourcePortId);
          if (states[edge.sourceNodeId]) {
            states[edge.sourceNodeId][edge.sourcePortId] = port?.type === "mandatory" ? "red-dash" : "blue-dash";
          }
        }
        if (tgtNode) {
          const port = getNodePorts(tgtNode.category, tgtNode.subType).find((p) => p.id === edge.targetPortId);
          if (states[edge.targetNodeId]) {
            states[edge.targetNodeId][edge.targetPortId] = port?.type === "mandatory" ? "red-dash" : "blue-dash";
          }
        }
      } else {
        // compatible === null: connected but awaiting calculation
        const srcNode = nodes.find((n) => n.id === edge.sourceNodeId);
        const tgtNode = nodes.find((n) => n.id === edge.targetNodeId);
        if (srcNode) {
          const port = getNodePorts(srcNode.category, srcNode.subType).find((p) => p.id === edge.sourcePortId);
          if (states[edge.sourceNodeId] && port?.type === "mandatory") {
            const hasComp = !!nodeComponentMapRef.current[edge.sourceNodeId] && !!nodeComponentMapRef.current[edge.targetNodeId];
            states[edge.sourceNodeId][edge.sourcePortId] = hasComp ? "green" : "red-pulse";
          }
        }
        if (tgtNode) {
          const port = getNodePorts(tgtNode.category, tgtNode.subType).find((p) => p.id === edge.targetPortId);
          if (states[edge.targetNodeId] && port?.type === "mandatory") {
            const hasComp = !!nodeComponentMapRef.current[edge.sourceNodeId] && !!nodeComponentMapRef.current[edge.targetNodeId];
            states[edge.targetNodeId][edge.targetPortId] = hasComp ? "green" : "red-pulse";
          }
        }
      }
    });

    return states;
  }, [edges, nodes, moboIgpuMap]);

  // ── Tutorial: is every mandatory motherboard port green? ──
  const allMoboGreen = useMemo(() => {
    const moboNode = nodes.find((n) => n.category === "motherboard");
    if (!moboNode) return false;
    const moboPS = portStates[moboNode.id] || {};
    const moboPorts = getNodePorts("motherboard", moboNode.subType);
    const mandatoryPorts = moboPorts.filter((p) => {
      // iGPU override: GPU port becomes optional
      if (p.id === "mobo-gpu" && moboIgpuMap[moboNode.id]) return false;
      return p.type === "mandatory";
    });
    return mandatoryPorts.length > 0 && mandatoryPorts.every((p) => moboPS[p.id] === "green");
  }, [nodes, portStates, moboIgpuMap]);

  // ── Tutorial: auto-advance step based on canvas events ──
  useEffect(() => {
    if (!showTutorial || tutorialStep === null || tutorialStep >= 5) return;

    const moboNode = nodes.find((n) => n.category === "motherboard");
    const nonRouterEdges = edges.filter(
      (e) => e.sourcePortId !== "group-network" && e.targetPortId !== "group-network"
    );

    let advance = false;
    switch (tutorialStep) {
      case 0: advance = !!moboNode; break;
      case 1: advance = !!moboNode?.selectedComponentId; break;
      case 2: advance = nonRouterEdges.length > 0; break;
      case 3: advance = allMoboGreen; break;
      case 4: advance = dashboardOpen; break;
    }

    if (advance) {
      const t = setTimeout(() => {
        setTutorialStep((s) => (s !== null ? s + 1 : null));
      }, 520);
      return () => clearTimeout(t);
    }
  }, [showTutorial, tutorialStep, nodes, edges, allMoboGreen, dashboardOpen]);

  // ── Tutorial: compute which nodes should get a halo and what kind ──
  const tutorialHaloMap = useMemo(() => {
    const map = new Map<string, { type: "card" | "ports"; portIds?: string[] }>();
    if (!showTutorial || tutorialStep === null) return map;

    const moboNode = nodes.find((n) => n.category === "motherboard");
    const routerNode = nodes.find((n) => n.category === "router");

    switch (tutorialStep) {
      case 1: // Halo the motherboard card so user knows to select a component
        if (moboNode) map.set(moboNode.id, { type: "card" });
        break;
      case 2: { // Halo port handles — mobo mandatory ports + any second node's ports
        if (moboNode) {
          const moboPorts = getNodePorts("motherboard", moboNode.subType)
            .filter((p) => p.type === "mandatory")
            .map((p) => p.id);
          map.set(moboNode.id, { type: "ports", portIds: moboPorts });
        }
        // Second non-mobo non-router node (first one the user added)
        const secondNode = nodes.find(
          (n) => n.category !== "motherboard" && n.category !== "router"
        );
        if (secondNode) {
          const ports = getNodePorts(secondNode.category, secondNode.subType).map((p) => p.id);
          map.set(secondNode.id, { type: "ports", portIds: ports });
        }
        break;
      }
      case 3: // Halo the router node card
        if (routerNode) map.set(routerNode.id, { type: "card" });
        break;
    }

    return map;
  }, [showTutorial, tutorialStep, nodes]);

  // ── Connected groups (for rendering group backgrounds) ──
  const connectedGroups = useMemo(() => findAllGroups(nodes, edges), [nodes, edges]);

  // ── Connected specs per node (for dropdown filtering) ──
  // For each node, look at edges to find connected nodes with selected components,
  // and gather their specs keyed by category.
  const nodeConnectedSpecs = useMemo(() => {
    const result: Record<string, ConnectedSpecs> = {};
    nodes.forEach((node) => {
      const specs: ConnectedSpecs = {};
      // Find all edges involving this node (skip group-network edges)
      edges.forEach((edge) => {
        if (edge.sourcePortId === "group-network" || edge.targetPortId === "group-network") return;
        let neighborId: string | null = null;
        if (edge.sourceNodeId === node.id) neighborId = edge.targetNodeId;
        else if (edge.targetNodeId === node.id) neighborId = edge.sourceNodeId;
        if (!neighborId) return;

        const neighborCompId = nodeComponentMapRef.current[neighborId];
        if (!neighborCompId) return;

        const neighborNode = nodes.find((n) => n.id === neighborId);
        if (!neighborNode) return;

        const neighborComp = components.find((c) => c.id === neighborCompId);
        if (!neighborComp) return;

        // Key by the neighbor's category. If multiple of same category, first wins.
        if (!specs[neighborNode.category]) {
          specs[neighborNode.category] = neighborComp.specs;
        }
      });
      if (Object.keys(specs).length > 0) {
        result[node.id] = specs;
      }
    });
    return result;
  }, [nodes, edges, components]);

  // ── Group anchor: find the stable "primary" node for each group (prefer motherboard, else smallest id) ──
  const groupAnchors = useMemo(() => {
    return connectedGroups.map((group) => {
      const mobo = group.find((id) => nodes.find((n) => n.id === id && n.category === "motherboard"));
      return mobo || group[0];
    });
  }, [connectedGroups, nodes]);

  // ── Group bounding boxes (shared by rendering + edges) ──
  const groupBounds = useMemo(() => {
    const PAD = 30;
    const HEADER_H = 42;
    return connectedGroups.map((group) => {
      const groupNodes = group.map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as PCNodeState[];
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      groupNodes.forEach((n) => {
        const hasComp = !!n.selectedComponentId;
        const nodeHeight = hasComp ? NODE_HEADER_HEIGHT + 200 : NODE_HEADER_HEIGHT + 100;
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + NODE_WIDTH);
        maxY = Math.max(maxY, n.y + nodeHeight);
      });
      return {
        left: minX - PAD,
        top: minY - PAD - HEADER_H,
        width: maxX - minX + PAD * 2,
        height: maxY - minY + PAD * 2 + HEADER_H,
        // Network port position (right side, vertically centered in the body area)
        netPortX: maxX + PAD,
        netPortY: minY + (maxY - minY) / 2,
      };
    });
  }, [connectedGroups, nodes]);

  // ── Network info (for Dashboard) ──
  const networkInfo = useMemo((): NetworkInfo | null => {
    const routerNodes = nodes.filter(
      (n) => n.category === "router" && nodeComponentMapRef.current[n.id]
    );
    if (routerNodes.length === 0) return null;

    let bestSpeed = 0;
    let bestName: string | null = null;
    routerNodes.forEach((rn) => {
      const compId = nodeComponentMapRef.current[rn.id];
      if (compId) {
        const comp = components.find((c) => c.id === compId);
        if (comp && comp.specs?.max_speed_mbps > bestSpeed) {
          bestSpeed = comp.specs.max_speed_mbps;
          bestName = comp.name;
        }
      }
    });

    // Count connected builds via group-network edges
    let connectedBuilds = 0;
    edges.forEach((edge) => {
      if (edge.targetPortId === "group-network" || edge.sourcePortId === "group-network") {
        connectedBuilds++;
      }
    });

    if (bestSpeed === 0) return null;
    return {
      maxSpeedMbps: bestSpeed,
      connectedBuilds: Math.max(connectedBuilds, 1),
      routerName: bestName,
    };
  }, [nodes, edges, components]);

  // ── Calculation ──
  const triggerCalculation = useCallback(() => {
    if (calcTimeoutRef.current) clearTimeout(calcTimeoutRef.current);
    calcTimeoutRef.current = setTimeout(async () => {
      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;
      const currentGroups = findAllGroups(currentNodes, currentEdges);

      // Also find ungrouped nodes with components (single nodes not in any group)
      const groupedNodeIds = new Set(currentGroups.flat());
      const ungroupedWithComps = currentNodes.filter(
        (n) => !groupedNodeIds.has(n.id) && nodeComponentMapRef.current[n.id] && n.category !== "router"
      );

      // Build list of groups to calculate
      const groupsToCalc: { nodeIds: string[]; anchor: string; name: string; category: string }[] = [];

      currentGroups.forEach((group) => {
        const anchor = group.find((id) => currentNodes.find((n) => n.id === id && n.category === "motherboard")) || group[0];
        const meta = groupMeta[anchor] || { name: `Build ${groupsToCalc.length + 1}`, category: "" };
        groupsToCalc.push({ nodeIds: group, anchor, name: meta.name, category: meta.category });
      });

      // Treat each ungrouped node as its own "build"
      ungroupedWithComps.forEach((n) => {
        groupsToCalc.push({
          nodeIds: [n.id],
          anchor: n.id,
          name: `${n.category.charAt(0).toUpperCase() + n.category.slice(1)} (solo)`,
          category: "",
        });
      });

      if (groupsToCalc.length === 0) {
        setBuildResults([]);
        setEdges((prev) => prev.map((e) => ({ ...e, compatible: null as boolean | null })));
        return;
      }

      try {
        // Calculate each group in parallel
        const allEdgeUpdates: Map<string, boolean | null> = new Map();
        const results: BuildResult[] = [];

        await Promise.all(
          groupsToCalc.map(async (group) => {
            const compIds = group.nodeIds
              .map((nid) => nodeComponentMapRef.current[nid])
              .filter(Boolean);

            if (compIds.length === 0) {
              results.push({
                groupId: group.anchor,
                name: group.name,
                category: group.category,
                result: {
                  total_price_usd: 0,
                  total_wattage: 0,
                  estimated_voltage: 120,
                  performance: { gaming: 0, workstation: 0, daily: 0 },
                  big_score: 0,
                  compatibility_issues: [],
                },
              });
              return;
            }

            const res = await calculateBuild(compIds);
            if (res.status === "ok") {
              results.push({
                groupId: group.anchor,
                name: group.name,
                category: group.category,
                result: res.data,
              });

              // Compute edge compatibility for this group's edges
              const groupNodeSet = new Set(group.nodeIds);
              currentEdges.forEach((e) => {
                if (groupNodeSet.has(e.sourceNodeId) && groupNodeSet.has(e.targetNodeId)) {
                  const srcCompId = nodeComponentMapRef.current[e.sourceNodeId];
                  const tgtCompId = nodeComponentMapRef.current[e.targetNodeId];
                  if (!srcCompId || !tgtCompId) {
                    allEdgeUpdates.set(e.id, null);
                    return;
                  }
                  const issues = res.data.compatibility_issues ?? [];
                  const hasIssue = issues.some(
                    (iss: any) =>
                      (iss.source_component === srcCompId && iss.target_component === tgtCompId) ||
                      (iss.source_component === tgtCompId && iss.target_component === srcCompId)
                  );
                  allEdgeUpdates.set(e.id, !hasIssue);
                }
              });
            }
          })
        );

        setBuildResults(results);

        // Apply all edge compatibility updates at once
        setEdges((prev) =>
          prev.map((e) => {
            if (allEdgeUpdates.has(e.id)) {
              return { ...e, compatible: allEdgeUpdates.get(e.id) ?? null };
            }
            return e;
          })
        );
      } catch (err) {
        console.log("Calculation error:", err);
      }
    }, 500);
  }, [groupMeta]);

  // ── Component select handler ──
  const handleComponentSelect = useCallback(
    (nodeId: string, componentId: string) => {
      pushUndo();
      nodeComponentMapRef.current[nodeId] = componentId;
      setNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, selectedComponentId: componentId } : n))
      );
      triggerCalculation();
    },
    [triggerCalculation, pushUndo]
  );

  // ── Node deletion ──
  const handleDeleteNode = useCallback((nodeId: string) => {
    pushUndo();
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId));
    delete nodeComponentMapRef.current[nodeId];
    triggerCalculation();
  }, [triggerCalculation, pushUndo]);

  // ── Disconnect a port (remove the edge connected to nodeId:portId) ──
  const handleDisconnectPort = useCallback((nodeId: string, portId: string) => {
    pushUndo();
    setEdges((prev) =>
      prev.filter((e) => {
        const matchSource = e.sourceNodeId === nodeId && e.sourcePortId === portId;
        const matchTarget = e.targetNodeId === nodeId && e.targetPortId === portId;
        return !matchSource && !matchTarget;
      })
    );
    triggerCalculation();
  }, [triggerCalculation, pushUndo]);

  // ── Delete an edge by ID (for clicking edges on SVG) ──
  const handleDeleteEdge = useCallback((edgeId: string) => {
    pushUndo();
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
    triggerCalculation();
  }, [triggerCalculation, pushUndo]);

  // ── Screen to canvas coords ──
  const screenToCanvas = useCallback(
    (sx: number, sy: number) => {
      return {
        x: (sx - panOffset.x) / zoom,
        y: (sy - panOffset.y) / zoom,
      };
    },
    [panOffset, zoom]
  );

  // ── Add node ──
  const addNode = useCallback(
    (category: string, subType?: string, canvasPos?: { x: number; y: number }, preselectedId?: string): string => {
      pushUndo();
      const id = genId();
      const pos = canvasPos || { x: 400 + Math.random() * 300, y: 200 + Math.random() * 200 };

      const newNode: PCNodeState = {
        id,
        category,
        subType,
        selectedComponentId: preselectedId,
        x: pos.x,
        y: pos.y,
      };

      if (preselectedId) {
        nodeComponentMapRef.current[id] = preselectedId;
      }

      setNodes((prev) => [...prev, newNode]);
      return id;
    },
    [pushUndo]
  );

  // ── Fit to view ──
  const fitToView = useCallback(() => {
    const currentNodes = nodesRef.current;
    if (currentNodes.length === 0) return;

    const el = canvasRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    // Calculate bounding box of all nodes
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    currentNodes.forEach((n) => {
      const hasComp = !!n.selectedComponentId;
      const nodeHeight = hasComp ? NODE_HEADER_HEIGHT + 180 + 20 : NODE_HEADER_HEIGHT + 80 + 20;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + NODE_WIDTH);
      maxY = Math.max(maxY, n.y + nodeHeight);
    });

    const padding = 80;
    const contentW = maxX - minX + padding * 2;
    const contentH = maxY - minY + padding * 2;

    const viewW = rect.width - (dashboardOpen ? 300 : 0);
    const viewH = rect.height;

    const newZoom = Math.min(1.5, Math.max(0.2, Math.min(viewW / contentW, viewH / contentH)));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setPanOffset({
      x: viewW / 2 - centerX * newZoom,
      y: viewH / 2 - centerY * newZoom,
    });
    setZoom(newZoom);
  }, [dashboardOpen]);

  // ── Add form factor build (drops a single motherboard node for the user to build from) ──
  const handleAddFormFactor = useCallback(
    (formFactor: string) => {
      const cx = (-panOffset.x + window.innerWidth / 2) / zoom;
      const cy = (-panOffset.y + window.innerHeight / 2) / zoom;
      addNode("motherboard", formFactor, { x: cx, y: cy });
    },
    [addNode, panOffset, zoom]
  );

  // ── Load template ──
  const handleLoadTemplate = useCallback(
    (templateId: string) => {
      pushUndo();
      if (!Array.isArray(templates)) {
        console.log("Templates not loaded yet or invalid format:", typeof templates, templates);
        return;
      }
      const template = templates.find((t) => t.id === templateId);
      if (!template) {
        console.log("Template not found:", templateId, "Available:", templates.map(t => t.id));
        return;
      }

      // Offset new template so it doesn't overlap existing nodes
      const currentNodes = nodesRef.current;
      let cx = (-panOffset.x + window.innerWidth / 2) / zoom;
      let cy = (-panOffset.y + window.innerHeight / 2) / zoom;

      if (currentNodes.length > 0) {
        // Find the rightmost edge of existing nodes and place the new template to the right
        let maxX = -Infinity;
        currentNodes.forEach((n) => { maxX = Math.max(maxX, n.x + NODE_WIDTH); });
        cx = maxX + 500;
      }

      // Determine if this is a Micro PC layout
      const isMicroPC = template.layout === "micro_pc";

      const positions: Record<string, { x: number; y: number }> = {
        motherboard: { x: cx, y: cy },
        cpu: { x: cx - 340, y: cy - 140 },
        ram: { x: cx - 340, y: cy + 10 },
        gpu: { x: cx - 340, y: cy + 160 },
        storage: { x: cx - 340, y: cy + 310 },
        case: { x: cx + 340, y: cy - 70 },
        psu: { x: cx + 340, y: cy + 130 },
        cpu_cooler: { x: cx - 640, y: cy - 140 },
        case_fan: { x: cx + 640, y: cy - 70 },
        keyboard: { x: cx + 640, y: cy + 130 },
        mouse: { x: cx + 640, y: cy + 270 },
        monitor: { x: cx - 640, y: cy + 160 },
      };

      const nodeIdMap: Record<string, string> = {};
      const newNodes: PCNodeState[] = [];

      Object.entries(template.components).forEach(([category, componentId]) => {
        const comp = components.find((c) => c.id === componentId);
        if (!comp) {
          console.log("Template component not found in catalog:", componentId, "for category:", category);
        }
        const pos = positions[category] || { x: cx + Math.random() * 200, y: cy + Math.random() * 200 };

        let subType: string | undefined;
        if (category === "motherboard") subType = comp?.specs?.form_factor;
        if (category === "gpu") subType = comp?.specs?.gpu_size_class;
        if (category === "cpu_cooler") subType = comp?.specs?.type;
        if (category === "psu") subType = comp?.specs?.form_factor;

        const nid = genId();
        nodeIdMap[category] = nid;
        nodeComponentMapRef.current[nid] = componentId;

        newNodes.push({
          id: nid,
          category,
          subType,
          selectedComponentId: componentId,
          x: pos.x,
          y: pos.y,
        });
      });

      setNodes((prev) => [...prev, ...newNodes]);

      // Build edge definitions based on what nodes exist in the template
      const edgeDefs = [
        { src: "cpu", srcP: "cpu-mobo", tgt: "motherboard", tgtP: "mobo-cpu" },
        { src: "ram", srcP: "ram-mobo", tgt: "motherboard", tgtP: "mobo-ram" },
        { src: "gpu", srcP: "gpu-mobo", tgt: "motherboard", tgtP: "mobo-gpu" },
        { src: "storage", srcP: "storage-mobo", tgt: "motherboard", tgtP: "mobo-storage" },
        // These only apply to non-Micro PC builds (standard builds with separate case/PSU/cooler)
        ...(!isMicroPC ? [
          { src: "motherboard", srcP: "mobo-case", tgt: "case", tgtP: "case-mobo" },
          { src: "motherboard", srcP: "mobo-psu", tgt: "psu", tgtP: "psu-mobo" },
          { src: "cpu_cooler", srcP: "cooler-cpu", tgt: "cpu", tgtP: "cpu-cooler" },
          { src: "case_fan", srcP: "fan-case", tgt: "case", tgtP: "case-fan-port" },
        ] : []),
        { src: "monitor", srcP: "monitor-gpu", tgt: "gpu", tgtP: "gpu-monitor" },
        // Accessories → Case (via USB accessory ports)
        { src: "keyboard", srcP: "kb-case", tgt: "case", tgtP: "case-acc1" },
        { src: "mouse", srcP: "mouse-case", tgt: "case", tgtP: "case-acc2" },
      ];

      const newEdges: EdgeState[] = [];
      edgeDefs.forEach(({ src, srcP, tgt, tgtP }) => {
        const srcId = nodeIdMap[src];
        const tgtId = nodeIdMap[tgt];
        if (srcId && tgtId) {
          newEdges.push({
            id: `e-${srcId}-${tgtId}`,
            sourceNodeId: srcId,
            sourcePortId: srcP,
            targetNodeId: tgtId,
            targetPortId: tgtP,
            compatible: null,
          });
        }
      });

      setEdges((prev) => [...prev, ...newEdges]);

      // Set group metadata with template name and matching category (merge, don't replace)
      const moboNodeId = nodeIdMap["motherboard"];
      if (moboNodeId) {
        const categoryName = template.name === "Gaming" ? "Gaming"
          : template.name === "Workstation" ? "Workstation"
          : template.name === "Daily Use" ? "Daily Use"
          : "";
        setGroupMeta((prev) => ({ ...prev, [moboNodeId]: { name: template.name, category: categoryName } }));
      }

      console.log(`Template "${templateId}" loaded: ${newNodes.length} nodes, ${newEdges.length} edges`);
      setTimeout(() => {
        triggerCalculation();
        fitToView();
      }, 600);
    },
    [templates, components, panOffset, zoom, triggerCalculation, fitToView, pushUndo]
  );

  // ── Node dragging (individual node only) ──
  const handleNodeDragStart = useCallback((nodeId: string, e: React.MouseEvent) => {
    draggingNodeRef.current = nodeId;
    const currentNodes = nodesRef.current;
    const node = currentNodes.find((n) => n.id === nodeId);
    if (node) {
      dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y };
      draggingGroupRef.current = null;
      setDraggingNodeIds((prev) => new Set([...prev, nodeId]));
    }
  }, []);

  // ── Port dragging (edge creation) ──
  const handlePortMouseDown = useCallback(
    (nodeId: string, portId: string, side: "left" | "right", e: React.MouseEvent) => {
      const canvasPos = screenToCanvas(e.clientX, e.clientY);
      setDrawingEdge({
        sourceNodeId: nodeId,
        sourcePortId: portId,
        sourceSide: side,
        mouseX: canvasPos.x,
        mouseY: canvasPos.y,
      });
    },
    [screenToCanvas]
  );

  const handlePortMouseUp = useCallback(
    (nodeId: string, portId: string, _side: "left" | "right") => {
      if (drawingEdge && drawingEdge.sourceNodeId !== nodeId) {
        const srcPortId = drawingEdge.sourcePortId;
        const tgtPortId = portId;

        // ── Validation 1: port compatibility (CPU→CPU, GPU→GPU, etc.) ──
        if (!arePortsCompatible(srcPortId, tgtPortId)) {
          console.log(`Connection rejected: ${srcPortId} → ${tgtPortId} (incompatible port types)`);
          setDrawingEdge(null);
          return;
        }

        // ── Validation 2: source port not already connected ──
        const currentEdges = edgesRef.current;
        if (isPortOccupied(drawingEdge.sourceNodeId, srcPortId, currentEdges)) {
          console.log(`Connection rejected: source port ${srcPortId} already connected`);
          setDrawingEdge(null);
          return;
        }

        // ── Validation 3: target port not already connected ──
        if (isPortOccupied(nodeId, tgtPortId, currentEdges)) {
          console.log(`Connection rejected: target port ${tgtPortId} already connected`);
          setDrawingEdge(null);
          return;
        }

        // ── Validation 4: no duplicate edge between same two nodes ──
        const duplicate = currentEdges.some(
          (e) =>
            (e.sourceNodeId === drawingEdge.sourceNodeId && e.targetNodeId === nodeId) ||
            (e.sourceNodeId === nodeId && e.targetNodeId === drawingEdge.sourceNodeId)
        );
        if (duplicate) {
          console.log(`Connection rejected: edge already exists between these nodes`);
          setDrawingEdge(null);
          return;
        }

        // All checks passed — create the edge
        pushUndo();
        const newEdge: EdgeState = {
          id: `e-${drawingEdge.sourceNodeId}-${nodeId}-${Date.now()}`,
          sourceNodeId: drawingEdge.sourceNodeId,
          sourcePortId: srcPortId,
          targetNodeId: nodeId,
          targetPortId: tgtPortId,
          compatible: null,
        };
        setEdges((prev) => [...prev, newEdge]);
        sfxConnect();
        triggerCalculation();
      }
      setDrawingEdge(null);
    },
    [drawingEdge, triggerCalculation, sfxConnect, pushUndo]
  );

  // ── Mouse handlers ──
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 2) return;
      if (contextMenu) { setContextMenu(null); return; }

      // Start panning
      panningRef.current = true;
      const currentPan = panOffsetRef.current;
      panStartRef.current = { x: e.clientX, y: e.clientY, ox: currentPan.x, oy: currentPan.y };
    },
    [contextMenu]
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      // Track cursor for auto-pan
      autoPanMouseRef.current = { x: e.clientX, y: e.clientY };

      // Group header dragging (moves all nodes in the group)
      if (draggingGroupRef.current) {
        const currentZoom = zoomRef.current;
        const dx = (e.clientX - dragStartRef.current.mx) / currentZoom;
        const dy = (e.clientY - dragStartRef.current.my) / currentZoom;
        const groupNodes = draggingGroupRef.current.nodes;

        setNodes((prev) =>
          prev.map((n) => {
            const gn = groupNodes.find((g) => g.id === n.id);
            if (gn) {
              return { ...n, x: gn.startX + dx, y: gn.startY + dy };
            }
            return n;
          })
        );
        return;
      }

      // Individual node dragging
      if (draggingNodeRef.current) {
        const currentZoom = zoomRef.current;
        const dx = (e.clientX - dragStartRef.current.mx) / currentZoom;
        const dy = (e.clientY - dragStartRef.current.my) / currentZoom;
        const nodeId = draggingNodeRef.current;

        setNodes((prev) =>
          prev.map((n) => {
            if (n.id === nodeId) {
              return { ...n, x: dragStartRef.current.nx + dx, y: dragStartRef.current.ny + dy };
            }
            return n;
          })
        );
        return;
      }

      // Edge drawing + magnetic snap
      if (drawingEdge) {
        const currentZoom = zoomRef.current;
        const currentPan = panOffsetRef.current;
        const canvasX = (e.clientX - currentPan.x) / currentZoom;
        const canvasY = (e.clientY - currentPan.y) / currentZoom;
        setDrawingEdge((prev) => prev ? { ...prev, mouseX: canvasX, mouseY: canvasY } : null);

        // Find closest compatible, unoccupied port within SNAP_RADIUS
        const currentNodes = nodesRef.current;
        const currentEdges = edgesRef.current;
        const srcPortId = drawingEdge.sourcePortId;
        const srcNodeId = drawingEdge.sourceNodeId;
        let best: typeof snapTarget = null;
        let bestDist = SNAP_RADIUS;

        for (const node of currentNodes) {
          if (node.id === srcNodeId) continue;
          // Skip if there's already an edge between these two nodes
          const alreadyConnected = currentEdges.some(
            (ed) =>
              (ed.sourceNodeId === srcNodeId && ed.targetNodeId === node.id) ||
              (ed.sourceNodeId === node.id && ed.targetNodeId === srcNodeId)
          );
          if (alreadyConnected) continue;

          const ports = getNodePorts(node.category, node.subType);
          for (const port of ports) {
            if (!arePortsCompatible(srcPortId, port.id)) continue;
            if (isPortOccupied(node.id, port.id, currentEdges)) continue;
            const pos = getPortPosition(node, port.id, ports, !!node.selectedComponentId);
            const dx = canvasX - pos.x;
            const dy = canvasY - pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < bestDist) {
              bestDist = dist;
              best = { nodeId: node.id, portId: port.id, x: pos.x, y: pos.y, side: pos.side };
            }
          }
        }
        setSnapTarget(best);
        return;
      }

      // Canvas panning
      if (panningRef.current) {
        const dx = e.clientX - panStartRef.current.x;
        const dy = e.clientY - panStartRef.current.y;
        setPanOffset({ x: panStartRef.current.ox + dx, y: panStartRef.current.oy + dy });
      }
    },
    [drawingEdge]
  );

  const handleCanvasMouseUp = useCallback(() => {
    // Play drop sound if a node/group was being dragged
    if (draggingNodeRef.current || draggingGroupRef.current) sfxDrop();
    draggingNodeRef.current = null;
    draggingGroupRef.current = null;
    panningRef.current = false;

    // If drawing an edge and snapped to a port → auto-connect
    if (drawingEdge && snapTarget) {
      handlePortMouseUp(snapTarget.nodeId, snapTarget.portId, snapTarget.side);
      setSnapTarget(null);
      return;
    }

    if (drawingEdge) setDrawingEdge(null);
    setSnapTarget(null);
    setDraggingNodeIds(new Set());
  }, [drawingEdge, sfxDrop, snapTarget, handlePortMouseUp]);

  // ── Context menu ──
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const handleContextAddNode = useCallback(
    (category: string, subType?: string) => {
      if (!contextMenu) return;
      const currentZoom = zoomRef.current;
      const currentPan = panOffsetRef.current;
      const pos = {
        x: (contextMenu.x - currentPan.x) / currentZoom,
        y: (contextMenu.y - currentPan.y) / currentZoom,
      };
      addNode(category, subType, pos);
    },
    [contextMenu, addNode]
  );

  // ── Restore snapshot (undo/redo) ──
  const restoreSnapshot = useCallback((snapshot: HistorySnapshot) => {
    setNodes(snapshot.nodes);
    setEdges(snapshot.edges);
    nodeComponentMapRef.current = { ...snapshot.componentMap };
    triggerCalculation();
  }, [triggerCalculation]);

  const handleUndo = useCallback(() => {
    const s = undo();
    if (s) restoreSnapshot(s);
  }, [undo, restoreSnapshot]);

  const handleRedo = useCallback(() => {
    const s = redo();
    if (s) restoreSnapshot(s);
  }, [redo, restoreSnapshot]);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if user is typing in an input/select/dropdown
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      // Undo: Ctrl+Z / Cmd+Z
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      // Redo: Ctrl+Shift+Z / Cmd+Shift+Z  OR  Ctrl+Y
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "z" && e.shiftKey || e.key.toLowerCase() === "y")) {
        e.preventDefault();
        handleRedo();
        return;
      }

      switch (e.key.toLowerCase()) {
        case "f": // Fit to view
          e.preventDefault();
          fitToView();
          break;
        case "d": // Toggle dashboard
          e.preventDefault();
          setDashboardOpen((o) => !o);
          break;
        case "escape": // Close menus
          setContextMenu(null);
          setShowShortcuts(false);
          break;
        case "=":
        case "+": // Zoom in
          e.preventDefault();
          setZoom((z) => Math.min(2, z * 1.15));
          sfxZoom("in");
          break;
        case "-": // Zoom out
          e.preventDefault();
          setZoom((z) => Math.max(0.15, z * 0.85));
          sfxZoom("out");
          break;
        case "0": // Reset zoom
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setZoom(1);
          }
          break;
        case "?": // Toggle shortcuts
          setShowShortcuts((s) => !s);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [fitToView, handleUndo, handleRedo]);

  // ── Export (PDF) ──
  const handleExport = useCallback(() => {
    // Mark tutorial complete when user hits save on step 5
    if (showTutorial && tutorialStep === 5) {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
      setShowTutorial(false);
    }

    exportBuildPdf({
      buildResults,
      nodeComponentMap: { ...nodeComponentMapRef.current },
      allComponents: components,
      networkInfo,
    });
  }, [buildResults, showTutorial, tutorialStep, components, networkInfo]);

  // ── Save build to server ──
  const handleSaveBuild = useCallback(async () => {
    setSaveLoading(true);
    setSaveMessage(null);
    try {
      const payload = {
        nodes: nodesRef.current,
        edges: edgesRef.current,
        componentMap: { ...nodeComponentMapRef.current },
        groupMeta,
        name: saveName.trim() || "Untitled Build",
      };
      const res = await saveBuild(payload);
      if (res.status === "ok") {
        setSaveMessage(`Saved! ID: ${res.data.id}`);
        setSaveName("");
        // Refresh list
        const listRes = await listBuilds();
        if (listRes.status === "ok") setSavedBuilds(listRes.data);
        // Also persist to localStorage as auto-save
        try { localStorage.setItem("nexus-pc-autosave", JSON.stringify(payload)); } catch {}
      } else {
        setSaveMessage(`Error: ${res.message}`);
        console.log("Save build error:", res.message);
      }
    } catch (err) {
      setSaveMessage("Save failed — check console.");
      console.log("Save build exception:", err);
    }
    setSaveLoading(false);
  }, [groupMeta, saveName]);

  // ── Load build from server ──
  const handleLoadBuild = useCallback(async (buildId: string) => {
    setSaveLoading(true);
    setSaveMessage(null);
    try {
      const res = await loadBuild(buildId);
      if (res.status === "ok") {
        const d = res.data;
        pushUndo();
        setNodes(d.nodes || []);
        setEdges(d.edges || []);
        nodeComponentMapRef.current = d.componentMap || {};
        setGroupMeta(d.groupMeta || {});
        setSaveLoadOpen(false);
        setSaveMessage(null);
        triggerCalculation();
        setTimeout(fitToView, 400);
      } else {
        setSaveMessage(`Load failed: ${res.message}`);
        console.log("Load build error:", res.message);
      }
    } catch (err) {
      setSaveMessage("Load failed — check console.");
      console.log("Load build exception:", err);
    }
    setSaveLoading(false);
  }, [pushUndo, triggerCalculation, fitToView]);

  // ── Delete build from server ──
  const handleDeleteBuild = useCallback(async (buildId: string) => {
    try {
      await deleteBuild(buildId);
      setSavedBuilds((prev) => prev.filter((b) => b.id !== buildId));
    } catch (err) {
      console.log("Delete build exception:", err);
    }
  }, []);

  // ── Fetch builds list when panel opens ──
  useEffect(() => {
    if (!saveLoadOpen) return;
    (async () => {
      try {
        const res = await listBuilds();
        if (res.status === "ok") setSavedBuilds(res.data);
      } catch (err) {
        console.log("List builds exception:", err);
      }
    })();
  }, [saveLoadOpen]);

  // ── Auto-save to localStorage every 30s ──
  useEffect(() => {
    const interval = setInterval(() => {
      if (nodesRef.current.length === 0) return;
      try {
        localStorage.setItem("nexus-pc-autosave", JSON.stringify({
          nodes: nodesRef.current,
          edges: edgesRef.current,
          componentMap: nodeComponentMapRef.current,
          groupMeta,
        }));
      } catch {}
    }, 30000);
    return () => clearInterval(interval);
  }, [groupMeta]);

  // ── Group header drag start ──
  const handleGroupDragStart = useCallback((groupNodeIds: string[], e: React.MouseEvent) => {
    e.stopPropagation();
    const currentNodes = nodesRef.current;
    const groupNodes = currentNodes
      .filter((n) => groupNodeIds.includes(n.id))
      .map((n) => ({ id: n.id, startX: n.x, startY: n.y }));
    draggingGroupRef.current = { nodes: groupNodes };
    draggingNodeRef.current = null;
    dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: 0, ny: 0 };
    setDraggingNodeIds(new Set(groupNodeIds));
  }, []);

  // ── Group network port mouseUp (for edge creation from router → group) ──
  const handleGroupNetworkPortMouseUp = useCallback(
    (anchorNodeId: string) => {
      if (drawingEdge && !drawingEdge.sourcePortId.startsWith("group-")) {
        // Validate source is a router device port
        if (!arePortsCompatible(drawingEdge.sourcePortId, "group-network")) {
          console.log(`Connection rejected: ${drawingEdge.sourcePortId} cannot connect to group-network`);
          setDrawingEdge(null);
          return;
        }
        // Validate source port not already connected
        const currentEdges = edgesRef.current;
        if (isPortOccupied(drawingEdge.sourceNodeId, drawingEdge.sourcePortId, currentEdges)) {
          console.log(`Connection rejected: source port ${drawingEdge.sourcePortId} already connected`);
          setDrawingEdge(null);
          return;
        }
        // Check duplicate edge between same two nodes
        const duplicate = currentEdges.some(
          (e) =>
            (e.sourceNodeId === drawingEdge.sourceNodeId && e.targetNodeId === anchorNodeId) ||
            (e.sourceNodeId === anchorNodeId && e.targetNodeId === drawingEdge.sourceNodeId)
        );
        if (duplicate) {
          console.log(`Connection rejected: edge already exists between router and this group`);
          setDrawingEdge(null);
          return;
        }

        pushUndo();
        const newEdge: EdgeState = {
          id: `e-${drawingEdge.sourceNodeId}-${anchorNodeId}-net-${Date.now()}`,
          sourceNodeId: drawingEdge.sourceNodeId,
          sourcePortId: drawingEdge.sourcePortId,
          targetNodeId: anchorNodeId,
          targetPortId: "group-network",
          compatible: null,
        };
        setEdges((prev) => [...prev, newEdge]);
        sfxConnect();
      }
      setDrawingEdge(null);
    },
    [drawingEdge, sfxConnect, pushUndo]
  );

  // ── Group network port mouseDown (for edge creation from group → router) ──
  const handleGroupNetworkPortMouseDown = useCallback(
    (anchorNodeId: string, portX: number, portY: number, e: React.MouseEvent) => {
      e.stopPropagation();
      setDrawingEdge({
        sourceNodeId: anchorNodeId,
        sourcePortId: "group-network",
        sourceSide: "right",
        mouseX: portX,
        mouseY: portY,
      });
    },
    []
  );

  // ── Render group backgrounds ──
  function renderGroupBackgrounds() {
    const CATEGORY_OPTIONS = ["Gaming", "Workstation", "Daily Use"];

    return connectedGroups.map((group, gi) => {
      const groupNodes = group.map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as PCNodeState[];
      if (groupNodes.length < 2) return null;

      const bounds = groupBounds[gi];
      if (!bounds) return null;
      const anchor = groupAnchors[gi];
      const meta = groupMeta[anchor] || { name: `Build ${gi + 1}`, category: "" };
      const colorIdx = gi % GROUP_COLORS.length;
      const borderColor = GROUP_BORDER_COLORS[colorIdx];
      const accentColor = borderColor.replace("0.2", "0.7");

      // Check if this group's network port has an edge connected
      const hasNetworkEdge = edges.some(
        (e) =>
          (e.targetNodeId === anchor && e.targetPortId === "group-network") ||
          (e.sourceNodeId === anchor && e.sourcePortId === "group-network")
      );

      return (
        <div
          key={`group-${anchor}`}
          className="absolute rounded-xl"
          style={{
            left: bounds.left,
            top: bounds.top,
            width: bounds.width,
            height: bounds.height,
            background: GROUP_COLORS[colorIdx],
            border: `1px solid ${borderColor}`,
            zIndex: 1,
            pointerEvents: "none",
          }}
        >
          {/* Interactive header bar */}
          <div
            className="flex items-center gap-2 px-3 h-[42px] rounded-t-xl select-none"
            style={{
              background: borderColor.replace("0.2", "0.1"),
              borderBottom: `1px solid ${borderColor}`,
              pointerEvents: "auto",
              cursor: "grab",
            }}
            onMouseDown={(e) => handleGroupDragStart(group, e)}
          >
            {/* Drag grip */}
            <GripHorizontal className="w-4 h-4 shrink-0" style={{ color: accentColor }} />

            {/* Build name — double-click to edit, otherwise acts as drag surface */}
            {editingGroupName === anchor ? (
              <input
                autoFocus
                className="bg-gray-900/50 border border-gray-600 rounded px-1.5 outline-none text-sm font-bold min-w-[60px] flex-1 truncate text-white"
                value={meta.name}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const words = e.target.value.split(/\s+/);
                  if (words.length > 10) return; // max 10 words
                  setGroupMeta((prev) => ({
                    ...prev,
                    [anchor]: { ...meta, name: e.target.value },
                  }));
                }}
                onBlur={() => setEditingGroupName(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setEditingGroupName(null);
                  e.stopPropagation();
                }}
                placeholder="Build name..."
              />
            ) : (
              <span
                className="text-sm font-bold flex-1 truncate cursor-grab"
                style={{ color: "#fff" }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingGroupName(anchor);
                }}
              >
                {meta.name || "Untitled Build"}
              </span>
            )}

            {/* Category badge */}
            <select
              className="bg-gray-900/30 text-[10px] border border-gray-600/40 rounded px-1 py-0.5 outline-none cursor-pointer"
              style={{ color: accentColor, opacity: meta.category ? 1 : 0.5 }}
              value={meta.category}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onChange={(e) => {
                const val = e.target.value;
                setGroupMeta((prev) => ({
                  ...prev,
                  [anchor]: { ...meta, category: val },
                }));
              }}
            >
              <option value="">Category</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Network port (right edge, vertically centered in body area) */}
          <div
            className="absolute"
            style={{
              right: -7,
              top: bounds.height / 2,
              pointerEvents: "auto",
              zIndex: 5,
            }}
          >
            <div
              className="w-3.5 h-3.5 rounded-full cursor-crosshair border-2 transition-all flex items-center justify-center"
              style={{
                borderColor: hasNetworkEdge ? "#22c55e" : "#3b82f6",
                background: hasNetworkEdge ? "#22c55e" : "#022d38",
                boxShadow: hasNetworkEdge ? "0 0 6px #22c55e88" : "none",
              }}
              onMouseDown={(e) => handleGroupNetworkPortMouseDown(anchor, bounds.netPortX, bounds.netPortY, e)}
              onMouseUp={(e) => { e.stopPropagation(); handleGroupNetworkPortMouseUp(anchor); }}
            >
              <Wifi className="w-2 h-2" style={{ color: hasNetworkEdge ? "#fff" : "#3b82f6" }} />
            </div>
            <span className="absolute left-5 top-0.5 text-[8px] text-gray-500 whitespace-nowrap pointer-events-none">
              Network
            </span>
          </div>
        </div>
      );
    });
  }

  // ── Render edges as SVG ──
  function renderEdges() {
    return edges.map((edge) => {
      // Handle group-network edges specially
      if (edge.targetPortId === "group-network" || edge.sourcePortId === "group-network") {
        const isSource = edge.sourcePortId === "group-network";
        const groupAnchorId = isSource ? edge.sourceNodeId : edge.targetNodeId;
        const otherNodeId = isSource ? edge.targetNodeId : edge.sourceNodeId;
        const otherPortId = isSource ? edge.targetPortId : edge.sourcePortId;

        const otherNode = nodes.find((n) => n.id === otherNodeId);
        if (!otherNode) return null;

        // Find the group index for the anchor
        const gIdx = groupAnchors.findIndex((a) => a === groupAnchorId);
        if (gIdx === -1 || !groupBounds[gIdx]) return null;
        const gb = groupBounds[gIdx];

        const otherPorts = getNodePorts(otherNode.category, otherNode.subType);
        const hasOtherComp = !!otherNode.selectedComponentId;
        const other = getPortPosition(otherNode, otherPortId, otherPorts, hasOtherComp);

        const gpx = gb.netPortX;
        const gpy = gb.netPortY;

        // Adaptive bezier: control points always extend TOWARD each other
        // to prevent loops when the router is on the "wrong" side
        const dx = other.x - gpx;
        const baseDist = Math.max(60, Math.abs(dx) * 0.45);

        let gpCtrlDx: number;
        let otherCtrlDx: number;
        if (dx >= 0) {
          // Router is to the RIGHT of group — normal S-curve
          gpCtrlDx = baseDist;      // group ctrl extends right
          otherCtrlDx = -baseDist;  // router ctrl extends left (toward group)
        } else {
          // Router is to the LEFT — flip both ctrl directions
          gpCtrlDx = -baseDist;     // group ctrl extends left (toward router)
          otherCtrlDx = baseDist;   // router ctrl extends right (toward group)
        }

        // Both directions use the same control offsets — just swap start/end
        const path = isSource
          ? `M ${gpx} ${gpy} C ${gpx + gpCtrlDx} ${gpy}, ${other.x + otherCtrlDx} ${other.y}, ${other.x} ${other.y}`
          : `M ${other.x} ${other.y} C ${other.x + otherCtrlDx} ${other.y}, ${gpx + gpCtrlDx} ${gpy}, ${gpx} ${gpy}`;

        return (
          <g key={edge.id} className="group/edge" style={{ cursor: "pointer" }}>
            <path d={path} fill="none" stroke="transparent" strokeWidth={14}
              onClick={(e) => { e.stopPropagation(); handleDeleteEdge(edge.id); }}
              style={{ cursor: "pointer" }}
            />
            <path d={path} fill="none" stroke="#3b82f6" strokeWidth={2} strokeDasharray="4 2" opacity={0.6} className="pointer-events-none" />
            <path d={path} fill="none" stroke="#ef4444" strokeWidth={3} opacity={0} className="pointer-events-none group-hover/edge:opacity-40 transition-opacity" />
          </g>
        );
      }

      const srcNode = nodes.find((n) => n.id === edge.sourceNodeId);
      const tgtNode = nodes.find((n) => n.id === edge.targetNodeId);
      if (!srcNode || !tgtNode) return null;

      const srcPorts = getNodePorts(srcNode.category, srcNode.subType);
      const tgtPorts = getNodePorts(tgtNode.category, tgtNode.subType);
      const hasSrcComp = !!srcNode.selectedComponentId;
      const hasTgtComp = !!tgtNode.selectedComponentId;

      const src = getPortPosition(srcNode, edge.sourcePortId, srcPorts, hasSrcComp);
      const tgt = getPortPosition(tgtNode, edge.targetPortId, tgtPorts, hasTgtComp);

      const dist = Math.abs(tgt.x - src.x) * 0.5;
      const srcDx = src.side === "right" ? dist : -dist;
      const tgtDx = tgt.side === "left" ? -dist : dist;
      const path = `M ${src.x} ${src.y} C ${src.x + srcDx} ${src.y}, ${tgt.x + tgtDx} ${tgt.y}, ${tgt.x} ${tgt.y}`;

      let stroke = "#4b5563";
      let strokeDash = "";
      if (edge.compatible === true) {
        stroke = "#22c55e";
      } else if (edge.compatible === false) {
        stroke = "#ef4444";
        strokeDash = "6 3";
      }

      return (
        <g key={edge.id} className="group/edge" style={{ cursor: "pointer" }}>
          {/* Invisible wider hit area for clicking */}
          <path
            d={path}
            fill="none"
            stroke="transparent"
            strokeWidth={14}
            onClick={(e) => { e.stopPropagation(); handleDeleteEdge(edge.id); }}
            style={{ cursor: "pointer" }}
          />
          {/* Visible edge */}
          <path
            d={path}
            fill="none"
            stroke={stroke}
            strokeWidth={2}
            strokeDasharray={strokeDash}
            opacity={0.7}
            className="pointer-events-none"
          />
          {/* Hover highlight */}
          <path
            d={path}
            fill="none"
            stroke="#ef4444"
            strokeWidth={3}
            opacity={0}
            className="pointer-events-none group-hover/edge:opacity-40 transition-opacity"
          />
        </g>
      );
    });
  }

  // ── Render drawing edge ──
  function renderDrawingEdge() {
    if (!drawingEdge) return null;

    // If dragging from a group network port
    if (drawingEdge.sourcePortId === "group-network") {
      const gIdx = groupAnchors.findIndex((a) => a === drawingEdge.sourceNodeId);
      if (gIdx === -1 || !groupBounds[gIdx]) return null;
      const gb = groupBounds[gIdx];
      const src = { x: gb.netPortX, y: gb.netPortY };
      const tgt = { x: drawingEdge.mouseX, y: drawingEdge.mouseY };
      const dx = tgt.x - src.x;
      const dist = Math.max(60, Math.abs(dx) * 0.45);
      const srcDx = dx >= 0 ? dist : -dist;
      const tgtDx = dx >= 0 ? -dist : dist;
      const path = `M ${src.x} ${src.y} C ${src.x + srcDx} ${src.y}, ${tgt.x + tgtDx} ${tgt.y}, ${tgt.x} ${tgt.y}`;
      return <path d={path} fill="none" stroke="#3b82f6" strokeWidth={2} strokeDasharray="4 4" opacity={0.8} />;
    }

    const srcNode = nodes.find((n) => n.id === drawingEdge.sourceNodeId);
    if (!srcNode) return null;

    const srcPorts = getNodePorts(srcNode.category, srcNode.subType);
    const hasSrcComp = !!srcNode.selectedComponentId;
    const src = getPortPosition(srcNode, drawingEdge.sourcePortId, srcPorts, hasSrcComp);

    // If snapped, use the snap target position; otherwise use mouse
    const isSnapped = !!snapTarget;
    const tgt = isSnapped
      ? { x: snapTarget!.x, y: snapTarget!.y }
      : { x: drawingEdge.mouseX, y: drawingEdge.mouseY };

    const dx = tgt.x - src.x;
    const dist = Math.max(40, Math.abs(dx) * 0.5);
    const srcDx = src.side === "right" ? dist : -dist;
    // Target ctrl extends opposite to source direction for a clean curve
    const tgtDx = -srcDx;
    const path = `M ${src.x} ${src.y} C ${src.x + srcDx} ${src.y}, ${tgt.x + tgtDx} ${tgt.y}, ${tgt.x} ${tgt.y}`;

    return (
      <>
        <path
          d={path}
          fill="none"
          stroke={isSnapped ? "#22c55e" : "#008080"}
          strokeWidth={isSnapped ? 2.5 : 2}
          strokeDasharray={isSnapped ? "" : "4 4"}
          opacity={isSnapped ? 0.95 : 0.8}
        />
        {/* Snap ring at target */}
        {isSnapped && (
          <>
            <circle
              cx={tgt.x} cy={tgt.y} r={10}
              fill="none" stroke="#22c55e" strokeWidth={2}
              opacity={0.6}
            >
              <animate attributeName="r" values="8;14;8" dur="1.2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.7;0.2;0.7" dur="1.2s" repeatCount="indefinite" />
            </circle>
            <circle cx={tgt.x} cy={tgt.y} r={5} fill="#22c55e" opacity={0.5} />
          </>
        )}
      </>
    );
  }

  return (
    <div
      ref={canvasRef}
      data-tutorial="canvas-area"
      className="w-full h-screen relative overflow-hidden cursor-grab active:cursor-grabbing"
      style={{ background: "var(--nx-canvas)" }}
      onMouseDown={handleCanvasMouseDown}
      onMouseMove={handleCanvasMouseMove}
      onMouseUp={handleCanvasMouseUp}
      onMouseLeave={handleCanvasMouseUp}
      onContextMenu={handleContextMenu}
    >
      {/* Grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,128,128,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,128,128,0.06) 1px, transparent 1px)",
          backgroundSize: `${40 * zoom}px ${40 * zoom}px`,
          backgroundPosition: `${panOffset.x}px ${panOffset.y}px`,
        }}
      />

      {/* Transformed canvas layer */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
          willChange: "transform",
        }}
      >
        {/* Group backgrounds */}
        {renderGroupBackgrounds()}

        {/* SVG edges */}
        <svg
          className="absolute top-0 left-0 overflow-visible"
          style={{ width: 1, height: 1, pointerEvents: "none" }}
        >
          <g style={{ pointerEvents: "auto" }}>
            {renderEdges()}
          </g>
          {renderDrawingEdge()}
        </svg>

        {/* Nodes */}
        <AnimatePresence>
          {nodes.map((node) => {
            const haloInfo = tutorialHaloMap.get(node.id);
            return (
              <PCNode
                key={node.id}
                node={node}
                zoom={zoom}
                isDragging={draggingNodeIds.has(node.id)}
                onComponentSelect={handleComponentSelect}
                onDelete={handleDeleteNode}
                onDragStart={handleNodeDragStart}
                onPortMouseDown={handlePortMouseDown}
                onPortMouseUp={handlePortMouseUp}
                onDisconnectPort={handleDisconnectPort}
                portStates={portStates[node.id] || {}}
                connectedSpecs={nodeConnectedSpecs[node.id]}
                snapGlowPortId={snapTarget?.nodeId === node.id ? snapTarget.portId : undefined}
                tutorialHalo={haloInfo?.type}
                tutorialHaloPortIds={haloInfo?.portIds}
              />
            );
          })}
        </AnimatePresence>
      </div>

      {/* Top-left controls — merged island */}
      <div
        className="absolute top-4 left-4 z-20 flex items-center select-none rounded-xl overflow-hidden"
        style={{
          background: "linear-gradient(180deg, #05404f, #022d38)",
          border: "1px solid var(--nx-border)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)",
        }}
      >
        {/* Zoom indicator (non-interactive) */}
        <div className="px-3 py-1.5 text-[10px] font-mono text-white">
          {Math.round(zoom * 100)}%
        </div>

        {/* Divider */}
        <div className="w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Fit to view button */}
        <button
          onClick={fitToView}
          className="px-2 py-1.5 transition-colors hover:bg-white/5"
          style={{ color: "var(--nx-text-muted)" }}
          title="Fit to View (F)"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Divider */}
        <div className="w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Undo */}
        <button
          onClick={handleUndo}
          disabled={!canUndo}
          className="px-2 py-1.5 transition-colors hover:bg-white/5 disabled:opacity-25 disabled:pointer-events-none"
          style={{ color: "var(--nx-text-muted)" }}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        {/* Redo */}
        <button
          onClick={handleRedo}
          disabled={!canRedo}
          className="px-2 py-1.5 transition-colors hover:bg-white/5 disabled:opacity-25 disabled:pointer-events-none"
          style={{ color: "var(--nx-text-muted)" }}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {/* Divider — desktop only */}
        <div className="hidden md:block w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Shortcuts help toggle — desktop only */}
        <button
          onClick={() => setShowShortcuts((s) => !s)}
          className="hidden md:block px-2 py-1.5 transition-colors hover:bg-white/5"
          style={{ color: "var(--nx-text-muted)" }}
          title="Keyboard Shortcuts (?)"
        >
          <Keyboard className="w-3.5 h-3.5" />
        </button>

        {/* Divider */}
        <div className="w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Save / Load builds */}
        <button
          onClick={() => setSaveLoadOpen((s) => !s)}
          className="px-2 py-1.5 transition-colors hover:bg-white/5"
          style={{ color: saveLoadOpen ? "#5eead4" : "var(--nx-text-muted)" }}
          title="Save / Load Builds"
        >
          <Save className="w-3.5 h-3.5" />
        </button>

        {/* Divider — desktop only (before + Add Component) */}
        <div className="hidden md:block w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* + Add Component button — opens context menu (same as right-click) */}
        <button
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setContextMenu({ x: rect.left, y: rect.bottom + 8 });
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold transition-colors hover:brightness-110"
          style={{ background: "rgba(0,128,128,0.2)", color: "#5eead4" }}
          title="Add Component"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Component</span>
        </button>
      </div>

      {/* Shortcuts popup */}
      {showShortcuts && (
        <div className="absolute top-14 left-4 z-30 rounded-xl p-3 min-w-[200px] backdrop-blur-sm" style={{ background: "linear-gradient(180deg, #05404f, #022d38)", border: "1px solid var(--nx-border)", boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)" }}>
          <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--nx-accent-bright)" }}>Keyboard Shortcuts</div>
          <div className="space-y-1.5">
            {[
              ["Ctrl+Z", "Undo"],
              ["Ctrl+Shift+Z", "Redo"],
              ["F", "Fit to View"],
              ["D", "Toggle Dashboard"],
              ["+ / -", "Zoom In / Out"],
              ["Ctrl+0", "Reset Zoom"],
              ["?", "Toggle Shortcuts"],
              ["Esc", "Close Menu"],
              ["Scroll", "Zoom at Cursor"],
              ["Drag", "Pan Canvas"],
            ].map(([key, desc]) => (
              <div key={key} className="flex justify-between gap-4 text-[10px]">
                <kbd className="rounded px-1.5 py-0.5 font-mono text-[9px]" style={{ background: "var(--nx-card-solid)", border: "1px solid var(--nx-border-subtle)", color: "var(--nx-text-secondary)" }}>{key}</kbd>
                <span style={{ color: "var(--nx-text-faint)" }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save / Load panel */}
      {saveLoadOpen && (
        <div
          className="absolute top-14 left-4 z-30 rounded-xl p-3 w-[280px] backdrop-blur-sm"
          style={{
            background: "linear-gradient(180deg, #05404f, #022d38)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--nx-accent-bright)" }}>
              Save / Load Builds
            </div>
            <button onClick={() => setSaveLoadOpen(false)} className="text-gray-500 hover:text-white transition-colors">
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Save section */}
          <div className="flex gap-1.5 mb-3">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") handleSaveBuild(); }}
              placeholder="Build name..."
              className="flex-1 px-2 py-1.5 rounded-lg text-xs outline-none"
              style={{
                background: "rgba(0,0,0,0.25)",
                border: "1px solid var(--nx-border)",
                color: "var(--nx-text-secondary)",
              }}
            />
            <button
              onClick={handleSaveBuild}
              disabled={saveLoading || nodes.length === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors hover:brightness-110 disabled:opacity-40"
              style={{ background: "rgba(0,128,128,0.3)", color: "#5eead4" }}
            >
              <Save className="w-3 h-3" />
              Save
            </button>
          </div>

          {/* Status message */}
          {saveMessage && (
            <div className="text-[10px] mb-2 px-1" style={{ color: saveMessage.startsWith("Error") || saveMessage.startsWith("Save failed") ? "#f87171" : "#5eead4" }}>
              {saveMessage}
            </div>
          )}

          {/* Saved builds list */}
          <div className="text-[9px] uppercase tracking-wider mb-1.5 flex items-center gap-1" style={{ color: "var(--nx-text-faint)" }}>
            <FolderOpen className="w-3 h-3" /> Saved Builds ({savedBuilds.length})
          </div>

          {savedBuilds.length === 0 ? (
            <div className="text-[10px] px-1 py-2" style={{ color: "var(--nx-text-faint)" }}>
              No saved builds yet.
            </div>
          ) : (
            <div className="max-h-[200px] overflow-y-auto space-y-1 pr-0.5" style={{ scrollbarWidth: "thin" }}>
              {savedBuilds.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors group hover:bg-white/5"
                  style={{ border: "1px solid var(--nx-border)" }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white font-medium truncate">{b.name}</div>
                    <div className="text-[9px]" style={{ color: "var(--nx-text-faint)" }}>
                      {b.nodeCount} nodes &middot; {new Date(b.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleLoadBuild(b.id)}
                    disabled={saveLoading}
                    className="shrink-0 px-2 py-1 rounded text-[9px] font-semibold transition-colors hover:brightness-110"
                    style={{ background: "rgba(0,128,128,0.25)", color: "#5eead4" }}
                    title="Load this build"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => handleDeleteBuild(b.id)}
                    className="shrink-0 p-1 rounded text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete this build"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Context menu */}
      {contextMenu && (
        <CanvasContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onAddNode={handleContextAddNode}
          onLoadTemplate={handleLoadTemplate}
        />
      )}

      {/* Bottom buttons */}
      <AddPCPopup
        onAddFormFactor={handleAddFormFactor}
        onLoadTemplate={handleLoadTemplate}
        tutorialHalo={showTutorial && tutorialStep === 0}
      />

      {/* Dashboard sidebar */}
      <Dashboard
        open={dashboardOpen}
        onToggle={() => setDashboardOpen((o) => !o)}
        buildResults={buildResults}
        onExport={handleExport}
        networkInfo={networkInfo}
        tutorialStep={showTutorial ? tutorialStep : null}
        onResetTutorial={() => {
          localStorage.removeItem(TUTORIAL_STORAGE_KEY);
          setDashboardOpen(false);
          setShowTutorial(true);
        }}
      />

      {/* Welcome banner — once per session */}
      {showWelcome && (
        <WelcomeBanner
          onDismiss={() => {
            setShowWelcome(false);
            // Always start tutorial after welcome banner
            setTimeout(() => setShowTutorial(true), 300);
          }}
        />
      )}

      {/* Tutorial halo system — minimal skip bar + CSS injection */}
      {showTutorial && tutorialStep !== null && (
        <TutorialOverlay
          step={tutorialStep}
          onSkip={() => {
            localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
            setShowTutorial(false);
          }}
        />
      )}
    </div>
  );
}