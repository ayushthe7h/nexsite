"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  MessageCircle,
  Pencil,
  PartyPopper,
  Lock,
  Users,
  FileText,
} from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useToastNotification } from "@/components/landing/ToastContext";
import confetti from "canvas-confetti";
import { useDiscordUser, DiscordLoginCard, AccountBar, type DiscordUser } from "@/components/apply/DiscordAuth";
import {
  APPLICATION_GUIDELINES,
  STEP_TITLES,
  PLATFORM_OPTIONS,
  MODE_OPTIONS,
  HOURS_OPTIONS,
  LANGUAGE_OPTIONS,
  VC_MIC_OPTIONS,
  TENURE_OPTIONS,
  SCENARIO_QUESTIONS,
  MIN_PARAGRAPH_LENGTH,
  EMPTY_ANSWERS,
  type ApplicationAnswers,
  isValidDiscordUsername,
  isValidIgn,
  isValidAge,
  isValidParagraph,
  isValidShortText,
  isValidSkillScale,
  labelFor,
} from "@/lib/staff-application-questions";
import {
  FieldLabel,
  FieldError,
  TextInput,
  SelectInput,
  PillRadioGroup,
  PillCheckboxGroup,
  SkillScalePicker,
  AutoGrowTextarea,
} from "@/components/apply/FormFields";

const DRAFT_KEY = "nexcore_apply_draft_v1";
const SCENARIO_KEYS = ["scenario1", "scenario2", "scenario3", "scenario4", "scenario5", "scenario6", "scenario7"] as const;

type Errors = Partial<Record<keyof ApplicationAnswers, string>>;

// ===========================================================================
// Page
// ===========================================================================

