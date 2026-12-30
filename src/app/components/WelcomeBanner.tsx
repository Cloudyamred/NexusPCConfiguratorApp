import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight } from "lucide-react";

interface WelcomeBannerProps {
  onDismiss: () => void;
}

export function WelcomeBanner({ onDismiss }: WelcomeBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Small delay so the canvas renders first, then the banner animates in
    const t = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(t);
  }, []);

  const handleDismiss = useCallback(() => {
    setVisible(false);
    // Wait for exit animation before calling onDismiss
    setTimeout(onDismiss, 500);
  }, [onDismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-[100]"
            style={{ background: "rgba(0,0,0,0.4)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            onClick={handleDismiss}
          />

          {/* Card */}
          <motion.div
            className="fixed inset-0 z-[101] flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <motion.div
              className="pointer-events-auto relative rounded-2xl px-10 py-10 sm:px-16 sm:py-14 flex flex-col items-center text-center max-w-[90vw] sm:max-w-lg"
              style={{
                background: "rgba(3, 55, 68, 0.3)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
                border: "1px solid rgba(255,255,255,0.1)",
                boxShadow:
                  "0 24px 80px rgba(0,0,0,0.5), 0 0 1px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.08)",
              }}
              initial={{ scale: 0.85, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 24,
                mass: 0.9,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Subtle glow accent behind card */}
              <div
                className="absolute -inset-px rounded-2xl pointer-events-none"
                style={{
                  background:
                    "radial-gradient(ellipse at 50% 0%, rgba(0,213,190,0.08) 0%, transparent 60%)",
                }}
              />

              {/* "NEXUS PC" label */}
              <motion.div
                className="text-[10px] sm:text-xs font-bold tracking-[0.35em] uppercase mb-5 sm:mb-7"
                style={{ color: "var(--nx-panel)" }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5, ease: "easeOut" }}
              >
                NEXUS PC
              </motion.div>

              {/* Tagline — horizontal on desktop, stacked on mobile */}
              <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3 mb-8 sm:mb-10">
                <motion.span
                  className="text-3xl sm:text-4xl font-semibold text-white leading-tight"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.35,
                    type: "spring",
                    stiffness: 200,
                    damping: 20,
                  }}
                >
                  Connect
                </motion.span>

                <motion.span
                  className="text-3xl sm:text-4xl text-white leading-tight"
                  style={{
                    fontFamily: "'Jacquarda Bastarda 9', serif",
                  }}
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    delay: 0.5,
                    type: "spring",
                    stiffness: 180,
                    damping: 18,
                  }}
                >
                  Your
                </motion.span>

                <motion.span
                  className="text-3xl sm:text-4xl font-semibold text-white leading-tight"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.65,
                    type: "spring",
                    stiffness: 200,
                    damping: 20,
                  }}
                >
                  Power
                </motion.span>
              </div>

              {/* Decorative line */}
              <motion.div
                className="w-12 h-px mb-8 sm:mb-10"
                style={{ background: "linear-gradient(90deg, transparent, var(--nx-accent-bright), transparent)" }}
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: 0.75, duration: 0.6, ease: "easeOut" }}
              />

              {/* Get Started button */}
              <motion.button
                onClick={handleDismiss}
                className="flex items-center gap-2.5 px-7 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:brightness-110 active:scale-[0.97]"
                style={{
                  background: "linear-gradient(180deg, #e8644a, #c44428)",
                  boxShadow:
                    "0 6px 20px rgba(229,89,56,0.35), inset 0 1px 0 rgba(255,255,255,0.25), inset 0 -1px 0 rgba(0,0,0,0.2)",
                }}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.85,
                  type: "spring",
                  stiffness: 250,
                  damping: 22,
                }}
              >
                Get Started
                <motion.span
                  initial={{ x: 0 }}
                  animate={{ x: [0, 4, 0] }}
                  transition={{
                    delay: 1.4,
                    duration: 1.2,
                    repeat: Infinity,
                    repeatDelay: 2,
                    ease: "easeInOut",
                  }}
                >
                  <ArrowRight className="w-4 h-4" />
                </motion.span>
              </motion.button>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
