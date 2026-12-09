"use client";

import React, { useCallback, useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { Users, Gamepad2, Server, Terminal, RefreshCw, Loader2 } from "lucide-react";
import { api, NexBotError } from "./api";
import { CommandBars, JoinLeaveBars, LineChart } from "./charts";
import type { AnalyticsOverview, CommandStat, JoinPoint, MemberPoint, PlayerPoint } from "./types";

const DAY_OPTIONS = [1, 7, 30] as const;
type Days = (typeof DAY_OPTIONS)[number];

function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [value, reduce]);
  return <span className={className}>{new Intl.NumberFormat("en-IN").format(shown)}</span>;
}

function Tile({ icon, label, children, accent, delay }: { icon: React.ReactNode; label: string; children: React.ReactNode; accent: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl bg-[#2B2D31]/80 border border-white/[0.06] p-5"
    >
      <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-[50px] pointer-events-none" style={{ background: `${accent}26` }} />
      <div className="relative flex items-center gap-2 text-zinc-400 text-[13px] mb-3">
        <span style={{ color: accent }}>{icon}</span>
        {label}
      </div>
      <div className="relative">{children}</div>
    </motion.div>
  );
}

function Panel({ title, subtitle, right, children, delay = 0 }: { title: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: "easeOut" }}
      className="rounded-2xl bg-[#2B2D31]/80 border border-white/[0.06] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
        <div>
          <h3 className="text-white font-semibold font-['Chakra_Petch'] tracking-wide">{title}</h3>
          {subtitle && <p className="text-zinc-500 text-xs mt-0.5">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </motion.div>
  );
}

