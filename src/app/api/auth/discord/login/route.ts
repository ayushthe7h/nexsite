import { NextRequest, NextResponse } from "next/server";
import { STATE_COOKIE, encodeSigned, isDiscordAuthConfigured, newState, redirectUri, safeNextPath } from "@/lib/discord-auth";

// GET /api/auth/discord/login?next=/apply - sends the visitor to Discord's
// "Authorize" screen. Only asks for `identify` (id, username, avatar) -
// never email, servers or messages.
export async function GET(req: NextRequest) {
  const next = safeNextPath(req.nextUrl.searchParams.get("next"));

  if (!isDiscordAuthConfigured()) {
    return NextResponse.redirect(new URL(`${next}?login_error=not_configured`, req.nextUrl.origin));
  }

  const state = newState();
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID!,
    redirect_uri: redirectUri(req),
    response_type: "code",
    scope: "identify",
    state,
    prompt: "none",
  });

  const res = NextResponse.redirect(`https://discord.com/oauth2/authorize?${params.toString()}`);
  // Short-lived, signed: proves the callback came from a login we started
  // (CSRF protection) and remembers where to send them afterwards.
  res.cookies.set(STATE_COOKIE, encodeSigned({ state, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 10 * 60,
  });
  return res;
}
