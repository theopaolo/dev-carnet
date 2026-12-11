// Panneau « Question au cours » : ancré à droite, il reste ouvert pendant que le cours défile
// vers les passages cités. L'échange en cours suit l'élève d'une page à l'autre (sessionStorage).
import { escapeHtml } from "../lib/html.mjs";
import { navigateToCitation } from "./citation-highlight.js";

const STORE = "carnet:ask";
// Sous cette largeur le panneau recouvre le texte (voir rag.css)
const overlay = matchMedia("(max-width: 1279px)");

const panel = document.querySelector(".ask-panel");
const root = document.documentElement;
const openers = [...document.querySelectorAll(".ask-open")];
const form = panel?.querySelector(".ask-form");
const input = panel?.querySelector("textarea");
const sendBtn = panel?.querySelector('button[type="submit"]');
const resetBtn = panel?.querySelector("[data-ask-reset]");
const scopeSelect = panel?.querySelector("select");
const empty = panel?.querySelector(".ask-empty");
const thread = panel?.querySelector(".ask-thread");

// Dernier échange abouti : { question, result }
let state = { question: "", result: null };
let controller = null;

function save() {
  try {
    sessionStorage.setItem(
      STORE,
      JSON.stringify({ ...state, open: !panel.hidden, scope: scopeSelect?.value }),
    );
  } catch {
    /* navigation privée sans sessionStorage */
  }
}

function setOpen(open) {
  panel.hidden = !open;
  root.toggleAttribute("data-ask", open);
  for (const button of openers) button.setAttribute("aria-expanded", String(open));
  if (open) {
    window.dispatchEvent(new CustomEvent("carnet:panel-open", { detail: { panel: "ask" } }));
  } else {
    controller?.abort();
  }
  save();
}

/** Ouvre le panneau, avec une question déjà saisie si la recherche en transmet une. */
export function openAsk(question) {
  if (!panel) return;
  setOpen(true);
  if (question) {
    input.value = question;
    syncSend();
  }
  input.focus();
}

function syncSend() {
  sendBtn.disabled = !controller && input.value.trim().length < 3;
}

function setBusy(busy) {
  sendBtn.className = busy ? "button" : "ask-send";
  sendBtn.textContent = busy ? "Annuler" : "Demander";
  syncSend();
}

function citeChip(idx) {
  return `<button type="button" class="ask-cite" data-cite-index="${idx}" aria-label="Voir le passage ${idx + 1} dans le cours">${idx + 1}</button>`;
}

function claim(affirmations, idx) {
  const a = affirmations[idx];
  return a ? `${escapeHtml(a.texte)}${citeChip(idx)}` : "";
}

function renderBlocks(result) {
  const affirmations = result.affirmations ?? [];
  if (!result.blocs?.length) {
    return `<p>${affirmations.map((_, i) => claim(affirmations, i)).join(" ")}</p>`;
  }
  return result.blocs
    .map((bloc) => {
      const title = bloc.titre ? `<h4>${escapeHtml(bloc.titre)}</h4>` : "";
      const items = () => bloc.affirmations.map((i) => `<li>${claim(affirmations, i)}</li>`);
      if (bloc.type === "liste") return `${title}<ul>${items().join("")}</ul>`;
      if (bloc.type === "etapes") return `${title}<ol>${items().join("")}</ol>`;
      if (bloc.type === "tableau") {
        const head = `<tr><th></th>${bloc.colonnes.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
        const rows = bloc.lignes
          .map(
            (l) =>
              `<tr><th>${escapeHtml(l.titre)}</th>${bloc.colonnes
                .map((_, ci) => `<td>${claim(affirmations, l.affirmations[ci])}</td>`)
                .join("")}</tr>`,
          )
          .join("");
        return `${title}<div class="ask-table"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
      }
      return `${title}<p>${bloc.affirmations.map((i) => claim(affirmations, i)).join(" ")}</p>`;
    })
    .join("");
}

function renderAnswer(result) {
  const cites = result.affirmations ?? [];
  const partial = result.juge_indisponible || result.partielle;
  const sources = cites
    .map(
      (a, i) => `
      <li><a href="${escapeHtml(a.url)}" data-cite-index="${i}">
        <span class="ask-source-title">${escapeHtml(a.page_title)}${a.section_title ? ` › ${escapeHtml(a.section_title)}` : ""}</span>
        <span class="ask-source-quote">${escapeHtml(a.citation)}</span>
      </a></li>`,
    )
    .join("");
  return `
    <div class="ask-answer">${renderBlocks(result)}</div>
    <section class="ask-sources" aria-label="Passages cités">
      <p class="ask-sources-head">
        <span>Passages cités</span>
        <span class="ask-verified"${partial ? " data-partial" : ""}>${partial ? "Vérification partielle" : "Vérifiée dans le cours"}</span>
      </p>
      <ol>${sources}</ol>
    </section>`;
}

function renderNotice(result) {
  if (result.etat === "out_of_corpus") {
    const widen =
      scopeSelect && scopeSelect.value !== "all"
        ? ` <button type="button" class="button" data-ask-widen>Chercher dans tous les cours</button>`
        : "";
    return `<p class="ask-notice"><strong>Hors du cours.</strong> Aucun passage ne permet de répondre avec certitude à cette question.</p>${widen}`;
  }
  return `<p class="ask-notice"><strong>Réponse indisponible.</strong> ${escapeHtml(result.message || "Une erreur est survenue.")}</p>`;
}

