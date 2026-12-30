import { memo, useState, useCallback, useEffect, useMemo, useRef } from "react";
import { motion, animate, AnimatePresence } from "motion/react";
import {
  Cpu, Server, Monitor, Layers, HardDrive, Zap, Box, Fan,
  Keyboard, Mouse, Palette, ChevronDown, X, Wifi, Trash2, Maximize2,
} from "lucide-react";
import { createPortal } from "react-dom";
import { getComponentsByCategory, getComponentById, type ComponentData } from "./store";


// ── Human-readable spec labels ──
const SPEC_LABELS: Record<string, string> = {
  // CPU
  socket: "Socket", cores: "Cores", threads: "Threads",
  base_clock_ghz: "Base Clock (GHz)", boost_clock_ghz: "Boost (GHz)",
  tdp_watts: "TDP (W)", max_tdp_watts: "Max TDP (W)",
  has_igpu: "Integrated GPU", igpu_name: "iGPU",
  memory_type: "Memory Type", pcie_gen: "PCIe Gen",
  // Motherboard
  form_factor: "Form Factor", chipset: "Chipset",
  ram_slots: "RAM Slots", max_ram_gb: "Max RAM (GB)",
  m2_slots: "M.2 Slots", pcie_x16_slots: "PCIe x16 Slots",
  usb_ports: "USB Ports", has_wifi: "WiFi", has_bluetooth: "Bluetooth",
  audio_codec: "Audio Codec", max_gpu_length_mm: "Max GPU (mm)",
  gpu_size_class: "GPU Size Class",
  included_psu_watts: "Included PSU (W)", included_cooler: "Incl. Cooler", included_case: "Incl. Case",
  // GPU
  vram_gb: "VRAM (GB)", vram_type: "VRAM Type",
  length_mm: "Length (mm)", thickness_slots: "Thickness (slots)",
  recommended_psu_watts: "Rec. PSU (W)", fan_count: "Fans",
  base_clock_mhz: "Base Clock (MHz)", boost_clock_mhz: "Boost (MHz)",
  // RAM
  type: "Type", capacity_gb: "Capacity (GB)", sticks: "Sticks",
  speed_mhz: "Speed (MHz)", latency: "Latency",
  voltage: "Voltage (V)", height_mm: "Height (mm)",
  // Storage
  interface: "Interface", read_speed_mbps: "Read (MB/s)",
  write_speed_mbps: "Write (MB/s)",
  // PSU
  wattage: "Wattage (W)", efficiency_rating: "Efficiency",
  modular: "Modular", fan_size_mm: "Fan (mm)", depth_mm: "Depth (mm)",
  // Case
  supported_mobo_form_factors: "Mobo Support", supported_psu_form_factors: "PSU Support",
  max_cooler_height_mm: "Max Cooler (mm)", max_fan_slots: "Fan Slots",
  drive_bays_35: "3.5\" Bays", drive_bays_25: "2.5\" Bays", dimensions_mm: "Dimensions",
  // CPU Cooler
  tdp_rating_watts: "TDP Rating (W)", supported_sockets: "Sockets",
  noise_dba: "Noise (dBA)", radiator_size_mm: "Radiator (mm)",
  // Case Fan
  size_mm: "Size (mm)", rpm_max: "Max RPM",
  airflow_cfm: "Airflow (CFM)", quantity: "Quantity",
  // RGB
  led_count: "LEDs", software: "Software", connector: "Connector",
  // Monitor
  size_inches: "Size (in)", resolution: "Resolution", panel_type: "Panel",
  refresh_rate_hz: "Refresh (Hz)", response_time_ms: "Response (ms)",
  hdr: "HDR", adaptive_sync: "Adaptive Sync",
  // Keyboard
  switch: "Switch", layout: "Layout", connectivity: "Connectivity", rgb: "RGB",
  // Mouse
  dpi_max: "Max DPI", weight_g: "Weight (g)", sensor: "Sensor", buttons: "Buttons",
  // Router
  wifi_standard: "WiFi Standard", max_speed_mbps: "Max Speed (Mbps)",
  frequency_bands: "Bands", ethernet_ports: "Ethernet Ports", range_sqft: "Range (sqft)",
};

