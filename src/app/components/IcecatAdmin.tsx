import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, Download, CheckCircle, XCircle, Loader2, Image as ImageIcon,
  ArrowLeft, Zap, ChevronDown, ChevronRight, ExternalLink, RefreshCw,
} from "lucide-react";
import { useNavigate } from "react-router";
import {
  icecatSearch, icecatIndex, icecatDownloadImage, icecatBulkSearch,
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

// Pre-built search queries per category for quick-start
const QUICK_SEARCHES: Record<string, { brand: string; query: string }[]> = {
  cpu: [
    { brand: "Intel", query: "Core i9-14900K" },
    { brand: "AMD", query: "Ryzen 9 7950X" },
    { brand: "Intel", query: "Core i5-14600K" },
  ],
  gpu: [
    { brand: "NVIDIA", query: "GeForce RTX 4090" },
    { brand: "NVIDIA", query: "GeForce RTX 4070" },
    { brand: "AMD", query: "Radeon RX 7900 XTX" },
  ],
  motherboard: [
    { brand: "ASUS", query: "ROG STRIX Z790-E" },
    { brand: "MSI", query: "MAG B650 TOMAHAWK" },
  ],
  ram: [
    { brand: "Corsair", query: "Vengeance DDR5" },
    { brand: "G.Skill", query: "Trident Z5 RGB" },
  ],
  storage: [
    { brand: "Samsung", query: "990 PRO" },
    { brand: "Western Digital", query: "WD Black SN850X" },
  ],
  psu: [
    { brand: "Corsair", query: "RM1000x" },
    { brand: "EVGA", query: "SuperNOVA 850 G7" },
  ],
  case: [
    { brand: "NZXT", query: "H7 Flow" },
    { brand: "Corsair", query: "4000D Airflow" },
  ],
  monitor: [
    { brand: "ASUS", query: "ROG Swift PG27AQN" },
    { brand: "LG", query: "27GP850-B" },
  ],
};

type DownloadStatus = "idle" | "downloading" | "success" | "error";

interface DownloadState {
  status: DownloadStatus;
  message?: string;
}

export default function IcecatAdmin() {
  const navigate = useNavigate();

  // Search state
  const [searchMode, setSearchMode] = useState<"brand" | "freetext" | "index">("brand");
  const [brand, setBrand] = useState("");
  const [productCode, setProductCode] = useState("");
  const [freeQuery, setFreeQuery] = useState("");
  const [searching, setSearching] = useState(false);

  // Results
  const [singleResult, setSingleResult] = useState<IcecatSearchResult | null>(null);
  const [indexResults, setIndexResults] = useState<IcecatIndexItem[]>([]);
  const [error, setError] = useState("");

  // Download
  const [selectedCategory, setSelectedCategory] = useState<string>("cpu");
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>({});

  // Bulk
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkResults, setBulkResults] = useState<any[]>([]);

  // Expanded gallery
  const [galleryOpen, setGalleryOpen] = useState(false);

  const handleSearch = useCallback(async () => {
    setSearching(true);
    setError("");
    setSingleResult(null);
    setIndexResults([]);

    try {
      if (searchMode === "brand") {
        const result = await icecatSearch(brand || undefined, productCode || undefined);
        if (result) {
          setSingleResult(result);
          if (!result.highPic && !result.thumbPic) {
            setError("Product found but no images available. Try a different product code.");
          }
        } else {
          setError("No product found. Check brand/product code spelling.");
        }
      } else if (searchMode === "freetext") {
        const result = await icecatSearch(undefined, undefined, freeQuery);
        if (result) {
          setSingleResult(result);
        } else {
          setError("No results for free-text search. Try brand+code mode.");
        }
      } else {
        const results = await icecatIndex(freeQuery, 12);
        setIndexResults(results);
        if (results.length === 0) {
          setError("No index results. Try different keywords.");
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
          // Refresh PCNode category images so the canvas picks up the new image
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
    (b: string, q: string) => {
      setBrand(b);
      setProductCode(q);
      setSearchMode("brand");
      // Auto-search after setting state
      setTimeout(async () => {
        setSearching(true);
        setError("");
        setSingleResult(null);
        setIndexResults([]);
        try {
          const result = await icecatSearch(b, q);
          if (result) setSingleResult(result);
          else setError("No product found.");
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
              { id: "brand", label: "Brand + Code" },
              { id: "freetext", label: "Free Text" },
              { id: "index", label: "Index Search" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSearchMode(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                searchMode === tab.id
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                  : "bg-white/5 text-white/60 hover:bg-white/10 border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Form */}
        <div className="bg-[#16162a] border border-white/10 rounded-xl p-6 space-y-4">
          {searchMode === "brand" ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-white/50 mb-1">Brand</label>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Intel, NVIDIA, Corsair"
                  className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <div>
                <label className="block text-xs text-white/50 mb-1">
                  Product Code / Model
                </label>
                <input
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="e.g. i9-14900K, RTX 4090"
                  className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs text-white/50 mb-1">
                {searchMode === "freetext" ? "Full-text Query" : "Search Keywords"}
              </label>
              <input
                value={freeQuery}
                onChange={(e) => setFreeQuery(e.target.value)}
                placeholder={
                  searchMode === "freetext"
                    ? "e.g. NVIDIA GeForce RTX 4070 Ti"
                    : "e.g. RTX 4070, Corsair Vengeance"
                }
                className="w-full px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50"
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          )}

          {/* Target category selector */}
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
          <h3 className="text-sm font-medium text-white/50">Quick Searches</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(QUICK_SEARCHES).map(([cat, items]) =>
              items.map((item, i) => (
                <button
                  key={`${cat}-${i}`}
                  onClick={() => {
                    setSelectedCategory(cat);
                    handleQuickSearch(item.brand, item.query);
                  }}
                  className="px-3 py-1.5 rounded-full text-xs bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white transition-all flex items-center gap-1.5"
                >
                  <span className="text-cyan-400/70">{CATEGORY_LABELS[cat]}</span>
                  <span className="text-white/30">|</span>
                  {item.brand} {item.query}
                </button>
              ))
            )}
          </div>
        </div>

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
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {singleResult.productName || "Unknown Product"}
                    </h3>
                    <p className="text-sm text-white/50 mt-1">
                      {singleResult.brand} &middot; {singleResult.productCode}
                    </p>
                  </div>
                  {singleResult._raw.responseCode !== undefined && (
                    <span className="text-xs px-2 py-1 rounded bg-white/5 text-white/40">
                      Code: {singleResult._raw.responseCode}
                    </span>
                  )}
                </div>
              </div>

              {/* Main Image */}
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
                        <ImageUrlRow
                          label="High Res"
                          url={singleResult.highPic}
                          category={selectedCategory}
                          onDownload={handleDownload}
                          downloadState={downloads[`${selectedCategory}-high`]}
                        />
                        {singleResult.lowPic && (
                          <ImageUrlRow
                            label="Low Res"
                            url={singleResult.lowPic}
                            category={selectedCategory}
                            onDownload={handleDownload}
                            downloadState={downloads[`${selectedCategory}-low`]}
                          />
                        )}
                        {singleResult.thumbPic && (
                          <ImageUrlRow
                            label="Thumb"
                            url={singleResult.thumbPic}
                            category={selectedCategory}
                            onDownload={handleDownload}
                            downloadState={downloads[`${selectedCategory}-thumb`]}
                          />
                        )}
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
                      {galleryOpen ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                      Gallery ({singleResult.gallery.length} images)
                    </button>
                    <AnimatePresence>
                      {galleryOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-4 gap-3">
                            {singleResult.gallery.map((img, i) => (
                              <div
                                key={i}
                                className="group relative rounded-lg bg-white/5 border border-white/10 p-2"
                              >
                                <div className="w-full aspect-square flex items-center justify-center overflow-hidden">
                                  <img
                                    src={img.thumb || img.low || img.high}
                                    alt={`Gallery ${i + 1}`}
                                    className="max-w-full max-h-full object-contain"
                                    crossOrigin="anonymous"
                                  />
                                </div>
                                <button
                                  onClick={() =>
                                    handleDownload(
                                      img.high || img.low,
                                      selectedCategory,
                                      `gallery-${i}`
                                    )
                                  }
                                  className="absolute top-2 right-2 p-1.5 rounded-md bg-cyan-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                  title={`Download to ${CATEGORY_LABELS[selectedCategory]}`}
                                >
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

                {/* All Images */}
                {singleResult.allImages.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-white/60">
                      All Images ({singleResult.allImages.length})
                    </h4>
                    <div className="grid grid-cols-3 gap-3">
                      {singleResult.allImages.map((img, i) => (
                        <div
                          key={i}
                          className="group relative rounded-lg bg-white/5 border border-white/10 p-3"
                        >
                          <div className="w-full aspect-[4/3] flex items-center justify-center overflow-hidden mb-2">
                            <img
                              src={img.thumb || img.low || img.high}
                              alt={img.description || `Image ${i + 1}`}
                              className="max-w-full max-h-full object-contain"
                              crossOrigin="anonymous"
                            />
                          </div>
                          {img.description && (
                            <p className="text-xs text-white/40 truncate">
                              {img.description}
                            </p>
                          )}
                          <button
                            onClick={() =>
                              handleDownload(
                                img.high || img.low,
                                selectedCategory,
                                `img-${i}`
                              )
                            }
                            className="absolute top-2 right-2 p-1.5 rounded-md bg-cyan-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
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
                Index Results ({indexResults.length})
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {indexResults.map((item, i) => (
                  <div
                    key={item.icecat_id || i}
                    className="bg-[#16162a] border border-white/10 rounded-xl p-4 flex items-start gap-4 group"
                  >
                    <div className="w-20 h-20 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                      {item.thumbPic ? (
                        <img
                          src={item.thumbPic}
                          alt={item.productName}
                          className="max-w-full max-h-full object-contain"
                          crossOrigin="anonymous"
                        />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-white/20" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-white/40 mt-0.5">
                        {item.brand} &middot; {item.productCode}
                      </p>
                      {item.category && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] bg-white/5 text-white/40">
                          {item.category}
                        </span>
                      )}
                      <div className="flex gap-2 mt-2">
                        {item.highPic && (
                          <button
                            onClick={() =>
                              handleDownload(item.highPic, selectedCategory, `idx-${i}`)
                            }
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
            <li>
              <strong className="text-white/60">Brand + Code</strong> — Most
              reliable. Use exact brand name (Intel, NVIDIA, Corsair) and
              product/model code.
            </li>
            <li>
              <strong className="text-white/60">Index Search</strong> — Returns
              multiple results. Good for browsing. Click "Detail" to get full
              image gallery.
            </li>
            <li>
              Select a <strong className="text-white/60">Target Category</strong>{" "}
              before downloading — the image will be saved as{" "}
              <code className="text-cyan-400/70">{"{category}.jpg"}</code> in
              your Supabase bucket.
            </li>
            <li>
              Downloaded images automatically override Unsplash fallbacks on the
              sandbox canvas.
            </li>
            <li>
              Open Icecat free tier may not have images for all products — gaming
              peripherals (keyboards, mice) are less covered.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ── Sub-component: image URL row with download button ── */
function ImageUrlRow({
  label,
  url,
  category,
  onDownload,
  downloadState,
}: {
  label: string;
  url: string;
  category: string;
  onDownload: (url: string, category: string, label: string) => void;
  downloadState?: DownloadState;
}) {
  const status = downloadState?.status || "idle";

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] border border-white/5">
      <span className="text-xs font-medium text-white/50 w-16">{label}</span>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 text-xs text-cyan-400/70 hover:text-cyan-300 truncate flex items-center gap-1"
      >
        {url.substring(0, 80)}...
        <ExternalLink className="w-3 h-3 shrink-0" />
      </a>
      <button
        onClick={() => onDownload(url, category, label.toLowerCase())}
        disabled={status === "downloading"}
        className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all ${
          status === "success"
            ? "bg-emerald-600/20 text-emerald-300"
            : status === "error"
            ? "bg-red-600/20 text-red-300"
            : "bg-cyan-600/20 text-cyan-300 hover:bg-cyan-600/40"
        }`}
      >
        {status === "downloading" ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : status === "success" ? (
          <CheckCircle className="w-3 h-3" />
        ) : status === "error" ? (
          <XCircle className="w-3 h-3" />
        ) : (
          <Download className="w-3 h-3" />
        )}
        {status === "success"
          ? "Saved"
          : status === "downloading"
          ? "Saving..."
          : status === "error"
          ? "Failed"
          : `Save → ${CATEGORY_LABELS[category]}`}
      </button>
    </div>
  );
}
