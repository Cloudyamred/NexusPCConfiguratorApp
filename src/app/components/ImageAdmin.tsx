import { useState, useEffect, useCallback } from "react";
import { getImageCatalog, applyImageClassification, type ImageCatalogItem } from "./api";
import { ArrowLeft, Check, Loader2, ImageIcon, Tag, RefreshCw, Zap } from "lucide-react";
import { useNavigate } from "react-router";

const CATEGORIES = [
  "cpu", "motherboard", "gpu", "ram", "storage", "psu", "case",
  "cpu_cooler", "case_fan", "rgb", "monitor", "keyboard", "mouse", "router",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  cpu: "CPU", motherboard: "Motherboard", gpu: "GPU", ram: "RAM",
  storage: "Storage", psu: "PSU", case: "PC Case", cpu_cooler: "CPU Cooler",
  case_fan: "Case Fan", rgb: "RGB", monitor: "Monitor", keyboard: "Keyboard",
  mouse: "Mouse", router: "Router",
};

interface EditState {
  brand: string;
  type: string;
  category: string;
}

export default function ImageAdmin() {
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<ImageCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Record<string, EditState>>({});
  const [applying, setApplying] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [filterView, setFilterView] = useState<"all" | "unclassified" | "classified">("all");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const items = await getImageCatalog();
      setCatalog(items);
      // Seed edit state from existing metadata
      const editMap: Record<string, EditState> = {};
      items.forEach((item) => {
        editMap[item.filename] = {
          brand: item.meta?.brand || "",
          type: item.meta?.type || "",
          category: item.meta?.category || guessCategory(item.filename),
        };
      });
      setEdits(editMap);
    } catch (e) {
      console.error("Catalog fetch error:", e);
      addLog("Failed to load catalog");
    }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const addLog = (msg: string) => setLog((p) => [msg, ...p].slice(0, 30));

  // Try to guess category from filename
  function guessCategory(filename: string): string {
    const lower = filename.toLowerCase();
    for (const cat of CATEGORIES) {
      if (lower.startsWith(cat + ".") || lower.startsWith(cat + "_") || lower.includes(cat)) {
        return cat;
      }
    }
    // Common keyword guesses
    if (lower.includes("processor") || lower.includes("ryzen") || lower.includes("intel") || lower.includes("core")) return "cpu";
    if (lower.includes("mobo") || lower.includes("motherboard") || lower.includes("b550") || lower.includes("z790") || lower.includes("x670")) return "motherboard";
    if (lower.includes("rtx") || lower.includes("radeon") || lower.includes("geforce") || lower.includes("graphics")) return "gpu";
    if (lower.includes("memory") || lower.includes("ddr") || lower.includes("dimm")) return "ram";
    if (lower.includes("ssd") || lower.includes("nvme") || lower.includes("hdd") || lower.includes("drive")) return "storage";
    if (lower.includes("power") || lower.includes("psu") || lower.includes("supply") || lower.includes("watt")) return "psu";
    if (lower.includes("tower") || lower.includes("chassis") || lower.includes("enclosure")) return "case";
    if (lower.includes("cooler") || lower.includes("heatsink") || lower.includes("aio") || lower.includes("noctua")) return "cpu_cooler";
    if (lower.includes("fan") || lower.includes("ventil")) return "case_fan";
    if (lower.includes("led") || lower.includes("strip") || lower.includes("argb")) return "rgb";
    if (lower.includes("display") || lower.includes("monitor") || lower.includes("screen")) return "monitor";
    if (lower.includes("keyboard") || lower.includes("keeb") || lower.includes("mechanical")) return "keyboard";
    if (lower.includes("mouse") || lower.includes("deathadder") || lower.includes("viper")) return "mouse";
    if (lower.includes("router") || lower.includes("wifi") || lower.includes("nighthawk") || lower.includes("archer")) return "router";
    return "";
  }

  const handleApply = async (filename: string) => {
    const edit = edits[filename];
    if (!edit || !edit.category) {
      addLog(`No category set for "${filename}"`);
      return;
    }
    setApplying(filename);
    try {
      const res = await applyImageClassification(filename, edit.brand, edit.type, edit.category);
      if (res.status === "ok") {
        addLog(`Applied: "${filename}" -> ${edit.category} [${edit.brand || "?"} / ${edit.type || "?"}]`);
        // Refresh after a short delay to allow backend rename to complete
        setTimeout(refresh, 800);
      } else {
        addLog(`Failed: ${res.message}`);
      }
    } catch (e: any) {
      addLog(`Error: ${e.message}`);
    }
    setApplying(null);
  };

  const updateEdit = (filename: string, field: keyof EditState, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [filename]: { ...prev[filename], [field]: value },
    }));
  };

  // Filter items
  const filtered = catalog.filter((item) => {
    if (filterView === "classified") return !!item.meta?.category;
    if (filterView === "unclassified") return !item.meta?.category;
    return true;
  });

  const classifiedCount = catalog.filter((i) => !!i.meta?.category).length;
  const unclassifiedCount = catalog.length - classifiedCount;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #011a21 0%, #022d38 50%, #01222b 100%)" }}>
      {/* Header */}
      <div className="sticky top-0 z-10 backdrop-blur-xl" style={{ background: "rgba(2,45,56,0.85)", borderBottom: "1px solid rgba(0,128,128,0.2)" }}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate("/sandbox")}
            className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg transition-colors hover:bg-white/5"
            style={{ color: "var(--nx-accent-bright, #5eead4)" }}
          >
            <ArrowLeft className="w-4 h-4" />
            Sandbox
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5" style={{ color: "#00c3e8" }} />
              Image Classifier
            </h1>
            <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.4)" }}>
              Classify product images with brand, type, and category. Apply to rename and map them.
            </p>
          </div>
          <button
            onClick={() => navigate("/admin/icecat")}
            className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg font-semibold transition-all hover:scale-105"
            style={{ background: "rgba(168,85,247,0.15)", color: "#c084fc", border: "1px solid rgba(168,85,247,0.3)" }}
          >
            <Zap className="w-3.5 h-3.5" />
            Icecat Search
          </button>
          <button
            onClick={refresh}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg font-semibold transition-all hover:scale-105"
            style={{ background: "rgba(0,195,232,0.15)", color: "#00c3e8", border: "1px solid rgba(0,195,232,0.3)" }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Stats + Filter */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg" style={{ background: "rgba(0,128,128,0.12)", border: "1px solid rgba(0,128,128,0.2)", color: "#5eead4" }}>
            {catalog.length} files
          </div>
          <div className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg" style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)", color: "#4ade80" }}>
            {classifiedCount} classified
          </div>
          <div className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg" style={{ background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.2)", color: "#fbbf24" }}>
            {unclassifiedCount} pending
          </div>
          <div className="flex-1" />
          <div className="flex rounded-lg overflow-hidden" style={{ border: "1px solid rgba(0,128,128,0.2)" }}>
            {(["all", "unclassified", "classified"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setFilterView(v)}
                className="text-xs px-3 py-1.5 capitalize transition-colors"
                style={{
                  background: filterView === v ? "rgba(0,195,232,0.2)" : "transparent",
                  color: filterView === v ? "#00c3e8" : "rgba(255,255,255,0.5)",
                }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 gap-3">
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: "#00c3e8" }} />
            <span className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>Loading catalog...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <ImageIcon className="w-10 h-10 mx-auto mb-3" style={{ color: "rgba(255,255,255,0.15)" }} />
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              {catalog.length === 0 ? "No files in bucket. Upload images via Supabase Dashboard." : "No images match this filter."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const edit = edits[item.filename] || { brand: "", type: "", category: "" };
              const isClassified = !!item.meta?.category;
              const isApplying = applying === item.filename;

              return (
                <div
                  key={item.filename}
                  className="rounded-xl overflow-hidden transition-all"
                  style={{
                    background: "linear-gradient(180deg, #05404f 0%, #022d38 100%)",
                    border: isClassified ? "1px solid rgba(34,197,94,0.3)" : "1px solid rgba(0,128,128,0.2)",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                  }}
                >
                  {/* Image preview */}
                  <div
                    className="relative w-full bg-white"
                    style={{ paddingBottom: "75%" }}
                  >
                    {item.signedUrl ? (
                      <img
                        src={item.signedUrl}
                        alt={item.filename}
                        className="absolute inset-3 w-[calc(100%-24px)] h-[calc(100%-24px)] object-contain"
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.15)" }}>
                        <ImageIcon className="w-8 h-8" style={{ color: "rgba(255,255,255,0.15)" }} />
                      </div>
                    )}
                    {/* Status badge */}
                    {isClassified && (
                      <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold" style={{ background: "rgba(34,197,94,0.9)", color: "#fff" }}>
                        <Check className="w-3 h-3" />
                        {item.meta?.category}
                      </div>
                    )}
                  </div>

                  {/* Filename */}
                  <div className="px-3 pt-2.5 pb-1.5">
                    <code className="text-[11px] font-mono block truncate" style={{ color: isClassified ? "#5eead4" : "#fbbf24" }}>
                      {item.filename}
                    </code>
                  </div>

                  {/* Classification fields */}
                  <div className="px-3 pb-3 space-y-2">
                    {/* Brand */}
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-semibold w-14 shrink-0" style={{ color: "rgba(255,255,255,0.5)" }}>Brand</label>
                      <input
                        type="text"
                        value={edit.brand}
                        onChange={(e) => updateEdit(item.filename, "brand", e.target.value)}
                        placeholder="e.g. ASUS, Corsair..."
                        className="flex-1 text-[11px] px-2 py-1 rounded outline-none"
                        style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,128,128,0.15)", color: "#fff" }}
                      />
                    </div>

                    {/* Type */}
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-semibold w-14 shrink-0" style={{ color: "rgba(255,255,255,0.5)" }}>Type</label>
                      <input
                        type="text"
                        value={edit.type}
                        onChange={(e) => updateEdit(item.filename, "type", e.target.value)}
                        placeholder="e.g. ATX, Tower, AIO..."
                        className="flex-1 text-[11px] px-2 py-1 rounded outline-none"
                        style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,128,128,0.15)", color: "#fff" }}
                      />
                    </div>

                    {/* Category */}
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-semibold w-14 shrink-0" style={{ color: "rgba(255,255,255,0.5)" }}>
                        <Tag className="w-3 h-3 inline mr-0.5" />
                        Cat.
                      </label>
                      <select
                        value={edit.category}
                        onChange={(e) => updateEdit(item.filename, "category", e.target.value)}
                        className="flex-1 text-[11px] px-2 py-1 rounded cursor-pointer outline-none"
                        style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,128,128,0.15)", color: edit.category ? "#5eead4" : "rgba(255,255,255,0.4)" }}
                      >
                        <option value="">Select category...</option>
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                        ))}
                      </select>
                    </div>

                    {/* Apply button */}
                    <button
                      onClick={() => handleApply(item.filename)}
                      disabled={!edit.category || isApplying}
                      className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-1.5 rounded-lg transition-all disabled:opacity-30"
                      style={{
                        background: edit.category ? "rgba(0,195,232,0.2)" : "rgba(255,255,255,0.05)",
                        color: edit.category ? "#00c3e8" : "rgba(255,255,255,0.3)",
                        border: `1px solid ${edit.category ? "rgba(0,195,232,0.3)" : "rgba(255,255,255,0.05)"}`,
                      }}
                    >
                      {isApplying ? (
                        <><Loader2 className="w-3 h-3 animate-spin" /> Applying...</>
                      ) : (
                        <><Check className="w-3 h-3" /> Apply & Rename</>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Activity log */}
        {log.length > 0 && (
          <div className="mt-8 p-4 rounded-xl space-y-1" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(0,128,128,0.15)" }}>
            <p className="text-xs font-semibold mb-2" style={{ color: "#00c3e8" }}>Activity Log</p>
            {log.map((entry, i) => (
              <div key={i} className="text-[11px] font-mono" style={{ color: "rgba(255,255,255,0.5)" }}>
                {entry}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}