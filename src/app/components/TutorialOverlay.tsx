import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";

export const TUTORIAL_STORAGE_KEY = "nexus-pc-tutorial-done";

export interface TutorialStep {
  target: string; // data-tutorial attribute value
  title: string;
  description: string;
  position?: "top" | "bottom" | "left" | "right"; // preferred, auto-adjusted
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    target: "add-pc-button",
    title: "1. Choose Your PC",
    description:
      "Start by selecting a motherboard form factor. This is the foundation of your build \u2014 everything connects through it.",
    position: "top",
  },
  {
    target: "node-dropdown",
    title: "2. Pick Your Components",
    description:
      "Use the dropdown on each node to browse and select compatible parts. Filters automatically narrow choices based on what\u2019s connected.",
    position: "right",
  },
  {
    target: "node-port",
    title: "3. Wire It Together",
    description:
      "Drag from one port to another to create connections. Fill every mandatory port (red) to complete your build. Blue ports are optional accessories.",
    position: "right",
  },
  {
    target: "add-pc-button",
    title: "4. Expand Your Network",
    description:
      "Add a Router/WiFi node from the context menu (right-click canvas) and connect multiple builds to simulate a shared network.",
    position: "top",
  },
  {
    target: "dashboard-panel",
    title: "5. Analyze Your Build",
    description:
      "The Dashboard shows performance scores, power draw, and pricing for each build. Internet speed is calculated based on your router and how many builds share the connection.",
    position: "left",
  },
  {
    target: "export-button",
    title: "6. Export Your Build",
    description:
      "When you\u2019re satisfied, hit Export to generate a detailed summary of your entire setup \u2014 specs, scores, and pricing included.",
    position: "left",
  },
];

interface TutorialOverlayProps {
  onComplete: () => void;
}

function getTargetRect(target: string): DOMRect | null {
  const el = document.querySelector(`[data-tutorial="${target}"]`);
  if (!el) return null;
  return el.getBoundingClientRect();
}

function computeCardPosition(
  rect: DOMRect,
  preferred: "top" | "bottom" | "left" | "right",
  cardWidth: number,
  cardHeight: number
): { top: number; left: number; actualPos: "top" | "bottom" | "left" | "right" } {
  const gap = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Try preferred first, then fallback order
  const order: Array<"top" | "bottom" | "left" | "right"> = [preferred];
  if (preferred === "top") order.push("bottom", "left", "right");
  else if (preferred === "bottom") order.push("top", "left", "right");
  else if (preferred === "left") order.push("right", "top", "bottom");
  else order.push("left", "top", "bottom");

  for (const pos of order) {
    let top = 0;
    let left = 0;

    if (pos === "top") {
      top = rect.top - cardHeight - gap;
      left = rect.left + rect.width / 2 - cardWidth / 2;
    } else if (pos === "bottom") {
      top = rect.bottom + gap;
      left = rect.left + rect.width / 2 - cardWidth / 2;
    } else if (pos === "left") {
      top = rect.top + rect.height / 2 - cardHeight / 2;
      left = rect.left - cardWidth - gap;
    } else {
      top = rect.top + rect.height / 2 - cardHeight / 2;
      left = rect.right + gap;
    }

    // Clamp
    left = Math.max(12, Math.min(left, vw - cardWidth - 12));
    top = Math.max(12, Math.min(top, vh - cardHeight - 12));

    // Check if it fits reasonably
    if (top >= 0 && left >= 0 && top + cardHeight <= vh + 50 && left + cardWidth <= vw + 50) {
      return { top, left, actualPos: pos };
    }
  }

  // Final fallback: center of screen
  return {
    top: vh / 2 - cardHeight / 2,
    left: vw / 2 - cardWidth / 2,
    actualPos: preferred,
  };
}

