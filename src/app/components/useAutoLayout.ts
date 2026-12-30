import { useCallback } from "react";
import { getNodePorts, NODE_WIDTH, NODE_HEADER_HEIGHT, type PCNodeState } from "./PCNode";
import { findAllGroups, findConnectedGroup } from "./useCanvasGestures";
import type { EdgeState } from "./canvasTypes";

// ── Layout constants ──
const COL_GAP = 140; // horizontal gap between columns
const ROW_GAP = 40;  // vertical gap between rows within a column
const GROUP_GAP = 300; // horizontal gap between separate build groups

/**
 * Estimate height of a node card (mirrors what canvas rendering uses).
 */
function nodeHeight(node: PCNodeState): number {
  return node.selectedComponentId
    ? NODE_HEADER_HEIGHT + 200
    : NODE_HEADER_HEIGHT + 100;
}

/**
 * Compute tidy BFS tree positions for all nodes.
 *
 * Algorithm:
 * 1. Find connected build groups (non-router).
 * 2. For each group, pick the motherboard (or first node) as anchor.
 * 3. BFS from anchor; the port-side on the *parent* determines whether
 *    the child is placed to the left (col−1) or right (col+1).
 * 4. Within each column, nodes are stacked vertically.
 * 5. Separate groups are laid out side-by-side with GROUP_GAP.
 * 6. Router nodes are placed in a row below all build groups.
 * 7. Solo (ungrouped, non-router) nodes fill remaining space to the right.
 */
