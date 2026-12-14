import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { initSchema } from "./db.mjs";
import { extractChunks } from "./markdown.mjs";
import { enregistrerPlongementChunk, normaliserL2 } from "./plongements.mjs";
import {
  creerQuizTransversal,
  diversifierExtraits,
  genererQuizChapitre,
  passageQuizzable,
  verifierQuiz,
} from "./quiz.mjs";
import { filtrePerimetre, indexerSource } from "./recherche.mjs";

const WAL_MD = readFileSync(new URL("../../cours/bdd/02-journal-wal.md", import.meta.url), "utf8");

describe("Quiz grounded verification & generation", () => {
  it("validates 4 distinct choices, valid answer index and verbatim citation", () => {
    const extraits = [
      {
        source_id: "bdd/02-journal-wal",
        page_title: "Le journal WAL",
        section_title: "Usages concrets",
        section_slug: "usages-concrets-du-wal",
        url: "/bdd/02-journal-wal/",
        texte:
          "En mode WAL, SQLite laisse les lecteurs consulter le fichier principal pendant qu'une écriture s'ajoute.",
      },
    ];

    const bad = verifierQuiz(
      {
        questions: [
          {
            question: "Q1 ?",
            choices: ["A", "a", "B", "C"],
            answer: 0,
            explanation: "Car A.",
            extrait: 1,
            citation: "laisse les lecteurs consulter le fichier principal",
          },
          {
            question: "Q2 ?",
            choices: ["A", "B", "C", "D"],
            answer: 4,
            explanation: "Car D.",
            extrait: 1,
            citation: "laisse les lecteurs consulter le fichier principal",
          },
          {
            question: "Q3 ?",
            choices: ["A", "B", "C", "D"],
            answer: 1,
            explanation: "Car B.",
            extrait: 1,
            citation: "citation absente du cours original",
          },
          {
            question: "Selon l'extrait 1, que permet le mode WAL ?",
            choices: ["A", "B", "C", "D"],
            answer: 0,
            explanation: "Car A.",
            extrait: 1,
            citation: "laisse les lecteurs consulter le fichier principal",
          },
        ],
      },
      extraits,
    );
    assert.equal(bad.questions.length, 0);
    assert.equal(bad.erreurs.length, 4);

    const ok = verifierQuiz(
      {
        questions: [
          {
            question: "Que permet le mode WAL dans SQLite pendant une écriture ?",
            choices: [
              "Bloquer tous les lecteurs",
              "Laisser les lecteurs consulter le fichier principal",
              "Supprimer le fichier principal",
              "Désactiver les transactions",
            ],
            answer: 1,
            explanation: "Les écritures s'ajoutent à part sans bloquer les lecteurs.",
            extrait: 1,
            citation: "laisse les lecteurs consulter le fichier principal pendant qu'une écriture",
          },
        ],
      },
      extraits,
    );
    assert.equal(ok.erreurs.length, 0);
    assert.equal(ok.questions.length, 1);
    assert.equal(ok.questions[0].url, "/bdd/02-journal-wal/#usages-concrets-du-wal");
    assert.equal(
      ok.questions[0].choices[ok.questions[0].answer],
      "Laisser les lecteurs consulter le fichier principal",
    );
  });

  it("keeps code blocks and link lists out of the quiz", () => {
    const md = `# Chapitre

## Pourquoi un journal

Le journal enregistre chaque modification avant de toucher aux pages de données. Après une panne, le moteur le rejoue pour retrouver un état cohérent sans perdre de transaction confirmée.

## Configurer

\`\`\`ts
import { realpath } from "node:fs/promises";
const chemin = await realpath("./data/base.sqlite3");
console.log("Base ouverte depuis", chemin, "avec le journal activé en mode WAL.");
\`\`\`

## Pour aller plus loin

- [Documentation officielle de SQLite sur le WAL](https://sqlite.org/wal.html)
- [Le chapitre sur le MVCC](../05-mvcc/) : la suite
- [PostgreSQL et son journal d'écriture anticipée](https://www.postgresql.org/docs/current/wal-intro.html)
`;
    const { chunks } = extractChunks(md, {
      sourceId: "bdd/test",
      courseId: "bdd",
      courseTitle: "Bases",
      pageTitle: "Chapitre",
      url: "/bdd/test/",
    });
    const parSection = Object.fromEntries(chunks.map((c) => [c.section_slug, c]));
    assert.equal(parSection["pourquoi-un-journal"].prose, 1);
    assert.ok(parSection.configurer.prose < 0.5);
    assert.ok(parSection["pour-aller-plus-loin"].prose < 0.5);
    assert.deepEqual(
      chunks.filter(passageQuizzable).map((c) => c.section_slug),
      ["pourquoi-un-journal"],
    );
  });

  it("drops a question whose keyed answer the judge does not support", async () => {
    const prose =
      "Le journal WAL enregistre toute modification avant de toucher aux pages. Après une panne, le moteur rejoue le journal pour retrouver un état cohérent.";
    const chunks = [{ texte: prose }, { texte: prose }];
    const question = (n, bonne) => ({
      question: `Question ${n} ?`,
      choices: [bonne, "B", "C", "D"],
      answer: 0,
      explanation: "Voir le cours.",
      extrait: 1,
      citation: "enregistre toute modification avant de toucher aux pages",
    });
    const quiz = await genererQuizChapitre(
      {
        jugeActif: true,
        async genererQuiz() {
          return {
            texte: JSON.stringify({
              questions: [question(1, "juste"), question(2, "fausse"), question(3, "exacte")],
            }),
          };
        },
        async soutenir(texte) {
          return { probabilite: texte.endsWith("fausse") ? 0.1 : 0.9 };
        },
      },
      chunks,
      "WAL",
      { nbQuestions: 3 },
    );
    assert.deepEqual(
      quiz.questions.map((q) => q.choices[q.answer]),
      ["juste", "exacte"],
    );
  });

  it("diversifies retrieved chunks across distinct chapters for transversal quizzes", () => {
    const candidats = [
      { source_id: "bdd/a", id: "1", section_slug: "s1", score: 0.95 },
      { source_id: "bdd/a", id: "2", section_slug: "s2", score: 0.9 },
      { source_id: "bdd/b", id: "1", section_slug: "s1", score: 0.85 },
      { source_id: "sql/c", id: "1", section_slug: "s1", score: 0.8 },
    ];
    const sel = diversifierExtraits(candidats, { seuil: 0.5, limite: 3 });
    assert.deepEqual(
      sel.map((c) => c.source_id),
      ["bdd/a", "bdd/b", "sql/c"],
    );
  });

  it("retries broken citation and builds a verified static chapter quiz", async () => {
    const wal = extractChunks(WAL_MD, {
      sourceId: "bdd/02-journal-wal",
      courseId: "bdd",
      courseTitle: "Bases de données",
      pageTitle: "Le journal WAL en profondeur",
      url: "/bdd/02-journal-wal/",
    });

    let calls = 0;
    const fakeModeles = {
      async genererQuiz() {
        calls++;
        if (calls === 1) {
          return {
            texte: JSON.stringify({
              questions: [
                {
                  question: "Quel est le rôle du WAL ?",
                  choices: ["A", "B", "C", "D"],
                  answer: 0,
                  explanation: "Pour la durabilité.",
                  extrait: 1,
                  citation: "phrase inventee hors du chapitre",
                },
              ],
            }),
            modele: "fake",
          };
        }
        return {
          texte: JSON.stringify({
            questions: [
              {
                question: "Comment le journal WAL garantit-il la durabilité ?",
                choices: [
                  "En écrivant d'abord dans un fichier séquentiel en ajout seul",
                  "En gardant tout uniquement en mémoire vive",
                  "En supprimant les index",
                  "En bloquant toutes les lectures",
                ],
                answer: 0,
                explanation: "Chaque changement passe d'abord dans le journal séquentiel.",
                extrait: 1,
                citation:
                  "enregistrant toute modification dans un fichier séquentiel en ajout seul avant de toucher aux structures principales sur disque",
              },
            ],
          }),
          modele: "fake",
        };
      },
    };

    const quiz = await genererQuizChapitre(fakeModeles, wal.chunks, wal.titre, { nbQuestions: 3 });
    assert.equal(calls, 2);
    assert.ok(quiz);
    assert.equal(quiz.questions.length, 1);
    // Les propositions sont mélangées : l'indice suit la bonne réponse.
    assert.equal(
      quiz.questions[0].choices[quiz.questions[0].answer],
      "En écrivant d'abord dans un fichier séquentiel en ajout seul",
    );
    assert.ok(quiz.questions[0].quote.includes("fichier séquentiel"));
  });

  it("builds a transversal RAG quiz across courses and refuses out-of-corpus themes", async () => {
    const db = new DatabaseSync(":memory:");
    initSchema(db);

    const wal = extractChunks(WAL_MD, {
      sourceId: "bdd/02-journal-wal",
      courseId: "bdd",
      courseTitle: "Bases de données",
      pageTitle: "Le journal WAL en profondeur",
      url: "/bdd/02-journal-wal/",
    });
    const rows = indexerSource(
      db,
      {
        id: "bdd/02-journal-wal",
        course: "bdd",
        course_title: "Bases de données",
        page_title: wal.titre,
        url: "/bdd/02-journal-wal/",
        is_draft: false,
        body_hash: wal.bodyHash,
      },
      wal.chunks,
    );
    for (const { n, chunk } of rows) {
      const vec =
        chunk.section_slug === "usages-concrets-du-wal"
          ? normaliserL2([1, 0, 0, 0])
          : normaliserL2([0, 1, 0, 0]);
      enregistrerPlongementChunk(db, n, "test-embed", vec);
    }

    const fakeModeles = {
      modelePlongement: "test-embed",
      async plongerTexte() {
        return { vecteur: normaliserL2([1, 0, 0, 0]), modele: "test-embed" };
      },
      async reclasser(_q, docs) {
        return docs
          .map((d, index) => ({
            index,
            score: d.includes("PRAGMA journal_mode = WAL") ? 0.94 : 0.35,
          }))
          .sort((a, b) => b.score - a.score);
      },
      async genererQuiz() {
        return {
          texte: JSON.stringify({
            questions: [
              {
                question: "Que fait le mode WAL dans SQLite lors d'une écriture ?",
                choices: [
                  "Il ajoute l'écriture dans le fichier -wal sans bloquer les lecteurs",
                  "Il réécrit toute la base en une fois",
                  "Il vide le cache mémoire",
                  "Il désactive les index",
                ],
                answer: 0,
                explanation: "Les lecteurs consultent le fichier principal pendant l'écriture.",
                extrait: 1,
                citation:
                  "le mode WAL laisse les lecteurs consulter le fichier principal pendant qu'une écriture s'ajoute dans le fichier -wal",
              },
            ],
          }),
          modele: "fake",
        };
      },
    };

    const steps = [];
    const res = await creerQuizTransversal(
      db,
      fakeModeles,
      "le WAL dans SQLite",
      filtrePerimetre({ scope: "all" }),
      { nbQuestions: 3, etape: (s) => steps.push(s) },
    );
    assert.equal(res.etat, "ready");
    assert.equal(res.questions.length, 1);
    assert.equal(res.questions[0].url, "/bdd/02-journal-wal/#usages-concrets-du-wal");
    assert.ok(steps.length >= 2);

    const hors = await creerQuizTransversal(
      db,
      {
        async reclasser(_q, docs) {
          return docs.map((_, index) => ({ index, score: 0.1 }));
        },
      },
      "recette de tarte aux pommes",
      filtrePerimetre({ scope: "all" }),
    );
    assert.equal(hors.etat, "out_of_corpus");
    db.close();
  });
});
