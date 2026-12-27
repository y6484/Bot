"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { extractText, getCommandReply } = require("./commands");

test("extracts normal and extended text messages", () => {
  assert.equal(extractText({ message: { conversation: "hello" } }), "hello");
  assert.equal(extractText({ message: { extendedTextMessage: { text: "!ping" } } }), "!ping");
});

test("supports the initial public commands", () => {
  assert.match(getCommandReply("!menu"), /!ping/);
  assert.match(getCommandReply("!ping"), /Pong/);
  assert.match(getCommandReply("!info"), /EMPEREUR CRIMSON/);
  assert.equal(getCommandReply("unknown"), null);
});
