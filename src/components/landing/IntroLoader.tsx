"use client";

// First-visit loading screen ("world generation" intro).
//
// Plays once per browser session: Minecraft's chunk-loading map spirals
// out from the centre in NexCoreMC's colours, the logo assembles pixel by
// pixel, sakura petals drift past, then the whole screen breaks into
// blocks that fall away to reveal the site.
//
// - Skip any time with a click, tap or key press.
// - prefers-reduced-motion: just a short fade, no spiral/shatter.
// - Never blocks the site: an inline script in app/layout.tsx hides it
//   before paint on repeat visits, and a CSS failsafe (.nx-intro in
//   globals.css) fades it out after a few seconds even if JS never runs.
import React, { useEffect, useRef, useState } from "react";

export const INTRO_SEEN_KEY = "nx_intro_seen";

const PALETTE = ["#2a0a0f", "#3b0d14", "#5c1019", "#7f1d1d", "#b91c1c", "#ff2e2e", "#f472b6", "#fbcfe8", "#1c1117", "#2b1622"];
const STATUS = [
  "Generating world…",
  "Planting sakura trees…",
  "Raising the torii gates…",
  "Loading 135+ players…",
  "Spawning you in…",
];

const BUILD_MS = 2300; // spiral + logo
const EXIT_MS = 900; // shatter

