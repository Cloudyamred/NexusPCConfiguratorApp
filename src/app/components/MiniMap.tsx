import { memo, useCallback, useRef, useState, useEffect, useMemo } from "react";
import { NODE_WIDTH, NODE_HEADER_HEIGHT, type PCNodeState } from "./PCNode";
import type { EdgeState, GroupBounds } from "./canvasTypes";
import { ChevronDown, ChevronUp, Map } from "lucide-react";

// ── Category → color for mini-map node dots ──
const CATEGORY_COLORS: Record<string, string> = {
  motherboard: "#00c896",
  cpu: "#38bdf8",
  gpu: "#f472b6",
  ram: "#facc15",
  storage: "#a78bfa",
  psu: "#fb923c",
  case: "#94a3b8",
  cpu_cooler: "#67e8f9",
  case_fan: "#67e8f9",
  rgb: "#c084fc",
  monitor: "#f472b6",
  keyboard: "#a3e635",
  mouse: "#a3e635",
  router: "#22d3ee",
};

interface MiniMapProps {
  nodes: PCNodeState[];
  edges: EdgeState[];
  groupBounds: GroupBounds[];
  groupAnchors: string[];
  zoom: number;
  panOffset: { x: number; y: number };
  dashboardOpen: boolean;
  onNavigate: (panX: number, panY: number) => void;
}

const MAP_W = 180;
const MAP_H = 120;
const PADDING = 40;

function nodeHeight(node: PCNodeState): number {
  return node.selectedComponentId
    ? NODE_HEADER_HEIGHT + 200
    : NODE_HEADER_HEIGHT + 100;
}

