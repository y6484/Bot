"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const pino = require("pino");
const { createCommandGuard } = require("./command-guard");
const {
  default: makeWASocket,
  Browsers,
  DisconnectReason
} = require("@whiskeysockets/baileys");
const { useEncryptedAuthState } = require("./encrypted-auth-state");
const { getGroupCommandReply } = require("./group-tools");

const logger = pino({ level: process.env.LOG_LEVEL || "warn" });

function tenantDirectory(root, tenantId) {
  const key = crypto.createHash("sha256").update(tenantId).digest("hex");
  return path.join(root, key);
}

class SessionManager {
  constructor(options = {}) {
    this.root = path.resolve(options.root || process.env.SESSION_ROOT || "./data/sessions");
    this.sessions = new Map();
    this.reconnectDelayMs = Number(options.reconnectDelayMs || 3000);
  }

  async connect(tenantId) {
    const current = this.sessions.get(tenantId);
    if (current && current.status === "open") return this.publicStatus(tenantId);
    if (current && current.status === "connecting" && !current.qr) return this.publicStatus(tenantId);
    if (current && current.status === "qr" && current.qr && Date.now() - current.qrUpdatedAt < 60_000) {
      return this.publicStatus(tenantId);
    }
    if (current?.socket) {
      try { current.socket.end(new Error("Pairing QR expired; restarting session")); } catch {}
    }

    const record = current || {
      status: "starting", qr: null, qrUpdatedAt: 0, phone: null, lastError: null,
      socket: null, reconnectTimer: null, generation: 0, stopping: false
    };
    clearTimeout(record.reconnectTimer);
    record.reconnectTimer = null;
    record.stopping = false;
    record.status = "connecting";
    record.qr = null;
    record.qrUpdatedAt = 0;
    record.lastError = null;
    record.generation += 1;
    this.sessions.set(tenantId, record);

    await this.startSocket(tenantId, record.generation);
    return this.publicStatus(tenantId);
  }

  async startSocket(tenantId, generation) {
    const record = this.sessions.get(tenantId);
    if (!record || record.stopping || record.generation !== generation) return;

    try {
      await fs.mkdir(this.root, { recursive: true, mode: 0o700 });
      await fs.chmod(this.root, 0o700);
      const authDirectory = tenantDirectory(this.root, tenantId);
      await fs.mkdir(authDirectory, { recursive: true, mode: 0o700 });
      await fs.chmod(authDirectory, 0o700);
      const { state, saveCreds } = await useEncryptedAuthState(authDirectory);
      if (record.stopping || record.generation !== generation) return;

      const socket = makeWASocket({
        auth: state, logger, printQRInTerminal: false,
        browser: Browsers.ubuntu("Chrome"),
        markOnlineOnConnect: false, syncFullHistory: false
      });
      record.socket = socket;
      record.status = "connecting";
      socket.ev.on("creds.update", saveCreds);

      const seenMessages = new Set();
      const allowCommand = createCommandGuard({ cooldownMs: 2000, maxEntries: 2000 });
      const allowAICommand = createCommandGuard({ cooldownMs: 15000, maxEntries: 2000 });
      socket.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify" || record.generation !== generation || record.stopping) return;
        const { extractText, getCommandReplyAsync } = require("./commands");
        for (const message of messages || []) {
          const key = message.key || {};
          if (key.fromMe || !key.remoteJid || key.remoteJid === "status@broadcast") continue;
          const messageId = key.id;
          if (!messageId || seenMessages.has(messageId)) continue;
          seenMessages.add(messageId);
          if (seenMessages.size > 500) seenMessages.delete(seenMessages.values().next().value);
          const messageText = extractText(message);
          if (!messageText.startsWith("!")) continue;
          const senderId = key.participant || key.remoteJid;
          const commandName = messageText.split(/\s+/u, 1)[0].toLowerCase();
          if (commandName === "!ai") {
            if (!allowAICommand(senderId)) continue;
          } else if (!allowCommand(senderId)) {
            continue;
          }
          const groupReply = await getGroupCommandReply(socket, key.remoteJid, messageText);
          if (groupReply) {
            try {
              await socket.sendMessage(key.remoteJid, { text: groupReply.text, mentions: groupReply.mentions }, { quoted: message });
            } catch (error) {
              logger.warn({ err: error, tenant: tenantId }, "Could not send group command reply");
            }
            continue;
          }
          const reply = await getCommandReplyAsync(messageText);
          if (!reply) continue;
          try {
            await socket.sendMessage(key.remoteJid, { text: reply }, { quoted: message });
          } catch (error) {
            logger.warn({ err: error, tenant: tenantId }, "Could not send command reply");
          }
        }
      });

