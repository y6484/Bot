"use strict";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const MAX_PROMPT_LENGTH = 1200;
const MAX_OUTPUT_TOKENS = 500;

function getConfig(env = process.env) {
  const apiKey = String(env.AI_API_KEY || "").trim();
  const baseUrl = String(env.AI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const model = String(env.AI_MODEL || "gpt-4o-mini").trim();
  let parsed;
  try { parsed = new URL(baseUrl); } catch { throw new Error("AI_BASE_URL doit être une URL valide."); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) {\n    throw new Error("AI_BASE_URL doit être une URL HTTPS sans identifiants, paramètres ni fragment.");\n  }
  if (!apiKey) return null;
  if (!model || model.length > 100) throw new Error("AI_MODEL invalide.");
  return { apiKey, baseUrl, model };
}

async function askAI(prompt, options = {}) {
  const input = String(prompt || "").trim();
  if (!input) return "Utilisation : !ai pose ta question";
  if (input.length > MAX_PROMPT_LENGTH) return "Ta question est trop longue (maximum 1 200 caractères).";
  const config = getConfig(options.env || process.env);
  if (!config) return "🤖 L'assistant IA n'est pas encore configuré. L'administrateur doit ajouter AI_API_KEY dans les variables privées du serveur.";
  const fetchImpl = options.fetch || globalThis.fetch;
  if (typeof fetchImpl !== "function") return "⚠️ Le service réseau n'est pas disponible sur ce serveur.";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 20000);
  try {
    const response = await fetchImpl(config.baseUrl + "/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + config.apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: "Tu es l'assistant d'EMPEREUR CRIMSON. Réponds clairement en français, sans prétendre avoir effectué des actions. N'aide pas à nuire, harceler ou spammer autrui." },
          { role: "user", content: input }
        ],
        max_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0.6
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) return "⚠️ La clé du service IA est refusée. L'administrateur doit vérifier sa configuration.";
      if (response.status === 429) return "⏳ Le service IA est temporairement limité. Réessaie plus tard.";
      return "⚠️ Le service IA est momentanément indisponible.";
    }
    const data = await response.json();
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return "⚠️ Le service IA n'a pas renvoyé de réponse exploitable.";
    return ("🤖 " + answer.trim()).slice(0, 3000);
  } catch (error) {
    return error?.name === "AbortError"
      ? "⏳ Le service IA met trop de temps à répondre. Réessaie."
      : "⚠️ Impossible de joindre le service IA pour le moment.";
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { askAI, getConfig, MAX_PROMPT_LENGTH };
