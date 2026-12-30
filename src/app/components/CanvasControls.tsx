import { memo } from "react";
import {
  Maximize2, Keyboard, Undo2, Redo2, Save, FolderOpen,
  Trash2, X as XIcon, Plus, LayoutGrid, ImageIcon,
} from "lucide-react";

interface SavedBuild {
  id: string;
  name: string;
  nodeCount: number;
  createdAt: string;
}

interface CanvasControlsProps {
  zoom: number;
  canUndo: boolean;
  canRedo: boolean;
  showShortcuts: boolean;
  saveLoadOpen: boolean;
  saveName: string;
  saveLoading: boolean;
  saveMessage: string | null;
  savedBuilds: SavedBuild[];
  nodeCount: number;
  onFitToView: () => void;
  onTidy: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleShortcuts: () => void;
  onToggleSaveLoad: () => void;
  onSaveNameChange: (name: string) => void;
  onSaveBuild: () => void;
  onLoadBuild: (buildId: string) => void;
  onDeleteBuild: (buildId: string) => void;
  onCloseSaveLoad: () => void;
  onAddComponent: (e: React.MouseEvent) => void;
  onOpenImageManager?: () => void;
}

export const CanvasControls = memo(function CanvasControls({
  zoom,
  canUndo,
  canRedo,
  showShortcuts,
  saveLoadOpen,
  saveName,
  saveLoading,
  saveMessage,
  savedBuilds,
  nodeCount,
  onFitToView,
  onTidy,
  onUndo,
  onRedo,
  onToggleShortcuts,
  onToggleSaveLoad,
  onSaveNameChange,
  onSaveBuild,
  onLoadBuild,
  onDeleteBuild,
  onCloseSaveLoad,
  onAddComponent,
  onOpenImageManager,
}: CanvasControlsProps) {
  return (
    <>
      {/* Top-left controls — merged island */}
      <div
        className="absolute top-4 left-4 z-20 flex items-center select-none rounded-xl overflow-hidden"
        style={{
          background: "linear-gradient(180deg, #05404f, #022d38)",
          border: "1px solid var(--nx-border)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)",
        }}
      >
        {/* Zoom indicator */}
        <div className="px-3 py-1.5 text-[10px] font-mono text-white">
          {Math.round(zoom * 100)}%
        </div>

        <div className="w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Fit to view */}
        <button
          onClick={onFitToView}
          className="px-2 py-1.5 transition-colors hover:bg-white/5"
          style={{ color: "var(--nx-text-muted)" }}
          title="Fit to View (F)"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Tidy auto-layout */}
        <button
          onClick={onTidy}
          disabled={nodeCount === 0}
          className="px-2 py-1.5 transition-colors hover:bg-white/5 disabled:opacity-25 disabled:pointer-events-none"
          style={{ color: "var(--nx-text-muted)" }}
          title="Tidy Layout (T)"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Undo */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="px-2 py-1.5 transition-colors hover:bg-white/5 disabled:opacity-25 disabled:pointer-events-none"
          style={{ color: "var(--nx-text-muted)" }}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        {/* Redo */}
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="px-2 py-1.5 transition-colors hover:bg-white/5 disabled:opacity-25 disabled:pointer-events-none"
          style={{ color: "var(--nx-text-muted)" }}
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {/* Divider — desktop only */}
        <div className="hidden md:block w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Shortcuts help — desktop only */}
        <button
          onClick={onToggleShortcuts}
          className="hidden md:block px-2 py-1.5 transition-colors hover:bg-white/5"
          style={{ color: "var(--nx-text-muted)" }}
          title="Keyboard Shortcuts (?)"
        >
          <Keyboard className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* Save / Load */}
        <button
          onClick={onToggleSaveLoad}
          className="px-2 py-1.5 transition-colors hover:bg-white/5"
          style={{ color: saveLoadOpen ? "#5eead4" : "var(--nx-text-muted)" }}
          title="Save / Load Builds"
        >
          <Save className="w-3.5 h-3.5" />
        </button>

        {/* Divider — desktop only */}
        <div className="hidden md:block w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* + Add Component */}
        <button
          onClick={onAddComponent}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold transition-colors hover:brightness-110"
          style={{ background: "rgba(0,128,128,0.2)", color: "#5eead4" }}
          title="Add Component"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Component</span>
        </button>

        {/* Divider — desktop only */}
        <div className="hidden md:block w-px h-4" style={{ background: "var(--nx-border)" }} />

        {/* + Add Image */}
        {onOpenImageManager && (
          <button
            onClick={onOpenImageManager}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold transition-colors hover:brightness-110"
            style={{ background: "rgba(0,128,128,0.2)", color: "#5eead4" }}
            title="Add Image"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Add Image</span>
          </button>
        )}
      </div>

      {/* Shortcuts popup */}
      {showShortcuts && (
        <div
          className="absolute top-14 left-4 z-30 rounded-xl p-3 min-w-[200px] backdrop-blur-sm"
          style={{
            background: "linear-gradient(180deg, #05404f, #022d38)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider mb-2"
            style={{ color: "var(--nx-accent-bright)" }}
          >
            Keyboard Shortcuts
          </div>
          <div className="space-y-1.5">
            {[
              ["Ctrl+Z", "Undo"],
              ["Ctrl+Shift+Z", "Redo"],
              ["F", "Fit to View"],
              ["T", "Tidy Layout"],
              ["D", "Toggle Dashboard"],
              ["+/-", "Zoom In / Out"],
              ["Ctrl+0", "Reset Zoom"],
              ["?", "Toggle Shortcuts"],
              ["Esc", "Close / Deselect"],
              ["Scroll", "Zoom at Cursor"],
              ["Drag", "Pan Canvas"],
              ["Shift+Drag", "Marquee Select"],
              ["Shift+Click", "Toggle Select"],
              ["Del", "Delete Selected"],
            ].map(([key, desc]) => (
              <div key={key} className="flex justify-between gap-4 text-[10px]">
                <kbd
                  className="rounded px-1.5 py-0.5 font-mono text-[9px]"
                  style={{
                    background: "var(--nx-card-solid)",
                    border: "1px solid var(--nx-border-subtle)",
                    color: "var(--nx-text-secondary)",
                  }}
                >
                  {key}
                </kbd>
                <span style={{ color: "var(--nx-text-faint)" }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Save / Load panel */}
      {saveLoadOpen && (
        <div
          className="absolute top-14 left-4 z-30 rounded-xl p-3 w-[280px] backdrop-blur-sm"
          style={{
            background: "linear-gradient(180deg, #05404f, #022d38)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: "var(--nx-accent-bright)" }}
            >
              Save / Load Builds
            </div>
            <button
              onClick={onCloseSaveLoad}
              className="text-gray-500 hover:text-white transition-colors"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Save section */}
          <div className="flex gap-1.5 mb-3">
            <input
              type="text"
              value={saveName}
              onChange={(e) => onSaveNameChange(e.target.value)}
              onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") onSaveBuild(); }}
              placeholder="Build name..."
              className="flex-1 px-2 py-1.5 rounded-lg text-xs outline-none"
              style={{
                background: "rgba(0,0,0,0.25)",
                border: "1px solid var(--nx-border)",
                color: "var(--nx-text-secondary)",
              }}
            />
            <button
              onClick={onSaveBuild}
              disabled={saveLoading || nodeCount === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-colors hover:brightness-110 disabled:opacity-40"
              style={{ background: "rgba(0,128,128,0.3)", color: "#5eead4" }}
            >
              <Save className="w-3 h-3" />
              Save
            </button>
          </div>

          {/* Status message */}
          {saveMessage && (
            <div
              className="text-[10px] mb-2 px-1"
              style={{
                color: saveMessage.startsWith("Error") || saveMessage.startsWith("Save failed")
                  ? "#f87171"
                  : "#5eead4",
              }}
            >
              {saveMessage}
            </div>
          )}

          {/* Saved builds list */}
          <div
            className="text-[9px] uppercase tracking-wider mb-1.5 flex items-center gap-1"
            style={{ color: "var(--nx-text-faint)" }}
          >
            <FolderOpen className="w-3 h-3" /> Saved Builds ({savedBuilds.length})
          </div>

          {savedBuilds.length === 0 ? (
            <div className="text-[10px] px-1 py-2" style={{ color: "var(--nx-text-faint)" }}>
              No saved builds yet.
            </div>
          ) : (
            <div className="max-h-[200px] overflow-y-auto space-y-1 pr-0.5" style={{ scrollbarWidth: "thin" }}>
              {savedBuilds.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors group hover:bg-white/5"
                  style={{ border: "1px solid var(--nx-border)" }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white font-medium truncate">{b.name}</div>
                    <div className="text-[9px]" style={{ color: "var(--nx-text-faint)" }}>
                      {b.nodeCount} nodes &middot; {new Date(b.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    onClick={() => onLoadBuild(b.id)}
                    disabled={saveLoading}
                    className="shrink-0 px-2 py-1 rounded text-[9px] font-semibold transition-colors hover:brightness-110"
                    style={{ background: "rgba(0,128,128,0.25)", color: "#5eead4" }}
                    title="Load this build"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => onDeleteBuild(b.id)}
                    className="shrink-0 p-1 rounded text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete this build"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
});