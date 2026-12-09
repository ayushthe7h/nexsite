// Pixel-art scenery for the About page banners, drawn as SVG rects so it
// stays crisp at any size and weighs almost nothing: blocky hills, sakura
// trees, a torii gate, stars. Deterministic (seeded) so server and
// client render the exact same picture.
import React from "react";

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const PX = 8; // one "block" in SVG units

// Blocky terrain silhouette along the bottom edge.
export function PixelHills({ width = 1440, height = 220, seed = 7, layers = 3 }: { width?: number; height?: number; seed?: number; layers?: number }) {
  const r = rng(seed);
  const cols = Math.ceil(width / PX);
  const fills = ["#1a0b10", "#12080b", "#0b0608"];
  const out: React.ReactNode[] = [];
  for (let l = 0; l < layers; l++) {
    let h = 6 + Math.floor(r() * 6) + l * 3;
    for (let c = 0; c < cols; c++) {
      if (r() < 0.35) h += r() < 0.5 ? -1 : 1;
      h = Math.max(3 + l * 2, Math.min(16 + l * 2, h));
      out.push(<rect key={`${l}-${c}`} x={c * PX} y={height - h * PX + l * 10} width={PX} height={h * PX} fill={fills[l]} />);
      // Grass/dirt cap on the front layer in deep red, like the logo planet.
      if (l === layers - 1) out.push(<rect key={`cap-${c}`} x={c * PX} y={height - h * PX + l * 10} width={PX} height={PX} fill={c % 7 === 0 ? "#5c1019" : "#3b0d14"} />);
    }
  }
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 w-full h-full" aria-hidden="true" shapeRendering="crispEdges">
      {out}
    </svg>
  );
}

// A small blossom tree: trunk + pink leaf blob.
export function SakuraTree({ x, y, scale = 1, seed = 3 }: { x: number; y: number; scale?: number; seed?: number }) {
  const r = rng(seed);
  const leaves: React.ReactNode[] = [];
  const pinks = ["#f472b6", "#f9a8d4", "#ec4899", "#fbcfe8"];
  for (let i = -4; i <= 4; i++) {
    for (let j = -3; j <= 2; j++) {
      if (Math.abs(i) + Math.abs(j) * 1.3 > 5.2 + r() * 1.2) continue;
      leaves.push(<rect key={`${i}-${j}`} x={i * PX} y={j * PX - 5 * PX} width={PX} height={PX} fill={pinks[Math.floor(r() * pinks.length)]} />);
    }
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} shapeRendering="crispEdges">
      <rect x={0} y={-3 * PX} width={PX} height={3 * PX} fill="#3b2418" />
      <rect x={PX} y={-4 * PX} width={PX} height={PX} fill="#3b2418" />
      {leaves}
    </g>
  );
}

// Pixel torii gate, as on the logo.
export function Torii({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const red = "#dc2626";
  const dark = "#7f1d1d";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} shapeRendering="crispEdges" aria-hidden="true">
      <rect x={-2 * PX} y={-14 * PX} width={18 * PX} height={PX} fill="#1f1315" />
      <rect x={-1 * PX} y={-13 * PX} width={16 * PX} height={PX} fill={red} />
      <rect x={0} y={-11 * PX} width={14 * PX} height={PX} fill={red} />
      <rect x={6 * PX} y={-12 * PX} width={2 * PX} height={PX} fill={dark} />
      <rect x={2 * PX} y={-12 * PX} width={PX} height={12 * PX} fill={red} />
      <rect x={11 * PX} y={-12 * PX} width={PX} height={12 * PX} fill={red} />
      <rect x={2 * PX} y={-PX} width={PX} height={PX} fill="#1f1315" />
      <rect x={11 * PX} y={-PX} width={PX} height={PX} fill="#1f1315" />
    </g>
  );
}

export function PixelStars({ width = 1440, height = 400, seed = 11, count = 70 }: { width?: number; height?: number; seed?: number; count?: number }) {
  const r = rng(seed);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true" shapeRendering="crispEdges">
      {Array.from({ length: count }, (_, i) => {
        const s = r() < 0.15 ? 4 : 2;
        return <rect key={i} className={i % 5 === 0 ? "nx-twinkle" : undefined} style={{ animationDelay: `${(i % 7) * 0.4}s` }} x={Math.floor(r() * width)} y={Math.floor(r() * height * 0.7)} width={s} height={s} fill={r() < 0.2 ? "#fbcfe8" : "#ffffff"} opacity={0.25 + r() * 0.5} />;
      })}
    </svg>
  );
}

// Drifting pixel petals (pure CSS animation; see .nx-petal in globals.css).
export function Petals({ count = 14, seed = 5 }: { count?: number; seed?: number }) {
  const r = rng(seed);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="nx-petal absolute block"
          style={{
            left: `${Math.floor(r() * 100)}%`,
            top: `-${4 + Math.floor(r() * 20)}%`,
            width: 4 + Math.floor(r() * 3) * 2,
            height: 4 + Math.floor(r() * 3) * 2,
            background: r() < 0.6 ? "#f9a8d4" : "#f472b6",
            animationDuration: `${9 + r() * 9}s`,
            animationDelay: `-${r() * 12}s`,
            opacity: 0.55 + r() * 0.4,
          }}
        />
      ))}
    </div>
  );
}
