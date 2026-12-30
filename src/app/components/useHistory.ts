/**
 * useHistory — Undo / Redo hook for Nexus PC
 *
 * Stores snapshots of the canvas state (nodes, edges, component map).
 * Exposes pushState, undo, redo, canUndo, canRedo.
 * Capped at MAX_HISTORY entries.
 */
import { useCallback, useRef, useState } from "react";
import type { PCNodeState } from "./PCNode";

interface EdgeState {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  compatible: boolean | null;
}

export interface HistorySnapshot {
  nodes: PCNodeState[];
  edges: EdgeState[];
  componentMap: Record<string, string>;
}

const MAX_HISTORY = 50;

export function useHistory() {
  const stackRef = useRef<HistorySnapshot[]>([]);
  const indexRef = useRef(-1);
  // Trigger re-render when stack/index change so canUndo/canRedo stay fresh
  const [, bump] = useState(0);

  /** Deep-clone a snapshot so mutations to nodes/edges arrays don't corrupt history */
  const clone = (s: HistorySnapshot): HistorySnapshot => ({
    nodes: s.nodes.map((n) => ({ ...n })),
    edges: s.edges.map((e) => ({ ...e })),
    componentMap: { ...s.componentMap },
  });

  /** Push the current state onto the stack (call after every meaningful action) */
  const pushState = useCallback((snapshot: HistorySnapshot) => {
    const stack = stackRef.current;
    const idx = indexRef.current;

    // Discard any redo entries beyond current index
    stackRef.current = stack.slice(0, idx + 1);

    stackRef.current.push(clone(snapshot));

    // Cap size
    if (stackRef.current.length > MAX_HISTORY) {
      stackRef.current = stackRef.current.slice(stackRef.current.length - MAX_HISTORY);
    }

    indexRef.current = stackRef.current.length - 1;
    bump((n) => n + 1);
  }, []);

  /** Pop the previous state (undo). Returns the snapshot to restore, or null. */
  const undo = useCallback((): HistorySnapshot | null => {
    if (indexRef.current <= 0) return null;
    indexRef.current -= 1;
    bump((n) => n + 1);
    return clone(stackRef.current[indexRef.current]);
  }, []);

  /** Step forward (redo). Returns the snapshot to restore, or null. */
  const redo = useCallback((): HistorySnapshot | null => {
    if (indexRef.current >= stackRef.current.length - 1) return null;
    indexRef.current += 1;
    bump((n) => n + 1);
    return clone(stackRef.current[indexRef.current]);
  }, []);

  const canUndo = indexRef.current > 0;
  const canRedo = indexRef.current < stackRef.current.length - 1;

  return { pushState, undo, redo, canUndo, canRedo };
}
