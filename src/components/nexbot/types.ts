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