export function TutorialOverlay({ onComplete }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const currentStep = TUTORIAL_STEPS[step];

  // Update target rect on step change & on scroll/resize
  const updateRect = useCallback(() => {
    const rect = getTargetRect(currentStep.target);
    setTargetRect(rect);

    if (rect) {
      const cw = Math.min(320, window.innerWidth - 32);
      const ch = 180;
      const { top, left } = computeCardPosition(
        rect,
        currentStep.position || "bottom",
        cw,
        ch
      );
      setCardPos({ top, left });
    } else {
      // Fallback: center
      setCardPos({
        top: window.innerHeight / 2 - 90,
        left: window.innerWidth / 2 - 160,
      });
    }
  }, [currentStep]);

  useEffect(() => {
    updateRect();
    const handleResize = () => updateRect();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);

    // Poll in case element mounts late
    const interval = setInterval(updateRect, 500);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
      clearInterval(interval);
    };
  }, [updateRect]);

  const handleNext = useCallback(() => {
    if (step < TUTORIAL_STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
      onComplete();
    }
  }, [step, onComplete]);

  const handlePrev = useCallback(() => {
    if (step > 0) setStep((s) => s - 1);
  }, [step]);

  const handleSkip = useCallback(() => {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
    onComplete();
  }, [onComplete]);

  // Cutout mask dimensions (with padding)
  const pad = 8;
  const cutout = targetRect
    ? {
        x: targetRect.left - pad,
        y: targetRect.top - pad,
        w: targetRect.width + pad * 2,
        h: targetRect.height + pad * 2,
        rx: 12,
      }
    : null;

  const cardWidth = Math.min(320, typeof window !== "undefined" ? window.innerWidth - 32 : 320);

  return (
    <div className="fixed inset-0 z-[200]">
      {/* SVG mask overlay */}
      <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: "none" }}>
        <defs>
          <mask id="tutorial-mask">
            <rect width="100%" height="100%" fill="white" />
            {cutout && (
              <rect
                x={cutout.x}
                y={cutout.y}
                width={cutout.w}
                height={cutout.h}
                rx={cutout.rx}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(0,0,0,0.55)"
          mask="url(#tutorial-mask)"
          style={{ pointerEvents: "all" }}
        />
      </svg>

      {/* Highlight ring around target */}
      {cutout && (
        <motion.div
          className="absolute pointer-events-none"
          style={{
            left: cutout.x - 2,
            top: cutout.y - 2,
            width: cutout.w + 4,
            height: cutout.h + 4,
            borderRadius: cutout.rx + 2,
            border: "2px solid var(--nx-accent-bright)",
            boxShadow: "0 0 20px rgba(0,213,190,0.25), inset 0 0 20px rgba(0,213,190,0.05)",
          }}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          key={`ring-${step}`}
        />
      )}

      {/* Tooltip card */}
      <AnimatePresence mode="wait">
        {cardPos && (
          <motion.div
            ref={cardRef}
            key={`card-${step}`}
            className="absolute pointer-events-auto"
            style={{
              top: cardPos.top,
              left: cardPos.left,
              width: cardWidth,
            }}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
          >
            <div
              className="rounded-xl p-4 sm:p-5"
              style={{
                background: "linear-gradient(180deg, #05404f, #022d38)",
                border: "1px solid var(--nx-border)",
                boxShadow:
                  "0 12px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.07)",
              }}
            >
              {/* Title */}
              <div
                className="text-sm font-bold mb-2"
                style={{ color: "var(--nx-accent-bright)" }}
              >
                {currentStep.title}
              </div>

              {/* Description */}
              <p
                className="text-xs leading-relaxed mb-4"
                style={{ color: "var(--nx-text-secondary)" }}
              >
                {currentStep.description}
              </p>

              {/* Navigation */}
              <div className="flex items-center justify-between">
                {/* Arrows + Dots */}
                <div className="flex items-center gap-2">
                  {/* Prev arrow */}
                  <button
                    onClick={handlePrev}
                    disabled={step === 0}
                    className="text-white disabled:opacity-20 transition-opacity text-sm px-1"
                    style={{ color: "var(--nx-text-secondary)" }}
                  >
                    &lt;
                  </button>

                  {/* Dots */}
                  <div className="flex items-center gap-1.5">
                    {TUTORIAL_STEPS.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setStep(i)}
                        className="rounded-full transition-all"
                        style={{
                          width: i === step ? 10 : 6,
                          height: i === step ? 10 : 6,
                          background:
                            i === step
                              ? "var(--nx-accent-bright)"
                              : i < step
                              ? "var(--nx-accent)"
                              : "var(--nx-border-subtle)",
                          boxShadow:
                            i === step
                              ? "0 0 8px rgba(0,213,190,0.4)"
                              : "none",
                        }}
                      />
                    ))}
                  </div>

                  {/* Next arrow */}
                  <button
                    onClick={handleNext}
                    className="text-white transition-opacity text-sm px-1"
                    style={{ color: "var(--nx-text-secondary)" }}
                  >
                    &gt;
                  </button>
                </div>

                {/* Skip / Finish button */}
                <button
                  onClick={step === TUTORIAL_STEPS.length - 1 ? handleNext : handleSkip}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all hover:bg-white/5"
                  style={{
                    color: "var(--nx-text)",
                    border: "1px solid var(--nx-accent)",
                  }}
                >
                  {step === TUTORIAL_STEPS.length - 1 ? "Finish" : "Skip"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
