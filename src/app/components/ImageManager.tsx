import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { createPortal } from "react-dom";
import {
  X, Upload, Trash2, ImageIcon, CheckCircle, AlertCircle, Loader2,
  Cpu, Server, Monitor, Layers, HardDrive, Zap, Box, Fan,
  Keyboard, Mouse, Palette, Wifi,
} from "lucide-react";
import {
  uploadProductImage,
  getAllProductImages,
  deleteProductImage,
} from "./api";
import { refreshCategoryImages } from "./PCNode";

const CATEGORIES = [
  { key: "cpu", label: "CPU", icon: <Cpu className="w-4 h-4" /> },
  { key: "motherboard", label: "Motherboard", icon: <Server className="w-4 h-4" /> },
  { key: "gpu", label: "GPU", icon: <Monitor className="w-4 h-4" /> },
  { key: "ram", label: "RAM", icon: <Layers className="w-4 h-4" /> },
  { key: "storage", label: "Storage", icon: <HardDrive className="w-4 h-4" /> },
  { key: "psu", label: "PSU", icon: <Zap className="w-4 h-4" /> },
  { key: "case", label: "PC Case", icon: <Box className="w-4 h-4" /> },
  { key: "cpu_cooler", label: "CPU Cooler", icon: <Fan className="w-4 h-4" /> },
  { key: "case_fan", label: "Case Fan", icon: <Fan className="w-4 h-4" /> },
  { key: "rgb", label: "RGB", icon: <Palette className="w-4 h-4" /> },
  { key: "monitor", label: "Monitor", icon: <Monitor className="w-4 h-4" /> },
  { key: "keyboard", label: "Keyboard", icon: <Keyboard className="w-4 h-4" /> },
  { key: "mouse", label: "Mouse", icon: <Mouse className="w-4 h-4" /> },
  { key: "router", label: "Router / WiFi", icon: <Wifi className="w-4 h-4" /> },
];

interface ImageManagerProps {
  open: boolean;
  onClose: () => void;
  /** Callback when images change — so PCNode can refresh */
  onImagesChanged?: (images: Record<string, string>) => void;
}

