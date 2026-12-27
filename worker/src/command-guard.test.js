"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createCommandGuard } = require("./command-guard");

test("blocks rapid repeat commands from the same sender", () => {
  const allow = createCommandGuard({ cooldownMs: 2000 });
  assert.equal(allow("user-a", 1000), true);
  assert.equal(allow("user-a", 2500), false);
  assert.equal(allow("user-a", 3000), true);
});

test("keeps sender cooldowns isolated", () => {
  const allow = createCommandGuard({ cooldownMs: 2000 });
  assert.equal(allow("user-a", 1000), true);
  assert.equal(allow("user-b", 1000), true);
  assert.equal(allow("user-a", 1500), false);
});

test("rejects empty sender identifiers and bounds memory", () => {
  const allow = createCommandGuard({ cooldownMs: 1000, maxEntries: 2 });
  assert.equal(allow("", 1000), false);
  assert.equal(allow("a", 1000), true);
  assert.equal(allow("b", 1000), true);
  assert.equal(allow("c", 1000), true);
  assert.equal(allow("c", 1100), false);
});
