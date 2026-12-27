"use strict";

async function getActiveEntitlement(client, userId, now = Date.now()) {
  const subscriptionResult = await client.from("subscriptions")
    .select("plan_key,ends_at")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (subscriptionResult.error) throw subscriptionResult.error;
  const subscription = subscriptionResult.data;
  if (!subscription) return null;
  if (subscription.ends_at) {
    const expiry = Date.parse(subscription.ends_at);
    if (!Number.isFinite(expiry) || expiry <= now) return null;
  }

  const planResult = await client.from("plan_catalog")
    .select("max_whatsapp_sessions")
    .eq("plan_key", subscription.plan_key)
    .eq("is_public", true)
    .maybeSingle();
  if (planResult.error) throw planResult.error;
  const maxSessions = Number(planResult.data?.max_whatsapp_sessions);
  if (!Number.isSafeInteger(maxSessions) || maxSessions < 1) return null;
  return { planKey: subscription.plan_key, maxWhatsAppSessions: maxSessions };
}

module.exports = { getActiveEntitlement };
