"use client";

// Home page intro: a NexCoreMC world generates in front of you (~5s).
//
//   0.0s  glass card with the logo; its ring fills as the world builds
//   0.0s  chunk map spirals out behind it, like Minecraft's world-gen screen
//   0.9s  terrain builds block by block from the centre outwards -
//         bedrock, stone with ores, dirt, red grass like the logo planet
//   2.4s  sakura trees grow, a torii gate goes up, petals start drifting
//   3.9s  the whole world breaks into blocks and falls away -> site
//
// Plays on every full load of the home page (not on other pages, not on
// in-app navigation back to Home). Click/tap/any key skips it.
// prefers-reduced-motion gets a short fade instead. A CSS failsafe
// (.nx-intro in globals.css) hides it even if this script never runs.
import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Gamepad2, MapPin, Radio } from "lucide-react";
import { useServerStatus } from "@/lib/useServerStatus";

const BUILD_MS = 3900;
const EXIT_MS = 700;


const C = {
  bedrock: ["#141414", "#1f1f1f", "#0d0d0d"],
  stone: ["#3f3f46", "#46464e", "#37373d", "#4b4b52"],
  dirt: ["#5a3a24", "#4f321f", "#63412a"],
  grass: ["#b91c1c", "#a11818", "#c42020"],
  grassSakura: ["#f472b6", "#ec4899"],
  ore: ["#eab308", "#22d3ee", "#b91c1c"],
  trunk: ["#3b2418", "#4a2e1f"],
  leaves: ["#f472b6", "#f9a8d4", "#ec4899", "#fbcfe8"],
  torii: "#dc2626",
  toriiDark: "#1f1315",
  chunks: ["#2a0a0f", "#3b0d14", "#5c1019", "#7f1d1d", "#1c1117", "#2b1622"],
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);

