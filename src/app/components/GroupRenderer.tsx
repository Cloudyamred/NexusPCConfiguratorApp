import { memo } from "react";
import { GripHorizontal, Wifi } from "lucide-react";
import type { PCNodeState } from "./PCNode";
import type { EdgeState, GroupBounds } from "./canvasTypes";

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

const CATEGORY_OPTIONS = ["Gaming", "Workstation", "Daily Use"];

export interface GroupMeta {
  name: string;
  category: string;
}

interface GroupRendererProps {
  connectedGroups: string[][];
  nodes: PCNodeState[];
  edges: EdgeState[];
  groupBounds: GroupBounds[];
  groupAnchors: string[];
  groupMeta: Record<string, GroupMeta>;
  editingGroupName: string | null;
  onEditGroupName: (anchor: string | null) => void;
  onGroupMetaChange: (anchor: string, meta: GroupMeta) => void;
  onGroupDragStart: (groupNodeIds: string[], e: React.MouseEvent) => void;
  onGroupNetworkPortMouseDown: (anchorNodeId: string, portX: number, portY: number, e: React.MouseEvent) => void;
  onGroupNetworkPortMouseUp: (anchorNodeId: string) => void;
}

export const GroupRenderer = memo(function GroupRenderer({
  connectedGroups,
  nodes,
  edges,
  groupBounds,
  groupAnchors,
  groupMeta,
  editingGroupName,
  onEditGroupName,
  onGroupMetaChange,
  onGroupDragStart,
  onGroupNetworkPortMouseDown,
  onGroupNetworkPortMouseUp,
}: GroupRendererProps) {
  return (
    <>
      {connectedGroups.map((group, gi) => {
        const groupNodes = group.map((id) => nodes.find((n) => n.id === id)).filter(Boolean) as PCNodeState[];
        if (groupNodes.length < 2) return null;

        const bounds = groupBounds[gi];
        if (!bounds) return null;
        const anchor = groupAnchors[gi];
        const meta = groupMeta[anchor] || { name: `Build ${gi + 1}`, category: "" };
        const colorIdx = gi % GROUP_COLORS.length;
        const borderColor = GROUP_BORDER_COLORS[colorIdx];
        const accentColor = borderColor.replace("0.2", "0.7");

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
              data-group-drag={group.join(",")}
              style={{
                background: borderColor.replace("0.2", "0.1"),
                borderBottom: `1px solid ${borderColor}`,
                pointerEvents: "auto",
                cursor: "grab",
              }}
              onMouseDown={(e) => onGroupDragStart(group, e)}
            >
              <GripHorizontal className="w-4 h-4 shrink-0" style={{ color: accentColor }} />

              {editingGroupName === anchor ? (
                <input
                  autoFocus
                  className="bg-gray-900/50 border border-gray-600 rounded px-1.5 outline-none text-sm font-bold min-w-[60px] flex-1 truncate text-white"
                  value={meta.name}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const words = e.target.value.split(/\s+/);
                    if (words.length > 10) return;
                    onGroupMetaChange(anchor, { ...meta, name: e.target.value });
                  }}
                  onBlur={() => onEditGroupName(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onEditGroupName(null);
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
                    onEditGroupName(anchor);
                  }}
                >
                  {meta.name || "Untitled Build"}
                </span>
              )}

              <select
                className="bg-gray-900/30 text-[10px] border border-gray-600/40 rounded px-1 py-0.5 outline-none cursor-pointer"
                style={{ color: accentColor, opacity: meta.category ? 1 : 0.5 }}
                value={meta.category}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  onGroupMetaChange(anchor, { ...meta, category: e.target.value });
                }}
              >
                <option value="">Category</option>
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Network port */}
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
                onMouseDown={(e) => onGroupNetworkPortMouseDown(anchor, bounds.netPortX, bounds.netPortY, e)}
                onMouseUp={(e) => { e.stopPropagation(); onGroupNetworkPortMouseUp(anchor); }}
              >
                <Wifi className="w-2 h-2" style={{ color: hasNetworkEdge ? "#fff" : "#3b82f6" }} />
              </div>
              <span className="absolute left-5 top-0.5 text-[8px] text-gray-500 whitespace-nowrap pointer-events-none">
                Network
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
});