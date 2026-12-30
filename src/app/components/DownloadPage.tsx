/**
 * Nexus PC — Download Page
 *
 * Bundles the entire source tree into a ready-to-run zip using JSZip.
 * Every source file is imported verbatim via Vite's `?raw` loader so the
 * downloaded zip is always in sync with what is running in the browser.
 *
 * Two files that only exist inside Figma Make are generated here:
 *   - index.html          (standard Vite entry point)
 *   - src/main.tsx        (React DOM root mount)
 *
 * The package.json is rewritten so that `react` and `react-dom` are real
 * dependencies (not peerDependencies), and dev/preview scripts are added.
 */

import { useState, useCallback } from "react";
import JSZip from "jszip";
import { Download, CheckCircle2, Loader2, FileCode2, FolderOpen } from "lucide-react";

// ─── ?raw imports — root config files ───────────────────────────────────────
import viteConfigRaw       from "../../vite.config.ts?raw";
import postCssRaw          from "../../postcss.config.mjs?raw";
import packageJsonRaw      from "../../package.json?raw";
import readmeRaw           from "../../README.md?raw";
import changelogRaw        from "../../CHANGELOG.md?raw";
import attributionsRaw     from "../../ATTRIBUTIONS.md?raw";
import gitignoreRaw        from "../../.gitignore?raw";

// ─── ?raw imports — src/app ──────────────────────────────────────────────────
import appTsx              from "../App.tsx?raw";
import routesTs            from "../routes.ts?raw";

// ─── ?raw imports — src/app/components ──────────────────────────────────────
import sandboxPageTsx      from "./SandboxPage.tsx?raw";
import pcNodeTsx           from "./PCNode.tsx?raw";
import edgeRendererTsx     from "./EdgeRenderer.tsx?raw";
import groupRendererTsx    from "./GroupRenderer.tsx?raw";
import dashboardTsx        from "./Dashboard.tsx?raw";
import addPcPopupTsx       from "./AddPCPopup.tsx?raw";
import canvasContextMenuTsx from "./CanvasContextMenu.tsx?raw";
import canvasControlsTsx   from "./CanvasControls.tsx?raw";
import miniMapTsx          from "./MiniMap.tsx?raw";
import tutorialOverlayTsx  from "./TutorialOverlay.tsx?raw";
import welcomeBannerTsx    from "./WelcomeBanner.tsx?raw";
import nodeWaveBgTsx       from "./NodeWaveBackground.tsx?raw";
import notFoundTsx         from "./NotFound.tsx?raw";
import rootLayoutTsx       from "./RootLayout.tsx?raw";
import storeTs             from "./store.ts?raw";
import apiTs               from "./api.ts?raw";
import localEngineTs       from "./localEngine.ts?raw";
import exportPdfTs         from "./exportPdf.ts?raw";
import canvasTypesTs       from "./canvasTypes.ts?raw";
import canvasGesturesTs    from "./useCanvasGestures.ts?raw";
import autoLayoutTs        from "./useAutoLayout.ts?raw";
import historyTs           from "./useHistory.ts?raw";
import soundFxTs           from "./useSoundFx.ts?raw";
import imageWithFallbackTsx from "./figma/ImageWithFallback.tsx?raw";

