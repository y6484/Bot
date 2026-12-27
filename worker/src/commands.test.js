"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { extractText, getCommandReply } = require("./commands");
const { CATEGORIES, ACTIVE_COMMANDS, renderMenu, searchCommands } = require("./command-catalog");

test("extracts normal, extended and media-caption text messages", () => {
  assert.equal(extractText({ message: { conversation: "hello" } }), "hello");
  assert.equal(extractText({ message: { extendedTextMessage: { text: "!ping" } } }), "!ping");
  assert.equal(extractText({ message: { imageMessage: { caption: "!menu" } } }), "!menu");
});

test("supports only the commands actually implemented", () => {
  assert.match(getCommandReply("!menu"), /EMPEREUR CRIMSON/);
  assert.match(getCommandReply("!ping"), /Pong/);
  assert.match(getCommandReply("!info"), /EMPEREUR CRIMSON/);
  assert.match(getCommandReply("!help"), /catégories/);
  assert.equal(getCommandReply("!ai bonjour"), null);
  assert.equal(getCommandReply("unknown"), null);
});

test("renders a category-specific menu and marks planned commands", () => {
  const menu = getCommandReply("!menu anime");
  assert.match(menu, /Anime & manga/);
  assert.match(menu, /!animesearch/);
  assert.match(menu, /🔜/);
  assert.equal(getCommandReply("!menu unknown"), null);
});

test("findcmd searches the catalog without claiming planned commands work", () => {
  const result = getCommandReply("!findcmd anime");
  assert.match(result, /!animesearch/);
  assert.match(result, /prévue, pas encore disponible/);
  assert.match(searchCommands("not-a-command"), /Aucune commande/);
});

test("catalog categories and command names are unique and active commands exist", () => {
  assert.ok(CATEGORIES.length >= 15);
  const all = CATEGORIES.flatMap((category) => category.commands);
  assert.equal(new Set(all).size, all.length);
  for (const command of ACTIVE_COMMANDS) {
    assert.ok(all.includes(command), "active command missing from catalog: " + command);
  }
  assert.equal(renderMenu("ai").includes("Intelligence artificielle"), true);
});

test("executes safe utility commands", () => {
  assert.match(getCommandReply("!calc 2 + 3 * 4"), /14/);
  assert.match(getCommandReply("!calc 1 / 0"), /Division par zéro/);
  assert.match(getCommandReply("!time"), /UTC/);
  assert.match(getCommandReply("!alive"), /fonctionne depuis/);
});
