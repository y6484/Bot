"use strict";

const { createClient } = require("@supabase/supabase-js");
const { getActiveEntitlement } = require("./entitlements");

function send(res, status, body) {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Pragma", "no-cache");
  res.status(status).json(body);
}

function getBearerToken(req) {
  const value = req.headers.authorization || "";
  const match = /^Bearer\s+(.+)$/i.exec(value);
  return match ? match[1] : null;
}

module.exports = async function handler(req, res) {
  const action = String(req.query.action || "");

  if (!["connect", "status", "disconnect"].includes(action)) {
    return send(res, 404, { error: "unknown_action" });
  }
  if ((action === "status" && req.method !== "GET") ||
      (action !== "status" && req.method !== "POST")) {
    res.setHeader("Allow", action === "status" ? "GET" : "POST");
    return send(res, 405, { error: "method_not_allowed" });
  }

  const token = getBearerToken(req);
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  const workerUrl = process.env.BAILEYS_WORKER_URL;
  const serviceSecret = process.env.PLATFORM_SERVICE_SECRET;

  if (!token || !supabaseUrl || !supabaseAnonKey || !workerUrl ||
      !serviceSecret || serviceSecret.length < 32) {
    return send(res, 503, { error: "platform_not_configured" });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } }
    });
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) {
      return send(res, 401, { error: "invalid_session" });
    }

    // The tenant ID is derived only from the verified Supabase identity.
    // Never accept a tenant ID supplied by the browser.
    const tenantId = data.user.id;
    if (action === "connect") {
      let entitlement;
      try {
        entitlement = await getActiveEntitlement(supabase, tenantId);
      } catch (error) {
        console.error("Plan entitlement check failed:", error.message);
        return send(res, 503, { error: "plan_check_unavailable" });
      }
      if (!entitlement) return send(res, 403, { error: "active_plan_required" });
    }
    const method = action === "status" ? "GET" : "POST";
    const response = await fetch(
      new URL(`/v1/session/${action}`, workerUrl),
      {
        method,
        headers: {
          "x-platform-secret": serviceSecret,
          "x-tenant-id": tenantId,
          "accept": "application/json"
        },
        signal: AbortSignal.timeout(12000)
      }
    );

    const payload = await response.json().catch(() => ({}));
    return send(res, response.status, payload);
  } catch (error) {
    console.error("Platform session gateway error:", error.message);
    return send(res, 502, { error: "worker_unavailable" });
  }
};
