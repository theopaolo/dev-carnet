// Surlignage temporaire et défilement doux vers un passage cité par l'assistant ou un résumé.
// Réutilise la même traversée de texte que `annotations.js` sans jamais toucher à `localStorage`.
import { locateCitation } from "../lib/cite-locate.mjs";

const STORAGE_KEY = "carnet:cite";
const SKIP =
  "button:not(.glossary-term), svg, .diagram, .toc-inline, .pager, .note-card, .chapter-summary, .chapter-quiz, .chapter-quiz-wrap, .quiz-panel";

function buildTextIndex(root) {
  const nodes = [];
  let text = "";
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  for (let node; (node = walker.nextNode());) {
    nodes.push({ node, offset: text.length });
    text += node.data;
  }
  return { nodes, text };
}

export function clearCitationHighlight() {
  for (const mark of document.querySelectorAll("mark.cite-highlight")) {
    const parent = mark.parentNode;
    if (!parent) continue;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  }
}

function openEnclosingDetails(el) {
  for (let cur = el?.parentElement; cur; cur = cur.parentElement) {
    if (cur.tagName === "DETAILS" && !cur.open) cur.open = true;
  }
}

function scrollIntoCenter(el) {
  if (!el) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
}

/**
 * Localise `{ quote, prefix, suffix }` dans `#contenu`, ouvre les `<details>` englobants,
 * surligne le passage et centre la vue dessus. Si introuvable, défile vers `#sectionSlug`.
 */
export function highlightPassage({ quote = "", prefix = "", suffix = "", sectionSlug = "" } = {}) {
  clearCitationHighlight();
  const content = document.getElementById("contenu");
  if (!content) return false;

  const index = buildTextIndex(content);
  const range = locateCitation(index.text, { quote, prefix, suffix });

  if (!range) {
    if (sectionSlug) {
      const heading = document.getElementById(decodeURIComponent(sectionSlug));
      if (heading) {
        openEnclosingDetails(heading);
        scrollIntoCenter(heading);
        return true;
      }
    }
    return false;
  }

  const [start, end] = range;
  const marks = [];
  for (const { node, offset } of index.nodes) {
    const a = Math.max(start - offset, 0);
    const b = Math.min(end - offset, node.length);
    if (a >= b || !node.data.slice(a, b).trim()) continue;
    try {
      const domRange = document.createRange();
      domRange.setStart(node, a);
      domRange.setEnd(node, b);
      const mark = document.createElement("mark");
      mark.className = "cite-highlight";
      domRange.surroundContents(mark);
      marks.push(mark);
    } catch {
      /* un nœud déjà morcelé ne bloque pas les suivants */
    }
  }

  if (marks[0]) {
    openEnclosingDetails(marks[0]);
    requestAnimationFrame(() => scrollIntoCenter(marks[0]));
    return true;
  }
  return false;
}

/**
 * Navigue vers une citation (saut instantané sur la même page, ou passage par sessionStorage
 * lors d'un changement de page).
 */
export function navigateToCitation({
  url,
  quote = "",
  prefix = "",
  suffix = "",
  sectionSlug = "",
}) {
  const target = new URL(url, location.origin);
  const slug = sectionSlug || target.hash.replace(/^#/, "");
  const samePage = target.pathname.replace(/\/$/, "") === location.pathname.replace(/\/$/, "");

  if (samePage) {
    if (slug) history.replaceState(null, "", `#${slug}`);
    highlightPassage({ quote, prefix, suffix, sectionSlug: slug });
    return;
  }

  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        path: target.pathname.replace(/\/$/, ""),
        quote,
        prefix,
        suffix,
        sectionSlug: slug,
      }),
    );
  } catch {
    /* navigation privée sans sessionStorage */
  }
  location.href = target.href;
}

export function initCitationHighlight() {
  // 1. Reprend une citation déposée par `navigateToCitation()` avant le changement de page
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      sessionStorage.removeItem(STORAGE_KEY);
      const pending = JSON.parse(raw);
      if (pending?.path === location.pathname.replace(/\/$/, "")) {
        requestAnimationFrame(() => highlightPassage(pending));
      }
    }
  } catch {
    /* navigation privée sans sessionStorage, ou valeur illisible */
  }

  // 2. Intercepte les clics sur les liens de citation (résumé de chapitre, etc.)
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[data-cite-quote]");
    if (link) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigateToCitation({
        url: link.href,
        quote: link.dataset.citeQuote || "",
        prefix: link.dataset.citePrefix || "",
        suffix: link.dataset.citeSuffix || "",
        sectionSlug: link.dataset.citeSlug || "",
      });
      return;
    }

    // Efface le surlignage temporaire quand l'apprenant clique ailleurs dans le document
    if (
      document.querySelector("mark.cite-highlight") &&
      !event.target.closest?.(
        "mark.cite-highlight, dialog.search, .ask-panel, .quiz-panel, .chapter-quiz",
      )
    ) {
      clearCitationHighlight();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
      clearCitationHighlight();
    }
  });
}