export function Overview({ onError }: { onError: (msg: string) => void }) {
  const [days, setDays] = useState<Days>(7);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [commands, setCommands] = useState<CommandStat[] | null>(null);
  const [players, setPlayers] = useState<PlayerPoint[] | null>(null);
  const [members, setMembers] = useState<MemberPoint[] | null>(null);
  const [joins, setJoins] = useState<JoinPoint[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [rangeLoading, setRangeLoading] = useState(false);

  const report = useCallback(
    (err: unknown) => {
      if (err instanceof NexBotError && err.status === 401) return; // page handles it
      onError(err instanceof Error ? err.message : "Something went wrong, try again.");
    },
    [onError]
  );

  const loadStatic = useCallback(async () => {
    const [o, c] = await Promise.allSettled([api<AnalyticsOverview>("/analytics/overview"), api<CommandStat[]>("/analytics/commands")]);
    if (o.status === "fulfilled") setOverview(o.value);
    else report(o.reason);
    if (c.status === "fulfilled") setCommands(Array.isArray(c.value) ? c.value : []);
    else if (o.status === "fulfilled") report(c.reason);
  }, [report]);

  const loadRange = useCallback(
    async (d: Days) => {
      setRangeLoading(true);
      const [p, m, j] = await Promise.allSettled([
        api<PlayerPoint[]>(`/analytics/players?days=${d}`),
        api<MemberPoint[]>(`/analytics/discord?days=${d}`),
        api<JoinPoint[]>(`/analytics/joins?days=${d}`),
      ]);
      if (p.status === "fulfilled") setPlayers(Array.isArray(p.value) ? p.value : []);
      if (m.status === "fulfilled") setMembers(Array.isArray(m.value) ? m.value : []);
      if (j.status === "fulfilled") setJoins(Array.isArray(j.value) ? j.value : []);
      const firstFail = [p, m, j].find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      if (firstFail) report(firstFail.reason);
      setRangeLoading(false);
    },
    [report]
  );

  useEffect(() => {
    loadStatic();
  }, [loadStatic]);

  useEffect(() => {
    loadRange(days);
  }, [days, loadRange]);

  async function refresh() {
    setRefreshing(true);
    await Promise.all([loadStatic(), loadRange(days)]);
    setRefreshing(false);
  }

  const daySelector = (
    <div className="inline-flex p-1 rounded-xl bg-[#1E1F22] border border-white/[0.06]" role="group" aria-label="Time range">
      {DAY_OPTIONS.map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => setDays(d)}
          aria-pressed={days === d}
          className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${days === d ? "text-[#06222B]" : "text-zinc-400 hover:text-white"}`}
        >
          {days === d && <motion.span layoutId="nb-days" className="absolute inset-0 rounded-lg bg-[#00D2FF]" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
          <span className="relative">{d === 1 ? "24h" : `${d} days`}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-white text-2xl font-bold font-['Chakra_Petch'] tracking-wide">Overview</h2>
          <p className="text-zinc-500 text-sm mt-0.5">Live numbers from the bot and the Minecraft server.</p>
        </div>
        <div className="flex items-center gap-2">
          {daySelector}
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Refresh analytics"
            className="p-2.5 rounded-xl bg-[#1E1F22] border border-white/[0.06] text-zinc-400 hover:text-[#00D2FF] transition-colors cursor-pointer disabled:cursor-wait"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Tile icon={<Users className="w-4 h-4" />} label="Discord members" accent="#5865F2" delay={0}>
          {overview ? <CountUp value={overview.discordMemberCount} className="text-3xl font-bold text-white font-mono tabular-nums" /> : <Skeleton />}
        </Tile>
        <Tile icon={<Gamepad2 className="w-4 h-4" />} label="Players online" accent="#00D2FF" delay={0.06}>
          {overview ? (
            <div className="font-mono tabular-nums">
              <CountUp value={overview.minecraftOnline} className="text-3xl font-bold text-white" />
              <span className="text-zinc-500 text-lg"> / {overview.minecraftMax}</span>
            </div>
          ) : (
            <Skeleton />
          )}
        </Tile>
        <Tile icon={<Server className="w-4 h-4" />} label="Minecraft server" accent={overview?.minecraftServerOnline === false ? "#FF4444" : "#00FFAA"} delay={0.12}>
          {overview ? (
            <span
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold border ${
                overview.minecraftServerOnline ? "bg-[#00FFAA]/10 border-[#00FFAA]/30 text-[#00FFAA]" : "bg-[#FF4444]/10 border-[#FF4444]/30 text-[#FF7A7A]"
              }`}
            >
              <span className="relative flex w-2 h-2">
                {overview.minecraftServerOnline && <span className="absolute inset-0 rounded-full bg-[#00FFAA] animate-ping opacity-60 motion-reduce:hidden" />}
                <span className={`relative w-2 h-2 rounded-full ${overview.minecraftServerOnline ? "bg-[#00FFAA]" : "bg-[#FF4444]"}`} />
              </span>
              {overview.minecraftServerOnline ? "Online" : "Offline"}
            </span>
          ) : (
            <Skeleton />
          )}
        </Tile>
        <Tile icon={<Terminal className="w-4 h-4" />} label="Commands used" accent="#9B59B6" delay={0.18}>
          {overview ? <CountUp value={overview.totalCommandsUsed} className="text-3xl font-bold text-white font-mono tabular-nums" /> : <Skeleton />}
        </Tile>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Panel title="Players online" subtitle={`Minecraft server, last ${days === 1 ? "24 hours" : `${days} days`}${players?.length ? ` · ${players[players.length - 1].max} slots` : ""}`} delay={0.1} right={rangeLoading ? <Spinner /> : null}>
          {players ? (
            <LineChart
              points={players.map((p) => ({ t: p.timestamp, v: p.online }))}
              reference={players.length ? players[players.length - 1].max : undefined}
              referenceLabel={players.length ? `max ${players[players.length - 1].max}` : undefined}
              unit="online"
            />
          ) : (
            <ChartSkeleton />
          )}
        </Panel>
        <Panel title="Discord members" subtitle="Server member count over time" delay={0.15} right={rangeLoading ? <Spinner /> : null}>
          {members ? <LineChart points={members.map((p) => ({ t: p.timestamp, v: p.memberCount }))} color="#5865F2" unit="members" zeroBased={false} /> : <ChartSkeleton />}
        </Panel>
        <Panel title="Command usage" subtitle="How often each command is used, and by how many different people" delay={0.2}>
          {commands ? <CommandBars data={commands} /> : <ChartSkeleton />}
        </Panel>
        <Panel title="Joins & leaves" subtitle="Discord members joining vs leaving per day" delay={0.25} right={rangeLoading ? <Spinner /> : null}>
          {joins ? <JoinLeaveBars data={joins} /> : <ChartSkeleton />}
        </Panel>
      </div>
    </div>
  );
}

function Skeleton() {
  return <div className="h-9 w-24 rounded-lg bg-white/[0.06] animate-pulse" />;
}
function ChartSkeleton() {
  return <div className="h-[220px] rounded-xl bg-white/[0.03] animate-pulse" />;
}
function Spinner() {
  return <Loader2 className="w-4 h-4 text-zinc-500 animate-spin" />;
}