// ─── ?raw imports — src/app/components/ui ───────────────────────────────────
import uiAccordion         from "./ui/accordion.tsx?raw";
import uiAlertDialog       from "./ui/alert-dialog.tsx?raw";
import uiAlert             from "./ui/alert.tsx?raw";
import uiAspectRatio       from "./ui/aspect-ratio.tsx?raw";
import uiAvatar            from "./ui/avatar.tsx?raw";
import uiBadge             from "./ui/badge.tsx?raw";
import uiBreadcrumb        from "./ui/breadcrumb.tsx?raw";
import uiButton            from "./ui/button.tsx?raw";
import uiCalendar          from "./ui/calendar.tsx?raw";
import uiCard              from "./ui/card.tsx?raw";
import uiCarousel          from "./ui/carousel.tsx?raw";
import uiChart             from "./ui/chart.tsx?raw";
import uiCheckbox          from "./ui/checkbox.tsx?raw";
import uiCollapsible       from "./ui/collapsible.tsx?raw";
import uiCommand           from "./ui/command.tsx?raw";
import uiContextMenu       from "./ui/context-menu.tsx?raw";
import uiDialog            from "./ui/dialog.tsx?raw";
import uiDrawer            from "./ui/drawer.tsx?raw";
import uiDropdownMenu      from "./ui/dropdown-menu.tsx?raw";
import uiForm              from "./ui/form.tsx?raw";
import uiHoverCard         from "./ui/hover-card.tsx?raw";
import uiInputOtp          from "./ui/input-otp.tsx?raw";
import uiInput             from "./ui/input.tsx?raw";
import uiLabel             from "./ui/label.tsx?raw";
import uiMenubar           from "./ui/menubar.tsx?raw";
import uiNavigationMenu    from "./ui/navigation-menu.tsx?raw";
import uiPagination        from "./ui/pagination.tsx?raw";
import uiPopover           from "./ui/popover.tsx?raw";
import uiProgress          from "./ui/progress.tsx?raw";
import uiRadioGroup        from "./ui/radio-group.tsx?raw";
import uiResizable         from "./ui/resizable.tsx?raw";
import uiScrollArea        from "./ui/scroll-area.tsx?raw";
import uiSelect            from "./ui/select.tsx?raw";
import uiSeparator         from "./ui/separator.tsx?raw";
import uiSheet             from "./ui/sheet.tsx?raw";
import uiSidebar           from "./ui/sidebar.tsx?raw";
import uiSkeleton          from "./ui/skeleton.tsx?raw";
import uiSlider            from "./ui/slider.tsx?raw";
import uiSonner            from "./ui/sonner.tsx?raw";
import uiSwitch            from "./ui/switch.tsx?raw";
import uiTable             from "./ui/table.tsx?raw";
import uiTabs              from "./ui/tabs.tsx?raw";
import uiTextarea          from "./ui/textarea.tsx?raw";
import uiToggleGroup       from "./ui/toggle-group.tsx?raw";
import uiToggle            from "./ui/toggle.tsx?raw";
import uiTooltip           from "./ui/tooltip.tsx?raw";
import uiUseMobile         from "./ui/use-mobile.ts?raw";
import uiUtils             from "./ui/utils.ts?raw";

// ─── ?raw imports — src/styles ───────────────────────────────────────────────
import stylesFonts         from "../../styles/fonts.css?raw";
import stylesIndex         from "../../styles/index.css?raw";
import stylesTailwind      from "../../styles/tailwind.css?raw";
import stylesTheme         from "../../styles/theme.css?raw";

// ─── ?raw imports — supabase/functions/server ────────────────────────────────
import seedDataTsx         from "../../../supabase/functions/server/seed_data.tsx?raw";
import serverIndexTsx      from "../../../supabase/functions/server/index.tsx?raw";
import kvStoreTsx          from "../../../supabase/functions/server/kv_store.tsx?raw";

// ─── ?raw imports — utils/supabase ───────────────────────────────────────────
import supabaseInfoTsx     from "../../../utils/supabase/info.tsx?raw";

// ─── Generated file templates ────────────────────────────────────────────────

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Nexus PC</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

const MAIN_TSX = `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App.tsx'
import './styles/index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
`;

const TSCONFIG_JSON = `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": false,
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src", "supabase", "utils"]
}
`;

const VITE_ENV_DTS = `/// <reference types="vite/client" />
`;

/** Build the standalone package.json: react/react-dom become real deps, add dev scripts, @types/* added. */
function buildPackageJson(): string {
  const pkg = JSON.parse(packageJsonRaw);

  // Rename for standalone use
  pkg.name = "nexus-pc";

  // Add all standard scripts
  pkg.scripts = {
    dev: "vite",
    build: "vite build",
    preview: "vite preview",
  };

  // Promote react + react-dom from peerDeps to real deps
  pkg.dependencies = {
    react: "18.3.1",
    "react-dom": "18.3.1",
    ...pkg.dependencies,
  };

  // Remove peerDeps (they're now real deps)
  delete pkg.peerDependencies;
  delete pkg.peerDependenciesMeta;

  // Add necessary @types packages to devDependencies
  pkg.devDependencies = {
    ...pkg.devDependencies,
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.1",
    "@types/react-dom": "^18.3.1",
  };

  // Remove pnpm workspace override (standalone project doesn't need it)
  delete pkg.pnpm;

  return JSON.stringify(pkg, null, 2);
}

