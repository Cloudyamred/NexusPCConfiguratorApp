import { useState, useCallback } from "react";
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
}

export function AddPCPopup({ onAddFormFactor, onLoadTemplate }: AddPCPopupProps) {
  const [activePopup, setActivePopup] = useState<"none" | "addpc" | "template">("none");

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
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3">
      {/* Popup cards */}
      <AnimatePresence>
        {activePopup !== "none" && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="flex gap-2 p-3 rounded-xl bg-[#1a1a2e]/95 border border-gray-700 backdrop-blur-sm shadow-2xl"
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
                className="flex flex-col items-center gap-2 px-4 py-3 rounded-lg border border-gray-700 bg-gray-800/60 hover:border-teal-600 hover:bg-teal-900/20 transition-all min-w-[80px]"
              >
                <span className="text-gray-300">{card.icon}</span>
                <span className="text-[10px] text-gray-400 font-medium">{card.label}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => togglePopup("addpc")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold transition-all border-2 ${
            activePopup === "addpc"
              ? "border-teal-500 bg-teal-900/40 text-teal-300"
              : "border-gray-700 bg-[#1a1a2e]/90 text-gray-300 hover:border-gray-600"
          }`}
        >
          <Plus className="w-4 h-4" />
          add pc
        </button>
        <button
          onClick={() => togglePopup("template")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold transition-all border-2 ${
            activePopup === "template"
              ? "border-teal-500 bg-teal-900/40 text-teal-300"
              : "border-gray-700 bg-[#1a1a2e]/90 text-gray-300 hover:border-gray-600"
          }`}
        >
          <LayoutTemplate className="w-4 h-4" />
          template
        </button>
      </div>
    </div>
  );
}
