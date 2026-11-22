// Server-only. One-way hash for the submitter's IP on a staff application -
// just enough to power the "3 submissions/hour" and "already applied this
// season" checks without keeping a readable IP log (see schema.ts's
// staffApplications.ipHash for why).
import { createHash } from "crypto";

export function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

export function getClientIp(req: { headers: Headers }): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
