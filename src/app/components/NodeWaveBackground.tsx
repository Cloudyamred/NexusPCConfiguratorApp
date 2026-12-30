import { useEffect, useRef, memo } from "react";

/**
 * Animated SVG background: a field of floating nodes that periodically
 * "connect" in a left-to-right wave. Unconnected = teal, connected = green.
 */

interface Node {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  radius: number;
  connected: boolean;
  connectT: number; // 0-1 transition progress
}

interface Edge {
  a: number;
  b: number;
  dist: number;
}

const TEAL = { r: 0, g: 180, b: 180 };
const GREEN = { r: 0, g: 210, b: 140 };

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function colorStr(t: number, alpha: number) {
  const r = Math.round(lerp(TEAL.r, GREEN.r, t));
  const g = Math.round(lerp(TEAL.g, GREEN.g, t));
  const b = Math.round(lerp(TEAL.b, GREEN.b, t));
  return `rgba(${r},${g},${b},${alpha})`;
}

export const NodeWaveBackground = memo(function NodeWaveBackground({
  width,
  height,
}: {
  width: number;
  height: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    nodes: Node[];
    edges: Edge[];
    waveX: number;
    waveDir: number;
    time: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Initialize nodes
    const NUM_NODES = 40;
    const CONNECT_DIST = 80;
    const nodes: Node[] = [];

    for (let i = 0; i < NUM_NODES; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      nodes.push({
        x,
        y,
        baseX: x,
        baseY: y,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: 1.5 + Math.random() * 1.5,
        connected: false,
        connectT: 0,
      });
    }

    // Pre-compute potential edges
    const edges: Edge[] = [];
    for (let i = 0; i < NUM_NODES; i++) {
      for (let j = i + 1; j < NUM_NODES; j++) {
        const dx = nodes[i].baseX - nodes[j].baseX;
        const dy = nodes[i].baseY - nodes[j].baseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECT_DIST) {
          edges.push({ a: i, b: j, dist });
        }
      }
    }

    stateRef.current = {
      nodes,
      edges,
      waveX: -100,
      waveDir: 1,
      time: 0,
    };

    let raf: number;
    const WAVE_SPEED = 0.6; // pixels per frame
    const WAVE_WIDTH = 120;

    function animate() {
      const state = stateRef.current!;
      const { nodes: ns, edges: es } = state;

      ctx!.clearRect(0, 0, width, height);

      state.time += 1;

      // Advance wave
      state.waveX += WAVE_SPEED * state.waveDir;
      if (state.waveX > width + 100) {
        state.waveDir = -1;
      } else if (state.waveX < -100) {
        state.waveDir = 1;
      }

      // Update nodes
      for (const n of ns) {
        n.x += n.vx;
        n.y += n.vy;

        // Gentle boundary bounce
        const margin = 10;
        if (n.x < margin || n.x > width - margin) n.vx *= -1;
        if (n.y < margin || n.y > height - margin) n.vy *= -1;

        // Keep in bounds
        n.x = Math.max(margin, Math.min(width - margin, n.x));
        n.y = Math.max(margin, Math.min(height - margin, n.y));

        // Determine if in the wave zone
        const distFromWave = Math.abs(n.x - state.waveX);
        const inWave = distFromWave < WAVE_WIDTH;

        if (inWave) {
          // Smoothly transition to connected
          n.connectT = Math.min(1, n.connectT + 0.06);
        } else {
          n.connectT = Math.max(0, n.connectT - 0.02);
        }
        n.connected = n.connectT > 0.1;
      }

      // Draw edges
      for (const e of es) {
        const a = ns[e.a];
        const b = ns[e.b];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const currentDist = Math.sqrt(dx * dx + dy * dy);
        if (currentDist > CONNECT_DIST * 1.3) continue;

        const avgConnect = (a.connectT + b.connectT) / 2;
        const fadeByDist = Math.max(0, 1 - currentDist / (CONNECT_DIST * 1.3));
        const alpha = fadeByDist * (0.06 + avgConnect * 0.18);

        ctx!.beginPath();
        ctx!.moveTo(a.x, a.y);
        ctx!.lineTo(b.x, b.y);
        ctx!.strokeStyle = colorStr(avgConnect, alpha);
        ctx!.lineWidth = 0.6 + avgConnect * 0.4;
        ctx!.stroke();
      }

      // Draw nodes
      for (const n of ns) {
        const alpha = 0.25 + n.connectT * 0.55;
        const glow = n.connectT > 0.5;

        if (glow) {
          ctx!.beginPath();
          ctx!.arc(n.x, n.y, n.radius * 3, 0, Math.PI * 2);
          ctx!.fillStyle = colorStr(n.connectT, 0.08);
          ctx!.fill();
        }

        ctx!.beginPath();
        ctx!.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx!.fillStyle = colorStr(n.connectT, alpha);
        ctx!.fill();
      }

      raf = requestAnimationFrame(animate);
    }

    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none"
      style={{ width, height, borderRadius: "inherit" }}
    />
  );
});