/** Affiche une question et ce qui la suit. Sans argument : le dernier échange abouti. */
function render(question = state.question, bodyHtml = state.result && renderAnswer(state.result)) {
  empty.hidden = Boolean(question);
  resetBtn.hidden = !question;
  thread.innerHTML = question
    ? `<h3 class="ask-question">${escapeHtml(question)}</h3>${bodyHtml || ""}`
    : "";
}

async function ask(question) {
  controller = new AbortController();
  setBusy(true);
  input.value = "";
  render(question, `<p class="ask-status" role="status">Connexion à l'assistant…</p>`);
  const status = thread.querySelector(".ask-status");
  let result;

  try {
    const response = await fetch(panel.dataset.askApi, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        previousQuestion: state.question,
        scope: scopeSelect?.value ?? "all",
        courseId: panel.dataset.courseId || "",
        pageId: panel.dataset.pageId || "",
      }),
      signal: controller.signal,
    });

    if (!response.ok || !(response.headers.get("content-type") || "").includes("event-stream")) {
      const data = await response.json().catch(() => ({}));
      result = data.etat
        ? data
        : { etat: "failed", message: data.message || `Erreur ${response.status}.` };
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        for (let sep = buffer.indexOf("\n\n"); sep >= 0; sep = buffer.indexOf("\n\n")) {
          const frame = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          let eventName = "message";
          let dataLine = "";
          for (const line of frame.split("\n")) {
            if (line.startsWith("event:")) eventName = line.slice(6).trim();
            else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);
          if (eventName === "step" && payload.message) status.textContent = payload.message;
          else if (eventName === "result") result = payload;
        }
      }
      // Le serveur a coupé le flux avant d'envoyer la réponse.
      result ??= { etat: "failed", message: "La réponse a été interrompue." };
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      result = { etat: "failed", message: "Impossible de joindre l'assistant." };
    }
  }

  controller = null;
  setBusy(false);
  const failed = ["out_of_corpus", "rate_limited", "failed"].includes(result?.etat);
  if (!result || failed) {
    // Annulation ou échec : la question revient dans le champ pour être reformulée
    input.value = question;
    syncSend();
    if (result) render(question, renderNotice(result));
    else render();
    return;
  }
  state = { question, result };
  save();
  render();
  thread.parentElement.scrollTop = 0;
}

function init() {
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(STORE)) ?? {};
  } catch {
    /* navigation privée sans sessionStorage, ou valeur illisible */
  }
  if (saved.question && saved.result) state = { question: saved.question, result: saved.result };
  if (scopeSelect && [...scopeSelect.options].some((o) => o.value === saved.scope)) {
    scopeSelect.value = saved.scope;
  }
  render();
  // Rouvert d'une page à l'autre, sauf là où il recouvrirait le texte dès l'arrivée
  setOpen(Boolean(saved.open) && !overlay.matches && !("shared" in root.dataset));

  window.addEventListener("carnet:panel-open", (event) => {
    if (event.detail?.panel !== "ask" && !panel.hidden) setOpen(false);
  });

  for (const button of openers) {
    button.setAttribute("aria-controls", "ask-panel");
    button.setAttribute("aria-expanded", String(!panel.hidden));
    button.addEventListener("click", () => {
      if (panel.hidden) openAsk();
      else setOpen(false);
    });
  }

  panel.querySelector("[data-ask-close]").addEventListener("click", () => {
    setOpen(false);
    openers[0]?.focus();
  });

  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    setOpen(false);
    openers[0]?.focus();
  });

  resetBtn.addEventListener("click", () => {
    controller?.abort();
    state = { question: "", result: null };
    save();
    render();
    input.value = "";
    syncSend();
    input.focus();
  });

  scopeSelect?.addEventListener("change", save);
  input.addEventListener("input", syncSend);

  // Entrée envoie, Maj+Entrée passe à la ligne
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!controller && !sendBtn.disabled) form.requestSubmit();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (controller) controller.abort();
    else if (input.value.trim().length >= 3) ask(input.value.trim());
  });

  thread.addEventListener("click", (event) => {
    if (event.target.closest("[data-ask-widen]")) {
      scopeSelect.value = "all";
      save();
      form.requestSubmit();
      return;
    }
    const trigger = event.target.closest("[data-cite-index]");
    const item = state.result?.affirmations?.[Number(trigger?.dataset.citeIndex)];
    if (!item || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    for (const el of thread.querySelectorAll("[data-cite-index]")) {
      el.toggleAttribute("data-current", el.dataset.citeIndex === trigger.dataset.citeIndex);
    }
    // Quand le panneau recouvre le texte, il se ferme pour montrer le passage
    if (overlay.matches) setOpen(false);
    navigateToCitation({
      url: item.url,
      quote: item.citation,
      prefix: item.prefix || "",
      suffix: item.suffix || "",
      sectionSlug: item.section_slug || "",
    });
  });
}

if (panel) init();
