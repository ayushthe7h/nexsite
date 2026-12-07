import { NextRequest, NextResponse } from "next/server";
import { avatarUrl, getSession, isDiscordAuthConfigured } from "@/lib/discord-auth";

// GET /api/auth/me - who's signed in with Discord (or null).
export async function GET(req: NextRequest) {
  const session = getSession(req);
  return NextResponse.json(
    {
      configured: isDiscordAuthConfigured(),
      user: session
        ? {
            id: session.id,
            username: session.username,
            displayName: session.globalName || session.username,
            avatarUrl: avatarUrl(session),
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
