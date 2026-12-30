import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";

export const TUTORIAL_STORAGE_KEY = "nexus-pc-tutorial-done";

export interface TutorialStep {
  target: string; // data-tutorial attribute value
  title: string;
  description: string;
  position?: "top" | "bottom" | "left" | "right";
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    target: "add-pc-button",
    title: "1. Choose Your PC",
    description:
      "Tap \u201cAdd PC\u201d below to pick a motherboard form factor \u2014 this is the backbone of every build. Each form factor determines size, expansion slots, and compatible components.",
    position: "top",
  },
  {
    target: "node-dropdown",
    title: "2. Pick Your Components",
    description:
      "Once a motherboard is on the canvas, use its dropdown to browse and slot in compatible parts. The filter badge keeps choices relevant to what\u2019s already connected.",
    position: "right",
  },
  {
    target: "node-port",
    title: "3. Wire It Together",
    description:
      "Drag from one port to another to form connections. Red ports are mandatory \u2014 fill them all for a complete build. Blue ports are optional accessories like extra storage or peripherals.",
    position: "right",
  },
  {
    target: "add-pc-button",
    title: "4. Expand Your Network",
    description:
      "Right-click the canvas to add a Router/WiFi node, then connect it to your build\u2019s network port. Link multiple builds to simulate a shared home or office network.",
    position: "top",
  },
  {
    target: "dashboard-panel",
    title: "5. Analyze Your Build",
    description:
      "The Dashboard breaks down each build\u2019s performance score, total power draw, and estimated cost. The Internet section shows per-build bandwidth based on your router and connected PCs.",
    position: "left",
  },
  {
    target: "export-button",
    title: "6. Export Your Build",
    description:
      "Happy with the setup? Hit Export to generate a full summary \u2014 component list, performance scores, power consumption, and total price \u2014 all in one clean file.",
    position: "left",
  },
];

interface TutorialOverlayProps {
  onComplete: () => void;
  onStepEnter?: (stepIndex: number) => void;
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
): { top: number; left: number } {
  const gap = 16;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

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

    left = Math.max(12, Math.min(left, vw - cardWidth - 12));
    top = Math.max(12, Math.min(top, vh - cardHeight - 12));

    if (top >= 0 && left >= 0 && top + cardHeight <= vh + 50 && left + cardWidth <= vw + 50) {
      return { top, left };
    }
  }

  return {
    top: vh / 2 - cardHeight / 2,
    left: vw / 2 - cardWidth / 2,
  };
}

export function TutorialOverlay({ onComplete, onStepEnter }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const currentStep = TUTORIAL_STEPS[step];

  // Fire onStepEnter when step changes (including initial mount)
  useEffect(() => {
    onStepEnter?.(step);
  }, [step, onStepEnter]);

  // Update target rect on step change & on scroll/resize
  const updateRect = useCallback(() => {
    const rect = getTargetRect(currentStep.target);
    setTargetRect(rect);

    if (rect) {
      const cw = Math.min(320, window.innerWidth - 32);
      const ch = 200;
      const { top, left } = computeCardPosition(
        rect,
        currentStep.position || "bottom",
        cw,
        ch
      );
      setCardPos({ top, left });
    } else {
      setCardPos({
        top: window.innerHeight / 2 - 100,
        left: window.innerWidth / 2 - 160,
      });
    }
  }, [currentStep]);

  useEffect(() => {
    // Small delay to let behavioral actions (like opening dashboard) render first
    const t = setTimeout(updateRect, 150);
    const handleResize = () => updateRect();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);
    const interval = setInterval(updateRect, 600);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
      clearInterval(interval);
    };
  }, [updateRect]);

  const goToStep = useCallback((nextStep: number) => {
    setStep(nextStep);
  }, []);

  const handleNext = useCallback(() => {
    if (step < TUTORIAL_STEPS.length - 1) {
      goToStep(step + 1);
    } else {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
      onComplete();
    }
  }, [step, onComplete, goToStep]);

  const handlePrev = useCallback(() => {
    if (step > 0) goToStep(step - 1);
  }, [step, goToStep]);

  const handleSkip = useCallback(() => {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
    onComplete();
  }, [onComplete]);

  // Cutout mask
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
              {/* Step counter */}
              <div
                className="text-[10px] font-medium uppercase tracking-wider mb-1"
                style={{ color: "var(--nx-text-dim)" }}
              >
                Step {step + 1} of {TUTORIAL_STEPS.length}
              </div>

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
                  <button
                    onClick={handlePrev}
                    disabled={step === 0}
                    className="disabled:opacity-20 transition-opacity text-sm px-1"
                    style={{ color: "var(--nx-text-secondary)" }}
                  >
                    &lt;
                  </button>

                  <div className="flex items-center gap-1.5">
                    {TUTORIAL_STEPS.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => goToStep(i)}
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

                  <button
                    onClick={handleNext}
                    className="transition-opacity text-sm px-1"
                    style={{ color: "var(--nx-text-secondary)" }}
                  >
                    &gt;
                  </button>
                </div>

                {/* Skip / Finish */}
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
