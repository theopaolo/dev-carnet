// Quiz interactif de Carnet :
// 1. Quiz statique en haut du chapitre (pré-généré au build dans `chapter-quizzes.json`)
// 2. Panneau « Quiz transversal » à droite (généré à la demande via `/api/quiz`, persisté en sessionStorage)
import { escapeHtml } from "../lib/html.mjs";
import { navigateToCitation } from "./citation-highlight.js";

const STORE = "carnet:quiz";
const LETTERS = ["A", "B", "C", "D"];
const overlay = matchMedia("(max-width: 1279px)");

// Mélange les propositions à chaque tentative : sinon on retient « c'était B » au lieu de la notion.
function reshuffle(q) {
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { ...q, choices: order.map((k) => q.choices[k]), answer: order.indexOf(q.answer) };
}

/**
 * Rend un QCM interactif dans `container` (utilisé aussi bien pour le quiz statique de chapitre
 * que pour le quiz transversal dans le panneau latéral).
 */
function mountQuiz(
  container,
  questions,
  {
    initialProgress = null,
    onProgress = () => {},
    onNavigate = () => {},
    title = "",
    note = "",
  } = {},
) {
  // `deck` est la tentative en cours : toutes les questions ou seulement les ratées, mélangées.
  // Une progression enregistrée avant le mélange garde l'ordre d'origine de ses réponses.
  let deck = Array.isArray(initialProgress?.deck)
    ? initialProgress.deck
    : initialProgress?.answers?.length
      ? questions
      : questions.map(reshuffle);
  let index = initialProgress?.index ?? 0;
  let answers = Array.isArray(initialProgress?.answers) ? [...initialProgress.answers] : [];
  let finished = Boolean(initialProgress?.finished);

  function score() {
    return answers.reduce((n, chosen, i) => n + (chosen === deck[i]?.answer ? 1 : 0), 0);
  }

  function emit() {
    onProgress({ deck, index, answers: [...answers], finished });
  }

  function sourceLabel(q) {
    if (q.pageTitle && q.sectionTitle) return `${q.pageTitle} › ${q.sectionTitle}`;
    return q.sectionTitle || q.pageTitle || "Voir le passage";
  }

  function render() {
    if (!deck.length) {
      container.innerHTML = "";
      return;
    }

    const header =
      (title ? `<h3 class="ask-question">${escapeHtml(title)}</h3>` : "") +
      (note ? `<p class="ask-notice">${escapeHtml(note)}</p>` : "");

    if (finished) {
      const total = deck.length;
      const points = score();
      const missed = total - points;
      const review = deck
        .map((q, i) => {
          const ok = answers[i] === q.answer;
          return `
            <li class="quiz-review-item" data-ok="${ok}">
              <span class="quiz-review-badge" aria-hidden="true">${ok ? "✓" : "✕"}</span>
              <div class="quiz-review-body">
                <p class="quiz-review-q">${escapeHtml(q.question)}</p>
                <p class="quiz-review-a">Réponse : ${escapeHtml(q.choices[q.answer])}</p>
                ${
                  q.url
                    ? `<a class="chapter-summary-ref" href="${escapeHtml(q.url)}" data-quiz-cite="${i}">${escapeHtml(sourceLabel(q))} →</a>`
                    : ""
                }
              </div>
            </li>`;
        })
        .join("");

      container.innerHTML = `
        ${header}
        <div class="quiz-summary">
          <p class="quiz-score-big">Score : <strong>${points} / ${total}</strong></p>
          <p class="quiz-score-note">${
            points === total
              ? "Sans faute : toutes les notions sont maîtrisées."
              : points >= Math.ceil(total * 0.6)
                ? "Bon résultat. Cliquez sur un passage ci-dessous pour revoir les points manqués."
                : "Quelques points méritent une relecture rapide dans les passages cités ci-dessous."
          }</p>
          <ol class="quiz-review">${review}</ol>
          <div class="quiz-actions">
            ${
              missed && missed < total
                ? `<button type="button" class="ask-send" data-quiz-retry>Refaire ${
                    missed === 1 ? "la question ratée" : `les ${missed} questions ratées`
                  }</button>`
                : ""
            }
            <button type="button" class="button" data-quiz-restart>Recommencer</button>
          </div>
        </div>`;
      return;
    }

    const q = deck[index];
    const chosen = answers[index];
    const answered = Number.isInteger(chosen);
    const doneCount = answers.filter((v) => Number.isInteger(v)).length;

    const choicesHtml = q.choices
      .map((choice, ci) => {
        let state = "";
        if (answered) {
          if (ci === q.answer) state = "correct";
          else if (ci === chosen) state = "wrong";
        }
        return `
          <button
            type="button"
            class="quiz-choice"
            data-quiz-choice="${ci}"
            ${state ? `data-state="${state}"` : ""}
            ${answered ? "disabled" : ""}
            aria-pressed="${chosen === ci}"
            aria-keyshortcuts="${ci + 1} ${LETTERS[ci] || ""}"
          >
            <span class="quiz-letter" aria-hidden="true">${LETTERS[ci] || ci + 1}</span>
            <span class="quiz-choice-text">${escapeHtml(choice)}</span>
          </button>`;
      })
      .join("");

    const feedbackHtml = answered
      ? `
        <div class="quiz-feedback" data-ok="${chosen === q.answer}" role="status">
          <p class="quiz-verdict">${chosen === q.answer ? "Bonne réponse." : "Pas tout à fait."}</p>
          <p class="quiz-explanation">${escapeHtml(q.explanation)}</p>
          ${
            q.url
              ? `<a class="chapter-summary-ref" href="${escapeHtml(q.url)}" data-quiz-cite="${index}">Voir le passage : ${escapeHtml(sourceLabel(q))} →</a>`
              : ""
          }
        </div>
        <div class="quiz-actions">
          <button type="button" class="ask-send" data-quiz-next>
            ${index + 1 < deck.length ? "Question suivante →" : "Voir le bilan"}
          </button>
        </div>`
      : "";

    container.innerHTML = `
      ${header}
      <div class="quiz-meta">
        <span>Question ${index + 1} / ${deck.length}</span>
        <span>Score : ${score()} / ${doneCount}</span>
      </div>
      <p class="quiz-prompt">${escapeHtml(q.question)}</p>
      <div class="quiz-choices">${choicesHtml}</div>
      ${feedbackHtml}`;
  }

  // render() remplace le bouton cliqué : le focus repart sur la prochaine action, sinon il
  // retombe sur <body> et le clavier reprend la page depuis le début.
  function advance() {
    emit();
    render();
    container
      .querySelector(
        "[data-quiz-next], [data-quiz-choice]:not(:disabled), [data-quiz-retry], [data-quiz-restart]",
      )
      ?.focus();
  }

  function choose(ci) {
    if (finished || Number.isInteger(answers[index])) return;
    answers[index] = ci;
    advance();
  }

  function start(list) {
    deck = list.map(reshuffle);
    index = 0;
    answers = [];
    finished = false;
    advance();
  }

  // 1 à 4 ou A à D pour répondre. Entrée valide déjà le bouton « Question suivante » qui a le focus.
  container.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.key.length !== 1) return;
    let ci = "1234".indexOf(event.key);
    if (ci < 0) ci = "abcd".indexOf(event.key.toLowerCase());
    if (ci < 0 || ci >= (deck[index]?.choices.length ?? 0)) return;
    event.preventDefault();
    choose(ci);
  };

  container.onclick = (event) => {
    const choiceBtn = event.target.closest("[data-quiz-choice]");
    if (choiceBtn) {
      choose(Number(choiceBtn.dataset.quizChoice));
      return;
    }
    if (event.target.closest("[data-quiz-next]")) {
      if (index + 1 < deck.length) index++;
      else finished = true;
      advance();
      return;
    }
    if (event.target.closest("[data-quiz-retry]")) {
      start(deck.filter((q, i) => answers[i] !== q.answer));
      return;
    }
    if (event.target.closest("[data-quiz-restart]")) {
      start(questions);
      return;
    }
    const cite = event.target.closest("[data-quiz-cite]");
    if (cite) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const q = deck[Number(cite.dataset.quizCite)];
      if (!q?.url) return;
      event.preventDefault();
      onNavigate();
      navigateToCitation({
        url: q.url,
        quote: q.quote || "",
        prefix: q.prefix || "",
        suffix: q.suffix || "",
        sectionSlug: q.sectionSlug || "",
      });
    }
  };

  render();
}

