import { useCallback } from "react";
import {
  Server, Fan, Monitor, Zap, Box, Gamepad2, Coffee, Keyboard, Mouse, Palette, Wifi,
} from "lucide-react";

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onAddNode: (category: string, subType?: string) => void;
  onLoadTemplate: (templateId: string) => void;
}

interface MenuItem {
  label: string;
  icon?: React.ReactNode;
  children?: { label: string; category: string; subType?: string }[];
  templateId?: string;
}

const menuItems: MenuItem[] = [
  {
    label: "Motherboard",
    icon: <Server className="w-3.5 h-3.5" />,
    children: [
      { label: "E-ATX", category: "motherboard", subType: "E-ATX" },
      { label: "ATX", category: "motherboard", subType: "ATX" },
      { label: "M-ATX", category: "motherboard", subType: "M-ATX" },
      { label: "Mini ITX", category: "motherboard", subType: "Mini ITX" },
      { label: "Micro PC", category: "motherboard", subType: "Micro PC" },
    ],
  },
  {
    label: "CPU Cooler",
    icon: <Fan className="w-3.5 h-3.5" />,
    children: [
      { label: "Low Profile", category: "cpu_cooler", subType: "low_profile" },
      { label: "Tower", category: "cpu_cooler", subType: "tower" },
      { label: "AIO", category: "cpu_cooler", subType: "aio" },
    ],
  },
  {
    label: "GPU",
    icon: <Monitor className="w-3.5 h-3.5" />,
    children: [
      { label: "Low Profile", category: "gpu", subType: "low_profile" },
      { label: "Two Fan", category: "gpu", subType: "two_fan" },
      { label: "Three Fan", category: "gpu", subType: "three_fan" },
    ],
  },
  {
    label: "PSU",
    icon: <Zap className="w-3.5 h-3.5" />,
    children: [
      { label: "SFX", category: "psu", subType: "SFX" },
      { label: "ATX", category: "psu", subType: "ATX" },
    ],
  },
  {
    label: "Accessories",
    icon: <Box className="w-3.5 h-3.5" />,
    children: [
      { label: "Case Fan", category: "case_fan" },
      { label: "RGB", category: "rgb" },
      { label: "Monitor", category: "monitor" },
      { label: "Keyboard", category: "keyboard" },
      { label: "Mouse", category: "mouse" },
      { label: "Router / WiFi", category: "router" },
    ],
  },
];

const templateItems = [
  { label: "Gaming", templateId: "template-gaming", icon: <Gamepad2 className="w-3.5 h-3.5" /> },
  { label: "Workstation", templateId: "template-workstation", icon: <Monitor className="w-3.5 h-3.5" /> },
  { label: "Daily Use", templateId: "template-daily", icon: <Coffee className="w-3.5 h-3.5" /> },
];

function SubMenu({ item, onAdd, onClose }: { item: MenuItem; onAdd: (cat: string, sub?: string) => void; onClose: () => void }) {
  return (
    <div className="group relative">
      <div className="flex items-center justify-between gap-3 px-3 py-1.5 hover:bg-gray-800 cursor-default rounded text-xs text-gray-300">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">{item.icon}</span>
          {item.label}
        </div>
        <span className="text-gray-600 text-[10px]">▸</span>
      </div>
      {/* Submenu */}
      <div className="hidden group-hover:block absolute left-full top-0 ml-1">
        <div className="bg-[#1a1a2e] border border-gray-700 rounded-lg shadow-2xl py-1 min-w-[140px]">
          {item.children?.map((child) => (
            <button
              key={child.label}
              onClick={() => { onAdd(child.category, child.subType); onClose(); }}
              className="w-full text-left px-3 py-1.5 text-xs text-gray-300 hover:bg-teal-900/40 hover:text-teal-300 transition-colors"
            >
              {child.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CanvasContextMenu({ x, y, onClose, onAddNode, onLoadTemplate }: ContextMenuProps) {
  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Menu */}
      <div
        className="fixed z-50 bg-[#1a1a2e] border border-gray-700 rounded-lg shadow-2xl py-1 min-w-[180px]"
        style={{ left: x, top: y }}
      >
        {/* Component items */}
        {menuItems.map((item) => (
          <SubMenu key={item.label} item={item} onAdd={onAddNode} onClose={onClose} />
        ))}

        {/* Divider */}
        <div className="border-t border-gray-700 my-1" />

        {/* Quick add - CPU, RAM, Storage, Case */}
        {[
          { label: "CPU", category: "cpu" },
          { label: "RAM", category: "ram" },
          { label: "Storage", category: "storage" },
          { label: "PC Case", category: "case" },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => { onAddNode(item.category); onClose(); }}
            className="w-full text-left px-3 py-1.5 text-xs text-gray-300 hover:bg-teal-900/40 hover:text-teal-300 transition-colors flex items-center gap-2"
          >
            <span className="text-gray-500 w-3.5" />
            {item.label}
          </button>
        ))}

        {/* Divider */}
        <div className="border-t border-gray-700 my-1" />

        {/* Load Template */}
        <div className="px-3 py-1 text-[10px] text-gray-600 uppercase tracking-wider">Load Template</div>
        {templateItems.map((t) => (
          <button
            key={t.templateId}
            onClick={() => { onLoadTemplate(t.templateId); onClose(); }}
            className="w-full text-left px-3 py-1.5 text-xs text-gray-300 hover:bg-teal-900/40 hover:text-teal-300 transition-colors flex items-center gap-2"
          >
            <span className="text-gray-500">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
    </>
  );
}