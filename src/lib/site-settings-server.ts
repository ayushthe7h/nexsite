// Server-only read of the live site settings row, for route handlers that
// need to check a setting (e.g. "are staff applications open?") without
// trusting whatever the client last displayed. Mirrors the GET logic in
// src/app/api/settings/route.ts, but as a reusable function instead of an
// HTTP round-trip - kept separate from site-settings-defaults.ts because
// that file is shared with the client bundle and must stay free of
// server-only imports (the DB client included).
import { eq } from "drizzle-orm";
import { getDb, isDbConfigured } from "@/lib/db";
import { siteSettings } from "@/lib/schema";
import { DEFAULT_SETTINGS, mergeWithDefaults, type SiteSettings } from "@/lib/site-settings-defaults";

const ROW_ID = 1;

export async function getCurrentSiteSettings(): Promise<SiteSettings> {
  if (!isDbConfigured()) return DEFAULT_SETTINGS;

  try {
    const db = getDb()!;
    const rows = await db.select().from(siteSettings).where(eq(siteSettings.id, ROW_ID)).limit(1);
    if (rows.length === 0) return DEFAULT_SETTINGS;
    return mergeWithDefaults(rows[0].data);
  } catch {
    return DEFAULT_SETTINGS;
  }
}
