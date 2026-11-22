"use client";

// Shared form primitives for the /apply multi-step form - deliberately
// built from the same raw Tailwind classes used throughout /panel
// (bg-white/[0.04], border-white/10, rounded-xl, focus:border-[#ff2e2e]/60)
// rather than the project's unused shadcn ui/ primitives, so these fields
// look like they were always part of the site.
import React, { useEffect, useRef } from "react";
import { Check } from "lucide-react";

export function FieldLabel({ children, required = true }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="text-sm text-zinc-300 font-medium block mb-2">
      {children}
      {!required && <span className="text-zinc-500 font-normal"> (optional)</span>}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-red-400">{message}</p>;
}

const inputBase =
  "w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border text-white text-sm placeholder-zinc-600 focus:outline-none transition-colors";

function borderClass(error?: boolean) {
  return error ? "border-red-500/50 focus:border-red-500/70" : "border-white/10 focus:border-[#ff2e2e]/60";
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = "text",
  error,
  ...rest
}: {
  value: string | number;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "number";
  error?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "type" | "placeholder">) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`${inputBase} ${borderClass(error)}`}
      {...rest}
    />
  );
}

export function SelectInput({
  value,
  onChange,
  options,
  placeholder,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputBase} ${borderClass(error)} appearance-none cursor-pointer`}
    >
      {placeholder && (
        <option value="" disabled className="bg-[#111114]">
          {placeholder}
        </option>
      )}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-[#111114]">
          {opt.label}
        </option>
      ))}
    </select>
  );
}

// Single-select pill group - for true radios (Platform, VC/mic).
export function PillRadioGroup({
  options,
  value,
  onChange,
  error,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  error?: boolean;
}) {
  return (
    <div className={`flex flex-wrap gap-2 ${error ? "rounded-xl ring-1 ring-red-500/40 p-1" : ""}`}>
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer border ${
              active
                ? "border-[#ff2e2e] bg-[#ff2e2e]/10 text-white"
                : "border-white/10 bg-transparent text-zinc-400 hover:text-white hover:border-white/20"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// Multi-select pill group - for checkboxes (Modes, Languages). `value` is
// the array of currently-selected option values.
export function PillCheckboxGroup({
  options,
  value,
  onChange,
  error,
}: {
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  error?: boolean;
}) {
  const toggle = (v: string) => {
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  return (
    <div className={`flex flex-wrap gap-2 ${error ? "rounded-xl ring-1 ring-red-500/40 p-1" : ""}`}>
      {options.map((opt) => {
        const active = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => toggle(opt.value)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer border ${
              active
                ? "border-[#ff2e2e] bg-[#ff2e2e]/10 text-white"
                : "border-white/10 bg-transparent text-zinc-400 hover:text-white hover:border-white/20"
            }`}
          >
            {active && <Check className="w-3.5 h-3.5" />}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// 1-5 clickable scale - "Knowledge of staff commands/plugins".
export function SkillScalePicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value >= n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            aria-label={`${n} out of 5`}
            className={`w-11 h-11 rounded-xl text-sm font-semibold transition-colors cursor-pointer border ${
              active
                ? "border-[#ff2e2e] bg-[#ff2e2e]/15 text-white"
                : "border-white/10 bg-white/[0.02] text-zinc-500 hover:text-white hover:border-white/20"
            }`}
          >
            {n}
          </button>
        );
      })}
      <span className="ml-2 text-xs text-zinc-500">1 = none, 5 = very confident</span>
    </div>
  );
}

// Auto-growing textarea with a live character counter. `allowNone` lets a
// field (previous staff experience) satisfy the minimum by literally
// answering "None".
export function AutoGrowTextarea({
  value,
  onChange,
  placeholder,
  minLength = 0,
  allowNone = false,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minLength?: number;
  allowNone?: boolean;
  error?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const trimmed = value.trim();
  const count = trimmed.length;
  const satisfiedByNone = allowNone && trimmed.toLowerCase() === "none";
  const met = minLength === 0 || satisfiedByNone || count >= minLength;

  return (
    <div>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className={`${inputBase} ${borderClass(error)} resize-none overflow-hidden leading-relaxed`}
      />
      {minLength > 0 && (
        <div className={`mt-1.5 text-right text-[11px] ${met ? "text-zinc-500" : "text-amber-400"}`}>
          {satisfiedByNone ? '"None" is OK here' : `${count} / ${minLength} characters minimum`}
        </div>
      )}
    </div>
  );
}
