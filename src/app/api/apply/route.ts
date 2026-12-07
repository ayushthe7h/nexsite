import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";
import { describeDbError } from "@/lib/db-errors";
import { staffApplications } from "@/lib/schema";
import { getCurrentSiteSettings } from "@/lib/site-settings-server";
import { requireStaffPasscodeHeader } from "@/lib/require-staff";
import { applicationOrderBy, parseApplicationFilters } from "@/lib/apply-query";
import { getClientIp, hashIp } from "@/lib/ip-hash";
import { formatApplicationId, validateApplicationAnswers } from "@/lib/staff-application-questions";
import { notifyNewApplication } from "@/lib/discord-webhook";
import { getSession, isDiscordAuthConfigured } from "@/lib/discord-auth";

// Same in-memory speed-bump pattern as the other staff-facing endpoints
// (src/app/api/settings/route.ts, src/app/api/tebex/checkout/route.ts) -
// a deterrent against casual abuse, not a real distributed rate limiter.
// Resets on server restart, per-instance only.
const hits = new Map<string, number[]>();
function tooManyRequests(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 hour
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 3;
}

// ---------------------------------------------------------------------
// POST — public submission. Never trusts the client: re-checks the
// closed/open setting, re-validates every field, and re-runs the
// duplicate check server-side regardless of what the form showed.
// ---------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: a hidden field real applicants never see or fill. A bot that
  // fills every input gets a convincing-looking success instead of a 400
  // that would tip it off to try again differently.
  const honeypot = typeof (body as Record<string, unknown>)?.website === "string" ? ((body as Record<string, unknown>).website as string).trim() : "";
  if (honeypot) {
    return NextResponse.json({ ok: true, applicationId: "NC-00000" });
  }

  if (tooManyRequests(ip)) {
    return NextResponse.json(
      { error: "You've submitted too many applications recently — try again in an hour." },
      { status: 429 }
    );
  }

  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Applications aren't configured yet — try again later." }, { status: 503 });
  }

  const settings = await getCurrentSiteSettings();
  if (!settings.staffApplicationsOpen) {
    return NextResponse.json({ error: settings.closedMessage }, { status: 403 });
  }

  // Applicants must be signed in with Discord (when login is set up) - the
  // username is taken from their Discord account, not the form.
  const session = getSession(req);
  if (isDiscordAuthConfigured() && !session) {
    return NextResponse.json({ error: "Please log in with Discord before applying." }, { status: 401 });
  }

  const result = validateApplicationAnswers(body, { trustedDiscordUsername: session?.username });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  const data = result.data;

  try {
    const db = getDb()!;

    // Block a second application from the same Discord account/username
    // OR IGN in the same season.
    const dup = await db
      .select({ id: staffApplications.id })
      .from(staffApplications)
      .where(
        and(
          eq(staffApplications.season, settings.currentSeason),
          session
            ? sql`(${staffApplications.discordUserId} = ${session.id} OR ${staffApplications.discordUsername} = ${data.discordUsername} OR lower(${staffApplications.minecraftIgn}) = ${data.minecraftIgn.toLowerCase()})`
            : sql`(${staffApplications.discordUsername} = ${data.discordUsername} OR lower(${staffApplications.minecraftIgn}) = ${data.minecraftIgn.toLowerCase()})`
        )
      )
      .limit(1);

    if (dup.length > 0) {
      return NextResponse.json(
        { error: "You've already applied this season — thanks for your interest! Please don't DM staff asking about status." },
        { status: 409 }
      );
    }

    const [inserted] = await db
      .insert(staffApplications)
      .values({
        season: settings.currentSeason,
        status: "pending",
        ...data,
        discordUserId: session?.id ?? null,
        ipHash: hashIp(ip),
        userAgent: req.headers.get("user-agent") || null,
      })
      .returning();

    notifyNewApplication(inserted, req.nextUrl.origin).catch(() => {});

    return NextResponse.json({ ok: true, applicationId: formatApplicationId(inserted.id) });
  } catch (err) {
    return NextResponse.json({ error: describeDbError(err, "submit your application") }, { status: 502 });
  }
}

// ---------------------------------------------------------------------
// GET — staff-only list, with search/filter/sort/pagination (see
// src/lib/apply-query.ts for the shared filter parsing, also used by the
// CSV export endpoint).
// ---------------------------------------------------------------------
export async function GET(req: NextRequest) {
  const authError = await requireStaffPasscodeHeader(req);
  if (authError) return authError;

  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Database isn't configured." }, { status: 503 });
  }

  const params = req.nextUrl.searchParams;
  const { where, sort } = parseApplicationFilters(params);

  const page = Math.max(1, Number(params.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(params.get("pageSize")) || 20));

  try {
    const db = getDb()!;

    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(staffApplications)
        .where(where)
        .orderBy(applicationOrderBy(sort))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ count: sql<number>`count(*)` })
        .from(staffApplications)
        .where(where),
    ]);

    return NextResponse.json({
      applications: rows,
      total: Number(countRows[0]?.count ?? 0),
      page,
      pageSize,
    });
  } catch (err) {
    return NextResponse.json({ error: describeDbError(err, "load applications") }, { status: 502 });
  }
}