// ─── File manifest ────────────────────────────────────────────────────────────

interface FileEntry {
  path: string;
  content: string;
}

function buildFileManifest(): FileEntry[] {
  return [
    // ── Root config & docs ──
    { path: "index.html",                                              content: INDEX_HTML },
    { path: "package.json",                                            content: buildPackageJson() },
    { path: "tsconfig.json",                                           content: TSCONFIG_JSON },
    { path: "vite.config.ts",                                          content: viteConfigRaw },
    { path: "postcss.config.mjs",                                      content: postCssRaw },
    { path: ".gitignore",                                              content: gitignoreRaw },
    { path: "README.md",                                               content: readmeRaw },
    { path: "CHANGELOG.md",                                            content: changelogRaw },
    { path: "ATTRIBUTIONS.md",                                         content: attributionsRaw },

    // ── src/vite-env.d.ts ──
    { path: "src/vite-env.d.ts",                                       content: VITE_ENV_DTS },

    // ── src/main.tsx ──
    { path: "src/main.tsx",                                            content: MAIN_TSX },

    // ── src/app ──
    { path: "src/app/App.tsx",                                         content: appTsx },
    { path: "src/app/routes.ts",                                       content: routesTs },

    // ── src/app/components ──
    { path: "src/app/components/SandboxPage.tsx",                      content: sandboxPageTsx },
    { path: "src/app/components/PCNode.tsx",                           content: pcNodeTsx },
    { path: "src/app/components/EdgeRenderer.tsx",                     content: edgeRendererTsx },
    { path: "src/app/components/GroupRenderer.tsx",                    content: groupRendererTsx },
    { path: "src/app/components/Dashboard.tsx",                        content: dashboardTsx },
    { path: "src/app/components/AddPCPopup.tsx",                       content: addPcPopupTsx },
    { path: "src/app/components/CanvasContextMenu.tsx",                content: canvasContextMenuTsx },
    { path: "src/app/components/CanvasControls.tsx",                   content: canvasControlsTsx },
    { path: "src/app/components/MiniMap.tsx",                          content: miniMapTsx },
    { path: "src/app/components/TutorialOverlay.tsx",                  content: tutorialOverlayTsx },
    { path: "src/app/components/WelcomeBanner.tsx",                    content: welcomeBannerTsx },
    { path: "src/app/components/NodeWaveBackground.tsx",               content: nodeWaveBgTsx },
    { path: "src/app/components/NotFound.tsx",                         content: notFoundTsx },
    { path: "src/app/components/RootLayout.tsx",                       content: rootLayoutTsx },
    { path: "src/app/components/store.ts",                             content: storeTs },
    { path: "src/app/components/api.ts",                               content: apiTs },
    { path: "src/app/components/localEngine.ts",                       content: localEngineTs },
    { path: "src/app/components/exportPdf.ts",                         content: exportPdfTs },
    { path: "src/app/components/canvasTypes.ts",                       content: canvasTypesTs },
    { path: "src/app/components/useCanvasGestures.ts",                 content: canvasGesturesTs },
    { path: "src/app/components/useAutoLayout.ts",                     content: autoLayoutTs },
    { path: "src/app/components/useHistory.ts",                        content: historyTs },
    { path: "src/app/components/useSoundFx.ts",                        content: soundFxTs },
    { path: "src/app/components/figma/ImageWithFallback.tsx",          content: imageWithFallbackTsx },

    // ── src/app/components/ui ──
    { path: "src/app/components/ui/accordion.tsx",                     content: uiAccordion },
    { path: "src/app/components/ui/alert-dialog.tsx",                  content: uiAlertDialog },
    { path: "src/app/components/ui/alert.tsx",                         content: uiAlert },
    { path: "src/app/components/ui/aspect-ratio.tsx",                  content: uiAspectRatio },
    { path: "src/app/components/ui/avatar.tsx",                        content: uiAvatar },
    { path: "src/app/components/ui/badge.tsx",                         content: uiBadge },
    { path: "src/app/components/ui/breadcrumb.tsx",                    content: uiBreadcrumb },
    { path: "src/app/components/ui/button.tsx",                        content: uiButton },
    { path: "src/app/components/ui/calendar.tsx",                      content: uiCalendar },
    { path: "src/app/components/ui/card.tsx",                          content: uiCard },
    { path: "src/app/components/ui/carousel.tsx",                      content: uiCarousel },
    { path: "src/app/components/ui/chart.tsx",                         content: uiChart },
    { path: "src/app/components/ui/checkbox.tsx",                      content: uiCheckbox },
    { path: "src/app/components/ui/collapsible.tsx",                   content: uiCollapsible },
    { path: "src/app/components/ui/command.tsx",                       content: uiCommand },
    { path: "src/app/components/ui/context-menu.tsx",                  content: uiContextMenu },
    { path: "src/app/components/ui/dialog.tsx",                        content: uiDialog },
    { path: "src/app/components/ui/drawer.tsx",                        content: uiDrawer },
    { path: "src/app/components/ui/dropdown-menu.tsx",                 content: uiDropdownMenu },
    { path: "src/app/components/ui/form.tsx",                          content: uiForm },
    { path: "src/app/components/ui/hover-card.tsx",                    content: uiHoverCard },
    { path: "src/app/components/ui/input-otp.tsx",                     content: uiInputOtp },
    { path: "src/app/components/ui/input.tsx",                         content: uiInput },
    { path: "src/app/components/ui/label.tsx",                         content: uiLabel },
    { path: "src/app/components/ui/menubar.tsx",                       content: uiMenubar },
    { path: "src/app/components/ui/navigation-menu.tsx",               content: uiNavigationMenu },
    { path: "src/app/components/ui/pagination.tsx",                    content: uiPagination },
    { path: "src/app/components/ui/popover.tsx",                       content: uiPopover },
    { path: "src/app/components/ui/progress.tsx",                      content: uiProgress },
    { path: "src/app/components/ui/radio-group.tsx",                   content: uiRadioGroup },
    { path: "src/app/components/ui/resizable.tsx",                     content: uiResizable },
    { path: "src/app/components/ui/scroll-area.tsx",                   content: uiScrollArea },
    { path: "src/app/components/ui/select.tsx",                        content: uiSelect },
    { path: "src/app/components/ui/separator.tsx",                     content: uiSeparator },
    { path: "src/app/components/ui/sheet.tsx",                         content: uiSheet },
    { path: "src/app/components/ui/sidebar.tsx",                       content: uiSidebar },
    { path: "src/app/components/ui/skeleton.tsx",                      content: uiSkeleton },
    { path: "src/app/components/ui/slider.tsx",                        content: uiSlider },
    { path: "src/app/components/ui/sonner.tsx",                        content: uiSonner },
    { path: "src/app/components/ui/switch.tsx",                        content: uiSwitch },
    { path: "src/app/components/ui/table.tsx",                         content: uiTable },
    { path: "src/app/components/ui/tabs.tsx",                          content: uiTabs },
    { path: "src/app/components/ui/textarea.tsx",                      content: uiTextarea },
    { path: "src/app/components/ui/toggle-group.tsx",                  content: uiToggleGroup },
    { path: "src/app/components/ui/toggle.tsx",                        content: uiToggle },
    { path: "src/app/components/ui/tooltip.tsx",                       content: uiTooltip },
    { path: "src/app/components/ui/use-mobile.ts",                     content: uiUseMobile },
    { path: "src/app/components/ui/utils.ts",                          content: uiUtils },

    // ── src/styles ──
    { path: "src/styles/fonts.css",                                    content: stylesFonts },
    { path: "src/styles/index.css",                                    content: stylesIndex },
    { path: "src/styles/tailwind.css",                                 content: stylesTailwind },
    { path: "src/styles/theme.css",                                    content: stylesTheme },

    // ── supabase/functions/server ──
    { path: "supabase/functions/server/seed_data.tsx",                 content: seedDataTsx },
    { path: "supabase/functions/server/index.tsx",                     content: serverIndexTsx },
    { path: "supabase/functions/server/kv_store.tsx",                  content: kvStoreTsx },

    // ── utils/supabase ──
    { path: "utils/supabase/info.tsx",                                 content: supabaseInfoTsx },
  ];
}

