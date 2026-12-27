"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getActiveEntitlement } = require("./entitlements");

function fakeClient(rows) {
  return {
    from(table) {
      return {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        limit() { return this; },
        async maybeSingle() { return { data: rows[table] || null, error: null }; }
      };
    }
  };
}

test("returns the active public plan and session allowance", async () => {
  const client = fakeClient({
    subscriptions: { plan_key: "free", ends_at: null },
    plan_catalog: { max_whatsapp_sessions: 1 }
  });
  assert.deepEqual(await getActiveEntitlement(client, "user-1"), {
    planKey: "free", maxWhatsAppSessions: 1
  });
});

test("rejects expired subscriptions and missing plans", async () => {
  const expired = fakeClient({
    subscriptions: { plan_key: "free", ends_at: "2020-01-01T00:00:00Z" },
    plan_catalog: { max_whatsapp_sessions: 1 }
  });
  assert.equal(await getActiveEntitlement(expired, "user-1", Date.now()), null);
  const missingPlan = fakeClient({
    subscriptions: { plan_key: "deleted", ends_at: null }
  });
  assert.equal(await getActiveEntitlement(missingPlan, "user-1"), null);
});

test("rejects a plan that grants no WhatsApp sessions", async () => {
  const client = fakeClient({
    subscriptions: { plan_key: "disabled", ends_at: null },
    plan_catalog: { max_whatsapp_sessions: 0 }
  });
  assert.equal(await getActiveEntitlement(client, "user-1"), null);
});

test("propagates database errors so the gateway can fail closed", async () => {
  const client = {
    from() {
      return {
        select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; },
        async maybeSingle() { return { data: null, error: new Error("database unavailable") }; }
      };
    }
  };
  await assert.rejects(() => getActiveEntitlement(client, "user-1"), /database unavailable/);
});
