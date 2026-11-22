// Shared filter/sort parsing for the Staff Applications admin API - used
// by both the list endpoint (GET /api/apply) and the CSV export endpoint
// (GET /api/apply/export) so the two can never disagree about what a given
// set of query params matches.
import { and, asc, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";
import { staffApplications } from "@/lib/schema";
import {
  ALL_HOURS,
  ALL_PLATFORMS,
  ALL_POSITIONS,
  ALL_STATUSES,
  parseApplicationId,
} from "@/lib/staff-application-questions";

// Postgres's default LIKE escape char is backslash - escape the user's
// raw wildcards so a search for e.g. "100%_legit" can't be (mis)used as a
// pattern, and so usernames containing "_" (a valid Discord/IGN character)
// never accidentally match more rows than intended.
function escapeLikePattern(raw: string): string {
  return raw.replace(/[%_\\]/g, (ch) => `\\${ch}`);
}

export interface ParsedApplicationFilters {
  where: SQL | undefined;
  sort: "newest" | "oldest";
}

export function parseApplicationFilters(params: URLSearchParams): ParsedApplicationFilters {
  const conditions: SQL[] = [];

  const status = params.get("status");
  if (status && (ALL_STATUSES as string[]).includes(status)) {
    conditions.push(eq(staffApplications.status, status));
  }

  const position = params.get("position");
  if (position && (ALL_POSITIONS as string[]).includes(position)) {
    conditions.push(eq(staffApplications.position, position));
  }

  const platform = params.get("platform");
  if (platform && (ALL_PLATFORMS as string[]).includes(platform)) {
    conditions.push(eq(staffApplications.platform, platform));
  }

  const hours = params.get("hours");
  if (hours && (ALL_HOURS as string[]).includes(hours)) {
    conditions.push(eq(staffApplications.dailyActiveHours, hours));
  }

  const season = params.get("season");
  if (season) {
    conditions.push(eq(staffApplications.season, season));
  }

  const from = params.get("from");
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) conditions.push(gte(staffApplications.createdAt, d));
  }

  const to = params.get("to");
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) conditions.push(lte(staffApplications.createdAt, d));
  }

  const q = params.get("q")?.trim();
  if (q) {
    const asId = parseApplicationId(q);
    if (asId !== null) {
      conditions.push(eq(staffApplications.id, asId));
    } else {
      const pattern = `%${escapeLikePattern(q)}%`;
      const match = or(ilike(staffApplications.discordUsername, pattern), ilike(staffApplications.minecraftIgn, pattern));
      if (match) conditions.push(match);
    }
  }

  const sort = params.get("sort") === "oldest" ? "oldest" : "newest";

  return {
    where: conditions.length > 0 ? and(...conditions) : undefined,
    sort,
  };
}

export function applicationOrderBy(sort: "newest" | "oldest") {
  return sort === "oldest" ? asc(staffApplications.createdAt) : desc(staffApplications.createdAt);
}
