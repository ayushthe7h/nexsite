import { NextRequest, NextResponse } from "next/server";
import { verifyPasscode } from "@/lib/admin-auth";

// Shared gate for the read side of the Staff Applications admin API
// (list/export/stats/detail). GET requests can't carry a JSON body the way
// the panel's existing admin endpoints do (POST /api/settings,
// POST /api/panel/login, etc.), so these send the passcode as a header
// instead. The write side (status change/notes/delete) still takes the
// passcode in the JSON body, same as the rest of the panel's API.
export async function requireStaffPasscodeHeader(req: NextRequest): Promise<NextResponse | null> {
  const passcode = req.headers.get("x-staff-passcode");
  if (typeof passcode !== "string" || !(await verifyPasscode(passcode))) {
    return NextResponse.json({ error: "Invalid staff passcode." }, { status: 401 });
  }
  return null;
}
