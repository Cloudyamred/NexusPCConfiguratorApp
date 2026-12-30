import { memo, useState, useCallback, useEffect } from "react";
import {
  Cpu, Server, Monitor, Layers, HardDrive, Zap, Box, Fan,
  Keyboard, Mouse, Palette, ChevronDown, X, Wifi,
} from "lucide-react";
import { getComponentsByCategory, getComponentById, type ComponentData } from "./store";

// Icon map
const iconMap: Record<string, React.ReactNode> = {
  cpu: <Cpu className="w-4 h-4" />,
  motherboard: <Server className="w-4 h-4" />,
  gpu: <Monitor className="w-4 h-4" />,
  ram: <Layers className="w-4 h-4" />,
  storage: <HardDrive className="w-4 h-4" />,
  psu: <Zap className="w-4 h-4" />,
  case: <Box className="w-4 h-4" />,
  cpu_cooler: <Fan className="w-4 h-4" />,
  case_fan: <Fan className="w-4 h-4" />,
  rgb: <Palette className="w-4 h-4" />,
  monitor: <Monitor className="w-4 h-4" />,
  keyboard: <Keyboard className="w-4 h-4" />,
  mouse: <Mouse className="w-4 h-4" />,
  router: <Wifi className="w-4 h-4" />,
};

const categoryLabels: Record<string, string> = {
  cpu: "CPU",
  motherboard: "Motherboard",
  gpu: "GPU",
  ram: "RAM",
  storage: "Storage",
  psu: "PSU",
  case: "PC Case",
  cpu_cooler: "CPU Cooler",
  case_fan: "Case Fan",
  rgb: "RGB",
  monitor: "Monitor",
  keyboard: "Keyboard",
  mouse: "Mouse",
  router: "Router / WiFi",
};

const subTypeLabels: Record<string, Record<string, string>> = {
  motherboard: {
    "E-ATX": "E-ATX Motherboard",
    "ATX": "ATX Motherboard",
    "M-ATX": "M-ATX Motherboard",
    "Mini ITX": "Mini ITX Motherboard",
    "Micro PC": "Micro PC Motherboard",
  },
  cpu_cooler: {
    low_profile: "Low Profile Cooler",
    tower: "Tower Cooler",
    aio: "AIO Cooler",
  },
  gpu: {
    low_profile: "Low Profile GPU",
    two_fan: "Two Fan GPU",
    three_fan: "Three Fan GPU",
  },
  psu: {
    SFX: "SFX PSU",
    ATX: "ATX PSU",
  },
};

export interface PortDef {
  id: string;
  label: string;
  type: "mandatory" | "accessory";
  side: "left" | "right";
}

export function getNodePorts(category: string, subType?: string): PortDef[] {
  const ports: PortDef[] = [];
  switch (category) {
    case "motherboard":
      if (subType === "Micro PC") {
        // Micro PC includes case + PSU + cooler, only needs CPU/RAM/GPU/Storage
        ports.push(
          { id: "mobo-cpu", label: "CPU", type: "mandatory", side: "left" },
          { id: "mobo-ram", label: "RAM", type: "mandatory", side: "left" },
          { id: "mobo-gpu", label: "GPU", type: "accessory", side: "left" },
          { id: "mobo-storage", label: "Storage", type: "mandatory", side: "left" },
        );
      } else {
        ports.push(
          { id: "mobo-cpu", label: "CPU", type: "mandatory", side: "left" },
          { id: "mobo-ram", label: "RAM", type: "mandatory", side: "left" },
          { id: "mobo-gpu", label: "GPU", type: "mandatory", side: "left" },
          { id: "mobo-storage", label: "Storage", type: "mandatory", side: "left" },
          { id: "mobo-case", label: "Case", type: "mandatory", side: "right" },
          { id: "mobo-psu", label: "PSU", type: "mandatory", side: "right" },
        );
      }
      break;
    case "cpu":
      ports.push(
        { id: "cpu-mobo", label: "Mobo", type: "mandatory", side: "right" },
        { id: "cpu-cooler", label: "Cooler", type: "mandatory", side: "left" },
      );
      break;
    case "gpu":
      ports.push(
        { id: "gpu-mobo", label: "Mobo", type: "mandatory", side: "right" },
        { id: "gpu-monitor", label: "Monitor", type: "accessory", side: "left" },
      );
      break;
    case "ram":
      ports.push({ id: "ram-mobo", label: "Mobo", type: "mandatory", side: "right" });
      break;
    case "storage":
      ports.push({ id: "storage-mobo", label: "Mobo", type: "mandatory", side: "right" });
      break;
    case "psu":
      ports.push({ id: "psu-mobo", label: "Mobo", type: "mandatory", side: "left" });
      break;
    case "case":
      ports.push(
        { id: "case-mobo", label: "Mobo", type: "mandatory", side: "left" },
        { id: "case-fan-port", label: "Fan", type: "accessory", side: "right" },
        { id: "case-rgb-port", label: "RGB", type: "accessory", side: "right" },
        { id: "case-network", label: "Network", type: "accessory", side: "right" },
      );
      break;
    case "cpu_cooler":
      ports.push({ id: "cooler-cpu", label: "CPU", type: "mandatory", side: "right" });
      break;
    case "case_fan":
      ports.push({ id: "fan-case", label: "Case", type: "accessory", side: "right" });
      break;
    case "rgb":
      ports.push({ id: "rgb-case", label: "Case", type: "accessory", side: "right" });
      break;
    case "monitor":
      ports.push({ id: "monitor-gpu", label: "GPU", type: "accessory", side: "right" });
      break;
    case "router":
      ports.push(
        { id: "router-dev1", label: "Device 1", type: "accessory", side: "left" },
        { id: "router-dev2", label: "Device 2", type: "accessory", side: "left" },
        { id: "router-dev3", label: "Device 3", type: "accessory", side: "left" },
        { id: "router-dev4", label: "Device 4", type: "accessory", side: "left" },
      );
      break;
  }
  return ports;
}

