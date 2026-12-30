import { useState, useCallback, useEffect, useRef } from "react";
import { getNodePorts, NODE_WIDTH, NODE_HEADER_HEIGHT, type PCNodeState, type PortDef } from "./PCNode";
import { getPortPosition } from "./EdgeRenderer";
import type { EdgeState, DrawingEdge, SnapTarget, SelectionRect } from "./canvasTypes";

// ── Port compatibility map (bidirectional) ──
const PORT_COMPAT: Record<string, string[]> = {
  // Motherboard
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
  // Router → any case accessory slot OR group network
  "router-dev1":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  "router-dev2":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  "router-dev3":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  "router-dev4":  ["case-acc1", "case-acc2", "case-acc3", "group-network"],
  // Group network port → Router device slots
  "group-network": ["router-dev1", "router-dev2", "router-dev3", "router-dev4"],
};

export function arePortsCompatible(srcPortId: string, tgtPortId: string): boolean {
  const allowed = PORT_COMPAT[srcPortId];
  if (!allowed) return false;
  return allowed.includes(tgtPortId);
}

export function isPortOccupied(portNodeId: string, portId: string, edges: EdgeState[]): boolean {
  return edges.some(
    (e) =>
      (e.sourceNodeId === portNodeId && e.sourcePortId === portId) ||
      (e.targetNodeId === portNodeId && e.targetPortId === portId)
  );
}

// ── Graph traversal: find all nodes connected to a given node ──
export function findConnectedGroup(startNodeId: string, edges: EdgeState[]): Set<string> {
  const visited = new Set<string>();
  const queue = [startNodeId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const edge of edges) {
      if (edge.sourcePortId === "group-network" || edge.targetPortId === "group-network") continue;
      if (edge.sourceNodeId === curr && !visited.has(edge.targetNodeId)) queue.push(edge.targetNodeId);
      if (edge.targetNodeId === curr && !visited.has(edge.sourceNodeId)) queue.push(edge.sourceNodeId);
    }
  }
  return visited;
}

export function findAllGroups(nodes: PCNodeState[], edges: EdgeState[]): string[][] {
  const visited = new Set<string>();
  const groups: string[][] = [];
  const buildNodes = nodes.filter((n) => n.category !== "router");
  for (const node of buildNodes) {
    if (visited.has(node.id)) continue;
    const group = findConnectedGroup(node.id, edges);
    group.forEach((id) => visited.add(id));
    if (group.size > 1) groups.push([...group]);
  }
  return groups;
}

/** Check if a node overlaps the marquee rectangle (in canvas coords) */
export function nodeInRect(
  node: PCNodeState,
  rectMinX: number, rectMinY: number, rectMaxX: number, rectMaxY: number
): boolean {
  const hasComp = !!node.selectedComponentId;
  const nh = hasComp ? NODE_HEADER_HEIGHT + 200 : NODE_HEADER_HEIGHT + 100;
  const nRight = node.x + NODE_WIDTH;
  const nBottom = node.y + nh;
  return node.x < rectMaxX && nRight > rectMinX && node.y < rectMaxY && nBottom > rectMinY;
}

// ── Hook options ──
interface UseCanvasGesturesOptions {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  nodesRef: React.MutableRefObject<PCNodeState[]>;
  edgesRef: React.MutableRefObject<EdgeState[]>;
  zoomRef: React.MutableRefObject<number>;
  panOffsetRef: React.MutableRefObject<{ x: number; y: number }>;
  selectedIdsRef: React.MutableRefObject<Set<string>>;
  zoom: number;
  panOffset: { x: number; y: number };
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  setPanOffset: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  setNodes: React.Dispatch<React.SetStateAction<PCNodeState[]>>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  contextMenu: { x: number; y: number } | null;
  setContextMenu: React.Dispatch<React.SetStateAction<{ x: number; y: number } | null>>;
  sfxZoom: (dir: "in" | "out") => void;
  sfxDrop: () => void;
  handlePortMouseUp: (nodeId: string, portId: string, side: "left" | "right") => void;
}