export default function ApplyPage() {
  const { settings } = useSiteSettings();
  const { showToast } = useToastNotification();

  const [hydrated, setHydrated] = useState(false);
  const [answers, setAnswers] = useState<ApplicationAnswers>(EMPTY_ANSWERS);
  const [step, setStep] = useState(0); // 0-3 = form steps, 4 = review, 5 = success
  const [errors, setErrors] = useState<Errors>({});
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const auth = useDiscordUser();
  // This season's application by the signed-in user, if they already sent
  // one - then they see "already applied" instead of a second form.
  const [existingApp, setExistingApp] = useState<{ applicationId: string } | null>(null);

  useEffect(() => {
    if (!auth.user) return;
    let cancelled = false;
    fetch("/api/apply/mine", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.applications) return;
        const current = (data.applications as { season: string; applicationId: string }[]).find((a) => a.season === settings.currentSeason);
        setExistingApp(current ? { applicationId: current.applicationId } : null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [auth.user, settings.currentSeason]);

  // Load any in-progress draft, scoped to the current season so a draft
  // from a previous season (or before a reset) never silently reappears.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.season === settings.currentSeason && parsed.answers) {
          setAnswers({ ...EMPTY_ANSWERS, ...parsed.answers });
          if (typeof parsed.step === "number") setStep(Math.min(Math.max(parsed.step, 0), 3));
        }
      }
    } catch {
      // Ignore - worst case, start from a blank form.
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave while actively filling the form (not once submitted).
  useEffect(() => {
    if (!hydrated || step >= 4) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ season: settings.currentSeason, step, answers }));
    } catch {
      // Ignore - draft autosave is a convenience, not a requirement.
    }
  }, [answers, step, hydrated, settings.currentSeason]);

  function update<K extends keyof ApplicationAnswers>(key: K, value: ApplicationAnswers[K]) {
    setAnswers((a) => ({ ...a, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validateStep(n: number): Errors {
    const e: Errors = {};
    if (n === 0) {
      if (!auth.user && !isValidDiscordUsername(answers.discordUsername)) e.discordUsername = "Enter a valid Discord username.";
      if (!isValidIgn(answers.minecraftIgn)) e.minecraftIgn = 'Must be 3-16 characters (a leading "." is fine for Bedrock names).';
      if (!isValidAge(Number(answers.age))) e.age = "Age must be between 10 and 60.";
      if (!answers.modes.length) e.modes = "Pick at least one mode.";
      if (!isValidShortText(answers.timeSlot)) e.timeSlot = "Enter your available time slot.";
      if (!answers.languages.length) e.languages = "Pick at least one language.";
    } else if (n === 1) {
      if (!isValidParagraph(answers.previousExperience, { allowNone: true })) {
        e.previousExperience = `At least ${MIN_PARAGRAPH_LENGTH} characters (or "None").`;
      }
      if (!isValidSkillScale(answers.skillScale)) e.skillScale = "Pick a value from 1 to 5.";
    } else if (n === 2) {
      for (const key of SCENARIO_KEYS) {
        if (!isValidParagraph(answers[key])) e[key] = `At least ${MIN_PARAGRAPH_LENGTH} characters.`;
      }
    } else if (n === 3) {
      if (!isValidParagraph(answers.whyNexcore)) e.whyNexcore = `At least ${MIN_PARAGRAPH_LENGTH} characters.`;
      if (!isValidParagraph(answers.whatMakesYouDifferent)) e.whatMakesYouDifferent = `At least ${MIN_PARAGRAPH_LENGTH} characters.`;
      if (!answers.antiAiConfirmed) e.antiAiConfirmed = "Please confirm this before continuing.";
    }
    return e;
  }

  function goNext() {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      showToast("A few fields need attention", "Check the highlighted answers below.");
      return;
    }
    setStep((s) => Math.min(s + 1, 4));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit() {
    const combined: Errors = {};
    let firstInvalidStep: number | null = null;
    for (let n = 0; n <= 3; n++) {
      const e = validateStep(n);
      if (Object.keys(e).length > 0 && firstInvalidStep === null) firstInvalidStep = n;
      Object.assign(combined, e);
    }
    if (firstInvalidStep !== null) {
      setErrors(combined);
      setStep(firstInvalidStep);
      showToast("Missing answers", "Please check the highlighted fields.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...answers,
          discordUsername: auth.user?.username ?? answers.discordUsername,
          age: Number(answers.age),
          website: honeypot,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setApplicationId(data.applicationId || "");
        setStep(5);
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // Ignore
        }
        confetti({ particleCount: 70, spread: 75, origin: { y: 0.3 }, colors: ["#ff2e2e", "#ffffff", "#b91c1c"] });
      } else {
        setSubmitError(data.error || "Couldn't submit your application — try again.");
      }
    } catch {
      setSubmitError("Couldn't reach the server — check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // -----------------------------------------------------------------
  // Closed state - wait for hydration so this never flashes before the
  // real (possibly cached) setting is known.
  // -----------------------------------------------------------------
  if (hydrated && !settings.staffApplicationsOpen) {
    return <ClosedCard message={settings.closedMessage} discordUrl={settings.discordUrl} />;
  }

  if (step === 5) {
    return <SuccessScreen applicationId={applicationId} discordUrl={settings.discordUrl} signedIn={!!auth.user} />;
  }

  if (!hydrated || auth.loading) {
    return <div className="pt-32 pb-24 min-h-[85vh] bg-nx-page" />;
  }

  // Login with Discord first (once the site has Discord login set up).
  if (auth.configured && !auth.user) {
    return (
      <DiscordLoginCard
        next="/apply"
        title="Log in to apply"
        message={`Staff applications for ${settings.currentSeason} are open. Log in with your Discord account to start your application — we'll use it to keep you updated on your status.`}
      />
    );
  }

  if (auth.user && existingApp) {
    return <AlreadyAppliedCard applicationId={existingApp.applicationId} season={settings.currentSeason} />;
  }

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 bg-nx-page min-h-screen relative">
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-nx-brand/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-2xl mx-auto relative">
        {/* Hero */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-xs text-zinc-400 mb-5">
            <Users className="w-3.5 h-3.5 text-nx-brand-2" />
            <span>{settings.currentSeason} applications are open</span>
          </div>
          <h1 className="text-3xl sm:text-[2.5rem] font-bold text-white font-['Chakra_Petch'] tracking-tight mb-3 leading-tight">
            NexCoreMC Staff Applications
          </h1>
          <p className="text-zinc-500 text-sm sm:text-base">#1 Survival experience with more features</p>
        </div>

        {auth.user && <AccountBar user={auth.user} onLogout={auth.logout} />}

        {step === 0 && <GuidelinesCard />}
        {step <= 3 && <Stepper step={step} />}

        <AnimatePresence mode="wait">
          {step === 0 && (
            <StepShell key="step-0">
              <Step1 answers={answers} update={update} errors={errors} discordUser={auth.user} />
            </StepShell>
          )}
          {step === 1 && (
            <StepShell key="step-1">
              <Step2 answers={answers} update={update} errors={errors} />
            </StepShell>
          )}
          {step === 2 && (
            <StepShell key="step-2">
              <Step3 answers={answers} update={update} errors={errors} />
            </StepShell>
          )}
          {step === 3 && (
            <StepShell key="step-3">
              <Step4 answers={answers} update={update} errors={errors} />
            </StepShell>
          )}
          {step === 4 && (
            <StepShell key="step-4">
              <ReviewScreen
                answers={auth.user ? { ...answers, discordUsername: auth.user.username } : answers}
                onEdit={(n) => setStep(n)}
                onBack={() => setStep(3)}
                onSubmit={handleSubmit}
                submitting={submitting}
                submitError={submitError}
              />
            </StepShell>
          )}
        </AnimatePresence>

        {/* Honeypot - hidden from real applicants, catches naive bots that
            fill every input on the page. */}
        <div className="absolute -left-[9999px] top-0 w-px h-px overflow-hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {step <= 3 && (
          <div className="flex items-center justify-between mt-7 gap-3">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] disabled:opacity-0 disabled:pointer-events-none border border-white/10 text-zinc-300 hover:text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-nx-brand hover:bg-nx-brand-2 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
}

// ===========================================================================
// Shared pieces
// ===========================================================================

function StepShell({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-6 sm:p-7 ${className}`}>{children}</div>;
}

function GuidelinesCard() {
  return (
    <Card className="mb-6">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-nx-brand-2 shrink-0">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-white font-semibold text-[15px]">Application guidelines</h2>
          <p className="text-zinc-500 text-xs mt-0.5">Read before you start — low-effort or dishonest applications are rejected.</p>
        </div>
      </div>
      <ul className="space-y-2">
        {APPLICATION_GUIDELINES.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-nx-brand mt-1.5 shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <div className="mb-7">
      <div className="flex items-center gap-1.5 mb-2.5">
        {STEP_TITLES.map((title, i) => (
          <div key={title} className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/[0.06]">
            <motion.div
              initial={false}
              animate={{ width: i <= step ? "100%" : "0%" }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="h-full bg-nx-brand"
            />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>
          Step {step + 1} of {STEP_TITLES.length}
        </span>
        <span className="text-zinc-300 font-medium">{STEP_TITLES[step]}</span>
      </div>
    </div>
  );
}

interface StepProps {
  answers: ApplicationAnswers;
  update: <K extends keyof ApplicationAnswers>(key: K, value: ApplicationAnswers[K]) => void;
  errors: Errors;
}

// ===========================================================================
// Step 1 — Basic Info (questions 1-10)
// ===========================================================================

function Step1({ answers, update, errors, discordUser }: StepProps & { discordUser: DiscordUser | null }) {
  return (
    <Card className="space-y-6">
      <div>
        <FieldLabel>Discord username</FieldLabel>
        {discordUser ? (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/[0.02] border border-white/10 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={discordUser.avatarUrl} alt="" width={20} height={20} className="w-5 h-5 rounded-full" />
            <span className="text-white">{discordUser.username}</span>
            <span className="ml-auto text-[11px] text-zinc-500">From your Discord login</span>
          </div>
        ) : (
          <>
            <TextInput
              value={answers.discordUsername}
              onChange={(v) => update("discordUsername", v)}
              placeholder="e.g. nexcore_fan"
              error={!!errors.discordUsername}
            />
            <FieldError message={errors.discordUsername} />
          </>
        )}
      </div>

      <div>
        <FieldLabel>Minecraft IGN</FieldLabel>
        <TextInput
          value={answers.minecraftIgn}
          onChange={(v) => update("minecraftIgn", v)}
          placeholder="e.g. .BedrockPlayer or JavaPlayer123"
          error={!!errors.minecraftIgn}
        />
        <FieldError message={errors.minecraftIgn} />
      </div>

      <div>
        <FieldLabel>Age</FieldLabel>
        <TextInput
          type="number"
          value={answers.age === 0 ? "" : answers.age}
          onChange={(v) => update("age", v === "" ? 0 : Math.trunc(Number(v)))}
          placeholder="10-60"
          error={!!errors.age}
        />
        <FieldError message={errors.age} />
      </div>

      <div>
        <FieldLabel>Platform</FieldLabel>
        <PillRadioGroup options={PLATFORM_OPTIONS} value={answers.platform} onChange={(v) => update("platform", v as ApplicationAnswers["platform"])} />
      </div>

      <div>
        <FieldLabel>Modes you play most</FieldLabel>
        <PillCheckboxGroup options={MODE_OPTIONS} value={answers.modes} onChange={(v) => update("modes", v as ApplicationAnswers["modes"])} error={!!errors.modes} />
        <FieldError message={errors.modes} />
      </div>

      <div>
        <FieldLabel>Daily active hours</FieldLabel>
        <SelectInput
          options={HOURS_OPTIONS}
          value={answers.dailyActiveHours}
          onChange={(v) => update("dailyActiveHours", v as ApplicationAnswers["dailyActiveHours"])}
        />
      </div>

      <div>
        <FieldLabel>Available time slot</FieldLabel>
        <TextInput value={answers.timeSlot} onChange={(v) => update("timeSlot", v)} placeholder='e.g. "6 PM – 11 PM IST"' error={!!errors.timeSlot} />
        <FieldError message={errors.timeSlot} />
      </div>

      <div>
        <FieldLabel>Languages</FieldLabel>
        <PillCheckboxGroup
          options={LANGUAGE_OPTIONS}
          value={answers.languages}
          onChange={(v) => update("languages", v as ApplicationAnswers["languages"])}
          error={!!errors.languages}
        />
        <FieldError message={errors.languages} />
      </div>

      <div>
        <FieldLabel>Can you join VC with a mic?</FieldLabel>
        <PillRadioGroup options={VC_MIC_OPTIONS} value={answers.vcMic} onChange={(v) => update("vcMic", v as ApplicationAnswers["vcMic"])} />
      </div>
    </Card>
  );
}

// ===========================================================================
// Step 2 — Experience (questions 11-13)
// ===========================================================================

function Step2({ answers, update, errors }: StepProps) {
  return (
    <Card className="space-y-6">
      <div>
        <FieldLabel>Previous staff experience — server name, role, and why you left</FieldLabel>
        <AutoGrowTextarea
          value={answers.previousExperience}
          onChange={(v) => update("previousExperience", v)}
          placeholder='Describe your experience, or type "None" if you have none.'
          minLength={MIN_PARAGRAPH_LENGTH}
          allowNone
          error={!!errors.previousExperience}
        />
        <FieldError message={errors.previousExperience} />
      </div>

      <div>
        <FieldLabel>Knowledge of staff commands/plugins (bans, logs, rollback)</FieldLabel>
        <SkillScalePicker value={answers.skillScale} onChange={(v) => update("skillScale", v)} />
        <FieldError message={errors.skillScale} />
      </div>

      <div>
        <FieldLabel>How long have you played on NexCoreMC?</FieldLabel>
        <SelectInput options={TENURE_OPTIONS} value={answers.tenure} onChange={(v) => update("tenure", v as ApplicationAnswers["tenure"])} />
      </div>
    </Card>
  );
}

// ===========================================================================
// Step 3 — Scenarios (questions 14-20)
// ===========================================================================

function Step3({ answers, update, errors }: StepProps) {
  return (
    <Card className="space-y-6">
      <p className="text-xs text-zinc-500 -mt-1 mb-1">Answer in your own words — generic or copied answers are easy to spot.</p>
      {SCENARIO_QUESTIONS.map((question, i) => {
        const key = SCENARIO_KEYS[i];
        return (
          <div key={key}>
            <FieldLabel>{question}</FieldLabel>
            <AutoGrowTextarea
              value={answers[key]}
              onChange={(v) => update(key, v)}
              minLength={MIN_PARAGRAPH_LENGTH}
              error={!!errors[key]}
            />
            <FieldError message={errors[key]} />
          </div>
        );
      })}
    </Card>
  );
}

// ===========================================================================
// Step 4 — About You (questions 21-24)
// ===========================================================================

function Step4({ answers, update, errors }: StepProps) {
  return (
    <Card className="space-y-6">
      <div>
        <FieldLabel>Why NexCoreMC? And what one thing would you improve on the server?</FieldLabel>
        <AutoGrowTextarea
          value={answers.whyNexcore}
          onChange={(v) => update("whyNexcore", v)}
          minLength={MIN_PARAGRAPH_LENGTH}
          error={!!errors.whyNexcore}
        />
        <FieldError message={errors.whyNexcore} />
      </div>

      <div>
        <FieldLabel>What makes you different from other applicants?</FieldLabel>
        <AutoGrowTextarea
          value={answers.whatMakesYouDifferent}
          onChange={(v) => update("whatMakesYouDifferent", v)}
          minLength={MIN_PARAGRAPH_LENGTH}
          error={!!errors.whatMakesYouDifferent}
        />
        <FieldError message={errors.whatMakesYouDifferent} />
      </div>

      <div>
        <FieldLabel required={false}>Anything else you&apos;d like to tell us?</FieldLabel>
        <AutoGrowTextarea value={answers.anythingElse} onChange={(v) => update("anythingElse", v)} />
      </div>

      <label className="flex items-start gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] cursor-pointer">
        <input
          type="checkbox"
          checked={answers.antiAiConfirmed}
          onChange={(e) => update("antiAiConfirmed", e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded accent-nx-brand cursor-pointer shrink-0"
        />
        <span className="text-sm text-zinc-300">I confirm all answers are my own and not written using AI.</span>
      </label>
      <FieldError message={errors.antiAiConfirmed} />
    </Card>
  );
}

// ===========================================================================
// Review screen
// ===========================================================================

function ReviewRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="py-3 first:pt-0 border-b border-white/[0.06] last:border-b-0">
      <div className="text-xs text-zinc-500 mb-1">{label}</div>
      <div className="text-sm text-zinc-200 whitespace-pre-wrap break-words">{value}</div>
    </div>
  );
}

function ReviewSection({ title, step, onEdit, children }: { title: string; step: number; onEdit: (n: number) => void; children: React.ReactNode }) {
  return (
    <Card className="mb-5">
      <div className="flex items-center justify-between mb-1 pb-4 border-b border-white/[0.06]">
        <h3 className="text-white font-semibold text-[15px]">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <Pencil className="w-3 h-3" />
          Edit
        </button>
      </div>
      <div>{children}</div>
    </Card>
  );
}

function ReviewScreen({
  answers,
  onEdit,
  onBack,
  onSubmit,
  submitting,
  submitError,
}: {
  answers: ApplicationAnswers;
  onEdit: (n: number) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  submitError: string;
}) {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-white text-xl font-semibold mb-1">Review your application</h2>
        <p className="text-zinc-500 text-sm">Make sure everything is accurate — you can&apos;t edit it after submitting.</p>
      </div>

      <ReviewSection title="Basic Info" step={0} onEdit={onEdit}>
        <ReviewRow label="Discord username" value={answers.discordUsername} />
        <ReviewRow label="Minecraft IGN" value={answers.minecraftIgn} />
        <ReviewRow label="Age" value={answers.age} />
        <ReviewRow label="Platform" value={labelFor(PLATFORM_OPTIONS, answers.platform)} />
        <ReviewRow label="Modes" value={answers.modes.map((m) => labelFor(MODE_OPTIONS, m)).join(", ")} />
        <ReviewRow label="Daily active hours" value={labelFor(HOURS_OPTIONS, answers.dailyActiveHours)} />
        <ReviewRow label="Available time slot" value={answers.timeSlot} />
        <ReviewRow label="Languages" value={answers.languages.map((l) => labelFor(LANGUAGE_OPTIONS, l)).join(", ")} />
        <ReviewRow label="Can join VC with a mic?" value={labelFor(VC_MIC_OPTIONS, answers.vcMic)} />
      </ReviewSection>

      <ReviewSection title="Experience" step={1} onEdit={onEdit}>
        <ReviewRow label="Previous staff experience" value={answers.previousExperience} />
        <ReviewRow label="Knowledge of staff commands/plugins" value={`${answers.skillScale} / 5`} />
        <ReviewRow label="Time on NexCoreMC" value={labelFor(TENURE_OPTIONS, answers.tenure)} />
      </ReviewSection>

      <ReviewSection title="Scenarios" step={2} onEdit={onEdit}>
        {SCENARIO_QUESTIONS.map((q, i) => (
          <ReviewRow key={q} label={q} value={answers[SCENARIO_KEYS[i]]} />
        ))}
      </ReviewSection>

      <ReviewSection title="About You" step={3} onEdit={onEdit}>
        <ReviewRow label="Why NexCoreMC? / What would you improve?" value={answers.whyNexcore} />
        <ReviewRow label="What makes you different?" value={answers.whatMakesYouDifferent} />
        {answers.anythingElse.trim() && <ReviewRow label="Anything else" value={answers.anythingElse} />}
        <ReviewRow label="Confirmed answers are their own" value={answers.antiAiConfirmed ? "Yes" : "No"} />
      </ReviewSection>

      {submitError && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-sm font-medium transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <motion.button
          whileHover={{ scale: submitting ? 1 : 1.01 }}
          whileTap={{ scale: submitting ? 1 : 0.98 }}
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-nx-brand hover:bg-nx-brand-2 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {submitting ? "Submitting…" : "Submit Application"}
        </motion.button>
      </div>
    </div>
  );
}

// ===========================================================================
// Success screen
// ===========================================================================

function SuccessScreen({ applicationId, discordUrl, signedIn }: { applicationId: string; discordUrl: string; signedIn: boolean }) {
  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 relative min-h-[85vh] flex items-center justify-center bg-nx-page">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-8 rounded-2xl bg-nx-panel border border-white/10 relative overflow-hidden text-center"
      >
        <div className="absolute top-0 right-0 w-56 h-56 bg-emerald-500/10 blur-[90px] rounded-full pointer-events-none" />

        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mx-auto mb-5 text-emerald-400">
          <PartyPopper className="w-6 h-6" />
        </div>

        <h1 className="text-white text-xl font-semibold mb-2">Application submitted!</h1>
        <p className="text-zinc-400 text-sm leading-relaxed mb-5">
          Our team will review it. Please don&apos;t DM staff about the status — staff decisions are final and we read every application.
        </p>

        {applicationId && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-sm font-mono text-white mb-6">
            {applicationId}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {signedIn && (
            <Link
              href="/apply/my"
              className="w-full py-3 rounded-xl bg-nx-brand hover:bg-nx-brand-2 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <FileText className="w-4 h-4" />
              Track my application
            </Link>
          )}
          <a
            href={discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Join the Discord
          </a>
          <Link
            href="/"
            className="w-full py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-sm font-medium transition-colors"
          >
            Back to homepage
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

// ===========================================================================
// Already applied this season
// ===========================================================================

function AlreadyAppliedCard({ applicationId, season }: { applicationId: string; season: string }) {
  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 relative min-h-[85vh] flex items-center justify-center bg-nx-page">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-8 rounded-2xl bg-nx-panel border border-white/10 relative overflow-hidden text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-nx-brand/10 border border-nx-brand/25 flex items-center justify-center mx-auto mb-5 text-nx-brand-2">
          <FileText className="w-6 h-6" />
        </div>
        <h1 className="text-white text-xl font-semibold mb-2">You&apos;ve already applied</h1>
        <p className="text-zinc-400 text-sm leading-relaxed mb-5">
          Your {season} application <span className="font-mono text-white">{applicationId}</span> is with our staff. You can follow its progress on your applications page.
        </p>
        <Link
          href="/apply/my"
          className="w-full py-3 rounded-xl bg-nx-brand hover:bg-nx-brand-2 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          Track my application
        </Link>
      </motion.div>
    </div>
  );
}

// ===========================================================================
// Closed state
// ===========================================================================

function ClosedCard({ message, discordUrl }: { message: string; discordUrl: string }) {
  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 relative min-h-[85vh] flex items-center justify-center bg-nx-page">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-8 rounded-2xl bg-nx-panel border border-white/10 relative overflow-hidden text-center"
      >
        <div className="absolute top-0 right-0 w-56 h-56 bg-nx-brand/10 blur-[90px] rounded-full pointer-events-none" />

        <div className="w-14 h-14 rounded-2xl bg-nx-brand/10 border border-nx-brand/25 flex items-center justify-center mx-auto mb-5 text-nx-brand-2">
          <Lock className="w-6 h-6" />
        </div>

        <h1 className="text-white text-xl font-semibold mb-2">Staff applications are closed</h1>
        <p className="text-zinc-400 text-sm leading-relaxed mb-6">{message}</p>

        <div className="flex flex-col gap-2.5">
          <a
            href={discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Join the Discord
          </a>
          <Link
            href="/"
            className="w-full py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-sm font-medium transition-colors"
          >
            Back to homepage
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
