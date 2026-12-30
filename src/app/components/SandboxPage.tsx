import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { PCNode, getNodePorts, NODE_WIDTH, NODE_HEADER_HEIGHT, getNodeHeight, type PCNodeState, type ConnectedSpecs } from "./PCNode";
import { Dashboard, type NetworkInfo, type BuildResult } from "./Dashboard";
import { AddPCPopup } from "./AddPCPopup";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { useStore } from "./store";
import { calculateBuild, saveBuild, loadBuild, listBuilds, deleteBuild } from "./api";
import { exportBuildPdf } from "./exportPdf";
import { AnimatePresence } from "motion/react";
import { WelcomeBanner } from "./WelcomeBanner";
import { TutorialOverlay, TUTORIAL_STORAGE_KEY } from "./TutorialOverlay";
import { useSoundFx } from "./useSoundFx";
import { useHistory, type HistorySnapshot } from "./useHistory";
import { EdgeRenderer } from "./EdgeRenderer";
import { GroupRenderer, type GroupMeta } from "./GroupRenderer";
import { CanvasControls } from "./CanvasControls";
import { MiniMap } from "./MiniMap";
import {
  useCanvasGestures,
  arePortsCompatible,
  isPortOccupied,
  findAllGroups,
} from "./useCanvasGestures";
import type { EdgeState } from "./canvasTypes";
import { useAutoLayout } from "./useAutoLayout";