// --- 1. Panneau « Quiz transversal » ---
const panel = document.querySelector(".quiz-panel");
const root = document.documentElement;
const openers = [...document.querySelectorAll(".quiz-open")];
const form = panel?.querySelector(".quiz-form");
const input = panel?.querySelector("textarea");
const sendBtn = panel?.querySelector('button[type="submit"]');
const resetBtn = panel?.querySelector("[data-quiz-reset]");
const scopeSelect = panel?.querySelector("[data-quiz-scope]");
const countSelect = panel?.querySelector("[data-quiz-count]");
const empty = panel?.querySelector(".quiz-empty");
const stage = panel?.querySelector("[data-quiz-panel-stage]");

let state = { theme: "", result: null, progress: null };
let controller = null;

function save() {
  if (!panel) return;
  try {
    sessionStorage.setItem(
      STORE,
      JSON.stringify({
        ...state,
        open: !panel.hidden,
        scope: scopeSelect?.value,
        count: countSelect?.value,
      }),
    );
  } catch {
    /* navigation privée sans sessionStorage */
  }
}

function setOpen(open) {
  if (!panel) return;
  panel.hidden = !open;
  root.toggleAttribute("data-quiz", open);
  for (const button of openers) button.setAttribute("aria-expanded", String(open));
  if (open) {
    window.dispatchEvent(new CustomEvent("carnet:panel-open", { detail: { panel: "quiz" } }));
  } else {
    controller?.abort();
  }
  save();
}

