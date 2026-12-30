// TutorialOverlay — New halo-only tutorial system
// No overlay, no floating cards — just shimmer halos on target elements
// + a minimal skip bar in the bottom-left corner

export const TUTORIAL_STORAGE_KEY = "nexus-pc-tutorial-done";
export const TUTORIAL_TOTAL_STEPS = 6;

export const HALO_CSS = `
/* ── Nexus Halo Shimmer — card/button elements ── */
@keyframes nexusHalo {
  0%, 100% {
    box-shadow:
      0 0 0 2px rgba(0, 195, 232, 0.92),
      0 0 14px 5px rgba(0, 195, 232, 0.42),
      0 0 30px 12px rgba(0, 195, 232, 0.12);
  }
  50% {
    box-shadow:
      0 0 0 2px rgba(255, 115, 35, 0.92),
      0 0 18px 7px rgba(255, 115, 35, 0.42),
      0 0 34px 14px rgba(255, 115, 35, 0.12);
  }
}
/* ── Nexus Halo Shimmer — port handle circles ── */
@keyframes nexusHaloPort {
  0%, 100% {
    border-color: rgba(0, 195, 232, 1) !important;
    box-shadow:
      0 0 0 3px rgba(0, 195, 232, 0.45),
      0 0 10px 4px rgba(0, 195, 232, 0.55) !important;
  }
  50% {
    border-color: rgba(255, 115, 35, 1) !important;
    box-shadow:
      0 0 0 3px rgba(255, 115, 35, 0.45),
      0 0 12px 5px rgba(255, 115, 35, 0.55) !important;
  }
}
/* ── Nexus Halo Shimmer — outline variant (inside overflow containers) ── */
@keyframes nexusHaloOutline {
  0%, 100% {
    outline: 2px solid rgba(0, 195, 232, 0.95);
    outline-offset: 3px;
  }
  50% {
    outline: 2px solid rgba(255, 115, 35, 0.95);
    outline-offset: 3px;
  }
}

.nexus-halo {
  animation: nexusHalo 2.4s ease-in-out infinite;
}
.nexus-halo-port {
  animation: nexusHaloPort 2.4s ease-in-out infinite !important;
  background: #022d38 !important;
}
.nexus-halo-outline {
  animation: nexusHaloOutline 2.4s ease-in-out infinite;
}
`;

export const STEP_LABELS: Record<number, string> = {
  0: "Add your first PC",
  1: "Select a motherboard model",
  2: "Connect the components",
  3: "Add a router for internet",
  4: "Build complete — open Dashboard",
  5: "Save your build",
};

interface TutorialOverlayProps {
  step: number;
  onSkip: () => void;
}

export function TutorialOverlay({ step, onSkip }: TutorialOverlayProps) {
  return (
    <>
      {/* Inject global halo keyframes once */}
      <style>{HALO_CSS}</style>

      {/* Minimal fixed pill — top-center for better mobile visibility */}
      <div
        className="fixed z-[300] select-none pointer-events-none left-1/2 -translate-x-1/2"
        style={{ top: "1rem" }}
      >
        <div
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-full pointer-events-auto"
          style={{
            background: "rgba(2, 36, 46, 0.82)",
            border: "1px solid rgba(0, 195, 232, 0.22)",
            backdropFilter: "blur(14px)",
            boxShadow: "0 4px 18px rgba(0,0,0,0.45)",
          }}
        >
          {/* Step progress dots */}
          <div className="flex items-center gap-1">
            {Array.from({ length: TUTORIAL_TOTAL_STEPS }).map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-400"
                style={{
                  width: i === step ? 8 : 5,
                  height: i === step ? 8 : 5,
                  background:
                    i < step
                      ? "rgba(0, 195, 232, 0.4)"
                      : i === step
                      ? "rgba(0, 195, 232, 1)"
                      : "rgba(255,255,255,0.15)",
                  boxShadow: i === step ? "0 0 6px rgba(0, 195, 232, 0.7)" : "none",
                }}
              />
            ))}
          </div>

          {/* Step label */}
          <span
            className="text-[10px] font-medium leading-none"
            style={{ color: "rgba(0, 195, 232, 0.88)" }}
          >
            {STEP_LABELS[step] ?? ""}
          </span>

          {/* Divider */}
          <div
            className="w-px h-3 rounded-full"
            style={{ background: "rgba(255,255,255,0.12)" }}
          />

          {/* Skip */}
          <button
            onClick={onSkip}
            className="text-[9px] font-medium transition-colors hover:opacity-70"
            style={{ color: "rgba(255,255,255,0.35)" }}
          >
            Skip
          </button>
        </div>
      </div>
    </>
  );
}