let nodeIdCounter = 0;
function genId() {
  return `n${++nodeIdCounter}-${Date.now()}`;
}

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

  // ── Multi-select ──
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const selectedIdsRef = useRef<Set<string>>(selectedIds);
  selectedIdsRef.current = selectedIds;

  // ── Mobile tap-to-connect ──
  const [pendingConnection, setPendingConnection] = useState<{ nodeId: string; portId: string; side: "left" | "right" } | null>(null);

  // ── Tidy layout animation state ──
  const [layoutAnimating, setLayoutAnimating] = useState(false);
  const [layoutOrderMap, setLayoutOrderMap] = useState<Record<string, number>>({});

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

  useEffect(() => {
    if (showTutorial) {
      setTutorialStep(0);
    } else {
      setTutorialStep(null);
    }
  }, [showTutorial]);

  // Group metadata
  const [groupMeta, setGroupMeta] = useState<Record<string, GroupMeta>>({});
  const [editingGroupName, setEditingGroupName] = useState<string | null>(null);

  // ── Calculation ──
  const triggerCalculation = useCallback(() => {
    if (calcTimeoutRef.current) clearTimeout(calcTimeoutRef.current);
    calcTimeoutRef.current = setTimeout(async () => {
      const currentNodes = nodesRef.current;
      const currentEdges = edgesRef.current;
      const currentGroups = findAllGroups(currentNodes, currentEdges);

      const groupedNodeIds = new Set(currentGroups.flat());
      const ungroupedWithComps = currentNodes.filter(
        (n) => !groupedNodeIds.has(n.id) && nodeComponentMapRef.current[n.id] && n.category !== "router"
      );

      const groupsToCalc: { nodeIds: string[]; anchor: string; name: string; category: string }[] = [];

      currentGroups.forEach((group) => {
        const anchor = group.find((id) => currentNodes.find((n) => n.id === id && n.category === "motherboard")) || group[0];
        const meta = groupMeta[anchor] || { name: `Build ${groupsToCalc.length + 1}`, category: "" };
        groupsToCalc.push({ nodeIds: group, anchor, name: meta.name, category: meta.category });
      });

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

  // ── Disconnect a port ──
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

  // ── Delete an edge by ID ──
  const handleDeleteEdge = useCallback((edgeId: string) => {
    pushUndo();
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
    triggerCalculation();
  }, [triggerCalculation, pushUndo]);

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

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    currentNodes.forEach((n) => {
      const hasComp = !!n.selectedComponentId;
      const nodeHeight = getNodeHeight(n.category, hasComp);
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

  // ── Tidy auto-layout (BFS tree from motherboard anchors) ──
  const handleTidyRaw = useAutoLayout(nodesRef, edgesRef, setNodes, pushUndo);
  const layoutAnimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleTidy = useCallback(() => {
    const orderMap = handleTidyRaw();
    setLayoutOrderMap(orderMap);
    setLayoutAnimating(true);
    // Clear animation flag after the longest stagger has settled
    if (layoutAnimTimerRef.current) clearTimeout(layoutAnimTimerRef.current);
    const maxDelay = Object.keys(orderMap).length * 40 + 600; // 40ms per node + spring settle
    layoutAnimTimerRef.current = setTimeout(() => {
      setLayoutAnimating(false);
      setLayoutOrderMap({});
    }, maxDelay);
    setTimeout(fitToView, 50);
  }, [handleTidyRaw, fitToView]);

  // ── Port mouse up (edge creation) — uses ref pattern to break circular dep with gesture hook ──
  const drawingEdgeRef = useRef<any>(null);
  const setDrawingEdgeRef = useRef<any>(null);

  const handlePortMouseUpRef = useRef<(nodeId: string, portId: string, side: "left" | "right") => void>(
    () => {}
  );

  // Stable wrapper that always delegates to the latest ref
  const stableHandlePortMouseUp = useCallback(
    (nodeId: string, portId: string, side: "left" | "right") => {
      handlePortMouseUpRef.current(nodeId, portId, side);
    },
    []
  );

  // ── Canvas gestures hook ──
  const gestureState = useCanvasGestures({
    canvasRef,
    nodesRef,
    edgesRef,
    zoomRef,
    panOffsetRef,
    selectedIdsRef,
    zoom,
    panOffset,
    setZoom,
    setPanOffset,
    setNodes,
    setSelectedIds,
    contextMenu,
    setContextMenu,
    sfxZoom,
    sfxDrop,
    handlePortMouseUp: stableHandlePortMouseUp,
    onCanvasTap: useCallback(() => setPendingConnection(null), []),
    dashboardOpen,
  });

  // Keep refs in sync with gesture state
  drawingEdgeRef.current = gestureState.drawingEdge;
  setDrawingEdgeRef.current = gestureState.setDrawingEdge;

  // Update the port mouse up implementation whenever drawingEdge changes
  useEffect(() => {
    handlePortMouseUpRef.current = (nodeId: string, portId: string, _side: "left" | "right") => {
      const de = drawingEdgeRef.current;
      const setDE = setDrawingEdgeRef.current;
      if (de && de.sourceNodeId !== nodeId) {
        const srcPortId = de.sourcePortId;
        const tgtPortId = portId;

        if (!arePortsCompatible(srcPortId, tgtPortId)) {
          setDE(null);
          return;
        }

        const currentEdges = edgesRef.current;
        if (isPortOccupied(de.sourceNodeId, srcPortId, currentEdges)) {
          setDE(null);
          return;
        }

        if (isPortOccupied(nodeId, tgtPortId, currentEdges)) {
          setDE(null);
          return;
        }

        const duplicate = currentEdges.some(
          (e) =>
            (e.sourceNodeId === de.sourceNodeId && e.targetNodeId === nodeId) ||
            (e.sourceNodeId === nodeId && e.targetNodeId === de.sourceNodeId)
        );
        if (duplicate) {
          setDE(null);
          return;
        }

        pushUndo();
        const newEdge: EdgeState = {
          id: `e-${de.sourceNodeId}-${nodeId}-${Date.now()}`,
          sourceNodeId: de.sourceNodeId,
          sourcePortId: srcPortId,
          targetNodeId: nodeId,
          targetPortId: tgtPortId,
          compatible: null,
        };
        setEdges((prev) => [...prev, newEdge]);
        sfxConnect();
        triggerCalculation();
      }
      setDrawingEdgeRef.current?.(null);
    };
  }, [sfxConnect, triggerCalculation, pushUndo]);

  // ── Add form factor ──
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

      const currentNodes = nodesRef.current;
      let cx = (-panOffset.x + window.innerWidth / 2) / zoom;
      let cy = (-panOffset.y + window.innerHeight / 2) / zoom;

      if (currentNodes.length > 0) {
        let maxX = -Infinity;
        currentNodes.forEach((n) => { maxX = Math.max(maxX, n.x + NODE_WIDTH); });
        cx = maxX + 500;
      }

      const isMicroPC = template.layout === "micro_pc";

      const positions: Record<string, { x: number; y: number }> = {
        motherboard: { x: cx, y: cy },
        cpu: { x: cx - 340, y: cy - 280 },
        ram: { x: cx - 340, y: cy + 260 },
        gpu: { x: cx - 340, y: cy + 800 },
        storage: { x: cx - 340, y: cy + 1340 },
        case: { x: cx + 340, y: cy - 140 },
        psu: { x: cx + 340, y: cy + 400 },
        cpu_cooler: { x: cx - 340, y: cy + 1880 },
        case_fan: { x: cx + 340, y: cy + 940 },
        rgb: { x: cx + 340, y: cy + 1480 },
        monitor: { x: cx + 680, y: cy - 280 },
        keyboard: { x: cx + 680, y: cy + 260 },
        mouse: { x: cx + 680, y: cy + 800 },
      };

      if (isMicroPC) {
        positions.cpu = { x: cx - 340, y: cy - 120 };
        positions.ram = { x: cx - 340, y: cy + 420 };
        positions.storage = { x: cx - 340, y: cy + 960 };
        delete positions.gpu;
        delete positions.case;
        delete positions.psu;
        delete positions.cpu_cooler;
        delete positions.case_fan;
        delete positions.rgb;
      }

      const nodeMap: Record<string, string> = {};

      // template.components is Record<string, string> (category → component_id)
      Object.entries(template.components).forEach(([category, componentId]) => {
        const compId = componentId as string;
        const comp = components.find((c) => c.id === compId);
        if (!comp) return;
        const pos = positions[category];
        if (!pos) return;
        const subType = category === "motherboard" ? comp.specs?.form_factor : undefined;
        const id = addNode(category, subType, pos, compId);
        nodeMap[category] = id;
      });

      const edgePairs: [string, string, string, string][] = [
        ["motherboard", "mobo-cpu", "cpu", "cpu-mobo"],
        ["motherboard", "mobo-ram", "ram", "ram-mobo"],
        ["motherboard", "mobo-gpu", "gpu", "gpu-mobo"],
        ["motherboard", "mobo-storage", "storage", "storage-mobo"],
        ["motherboard", "mobo-case", "case", "case-mobo"],
        ["motherboard", "mobo-psu", "psu", "psu-mobo"],
      ];

      setTimeout(() => {
        const newEdges: EdgeState[] = [];
        edgePairs.forEach(([srcCat, srcPort, tgtCat, tgtPort]) => {
          const srcId = nodeMap[srcCat];
          const tgtId = nodeMap[tgtCat];
          if (srcId && tgtId) {
            newEdges.push({
              id: `e-${srcId}-${tgtId}-${Date.now()}`,
              sourceNodeId: srcId,
              sourcePortId: srcPort,
              targetNodeId: tgtId,
              targetPortId: tgtPort,
              compatible: null,
            });
          }
        });
        if (newEdges.length > 0) {
          setEdges((prev) => [...prev, ...newEdges]);
          triggerCalculation();
        }
        setTimeout(fitToView, 600);
      }, 600);
    },
    [templates, components, panOffset, zoom, triggerCalculation, fitToView, pushUndo, addNode]
  );

  // ── Group network port handlers ──
  const handleGroupNetworkPortMouseUp = useCallback(
    (anchorNodeId: string) => {
      if (gestureState.drawingEdge && !gestureState.drawingEdge.sourcePortId.startsWith("group-")) {
        if (!arePortsCompatible(gestureState.drawingEdge.sourcePortId, "group-network")) {
          gestureState.setDrawingEdge(null);
          return;
        }
        const currentEdges = edgesRef.current;
        if (isPortOccupied(gestureState.drawingEdge.sourceNodeId, gestureState.drawingEdge.sourcePortId, currentEdges)) {
          gestureState.setDrawingEdge(null);
          return;
        }
        // Check duplicate at the PORT level — the same router port can't connect twice,
        // but different device ports on the same router CAN connect to the same group.
        const duplicate = currentEdges.some(
          (e) =>
            (e.sourceNodeId === gestureState.drawingEdge!.sourceNodeId &&
             e.sourcePortId === gestureState.drawingEdge!.sourcePortId &&
             e.targetNodeId === anchorNodeId &&
             e.targetPortId === "group-network") ||
            (e.sourceNodeId === anchorNodeId &&
             e.sourcePortId === "group-network" &&
             e.targetNodeId === gestureState.drawingEdge!.sourceNodeId &&
             e.targetPortId === gestureState.drawingEdge!.sourcePortId)
        );
        if (duplicate) {
          gestureState.setDrawingEdge(null);
          return;
        }

        pushUndo();
        const newEdge: EdgeState = {
          id: `e-${gestureState.drawingEdge.sourceNodeId}-${anchorNodeId}-net-${Date.now()}`,
          sourceNodeId: gestureState.drawingEdge.sourceNodeId,
          sourcePortId: gestureState.drawingEdge.sourcePortId,
          targetNodeId: anchorNodeId,
          targetPortId: "group-network",
          compatible: null,
        };
        setEdges((prev) => [...prev, newEdge]);
        sfxConnect();
      }
      gestureState.setDrawingEdge(null);
    },
    [gestureState.drawingEdge, gestureState.setDrawingEdge, sfxConnect, pushUndo]
  );

  const handleGroupNetworkPortMouseDown = useCallback(
    (anchorNodeId: string, portX: number, portY: number, e: React.MouseEvent) => {
      e.stopPropagation();
      gestureState.setDrawingEdge({
        sourceNodeId: anchorNodeId,
        sourcePortId: "group-network",
        sourceSide: "right",
        mouseX: portX,
        mouseY: portY,
      });
    },
    [gestureState.setDrawingEdge]
  );

  // ── Context menu ──
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  // ── Mobile tap-to-connect handler ──
  const handlePortTap = useCallback((nodeId: string, portId: string, side: "left" | "right") => {
    if (!pendingConnection) {
      // First tap → set as source
      setPendingConnection({ nodeId, portId, side });
      return;
    }

    if (pendingConnection.nodeId === nodeId) {
      // Tapped same node → cancel
      setPendingConnection(null);
      return;
    }

    // Second tap on different node → attempt connection
    const srcPortId = pendingConnection.portId;
    const tgtPortId = portId;

    if (!arePortsCompatible(srcPortId, tgtPortId)) {
      // Incompatible → cancel
      setPendingConnection(null);
      return;
    }

    const currentEdges = edgesRef.current;
    if (isPortOccupied(pendingConnection.nodeId, srcPortId, currentEdges) ||
        isPortOccupied(nodeId, tgtPortId, currentEdges)) {
      setPendingConnection(null);
      return;
    }

    const duplicate = currentEdges.some(
      (e) =>
        (e.sourceNodeId === pendingConnection.nodeId && e.targetNodeId === nodeId) ||
        (e.sourceNodeId === nodeId && e.targetNodeId === pendingConnection.nodeId)
    );
    if (duplicate) {
      setPendingConnection(null);
      return;
    }

    // Create edge!
    pushUndo();
    const newEdge: EdgeState = {
      id: `e-${pendingConnection.nodeId}-${nodeId}-${Date.now()}`,
      sourceNodeId: pendingConnection.nodeId,
      sourcePortId: srcPortId,
      targetNodeId: nodeId,
      targetPortId: tgtPortId,
      compatible: null,
    };
    setEdges((prev) => [...prev, newEdge]);
    sfxConnect();
    triggerCalculation();
    setPendingConnection(null);
  }, [pendingConnection, pushUndo, sfxConnect, triggerCalculation]);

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
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "z" && e.shiftKey || e.key.toLowerCase() === "y")) {
        e.preventDefault();
        handleRedo();
        return;
      }

      switch (e.key.toLowerCase()) {
        case "f":
          e.preventDefault();
          fitToView();
          break;
        case "t":
          e.preventDefault();
          handleTidy();
          break;
        case "d":
          e.preventDefault();
          setDashboardOpen((o) => !o);
          break;
        case "escape":
          setContextMenu(null);
          setShowShortcuts(false);
          setSelectedIds(new Set());
          break;
        case "=":
        case "+":
          e.preventDefault();
          setZoom((z) => Math.min(2, z * 1.15));
          sfxZoom("in");
          break;
        case "-":
          e.preventDefault();
          setZoom((z) => Math.max(0.15, z * 0.85));
          sfxZoom("out");
          break;
        case "0":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setZoom(1);
          }
          break;
        case "?":
          setShowShortcuts((s) => !s);
          break;
      }

      // Bulk-delete selected nodes (Delete / Backspace)
      if (e.key === "Delete" || e.key === "Backspace") {
        const sel = selectedIdsRef.current;
        if (sel.size > 0) {
          e.preventDefault();
          pushUndo();
          setNodes((prev) => prev.filter((n) => !sel.has(n.id)));
          setEdges((prev) =>
            prev.filter((edge) => !sel.has(edge.sourceNodeId) && !sel.has(edge.targetNodeId))
          );
          sel.forEach((id) => { delete nodeComponentMapRef.current[id]; });
          setSelectedIds(new Set());
          triggerCalculation();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [fitToView, handleUndo, handleRedo, sfxZoom, handleTidy, pushUndo, triggerCalculation]);

  // ── Export (PDF) ──
  const handleExport = useCallback(async () => {
    if (showTutorial && tutorialStep === 5) {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
      setShowTutorial(false);
    }

    await exportBuildPdf({
      buildResults,
      nodeComponentMap: { ...nodeComponentMapRef.current },
      allComponents: components,
      networkInfo,
    });
  }, [buildResults, showTutorial, tutorialStep, components]);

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
        const listRes = await listBuilds();
        if (listRes.status === "ok") setSavedBuilds(listRes.data);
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

  // ── Determine iGPU status for motherboard nodes ──
  const moboIgpuMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    nodes.forEach((node) => {
      if (node.category !== "motherboard") return;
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

  // ── Port states ──
  const portStates = useMemo(() => {
    const states: Record<string, Record<string, string>> = {};

    nodes.forEach((node) => {
      states[node.id] = {};
      const ports = getNodePorts(node.category, node.subType);
      ports.forEach((port) => {
        let portType = port.type;
        if (node.category === "motherboard" && port.id === "mobo-gpu" && moboIgpuMap[node.id]) {
          portType = "accessory";
        }
        states[node.id][port.id] = portType === "mandatory" ? "red" : "blue";
      });
    });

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

  // ── Tutorial ──
  const allMoboGreen = useMemo(() => {
    const moboNode = nodes.find((n) => n.category === "motherboard");
    if (!moboNode) return false;
    const moboPS = portStates[moboNode.id] || {};
    const moboPorts = getNodePorts("motherboard", moboNode.subType);
    const mandatoryPorts = moboPorts.filter((p) => {
      if (p.id === "mobo-gpu" && moboIgpuMap[moboNode.id]) return false;
      return p.type === "mandatory";
    });
    return mandatoryPorts.length > 0 && mandatoryPorts.every((p) => moboPS[p.id] === "green");
  }, [nodes, portStates, moboIgpuMap]);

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

  const tutorialHaloMap = useMemo(() => {
    const map = new Map<string, { type: "card" | "ports"; portIds?: string[] }>();
    if (!showTutorial || tutorialStep === null) return map;

    const moboNode = nodes.find((n) => n.category === "motherboard");
    const routerNode = nodes.find((n) => n.category === "router");

    switch (tutorialStep) {
      case 1:
        if (moboNode) map.set(moboNode.id, { type: "card" });
        break;
      case 2: {
        if (moboNode) {
          const moboPorts = getNodePorts("motherboard", moboNode.subType)
            .filter((p) => p.type === "mandatory")
            .map((p) => p.id);
          map.set(moboNode.id, { type: "ports", portIds: moboPorts });
        }
        const secondNode = nodes.find(
          (n) => n.category !== "motherboard" && n.category !== "router"
        );
        if (secondNode) {
          const ports = getNodePorts(secondNode.category, secondNode.subType).map((p) => p.id);
          map.set(secondNode.id, { type: "ports", portIds: ports });
        }
        break;
      }
      case 3:
        if (routerNode) map.set(routerNode.id, { type: "card" });
        break;
    }

    return map;
  }, [showTutorial, tutorialStep, nodes]);

  // ── Connected groups ──
  const connectedGroups = useMemo(() => findAllGroups(nodes, edges), [nodes, edges]);

  // ── Connected specs per node ──
  const nodeConnectedSpecs = useMemo(() => {
    const result: Record<string, ConnectedSpecs> = {};
    nodes.forEach((node) => {
      const specs: ConnectedSpecs = {};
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

  // ── Group anchors ──
  const groupAnchors = useMemo(() => {
    return connectedGroups.map((group) => {
      const mobo = group.find((id) => nodes.find((n) => n.id === id && n.category === "motherboard"));
      return mobo || group[0];
    });
  }, [connectedGroups, nodes]);

  // ── Group bounding boxes ──
  const groupBounds = useMemo(() => {
    const PAD = 30;
    const HEADER_H = 42;
    return connectedGroups.map((group) => {
      const groupNodes = group.map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as PCNodeState[];
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      groupNodes.forEach((n) => {
        const hasComp = !!n.selectedComponentId;
        const nodeHeight = getNodeHeight(n.category, hasComp);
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

  // ── Render ──
  return (
    <div
      ref={canvasRef}
      data-tutorial="canvas-area"
      className="w-full h-screen relative overflow-hidden cursor-grab active:cursor-grabbing"
      style={{ background: "var(--nx-canvas)", touchAction: "none" }}
      onMouseDown={gestureState.handleCanvasMouseDown}
      onMouseMove={gestureState.handleCanvasMouseMove}
      onMouseUp={gestureState.handleCanvasMouseUp}
      onMouseLeave={gestureState.handleCanvasMouseUp}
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
        <GroupRenderer
          connectedGroups={connectedGroups}
          nodes={nodes}
          edges={edges}
          groupBounds={groupBounds}
          groupAnchors={groupAnchors}
          groupMeta={groupMeta}
          editingGroupName={editingGroupName}
          onEditGroupName={setEditingGroupName}
          onGroupMetaChange={(anchor, meta) => {
            setGroupMeta((prev) => ({ ...prev, [anchor]: meta }));
          }}
          onGroupDragStart={gestureState.handleGroupDragStart}
          onGroupNetworkPortMouseDown={handleGroupNetworkPortMouseDown}
          onGroupNetworkPortMouseUp={handleGroupNetworkPortMouseUp}
        />

        {/* SVG edges */}
        <EdgeRenderer
          nodes={nodes}
          edges={edges}
          groupAnchors={groupAnchors}
          groupBounds={groupBounds}
          drawingEdge={gestureState.drawingEdge}
          snapTarget={gestureState.snapTarget}
          onDeleteEdge={handleDeleteEdge}
        />

        {/* Nodes */}
        <AnimatePresence>
          {nodes.map((node) => {
            const haloInfo = tutorialHaloMap.get(node.id);
            return (
              <PCNode
                key={node.id}
                node={node}
                zoom={zoom}
                isDragging={gestureState.draggingNodeIds.has(node.id)}
                isSelected={selectedIds.has(node.id)}
                isAnimatingLayout={layoutAnimating}
                layoutIndex={layoutOrderMap[node.id] ?? 0}
                onComponentSelect={handleComponentSelect}
                onDelete={handleDeleteNode}
                onDragStart={gestureState.handleNodeDragStart}
                onPortMouseDown={gestureState.handlePortMouseDown}
                onPortMouseUp={stableHandlePortMouseUp}
                onDisconnectPort={handleDisconnectPort}
                portStates={portStates[node.id] || {}}
                connectedSpecs={nodeConnectedSpecs[node.id]}
                snapGlowPortId={gestureState.snapTarget?.nodeId === node.id ? gestureState.snapTarget.portId : undefined}
                tutorialHalo={haloInfo?.type}
                tutorialHaloPortIds={haloInfo?.portIds}
                pendingConnection={pendingConnection}
                onPortTap={handlePortTap}
              />
            );
          })}
        </AnimatePresence>
      </div>

      {/* Top-left controls */}
      <CanvasControls
        zoom={zoom}
        canUndo={canUndo}
        canRedo={canRedo}
        showShortcuts={showShortcuts}
        saveLoadOpen={saveLoadOpen}
        saveName={saveName}
        saveLoading={saveLoading}
        saveMessage={saveMessage}
        savedBuilds={savedBuilds}
        nodeCount={nodes.length}
        onFitToView={fitToView}
        onTidy={handleTidy}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleShortcuts={() => setShowShortcuts((s) => !s)}
        onToggleSaveLoad={() => setSaveLoadOpen((s) => !s)}
        onSaveNameChange={setSaveName}
        onSaveBuild={handleSaveBuild}
        onLoadBuild={handleLoadBuild}
        onDeleteBuild={handleDeleteBuild}
        onCloseSaveLoad={() => setSaveLoadOpen(false)}
        onAddComponent={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setContextMenu({ x: rect.left, y: rect.bottom + 8 });
        }}
      />

      {/* Mini-map */}
      <MiniMap
        nodes={nodes}
        edges={edges}
        groupBounds={groupBounds}
        groupAnchors={groupAnchors}
        zoom={zoom}
        panOffset={panOffset}
        dashboardOpen={dashboardOpen}
        onNavigate={(px, py) => { setPanOffset({ x: px, y: py }); }}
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

      {/* Welcome banner */}
      {showWelcome && (
        <WelcomeBanner
          onDismiss={() => {
            setShowWelcome(false);
            setTimeout(() => setShowTutorial(true), 300);
          }}
        />
      )}

      {/* Tutorial */}
      {showTutorial && tutorialStep !== null && (
        <TutorialOverlay
          step={tutorialStep}
          onSkip={() => {
            localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
            setShowTutorial(false);
          }}
        />
      )}

      {/* Marquee selection rectangle (screen-space overlay) */}
      {gestureState.selectionRect && (() => {
        const sr = gestureState.selectionRect;
        const x = Math.min(sr.startX, sr.currentX);
        const y = Math.min(sr.startY, sr.currentY);
        const w = Math.abs(sr.currentX - sr.startX);
        const h = Math.abs(sr.currentY - sr.startY);
        return (
          <div
            className="fixed pointer-events-none z-50"
            style={{
              left: x,
              top: y,
              width: w,
              height: h,
              border: "1.5px dashed rgba(0,195,232,0.7)",
              background: "rgba(0,195,232,0.08)",
              borderRadius: 3,
            }}
          />
        );
      })()}

      {/* Selection count badge */}
      {selectedIds.size > 0 && (
        <div
          className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold select-none"
          style={{
            background: "rgba(0,195,232,0.15)",
            border: "1px solid rgba(0,195,232,0.35)",
            color: "var(--nx-accent-bright)",
            backdropFilter: "blur(8px)",
          }}
        >
          {selectedIds.size} selected
          <span style={{ color: "var(--nx-text-dim)" }} className="text-[10px]">
            Del to remove &middot; Esc to deselect
          </span>
        </div>
      )}

      {/* Tap-to-connect hint (mobile) */}
      {pendingConnection && (
        <div
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-semibold select-none"
          style={{
            background: "rgba(0,195,232,0.18)",
            border: "1px solid rgba(0,195,232,0.4)",
            color: "#00c3e8",
            backdropFilter: "blur(12px)",
            boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          }}
        >
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#00c3e8] animate-pulse" />
          Tap a matching port to connect
          <button
            className="ml-2 px-2 py-0.5 rounded text-[10px] bg-white/10 hover:bg-white/20 transition-colors"
            onClick={() => setPendingConnection(null)}
          >
            Cancel
          </button>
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

      {/* Add PC / Template buttons */}
      <AddPCPopup
        onAddFormFactor={handleAddFormFactor}
        onLoadTemplate={handleLoadTemplate}
        tutorialHalo={showTutorial && tutorialStep === 0}
      />
    </div>
  );
}