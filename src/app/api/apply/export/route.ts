import { NextRequest, NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/db";
import { describeDbError } from "@/lib/db-errors";
import { staffApplications } from "@/lib/schema";
import { requireStaffPasscodeHeader } from "@/lib/require-staff";
import { applicationOrderBy, parseApplicationFilters } from "@/lib/apply-query";
import { formatApplicationId } from "@/lib/staff-application-questions";

// Hard cap on a single export - a safety valve against an accidental
// "export everything" request on a very large table, not an expected
// real-world limit.
const MAX_EXPORT_ROWS = 5000;

const COLUMNS = [
  "App ID",
  "Season",
  "Status",
  "Discord",
  "Minecraft IGN",
  "Age",
  "Platform",
  "Modes",
  "Daily active hours",
  "Time slot",
  "Languages",
  "VC with mic",
  "Previous experience",
  "Skill scale (1-5)",
  "Tenure",
  "Scenario 1",
  "Scenario 2",
  "Scenario 3",
  "Scenario 4",
  "Scenario 5",
  "Scenario 6",
  "Scenario 7",
  "Why NexCoreMC",
  "What makes you different",
  "Anything else",
  "Reviewed by",
  "Reviewed at",
  "Submitted at",
] as const;

function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsvRow(app: typeof staffApplications.$inferSelect): string {
  const cells = [
    formatApplicationId(app.id),
    app.season,
    app.status,
    app.discordUsername,
    app.minecraftIgn,
    app.age,
    app.platform,
    Array.isArray(app.modes) ? (app.modes as string[]).join("; ") : "",
    app.dailyActiveHours,
    app.timeSlot,
    Array.isArray(app.languages) ? (app.languages as string[]).join("; ") : "",
    app.vcMic,
    app.previousExperience,
    app.skillScale,
    app.tenure,
    app.scenario1,
    app.scenario2,
    app.scenario3,
    app.scenario4,
    app.scenario5,
    app.scenario6,
    app.scenario7,
    app.whyNexcore,
    app.whatMakesYouDifferent,
    app.anythingElse,
    app.reviewedBy ?? "",
    app.reviewedAt ? new Date(app.reviewedAt).toISOString() : "",
    new Date(app.createdAt).toISOString(),
  ];
  return cells.map(csvEscape).join(",");
}

export async function GET(req: NextRequest) {
  const authError = await requireStaffPasscodeHeader(req);
  if (authError) return authError;

  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Database isn't configured." }, { status: 503 });
  }

  const params = req.nextUrl.searchParams;
  const { where, sort } = parseApplicationFilters(params);

  try {
    const db = getDb()!;
    const rows = await db
      .select()
      .from(staffApplications)
      .where(where)
      .orderBy(applicationOrderBy(sort))
      .limit(MAX_EXPORT_ROWS);

    const lines = [COLUMNS.map(csvEscape).join(","), ...rows.map(toCsvRow)];
    const csv = lines.join("\r\n");

    const season = params.get("season") || "all-seasons";
    const date = new Date().toISOString().slice(0, 10);
    const filename = `nexcoremc-staff-applications-${season.toLowerCase().replace(/\s+/g, "-")}-${date}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: describeDbError(err, "export applications") }, { status: 502 });
  }
}
