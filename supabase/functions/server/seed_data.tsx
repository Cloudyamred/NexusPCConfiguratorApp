// ============================================================
// Nexus PC — Relational-like JSON Database (KV Store Schemas)
// ============================================================
// This file defines all seed data stored as JSON arrays in the
// kv_store under specific keys. The structure mimics relational
// tables with foreign-key-like references via IDs and enums.
// ============================================================

// ─────────────────────────────────────────────────────────────
// KEY: catalog_components
// ─────────────────────────────────────────────────────────────
// A flat array of component objects. Each object has:
//   - id:        unique string identifier (category-brand-model)
//   - category:  enum for filtering ("cpu"|"motherboard"|"gpu"|"ram"|"storage"|"psu"|"case"|"cpu_cooler"|"case_fan"|"rgb"|"monitor"|"keyboard"|"mouse"|"router")
//   - name:      human-readable product name
//   - brand:     manufacturer
//   - price_usd: number
//   - specs:     category-specific nested object
//   - tags:      array of strings for template matching
// ─────────────────────────────────────────────────────────────

export const catalogComponents = [
  // ── CPUs ───────────────────────────────────────────────────
  {
    id: "cpu-intel-i9-14900k",
    category: "cpu",
    name: "Intel Core i9-14900K",
    brand: "Intel",
    price_usd: 549,
    specs: {
      socket: "LGA1700",
      cores: 24,
      threads: 32,
      base_clock_ghz: 3.2,
      boost_clock_ghz: 6.0,
      tdp_watts: 125,
      max_tdp_watts: 253,
      has_igpu: true,
      igpu_name: "Intel UHD 770",
      memory_type: "DDR5",
      pcie_gen: 5
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "cpu-intel-i5-14600k",
    category: "cpu",
    name: "Intel Core i5-14600K",
    brand: "Intel",
    price_usd: 299,
    specs: {
      socket: "LGA1700",
      cores: 14,
      threads: 20,
      base_clock_ghz: 3.5,
      boost_clock_ghz: 5.3,
      tdp_watts: 125,
      max_tdp_watts: 181,
      has_igpu: true,
      igpu_name: "Intel UHD 770",
      memory_type: "DDR5",
      pcie_gen: 5
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "cpu-amd-r9-7950x",
    category: "cpu",
    name: "AMD Ryzen 9 7950X",
    brand: "AMD",
    price_usd: 599,
    specs: {
      socket: "AM5",
      cores: 16,
      threads: 32,
      base_clock_ghz: 4.5,
      boost_clock_ghz: 5.7,
      tdp_watts: 170,
      max_tdp_watts: 230,
      has_igpu: true,
      igpu_name: "AMD Radeon Graphics",
      memory_type: "DDR5",
      pcie_gen: 5
    },
    tags: ["workstation", "gaming", "high-end"]
  },
  {
    id: "cpu-amd-r5-7600",
    category: "cpu",
    name: "AMD Ryzen 5 7600",
    brand: "AMD",
    price_usd: 199,
    specs: {
      socket: "AM5",
      cores: 6,
      threads: 12,
      base_clock_ghz: 3.8,
      boost_clock_ghz: 5.1,
      tdp_watts: 65,
      max_tdp_watts: 88,
      has_igpu: true,
      igpu_name: "AMD Radeon Graphics",
      memory_type: "DDR5",
      pcie_gen: 5
    },
    tags: ["daily", "gaming", "budget"]
  },

  // ── CPUs with iGPU (APUs) ──────────────────────────────────
  {
    id: "cpu-amd-r5-5600g",
    category: "cpu",
    name: "AMD Ryzen 5 5600G",
    brand: "AMD",
    price_usd: 129,
    specs: {
      socket: "AM4",
      cores: 6,
      threads: 12,
      base_clock_ghz: 3.9,
      boost_clock_ghz: 4.4,
      tdp_watts: 65,
      max_tdp_watts: 65,
      has_igpu: true,
      igpu_name: "AMD Radeon Vega 7",
      memory_type: "DDR4",
      pcie_gen: 3
    },
    tags: ["daily", "budget", "igpu"]
  },
  {
    id: "cpu-amd-r5-8600g",
    category: "cpu",
    name: "AMD Ryzen 5 8600G",
    brand: "AMD",
    price_usd: 229,
    specs: {
      socket: "AM5",
      cores: 6,
      threads: 12,
      base_clock_ghz: 4.3,
      boost_clock_ghz: 5.0,
      tdp_watts: 65,
      max_tdp_watts: 65,
      has_igpu: true,
      igpu_name: "AMD Radeon 760M",
      memory_type: "DDR5",
      pcie_gen: 4
    },
    tags: ["gaming", "daily", "mid-range", "igpu"]
  },
  {
    id: "cpu-intel-i7-14700k",
    category: "cpu",
    name: "Intel Core i7-14700K",
    brand: "Intel",
    price_usd: 399,
    specs: {
      socket: "LGA1700",
      cores: 20,
      threads: 28,
      base_clock_ghz: 3.4,
      boost_clock_ghz: 5.6,
      tdp_watts: 125,
      max_tdp_watts: 253,
      has_igpu: true,
      igpu_name: "Intel UHD 770",
      memory_type: "DDR5",
      pcie_gen: 5
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "cpu-amd-r5-5600x",
    category: "cpu",
    name: "AMD Ryzen 5 5600X",
    brand: "AMD",
    price_usd: 159,
    specs: {
      socket: "AM4",
      cores: 6,
      threads: 12,
      base_clock_ghz: 3.7,
      boost_clock_ghz: 4.6,
      tdp_watts: 65,
      max_tdp_watts: 65,
      has_igpu: false,
      igpu_name: null,
      memory_type: "DDR4",
      pcie_gen: 4
    },
    tags: ["gaming", "daily", "mid-range"]
  },

  // ── Motherboards ───────────────────────────────────────────
  {
    id: "mobo-asus-b550f-atx",
    category: "motherboard",
    name: "ASUS ROG Strix B550-F Gaming WiFi II",
    brand: "ASUS",
    price_usd: 189,
    specs: {
      socket: "AM4",
      form_factor: "ATX",
      chipset: "B550",
      ram_slots: 4,
      max_ram_gb: 128,
      memory_type: "DDR4",
      m2_slots: 2,
      pcie_x16_slots: 2,
      pcie_gen: 4,
      usb_ports: 8,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC1220"
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "mobo-msi-b550m-matx",
    category: "motherboard",
    name: "MSI MAG B550M MORTAR WiFi",
    brand: "MSI",
    price_usd: 139,
    specs: {
      socket: "AM4",
      form_factor: "M-ATX",
      chipset: "B550",
      ram_slots: 4,
      max_ram_gb: 128,
      memory_type: "DDR4",
      m2_slots: 2,
      pcie_x16_slots: 1,
      pcie_gen: 4,
      usb_ports: 6,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC1200"
    },
    tags: ["daily", "budget"]
  },
  {
    id: "mobo-asus-rog-z790-eatx",
    category: "motherboard",
    name: "ASUS ROG Maximus Z790 Extreme",
    brand: "ASUS",
    price_usd: 799,
    specs: {
      socket: "LGA1700",
      form_factor: "E-ATX",
      chipset: "Z790",
      ram_slots: 4,
      max_ram_gb: 128,
      memory_type: "DDR5",
      m2_slots: 5,
      pcie_x16_slots: 2,
      pcie_gen: 5,
      usb_ports: 12,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC4082"
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "mobo-msi-mag-b650-atx",
    category: "motherboard",
    name: "MSI MAG B650 TOMAHAWK WiFi",
    brand: "MSI",
    price_usd: 219,
    specs: {
      socket: "AM5",
      form_factor: "ATX",
      chipset: "B650",
      ram_slots: 4,
      max_ram_gb: 128,
      memory_type: "DDR5",
      m2_slots: 2,
      pcie_x16_slots: 2,
      pcie_gen: 4,
      usb_ports: 9,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC4080"
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "mobo-gigabyte-b760m-matx",
    category: "motherboard",
    name: "Gigabyte B760M AORUS Elite",
    brand: "Gigabyte",
    price_usd: 159,
    specs: {
      socket: "LGA1700",
      form_factor: "M-ATX",
      chipset: "B760",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR5",
      m2_slots: 2,
      pcie_x16_slots: 1,
      pcie_gen: 4,
      usb_ports: 6,
      has_wifi: false,
      has_bluetooth: false,
      audio_codec: "ALC897"
    },
    tags: ["daily", "budget"]
  },
  {
    id: "mobo-asus-rog-b650e-mitx",
    category: "motherboard",
    name: "ASUS ROG Strix B650E-I Gaming WiFi",
    brand: "ASUS",
    price_usd: 289,
    specs: {
      socket: "AM5",
      form_factor: "Mini ITX",
      chipset: "B650E",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR5",
      m2_slots: 2,
      pcie_x16_slots: 1,
      pcie_gen: 5,
      usb_ports: 7,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC4080"
    },
    tags: ["gaming", "compact"]
  },
  // ── Micro PC Barebones (include case + PSU + CPU cooler) ────
  {
    id: "micropc-asrock-x300",
    category: "motherboard",
    name: "ASRock DeskMeet X300",
    brand: "ASRock",
    price_usd: 169,
    specs: {
      socket: "AM4",
      form_factor: "Micro PC",
      chipset: "X300",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR4",
      m2_slots: 1,
      pcie_x16_slots: 1,
      pcie_gen: 3,
      max_gpu_length_mm: 200,
      gpu_size_class: "low_profile",
      usb_ports: 4,
      has_wifi: false,
      has_bluetooth: false,
      audio_codec: "Realtek ALC897",
      included_psu_watts: 500,
      included_cooler: true,
      included_case: true
    },
    tags: ["compact", "daily", "budget"]
  },
  {
    id: "micropc-asrock-x600",
    category: "motherboard",
    name: "ASRock DeskMeet X600",
    brand: "ASRock",
    price_usd: 219,
    specs: {
      socket: "AM5",
      form_factor: "Micro PC",
      chipset: "X600",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR5",
      m2_slots: 2,
      pcie_x16_slots: 1,
      pcie_gen: 4,
      max_gpu_length_mm: 200,
      gpu_size_class: "low_profile",
      usb_ports: 5,
      has_wifi: false,
      has_bluetooth: false,
      audio_codec: "Realtek ALC897",
      included_psu_watts: 500,
      included_cooler: true,
      included_case: true
    },
    tags: ["compact", "daily", "mid-range"]
  },
  {
    id: "micropc-asrock-b760",
    category: "motherboard",
    name: "ASRock DeskMeet B760",
    brand: "ASRock",
    price_usd: 229,
    specs: {
      socket: "LGA1700",
      form_factor: "Micro PC",
      chipset: "B760",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR5",
      m2_slots: 2,
      pcie_x16_slots: 1,
      pcie_gen: 4,
      max_gpu_length_mm: 200,
      gpu_size_class: "low_profile",
      usb_ports: 6,
      has_wifi: false,
      has_bluetooth: false,
      audio_codec: "Realtek ALC897",
      included_psu_watts: 500,
      included_cooler: true,
      included_case: true
    },
    tags: ["compact", "daily", "mid-range"]
  },
  {
    id: "micropc-asrock-b660",
    category: "motherboard",
    name: "ASRock DeskMeet B660",
    brand: "ASRock",
    price_usd: 189,
    specs: {
      socket: "LGA1700",
      form_factor: "Micro PC",
      chipset: "B660",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR4",
      m2_slots: 1,
      pcie_x16_slots: 1,
      pcie_gen: 4,
      max_gpu_length_mm: 200,
      gpu_size_class: "low_profile",
      usb_ports: 5,
      has_wifi: false,
      has_bluetooth: false,
      audio_codec: "Realtek ALC897",
      included_psu_watts: 500,
      included_cooler: true,
      included_case: true
    },
    tags: ["compact", "daily", "budget"]
  },
  {
    id: "micropc-msi-nuc",
    category: "motherboard",
    name: "MSI Cubi NUC 1M",
    brand: "MSI",
    price_usd: 249,
    specs: {
      socket: "LGA1700",
      form_factor: "Micro PC",
      chipset: "H610",
      ram_slots: 2,
      max_ram_gb: 64,
      memory_type: "DDR4",
      m2_slots: 1,
      pcie_x16_slots: 0,
      pcie_gen: 0,
      max_gpu_length_mm: 0,
      gpu_size_class: "none",
      usb_ports: 6,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "Realtek ALC256",
      included_psu_watts: 120,
      included_cooler: true,
      included_case: true
    },
    tags: ["compact", "daily", "budget"]
  },

  // ── Intel ATX Motherboard ──────────────────────────────────
  {
    id: "mobo-asus-tuf-z790-atx",
    category: "motherboard",
    name: "ASUS TUF Gaming Z790-Plus WiFi",
    brand: "ASUS",
    price_usd: 259,
    specs: {
      socket: "LGA1700",
      form_factor: "ATX",
      chipset: "Z790",
      ram_slots: 4,
      max_ram_gb: 128,
      memory_type: "DDR5",
      m2_slots: 4,
      pcie_x16_slots: 2,
      pcie_gen: 5,
      usb_ports: 10,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC4080"
    },
    tags: ["gaming", "daily", "mid-range"]
  },

  // ── AMD AM5 M-ATX Motherboard ─────────────────────────────
  {
    id: "mobo-asus-b650m-matx",
    category: "motherboard",
    name: "ASUS TUF Gaming B650M-Plus WiFi",
    brand: "ASUS",
    price_usd: 189,
    specs: {
      socket: "AM5",
      form_factor: "M-ATX",
      chipset: "B650",
      ram_slots: 4,
      max_ram_gb: 128,
      memory_type: "DDR5",
      m2_slots: 2,
      pcie_x16_slots: 1,
      pcie_gen: 4,
      usb_ports: 7,
      has_wifi: true,
      has_bluetooth: true,
      audio_codec: "ALC4080"
    },
    tags: ["gaming", "daily", "mid-range"]
  },

  // ── GPUs ───────────────────────────────────────────────────
  {
    id: "gpu-nvidia-rtx4090",
    category: "gpu",
    name: "NVIDIA GeForce RTX 4090 FE",
    brand: "NVIDIA",
    price_usd: 1599,
    specs: {
      vram_gb: 24,
      vram_type: "GDDR6X",
      tdp_watts: 450,
      length_mm: 336,
      thickness_slots: 3.5,
      recommended_psu_watts: 850,
      pcie_gen: 4,
      fan_count: 3,
      gpu_size_class: "three_fan",
      base_clock_mhz: 2235,
      boost_clock_mhz: 2520
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "gpu-nvidia-rtx4060",
    category: "gpu",
    name: "NVIDIA GeForce RTX 4060",
    brand: "NVIDIA",
    price_usd: 299,
    specs: {
      vram_gb: 8,
      vram_type: "GDDR6",
      tdp_watts: 115,
      length_mm: 240,
      thickness_slots: 2,
      recommended_psu_watts: 550,
      pcie_gen: 4,
      fan_count: 2,
      gpu_size_class: "two_fan",
      base_clock_mhz: 1830,
      boost_clock_mhz: 2460
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "gpu-amd-rx7900xtx",
    category: "gpu",
    name: "AMD Radeon RX 7900 XTX",
    brand: "AMD",
    price_usd: 949,
    specs: {
      vram_gb: 24,
      vram_type: "GDDR6",
      tdp_watts: 355,
      length_mm: 287,
      thickness_slots: 2.5,
      recommended_psu_watts: 800,
      pcie_gen: 4,
      fan_count: 3,
      gpu_size_class: "three_fan",
      base_clock_mhz: 1855,
      boost_clock_mhz: 2500
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "gpu-nvidia-rtx4060-lp",
    category: "gpu",
    name: "NVIDIA GeForce RTX 4060 LP",
    brand: "NVIDIA",
    price_usd: 319,
    specs: {
      vram_gb: 8,
      vram_type: "GDDR6",
      tdp_watts: 115,
      length_mm: 170,
      thickness_slots: 1,
      recommended_psu_watts: 550,
      pcie_gen: 4,
      fan_count: 1,
      gpu_size_class: "low_profile",
      base_clock_mhz: 1830,
      boost_clock_mhz: 2460
    },
    tags: ["compact", "daily"]
  },

  // ── RAM ────────────────────────────────────────────────────
  {
    id: "ram-corsair-ddr5-32gb",
    category: "ram",
    name: "Corsair Vengeance DDR5-6000 32GB (2x16GB)",
    brand: "Corsair",
    price_usd: 109,
    specs: {
      type: "DDR5",
      capacity_gb: 32,
      sticks: 2,
      speed_mhz: 6000,
      latency: "CL30",
      voltage: 1.35,
      height_mm: 34
    },
    tags: ["gaming", "workstation", "mid-range"]
  },
  {
    id: "ram-gskill-ddr5-64gb",
    category: "ram",
    name: "G.Skill Trident Z5 RGB DDR5-6400 64GB (2x32GB)",
    brand: "G.Skill",
    price_usd: 219,
    specs: {
      type: "DDR5",
      capacity_gb: 64,
      sticks: 2,
      speed_mhz: 6400,
      latency: "CL32",
      voltage: 1.4,
      height_mm: 42
    },
    tags: ["workstation", "high-end"]
  },
  {
    id: "ram-kingston-ddr5-16gb",
    category: "ram",
    name: "Kingston FURY Beast DDR5-5600 16GB (2x8GB)",
    brand: "Kingston",
    price_usd: 59,
    specs: {
      type: "DDR5",
      capacity_gb: 16,
      sticks: 2,
      speed_mhz: 5600,
      latency: "CL36",
      voltage: 1.25,
      height_mm: 34
    },
    tags: ["daily", "budget"]
  },

  // ── RAM (DDR4 for AM4 builds) ──────────────────────────────
  {
    id: "ram-corsair-ddr4-16gb",
    category: "ram",
    name: "Corsair Vengeance LPX DDR4-3200 16GB (2x8GB)",
    brand: "Corsair",
    price_usd: 39,
    specs: {
      type: "DDR4",
      capacity_gb: 16,
      sticks: 2,
      speed_mhz: 3200,
      latency: "CL16",
      voltage: 1.35,
      height_mm: 34
    },
    tags: ["daily", "budget"]
  },
  {
    id: "ram-gskill-ddr4-32gb",
    category: "ram",
    name: "G.Skill Ripjaws V DDR4-3600 32GB (2x16GB)",
    brand: "G.Skill",
    price_usd: 69,
    specs: {
      type: "DDR4",
      capacity_gb: 32,
      sticks: 2,
      speed_mhz: 3600,
      latency: "CL18",
      voltage: 1.35,
      height_mm: 42
    },
    tags: ["gaming", "daily", "mid-range"]
  },

  // ── Storage ────────────────────────────────────────────────
  {
    id: "storage-samsung-990pro-2tb",
    category: "storage",
    name: "Samsung 990 Pro 2TB NVMe",
    brand: "Samsung",
    price_usd: 179,
    specs: {
      type: "NVMe",
      interface: "M.2 PCIe 4.0",
      capacity_gb: 2000,
      read_speed_mbps: 7450,
      write_speed_mbps: 6900,
      form_factor: "M.2 2280"
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "storage-wd-sn770-1tb",
    category: "storage",
    name: "WD Black SN770 1TB NVMe",
    brand: "Western Digital",
    price_usd: 79,
    specs: {
      type: "NVMe",
      interface: "M.2 PCIe 4.0",
      capacity_gb: 1000,
      read_speed_mbps: 5150,
      write_speed_mbps: 4900,
      form_factor: "M.2 2280"
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "storage-crucial-p3-500gb",
    category: "storage",
    name: "Crucial P3 500GB NVMe",
    brand: "Crucial",
    price_usd: 39,
    specs: {
      type: "NVMe",
      interface: "M.2 PCIe 3.0",
      capacity_gb: 500,
      read_speed_mbps: 3500,
      write_speed_mbps: 1900,
      form_factor: "M.2 2280"
    },
    tags: ["daily", "budget"]
  },

  // ── PSUs ────────────────────────────��──────────────────────
  {
    id: "psu-corsair-rm1000x-atx",
    category: "psu",
    name: "Corsair RM1000x",
    brand: "Corsair",
    price_usd: 189,
    specs: {
      form_factor: "ATX",
      wattage: 1000,
      efficiency_rating: "80+ Gold",
      modular: "Full",
      fan_size_mm: 135,
      depth_mm: 160
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "psu-evga-750-atx",
    category: "psu",
    name: "EVGA SuperNOVA 750 G7",
    brand: "EVGA",
    price_usd: 109,
    specs: {
      form_factor: "ATX",
      wattage: 750,
      efficiency_rating: "80+ Gold",
      modular: "Full",
      fan_size_mm: 135,
      depth_mm: 150
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "psu-corsair-sf750-sfx",
    category: "psu",
    name: "Corsair SF750 Platinum",
    brand: "Corsair",
    price_usd: 179,
    specs: {
      form_factor: "SFX",
      wattage: 750,
      efficiency_rating: "80+ Platinum",
      modular: "Full",
      fan_size_mm: 92,
      depth_mm: 100
    },
    tags: ["compact", "gaming"]
  },
  {
    id: "psu-silverstone-sx500-sfx",
    category: "psu",
    name: "SilverStone SX500-LG V2",
    brand: "SilverStone",
    price_usd: 99,
    specs: {
      form_factor: "SFX",
      wattage: 500,
      efficiency_rating: "80+ Gold",
      modular: "Full",
      fan_size_mm: 92,
      depth_mm: 100
    },
    tags: ["compact", "daily", "budget"]
  },

  // ── PC Cases ───────────────────────────────────────────────
  {
    id: "case-lianli-o11d-evo",
    category: "case",
    name: "Lian Li O11 Dynamic EVO",
    brand: "Lian Li",
    price_usd: 169,
    specs: {
      supported_mobo_form_factors: ["E-ATX", "ATX", "M-ATX", "Mini ITX"],
      supported_psu_form_factors: ["ATX", "SFX"],
      max_gpu_length_mm: 420,
      max_cooler_height_mm: 167,
      max_fan_slots: 10,
      drive_bays_35: 2,
      drive_bays_25: 4,
      dimensions_mm: { l: 465, w: 285, h: 459 }
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "case-nzxt-h5-flow",
    category: "case",
    name: "NZXT H5 Flow",
    brand: "NZXT",
    price_usd: 94,
    specs: {
      supported_mobo_form_factors: ["ATX", "M-ATX", "Mini ITX"],
      supported_psu_form_factors: ["ATX"],
      max_gpu_length_mm: 365,
      max_cooler_height_mm: 165,
      max_fan_slots: 6,
      drive_bays_35: 1,
      drive_bays_25: 2,
      dimensions_mm: { l: 446, w: 227, h: 464 }
    },
    tags: ["gaming", "daily", "mid-range"]
  },
  {
    id: "case-nr200p-max",
    category: "case",
    name: "Cooler Master NR200P Max",
    brand: "Cooler Master",
    price_usd: 159,
    specs: {
      supported_mobo_form_factors: ["Mini ITX", "Micro PC"],
      supported_psu_form_factors: ["SFX"],
      max_gpu_length_mm: 330,
      max_cooler_height_mm: 153,
      max_fan_slots: 5,
      drive_bays_35: 1,
      drive_bays_25: 3,
      dimensions_mm: { l: 376, w: 185, h: 292 }
    },
    tags: ["compact"]
  },

  // ── CPU Coolers ────────────────────────────────────────────
  {
    id: "cooler-noctua-nh-l9i",
    category: "cpu_cooler",
    name: "Noctua NH-L9i-17xx",
    brand: "Noctua",
    price_usd: 49,
    specs: {
      type: "low_profile",
      height_mm: 37,
      tdp_rating_watts: 65,
      fan_size_mm: 92,
      supported_sockets: ["LGA1700", "LGA1851"],
      noise_dba: 23.6
    },
    tags: ["compact", "daily"]
  },
  {
    id: "cooler-noctua-nhd15",
    category: "cpu_cooler",
    name: "Noctua NH-D15",
    brand: "Noctua",
    price_usd: 109,
    specs: {
      type: "tower",
      height_mm: 165,
      tdp_rating_watts: 250,
      fan_size_mm: 150,
      supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"],
      noise_dba: 24.6
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "cooler-arctic-lf2-360",
    category: "cpu_cooler",
    name: "Arctic Liquid Freezer II 360",
    brand: "Arctic",
    price_usd: 119,
    specs: {
      type: "aio",
      radiator_size_mm: 360,
      height_mm: 53,
      tdp_rating_watts: 350,
      fan_size_mm: 120,
      supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"],
      noise_dba: 22.5
    },
    tags: ["gaming", "workstation", "high-end"]
  },
  {
    id: "cooler-cm-hyper212",
    category: "cpu_cooler",
    name: "Cooler Master Hyper 212",
    brand: "Cooler Master",
    price_usd: 39,
    specs: {
      type: "tower",
      height_mm: 158,
      tdp_rating_watts: 150,
      fan_size_mm: 120,
      supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"],
      noise_dba: 26
    },
    tags: ["daily", "mid-range"]
  },

  // ── Case Fans ──────────────────────────────────────────────
  {
    id: "fan-noctua-nfa12x25",
    category: "case_fan",
    name: "Noctua NF-A12x25 PWM",
    brand: "Noctua",
    price_usd: 32,
    specs: {
      size_mm: 120,
      rpm_max: 2000,
      airflow_cfm: 60.1,
      noise_dba: 22.6,
      tdp_watts: 1.5
    },
    tags: ["gaming", "workstation"]
  },
  {
    id: "fan-arctic-p12-5pack",
    category: "case_fan",
    name: "Arctic P12 PWM PST (5-pack)",
    brand: "Arctic",
    price_usd: 30,
    specs: {
      size_mm: 120,
      rpm_max: 1800,
      airflow_cfm: 56.3,
      noise_dba: 22.5,
      quantity: 5,
      tdp_watts: 1.2
    },
    tags: ["daily", "budget"]
  },

  // ── RGB ────────────────────────────────────────────────────
  {
    id: "rgb-corsair-ls100",
    category: "rgb",
    name: "Corsair iCUE LS100 Smart Lighting Strip",
    brand: "Corsair",
    price_usd: 79,
    specs: {
      led_count: 27,
      length_mm: 450,
      software: "iCUE",
      connector: "USB",
      tdp_watts: 5
    },
    tags: ["gaming"]
  },
  {
    id: "rgb-nzxt-hue2",
    category: "rgb",
    name: "NZXT HUE 2 RGB Lighting Kit",
    brand: "NZXT",
    price_usd: 49,
    specs: {
      led_count: 40,
      length_mm: 300,
      software: "CAM",
      connector: "USB",
      tdp_watts: 4
    },
    tags: ["gaming"]
  },

  // ── Monitors ───────────────────────────────────────────────
  {
    id: "monitor-lg-27gp850b",
    category: "monitor",
    name: "LG 27GP850-B 27\" QHD 165Hz",
    brand: "LG",
    price_usd: 349,
    specs: {
      size_inches: 27,
      resolution: "2560x1440",
      panel_type: "Nano IPS",
      refresh_rate_hz: 165,
      response_time_ms: 1,
      hdr: "HDR400",
      adaptive_sync: "G-Sync Compatible"
    },
    tags: ["gaming"]
  },
  {
    id: "monitor-dell-u2723qe",
    category: "monitor",
    name: "Dell U2723QE 27\" 4K USB-C",
    brand: "Dell",
    price_usd: 519,
    specs: {
      size_inches: 27,
      resolution: "3840x2160",
      panel_type: "IPS Black",
      refresh_rate_hz: 60,
      response_time_ms: 5,
      hdr: "HDR400",
      adaptive_sync: "None"
    },
    tags: ["workstation", "daily"]
  },

  // ── Keyboards ──────────────────────────────────────────────
  {
    id: "kb-corsair-k70",
    category: "keyboard",
    name: "Corsair K70 RGB Pro",
    brand: "Corsair",
    price_usd: 159,
    specs: {
      type: "Mechanical",
      switch: "Cherry MX Red",
      layout: "Full-size",
      connectivity: "USB-C",
      rgb: true
    },
    tags: ["gaming"]
  },
  {
    id: "kb-keychron-q1",
    category: "keyboard",
    name: "Keychron Q1 Pro",
    brand: "Keychron",
    price_usd: 199,
    specs: {
      type: "Mechanical",
      switch: "Gateron G Pro Brown",
      layout: "75%",
      connectivity: "USB-C / Bluetooth",
      rgb: true
    },
    tags: ["workstation", "daily"]
  },

  // ── Mice ───────────────────────────────────────────────────
  {
    id: "mouse-logitech-gpro",
    category: "mouse",
    name: "Logitech G Pro X Superlight 2",
    brand: "Logitech",
    price_usd: 159,
    specs: {
      dpi_max: 32000,
      weight_g: 60,
      sensor: "HERO 2",
      connectivity: "Wireless",
      buttons: 5
    },
    tags: ["gaming"]
  },
  {
    id: "mouse-logitech-mx3s",
    category: "mouse",
    name: "Logitech MX Master 3S",
    brand: "Logitech",
    price_usd: 99,
    specs: {
      dpi_max: 8000,
      weight_g: 141,
      sensor: "Darkfield",
      connectivity: "Bluetooth / USB-C",
      buttons: 7
    },
    tags: ["workstation", "daily"]
  },

  // ── Routers / WiFi ─────────────────────────────────────────
  {
    id: "router-tplink-ax73",
    category: "router",
    name: "TP-Link Archer AX73",
    brand: "TP-Link",
    price_usd: 149,
    specs: {
      wifi_standard: "WiFi 6",
      max_speed_mbps: 5400,
      frequency_bands: ["2.4GHz", "5GHz"],
      ethernet_ports: 4,
      usb_ports: 1,
      range_sqft: 2500,
      tdp_watts: 12
    },
    tags: ["daily", "mid-range"]
  },
  {
    id: "router-asus-ax86u",
    category: "router",
    name: "ASUS RT-AX86U Pro",
    brand: "ASUS",
    price_usd: 249,
    specs: {
      wifi_standard: "WiFi 6",
      max_speed_mbps: 5700,
      frequency_bands: ["2.4GHz", "5GHz"],
      ethernet_ports: 5,
      usb_ports: 2,
      range_sqft: 3000,
      tdp_watts: 15
    },
    tags: ["gaming", "high-end"]
  },
  {
    id: "router-netgear-rax50",
    category: "router",
    name: "Netgear Nighthawk RAX50",
    brand: "Netgear",
    price_usd: 199,
    specs: {
      wifi_standard: "WiFi 6",
      max_speed_mbps: 5400,
      frequency_bands: ["2.4GHz", "5GHz"],
      ethernet_ports: 4,
      usb_ports: 1,
      range_sqft: 2500,
      tdp_watts: 14
    },
    tags: ["daily", "gaming"]
  },
  {
    id: "router-tplink-ax21",
    category: "router",
    name: "TP-Link Archer AX21",
    brand: "TP-Link",
    price_usd: 69,
    specs: {
      wifi_standard: "WiFi 6",
      max_speed_mbps: 1800,
      frequency_bands: ["2.4GHz", "5GHz"],
      ethernet_ports: 4,
      usb_ports: 0,
      range_sqft: 2000,
      tdp_watts: 10
    },
    tags: ["daily", "budget"]
  },

  // ════════════════════════════════════════════════════════════
  // ══ EXPANDED CATALOG — LGA1851 / AM4 / AM5 / LGA1700 ════
  // ════════════════════════════════════════════════════════════

  // ── CPUs (LGA1851 — Arrow Lake) ────────────────────────────
  { id: "cpu-intel-ultra9-285k", category: "cpu", name: "Intel Core Ultra 9 285K", brand: "Intel", price_usd: 589, specs: { socket: "LGA1851", cores: 24, threads: 24, base_clock_ghz: 3.7, boost_clock_ghz: 5.7, tdp_watts: 125, max_tdp_watts: 250, has_igpu: true, igpu_name: "Intel Graphics", memory_type: "DDR5", pcie_gen: 5 }, tags: ["gaming", "workstation", "high-end"] },
  { id: "cpu-intel-ultra7-265k", category: "cpu", name: "Intel Core Ultra 7 265K", brand: "Intel", price_usd: 394, specs: { socket: "LGA1851", cores: 20, threads: 20, base_clock_ghz: 3.9, boost_clock_ghz: 5.5, tdp_watts: 125, max_tdp_watts: 250, has_igpu: true, igpu_name: "Intel Graphics", memory_type: "DDR5", pcie_gen: 5 }, tags: ["gaming", "workstation", "high-end"] },
  { id: "cpu-intel-ultra5-245k", category: "cpu", name: "Intel Core Ultra 5 245K", brand: "Intel", price_usd: 309, specs: { socket: "LGA1851", cores: 14, threads: 14, base_clock_ghz: 4.2, boost_clock_ghz: 5.2, tdp_watts: 125, max_tdp_watts: 159, has_igpu: true, igpu_name: "Intel Graphics", memory_type: "DDR5", pcie_gen: 5 }, tags: ["gaming", "daily", "mid-range"] },

  // ── CPUs (more AM4) ────────────────────────────────────────
  { id: "cpu-amd-r7-5800x", category: "cpu", name: "AMD Ryzen 7 5800X", brand: "AMD", price_usd: 199, specs: { socket: "AM4", cores: 8, threads: 16, base_clock_ghz: 3.8, boost_clock_ghz: 4.7, tdp_watts: 105, max_tdp_watts: 142, has_igpu: false, igpu_name: null, memory_type: "DDR4", pcie_gen: 4 }, tags: ["gaming", "workstation", "mid-range"] },
  { id: "cpu-amd-r9-5900x", category: "cpu", name: "AMD Ryzen 9 5900X", brand: "AMD", price_usd: 299, specs: { socket: "AM4", cores: 12, threads: 24, base_clock_ghz: 3.7, boost_clock_ghz: 4.8, tdp_watts: 105, max_tdp_watts: 142, has_igpu: false, igpu_name: null, memory_type: "DDR4", pcie_gen: 4 }, tags: ["workstation", "gaming", "high-end"] },

  // ── CPUs (more AM5) ────────────────────────────────────────
  { id: "cpu-amd-r7-7700x", category: "cpu", name: "AMD Ryzen 7 7700X", brand: "AMD", price_usd: 299, specs: { socket: "AM5", cores: 8, threads: 16, base_clock_ghz: 4.5, boost_clock_ghz: 5.4, tdp_watts: 105, max_tdp_watts: 142, has_igpu: true, igpu_name: "AMD Radeon Graphics", memory_type: "DDR5", pcie_gen: 5 }, tags: ["gaming", "workstation", "mid-range"] },
  { id: "cpu-amd-r9-7900x", category: "cpu", name: "AMD Ryzen 9 7900X", brand: "AMD", price_usd: 399, specs: { socket: "AM5", cores: 12, threads: 24, base_clock_ghz: 4.7, boost_clock_ghz: 5.6, tdp_watts: 170, max_tdp_watts: 230, has_igpu: true, igpu_name: "AMD Radeon Graphics", memory_type: "DDR5", pcie_gen: 5 }, tags: ["workstation", "gaming", "high-end"] },

  // ── CPUs (more LGA1700) ────────────────────────────────────
  { id: "cpu-intel-i5-12400", category: "cpu", name: "Intel Core i5-12400", brand: "Intel", price_usd: 149, specs: { socket: "LGA1700", cores: 6, threads: 12, base_clock_ghz: 2.5, boost_clock_ghz: 4.4, tdp_watts: 65, max_tdp_watts: 117, has_igpu: true, igpu_name: "Intel UHD 730", memory_type: "DDR5", pcie_gen: 5 }, tags: ["daily", "budget"] },
  { id: "cpu-intel-i3-14100", category: "cpu", name: "Intel Core i3-14100", brand: "Intel", price_usd: 109, specs: { socket: "LGA1700", cores: 4, threads: 8, base_clock_ghz: 3.5, boost_clock_ghz: 4.7, tdp_watts: 60, max_tdp_watts: 89, has_igpu: true, igpu_name: "Intel UHD 730", memory_type: "DDR5", pcie_gen: 5 }, tags: ["daily", "budget"] },

  // ── Motherboards (LGA1851 — Z890 / B860) ──────────────────
  { id: "mobo-asus-rog-z890-atx", category: "motherboard", name: "ASUS ROG Strix Z890-F Gaming WiFi", brand: "ASUS", price_usd: 399, specs: { socket: "LGA1851", form_factor: "ATX", chipset: "Z890", ram_slots: 4, max_ram_gb: 192, memory_type: "DDR5", m2_slots: 4, pcie_x16_slots: 2, pcie_gen: 5, usb_ports: 12, has_wifi: true, has_bluetooth: true, audio_codec: "ALC4082" }, tags: ["gaming", "workstation", "high-end"] },
  { id: "mobo-msi-mag-z890-atx", category: "motherboard", name: "MSI MAG Z890 TOMAHAWK WiFi", brand: "MSI", price_usd: 289, specs: { socket: "LGA1851", form_factor: "ATX", chipset: "Z890", ram_slots: 4, max_ram_gb: 192, memory_type: "DDR5", m2_slots: 4, pcie_x16_slots: 2, pcie_gen: 5, usb_ports: 10, has_wifi: true, has_bluetooth: true, audio_codec: "ALC4080" }, tags: ["gaming", "daily", "mid-range"] },
  { id: "mobo-gigabyte-b860-matx", category: "motherboard", name: "Gigabyte B860M AORUS Elite WiFi", brand: "Gigabyte", price_usd: 179, specs: { socket: "LGA1851", form_factor: "M-ATX", chipset: "B860", ram_slots: 2, max_ram_gb: 96, memory_type: "DDR5", m2_slots: 2, pcie_x16_slots: 1, pcie_gen: 5, usb_ports: 7, has_wifi: true, has_bluetooth: true, audio_codec: "ALC897" }, tags: ["daily", "budget"] },
  { id: "mobo-asrock-b860-atx", category: "motherboard", name: "ASRock B860 Pro RS WiFi", brand: "ASRock", price_usd: 169, specs: { socket: "LGA1851", form_factor: "ATX", chipset: "B860", ram_slots: 4, max_ram_gb: 192, memory_type: "DDR5", m2_slots: 3, pcie_x16_slots: 2, pcie_gen: 4, usb_ports: 8, has_wifi: true, has_bluetooth: true, audio_codec: "ALC897" }, tags: ["daily", "mid-range"] },

  // ── Motherboards (more AM5) ────────────────────────────────
  { id: "mobo-gigabyte-x670e-atx", category: "motherboard", name: "Gigabyte X670E AORUS Master", brand: "Gigabyte", price_usd: 479, specs: { socket: "AM5", form_factor: "ATX", chipset: "X670E", ram_slots: 4, max_ram_gb: 128, memory_type: "DDR5", m2_slots: 4, pcie_x16_slots: 2, pcie_gen: 5, usb_ports: 11, has_wifi: true, has_bluetooth: true, audio_codec: "ALC1220" }, tags: ["workstation", "gaming", "high-end"] },
  { id: "mobo-asrock-b650-atx", category: "motherboard", name: "ASRock B650 LiveMixer WiFi", brand: "ASRock", price_usd: 169, specs: { socket: "AM5", form_factor: "ATX", chipset: "B650", ram_slots: 4, max_ram_gb: 128, memory_type: "DDR5", m2_slots: 3, pcie_x16_slots: 2, pcie_gen: 4, usb_ports: 8, has_wifi: true, has_bluetooth: true, audio_codec: "ALC897" }, tags: ["daily", "mid-range"] },

  // ── Motherboards (more AM4) ────────────────────────────────
  { id: "mobo-msi-b450m-matx", category: "motherboard", name: "MSI B450M MORTAR MAX", brand: "MSI", price_usd: 89, specs: { socket: "AM4", form_factor: "M-ATX", chipset: "B450", ram_slots: 4, max_ram_gb: 64, memory_type: "DDR4", m2_slots: 1, pcie_x16_slots: 1, pcie_gen: 3, usb_ports: 6, has_wifi: false, has_bluetooth: false, audio_codec: "ALC892" }, tags: ["daily", "budget"] },
  { id: "mobo-gigabyte-x570-atx", category: "motherboard", name: "Gigabyte X570 AORUS Elite WiFi", brand: "Gigabyte", price_usd: 209, specs: { socket: "AM4", form_factor: "ATX", chipset: "X570", ram_slots: 4, max_ram_gb: 128, memory_type: "DDR4", m2_slots: 2, pcie_x16_slots: 2, pcie_gen: 4, usb_ports: 8, has_wifi: true, has_bluetooth: true, audio_codec: "ALC1200" }, tags: ["gaming", "mid-range"] },

  // ── GPUs (expanded) ────────────────────────────────────────
  { id: "gpu-nvidia-rtx4070", category: "gpu", name: "NVIDIA GeForce RTX 4070", brand: "NVIDIA", price_usd: 549, specs: { vram_gb: 12, vram_type: "GDDR6X", tdp_watts: 200, length_mm: 270, thickness_slots: 2.5, recommended_psu_watts: 650, pcie_gen: 4, fan_count: 2, gpu_size_class: "two_fan", base_clock_mhz: 1920, boost_clock_mhz: 2475 }, tags: ["gaming", "mid-range"] },
  { id: "gpu-nvidia-rtx4070ti-super", category: "gpu", name: "NVIDIA GeForce RTX 4070 Ti Super", brand: "NVIDIA", price_usd: 799, specs: { vram_gb: 16, vram_type: "GDDR6X", tdp_watts: 285, length_mm: 310, thickness_slots: 2.5, recommended_psu_watts: 700, pcie_gen: 4, fan_count: 3, gpu_size_class: "three_fan", base_clock_mhz: 1980, boost_clock_mhz: 2610 }, tags: ["gaming", "workstation", "high-end"] },
  { id: "gpu-amd-rx7800xt", category: "gpu", name: "AMD Radeon RX 7800 XT", brand: "AMD", price_usd: 499, specs: { vram_gb: 16, vram_type: "GDDR6", tdp_watts: 263, length_mm: 276, thickness_slots: 2.5, recommended_psu_watts: 700, pcie_gen: 4, fan_count: 2, gpu_size_class: "two_fan", base_clock_mhz: 1295, boost_clock_mhz: 2430 }, tags: ["gaming", "mid-range"] },
  { id: "gpu-amd-rx7600", category: "gpu", name: "AMD Radeon RX 7600", brand: "AMD", price_usd: 269, specs: { vram_gb: 8, vram_type: "GDDR6", tdp_watts: 165, length_mm: 241, thickness_slots: 2, recommended_psu_watts: 550, pcie_gen: 4, fan_count: 2, gpu_size_class: "two_fan", base_clock_mhz: 1720, boost_clock_mhz: 2655 }, tags: ["gaming", "daily", "budget"] },
  { id: "gpu-nvidia-rtx4060ti", category: "gpu", name: "NVIDIA GeForce RTX 4060 Ti", brand: "NVIDIA", price_usd: 399, specs: { vram_gb: 8, vram_type: "GDDR6", tdp_watts: 160, length_mm: 265, thickness_slots: 2, recommended_psu_watts: 550, pcie_gen: 4, fan_count: 2, gpu_size_class: "two_fan", base_clock_mhz: 2310, boost_clock_mhz: 2535 }, tags: ["gaming", "mid-range"] },
  { id: "gpu-nvidia-rtx3060-lp", category: "gpu", name: "MSI GeForce RTX 3060 LP", brand: "MSI", price_usd: 249, specs: { vram_gb: 12, vram_type: "GDDR6", tdp_watts: 170, length_mm: 180, thickness_slots: 1, recommended_psu_watts: 550, pcie_gen: 4, fan_count: 1, gpu_size_class: "low_profile", base_clock_mhz: 1320, boost_clock_mhz: 1777 }, tags: ["compact", "daily"] },
  { id: "gpu-amd-rx6600", category: "gpu", name: "AMD Radeon RX 6600", brand: "AMD", price_usd: 199, specs: { vram_gb: 8, vram_type: "GDDR6", tdp_watts: 132, length_mm: 237, thickness_slots: 2, recommended_psu_watts: 500, pcie_gen: 4, fan_count: 2, gpu_size_class: "two_fan", base_clock_mhz: 1626, boost_clock_mhz: 2491 }, tags: ["gaming", "daily", "budget"] },

  // ── RAM (expanded DDR4) ────────────────────────────────────
  { id: "ram-corsair-ddr4-32gb-3600", category: "ram", name: "Corsair Vengeance LPX DDR4-3600 32GB (2x16GB)", brand: "Corsair", price_usd: 59, specs: { type: "DDR4", capacity_gb: 32, sticks: 2, speed_mhz: 3600, latency: "CL18", voltage: 1.35, height_mm: 34 }, tags: ["gaming", "daily", "mid-range"] },
  { id: "ram-gskill-ddr4-64gb-rgb", category: "ram", name: "G.Skill Trident Z RGB DDR4-3200 64GB (4x16GB)", brand: "G.Skill", price_usd: 119, specs: { type: "DDR4", capacity_gb: 64, sticks: 4, speed_mhz: 3200, latency: "CL16", voltage: 1.35, height_mm: 44 }, tags: ["workstation", "high-end"] },
  { id: "ram-kingston-ddr4-8gb", category: "ram", name: "Kingston FURY Beast DDR4-3200 8GB (1x8GB)", brand: "Kingston", price_usd: 19, specs: { type: "DDR4", capacity_gb: 8, sticks: 1, speed_mhz: 3200, latency: "CL16", voltage: 1.35, height_mm: 34 }, tags: ["daily", "budget"] },
  { id: "ram-teamgroup-ddr4-16gb-3600", category: "ram", name: "TeamGroup T-Force Vulcan Z DDR4-3600 16GB (2x8GB)", brand: "TeamGroup", price_usd: 35, specs: { type: "DDR4", capacity_gb: 16, sticks: 2, speed_mhz: 3600, latency: "CL18", voltage: 1.35, height_mm: 32 }, tags: ["gaming", "daily", "budget"] },

  // ── RAM (expanded DDR5) ────────────────────────────────────
  { id: "ram-corsair-ddr5-32gb-5200", category: "ram", name: "Corsair Vengeance DDR5-5200 32GB (2x16GB)", brand: "Corsair", price_usd: 89, specs: { type: "DDR5", capacity_gb: 32, sticks: 2, speed_mhz: 5200, latency: "CL40", voltage: 1.1, height_mm: 34 }, tags: ["daily", "mid-range"] },
  { id: "ram-gskill-ddr5-48gb", category: "ram", name: "G.Skill Trident Z5 Neo DDR5-6000 48GB (2x24GB)", brand: "G.Skill", price_usd: 149, specs: { type: "DDR5", capacity_gb: 48, sticks: 2, speed_mhz: 6000, latency: "CL30", voltage: 1.35, height_mm: 42 }, tags: ["gaming", "workstation", "mid-range"] },
  { id: "ram-kingston-ddr5-16gb-4800", category: "ram", name: "Kingston FURY Beast DDR5-4800 16GB (2x8GB)", brand: "Kingston", price_usd: 49, specs: { type: "DDR5", capacity_gb: 16, sticks: 2, speed_mhz: 4800, latency: "CL38", voltage: 1.1, height_mm: 34 }, tags: ["daily", "budget"] },

  // ── Storage (expanded) ─────────────────────────────────────
  { id: "storage-samsung-970evo-1tb", category: "storage", name: "Samsung 970 EVO Plus 1TB NVMe", brand: "Samsung", price_usd: 69, specs: { type: "NVMe", interface: "M.2 PCIe 3.0", capacity_gb: 1000, read_speed_mbps: 3500, write_speed_mbps: 3300, form_factor: "M.2 2280" }, tags: ["daily", "mid-range"] },
  { id: "storage-wd-sn580-2tb", category: "storage", name: "WD Blue SN580 2TB NVMe", brand: "Western Digital", price_usd: 129, specs: { type: "NVMe", interface: "M.2 PCIe 4.0", capacity_gb: 2000, read_speed_mbps: 4150, write_speed_mbps: 4150, form_factor: "M.2 2280" }, tags: ["daily", "mid-range"] },
  { id: "storage-kingston-nv2-1tb", category: "storage", name: "Kingston NV2 1TB NVMe", brand: "Kingston", price_usd: 49, specs: { type: "NVMe", interface: "M.2 PCIe 4.0", capacity_gb: 1000, read_speed_mbps: 3500, write_speed_mbps: 2100, form_factor: "M.2 2280" }, tags: ["daily", "budget"] },
  { id: "storage-crucial-t500-2tb", category: "storage", name: "Crucial T500 2TB NVMe PCIe 5.0", brand: "Crucial", price_usd: 189, specs: { type: "NVMe", interface: "M.2 PCIe 5.0", capacity_gb: 2000, read_speed_mbps: 7400, write_speed_mbps: 7000, form_factor: "M.2 2280" }, tags: ["gaming", "workstation", "high-end"] },
  { id: "storage-samsung-870evo-1tb", category: "storage", name: "Samsung 870 EVO 1TB SATA SSD", brand: "Samsung", price_usd: 59, specs: { type: "SATA SSD", interface: "SATA III", capacity_gb: 1000, read_speed_mbps: 560, write_speed_mbps: 530, form_factor: "2.5\"" }, tags: ["daily", "budget"] },

  // ── PSUs (expanded) ────────────────────────────────────────
  { id: "psu-seasonic-focus-850-atx", category: "psu", name: "Seasonic Focus GX-850", brand: "Seasonic", price_usd: 139, specs: { form_factor: "ATX", wattage: 850, efficiency_rating: "80+ Gold", modular: "Full", fan_size_mm: 120, depth_mm: 140 }, tags: ["gaming", "mid-range"] },
  { id: "psu-corsair-rm650-atx", category: "psu", name: "Corsair RM650", brand: "Corsair", price_usd: 89, specs: { form_factor: "ATX", wattage: 650, efficiency_rating: "80+ Gold", modular: "Full", fan_size_mm: 120, depth_mm: 150 }, tags: ["daily", "mid-range"] },
  { id: "psu-evga-550-atx", category: "psu", name: "EVGA SuperNOVA 550 G6", brand: "EVGA", price_usd: 69, specs: { form_factor: "ATX", wattage: 550, efficiency_rating: "80+ Gold", modular: "Full", fan_size_mm: 120, depth_mm: 140 }, tags: ["daily", "budget"] },
  { id: "psu-corsair-sf600-sfx", category: "psu", name: "Corsair SF600 Platinum", brand: "Corsair", price_usd: 139, specs: { form_factor: "SFX", wattage: 600, efficiency_rating: "80+ Platinum", modular: "Full", fan_size_mm: 92, depth_mm: 100 }, tags: ["compact", "daily"] },
  { id: "psu-bequiet-dp12-1000-atx", category: "psu", name: "be quiet! Dark Power 12 1000W", brand: "be quiet!", price_usd: 229, specs: { form_factor: "ATX", wattage: 1000, efficiency_rating: "80+ Titanium", modular: "Full", fan_size_mm: 135, depth_mm: 170 }, tags: ["workstation", "high-end"] },
  { id: "psu-thermaltake-600-atx", category: "psu", name: "Thermaltake Smart 600W", brand: "Thermaltake", price_usd: 49, specs: { form_factor: "ATX", wattage: 600, efficiency_rating: "80+ White", modular: "Non", fan_size_mm: 120, depth_mm: 140 }, tags: ["daily", "budget"] },

  // ── PC Cases (expanded) ────────────────────────────────────
  { id: "case-fractal-define7", category: "case", name: "Fractal Design Define 7", brand: "Fractal Design", price_usd: 159, specs: { supported_mobo_form_factors: ["E-ATX", "ATX", "M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 491, max_cooler_height_mm: 185, max_fan_slots: 9, drive_bays_35: 6, drive_bays_25: 2, dimensions_mm: { l: 547, w: 240, h: 475 } }, tags: ["workstation", "daily", "mid-range"] },
  { id: "case-corsair-4000d", category: "case", name: "Corsair 4000D Airflow", brand: "Corsair", price_usd: 104, specs: { supported_mobo_form_factors: ["ATX", "M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 360, max_cooler_height_mm: 170, max_fan_slots: 6, drive_bays_35: 2, drive_bays_25: 2, dimensions_mm: { l: 453, w: 230, h: 466 } }, tags: ["gaming", "daily", "mid-range"] },
  { id: "case-phanteks-p400a", category: "case", name: "Phanteks Eclipse P400A", brand: "Phanteks", price_usd: 89, specs: { supported_mobo_form_factors: ["ATX", "M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 420, max_cooler_height_mm: 160, max_fan_slots: 6, drive_bays_35: 2, drive_bays_25: 2, dimensions_mm: { l: 465, w: 210, h: 470 } }, tags: ["gaming", "daily", "budget"] },
  { id: "case-ssupd-meshlicious", category: "case", name: "SSUPD Meshlicious", brand: "SSUPD", price_usd: 129, specs: { supported_mobo_form_factors: ["Mini ITX"], supported_psu_form_factors: ["SFX"], max_gpu_length_mm: 336, max_cooler_height_mm: 70, max_fan_slots: 3, drive_bays_35: 0, drive_bays_25: 1, dimensions_mm: { l: 400, w: 166, h: 245 } }, tags: ["compact", "gaming"] },
  { id: "case-thermaltake-tower200", category: "case", name: "Thermaltake The Tower 200", brand: "Thermaltake", price_usd: 109, specs: { supported_mobo_form_factors: ["Mini ITX", "M-ATX"], supported_psu_form_factors: ["ATX", "SFX"], max_gpu_length_mm: 380, max_cooler_height_mm: 180, max_fan_slots: 4, drive_bays_35: 2, drive_bays_25: 2, dimensions_mm: { l: 380, w: 290, h: 510 } }, tags: ["compact", "gaming", "mid-range"] },
  { id: "case-montech-x3mesh", category: "case", name: "Montech X3 Mesh", brand: "Montech", price_usd: 69, specs: { supported_mobo_form_factors: ["ATX", "M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 360, max_cooler_height_mm: 166, max_fan_slots: 7, drive_bays_35: 2, drive_bays_25: 2, dimensions_mm: { l: 432, w: 220, h: 475 } }, tags: ["gaming", "daily", "budget"] },
  { id: "case-deepcool-cc560", category: "case", name: "DeepCool CC560", brand: "DeepCool", price_usd: 59, specs: { supported_mobo_form_factors: ["ATX", "M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 370, max_cooler_height_mm: 163, max_fan_slots: 6, drive_bays_35: 2, drive_bays_25: 2, dimensions_mm: { l: 437, w: 210, h: 475 } }, tags: ["daily", "budget"] },
  { id: "case-thermaltake-s100", category: "case", name: "Thermaltake S100 TG", brand: "Thermaltake", price_usd: 64, specs: { supported_mobo_form_factors: ["M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 330, max_cooler_height_mm: 155, max_fan_slots: 4, drive_bays_35: 3, drive_bays_25: 3, dimensions_mm: { l: 398, w: 210, h: 440 } }, tags: ["daily", "budget"] },
  { id: "case-coolermaster-q300l", category: "case", name: "Cooler Master Q300L V2", brand: "Cooler Master", price_usd: 49, specs: { supported_mobo_form_factors: ["M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX", "SFX"], max_gpu_length_mm: 360, max_cooler_height_mm: 159, max_fan_slots: 5, drive_bays_35: 1, drive_bays_25: 2, dimensions_mm: { l: 386, w: 230, h: 378 } }, tags: ["compact", "daily", "budget"] },
  { id: "case-lianli-lancool216", category: "case", name: "Lian Li LANCOOL 216", brand: "Lian Li", price_usd: 109, specs: { supported_mobo_form_factors: ["E-ATX", "ATX", "M-ATX", "Mini ITX"], supported_psu_form_factors: ["ATX"], max_gpu_length_mm: 392, max_cooler_height_mm: 176, max_fan_slots: 10, drive_bays_35: 2, drive_bays_25: 3, dimensions_mm: { l: 486, w: 234, h: 492 } }, tags: ["gaming", "workstation", "mid-range"] },

  // ── CPU Coolers (expanded) ─────────────────────────────────
  { id: "cooler-bequiet-drp4", category: "cpu_cooler", name: "be quiet! Dark Rock Pro 4", brand: "be quiet!", price_usd: 89, specs: { type: "tower", height_mm: 163, tdp_rating_watts: 250, fan_size_mm: 135, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 24.3 }, tags: ["gaming", "workstation", "mid-range"] },
  { id: "cooler-noctua-nhl12s", category: "cpu_cooler", name: "Noctua NH-L12S", brand: "Noctua", price_usd: 59, specs: { type: "low_profile", height_mm: 70, tdp_rating_watts: 95, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 23.9 }, tags: ["compact", "daily"] },
  { id: "cooler-arctic-lf2-240", category: "cpu_cooler", name: "Arctic Liquid Freezer II 240", brand: "Arctic", price_usd: 89, specs: { type: "aio", radiator_size_mm: 240, height_mm: 53, tdp_rating_watts: 300, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 22.5 }, tags: ["gaming", "mid-range"] },
  { id: "cooler-deepcool-ak620", category: "cpu_cooler", name: "DeepCool AK620", brand: "DeepCool", price_usd: 64, specs: { type: "tower", height_mm: 160, tdp_rating_watts: 260, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 28 }, tags: ["gaming", "daily", "mid-range"] },
  { id: "cooler-thermalright-pa120", category: "cpu_cooler", name: "Thermalright Peerless Assassin 120", brand: "Thermalright", price_usd: 35, specs: { type: "tower", height_mm: 155, tdp_rating_watts: 200, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 25.6 }, tags: ["daily", "budget"] },
  { id: "cooler-nzxt-kraken-x63", category: "cpu_cooler", name: "NZXT Kraken X63 280mm AIO", brand: "NZXT", price_usd: 149, specs: { type: "aio", radiator_size_mm: 280, height_mm: 56, tdp_rating_watts: 320, fan_size_mm: 140, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 21 }, tags: ["gaming", "workstation", "high-end"] },
  { id: "cooler-corsair-h100i", category: "cpu_cooler", name: "Corsair iCUE H100i Elite 240mm AIO", brand: "Corsair", price_usd: 139, specs: { type: "aio", radiator_size_mm: 240, height_mm: 52, tdp_rating_watts: 280, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 20 }, tags: ["gaming", "mid-range"] },
  { id: "cooler-lianli-galahad-360", category: "cpu_cooler", name: "Lian Li Galahad II Trinity 360 AIO", brand: "Lian Li", price_usd: 169, specs: { type: "aio", radiator_size_mm: 360, height_mm: 55, tdp_rating_watts: 350, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 23 }, tags: ["gaming", "workstation", "high-end"] },
  { id: "cooler-idcooling-is40x", category: "cpu_cooler", name: "ID-COOLING IS-40X V3 Low Profile", brand: "ID-COOLING", price_usd: 24, specs: { type: "low_profile", height_mm: 45, tdp_rating_watts: 75, fan_size_mm: 92, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 27 }, tags: ["compact", "budget"] },
  { id: "cooler-thermalright-axp90", category: "cpu_cooler", name: "Thermalright AXP90-X47 Low Profile", brand: "Thermalright", price_usd: 29, specs: { type: "low_profile", height_mm: 47, tdp_rating_watts: 80, fan_size_mm: 92, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 22.4 }, tags: ["compact", "budget"] },
  { id: "cooler-scythe-fuma2", category: "cpu_cooler", name: "Scythe Fuma 2 Rev.B", brand: "Scythe", price_usd: 46, specs: { type: "tower", height_mm: 155, tdp_rating_watts: 220, fan_size_mm: 120, supported_sockets: ["LGA1700", "LGA1851", "AM4", "AM5"], noise_dba: 24.9 }, tags: ["gaming", "daily", "budget"] },

  // ── Case Fans (expanded) ───────────────────────────────────
  { id: "fan-corsair-ll120-3pack", category: "case_fan", name: "Corsair LL120 RGB (3-pack)", brand: "Corsair", price_usd: 79, specs: { size_mm: 120, rpm_max: 1500, airflow_cfm: 43.3, noise_dba: 24.8, quantity: 3, tdp_watts: 1.7 }, tags: ["gaming"] },
  { id: "fan-bequiet-sw4-140", category: "case_fan", name: "be quiet! Silent Wings 4 140mm", brand: "be quiet!", price_usd: 29, specs: { size_mm: 140, rpm_max: 1100, airflow_cfm: 78.4, noise_dba: 14.3, tdp_watts: 1.0 }, tags: ["workstation", "daily"] },
  { id: "fan-lianli-unifan-3pack", category: "case_fan", name: "Lian Li UNI FAN SL120 V2 (3-pack)", brand: "Lian Li", price_usd: 84, specs: { size_mm: 120, rpm_max: 1900, airflow_cfm: 58.5, noise_dba: 28, quantity: 3, tdp_watts: 1.4 }, tags: ["gaming"] },
  { id: "fan-arctic-p14-3pack", category: "case_fan", name: "Arctic P14 PWM PST (3-pack)", brand: "Arctic", price_usd: 24, specs: { size_mm: 140, rpm_max: 1700, airflow_cfm: 72.8, noise_dba: 22.5, quantity: 3, tdp_watts: 1.1 }, tags: ["daily", "budget"] },

  // ── RGB (expanded) ─────────────────────────────────────────
  { id: "rgb-phanteks-neon", category: "rgb", name: "Phanteks NEON Digital RGB Strip", brand: "Phanteks", price_usd: 35, specs: { led_count: 20, length_mm: 400, software: "Phanteks", connector: "ARGB", tdp_watts: 3 }, tags: ["gaming"] },
  { id: "rgb-deepcool-cf120-3pack", category: "rgb", name: "DeepCool CF120 RGB Fan (3-pack)", brand: "DeepCool", price_usd: 39, specs: { led_count: 36, length_mm: 120, software: "DeepCool", connector: "ARGB", tdp_watts: 4.5 }, tags: ["gaming", "budget"] },

  // ── Monitors (expanded) ────────────────────────────────────
  { id: "monitor-samsung-g7-32", category: "monitor", name: "Samsung Odyssey G7 32\" QHD 240Hz", brand: "Samsung", price_usd: 599, specs: { size_inches: 32, resolution: "2560x1440", panel_type: "VA", refresh_rate_hz: 240, response_time_ms: 1, hdr: "HDR600", adaptive_sync: "G-Sync Compatible" }, tags: ["gaming", "high-end"] },
  { id: "monitor-asus-vg249q", category: "monitor", name: "ASUS VG249Q1A 24\" FHD 165Hz", brand: "ASUS", price_usd: 159, specs: { size_inches: 24, resolution: "1920x1080", panel_type: "IPS", refresh_rate_hz: 165, response_time_ms: 1, hdr: "None", adaptive_sync: "FreeSync" }, tags: ["gaming", "daily", "budget"] },
  { id: "monitor-lg-27uk850", category: "monitor", name: "LG 27UK850-W 27\" 4K IPS", brand: "LG", price_usd: 399, specs: { size_inches: 27, resolution: "3840x2160", panel_type: "IPS", refresh_rate_hz: 60, response_time_ms: 5, hdr: "HDR400", adaptive_sync: "FreeSync" }, tags: ["workstation", "daily"] },
  { id: "monitor-aoc-24g2sp", category: "monitor", name: "AOC 24G2SP 24\" FHD 165Hz", brand: "AOC", price_usd: 109, specs: { size_inches: 24, resolution: "1920x1080", panel_type: "IPS", refresh_rate_hz: 165, response_time_ms: 1, hdr: "None", adaptive_sync: "FreeSync Premium" }, tags: ["gaming", "daily", "budget"] },
  { id: "monitor-acer-vg240y", category: "monitor", name: "Acer Nitro VG240Y 24\" FHD 100Hz", brand: "Acer", price_usd: 89, specs: { size_inches: 24, resolution: "1920x1080", panel_type: "IPS", refresh_rate_hz: 100, response_time_ms: 4, hdr: "None", adaptive_sync: "FreeSync" }, tags: ["daily", "budget"] },
  { id: "monitor-dell-se2422hx", category: "monitor", name: "Dell SE2422HX 24\" FHD 75Hz", brand: "Dell", price_usd: 99, specs: { size_inches: 24, resolution: "1920x1080", panel_type: "VA", refresh_rate_hz: 75, response_time_ms: 5, hdr: "None", adaptive_sync: "FreeSync" }, tags: ["daily", "budget"] },
  { id: "monitor-msi-g274qrf", category: "monitor", name: "MSI G274QRFW 27\" QHD 180Hz", brand: "MSI", price_usd: 249, specs: { size_inches: 27, resolution: "2560x1440", panel_type: "Rapid IPS", refresh_rate_hz: 180, response_time_ms: 1, hdr: "None", adaptive_sync: "G-Sync Compatible" }, tags: ["gaming", "mid-range"] },
  { id: "monitor-gigabyte-m27q", category: "monitor", name: "Gigabyte M27Q 27\" QHD 170Hz", brand: "Gigabyte", price_usd: 229, specs: { size_inches: 27, resolution: "2560x1440", panel_type: "IPS", refresh_rate_hz: 170, response_time_ms: 1, hdr: "HDR400", adaptive_sync: "FreeSync Premium" }, tags: ["gaming", "daily", "mid-range"] },

  // ── Keyboards (expanded) ───────────────────────────────────
  { id: "kb-razer-huntsman-v2", category: "keyboard", name: "Razer Huntsman V2", brand: "Razer", price_usd: 189, specs: { type: "Mechanical", switch: "Razer Optical Red", layout: "Full-size", connectivity: "USB-C", rgb: true }, tags: ["gaming"] },
  { id: "kb-logitech-g915", category: "keyboard", name: "Logitech G915 TKL", brand: "Logitech", price_usd: 229, specs: { type: "Mechanical", switch: "GL Low Profile Tactile", layout: "TKL", connectivity: "Wireless / USB-C", rgb: true }, tags: ["gaming", "daily"] },
  { id: "kb-rk-rk68", category: "keyboard", name: "Royal Kludge RK68", brand: "Royal Kludge", price_usd: 59, specs: { type: "Mechanical", switch: "RK Brown", layout: "65%", connectivity: "USB-C / Bluetooth", rgb: true }, tags: ["daily", "budget"] },

  // ── Mice (expanded) ────────────────────────────────────────
  { id: "mouse-razer-dav3", category: "mouse", name: "Razer DeathAdder V3", brand: "Razer", price_usd: 89, specs: { dpi_max: 30000, weight_g: 59, sensor: "Focus Pro 30K", connectivity: "Wireless", buttons: 5 }, tags: ["gaming"] },
  { id: "mouse-logitech-g502x", category: "mouse", name: "Logitech G502 X Plus", brand: "Logitech", price_usd: 159, specs: { dpi_max: 25600, weight_g: 106, sensor: "HERO 25K", connectivity: "Wireless", buttons: 13 }, tags: ["gaming", "workstation"] },
  { id: "mouse-steelseries-aerox3", category: "mouse", name: "SteelSeries Aerox 3 Wireless", brand: "SteelSeries", price_usd: 79, specs: { dpi_max: 18000, weight_g: 68, sensor: "TrueMove Air", connectivity: "Wireless / Bluetooth", buttons: 6 }, tags: ["gaming", "daily"] },

  // ── Routers (expanded) ─────────────────────────────────────
  { id: "router-asus-ax88u", category: "router", name: "ASUS RT-AX88U Pro", brand: "ASUS", price_usd: 329, specs: { wifi_standard: "WiFi 6", max_speed_mbps: 6000, frequency_bands: ["2.4GHz", "5GHz"], ethernet_ports: 8, usb_ports: 2, range_sqft: 4000, tdp_watts: 18 }, tags: ["gaming", "high-end"] }
];

// ─────────────────────────────────────────────────────────────
// KEY: logic_compatibility_rules
// ─────────────────────────────────────────────────────────────
// Defines validation rules the frontend evaluates when
// connecting two nodes. Each rule specifies:
//   - id:          unique rule identifier
//   - name:        human-readable description
//   - source:      the category of the "from" node
//   - target:      the category of the "to" node
//   - type:        "exact_match" | "range_check" | "array_contains" | "formula"
//   - severity:    "mandatory" | "warning"
//   - field_source: dot-path in source component specs
//   - field_target: dot-path in target component specs
//   - operator:     comparison operator
//   - formula:      (for type="formula") expression string
//   - message:      error message template
// ─────────────────────────────────────────────────────────────

export const compatibilityRules = [
  // ── CPU ↔ Motherboard ──────────────────────────────────────
  {
    id: "rule-cpu-mobo-socket",
    name: "CPU socket must match Motherboard socket",
    source: "cpu",
    target: "motherboard",
    type: "exact_match",
    severity: "mandatory",
    field_source: "specs.socket",
    field_target: "specs.socket",
    operator: "==",
    message: "CPU socket ({source_value}) does not match motherboard socket ({target_value})"
  },
  {
    id: "rule-cpu-mobo-memory",
    name: "CPU memory type must match Motherboard memory type",
    source: "cpu",
    target: "motherboard",
    type: "exact_match",
    severity: "mandatory",
    field_source: "specs.memory_type",
    field_target: "specs.memory_type",
    operator: "==",
    message: "CPU requires {source_value} but motherboard supports {target_value}"
  },

  // ── RAM ↔ Motherboard ──────────────────────────────────────
  {
    id: "rule-ram-mobo-type",
    name: "RAM type must match Motherboard memory type",
    source: "ram",
    target: "motherboard",
    type: "exact_match",
    severity: "mandatory",
    field_source: "specs.type",
    field_target: "specs.memory_type",
    operator: "==",
    message: "RAM type ({source_value}) incompatible with motherboard ({target_value})"
  },
  {
    id: "rule-ram-mobo-slots",
    name: "RAM stick count must not exceed Motherboard slots",
    source: "ram",
    target: "motherboard",
    type: "range_check",
    severity: "mandatory",
    field_source: "specs.sticks",
    field_target: "specs.ram_slots",
    operator: "<=",
    message: "RAM requires {source_value} slots but motherboard only has {target_value}"
  },

  // ── GPU ↔ Case ─────────────────────────────────────────────
  {
    id: "rule-gpu-case-length",
    name: "GPU length must fit in PC Case",
    source: "gpu",
    target: "case",
    type: "range_check",
    severity: "mandatory",
    field_source: "specs.length_mm",
    field_target: "specs.max_gpu_length_mm",
    operator: "<=",
    message: "GPU length ({source_value}mm) exceeds case max ({target_value}mm)"
  },

  // ── CPU Cooler ↔ Case ──────────────────────────────────────
  {
    id: "rule-cooler-case-height",
    name: "CPU cooler height must fit in PC Case",
    source: "cpu_cooler",
    target: "case",
    type: "range_check",
    severity: "mandatory",
    field_source: "specs.height_mm",
    field_target: "specs.max_cooler_height_mm",
    operator: "<=",
    message: "Cooler height ({source_value}mm) exceeds case max ({target_value}mm)"
  },

  // ── CPU Cooler ↔ CPU (Socket) ──────────────────────────────
  {
    id: "rule-cooler-cpu-socket",
    name: "CPU cooler must support CPU socket",
    source: "cpu_cooler",
    target: "cpu",
    type: "array_contains",
    severity: "mandatory",
    field_source: "specs.supported_sockets",
    field_target: "specs.socket",
    operator: "contains",
    message: "Cooler does not support {target_value} socket"
  },

  // ── CPU Cooler ↔ CPU (TDP) ─────────────────────────────────
  {
    id: "rule-cooler-cpu-tdp",
    name: "CPU cooler TDP rating must handle CPU TDP",
    source: "cpu_cooler",
    target: "cpu",
    type: "range_check",
    severity: "warning",
    field_source: "specs.tdp_rating_watts",
    field_target: "specs.tdp_watts",
    operator: ">=",
    message: "Cooler TDP rating ({source_value}W) may be insufficient for CPU ({target_value}W)"
  },

  // ── Motherboard ↔ Case ─────────────────────────────────────
  {
    id: "rule-mobo-case-formfactor",
    name: "Motherboard form factor must be supported by Case",
    source: "motherboard",
    target: "case",
    type: "array_contains",
    severity: "mandatory",
    field_source: "specs.form_factor",
    field_target: "specs.supported_mobo_form_factors",
    operator: "in",
    message: "{source_value} motherboard does not fit in this case (supports: {target_value})"
  },

  // ── PSU ↔ Case ─────────────────────────────────────────────
  {
    id: "rule-psu-case-formfactor",
    name: "PSU form factor must be supported by Case",
    source: "psu",
    target: "case",
    type: "array_contains",
    severity: "mandatory",
    field_source: "specs.form_factor",
    field_target: "specs.supported_psu_form_factors",
    operator: "in",
    message: "{source_value} PSU does not fit in this case (supports: {target_value})"
  },

  // ── PSU ↔ System (Power Formula) ──────────────────────────
  {
    id: "rule-psu-total-power",
    name: "PSU wattage must cover total system TDP × 1.25",
    source: "psu",
    target: "_system",
    type: "formula",
    severity: "mandatory",
    formula: "psu.specs.wattage >= (sum(cpu.specs.tdp_watts, gpu.specs.tdp_watts) * 1.25)",
    message: "PSU ({source_value}W) insufficient for estimated system draw ({target_value}W needed)"
  },

  // ── Storage ↔ Motherboard ─────────────────────────────────
  {
    id: "rule-storage-mobo-m2slots",
    name: "NVMe count must not exceed Motherboard M.2 slots",
    source: "storage",
    target: "motherboard",
    type: "range_check",
    severity: "mandatory",
    field_source: "_count",
    field_target: "specs.m2_slots",
    operator: "<=",
    message: "Too many NVMe drives ({source_value}) for motherboard M.2 slots ({target_value})"
  }
];

// ─────────────────────────────────────────────────────────────
// KEY: logic_performance_weights
// ─────────────────────────────────────────────────────────────
// Weights used to compute the 0-100% performance scores for
// Gaming, Workstation, and Daily Use categories. Each weight
// maps a component category to its contribution factor.
// ─────────────────────────────────────────────────────────────

export const performanceWeights = {
  gaming: {
    gpu: 0.45,
    cpu: 0.25,
    ram: 0.15,
    storage: 0.10,
    cooling: 0.05,
    description: "Heavily GPU-bound. VRAM, clock speed, and FPS throughput dominate."
  },
  workstation: {
    cpu: 0.40,
    ram: 0.25,
    gpu: 0.15,
    storage: 0.15,
    cooling: 0.05,
    description: "CPU multi-core and RAM capacity drive productivity workloads."
  },
  daily: {
    cpu: 0.30,
    storage: 0.25,
    ram: 0.25,
    gpu: 0.10,
    cooling: 0.10,
    description: "Balanced across responsiveness, storage speed, and efficiency."
  }
};

// ─────────────────────────────────────────────────────────────
// KEY: logic_scoring_benchmarks
// ─────────────────────────────────────────────────────────────
// Min/max benchmark values per category used to normalize
// component specs into 0-100 scores before applying weights.
// ─────────────────────────────────────────────────────────────

export const scoringBenchmarks = {
  cpu: {
    metric: "cores * boost_clock_ghz",
    min: 12,    // e.g. 2 cores × 3.0 GHz entry
    max: 180    // e.g. 24 cores × 6.0 GHz ceiling
  },
  gpu: {
    metric: "vram_gb * boost_clock_mhz / 100",
    min: 10,    // low-end
    max: 700    // 24GB × 2520MHz / 100
  },
  ram: {
    metric: "capacity_gb * speed_mhz / 1000",
    min: 8,     // 8GB × 3200 / 1000
    max: 450    // 128GB × 6400 / 1000
  },
  storage: {
    metric: "read_speed_mbps / 100",
    min: 5,     // HDD ~500MB/s / 100
    max: 80     // 7450MB/s / 100
  },
  cooling: {
    metric: "tdp_rating_watts",
    min: 50,
    max: 350
  }
};

// ─────────────────��───────────────────────────────────────────
// KEY: power_estimation_rules
// ─────────────────────────────────────────────────────────────
// Rules for calculating total wattage and voltage estimation.
// ─────────────────────────────────────────────────────────────

export const powerEstimationRules = {
  voltage_standard: 120,
  voltage_international: 230,
  default_region: "US",
  component_tdp_fields: {
    cpu: "specs.tdp_watts",
    gpu: "specs.tdp_watts",
    ram: 5,                   // fixed estimate per stick
    storage: 7,               // fixed estimate per drive
    cpu_cooler: 10,           // pump/fan power draw
    case_fan: "specs.tdp_watts",
    rgb: "specs.tdp_watts",
    motherboard: 75           // fixed baseline
  },
  overhead_multiplier: 1.15,
  description: "Sum all component TDP values, multiply by 1.15x overhead for efficiency loss and transient spikes."
};

// ─────────────────────────────────────────────────────────────
// KEY: templates
// ─────────────────────────────────────────────────────────────
// Pre-built PC configurations that auto-populate the canvas.
// Each template lists component IDs from catalog_components.
// ─────────────────────────────────────────────────────────────

export const templates = [
  {
    id: "template-gaming",
    name: "Gaming",
    description: "M-ATX gaming build with AMD B650 for 1440p/4K gaming",
    icon: "gamepad",
    components: {
      cpu: "cpu-amd-r5-7600",
      motherboard: "mobo-asus-b650m-matx",
      gpu: "gpu-nvidia-rtx4060",
      ram: "ram-corsair-ddr5-32gb",
      storage: "storage-samsung-990pro-2tb",
      psu: "psu-evga-750-atx",
      case: "case-nzxt-h5-flow",
      cpu_cooler: "cooler-cm-hyper212",
      case_fan: "fan-noctua-nfa12x25",
      keyboard: "kb-corsair-k70",
      mouse: "mouse-logitech-gpro",
      monitor: "monitor-lg-27gp850b"
    }
  },
  {
    id: "template-workstation",
    name: "Workstation",
    description: "ATX Intel Z790 workstation for content creation and development",
    icon: "monitor",
    components: {
      cpu: "cpu-intel-i9-14900k",
      motherboard: "mobo-asus-tuf-z790-atx",
      gpu: "gpu-nvidia-rtx4090",
      ram: "ram-gskill-ddr5-64gb",
      storage: "storage-samsung-990pro-2tb",
      psu: "psu-corsair-rm1000x-atx",
      case: "case-lianli-o11d-evo",
      cpu_cooler: "cooler-arctic-lf2-360",
      case_fan: "fan-noctua-nfa12x25",
      keyboard: "kb-keychron-q1",
      mouse: "mouse-logitech-mx3s",
      monitor: "monitor-dell-u2723qe"
    }
  },
  {
    id: "template-daily",
    name: "Daily Use",
    description: "Compact Micro PC with ASRock X300 for everyday browsing and office work",
    icon: "coffee",
    layout: "micro_pc",
    components: {
      cpu: "cpu-amd-r5-5600g",
      motherboard: "micropc-asrock-x300",
      ram: "ram-corsair-ddr4-16gb",
      storage: "storage-crucial-p3-500gb"
    }
  }
];

// ─────────────────────────────────────────────────────────────
// KEY: node_connection_map
// ─────────────────────────────────────────────────────────────
// Defines which node categories have which ports, and whether
// each connection is mandatory or accessory.
// ─────────────────────────────────────────────────────────────

export const nodeConnectionMap = {
  motherboard: {
    // Standard motherboard ports (E-ATX, ATX, M-ATX, Mini ITX)
    ports: [
      { id: "mobo-cpu", label: "CPU", type: "mandatory", side: "left" },
      { id: "mobo-ram", label: "RAM", type: "mandatory", side: "left" },
      { id: "mobo-gpu", label: "GPU", type: "mandatory", side: "left" },
      { id: "mobo-storage", label: "Storage", type: "mandatory", side: "left" },
      { id: "mobo-case", label: "Case", type: "mandatory", side: "right" },
      { id: "mobo-psu", label: "PSU", type: "mandatory", side: "right" }
    ],
    // Micro PC variant: no case/PSU/cooler ports; GPU becomes accessory
    micro_pc_ports: [
      { id: "mobo-cpu", label: "CPU", type: "mandatory", side: "left" },
      { id: "mobo-ram", label: "RAM", type: "mandatory", side: "left" },
      { id: "mobo-gpu", label: "GPU", type: "accessory", side: "left" },
      { id: "mobo-storage", label: "Storage", type: "mandatory", side: "left" }
    ]
  },
  cpu: {
    ports: [
      { id: "cpu-mobo", label: "Mobo", type: "mandatory", side: "right" },
      { id: "cpu-cooler", label: "Cooler", type: "mandatory", side: "left" }
    ]
  },
  gpu: {
    ports: [
      { id: "gpu-mobo", label: "Mobo", type: "mandatory", side: "right" },
      { id: "gpu-monitor", label: "Monitor", type: "accessory", side: "left" }
    ]
  },
  ram: {
    ports: [
      { id: "ram-mobo", label: "Mobo", type: "mandatory", side: "right" }
    ]
  },
  storage: {
    ports: [
      { id: "storage-mobo", label: "Mobo", type: "mandatory", side: "right" }
    ]
  },
  psu: {
    ports: [
      { id: "psu-mobo", label: "Mobo", type: "mandatory", side: "left" }
    ]
  },
  case: {
    ports: [
      { id: "case-mobo", label: "Mobo", type: "mandatory", side: "left" },
      { id: "case-fan-port", label: "Fan", type: "accessory", side: "right" },
      { id: "case-rgb-port", label: "RGB", type: "accessory", side: "right" },
      { id: "case-acc1", label: "Acc 1", type: "accessory", side: "right" },
      { id: "case-acc2", label: "Acc 2", type: "accessory", side: "right" },
      { id: "case-acc3", label: "Acc 3", type: "accessory", side: "right" }
    ]
  },
  cpu_cooler: {
    ports: [
      { id: "cooler-cpu", label: "CPU", type: "mandatory", side: "right" }
    ]
  },
  case_fan: {
    ports: [
      { id: "fan-case", label: "Case", type: "accessory", side: "right" }
    ]
  },
  rgb: {
    ports: [
      { id: "rgb-case", label: "Case", type: "accessory", side: "right" }
    ]
  },
  monitor: {
    ports: [
      { id: "monitor-gpu", label: "GPU", type: "accessory", side: "right" }
    ]
  },
  keyboard: {
    ports: [
      { id: "kb-case", label: "Case", type: "accessory", side: "left" }
    ]
  },
  mouse: {
    ports: [
      { id: "mouse-case", label: "Case", type: "accessory", side: "left" }
    ]
  },
  router: {
    ports: [
      { id: "router-dev1", label: "Device 1", type: "accessory", side: "left" },
      { id: "router-dev2", label: "Device 2", type: "accessory", side: "left" },
      { id: "router-dev3", label: "Device 3", type: "accessory", side: "left" },
      { id: "router-dev4", label: "Device 4", type: "accessory", side: "left" }
    ]
  },
  // Group-level virtual port: network connection on build group boundary
  // Not a real node — rendered by the group background in SandboxPage.
  // Router nodes connect to this port via "group-network" port ID.
  _group: {
    ports: [
      { id: "group-network", label: "Network", type: "accessory", side: "right" }
    ]
  },
  // Edge wiring map: defines which source port connects to which target port
  // Used by auto-wire logic when creating edges between nodes.
  _edge_map: {
    "cpu-mobo": "mobo-cpu",
    "ram-mobo": "mobo-ram",
    "gpu-mobo": "mobo-gpu",
    "storage-mobo": "mobo-storage",
    "mobo-case": "case-mobo",
    "mobo-psu": "psu-mobo",
    "cooler-cpu": "cpu-cooler",
    "fan-case": "case-fan-port",
    "rgb-case": "case-rgb-port",
    "monitor-gpu": "gpu-monitor",
    "kb-case": "case-acc1",
    "mouse-case": "case-acc2"
  }
};