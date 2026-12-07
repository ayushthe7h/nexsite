import { NextRequest, NextResponse } from "next/server";
import { asc, desc, eq, gt, lt } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";
import { staffApplications, staffApplicationNotes } from "@/lib/schema";
import { verifyPasscode } from "@/lib/admin-auth";
import { requireStaffPasscodeHeader } from "@/lib/require-staff";
import { ALL_STATUSES } from "@/lib/staff-application-questions";
import { notifyStatusChange } from "@/lib/discord-webhook";
import { sendApprovalDm } from "@/lib/discord-dm";

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// ---------------------------------------------------------------------
// GET — one application in full, its admin notes, and the ids of its
// chronological neighbors (for the detail page's Prev/Next buttons).
// ---------------------------------------------------------------------
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authError = await requireStaffPasscodeHeader(req);
  if (authError) return authError;

  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Database isn't configured." }, { status: 503 });
  }

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid application id." }, { status: 400 });
  }

  try {
    const db = getDb()!;

    const [app] = await db.select().from(staffApplications).where(eq(staffApplications.id, id)).limit(1);
    if (!app) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const [notes, prevRows, nextRows] = await Promise.all([
      db
        .select()
        .from(staffApplicationNotes)
        .where(eq(staffApplicationNotes.applicationId, id))
        .orderBy(asc(staffApplicationNotes.createdAt)),
      db
        .select({ id: staffApplications.id })
        .from(staffApplications)
        .where(lt(staffApplications.id, id))
        .orderBy(desc(staffApplications.id))
        .limit(1),
      db
        .select({ id: staffApplications.id })
        .from(staffApplications)
        .where(gt(staffApplications.id, id))
        .orderBy(asc(staffApplications.id))
        .limit(1),
    ]);

    return NextResponse.json({
      application: app,
      notes,
      neighbors: { prevId: prevRows[0]?.id ?? null, nextId: nextRows[0]?.id ?? null },
    });
  } catch {
    return NextResponse.json({ error: "Couldn't load that application — try again in a moment." }, { status: 502 });
  }
}

// ---------------------------------------------------------------------
// PATCH — status change (Accept / Reject / On hold / Back to pending).
// Records who made the change and when.
// ---------------------------------------------------------------------
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const { passcode, status, reviewedBy } = (body ?? {}) as {
    passcode?: string;
    status?: string;
    reviewedBy?: string;
  };

  if (typeof passcode !== "string" || !(await verifyPasscode(passcode))) {
    return NextResponse.json({ error: "Invalid staff passcode." }, { status: 401 });
  }
  if (typeof status !== "string" || !(ALL_STATUSES as string[]).includes(status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  try {
    const db = getDb()!;
    const [updated] = await db
      .update(staffApplications)
      .set({
        status,
        reviewedBy: (reviewedBy || "Staff").trim().slice(0, 60),
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(staffApplications.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    notifyStatusChange(updated, req.nextUrl.origin).catch(() => {});

    // Approved -> the NexCoreMC bot DMs the applicant (once - re-accepting
    // an already-notified application doesn't DM them again).
    if (updated.status === "accepted" && updated.discordUserId && updated.dmStatus !== "sent") {
      const dmStatus = await sendApprovalDm(updated.discordUserId, {
        ign: updated.minecraftIgn,
        season: updated.season,
        siteOrigin: req.nextUrl.origin,
      });
      const [withDm] = await db
        .update(staffApplications)
        .set({ dmStatus })
        .where(eq(staffApplications.id, id))
        .returning();
      return NextResponse.json({ application: withDm ?? { ...updated, dmStatus } });
    }

    return NextResponse.json({ application: updated });
  } catch {
    return NextResponse.json({ error: "Couldn't update that application — try again in a moment." }, { status: 502 });
  }
}

// ---------------------------------------------------------------------
// DELETE — permanent. The spec calls for this to be gated to "the highest
// admin role"; this site has a single shared staff passcode with no
// per-admin roles (see src/lib/admin-auth.ts), so the closest honest
// equivalent is: same passcode gate as everything else here, plus an
// explicit confirm flag so this can never fire from a stray request.
// ---------------------------------------------------------------------
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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

  const { passcode, confirm } = (body ?? {}) as { passcode?: string; confirm?: boolean };

  if (typeof passcode !== "string" || !(await verifyPasscode(passcode))) {
    return NextResponse.json({ error: "Invalid staff passcode." }, { status: 401 });
  }
  if (confirm !== true) {
    return NextResponse.json({ error: "Deletion wasn't confirmed." }, { status: 400 });
  }

  try {
    const db = getDb()!;
    const [deleted] = await db.delete(staffApplications).where(eq(staffApplications.id, id)).returning({ id: staffApplications.id });

    if (!deleted) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't delete that application — try again in a moment." }, { status: 502 });
  }
}
