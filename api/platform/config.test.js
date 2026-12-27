"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("./config");

function response() {
  return {
    headers: {}, statusCode: 200, body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("config endpoint only allows GET", () => {
  const res = response();
  handler({ method: "POST" }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "GET");
});

test("config endpoint never exposes server-side secrets", () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousAnon = process.env.SUPABASE_ANON_KEY;
  const previousService = process.env.PLATFORM_SERVICE_SECRET;
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_ANON_KEY = "public-anon-key";
  process.env.PLATFORM_SERVICE_SECRET = "do-not-return-this";
  try {
    const res = response();
    handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, {
      supabaseUrl: "https://example.supabase.co",
      supabaseAnonKey: "public-anon-key"
    });
    assert.equal(JSON.stringify(res.body).includes("do-not-return-this"), false);
    assert.equal(res.headers["Cache-Control"], "no-store, private");
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = previousUrl;
    if (previousAnon === undefined) delete process.env.SUPABASE_ANON_KEY; else process.env.SUPABASE_ANON_KEY = previousAnon;
    if (previousService === undefined) delete process.env.PLATFORM_SERVICE_SECRET; else process.env.PLATFORM_SERVICE_SECRET = previousService;
  }
});

test("config endpoint rejects non-HTTPS Supabase URLs", () => {
  const previousUrl = process.env.SUPABASE_URL;
  const previousAnon = process.env.SUPABASE_ANON_KEY;
  process.env.SUPABASE_URL = "http://example.supabase.co";
  process.env.SUPABASE_ANON_KEY = "public-anon-key";
  try {
    const res = response();
    handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error, "auth_not_configured");
  } finally {
    if (previousUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = previousUrl;
    if (previousAnon === undefined) delete process.env.SUPABASE_ANON_KEY; else process.env.SUPABASE_ANON_KEY = previousAnon;
  }
});
