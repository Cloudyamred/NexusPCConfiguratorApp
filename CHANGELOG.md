# Nexus PC — Development Changelog
## From Version 1 → Version 12

> A full-stack node-based PC builder built with React, Tailwind CSS v4, Hono (Deno), and a Supabase KV store backend.
> Dark grid aesthetic · Teal accent `#008080` · Infinite canvas · Relational-like JSON database

---

## Version 1 — Project Foundation & Landing Page

**Goal:** Bootstrap the application skeleton and create the marketing entry point.

### What was built
- Initialized the full Vite + React + Tailwind CSS v4 project structure
- Created `/src/app/App.tsx` as the root component with React Router `RouterProvider`
- Defined `/src/app/routes.ts` with `createBrowserRouter` — two top-level routes: `/` (Landing) and `/sandbox` (Sandbox)
- Built `LandingPage.tsx` with a hero section, feature highlights, and a CTA button navigating to the sandbox
- Applied the dark theme baseline: background `#0d0d1a`, teal accent `#008080`, monospace / tech typography
- Configured `/src/styles/theme.css` tokens and `/src/styles/fonts.css` with Google Fonts imports

### Key files introduced
| File | Purpose |
|------|---------|
| `src/app/App.tsx` | Root router entry point |
| `src/app/routes.ts` | React Router browser router config |
| `src/app/components/LandingPage.tsx` | Marketing / hero landing page |
| `src/styles/theme.css` | Global design token definitions |

---

## Version 2 — Hono Backend & KV Store Seeding

**Goal:** Stand up the server layer and define the relational-like JSON database schema.

### What was built
- Implemented `/supabase/functions/server/index.tsx` — a **Hono** web server running on Deno with full CORS and request logging
- Connected to the Supabase KV store via the pre-built `kv_store.tsx` utility
- Designed the **7-key database schema** stored as serialized JSON arrays:

| KV Key | Description |
|--------|-------------|
| `catalog_components` | Flat array of all PC parts with specs and tags |
| `logic_compatibility_rules` | 12 cross-component validation rules |
| `logic_performance_weights` | Per-category score coefficients |
| `logic_scoring_benchmarks` | Reference tier benchmarks for scoring |
| `power_estimation_rules` | Wattage estimation per component category |
| `templates` | Three pre-built system configurations |
| `node_connection_map` | Valid source→target port connection definitions |

- Created `POST /make-server-6a3a96ed/seed` — idempotent endpoint that writes all 7 keys in one `mset` call
- Created `GET /make-server-6a3a96ed/data` — returns all keys as a single bundled payload for frontend hydration
- Created `GET /make-server-6a3a96ed/components?category=<cat>` — filtered component lookup by category
- Created `POST /make-server-6a3a96ed/calculate` — accepts a list of component IDs, returns scored `CalculationResult` with price, wattage, performance scores, big score, and compatibility issues
- Created `/supabase/functions/server/seed_data.tsx` with the first batch of ~59 catalog components spanning CPU, Motherboard, GPU, RAM, Storage, PSU, Case, CPU Cooler

### Key files introduced
| File | Purpose |
|------|---------|
| `supabase/functions/server/index.tsx` | Hono server with all API routes |
| `supabase/functions/server/seed_data.tsx` | All seed data (components, rules, templates) |

---

## Version 3 — Global Store & API Client

**Goal:** Bridge the backend to the frontend with a lightweight reactive state layer and typed API helpers.

### What was built
- Wrote `store.ts` — a **zero-dependency pub/sub reactive store** using `useState` + `useEffect` with `Set<Listener>` for granular subscriptions
- Defined TypeScript interfaces: `ComponentData`, `TemplateData`, `CompatibilityIssue`, `CalculationResult`, `NexusStore`
- Implemented store helpers: `useStore(selector)`, `getStore()`, `updateStore(partial)`, `getComponentsByCategory(cat)`, `getComponentById(id)`
- Wrote `api.ts` — typed async wrappers for all backend endpoints, including auto-seeding logic on first load (fetches `/data`, checks `seeded` flag, calls `/seed` if empty)
- Added `calculateBuild(componentIds: string[])` returning a full `CalculationResult`
- Implemented frontend hydration: on app mount, `SandboxPage` calls the API, populates the store, then re-renders reactively

### Key files introduced
| File | Purpose |
|------|---------|
| `src/app/components/store.ts` | Pub-sub reactive global state |
| `src/app/components/api.ts` | Typed API client helpers |

---

## Version 4 — Infinite Canvas Engine

**Goal:** Build the core custom canvas that all nodes live on.