// ─── File tree for the UI ─────────────────────────────────────────────────────

const TREE_NODES = [
  { label: "index.html",           indent: 0, generated: true },
  { label: "package.json",         indent: 0, generated: true },
  { label: "tsconfig.json",        indent: 0, generated: true },
  { label: "vite.config.ts",       indent: 0 },
  { label: "postcss.config.mjs",   indent: 0 },
  { label: ".gitignore",           indent: 0 },
  { label: "README.md",            indent: 0 },
  { label: "CHANGELOG.md",         indent: 0 },
  { label: "ATTRIBUTIONS.md",      indent: 0 },
  { label: "src/",                 indent: 0, folder: true },
  { label: "vite-env.d.ts",        indent: 1, generated: true },
  { label: "main.tsx",             indent: 1, generated: true },
  { label: "app/",                 indent: 1, folder: true },
  { label: "App.tsx",              indent: 2 },
  { label: "routes.ts",            indent: 2 },
  { label: "components/",         indent: 2, folder: true },
  { label: "SandboxPage.tsx",      indent: 3 },
  { label: "PCNode.tsx",           indent: 3 },
  { label: "EdgeRenderer.tsx",     indent: 3 },
  { label: "GroupRenderer.tsx",    indent: 3 },
  { label: "Dashboard.tsx",        indent: 3 },
  { label: "AddPCPopup.tsx",       indent: 3 },
  { label: "CanvasContextMenu.tsx",indent: 3 },
  { label: "CanvasControls.tsx",   indent: 3 },
  { label: "MiniMap.tsx",          indent: 3 },
  { label: "TutorialOverlay.tsx",  indent: 3 },
  { label: "WelcomeBanner.tsx",    indent: 3 },
  { label: "NodeWaveBackground.tsx",indent: 3 },
  { label: "NotFound.tsx",         indent: 3 },
  { label: "RootLayout.tsx",       indent: 3 },
  { label: "store.ts",             indent: 3 },
  { label: "api.ts",               indent: 3 },
  { label: "localEngine.ts",       indent: 3 },
  { label: "exportPdf.ts",         indent: 3 },
  { label: "canvasTypes.ts",       indent: 3 },
  { label: "useCanvasGestures.ts", indent: 3 },
  { label: "useAutoLayout.ts",     indent: 3 },
  { label: "useHistory.ts",        indent: 3 },
  { label: "useSoundFx.ts",        indent: 3 },
  { label: "figma/",               indent: 3, folder: true },
  { label: "ImageWithFallback.tsx",indent: 4 },
  { label: "ui/",                  indent: 3, folder: true },
  { label: "47 shadcn/ui components…", indent: 4, note: true },
  { label: "styles/",              indent: 1, folder: true },
  { label: "fonts.css",            indent: 2 },
  { label: "index.css",            indent: 2 },
  { label: "tailwind.css",         indent: 2 },
  { label: "theme.css",            indent: 2 },
  { label: "supabase/",            indent: 0, folder: true },
  { label: "functions/server/",    indent: 1, folder: true },
  { label: "seed_data.tsx",        indent: 2 },
  { label: "index.tsx",            indent: 2 },
  { label: "kv_store.tsx",         indent: 2 },
  { label: "utils/supabase/",      indent: 0, folder: true },
  { label: "info.tsx",             indent: 1 },
];

