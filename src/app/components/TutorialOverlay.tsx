import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";

export const TUTORIAL_STORAGE_KEY = "nexus-pc-tutorial-done";

export interface TutorialStep {
  target: string;
  title: string;
  description: string;
  mobileDescription?: string;
  position?: "top" | "bottom" | "left" | "right";
  manualAdvance?: boolean; // if true, needs Next button; otherwise auto-advances on condition
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    target: "add-pc-button",
    title: "Choose Your PC",
    description:
      "Start by picking a motherboard form factor below. This is the backbone of every build — size, expansion slots, and compatible parts all stem from here.",
    position: "top",
  },
  {
    target: "canvas-area",
    title: "Add a Component",
    description:
      "Right-click anywhere on the canvas to open the component menu. Add a part (like a CPU or GPU), then use its dropdown to select a specific model.",
    mobileDescription:
      "Long-press anywhere on the canvas to open the component menu. Add a part (like a CPU or GPU), then use its dropdown to select a specific model.",
    position: "bottom",
  },
  {
    target: "node-port",
    title: "Wire It Together",
    description:
      "Drag from one port to another to connect components. Red ports are mandatory — fill them all to complete your build. Keep going until every slot is wired.",
    position: "right",
  },
  {
    target: "add-pc-button",
    title: "Expand Your Network",
    description:
      "Right-click the canvas → Accessories → Router/WiFi to add a router node, then drag a cable from the group's network port (bottom-right of build) to the router.",
    mobileDescription:
      "Long-press the canvas → Accessories → Router/WiFi to add a router node, then drag a cable from the group's network port to the router.",
    position: "top",
  },
  {
    target: "dashboard-toggle",
    title: "Analyze Your Build",
    description:
      "Open the Dashboard to see performance scores, total power draw, and estimated cost for every build. The Internet section calculates per-build bandwidth based on your router.",
    position: "left",
    manualAdvance: true,
  },
  {
    target: "export-button",
    title: "Save Your Build",
    description:
      "When you're happy with the setup, hit Save Build to export a full summary — specs, performance scores, power consumption, and total pricing.",
    position: "left",
    manualAdvance: true,
  },
];

/** Canvas state passed from SandboxPage for auto-advance logic */
export interface TutorialCanvasState {
  nodes: Array<{ id: string; category: string; selectedComponentId?: string }>;
  edges: Array<{ id: string; sourcePortId: string; targetPortId: string }>;
  dashboardOpen: boolean;
}

interface TutorialOverlayProps {
  onComplete: () => void;
  onStepEnter?: (stepIndex: number) => void;
  canvasState: TutorialCanvasState;
}

function getTargetRect(target: string): DOMRect | null {
  const el = document.querySelector(`[data-tutorial="${target}"]`);
  if (!el) return null;
  return el.getBoundingClientRect();
}

function computeCardPosition(
  rect: DOMRect | null,
  preferred: "top" | "bottom" | "left" | "right",
  cardWidth: number,
  cardHeight: number
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  if (!rect) {
    return { top: vh / 2 - cardHeight / 2, left: vw / 2 - cardWidth / 2 };
  }

  const gap = 16;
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

    if (top >= 0 && left >= 0) {
      return { top, left };
    }
  }

  return { top: vh / 2 - cardHeight / 2, left: vw / 2 - cardWidth / 2 };
}

// Check auto-advance conditions for each step
function shouldAutoAdvance(step: number, canvas: TutorialCanvasState): boolean {
  const { nodes, edges } = canvas;

  switch (step) {
    case 0: // Choose PC → advance when motherboard node appears
      return nodes.some((n) => n.category === "motherboard");

    case 1: // Add Component → advance when a non-motherboard node has a selected component
      return nodes.some(
        (n) => n.category !== "motherboard" && n.category !== "router" && n.selectedComponentId
      );

    case 2: { // Wire Together → advance when all mandatory ports of motherboard are connected
      // Simplified: advance when there are at least 4 edges (CPU, RAM, GPU/Storage, PSU or Case connected)
      const nonRouterEdges = edges.filter(
        (e) => e.sourcePortId !== "group-network" && e.targetPortId !== "group-network"
      );
      return nonRouterEdges.length >= 4;
    }

    case 3: { // Expand Network → advance when router node exists and has a group-network edge
      const hasRouter = nodes.some((n) => n.category === "router");
      const hasRouterEdge = edges.some(
        (e) => e.sourcePortId === "group-network" || e.targetPortId === "group-network"
      );
      return hasRouter && hasRouterEdge;
    }

    default:
      return false; // steps 4-5 are manual
  }
}