### What was built
- Created `SandboxPage.tsx` as a full-screen `<div>` wrapping a transformed `<svg>` + `<div>` overlay
- Implemented **pan** via middle-mouse drag and spacebar+drag interactions; **zoom** via scroll wheel (clamped 0.2×–3×)
- Rendered an infinite **dot grid** that scales and offsets with the canvas transform for depth perception
- Built the canvas transform pipeline: `translate(${panX}px, ${panY}px) scale(${zoom})`
- Added **fit-to-view** (`F` key + toolbar button) that computes the bounding box of all nodes and centers the viewport
- Implemented a **mini-map** overlay (bottom-right corner) showing node positions relative to canvas bounds
- Added canvas-level mouse event handlers: `onMouseDown`, `onMouseMove`, `onMouseUp`, `onWheel` with proper event.preventDefault to block browser scroll
- Kept the canvas at `cursor: grab` / `cursor: grabbing` during pan

---

## Version 5 — PCNode Component & Drag System

**Goal:** Give users interactive, draggable component nodes on the canvas.

### What was built
- Created `PCNode.tsx` — a fully self-contained node component rendered as an absolutely-positioned `<div>` inside the canvas container
- Node anatomy:
  - **Header bar**: category icon (Lucide), category label, sub-type label (e.g. "ATX Motherboard"), drag handle
  - **Dropdown selector**: `<select>` populated from the KV store filtered by category + sub-type; shows `"— Select [Category] —"` placeholder
  - **Specs panel**: appears after selection, shows all relevant specs in a compact two-column grid (clock speed, cores, TDP, socket, capacity, etc.)
  - **Delete button**: `×` in top-right corner
- Defined `PCNodeState` interface: `{ id, category, subType, selectedComponentId, x, y }`
- Defined `NODE_WIDTH = 220px`, `NODE_HEADER_HEIGHT = 36px` constants used for port position math
- Implemented **node dragging**: `onMouseDown` on header records offset; `mousemove` on canvas updates `node.x / node.y`; prevents drag if click lands on a port dot
- Added `getNodePorts(category, subType, hasSelected, connectedSpecs)` pure function returning `PortDef[]` — the definitive list of ports for any node state
- Color-coded category icons per type using teal/gray palette

### Port definitions per category (initial)
| Category | Left ports | Right ports |
|----------|-----------|------------|
| CPU | — | Socket, Memory, PCIe |
| Motherboard | Socket, Memory, PCIe, Storage, Power | — |
| GPU | PCIe | Display |
| RAM | Memory | — |
| Storage | Storage | — |
| PSU | Power | — |
| Case | Mobo | — |
| CPU Cooler | Socket | — |
| Monitor | Display | — |

---

## Version 6 — Port System, Edge Drawing & Connection States

**Goal:** Let users wire nodes together and see live connection validity.

### What was built
- Defined `PortDef` interface: `{ id, label, side, color, connectionState }`
- Implemented **6 connection states** per port with distinct colors:

| State | Color | Meaning |
|-------|-------|---------|
| `idle` | Gray `#6b7280` | Unconnected, no interaction |
| `hover` | Teal `#008080` | Mouse hovering over port |
| `connecting` | Yellow `#f59e0b` | Currently being dragged from |
| `connected` | Green `#22c55e` | Has a valid connection |
| `incompatible` | Red `#ef4444` | Connected but spec mismatch detected |
| `disabled` | Dark gray `#374151` | Port not usable in current config |

- Implemented **edge drawing** in the SVG layer using cubic Bézier curves; source handle exits right, target handle enters left, with `strokeWidth` 2 and color matching compatibility status
- Added **in-progress edge**: while dragging from a port, a live Bézier follows the mouse cursor to the nearest valid target port (within snap radius 20px)
- Stored edges as `EdgeState[]`: `{ id, sourceNodeId, sourcePortId, targetNodeId, targetPortId, compatible }`
- Implemented port-level hit-testing: small invisible `<circle r={8}>` over each port dot for easy click targeting
- Added **edge hover**: hovering an edge highlights it and shows a delete `×` button at the midpoint

---

## Version 7 — Compatibility Engine (12 Rules)

**Goal:** Wire up the backend compatibility rules to filter dropdowns and flag bad connections.

### What was built
- Introduced `ConnectedSpecs` prop passed into `PCNode` — a map of `portId → ComponentData.specs` for all directly-connected neighbors
- Implemented **12 dropdown filtering rules** inside `PCNode`'s dropdown `useMemo`:

