const crypto = require("node:crypto");

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const APP_SECRET = process.env.META_APP_SECRET;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const API_VERSION = process.env.GRAPH_API_VERSION || "v22.0";

function safeEqual(a, b) {
  const left = Buffer.from(a || "");
  const right = Buffer.from(b || "");
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function verifySignature(rawBody, signature) {
  if (!APP_SECRET) return process.env.NODE_ENV !== "production";
  if (!signature || !signature.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", APP_SECRET).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

function commandReply(text) {
  const message = (text || "").trim();
  const normalized = message.toLowerCase();

  if (["!menu", "menu", "!help", "aide"].includes(normalized)) {
    return "👑 EMPEREUR CRIMSON BOT\n\n!menu — afficher ce menu\n!ping — vérifier que le bot répond\n!info — présenter le bot\n\nBot officiel : connecte uniquement ton propre compte WhatsApp via les outils Meta.";
  }
  if (normalized === "!ping") return "🏓 Pong ! EMPEREUR CRIMSON BOT est en ligne.";
  if (normalized === "!info") return "👑 EMPEREUR CRIMSON BOT — assistant WhatsApp automatisé. Envoie !menu pour voir les commandes.";
  if (/^(salut|bonjour|bonsoir|hello|hi)\b/.test(normalized)) return "Salut 👋 Je suis EMPEREUR CRIMSON BOT. Envoie !menu pour découvrir mes commandes.";
  return "Message reçu 👑 Envoie !menu pour voir ce que je peux faire.";
}

async function sendWhatsAppText(to, body) {
  if (!ACCESS_TOKEN || !PHONE_NUMBER_ID) {
    console.error("Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID");
    return;
  }
  const response = await fetch(`https://graph.facebook.com/${API_VERSION}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body }
    })
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`WhatsApp API ${response.status}: ${details}`);
  }
}

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && VERIFY_TOKEN && safeEqual(token, VERIFY_TOKEN)) {
      res.status(200).send(challenge);
      return;
    }
    res.status(403).send("Webhook verification failed");
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    res.status(405).send("Method not allowed");
    return;
  }

  try {
    const rawBody = await readRawBody(req);
    if (!verifySignature(rawBody, req.headers["x-hub-signature-256"])) {
      res.status(401).send("Invalid signature");
      return;
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    res.status(200).send("EVENT_RECEIVED");

    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        for (const item of value.messages || []) {
          if (item.type !== "text" || !item.from || !item.text?.body) continue;
          try {
            await sendWhatsAppText(item.from, commandReply(item.text.body));
          } catch (error) {
            console.error("Could not send WhatsApp reply:", error.message);
          }
        }
      }
    }
  } catch (error) {
    console.error("Webhook error:", error.message);
    if (!res.headersSent) res.status(400).send("Bad request");
  }
};

module.exports.config = { api: { bodyParser: false } };
