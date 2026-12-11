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
  const md = chapter("## A\n\nVoir [la suite](/x/chapitre-2/).\n\n```text\nchapitre 3\n```");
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

test("l'accueil d'un cours n'est contrôlé que pour les expressions interdites et les listes de chapitres", () => {
  assert.deepEqual(
    checkPage("# Cours\n\nTexte.\n\n- [Doc](https://example.com)", { index: true }),
    [],
  );
  const sidebarDump = [
    "# Cours",
    "",
    "1. [Un](/demo/01-un/)",
    "2. [Deux](/demo/02-deux/)",
    "3. [Trois](/demo/03-trois/)",
  ].join("\n");
  assert.match(messages(sidebarDump, { index: true, course: "demo" })[0], /navigation/);
  assert.deepEqual(checkPage("# Lexique\n\n| Terme | Sens |", { lexique: true }), []);
});

test("les liens internes gardent leur ancre", () => {
  assert.deepEqual(internalLinks("Voir [A](/a/b/#c) et [B](https://x.dev)."), [
    { line: 1, path: "/a/b/", hash: "c" },
  ]);
});
