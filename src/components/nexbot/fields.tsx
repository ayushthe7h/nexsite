"use client";

// Form building blocks for the NexBot control panel. Colours are the
// bot's own branding (cyan #00D2FF, blurple #5865F2, Discord dark
// #2B2D31), scoped to the .nexbot-scope wrapper so the panel stays dark
// even when the rest of the site is on the pink light theme.
import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ImageOff, Loader2, Save, X, Check, AlertTriangle } from "lucide-react";

export const NB = {
  cyan: "#00D2FF",
  blurple: "#5865F2",
  success: "#00FFAA",
  error: "#FF4444",
  warning: "#FFAA00",
  purple: "#9B59B6",
};

const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-[#1E1F22] border border-white/[0.08] text-white text-sm placeholder-zinc-600 outline-none transition-[border-color,box-shadow] focus:border-[#00D2FF]/70 focus:shadow-[0_0_0_3px_rgba(0,210,255,0.15)]";

export function Label({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-1.5">
      <span className="text-[13px] font-medium text-zinc-200">{children}</span>
      {hint && <span className="block text-[11px] text-zinc-500 mt-0.5">{hint}</span>}
    </div>
  );
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <Label hint={hint}>{label}</Label>
      {children}
    </label>
  );
}

export function TextInput({
  value,
  onChange,
  placeholder,
  mono,
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  type?: "text" | "url";
}) {
  return (
    <input
      type={type}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      spellCheck={false}
      className={`${inputCls} ${mono ? "font-mono text-[13px]" : ""}`}
    />
  );
}

export function NumberInput({ value, onChange, min, placeholder }: { value: number; onChange: (v: number) => void; min?: number; placeholder?: string }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      value={Number.isFinite(value) ? value : ""}
      min={min}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === "" ? 0 : Math.trunc(Number(e.target.value)))}
      className={`${inputCls} font-mono text-[13px]`}
    />
  );
}

export function TextArea({ value, onChange, rows = 6, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return (
    <textarea
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      spellCheck={false}
      className={`${inputCls} font-mono text-[13px] leading-relaxed resize-y min-h-[120px]`}
    />
  );
}

const ID_HINT = "Right-click the channel/role in Discord → Copy ID (Developer Mode must be on)";

// Discord snowflake ID (channel / role / category).
export function IdField({ label, value, onChange, nullable }: { label: string; value: string | null; onChange: (v: string | null) => void; nullable?: boolean }) {
  const v = value ?? "";
  const bad = v !== "" && !/^\d{15,22}$/.test(v.trim());
  return (
    <label className="block">
      <Label hint={ID_HINT}>{label}</Label>
      <input
        value={v}
        onChange={(e) => {
          const next = e.target.value.replace(/\s+/g, "");
          onChange(nullable && next === "" ? null : next);
        }}
        placeholder={nullable ? "Leave empty for none" : "e.g. 1234567890123456"}
        inputMode="numeric"
        spellCheck={false}
        className={`${inputCls} font-mono text-[13px] ${bad ? "!border-[#FFAA00]/60" : ""}`}
      />
      {bad && <span className="block mt-1 text-[11px] text-[#FFAA00]">That doesn&apos;t look like a Discord ID — they&apos;re 17–20 digits.</span>}
    </label>
  );
}

export function Toggle({ on, onChange, label, description }: { on: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#1E1F22] border border-white/[0.06]">
      <div className="min-w-0">
        <div className="text-sm font-medium text-white">{label}</div>
        {description && <div className="text-xs text-zinc-500 mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={`relative w-12 h-7 rounded-full shrink-0 transition-colors cursor-pointer ${on ? "bg-[#00D2FF]" : "bg-white/10"}`}
        style={on ? { boxShadow: "0 0 18px rgba(0,210,255,0.45)" } : undefined}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 600, damping: 32 }}
          className={`absolute top-1 w-5 h-5 rounded-full bg-white ${on ? "right-1" : "left-1"}`}
        />
      </button>
    </div>
  );
}

// URL input with a live preview of the image.
export function ImageUrlField({ label, value: rawValue, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const value = rawValue ?? "";
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [value]);
  return (
    <div>
      <Field label={label}>
        <TextInput type="url" value={value} onChange={onChange} placeholder="https://…" mono />
      </Field>
      <div className="mt-2.5 rounded-xl border border-white/[0.06] bg-[#1E1F22] h-36 overflow-hidden flex items-center justify-center">
        {value && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={`${label} preview`} onError={() => setBroken(true)} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-zinc-600">
            <ImageOff className="w-3.5 h-3.5" />
            {value ? "Couldn't load that image" : "No image set"}
          </span>
        )}
      </div>
    </div>
  );
}

