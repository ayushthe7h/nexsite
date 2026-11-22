// Single source of truth for the Staff Application form (/apply): field
// options, validation rules, and the exact wording of every question.
// Imported by BOTH the client form and the server route handlers
// (src/app/api/apply/*) so client and server can never drift out of sync -
// same philosophy as site-settings-defaults.ts. Framework-agnostic: no
// "use client", no browser-only APIs.

export type Platform = "java" | "bedrock" | "both";
export type Position = "helper" | "moderator" | "builder" | "developer" | "media";
export type Mode = "survival" | "practice" | "bedwars" | "parkour" | "minigames";
export type DailyActiveHours = "1-2" | "2-4" | "4-6" | "6+";
export type Language = "hindi" | "english" | "other";
export type VcMic = "yes" | "no";
export type Tenure = "less-than-1-week" | "1-4-weeks" | "1-3-months" | "3-plus-months";
export type ApplicationStatus = "pending" | "accepted" | "rejected" | "on_hold";

export const PLATFORM_OPTIONS: { value: Platform; label: string }[] = [
  { value: "java", label: "Java" },
  { value: "bedrock", label: "Bedrock" },
  { value: "both", label: "Both" },
];

export const POSITION_OPTIONS: { value: Position; label: string }[] = [
  { value: "helper", label: "Helper" },
  { value: "moderator", label: "Moderator" },
  { value: "builder", label: "Builder" },
  { value: "developer", label: "Developer" },
  { value: "media", label: "Media" },
];

export const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: "survival", label: "Survival" },
  { value: "practice", label: "Practice" },
  { value: "bedwars", label: "Bedwars" },
  { value: "parkour", label: "Parkour" },
  { value: "minigames", label: "Minigames" },
];

export const HOURS_OPTIONS: { value: DailyActiveHours; label: string }[] = [
  { value: "1-2", label: "1–2 hours" },
  { value: "2-4", label: "2–4 hours" },
  { value: "4-6", label: "4–6 hours" },
  { value: "6+", label: "6+ hours" },
];

export const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: "hindi", label: "Hindi" },
  { value: "english", label: "English" },
  { value: "other", label: "Other" },
];

