"use strict";

// Inspired by the category layout supplied for EMPEREUR CRIMSON.
// Only commands listed in ACTIVE_COMMANDS are executable today.
const CATEGORIES = [
  { id: "general", title: "Général", commands: ["menu", "help", "ping", "info", "alive", "time", "profile", "notes", "reportbug", "findcmd"] },
  { id: "ai", title: "Intelligence artificielle", commands: ["ai", "gpt", "claude", "gemini", "summarize", "translate", "vision", "code", "factcheck", "aimemory"] },
  { id: "anime", title: "Anime & manga", commands: ["animesearch", "randomanime", "randommanga", "animechars", "animequotes", "episodes", "topanime", "topmanga", "upcoming", "recommend"] },
  { id: "search", title: "Recherche", commands: ["google", "web", "images", "github", "webtoonsearch", "pinterest", "country", "dictionary"] },
  { id: "media", title: "Médias", commands: ["sticker", "toimg", "togif", "compress", "rotate", "trim", "audiofx", "tts", "ocr", "pdf"] },
  { id: "download", title: "Téléchargement", commands: ["youtube", "tiktok", "instagram", "facebook", "spotify", "mediafire", "gdrive", "subtitle"] },
  { id: "audio", title: "Audio", commands: ["play", "bass", "deep", "nightcore", "slow", "fast", "robot", "soundmeme"] },
  { id: "group", title: "Gestion de groupe", commands: ["welcome", "goodbye", "antilink", "antispam", "warn", "warnings", "mute", "unmute", "tagadmins", "groupinfo", "admins", "membercount"] },
  { id: "admin", title: "Administration", commands: ["settings", "language", "status", "maintenance", "ban", "unban", "auditlog", "backup"] },
  { id: "utility", title: "Utilitaires", commands: ["calc", "calendar", "currency", "units", "weather", "qr", "barcode", "base64", "unbase64", "binary", "random", "reverse", "uppercase", "lowercase", "wordcount", "charcount", "titlecase", "initials", "unaccent", "slugify", "url"] },
  { id: "games", title: "Jeux", commands: ["quiz", "trivia", "riddle", "math", "rps", "choose", "tictactoe", "hangman", "sudoku"] },
  { id: "quotes", title: "Citations", commands: ["advice", "quotes", "motivation", "fact", "joke", "dadjoke"] },
  { id: "sports", title: "Sports", commands: ["football", "scores", "standings", "fixtures", "players"] },
  { id: "movies", title: "Films & séries", commands: ["moviesearch", "moviedetail", "tvsearch", "tvdetail", "trailer"] },
  { id: "design", title: "Création & design", commands: ["logo", "textstyle", "poster", "wallpaper", "meme", "quoteimage"] },
  { id: "stickers", title: "Stickers & réactions", commands: ["smeme", "emojimix", "brat", "attp", "reaction", "emoji"] },
  { id: "news", title: "Actualités", commands: ["news", "technews", "animenews", "footballnews"] },
  { id: "account", title: "Compte & profil", commands: ["register", "balance", "level", "daily", "transactions"] },
  { id: "owner", title: "Propriétaire", commands: ["owner", "sysinfo", "pluginstatus", "reload", "setbotname"] }
];

const ACTIVE_COMMANDS = new Set([
  "menu", "help", "ping", "info", "findcmd", "alive", "time", "calc",
  "reverse", "uppercase", "lowercase", "wordcount", "base64", "unbase64",
  "binary", "random", "dictionary", "emoji", "charcount", "titlecase", "initials", "unaccent", "slugify", "groupinfo", "admins", "membercount", "rps", "riddle", "quiz", "joke", "motivation", "fact", "advice", "choose"
]);
if (process.env.AI_API_KEY) ACTIVE_COMMANDS.add("ai");

function findCategory(id) {
  const key = String(id || "").toLowerCase().replace(/^!/, "");
  return CATEGORIES.find((category) => category.id === key ||
    category.title.toLowerCase() === key);
}

function renderMenu(categoryId) {
  const heading = ["👑 EMPEREUR CRIMSON", "━━━━━━━━━━━━━━━━━━"];
  if (categoryId) {
    const category = findCategory(categoryId);
    if (!category) return null;
    return [
      ...heading, "📂 " + category.title, "",
      ...category.commands.map((name) =>
        (ACTIVE_COMMANDS.has(name) ? "✅" : "🔜") + " !" + name
      ),
      "", "✅ Disponible maintenant · 🔜 En préparation",
      "Tape !menu pour toutes les catégories."
    ].join("\n");
  }
  return [
    ...heading,
    "Sélectionne une catégorie avec !menu <catégorie> :", "",
    ...CATEGORIES.map((category, index) =>
      String(index + 1).padStart(2, "0") + ". " + category.title +
      " — " + category.commands.length + " commandes"
    ),
    "",
    "Commandes actives : !menu · !help · !ping · !calc · !reverse · !base64 · !quiz et autres.",
    "Les commandes 🔜 sont au catalogue, mais pas encore activées.",
    "━━━━━━━━━━━━━━━━━━", "Exemple : !menu anime"
  ].join("\n");
}

function searchCommands(query) {
  const needle = String(query || "").trim().toLowerCase().replace(/^!/, "");
  if (!needle) return "Utilisation : !findcmd <nom de commande>";
  const matches = CATEGORIES.flatMap((category) =>
    category.commands.filter((name) => name.includes(needle))
      .map((name) => ({ name, category: category.title, active: ACTIVE_COMMANDS.has(name) }))
  );
  if (!matches.length) return "Aucune commande trouvée pour : " + needle;
  return [
    "🔎 Résultats pour : " + needle,
    ...matches.slice(0, 20).map((item) =>
      (item.active ? "✅" : "🔜") + " !" + item.name + " — " + item.category
    ),
    matches.length > 20 ? "… et " + matches.length - 20 + " autres." : "",
    "🔜 = prévue, pas encore disponible."
  ].filter(Boolean).join("\n");
}

module.exports = { CATEGORIES, ACTIVE_COMMANDS, findCategory, renderMenu, searchCommands };
