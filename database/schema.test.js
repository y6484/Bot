"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");

test("profile signup trigger uses a valid dollar-quoted function body", () => {
  assert.match(schema, /as \$\$\s*begin[\s\S]*?return new;\s*end;\s*\$\$;/i);
});

test("new accounts receive the seeded free plan automatically", () => {
  assert.ok(schema.includes("insert into public.subscriptions (user_id, plan_key, status, starts_at)"));
  assert.ok(schema.includes("select new.id, 'free', 'active', now()"));
});

test("every application table has row-level security enabled", () => {
  for (const table of [
    "profiles", "plan_catalog", "subscriptions",
    "whatsapp_instances", "bot_preferences", "usage_events"
  ]) {
    assert.match(
      schema,
      new RegExp(`alter table public\\.${table} enable row level security;`, "i"),
      `RLS must be enabled for ${table}`
    );
  }
});

test("client policies do not allow subscription or instance writes", () => {
  assert.doesNotMatch(schema, /create policy[^;]+on public\.subscriptions\s+for\s+(insert|update|delete)/i);
  assert.doesNotMatch(schema, /create policy[^;]+on public\.whatsapp_instances\s+for\s+(insert|update|delete)/i);
});

test("Baileys credentials and QR codes are explicitly excluded from the database", () => {
  assert.match(schema, /Baileys authentication files MUST remain in private encrypted worker storage/i);
  assert.match(schema, /Never store Baileys auth credentials or QR codes here/i);
});
