import { createBrowserRouter, redirect } from "react-router";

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
    lazy: () => import("./components/RootLayout").then((m) => ({ Component: m.default })),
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
        path: "*",
        lazy: () => import("./components/NotFound").then((m) => ({ Component: m.default })),
      },
    ],
  },
]);