export function useCanvasGestures({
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
  handlePortMouseUp,
}: UseCanvasGesturesOptions) {
  const SNAP_RADIUS = 45;

  // ── Internal state ──
  const [drawingEdge, setDrawingEdge] = useState<DrawingEdge | null>(null);
  const [snapTarget, setSnapTarget] = useState<SnapTarget | null>(null);
  const [draggingNodeIds, setDraggingNodeIds] = useState<Set<string>>(new Set());
  const [selectionRect, setSelectionRect] = useState<SelectionRect | null>(null);

  // ── Refs ──
  const draggingNodeRef = useRef<string | null>(null);
  const draggingGroupRef = useRef<{ nodes: { id: string; startX: number; startY: number }[] } | null>(null);
  /** Multi-select drag: stores start positions for all selected nodes being dragged */
  const multiDragRef = useRef<{ nodes: { id: string; startX: number; startY: number }[] } | null>(null);
  const dragStartRef = useRef({ mx: 0, my: 0, nx: 0, ny: 0 });
  const panningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const marqueeRef = useRef(false);
  const autoPanMouseRef = useRef({ x: 0, y: 0 });
  const autoPanRafRef = useRef<number | null>(null);

  // Stable ref for zoom sound
  const sfxZoomRef = useRef(sfxZoom);
  sfxZoomRef.current = sfxZoom;

  // ── Wheel zoom ──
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
  }, [canvasRef, zoomRef, panOffsetRef, setPanOffset, setZoom]);

  // ── Auto-pan when dragging near screen edges ──
  useEffect(() => {
    const EDGE_ZONE = 80;
    const PAN_SPEED = 12;

    function autoPanTick() {
      const isDraggingNode = draggingNodeRef.current;
      const isDraggingGroup = draggingGroupRef.current;
      const isDraggingMulti = multiDragRef.current;

      if (!isDraggingNode && !isDraggingGroup && !isDraggingMulti) {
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
        panOffsetRef.current = {
          x: panOffsetRef.current.x + dx,
          y: panOffsetRef.current.y + dy,
        };
        setPanOffset({ ...panOffsetRef.current });

        dragStartRef.current.mx -= dx;
        dragStartRef.current.my -= dy;

        const currentZoom = zoomRef.current;
        const moveDx = (mx - dragStartRef.current.mx) / currentZoom;
        const moveDy = (my - dragStartRef.current.my) / currentZoom;

        if (isDraggingMulti) {
          const groupNodes = isDraggingMulti.nodes;
          setNodes((prev) =>
            prev.map((n) => {
              const gn = groupNodes.find((g) => g.id === n.id);
              if (gn) return { ...n, x: gn.startX + moveDx, y: gn.startY + moveDy };
              return n;
            })
          );
        } else if (isDraggingGroup) {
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
  }, [panOffsetRef, zoomRef, setPanOffset, setNodes]);

  // ── Screen to canvas ──
  const screenToCanvas = useCallback(
    (sx: number, sy: number) => ({
      x: (sx - panOffset.x) / zoom,
      y: (sy - panOffset.y) / zoom,
    }),
    [panOffset, zoom]
  );

  // ── Node drag start (with multi-select awareness) ──
  const handleNodeDragStart = useCallback((nodeId: string, e: React.MouseEvent) => {
    const currentSel = selectedIdsRef.current;

    // Shift+click toggles selection without dragging
    if (e.shiftKey) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(nodeId)) next.delete(nodeId);
        else next.add(nodeId);
        return next;
      });
      return;
    }

    const isSelected = currentSel.has(nodeId) && currentSel.size > 1;

    if (isSelected) {
      // Multi-drag all selected nodes
      const currentNodes = nodesRef.current;
      const groupNodes = currentNodes
        .filter((n) => currentSel.has(n.id))
        .map((n) => ({ id: n.id, startX: n.x, startY: n.y }));
      multiDragRef.current = { nodes: groupNodes };
      draggingNodeRef.current = null;
      draggingGroupRef.current = null;
      dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: 0, ny: 0 };
      setDraggingNodeIds(new Set(currentSel));
    } else {
      // Single node drag — clear selection
      setSelectedIds(new Set());
      draggingNodeRef.current = nodeId;
      multiDragRef.current = null;
      const currentNodes = nodesRef.current;
      const node = currentNodes.find((n) => n.id === nodeId);
      if (node) {
        dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y };
        draggingGroupRef.current = null;
        setDraggingNodeIds((prev) => new Set([...prev, nodeId]));
      }
    }
  }, [nodesRef, selectedIdsRef, setSelectedIds]);

  // ── Group drag start ──
  const handleGroupDragStart = useCallback((groupNodeIds: string[], e: React.MouseEvent) => {
    e.stopPropagation();
    const currentNodes = nodesRef.current;
    const groupNodes = currentNodes
      .filter((n) => groupNodeIds.includes(n.id))
      .map((n) => ({ id: n.id, startX: n.x, startY: n.y }));
    draggingGroupRef.current = { nodes: groupNodes };
    draggingNodeRef.current = null;
    multiDragRef.current = null;
    dragStartRef.current = { mx: e.clientX, my: e.clientY, nx: 0, ny: 0 };
    setDraggingNodeIds(new Set(groupNodeIds));
  }, [nodesRef]);

  // ── Port mouse down (start drawing edge) ──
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

  // ── Canvas mouse down ──
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 2) return;
      if (contextMenu) { setContextMenu(null); return; }

      // Shift+drag on empty canvas = marquee selection
      if (e.shiftKey) {
        marqueeRef.current = true;
        setSelectionRect({
          startX: e.clientX,
          startY: e.clientY,
          currentX: e.clientX,
          currentY: e.clientY,
        });
        return;
      }

      // Normal left-click on empty canvas = start panning & deselect
      setSelectedIds(new Set());
      panningRef.current = true;
      const currentPan = panOffsetRef.current;
      panStartRef.current = { x: e.clientX, y: e.clientY, ox: currentPan.x, oy: currentPan.y };
    },
    [contextMenu, setContextMenu, panOffsetRef, setSelectedIds]
  );

  // ── Canvas mouse move ──
  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      autoPanMouseRef.current = { x: e.clientX, y: e.clientY };

      // Marquee selection drag
      if (marqueeRef.current) {
        setSelectionRect((prev) =>
          prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : null
        );
        return;
      }

      // Multi-select drag
      if (multiDragRef.current) {
        const currentZoom = zoomRef.current;
        const dx = (e.clientX - dragStartRef.current.mx) / currentZoom;
        const dy = (e.clientY - dragStartRef.current.my) / currentZoom;
        const multiNodes = multiDragRef.current.nodes;

        setNodes((prev) =>
          prev.map((n) => {
            const gn = multiNodes.find((g) => g.id === n.id);
            if (gn) return { ...n, x: gn.startX + dx, y: gn.startY + dy };
            return n;
          })
        );
        return;
      }

      // Group header dragging
      if (draggingGroupRef.current) {
        const currentZoom = zoomRef.current;
        const dx = (e.clientX - dragStartRef.current.mx) / currentZoom;
        const dy = (e.clientY - dragStartRef.current.my) / currentZoom;
        const groupNodes = draggingGroupRef.current.nodes;

        setNodes((prev) =>
          prev.map((n) => {
            const gn = groupNodes.find((g) => g.id === n.id);
            if (gn) return { ...n, x: gn.startX + dx, y: gn.startY + dy };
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
        let best: SnapTarget | null = null;
        let bestDist = SNAP_RADIUS;

        for (const node of currentNodes) {
          if (node.id === srcNodeId) continue;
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
    [drawingEdge, zoomRef, panOffsetRef, nodesRef, edgesRef, setNodes, setPanOffset]
  );

  // ── Canvas mouse up ──
  const handleCanvasMouseUp = useCallback(() => {
    // Marquee selection finish
    if (marqueeRef.current) {
      marqueeRef.current = false;
      // Compute which nodes fall inside the marquee
      const rect = selectionRect;
      if (rect) {
        const currentZoom = zoomRef.current;
        const currentPan = panOffsetRef.current;
        // Convert screen rect to canvas coords
        const x1 = Math.min(rect.startX, rect.currentX);
        const y1 = Math.min(rect.startY, rect.currentY);
        const x2 = Math.max(rect.startX, rect.currentX);
        const y2 = Math.max(rect.startY, rect.currentY);

        const cMinX = (x1 - currentPan.x) / currentZoom;
        const cMinY = (y1 - currentPan.y) / currentZoom;
        const cMaxX = (x2 - currentPan.x) / currentZoom;
        const cMaxY = (y2 - currentPan.y) / currentZoom;

        // Only select if marquee is at least 5px (not just a click)
        if (Math.abs(rect.currentX - rect.startX) > 5 || Math.abs(rect.currentY - rect.startY) > 5) {
          const hits = new Set<string>();
          for (const node of nodesRef.current) {
            if (nodeInRect(node, cMinX, cMinY, cMaxX, cMaxY)) {
              hits.add(node.id);
            }
          }
          setSelectedIds(hits);
        }
      }
      setSelectionRect(null);
      return;
    }

    if (draggingNodeRef.current || draggingGroupRef.current || multiDragRef.current) sfxDrop();
    draggingNodeRef.current = null;
    draggingGroupRef.current = null;
    multiDragRef.current = null;
    panningRef.current = false;

    // Snap auto-connect
    if (drawingEdge && snapTarget) {
      handlePortMouseUp(snapTarget.nodeId, snapTarget.portId, snapTarget.side);
      setSnapTarget(null);
      return;
    }

    if (drawingEdge) setDrawingEdge(null);
    setSnapTarget(null);
    setDraggingNodeIds(new Set());
  }, [drawingEdge, sfxDrop, snapTarget, handlePortMouseUp, selectionRect, zoomRef, panOffsetRef, nodesRef, setSelectedIds]);

  return {
    drawingEdge,
    setDrawingEdge,
    snapTarget,
    setSnapTarget,
    draggingNodeIds,
    setDraggingNodeIds,
    selectionRect,
    screenToCanvas,
    handleNodeDragStart,
    handleGroupDragStart,
    handlePortMouseDown,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    // Expose refs for external use
    draggingGroupRef,
    draggingNodeRef,
  };
}
