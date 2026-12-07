import { NextRequest, NextResponse } from "next/server";
import { STATE_COOKIE, decodeSigned, isDiscordAuthConfigured, redirectUri, safeNextPath, setSessionCookie } from "@/lib/discord-auth";

// GET /api/auth/discord/callback - Discord sends the visitor back here
// after they click Authorize. Swaps the one-time code for their profile,
// then signs them in with a session cookie.
export async function GET(req: NextRequest) {
  const saved = decodeSigned<{ state: string; next: string }>(req.cookies.get(STATE_COOKIE)?.value);
  const next = safeNextPath(saved?.next);
  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(`${next}?login_error=${reason}`, req.nextUrl.origin));
    res.cookies.set(STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  };

  if (!isDiscordAuthConfigured()) return fail("not_configured");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (req.nextUrl.searchParams.get("error")) return fail("cancelled");
  if (!code || !state || !saved || saved.state !== state) return fail("expired");

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri(req),
      }),
    });
    if (!tokenRes.ok) {
      console.error("[discord-login] token exchange failed:", tokenRes.status, await tokenRes.text().catch(() => ""));
      return fail("discord");
    }
    const token = (await tokenRes.json()) as { access_token?: string };

    const meRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    if (!meRes.ok) return fail("discord");
    const me = (await meRes.json()) as { id: string; username: string; global_name?: string | null; avatar?: string | null };

    const res = NextResponse.redirect(new URL(next, req.nextUrl.origin));
    setSessionCookie(res, {
      id: me.id,
      username: me.username,
      globalName: me.global_name ?? null,
      avatar: me.avatar ?? null,
    });
    res.cookies.set(STATE_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  } catch (err) {
    console.error("[discord-login] callback error:", err);
    return fail("discord");
  }
}
