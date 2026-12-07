// Drizzle ORM schema for the site's Postgres database (Neon).
// Only one table exists right now: a single-row "site_settings" store
// that replaces the old localStorage-only settings so maintenance mode,
// the announcement banner, etc. are actually shared across every visitor
// instead of only existing in the admin's own browser.
import { pgTable, serial, integer, jsonb, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const siteSettings = pgTable("site_settings", {
  // Always 1 - this is a singleton row, not a per-user table.
  id: integer("id").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Staff passcode for /panel sign-in and settings writes. Also a singleton
// row (id always 1) - see src/lib/admin-auth.ts for how it's read/written.
// Stored as a salted scrypt hash, never plaintext.
export const adminAuth = pgTable("admin_auth", {
  id: integer("id").primaryKey(),
  passcodeHash: text("passcode_hash").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Staff Applications (/apply). One row per submission. Steps 1-2 get their
// own columns so the admin list can search/filter/sort on them directly;
// the open-ended paragraph answers (steps 3-4) are columns too, just never
// filtered on - see src/lib/staff-application-questions.ts for the exact
// question wording and the validation every one of these passes server-side
// before it's ever written here.
export const staffApplications = pgTable("staff_applications", {
  id: serial("id").primaryKey(),
  season: text("season").notNull(),
  status: text("status").notNull().default("pending"), // pending | accepted | rejected | on_hold

  // Step 1 - Basic Info
  discordUsername: text("discord_username").notNull(),
  // Discord account id from "Login with Discord" (null for applications
  // submitted before login existed). Used for "My Applications" and for
  // the bot's approval DM.
  discordUserId: text("discord_user_id"),
  minecraftIgn: text("minecraft_ign").notNull(),
  age: integer("age").notNull(),
  platform: text("platform").notNull(), // java | bedrock | both
  modes: jsonb("modes").notNull(), // string[]
  dailyActiveHours: text("daily_active_hours").notNull(), // "1-2" | "2-4" | "4-6" | "6+"
  timeSlot: text("time_slot").notNull(),
  languages: jsonb("languages").notNull(), // string[]
  vcMic: text("vc_mic").notNull(), // yes | no

  // Step 2 - Experience
  previousExperience: text("previous_experience").notNull(),
  skillScale: integer("skill_scale").notNull(), // 1-5
  tenure: text("tenure").notNull(),

  // Step 3 - Scenarios (exact questions live in staff-application-questions.ts)
  scenario1: text("scenario_1").notNull(),
  scenario2: text("scenario_2").notNull(),
  scenario3: text("scenario_3").notNull(),
  scenario4: text("scenario_4").notNull(),
  scenario5: text("scenario_5").notNull(),
  scenario6: text("scenario_6").notNull(),
  scenario7: text("scenario_7").notNull(),

  // Step 4 - About You
  whyNexcore: text("why_nexcore").notNull(),
  whatMakesYouDifferent: text("what_makes_you_different").notNull(),
  anythingElse: text("anything_else").notNull().default(""),
  antiAiConfirmed: boolean("anti_ai_confirmed").notNull().default(false),

  // Anti-spam / audit trail. The submitter's IP is never stored in the
  // clear - only a one-way hash, just enough to power the "3/hour" and
  // duplicate-season checks without keeping a readable IP log.
  ipHash: text("ip_hash").notNull(),
  userAgent: text("user_agent"),

  // Result of the approval DM: "sent", or "failed: <reason>".
  dmStatus: text("dm_status"),

  reviewedBy: text("reviewed_by"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Internal, admin-only notes left on an application. Never shown to the
// applicant - there's no applicant-facing status page at all.
export const staffApplicationNotes = pgTable("staff_application_notes", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => staffApplications.id, { onDelete: "cascade" }),
  adminName: text("admin_name").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