export function openQuiz({ theme = "", scope = "", autoSubmit = false } = {}) {
  if (!panel) return;
  setOpen(true);
  if (scope && scopeSelect && [...scopeSelect.options].some((o) => o.value === scope)) {
    scopeSelect.value = scope;
  }
  if (theme) {
    input.value = theme;
    syncSend();
    if (autoSubmit && !controller) {
      generate(theme);
      return;
    }
  }
  input.focus();
}

function syncSend() {
  if (!sendBtn || !input) return;
  sendBtn.disabled = !controller && input.value.trim().length < 3;
}

function setBusy(busy) {
  if (!sendBtn) return;
  sendBtn.className = busy ? "button" : "ask-send";
  sendBtn.textContent = busy ? "Annuler" : "Générer";
  syncSend();
}

function renderNotice(result) {
  if (result.etat === "out_of_corpus") {
    const widen =
      scopeSelect && scopeSelect.value !== "all"
        ? ` <button type="button" class="button" data-quiz-widen>Chercher dans tous les cours</button>`
        : "";
    return `<p class="ask-notice"><strong>Hors du cours.</strong> Aucun passage suffisant ne couvre ce thème dans le périmètre choisi.</p>${widen}`;
  }
  return `<p class="ask-notice"><strong>Quiz indisponible.</strong> ${escapeHtml(result.message || "Une erreur est survenue.")}</p>`;
}

function renderPanel(theme = state.theme, customHtml = null) {
  if (!empty || !resetBtn || !stage) return;
  empty.hidden = Boolean(theme);
  resetBtn.hidden = !theme;
  if (customHtml !== null) {
    stage.onclick = (event) => {
      if (event.target.closest("[data-quiz-widen]")) {
        scopeSelect.value = "all";
        save();
        form.requestSubmit();
      }
    };
    stage.innerHTML = theme
      ? `<h3 class="ask-question">${escapeHtml(theme)}</h3>${customHtml}`
      : "";
    return;
  }
  if (state.result?.questions?.length) {
    mountQuiz(stage, state.result.questions, {
      title: state.theme,
      note: state.result.partielle
        ? `${state.result.questions.length} questions vérifiées sur ${state.result.demandees} demandées.`
        : "",
      initialProgress: state.progress,
      onProgress: (progress) => {
        state.progress = progress;
        save();
      },
      onNavigate: () => {
        if (overlay.matches) setOpen(false);
      },
    });
  } else {
    stage.innerHTML = "";
  }
}

