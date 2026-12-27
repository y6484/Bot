"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const {
  parseEncryptionKey, encryptText, decryptText, useEncryptedAuthState
} = require("./encrypted-auth-state");

const key = Buffer.alloc(32, 7).toString("base64");

test("requires a valid base64-encoded 32-byte encryption key", () => {
  assert.throws(() => parseEncryptionKey(""), /required/);
  assert.throws(() => parseEncryptionKey("not-a-key"), /32-byte/);
  assert.equal(parseEncryptionKey(key).length, 32);
});

test("AES-256-GCM encrypts data and rejects tampering or the wrong key", () => {
  const encoded = encryptText("private session data", parseEncryptionKey(key));
  assert.equal(encoded.includes("private session data"), false);
  assert.equal(decryptText(encoded, parseEncryptionKey(key)), "private session data");
  assert.throws(() => decryptText(encoded, Buffer.alloc(32, 8)), /authenticate|Unsupported/i);
});

test("Baileys credentials and Signal keys persist only as encrypted files", async () => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "empereur-auth-"));
  try {
    const first = await useEncryptedAuthState(folder, key);
    first.state.creds.testMarker = "never-plaintext";
    await first.saveCreds();
    await first.state.keys.set({ session: { "peer-device": Buffer.from("signal-secret") } });

    const names = await fs.readdir(folder);
    assert.ok(names.includes("creds.json"));
    assert.ok(names.includes("session-peer-device.json"));
    const raw = await fs.readFile(path.join(folder, "creds.json"), "utf8");
    assert.equal(raw.includes("never-plaintext"), false);
    assert.equal(raw.includes("signal-secret"), false);

    const second = await useEncryptedAuthState(folder, key);
    assert.equal(second.state.creds.testMarker, "never-plaintext");
    const values = await second.state.keys.get("session", ["peer-device"]);
    assert.equal(Buffer.from(values["peer-device"]).toString(), "signal-secret");
    await assert.rejects(() => useEncryptedAuthState(folder, Buffer.alloc(32, 8).toString("base64")), /Could not decrypt/);
  } finally {
    await fs.rm(folder, { recursive: true, force: true });
  }
});