export interface PCNodeState {
  id: string;
  category: string;
  subType?: string;
  selectedComponentId?: string;
  x: number;
  y: number;
}

interface PCNodeProps {
  node: PCNodeState;
  zoom: number;
  onComponentSelect: (nodeId: string, componentId: string) => void;
  onDelete: (nodeId: string) => void;
  onDragStart: (nodeId: string, e: React.MouseEvent) => void;
  onPortMouseDown: (nodeId: string, portId: string, side: "left" | "right", e: React.MouseEvent) => void;
  onPortMouseUp: (nodeId: string, portId: string, side: "left" | "right") => void;
  portStates: Record<string, string>;
}

export const NODE_WIDTH = 240;
export const NODE_HEADER_HEIGHT = 36;

export const PCNode = memo(function PCNode({
  node,
  zoom,
  onComponentSelect,
  onDelete,
  onDragStart,
  onPortMouseDown,
  onPortMouseUp,
  portStates,
}: PCNodeProps) {
  const { id, category, subType, selectedComponentId } = node;
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedComp, setSelectedComp] = useState<ComponentData | null>(null);
  const [availableComponents, setAvailableComponents] = useState<ComponentData[]>([]);

  useEffect(() => {
    const comps = getComponentsByCategory(category);
    if (subType && category === "motherboard") {
      setAvailableComponents(comps.filter((c) => c.specs.form_factor === subType));
    } else if (subType && category === "gpu") {
      setAvailableComponents(comps.filter((c) => c.specs.gpu_size_class === subType));
    } else if (subType && category === "cpu_cooler") {
      setAvailableComponents(comps.filter((c) => c.specs.type === subType));
    } else if (subType && category === "psu") {
      setAvailableComponents(comps.filter((c) => c.specs.form_factor === subType));
    } else {
      setAvailableComponents(comps);
    }
  }, [category, subType]);

  useEffect(() => {
    if (selectedComponentId) {
      const comp = getComponentById(selectedComponentId);
      if (comp) setSelectedComp(comp);
    }
  }, [selectedComponentId]);

  const handleSelect = useCallback(
    (comp: ComponentData) => {
      setSelectedComp(comp);
      setDropdownOpen(false);
      onComponentSelect(id, comp.id);
    },
    [id, onComponentSelect]
  );

  const ports = getNodePorts(category, subType);
  const leftPorts = ports.filter((p) => p.side === "left");
  const rightPorts = ports.filter((p) => p.side === "right");

  const title =
    (subType && subTypeLabels[category]?.[subType]) ||
    categoryLabels[category] ||
    category;

  function getPortColor(portType: "mandatory" | "accessory", state?: string): string {
    if (state === "green") return "#22c55e";
    if (state === "red-pulse" || state === "red-dash") return "#ef4444";
    if (state === "blue-dash") return "#3b82f6";
    if (portType === "mandatory") return "#ef4444";
    return "#3b82f6";
  }

  return (
    <div
      className="absolute select-none"
      style={{
        left: node.x,
        top: node.y,
        width: NODE_WIDTH,
        zIndex: 10,
      }}
    >
      <div className="rounded-lg border border-gray-700 bg-[#1a1a2e] shadow-xl overflow-visible">
        {/* Header - draggable */}
        <div
          className="flex items-center gap-2 px-3 py-2 border-b border-gray-700/60 bg-gray-800/40 rounded-t-lg cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => {
            e.stopPropagation();
            onDragStart(id, e);
          }}
        >
          <span className="text-teal-400">{iconMap[category] || <Box className="w-4 h-4" />}</span>
          <span className="text-xs font-semibold text-white truncate flex-1">{title}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(id); }}
            className="text-gray-600 hover:text-red-400 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Body */}
        <div className="px-3 py-2">
          {/* Dropdown */}
          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setDropdownOpen(!dropdownOpen); }}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded border border-gray-600 bg-gray-900/80 text-xs text-gray-300 hover:border-teal-600 transition-colors"
            >
              <span className="truncate">{selectedComp ? selectedComp.name : "Select component..."}</span>
              <ChevronDown className="w-3 h-3 shrink-0 ml-1" />
            </button>
            {dropdownOpen && (
              <div
                className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-gray-700 rounded shadow-2xl max-h-48 overflow-y-auto"
                style={{ zIndex: 100 }}
              >
                {availableComponents.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-gray-500">No components available</div>
                ) : (
                  availableComponents.map((comp) => (
                    <button
                      key={comp.id}
                      onClick={(e) => { e.stopPropagation(); handleSelect(comp); }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-teal-900/40 transition-colors border-b border-gray-800 last:border-b-0"
                    >
                      <div className="text-white font-medium">{comp.name}</div>
                      <div className="text-gray-500 text-[10px]">{comp.brand} &middot; ${comp.price_usd}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Expanded specs */}
          {selectedComp && (
            <div className="mt-2 pt-2 border-t border-gray-700/50 space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-gray-500">Brand</span>
                <span className="text-gray-300">{selectedComp.brand}</span>
              </div>
              {Object.entries(selectedComp.specs).slice(0, 4).map(([key, val]) => (
                <div key={key} className="flex justify-between text-[10px]">
                  <span className="text-gray-500">{key.replace(/_/g, " ")}</span>
                  <span className="text-gray-300 text-right max-w-[120px] truncate">
                    {typeof val === "boolean" ? (val ? "Yes" : "No") :
                     Array.isArray(val) ? val.join(", ") : String(val)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-[10px] pt-1 border-t border-gray-700/30">
                <span className="text-gray-500">Price</span>
                <span className="text-emerald-400 font-semibold">${selectedComp.price_usd}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Left ports */}
      {leftPorts.map((port, i) => {
        const totalHeight = selectedComp ? 180 : 80;
        const spacing = totalHeight / (leftPorts.length + 1);
        const top = NODE_HEADER_HEIGHT + spacing * (i + 1);
        const state = portStates[port.id];
        // iGPU override: if this is mobo-gpu and state is blue (accessory), the port is dynamic
        const effectiveType = (category === "motherboard" && port.id === "mobo-gpu" && (state === "blue" || state === "blue-dash"))
          ? "accessory" as const
          : port.type;
        const color = getPortColor(effectiveType, state);
        const portLabel = (category === "motherboard" && port.id === "mobo-gpu" && (state === "blue" || state === "blue-dash"))
          ? "GPU (iGPU)"
          : port.label;

        return (
          <div key={port.id} className="absolute" style={{ left: -6, top }}>
            <div
              className="w-3 h-3 rounded-full cursor-crosshair border-2 transition-all"
              style={{
                borderColor: color,
                background: state === "green" ? color : "#1a1a2e",
                borderStyle: state === "red-dash" || state === "blue-dash" ? "dashed" : "solid",
                boxShadow: state === "red-pulse" ? `0 0 8px ${color}88` : state === "green" ? `0 0 6px ${color}88` : "none",
                animation: state === "red-pulse" ? "portPulse 1.5s ease-in-out infinite" : "none",
              }}
              onMouseDown={(e) => { e.stopPropagation(); onPortMouseDown(id, port.id, "left", e); }}
              onMouseUp={(e) => { e.stopPropagation(); onPortMouseUp(id, port.id, "left"); }}
            />
            <span className="absolute left-4 top-0 text-[8px] text-gray-500 whitespace-nowrap pointer-events-none">
              {portLabel}
            </span>
          </div>
        );
      })}

      {/* Right ports */}
      {rightPorts.map((port, i) => {
        const totalHeight = selectedComp ? 180 : 80;
        const spacing = totalHeight / (rightPorts.length + 1);
        const top = NODE_HEADER_HEIGHT + spacing * (i + 1);
        const color = getPortColor(port.type, portStates[port.id]);
        const state = portStates[port.id];

        return (
          <div key={port.id} className="absolute" style={{ right: -6, top }}>
            <div
              className="w-3 h-3 rounded-full cursor-crosshair border-2 transition-all"
              style={{
                borderColor: color,
                background: state === "green" ? color : "#1a1a2e",
                borderStyle: state === "red-dash" || state === "blue-dash" ? "dashed" : "solid",
                boxShadow: state === "red-pulse" ? `0 0 8px ${color}88` : state === "green" ? `0 0 6px ${color}88` : "none",
                animation: state === "red-pulse" ? "portPulse 1.5s ease-in-out infinite" : "none",
              }}
              onMouseDown={(e) => { e.stopPropagation(); onPortMouseDown(id, port.id, "right", e); }}
              onMouseUp={(e) => { e.stopPropagation(); onPortMouseUp(id, port.id, "right"); }}
            />
            <span className="absolute right-4 top-0 text-[8px] text-gray-500 whitespace-nowrap pointer-events-none">
              {port.label}
            </span>
          </div>
        );
      })}

      {/* Pulse animation */}
      <style>{`
        @keyframes portPulse {
          0%, 100% { box-shadow: 0 0 4px #ef444444; }
          50% { box-shadow: 0 0 14px #ef4444bb; }
        }
      `}</style>
    </div>
  );
});