import { useEffect, useState } from "react";
import { RouterProvider, createBrowserRouter } from "react-router";
import { LandingPage } from "./components/LandingPage";
import { SandboxPage } from "./components/SandboxPage";
import { seedDatabase, fetchAllData } from "./components/api";
import { updateStore } from "./components/store";
import { Loader2 } from "lucide-react";

// Initialize data on app load
function AppLoader({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      try {
        // Seed database
        await seedDatabase();

        // Fetch all data
        const res = await fetchAllData();
        if (res.status === "ok" && res.data) {
          updateStore({
            components: Array.isArray(res.data.catalog_components) ? res.data.catalog_components : [],
            templates: Array.isArray(res.data.templates) ? res.data.templates : [],
            rules: Array.isArray(res.data.logic_compatibility_rules) ? res.data.logic_compatibility_rules : [],
            nodeMap: res.data.node_connection_map ?? {},
            seeded: true,
          });
        }
        setReady(true);
      } catch (e: any) {
        console.log("Init error:", e);
        setError(e.message);
        // Still allow app to load
        setReady(true);
      }
    }
    init();
  }, []);

  if (!ready) {
    return (
      <div className="w-full h-screen bg-[#0a0a0f] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#008080" }} />
        <p className="text-sm text-gray-500">Loading Nexus PC database...</p>
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>
    );
  }

  return <>{children}</>;
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/sandbox",
    element: <SandboxPage />,
  },
]);

export default function App() {
  return (
    <AppLoader>
      <RouterProvider router={router} />
    </AppLoader>
  );
}