export function IntroLoader() {
  const [visible, setVisible] = useState(true);
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState(STATUS[0]);
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      // Storage blocked - just play it.
    }
    if (seen) {
      setVisible(false);
      return;
    }

    document.documentElement.classList.add("nx-intro-active");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0;
    let H = 0;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // --- chunk spiral -------------------------------------------------
    const cell = W < 640 ? 12 : 16;
    const cols = Math.ceil(W / cell) + 2;
    const rows = Math.ceil(H / cell) + 2;
    const cx = Math.floor(cols / 2);
    const cy = Math.floor(rows / 2);
    const maxD = Math.hypot(cols / 2, rows / 2);
    type Chunk = { x: number; y: number; at: number; color: string };
    const chunks: Chunk[] = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy) / maxD; // 0 centre .. 1 corner
        const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2); // 0..1 around
        // Spiral order: distance plus a twist by angle, plus a little noise.
        const at = (d * 0.85 + ((a + d * 2.2) % 1) * 0.12 + Math.random() * 0.05) * 1500;
        // Warmer reds near the centre, dark purples/blacks further out,
        // the odd sakura-pink "cherry biome" chunk.
        const r = Math.random();
        let color: string;
        if (r < 0.03) color = PALETTE[6];
        else if (r < 0.038) color = PALETTE[7];
        else if (d < 0.18) color = PALETTE[3 + Math.floor(Math.random() * 3)];
        else if (d < 0.45) color = PALETTE[1 + Math.floor(Math.random() * 3)];
        else color = [PALETTE[0], PALETTE[8], PALETTE[9], PALETTE[1]][Math.floor(Math.random() * 4)];
        chunks.push({ x: x * cell - cell, y: y * cell - cell, at, color });
      }
    }

    // --- logo pixel reveal -------------------------------------------
    const logo = new Image();
    logo.src = "/logo.png";
    let logoReady = false;
    const logoPx = 10;
    let logoCells: { sx: number; sy: number; at: number }[] = [];
    let logoW = 0;
    let logoH = 0;
    logo.onload = () => {
      const size = Math.min(W * 0.62, H * 0.42, 340);
      logoW = size;
      logoH = size * (logo.height / logo.width);
      logoCells = [];
      for (let y = 0; y < logoH; y += logoPx) {
        for (let x = 0; x < logoW; x += logoPx) {
          const d = Math.hypot(x - logoW / 2, y - logoH / 2) / (logoW / 2);
          logoCells.push({ sx: x, sy: y, at: 350 + d * 650 + Math.random() * 450 });
        }
      }
      logoReady = true;
    };

    // --- sakura petals ------------------------------------------------
    const petals = Array.from({ length: W < 640 ? 18 : 34 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H - H,
      s: 2 + Math.floor(Math.random() * 3),
      vx: 0.4 + Math.random() * 0.9,
      vy: 0.6 + Math.random() * 1.1,
      c: Math.random() < 0.7 ? "#f9a8d4" : "#fbcfe8",
      phase: Math.random() * Math.PI * 2,
    }));

    const start = performance.now();
    let raf = 0;
    let exitAt: number | null = null;
    let shards: { x: number; y: number; w: number; vx: number; vy: number; rot: number; vr: number; img: HTMLCanvasElement }[] = [];

    function drawScene(t: number) {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, W, H);
      for (const c of chunks) {
        const k = (t - c.at) / 180;
        if (k <= 0) continue;
        ctx.globalAlpha = Math.min(k, 1);
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, cell - 1, cell - 1);
      }
      ctx.globalAlpha = 1;

      // Dim vignette so the logo sits on a dark core.
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.55);
      g.addColorStop(0, "rgba(9,9,11,0.78)");
      g.addColorStop(0.55, "rgba(9,9,11,0.35)");
      g.addColorStop(1, "rgba(9,9,11,0.75)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Planet glow behind the logo.
      const glow = ctx.createRadialGradient(W / 2, H / 2 - 30, 0, W / 2, H / 2 - 30, 260);
      glow.addColorStop(0, `rgba(255,46,46,${0.32 * Math.min(t / 900, 1)})`);
      glow.addColorStop(1, "rgba(255,46,46,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      if (logoReady) {
        const lx = W / 2 - logoW / 2;
        const ly = H / 2 - logoH / 2 - 40 + Math.sin(t / 420) * 4;
        const scaleX = logo.width / logoW;
        const scaleY = logo.height / logoH;
        for (const c of logoCells) {
          const k = (t - c.at) / 220;
          if (k <= 0) continue;
          const e = Math.min(k, 1);
          const drop = (1 - e) * 14;
          ctx.globalAlpha = e;
          ctx.drawImage(logo, c.sx * scaleX, c.sy * scaleY, logoPx * scaleX, logoPx * scaleY, lx + c.sx, ly + c.sy - drop, logoPx + 0.5, logoPx + 0.5);
        }
        ctx.globalAlpha = 1;
      }

      for (const p of petals) {
        p.x += p.vx + Math.sin(t / 500 + p.phase) * 0.4;
        p.y += p.vy;
        if (p.y > H + 10) {
          p.y = -10;
          p.x = Math.random() * W;
        }
        if (p.x > W + 10) p.x = -10;
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
        ctx.fillRect(Math.round(p.x) + p.s, Math.round(p.y) + p.s, p.s, p.s);
      }
    }

    function beginExit(now: number) {
      if (exitAt !== null) return;
      exitAt = now;
      setLeaving(true);
      setPct(100);
      // Freeze the current frame and cut it into falling blocks.
      const snap = document.createElement("canvas");
      snap.width = canvas.width;
      snap.height = canvas.height;
      snap.getContext("2d")!.drawImage(canvas, 0, 0);
      const size = W < 640 ? 48 : 72;
      shards = [];
      for (let y = 0; y < H; y += size) {
        for (let x = 0; x < W; x += size) {
          const piece = document.createElement("canvas");
          piece.width = size * dpr;
          piece.height = size * dpr;
          piece.getContext("2d")!.drawImage(snap, x * dpr, y * dpr, size * dpr, size * dpr, 0, 0, size * dpr, size * dpr);
          const fromCentre = (x + size / 2 - W / 2) / W;
          shards.push({
            x,
            y,
            w: size,
            vx: fromCentre * 9 + (Math.random() - 0.5) * 3,
            vy: -4 - Math.random() * 5 + Math.abs(fromCentre) * 2,
            rot: 0,
            vr: (Math.random() - 0.5) * 0.25,
            img: piece,
          });
        }
      }
    }

    function frame(now: number) {
      const t = now - start;
      if (exitAt === null) {
        drawScene(t);
        const p = Math.min(t / BUILD_MS, 1);
        setPct(Math.round(p * 100));
        setStatus(STATUS[Math.min(STATUS.length - 1, Math.floor(p * STATUS.length))]);
        if (t >= BUILD_MS) beginExit(now);
      } else {
        const e = (now - exitAt) / EXIT_MS;
        ctx.clearRect(0, 0, W, H);
        for (const s of shards) {
          s.vy += 0.55;
          s.x += s.vx;
          s.y += s.vy;
          s.rot += s.vr;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - e * 1.1);
          ctx.translate(s.x + s.w / 2, s.y + s.w / 2);
          ctx.rotate(s.rot);
          ctx.drawImage(s.img, -s.w / 2, -s.w / 2, s.w, s.w);
          ctx.restore();
        }
        if (e >= 1) {
          finish();
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    }

    let done = false;
    function finish() {
      if (done) return;
      done = true;
      try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
      } catch {
        // Ignore
      }
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("nx-intro-active");
      setVisible(false);
    }

    if (reduce) {
      setPct(100);
      setStatus("Welcome to NexCoreMC");
      const t = setTimeout(() => {
        setLeaving(true);
        setTimeout(finish, 400);
      }, 700);
      skipRef.current = () => {
        clearTimeout(t);
        finish();
      };
      return () => {
        clearTimeout(t);
        window.removeEventListener("resize", resize);
        document.documentElement.classList.remove("nx-intro-active");
      };
    }

    raf = requestAnimationFrame(frame);
    skipRef.current = () => beginExit(performance.now());
    const onKey = () => skipRef.current();
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("nx-intro-active");
    };
  }, []);

  if (!visible) return null;

  const segments = 20;
  const filled = Math.round((pct / 100) * segments);

  return (
    <div
      className={`nx-intro fixed inset-0 z-[200] bg-[#09090b] cursor-pointer select-none ${leaving ? "nx-intro-leaving" : ""}`}
      onClick={() => skipRef.current()}
      role="status"
      aria-live="polite"
      aria-label="Loading NexCoreMC"
    >
      <canvas ref={canvasRef} className="absolute inset-0" aria-hidden="true" />
      <div className="nx-intro-ui absolute inset-x-0 bottom-[14vh] flex flex-col items-center gap-3 px-6 text-center pointer-events-none">
        <div className="font-['Chakra_Petch'] text-white text-xl sm:text-2xl font-bold tracking-[0.35em] pl-[0.35em]">
          NEXCORE<span className="text-[#ff2e2e]">MC</span>
        </div>
        <div className="flex gap-[3px]" aria-hidden="true">
          {Array.from({ length: segments }, (_, i) => (
            <span
              key={i}
              className="w-2.5 h-3 sm:w-3 sm:h-3.5"
              style={{
                background: i < filled ? (i % 5 === 4 ? "#f472b6" : "#ff2e2e") : "rgba(255,255,255,0.08)",
                boxShadow: i < filled ? "0 0 8px rgba(255,46,46,0.6)" : "none",
              }}
            />
          ))}
        </div>
        <div className="font-mono text-[11px] sm:text-xs text-zinc-400 tracking-wide">
          {status} <span className="text-white tabular-nums">{pct}%</span>
        </div>
        <div className="text-[10px] text-zinc-600 mt-1">Click anywhere to skip</div>
      </div>
    </div>
  );
}