| Rule | Filter Logic |
|------|-------------|
| CPU ↔ Mobo socket | Only show CPUs matching motherboard's `socket` spec |
| CPU ↔ Memory type | Only show RAM matching CPU's `memory_type` |
| Mobo ↔ RAM type | Only show RAM matching motherboard's `memory_type` |
| Mobo ↔ RAM slots | Warn if RAM count exceeds motherboard `ram_slots` |
| GPU ↔ Case length | Hide GPUs longer than case's `max_gpu_length_mm` |
| GPU ↔ Mobo Micro PC | In Micro PC form factor, only show low-profile GPUs |
| Case ↔ Mobo form factor | Only show cases supporting motherboard's form factor |
| Cooler ↔ CPU socket | Only show coolers listing the CPU's socket in `supported_sockets` |
| Storage ↔ Mobo M.2/SATA | Only show storage interfaces the motherboard supports |
| PSU ↔ Wattage headroom | Flag PSU if estimated system draw exceeds its wattage |
| RAM ↔ Mobo max speed | Warn if RAM speed exceeds board's `max_ram_speed_mhz` |
| Fan ↔ Case fan slots | Limit number of case fans to `case_fan_slots` |

- Updated `/calculate` backend endpoint to run all 12 rules server-side and return `compatibility_issues[]` with `rule_id`, `severity` (`warning` / `error`), and human-readable `message`
- Edges turn **red** when the connected components violate a rule

---

## Version 8 — Dashboard Sidebar

**Goal:** Show build statistics and performance scores in a persistent sidebar panel.

### What was built
- Created `Dashboard.tsx` — a collapsible right-side panel (`w-72` expanded, icon strip when collapsed)
- **Per-build tab system**: each detected build group (via BFS) gets its own tab labeled "Build 1", "Build 2", etc.
- Each tab renders:
  - **Total Price** (USD, formatted with commas)
  - **Total Wattage** estimate with a PSU headroom indicator
  - **Compatibility Issues** list — color-coded badges (`error` = red, `warning` = amber) with full message text
  - **Performance Scores** — three animated progress bars:
    - 🎮 Gaming (teal gradient)
    - 🖥 Workstation (purple gradient)
    - ☕ Daily Use (blue gradient)
  - **Big Score** — composite weighted score displayed as a large hero number with letter grade (S/A/B/C/D)
- **Network Panel**: appears when a router node is connected, showing network speed tier, connected build count, and router name
- **Export button**: serializes all build results to a formatted JSON file and triggers a browser download
- **InfoTooltip** micro-component: hover `ⓘ` icons for metric explanations
- Added `PerformanceBar` sub-component with `transition-all duration-700 ease-out` animation on mount

---

## Version 9 — AddPCPopup, Templates & Form Factors

**Goal:** Give users a quick way to start a new build — either blank or from a preset template.

### What was built
- Created `AddPCPopup.tsx` — a floating toolbar anchored to the bottom-center of the canvas
- Two toggle buttons: **"+ Add PC"** and **"Templates"**
- Used **Motion** (`motion/react`) for spring-animated card grid:
  - `initial={{ opacity: 0, y: 20, scale: 0.9 }}` → `animate={{ opacity: 1, y: 0, scale: 1 }}`
  - `exit={{ opacity: 0, y: 20, scale: 0.9 }}` with `AnimatePresence`
  - Staggered card entrance with `transition={{ delay: i * 0.05 }}`
- **Form factor cards** (Add PC flow): E-ATX, ATX, M-ATX, Mini ITX, Micro PC — each spawns a blank motherboard node at a random canvas offset
- **Template cards**: Gaming, Workstation, Daily Use — each triggers `onLoadTemplate(templateId)`
- Defined three templates in `seed_data.tsx`:

| Template | Key Components |
|----------|---------------|
| **Gaming** | i7-14700K, Z790 ATX, RTX 4070, 32 GB DDR5, 2 TB NVMe, 850W PSU, Fractal ATX Case, 360mm AIO, Keyboard, Mouse |
| **Workstation** | i9-14900K, Z790 E-ATX, RTX 4080, 64 GB DDR5, 4 TB NVMe, 1000W PSU, Full-Tower, AIO, Keyboard, Mouse |
| **Daily Use** | i5-14600K, B760 M-ATX, 16 GB DDR5, 1 TB NVMe, 550W PSU, M-ATX Case, Tower Cooler, Keyboard, Mouse |

- Template loading spawns all nodes in a grid layout and **auto-wires** all connections based on `node_connection_map`

---

## Version 10 — Canvas Context Menu & Keyboard Shortcuts

**Goal:** Add power-user navigation and right-click node spawning.

