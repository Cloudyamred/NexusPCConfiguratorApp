import { useState, useEffect } from "react";
import { getRawProductFiles, renameProductFile } from "./api";

const CATEGORIES = [
  "cpu", "motherboard", "gpu", "ram", "storage", "psu", "case",
  "cpu_cooler", "case_fan", "rgb", "monitor", "keyboard", "mouse", "router",
];

export default function ImageAdmin() {
  const [files, setFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const refresh = async () => {
    setLoading(true);
    try {
      const f = await getRawProductFiles();
      setFiles(f);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { refresh(); }, []);

  const handleRename = async (oldName: string, category: string) => {
    const ext = oldName.split(".").pop() || "png";
    const newName = `${category}.${ext}`;
    if (oldName === newName) {
      setLog((p) => [...p, `⚡ "${oldName}" is already named correctly`]);
      return;
    }
    setRenaming(oldName);
    try {
      const res = await renameProductFile(oldName, newName);
      if (res.status === "ok") {
        setLog((p) => [...p, `✅ "${oldName}" → "${newName}"`]);
      } else {
        setLog((p) => [...p, `❌ Failed: ${res.message}`]);
      }
    } catch (e: any) {
      setLog((p) => [...p, `❌ Error: ${e.message}`]);
    }
    setRenaming(null);
    refresh();
  };

  return (
    <div className="min-h-screen p-8" style={{ background: "var(--nx-bg)", color: "var(--nx-text)" }}>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--nx-accent)" }}>
          Image Admin — Rename Files
        </h1>
        <p className="text-sm mb-6 opacity-60">
          Assign each uploaded file to a category. This renames it in Supabase Storage.
        </p>

        <button
          onClick={refresh}
          className="mb-6 px-4 py-2 rounded text-sm font-semibold"
          style={{ background: "var(--nx-accent)", color: "#000" }}
        >
          Refresh File List
        </button>

        {loading ? (
          <p className="opacity-50">Loading files...</p>
        ) : files.length === 0 ? (
          <p className="opacity-50">No files in bucket. Upload images via Supabase Dashboard first.</p>
        ) : (
          <div className="space-y-3">
            {files.map((f) => {
              const alreadyMapped = CATEGORIES.find((c) => f.startsWith(c + "."));
              return (
                <div
                  key={f}
                  className="flex items-center gap-3 p-3 rounded-lg"
                  style={{ background: "var(--nx-surface)", border: "1px solid var(--nx-border)" }}
                >
                  <code className="flex-1 text-sm font-mono truncate" style={{ color: alreadyMapped ? "#5eead4" : "#fbbf24" }}>
                    {f}
                  </code>

                  {alreadyMapped ? (
                    <span className="text-xs px-2 py-1 rounded" style={{ background: "rgba(94,234,212,0.15)", color: "#5eead4" }}>
                      ✓ {alreadyMapped}
                    </span>
                  ) : (
                    <select
                      className="text-xs rounded px-2 py-1 cursor-pointer"
                      style={{ background: "var(--nx-bg)", color: "var(--nx-text)", border: "1px solid var(--nx-border)" }}
                      defaultValue=""
                      disabled={renaming === f}
                      onChange={(e) => {
                        if (e.target.value) handleRename(f, e.target.value);
                      }}
                    >
                      <option value="" disabled>
                        Assign category...
                      </option>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}

                  {renaming === f && <span className="text-xs opacity-50 animate-pulse">Renaming...</span>}
                </div>
              );
            })}
          </div>
        )}

        {log.length > 0 && (
          <div className="mt-8 p-4 rounded-lg space-y-1 text-xs font-mono" style={{ background: "#0a0a0a", border: "1px solid var(--nx-border)" }}>
            <p className="font-semibold text-sm mb-2" style={{ color: "var(--nx-accent)" }}>Log</p>
            {log.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        )}

        <div className="mt-8">
          <a href="/" className="text-sm underline" style={{ color: "var(--nx-accent)" }}>
            ← Back to Sandbox
          </a>
        </div>
      </div>
    </div>
  );
}
