"use strict";

const JOKES = [
  "Pourquoi les plongeurs plongent-ils toujours en arrière ? Parce que sinon ils tombent dans le bateau.",
  "Que dit un ordinateur quand il a froid ? J'ai besoin d'une couverture.",
  "Pourquoi les livres ont-ils toujours chaud ? Parce qu'ils ont une couverture."
];
const MOTIVATION = [
  "Chaque petit progrès compte. Continue à apprendre à ton rythme.",
  "Une erreur est une occasion de comprendre autrement.",
  "La régularité vaut souvent mieux que la précipitation."
];
const FACTS = [
  "Les pieuvres possèdent trois cœurs.",
  "La lumière du Soleil met environ 8 minutes et 20 secondes pour atteindre la Terre.",
  "Le miel peut se conserver très longtemps lorsqu'il est stocké correctement."
];
const ADVICE = [
  "Avant de partager une information, vérifie sa source.",
  "Découpe un grand objectif en petites étapes réalisables.",
  "Protège tes mots de passe et ne partage jamais tes codes de connexion."
];

function pick(list, random = Math.random) {
  return list[Math.floor(random() * list.length)];
}
function choose(options, random = Math.random) {
  const values = options.map((value) => value.trim()).filter(Boolean);
  if (values.length < 2) throw new Error("Utilisation : !choose option 1 | option 2");
  if (values.length > 20) throw new Error("Maximum : 20 options.");
  return values[Math.floor(random() * values.length)];
}
module.exports = {
  joke: () => pick(JOKES),
  motivation: () => pick(MOTIVATION),
  fact: () => pick(FACTS),
  advice: () => pick(ADVICE),
  choose
};
