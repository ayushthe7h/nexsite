import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";
import { describeDbError } from "@/lib/db-errors";
import { staffApplications } from "@/lib/schema";
import { requireStaffPasscodeHeader } from "@/lib/require-staff";

// Powers the settings card's Total/Pending/Accepted/Rejected/On Hold
// counters and the sidebar's pending-count badge. Scoped to one season
// (defaults to whatever ?season= is passed - the panel passes the current
// season from its own settings fetch).
export async function GET(req: NextRequest) {
  const authError = await requireStaffPasscodeHeader(req);
  if (authError) return authError;

  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Database isn't configured." }, { status: 503 });
  }

  const season = req.nextUrl.searchParams.get("season");

  try {
    const db = getDb()!;
    const rows = await db
      .select({ status: staffApplications.status, count: sql<number>`count(*)` })
      .from(staffApplications)
      .where(season ? eq(staffApplications.season, season) : undefined)
      .groupBy(staffApplications.status);

    const counts = { pending: 0, accepted: 0, rejected: 0, on_hold: 0 };
    let total = 0;
    for (const row of rows) {
      const n = Number(row.count);
      total += n;
      if (row.status in counts) counts[row.status as keyof typeof counts] = n;
    }

    return NextResponse.json({ total, ...counts });
  } catch (err) {
    return NextResponse.json({ error: describeDbError(err, "load stats") }, { status: 502 });
  }
}
