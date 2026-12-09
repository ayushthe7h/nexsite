"use client";

// Interactive pieces of the About page: count-up stats, the "then vs now"
// before/after slider, the journey timeline (line draws as you scroll),
// and the join banner's copy-IP button.
import React, { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ChevronsLeftRight, Copy, Check, MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useToastNotification } from "@/components/landing/ToastContext";

// ---------------------------------------------------------------------------

export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => setV(Math.round(n)) });
    return () => c.stop();
  }, [inView, to, reduce]);
  return (
    <span ref={ref} className="tabular-nums">
      {v.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}

// ---------------------------------------------------------------------------

export function ThenNowSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  beforeStat,
  afterStat,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  beforeStat: string;
  afterStat: string;
}) {
  const [pos, setPos] = useState(50);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const setFromX = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
  };

  return (
    <div>
      <div
        ref={boxRef}
        className="relative w-full aspect-[1600/583] rounded-2xl overflow-hidden border border-white/10 bg-black select-none touch-pan-y cursor-ew-resize"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          setFromX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && setFromX(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after} alt={`${afterLabel}: the in-game player list with ${afterStat}`} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={before} alt={`${beforeLabel}: the in-game player list with ${beforeStat}`} className="absolute inset-0 w-full h-full object-cover" draggable={false} />
        </div>

        <Tag side="left" label={beforeLabel} stat={beforeStat} dim={pos < 18} />
        <Tag side="right" label={afterLabel} stat={afterStat} dim={pos > 82} />

        <div className="absolute inset-y-0 w-0.5 bg-white/90 shadow-[0_0_16px_rgba(255,46,46,0.8)] pointer-events-none" style={{ left: `${pos}%` }}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-nx-brand border-2 border-white flex items-center justify-center text-white [--color-white:#fff] shadow-[0_0_24px_rgba(255,46,46,0.7)]">
            <ChevronsLeftRight className="w-5 h-5" />
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare launch week with today"
          className="sr-only focus:not-sr-only focus:absolute focus:bottom-3 focus:left-1/2 focus:-translate-x-1/2 focus:w-1/2"
        />
      </div>
      <p className="text-center text-xs text-zinc-500 mt-3">Drag the slider to compare</p>
    </div>
  );
}

function Tag({ side, label, stat, dim }: { side: "left" | "right"; label: string; stat: string; dim: boolean }) {
  return (
    <div
      className={`absolute top-3 ${side === "left" ? "left-3" : "right-3"} px-3 py-2 rounded-xl bg-black/70 backdrop-blur-sm border border-white/15 transition-opacity pointer-events-none ${
        dim ? "opacity-0" : "opacity-100"
      } [--color-white:#fff] [--color-zinc-300:#d4d4d8]`}
    >
      <div className="text-[10px] sm:text-[11px] text-zinc-300">{label}</div>
      <div className="text-white text-sm sm:text-lg font-bold font-['Chakra_Petch']">{stat}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------

export interface Milestone {
  when: string;
  title: string;
  text: string;
  highlight?: boolean;
}

export function Timeline({ items }: { items: Milestone[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <div ref={ref} className="relative">
      <div className="absolute left-[15px] md:left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 bg-white/[0.07]" aria-hidden="true" />
      <motion.div
        className="absolute left-[15px] md:left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 origin-top bg-gradient-to-b from-nx-brand via-pink-400 to-nx-brand"
        style={{ scaleY }}
        aria-hidden="true"
      />
      <ol className="space-y-10 md:space-y-14">
        {items.map((m, i) => {
          const right = i % 2 === 1;
          return (
            <motion.li
              key={m.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className={`relative pl-12 md:pl-0 md:w-1/2 ${right ? "md:ml-auto md:pl-12" : "md:pr-12 md:text-right"}`}
            >
              <span
                className={`absolute top-1.5 left-[7px] w-4 h-4 rotate-45 ${right ? "md:-left-2" : "md:left-auto md:-right-2"} ${m.highlight ? "bg-nx-brand shadow-[0_0_18px_rgba(255,46,46,0.8)]" : "bg-nx-page border-2 border-nx-brand"}`}
                aria-hidden="true"
              />
              <div className="font-mono text-xs text-nx-brand-2 mb-1.5">{m.when}</div>
              <h3 className="text-white text-xl font-bold font-['Chakra_Petch'] mb-2">{m.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">{m.text}</p>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function JoinButtons() {
  const { settings } = useSiteSettings();
  const { showToast } = useToastNotification();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(settings.serverIp);
            setCopied(true);
            showToast("IP copied", `${settings.serverIp} — paste it in Multiplayer → Add Server`);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            showToast("Server IP", settings.serverIp);
          }
        }}
        className="group relative inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-nx-brand hover:bg-nx-brand-2 text-white [--color-white:#fff] font-bold tracking-wide shadow-[0_0_30px_rgba(255,46,46,0.45)] transition-colors cursor-pointer overflow-hidden"
      >
        <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        <span className="relative">{copied ? "Copied!" : `Play now · ${settings.serverIp}`}</span>
      </button>
      <a
        href={settings.discordUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white font-bold tracking-wide transition-colors"
      >
        <MessageCircle className="w-4 h-4" />
        Join Discord
      </a>
    </div>
  );
}
