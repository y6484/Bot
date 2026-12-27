"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { calculate, formatTime } = require("./utilities");

test("calculator respects operator precedence and parentheses", () => {
  assert.equal(calculate("2 + 3 * 4"), 14);
  assert.equal(calculate("(2 + 3) * 4"), 20);
  assert.equal(calculate("-8 / 2"), -4);
  assert.equal(calculate("10 % 3"), 1);
});

test("calculator rejects invalid expressions and division by zero", () => {
  assert.throws(() => calculate(""), /vide/);
  assert.throws(() => calculate("2 / 0"), /zéro/);
  assert.throws(() => calculate("2 + process.exit()"), /invalide/);
  assert.throws(() => calculate("1..2"), /invalide/);
  assert.throws(() => calculate("1".repeat(81)), /longue/);
});

test("time utility returns an explicit UTC label", () => {
  assert.match(formatTime(new Date("2026-01-02T03:04:05Z")), /UTC/);
});