export const VC_MIC_OPTIONS: { value: VcMic; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export const TENURE_OPTIONS: { value: Tenure; label: string }[] = [
  { value: "less-than-1-week", label: "Less than 1 week" },
  { value: "1-4-weeks", label: "1–4 weeks" },
  { value: "1-3-months", label: "1–3 months" },
  { value: "3-plus-months", label: "3+ months" },
];

export const STATUS_OPTIONS: { value: ApplicationStatus; label: string; color: "amber" | "emerald" | "red" | "sky" }[] = [
  { value: "pending", label: "Pending", color: "amber" },
  { value: "accepted", label: "Accepted", color: "emerald" },
  { value: "rejected", label: "Rejected", color: "red" },
  { value: "on_hold", label: "On hold", color: "sky" },
];

// Items 14-20 of the spec, in order - exact wording, never rephrase.
export const SCENARIO_QUESTIONS = [
  "A player DMs you a screenshot claiming a staff member is abusing powers. What do you do?",
  "During an event, a lag spike happens and players blame staff and demand rewards. How do you handle it?",
  "While playing, you find a dupe glitch. What do you do?",
  "A player is advertising another server in chat and DMs. Explain step by step.",
  "A new player is spamming chat for help and others are mocking them. What do you do?",
  "You disagree with a decision made by senior staff. What do you do?",
  "Two teams are cross-teaming in Bedwars and you get a report, but proof isn't clear. What do you do?",
] as const;

export const APPLICATION_GUIDELINES = [
  "Be honest and give genuine information.",
  "Don't copy answers from other applications.",
  "Don't use ChatGPT, other AI tools, or generated answers.",
  "Low-effort or AI-generated applications may be rejected.",
  "Don't misstate your age, experience, or activity.",
  "Take your time and answer every question fully.",
  "Don't spam or DM staff about your application status.",
  "Staff decisions are final.",
  "Submitting an application doesn't guarantee acceptance.",
];

export const STEP_TITLES = ["Basic Info", "Experience", "Scenarios", "About You"];

export const MIN_PARAGRAPH_LENGTH = 50;
export const MAX_PARAGRAPH_LENGTH = 3000;
export const MAX_SHORT_TEXT_LENGTH = 120;

export const ALL_PLATFORMS = PLATFORM_OPTIONS.map((o) => o.value);
export const ALL_POSITIONS = POSITION_OPTIONS.map((o) => o.value);
export const ALL_MODES = MODE_OPTIONS.map((o) => o.value);
export const ALL_HOURS = HOURS_OPTIONS.map((o) => o.value);
export const ALL_LANGUAGES = LANGUAGE_OPTIONS.map((o) => o.value);
export const ALL_VC_MIC = VC_MIC_OPTIONS.map((o) => o.value);
export const ALL_TENURE = TENURE_OPTIONS.map((o) => o.value);
export const ALL_STATUSES = STATUS_OPTIONS.map((o) => o.value);

export function labelFor<T extends string>(options: { value: T; label: string }[], value: string): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

// ---------------------------------------------------------------------
// Validation - shared by the client form (instant feedback) and the
// server route (the only check that's actually trusted).
// ---------------------------------------------------------------------

// Approximate modern Discord username rules: lowercase letters, digits,
// underscore, period; 2-32 chars; no leading/trailing/double periods.
const DISCORD_USERNAME_RE = /^[a-z0-9._]{2,32}$/;

// Java names are 3-16 chars of letters/numbers/underscore. Bedrock names
// are allowed one extra leading "." on top of that (per spec item 2).
const IGN_RE = /^\.?[A-Za-z0-9_]{3,16}$/;

export function isValidDiscordUsername(raw: string): boolean {
  const v = raw.trim().toLowerCase();
  if (!DISCORD_USERNAME_RE.test(v)) return false;
  if (v.startsWith(".") || v.endsWith(".")) return false;
  if (v.includes("..")) return false;
  return true;
}

export function isValidIgn(raw: string): boolean {
  return IGN_RE.test(raw.trim());
}

export function isValidAge(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 10 && n <= 60;
}

export function isValidParagraph(raw: unknown, opts: { allowNone?: boolean } = {}): raw is string {
  if (typeof raw !== "string") return false;
  const v = raw.trim();
  if (opts.allowNone && v.toLowerCase() === "none") return true;
  return v.length >= MIN_PARAGRAPH_LENGTH && v.length <= MAX_PARAGRAPH_LENGTH;
}

export function isValidOptionalParagraph(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  return raw.trim().length <= MAX_PARAGRAPH_LENGTH;
}

export function isValidShortText(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const v = raw.trim();
  return v.length > 0 && v.length <= MAX_SHORT_TEXT_LENGTH;
}

export function isValidSkillScale(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
}

function isSubsetOf<T extends string>(arr: unknown, allowed: readonly T[]): arr is T[] {
  return Array.isArray(arr) && arr.length > 0 && arr.every((v) => typeof v === "string" && (allowed as readonly string[]).includes(v as T));
}

export function isValidModes(v: unknown): v is Mode[] {
  return isSubsetOf(v, ALL_MODES as readonly Mode[]);
}
export function isValidLanguages(v: unknown): v is Language[] {
  return isSubsetOf(v, ALL_LANGUAGES as readonly Language[]);
}

// The full shape of a submitted application (all 24 answers), before
// server-generated fields (id/season/status/timestamps/ip) are attached.
export interface ApplicationAnswers {
  discordUsername: string;
  minecraftIgn: string;
  age: number;
  platform: Platform;
  position: Position;
  modes: Mode[];
  dailyActiveHours: DailyActiveHours;
  timeSlot: string;
  languages: Language[];
  vcMic: VcMic;
  previousExperience: string;
  skillScale: number;
  tenure: Tenure;
  scenario1: string;
  scenario2: string;
  scenario3: string;
  scenario4: string;
  scenario5: string;
  scenario6: string;
  scenario7: string;
  whyNexcore: string;
  whatMakesYouDifferent: string;
  anythingElse: string;
  antiAiConfirmed: boolean;
}

export const EMPTY_ANSWERS: ApplicationAnswers = {
  discordUsername: "",
  minecraftIgn: "",
  age: 0,
  platform: "java",
  position: "helper",
  modes: [],
  dailyActiveHours: "1-2",
  timeSlot: "",
  languages: [],
  vcMic: "yes",
  previousExperience: "",
  skillScale: 3,
  tenure: "less-than-1-week",
  scenario1: "",
  scenario2: "",
  scenario3: "",
  scenario4: "",
  scenario5: "",
  scenario6: "",
  scenario7: "",
  whyNexcore: "",
  whatMakesYouDifferent: "",
  anythingElse: "",
  antiAiConfirmed: false,
};

// Server-side validation of the full submission. Returns a trimmed,
// normalized copy on success - never trust the shapes coming off the
// wire past this point. Keeps every rule in one place so the client's
// own (friendlier, incremental) validation can't drift from what the
// server actually enforces.
export function validateApplicationAnswers(
  body: unknown
): { ok: true; data: ApplicationAnswers } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Invalid submission." };
  }
  const b = body as Record<string, unknown>;

  if (typeof b.discordUsername !== "string" || !isValidDiscordUsername(b.discordUsername)) {
    return { ok: false, error: "That doesn't look like a valid Discord username." };
  }
  if (typeof b.minecraftIgn !== "string" || !isValidIgn(b.minecraftIgn)) {
    return { ok: false, error: "Minecraft IGN must be 3-16 characters (a leading \".\" is fine for Bedrock names)." };
  }
  if (!isValidAge(b.age)) {
    return { ok: false, error: "Age must be between 10 and 60." };
  }
  if (typeof b.platform !== "string" || !(ALL_PLATFORMS as string[]).includes(b.platform)) {
    return { ok: false, error: "Pick a valid platform." };
  }
  if (typeof b.position !== "string" || !(ALL_POSITIONS as string[]).includes(b.position)) {
    return { ok: false, error: "Pick a valid position." };
  }
  if (!isValidModes(b.modes)) {
    return { ok: false, error: "Pick at least one mode you play." };
  }
  if (typeof b.dailyActiveHours !== "string" || !(ALL_HOURS as string[]).includes(b.dailyActiveHours)) {
    return { ok: false, error: "Pick your daily active hours." };
  }
  if (!isValidShortText(b.timeSlot)) {
    return { ok: false, error: "Enter a valid available time slot." };
  }
  if (!isValidLanguages(b.languages)) {
    return { ok: false, error: "Pick at least one language." };
  }
  if (typeof b.vcMic !== "string" || !(ALL_VC_MIC as string[]).includes(b.vcMic)) {
    return { ok: false, error: "Answer whether you can join VC with a mic." };
  }
  if (!isValidParagraph(b.previousExperience, { allowNone: true })) {
    return { ok: false, error: `Previous staff experience needs at least ${MIN_PARAGRAPH_LENGTH} characters (or "None").` };
  }
  if (!isValidSkillScale(b.skillScale)) {
    return { ok: false, error: "Skill scale must be between 1 and 5." };
  }
  if (typeof b.tenure !== "string" || !(ALL_TENURE as string[]).includes(b.tenure)) {
    return { ok: false, error: "Pick how long you've played on NexCoreMC." };
  }
  const scenarioKeys = ["scenario1", "scenario2", "scenario3", "scenario4", "scenario5", "scenario6", "scenario7"] as const;
  for (const key of scenarioKeys) {
    if (!isValidParagraph(b[key])) {
      return { ok: false, error: `Each scenario answer needs at least ${MIN_PARAGRAPH_LENGTH} characters.` };
    }
  }
  if (!isValidParagraph(b.whyNexcore)) {
    return { ok: false, error: `"Why NexCoreMC?" needs at least ${MIN_PARAGRAPH_LENGTH} characters.` };
  }
  if (!isValidParagraph(b.whatMakesYouDifferent)) {
    return { ok: false, error: `"What makes you different?" needs at least ${MIN_PARAGRAPH_LENGTH} characters.` };
  }
  if (!isValidOptionalParagraph(b.anythingElse ?? "")) {
    return { ok: false, error: "That last answer is too long." };
  }
  if (b.antiAiConfirmed !== true) {
    return { ok: false, error: "Please confirm your answers are your own." };
  }

  return {
    ok: true,
    data: {
      discordUsername: (b.discordUsername as string).trim().toLowerCase(),
      minecraftIgn: (b.minecraftIgn as string).trim(),
      age: b.age as number,
      platform: b.platform as Platform,
      position: b.position as Position,
      modes: b.modes as Mode[],
      dailyActiveHours: b.dailyActiveHours as DailyActiveHours,
      timeSlot: (b.timeSlot as string).trim(),
      languages: b.languages as Language[],
      vcMic: b.vcMic as VcMic,
      previousExperience: (b.previousExperience as string).trim(),
      skillScale: b.skillScale as number,
      tenure: b.tenure as Tenure,
      scenario1: (b.scenario1 as string).trim(),
      scenario2: (b.scenario2 as string).trim(),
      scenario3: (b.scenario3 as string).trim(),
      scenario4: (b.scenario4 as string).trim(),
      scenario5: (b.scenario5 as string).trim(),
      scenario6: (b.scenario6 as string).trim(),
      scenario7: (b.scenario7 as string).trim(),
      whyNexcore: (b.whyNexcore as string).trim(),
      whatMakesYouDifferent: (b.whatMakesYouDifferent as string).trim(),
      anythingElse: ((b.anythingElse as string) ?? "").trim(),
      antiAiConfirmed: true,
    },
  };
}

// Short, human-friendly application ID shown on the success screen and
// used for search ("NC-00042"). The real primary key is still the plain
// integer id - this is just a display wrapper.
export function formatApplicationId(id: number): string {
  return `NC-${String(id).padStart(5, "0")}`;
}

// Accepts either a formatted ID ("NC-00042", "nc-42", "#42") or a bare
// number, and returns the underlying integer id - used by the admin
// search box so staff can paste an application ID back in.
export function parseApplicationId(raw: string): number | null {
  const match = raw.trim().match(/^#?(?:nc-)?0*(\d+)$/i);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isInteger(n) && n > 0 ? n : null;
}
