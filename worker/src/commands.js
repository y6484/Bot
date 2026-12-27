"use strict";

const { renderMenu, searchCommands } = require("./command-catalog");
const { calculate, formatTime } = require("./utilities");
const tools = require("./text-tools");
const { askAI } = require("./ai");
const fun = require("./fun-tools");

const startedAt = Date.now();
const MAX_REPLY_LENGTH = 3500;

const COMMANDS = {
  "!menu": (args) => renderMenu(args[0]),
  "!help": () => renderMenu(),
  "!ping": () => "🏓 Pong ! EMPEREUR CRIMSON est en ligne.",
  "!info": () => "👑 EMPEREUR CRIMSON — bot WhatsApp multi-utilisateurs en développement.",
  "!groupinfo": () => "Cette commande fonctionne uniquement dans un groupe WhatsApp.",
  "!admins": () => "Cette commande fonctionne uniquement dans un groupe WhatsApp.",
  "!membercount": () => "Cette commande fonctionne uniquement dans un groupe WhatsApp.",
  "!findcmd": (args) => searchCommands(args.join(" ")),
  "!alive": () => "🟢 EMPEREUR CRIMSON fonctionne depuis " + Math.floor((Date.now() - startedAt) / 1000) + " seconde(s).",
  "!time": () => "🕒 Heure du serveur : " + formatTime(),
  "!calc": (args) => {
    if (!args.length) return "Utilisation : !calc 12 * (4 + 3)";
    try { return "🧮 Résultat : " + calculate(args.join(" ")); }
    catch (error) { return "⚠️ " + error.message; }
  },
  "!reverse": (args) => args.length ? tools.reverseText(args.join(" ")) : "Utilisation : !reverse ton texte",
  "!uppercase": (args) => args.length ? args.join(" ").toLocaleUpperCase("fr") : "Utilisation : !uppercase ton texte",
  "!lowercase": (args) => args.length ? args.join(" ").toLocaleLowerCase("fr") : "Utilisation : !lowercase TON TEXTE",
  "!wordcount": (args) => args.length ? "📝 " + tools.countWords(args.join(" ")) + " mot(s)." : "Utilisation : !wordcount ton texte",
  "!charcount": (args) => args.length ? "🔢 " + tools.countCharacters(args.join(" ")) + " caractère(s), espaces compris." : "Utilisation : !charcount ton texte",
  "!titlecase": (args) => args.length ? tools.titleCase(args.join(" ")) : "Utilisation : !titlecase ton texte",
  "!initials": (args) => args.length ? "🔠 " + tools.initials(args.join(" ")) : "Utilisation : !initials prénom nom",
  "!unaccent": (args) => args.length ? tools.removeAccents(args.join(" ")) : "Utilisation : !unaccent texte accentué",
  "!slugify": (args) => args.length ? tools.slugify(args.join(" ")) : "Utilisation : !slugify Titre de page",
  "!base64": (args) => {
    try { return "🔐 " + tools.encodeBase64(args.join(" ")); }
    catch (error) { return "⚠️ " + error.message; }
  },
  "!unbase64": (args) => {
    try { return "🔓 " + tools.decodeBase64(args.join(" ")); }
    catch (error) { return "⚠️ " + error.message; }
  },
  "!binary": (args) => {
    try { return "💻 " + tools.toBinary(args.join(" ")); }
    catch (error) { return "⚠️ " + error.message; }
  },
  "!random": (args) => {
    try { return "🎲 Nombre : " + tools.randomInteger(args); }
    catch (error) { return "⚠️ " + error.message; }
  },
  "!dictionary": (args) => {
    const definition = tools.dictionaryLookup(args.join(" "));
    return definition ? "📖 " + args.join(" ") + " : " + definition : "Mot introuvable. Essaie : courage, respect, amitié, manga ou anime.";
  },
  "!emoji": (args) => {
    const emoji = tools.emojiFor(args.join(" "));
    return emoji || "Utilisation : !emoji joie | amour | feu | rire | triste | bravo | merci | étoile | anime | victoire";
  },
  "!rps": (args) => {
    const choice = String(args[0] || "").toLowerCase();
    const options = ["pierre", "feuille", "ciseaux"];
    if (!options.includes(choice)) return "✊ Utilisation : !rps pierre, !rps feuille ou !rps ciseaux";
    const bot = options[Math.floor(Math.random() * options.length)];
    const outcome = choice === bot ? "Égalité !" :
      ((choice === "pierre" && bot === "ciseaux") ||
       (choice === "feuille" && bot === "pierre") ||
       (choice === "ciseaux" && bot === "feuille")) ? "Tu gagnes !" : "Je gagne !";
    return "🎮 Toi : " + choice + " · Moi : " + bot + "\n" + outcome;
  },
  "!riddle": () => "🧩 Devinette : qu’est-ce qui a des aiguilles mais ne coud pas ? Réponse : une horloge.",
  "!joke": () => "😄 " + fun.joke(),
  "!motivation": () => "🌟 " + fun.motivation(),
  "!fact": () => "💡 " + fun.fact(),
  "!advice": () => "🧭 " + fun.advice(),
  "!choose": (args) => {
    try { return "🎯 Mon choix : " + fun.choose(args.join(" ").split("|")); }
    catch (error) { return "⚠️ " + error.message; }
  },
  "!quiz": (args) => {
    const answer = args.join(" ").toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (!answer) return "❓ Quiz : quelle planète est surnommée la planète rouge ? Réponds avec !quiz mars";
    return answer === "mars" ? "✅ Bonne réponse ! C'est Mars." : "❌ Pas encore. Réessaie avec !quiz <réponse>.";
  }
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

async function getCommandReplyAsync(text) {
  const source = String(text || "").trim();
  if (!source || source.length > 4000) return null;
  const parts = source.split(/\s+/);
  const command = parts.shift().toLowerCase();
  if (command === "!ai") return String(await askAI(parts.join(" "))).slice(0, MAX_REPLY_LENGTH);
  if (!Object.hasOwn(COMMANDS, command)) return null;
  try {
    const reply = COMMANDS[command](parts);
    if (reply == null) return null;
    return String(reply).slice(0, MAX_REPLY_LENGTH);
  } catch {
    return "⚠️ Une erreur est survenue pendant cette commande.";
  }
}

function getCommandReply(text) {
  const source = String(text || "").trim();
  if (!source || source.length > 4000) return null;
  const command = source.split(/\s+/)[0].toLowerCase();
  if (command === "!ai") return "La commande !ai est asynchrone. Utilise le gestionnaire de messages du worker.";
  const parts = source.split(/\s+/);
  const name = parts.shift().toLowerCase();
  if (!Object.hasOwn(COMMANDS, name)) return null;
  try {
    const reply = COMMANDS[name](parts);
    if (reply == null) return null;
    return String(reply).slice(0, MAX_REPLY_LENGTH);
  } catch {
    return "⚠️ Une erreur est survenue pendant cette commande.";
  }
}

module.exports = { extractText, getCommandReply, getCommandReplyAsync };
