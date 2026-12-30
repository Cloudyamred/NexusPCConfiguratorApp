import { useState } from "react";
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

function SubMenu({
  item,
  isOpen,
  onToggle,
  onAdd,
  onClose,
  isMobile,
}: {
  item: MenuItem;
  isOpen: boolean;
  onToggle: () => void;
  onAdd: (cat: string, sub?: string) => void;
  onClose: () => void;
  isMobile: boolean;
}) {
  return (
    <div className="relative">
      <div
        className={`flex items-center justify-between gap-3 px-3 py-2.5 md:py-1.5 cursor-pointer rounded text-xs ${
          isOpen ? "bg-[var(--nx-card)]" : "hover:bg-[var(--nx-card)]"
        }`}
        style={{ color: "var(--nx-text-secondary)" }}
        onClick={onToggle}
        onMouseEnter={isMobile ? undefined : onToggle}
      >
        <div className="flex items-center gap-2">
          <span className="text-gray-500" style={{ color: "var(--nx-text-faint)" }}>{item.icon}</span>
          {item.label}
        </div>
        <span
          className="text-[10px] transition-transform duration-200"
          style={{
            color: "var(--nx-text-dim)",
            transform: isMobile && isOpen ? "rotate(90deg)" : "rotate(0deg)",
          }}
        >
          &#9656;
        </span>
      </div>

      {/* Mobile: inline accordion children */}
      {isMobile && isOpen && (
        <div className="pl-7 pr-2 pb-1">
          {item.children?.map((child) => (
            <button
              key={child.label}
              onClick={(e) => {
                e.stopPropagation();
                onAdd(child.category, child.subType);
                onClose();
              }}
              className="w-full text-left px-3 py-2.5 text-xs transition-colors rounded active:bg-[rgba(0,128,128,0.25)]"
              style={{ color: "var(--nx-accent-bright)" }}
            >
              {child.label}
            </button>
          ))}
        </div>
      )}

      {/* Desktop: flyout submenu */}
      {!isMobile && isOpen && (
        <div
          className="absolute left-full top-0 z-[60]"
          style={{ paddingLeft: 4 }}
        >
          <div className="border rounded-lg shadow-2xl py-1 min-w-[160px]"
            style={{
              background: "linear-gradient(180deg, #05404f, #022d38)",
              border: "1px solid var(--nx-border)",
              boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
            }}
          >
            {item.children?.map((child) => (
              <button
                key={child.label}
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd(child.category, child.subType);
                  onClose();
                }}
                className="w-full text-left px-3 py-1.5 text-xs transition-colors hover:bg-[rgba(0,128,128,0.15)]"
                style={{ color: "var(--nx-text-secondary)" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "var(--nx-accent-bright)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "var(--nx-text-secondary)"; }}
              >
                {child.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CanvasContextMenu({ x, y, onClose, onAddNode, onLoadTemplate }: ContextMenuProps) {
  const [openSubMenu, setOpenSubMenu] = useState<string | null>(null);
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  // Clamp menu position to stay on-screen
  const menuWidth = 180;
  const clampedX = isMobile ? (window.innerWidth - menuWidth) / 2 : Math.min(x, window.innerWidth - menuWidth - 170);
  const clampedY = isMobile ? Math.max(20, Math.min(y, window.innerHeight - 500)) : Math.min(y, window.innerHeight - 400);

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40" onClick={onClose} />

      {/* Menu */}
      <div
        data-context-menu
        className={`fixed z-50 rounded-xl py-1 min-w-[180px] ${isMobile ? "max-h-[80vh] overflow-y-auto" : "overflow-visible"}`}
        style={{
          left: clampedX,
          top: clampedY,
          background: "linear-gradient(180deg, #05404f, #022d38)",
          border: "1px solid var(--nx-border)",
          boxShadow: "0 8px 30px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)",
          touchAction: "pan-y",
          WebkitOverflowScrolling: "touch",
        }}
        onMouseLeave={isMobile ? undefined : () => setOpenSubMenu(null)}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Component items with submenus */}
        {menuItems.map((item) => (
          <SubMenu
            key={item.label}
            item={item}
            isOpen={openSubMenu === item.label}
            onToggle={() => setOpenSubMenu((prev) => prev === item.label ? null : item.label)}
            onAdd={onAddNode}
            onClose={onClose}
            isMobile={isMobile}
          />
        ))}

        {/* Divider */}
        <div className="my-1" style={{ borderTop: "1px solid var(--nx-border)" }} />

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
            onMouseEnter={() => setOpenSubMenu(null)}
            className="w-full text-left px-3 py-1.5 text-xs transition-colors flex items-center gap-2 hover:bg-[rgba(0,128,128,0.15)]"
            style={{ color: "var(--nx-text-secondary)" }}
          >
            <span className="w-3.5" />
            {item.label}
          </button>
        ))}

        {/* Divider */}
        <div className="my-1" style={{ borderTop: "1px solid var(--nx-border)" }} />

        {/* Load Template */}
        <div className="px-3 py-1 text-[10px] uppercase tracking-wider" style={{ color: "var(--nx-text-dim)" }}>Load Template</div>
        {templateItems.map((t) => (
          <button
            key={t.templateId}
            onClick={() => { onLoadTemplate(t.templateId); onClose(); }}
            onMouseEnter={() => setOpenSubMenu(null)}
            className="w-full text-left px-3 py-1.5 text-xs transition-colors flex items-center gap-2 hover:bg-[rgba(0,128,128,0.15)]"
            style={{ color: "var(--nx-text-secondary)" }}
          >
            <span style={{ color: "var(--nx-text-faint)" }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
    </>
  );
}