### What was built
- Created `CanvasContextMenu.tsx` — a hierarchical right-click popup rendered at cursor position
- Menu items with sub-menus (hover to expand):
  - **Motherboard** → E-ATX / ATX / M-ATX / Mini ITX / Micro PC
  - **CPU Cooler** → Low Profile / Tower / AIO
  - **GPU** → Low Profile / Two Fan / Three Fan
  - **PSU** → SFX / ATX
  - **Storage** → M.2 NVMe / 2.5" SATA / 3.5" HDD
  - **Accessories** → Monitor / Keyboard / Mouse / RGB / Case Fan / Router
  - **Templates** → Gaming / Workstation / Daily Use (direct load)
- Context menu auto-closes on canvas click, escape key, or item selection
- Converted canvas position from screen coordinates using the current pan/zoom transform

### Keyboard shortcuts implemented
| Shortcut | Action |
|----------|--------|
| `Delete` / `Backspace` | Delete selected node(s) |
| `Escape` | Deselect all / close menus |
| `F` | Fit all nodes to view |
| `Space + Drag` | Pan canvas |
| `Ctrl + Z` | Undo last node/edge action |
| `Ctrl + A` | Select all nodes |
| `+` / `-` | Zoom in / zoom out |

---

## Version 11 — BFS Build Groups, iGPU Logic, Micro PC & Router

**Goal:** Intelligently group connected nodes into named builds and handle special hardware cases.

### What was built

#### BFS Auto-Grouping
- Implemented `findConnectedGroup(startNodeId, edges)` — breadth-first search over edges to find all nodes reachable from a seed node
- Implemented `findAllGroups(nodes, edges)` — runs BFS for every unvisited node, returns `string[][]` of groups
- Groups with `size > 1` render a translucent **rounded background rect** labeled **"Build N"** in the SVG layer
- Background rects compute their bounding box from all member node positions with 24px padding
- Groups with `size === 1` render no background (solo nodes are "unassigned")

#### Interactive Group Headers
- Each group background renders a clickable **group header bar** above the bounding box
- Header contains:
  - Editable **build name** (inline `<input>` on double-click, or pencil icon click)
  - **Category badge** dropdown: Gaming PC / Workstation / Daily Driver / Home Server / Media Center / Custom
  - Color-coded category dot matching the badge type
- Names and categories persist in `groupMeta` React state keyed by sorted member node IDs

#### iGPU Dynamic Port Logic
- CPU nodes with `has_igpu: true` and no GPU connected gain a **Display** port on the right side
- When a GPU is connected to the same build, the CPU's Display port is hidden (GPU takes over display output)
- This is computed in `getNodePorts()` via the `connectedSpecs` parameter

#### Micro PC Barebones System
- `subType: "Micro PC"` motherboards get a special compact layout
- Ports limited to: CPU socket, one M.2 slot, one RAM slot, Power — no full-size PCIe
- Template and context menu support for spawning a complete Micro PC barebones

#### Router with Group-Level Network Ports
- Router nodes are **excluded from BFS build grouping** (filtered before `findAllGroups`)
- Each build group renders a special **network port** (`group-network`) on its background rect's right edge
- Connecting a router's output port to a group-network port registers that build as networked
- `NetworkInfo` — `{ maxSpeedMbps, connectedBuilds, routerName }` — is computed and passed to the Dashboard's network panel

---

## Version 12 — Accessory Ports, Keyboard/Mouse Integration & Expanded Catalog (~127 parts)

**Goal:** Connect peripherals into the build graph and massively expand the component catalog.

### What was built

#### Accessory Ports on PC Case
- Case nodes gained **3 USB accessory ports** on the right side: `Acc 1`, `Acc 2`, `Acc 3`
- These ports use a distinct violet accent color (`#7c3aed`) to visually separate peripherals from internal components
- Accessory connections participate in BFS — keyboard/mouse now **join the build group** they're plugged into

#### Keyboard & Mouse Integration
- Keyboard and Mouse nodes received a `Case` port on their **left side**
- Connecting Keyboard → `Case Acc 1` and Mouse → `Case Acc 2` pulls them into the build's BFS group
- Dashboard stats (price, wattage, component count) now **include accessories**
- Templates updated to **auto-wire** `keyboard → case-acc1` and `mouse → case-acc2` during load

#### Expanded Catalog: ~127 Components (+68 new parts)

**New CPUs added:**
- Intel Arrow Lake: Core Ultra 9 285K, Core Ultra 7 265K, Core Ultra 5 245K (LGA1851, DDR5, PCIe 5.0)
- Additional AM4: Ryzen 5 5600X, Ryzen 9 5900X
- Additional AM5: Ryzen 9 7950X, Ryzen 5 7600
- Additional LGA1700: Core i3-12100, Core i7-12700K

