"use strict";

const COMMANDS = {
  "!menu": () => [
    "👑 EMPEREUR CRIMSON",
    "",
    "!menu — afficher les commandes",
    "!ping — vérifier que le bot répond",
    "!info — informations sur le bot",
    "",
    "D'autres fonctions arriveront dans les prochaines versions."
  ].join("\n"),
  "!help": () => COMMANDS["!menu"](),
  "!ping": () => "🏓 Pong ! EMPEREUR CRIMSON est en ligne.",
  "!info": () => "👑 EMPEREUR CRIMSON — assistant WhatsApp multi-fonctions en développement."
};

function extractText(message) {
  const content = message?.message;
  return (
    content?.conversation ||
    content?.extendedTextMessage?.text ||
    content?.imageMessage?.caption ||
    content?.videoMessage?.caption ||
    ""
  ).trim();
}

function getCommandReply(text) {
  const command = String(text || "").trim().toLowerCase().split(/\s+/, 1)[0];
  return COMMANDS[command] ? COMMANDS[command]() : null;
}

module.exports = { extractText, getCommandReply };
