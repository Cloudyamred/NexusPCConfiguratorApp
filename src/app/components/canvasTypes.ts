// ── Shared types for the canvas system ──

export interface EdgeState {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  compatible: boolean | null;
}

export interface DrawingEdge {
  sourceNodeId: string;
  sourcePortId: string;
  sourceSide: "left" | "right";
  mouseX: number;
  mouseY: number;
}

export interface SnapTarget {
  nodeId: string;
  portId: string;
  x: number;
  y: number;
  side: "left" | "right";
}

export interface GroupBounds {
  left: number;
  top: number;
  width: number;
  height: number;
  netPortX: number;
  netPortY: number;
}

/** Marquee selection rectangle in screen-space */
export interface SelectionRect {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}