**New Motherboards:**
- Z890 ATX / Z890 M-ATX (LGA1851, DDR5)
- B860 ATX (LGA1851, budget tier)
- Additional AM5: B650E ATX
- Additional AM4: B550 M-ATX, X570 ATX
- Additional LGA1700: H670 ATX, B660 M-ATX

**New RAM:**
- DDR5-6000 32 GB (Corsair Dominator), DDR5-6400 64 GB (G.Skill Trident Z5)
- DDR4-3600 16 GB (Crucial Ballistix), DDR4-3200 32 GB (Kingston Fury)

**New GPUs:**
- NVIDIA RTX 5090, RTX 5080, RTX 4060 Ti, RTX 3060
- AMD RX 7900 XTX, RX 7600

**New Storage:**
- Samsung 990 Pro 4 TB, WD Black SN850X 2 TB, Seagate Barracuda 8 TB HDD

**New PSUs:**
- Corsair RM1000x, Seasonic Focus GX-650, be quiet! SFX-L 600W

**New Cases:**
- Lian Li O11 Dynamic EVO (ATX), Fractal Define 7 Compact (M-ATX), Cooler Master NR200P (Mini ITX)

**New CPU Coolers (all updated for LGA1851):**
- Noctua NH-D15, Noctua NH-L9i low-profile, be quiet! Dark Rock Pro 5, ARCTIC Liquid Freezer III 360
- All coolers in the catalog updated to include `LGA1851` in `supported_sockets[]`

**New Case Fans:** Noctua NF-A14, be quiet! Pure Wings 3, Lian Li Uni Fan SL120

**New RGB:** Corsair iCUE LS100, NZXT Hue 2

**New Monitors:** LG 27GN950-B 4K 144Hz, Samsung Odyssey G7 32" 1440p, Dell U2722D IPS 27" 4K

**New Keyboards:** Keychron Q1 Pro, Logitech MX Keys S, Corsair K100 RGB

**New Mice:** Logitech G Pro X Superlight 2, Razer DeathAdder V3, SteelSeries Arctis Nova Pro

**New Router:** TP-Link Archer AX90 (WiFi 6, 6600 Mbps)

---

## Summary Statistics

| Metric | V1 | V12 |
|--------|-----|-----|
| Component files | 2 | 8 |
| Catalog parts | 0 | ~127 |
| Canvas features | None | Pan/Zoom/Grid/Edges/Context Menu |
| Node categories | 0 | 14 |
| Compatibility rules | 0 | 12 |
| Templates | 0 | 3 |
| Form factors | 0 | 5 |
| Port connection states | 0 | 6 |
| Keyboard shortcuts | 0 | 9 |
| Supported CPU sockets | 0 | 4 (LGA1700, LGA1851, AM4, AM5) |
| Backend endpoints | 0 | 6 |
| KV store keys | 0 | 7 |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    Frontend (React)                  │
│                                                     │
│  App.tsx (Router)                                   │
│    ├── LandingPage.tsx          (marketing)         │
│    └── SandboxPage.tsx          (canvas engine)     │
│         ├── PCNode.tsx          (node + ports)      │
│         ├── Dashboard.tsx       (results sidebar)   │
│         ├── AddPCPopup.tsx      (motion popup)      │
│         └── CanvasContextMenu.tsx (right-click)     │
│                                                     │
���  store.ts      (pub-sub reactive state)             │
│  api.ts        (typed API client)                   │
└────────────────────┬────────────────────────────────┘
                     │ HTTP (fetch + Bearer token)
┌────────────────────▼────────────────────────────────┐
│            Backend (Hono / Deno Edge Function)       │
│                                                     │
│  GET  /health                                       │
│  POST /seed              (KV store hydration)       │
│  GET  /data              (bulk fetch all keys)      │
│  GET  /components?cat=   (filtered component list)  │
│  POST /calculate         (scoring + compatibility)  │
│                                                     │
│  seed_data.tsx   (127 components + 7 data keys)     │
│  kv_store.tsx    (get/set/mget/mset/getByPrefix)    │
└────────────────────┬────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────┐
│           Supabase KV Store (PostgreSQL-backed)      │
│                                                     │
│  catalog_components          (~127 parts)           │
│  logic_compatibility_rules   (12 rules)             │
│  logic_performance_weights   (score coefficients)   │
│  logic_scoring_benchmarks    (reference tiers)      │
│  power_estimation_rules      (wattage per category) │
│  templates                   (Gaming/WS/Daily)      │
│  node_connection_map         (valid port pairs)     │
└─────────────────────────────────────────────────────┘
```

---

*Last updated: February 25, 2026 — Nexus PC v12*
