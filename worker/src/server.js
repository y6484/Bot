"use strict";

const crypto = require("node:crypto");
const express = require("express");
const { SessionManager } = require("./session-manager");
const { createRateLimiter } = require("./rate-limit");
const { parseEncryptionKey } = require("./encrypted-auth-state");

const app = express();
const manager = new SessionManager();
const PORT = Number(process.env.PORT || 3001);
const SERVICE_SECRET = process.env.PLATFORM_SERVICE_SECRET || "";
const connectLimit = createRateLimiter({ limit: 6, windowMs: 60_000 });
const statusLimit = createRateLimiter({ limit: 60, windowMs: 60_000 });
const disconnectLimit = createRateLimiter({ limit: 6, windowMs: 60_000 });

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb", strict: true }));

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function requirePlatformAccess(req, res, next) {
  if (SERVICE_SECRET.length < 32 || !safeEqual(req.get("x-platform-secret"), SERVICE_SECRET)) {
    return res.status(401).json({ error: "unauthorized" });
  }

  const tenantId = req.get("x-tenant-id") || "";
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(tenantId)) {
    return res.status(400).json({ error: "invalid_tenant_id" });
  }

  req.tenantId = tenantId;
  next();
}

function applyLimit(limiter) {
  return (req, res, next) => {
    const result = limiter(req.tenantId);
    res.set("RateLimit-Limit", String(result.limit));
    res.set("RateLimit-Remaining", String(result.remaining));
    if (!result.allowed) {
      res.set("Retry-After", String(result.retryAfterSeconds));
      return res.status(429).json({ error: "rate_limit_exceeded" });
    }
    next();
  };
}

app.get("/health", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ service: "empereur-crimson-worker", status: "ok" });
});

app.post("/v1/session/connect", requirePlatformAccess, applyLimit(connectLimit), async (req, res) => {
  try {
    const status = await manager.connect(req.tenantId);
    res.status(202).json(status);
  } catch (error) {
    console.error("Session start failed:", error.message);
    res.status(500).json({ error: "session_start_failed" });
  }
});

app.get("/v1/session/status", requirePlatformAccess, applyLimit(statusLimit), (req, res) => {
  res.set("Cache-Control", "no-store, private");
  res.json(manager.publicStatus(req.tenantId));
});

app.post("/v1/session/disconnect", requirePlatformAccess, applyLimit(disconnectLimit), async (req, res) => {
  try {
    res.json(await manager.disconnect(req.tenantId));
  } catch (error) {
    console.error("Session disconnect failed:", error.message);
    res.status(500).json({ error: "session_disconnect_failed" });
  }
});

if (require.main === module) {
  if (SERVICE_SECRET.length < 32) {
    console.error("PLATFORM_SERVICE_SECRET must contain at least 32 characters.");
    process.exit(1);
  }
  try { parseEncryptionKey(process.env.SESSION_ENCRYPTION_KEY); }
  catch (error) {
    console.error(error.message);
    process.exit(1);
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`EMPEREUR CRIMSON worker listening on port ${PORT}`);
  });

  async function shutdown() {
    server.close();
    await manager.closeAll();
    process.exit(0);
  }

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

module.exports = app;
