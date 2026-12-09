// Client-side NexBot API helper. Every call goes through this site's relay
// (/api/nexbot/*, see src/app/api/nexbot/[...path]/route.ts), which
// forwards it to the bot server set in NEXBOT_API_URL.
//
// The session token lives in sessionStorage, so it's cleared when the tab
// closes. Nothing here ever logs the password or the token.

export const API_BASE_URL = "/api/nexbot";
const TOKEN_KEY = "nexbot_token";

export class NexBotError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, expiresAt } = JSON.parse(raw) as { token: string; expiresAt?: string };
    if (expiresAt && new Date(expiresAt).getTime() < Date.now()) {
      sessionStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

export function setToken(token: string, expiresAt?: string) {
  try {
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token, expiresAt }));
  } catch {
    // Ignore - the session just won't survive a reload.
  }
}

export function clearToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore
  }
}

// Fired when any call returns 401, so the page can drop back to the
// password screen with "Session expired".
export const SESSION_EXPIRED_EVENT = "nexbot:session-expired";

export async function login(password: string): Promise<{ token: string; expiresAt?: string }> {
  return request("/login", { method: "POST", body: { password: password.trim() }, auth: false });
}

export async function api<T>(path: string, opts: { method?: "GET" | "PUT"; body?: unknown } = {}): Promise<T> {
  return request<T>(path, { ...opts, auth: true });
}

async function request<T>(path: string, opts: { method?: string; body?: unknown; auth: boolean }): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.auth) {
    const token = getToken();
    if (!token) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      throw new NexBotError("Session expired, please log in again.", 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new NexBotError("Something went wrong, try again.", 0);
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && opts.auth) {
    clearToken();
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    throw new NexBotError("Session expired, please log in again.", 401);
  }
  if (!res.ok) {
    throw new NexBotError((data as { error?: string })?.error || "Something went wrong, try again.", res.status);
  }
  return data as T;
}