      socket.ev.on("connection.update", async (update) => {
        if (record.generation !== generation || record.stopping) return;
        if (update.qr) {
          record.qr = update.qr;
          record.qrUpdatedAt = Date.now();
          record.status = "qr";
        }
        if (update.connection === "open") {
          record.status = "open";
          record.qr = null;
          record.qrUpdatedAt = 0;
          record.lastError = null;
          record.phone = socket.user?.id?.split(":")[0] || null;
        }
        if (update.connection === "close") {
          const code = update.lastDisconnect?.error?.output?.statusCode;
          record.socket = null;
          record.qr = null;
          record.qrUpdatedAt = 0;
          if (code === DisconnectReason.loggedOut) {
            record.status = "logged_out";
            record.lastError = "Session WhatsApp déconnectée. Une nouvelle liaison est nécessaire.";
            // A logged-out credential set cannot be reused for a fresh pairing.
            await fs.rm(authDirectory, { recursive: true, force: true }).catch((error) => {
              logger.warn({ err: error, tenant: tenantId }, "Could not clear logged-out credentials");
            });
            return;
          }
          record.status = "reconnecting";
          record.lastError = code ? `Connexion interrompue (code ${code}).` : "Connexion interrompue.";
          clearTimeout(record.reconnectTimer);
          record.reconnectTimer = setTimeout(() => {
            this.startSocket(tenantId, generation).catch((error) => {
              if (record.generation !== generation || record.stopping) return;
              record.status = "error";
              record.lastError = error.message;
            });
          }, this.reconnectDelayMs);
        }
      });
    } catch (error) {
      if (record.generation === generation && !record.stopping) {
        record.status = "error";
        record.lastError = error.message;
      }
      throw error;
    }
  }

  publicStatus(tenantId) {
    const record = this.sessions.get(tenantId);
    if (!record) return { status: "not_connected", phone: null, qr: null, lastError: null };
    return {
      status: record.status,
      phone: record.phone,
      // Only the authenticated internal API may return pairing QR data.
      qr: record.qr && Date.now() - record.qrUpdatedAt < 60_000 ? record.qr : null,
      qrExpired: Boolean(record.qr && Date.now() - record.qrUpdatedAt >= 60_000),
      lastError: record.lastError
    };
  }

  async disconnect(tenantId) {
    const record = this.sessions.get(tenantId);
    if (record) {
      record.stopping = true;
      record.status = "disconnecting";
      record.generation += 1;
      clearTimeout(record.reconnectTimer);
      try {
        if (record.socket) await record.socket.logout();
      } catch {
        // Remove local state even if WhatsApp is unreachable.
      }
      record.socket = null;
      this.sessions.delete(tenantId);
    }
    await fs.rm(tenantDirectory(this.root, tenantId), { recursive: true, force: true });
    return { status: "disconnected" };
  }

  async closeAll() {
    await Promise.all([...this.sessions.values()].map(async (record) => {
      record.stopping = true;
      record.generation += 1;
      clearTimeout(record.reconnectTimer);
      try {
        record.socket?.end(new Error("Worker shutting down"));
      } catch {
        // Best-effort graceful shutdown.
      }
    }));
  }
}

module.exports = { SessionManager };
