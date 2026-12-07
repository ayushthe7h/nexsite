"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, Download, ChevronLeft, ChevronRight, ArrowUpDown, Loader2, Inbox } from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useToastNotification } from "@/components/landing/ToastContext";
import { StaffGate } from "@/components/panel/StaffGate";
import { PanelShell } from "@/components/panel/PanelShell";
import { reportStaffAuthExpired } from "@/lib/staff-session-client";
import {
  STATUS_OPTIONS,
  PLATFORM_OPTIONS,
  HOURS_OPTIONS,
  formatApplicationId,
  labelFor,
} from "@/lib/staff-application-questions";
import type { staffApplications } from "@/lib/schema";

type AppRow = typeof staffApplications.$inferSelect;

const PAGE_SIZE = 20;

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-500/10 border-amber-500/20 text-amber-400",
  accepted: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
  rejected: "bg-red-500/10 border-red-500/20 text-red-400",
  on_hold: "bg-sky-500/10 border-sky-500/20 text-sky-400",
};

interface Filters {
  q: string;
  status: string;
  platform: string;
  season: string;
  hours: string;
  from: string;
  to: string;
  sort: "newest" | "oldest";
}

const EMPTY_FILTERS: Filters = { q: "", status: "", platform: "", season: "", hours: "", from: "", to: "", sort: "newest" };

function buildParams(filters: Filters, extra: Record<string, string> = {}): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.platform) params.set("platform", filters.platform);
  if (filters.season) params.set("season", filters.season);
  if (filters.hours) params.set("hours", filters.hours);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  params.set("sort", filters.sort);
  for (const [k, v] of Object.entries(extra)) params.set(k, v);
  return params;
}

export default function ApplicationsListPage() {
  return (
    <StaffGate>
      <PanelShell>
        <ApplicationsList />
      </PanelShell>
    </StaffGate>
  );
}

