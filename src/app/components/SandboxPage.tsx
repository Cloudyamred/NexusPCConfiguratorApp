import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { PCNode, getNodePorts, NODE_WIDTH, NODE_HEADER_HEIGHT, type PCNodeState, type PortDef } from "./PCNode";
import { Dashboard } from "./Dashboard";
import { AddPCPopup } from "./AddPCPopup";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { useStore, getComponentById, type CalculationResult } from "./store";
import { calculateBuild } from "./api";

// ── Edge type ──
interface EdgeState {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  compatible: boolean | null; // null = unknown, true = green, false = red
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
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [calcResult, setCalcResult] = useState<CalculationResult | null>(null);

  // Drag state
  const draggingNodeRef = useRef<string | null>(null);
  const dragStartRef = useRef<{ mx: number; my: number; nx: number; ny: number }>({ mx: 0, my: 0, nx: 0, ny: 0 });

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

  // ── Port states (derived synchronously from edges + nodes, no setState loop) ──
  const portStates = useMemo(() => {
    const states: Record<string, Record<string, string>> = {};

    // Initialize all ports with defaults
    nodes.forEach((node) => {
      states[node.id] = {};
      const ports = getNodePorts(node.category);
      ports.forEach((port) => {
        states[node.id][port.id] = port.type === "mandatory" ? "red" : "blue";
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
          const port = getNodePorts(srcNode.category).find((p) => p.id === edge.sourcePortId);
          if (states[edge.sourceNodeId]) {
            states[edge.sourceNodeId][edge.sourcePortId] = port?.type === "mandatory" ? "red-dash" : "blue-dash";
          }
        }
        if (tgtNode) {
          const port = getNodePorts(tgtNode.category).find((p) => p.id === edge.targetPortId);
          if (states[edge.targetNodeId]) {
            states[edge.targetNodeId][edge.targetPortId] = port?.type === "mandatory" ? "red-dash" : "blue-dash";
          }
        }
      } else {
        // compatible === null: connected but awaiting calculation
        const srcNode = nodes.find((n) => n.id === edge.sourceNodeId);
        const tgtNode = nodes.find((n) => n.id === edge.targetNodeId);
        if (srcNode) {
          const port = getNodePorts(srcNode.category).find((p) => p.id === edge.sourcePortId);
          if (states[edge.sourceNodeId] && port?.type === "mandatory") {
            const hasComp = !!nodeComponentMapRef.current[edge.sourceNodeId] && !!nodeComponentMapRef.current[edge.targetNodeId];
            states[edge.sourceNodeId][edge.sourcePortId] = hasComp ? "green" : "red-pulse";
          }
        }
        if (tgtNode) {
          const port = getNodePorts(tgtNode.category).find((p) => p.id === edge.targetPortId);
          if (states[edge.targetNodeId] && port?.type === "mandatory") {
            const hasComp = !!nodeComponentMapRef.current[edge.sourceNodeId] && !!nodeComponentMapRef.current[edge.targetNodeId];
            states[edge.targetNodeId][edge.targetPortId] = hasComp ? "green" : "red-pulse";
          }
        }
      }
    });

    return states;
  }, [edges, nodes]);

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

  // ── Add form factor build ──
  const handleAddFormFactor = useCallback(
    (formFactor: string) => {
      const cx = (-panOffset.x + window.innerWidth / 2) / zoom;
      const cy = (-panOffset.y + window.innerHeight / 2) / zoom;

      const moboId = addNode("motherboard", formFactor, { x: cx, y: cy });
      const cpuId = addNode("cpu", undefined, { x: cx - 340, y: cy - 140 });
      const ramId = addNode("ram", undefined, { x: cx - 340, y: cy });
      const gpuId = addNode("gpu", undefined, { x: cx - 340, y: cy + 140 });
      const storageId = addNode("storage", undefined, { x: cx - 340, y: cy + 280 });
      const caseId = addNode("case", undefined, { x: cx + 340, y: cy - 70 });
      const psuId = addNode("psu", undefined, { x: cx + 340, y: cy + 130 });
      const coolerId = addNode("cpu_cooler", undefined, { x: cx - 640, y: cy - 140 });

      const newEdges: EdgeState[] = [
        { id: `e-${cpuId}-${moboId}`, sourceNodeId: cpuId, sourcePortId: "cpu-mobo", targetNodeId: moboId, targetPortId: "mobo-cpu", compatible: null },
        { id: `e-${ramId}-${moboId}`, sourceNodeId: ramId, sourcePortId: "ram-mobo", targetNodeId: moboId, targetPortId: "mobo-ram", compatible: null },
        { id: `e-${gpuId}-${moboId}`, sourceNodeId: gpuId, sourcePortId: "gpu-mobo", targetNodeId: moboId, targetPortId: "mobo-gpu", compatible: null },
        { id: `e-${storageId}-${moboId}`, sourceNodeId: storageId, sourcePortId: "storage-mobo", targetNodeId: moboId, targetPortId: "mobo-storage", compatible: null },
        { id: `e-${moboId}-${caseId}`, sourceNodeId: moboId, sourcePortId: "mobo-case", targetNodeId: caseId, targetPortId: "case-mobo", compatible: null },
        { id: `e-${moboId}-${psuId}`, sourceNodeId: moboId, sourcePortId: "mobo-psu", targetNodeId: psuId, targetPortId: "psu-mobo", compatible: null },
        { id: `e-${coolerId}-${cpuId}`, sourceNodeId: coolerId, sourcePortId: "cooler-cpu", targetNodeId: cpuId, targetPortId: "cpu-cooler", compatible: null },
      ];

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

  // ── Node dragging ──
  const handleNodeDragStart = useCallback((nodeId: string, e: React.MouseEvent) => {
    draggingNodeRef.current = nodeId;
    const node = nodesRef.current.find((n) => n.id === nodeId);
    if (node) {
      dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y };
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
      if (e.button === 2) return; // Right click handled by context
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
      // Node dragging
      if (draggingNodeRef.current) {
        const currentZoom = zoomRef.current;
        const dx = (e.clientX - dragStartRef.current.mx) / currentZoom;
        const dy = (e.clientY - dragStartRef.current.my) / currentZoom;
        setNodes((prev) =>
          prev.map((n) =>
            n.id === draggingNodeRef.current
              ? { ...n, x: dragStartRef.current.nx + dx, y: dragStartRef.current.ny + dy }
              : n
          )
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

  // ── Render edges as SVG ──
  function renderEdges() {
    return edges.map((edge) => {
      const srcNode = nodes.find((n) => n.id === edge.sourceNodeId);
      const tgtNode = nodes.find((n) => n.id === edge.targetNodeId);
      if (!srcNode || !tgtNode) return null;

      const srcPorts = getNodePorts(srcNode.category);
      const tgtPorts = getNodePorts(tgtNode.category);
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

    const srcPorts = getNodePorts(srcNode.category);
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

      {/* Zoom indicator */}
      <div className="absolute top-4 left-4 bg-gray-900/80 border border-gray-700 rounded px-3 py-1.5 text-[10px] text-gray-400 z-20 select-none">
        {Math.round(zoom * 100)}%
      </div>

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
      />
    </div>
  );
}