import { escapeHtml } from "../lib/html.mjs";
import { prepareIndex, searchWords, search, highlight, snippet } from "../lib/search.mjs";
import { openAsk } from "./ask.js";

const dialog = document.querySelector("dialog.search");
if (dialog) {
  const form = dialog.querySelector(".search-form");
  const input = dialog.querySelector("input");
  const submitBtn = dialog.querySelector('button[type="submit"]');
  const cancelBtn = dialog.querySelector("[data-cancel]");
  const list = dialog.querySelector(".search-results");
  const status = dialog.querySelector(".search-status");
  const scopeBtns = [...dialog.querySelectorAll(".search-scope")];

  const courseId = dialog.dataset.courseId || "";
  const pageId = dialog.dataset.pageId || "";
  const courseUrl = dialog.dataset.course || "";
  const pageUrlPrefix = dialog.dataset.page || "";

  // Passe la saisie au panneau « Question au cours » (ask.js)
  const HANDOFF = `<button type="button" data-ask-handoff>poser la question à l'assistant</button>`;

  let scope = "all"; // "chapter" | "course" | "all"
  let index;
  let loading;
  let controller = null;

  function setScope(next) {
    if (next === "chapter" && !pageId) next = courseId ? "course" : "all";
    if (next === "course" && !courseId) next = "all";
    scope = next;
    for (const btn of scopeBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.scope === scope));
    }
    if (index) renderLocalResults();
  }

  async function loadIndex() {
    if (index) return;
    loading ??= fetch(dialog.dataset.index)
      .then((response) => {
        if (!response.ok) throw new Error(`Search index: ${response.status}`);
        return response.json();
      })
      .then((entries) => {
        index = prepareIndex(entries);
      })
      .finally(() => {
        loading = undefined;
      });
    await loading;
  }

  function filterLocalByScope(entries) {
    if (scope === "chapter" && pageUrlPrefix) {
      return entries.filter((e) => e.url.startsWith(pageUrlPrefix));
    }
    if (scope === "course" && courseUrl) {
      return entries.filter((e) => e.url.startsWith(courseUrl));
    }
    return entries;
  }

  function renderLocalResults() {
    const words = searchWords(input.value);
    const scoped = filterLocalByScope(index);
    const hits = search(scoped, words, courseUrl);
    if (words.length && !hits.length) {
      status.innerHTML = `Aucun résultat exact. Appuyez sur Sémantique pour élargir, ou ${HANDOFF}.`;
    } else {
      status.textContent = words.length
        ? `${hits.length === 12 ? "12 premiers" : hits.length} résultats locaux`
        : "";
    }
    list.innerHTML = hits
      .map(
        (entry) => `
      <li><a href="${escapeHtml(entry.url)}">
        <span class="search-page">${highlight(entry.page, words)}</span>
        ${entry.section ? `<span class="search-section">${highlight(entry.section, words)}</span>` : ""}
        <span class="search-snippet">${snippet(entry, words)}</span>
      </a></li>`,
      )
      .join("");
  }

  async function runSemanticSearch() {
    const query = input.value.trim();
    if (query.length < 2) {
      status.textContent = "Saisissez au moins 2 caractères.";
      return;
    }
    controller?.abort();
    controller = new AbortController();
    submitBtn.disabled = true;
    cancelBtn.hidden = false;
    status.textContent = "Recherche hybride en cours…";

    try {
      const response = await fetch(dialog.dataset.searchApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, scope, courseId, pageId }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        status.textContent = data.error || `Recherche indisponible (${response.status}).`;
        return;
      }
      const modeLabel =
        data.mode === "hybrid"
          ? "Hybride + reclassé"
          : data.mode === "reranked"
            ? "Reclassé"
            : "FTS5";
      const results = data.results ?? [];
      status.innerHTML = results.length
        ? `${results.length} passages pertinents <span class="search-badge">${escapeHtml(modeLabel)}</span>`
        : `Aucun passage pertinent dans ce périmètre. Vous pouvez ${HANDOFF}.`;
      list.innerHTML = results
        .map(
          (r) => `
        <li><a href="${escapeHtml(r.url)}">
          <span class="search-page">${escapeHtml(r.courseTitle)} › ${escapeHtml(r.pageTitle)}</span>
          ${r.sectionTitle ? `<span class="search-section">${escapeHtml(r.sectionTitle)}</span>` : ""}
          <span class="search-snippet">${escapeHtml(r.snippet)}</span>
        </a></li>`,
        )
        .join("");
    } catch (err) {
      if (err.name !== "AbortError") {
        status.textContent = "La recherche sémantique n'a pas abouti.";
      }
    } finally {
      controller = null;
      submitBtn.disabled = false;
      cancelBtn.hidden = true;
    }
  }

  async function openDialog() {
    if (!dialog.open) dialog.showModal();
    input.focus();
    input.select();
    if (!index) status.textContent = "Chargement…";
    try {
      await loadIndex();
      renderLocalResults();
    } catch {
      status.textContent = "La recherche n'a pas pu charger. Fermez puis rouvrez pour réessayer.";
    }
  }

  for (const button of document.querySelectorAll(".search-open")) {
    button.addEventListener("click", () => openDialog());
  }
  for (const btn of scopeBtns) {
    btn.addEventListener("click", () => setScope(btn.dataset.scope));
  }

  cancelBtn.addEventListener("click", () => {
    controller?.abort();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    runSemanticSearch();
  });

  document.addEventListener("keydown", (event) => {
    const onPage = [document.body, document.getElementById("contenu"), null].includes(
      document.activeElement,
    );
    const shortcut = event.key === "k" && (event.metaKey || event.ctrlKey);
    const slash = event.key === "/" && onPage && !event.metaKey && !event.ctrlKey && !event.altKey;
    if (
      event.defaultPrevented ||
      (!shortcut && !slash) ||
      "shared" in document.documentElement.dataset
    )
      return;
    event.preventDefault();
    openDialog();
  });

  input.addEventListener("input", () => {
    if (index) renderLocalResults();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      list.querySelector("a")?.focus();
    }
  });

  list.addEventListener("keydown", (event) => {
    const links = [...list.querySelectorAll("a")];
    const current = links.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      links[current + 1]?.focus();
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      (links[current - 1] ?? input).focus();
    }
  });

  list.addEventListener("click", (event) => {
    if (event.target.closest("a")) dialog.close();
  });

  status.addEventListener("click", (event) => {
    if (!event.target.closest("[data-ask-handoff]")) return;
    dialog.close();
    openAsk(input.value.trim());
  });

  dialog.addEventListener("close", () => {
    controller?.abort();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}
