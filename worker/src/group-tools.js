"use strict";

const GROUP_COMMANDS = new Set(["!groupinfo", "!admins", "!membercount"]);

async function getGroupCommandReply(socket, jid, source) {
  const parts = String(source || "").trim().split(/\s+/u);
  const command = (parts.shift() || "").toLowerCase();
  if (!GROUP_COMMANDS.has(command)) return null;
  if (typeof jid !== "string" || !jid.endsWith("@g.us")) {
    return { text: "Cette commande fonctionne uniquement dans un groupe WhatsApp.", mentions: [] };
  }

  try {
    const metadata = await socket.groupMetadata(jid);
    const participants = Array.isArray(metadata?.participants) ? metadata.participants : [];
    const admins = participants.filter((participant) =>
      participant.admin === "admin" || participant.admin === "superadmin"
    );
    if (command === "!membercount") {
      return { text: "👥 Ce groupe compte " + participants.length + " membre(s).", mentions: [] };
    }
    if (command === "!groupinfo") {
      const subject = String(metadata.subject || "Groupe WhatsApp").slice(0, 120);
      const description = String(metadata.desc || "Aucune description.").slice(0, 300);
      return {
        text: "👥 " + subject + "\nMembres : " + participants.length +
          "\nAdministrateurs : " + admins.length + "\nDescription : " + description,
        mentions: []
      };
    }
    if (!admins.length) return { text: "Aucun administrateur n'a été trouvé.", mentions: [] };
    const mentions = admins.map((participant) => participant.id).filter(Boolean).slice(0, 30);
    const lines = mentions.map((id) => "• @" + id.split("@")[0].split(":")[0]);
    return {
      text: "🛡️ Administrateurs du groupe (" + mentions.length + ")\n" + lines.join("\n"),
      mentions
    };
  } catch {
    return { text: "Impossible de lire les informations du groupe pour le moment.", mentions: [] };
  }
}

module.exports = { GROUP_COMMANDS, getGroupCommandReply };
