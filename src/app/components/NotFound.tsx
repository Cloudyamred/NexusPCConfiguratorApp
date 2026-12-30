import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, CircuitBoard } from "lucide-react";

/**
 * 404 — Nexus PC "page not found" with a quick link back to the sandbox.
 */
export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="w-full h-screen bg-[#0a0a0f] flex flex-col items-center justify-center gap-6 text-center px-6">
      {/* Floating circuit icon */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 22 }}
      >
        <CircuitBoard className="w-14 h-14" style={{ color: "var(--nx-accent-bright, #00c3e8)" }} />
      </motion.div>

      {/* 404 heading */}
      <motion.h1
        className="text-6xl font-black text-white tracking-tight"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 250, damping: 24 }}
      >
        404
      </motion.h1>

      {/* Description */}
      <motion.p
        className="text-sm max-w-xs"
        style={{ color: "var(--nx-text-dim, #7a9ba5)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.5 }}
      >
        This page doesn't exist in the build. Let's get you back to the sandbox.
      </motion.p>

      {/* Back button */}
      <motion.button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:brightness-110 active:scale-[0.97]"
        style={{
          background: "linear-gradient(180deg, #e8644a, #c44428)",
          boxShadow:
            "0 4px 14px rgba(229,89,56,0.3), inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.2)",
        }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 250, damping: 22 }}
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Sandbox
      </motion.button>
    </div>
  );
}