export function IntroLoader() {
  const pathname = usePathname();
  // Decided once, on the first (full) page load only.
  const [visible, setVisible] = useState(pathname === "/");
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<() => void>(() => {});
  const server = useServerStatus();

  useEffect(() => {
    if (!visible) return;
    const root = document.documentElement;
    root.classList.add("nx-intro-active");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      root.classList.remove("nx-intro-active");
      setVisible(false);
    };

    if (reduce) {
      setPct(100);
      const t1 = setTimeout(() => setLeaving(true), 700);
      const t2 = setTimeout(finish, 1100);
      skipRef.current = finish;
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        root.classList.remove("nx-intro-active");
      };
    }

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const mobile = W < 640;
    const B = mobile ? 14 : 18; // terrain block size

    // ---- 1. chunk map ---------------------------------------------------
    const cs = mobile ? 12 : 16;
    const ccols = Math.ceil(W / cs) + 1;
    const crows = Math.ceil(H / cs) + 1;
    const maxD = Math.hypot(ccols / 2, crows / 2);
    const chunks: { x: number; y: number; at: number; color: string }[] = [];
    for (let y = 0; y < crows; y++) {
      for (let x = 0; x < ccols; x++) {
        const dx = x - ccols / 2;
        const dy = y - crows / 2;
        const d = Math.hypot(dx, dy) / maxD;
        const a = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
        const at = (d * 0.85 + ((a + d * 2.2) % 1) * 0.12 + Math.random() * 0.05) * 1100;
        const r = Math.random();
        const color = r < 0.025 ? "#f472b6" : d < 0.2 ? pick(C.chunks.slice(2, 4)) : pick(C.chunks);
        chunks.push({ x: x * cs, y: y * cs, at, color });
      }
    }

    // ---- 2. terrain ------------------------------------------------------
    const cols = Math.ceil(W / B) + 1;
    const groundTop = Math.round(H * (mobile ? 0.66 : 0.64));
    const maxRows = Math.ceil((H - groundTop) / B) + 4;
    const p1 = Math.random() * 10;
    const p2 = Math.random() * 10;
    const heights: number[] = [];
    for (let c = 0; c < cols; c++) {
      const n = Math.sin(c * 0.11 + p1) * 2.6 + Math.sin(c * 0.29 + p2) * 1.3 + Math.sin(c * 0.05) * 1.8;
      heights.push(Math.round(n));
    }
    const centre = cols / 2;
    type Block = { x: number; y: number; color: string; at: number };
    const blocks: Block[] = [];
    const surfaceY: number[] = [];
    for (let c = 0; c < cols; c++) {
      const sy = groundTop - heights[c] * B; // y of the top block
      surfaceY.push(sy);
      const rows = Math.ceil((H - sy) / B);
      const sweep = (Math.abs(c - centre) / centre) * 900; // centre first
      for (let r = 0; r < Math.min(rows, maxRows); r++) {
        const y = sy + r * B;
        const fromBottom = rows - 1 - r;
        let color: string;
        if (r === rows - 1) color = pick(C.bedrock);
        else if (r === 0) color = Math.random() < 0.1 ? pick(C.grassSakura) : pick(C.grass);
        else if (r <= 3) color = pick(C.dirt);
        else color = Math.random() < 0.03 ? pick(C.ore) : pick(C.stone);
        blocks.push({ x: c * B, y, color, at: 900 + sweep + fromBottom * 28 + Math.random() * 60 });
      }
    }

    // ---- 3. trees + torii -------------------------------------------------
    const deco: Block[] = [];
    const treeCols: number[] = [];
    const spacing = mobile ? 7 : 11;
    for (let c = 3; c < cols - 3; c += spacing + Math.floor(Math.random() * 5)) {
      if (Math.abs(c - centre * 1.3) < 6) continue; // keep the torii spot clear
      treeCols.push(c);
    }
    treeCols.forEach((c, i) => {
      const base = surfaceY[c];
      const trunkH = 3 + Math.floor(Math.random() * 2);
      const start = 2400 + i * 90;
      for (let k = 1; k <= trunkH; k++) deco.push({ x: c * B, y: base - k * B, color: pick(C.trunk), at: start + k * 55 });
      const topY = base - trunkH * B;
      for (let dx = -3; dx <= 3; dx++) {
        for (let dy = -3; dy <= 1; dy++) {
          const dist = Math.abs(dx) + Math.abs(dy) * 1.2;
          if (dist > 3.6 + Math.random() * 0.8) continue;
          deco.push({ x: (c + dx) * B, y: topY + dy * B - B, color: pick(C.leaves), at: start + trunkH * 55 + 80 + dist * 45 });
        }
      }
    });
    const tc = Math.round(Math.min(cols - 8, centre * 1.3));
    const tBase = Math.min(...[0, 1, 2, 3, 4, 5, 6].map((k) => surfaceY[tc + k] ?? groundTop));
    const toriiParts: [number, number, string][] = [];
    for (let k = 1; k <= 5; k++) {
      toriiParts.push([1, -k, C.torii]);
      toriiParts.push([5, -k, C.torii]);
    }
    for (let k = -1; k <= 7; k++) toriiParts.push([k, -6, C.toriiDark]);
    for (let k = 0; k <= 6; k++) toriiParts.push([k, -5 + 0, C.torii]);
    toriiParts.forEach(([dx, dy, color], i) => deco.push({ x: (tc + dx) * B, y: tBase + dy * B, color, at: 2900 + i * 22 }));

    // The logo itself lives in the glass card (DOM) - the canvas only adds
    // the red planet glow behind it.
    const logoCY = H * 0.44;

    // ---- 5. sky: stars + petals ----------------------------------------------
    const stars = Array.from({ length: mobile ? 40 : 90 }, () => ({
      x: Math.random() * W,
      y: Math.random() * groundTop * 0.8,
      s: Math.random() < 0.15 ? 3 : 2,
      tw: Math.random() * Math.PI * 2,
    }));
    const petals = Array.from({ length: mobile ? 18 : 34 }, () => ({
      x: Math.random() * W,
      y: -Math.random() * H,
      s: 3 + Math.floor(Math.random() * 2),
      vx: 0.5 + Math.random(),
      vy: 0.8 + Math.random() * 1.2,
      c: Math.random() < 0.7 ? "#f9a8d4" : "#fbcfe8",
      ph: Math.random() * 6,
    }));

    const drawBlock = (b: Block, t: number, drop: number) => {
      const k = (t - b.at) / 200;
      if (k <= 0) return;
      const e = easeOut(k);
      const y = b.y - (1 - e) * drop;
      ctx.globalAlpha = Math.min(1, k * 1.6);
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, y, B, B);
      // pixel bevel: light top-left, dark bottom-right
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(b.x, y, B, 2);
      ctx.fillRect(b.x, y, 2, B);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(b.x, y + B - 2, B, 2);
      ctx.fillRect(b.x + B - 2, y, 2, B);
    };

    function scene(t: number) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, W, H);

      // chunk map, fading back once the terrain starts
      const chunkFade = t < 900 ? 1 : Math.max(0.18, 1 - (t - 900) / 900);
      for (const c of chunks) {
        const k = (t - c.at) / 160;
        if (k <= 0) continue;
        ctx.globalAlpha = Math.min(k, 1) * chunkFade;
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, cs - 1, cs - 1);
      }

      // night sky over the map
      const skyA = Math.min(1, Math.max(0, (t - 700) / 900));
      if (skyA > 0) {
        const g = ctx.createLinearGradient(0, 0, 0, groundTop);
        g.addColorStop(0, `rgba(9,9,11,${0.85 * skyA})`);
        g.addColorStop(1, `rgba(42,10,16,${0.75 * skyA})`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        for (const s of stars) {
          ctx.globalAlpha = skyA * (0.35 + 0.45 * Math.sin(t / 300 + s.tw) ** 2);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
        }
      }

      // red planet glow behind the logo
      const glowA = Math.min(1, Math.max(0, (t - 500) / 1200));
      if (glowA > 0) {
        const r = Math.min(W, H) * 0.42;
        const g = ctx.createRadialGradient(W / 2, logoCY, 0, W / 2, logoCY, r);
        g.addColorStop(0, `rgba(255,46,46,${0.3 * glowA})`);
        g.addColorStop(1, "rgba(255,46,46,0)");
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      for (const b of blocks) drawBlock(b, t, B * 3);
      for (const b of deco) drawBlock(b, t, B * 1.5);

      if (t > 2400) {
        ctx.globalAlpha = Math.min(1, (t - 2400) / 500);
        for (const p of petals) {
          p.x += p.vx + Math.sin(t / 500 + p.ph) * 0.5;
          p.y += p.vy;
          if (p.y > H) {
            p.y = -10;
            p.x = Math.random() * W;
          }
          if (p.x > W) p.x = -10;
          ctx.fillStyle = p.c;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
          ctx.fillRect(Math.round(p.x) + p.s, Math.round(p.y) + p.s, p.s, p.s);
        }
      }
      ctx.globalAlpha = 1;
    }

    // ---- exit: shatter into falling blocks --------------------------------
    let exitAt: number | null = null;
    let snap: HTMLCanvasElement | null = null;
    let shards: { sx: number; sy: number; x: number; y: number; w: number; vx: number; vy: number; rot: number; vr: number }[] = [];
    function beginExit(now: number) {
      if (exitAt !== null) return;
      exitAt = now;
      setLeaving(true);
      setPct(100);
      // One frozen copy of the frame; each falling block draws its own
      // square of it (no per-block canvases - keeps slow phones smooth).
      snap = document.createElement("canvas");
      snap.width = canvas.width;
      snap.height = canvas.height;
      snap.getContext("2d")!.drawImage(canvas, 0, 0);
      const size = mobile ? 48 : 72;
      shards = [];
      for (let y = 0; y < H; y += size) {
        for (let x = 0; x < W; x += size) {
          const fc = (x + size / 2 - W / 2) / W;
          shards.push({ sx: x, sy: y, x, y, w: size, vx: fc * 10 + (Math.random() - 0.5) * 3, vy: -3 - Math.random() * 5, rot: 0, vr: (Math.random() - 0.5) * 0.28 });
        }
      }
    }

    const start = performance.now();
    let raf = 0;
    let lastPct = -1;
    function frame(now: number) {
      const t = now - start;
      if (exitAt === null) {
        scene(t);
        const p = Math.min(t / BUILD_MS, 1);
        const rounded = Math.round(p * 100);
        if (rounded !== lastPct) {
          lastPct = rounded;
          setPct(rounded);
        }
        if (t >= BUILD_MS) beginExit(now);
      } else {
        const e = (now - exitAt) / EXIT_MS;
        ctx.clearRect(0, 0, W, H);
        for (const s of shards) {
          s.vy += 0.6;
          s.x += s.vx;
          s.y += s.vy;
          s.rot += s.vr;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - e * 1.1);
          ctx.translate(s.x + s.w / 2, s.y + s.w / 2);
          ctx.rotate(s.rot);
          ctx.drawImage(snap!, s.sx * dpr, s.sy * dpr, s.w * dpr, s.w * dpr, -s.w / 2, -s.w / 2, s.w, s.w);
          ctx.restore();
        }
        if (e >= 1) {
          finish();
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    skipRef.current = () => beginExit(performance.now());
    const onKey = () => skipRef.current();
    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      root.classList.remove("nx-intro-active");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  const live = !server.loading && server.online;
  const label =
    pct >= 100
      ? "World ready — welcome!"
      : pct < 18
        ? "Generating chunks…"
        : pct < 36
          ? "Shaping terrain…"
          : pct < 52
            ? "Placing ores…"
            : pct < 70
              ? live
                ? `Found ${server.onlinePlayers} players online`
                : "Syncing live player data…"
              : pct < 86
                ? "Growing sakura trees…"
                : "Raising the torii gate…";

  // Progress ring around the logo.
  const R = 74;
  const circ = 2 * Math.PI * R;

  return (
    <div
      className={`nx-intro fixed inset-0 z-[200] bg-[#09090b] cursor-pointer select-none ${leaving ? "nx-intro-leaving" : ""}`}
      onClick={() => skipRef.current()}
      role="status"
      aria-live="polite"
      aria-label={`Loading NexCoreMC, ${pct}%`}
    >
      <canvas ref={canvasRef} className="absolute inset-0" aria-hidden="true" />

      <div className="nx-intro-ui absolute inset-0 flex items-center justify-center px-4 pointer-events-none [--color-white:#fff] [--color-zinc-300:#d4d4d8] [--color-zinc-400:#a1a1aa] [--color-zinc-500:#71717a]">
        <div className="nx-intro-card relative w-[min(92vw,420px)] rounded-[28px] px-6 sm:px-7 pt-6 pb-6 text-center bg-[rgba(16,8,11,0.58)] border border-white/[0.09] backdrop-blur-xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,46,46,0.06)_inset]">
          {/* top sheen */}
          <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" aria-hidden="true" />

          {/* status pill */}
          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-semibold tracking-[0.14em] border ${pct >= 100 ? "bg-emerald-500/10 border-emerald-400/25 text-emerald-300" : "bg-[#ff2e2e]/10 border-[#ff2e2e]/25 text-[#ff8a8a]"}`}>
            <span className="relative flex w-2 h-2">
              <span className={`absolute inset-0 rounded-full animate-ping opacity-70 ${pct >= 100 ? "bg-emerald-400" : "bg-[#ff2e2e]"}`} />
              <span className={`relative w-2 h-2 rounded-full ${pct >= 100 ? "bg-emerald-400" : "bg-[#ff2e2e]"}`} />
            </span>
            {pct >= 100 ? "CONNECTED" : "CONNECTING TO NEXCOREMC"}
          </div>

          {/* logo in a progress ring */}
          <div className="relative mx-auto my-5 w-[176px] h-[176px]">
            <div className="absolute inset-3 rounded-full bg-[#ff2e2e]/20 blur-2xl" aria-hidden="true" />
            <svg viewBox="0 0 176 176" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id="nx-ring" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ff2e2e" />
                  <stop offset="60%" stopColor="#ff5c8a" />
                  <stop offset="100%" stopColor="#f9a8d4" />
                </linearGradient>
              </defs>
              <circle cx="88" cy="88" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
              <circle
                cx="88"
                cy="88"
                r={R}
                fill="none"
                stroke="url(#nx-ring)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - pct / 100)}
                style={{ filter: "drop-shadow(0 0 6px rgba(255,46,92,0.8))", transition: "stroke-dashoffset 120ms linear" }}
              />
            </svg>
            {/* slow orbit of little blocks */}
            <div className="nx-orbit absolute inset-0" aria-hidden="true">
              <span className="absolute left-1/2 top-[2px] -translate-x-1/2 w-2 h-2 bg-[#f9a8d4] shadow-[0_0_8px_#f472b6]" />
              <span className="absolute left-[6px] top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#ff2e2e] shadow-[0_0_8px_#ff2e2e]" />
              <span className="absolute right-[10px] bottom-[22px] w-1.5 h-1.5 bg-white/80" />
            </div>
            <div className="absolute inset-[22px] rounded-full bg-[radial-gradient(circle_at_50%_40%,#2a0c12,#10070a_70%)] border border-white/[0.06] flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" width={112} height={92} className="nx-intro-logo w-[112px] h-auto drop-shadow-[0_6px_18px_rgba(255,46,46,0.55)]" />
            </div>
          </div>

          <div className="font-['Chakra_Petch'] text-[30px] sm:text-[34px] leading-none font-bold tracking-tight text-white">
            NexCore<span className="bg-gradient-to-r from-[#ff2e2e] to-[#ff7aa2] bg-clip-text text-transparent">MC</span>
          </div>
          <div className="mt-2 text-[13px] text-zinc-400 flex items-center justify-center gap-1.5">
            #1 Survival experience with more features
            <span className="inline-block w-2 h-2 rotate-45 bg-[#f472b6] shadow-[0_0_8px_#f472b6]" aria-hidden="true" />
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 text-[12.5px]">
            <span className="flex items-center gap-2 text-zinc-300 min-w-0">
              <Radio className="w-4 h-4 text-[#ff5c8a] shrink-0 animate-pulse" />
              <span className="truncate">{label}</span>
            </span>
            <span className="font-mono font-bold text-[#ff5c8a] tabular-nums">{pct}%</span>
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-white/[0.07] overflow-hidden">
            <div
              className="nx-intro-bar relative h-full rounded-full bg-gradient-to-r from-[#b91c1c] via-[#ff2e2e] to-[#ff7aa2]"
              style={{ width: `${Math.max(pct, 3)}%`, transition: "width 120ms linear" }}
            />
          </div>

          <div className="mt-5 pt-5 border-t border-white/[0.07] flex flex-wrap justify-center gap-1.5 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-zinc-300">
              <Gamepad2 className="w-3.5 h-3.5 text-[#ff5c8a]" /> Java & Bedrock
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-zinc-300">
              <MapPin className="w-3.5 h-3.5 text-[#ff5c8a]" /> Mumbai servers
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border transition-colors duration-500 ${
                live ? "bg-emerald-500/10 border-emerald-400/25 text-emerald-300" : "bg-white/[0.04] border-white/[0.08] text-zinc-500"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${live ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"}`} />
              {live ? `${server.onlinePlayers} online` : "Checking…"}
            </span>
          </div>
        </div>
      </div>
      <div className="nx-intro-ui absolute bottom-3 inset-x-0 text-center text-[10px] text-white/40 pointer-events-none">Click anywhere to skip</div>
    </div>
  );
}
