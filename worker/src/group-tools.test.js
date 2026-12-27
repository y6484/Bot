"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getGroupCommandReply } = require("./group-tools");

test("group commands are ignored when the message is not a group command", async () => {
  assert.equal(await getGroupCommandReply({}, "123@s.whatsapp.net", "!ping"), null);
});

test("group information commands reject private chats", async () => {
  const result = await getGroupCommandReply({}, "123@s.whatsapp.net", "!groupinfo");
  assert.match(result.text, /uniquement dans un groupe/);
});

test("group info reports participant and admin counts", async () => {
  const socket = { groupMetadata: async () => ({
    subject: "Otaku Club", desc: "Anime discussions",
    participants: [{ id: "1@s.whatsapp.net", admin: "superadmin" }, { id: "2@s.whatsapp.net", admin: null }, { id: "3@s.whatsapp.net", admin: "admin" }]
  }) };
  const result = await getGroupCommandReply(socket, "group@g.us", "!groupinfo");
  assert.match(result.text, /Otaku Club/);
  assert.match(result.text, /Membres : 3/);
  assert.match(result.text, /Administrateurs : 2/);
});

test("admins command returns mention metadata without modifying the group", async () => {
  const socket = { groupMetadata: async () => ({
    participants: [{ id: "123:4@s.whatsapp.net", admin: "admin" }, { id: "456@s.whatsapp.net", admin: null }]
  }) };
  const result = await getGroupCommandReply(socket, "group@g.us", "!admins");
  assert.deepEqual(result.mentions, ["123:4@s.whatsapp.net"]);
  assert.match(result.text, /@123/);
});
