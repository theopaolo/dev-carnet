// node --test src/lib/writing-rules.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPage, internalLinks } from "./writing-rules.mjs";

const chapter = (body, niveau = "fondamental") =>
  [
    "---",
    'title: "Exemple"',
    `niveau: ${niveau}`,
    "---",
    "",
    "# Exemple",
    "",
    "**Question du chapitre : à quoi sert cet exemple ?**",
    "",
    body,
    "",
    "## À retenir",
    "",
    "1. Une.",
    "2. Deux.",
    "3. Trois.",
  ].join("\n");

const messages = (md, options) => checkPage(md, options).map((e) => e.message);

test("un chapitre conforme ne lève aucun écart", () => {
  const md = chapter(
    "## Graphe\n\n*Approfondissement*\n\nUn graphe relie des nœuds.\n\n## Exercice\n\nChoisis une application.",
  );
  assert.deepEqual(checkPage(md), []);
});

test("le niveau du frontmatter est obligatoire et contrôlé", () => {
  assert.match(messages(chapter("## A\n\nTexte.", "facile"))[0], /niveau/);
});

test("les renvois par numéro et les références de séance sont refusés", () => {
  const found = messages(
    chapter("## A\n\nLe chapitre 7 en parle. Applique à ton cas. Durée indicative : 10 min."),
  );
  assert.equal(found.length, 3);
});

test("le code et les liens ne déclenchent pas les expressions interdites", () => {
  const md = chapter(
    "## A\n\nVoir [la suite](/x/chapitre-2/).\n\n```text\nchapitre 3\n```\n\n~~~text\nchapitre 4\n~~~",
  );
  assert.deepEqual(checkPage(md), []);
});

test("une section ne commence pas par un pronom", () => {
  assert.match(messages(chapter("## Document\n\nCette famille range des documents."))[0], /pronom/);
});

test("le marqueur de niveau suit le titre et l'exercice garde son nom", () => {
  const found = messages(chapter("## A\n\nTexte.\n\n*Avancé*\n\n## Mini-cas\n\nTexte."));
  assert.equal(found.length, 3);
});

test("la question d'ouverture et les trois phrases à retenir sont exigées", () => {
  const md = "---\nniveau: fondamental\n---\n# T\n\nIntro.\n\n## À retenir\n\n1. Une.";
  assert.equal(checkPage(md).length, 2);
});

test("l'accueil d'un cours n'est contrôlé que pour les expressions interdites", () => {
  assert.deepEqual(checkPage("# Cours\n\nTexte.", { index: true }), []);
});

test("une annexe n'est contrôlée que pour les expressions interdites", () => {
  const annexe = (body) => `---\ntitle: "Lexique"\nannexe: true\n---\n\n# Lexique\n\n${body}`;
  assert.deepEqual(checkPage(annexe("## Cache\n\nCela désigne une copie.")), []);
  assert.match(messages(annexe("Voir le chapitre 3."))[0], /numéro de chapitre/);
});

test("les liens internes gardent leur ancre", () => {
  assert.deepEqual(internalLinks("Voir [A](/a/b/#c) et [B](https://x.dev)."), [
    { line: 1, path: "/a/b/", hash: "c" },
  ]);
});