export function computeTidyLayout(
  nodes: PCNodeState[],
  edges: EdgeState[]
): { positions: Record<string, { x: number; y: number }>; order: Record<string, number> } {
  const positions: Record<string, { x: number; y: number }> = {};
  const order: Record<string, number> = {};
  let orderIndex = 0;
  const groups = findAllGroups(nodes, edges);
  const groupedIds = new Set(groups.flat());

  let globalOffsetX = 0;
  let globalMaxY = 0;

  // ── Lay out each connected build group ──
  for (const group of groups) {
    // Find anchor: prefer motherboard
    const anchorId =
      group.find((id) => nodes.find((n) => n.id === id && n.category === "motherboard")) ||
      group[0];

    // BFS traversal tracking col/row
    const colMap = new Map<string, number>(); // nodeId → column
    const visited = new Set<string>();
    const queue: string[] = [anchorId];
    colMap.set(anchorId, 0);
    visited.add(anchorId);
    order[anchorId] = orderIndex++;

    while (queue.length > 0) {
      const parentId = queue.shift()!;
      const parentNode = nodes.find((n) => n.id === parentId);
      if (!parentNode) continue;
      const parentCol = colMap.get(parentId) ?? 0;

      // Find edges from this node to unvisited neighbors in this group
      for (const edge of edges) {
        // Skip group-network edges
        if (edge.sourcePortId === "group-network" || edge.targetPortId === "group-network")
          continue;

        let neighborId: string | null = null;
        let parentPortId: string | null = null;

        if (edge.sourceNodeId === parentId && group.includes(edge.targetNodeId)) {
          neighborId = edge.targetNodeId;
          parentPortId = edge.sourcePortId;
        } else if (edge.targetNodeId === parentId && group.includes(edge.sourceNodeId)) {
          neighborId = edge.sourceNodeId;
          parentPortId = edge.targetPortId;
        }

        if (!neighborId || visited.has(neighborId) || !parentPortId) continue;

        // Determine direction: check which side the parent port is on
        const parentPorts = getNodePorts(parentNode.category, parentNode.subType);
        const port = parentPorts.find((p) => p.id === parentPortId);
        const direction = port?.side === "right" ? 1 : -1;

        colMap.set(neighborId, parentCol + direction);
        visited.add(neighborId);
        queue.push(neighborId);
        order[neighborId] = orderIndex++;
      }
    }

    // Handle any group members not reached by BFS (disconnected within group — rare)
    for (const nid of group) {
      if (!visited.has(nid)) {
        colMap.set(nid, 0);
        visited.add(nid);
        order[nid] = orderIndex++;
      }
    }

    // ── Collect nodes by column ──
    const columns = new Map<number, string[]>();
    for (const [nodeId, col] of colMap) {
      if (!columns.has(col)) columns.set(col, []);
      columns.get(col)!.push(nodeId);
    }

    // Sort column keys
    const sortedCols = [...columns.keys()].sort((a, b) => a - b);
    const minCol = sortedCols[0] ?? 0;

    // ── Assign positions ──
    // X: column index mapped to pixel offset
    // Y: stack within column, centered around 0
    const colWidth = NODE_WIDTH + COL_GAP;

    // First pass: compute the max vertical extent to center groups later
    let groupMaxY = 0;

    for (const col of sortedCols) {
      const colNodes = columns.get(col)!;
      let y = 0;
      for (const nodeId of colNodes) {
        const node = nodes.find((n) => n.id === nodeId);
        if (!node) continue;
        const h = nodeHeight(node);
        y += h + ROW_GAP;
      }
      groupMaxY = Math.max(groupMaxY, y - ROW_GAP);
    }

    for (const col of sortedCols) {
      const colNodes = columns.get(col)!;
      const colX = globalOffsetX + (col - minCol) * colWidth;

      // Compute total height of this column
      let totalH = 0;
      colNodes.forEach((nid) => {
        const node = nodes.find((n) => n.id === nid);
        if (node) totalH += nodeHeight(node) + ROW_GAP;
      });
      totalH -= ROW_GAP; // remove trailing gap

      // Center vertically relative to the tallest column
      let y = (groupMaxY - totalH) / 2;

      for (const nodeId of colNodes) {
        const node = nodes.find((n) => n.id === nodeId);
        if (!node) continue;
        positions[nodeId] = { x: colX, y };
        y += nodeHeight(node) + ROW_GAP;
      }
    }

    // Track the rightmost extent
    const maxCol = sortedCols[sortedCols.length - 1] ?? 0;
    const groupWidth = (maxCol - minCol + 1) * colWidth;
    globalOffsetX += groupWidth + GROUP_GAP;
    globalMaxY = Math.max(globalMaxY, groupMaxY);
  }

  // ── Solo (ungrouped, non-router) nodes → row to the right ──
  const soloNodes = nodes.filter(
    (n) => !groupedIds.has(n.id) && n.category !== "router"
  );
  if (soloNodes.length > 0) {
    let x = globalOffsetX;
    let y = 0;
    for (const node of soloNodes) {
      positions[node.id] = { x, y };
      order[node.id] = orderIndex++;
      x += NODE_WIDTH + COL_GAP;
    }
    globalOffsetX = x + GROUP_GAP;
  }

  // ── Router nodes → row below all build groups ──
  const routerNodes = nodes.filter((n) => n.category === "router");
  if (routerNodes.length > 0) {
    const routerY = globalMaxY + 200;
    // Try to center routers horizontally relative to the builds
    const totalRouterWidth =
      routerNodes.length * NODE_WIDTH + (routerNodes.length - 1) * COL_GAP;
    let rx = Math.max(0, (globalOffsetX - GROUP_GAP - totalRouterWidth) / 2);

    for (const router of routerNodes) {
      positions[router.id] = { x: rx, y: routerY };
      order[router.id] = orderIndex++;
      rx += NODE_WIDTH + COL_GAP;
    }
  }

  return { positions, order };
}

/**
 * Hook returning a callback that computes tidy layout and
 * applies positions via setNodes.
 */
export function useAutoLayout(
  nodesRef: React.MutableRefObject<PCNodeState[]>,
  edgesRef: React.MutableRefObject<EdgeState[]>,
  setNodes: React.Dispatch<React.SetStateAction<PCNodeState[]>>,
  pushUndo: () => void
) {
  return useCallback((): Record<string, number> => {
    const currentNodes = nodesRef.current;
    const currentEdges = edgesRef.current;
    if (currentNodes.length === 0) return {};

    pushUndo();
    const { positions, order } = computeTidyLayout(currentNodes, currentEdges);

    setNodes((prev) =>
      prev.map((n) => {
        const pos = positions[n.id];
        if (pos) return { ...n, x: pos.x, y: pos.y };
        return n;
      })
    );

    return order;
  }, [nodesRef, edgesRef, setNodes, pushUndo]);
}