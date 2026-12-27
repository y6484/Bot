"use strict";

const { renderMenu, searchCommands } = require("./command-catalog");

const COMMANDS = {
  "!menu": (args) => renderMenu(args[0]),
  "!help": () => renderMenu(),
  "!ping": () => "🏓 Pong ! EMPEREUR CRIMSON est en ligne.",
  "!info": () => "👑 EMPEREUR CRIMSON — bot WhatsApp multi-utilisateurs en développement.",
  "!findcmd": (args) => searchCommands(args.join(" "))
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
  const parts = String(text || "").trim().toLowerCase().split(/\s+/);
  const command = parts.shift();
  return COMMANDS[command] ? COMMANDS[command](parts) : null;
}

module.exports = { extractText, getCommandReply };