export function TutorialOverlay({ onComplete, onStepEnter, canvasState }: TutorialOverlayProps) {
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);
  const prevStepRef = useRef(-1);
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const currentStep = TUTORIAL_STEPS[step];

  // Fire onStepEnter when step changes
  useEffect(() => {
    if (prevStepRef.current !== step) {
      prevStepRef.current = step;
      onStepEnter?.(step);
    }
  }, [step, onStepEnter]);

  // Auto-advance based on canvas state
  useEffect(() => {
    if (currentStep.manualAdvance) return;
    if (shouldAutoAdvance(step, canvasState)) {
      // Small delay so user sees the change before tutorial advances
      const t = setTimeout(() => {
        if (step < TUTORIAL_STEPS.length - 1) {
          setStep((s) => s + 1);
        }
      }, 600);
      return () => clearTimeout(t);
    }
  }, [step, canvasState, currentStep.manualAdvance]);

  // Skip to step 4 (dashboard) if user opens it early
  useEffect(() => {
    if (canvasState.dashboardOpen && step < 4) {
      setStep(4);
    }
  }, [canvasState.dashboardOpen, step]);

  // Update target rect
  const updateRect = useCallback(() => {
    const rect = getTargetRect(currentStep.target);
    setTargetRect(rect);

    const cw = Math.min(320, window.innerWidth - 32);
    const ch = 220;

    // If target covers most of viewport, center the card instead
    const isTargetFullScreen =
      rect &&
      rect.width > window.innerWidth * 0.8 &&
      rect.height > window.innerHeight * 0.8;

    if (isTargetFullScreen || !rect) {
      setCardPos({
        top: window.innerHeight / 2 - ch / 2,
        left: window.innerWidth / 2 - cw / 2,
      });
    } else {
      const { top, left } = computeCardPosition(
        rect,
        currentStep.position || "bottom",
        cw,
        ch
      );
      setCardPos({ top, left });
    }
  }, [currentStep]);

  useEffect(() => {
    const t = setTimeout(updateRect, 200);
    const handleResize = () => updateRect();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);
    const interval = setInterval(updateRect, 700);
    return () => {
      clearTimeout(t);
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

  // Cutout mask — skip if target covers most of viewport (e.g. canvas-area)
  const pad = 10;
  const isFullScreen =
    targetRect &&
    targetRect.width > window.innerWidth * 0.8 &&
    targetRect.height > window.innerHeight * 0.8;
  const cutout =
    targetRect && !isFullScreen
      ? {
          x: targetRect.left - pad,
          y: targetRect.top - pad,
          w: targetRect.width + pad * 2,
          h: targetRect.height + pad * 2,
          rx: 14,
        }
      : null;

  const cardWidth = Math.min(320, typeof window !== "undefined" ? window.innerWidth - 32 : 320);

  const description =
    isMobile && currentStep.mobileDescription
      ? currentStep.mobileDescription
      : currentStep.description;

  // Determine if this is a waiting step (auto-advance, condition not yet met)
  const isWaiting = !currentStep.manualAdvance && !shouldAutoAdvance(step, canvasState);

  return (
    <div className="fixed inset-0 z-[200]" style={{ pointerEvents: "none" }}>
      {/* SVG mask overlay — allows click-through on the cutout area */}
      <svg className="absolute inset-0 w-full h-full">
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
          fill="rgba(0,0,0,0.45)"
          mask="url(#tutorial-mask)"
        />
      </svg>

      {/* Highlight ring */}
      {cutout && (
        <motion.div
          className="absolute"
          style={{
            left: cutout.x - 2,
            top: cutout.y - 2,
            width: cutout.w + 4,
            height: cutout.h + 4,
            borderRadius: cutout.rx + 2,
            border: "2px solid var(--nx-accent-bright)",
            boxShadow: "0 0 24px rgba(0,213,190,0.2)",
            pointerEvents: "none",
          }}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          key={`ring-${step}`}
        />
      )}

      {/* Tooltip card */}
      <AnimatePresence mode="wait">
        {cardPos && (
          <motion.div
            key={`card-${step}`}
            className="absolute"
            style={{
              top: cardPos.top,
              left: cardPos.left,
              width: cardWidth,
              pointerEvents: "auto",
            }}
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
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
                className="text-xs leading-relaxed mb-1"
                style={{ color: "var(--nx-text-secondary)" }}
              >
                {description}
              </p>

              {/* Waiting indicator for auto-advance steps */}
              {isWaiting && (
                <div
                  className="flex items-center gap-1.5 text-[10px] mb-3 mt-2"
                  style={{ color: "var(--nx-accent)" }}
                >
                  <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--nx-accent-bright)" }} />
                  Waiting for your action…
                </div>
              )}

              {!isWaiting && <div className="mb-3" />}

              {/* Navigation */}
              <div className="flex items-center justify-between">
                {/* Dots */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrev}
                    disabled={step === 0}
                    className="disabled:opacity-20 transition-opacity text-sm px-1"
                    style={{ color: "var(--nx-text-secondary)", pointerEvents: "auto" }}
                  >
                    &lt;
                  </button>

                  <div className="flex items-center gap-1.5">
                    {TUTORIAL_STEPS.map((_, i) => (
                      <div
                        key={i}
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
                            i === step ? "0 0 8px rgba(0,213,190,0.4)" : "none",
                        }}
                      />
                    ))}
                  </div>

                  {/* Next arrow — only for manual steps */}
                  {currentStep.manualAdvance ? (
                    <button
                      onClick={handleNext}
                      className="transition-opacity text-sm px-1"
                      style={{ color: "var(--nx-text-secondary)" }}
                    >
                      &gt;
                    </button>
                  ) : (
                    <div className="w-5" />
                  )}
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