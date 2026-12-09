"use client";

// The 11 settings sections of the NexBot control panel. Each one edits its
// own slice of the config draft; the Dashboard owns saving.
import React from "react";
import { motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import { DiscordMarkdown, Field, IdField, ImageUrlField, NB, NumberInput, TagInput, TextArea, TextInput, Toggle, VideoUrlField, Label } from "./fields";
import type { NexBotConfig } from "./types";

export interface SectionProps {
  draft: NexBotConfig;
  update: (fn: (c: NexBotConfig) => NexBotConfig) => void;
}

const grid2 = "grid grid-cols-1 md:grid-cols-2 gap-5";

// ---------------------------------------------------------------------------

export function ServerSection({ draft, update }: SectionProps) {
  const s = draft.server;
  const set = (patch: Partial<NexBotConfig["server"]>) => update((c) => ({ ...c, server: { ...c.server, ...patch } }));
  return (
    <div className={grid2}>
      <Field label="Java IP">
        <TextInput value={s.javaIp} onChange={(v) => set({ javaIp: v })} placeholder="nexcoremc.in" mono />
      </Field>
      <Field label="Bedrock IP">
        <TextInput value={s.bedrockIp} onChange={(v) => set({ bedrockIp: v })} placeholder="nexcoremc.in" mono />
      </Field>
      <Field label="Bedrock port">
        <NumberInput value={s.bedrockPort} onChange={(v) => set({ bedrockPort: v })} min={1} placeholder="25567" />
      </Field>
    </div>
  );
}

export function WelcomeSection({ draft, update }: SectionProps) {
  const w = draft.welcome;
  const set = (patch: Partial<NexBotConfig["welcome"]>) => update((c) => ({ ...c, welcome: { ...c.welcome, ...patch } }));
  return (
    <div className="space-y-5">
      <Toggle on={w.enabled} onChange={(v) => set({ enabled: v })} label="Welcome & leave messages" description="Post a message when someone joins or leaves the Discord server." />
      <div className={grid2}>
        <IdField label="Welcome channel ID" value={w.channelId} onChange={(v) => set({ channelId: v ?? "" })} />
        <IdField label="Leave channel ID" value={w.leaveChannelId} onChange={(v) => set({ leaveChannelId: v ?? "" })} />
      </div>
      <ImageUrlField label="Welcome banner image URL" value={w.image} onChange={(v) => set({ image: v })} />
    </div>
  );
}

export function PresenceSection({ draft, update }: SectionProps) {
  const p = draft.presence;
  const set = (patch: Partial<NexBotConfig["presence"]>) => update((c) => ({ ...c, presence: { ...c.presence, ...patch } }));
  return (
    <div className="space-y-5">
      <Field label="Status line 2">
        <TextInput value={p.line2} onChange={(v) => set({ line2: v })} placeholder="New Pillar Of Fortune Mode Launched" />
      </Field>
      <Field label="Status line 3">
        <TextInput value={p.line3} onChange={(v) => set({ line3: v })} placeholder="Staff Application Opening Soon" />
      </Field>
      <div>
        <Label>Preview</Label>
        <div className="flex items-center gap-3 p-4 rounded-xl bg-[#1E1F22] border border-white/[0.06]">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" width={40} height={40} className="w-10 h-10 rounded-full object-contain bg-[#2B2D31]" />
            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#23A55A] border-[3px] border-[#1E1F22]" />
          </div>
          <div className="min-w-0">
            <div className="text-white text-sm font-semibold">NexcoreMC</div>
            <div className="text-zinc-400 text-xs truncate">Playing {p.line2 || "…"}</div>
            <div className="text-zinc-500 text-[11px] truncate">rotates with: {p.line3 || "…"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TicketsSection({ draft, update }: SectionProps) {
  const t = draft.tickets;
  const set = (patch: Partial<NexBotConfig["tickets"]>) => update((c) => ({ ...c, tickets: { ...c.tickets, ...patch } }));
  const setCat = (key: keyof NexBotConfig["tickets"]["categories"], v: string) =>
    update((c) => ({ ...c, tickets: { ...c.tickets, categories: { ...c.tickets.categories, [key]: v } } }));
  const cats: { key: keyof NexBotConfig["tickets"]["categories"]; label: string }[] = [
    { key: "serverissue", label: "Server issue category" },
    { key: "buy", label: "Buy category" },
    { key: "punish", label: "Punishment appeal category" },
    { key: "playerrepo", label: "Player report category" },
    { key: "gene", label: "General category" },
  ];
  return (
    <div className="space-y-8">
      <Group title="Channels">
        <div className={grid2}>
          <IdField label="Ticket panel channel" value={t.ticketChannel} onChange={(v) => set({ ticketChannel: v ?? "" })} />
          <IdField label="Transcript channel" value={t.transcriptChannel} onChange={(v) => set({ transcriptChannel: v ?? "" })} />
          <IdField label="Log channel" value={t.logChannel} onChange={(v) => set({ logChannel: v ?? "" })} />
          <IdField label="Timeout channel" value={t.timeoutChannel} onChange={(v) => set({ timeoutChannel: v ?? "" })} />
        </div>
      </Group>
      <Group title="Roles & cooldown">
        <div className={grid2}>
          <IdField label="Staff role" value={t.staffRoleId} onChange={(v) => set({ staffRoleId: v ?? "" })} />
          <IdField label="Buy role" value={t.buyRoleId} onChange={(v) => set({ buyRoleId: v ?? "" })} />
          <Field label="Ticket cooldown (seconds)" hint="How long a member must wait before opening another ticket.">
            <NumberInput value={t.ticketCooldownSeconds} onChange={(v) => set({ ticketCooldownSeconds: Math.max(0, v) })} min={0} />
          </Field>
        </div>
      </Group>
      <Group title="Images">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <ImageUrlField label="Ticket banner" value={t.ticketImage} onChange={(v) => set({ ticketImage: v })} />
          <ImageUrlField label="Ticket thumbnail" value={t.ticketThumbnail} onChange={(v) => set({ ticketThumbnail: v })} />
          <ImageUrlField label="Payment QR image" value={t.qrImage} onChange={(v) => set({ qrImage: v })} />
        </div>
      </Group>
      <Group title="Ticket categories">
        <div className={grid2}>
          {cats.map((cat) => (
            <IdField key={cat.key} label={cat.label} value={t.categories[cat.key]} onChange={(v) => setCat(cat.key, v ?? "")} />
          ))}
        </div>
      </Group>
    </div>
  );
}

const RANK_ORDER: { key: keyof NexBotConfig["ranks"]; tone: string }[] = [
  { key: "vipplus", tone: "#00FFAA" },
  { key: "core", tone: "#00D2FF" },
  { key: "boss", tone: "#5865F2" },
  { key: "god", tone: "#FFAA00" },
  { key: "nex", tone: "#FF4444" },
  { key: "custom", tone: NB.purple },
];

export function RanksSection({ draft, update }: SectionProps) {
  const setRank = (key: keyof NexBotConfig["ranks"], patch: Partial<NexBotConfig["ranks"]["core"]>) =>
    update((c) => ({ ...c, ranks: { ...c.ranks, [key]: { ...c.ranks[key], ...patch } } }));
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {RANK_ORDER.map(({ key, tone }, i) => {
        const r = draft.ranks[key];
        if (!r) return null;
        return (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            className="relative rounded-2xl bg-[#1E1F22] border border-white/[0.06] p-5 overflow-hidden"
          >
            <div className="absolute inset-x-0 top-0 h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${tone}, transparent)` }} />
            <div className="flex items-center justify-between mb-4">
              <span className="font-['Chakra_Petch'] text-lg font-bold" style={{ color: tone }}>
                {r.displayName || key}
              </span>
              <span className="font-mono text-sm text-zinc-300">₹{r.price}</span>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Display name">
                  <TextInput value={r.displayName} onChange={(v) => setRank(key, { displayName: v })} />
                </Field>
                <Field label="Price (₹)">
                  <NumberInput value={r.price} onChange={(v) => setRank(key, { price: Math.max(0, v) })} min={0} />
                </Field>
              </div>
              <IdField label="Role ID" value={r.roleId} onChange={(v) => setRank(key, { roleId: v })} nullable />
              <Field label="Description">
                <TextInput value={r.description} onChange={(v) => setRank(key, { description: v })} />
              </Field>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export function RankVideosSection({ draft, update }: SectionProps) {
  const keys: (keyof NexBotConfig["rankVideos"])[] = ["chaos", "void", "nova", "titan", "supreme"];
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {keys.map((k) => (
        <VideoUrlField
          key={k}
          label={k.charAt(0).toUpperCase() + k.slice(1)}
          value={draft.rankVideos[k] ?? null}
          onChange={(v) => update((c) => ({ ...c, rankVideos: { ...c.rankVideos, [k]: v } }))}
        />
      ))}
    </div>
  );
}

export function ReportsRulesSection({ draft, update }: SectionProps) {
  const r = draft.reportsRules;
  const set = (patch: Partial<NexBotConfig["reportsRules"]>) => update((c) => ({ ...c, reportsRules: { ...c.reportsRules, ...patch } }));
  return (
    <div className="space-y-6">
      <div className="max-w-md">
        <IdField label="Reports channel ID" value={r.reportsChannelId} onChange={(v) => set({ reportsChannelId: v ?? "" })} />
      </div>
      <MarkdownEditor label="Rules text" value={r.rulesText} onChange={(v) => set({ rulesText: v })} rows={12} />
    </div>
  );
}

export function LevelingSection({ draft, update }: SectionProps) {
  const l = draft.levelup;
  const set = (patch: Partial<NexBotConfig["levelup"]>) => update((c) => ({ ...c, levelup: { ...c.levelup, ...patch } }));

  // Edited as an ordered list of rows (so a half-typed or blank level
  // doesn't lose the row), written back to the { "level": "roleId" } map
  // the bot expects on every change. Rows without a level are left out of
  // the map until one is typed.
  const toRows = (roles: Record<string, string>) =>
    Object.entries(roles)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([lvl, role]) => [lvl, role] as [string, string]);
  const toMap = (list: [string, string][]) => {
    const map: Record<string, string> = {};
    for (const [lvl, role] of list) if (lvl) map[lvl] = role;
    return map;
  };
  const [rows, setRows] = React.useState<[string, string][]>(() => toRows(l.roles));
  // Re-sync when the config changes from outside (loaded, saved, reset).
  React.useEffect(() => {
    setRows((current) => (JSON.stringify(toMap(current)) === JSON.stringify(l.roles) ? current : toRows(l.roles)));
  }, [l.roles]);
  const writeRows = (next: [string, string][]) => {
    setRows(next);
    set({ roles: toMap(next) });
  };
  const levelCounts = rows.reduce<Record<string, number>>((m, [lvl]) => ((m[lvl] = (m[lvl] ?? 0) + 1), m), {});
  const usedLevels = new Set(rows.map(([lvl]) => lvl));

  return (
    <div className="space-y-6">
      <Toggle on={l.enabled} onChange={(v) => set({ enabled: v })} label="Level-up announcements" description="Announce when members level up and hand out milestone roles." />
      <div className="max-w-md">
        <IdField label="Announcement channel ID" value={l.channelId} onChange={(v) => set({ channelId: v ?? "" })} />
      </div>
      <Field
        label="Message template"
        hint={
          <>
            Placeholders: <code className="text-[#7FE6FF]">{"{mention}"}</code> pings the member, <code className="text-[#7FE6FF]">{"{user}"}</code> is their name,{" "}
            <code className="text-[#7FE6FF]">{"{level}"}</code> is the new level.
          </>
        }
      >
        <TextInput value={l.message} onChange={(v) => set({ message: v })} />
      </Field>
      <div className="rounded-xl bg-[#1E1F22] border border-white/[0.06] p-4">
        <div className="text-[11px] text-zinc-500 mb-1.5">Preview</div>
        <DiscordMarkdown text={(l.message ?? "").replaceAll("{mention}", "@Ayush").replaceAll("{user}", "Ayush").replaceAll("{level}", "50")} />
      </div>

      <div>
        <Label hint="Members get this role when they reach the level.">Milestone roles</Label>
        <div className="space-y-2">
          {rows.length === 0 && <p className="text-sm text-zinc-600 py-2">No milestones yet.</p>}
          {rows.map(([lvl, role], i) => (
            <motion.div key={i} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="grid grid-cols-[110px_1fr_auto] gap-2 items-center">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-zinc-500">Lvl</span>
                <input
                  type="number"
                  min={1}
                  value={lvl}
                  onChange={(e) => {
                    const next = rows.map((r) => [...r] as [string, string]);
                    next[i][0] = e.target.value.replace(/\D/g, "");
                    writeRows(next);
                  }}
                  className={`w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#1E1F22] border text-white text-sm font-mono outline-none focus:border-[#00D2FF]/70 ${
                    !lvl || levelCounts[lvl] > 1 ? "border-[#FFAA00]/60" : "border-white/[0.08]"
                  }`}
                  aria-label="Level"
                  title={!lvl ? "Enter a level" : levelCounts[lvl] > 1 ? "This level is used twice" : undefined}
                />
              </div>
              <input
                value={role}
                onChange={(e) => {
                  const next = rows.map((r) => [...r] as [string, string]);
                  next[i][1] = e.target.value.replace(/\s+/g, "");
                  writeRows(next);
                }}
                placeholder="Role ID"
                inputMode="numeric"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1E1F22] border border-white/[0.08] text-white text-[13px] font-mono outline-none focus:border-[#00D2FF]/70"
                aria-label="Role ID"
              />
              <button
                type="button"
                onClick={() => writeRows(rows.filter((_, j) => j !== i))}
                aria-label={`Remove level ${lvl} milestone`}
                className="p-2.5 rounded-xl text-zinc-500 hover:text-[#FF7A7A] hover:bg-[#FF4444]/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const highest = rows.reduce((m, [lvl]) => Math.max(m, Number(lvl) || 0), 0);
            let next = highest ? highest + 10 : 1;
            while (usedLevels.has(String(next))) next++;
            writeRows([...rows, [String(next), ""]]);
          }}
          className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-[#00D2FF]/40 text-[#00D2FF] text-sm hover:bg-[#00D2FF]/10 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add milestone
        </button>
        <p className="mt-2 text-[11px] text-zinc-500">Right-click the role in Discord → Copy ID (Developer Mode must be on)</p>
      </div>
    </div>
  );
}

export function AutorespondersSection({ draft, update }: SectionProps) {
  const a = draft.autoresponders;
  const set = (patch: Partial<NexBotConfig["autoresponders"]>) => update((c) => ({ ...c, autoresponders: { ...c.autoresponders, ...patch } }));
  return (
    <div className="space-y-8">
      <MarkdownEditor label="IP info" value={a.ip} onChange={(v) => set({ ip: v })} rows={8} />
      <MarkdownEditor label="Vote link" value={a.vote} onChange={(v) => set({ vote: v })} rows={4} />
      <MarkdownEditor label="QR / payment info" value={a.qr} onChange={(v) => set({ qr: v })} rows={5} />
    </div>
  );
}

export function AntiAdSection({ draft, update }: SectionProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-400">Members with any of these roles can post links and invites without the anti-advertising filter removing them.</p>
      <TagInput values={draft.antiAdBypassRoles} onChange={(v) => update((c) => ({ ...c, antiAdBypassRoles: v }))} />
    </div>
  );
}

export function OwnVcSection({ draft, update }: SectionProps) {
  const o = draft.ownVc;
  const set = (patch: Partial<NexBotConfig["ownVc"]>) => update((c) => ({ ...c, ownVc: { ...c.ownVc, ...patch } }));
  return (
    <div className="space-y-5">
      <Toggle on={o.enabled} onChange={(v) => set({ enabled: v })} label="Join-to-create voice channels" description="Joining the trigger channel creates a personal voice channel for that member." />
      <div className="max-w-md">
        <IdField label="Trigger channel ID" value={o.triggerChannelId} onChange={(v) => set({ triggerChannelId: v ?? "" })} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-zinc-300 mb-3 pb-2 border-b border-white/[0.05]">{title}</h3>
      {children}
    </div>
  );
}

function MarkdownEditor({ label, value: rawValue, onChange, rows }: { label: string; value: string; onChange: (v: string) => void; rows: number }) {
  const value = rawValue ?? "";
  return (
    <div>
      <Label hint="Discord markdown: **bold**, *italic*, __underline__, `code`, # headings, > quotes">{label}</Label>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <TextArea value={value} onChange={onChange} rows={rows} />
        <div className="rounded-xl bg-[#313338] border border-white/[0.06] p-4 overflow-auto max-h-[420px]">
          <div className="text-[11px] text-zinc-500 mb-2">Preview in Discord</div>
          {value.trim() ? <DiscordMarkdown text={value} /> : <span className="text-sm text-zinc-600">Nothing to preview</span>}
        </div>
      </div>
    </div>
  );
}
