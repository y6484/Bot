"use strict";

const DICTIONARY = {
  courage: "Force morale qui aide à affronter une difficulté ou un danger.",
  respect: "Considération portée à une personne, à ses droits ou à ses idées.",
  amitié: "Lien d'affection, de confiance et d'entraide entre des personnes.",
  manga: "Bande dessinée japonaise, généralement publiée en noir et blanc.",
  anime: "Œuvre d'animation produite au Japon ou dans un style associé."
};

function reverseText(value) {
  return Array.from(String(value || "")).reverse().join("");
}
function countWords(value) {
  const text = String(value || "").trim();
  return text ? text.split(/\s+/u).length : 0;
}
function countCharacters(value) {
  return Array.from(String(value || "")).length;
}
function titleCase(value) {
  return String(value || "").toLocaleLowerCase("fr").replace(/(^|[\s-])([\p{L}])/gu,
    (_, separator, letter) => separator + letter.toLocaleUpperCase("fr"));
}
function initials(value) {
  return String(value || "").trim().split(/[\s-]+/u).filter(Boolean)
    .map(part => Array.from(part)[0].toLocaleUpperCase("fr")).join("");
}
function removeAccents(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function slugify(value) {
  return removeAccents(String(value || "").toLocaleLowerCase("fr"))
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
}
function encodeBase64(value) {
  if (!value) throw new Error("Ajoute le texte à encoder.");
  return Buffer.from(value, "utf8").toString("base64");
}
function decodeBase64(value) {
  const input = String(value || "").replace(/\s+/g, "");
  if (!input || input.length > 4000 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input)) {
    throw new Error("Texte Base64 invalide ou trop long.");
  }
  const decoded = Buffer.from(input, "base64");
  const text = decoded.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(decoded)) throw new Error("Le contenu décodé n'est pas du texte UTF-8 valide.");
  return text;
}
function toBinary(value) {
  if (!value) throw new Error("Ajoute le texte à convertir.");
  if (value.length > 200) throw new Error("Limite : 200 caractères.");
  return Array.from(Buffer.from(value, "utf8")).map(byte => byte.toString(2).padStart(8, "0")).join(" ");
}
function randomInteger(args) {
  const min = args.length > 1 ? Number(args[0]) : 1;
  const max = args.length > 1 ? Number(args[1]) : Number(args[0] || 100);
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max || max - min > 1000000) {
    throw new Error("Utilisation : !random [minimum] [maximum] (écart maximal : 1 000 000).");
  }
  return min + Math.floor(Math.random() * (max - min + 1));
}
function dictionaryLookup(word) {
  const key = String(word || "").trim().toLocaleLowerCase("fr");
  return DICTIONARY[key] || null;
}
function emojiFor(word) {
  const map = { joie: "😄", amour: "❤️", feu: "🔥", rire: "😂", triste: "😢", bravo: "👏", merci: "🙏", étoile: "⭐", anime: "🍥", victoire: "🏆" };
  return map[String(word || "").toLocaleLowerCase("fr")] || null;
}

module.exports = { reverseText, countWords, countCharacters, titleCase, initials, removeAccents, slugify, encodeBase64, decodeBase64, toBinary, randomInteger, dictionaryLookup, emojiFor };
