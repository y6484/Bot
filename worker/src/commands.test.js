"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { extractText, getCommandReply, getCommandReplyAsync } = require("./commands");
const { CATEGORIES, ACTIVE_COMMANDS, renderMenu, searchCommands } = require("./command-catalog");
const tools = require("./text-tools");

test("extracts normal, extended and media-caption text messages", () => {
  assert.equal(extractText({ message: { conversation: "hello" } }), "hello");
  assert.equal(extractText({ message: { extendedTextMessage: { text: "!ping" } } }), "!ping");
  assert.equal(extractText({ message: { imageMessage: { caption: "!menu" } } }), "!menu");
});

test("supports implemented commands and leaves future commands inactive", () => {
  assert.match(getCommandReply("!menu"), /EMPEREUR CRIMSON/);
  assert.match(getCommandReply("!ping"), /Pong/);
  assert.match(getCommandReply("!info"), /EMPEREUR CRIMSON/);
  assert.match(getCommandReply("!help"), /catégorie/);
  assert.match(getCommandReply("!ai bonjour"), /asynchrone/);
  assert.equal(getCommandReply("unknown"), null);
});

test("renders category menu and planned commands", () => {
  const menu = getCommandReply("!menu anime");
  assert.match(menu, /Anime & manga/);
  assert.match(menu, /!animesearch/);
  assert.match(menu, /🔜/);
  assert.equal(getCommandReply("!menu unknown"), null);
});

test("findcmd distinguishes active and planned catalog commands", () => {
  const result = getCommandReply("!findcmd anime");
  assert.match(result, /!animesearch/);
  assert.match(result, /prévue, pas encore disponible/);
  assert.match(searchCommands("not-a-command"), /Aucune commande/);
});

test("catalog categories and command names are unique and active commands exist", () => {
  assert.ok(CATEGORIES.length >= 15);
  const all = CATEGORIES.flatMap((category) => category.commands);
  assert.equal(new Set(all).size, all.length);
  for (const command of ACTIVE_COMMANDS) assert.ok(all.includes(command));
  assert.equal(renderMenu("ai").includes("Intelligence artificielle"), true);
  for (const command of ACTIVE_COMMANDS) assert.notEqual(getCommandReply("!" + command), null);
});

test("executes safe arithmetic and text commands", () => {
  assert.match(getCommandReply("!calc 2 + 3 * 4"), /14/);
  assert.match(getCommandReply("!calc 1 / 0"), /Division par zéro/);
  assert.match(getCommandReply("!time"), /UTC/);
  assert.match(getCommandReply("!alive"), /fonctionne depuis/);
  assert.equal(getCommandReply("!reverse Bonjour monde"), "ednom ruojnoB");
  assert.equal(getCommandReply("!uppercase Bonjour monde"), "BONJOUR MONDE");
  assert.equal(getCommandReply("!lowercase BONJOUR"), "bonjour");
  assert.match(getCommandReply("!wordcount un deux trois"), /3 mot/);
  assert.match(getCommandReply("!charcount été 😀"), /5 caractère/);
  assert.equal(getCommandReply("!titlecase bonjour LE monde"), "Bonjour Le Monde");
  assert.equal(getCommandReply("!initials jean-paul sartre"), "🔠 JPS");
  assert.equal(getCommandReply("!unaccent été déjà"), "ete deja");
  assert.equal(getCommandReply("!slugify L'été à Paris !"), "l-ete-a-paris");
  assert.equal(getCommandReply("!base64 salut"), "🔐 c2FsdXQ=");
  assert.equal(getCommandReply("!unbase64 c2FsdXQ="), "🔓 salut");
  assert.match(getCommandReply("!binary A"), /01000001/);
  assert.match(getCommandReply("!dictionary manga"), /Bande dessinée japonaise/);
  assert.equal(getCommandReply("!emoji feu"), "🔥");
  assert.match(getCommandReply("!rps pierre"), /Toi : pierre/);
  assert.match(getCommandReply("!riddle"), /horloge/);
  assert.match(getCommandReply("!quiz"), /planète rouge/);
  assert.match(getCommandReply("!quiz mars"), /Bonne réponse/);
  assert.match(getCommandReply("!joke"), /😄/);
  assert.match(getCommandReply("!motivation"), /🌟/);
  assert.match(getCommandReply("!fact"), /💡/);
  assert.match(getCommandReply("!advice"), /🧭/);
  assert.match(getCommandReply("!choose rouge | bleu"), /Mon choix : (rouge|bleu)/);
});

test("text tools validate input and preserve Unicode", () => {
  assert.equal(tools.reverseText("été 😀"), "😀 été");
  assert.equal(tools.countWords("  un   deux\n trois "), 3);
  assert.equal(tools.countCharacters("été 😀"), 5);
  assert.equal(tools.titleCase("bonjour LE monde"), "Bonjour Le Monde");
  assert.equal(tools.initials("jean-paul sartre"), "JPS");
  assert.equal(tools.removeAccents("été déjà"), "ete deja");
  assert.equal(tools.slugify("L'été à Paris !"), "l-ete-a-paris");
  assert.equal(tools.decodeBase64(tools.encodeBase64("été 😀")), "été 😀");
  assert.throws(() => tools.decodeBase64("%%%"));
  assert.throws(() => tools.toBinary("x".repeat(201)));
  assert.equal(tools.dictionaryLookup("MANGA") !== null, true);
});

test("command parser preserves user text case, rejects oversized input and caps replies", () => {
  assert.equal(getCommandReply("!uppercase MiXeD"), "MIXED");
  assert.equal(getCommandReply("!reverse MiXeD"), "DeXiM");
  assert.equal(getCommandReply("!ping " + "x".repeat(4001)), null);
  assert.equal(getCommandReply("!reverse " + "x".repeat(3900)).length <= 3500, true);
});

test("async command dispatcher handles AI command", async () => {
  const reply = await getCommandReplyAsync("!ai bonjour");
  assert.match(reply, /pas encore configuré/);
  assert.equal(await getCommandReplyAsync("!ping"), getCommandReply("!ping"));
});