function ApplicationsList() {
  const { adminPasscode } = useSiteSettings();
  const { showToast } = useToastNotification();

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AppRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    setPage(1);
  }, [filters.q, filters.status, filters.platform, filters.season, filters.hours, filters.from, filters.to, filters.sort]);

  useEffect(() => {
    if (!adminPasscode) return;
    let cancelled = false;
    setLoading(true);
    const params = buildParams(filters, { page: String(page), pageSize: String(PAGE_SIZE) });
    const timer = setTimeout(() => {
      fetch(`/api/apply?${params.toString()}`, { headers: { "x-staff-passcode": adminPasscode } })
        .then(async (res) => {
          const json = await res.json().catch(() => ({}));
          if (cancelled) return;
          if (res.status === 401) {
            reportStaffAuthExpired();
            return;
          }
          if (!res.ok) {
            setLoadError(json.error || "Couldn't load applications.");
            setRows([]);
            setTotal(0);
            return;
          }
          setLoadError("");
          setRows(json.applications ?? []);
          setTotal(json.total ?? 0);
        })
        .catch(() => {
          if (!cancelled) {
            setLoadError("Couldn't reach the server — check your connection.");
            setRows([]);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [adminPasscode, filters, page]);

  async function handleExport() {
    if (!adminPasscode) return;
    setExporting(true);
    try {
      const params = buildParams(filters);
      const res = await fetch(`/api/apply/export?${params.toString()}`, { headers: { "x-staff-passcode": adminPasscode } });
      if (res.status === 401) {
        reportStaffAuthExpired();
        return;
      }
      if (!res.ok) {
        showToast("Export failed", "Try again in a moment.");
        return;
      }
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = match?.[1] || "staff-applications.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Export ready", "Your CSV download should start automatically.");
    } catch {
      showToast("Export failed", "Couldn't reach the server.");
    } finally {
      setExporting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <div className="text-xs text-zinc-600 mb-2 hidden sm:block">NexCoreMC / Staff / Staff Applications</div>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h1 className="text-white text-2xl font-semibold mb-1.5">Staff applications</h1>
          <p className="text-zinc-500 text-sm">{total} submission{total === 1 ? "" : "s"} matching the current filters.</p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
        >
          {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-4 sm:p-5 mb-5">
        <div className="flex flex-col sm:flex-row gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="Search by Discord, IGN, or App ID (e.g. NC-00042)"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-sm placeholder-zinc-600 focus:outline-none focus:border-nx-brand/60 transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, sort: f.sort === "newest" ? "oldest" : "newest" }))}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-sm transition-colors cursor-pointer shrink-0"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {filters.sort === "newest" ? "Newest first" : "Oldest first"}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <FilterSelect
            value={filters.status}
            onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
            placeholder="All statuses"
            options={STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
          <FilterSelect
            value={filters.platform}
            onChange={(v) => setFilters((f) => ({ ...f, platform: v }))}
            placeholder="All platforms"
            options={PLATFORM_OPTIONS}
          />
          <FilterSelect
            value={filters.hours}
            onChange={(v) => setFilters((f) => ({ ...f, hours: v }))}
            placeholder="Any active hours"
            options={HOURS_OPTIONS}
          />
          <input
            type="text"
            value={filters.season}
            onChange={(e) => setFilters((f) => ({ ...f, season: e.target.value }))}
            placeholder="Season (e.g. Season 1)"
            className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-nx-brand/60 transition-colors"
          />
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
              className="w-full px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-nx-brand/60 transition-colors [color-scheme:dark]"
              title="From date"
            />
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
              className="w-full px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-nx-brand/60 transition-colors [color-scheme:dark]"
              title="To date"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      {loading && !rows && (
        <div className="flex items-center justify-center py-20 text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      )}

      {loadError && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{loadError}</div>
      )}

      {rows && rows.length === 0 && !loadError && (
        <div className="flex flex-col items-center justify-center py-20 text-center text-zinc-500 rounded-2xl bg-nx-panel/90 border border-white/[0.08]">
          <Inbox className="w-8 h-8 mb-3 opacity-50" />
          <p className="text-sm">No applications match these filters.</p>
        </div>
      )}

      {rows && rows.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
          {rows.map((app) => (
            <Link
              key={app.id}
              href={`/panel/applications/${app.id}`}
              className="flex flex-wrap items-center gap-3 sm:gap-4 p-4 rounded-xl bg-nx-panel/90 border border-white/[0.08] hover:border-white/20 transition-colors"
            >
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border shrink-0 ${STATUS_BADGE[app.status] ?? "bg-white/[0.04] border-white/10 text-zinc-300"}`}>
                {labelFor(STATUS_OPTIONS, app.status)}
              </span>
              <span className="font-mono text-xs text-zinc-500 shrink-0">{formatApplicationId(app.id)}</span>
              <span className="text-white text-sm font-medium shrink-0">{app.minecraftIgn}</span>
              <span className="text-zinc-500 text-xs shrink-0">@{app.discordUsername}</span>
              <span className="hidden sm:inline text-zinc-500 text-xs shrink-0">Age {app.age}</span>
              <span className="hidden lg:inline text-zinc-500 text-xs shrink-0">{labelFor(PLATFORM_OPTIONS, app.platform)}</span>
              <span className="hidden lg:inline text-zinc-500 text-xs shrink-0">{labelFor(HOURS_OPTIONS, app.dailyActiveHours)}</span>
              <span className="ml-auto text-zinc-600 text-xs shrink-0">{new Date(app.createdAt).toLocaleDateString()}</span>
            </Link>
          ))}
        </motion.div>
      )}

      {/* Pagination */}
      {rows && rows.length > 0 && (
        <div className="flex items-center justify-between mt-5">
          <span className="text-xs text-zinc-500">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-zinc-300 text-xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-zinc-300 text-xs transition-colors cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-nx-brand/60 transition-colors appearance-none cursor-pointer"
    >
      <option value="" className="bg-nx-panel">
        {placeholder}
      </option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-nx-panel">
          {opt.label}
        </option>
      ))}
    </select>
  );
}
