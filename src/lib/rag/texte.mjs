// Utilitaires de texte et d'ancrage verbatim adaptés de Thot (src/core/texte.ts).
// Les offsets comptent des points de code ; `trouver()` retrouve une citation mot pour mot
// indépendamment de la casse, des espaces, des apostrophes et de la forme Unicode.

export const longueur = (s) => {
  let n = 0;
  for (const _ of s) n++;
  return n;
};

export const tranche = (s, debut, fin) => Array.from(s).slice(debut, fin).join("");

/**
 * Forme de comparaison d'un point de code : apostrophes et guillemets unifiés, espaces réduites,
 * casse ignorée.
 */
const plier = (c) => {
  if ("\u00AD\u200B\u200C\u200D\u2060\uFEFF".includes(c)) return "";
  if (c >= "\uFB00" && c <= "\uFB06") return c.normalize("NFKC");
  if ("’‘ʼ`´".includes(c)) return "'";
  if ("«»“”„".includes(c)) return '"';
  if ("‐‑‒–—−".includes(c)) return "-";
  if (/\s/.test(c) || "•▪◦".includes(c)) return " ";
  return c.toLowerCase();
};

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const DE_MOT = /[\p{L}\p{N}\p{M}_]/u;
const colles = (a, b) => a !== undefined && b !== undefined && DE_MOT.test(a) && DE_MOT.test(b);

/**
 * Cherche `citation` d'un seul tenant dans `texte`, sur des frontières de mot.
 * Retourne `[debut, fin]` en points de code dans `texte`, ou `null`.
 */
export function trouver(texte, citation) {
  const src = [];
  const debuts = [];
  const fins = [];
  let i = 0;
  for (const { segment } of GRAPHEMES.segment(texte)) {
    const fin = i + longueur(segment);
    for (const c of segment.normalize("NFC")) {
      for (const p of plier(c)) {
        if (!(p === " " && src.at(-1) === " ")) {
          src.push(p);
          debuts.push(i);
          fins.push(fin);
        }
      }
    }
    i = fin;
  }
  const cible = Array.from(citation.normalize("NFC"), plier).join("").replace(/ +/g, " ").trim();
  if (!cible) return null;
  const plie = src.join("");
  for (let at = plie.indexOf(cible); at >= 0; at = plie.indexOf(cible, at + 1)) {
    const debut = longueur(plie.slice(0, at));
    const fin = debut + longueur(cible) - 1;
    if (!colles(src[debut - 1], src[debut]) && !colles(src[fin], src[fin + 1])) {
      return [debuts[debut], fins[fin]];
    }
  }
  return null;
}

/**
 * Extrait `{ quote, prefix, suffix }` autour d'un passage trouvé (compatible avec `anchor.mjs`)
 * afin de scroller et surligner la phrase exacte dans le DOM de Carnet.
 */
export function extraitContexte(texte, debut, fin, autour = 32) {
  const chars = Array.from(texte);
  const clean = (s) => s.replace(/\s+/g, " ");
  return {
    quote: clean(chars.slice(debut, fin).join("")).trim(),
    prefix: clean(chars.slice(Math.max(0, debut - autour), debut).join("")),
    suffix: clean(chars.slice(fin, Math.min(chars.length, fin + autour)).join("")),
  };
}

const STOP = new Set(
  `le la les un une des du de d au aux et ou a en dans sur pour par avec
sans sous entre vers chez que qui quoi dont est sont etre avoir il elle ils elles
on nous vous je tu ce cet cette ces son sa ses leur leurs mon ma mes ton ta tes notre
votre y ne pas plus moins tres bien tout tous toute toutes meme aussi comme quand
si alors donc car mais or ni cela ceci celui celle ceux se lui eux d'un d'une
qu'est-ce est-ce qu comment pourquoi quel quelle quels quelles combien peut peuvent
fait faire fais sert servent veut veulent doit doivent quelque quelques
c'est n'est s'en l'on`.split(/\s+/),
);

export const sansAccents = (s) => s.normalize("NFD").replace(/\p{Mn}/gu, "");

/** Mots utiles d'un texte pour la recherche FTS5 racinisée. */
export function mots(texte) {
  const out = [];
  for (const [w] of texte.toLowerCase().matchAll(/[\p{L}\p{N}_']+/gu)) {
    const m = sansAccents(w).replace(/^'+|'+$/g, "");
    if (m.length > 2 && !STOP.has(m)) out.push(m);
  }
  return out;
}
