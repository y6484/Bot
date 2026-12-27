"use strict";

function calculate(expression) {
  const source = String(expression || "").replace(/\s+/g, "");
  if (!source || source.length > 80) throw new Error("Expression vide ou trop longue.");
  let index = 0;

  function number() {
    const start = index;
    while (/[0-9.]/.test(source[index] || "")) index += 1;
    const token = source.slice(start, index);
    if (!token || (token.match(/\./g) || []).length > 1) throw new Error("Nombre invalide.");
    const value = Number(token);
    if (!Number.isFinite(value)) throw new Error("Nombre invalide.");
    return value;
  }

  function factor() {
    if (source[index] === "+") { index += 1; return factor(); }
    if (source[index] === "-") { index += 1; return -factor(); }
    if (source[index] === "(") {
      index += 1;
      const value = sum();
      if (source[index] !== ")") throw new Error("Parenthèse fermante manquante.");
      index += 1;
      return value;
    }
    return number();
  }

  function term() {
    let value = factor();
    while (["*", "/", "%"].includes(source[index])) {
      const operator = source[index++];
      const right = factor();
      if ((operator === "/" || operator === "%") && right === 0) {
        throw new Error("Division par zéro impossible.");
      }
      if (operator === "*") value *= right;
      if (operator === "/") value /= right;
      if (operator === "%") value %= right;
    }
    return value;
  }

  function sum() {
    let value = term();
    while (source[index] === "+" || source[index] === "-") {
      const operator = source[index++];
      const right = term();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  const result = sum();
  if (index !== source.length || !Number.isFinite(result)) {
    throw new Error("Expression mathématique invalide.");
  }
  return Number(result.toPrecision(12));
}

function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "full", timeStyle: "medium", timeZone: "UTC"
  }).format(date) + " (UTC)";
}

module.exports = { calculate, formatTime };
