// Optional Discord notifications for new/updated staff applications.
// Server-only - never imported by a "use client" file.
//
// The webhook URL is deliberately an env var, NOT a field in SiteSettings:
// that object is served by the public GET /api/settings, and a leaked
// Discord webhook URL lets anyone post arbitrary embeds into the staff
// server. Same "works with zero config" philosophy as DATABASE_URL - if
// it's unset, these calls are silent no-ops.
import { formatApplicationId, labelFor, POSITION_OPTIONS, STATUS_OPTIONS } from "@/lib/staff-application-questions";
import type { staffApplications } from "@/lib/schema";

type ApplicationRow = typeof staffApplications.$inferSelect;

const STATUS_HEX: Record<string, number> = {
  pending: 0xf59e0b,
  accepted: 0x10b981,
  rejected: 0xef4444,
  on_hold: 0x0ea5e9,
};

async function postEmbed(embed: Record<string, unknown>): Promise<void> {
  const url = process.env.STAFF_APPLICATIONS_WEBHOOK_URL;
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ embeds: [embed] }),
    });
  } catch (err) {
    // A failed Discord notification should never break the actual
    // application flow - log it server-side and move on.
    console.error("Staff application Discord webhook failed:", err);
  }
}

export async function notifyNewApplication(app: ApplicationRow, siteOrigin: string): Promise<void> {
  const appId = formatApplicationId(app.id);
  await postEmbed({
    title: `New staff application — ${appId}`,
    color: STATUS_HEX.pending,
    fields: [
      { name: "Minecraft IGN", value: app.minecraftIgn, inline: true },
      { name: "Discord", value: app.discordUsername, inline: true },
      { name: "Position", value: labelFor(POSITION_OPTIONS, app.position), inline: true },
      { name: "Season", value: app.season, inline: true },
    ],
    url: `${siteOrigin}/panel/applications/${app.id}`,
    timestamp: new Date().toISOString(),
  });
}

export async function notifyStatusChange(app: ApplicationRow, siteOrigin: string): Promise<void> {
  const appId = formatApplicationId(app.id);
  await postEmbed({
    title: `${appId} — ${labelFor(STATUS_OPTIONS, app.status)}`,
    color: STATUS_HEX[app.status] ?? 0x9ca3af,
    fields: [
      { name: "Minecraft IGN", value: app.minecraftIgn, inline: true },
      { name: "Discord", value: app.discordUsername, inline: true },
      { name: "Reviewed by", value: app.reviewedBy || "—", inline: true },
    ],
    url: `${siteOrigin}/panel/applications/${app.id}`,
    timestamp: new Date().toISOString(),
  });
}
