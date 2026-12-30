import { createBrowserRouter, redirect } from "react-router";
import RootLayout from "./components/RootLayout";

/**
 * Nexus PC — Route tree (React Router Data mode)
 *
 * /            → Sandbox (main editor)
 * /sandbox     → redirects to /
 * *            → 404
 */
export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    HydrateFallback: () => null,
    children: [
      {
        index: true,
        lazy: () => import("./components/SandboxPage").then((m) => ({ Component: m.SandboxPage })),
      },
      {
        path: "sandbox",
        loader: () => redirect("/"),
      },
      {
        path: "admin/images",
        lazy: () => import("./components/ImageAdmin").then((m) => ({ Component: m.default })),
      },
      {
        path: "admin/icecat",
        lazy: () => import("./components/IcecatAdmin").then((m) => ({ Component: m.default })),
      },
      {
        path: "*",
        lazy: () => import("./components/NotFound").then((m) => ({ Component: m.default })),
      },
    ],
  },
]);