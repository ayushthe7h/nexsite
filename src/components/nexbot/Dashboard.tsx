"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  Server,
  DoorOpen,
  Radio,
  Ticket,
  Crown,
  Clapperboard,
  ScrollText,
  TrendingUp,
  MessageSquareReply,
  ShieldOff,
  Mic,
  LogOut,
  Bot,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { api, clearToken, NexBotError } from "./api";
import { SectionCard } from "./fields";
import { Overview } from "./Overview";
import {
  AntiAdSection,
  AutorespondersSection,
  LevelingSection,
  OwnVcSection,
  PresenceSection,
  RankVideosSection,
  RanksSection,
  ReportsRulesSection,
  ServerSection,
  TicketsSection,
  WelcomeSection,
  type SectionProps,
} from "./sections";
import { normalizeConfig, type NexBotConfig } from "./types";

type Key = keyof NexBotConfig;

interface SectionDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  description: string;
  keys: Key[];
  Component: React.ComponentType<SectionProps>;
  accent?: string;
}

const SECTIONS: SectionDef[] = [
  { id: "server", label: "Server", icon: <Server className="w-4 h-4" />, description: "The Minecraft addresses the bot shows in /ip and the status embed.", keys: ["server"], Component: ServerSection },
  { id: "welcome", label: "Welcome & Leave", icon: <DoorOpen className="w-4 h-4" />, description: "Join and leave messages in Discord.", keys: ["welcome"], Component: WelcomeSection },
  { id: "presence", label: "Bot Presence", icon: <Radio className="w-4 h-4" />, description: "The rotating status lines under the bot's name.", keys: ["presence"], Component: PresenceSection },
  { id: "tickets", label: "Tickets", icon: <Ticket className="w-4 h-4" />, description: "Ticket panel channels, roles, images and categories.", keys: ["tickets"], Component: TicketsSection },
  { id: "ranks", label: "Ranks", icon: <Crown className="w-4 h-4" />, description: "Names, prices and roles for every rank the bot sells.", keys: ["ranks"], Component: RanksSection, accent: "#9B59B6" },
  { id: "videos", label: "Rank Videos", icon: <Clapperboard className="w-4 h-4" />, description: "Showcase videos for each rank.", keys: ["rankVideos"], Component: RankVideosSection, accent: "#9B59B6" },
  { id: "rules", label: "Reports & Rules", icon: <ScrollText className="w-4 h-4" />, description: "Where reports go, and the server rules the bot posts.", keys: ["reportsRules"], Component: ReportsRulesSection },
  { id: "leveling", label: "Leveling", icon: <TrendingUp className="w-4 h-4" />, description: "Level-up announcements and milestone roles.", keys: ["levelup"], Component: LevelingSection },
  { id: "autoresponders", label: "Auto-Responders", icon: <MessageSquareReply className="w-4 h-4" />, description: "What the bot replies with for IP, vote and payment questions.", keys: ["autoresponders"], Component: AutorespondersSection },
  { id: "antiad", label: "Anti-Ad Bypass", icon: <ShieldOff className="w-4 h-4" />, description: "Roles allowed to post links and invites.", keys: ["antiAdBypassRoles"], Component: AntiAdSection },
  { id: "vc", label: "Join-to-Create VC", icon: <Mic className="w-4 h-4" />, description: "Personal voice channels on demand.", keys: ["ownVc"], Component: OwnVcSection },
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function Dashboard({ onLogout, toast }: { onLogout: () => void; toast: (title: string, msg: string) => void }) {
  const [active, setActive] = useState<string>("overview");
  const [saved, setSaved] = useState<NexBotConfig | null>(null);
  const [draft, setDraft] = useState<NexBotConfig | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const loadConfig = useCallback(async () => {
    setLoadError(null);
    try {
      const cfg = normalizeConfig(await api<unknown>("/config"));
      setSaved(cfg);
      setDraft(cfg);
    } catch (err) {
      if (err instanceof NexBotError && err.status === 401) return;
      setLoadError(err instanceof Error ? err.message : "Something went wrong, try again.");
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Warn before leaving with unsaved edits.
  const anyDirty = useMemo(() => !!saved && !!draft && !same(saved, draft), [saved, draft]);
  useEffect(() => {
    if (!anyDirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [anyDirty]);

  const update = useCallback((fn: (c: NexBotConfig) => NexBotConfig) => setDraft((d) => (d ? fn(d) : d)), []);

  async function saveSection(def: SectionDef) {
    if (!saved || !draft) return;
    setSaving((s) => ({ ...s, [def.id]: true }));
    setErrors((e) => ({ ...e, [def.id]: null }));
    // Send the last-saved config with only THIS section's edits applied, so
    // unsaved changes in other sections aren't saved by accident.
    const body: NexBotConfig = { ...saved };
    for (const k of def.keys) (body as unknown as Record<string, unknown>)[k] = draft[k];
    try {
      const updated = normalizeConfig(await api<unknown>("/config", { method: "PUT", body }));
      setSaved(updated);
      // Take the server's version of this section; keep pending edits elsewhere.
      setDraft((d) => {
        if (!d) return updated;
        const next = { ...updated } as unknown as Record<string, unknown>;
        for (const k of Object.keys(d) as Key[]) {
          if (!def.keys.includes(k) && !same(d[k], saved[k])) next[k] = d[k];
        }
        return next as unknown as NexBotConfig;
      });
      toast("Saved!", `${def.label} settings are live.`);
    } catch (err) {
      if (err instanceof NexBotError && err.status === 401) return;
      setErrors((e) => ({ ...e, [def.id]: err instanceof Error ? err.message : "Something went wrong, try again." }));
    } finally {
      setSaving((s) => ({ ...s, [def.id]: false }));
    }
  }

  const dirtyIds = useMemo(() => {
    const set = new Set<string>();
    if (saved && draft) for (const s of SECTIONS) if (s.keys.some((k) => !same(saved[k], draft[k]))) set.add(s.id);
    return set;
  }, [saved, draft]);

  const nav = [{ id: "overview", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> }, ...SECTIONS.map(({ id, label, icon }) => ({ id, label, icon }))];
  const current = SECTIONS.find((s) => s.id === active);

  function go(id: string) {
    setActive(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-20 lg:pt-28 pb-20 lg:grid lg:grid-cols-[232px_1fr] lg:gap-8">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col sticky top-28 h-[calc(100vh-8rem)] pb-6">
        <div className="flex items-center gap-2.5 px-2 mb-6">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-[#00D2FF] bg-[#00D2FF]/10 border border-[#00D2FF]/30 shadow-[0_0_20px_rgba(0,210,255,0.3)]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="text-white text-sm font-bold font-['Chakra_Petch'] tracking-wide">NexBot</div>
            <div className="text-[11px] text-zinc-500">Control room</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto space-y-0.5 pr-1" aria-label="NexBot sections">
          {nav.map((item) => {
            const on = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                aria-current={on ? "page" : undefined}
                className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-colors cursor-pointer ${
                  on ? "text-white" : "text-zinc-400 hover:text-white hover:bg-white/[0.03]"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="nb-nav"
                    className="absolute inset-0 rounded-lg bg-[#00D2FF]/10 border border-[#00D2FF]/25"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className={`relative ${on ? "text-[#00D2FF]" : ""}`}>{item.icon}</span>
                <span className="relative flex-1">{item.label}</span>
                {dirtyIds.has(item.id) && <span className="relative w-1.5 h-1.5 rounded-full bg-[#FFAA00]" title="Unsaved changes" />}
              </button>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => {
            clearToken();
            onLogout();
          }}
          className="mt-4 flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-500 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Lock dashboard
        </button>
      </aside>

      {/* Tabs (mobile) */}
      <div className="lg:hidden -mx-4 px-4 mb-5 sticky top-[72px] z-20 bg-[#16171A]/90 backdrop-blur py-2.5 border-b border-white/[0.05]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {nav.map((item) => {
            const on = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  on ? "bg-[#00D2FF]/15 border-[#00D2FF]/40 text-white" : "bg-white/[0.03] border-white/[0.06] text-zinc-400"
                }`}
              >
                <span className={on ? "text-[#00D2FF]" : ""}>{item.icon}</span>
                {item.label}
                {dirtyIds.has(item.id) && <span className="w-1.5 h-1.5 rounded-full bg-[#FFAA00]" />}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              clearToken();
              onLogout();
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs border border-white/[0.06] text-zinc-500 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock
          </button>
        </div>
      </div>

      <main className="min-w-0">
        <AnimatePresence mode="wait">
          <motion.div key={active} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
            {active === "overview" ? (
              <Overview onError={(m) => toast("Something went wrong", m)} />
            ) : !draft || !saved ? (
              <ConfigLoading error={loadError} onRetry={loadConfig} />
            ) : current ? (
              <SectionCard
                title={current.label}
                description={current.description}
                icon={current.icon}
                accent={current.accent}
                saving={!!saving[current.id]}
                error={errors[current.id]}
                dirty={dirtyIds.has(current.id)}
                onSave={() => saveSection(current)}
              >
                <SectionErrorBoundary key={current.id} name={current.label}>
                  <current.Component draft={draft} update={update} />
                </SectionErrorBoundary>
              </SectionCard>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

// If a section ever hits data it can't render, show a message inside that
// section instead of blanking the whole page.
class SectionErrorBoundary extends React.Component<{ name: string; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error(`[nexbot] ${this.props.name} section crashed:`, err);
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="p-6 rounded-xl bg-[#FF4444]/10 border border-[#FF4444]/25 text-sm text-[#FF9A9A]">
          The {this.props.name} section couldn&apos;t display the bot&apos;s current settings. Other sections still work — send a screenshot of the browser console to fix this one.
        </div>
      );
    }
    return this.props.children;
  }
}

function ConfigLoading({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (error) {
    return (
      <div className="rounded-2xl bg-[#2B2D31]/80 border border-white/[0.06] p-10 text-center">
        <p className="text-[#FF7A7A] text-sm mb-4">{error}</p>
        <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] text-zinc-200 text-sm hover:bg-white/[0.1] cursor-pointer">
          <RefreshCw className="w-4 h-4" />
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-center py-28 text-zinc-500">
      <Loader2 className="w-5 h-5 animate-spin" />
    </div>
  );
}
