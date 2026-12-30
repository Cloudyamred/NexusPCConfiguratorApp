import { useNavigate } from "react-router";

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-y-auto">
      {/* Grid background */}
      <div
        className="fixed inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,128,128,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(0,128,128,0.4) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10">
        {/* ── Section 1: Hero ─────────────────────────────── */}
        <section className="flex flex-col items-center justify-center min-h-screen px-4">
          <p className="text-sm text-gray-500 tracking-widest mb-3">welcome to</p>
          <h1 className="text-6xl md:text-8xl font-black tracking-tight mb-10"
            style={{ color: "#fff" }}
          >
            Nexus PC
          </h1>

          {/* Button row */}
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={() => navigate("/sandbox")}
              className="px-8 py-3 rounded-lg border-2 text-sm font-semibold transition-all hover:bg-teal-900/30"
              style={{ borderColor: "#008080", color: "#008080" }}
            >
              Log-in
            </button>
            <button
              onClick={() => navigate("/sandbox")}
              className="px-8 py-3 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90"
              style={{ backgroundColor: "#008080" }}
            >
              Sign-up
            </button>
          </div>

          {/* Guest link */}
          <button
            onClick={() => navigate("/sandbox")}
            className="text-sm text-gray-500 underline underline-offset-4 hover:text-gray-300 transition-colors"
          >
            Sign-in as guest
          </button>
        </section>

        {/* ── Section 2: Tutorial ─────────────────────────── */}
        <section className="px-6 md:px-16 py-20">
          <h2 className="text-2xl font-bold text-white mb-2 text-left">Tutorial</h2>
          <p className="text-sm text-gray-400 mb-8 text-left max-w-xl">
            Learn how to build your dream PC using the Nexus node-based configurator. Drag, connect, and validate components in real time.
          </p>

          {/* Horizontally scrollable tutorial cards */}
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
            {[
              "Getting Started with Nodes",
              "Adding Components",
              "Connecting Parts",
              "Checking Compatibility",
              "Exporting Your Build",
            ].map((title, i) => (
              <div
                key={i}
                className="shrink-0 w-64 rounded-lg border border-gray-800 bg-gray-900/60 overflow-hidden"
              >
                {/* Image placeholder */}
                <div className="w-full h-36 bg-gray-800 flex items-center justify-center">
                  <span className="text-xs text-gray-600">Image Placeholder</span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Section 3: About ────────────────────────────── */}
        <section className="px-6 md:px-16 py-20">
          <h2 className="text-2xl font-bold text-white mb-4">About Nexus PC</h2>
          <p className="text-sm text-gray-400 leading-relaxed max-w-3xl">
            an All in one site to build PC with big database relevant to entire world, with interactive and easy compability feature through node, and equipped with performance calculator, power estimation and price estimation (in USD)
          </p>
        </section>

        {/* Footer spacer */}
        <div className="h-20" />
      </div>
    </div>
  );
}
