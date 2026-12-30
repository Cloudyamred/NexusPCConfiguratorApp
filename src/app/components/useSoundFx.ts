// ─────────────────────────────────────────────────────────────
// Nexus PC — Web Audio API sound effects hook (no audio files)
// ─────────────────────────────────────────────────────────────
// Synthesizes short UI sounds for card drops, zoom, and
// node connections using oscillators and gain envelopes.
// ─────────────────────────────────────────────────────────────

import { useCallback, useRef } from "react";

let _audioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext {
  if (!_audioCtx) _audioCtx = new AudioContext();
  // Resume if suspended (browsers require user gesture)
  if (_audioCtx.state === "suspended") _audioCtx.resume();
  return _audioCtx;
}

// ── Card drop: soft low-pitched thud/pop ──
function playDrop() {
  const ctx = getAudioCtx();
  const t = ctx.currentTime;

  // Sub-bass thud
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(120, t);
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.18, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.15);

  // Click layer
  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(800, t);
  osc2.frequency.exponentialRampToValueAtTime(300, t + 0.04);

  const gain2 = ctx.createGain();
  gain2.gain.setValueAtTime(0.08, t);
  gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

  osc2.connect(gain2).connect(ctx.destination);
  osc2.start(t);
  osc2.stop(t + 0.06);
}

// ── Zoom: subtle tick/blip ──
function playZoom(direction: "in" | "out") {
  const ctx = getAudioCtx();
  const t = ctx.currentTime;

  const baseFreq = direction === "in" ? 600 : 400;
  const endFreq = direction === "in" ? 900 : 250;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(baseFreq, t);
  osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.06);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.06, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.08);
}

// ── Node connection: satisfying snap/click with harmonic ──
function playConnect() {
  const ctx = getAudioCtx();
  const t = ctx.currentTime;

  // Primary tone (rising)
  const osc1 = ctx.createOscillator();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(440, t);
  osc1.frequency.exponentialRampToValueAtTime(880, t + 0.08);

  const g1 = ctx.createGain();
  g1.gain.setValueAtTime(0.12, t);
  g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

  osc1.connect(g1).connect(ctx.destination);
  osc1.start(t);
  osc1.stop(t + 0.15);

  // Harmonic shimmer
  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(660, t + 0.02);
  osc2.frequency.exponentialRampToValueAtTime(1320, t + 0.1);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.06, t + 0.02);
  g2.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

  osc2.connect(g2).connect(ctx.destination);
  osc2.start(t + 0.02);
  osc2.stop(t + 0.18);

  // Snap click (noise-like burst)
  const osc3 = ctx.createOscillator();
  osc3.type = "square";
  osc3.frequency.setValueAtTime(2000, t);
  osc3.frequency.exponentialRampToValueAtTime(500, t + 0.02);

  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.04, t);
  g3.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

  osc3.connect(g3).connect(ctx.destination);
  osc3.start(t);
  osc3.stop(t + 0.03);
}

export function useSoundFx() {
  // Debounce zoom sound to avoid rapid-fire during scroll
  const lastZoomSoundRef = useRef(0);

  const sfxDrop = useCallback(() => {
    try { playDrop(); } catch { /* silent fail */ }
  }, []);

  const sfxZoom = useCallback((direction: "in" | "out") => {
    const now = Date.now();
    if (now - lastZoomSoundRef.current < 80) return; // throttle
    lastZoomSoundRef.current = now;
    try { playZoom(direction); } catch { /* silent fail */ }
  }, []);

  const sfxConnect = useCallback(() => {
    try { playConnect(); } catch { /* silent fail */ }
  }, []);

  return { sfxDrop, sfxZoom, sfxConnect };
}
