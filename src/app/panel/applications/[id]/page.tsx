"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Check,
  X,
  Clock,
  RotateCcw,
  Trash2,
  Loader2,
  Send,
  AlertTriangle,
} from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useToastNotification } from "@/components/landing/ToastContext";
import { StaffGate } from "@/components/panel/StaffGate";
import { PanelShell } from "@/components/panel/PanelShell";
import { reportStaffAuthExpired } from "@/lib/staff-session-client";
import {
  STATUS_OPTIONS,
  PLATFORM_OPTIONS,
  MODE_OPTIONS,
  HOURS_OPTIONS,
  LANGUAGE_OPTIONS,
  VC_MIC_OPTIONS,
  TENURE_OPTIONS,
  SCENARIO_QUESTIONS,
  formatApplicationId,
  labelFor,
  type ApplicationStatus,
} from "@/lib/staff-application-questions";
import type { staffApplications, staffApplicationNotes } from "@/lib/schema";

type AppRow = typeof staffApplications.$inferSelect;
type NoteRow = typeof staffApplicationNotes.$inferSelect;

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-500/10 border-amber-500/20 text-amber-400",
  accepted: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
  rejected: "bg-red-500/10 border-red-500/20 text-red-400",
  on_hold: "bg-sky-500/10 border-sky-500/20 text-sky-400",
};

const NAME_KEY = "nexcore_staff_display_name";

export default function ApplicationDetailPage() {
  return (
    <StaffGate>
      <PanelShell>
        <ApplicationDetail />
      </PanelShell>
    </StaffGate>
  );
}

function ApplicationDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { adminPasscode } = useSiteSettings();
  const { showToast } = useToastNotification();

  const [app, setApp] = useState<AppRow | null>(null);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [neighbors, setNeighbors] = useState<{ prevId: number | null; nextId: number | null }>({ prevId: null, nextId: null });
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [staffName, setStaffName] = useState("Staff");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      if (saved) setStaffName(saved);
    } catch {
      // Ignore
    }
  }, []);

  function updateStaffName(v: string) {
    setStaffName(v);
    try {
      localStorage.setItem(NAME_KEY, v);
    } catch {
      // Ignore
    }
  }

  const load = useCallback(async () => {
    if (!adminPasscode || !id) return;
    setLoading(true);
    setNotFound(false);
    try {
      const res = await fetch(`/api/apply/${id}`, { headers: { "x-staff-passcode": adminPasscode } });
      if (res.status === 401) {
        reportStaffAuthExpired();
        return;
      }
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showToast("Couldn't load", data.error || "Try refreshing the page.");
        return;
      }
      setApp(data.application);
      setNotes(data.notes ?? []);
      setNeighbors(data.neighbors ?? { prevId: null, nextId: null });
    } catch {
      showToast("Couldn't load", "Try refreshing the page.");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminPasscode, id]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(status: ApplicationStatus) {
    if (!adminPasscode || !app) return;
    if (!confirm(`Mark ${formatApplicationId(app.id)} as "${labelFor(STATUS_OPTIONS, status)}"?`)) return;
    setStatusLoading(true);
    try {
      const res = await fetch(`/api/apply/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: adminPasscode, status, reviewedBy: staffName }),
      });
      if (res.status === 401) {
        reportStaffAuthExpired();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setApp(data.application);
        const dm = data.application?.dmStatus as string | null | undefined;
        if (status === "accepted" && dm === "sent") {
          showToast("Accepted — DM sent", "The bot messaged them on Discord.");
        } else if (status === "accepted" && dm?.startsWith("failed")) {
          showToast("Accepted — DM couldn't be sent", dm.replace(/^failed:\s*/, "") + ". Message them yourself.");
        } else {
          showToast("Status updated", `${formatApplicationId(app.id)} is now ${labelFor(STATUS_OPTIONS, status)}.`);
        }
      } else {
        showToast("Couldn't update status", data.error || "Try again.");
      }
    } catch {
      showToast("Couldn't update status", "Network error.");
    } finally {
      setStatusLoading(false);
    }
  }

  async function addNote() {
    if (!adminPasscode || !app || !newNote.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/apply/${app.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: adminPasscode, adminName: staffName, note: newNote }),
      });
      if (res.status === 401) {
        reportStaffAuthExpired();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNotes((n) => [...n, data.note]);
        setNewNote("");
      } else {
        showToast("Couldn't save note", data.error || "Try again.");
      }
    } catch {
      showToast("Couldn't save note", "Network error.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDelete() {
    if (!adminPasscode || !app) return;
    if (!confirm(`Permanently delete ${formatApplicationId(app.id)}? This can't be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/apply/${app.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: adminPasscode, confirm: true }),
      });
      if (res.status === 401) {
        reportStaffAuthExpired();
        setDeleting(false);
        return;
      }
      if (res.ok) {
        showToast("Application deleted", `${formatApplicationId(app.id)} was removed.`);
        router.push("/panel/applications");
      } else {
        const data = await res.json().catch(() => ({}));
        showToast("Couldn't delete", data.error || "Try again.");
        setDeleting(false);
      }
    } catch {
      showToast("Couldn't delete", "Network error.");
      setDeleting(false);
    }
  }

  if (loading && !app) {
    return (
      <div className="flex items-center justify-center py-32 text-zinc-500">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (notFound || !app) {
    return (
      <div className="text-center py-24">
        <AlertTriangle className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400 text-sm mb-4">That application doesn&apos;t exist (it may have been deleted).</p>
        <Link href="/panel/applications" className="text-nx-brand-2 text-sm hover:underline">
          Back to all applications
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/panel/applications" className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-white transition-colors mb-4">
        <ArrowLeft className="w-3.5 h-3.5" />
        All applications
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium border ${STATUS_BADGE[app.status] ?? ""}`}>
              {labelFor(STATUS_OPTIONS, app.status)}
            </span>
            <span className="font-mono text-xs text-zinc-500">{formatApplicationId(app.id)}</span>
          </div>
          <h1 className="text-white text-2xl font-semibold">{app.minecraftIgn}</h1>
          <p className="text-zinc-500 text-sm mt-1">
            @{app.discordUsername} · {app.season} · Submitted {new Date(app.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={neighbors.prevId ? `/panel/applications/${neighbors.prevId}` : "#"}
            aria-disabled={!neighbors.prevId}
            className={`p-2 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 transition-colors ${
              neighbors.prevId ? "hover:bg-white/[0.08] hover:text-white" : "opacity-40 pointer-events-none"
            }`}
            title="Previous application"
          >
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <Link
            href={neighbors.nextId ? `/panel/applications/${neighbors.nextId}` : "#"}
            aria-disabled={!neighbors.nextId}
            className={`p-2 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 transition-colors ${
              neighbors.nextId ? "hover:bg-white/[0.08] hover:text-white" : "opacity-40 pointer-events-none"
            }`}
            title="Next application"
          >
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Status actions */}
      <div className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-5 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="text-xs text-zinc-500">
            {app.reviewedBy ? (
              <>
                Last reviewed by <span className="text-zinc-300">{app.reviewedBy}</span>
                {app.reviewedAt && <> on {new Date(app.reviewedAt).toLocaleString()}</>}
              </>
            ) : (
              "Not yet reviewed"
            )}
            <div className="mt-1">
              {!app.discordUserId ? (
                <span className="text-zinc-600">Submitted before Discord login — no bot DM possible.</span>
              ) : app.dmStatus === "sent" ? (
                <span className="text-emerald-400">Approval DM sent on Discord ✓</span>
              ) : app.dmStatus ? (
                <span className="text-amber-400">Approval DM failed ({app.dmStatus.replace(/^failed:\s*/, "")}) — message them yourself.</span>
              ) : (
                <span className="text-zinc-600">Logged in with Discord · bot will DM them when accepted.</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-zinc-500">Reviewing as</span>
            <input
              type="text"
              value={staffName}
              onChange={(e) => updateStaffName(e.target.value)}
              className="w-28 px-2 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs focus:outline-none focus:border-nx-brand/60"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => changeStatus("accepted")} disabled={statusLoading} icon={<Check className="w-3.5 h-3.5" />} tone="emerald">
            Accept
          </ActionButton>
          <ActionButton onClick={() => changeStatus("rejected")} disabled={statusLoading} icon={<X className="w-3.5 h-3.5" />} tone="red">
            Reject
          </ActionButton>
          <ActionButton onClick={() => changeStatus("on_hold")} disabled={statusLoading} icon={<Clock className="w-3.5 h-3.5" />} tone="sky">
            On hold
          </ActionButton>
          <ActionButton onClick={() => changeStatus("pending")} disabled={statusLoading} icon={<RotateCcw className="w-3.5 h-3.5" />} tone="zinc">
            Back to pending
          </ActionButton>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/15 border border-red-500/20 text-red-400 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
          >
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
        {/* Answers */}
        <div className="space-y-5">
          <AnswerSection title="Basic Info">
            <AnswerRow label="Discord username" value={app.discordUsername} />
            <AnswerRow label="Minecraft IGN" value={app.minecraftIgn} />
            <AnswerRow label="Age" value={app.age} />
            <AnswerRow label="Platform" value={labelFor(PLATFORM_OPTIONS, app.platform)} />
            <AnswerRow label="Modes" value={((app.modes as string[]) ?? []).map((m) => labelFor(MODE_OPTIONS, m)).join(", ")} />
            <AnswerRow label="Daily active hours" value={labelFor(HOURS_OPTIONS, app.dailyActiveHours)} />
            <AnswerRow label="Available time slot" value={app.timeSlot} />
            <AnswerRow label="Languages" value={((app.languages as string[]) ?? []).map((l) => labelFor(LANGUAGE_OPTIONS, l)).join(", ")} />
            <AnswerRow label="Can join VC with a mic?" value={labelFor(VC_MIC_OPTIONS, app.vcMic)} />
          </AnswerSection>

          <AnswerSection title="Experience">
            <AnswerRow label="Previous staff experience" value={app.previousExperience} />
            <AnswerRow label="Knowledge of staff commands/plugins" value={`${app.skillScale} / 5`} />
            <AnswerRow label="Time on NexCoreMC" value={labelFor(TENURE_OPTIONS, app.tenure)} />
          </AnswerSection>

          <AnswerSection title="Scenarios">
            <AnswerRow label={SCENARIO_QUESTIONS[0]} value={app.scenario1} />
            <AnswerRow label={SCENARIO_QUESTIONS[1]} value={app.scenario2} />
            <AnswerRow label={SCENARIO_QUESTIONS[2]} value={app.scenario3} />
            <AnswerRow label={SCENARIO_QUESTIONS[3]} value={app.scenario4} />
            <AnswerRow label={SCENARIO_QUESTIONS[4]} value={app.scenario5} />
            <AnswerRow label={SCENARIO_QUESTIONS[5]} value={app.scenario6} />
            <AnswerRow label={SCENARIO_QUESTIONS[6]} value={app.scenario7} />
          </AnswerSection>

          <AnswerSection title="About You">
            <AnswerRow label="Why NexCoreMC? / What would you improve?" value={app.whyNexcore} />
            <AnswerRow label="What makes you different?" value={app.whatMakesYouDifferent} />
            {app.anythingElse?.trim() && <AnswerRow label="Anything else" value={app.anythingElse} />}
            <AnswerRow label="Confirmed answers are their own" value={app.antiAiConfirmed ? "Yes" : "No"} />
          </AnswerSection>
        </div>

        {/* Notes */}
        <div>
          <div className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-5 sticky top-32">
            <h3 className="text-white font-semibold text-sm mb-1">Internal notes</h3>
            <p className="text-zinc-500 text-xs mb-4">Visible only to staff — never shown to the applicant.</p>

            <div className="space-y-3 mb-4 max-h-[360px] overflow-y-auto">
              {notes.length === 0 && <p className="text-zinc-600 text-xs">No notes yet.</p>}
              {notes.map((note) => (
                <div key={note.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-zinc-300">{note.adminName}</span>
                    <span className="text-[11px] text-zinc-600">{new Date(note.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-zinc-400 whitespace-pre-wrap break-words">{note.note}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a note for other staff..."
                rows={3}
                className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs placeholder-zinc-600 focus:outline-none focus:border-nx-brand/60 transition-colors resize-none"
              />
              <button
                onClick={addNote}
                disabled={savingNote || !newNote.trim()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-nx-brand hover:bg-nx-brand-2 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {savingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Add note
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnswerSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-6">
      <h3 className="text-white font-semibold text-[15px] mb-4 pb-4 border-b border-white/[0.06]">{title}</h3>
      <div>{children}</div>
    </motion.section>
  );
}

function AnswerRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-3 first:pt-0 border-b border-white/[0.06] last:border-b-0">
      <div className="text-xs text-zinc-500 mb-1">{label}</div>
      <div className="text-sm text-zinc-200 whitespace-pre-wrap break-words leading-relaxed">{value}</div>
    </div>
  );
}

const TONE_CLASSES: Record<string, string> = {
  emerald: "bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/20 text-emerald-400",
  red: "bg-red-500/10 hover:bg-red-500/15 border-red-500/20 text-red-400",
  sky: "bg-sky-500/10 hover:bg-sky-500/15 border-sky-500/20 text-sky-400",
  zinc: "bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-300",
};

function ActionButton({
  children,
  onClick,
  disabled,
  icon,
  tone,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
  tone: keyof typeof TONE_CLASSES;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${TONE_CLASSES[tone]}`}
    >
      {icon}
      {children}
    </button>
  );
}
