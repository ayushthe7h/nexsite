// Server-only. "Login with Discord" for /apply: a signed session cookie
// holding the applicant's Discord id + username, so the form knows who's
// applying (no typed-in usernames to fake) and "My Applications" can show
// only that person's own applications.
//
// The cookie is HMAC-signed with SESSION_SECRET - not encrypted, there's
// nothing secret in it, but it can't be forged or edited. Changing
// SESSION_SECRET signs everyone out.
//
// Env vars: DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, SESSION_SECRET, and
// optionally DISCORD_REDIRECT_URI (defaults to <site>/api/auth/discord/callback,
// which must also be added under OAuth2 -> Redirects in the Discord portal).
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE = "nx_session";
export const STATE_COOKIE = "nx_oauth_state";
const SESSION_DAYS = 30;

export interface DiscordSession {
  id: string; // Discord user id (snowflake)
  username: string; // unique handle, e.g. "notayush_xd"
  globalName: string | null; // display name, e.g. "Ayush"
  avatar: string | null; // avatar hash
  exp: number; // ms since epoch
}

export function isDiscordAuthConfigured(): boolean {
  return Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET && process.env.SESSION_SECRET);
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function encodeSigned(payload: unknown): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSigned<T>(raw: string | undefined): T | null {
  if (!raw || !process.env.SESSION_SECRET) return null;
  const [body, mac] = raw.split(".");
  if (!body || !mac) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function getSession(req: NextRequest): DiscordSession | null {
  const session = decodeSigned<DiscordSession>(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session || typeof session.id !== "string" || session.exp < Date.now()) return null;
  return session;
}

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setSessionCookie(res: NextResponse, user: Omit<DiscordSession, "exp">) {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  res.cookies.set(SESSION_COOKIE, encodeSigned({ ...user, exp }), { ...cookieBase, maxAge: SESSION_DAYS * 24 * 60 * 60 });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
}

export function newState(): string {
  return randomBytes(16).toString("hex");
}

export function redirectUri(req: NextRequest): string {
  return process.env.DISCORD_REDIRECT_URI || `${req.nextUrl.origin}/api/auth/discord/callback`;
}

// Only allow redirecting back to a path on this site (never an open redirect).
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/apply";
  return raw;
}

export function avatarUrl(session: Pick<DiscordSession, "id" | "avatar">): string {
  if (session.avatar) return `https://cdn.discordapp.com/avatars/${session.id}/${session.avatar}.png?size=64`;
  const index = Number((BigInt(session.id) >> BigInt(22)) % BigInt(6));
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}