export const MiniMap = memo(function MiniMap({
  nodes,
  edges,
  groupBounds,
  zoom,
  panOffset,
  dashboardOpen,
  onNavigate,
}: MiniMapProps) {
  const [collapsed, setCollapsed] = useState(true);
  const mapRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  // ── Compute world bounds (always, even if nodes empty — hooks must be unconditional) ──
  const bounds = useMemo(() => {
    if (nodes.length === 0) return null;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach((n) => {
      const h = nodeHeight(n);
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + NODE_WIDTH);
      maxY = Math.max(maxY, n.y + h);
    });
    groupBounds.forEach((gb) => {
      minX = Math.min(minX, gb.left);
      minY = Math.min(minY, gb.top);
      maxX = Math.max(maxX, gb.left + gb.width);
      maxY = Math.max(maxY, gb.top + gb.height);
    });

    minX -= PADDING;
    minY -= PADDING;
    maxX += PADDING;
    maxY += PADDING;

    const worldW = maxX - minX || 1;
    const worldH = maxY - minY || 1;
    const scale = Math.min(MAP_W / worldW, MAP_H / worldH);

    return { minX, minY, worldW, worldH, scale };
  }, [nodes, groupBounds]);

  // Stable refs for navigation so the useEffect never re-subscribes on every render
  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(panOffset);
  panRef.current = panOffset;
  const dashRef = useRef(dashboardOpen);
  dashRef.current = dashboardOpen;
  const onNavRef = useRef(onNavigate);
  onNavRef.current = onNavigate;

  // ── Click / drag to navigate ──
  const navigateToMapPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = mapRef.current;
      const b = boundsRef.current;
      if (!el || !b) return;
      const rect = el.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;

      const worldX = mx / b.scale + b.minX;
      const worldY = my / b.scale + b.minY;

      const canvasEl = document.querySelector("[data-tutorial='canvas-area']");
      const canvasW = canvasEl ? canvasEl.clientWidth - (dashRef.current ? 300 : 0) : window.innerWidth;
      const canvasH = canvasEl ? canvasEl.clientHeight : window.innerHeight;
      const vpWorldW = canvasW / zoomRef.current;
      const vpWorldH = canvasH / zoomRef.current;

      const newPanX = -(worldX - vpWorldW / 2) * zoomRef.current;
      const newPanY = -(worldY - vpWorldH / 2) * zoomRef.current;
      onNavRef.current(newPanX, newPanY);
    },
    [] // stable — reads everything from refs
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      draggingRef.current = true;
      navigateToMapPoint(e.clientX, e.clientY);
    },
    [navigateToMapPoint]
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.stopPropagation();
      if (e.touches.length === 1) {
        draggingRef.current = true;
        navigateToMapPoint(e.touches[0].clientX, e.touches[0].clientY);
      }
    },
    [navigateToMapPoint]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current) return;
      navigateToMapPoint(e.clientX, e.clientY);
    };
    const handleMouseUp = () => {
      draggingRef.current = false;
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (!draggingRef.current || e.touches.length !== 1) return;
      navigateToMapPoint(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchEnd = () => {
      draggingRef.current = false;
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [navigateToMapPoint]);

  // ── Derived map geometry (only when bounds exist) ──
  const hasNodes = !!bounds;
  const minX = bounds?.minX ?? 0;
  const minY = bounds?.minY ?? 0;
  const worldW = bounds?.worldW ?? 1;
  const worldH = bounds?.worldH ?? 1;
  const scale = bounds?.scale ?? 1;

  const toMapX = (wx: number) => (wx - minX) * scale;
  const toMapY = (wy: number) => (wy - minY) * scale;
  const mapContentW = worldW * scale;
  const mapContentH = worldH * scale;

  // Viewport rect
  const canvasEl = document.querySelector("[data-tutorial='canvas-area']");
  const canvasW = canvasEl ? canvasEl.clientWidth - (dashboardOpen ? 300 : 0) : window.innerWidth;
  const canvasH = canvasEl ? canvasEl.clientHeight : window.innerHeight;

  const vpWorldX = -panOffset.x / zoom;
  const vpWorldY = -panOffset.y / zoom;
  const vpWorldW = canvasW / zoom;
  const vpWorldH = canvasH / zoom;

  const vpLeft = toMapX(vpWorldX);
  const vpTop = toMapY(vpWorldY);
  const vpW = vpWorldW * scale;
  const vpH = vpWorldH * scale;

  // Shared SVG content for the minimap (only meaningful when nodes exist)
  const mapPanel = hasNodes && !collapsed ? (
    <svg
      width={MAP_W}
      height={MAP_H}
      viewBox={`0 0 ${mapContentW} ${mapContentH}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Group backgrounds */}
      {groupBounds.map((gb, i) => (
        <rect
          key={`g-${i}`}
          x={toMapX(gb.left)}
          y={toMapY(gb.top)}
          width={gb.width * scale}
          height={gb.height * scale}
          rx={2}
          fill="rgba(0,128,128,0.12)"
          stroke="rgba(0,128,128,0.3)"
          strokeWidth={0.5}
        />
      ))}

      {/* Edges */}
      {edges.map((edge) => {
        const src = nodes.find((n) => n.id === edge.sourceNodeId);
        const tgt = nodes.find((n) => n.id === edge.targetNodeId);
        if (!src || !tgt) return null;
        const sx = toMapX(src.x + NODE_WIDTH / 2);
        const sy = toMapY(src.y + nodeHeight(src) / 2);
        const tx = toMapX(tgt.x + NODE_WIDTH / 2);
        const ty = toMapY(tgt.y + nodeHeight(tgt) / 2);
        const color =
          edge.compatible === true
            ? "rgba(0,200,150,0.4)"
            : edge.compatible === false
              ? "rgba(239,68,68,0.4)"
              : "rgba(100,180,200,0.25)";
        return (
          <line
            key={edge.id}
            x1={sx}
            y1={sy}
            x2={tx}
            y2={ty}
            stroke={color}
            strokeWidth={0.6}
          />
        );
      })}

      {/* Nodes */}
      {nodes.map((n) => {
        const nw = NODE_WIDTH * scale;
        const nh = nodeHeight(n) * scale;
        const color = CATEGORY_COLORS[n.category] || "#64748b";
        return (
          <rect
            key={n.id}
            x={toMapX(n.x)}
            y={toMapY(n.y)}
            width={Math.max(nw, 2)}
            height={Math.max(nh, 1.5)}
            rx={0.8}
            fill={color}
            opacity={0.8}
          />
        );
      })}

      {/* Viewport rectangle */}
      <rect
        x={vpLeft}
        y={vpTop}
        width={vpW}
        height={vpH}
        fill="rgba(255,255,255,0.04)"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth={1}
        strokeDasharray="3 2"
        rx={1}
      />
    </svg>
  ) : null;

  // Empty-state panel when expanded but no nodes
  const emptyPanel = !hasNodes && !collapsed ? (
    <div
      className="rounded-lg overflow-hidden flex items-center justify-center"
      style={{
        width: MAP_W,
        height: MAP_H,
        background: "rgba(2,45,56,0.92)",
        border: "1px solid var(--nx-border)",
        backdropFilter: "blur(8px)",
        boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
      }}
    >
      <span className="text-[10px]" style={{ color: "var(--nx-text-faint)" }}>No nodes on canvas</span>
    </div>
  ) : null;

  return (
    <>
      {/* ── Mobile: icon button bottom-right + flyout map above ── */}
      <div className="md:hidden absolute z-20 select-none" style={{ right: 16, bottom: "max(24px, env(safe-area-inset-bottom, 0px))" }}>
        {/* Expanded map panel — opens upward */}
        {(mapPanel || emptyPanel) && (
          <div className="mb-2" style={{ marginLeft: -(MAP_W - 40) }}>
            {mapPanel ? (
              <div
                ref={mapRef}
                className="rounded-lg overflow-hidden cursor-crosshair"
                style={{
                  width: MAP_W,
                  height: MAP_H,
                  background: "rgba(2,45,56,0.92)",
                  border: "1px solid var(--nx-border)",
                  backdropFilter: "blur(8px)",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
                }}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
              >
                {mapPanel}
              </div>
            ) : emptyPanel}
          </div>
        )}

        {/* Icon toggle button */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center justify-center rounded-xl transition-all hover:brightness-110"
          style={{
            width: 40,
            height: 40,
            background: collapsed
              ? "linear-gradient(180deg, #05404f, #022d38)"
              : "linear-gradient(180deg, #1a9e8f, #0d7a6e)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 4px 16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)",
            marginLeft: "auto",
          }}
          title={collapsed ? "Show Mini-map" : "Hide Mini-map"}
        >
          <Map className="w-4 h-4" style={{ color: collapsed ? "var(--nx-text-muted)" : "#fff" }} />
        </button>
      </div>

      {/* ── Desktop: bottom-right pill button + map expands above ── */}
      <div
        className="hidden md:flex flex-col items-end absolute z-20 select-none"
        style={{
          right: dashboardOpen ? 316 : 16,
          bottom: 24,
          transition: "right 0.3s ease",
        }}
      >
        {/* Map panel — expands upward */}
        {mapPanel ? (
          <div
            ref={mapRef}
            className="rounded-lg overflow-hidden cursor-crosshair mb-2"
            style={{
              width: MAP_W,
              height: MAP_H,
              background: "rgba(2,45,56,0.88)",
              border: "1px solid var(--nx-border)",
              backdropFilter: "blur(8px)",
              boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
            }}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
          >
            {mapPanel}
          </div>
        ) : !collapsed ? (
          <div className="mb-2">{emptyPanel}</div>
        ) : null}

        {/* Pill toggle — matches "add PC & template" height/style */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-all hover:brightness-110"
          style={{
            background: collapsed
              ? "linear-gradient(180deg, #05404f, #022d38)"
              : "linear-gradient(180deg, #1a9e8f, #0d7a6e)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 4px 16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)",
            color: collapsed ? "var(--nx-text-secondary)" : "#fff",
          }}
          title={collapsed ? "Show Mini-map" : "Hide Mini-map"}
        >
          <Map className="w-4 h-4" />
          Mini-map
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>
    </>
  );
});