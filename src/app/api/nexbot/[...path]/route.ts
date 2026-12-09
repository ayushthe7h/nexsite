import { NextRequest, NextResponse } from "next/server";

// Relay between the NexBot control panel (/nexbot) and the bot's own REST
// API running on the bot server. The browser only ever talks to this site;
// this route forwards the request to NEXBOT_API_URL server-side.
//
// Why a relay instead of calling the bot directly from the browser:
// - the site is HTTPS, so a browser would block calls to a plain
//   http://<ip>:<port> bot API (mixed content);
// - the bot API doesn't need CORS headers for this site;
// - the bot server's address never appears in the page's code.
//
// Only the endpoints the panel uses are forwarded - nothing else on the
// bot server is reachable through here. The Authorization header (the
// panel's session token) is passed through untouched; the password check
// and rate limiting all happen on the bot's side.

const ALLOWED: { method: string; path: RegExp }[] = [
  { method: "POST", path: /^login$/ },
  { method: "GET", path: /^config$/ },
  { method: "PUT", path: /^config$/ },
  { method: "GET", path: /^analytics\/(overview|commands|players|discord|joins)$/ },
];

const TIMEOUT_MS = 15_000;

async function relay(req: NextRequest, params: Promise<{ path: string[] }>) {
  const base = process.env.NEXBOT_API_URL?.replace(/\/+$/, "");
  if (!base) {
    return NextResponse.json(
      { error: "NexBot isn't connected yet — NEXBOT_API_URL hasn't been set on the website." },
      { status: 503 }
    );
  }

  const { path } = await params;
  const joined = path.join("/");
  if (!ALLOWED.some((a) => a.method === req.method && a.path.test(joined))) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const target = `${base}/api/${joined}${req.nextUrl.search}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  const auth = req.headers.get("authorization");
  if (auth) headers.Authorization = auth;
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;

  let body: string | undefined;
  if (req.method === "POST" || req.method === "PUT") {
    body = await req.text();
    headers["Content-Type"] = "application/json";
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const upstream = await fetch(target, { method: req.method, headers, body, signal: controller.signal, cache: "no-store" });
    const text = await upstream.text();
    return new NextResponse(text || "{}", {
      status: upstream.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    const timedOut = (err as Error)?.name === "AbortError";
    console.error("[nexbot-relay]", req.method, joined, timedOut ? "timed out" : err);
    return NextResponse.json(
      { error: timedOut ? "NexBot took too long to respond — is the bot online?" : "Couldn't reach NexBot — is the bot online?" },
      { status: 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, { params }: Ctx) {
  return relay(req, params);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return relay(req, params);
}
export async function PUT(req: NextRequest, { params }: Ctx) {
  return relay(req, params);
}
