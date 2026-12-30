import { memo } from "react";
import { getNodePorts, NODE_HEADER_HEIGHT, NODE_WIDTH, getPortZoneHeight, categoryHasImage, type PCNodeState, type PortDef } from "./PCNode";
import type { EdgeState, DrawingEdge, SnapTarget, GroupBounds } from "./canvasTypes";

// ── Port position calculation (shared with SandboxPage) ──
export function getPortPosition(
  node: PCNodeState,
  portId: string,
  ports: PortDef[],
  hasSelectedComponent: boolean
): { x: number; y: number; side: "left" | "right" } {
  const port = ports.find((p) => p.id === portId);
  const side = port?.side ?? "right";
  const sidePorts = ports.filter((p) => p.side === side);
  const idx = sidePorts.findIndex((p) => p.id === portId);
  const hasImg = hasSelectedComponent && categoryHasImage(node.category);
  const totalHeight = getPortZoneHeight(hasSelectedComponent, hasImg);
  const spacing = totalHeight / (sidePorts.length + 1);
  const top = NODE_HEADER_HEIGHT + spacing * (idx + 1);

  return {
    x: node.x + (side === "left" ? 0 : NODE_WIDTH),
    y: node.y + top + 6,
    side,
  };
}

interface EdgeRendererProps {
  nodes: PCNodeState[];
  edges: EdgeState[];
  groupAnchors: string[];
  groupBounds: GroupBounds[];
  drawingEdge: DrawingEdge | null;
  snapTarget: SnapTarget | null;
  onDeleteEdge: (edgeId: string) => void;
}

export const EdgeRenderer = memo(function EdgeRenderer({
  nodes,
  edges,
  groupAnchors,
  groupBounds,
  drawingEdge,
  snapTarget,
  onDeleteEdge,
}: EdgeRendererProps) {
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

        const gIdx = groupAnchors.findIndex((a) => a === groupAnchorId);
        if (gIdx === -1 || !groupBounds[gIdx]) return null;
        const gb = groupBounds[gIdx];

        const otherPorts = getNodePorts(otherNode.category, otherNode.subType);
        const hasOtherComp = !!otherNode.selectedComponentId;
        const other = getPortPosition(otherNode, otherPortId, otherPorts, hasOtherComp);

        const gpx = gb.netPortX;
        const gpy = gb.netPortY;

        const dx = other.x - gpx;
        const baseDist = Math.max(60, Math.abs(dx) * 0.45);

        let gpCtrlDx: number;
        let otherCtrlDx: number;

        if (dx >= 0) {
          gpCtrlDx = baseDist;
          otherCtrlDx = -baseDist;
        } else {
          gpCtrlDx = -baseDist;
          otherCtrlDx = baseDist;
        }

        const path = isSource
          ? `M ${gpx} ${gpy} C ${gpx + gpCtrlDx} ${gpy}, ${other.x + otherCtrlDx} ${other.y}, ${other.x} ${other.y}`
          : `M ${other.x} ${other.y} C ${other.x + otherCtrlDx} ${other.y}, ${gpx + gpCtrlDx} ${gpy}, ${gpx} ${gpy}`;

        return (
          <g key={edge.id} className="group/edge" style={{ cursor: "pointer" }}>
            <path d={path} fill="none" stroke="transparent" strokeWidth={14}
              onClick={(e) => { e.stopPropagation(); onDeleteEdge(edge.id); }}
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
          <path
            d={path} fill="none" stroke="transparent" strokeWidth={14}
            onClick={(e) => { e.stopPropagation(); onDeleteEdge(edge.id); }}
            style={{ cursor: "pointer" }}
          />
          <path
            d={path} fill="none" stroke={stroke} strokeWidth={2}
            strokeDasharray={strokeDash} opacity={0.7} className="pointer-events-none"
          />
          <path
            d={path} fill="none" stroke="#ef4444" strokeWidth={3} opacity={0}
            className="pointer-events-none group-hover/edge:opacity-40 transition-opacity"
          />
        </g>
      );
    });
  }

  function renderDrawingEdge() {
    if (!drawingEdge) return null;

    // Group network port source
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

    const isSnapped = !!snapTarget;
    const tgt = isSnapped
      ? { x: snapTarget!.x, y: snapTarget!.y }
      : { x: drawingEdge.mouseX, y: drawingEdge.mouseY };

    const dx = tgt.x - src.x;
    const dist = Math.max(40, Math.abs(dx) * 0.5);
    const srcDx = src.side === "right" ? dist : -dist;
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
        {isSnapped && (
          <>
            <circle
              cx={tgt.x} cy={tgt.y} r={10}
              fill="none" stroke="#22c55e" strokeWidth={2} opacity={0.6}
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
    <svg
      className="absolute top-0 left-0 overflow-visible"
      style={{ width: 1, height: 1, pointerEvents: "none" }}
    >
      <g style={{ pointerEvents: "auto" }}>
        {renderEdges()}
      </g>
      {renderDrawingEdge()}
    </svg>
  );
});