"use strict";

function createRateLimiter(options = {}) {
  const limit = Number(options.limit || 30);
  const windowMs = Number(options.windowMs || 60_000);
  const now = options.now || Date.now;
  const buckets = new Map();

  return function rateLimit(key) {
    const time = now();
    let bucket = buckets.get(key);
    if (!bucket || time >= bucket.resetAt) {
      bucket = { count: 0, resetAt: time + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    // Bound memory if a trusted upstream accidentally sends many unique IDs.
    if (buckets.size > 10_000) {
      for (const [bucketKey, value] of buckets) {
        if (time >= value.resetAt) buckets.delete(bucketKey);
      }
    }

    return {
      allowed: bucket.count <= limit,
      remaining: Math.max(0, limit - bucket.count),
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - time) / 1000))
    };
  };
}

module.exports = { createRateLimiter };
