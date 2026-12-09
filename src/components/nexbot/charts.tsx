"use client";

// Lightweight animated SVG charts for the NexBot overview - no chart
// library needed. Lines draw in, bars grow, and every chart shows exact
// values on hover/tap.
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { CommandStat, JoinPoint } from "./types";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

const fmt = new Intl.NumberFormat("en-IN");

export function EmptyChart({ label = "No data yet" }: { label?: string }) {
  return <div className="h-48 flex items-center justify-center text-sm text-zinc-600">{label}</div>;
}

// ---------------------------------------------------------------------------
// Horizontal bars - command usage
// ---------------------------------------------------------------------------

export function CommandBars({ data }: { data: CommandStat[] }) {
  const reduce = useReducedMotion();
  if (!data.length) return <EmptyChart label="No commands used yet" />;
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.command} className="grid grid-cols-[88px_1fr] sm:grid-cols-[110px_1fr] items-center gap-3">
          <span className="font-mono text-[13px] text-zinc-300 truncate" title={`/${d.command}`}>
            /{d.command}
          </span>
          <div className="min-w-0">
            <div className="h-7 rounded-lg bg-white/[0.04] overflow-hidden relative">
              <motion.div
                initial={{ width: reduce ? `${(d.count / max) * 100}%` : 0 }}
                animate={{ width: `${Math.max((d.count / max) * 100, 2)}%` }}
                transition={{ duration: 0.9, delay: reduce ? 0 : 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-lg"
                style={{
                  background: "linear-gradient(90deg, rgba(88,101,242,0.85), #00D2FF)",
                  boxShadow: "0 0 18px rgba(0,210,255,0.25)",
                }}
              />
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">
              <span className="text-zinc-300 font-medium">{fmt.format(d.count)}</span> uses ·{" "}
              <span className="text-zinc-300 font-medium">{fmt.format(d.uniqueUsers)}</span> {d.uniqueUsers === 1 ? "person" : "people"}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Line chart - players online / Discord members over time
// ---------------------------------------------------------------------------

export function LineChart({
  points,
  color = "#00D2FF",
  reference,
  referenceLabel,
  unit,
  zeroBased = true,
}: {
  points: { t: string; v: number }[];
  color?: string;
  reference?: number;
  referenceLabel?: string;
  unit: string;
  zeroBased?: boolean;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const gradId = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const height = 220;
  const pad = { top: 14, right: 12, bottom: 26, left: 40 };

  const geo = useMemo(() => {
    if (points.length === 0 || width === 0) return null;
    const values = points.map((p) => p.v);
    // Only fold the reference (e.g. "max 100 players") into the scale when
    // the data actually gets close to it - otherwise 12 players on a 0-200
    // axis is just a flat line along the bottom.
    const dataMax = Math.max(...values);
    const showRef = reference !== undefined && reference > 0 && dataMax >= reference * 0.6;
    const rawMax = Math.max(dataMax, showRef ? reference! : 0);
    const rawMin = Math.min(...values);
    const yMin = zeroBased ? 0 : Math.max(0, Math.floor(rawMin - (rawMax - rawMin) * 0.15 - 1));
    const yMax = zeroBased ? niceMax(rawMax * 1.1) : Math.ceil(rawMax + (rawMax - yMin) * 0.15 + 1);
    const times = points.map((p) => new Date(p.t).getTime());
    const t0 = Math.min(...times);
    const t1 = Math.max(...times);
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const x = (t: number) => pad.left + (t1 === t0 ? innerW / 2 : ((t - t0) / (t1 - t0)) * innerW);
    const y = (v: number) => pad.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;
    const xy = points.map((p, i) => [x(times[i]), y(p.v)] as const);
    const line = xy.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
    const area = `${line} L${xy[xy.length - 1][0].toFixed(1)},${pad.top + innerH} L${xy[0][0].toFixed(1)},${pad.top + innerH} Z`;
    const ticks = [0, 0.5, 1].map((f) => Math.round(yMin + (yMax - yMin) * f));
    const xLabels = [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((v, i, a) => a.indexOf(v) === i);
    return { xy, line, area, ticks, y, xLabels, innerW, innerH, t0, t1, showRef };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, width, reference, zeroBased]);

  if (points.length === 0) return <EmptyChart />;

  const spanDays = geo ? (geo.t1 - geo.t0) / 86_400_000 : 0;
  const label = (iso: string) => {
    const d = new Date(iso);
    return spanDays <= 1.5
      ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  };

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!geo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    let best = 0;
    let bestD = Infinity;
    geo.xy.forEach(([px], i) => {
      const d = Math.abs(px - mx);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    setHover(best);
  }

  const hp = hover !== null && geo ? geo.xy[hover] : null;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {geo && (
        <svg width={width} height={height} onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="touch-pan-y">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.28} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          {geo.ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={geo.y(t)} y2={geo.y(t)} stroke="rgba(255,255,255,0.06)" />
              <text x={pad.left - 8} y={geo.y(t) + 4} textAnchor="end" fontSize={10.5} fill="#71717a" fontFamily="var(--font-mono)">
                {fmt.format(t)}
              </text>
            </g>
          ))}
          {geo.showRef && reference !== undefined && (
            <g>
              <line x1={pad.left} x2={width - pad.right} y1={geo.y(reference)} y2={geo.y(reference)} stroke="rgba(255,255,255,0.22)" strokeDasharray="4 5" />
              <text x={width - pad.right} y={geo.y(reference) - 5} textAnchor="end" fontSize={10} fill="#a1a1aa">
                {referenceLabel ?? `max ${reference}`}
              </text>
            </g>
          )}
          <motion.path
            d={geo.area}
            fill={`url(#${gradId})`}
            initial={{ opacity: reduce ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: reduce ? 0 : 0.6 }}
          />
          <motion.path
            d={geo.line}
            fill="none"
            stroke={color}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          />
          {geo.xLabels.map((i) => (
            <text
              key={i}
              x={geo.xy[i][0]}
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
              fontSize={10.5}
              fill="#71717a"
            >
              {label(points[i].t)}
            </text>
          ))}
          {hp && (
            <g>
              <line x1={hp[0]} x2={hp[0]} y1={pad.top} y2={pad.top + geo.innerH} stroke="rgba(255,255,255,0.15)" />
              <circle cx={hp[0]} cy={hp[1]} r={5} fill="#1E1F22" stroke={color} strokeWidth={2.5} />
            </g>
          )}
        </svg>
      )}
      {hp && hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full px-2.5 py-1.5 rounded-lg bg-[#111214] border border-white/10 text-xs whitespace-nowrap shadow-xl"
          style={{ left: Math.min(Math.max(hp[0], 60), width - 60), top: hp[1] - 10 }}
        >
          <div className="text-white font-semibold">
            {fmt.format(points[hover].v)} {unit}
          </div>
          <div className="text-zinc-500">{new Date(points[hover].t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Grouped bars - joins vs leaves per day
// ---------------------------------------------------------------------------

export function JoinLeaveBars({ data }: { data: JoinPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const height = 220;
  const pad = { top: 12, right: 8, bottom: 26, left: 34 };

  if (!data.length) return <EmptyChart />;

  const max = niceMax(Math.max(...data.map((d) => Math.max(d.joins, d.leaves)), 1));
  const innerW = Math.max(width - pad.left - pad.right, 0);
  const innerH = height - pad.top - pad.bottom;
  const group = innerW / data.length;
  const barW = Math.max(Math.min(group * 0.32, 18), 2);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const every = Math.ceil(data.length / Math.max(Math.floor(innerW / 56), 1));
  const dayLabel = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  return (
    <div>
      <div className="flex items-center gap-4 mb-3 text-xs text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#00FFAA]" /> Joins
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#FF4444]" /> Leaves
        </span>
      </div>
      <div ref={ref} className="relative w-full" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} onPointerLeave={() => setHover(null)}>
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <line x1={pad.left} x2={width - pad.right} y1={y(max * f)} y2={y(max * f)} stroke="rgba(255,255,255,0.06)" />
                <text x={pad.left - 8} y={y(max * f) + 4} textAnchor="end" fontSize={10.5} fill="#71717a" fontFamily="var(--font-mono)">
                  {Math.round(max * f)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = pad.left + group * i + group / 2;
              return (
                <g key={d.date} onPointerEnter={() => setHover(i)}>
                  <rect x={pad.left + group * i} y={pad.top} width={group} height={innerH} fill={hover === i ? "rgba(255,255,255,0.04)" : "transparent"} />
                  {(
                    [
                      [d.joins, "#00FFAA", cx - barW - 1],
                      [d.leaves, "#FF4444", cx + 1],
                    ] as const
                  ).map(([v, c, bx], j) => (
                    <motion.rect
                      key={j}
                      x={bx}
                      width={barW}
                      rx={Math.min(3, barW / 2)}
                      fill={c}
                      fillOpacity={0.85}
                      initial={{ y: pad.top + innerH, height: 0 }}
                      animate={{ y: y(v), height: pad.top + innerH - y(v) }}
                      transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.03 * i + j * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    />
                  ))}
                  {i % every === 0 && (
                    <text x={cx} y={height - 6} textAnchor="middle" fontSize={10.5} fill="#71717a">
                      {dayLabel(d.date)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 px-2.5 py-1.5 rounded-lg bg-[#111214] border border-white/10 text-xs whitespace-nowrap shadow-xl"
            style={{ left: Math.min(Math.max(pad.left + group * hover + group / 2, 60), width - 60) }}
          >
            <div className="text-zinc-400 mb-0.5">{dayLabel(data[hover].date)}</div>
            <div>
              <span className="text-[#00FFAA] font-semibold">+{data[hover].joins}</span> <span className="text-zinc-500">joined</span> ·{" "}
              <span className="text-[#FF7A7A] font-semibold">−{data[hover].leaves}</span> <span className="text-zinc-500">left</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