function specLabel(key: string): string {
  return SPEC_LABELS[key] || key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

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

// ── Public Supabase Storage base URL (bucket made public — permanent, no auth needed) ──
const _B = "https://eswlwrvilpyzuybiucmx.supabase.co/storage/v1/object/public/make-6a3a96ed-product-images";

// ── Category product images (Unsplash fallbacks — last resort if no variant image matches) ──
const categoryFallbacks: Record<string, string> = {
  rgb: "https://images.unsplash.com/photo-1603481546579-65d935ba9cdd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxSR0IlMjBMRUQlMjBzdHJpcCUyMGxpZ2h0aW5nJTIwUEMlMjBkYXJrfGVufDF8fHx8MTc3MjUwMDM2NXww&ixlib=rb-4.1.0&q=80&w=400&utm_source=figma&utm_medium=referral",
};

// ── Variant image store — pre-populated with 43 public Storage URLs ──
// Keys match what getImageKeysForComponent() generates.
// Generic brand fallbacks (cpu_intel, gpu_nvidia, etc.) and category-level
// keys are included so every component resolves to a real product photo.
const variantImages: Record<string, string> = {
  // ── CPUs – Intel ──
  cpu_intel_lga1700_i5: `${_B}/cpu_intel_lga1700_i5.webp`,
  cpu_intel_lga1700_i7: `${_B}/cpu_intel_lga1700_i7.webp`,
  cpu_intel_lga1700_i9: `${_B}/cpu_intel_lga1700_i9.webp`,
  cpu_intel_lga1851_i5: `${_B}/cpu_intel_lga1851_i5.webp`,
  cpu_intel_lga1851_i7: `${_B}/cpu_intel_lga1851_i7.webp`,
  cpu_intel_lga1851_i9: `${_B}/cpu_intel_lga1851_i9.webp`,
  cpu_intel:            `${_B}/cpu_intel_lga1700_i7.webp`,  // generic Intel fallback

  // ── CPUs – AMD ──
  cpu_amd_am4_ryzen_5: `${_B}/cpu_amd_am4_ryzen_5.webp`,
  cpu_amd_am4_ryzen_7: `${_B}/cpu_amd_am4_ryzen_7.webp`,
  cpu_amd_am4_ryzen_9: `${_B}/cpu_amd_am4_ryzen_9.webp`,
  cpu_amd_am5_ryzen_5: `${_B}/cpu_amd_am5_ryzen_5.webp`,
  cpu_amd_am5_ryzen_7: `${_B}/cpu_amd_am5_ryzen_7.webp`,
  cpu_amd_am5_ryzen_9: `${_B}/cpu_amd_am5_ryzen_9.webp`,
  cpu_amd:             `${_B}/cpu_amd_am5_ryzen_7.webp`,   // generic AMD fallback
  cpu:                 `${_B}/cpu_intel_lga1700_i7.webp`,   // category fallback

  // ── GPUs – NVIDIA ──
  gpu_nvidia_three_fan: `${_B}/gpu_nvidia_three_fan.webp`,
  gpu_nvidia_two_fan:   `${_B}/NVIDIA_2%20Fan%20GPU.webp`,
  gpu_nvidia_one_fan:   `${_B}/NVIDIA_1%20FAN%20GPU.webp`,
  gpu_nvidia:           `${_B}/gpu_nvidia_three_fan.webp`,  // generic NVIDIA fallback

  // ── GPUs – AMD ──
  gpu_amd_three_fan: `${_B}/gpu_amd_three_fan.webp`,
  gpu_amd_two_fan:   `${_B}/AMD_2%20Fan%20GPU.webp`,
  gpu_amd_one_fan:   `${_B}/AMD_1%20Fan%20GPU.webp`,
  gpu_amd:           `${_B}/gpu_amd_three_fan.webp`,       // generic AMD fallback
  gpu:               `${_B}/gpu_nvidia_three_fan.webp`,     // category fallback

  // ── Motherboards ──
  motherboard_atx:      `${_B}/motherboard_atx.webp`,
  motherboard_e_atx:    `${_B}/motherboard_e_atx.webp`,
  motherboard_m_atx:    `${_B}/motherboard_m_atx.webp`,    // M-ATX → _norm → m_atx
  motherboard_mini_itx: `${_B}/motherboard_mini_itx.webp`,
  motherboard_micro_pc: `${_B}/motherboard_micro_pc.webp`,
  motherboard:          `${_B}/motherboard_atx.webp`,       // category fallback

  // ── RAM ──
  ram_ddr4: `${_B}/ram_ddr4.webp`,
  ram_ddr5: `${_B}/ram_ddr5.webp`,
  ram:      `${_B}/ram_ddr5.webp`,                          // category fallback

  // ── Storage ──
  storage_nvme:     `${_B}/storage_nvme.webp`,
  storage_sata_ssd: `${_B}/storage_ssd.webp`,              // "SATA SSD" → _norm → sata_ssd
  storage_ssd:      `${_B}/storage_ssd.webp`,              // direct match
  storage:          `${_B}/storage_nvme.webp`,              // category fallback

  // ── PSU ──
  psu_atx: `${_B}/psu_atx.webp`,
  psu_sfx: `${_B}/psu_sfx.webp`,
  psu:     `${_B}/psu_atx.webp`,                           // category fallback

  // ── Cases ──
  case_full: `${_B}/case_full.webp`,
  case_mid:  `${_B}/case_mid.webp`,
  case_mini: `${_B}/case_mini.webp`,
  case:      `${_B}/case_mid.webp`,                        // category fallback

  // ── CPU Coolers ──
  cpu_cooler_tower:       `${_B}/cpu_cooler_tower.webp`,
  cpu_cooler_low_profile: `${_B}/cpu_cooler_low_profile.webp`,
  cpu_cooler_aio:         `${_B}/cpu_cooler_aio.webp`,
  cpu_cooler:             `${_B}/cpu_cooler_tower.webp`,   // category fallback

  // ── Case Fans ──
  case_fan: `${_B}/case_fan.webp`,

  // ── Monitors ──
  monitor_lg:      `${_B}/monitor_lg.webp`,
  monitor_samsung: `${_B}/monitor_samsung.webp`,
  monitor:         `${_B}/monitor_lg.webp`,                // category fallback

  // ── Keyboards ──
  keyboard_keychron: `${_B}/keyboard_keychron.webp`,
  keyboard:          `${_B}/keyboard.webp`,                // also category fallback

  // ── Mice ──
  mouse_logitech: `${_B}/mouse_logitech.webp`,
  mouse:          `${_B}/mouse.webp`,                      // also category fallback

  // ── Routers ──
  router_asus:    `${_B}/router_asus.webp`,
  router_tp_link: `${_B}/router_tp_link.webp`,
  router:         `${_B}/router_asus.webp`,                // category fallback
};

// ── Spec → image key mapping ──
// Given a component's category + specs, derives the best variant key.
const _norm = (s: string) => s.toLowerCase().replace(/[\s-]+/g, "_");

function getImageKeysForComponent(category: string, comp?: ComponentData | null): string[] {
  if (!comp) return [category];
  const s = comp.specs as Record<string, any>;

  switch (category) {
    case "cpu": {
      const brand = _norm(comp.brand || "");
      const socket = _norm(s.socket || "");
      const name = comp.name || "";
      let tier = "";
      if (brand === "intel") {
        const m = name.match(/i(\d)/i);
        if (m) tier = `i${m[1]}`;
      } else if (brand === "amd") {
        const m = name.match(/Ryzen\s*(\d)/i);
        if (m) tier = `ryzen_${m[1]}`;
      }
      const keys: string[] = [];
      if (brand && socket && tier) keys.push(`cpu_${brand}_${socket}_${tier}`);
      if (brand && socket) keys.push(`cpu_${brand}_${socket}`);
      if (brand) keys.push(`cpu_${brand}`);
      return keys.length > 0 ? keys : [category];
    }
    case "motherboard": {
      const ff = s.form_factor;
      if (ff) return [`motherboard_${_norm(ff)}`, category];
      return [category];
    }
    case "gpu": {
      const brand = _norm(comp.brand || "");
      const sc = s.gpu_size_class;
      const keys: string[] = [];
      if (brand && sc) {
        keys.push(`gpu_${brand}_${_norm(sc)}`);
        // three_fan fallback → two_fan; low_profile fallback → one_fan
        if (sc === "three_fan") keys.push(`gpu_${brand}_two_fan`);
        if (sc === "low_profile") keys.push(`gpu_${brand}_one_fan`);
      }
      if (brand) keys.push(`gpu_${brand}`);
      return keys.length > 0 ? keys : [category];
    }
    case "ram": {
      const type = s.type;
      if (type) return [`ram_${_norm(type)}`, category];
      return [category];
    }
    case "storage": {
      const type = s.type;
      if (type) return [`storage_${_norm(type)}`, category];
      return [category];
    }
    case "psu": {
      const ff = s.form_factor;
      if (ff) return [`psu_${_norm(ff)}`, category];
      return [category];
    }
    case "case": {
      const ffs: string[] = s.supported_mobo_form_factors || [];
      if (ffs.includes("E-ATX")) return ["case_full", category];
      if (ffs.includes("ATX")) return ["case_mid", category];
      if (ffs.some((f: string) => f === "Mini ITX" || f === "Micro PC")) return ["case_mini", category];
      return [category];
    }
    case "cpu_cooler": {
      const type = s.type;
      if (type) return [`cpu_cooler_${_norm(type)}`, category];
      return [category];
    }
    case "monitor": {
      const brand = _norm(comp.brand || "");
      if (brand) return [`monitor_${brand}`, category];
      return [category];
    }
    case "router": {
      const brand = _norm(comp.brand || "");
      if (brand) return [`router_${brand}`, category];
      return [category];
    }
    case "mouse": {
      const brand = _norm(comp.brand || "");
      if (brand) return [`mouse_${brand}`, category];
      return [category];
    }
    case "keyboard": {
      const brand = _norm(comp.brand || "");
      if (brand) return [`keyboard_${brand}`, category];
      return [category];
    }
    default:
      return [category];
  }
}

/**
 * Resolve the best image URL for a component.
 * Priority: variant image from bucket → category bucket image → Unsplash fallback
 */
export function getComponentImageUrl(category: string, comp?: ComponentData | null): string | undefined {
  const keys = getImageKeysForComponent(category, comp);
  for (const key of keys) {
    if (variantImages[key]) return variantImages[key];
  }
  return variantImages[category]
    || categoryFallbacks[category];
}

// ── Image update machinery (kept for API compatibility) ──
const _storageImageListeners = new Set<() => void>();

/** Call this to notify all mounted PCNode components to re-render with new images */
export function notifyImageUpdate() {
  _storageImageListeners.forEach((fn) => fn());
}

/** No-op in offline mode — all 43 variant images are pre-loaded above */
export async function refreshCategoryImages() {
  console.log(`Variant images pre-loaded: ${Object.keys(variantImages).length} keys`);
}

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
        { id: "case-acc1", label: "Acc 1", type: "accessory", side: "right" },
        { id: "case-acc2", label: "Acc 2", type: "accessory", side: "right" },
        { id: "case-acc3", label: "Acc 3", type: "accessory", side: "right" },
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
    case "keyboard":
      ports.push({ id: "kb-case", label: "Case", type: "accessory", side: "left" });
      break;
    case "mouse":
      ports.push({ id: "mouse-case", label: "Case", type: "accessory", side: "left" });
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

// Specs from connected nodes (keyed by their category)
export type ConnectedSpecs = Record<string, Record<string, any>>;

/**
 * Filter components based on compatibility with connected node specs.
 * Returns the subset of `comps` that are compatible.
 */
function filterByCompatibility(
  category: string,
  comps: ComponentData[],
  connected: ConnectedSpecs
): ComponentData[] {
  if (Object.keys(connected).length === 0) return comps;

  return comps.filter((comp) => {
    const s = comp.specs;

    // CPU ↔ Motherboard: socket + memory_type
    if (category === "cpu" && connected.motherboard) {
      const mobo = connected.motherboard;
      if (mobo.socket && s.socket !== mobo.socket) return false;
      if (mobo.memory_type && s.memory_type !== mobo.memory_type) return false;
    }

    // Motherboard  CPU: socket + memory_type
    if (category === "motherboard" && connected.cpu) {
      const cpu = connected.cpu;
      if (cpu.socket && s.socket !== cpu.socket) return false;
      if (cpu.memory_type && s.memory_type !== cpu.memory_type) return false;
    }

    // RAM ↔ Motherboard: type matches memory_type, sticks ≤ ram_slots
    if (category === "ram" && connected.motherboard) {
      const mobo = connected.motherboard;
      if (mobo.memory_type && s.type !== mobo.memory_type) return false;
      if (mobo.ram_slots && s.sticks > mobo.ram_slots) return false;
    }

    // Motherboard ↔ RAM
    if (category === "motherboard" && connected.ram) {
      const ram = connected.ram;
      if (ram.type && s.memory_type !== ram.type) return false;
    }

    // GPU ↔ Case: length_mm ≤ max_gpu_length_mm
    if (category === "gpu" && connected.case) {
      const cs = connected.case;
      if (cs.max_gpu_length_mm && s.length_mm > cs.max_gpu_length_mm) return false;
    }

    // GPU ↔ Motherboard: for Micro PC, filter by max_gpu_length_mm and gpu_size_class
    if (category === "gpu" && connected.motherboard) {
      const mobo = connected.motherboard;
      if (mobo.max_gpu_length_mm && s.length_mm > mobo.max_gpu_length_mm) return false;
      if (mobo.gpu_size_class && mobo.gpu_size_class !== "none" && s.gpu_size_class !== mobo.gpu_size_class) return false;
      // Micro PC with no GPU slot at all
      if (mobo.gpu_size_class === "none") return false;
    }

    // Case ↔ Motherboard: form factor support
    if (category === "case" && connected.motherboard) {
      const mobo = connected.motherboard;
      if (mobo.form_factor && Array.isArray(s.supported_mobo_form_factors)) {
        if (!s.supported_mobo_form_factors.includes(mobo.form_factor)) return false;
      }
    }

    // Case ↔ PSU: form factor support
    if (category === "case" && connected.psu) {
      const psu = connected.psu;
      if (psu.form_factor && Array.isArray(s.supported_psu_form_factors)) {
        if (!s.supported_psu_form_factors.includes(psu.form_factor)) return false;
      }
    }

    // PSU ↔ Case: form factor support
    if (category === "psu" && connected.case) {
      const cs = connected.case;
      if (Array.isArray(cs.supported_psu_form_factors) && s.form_factor) {
        if (!cs.supported_psu_form_factors.includes(s.form_factor)) return false;
      }
    }

    // CPU Cooler ↔ CPU: socket support + TDP
    if (category === "cpu_cooler" && connected.cpu) {
      const cpu = connected.cpu;
      if (cpu.socket && Array.isArray(s.supported_sockets)) {
        if (!s.supported_sockets.includes(cpu.socket)) return false;
      }
    }

    // CPU Cooler ↔ Case: height fits
    if (category === "cpu_cooler" && connected.case) {
      const cs = connected.case;
      if (cs.max_cooler_height_mm && s.height_mm > cs.max_cooler_height_mm) return false;
    }

    // Motherboard ↔ Case (reverse direction — mobo choosing based on connected case)
    if (category === "motherboard" && connected.case) {
      const cs = connected.case;
      if (Array.isArray(cs.supported_mobo_form_factors) && s.form_factor) {
        if (!cs.supported_mobo_form_factors.includes(s.form_factor)) return false;
      }
    }

    return true;
  });
}

interface PCNodeProps {
  node: PCNodeState;
  zoom: number;
  isDragging: boolean;
  isSelected?: boolean;
  isAnimatingLayout?: boolean;
  layoutIndex?: number;
  onComponentSelect: (nodeId: string, componentId: string) => void;
  onDelete: (nodeId: string) => void;
  onDragStart: (nodeId: string, e: React.MouseEvent) => void;
  onPortMouseDown: (nodeId: string, portId: string, side: "left" | "right", e: React.MouseEvent) => void;
  onPortMouseUp: (nodeId: string, portId: string, side: "left" | "right") => void;
  onDisconnectPort?: (nodeId: string, portId: string) => void;
  portStates: Record<string, string>;
  connectedSpecs?: ConnectedSpecs;
  /** Port ID to show magnetic snap glow on (when edge is being dragged nearby) */
  snapGlowPortId?: string;
  /** Tutorial halo type: 'card' = glow the whole node card, 'ports' = glow specific port handles */
  tutorialHalo?: "card" | "ports";
  /** When tutorialHalo === 'ports', which port IDs should glow */
  tutorialHaloPortIds?: string[];
  /** Mobile tap-to-connect: the currently pending source port info (null = no pending connection) */
  pendingConnection?: { nodeId: string; portId: string; side: "left" | "right" } | null;
  /** Called when a port is tapped on mobile to start or complete a connection */
  onPortTap?: (nodeId: string, portId: string, side: "left" | "right") => void;
}

export const NODE_WIDTH = 240;
export const NODE_HEADER_HEIGHT = 44;
/** Extra px added to port zone height when the category product image is visible */
export const IMAGE_OFFSET = 226;

/** Whether a category has a product image available (fallback or custom) */
export function categoryHasImage(category: string): boolean {
  return !!categoryFallbacks[category] || !!variantImages[category];
}

/** Compute the port-zone height (used for port spacing inside the node) */
export function getPortZoneHeight(hasComp: boolean, hasImage: boolean): number {
  const base = hasComp ? 180 : 80;
  return base + (hasImage ? IMAGE_OFFSET : 0);
}

/** Estimated total node height (for bounding-box calculations) */
export function getNodeHeight(category: string, hasComp: boolean): number {
  const hasImg = hasComp && categoryHasImage(category);
  // header + body content (dropdown ~32, specs ~160, padding ~16, filter ~20)
  const bodyContent = hasComp ? 228 : 60;
  const imgH = hasImg ? IMAGE_OFFSET + 10 : 0; // image container + margin
  return NODE_HEADER_HEIGHT + imgH + bodyContent;
}

export const PCNode = memo(function PCNode({
  node,
  zoom,
  isDragging,
  isSelected,
  isAnimatingLayout,
  layoutIndex,
  onComponentSelect,
  onDelete,
  onDragStart,
  onPortMouseDown,
  onPortMouseUp,
  onDisconnectPort,
  portStates,
  connectedSpecs,
  snapGlowPortId,
  tutorialHalo,
  tutorialHaloPortIds,
  pendingConnection,
  onPortTap,
}: PCNodeProps) {
  const { id, category, subType, selectedComponentId } = node;
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedComp, setSelectedComp] = useState<ComponentData | null>(null);
  const [filterBypassed, setFilterBypassed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [, forceRender] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const nodeRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const wasDraggingRef = useRef(false);

  // Subscribe to image updates from storage
  useEffect(() => {
    const cb = () => forceRender((n) => n + 1);
    _storageImageListeners.add(cb);
    return () => { _storageImageListeners.delete(cb); };
  }, []);

  // Close dropdown when clicking/touching outside
  useEffect(() => {
    if (!dropdownOpen) return;
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [dropdownOpen]);

  // Clear search when dropdown closes; auto-focus input when it opens
  useEffect(() => {
    if (!dropdownOpen) {
      setSearchTerm("");
    } else {
      // Delay focus so the DOM has rendered the input
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [dropdownOpen]);

  // Spring drop-bounce effect when drag ends
  useEffect(() => {
    if (wasDraggingRef.current && !isDragging && nodeRef.current) {
      animate(nodeRef.current, { scale: [1.02, 1] }, { type: "spring", stiffness: 400, damping: 22 });
    }
    wasDraggingRef.current = !!isDragging;
  }, [isDragging]);

  // Get all components for this category + subType filter
  const baseComponents = useMemo(() => {
    const comps = getComponentsByCategory(category);
    if (subType && category === "motherboard") {
      return comps.filter((c) => c.specs.form_factor === subType);
    } else if (subType && category === "gpu") {
      return comps.filter((c) => c.specs.gpu_size_class === subType);
    } else if (subType && category === "cpu_cooler") {
      return comps.filter((c) => c.specs.type === subType);
    } else if (subType && category === "psu") {
      return comps.filter((c) => c.specs.form_factor === subType);
    }
    return comps;
  }, [category, subType]);

  // Apply compatibility filtering based on connected nodes
  const availableComponents = useMemo(() => {
    if (filterBypassed) return baseComponents;
    if (!connectedSpecs || Object.keys(connectedSpecs).length === 0) return baseComponents;
    return filterByCompatibility(category, baseComponents, connectedSpecs);
  }, [baseComponents, connectedSpecs, category, filterBypassed]);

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

  // Hint text showing filter context
  const filterHint = useMemo(() => {
    if (!connectedSpecs || Object.keys(connectedSpecs).length === 0) return null;
    const hints: string[] = [];
    if (category === "cpu" && connectedSpecs.motherboard) {
      if (connectedSpecs.motherboard.socket) hints.push(connectedSpecs.motherboard.socket);
      if (connectedSpecs.motherboard.memory_type) hints.push(connectedSpecs.motherboard.memory_type);
    }
    if (category === "ram" && connectedSpecs.motherboard) {
      if (connectedSpecs.motherboard.memory_type) hints.push(connectedSpecs.motherboard.memory_type);
    }
    if (category === "cpu_cooler" && connectedSpecs.cpu) {
      if (connectedSpecs.cpu.socket) hints.push(connectedSpecs.cpu.socket);
    }
    if (category === "psu" && connectedSpecs.case) {
      const ffs = connectedSpecs.case.supported_psu_form_factors;
      if (Array.isArray(ffs)) hints.push(ffs.join("/"));
    }
    if (category === "case" && connectedSpecs.motherboard) {
      if (connectedSpecs.motherboard.form_factor) hints.push(connectedSpecs.motherboard.form_factor);
    }
    if (category === "motherboard" && connectedSpecs.cpu) {
      if (connectedSpecs.cpu.socket) hints.push(connectedSpecs.cpu.socket);
    }
    return hints.length > 0 ? hints.join(" · ") : null;
  }, [connectedSpecs, category]);

  return (
    <motion.div
      ref={nodeRef}
      className="absolute select-none"
      style={{
        left: 0,
        top: 0,
        width: NODE_WIDTH,
        zIndex: isDragging ? 20 : 10,
      }}
      initial={{ scale: 0.8, opacity: 0, x: node.x, y: node.y }}
      animate={{
        x: node.x,
        y: node.y,
        scale: 1,
        opacity: 1,
      }}
      exit={{ scale: 0.8, opacity: 0, transition: { duration: 0.15 } }}
      transition={
        isDragging
          ? { duration: 0 }
          : isAnimatingLayout
            ? {
                type: "spring",
                stiffness: 80,
                damping: 18,
                mass: 1,
                delay: (layoutIndex ?? 0) * 0.04,
              }
            : { type: "spring", stiffness: 500, damping: 30, mass: 0.8 }
      }
    >
      <div
        className={`rounded-xl overflow-visible${tutorialHalo === "card" ? " nexus-halo" : ""}`}
        style={{
          background: "linear-gradient(180deg, #05404f 0%, #022d38 100%)",
          border: isSelected
            ? "1.5px solid rgba(0,195,232,0.7)"
            : "1px solid var(--nx-border)",
          // Remove inline box-shadow when halo is active so the CSS animation wins
          boxShadow:
            tutorialHalo === "card"
              ? undefined
              : isSelected
                ? "0 0 16px rgba(0,195,232,0.35), 0 6px 24px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)"
                : "0 6px 24px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07), inset 0 -1px 0 rgba(0,0,0,0.25)",
        }}
      >
        {/* Header - draggable */}
        <div
          className="flex items-center gap-2 px-3 py-3 rounded-t-xl cursor-grab active:cursor-grabbing"
          data-node-drag={id}
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.15) 100%)",
            borderBottom: "1px solid var(--nx-border)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
            onDragStart(id, e);
          }}
        >
          <span style={{ color: "var(--nx-accent-bright)" }}>{iconMap[category] || <Box className="w-4 h-4" />}</span>
          <span className="text-xs font-semibold text-white truncate flex-1">{title}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(id); }}
            className="text-gray-600 hover:text-red-400 transition-colors p-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div
          className="px-3 py-2"
          style={{ boxShadow: "inset 0 2px 6px rgba(0,0,0,0.2)" }}
        >
          {/* Category product image — spec-aware variant lookup */}
          {selectedComp && getComponentImageUrl(category, selectedComp) && (
            <div
              className="mb-2 rounded-lg overflow-hidden relative group/img cursor-pointer"
              style={{
                background: "#ffffff",
                border: "1px solid rgba(0,0,0,0.08)",
              }}
              onClick={(e) => { e.stopPropagation(); setLightboxOpen(true); }}
            >
              <div className="relative w-full" style={{ paddingBottom: "100%" }}>
                <img
                  src={getComponentImageUrl(category, selectedComp)}
                  alt={selectedComp.name}
                  className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] object-contain transition-transform duration-200 group-hover/img:scale-105"
                  loading="lazy"
                  draggable={false}
                  onError={(e) => { (e.target as HTMLImageElement).parentElement!.parentElement!.style.display = "none"; }}
                />
              </div>
              {/* Expand hint overlay */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity bg-black/30">
                <Maximize2 className="w-5 h-5 text-white drop-shadow-lg" />
              </div>
            </div>
          )}

          {/* Filter hint badge */}
          {filterHint && (
            <div
              className="mb-1.5 px-2 py-0.5 rounded text-[9px] truncate flex items-center gap-1"
              style={{
                background: filterBypassed ? "rgba(239,68,68,0.12)" : "rgba(0,128,128,0.12)",
                border: filterBypassed ? "1px solid rgba(239,68,68,0.25)" : "1px solid rgba(0,128,128,0.2)",
                color: filterBypassed ? "#f87171" : "var(--nx-accent-bright)",
              }}
            >
              <span className="truncate flex-1">
                {filterBypassed ? "Filter off" : `Filtered: ${filterHint}`} ({availableComponents.length})
              </span>
              <button
                onClick={(e) => { e.stopPropagation(); setFilterBypassed((b) => !b); }}
                className="shrink-0 rounded-full p-0.5 transition-colors hover:bg-white/10"
                title={filterBypassed ? "Re-enable compatibility filter" : "Remove filter (show all)"}
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          )}

          {/* Dropdown */}
          <div className="relative" ref={dropdownRef} data-tutorial="node-dropdown">
            <button
              onClick={(e) => { e.stopPropagation(); setDropdownOpen(!dropdownOpen); }}
              className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors"
              style={{
                background: "rgba(0,0,0,0.25)",
                border: "1px solid var(--nx-border)",
                color: "var(--nx-text-secondary)",
                boxShadow: "inset 0 1px 3px rgba(0,0,0,0.25), 0 1px 0 rgba(255,255,255,0.03)",
              }}
            >
              <span className="truncate">{selectedComp ? selectedComp.name : "Select component..."}</span>
              <ChevronDown className="w-3 h-3 shrink-0 ml-1" />
            </button>
            {dropdownOpen && (
              <div
                className="absolute top-full left-0 right-0 mt-1 rounded-lg overflow-hidden"
                style={{
                  zIndex: 100,
                  background: "linear-gradient(180deg, #05404f, #022d38)",
                  border: "1px solid var(--nx-border)",
                  boxShadow: "0 8px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
                }}
              >
                {/* Search input */}
                {availableComponents.length > 3 && (
                  <div className="px-2 pt-2 pb-1 sticky top-0" style={{ background: "#05404f" }}>
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Search..."
                      className="w-full px-2 py-1 rounded text-[11px] outline-none"
                      style={{
                        background: "rgba(0,0,0,0.3)",
                        border: "1px solid var(--nx-border)",
                        color: "var(--nx-text-secondary)",
                      }}
                    />
                  </div>
                )}
                <div className="max-h-40 overflow-y-auto">
                  {(() => {
                    const term = searchTerm.toLowerCase().trim();
                    const filtered = term
                      ? availableComponents.filter(
                          (c) =>
                            c.name.toLowerCase().includes(term) ||
                            c.brand.toLowerCase().includes(term)
                        )
                      : availableComponents;

                    if (filtered.length === 0) {
                      return (
                        <div className="px-3 py-2 text-xs" style={{ color: "var(--nx-text-faint)" }}>
                          {searchTerm ? "No matches" : baseComponents.length > 0
                            ? "No compatible components (check connections)"
                            : "No components available"}
                        </div>
                      );
                    }

                    return filtered.map((comp) => (
                      <button
                        key={comp.id}
                        onClick={(e) => { e.stopPropagation(); handleSelect(comp); }}
                        className="w-full text-left px-3 py-2 text-xs transition-colors"
                        style={{
                          borderBottom: "1px solid var(--nx-border)",
                          background: selectedComp?.id === comp.id ? "rgba(0,128,128,0.15)" : "transparent",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,128,128,0.15)"; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = selectedComp?.id === comp.id ? "rgba(0,128,128,0.15)" : "transparent"; }}
                      >
                        <div className="text-white font-medium">{comp.name}</div>
                        <div className="text-[10px]" style={{ color: "var(--nx-text-faint)" }}>{comp.brand} &middot; ${comp.price_usd}</div>
                      </button>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Expanded specs */}
          {selectedComp && (
            <div className="mt-2 pt-2 space-y-1" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex justify-between text-[10px]">
                <span style={{ color: "#f59e0b" }}>Brand</span>
                <span className="text-white">{selectedComp.brand}</span>
              </div>
              {Object.entries(selectedComp.specs).slice(0, 4).map(([key, val]) => (
                <div key={key} className="flex justify-between text-[10px]">
                  <span style={{ color: "#f59e0b" }}>{specLabel(key)}</span>
                  <span className="text-right max-w-[120px] truncate text-white">
                    {typeof val === "boolean" ? (val ? "Yes" : "No") :
                     Array.isArray(val) ? val.join(", ") : String(val)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-[10px] pt-1" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                <span style={{ color: "#f59e0b" }}>Price</span>
                <span className="text-emerald-400 font-semibold">${selectedComp.price_usd}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Left ports */}
      {leftPorts.map((port, i) => {
        const hasImg = !!(selectedComp && getComponentImageUrl(category, selectedComp));
        const totalHeight = getPortZoneHeight(!!selectedComp, hasImg);
        const spacing = totalHeight / (leftPorts.length + 1);
        const top = NODE_HEADER_HEIGHT + spacing * (i + 1);
        const state = portStates[port.id];
        const effectiveType = (category === "motherboard" && port.id === "mobo-gpu" && (state === "blue" || state === "blue-dash"))
          ? "accessory" as const
          : port.type;
        const color = getPortColor(effectiveType, state);
        const portLabel = (category === "motherboard" && port.id === "mobo-gpu" && (state === "blue" || state === "blue-dash"))
          ? "GPU (iGPU)"
          : port.label;
        const isPortHaloed = tutorialHalo === "ports" && tutorialHaloPortIds?.includes(port.id);
        const isConnected = state === "green";
        const isSnapGlow = snapGlowPortId === port.id;
        const isPendingSrc = pendingConnection?.nodeId === id && pendingConnection?.portId === port.id;
        const isPendingTgt = !!pendingConnection && pendingConnection.nodeId !== id;
        const isTapMode = !!pendingConnection;

        return (
          <div
            key={port.id}
            className="absolute group/port"
            data-port-tap={`${id}:${port.id}:left`}
            style={{
              left: isTapMode && isPendingTgt ? -22 : -14,
              top: (isTapMode && isPendingTgt ? top - 22 : top - 14),
              width: isTapMode && isPendingTgt ? 44 : 28,
              height: isTapMode && isPendingTgt ? 44 : 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: isTapMode ? 30 : undefined,
            }}
            onMouseDown={(e) => { e.stopPropagation(); onPortMouseDown(id, port.id, "left", e); }}
            onMouseUp={(e) => { e.stopPropagation(); onPortMouseUp(id, port.id, "left"); }}
            onTouchEnd={(e) => { if (onPortTap) { e.stopPropagation(); e.preventDefault(); onPortTap(id, port.id, "left"); } }}
            {...(i === 0 ? { "data-tutorial": "node-port" } : {})}
          >
            <div
              className={`rounded-full cursor-crosshair border-2 transition-all group-hover/port:scale-125${isPortHaloed ? " nexus-halo-port" : ""}${isSnapGlow ? " nexus-snap-glow" : ""}`}
              style={{
                width: isPendingSrc ? 20 : isTapMode && isPendingTgt ? 18 : 12,
                height: isPendingSrc ? 20 : isTapMode && isPendingTgt ? 18 : 12,
                borderColor: isPendingSrc ? "#00c3e8" : isPortHaloed ? undefined : (isSnapGlow ? "#22c55e" : color),
                background: isPendingSrc ? "#00c3e8" : isPortHaloed ? "#022d38" : (isSnapGlow ? "#22c55e" : (state === "green" ? color : "#022d38")),
                borderStyle: !isPortHaloed && (state === "red-dash" || state === "blue-dash") ? "dashed" : "solid",
                boxShadow: isPendingSrc ? "0 0 16px #00c3e8aa, 0 0 32px #00c3e855"
                  : isTapMode && isPendingTgt ? `0 0 12px ${color}aa, 0 0 24px ${color}55`
                  : isPortHaloed ? undefined : (isSnapGlow ? "0 0 12px #22c55eaa, 0 0 24px #22c55e55" : (state === "red-pulse" ? `0 0 8px ${color}88` : state === "green" ? `0 0 6px ${color}88` : `0 0 5px ${color}66`)),
                animation: isPendingSrc ? "tapConnectPulse 1s ease-in-out infinite"
                  : isTapMode && isPendingTgt ? "tapTargetPulse 1.2s ease-in-out infinite"
                  : isPortHaloed ? undefined : (isSnapGlow ? "snapPulse 0.8s ease-in-out infinite" : (state === "red-pulse" ? "portPulse 1.5s ease-in-out infinite" : "none")),
                transform: isPendingSrc ? "scale(1.3)" : isSnapGlow ? "scale(1.6)" : undefined,
                opacity: isTapMode && !isPendingSrc && !isPendingTgt ? 0.3 : 1,
              }}
            />
            <span
              className="absolute top-0.5 text-[9px] font-semibold whitespace-nowrap pointer-events-none transition-opacity"
              style={{
                color: isPendingSrc ? "#00c3e8" : "#5eead4",
                opacity: isPendingSrc ? 1 : (isTapMode && isPendingTgt ? 1 : (state === "green" ? 0 : 0.85)),
                right: "100%",
                marginRight: 6,
              }}
            >
              {portLabel}
            </span>
            {isConnected && onDisconnectPort && !isTapMode && (
              <button
                className="absolute opacity-0 group-hover/port:opacity-100 transition-opacity rounded-full flex items-center justify-center"
                style={{ width: 14, height: 14, right: -16, top: -2, background: "rgba(239,68,68,0.85)", border: "1px solid #022d38", zIndex: 2, cursor: "pointer" }}
                title="Disconnect"
                onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); onDisconnectPort(id, port.id); }}
              >
                <X className="w-2 h-2 text-white" />
              </button>
            )}
          </div>
        );
      })}

      {/* Right ports */}
      {rightPorts.map((port, i) => {
        const hasImg = !!(selectedComp && getComponentImageUrl(category, selectedComp));
        const totalHeight = getPortZoneHeight(!!selectedComp, hasImg);
        const spacing = totalHeight / (rightPorts.length + 1);
        const top = NODE_HEADER_HEIGHT + spacing * (i + 1);
        const color = getPortColor(port.type, portStates[port.id]);
        const state = portStates[port.id];
        const isPortHaloed = tutorialHalo === "ports" && tutorialHaloPortIds?.includes(port.id);
        const isConnected = state === "green";
        const isSnapGlow = snapGlowPortId === port.id;
        const isPendingSrc = pendingConnection?.nodeId === id && pendingConnection?.portId === port.id;
        const isPendingTgt = !!pendingConnection && pendingConnection.nodeId !== id;
        const isTapMode = !!pendingConnection;

        return (
          <div
            key={port.id}
            className="absolute group/port"
            data-port-tap={`${id}:${port.id}:right`}
            style={{
              right: isTapMode && isPendingTgt ? -22 : -14,
              top: (isTapMode && isPendingTgt ? top - 22 : top - 14),
              width: isTapMode && isPendingTgt ? 44 : 28,
              height: isTapMode && isPendingTgt ? 44 : 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: isTapMode ? 30 : undefined,
            }}
            onMouseDown={(e) => { e.stopPropagation(); onPortMouseDown(id, port.id, "right", e); }}
            onMouseUp={(e) => { e.stopPropagation(); onPortMouseUp(id, port.id, "right"); }}
            onTouchEnd={(e) => { if (onPortTap) { e.stopPropagation(); e.preventDefault(); onPortTap(id, port.id, "right"); } }}
          >
            <div
              className={`rounded-full cursor-crosshair border-2 transition-all group-hover/port:scale-125${isPortHaloed ? " nexus-halo-port" : ""}${isSnapGlow ? " nexus-snap-glow" : ""}`}
              style={{
                width: isPendingSrc ? 20 : isTapMode && isPendingTgt ? 18 : 12,
                height: isPendingSrc ? 20 : isTapMode && isPendingTgt ? 18 : 12,
                borderColor: isPendingSrc ? "#00c3e8" : isPortHaloed ? undefined : (isSnapGlow ? "#22c55e" : color),
                background: isPendingSrc ? "#00c3e8" : isPortHaloed ? "#022d38" : (isSnapGlow ? "#22c55e" : (state === "green" ? color : "#022d38")),
                borderStyle: !isPortHaloed && (state === "red-dash" || state === "blue-dash") ? "dashed" : "solid",
                boxShadow: isPendingSrc ? "0 0 16px #00c3e8aa, 0 0 32px #00c3e855"
                  : isTapMode && isPendingTgt ? `0 0 12px ${color}aa, 0 0 24px ${color}55`
                  : isPortHaloed ? undefined : (isSnapGlow ? "0 0 12px #22c55eaa, 0 0 24px #22c55e55" : (state === "red-pulse" ? `0 0 8px ${color}88` : state === "green" ? `0 0 6px ${color}88` : `0 0 5px ${color}66`)),
                animation: isPendingSrc ? "tapConnectPulse 1s ease-in-out infinite"
                  : isTapMode && isPendingTgt ? "tapTargetPulse 1.2s ease-in-out infinite"
                  : isPortHaloed ? undefined : (isSnapGlow ? "snapPulse 0.8s ease-in-out infinite" : (state === "red-pulse" ? "portPulse 1.5s ease-in-out infinite" : "none")),
                transform: isPendingSrc ? "scale(1.3)" : isSnapGlow ? "scale(1.6)" : undefined,
                opacity: isTapMode && !isPendingSrc && !isPendingTgt ? 0.3 : 1,
              }}
            />
            <span
              className="absolute top-0.5 text-[9px] font-semibold whitespace-nowrap pointer-events-none transition-opacity"
              style={{
                color: isPendingSrc ? "#00c3e8" : "#5eead4",
                opacity: isPendingSrc ? 1 : (isTapMode && isPendingTgt ? 1 : (state === "green" ? 0 : 0.85)),
                left: "100%",
                marginLeft: 6,
              }}
            >
              {port.label}
            </span>
            {isConnected && onDisconnectPort && !isTapMode && (
              <button
                className="absolute opacity-0 group-hover/port:opacity-100 transition-opacity rounded-full flex items-center justify-center"
                style={{ width: 14, height: 14, left: -16, top: -2, background: "rgba(239,68,68,0.85)", border: "1px solid #022d38", zIndex: 2, cursor: "pointer" }}
                title="Disconnect"
                onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); onDisconnectPort(id, port.id); }}
              >
                <X className="w-2 h-2 text-white" />
              </button>
            )}
          </div>
        );
      })}

      {/* Pulse animation */}
      <style>{`
        @keyframes portPulse {
          0%, 100% { box-shadow: 0 0 4px #ef444444; }
          50% { box-shadow: 0 0 14px #ef4444bb; }
        }
        @keyframes snapPulse {
          0%, 100% { box-shadow: 0 0 4px #22c55e44; }
          50% { box-shadow: 0 0 14px #22c55ebb; }
        }
        @keyframes tapConnectPulse {
          0%, 100% { box-shadow: 0 0 8px #00c3e866; }
          50% { box-shadow: 0 0 24px #00c3e8cc, 0 0 40px #00c3e844; }
        }
        @keyframes tapTargetPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
      `}</style>

      {/* Lightbox — full-size image portal */}
      {lightboxOpen && selectedComp && getComponentImageUrl(category, selectedComp) && createPortal(
        <AnimatePresence>
          <motion.div
            key="lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 flex items-center justify-center cursor-pointer"
            style={{ zIndex: 99999, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }}
            onClick={() => setLightboxOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="relative max-w-[80vmin] max-h-[80vmin] rounded-2xl overflow-hidden"
              style={{
                background: "#ffffff",
                border: "1px solid rgba(255,255,255,0.1)",
                boxShadow: "0 24px 80px rgba(0,0,0,0.6), 0 0 40px rgba(0,195,232,0.15)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={getComponentImageUrl(category, selectedComp)}
                alt={selectedComp.name}
                className="w-full h-full object-contain p-6"
                draggable={false}
              />
              {/* Component name overlay */}
              <div
                className="absolute bottom-0 left-0 right-0 px-4 py-3"
                style={{
                  background: "linear-gradient(transparent, rgba(0,0,0,0.8))",
                }}
              >
                <div className="text-white text-sm font-semibold">{selectedComp.name}</div>
                <div className="text-xs" style={{ color: "var(--nx-text-faint)" }}>
                  {selectedComp.brand} &middot; ${selectedComp.price_usd}
                </div>
              </div>
              {/* Close button */}
              <button
                className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.15)" }}
                onClick={() => setLightboxOpen(false)}
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </motion.div>
            {/* Hint text */}
            <div className="absolute bottom-6 text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
              Click anywhere to close
            </div>
          </motion.div>
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
  );
});