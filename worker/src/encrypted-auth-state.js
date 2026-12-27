"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { BufferJSON, initAuthCreds, proto } = require("@whiskeysockets/baileys");

const VERSION = 1;

function parseEncryptionKey(value) {
  const raw = String(value || "").trim();
  if (!raw) throw new Error("SESSION_ENCRYPTION_KEY is required; refusing to store WhatsApp credentials in plaintext.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32 || key.toString("base64").replace(/=+$/, "") !== raw.replace(/=+$/, "")) {
    throw new Error("SESSION_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  }
  return key;
}

function encryptText(plaintext, key, randomBytes = crypto.randomBytes) {
  const iv = randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    v: VERSION,
    alg: "A256GCM",
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: ciphertext.toString("base64")
  });
}

function decryptText(serialized, key) {
  const envelope = JSON.parse(serialized);
  if (!envelope || envelope.v !== VERSION || envelope.alg !== "A256GCM") {
    throw new Error("Unsupported encrypted session file format.");
  }
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const data = Buffer.from(envelope.data, "base64");
  if (iv.length !== 12 || tag.length !== 16) throw new Error("Invalid encrypted session envelope.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

function safeFileName(file) {
  return String(file).replace(/\\//g, "__").replace(/:/g, "-");
}

function createSerialQueue() {
  const queues = new Map();
  return async function run(key, operation) {
    const previous = queues.get(key) || Promise.resolve();
    let release;
    const current = new Promise((resolve) => { release = resolve; });
    queues.set(key, current);
    await previous.catch(() => {});
    try { return await operation(); }
    finally {
      release();
      if (queues.get(key) === current) queues.delete(key);
    }
  };
}

async function useEncryptedAuthState(folder, encodedKey = process.env.SESSION_ENCRYPTION_KEY) {
  const key = parseEncryptionKey(encodedKey);
  await fs.mkdir(folder, { recursive: true, mode: 0o700 });
  await fs.chmod(folder, 0o700);
  const runSerial = createSerialQueue();

  const filePath = (file) => path.join(folder, safeFileName(file));
  const readData = async (file) => runSerial(file, async () => {
    try {
      const encrypted = await fs.readFile(filePath(file), "utf8");
      const plaintext = decryptText(encrypted, key);
      return JSON.parse(plaintext, BufferJSON.reviver);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw new Error("Could not decrypt WhatsApp session data. Check SESSION_ENCRYPTION_KEY and backups.", { cause: error });
    }
  });

  const writeData = async (value, file) => runSerial(file, async () => {
    const target = filePath(file);
    const temporary = target + "." + crypto.randomBytes(8).toString("hex") + ".tmp";
    const plaintext = JSON.stringify(value, BufferJSON.replacer);
    const encrypted = encryptText(plaintext, key);
    try {
      await fs.writeFile(temporary, encrypted, { encoding: "utf8", mode: 0o600, flag: "wx" });
      await fs.rename(temporary, target);
      await fs.chmod(target, 0o600);
    } catch (error) {
      await fs.rm(temporary, { force: true }).catch(() => {});
      throw error;
    }
  });

  const removeData = async (file) => runSerial(file, async () => {
    await fs.rm(filePath(file), { force: true });
  });

  const creds = (await readData("creds.json")) || initAuthCreds();
  const keys = {
    get: async (type, ids) => {
      const data = {};
      await Promise.all(ids.map(async (id) => {
        let value = await readData(type + "-" + id + ".json");
        if (type === "app-state-sync-key" && value) {
          value = proto.Message.AppStateSyncKeyData.fromObject(value);
        }
        if (value !== null) data[id] = value;
      }));
      return data;
    },
    set: async (data) => {
      const tasks = [];
      for (const category of Object.keys(data)) {
        const entries = data[category] || {};
        for (const id of Object.keys(entries)) {
          const value = entries[id];
          const file = category + "-" + id + ".json";
          tasks.push(value == null ? removeData(file) : writeData(value, file));
        }
      }
      await Promise.all(tasks);
    },
    clear: async () => {
      const names = await fs.readdir(folder);
      await Promise.all(names.filter((name) => !name.endsWith(".tmp"))
        .map((name) => fs.rm(path.join(folder, name), { force: true })));
    }
  };

  return {
    state: { creds, keys },
    saveCreds: () => writeData(creds, "creds.json")
  };
}

module.exports = { parseEncryptionKey, encryptText, decryptText, useEncryptedAuthState };
