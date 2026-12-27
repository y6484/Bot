"use strict";

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  const url = process.env.SUPABASE_URL || "";
  const anonKey = process.env.SUPABASE_ANON_KEY || "";
  if (!url || !anonKey) {
    return res.status(503).json({ error: "auth_not_configured" });
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") throw new Error("https_required");
  } catch {
    return res.status(503).json({ error: "auth_not_configured" });
  }
  // The Supabase anon key is designed for browser use; RLS is the security boundary.
  return res.status(200).json({ supabaseUrl: url, supabaseAnonKey: anonKey });
};
