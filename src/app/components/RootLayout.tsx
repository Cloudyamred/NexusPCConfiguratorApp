import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { seedDatabase, fetchAllData } from "./api";
import { updateStore } from "./store";
import { Loader2 } from "lucide-react";

/**
 * RootLayout — top-level route component that:
 *  1. Seeds the Supabase KV database on first load
 *  2. Fetches catalog data into the global store
 *  3. Renders an <Outlet /> for child routes once ready
 */
export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        await seedDatabase();

        const res = await fetchAllData();
        if (!cancelled && res.status === "ok" && res.data) {
          updateStore({
            components: Array.isArray(res.data.catalog_components) ? res.data.catalog_components : [],
            templates: Array.isArray(res.data.templates) ? res.data.templates : [],
            rules: Array.isArray(res.data.logic_compatibility_rules) ? res.data.logic_compatibility_rules : [],
            nodeMap: res.data.node_connection_map ?? {},
            seeded: true,
          });
        }
        if (!cancelled) setReady(true);
      } catch (e: any) {
        console.log("Init error:", e);
        if (!cancelled) {
          setError(e.message);
          setReady(true); // Still allow app to load
        }
      }
    }

    init();
    return () => { cancelled = true; };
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

  return <Outlet />;
}