export function ImageManager({ open, onClose, onImagesChanged }: ImageManagerProps) {
  const [images, setImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<string | null>(null);

  // Fetch all images on open
  useEffect(() => {
    if (!open) return;
    loadImages();
  }, [open]);

  const loadImages = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllProductImages();
      setImages(data);
      onImagesChanged?.(data);
      // Also refresh PCNode's category images so thumbnails update in real-time
      await refreshCategoryImages();
    } catch (err) {
      console.error("Failed to load product images:", err);
      showToast("error", "Failed to load images");
    } finally {
      setLoading(false);
    }
  }, [onImagesChanged]);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUploadClick = (category: string) => {
    uploadTargetRef.current = category;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const category = uploadTargetRef.current;
    if (!file || !category) return;

    // Reset input
    e.target.value = "";

    setUploading(category);
    try {
      const result = await uploadProductImage(category, file);
      if (result.status === "ok") {
        showToast("success", `${category} image uploaded!`);
        // Refresh all images
        await loadImages();
      } else {
        showToast("error", result.message || "Upload failed");
      }
    } catch (err) {
      console.error("Upload error:", err);
      showToast("error", "Upload failed — check console");
    } finally {
      setUploading(null);
    }
  };

  const handleDelete = async (category: string) => {
    if (!confirm(`Delete image for "${category}"?`)) return;
    try {
      const result = await deleteProductImage(category);
      if (result.status === "ok") {
        showToast("success", `${category} image deleted`);
        await loadImages();
      } else {
        showToast("error", result.message || "Delete failed");
      }
    } catch (err) {
      console.error("Delete error:", err);
      showToast("error", "Delete failed");
    }
  };

  if (!open) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="img-mgr-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 flex items-center justify-center"
        style={{ zIndex: 99998, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="relative w-[680px] max-h-[80vh] rounded-2xl overflow-hidden flex flex-col"
          style={{
            background: "linear-gradient(180deg, #05404f 0%, #022d38 100%)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.6), 0 0 40px rgba(0,195,232,0.1)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: "1px solid var(--nx-border)" }}
          >
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5" style={{ color: "var(--nx-accent-bright)" }} />
              <h2 className="text-white font-semibold text-sm">Product Image Manager</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "rgba(0,195,232,0.15)", color: "var(--nx-accent-bright)" }}>
                Supabase Storage
              </span>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 nexus-scrollbar">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--nx-accent-bright)" }} />
                <span className="ml-2 text-sm" style={{ color: "var(--nx-text-secondary)" }}>Loading images...</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {CATEGORIES.map(({ key, label, icon }) => {
                  const hasImage = !!images[key];
                  const isUploading = uploading === key;

                  return (
                    <div
                      key={key}
                      className="rounded-xl overflow-hidden"
                      style={{
                        background: "rgba(0,0,0,0.25)",
                        border: hasImage ? "1px solid rgba(34,197,94,0.3)" : "1px solid var(--nx-border)",
                      }}
                    >
                      {/* Category header */}
                      <div className="flex items-center gap-2 px-3 py-2" style={{ borderBottom: "1px solid var(--nx-border)" }}>
                        <span style={{ color: "var(--nx-accent-bright)" }}>{icon}</span>
                        <span className="text-xs font-medium text-white flex-1">{label}</span>
                        {hasImage && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>

                      {/* Image preview or placeholder */}
                      <div className="relative" style={{ height: 120 }}>
                        {hasImage ? (
                          <div className="w-full h-full bg-white flex items-center justify-center p-3">
                            <img
                              src={images[key]}
                              alt={label}
                              className="max-w-full max-h-full object-contain"
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                            <ImageIcon className="w-8 h-8" style={{ color: "var(--nx-text-faint)", opacity: 0.3 }} />
                            <span className="text-[10px]" style={{ color: "var(--nx-text-faint)" }}>No image</span>
                          </div>
                        )}

                        {/* Uploading overlay */}
                        {isUploading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                            <Loader2 className="w-6 h-6 animate-spin text-white" />
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-1 p-2" style={{ borderTop: "1px solid var(--nx-border)" }}>
                        <button
                          onClick={() => handleUploadClick(key)}
                          disabled={isUploading}
                          className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors"
                          style={{
                            background: "rgba(0,195,232,0.15)",
                            color: "var(--nx-accent-bright)",
                            border: "1px solid rgba(0,195,232,0.25)",
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,195,232,0.25)"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,195,232,0.15)"; }}
                        >
                          <Upload className="w-3 h-3" />
                          {hasImage ? "Replace" : "Upload"}
                        </button>
                        {hasImage && (
                          <button
                            onClick={() => handleDelete(key)}
                            className="flex items-center justify-center px-2 py-1.5 rounded-lg text-[11px] transition-colors"
                            style={{
                              background: "rgba(239,68,68,0.12)",
                              color: "#f87171",
                              border: "1px solid rgba(239,68,68,0.25)",
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.25)"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.12)"; }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div
            className="px-5 py-3 flex items-center justify-between text-[10px]"
            style={{ borderTop: "1px solid var(--nx-border)", color: "var(--nx-text-faint)" }}
          >
            <span>Supports PNG, JPG, WebP, GIF, AVIF. Images stored in Supabase Storage.</span>
            <span>
              {Object.keys(images).length} / {CATEGORIES.length} uploaded
            </span>
          </div>

          {/* Toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-14 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium"
                style={{
                  background: toast.type === "success" ? "rgba(34,197,94,0.9)" : "rgba(239,68,68,0.9)",
                  color: "white",
                  boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
                }}
              >
                {toast.type === "success" ? <CheckCircle className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                {toast.message}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}