import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Loader2 } from "lucide-react";

function BootFallback() {
  return (
    <div className="w-full h-screen bg-[#0a0a0f] flex flex-col items-center justify-center gap-4">
      <Loader2 className="w-8 h-8 animate-spin" style={{ color: "#008080" }} />
      <p className="text-sm text-gray-500">Loading Nexus PC...</p>
    </div>
  );
}

export default function App() {
  return <RouterProvider router={router} fallbackElement={<BootFallback />} />;
}
