import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, Download, CheckCircle, XCircle, Loader2, Image as ImageIcon,
  ArrowLeft, Zap, ChevronDown, ChevronRight, ExternalLink, Info,
} from "lucide-react";
import { useNavigate } from "react-router";
import {
  icecatSearchRaw, icecatIndex, icecatDownloadImage,
  type IcecatSearchResult, type IcecatIndexItem,
} from "./api";
import { refreshCategoryImages } from "./PCNode";

const VALID_CATEGORIES = [
  "cpu", "motherboard", "gpu", "ram", "storage", "psu", "case",
  "cpu_cooler", "case_fan", "rgb", "monitor", "keyboard", "mouse", "router",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  cpu: "CPU", motherboard: "Motherboard", gpu: "GPU", ram: "RAM",
  storage: "Storage", psu: "PSU", case: "PC Case", cpu_cooler: "CPU Cooler",
  case_fan: "Case Fan", rgb: "RGB", monitor: "Monitor", keyboard: "Keyboard",
  mouse: "Mouse", router: "Router",
};

// Quick searches now use Index mode (keyword-based, always returns results)
const QUICK_SEARCHES: { cat: string; query: string }[] = [
  { cat: "cpu", query: "Intel Core i9-14900K" },
  { cat: "cpu", query: "AMD Ryzen 9 7950X" },
  { cat: "gpu", query: "ASUS ROG STRIX RTX 4090" },
  { cat: "gpu", query: "MSI GeForce RTX 4070 Ti" },
  { cat: "motherboard", query: "ASUS ROG STRIX Z790" },
  { cat: "motherboard", query: "MSI MAG B650 TOMAHAWK" },
  { cat: "ram", query: "Corsair Vengeance DDR5" },
  { cat: "ram", query: "G.Skill Trident Z5 RGB DDR5" },
  { cat: "storage", query: "Samsung 990 PRO NVMe" },
  { cat: "storage", query: "WD Black SN850X" },
  { cat: "psu", query: "Corsair RM1000x power supply" },
  { cat: "case", query: "NZXT H7 Flow case" },
  { cat: "cpu_cooler", query: "Noctua NH-D15 cooler" },
  { cat: "monitor", query: "ASUS ROG Swift gaming monitor" },
  { cat: "keyboard", query: "Corsair K70 mechanical keyboard" },
  { cat: "mouse", query: "Logitech G502 gaming mouse" },
];

type DownloadStatus = "idle" | "downloading" | "success" | "error";

interface DownloadState {
  status: DownloadStatus;
  message?: string;
}