// ─── Component ───────────────────────────────────────────────────────────────

type Status = "idle" | "building" | "done" | "error";

export default function DownloadPage() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleDownload = useCallback(async () => {
    setStatus("building");
    setErrorMsg("");

    try {
      const zip = new JSZip();
      const root = zip.folder("nexus-pc")!;
      const files = buildFileManifest();

      for (const { path, content } of files) {
        root.file(path, content);
      }

      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });

      // Trigger browser download
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nexus-pc.zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatus("done");
      setTimeout(() => setStatus("idle"), 4000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setStatus("error");
    }
  }, []);

  const fileCount = buildFileManifest().length;

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-start py-12 px-4"
      style={{ background: "var(--nx-canvas, #0f1317)", color: "var(--nx-text, #fff)" }}
    >
      {/* Header */}
      <div className="w-full max-w-3xl mb-10">
        <div
          className="text-[10px] font-mono uppercase tracking-widest mb-3"
          style={{ color: "var(--nx-accent-bright, #00D5BE)" }}
        >
          Nexus PC · Local Export
        </div>
        <h1
          className="text-3xl font-bold mb-3"
          style={{ color: "var(--nx-text, #fff)" }}
        >
          Download Project
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "var(--nx-text-secondary, #D1D5DC)" }}>
          Downloads a <strong className="text-white">self-contained zip</strong> of the entire
          Nexus PC source tree — {fileCount} files — ready to run locally with{" "}
          <code
            className="px-1.5 py-0.5 rounded text-xs font-mono"
            style={{ background: "rgba(0,128,128,0.15)", color: "var(--nx-accent-bright, #00D5BE)" }}
          >
            pnpm install &amp;&amp; pnpm dev
          </code>.
        </p>
      </div>

      {/* Two-column layout: steps + file tree */}
      <div className="w-full max-w-3xl grid md:grid-cols-2 gap-6 mb-8">

        {/* Setup Steps */}
        <div
          className="rounded-2xl p-6"
          style={{
            background: "linear-gradient(180deg, #05404f, #022d38)",
            border: "1px solid var(--nx-border, #1e2939)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider mb-4 flex items-center gap-2"
            style={{ color: "var(--nx-accent-bright, #00D5BE)" }}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Setup Steps
          </div>

          {[
            {
              n: "1",
              title: "Prerequisites",
              body: (
                <>
                  Install <Mono>Node.js ≥ 18</Mono> and <Mono>pnpm ≥ 8</Mono>:
                  <Code>npm install -g pnpm</Code>
                </>
              ),
            },
            {
              n: "2",
              title: "Extract the zip",
              body: (
                <>
                  Unzip <Mono>nexus-pc.zip</Mono> anywhere:
                  <Code>unzip nexus-pc.zip -d ~/projects</Code>
                  <Code>cd ~/projects/nexus-pc</Code>
                </>
              ),
            },
            {
              n: "3",
              title: "Install dependencies",
              body: (
                <>
                  From inside the <Mono>nexus-pc/</Mono> folder:
                  <Code>pnpm install</Code>
                  <Note>Do not use npm or yarn — the lockfile is pnpm-specific.</Note>
                </>
              ),
            },
            {
              n: "4",
              title: "Start dev server",
              body: (
                <>
                  <Code>pnpm dev</Code>
                  Open{" "}
                  <span
                    className="font-mono text-xs"
                    style={{ color: "var(--nx-accent-bright)" }}
                  >
                    http://localhost:5173
                  </span>
                </>
              ),
            },
            {
              n: "5",
              title: "Build for production",
              body: (
                <>
                  <Code>pnpm build</Code>
                  Output lands in <Mono>dist/</Mono>. Preview it:
                  <Code>pnpm preview</Code>
                </>
              ),
            },
          ].map(({ n, title, body }) => (
            <div key={n} className="flex gap-3 mb-5 last:mb-0">
              <div
                className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
                style={{
                  background: "rgba(0,128,128,0.3)",
                  border: "1px solid rgba(0,213,190,0.4)",
                  color: "var(--nx-accent-bright)",
                }}
              >
                {n}
              </div>
              <div>
                <div
                  className="text-xs font-semibold mb-1"
                  style={{ color: "var(--nx-text-secondary)" }}
                >
                  {title}
                </div>
                <div
                  className="text-xs leading-relaxed"
                  style={{ color: "var(--nx-text-dim, #6A7282)" }}
                >
                  {body}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* File Tree */}
        <div
          className="rounded-2xl p-6 flex flex-col"
          style={{
            background: "linear-gradient(180deg, #05404f, #022d38)",
            border: "1px solid var(--nx-border, #1e2939)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider mb-4 flex items-center gap-2"
            style={{ color: "var(--nx-accent-bright, #00D5BE)" }}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Included Files ({fileCount} total)
          </div>

          <div className="flex-1 overflow-y-auto" style={{ maxHeight: 420, scrollbarWidth: "thin" }}>
            <div className="font-mono text-[10px] space-y-0.5">
              {TREE_NODES.map((node, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1.5"
                  style={{ paddingLeft: node.indent * 14 }}
                >
                  {node.folder ? (
                    <>
                      <span style={{ color: "var(--nx-accent, #008080)" }}>▸</span>
                      <span style={{ color: "var(--nx-text-muted, #99A1AF)" }}>{node.label}</span>
                    </>
                  ) : node.note ? (
                    <span
                      className="italic"
                      style={{ color: "var(--nx-text-faint, #4A5565)" }}
                    >
                      {node.label}
                    </span>
                  ) : (
                    <>
                      <span style={{ color: "var(--nx-text-ghost, #364153)" }}>·</span>
                      <span style={{ color: node.generated ? "var(--nx-accent-cyan, #00D3F2)" : "var(--nx-text-secondary, #D1D5DC)" }}>
                        {node.label}
                      </span>
                      {node.generated && (
                        <span
                          className="text-[8px] px-1 rounded"
                          style={{
                            background: "rgba(0,211,242,0.1)",
                            color: "var(--nx-accent-cyan, #00D3F2)",
                            border: "1px solid rgba(0,211,242,0.2)",
                          }}
                        >
                          generated
                        </span>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-4 pt-3" style={{ borderTop: "1px solid var(--nx-border)" }}>
            <div className="flex items-center gap-1.5 text-[9px]">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: "var(--nx-accent-cyan, #00D3F2)" }}
              />
              <span style={{ color: "var(--nx-text-dim)" }}>generated for local</span>
            </div>
            <div className="flex items-center gap-1.5 text-[9px]">
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: "var(--nx-text-secondary, #D1D5DC)" }}
              />
              <span style={{ color: "var(--nx-text-dim)" }}>copied verbatim</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div
        className="w-full max-w-3xl rounded-xl px-5 py-4 mb-8 text-xs leading-relaxed"
        style={{
          background: "rgba(0,128,128,0.06)",
          border: "1px solid rgba(0,128,128,0.2)",
          color: "var(--nx-text-dim, #6A7282)",
        }}
      >
        <span className="font-semibold" style={{ color: "var(--nx-text-secondary)" }}>Notes: </span>
        No API keys or environment variables are required — all data is bundled in{" "}
        <Mono>seed_data.tsx</Mono>. Product images load from a public Supabase Storage CDN
        (hard-coded URLs in <Mono>PCNode.tsx</Mono>); they require an internet connection but the
        app is fully functional without them. Saves persist in <Mono>localStorage</Mono>.
        The <Mono>supabase/</Mono> and <Mono>utils/supabase/</Mono> folders are legacy backend
        reference only — they are not imported at runtime.
      </div>

      {/* Download Button */}
      <div className="w-full max-w-3xl">
        <button
          onClick={handleDownload}
          disabled={status === "building"}
          className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl text-sm font-semibold transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
          style={{
            background:
              status === "done"
                ? "linear-gradient(180deg, #1a9e8f, #0d7a6e)"
                : "linear-gradient(180deg, #e8644a, #c44428)",
            boxShadow:
              status === "done"
                ? "0 6px 24px rgba(0,150,130,0.4)"
                : "0 6px 24px rgba(229,89,56,0.35)",
            color: "#fff",
          }}
        >
          {status === "building" && <Loader2 className="w-5 h-5 animate-spin" />}
          {status === "done"     && <CheckCircle2 className="w-5 h-5" />}
          {status === "idle"     && <Download className="w-5 h-5" />}
          {status === "error"    && <Download className="w-5 h-5" />}

          {status === "building" && "Packing zip…"}
          {status === "done"     && "Downloaded! Open nexus-pc/ and run pnpm install"}
          {status === "idle"     && `Download nexus-pc.zip  (${fileCount} files)`}
          {status === "error"    && "Retry download"}
        </button>

        {status === "error" && (
          <p className="mt-3 text-xs text-red-400 text-center">{errorMsg}</p>
        )}
      </div>
    </div>
  );
}

// ─── Micro-components for the steps UI ───────────────────────────────────────

function Mono({ children }: { children: React.ReactNode }) {
  return (
    <code
      className="px-1 py-px rounded text-[10px] font-mono"
      style={{
        background: "rgba(255,255,255,0.06)",
        color: "var(--nx-text-secondary, #D1D5DC)",
      }}
    >
      {children}
    </code>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="mt-1.5 mb-1 px-3 py-1.5 rounded-lg font-mono text-[10px]"
      style={{
        background: "rgba(0,0,0,0.25)",
        border: "1px solid var(--nx-border, #1e2939)",
        color: "var(--nx-accent-bright, #00D5BE)",
      }}
    >
      {children}
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="mt-1 text-[10px] italic"
      style={{ color: "var(--nx-text-faint, #4A5565)" }}
    >
      ⚠ {children}
    </div>
  );
}