async function generate(theme) {
  const mine = (controller = new AbortController());
  setBusy(true);
  input.value = "";
  renderPanel(theme, `<p class="ask-status" role="status">Préparation du quiz…</p>`);
  const status = stage.querySelector(".ask-status");
  let result;

  try {
    const response = await fetch(panel.dataset.quizApi, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        theme,
        count: Number(countSelect?.value || 5),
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
          if (eventName === "step" && payload.message && status) {
            status.textContent = payload.message;
          } else if (eventName === "result") {
            result = payload;
          }
        }
      }
      result ??= { etat: "failed", message: "La génération du quiz a été interrompue." };
    }
  } catch (err) {
    if (err.name !== "AbortError") {
      result = { etat: "failed", message: "Impossible de joindre le générateur de quiz." };
    }
  }

  // « Nouveau quiz » pendant la génération a déjà remis le panneau à zéro
  if (controller !== mine) return;
  controller = null;
  setBusy(false);
  const failed = !result || result.etat !== "ready" || !result.questions?.length;
  if (failed) {
    input.value = theme;
    syncSend();
    if (result) renderPanel(theme, renderNotice(result));
    else renderPanel();
    return;
  }

  state = { theme, result, progress: { index: 0, answers: [], finished: false } };
  save();
  renderPanel();
  stage.parentElement.scrollTop = 0;
}

function initPanel() {
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(STORE)) ?? {};
  } catch {
    /* navigation privée sans sessionStorage */
  }
  if (saved.theme && saved.result?.questions?.length) {
    state = { theme: saved.theme, result: saved.result, progress: saved.progress || null };
  }
  if (scopeSelect && [...scopeSelect.options].some((o) => o.value === saved.scope)) {
    scopeSelect.value = saved.scope;
  }
  if (countSelect && [...countSelect.options].some((o) => o.value === saved.count)) {
    countSelect.value = saved.count;
  }
  renderPanel();
  setOpen(Boolean(saved.open) && !overlay.matches && !("shared" in root.dataset));

  window.addEventListener("carnet:panel-open", (event) => {
    if (event.detail?.panel !== "quiz" && !panel.hidden) setOpen(false);
  });

  for (const button of openers) {
    button.setAttribute("aria-controls", "quiz-panel");
    button.setAttribute("aria-expanded", String(!panel.hidden));
    button.addEventListener("click", () => {
      if (panel.hidden) openQuiz({ scope: "all" });
      else setOpen(false);
    });
  }

  panel.querySelector("[data-quiz-close]").addEventListener("click", () => {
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
    controller = null;
    setBusy(false);
    state = { theme: "", result: null, progress: null };
    save();
    renderPanel();
    input.value = "";
    syncSend();
    input.focus();
  });

  for (const chip of panel.querySelectorAll("[data-quiz-suggest]")) {
    chip.addEventListener("click", () => {
      const theme = chip.dataset.quizSuggest;
      if (theme && !controller) generate(theme);
    });
  }

  scopeSelect?.addEventListener("change", save);
  countSelect?.addEventListener("change", save);
  input.addEventListener("input", syncSend);

  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!controller && !sendBtn.disabled) form.requestSubmit();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (controller) controller.abort();
    else if (input.value.trim().length >= 3) generate(input.value.trim());
  });
}

// --- 2. Quiz statique (ou live si pas encore pré-généré) en haut du chapitre ---
function initChapterQuiz() {
  const toggleBtn = document.querySelector("[data-chapter-quiz-toggle]");
  const box = document.getElementById("chapter-quiz-box");
  const dataEl = box?.querySelector("[data-chapter-quiz-data]");
  const stageEl = box?.querySelector("[data-chapter-quiz-stage]");

  if (toggleBtn && box && dataEl && stageEl) {
    let mounted = false;
    toggleBtn.addEventListener("click", () => {
      const opening = box.hidden;
      box.hidden = !opening;
      toggleBtn.setAttribute("aria-expanded", String(opening));
      if (opening && !mounted) {
        mounted = true;
        try {
          const questions = JSON.parse(dataEl.textContent || "[]");
          mountQuiz(stageEl, questions);
        } catch {
          stageEl.innerHTML = `<p class="ask-notice">Quiz indisponible.</p>`;
        }
      }
    });
  }

  const liveBtn = document.querySelector("[data-chapter-quiz-live]");
  if (liveBtn) {
    liveBtn.addEventListener("click", () => {
      const title = liveBtn.dataset.chapterTitle || "Ce chapitre";
      openQuiz({ theme: title, scope: "chapter", autoSubmit: true });
    });
  }
}

if (panel) initPanel();
initChapterQuiz();