export default function IcecatAdmin() {
  const navigate = useNavigate();

  // Search state — default to index mode (most reliable for keyword searches)
  const [searchMode, setSearchMode] = useState<"brand" | "index">("index");
  const [brand, setBrand] = useState("");
  const [productCode, setProductCode] = useState("");
  const [freeQuery, setFreeQuery] = useState("");
  const [searching, setSearching] = useState(false);

  // Results
  const [singleResult, setSingleResult] = useState<IcecatSearchResult | null>(null);
  const [indexResults, setIndexResults] = useState<IcecatIndexItem[]>([]);
  const [fallbackMsg, setFallbackMsg] = useState("");
  const [error, setError] = useState("");

  // Download
  const [selectedCategory, setSelectedCategory] = useState<string>("cpu");
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>({});

  // Expanded gallery
  const [galleryOpen, setGalleryOpen] = useState(false);

  const handleSearch = useCallback(async () => {
    setSearching(true);
    setError("");
    setFallbackMsg("");
    setSingleResult(null);
    setIndexResults([]);

    try {
      if (searchMode === "brand") {
        // Exact match via /api/ — may return fallback index results on 404
        const json = await icecatSearchRaw(brand || undefined, productCode || undefined);
        if (json.status === "ok") {
          if (json.fallback && json.indexResults) {
            // Backend auto-fallback: exact match failed, showing index results
            setIndexResults(json.indexResults);
            setFallbackMsg(json.fallbackMessage || "Exact product not found. Showing similar results from index search.");
          } else if (json.data) {
            setSingleResult(json.data);
            if (!json.data.highPic && !json.data.thumbPic) {
              setError("Product found but no images available.");
            }
          } else {
            setError("No product found and no fallback results.");
          }
        } else {
          setError(json.message || "Search failed.");
        }
      } else {
        // Index search (keyword-based, most reliable)
        const results = await icecatIndex(freeQuery, 12);
        setIndexResults(results);
        if (results.length === 0) {
          setError("No results. Try different keywords (brand + model name works best).");
        }
      }
    } catch (err) {
      setError(`Search failed: ${err}`);
    } finally {
      setSearching(false);
    }
  }, [searchMode, brand, productCode, freeQuery]);

  const handleDownload = useCallback(
    async (imageUrl: string, category: string, label: string) => {
      const key = `${category}-${label}`;
      setDownloads((d) => ({ ...d, [key]: { status: "downloading" } }));

      try {
        const result = await icecatDownloadImage(imageUrl, category);
        if (result.status === "ok") {
          setDownloads((d) => ({
            ...d,
            [key]: { status: "success", message: `Saved as ${result.data.filename}` },
          }));
          refreshCategoryImages();
        } else {
          setDownloads((d) => ({
            ...d,
            [key]: { status: "error", message: result.message },
          }));
        }
      } catch (err) {
        setDownloads((d) => ({
          ...d,
          [key]: { status: "error", message: `${err}` },
        }));
      }
    },
    []
  );

  const handleQuickSearch = useCallback(
    (cat: string, query: string) => {
      setSelectedCategory(cat);
      setFreeQuery(query);
      setSearchMode("index");
      // Auto-search
      setTimeout(async () => {
        setSearching(true);
        setError("");
        setFallbackMsg("");
        setSingleResult(null);
        setIndexResults([]);
        try {
          const results = await icecatIndex(query, 12);
          setIndexResults(results);
          if (results.length === 0) setError("No results for this query.");
        } catch (err) {
          setError(`${err}`);
        } finally {
          setSearching(false);
        }
      }, 0);
    },
    []
  );

  return (
    <div className="min-h-screen bg-[#0c0c14] text-white">
      {/* Header */}
      <div className="border-b border-white/10 bg-[#12121e]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate("/admin/images")}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl font-bold">Open Icecat Image Search</h1>
          </div>
          <span className="text-xs text-white/40 ml-auto">
            Powered by live.icecat.biz
          </span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Search Mode Tabs */}
        <div className="flex gap-2">
          {(
            [
              { id: "index" as const, label: "Keyword Search", desc: "Recommended" },
              { id: "brand" as const, label: "Exact MPN Lookup", desc: "Brand + Part #" },
            ]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSearchMode(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                searchMode === tab.id
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : "bg-white/5 text-white/60 hover:bg-white/10 border border-transparent"
              }`}
            >
              {tab.label}
              {tab.desc && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40">
                  {tab.desc}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search Form */}
        <div className="bg-[#16162a] border border-white/10 rounded-xl p-6 space-y-4">
          {searchMode === "brand" ? (
            <>
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Exact MPN lookup requires the <strong>manufacturer's part number</strong> (e.g. "BX8071514900K" for i9-14900K, or "ROG-STRIX-RTX4090-O24G-GAMING" for a GPU).
                  If the exact code isn't found, we'll auto-fallback to keyword search.
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-white/50 mb-1">Brand</label>
                  <input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Intel, ASUS, Samsung"
                    className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/50 mb-1">
                    Manufacturer Part Number (MPN)
                  </label>
                  <input
                    value={productCode}
                    onChange={(e) => setProductCode(e.target.value)}
                    placeholder="e.g. BX8071514900K, MZ-V9P2T0B/AM"
                    className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  />
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs text-white/50 mb-1">
                Search Keywords (brand + product name works best)
              </label>
              <input
                value={freeQuery}
                onChange={(e) => setFreeQuery(e.target.value)}
                placeholder="e.g. ASUS ROG STRIX RTX 4090, Samsung 990 PRO, Corsair Vengeance DDR5"
                className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          )}

          {/* Target category selector + search button */}
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="block text-xs text-white/50 mb-1">
                Target Category (for download)
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-cyan-500/50"
              >
                {VALID_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#16162a]">
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleSearch}
              disabled={searching}
              className="mt-5 px-6 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium flex items-center gap-2 transition-colors"
            >
              {searching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Search Icecat
            </button>
          </div>
        </div>

        {/* Quick Search Chips */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-white/50">Quick Searches (keyword mode)</h3>
          <div className="flex flex-wrap gap-2">
            {QUICK_SEARCHES.map((item, i) => (
              <button
                key={i}
                onClick={() => handleQuickSearch(item.cat, item.query)}
                className="px-3 py-1.5 rounded-full text-xs bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-all flex items-center gap-1.5"
              >
                <span className="text-cyan-400/70">{CATEGORY_LABELS[item.cat]}</span>
                <span className="text-white/30">|</span>
                {item.query}
              </button>
            ))}
          </div>
        </div>

        {/* Fallback message */}
        <AnimatePresence>
          {fallbackMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm flex items-center gap-2"
            >
              <Info className="w-4 h-4 shrink-0" />
              {fallbackMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2"
            >
              <XCircle className="w-4 h-4 shrink-0" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Single Product Result */}
        <AnimatePresence>
          {singleResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="bg-[#16162a] border border-white/10 rounded-xl overflow-hidden"
            >
              <div className="p-6 border-b border-white/10">
                <h3 className="text-lg font-bold text-white">
                  {singleResult.productName || "Unknown Product"}
                </h3>
                <p className="text-sm text-white/50 mt-1">
                  {singleResult.brand} &middot; {singleResult.productCode}
                </p>
              </div>

              <div className="p-6 space-y-4">
                {singleResult.highPic ? (
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-white/60">Main Product Image</h4>
                    <div className="flex items-start gap-6">
                      <div className="w-64 h-64 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                        <img
                          src={singleResult.highPic}
                          alt={singleResult.productName}
                          className="max-w-full max-h-full object-contain"
                          crossOrigin="anonymous"
                        />
                      </div>
                      <div className="flex-1 space-y-3">
                        <ImageUrlRow label="High Res" url={singleResult.highPic} category={selectedCategory} onDownload={handleDownload} downloadState={downloads[`${selectedCategory}-high`]} />
                        {singleResult.lowPic && <ImageUrlRow label="Low Res" url={singleResult.lowPic} category={selectedCategory} onDownload={handleDownload} downloadState={downloads[`${selectedCategory}-low`]} />}
                        {singleResult.thumbPic && <ImageUrlRow label="Thumb" url={singleResult.thumbPic} category={selectedCategory} onDownload={handleDownload} downloadState={downloads[`${selectedCategory}-thumb`]} />}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-white/30">
                    <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No product image available</p>
                  </div>
                )}

                {/* Gallery */}
                {singleResult.gallery.length > 0 && (
                  <div className="space-y-3">
                    <button
                      onClick={() => setGalleryOpen(!galleryOpen)}
                      className="flex items-center gap-2 text-sm font-medium text-white/60 hover:text-white transition-colors"
                    >
                      {galleryOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      Gallery ({singleResult.gallery.length} images)
                    </button>
                    <AnimatePresence>
                      {galleryOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="grid grid-cols-4 gap-3">
                            {singleResult.gallery.map((img, i) => (
                              <div key={i} className="group relative rounded-lg bg-white/5 border border-white/10 p-2">
                                <div className="w-full aspect-square flex items-center justify-center overflow-hidden">
                                  <img src={img.thumb || img.low || img.high} alt={`Gallery ${i + 1}`} className="max-w-full max-h-full object-contain" crossOrigin="anonymous" />
                                </div>
                                <button onClick={() => handleDownload(img.high || img.low, selectedCategory, `gallery-${i}`)} className="absolute top-2 right-2 p-1.5 rounded-md bg-cyan-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Index Results (Multi-result) */}
        <AnimatePresence>
          {indexResults.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <h3 className="text-sm font-medium text-white/50">
                Results ({indexResults.length})
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {indexResults.map((item, i) => (
                  <div
                    key={item.icecat_id || i}
                    className="bg-[#16162a] border border-white/10 rounded-xl p-4 flex items-start gap-4 group"
                  >
                    <div className="w-20 h-20 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                      {item.thumbPic ? (
                        <img src={item.thumbPic} alt={item.productName} className="max-w-full max-h-full object-contain" crossOrigin="anonymous" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-white/20" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{item.productName}</p>
                      <p className="text-xs text-white/40 mt-0.5">{item.brand} &middot; {item.productCode}</p>
                      {item.category && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] bg-white/5 text-white/40">{item.category}</span>
                      )}
                      <div className="flex gap-2 mt-2">
                        {item.highPic && (
                          <button
                            onClick={() => handleDownload(item.highPic, selectedCategory, `idx-${i}`)}
                            className="text-xs px-2.5 py-1 rounded bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600/40 transition-colors flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            Save to {CATEGORY_LABELS[selectedCategory]}
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setBrand(item.brand);
                            setProductCode(item.productCode);
                            setSearchMode("brand");
                          }}
                          className="text-xs px-2.5 py-1 rounded bg-white/5 text-white/50 hover:bg-white/10 transition-colors flex items-center gap-1"
                        >
                          <Search className="w-3 h-3" />
                          Detail
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Info Box */}
        <div className="bg-[#16162a]/50 border border-white/5 rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-medium text-white/60">How to use</h3>
          <ul className="text-xs text-white/40 space-y-1.5 list-disc list-inside">
            <li><strong className="text-white/60">Keyword Search</strong> (recommended) — Type brand + product name. Returns multiple results you can browse.</li>
            <li><strong className="text-white/60">Exact MPN Lookup</strong> — Use the manufacturer part number (e.g. "BX8071514900K"). Auto-falls back to keyword search if not found.</li>
            <li>Select a <strong className="text-white/60">Target Category</strong> before downloading — the image saves as <code className="text-cyan-400/70">{"{category}.jpg"}</code> in your bucket.</li>
            <li>Downloaded images automatically override Unsplash fallbacks on the sandbox canvas.</li>
            <li>Open Icecat free tier has best coverage for CPUs, GPUs, motherboards, RAM, storage, and monitors. Peripherals may be limited.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ── Sub-component: image URL row with download button ── */
function ImageUrlRow({ label, url, category, onDownload, downloadState }: {
  label: string; url: string; category: string;
  onDownload: (url: string, category: string, label: string) => void;
  downloadState?: DownloadState;
}) {
  const status = downloadState?.status || "idle";
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5">
      <span className="text-xs font-medium text-white/50 w-16">{label}</span>
      <a href={url} target="_blank" rel="noopener noreferrer" className="flex-1 text-xs text-cyan-400/70 hover:text-cyan-300 truncate flex items-center gap-1">
        {url.substring(0, 80)}...
        <ExternalLink className="w-3 h-3 shrink-0" />
      </a>
      <button
        onClick={() => onDownload(url, category, label.toLowerCase())}
        disabled={status === "downloading"}
        className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
          status === "success" ? "bg-emerald-600/20 text-emerald-300"
          : status === "error" ? "bg-red-600/20 text-red-300"
          : "bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600/40"
        }`}
      >
        {status === "downloading" ? <Loader2 className="w-3 h-3 animate-spin" />
         : status === "success" ? <CheckCircle className="w-3 h-3" />
         : status === "error" ? <XCircle className="w-3 h-3" />
         : <Download className="w-3 h-3" />}
        {status === "success" ? "Saved" : status === "downloading" ? "Saving..." : status === "error" ? "Failed" : `Save -> ${CATEGORY_LABELS[category]}`}
      </button>
    </div>
  );
}
