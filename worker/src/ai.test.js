"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { askAI, getConfig } = require("./ai");

test("AI stays disabled without a server-side key", async () => {
  const result = await askAI("Bonjour", { env: {} });
  assert.match(result, /pas encore configuré/);
});

test("AI configuration requires HTTPS and a key", () => {
  assert.throws(() => getConfig({ AI_API_KEY: "test", AI_BASE_URL: "http://example.com/v1" }), /HTTPS/);
  assert.equal(getConfig({}).apiKey, undefined);
});

test("AI sends bounded prompt to configured compatible endpoint", async () => {
  let request;
  const result = await askAI("Explique les mangas", {
    env: { AI_API_KEY: "test-key", AI_BASE_URL: "https://ai.example/v1", AI_MODEL: "demo-model" },
    fetch: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ choices: [{ message: { content: "Un manga est une bande dessinée." } }] }) };
    }
  });
  assert.equal(request.url, "https://ai.example/v1/chat/completions");
  assert.equal(request.options.headers.Authorization, "Bearer test-key");
  assert.equal(JSON.parse(request.options.body).model, "demo-model");
  assert.match(result, /Un manga est une bande dessinée/);
});

test("AI handles rate limits and oversized prompts safely", async () => {
  const limited = await askAI("Salut", {
    env: { AI_API_KEY: "test" },
    fetch: async () => ({ ok: false, status: 429 })
  });
  assert.match(limited, /temporairement limité/);
  const tooLong = await askAI("x".repeat(1201), { env: { AI_API_KEY: "test" } });
  assert.match(tooLong, /trop longue/);
});
