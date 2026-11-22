// Shared shape + defaults for the website's admin-controlled settings
// (maintenance mode, announcement banner, displayed server info, FX).
//
// Imported by BOTH the client-side SiteSettingsContext and the server-side
// /api/settings route handler, so this file must stay free of "use client"
// directives and browser-only APIs (no localStorage, no window).

export interface SiteSettings {
  // Maintenance Mode
  maintenanceMode: boolean;
  maintenanceMessage: string;
  maintenanceEta: string;
  allowStaffBypass: boolean;

  // Global Site Alert / Top Announcement Banner
  topBannerEnabled: boolean;
  topBannerText: string;
  topBannerType: "event" | "urgent" | "info" | "success";
  topBannerLink: string;

  // Store & Perks
  storeLive: boolean;
  // Whether /store is open to visitors. Separate from the (unused, legacy)
  // storeLive flag above, whose saved value is already false on the live
  // DB - reusing it would have closed the store the moment this shipped.
  storeOpen: boolean;
  storeClosedMessage: string;
  storeDiscountCode: string;
  storeDiscountPercent: number;

  // Network & Social Links
  discordUrl: string;
  serverIp: string;
  javaPort: string;
  bedrockPort: string;

  // Visual FX
  fxConfetti: boolean;
  fxGlow: boolean;

  // Staff Applications (/apply). Public fields only - the optional
  // Discord webhook URL lives in an env var (STAFF_APPLICATIONS_WEBHOOK_URL)
  // instead of here, because this whole object is served by the PUBLIC
  // GET /api/settings and a webhook URL leaking would let anyone spam the
  // staff Discord with fake embeds.
  staffApplicationsOpen: boolean;
  currentSeason: string;
  closedMessage: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  maintenanceMode: false,
  maintenanceMessage: "We are currently performing scheduled cluster upgrades and network latency optimization.",
  maintenanceEta: "Today at 11:30 PM IST",
  allowStaffBypass: true,

  topBannerEnabled: true,
  topBannerText: "🔥 Weekend 2x Coins & XP Event is LIVE across Survival SMP and Bedwars! Join now.",
  topBannerType: "event",
  topBannerLink: "https://discord.gg/nexcoremc",

  storeLive: false,
  storeOpen: true,
  storeClosedMessage: "The store is closed right now. Join our Discord to find out when it reopens.",
  storeDiscountCode: "LAUNCH20",
  storeDiscountPercent: 20,

  discordUrl: "https://discord.gg/nexcoremc",
  serverIp: "nexcoremc.in",
  javaPort: "25565",
  bedrockPort: "25567",

  fxConfetti: true,
  fxGlow: true,

  staffApplicationsOpen: true,
  currentSeason: "Season 1",
  closedMessage: "Staff applications are currently closed. Join our Discord to get notified when they open.",
};

// Merges any partial/unknown-shaped object (an older localStorage cache, a
// partial DB row, a bad request body) on top of the defaults, so a missing
// or unexpected field never crashes the app.
export function mergeWithDefaults(partial: unknown): SiteSettings {
  if (typeof partial !== "object" || partial === null) {
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...(partial as Partial<SiteSettings>) };
}
