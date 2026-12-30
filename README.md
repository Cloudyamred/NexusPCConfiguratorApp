# Nexus PC — Node-Based PC Builder

> A fully client-side, node-based PC building sandbox running on an infinite canvas. Wire components together, validate compatibility, score builds, and export PDF reports — all without a backend or an internet connection (beyond initial font loading).

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Installation](#installation)
5. [Running Locally](#running-locally)
6. [Project Structure](#project-structure)
7. [Architecture](#architecture)
8. [Key Features](#key-features)
9. [Keyboard Shortcuts](#keyboard-shortcuts)
10. [Build & Production](#build--production)
11. [Known Issues](#known-issues)
12. [Design Tokens](#design-tokens)
13. [Component Catalog](#component-catalog)
14. [Attributions](#attributions)

---

## Overview

Nexus PC is a **browser-native PC configuration tool** built across 18 development phases. The editor presents hardware components as draggable nodes on an infinite canvas. Ports on each node can be wired together to form builds; the engine validates compatibility (12 rules), estimates wattage, and computes gaming / workstation / daily-use performance scores — all in-browser with no server required.

**Current state (Phase 18+):**

- Fully disconnected from Supabase — seed data is bundled via `localEngine.ts`
- Full scoring engine runs in the browser
- Build save / load uses `localStorage`
- Product images served from a public Supabase Storage bucket as a free CDN (43 URLs hard-coded in `PCNode.tsx`)
- Mobile tap-to-connect system implemented (untested on real hardware)
- `h-dvh` + `env(safe-area-inset-bottom)` applied for Chrome Android viewport safety

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18.3 |
| Routing | React Router 7 (Data mode) |
| Styling | Tailwind CSS v4 |
| Animation | Motion (`motion/react`) |
| Charts | Recharts |
| Icons | Lucide React |
| UI Primitives | Radix UI (via shadcn/ui) |
| PDF Export | jsPDF |
| Build Tool | Vite 6 |
| Package Manager | pnpm |
| State | Custom pub/sub store (`store.ts`) |
| Data | Bundled seed data (`seed_data.tsx`) |

---

## Prerequisites

Make sure the following are installed on your machine before continuing.

### 1. Node.js ≥ 18

```bash
node --version   # should print v18.x.x or higher
```

Download from [nodejs.org](https://nodejs.org/) or use a version manager:

```bash
# Using nvm (macOS / Linux)
nvm install 20
nvm use 20

# Using fnm (cross-platform)
fnm install 20
fnm use 20

# Using Volta
volta install node@20
```

### 2. pnpm ≥ 8

The project uses **pnpm** as its package manager (a `pnpm-lock.yaml` is present and must not be deleted).

```bash
# Install pnpm globally via npm
npm install -g pnpm

# Or via the official standalone installer (macOS / Linux)
curl -fsSL https://get.pnpm.io/install.sh | sh -

# Verify
pnpm --version   # should print 8.x.x or higher
```

> **Windows users:** use PowerShell and run:
> ```powershell
> iwr https://get.pnpm.io/install.ps1 -useb | iex
> ```

### 3. Git (optional, for cloning)

```bash
git --version
```

---

## Installation

### Step 1 — Clone or download the repository

```bash
git clone <your-repo-url> nexus-pc
cd nexus-pc
```

Or, if you downloaded a ZIP, extract it and `cd` into the folder.

### Step 2 — Install dependencies

```bash
pnpm install
```

This reads `pnpm-lock.yaml` and installs the exact dependency tree. The install should complete in under two minutes. You will see packages installed into `node_modules/`.

> **Do not use `npm install` or `yarn install`.** The lockfile is pnpm-specific and cross-installer installs will produce a different (potentially broken) dependency tree.

### Step 3 — Verify the install

```bash
pnpm list --depth 0
```

You should see all top-level packages listed without errors.

---

## Running Locally

### Development server

```bash
pnpm dev
```

Vite starts a local dev server with Hot Module Replacement (HMR):

```
  VITE v6.x.x  ready in Xms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/
```

Open **http://localhost:5173** in your browser. The app loads immediately — no backend, no API keys, no environment variables required.

> The first load fetches Inter, Instrument Serif, and Jacquarda Bastarda 9 from Google Fonts. If you are offline, the UI falls back to system sans-serif — all functionality remains intact.

### Changing the port

```bash
pnpm dev --port 3000
```

Or add a `vite.config.ts` `server.port` override:

```ts
// vite.config.ts
export default defineConfig({
  server: { port: 3000 },
  // ...
})
```

---

## Project Structure

```
nexus-pc/
├── public/                         Static assets served as-is
├── src/
│   ├── app/
│   │   ├── App.tsx                 Root component — mounts RouterProvider
│   │   ├── routes.ts               React Router browser router config
│   │   └── components/
│   │       ├── SandboxPage.tsx     Main canvas editor (pan/zoom/nodes/edges)
│   │       ├── PCNode.tsx          Node component, port logic, image map
│   │       ├── EdgeRenderer.tsx    SVG Bézier edge layer
│   │       ├── GroupRenderer.tsx   BFS build group backgrounds + labels
│   │       ├── Dashboard.tsx       Right sidebar — scores, compat, export
│   │       ├── AddPCPopup.tsx      Floating bottom toolbar for adding nodes
│   │       ├── CanvasContextMenu.tsx Right-click / tap context menu
│   │       ├── CanvasControls.tsx  Zoom/fit/undo toolbar (bottom-left)
│   │       ├── MiniMap.tsx         Overview minimap (bottom-right)
│   │       ├── TutorialOverlay.tsx First-run tutorial steps
│   │       ├── WelcomeBanner.tsx   Initial welcome toast
│   │       ├── NodeWaveBackground.tsx Animated background on the canvas
│   │       ├── store.ts            Pub-sub reactive global store
│   │       ├── api.ts              API helpers (localStorage-backed)
│   │       ├── localEngine.ts      In-browser scoring / calculation engine
│   │       ├── exportPdf.ts        jsPDF build report generator
│   │       ├── canvasTypes.ts      Shared TypeScript interfaces
│   │       ├── useCanvasGestures.ts Mouse + touch canvas event handler hook
│   │       ├── useAutoLayout.ts    Auto-arrange nodes hook
│   │       ├── useHistory.ts       Undo/redo snapshot stack hook
│   │       ├── useSoundFx.ts       Subtle UI sound effects hook
│   │       └── ui/                 shadcn/ui primitives (Radix-based)
│   ├── imports/                    Figma-imported SVG/TSX assets
│   ├── styles/
│   │   ├── fonts.css               Google Fonts @import declarations
│   │   ├── index.css               Global resets and base styles
│   │   ├── tailwind.css            Tailwind v4 entry point
│   │   └── theme.css               Nexus PC design tokens (CSS custom props)
│   └── main.tsx                    Vite entry point
├── supabase/
│   └── functions/server/
│       ├── index.tsx               Hono server (kept for reference — not used)
│       ├── seed_data.tsx           Single source of truth for all catalog data
│       └── kv_store.tsx            KV utility (kept for reference — not used)
├── utils/supabase/
│   └── info.tsx                    Supabase connection info (not required offline)
├── vite.config.ts                  Vite + Tailwind + path alias config
├── package.json
├── pnpm-lock.yaml                  Exact dependency lockfile — do not delete
├── postcss.config.mjs
├── CHANGELOG.md                    Full per-version development history
├── ATTRIBUTIONS.md                 Open-source license attributions
└── README.md                       ← you are here
```

---

## Architecture

The application is entirely client-side after Phase 15. There is no server request at runtime.

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (React)                           │
│                                                                  │
│  App.tsx  →  RouterProvider  →  SandboxPage.tsx                  │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐  │
│   │                   Canvas Layer                            │  │
│   │  SVG (edges + group rects)  +  div overlay (nodes)       │  │
│   │  Pan/Zoom via CSS transform: translate() scale()         │  │
│   │  Infinite dot grid · Rubber-band selection               │  │
│   └──────────────────────────────────────────────────────────┘  │
│                                                                  │
│   PCNode.tsx          — Draggable nodes with typed ports         │
│   EdgeRenderer.tsx    — Cubic Bézier wires with compat colors    │
│   GroupRenderer.tsx   — BFS-derived group backgrounds            │
│   Dashboard.tsx       — Score sidebar with Recharts bars         │
│   useCanvasGestures   — All pointer / touch event routing        │
│                                                                  │
│   store.ts  (pub-sub, zero deps)                                 │
│     └── populated once on mount from localEngine.ts             │
│                                                                  │
│   localEngine.ts  ←  seed_data.tsx  (bundled at build time)      │
│     └── calculateBuildLocal()  — scoring, compat, wattage        │
│                                                                  │
│   localStorage  ←→  api.ts  (save / load / list / delete builds) │
└─────────────────────────────────────────────────────────────────┘

              ↕ CDN fetch (image URLs only, non-blocking)

Supabase Storage (public bucket — static PNGs, 43 images)
```

### Data flow on first load

1. `SandboxPage` mounts → calls `initStore()` from `api.ts`
2. `api.ts` calls `getStaticData()` from `localEngine.ts`
3. `localEngine.ts` imports `seed_data.tsx` directly (bundled)
4. Store is populated synchronously — no network required
5. `WelcomeBanner` fades in; tutorial fires if first visit (`localStorage` flag)

### Scoring engine (`localEngine.ts` → `calculateBuildLocal`)

Mirrors the original Hono `/calculate` endpoint logic 1-to-1:

- **Price**: sum of `price_usd` for all resolved components
- **Wattage**: estimated via `powerEstimationRules` per category TDP fields
- **Performance scores**: weighted spec vectors normalized against `scoringBenchmarks` tiers
- **Big Score**: composite weighted average → letter grade (S / A / B / C / D)
- **Compatibility issues**: 12 cross-component rules (socket match, wattage headroom, GPU length, etc.)

---

## Key Features

### Canvas
| Feature | Detail |
|---------|--------|
| Infinite pan | Middle-mouse drag or Space + drag |
| Zoom | Scroll wheel, clamped 0.2× – 3× |
| Fit to view | `F` key or toolbar button |
| Rubber-band select | Click-drag on empty canvas |
| Dot grid | Scales and offsets with camera |
| Mini-map | Bottom-right, click to warp |
| Undo / redo | Ctrl+Z / Ctrl+Y, snapshot-based |

### Nodes
| Feature | Detail |
|---------|--------|
| 14 categories | CPU, Mobo, GPU, RAM, Storage, PSU, Case, CPU Cooler, Case Fan, RGB, Monitor, Keyboard, Mouse, Router |
| 5 form factors | E-ATX, ATX, M-ATX, Mini ITX, Micro PC |
| Product images | Loaded from Supabase Storage CDN |
| Spec panel | Expandable, full spec grid per component |
| iGPU logic | Display port appears on CPU when no GPU connected |
| Tap-to-connect | Mobile port connection via double-tap flow |

### Edges & Compatibility
| Feature | Detail |
|---------|--------|
| Port states | idle / hover / connecting / connected / incompatible / disabled |
| Edge colors | Green = compatible · Red = incompatible |
| 12 compat rules | Socket, memory type, wattage, GPU length, cooler socket, M.2/SATA, etc. |
| BFS grouping | Connected nodes form named "Build N" groups automatically |

### Dashboard
| Feature | Detail |
|---------|--------|
| Per-build tabs | One tab per BFS-detected build |
| Price / wattage | Live, updates as you wire components |
| Performance bars | Gaming / Workstation / Daily Use with Recharts |
| Big Score | Composite score with letter grade |
| Network panel | Appears when a Router node is connected |
| Export JSON | Downloads all build data as `.json` |
| Export PDF | jsPDF report with per-build stats (see Known Issues) |

### Persistence
| Feature | Detail |
|---------|--------|
| Save build | Serializes nodes + edges to `localStorage` |
| Load build | Lists saved builds, restores full canvas state |
| Auto-save | Not implemented — save manually via toolbar |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `F` | Fit all nodes to viewport |
| `Delete` / `Backspace` | Delete selected node(s) |
| `Escape` | Deselect all / close menus |
| `Space` + drag | Pan canvas |
| `Ctrl + Z` | Undo |
| `Ctrl + Y` or `Ctrl + Shift + Z` | Redo |
| `Ctrl + A` | Select all nodes |
| `+` / `=` | Zoom in |
| `-` | Zoom out |
| Right-click canvas | Open context menu |

---

## Build & Production

### Create an optimized production build

```bash
pnpm build
```

Output lands in `dist/`. Vite tree-shakes, minifies, and splits chunks automatically.

### Preview the production build locally

```bash
pnpm preview
```

Serves `dist/` on http://localhost:4173.

### Deploying

The output is a static SPA (Single Page Application). Deploy the `dist/` folder to any static host:

**Netlify**
```bash
# drag-and-drop dist/ in the Netlify dashboard, or:
npx netlify-cli deploy --dir=dist --prod
```

**Vercel**
```bash
npx vercel --prod
```
Set the output directory to `dist` in project settings.

**GitHub Pages**
Add a `vite.config.ts` base path if not deploying to root:
```ts
export default defineConfig({
  base: '/nexus-pc/',   // replace with your repo name
})
```
Then push `dist/` to the `gh-pages` branch.

**Nginx / Apache / any web server**
Copy `dist/` to your web root. Because this is a React Router SPA, you must redirect all 404s back to `index.html`:

```nginx
# nginx.conf
location / {
  try_files $uri $uri/ /index.html;
}
```

```apache
# .htaccess (Apache)
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ /index.html [QSA,L]
```

---

## Known Issues

| Issue | Status |
|-------|--------|
| `networkInfo` missing from `handleExport`'s `useCallback` dependency array | Open — causes stale closure on export; workaround: re-open dashboard before exporting |
| PDF export (`exportPdf.ts`) untested end-to-end | Unverified — jsPDF canvas rendering may need a browser with full Canvas 2D support |
| Supabase Storage bucket public toggle unconfirmed | Images may 403 if the bucket visibility was changed; all 43 URLs are hard-coded in `PCNode.tsx` `variantImages` map |
| Tap-to-connect flow | Implemented but untested on a real mobile device |
| Mobile context menu (accordion) | Fixed but untested on a real mobile device |
| `CanvasContextMenu` flyout clipping | Fixed (Phase 18) — `overflow-visible` on desktop, `overflow-y-auto` on mobile only |

---

## Environment Variables

No `.env` file is required to run the project locally. All data is bundled.

If you want to re-enable the Supabase backend (Phases 1–14 behavior), create a `.env.local` file at the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SERVER_URL=https://your-project.supabase.co/functions/v1/server
```

Then in `api.ts`, swap the `localEngine` calls back to `fetch()` calls pointing to `VITE_SERVER_URL`.

---

## Design Tokens

All visual tokens live in `/src/styles/theme.css` as CSS custom properties. The core Nexus PC palette:

| Token | Value | Usage |
|-------|-------|-------|
| `--nx-canvas` | `#0f1317` | Canvas background |
| `--nx-panel` | `#033744` | Sidebar / panel backgrounds |
| `--nx-accent` | `#008080` | Primary teal accent |
| `--nx-accent-bright` | `#00D5BE` | Hover highlights, active states |
| `--nx-accent-cyan` | `#00D3F2` | Cyan glow on edges |
| `--nx-coral` | `#e55938` | Error / destructive |
| `--nx-border` | `#1e2939` | Default border color |
| `--nx-text` | `#ffffff` | Primary text |
| `--nx-text-secondary` | `#D1D5DC` | Body / label text |
| `--nx-text-dim` | `#6A7282` | Muted / metadata text |

---

## Component Catalog

The bundled catalog (`seed_data.tsx`) contains **~127 components** across 14 categories:

| Category | Count | Highlights |
|----------|-------|-----------|
| CPU | 16 | Intel Arrow Lake / Raptor Lake, AMD Ryzen AM4 / AM5 |
| Motherboard | 14 | LGA1700 / LGA1851 / AM4 / AM5, all form factors |
| GPU | 12 | RTX 5090 → RTX 3060, RX 7900 XTX → RX 7600 |
| RAM | 10 | DDR4-3200 → DDR5-6400 |
| Storage | 10 | NVMe PCIe 4/5, SATA SSD, HDD |
| PSU | 10 | SFX 600W → ATX 1000W, 80+ Gold/Titanium |
| PC Case | 8 | Mini-ITX → Full-Tower, including Micro PC |
| CPU Cooler | 8 | Low-profile, tower, 240/360mm AIO |
| Case Fan | 6 | 120mm / 140mm from Noctua, be quiet!, Lian Li |
| Monitor | 5 | 1080p/1440p/4K, 60Hz–280Hz |
| Keyboard | 5 | Mechanical, wireless, 65%–TKL |
| Mouse | 5 | Wired/wireless, ultralight |
| RGB | 3 | LED strips, addressable kits |
| Router | 3 | WiFi 6 / WiFi 6E |

3 pre-built templates are available: **Gaming**, **Workstation**, and **Daily Use**.

---

## Attributions

- **shadcn/ui** components used under the [MIT License](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)
- **Lucide React** icons used under the [ISC License](https://github.com/lucide-icons/lucide/blob/main/LICENSE)
- **Motion** (`motion/react`) animations by Framer under the [MIT License](https://github.com/motiondivision/motion/blob/main/LICENSE)
- **Unsplash** photos used under the [Unsplash License](https://unsplash.com/license)

See [`ATTRIBUTIONS.md`](./ATTRIBUTIONS.md) for the full list.

---

## Quick Start Summary

```bash
# 1. Install pnpm if you don't have it
npm install -g pnpm

# 2. Clone the repo
git clone <your-repo-url> nexus-pc && cd nexus-pc

# 3. Install dependencies
pnpm install

# 4. Start the dev server
pnpm dev

# 5. Open in browser
open http://localhost:5173
```

That's it. No `.env` file, no API keys, no database setup. Everything runs in the browser.

---

*Nexus PC · Phase 18+ · Last updated March 8, 2026*
