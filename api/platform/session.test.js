"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("./session");

function response() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("rejects unknown actions without touching external services", async () => {
  const res = response();
  await handler({ method: "GET", query: { action: "delete" }, headers: {} }, res);
  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "unknown_action");
  assert.equal(res.headers["Cache-Control"], "no-store, private");
});

test("enforces GET for status and POST for mutations", async () => {
  const statusRes = response();
  await handler({ method: "POST", query: { action: "status" }, headers: {} }, statusRes);
  assert.equal(statusRes.statusCode, 405);
  assert.equal(statusRes.headers.Allow, "GET");

  const connectRes = response();
  await handler({ method: "GET", query: { action: "connect" }, headers: {} }, connectRes);
  assert.equal(connectRes.statusCode, 405);
  assert.equal(connectRes.headers.Allow, "POST");
});

test("does not reveal internal configuration to anonymous callers", async () => {
  const res = response();
  await handler({ method: "POST", query: { action: "connect" }, headers: {} }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.error, "platform_not_configured");
});
