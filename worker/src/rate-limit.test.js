"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRateLimiter } = require("./rate-limit");

test("enforces a per-key limit and returns retry metadata", () => {
  let now = 1_000;
  const limit = createRateLimiter({ limit: 2, windowMs: 5_000, now: () => now });

  assert.deepEqual(limit("user-a"), {
    allowed: true, limit: 2, remaining: 1, retryAfterSeconds: 5
  });
  assert.equal(limit("user-a").allowed, true);
  const blocked = limit("user-a");
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.equal(blocked.retryAfterSeconds, 5);

  // Separate tenants receive independent buckets.
  assert.equal(limit("user-b").allowed, true);

  now += 5_000;
  assert.equal(limit("user-a").allowed, true);
});