// URL input (nullable) with a <video> preview.
export function VideoUrlField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div className="rounded-2xl bg-[#2B2D31] border border-white/[0.06] p-4">
      <Field label={label}>
        <TextInput type="url" value={value ?? ""} onChange={(v) => onChange(v.trim() === "" ? null : v)} placeholder="https://cdn.discordapp.com/…/video.mp4" mono />
      </Field>
      <div className="mt-3 rounded-xl overflow-hidden bg-black/40 aspect-video flex items-center justify-center">
        {value ? (
          <video key={value} src={value} controls muted playsInline preload="metadata" className="w-full h-full object-contain" />
        ) : (
          <span className="text-xs text-zinc-600">No video set</span>
        )}
      </div>
    </div>
  );
}

// Chip list of role IDs: type an ID, press Enter or comma.
export function TagInput({ values: rawValues, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const values = Array.isArray(rawValues) ? rawValues : [];
  const [draft, setDraft] = useState("");
  const [warn, setWarn] = useState("");
  const add = (raw: string) => {
    const ids = raw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    if (ids.length === 0) return;
    const bad = ids.find((id) => !/^\d{15,22}$/.test(id));
    if (bad) {
      setWarn(`"${bad}" doesn't look like a role ID — they're 17–20 digits.`);
      return;
    }
    const next = [...values];
    for (const id of ids) if (!next.includes(id)) next.push(id);
    onChange(next);
    setDraft("");
    setWarn("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-[#1E1F22] border border-white/[0.08] focus-within:border-[#00D2FF]/70 min-h-[52px]">
        <AnimatePresence initial={false}>
          {values.map((id) => (
            <motion.span
              key={id}
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-lg bg-[#00D2FF]/10 border border-[#00D2FF]/25 text-[#7FE6FF] font-mono text-xs"
            >
              {id}
              <button type="button" onClick={() => onChange(values.filter((v) => v !== id))} aria-label={`Remove ${id}`} className="p-0.5 rounded hover:bg-white/10 cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={() => draft && add(draft)}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (/[\s,]/.test(text.trim())) {
              e.preventDefault();
              add(text);
            }
          }}
          placeholder={values.length ? "Add another role ID…" : "Paste a role ID and press Enter"}
          inputMode="numeric"
          className="flex-1 min-w-[180px] bg-transparent outline-none text-sm text-white placeholder-zinc-600 font-mono px-1"
        />
      </div>
      <p className={`mt-1.5 text-[11px] ${warn ? "text-[#FFAA00]" : "text-zinc-500"}`}>{warn || ID_HINT}</p>
    </div>
  );
}

// Small, safe renderer for Discord-style markdown (bold, italic,
// underline, strike, inline code, headings, block quotes, lists). Builds
// React elements - never injects raw HTML.
export function DiscordMarkdown({ text }: { text: string }) {
  const lines = (text ?? "").split("\n");
  return (
    <div className="text-[13.5px] leading-relaxed text-zinc-200 break-words">
      {lines.map((line, i) => {
        if (/^###\s+/.test(line)) return <div key={i} className="text-base font-bold text-white mt-2">{inline(line.replace(/^###\s+/, ""))}</div>;
        if (/^##\s+/.test(line)) return <div key={i} className="text-lg font-bold text-white mt-2">{inline(line.replace(/^##\s+/, ""))}</div>;
        if (/^#\s+/.test(line)) return <div key={i} className="text-xl font-bold text-white mt-2">{inline(line.replace(/^#\s+/, ""))}</div>;
        if (/^>\s?/.test(line))
          return (
            <div key={i} className="border-l-4 border-zinc-600 pl-3">
              {inline(line.replace(/^>\s?/, ""))}
            </div>
          );
        if (/^\s*[-*]\s+/.test(line))
          return (
            <div key={i} className="pl-4 relative">
              <span className="absolute left-1">•</span>
              {inline(line.replace(/^\s*[-*]\s+/, ""))}
            </div>
          );
        if (line.trim() === "") return <div key={i} className="h-3" />;
        return <div key={i}>{inline(line)}</div>;
      })}
    </div>
  );
}

const INLINE = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|https?:\/\/[^\s)]+)/g;

function inline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("***")) out.push(<strong key={k++}><em>{t.slice(3, -3)}</em></strong>);
    else if (t.startsWith("**")) out.push(<strong key={k++} className="font-bold text-white">{t.slice(2, -2)}</strong>);
    else if (t.startsWith("__")) out.push(<u key={k++}>{t.slice(2, -2)}</u>);
    else if (t.startsWith("~~")) out.push(<s key={k++}>{t.slice(2, -2)}</s>);
    else if (t.startsWith("`")) out.push(<code key={k++} className="px-1 py-0.5 rounded bg-black/40 font-mono text-[12.5px]">{t.slice(1, -1)}</code>);
    else if (t.startsWith("http")) out.push(<span key={k++} className="text-[#00A8FC]">{t}</span>);
    else out.push(<em key={k++}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Section card with a title and its own Save button + inline error.
export function SectionCard({
  title,
  description,
  icon,
  saving,
  error,
  dirty,
  onSave,
  children,
  accent = NB.cyan,
}: {
  title: string;
  description?: string;
  icon: React.ReactNode;
  saving: boolean;
  error?: string | null;
  dirty: boolean;
  onSave: () => void;
  children: React.ReactNode;
  accent?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="rounded-2xl bg-[#2B2D31]/80 border border-white/[0.06] backdrop-blur-sm"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 p-5 sm:p-6 border-b border-white/[0.06]">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `${accent}1A`, color: accent, boxShadow: `0 0 24px ${accent}22` }}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h2 className="text-white font-semibold text-lg font-['Chakra_Petch'] tracking-wide">{title}</h2>
            {description && <p className="text-zinc-500 text-[13px] mt-0.5">{description}</p>}
          </div>
        </div>
        <SaveButton saving={saving} dirty={dirty} onClick={onSave} />
      </header>
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mx-5 sm:mx-6 mt-5 p-3 rounded-xl bg-[#FF4444]/10 border border-[#FF4444]/25 text-[#FF7A7A] text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="p-5 sm:p-6">{children}</div>
    </motion.section>
  );
}

function SaveButton({ saving, dirty, onClick }: { saving: boolean; dirty: boolean; onClick: () => void }) {
  const [justSaved, setJustSaved] = useState(false);
  const wasSaving = useRef(false);
  useEffect(() => {
    if (wasSaving.current && !saving && !dirty) {
      setJustSaved(true);
      const t = setTimeout(() => setJustSaved(false), 1800);
      wasSaving.current = saving;
      return () => clearTimeout(t);
    }
    wasSaving.current = saving;
  }, [saving, dirty]);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      className={`group relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer disabled:cursor-wait overflow-hidden ${
        dirty ? "bg-[#00D2FF] text-[#06222B] shadow-[0_0_24px_rgba(0,210,255,0.35)] hover:shadow-[0_0_32px_rgba(0,210,255,0.55)]" : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]"
      }`}
    >
      {dirty && !saving && (
        <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      )}
      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : justSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
      <span className="relative">{saving ? "Saving…" : justSaved ? "Saved" : dirty ? "Save changes" : "Save"}</span>
    </button>
  );
}
