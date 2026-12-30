import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import { updateStore } from "./store";
import { getStaticData } from "./localEngine";
import { Loader2 } from "lucide-react";

/**
 * RootLayout — top-level route component that:
 *  1. Loads static catalog data into the global store (no network needed)
 *  2. Renders an <Outlet /> for child routes once ready
 */
export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Load static seed data directly — no Supabase dependency
    const data = getStaticData();
    updateStore({
      components: data.components,
      templates: data.templates,
      rules: data.rules,
      nodeMap: data.nodeMap,
      seeded: true,
    });
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <div className="w-full h-screen bg-[#0a0a0f] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#008080" }} />
        <p className="text-sm text-gray-500">Loading Nexus PC...</p>
      </div>
    );
  }

  return <Outlet />;
}
