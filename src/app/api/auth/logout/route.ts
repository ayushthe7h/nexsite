import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/discord-auth";

// POST /api/auth/logout - signs the applicant out of their Discord session.
export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
