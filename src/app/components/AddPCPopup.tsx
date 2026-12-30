import { useState, useCallback, useImperativeHandle, forwardRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus, LayoutTemplate, Server, Cpu, Box, Gamepad2, Monitor, Coffee,
} from "lucide-react";

// Form factor cards for "Add PC"
const formFactorCards = [
  { id: "E-ATX", label: "E-ATX", icon: <Server className="w-6 h-6" /> },
  { id: "ATX", label: "ATX", icon: <Server className="w-6 h-6" /> },
  { id: "M-ATX", label: "M-ATX", icon: <Server className="w-6 h-6" /> },
  { id: "Mini ITX", label: "Mini ITX", icon: <Box className="w-6 h-6" /> },
  { id: "Micro PC", label: "Micro PC", icon: <Cpu className="w-6 h-6" /> },
];

// Template cards
const templateCards = [
  { id: "template-gaming", label: "Gaming", icon: <Gamepad2 className="w-6 h-6" /> },
  { id: "template-workstation", label: "Workstation", icon: <Monitor className="w-6 h-6" /> },
  { id: "template-daily", label: "Daily Use", icon: <Coffee className="w-6 h-6" /> },
];

interface AddPCPopupProps {
  onAddFormFactor: (formFactor: string) => void;
  onLoadTemplate: (templateId: string) => void;
  /** When true the Add PC button glows with the tutorial shimmer halo */
  tutorialHalo?: boolean;
}

export interface AddPCPopupHandle {
  openAddPC: () => void;
}

export const AddPCPopup = forwardRef<AddPCPopupHandle, AddPCPopupProps>(function AddPCPopup({ onAddFormFactor, onLoadTemplate, tutorialHalo }, ref) {
  const [activePopup, setActivePopup] = useState<"none" | "addpc" | "template">("none");

  useImperativeHandle(ref, () => ({
    openAddPC: () => setActivePopup((prev) => (prev === "addpc" ? "none" : "addpc")),
  }));

  const togglePopup = useCallback((type: "addpc" | "template") => {
    setActivePopup((prev) => (prev === type ? "none" : type));
  }, []);

  const handleFormFactor = useCallback((ff: string) => {
    onAddFormFactor(ff);
    setActivePopup("none");
  }, [onAddFormFactor]);

  const handleTemplate = useCallback((tid: string) => {
    onLoadTemplate(tid);
    setActivePopup("none");
  }, [onLoadTemplate]);

  const cards = activePopup === "addpc" ? formFactorCards : activePopup === "template" ? templateCards : [];

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3 w-full px-4 sm:px-0 sm:w-auto">
      {/* Popup cards */}
      <AnimatePresence>
        {activePopup !== "none" && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="grid grid-cols-3 sm:flex sm:flex-row gap-2 p-3 rounded-xl border backdrop-blur-xl shadow-2xl w-full sm:w-auto max-w-[calc(100vw-2rem)] sm:max-w-none"
            style={{
              background: "rgba(3, 55, 68, 0.45)",
              borderColor: "rgba(255,255,255,0.08)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.15)",
            }}
          >
            {cards.map((card, i) => (
              <motion.button
                key={card.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() =>
                  activePopup === "addpc"
                    ? handleFormFactor(card.id)
                    : handleTemplate(card.id)
                }
                className="flex flex-col items-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2.5 sm:py-3 rounded-lg border transition-all min-w-0 sm:min-w-[80px]"
                style={{ borderColor: "var(--nx-border)", background: "var(--nx-card)" }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = activePopup === "addpc" ? "var(--nx-accent)" : "var(--nx-coral)";
                  e.currentTarget.style.background = activePopup === "addpc" ? "rgba(0,128,128,0.15)" : "rgba(229,89,56,0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--nx-border)";
                  e.currentTarget.style.background = "var(--nx-card)";
                }}
              >
                <span style={{ color: "var(--nx-text-secondary)" }}>{card.icon}</span>
                <span className="text-[9px] sm:text-[10px] font-medium truncate w-full text-center" style={{ color: "var(--nx-text-muted)" }}>{card.label}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom segmented control — teal | coral split with skeuomorphic styling */}
      {/* Outer wrapper receives the tutorial halo (box-shadow lives here, outside overflow:hidden) */}
      <div className={`rounded-xl${tutorialHalo ? " nexus-halo" : ""}`}>
        <div
          data-tutorial="add-pc-button"
          className="flex rounded-xl overflow-hidden"
          style={{
            border: "1px solid var(--nx-border)",
            boxShadow: "0 4px 16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
        <button
          onClick={() => togglePopup("addpc")}
          className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold transition-all"
          style={{
            background: activePopup === "addpc"
              ? "linear-gradient(180deg, #1a9e8f, #0d7a6e)"
              : "linear-gradient(180deg, #05404f, #022d38)",
            color: activePopup === "addpc" ? "#fff" : "var(--nx-text-secondary)",
            boxShadow: activePopup === "addpc"
              ? "inset 0 1px 0 rgba(255,255,255,0.15), inset 0 -1px 0 rgba(0,0,0,0.2)"
              : "inset 0 1px 0 rgba(255,255,255,0.04), inset 0 -1px 0 rgba(0,0,0,0.15)",
          }}
        >
          <Plus className="w-4 h-4" />
          add PC
        </button>
        <div className="w-px" style={{ background: "var(--nx-border)" }} />
        <button
          onClick={() => togglePopup("template")}
          className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold transition-all"
          style={{
            background: activePopup === "template"
              ? "linear-gradient(180deg, #e8644a, #c44428)"
              : "linear-gradient(180deg, #05404f, #022d38)",
            color: activePopup === "template" ? "#fff" : "var(--nx-text-secondary)",
            boxShadow: activePopup === "template"
              ? "inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.2)"
              : "inset 0 1px 0 rgba(255,255,255,0.04), inset 0 -1px 0 rgba(0,0,0,0.15)",
          }}
        >
          <LayoutTemplate className="w-4 h-4" />
          template
        </button>
        </div>
      </div>
    </div>
  );
});