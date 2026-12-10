// Localisation robuste d'une citation dans le texte DOM d'une page Carnet.
// Essaie d'abord la correspondance exacte (`anchor.mjs`), puis une recherche tolérante
// aux espaces, retours à la ligne, apostrophes typographiques et tirets.
import { locate } from "./anchor.mjs";

const foldChar = (c) => {
  if ("\u00AD\u200B\u200C\u200D\u2060\uFEFF".includes(c)) return "";
  if ("’‘ʼ`´".includes(c)) return "'";
  if ("«»“”„".includes(c)) return '"';
  if ("‐‑‒–—−".includes(c)) return "-";
  if (/\s/.test(c)) return " ";
  return c.toLowerCase();
};

function foldWithMap(text) {
  let folded = "";
  const map = [];
  for (let i = 0; i < text.length; i++) {
    const f = foldChar(text[i]);
    if (!f) continue;
    if (f === " " && folded.endsWith(" ")) continue;
    folded += f;
    map.push(i);
  }
  return { folded, map };
}

const foldString = (s) => foldWithMap(s || "").folded.trim();

/**
 * Retourne `[start, end]` (indices UTF-16 dans `domText`), ou `null` si introuvable.
 */
export function locateCitation(domText, { quote, prefix = "", suffix = "" } = {}) {
  if (!domText || !quote) return null;

  const exact = locate(domText, { quote, prefix, suffix });
  if (exact >= 0) return [exact, exact + quote.length];

  const { folded, map } = foldWithMap(domText);
  const needle = foldString(quote);
  if (!needle) return null;

  const pref = foldString(prefix).slice(-24);
  const suff = foldString(suffix).slice(0, 24);

  let bestAt = -1;
  let bestScore = -1;
  for (let at = folded.indexOf(needle); at !== -1; at = folded.indexOf(needle, at + 1)) {
    const before = folded.slice(Math.max(0, at - 32), at).trimEnd();
    const after = folded.slice(at + needle.length, at + needle.length + 32).trimStart();
    const score =
      (pref && before.endsWith(pref) ? 2 : 0) + (suff && after.startsWith(suff) ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestAt = at;
    }
  }

  if (bestAt < 0) return null;
  const start = map[bestAt];
  const lastFoldIdx = bestAt + needle.length - 1;
  const end = (map[lastFoldIdx] ?? domText.length - 1) + 1;
  return [start, end];
}
