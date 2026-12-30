import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { PCNode, getNodePorts, NODE_WIDTH, NODE_HEADER_HEIGHT, type PCNodeState, type PortDef } from "./PCNode";
import { Dashboard, type NetworkInfo } from "./Dashboard";
import { AddPCPopup } from "./AddPCPopup";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { useStore, getComponentById, type CalculationResult } from "./store";
import { calculateBuild } from "./api";
import { Maximize2, Keyboard } from "lucide-react";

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

// ── Find all connected groups (for rendering) ──
function findAllGroups(nodes: PCNodeState[], edges: EdgeState[]): string[][] {
  const visited = new Set<string>();
  const groups: string[][] = [];
  for (const node of nodes) {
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
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Drag state
  const draggingNodeRef = useRef<string | null>(null);
  const dragStartRef = useRef<{ mx: number; my: number; nx: number; ny: number }>({ mx: 0, my: 0, nx: 0, ny: 0 });

  // Group drag state
  const draggingGroupRef = useRef<{ nodes: { id: string; startX: number; startY: number }[] } | null>(null);

  // Pan state
  const panningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  // Edge drawing state
  const [drawingEdge, setDrawingEdge] = useState<{
    sourceNodeId: string;
    sourcePortId: string;
    sourceSide: "left" | "right";
    mouseX: number;
    mouseY: number;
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
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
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

  // ── Connected groups (for rendering group backgrounds) ──
  const connectedGroups = useMemo(() => findAllGroups(nodes, edges), [nodes, edges]);

  // ── Network info (for Dashboard) ──
  const networkInfo = useMemo((): NetworkInfo | null => {
    // Find router nodes with selected components
    const routerNodes = nodes.filter(
      (n) => n.category === "router" && nodeComponentMapRef.current[n.id]
    );
    if (routerNodes.length === 0) return null;

    // Find the best router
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

    // Count connected builds (case nodes connected to router via case-network -> router-devN)
    let connectedBuilds = 0;
    edges.forEach((edge) => {
      const srcNode = nodes.find((n) => n.id === edge.sourceNodeId);
      const tgtNode = nodes.find((n) => n.id === edge.targetNodeId);
      if (
        (srcNode?.category === "case" && tgtNode?.category === "router") ||
        (srcNode?.category === "router" && tgtNode?.category === "case")
      ) {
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
      const ids = Object.values(nodeComponentMapRef.current).filter(Boolean);
      if (ids.length === 0) {
        setCalcResult({
          total_price_usd: 0,
          total_wattage: 0,
          estimated_voltage: 120,
          performance: { gaming: 0, workstation: 0, daily: 0 },
          big_score: 0,
          compatibility_issues: [],
        });
        setEdges((prev) => {
          const updated = prev.map((e) => ({ ...e, compatible: null as boolean | null }));
          return updated;
        });
        return;
      }
      try {
        const res = await calculateBuild(ids);
        if (res.status === "ok") {
          setCalcResult(res.data);

          // Update edge compatibility
          setEdges((prev) => {
            const updated = prev.map((e) => {
              const srcCompId = nodeComponentMapRef.current[e.sourceNodeId];
              const tgtCompId = nodeComponentMapRef.current[e.targetNodeId];
              if (!srcCompId || !tgtCompId) return { ...e, compatible: null };

              const issues = res.data.compatibility_issues ?? [];
              const hasIssue = issues.some(
                (iss: any) =>
                  (iss.source_component === srcCompId && iss.target_component === tgtCompId) ||
                  (iss.source_component === tgtCompId && iss.target_component === srcCompId)
              );
              return { ...e, compatible: !hasIssue };
            });
            return updated;
          });
        }
      } catch (err) {
        console.log("Calculation error:", err);
      }
    }, 500);
  }, []);

  // ── Component select handler ──
  const handleComponentSelect = useCallback(
    (nodeId: string, componentId: string) => {
      nodeComponentMapRef.current[nodeId] = componentId;
      setNodes((prev) =>
        prev.map((n) => (n.id === nodeId ? { ...n, selectedComponentId: componentId } : n))
      );
      triggerCalculation();
    },
    [triggerCalculation]
  );

  // ── Node deletion ──
  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== nodeId));
    setEdges((prev) => prev.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId));
    delete nodeComponentMapRef.current[nodeId];
    triggerCalculation();
  }, [triggerCalculation]);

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
    []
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

  // ── Add form factor build ──
  const handleAddFormFactor = useCallback(
    (formFactor: string) => {
      const cx = (-panOffset.x + window.innerWidth / 2) / zoom;
      const cy = (-panOffset.y + window.innerHeight / 2) / zoom;

      const moboId = addNode("motherboard", formFactor, { x: cx, y: cy });
      const cpuId = addNode("cpu", undefined, { x: cx - 340, y: cy - 100 });
      const ramId = addNode("ram", undefined, { x: cx - 340, y: cy + 40 });
      const storageId = addNode("storage", undefined, { x: cx - 340, y: cy + 180 });

      const newEdges: EdgeState[] = [
        { id: `e-${cpuId}-${moboId}`, sourceNodeId: cpuId, sourcePortId: "cpu-mobo", targetNodeId: moboId, targetPortId: "mobo-cpu", compatible: null },
        { id: `e-${ramId}-${moboId}`, sourceNodeId: ramId, sourcePortId: "ram-mobo", targetNodeId: moboId, targetPortId: "mobo-ram", compatible: null },
        { id: `e-${storageId}-${moboId}`, sourceNodeId: storageId, sourcePortId: "storage-mobo", targetNodeId: moboId, targetPortId: "mobo-storage", compatible: null },
      ];

      if (formFactor === "Micro PC") {
        // Micro PC includes case+PSU+cooler. Only add GPU (low profile, accessory)
        const gpuId = addNode("gpu", "low_profile", { x: cx - 340, y: cy + 320 });
        newEdges.push(
          { id: `e-${gpuId}-${moboId}`, sourceNodeId: gpuId, sourcePortId: "gpu-mobo", targetNodeId: moboId, targetPortId: "mobo-gpu", compatible: null },
        );
      } else {
        // Standard build: add GPU, Case, PSU, CPU Cooler
        const gpuId = addNode("gpu", undefined, { x: cx - 340, y: cy + 320 });
        const caseId = addNode("case", undefined, { x: cx + 340, y: cy - 70 });
        const psuId = addNode("psu", undefined, { x: cx + 340, y: cy + 130 });
        const coolerId = addNode("cpu_cooler", undefined, { x: cx - 640, y: cy - 100 });
        newEdges.push(
          { id: `e-${gpuId}-${moboId}`, sourceNodeId: gpuId, sourcePortId: "gpu-mobo", targetNodeId: moboId, targetPortId: "mobo-gpu", compatible: null },
          { id: `e-${moboId}-${caseId}`, sourceNodeId: moboId, sourcePortId: "mobo-case", targetNodeId: caseId, targetPortId: "case-mobo", compatible: null },
          { id: `e-${moboId}-${psuId}`, sourceNodeId: moboId, sourcePortId: "mobo-psu", targetNodeId: psuId, targetPortId: "psu-mobo", compatible: null },
          { id: `e-${coolerId}-${cpuId}`, sourceNodeId: coolerId, sourcePortId: "cooler-cpu", targetNodeId: cpuId, targetPortId: "cpu-cooler", compatible: null },
        );
      }

      setEdges((prev) => [...prev, ...newEdges]);
    },
    [addNode, panOffset, zoom]
  );

  // ── Load template ──
  const handleLoadTemplate = useCallback(
    (templateId: string) => {
      const template = templates.find((t) => t.id === templateId);
      if (!template) return;

      // Clear
      setNodes([]);
      setEdges([]);
      nodeComponentMapRef.current = {};

      const cx = (-panOffset.x + window.innerWidth / 2) / zoom;
      const cy = (-panOffset.y + window.innerHeight / 2) / zoom;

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
        keyboard: { x: cx + 340, y: cy + 320 },
        mouse: { x: cx + 640, y: cy + 320 },
        monitor: { x: cx - 640, y: cy + 160 },
      };

      const nodeIdMap: Record<string, string> = {};
      const newNodes: PCNodeState[] = [];

      Object.entries(template.components).forEach(([category, componentId]) => {
        const comp = components.find((c) => c.id === componentId);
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

      setNodes(newNodes);

      const edgeDefs = [
        { src: "cpu", srcP: "cpu-mobo", tgt: "motherboard", tgtP: "mobo-cpu" },
        { src: "ram", srcP: "ram-mobo", tgt: "motherboard", tgtP: "mobo-ram" },
        { src: "gpu", srcP: "gpu-mobo", tgt: "motherboard", tgtP: "mobo-gpu" },
        { src: "storage", srcP: "storage-mobo", tgt: "motherboard", tgtP: "mobo-storage" },
        { src: "motherboard", srcP: "mobo-case", tgt: "case", tgtP: "case-mobo" },
        { src: "motherboard", srcP: "mobo-psu", tgt: "psu", tgtP: "psu-mobo" },
        { src: "cpu_cooler", srcP: "cooler-cpu", tgt: "cpu", tgtP: "cpu-cooler" },
        { src: "case_fan", srcP: "fan-case", tgt: "case", tgtP: "case-fan-port" },
        { src: "monitor", srcP: "monitor-gpu", tgt: "gpu", tgtP: "gpu-monitor" },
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

      setEdges(newEdges);
      setTimeout(() => triggerCalculation(), 600);
    },
    [templates, components, addNode, panOffset, zoom, triggerCalculation]
  );

  // ── Node dragging (individual node only) ──
  const handleNodeDragStart = useCallback((nodeId: string, e: React.MouseEvent) => {
    draggingNodeRef.current = nodeId;
    const currentNodes = nodesRef.current;
    const node = currentNodes.find((n) => n.id === nodeId);
    if (node) {
      dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y };
      draggingGroupRef.current = null;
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
        // Create edge
        const newEdge: EdgeState = {
          id: `e-${drawingEdge.sourceNodeId}-${nodeId}-${Date.now()}`,
          sourceNodeId: drawingEdge.sourceNodeId,
          sourcePortId: drawingEdge.sourcePortId,
          targetNodeId: nodeId,
          targetPortId: portId,
          compatible: null,
        };
        setEdges((prev) => [...prev, newEdge]);
        triggerCalculation();
      }
      setDrawingEdge(null);
    },
    [drawingEdge, triggerCalculation]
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

      // Edge drawing
      if (drawingEdge) {
        const currentZoom = zoomRef.current;
        const currentPan = panOffsetRef.current;
        const canvasX = (e.clientX - currentPan.x) / currentZoom;
        const canvasY = (e.clientY - currentPan.y) / currentZoom;
        setDrawingEdge((prev) => prev ? { ...prev, mouseX: canvasX, mouseY: canvasY } : null);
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
    draggingNodeRef.current = null;
    draggingGroupRef.current = null;
    panningRef.current = false;
    if (drawingEdge) setDrawingEdge(null);
  }, [drawingEdge]);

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

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if user is typing in an input/select/dropdown
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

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
          break;
        case "-": // Zoom out
          e.preventDefault();
          setZoom((z) => Math.max(0.15, z * 0.85));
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
  }, [fitToView]);

  // ── Export ──
  const handleExport = useCallback(() => {
    const compIds = Object.values(nodeComponentMapRef.current).filter(Boolean);
    const selectedComps = compIds.map((id) => getComponentById(id)).filter(Boolean);

    let txt = "=== Nexus PC Build Export ===\n";
    txt += `Date: ${new Date().toLocaleString()}\n\n`;

    selectedComps.forEach((comp) => {
      if (!comp) return;
      txt += `[${comp.category.toUpperCase()}] ${comp.name}\n`;
      txt += `  Brand: ${comp.brand}\n`;
      txt += `  Price: $${comp.price_usd}\n\n`;
    });

    if (calcResult) {
      txt += `=== Summary ===\n`;
      txt += `Total Price: $${calcResult.total_price_usd}\n`;
      txt += `Est. Wattage: ${calcResult.total_wattage}W\n`;
      txt += `Est. Voltage: ${calcResult.estimated_voltage}V\n`;
      txt += `Big Score: ${calcResult.big_score}\n`;
      txt += `Gaming: ${calcResult.performance.gaming}%\n`;
      txt += `Workstation: ${calcResult.performance.workstation}%\n`;
      txt += `Daily Use: ${calcResult.performance.daily}%\n`;
      if (calcResult.compatibility_issues.length > 0) {
        txt += `\n=== Issues ===\n`;
        calcResult.compatibility_issues.forEach((iss) => {
          txt += `[${iss.severity}] ${iss.message}\n`;
        });
      }
    }

    const blob = new Blob([txt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexus-pc-build.txt";
    a.click();
    URL.revokeObjectURL(url);
  }, [calcResult]);

  // ── Render group backgrounds ──
  function renderGroupBackgrounds() {
    return connectedGroups.map((group, gi) => {
      const groupNodes = group.map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as PCNodeState[];
      if (groupNodes.length < 2) return null;

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      groupNodes.forEach((n) => {
        const hasComp = !!n.selectedComponentId;
        const nodeHeight = hasComp ? NODE_HEADER_HEIGHT + 200 : NODE_HEADER_HEIGHT + 100;
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + NODE_WIDTH);
        maxY = Math.max(maxY, n.y + nodeHeight);
      });

      const pad = 30;
      const colorIdx = gi % GROUP_COLORS.length;
      return (
        <div
          key={`group-${gi}`}
          className="absolute rounded-xl pointer-events-none"
          style={{
            left: minX - pad,
            top: minY - pad,
            width: maxX - minX + pad * 2,
            height: maxY - minY + pad * 2,
            background: GROUP_COLORS[colorIdx],
            border: `1px solid ${GROUP_BORDER_COLORS[colorIdx]}`,
            zIndex: 1,
          }}
        >
          <div
            className="absolute -top-4 left-3 text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded"
            style={{
              color: GROUP_BORDER_COLORS[colorIdx].replace("0.2", "0.7"),
              background: GROUP_COLORS[colorIdx],
            }}
          >
            Build {gi + 1}
          </div>
        </div>
      );
    });
  }

  // ── Render edges as SVG ──
  function renderEdges() {
    return edges.map((edge) => {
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
        <path
          key={edge.id}
          d={path}
          fill="none"
          stroke={stroke}
          strokeWidth={2}
          strokeDasharray={strokeDash}
          opacity={0.7}
        />
      );
    });
  }

  // ── Render drawing edge ──
  function renderDrawingEdge() {
    if (!drawingEdge) return null;
    const srcNode = nodes.find((n) => n.id === drawingEdge.sourceNodeId);
    if (!srcNode) return null;

    const srcPorts = getNodePorts(srcNode.category, srcNode.subType);
    const hasSrcComp = !!srcNode.selectedComponentId;
    const src = getPortPosition(srcNode, drawingEdge.sourcePortId, srcPorts, hasSrcComp);
    const tgt = { x: drawingEdge.mouseX, y: drawingEdge.mouseY };

    const dist = Math.abs(tgt.x - src.x) * 0.5;
    const srcDx = src.side === "right" ? dist : -dist;
    const path = `M ${src.x} ${src.y} C ${src.x + srcDx} ${src.y}, ${tgt.x - srcDx} ${tgt.y}, ${tgt.x} ${tgt.y}`;

    return (
      <path d={path} fill="none" stroke="#008080" strokeWidth={2} strokeDasharray="4 4" opacity={0.8} />
    );
  }

  return (
    <div
      ref={canvasRef}
      className="w-full h-screen bg-[#0a0a0f] relative overflow-hidden cursor-grab active:cursor-grabbing"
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
          className="absolute top-0 left-0 pointer-events-none overflow-visible"
          style={{ width: 1, height: 1 }}
        >
          {renderEdges()}
          {renderDrawingEdge()}
        </svg>

        {/* Nodes */}
        {nodes.map((node) => (
          <PCNode
            key={node.id}
            node={node}
            zoom={zoom}
            onComponentSelect={handleComponentSelect}
            onDelete={handleDeleteNode}
            onDragStart={handleNodeDragStart}
            onPortMouseDown={handlePortMouseDown}
            onPortMouseUp={handlePortMouseUp}
            portStates={portStates[node.id] || {}}
          />
        ))}
      </div>

      {/* Top-left controls */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 select-none">
        {/* Zoom indicator */}
        <div className="bg-gray-900/80 border border-gray-700 rounded px-3 py-1.5 text-[10px] text-gray-400">
          {Math.round(zoom * 100)}%
        </div>

        {/* Fit to view button */}
        <button
          onClick={fitToView}
          className="bg-gray-900/80 border border-gray-700 rounded px-2 py-1.5 text-gray-400 hover:text-teal-400 hover:border-teal-700 transition-colors"
          title="Fit to View (F)"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Shortcuts help toggle */}
        <button
          onClick={() => setShowShortcuts((s) => !s)}
          className="bg-gray-900/80 border border-gray-700 rounded px-2 py-1.5 text-gray-400 hover:text-teal-400 hover:border-teal-700 transition-colors"
          title="Keyboard Shortcuts (?)"
        >
          <Keyboard className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Shortcuts popup */}
      {showShortcuts && (
        <div className="absolute top-14 left-4 z-30 bg-[#1a1a2e]/95 border border-gray-700 rounded-lg shadow-2xl p-3 min-w-[200px] backdrop-blur-sm">
          <div className="text-[10px] font-bold text-teal-400 uppercase tracking-wider mb-2">Keyboard Shortcuts</div>
          <div className="space-y-1.5">
            {[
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
                <kbd className="bg-gray-800 border border-gray-600 rounded px-1.5 py-0.5 text-gray-300 font-mono text-[9px]">{key}</kbd>
                <span className="text-gray-500">{desc}</span>
              </div>
            ))}
          </div>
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
      />

      {/* Dashboard sidebar */}
      <Dashboard
        open={dashboardOpen}
        onToggle={() => setDashboardOpen((o) => !o)}
        calcResult={calcResult}
        onExport={handleExport}
        networkInfo={networkInfo}
      />
    </div>
  );
}