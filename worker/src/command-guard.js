"use strict";

function createCommandGuard(options = {}) {
  const cooldownMs = Number.isSafeInteger(options.cooldownMs) && options.cooldownMs >= 0
    ? options.cooldownMs : 2000;
  const maxEntries = Number.isSafeInteger(options.maxEntries) && options.maxEntries > 0
    ? options.maxEntries : 2000;
  const lastSeen = new Map();

  return function allow(senderId, now = Date.now()) {
    const key = String(senderId || "");
    if (!key) return false;
    const previous = lastSeen.get(key);
    if (previous !== undefined && now - previous < cooldownMs) return false;
    lastSeen.set(key, now);
    if (lastSeen.size > maxEntries) {
      for (const [id, timestamp] of lastSeen) {
        if (now - timestamp >= cooldownMs) lastSeen.delete(id);
        if (lastSeen.size <= maxEntries) break;
      }
      while (lastSeen.size > maxEntries) {
        lastSeen.delete(lastSeen.keys().next().value);
      }
    }
    return true;
  };
}

module.exports = { createCommandGuard };
