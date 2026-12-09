// Shape of the NexBot config object, exactly as GET /api/config returns it
// and PUT /api/config accepts it.

export interface RankConfig {
  displayName: string;
  price: number;
  roleId: string | null;
  description: string;
}

export interface NexBotConfig {
  server: { javaIp: string; bedrockIp: string; bedrockPort: number };
  welcome: { enabled: boolean; channelId: string; leaveChannelId: string; image: string };
  presence: { line2: string; line3: string };
  tickets: {
    ticketChannel: string;
    transcriptChannel: string;
    logChannel: string;
    timeoutChannel: string;
    staffRoleId: string;
    buyRoleId: string;
    ticketCooldownSeconds: number;
    ticketImage: string;
    ticketThumbnail: string;
    qrImage: string;
    categories: { serverissue: string; buy: string; punish: string; playerrepo: string; gene: string };
  };
  ranks: Record<"vipplus" | "core" | "boss" | "god" | "nex" | "custom", RankConfig>;
  rankVideos: Record<"chaos" | "void" | "nova" | "titan" | "supreme", string | null>;
  reportsRules: { reportsChannelId: string; rulesText: string };
  levelup: { enabled: boolean; channelId: string; message: string; roles: Record<string, string> };
  autoresponders: { ip: string; vote: string; qr: string };
  antiAdBypassRoles: string[];
  ownVc: { enabled: boolean; triggerChannelId: string };
}

export interface AnalyticsOverview {
  discordMemberCount: number;
  minecraftOnline: number;
  minecraftMax: number;
  minecraftServerOnline: boolean;
  totalCommandsUsed: number;
}
export interface CommandStat {
  command: string;
  count: number;
  uniqueUsers: number;
}
export interface PlayerPoint {
  timestamp: string;
  online: number;
  max: number;
}
export interface MemberPoint {
  timestamp: string;
  memberCount: number;
}
export interface JoinPoint {
  date: string;
  joins: number;
  leaves: number;
}

// ---------------------------------------------------------------------------
// The bot's real config may leave fields out or send null (e.g. an
// auto-responder that was never set). normalizeConfig fills every field the
// panel edits with a safe empty value, so no section can crash on a
// missing one, while keeping anything extra the bot sends untouched (so a
// save never drops fields the panel doesn't know about).
// ---------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v));
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : d);
const bool = (v: unknown) => v === true;
const nullableStr = (v: unknown) => (typeof v === "string" && v.trim() !== "" ? v : null);

function section<T extends Record<string, unknown>>(raw: unknown, fill: (o: Record<string, unknown>) => T): T {
  const o = isObj(raw) ? raw : {};
  return { ...o, ...fill(o) };
}

export function normalizeConfig(raw: unknown): NexBotConfig {
  const c = isObj(raw) ? raw : {};

  const ranksIn = isObj(c.ranks) ? c.ranks : {};
  const ranks: Record<string, RankConfig> = {};
  for (const [key, r] of Object.entries(ranksIn)) {
    ranks[key] = section(r, (o) => ({
      displayName: str(o.displayName),
      price: num(o.price),
      roleId: nullableStr(o.roleId),
      description: str(o.description),
    }));
  }

  const videosIn = isObj(c.rankVideos) ? c.rankVideos : {};
  const rankVideos: Record<string, string | null> = {};
  for (const k of ["chaos", "void", "nova", "titan", "supreme", ...Object.keys(videosIn)]) rankVideos[k] = nullableStr(videosIn[k]);

  const rolesIn = isObj(isObj(c.levelup) ? c.levelup.roles : null) ? ((c.levelup as Record<string, unknown>).roles as Record<string, unknown>) : {};
  const levelRoles: Record<string, string> = {};
  for (const [lvl, role] of Object.entries(rolesIn)) levelRoles[lvl] = str(role);

  return {
    ...c,
    server: section(c.server, (o) => ({ javaIp: str(o.javaIp), bedrockIp: str(o.bedrockIp), bedrockPort: num(o.bedrockPort, 19132) })),
    welcome: section(c.welcome, (o) => ({ enabled: bool(o.enabled), channelId: str(o.channelId), leaveChannelId: str(o.leaveChannelId), image: str(o.image) })),
    presence: section(c.presence, (o) => ({ line2: str(o.line2), line3: str(o.line3) })),
    tickets: section(c.tickets, (o) => ({
      ticketChannel: str(o.ticketChannel),
      transcriptChannel: str(o.transcriptChannel),
      logChannel: str(o.logChannel),
      timeoutChannel: str(o.timeoutChannel),
      staffRoleId: str(o.staffRoleId),
      buyRoleId: str(o.buyRoleId),
      ticketCooldownSeconds: num(o.ticketCooldownSeconds),
      ticketImage: str(o.ticketImage),
      ticketThumbnail: str(o.ticketThumbnail),
      qrImage: str(o.qrImage),
      categories: section(o.categories, (k) => ({
        serverissue: str(k.serverissue),
        buy: str(k.buy),
        punish: str(k.punish),
        playerrepo: str(k.playerrepo),
        gene: str(k.gene),
      })),
    })),
    ranks: ranks as NexBotConfig["ranks"],
    rankVideos: rankVideos as NexBotConfig["rankVideos"],
    reportsRules: section(c.reportsRules, (o) => ({ reportsChannelId: str(o.reportsChannelId), rulesText: str(o.rulesText) })),
    levelup: section(c.levelup, (o) => ({ enabled: bool(o.enabled), channelId: str(o.channelId), message: str(o.message), roles: levelRoles })),
    autoresponders: section(c.autoresponders, (o) => ({ ip: str(o.ip), vote: str(o.vote), qr: str(o.qr) })),
    antiAdBypassRoles: Array.isArray(c.antiAdBypassRoles) ? c.antiAdBypassRoles.map(str).filter(Boolean) : [],
    ownVc: section(c.ownVc, (o) => ({ enabled: bool(o.enabled), triggerChannelId: str(o.triggerChannelId) })),
  } as NexBotConfig;
}
