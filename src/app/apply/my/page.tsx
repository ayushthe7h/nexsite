"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Clock, Send, Users, X, PartyPopper, FilePlus, Loader2 } from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useDiscordUser, DiscordLoginCard, AccountBar } from "@/components/apply/DiscordAuth";

interface MyApplication {
  id: number;
  applicationId: string;
  season: string;
  status: "pending" | "accepted" | "rejected" | "on_hold" | string;
  minecraftIgn: string;
  createdAt: string;
  reviewedAt: string | null;
}

export default function MyApplicationsPage() {
  const { settings } = useSiteSettings();
  const auth = useDiscordUser();
  const [apps, setApps] = useState<MyApplication[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!auth.user) return;
    let cancelled = false;
    fetch("/api/apply/mine", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) setError(data.error || "Couldn't load your applications.");
        else setApps(data.applications ?? []);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't reach the server — check your connection.");
      });
    return () => {
      cancelled = true;
    };
  }, [auth.user]);

  if (auth.loading) return <div className="pt-32 pb-24 min-h-[85vh] bg-nx-page" />;

  if (!auth.user) {
    return (
      <DiscordLoginCard
        next="/apply/my"
        title="Log in to see your applications"
        message="Log in with the Discord account you applied with to see the status of your staff application."
      />
    );
  }

  const hasCurrentSeason = apps?.some((a) => a.season === settings.currentSeason);

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 bg-nx-page min-h-screen relative">
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-nx-brand/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-3xl mx-auto relative">
        <div className="text-center mb-6">
          <h1 className="text-3xl sm:text-[2.25rem] font-bold text-white font-['Chakra_Petch'] tracking-tight mb-2">My applications</h1>
          <p className="text-zinc-500 text-sm">Follow your NexCoreMC staff application from submission to decision.</p>
        </div>

        <AccountBar user={auth.user} onLogout={auth.logout} showMyApplications={false} />

        {error && <p className="text-center text-sm text-red-400 mb-6">{error}</p>}

        {!apps && !error && (
          <div className="flex justify-center py-16 text-zinc-500">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        )}

        {apps && apps.length === 0 && (
          <div className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-10 text-center">
            <FilePlus className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
            <p className="text-white font-medium mb-1">No applications yet</p>
            <p className="text-zinc-500 text-sm mb-5">You haven&apos;t applied with this Discord account.</p>
            {settings.staffApplicationsOpen && (
              <Link href="/apply" className="inline-flex px-5 py-2.5 rounded-xl bg-nx-brand hover:bg-nx-brand-2 text-white text-sm font-semibold transition-colors">
                Apply for staff
              </Link>
            )}
          </div>
        )}

        <div className="space-y-5">
          {apps?.map((app) => (
            <ApplicationTracker key={app.id} app={app} />
          ))}
        </div>

        {apps && apps.length > 0 && !hasCurrentSeason && settings.staffApplicationsOpen && (
          <div className="text-center mt-8">
            <Link href="/apply" className="inline-flex px-5 py-2.5 rounded-xl bg-nx-brand hover:bg-nx-brand-2 text-white text-sm font-semibold transition-colors">
              Apply for {settings.currentSeason}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Horizontal status tracker
// ---------------------------------------------------------------------------

type StepState = "done" | "active" | "upcoming" | "approved" | "rejected";

function ApplicationTracker({ app }: { app: MyApplication }) {
  const decided = app.status === "accepted" || app.status === "rejected";

  const steps: { label: string; hint: string; icon: React.ReactNode; state: StepState }[] = [
    { label: "Submitted", hint: formatDate(app.createdAt), icon: <Check className="w-4 h-4" />, state: "done" },
    { label: "Sent to staff", hint: "Received", icon: <Send className="w-4 h-4" />, state: "done" },
    {
      label: "Staff reviewing",
      hint: decided ? "Reviewed" : app.status === "on_hold" ? "On hold" : "Takes 1–2 days",
      icon: <Users className="w-4 h-4" />,
      state: decided ? "done" : "active",
    },
    {
      label: app.status === "accepted" ? "Approved" : app.status === "rejected" ? "Rejected" : "Decision",
      hint: decided && app.reviewedAt ? formatDate(app.reviewedAt) : "Approved or rejected",
      icon: app.status === "accepted" ? <PartyPopper className="w-4 h-4" /> : app.status === "rejected" ? <X className="w-4 h-4" /> : <Clock className="w-4 h-4" />,
      state: app.status === "accepted" ? "approved" : app.status === "rejected" ? "rejected" : "upcoming",
    },
  ];

  const message =
    app.status === "accepted"
      ? { tone: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", text: "🎉 You've been selected! Check your Discord DMs — our bot has messaged you with the next steps." }
      : app.status === "rejected"
        ? { tone: "text-red-400 bg-red-500/10 border-red-500/20", text: "You weren't selected this time. Thank you for applying — you're welcome to apply again next season." }
        : app.status === "on_hold"
          ? { tone: "text-sky-400 bg-sky-500/10 border-sky-500/20", text: "Your application is on hold — staff need a little more time to decide. No need to do anything." }
          : { tone: "text-amber-400 bg-amber-500/10 border-amber-500/20", text: "Our staff are reviewing your application. This usually takes 1–2 days — please don't DM staff about it." };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-7">
        <div>
          <div className="text-white font-semibold">{app.season} staff application</div>
          <div className="text-xs text-zinc-500 mt-0.5">
            <span className="font-mono">{app.applicationId}</span> · IGN {app.minecraftIgn}
          </div>
        </div>
      </div>

      {/* Tracker */}
      <ol className="grid grid-cols-4 mb-7" aria-label="Application progress">
        {steps.map((step, i) => (
          <li key={step.label} className="relative flex flex-col items-center text-center px-1">
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute top-5 right-1/2 w-full h-0.5 -translate-y-1/2 ${
                  step.state === "upcoming" ? "bg-white/10" : step.state === "rejected" ? "bg-red-500/60" : step.state === "approved" ? "bg-emerald-500/70" : "bg-nx-brand"
                }`}
              />
            )}
            <span
              className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 ${stepCircle(step.state)}`}
              aria-current={step.state === "active" ? "step" : undefined}
            >
              {step.state === "active" ? (
                <span className="relative flex items-center justify-center">
                  <span className="absolute w-8 h-8 rounded-full bg-amber-400/20 animate-ping motion-reduce:hidden" />
                  {step.icon}
                </span>
              ) : (
                step.icon
              )}
            </span>
            <span className={`mt-2.5 text-xs sm:text-sm font-medium ${stepLabel(step.state)}`}>{step.label}</span>
            <span className="mt-0.5 text-[10px] sm:text-[11px] text-zinc-500">{step.hint}</span>
          </li>
        ))}
      </ol>

      <div className={`rounded-xl border px-4 py-3 text-sm ${message.tone}`}>{message.text}</div>
    </motion.div>
  );
}

function stepCircle(state: StepState): string {
  switch (state) {
    case "done":
      return "bg-nx-brand border-nx-brand text-white [--color-white:#fff]";
    case "active":
      return "bg-amber-500/15 border-amber-400 text-amber-400";
    case "approved":
      return "bg-emerald-500 border-emerald-500 text-white [--color-white:#fff]";
    case "rejected":
      return "bg-red-500 border-red-500 text-white [--color-white:#fff]";
    default:
      return "bg-nx-panel border-white/15 text-zinc-500";
  }
}

function stepLabel(state: StepState): string {
  if (state === "approved") return "text-emerald-400";
  if (state === "rejected") return "text-red-400";
  if (state === "upcoming") return "text-zinc-500";
  return "text-white";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
