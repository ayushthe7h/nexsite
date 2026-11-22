import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";
import { staffApplicationNotes, staffApplications } from "@/lib/schema";
import { verifyPasscode } from "@/lib/admin-auth";

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const MAX_NOTE_LENGTH = 2000;

// POST — add an internal, admin-only note to an application. Never shown
// to the applicant (there's no applicant-facing status page at all).
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Database isn't configured." }, { status: 503 });
  }

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid application id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { passcode, adminName, note } = (body ?? {}) as { passcode?: string; adminName?: string; note?: string };

  if (typeof passcode !== "string" || !(await verifyPasscode(passcode))) {
    return NextResponse.json({ error: "Invalid staff passcode." }, { status: 401 });
  }
  if (typeof note !== "string" || !note.trim() || note.trim().length > MAX_NOTE_LENGTH) {
    return NextResponse.json({ error: "Enter a note (up to 2000 characters)." }, { status: 400 });
  }

  try {
    const db = getDb()!;

    const [app] = await db.select({ id: staffApplications.id }).from(staffApplications).where(eq(staffApplications.id, id)).limit(1);
    if (!app) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const [created] = await db
      .insert(staffApplicationNotes)
      .values({
        applicationId: id,
        adminName: (adminName || "Staff").trim().slice(0, 60),
        note: note.trim(),
      })
      .returning();

    return NextResponse.json({ note: created });
  } catch {
    return NextResponse.json({ error: "Couldn't save that note — try again in a moment." }, { status: 502 });
  }
}
