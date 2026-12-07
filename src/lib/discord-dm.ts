// Server-only. Sends the "you've been selected" DM through the NexCoreMC
// Discord bot when staff accept an application in /panel. Talks to
// Discord's REST API directly with the bot's token (DISCORD_BOT_TOKEN), so
// the bot's own Python code doesn't need any changes - it just has to be
// in the NexCoreMC server.
//
// Discord only lets a bot DM someone who shares a server with it and
// hasn't turned off DMs from server members. When that's not the case the
// send fails, and the panel shows "DM failed" so staff can message the
// applicant themselves.

const API = "https://discord.com/api/v10";

export async function sendApprovalDm(discordUserId: string, opts: { ign: string; season: string; siteOrigin: string }): Promise<string> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return "failed: DISCORD_BOT_TOKEN not set";

  const headers = { Authorization: `Bot ${token}`, "Content-Type": "application/json" };

  try {
    const channelRes = await fetch(`${API}/users/@me/channels`, {
      method: "POST",
      headers,
      body: JSON.stringify({ recipient_id: discordUserId }),
    });
    if (!channelRes.ok) return `failed: couldn't open DM (${channelRes.status})`;
    const channel = (await channelRes.json()) as { id: string };

    const msgRes = await fetch(`${API}/channels/${channel.id}/messages`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        embeds: [
          {
            title: "🎉 You've been selected!",
            description:
              `Congratulations **${opts.ign}** — your NexCoreMC staff application for **${opts.season}** has been **approved**.\n\n` +
              "Welcome to the team! A staff member will reach out to you soon with your role and next steps. " +
              "Keep an eye on your Discord DMs and the staff channels.",
            color: 0x10b981,
            footer: { text: "NexCoreMC Staff Team" },
            url: `${opts.siteOrigin}/apply/my`,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
    if (!msgRes.ok) {
      // 50007 = "Cannot send messages to this user" (DMs closed / no shared server)
      const body = (await msgRes.json().catch(() => ({}))) as { code?: number };
      return body.code === 50007 ? "failed: user's DMs are closed" : `failed: Discord error ${msgRes.status}`;
    }
    return "sent";
  } catch (err) {
    console.error("[approval-dm] error:", err);
    return "failed: couldn't reach Discord";
  }
}
