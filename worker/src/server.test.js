"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

process.env.PLATFORM_SERVICE_SECRET = "test-platform-secret-with-more-than-32-characters";
const app = require("./server");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test("health endpoint is public and identifies the worker", async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    service: "empereur-crimson-worker",
    status: "ok"
  });
});

test("session routes reject requests without the internal secret", async () => {
  const response = await fetch(`${baseUrl}/v1/session/status`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
});

test("session routes reject malformed tenant identifiers", async () => {
  const response = await fetch(`${baseUrl}/v1/session/status`, {
    headers: {
      "x-platform-secret": process.env.PLATFORM_SERVICE_SECRET,
      "x-tenant-id": "../someone-else"
    }
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "invalid_tenant_id" });
});

test("session status is rate-limited per authenticated tenant", async () => {
  const headers = {
    "x-platform-secret": process.env.PLATFORM_SERVICE_SECRET,
    "x-tenant-id": "rate-limit-test-user"
  };
  let last;
  for (let index = 0; index < 60; index += 1) {
    last = await fetch(`${baseUrl}/v1/session/status`, { headers });
    assert.equal(last.status, 200);
  }
  const blocked = await fetch(`${baseUrl}/v1/session/status`, { headers });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("retry-after") !== null, true);
  assert.deepEqual(await blocked.json(), { error: "rate_limit_exceeded" });
});
