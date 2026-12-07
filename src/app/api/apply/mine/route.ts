import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";
import { staffApplications } from "@/lib/schema";
import { getSession } from "@/lib/discord-auth";
import { describeDbError } from "@/lib/db-errors";
import { formatApplicationId } from "@/lib/staff-application-questions";

// GET /api/apply/mine - the signed-in applicant's own applications, newest
// first. Returns only what the status tracker needs - never staff notes,
// reviewer names or anything internal.
export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) {
    return NextResponse.json({ error: "Log in with Discord to see your applications." }, { status: 401 });
  }
  if (!isDbConfigured()) {
    return NextResponse.json({ applications: [] });
  }

  try {
    const db = getDb()!;

    // Applications sent before "Login with Discord" existed have no Discord
    // id, only the username that was typed in. Claim any that match this
    // account's username so they show up here (and can get the approval DM).
    await db
      .update(staffApplications)
      .set({ discordUserId: session.id })
      .where(and(isNull(staffApplications.discordUserId), eq(staffApplications.discordUsername, session.username.toLowerCase())));

    const rows = await db
      .select({
        id: staffApplications.id,
        season: staffApplications.season,
        status: staffApplications.status,
        minecraftIgn: staffApplications.minecraftIgn,
        createdAt: staffApplications.createdAt,
        reviewedAt: staffApplications.reviewedAt,
      })
      .from(staffApplications)
      .where(eq(staffApplications.discordUserId, session.id))
      .orderBy(desc(staffApplications.createdAt));

    return NextResponse.json(
      { applications: rows.map((r) => ({ ...r, applicationId: formatApplicationId(r.id) })) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json({ error: describeDbError(err, "load your applications") }, { status: 502 });
  }
}
