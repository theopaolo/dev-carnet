import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { initSchema } from "./db.mjs";
import { extractChunks } from "./markdown.mjs";
import {
  decoderBase64,
  encoderBase64,
  enregistrerPlongementChunk,
  normaliserL2,
} from "./plongements.mjs";
import { createRateLimiter } from "./rate-limit.mjs";
import { chercher, filtrePerimetre, fusionnerHybride, indexerSource } from "./recherche.mjs";
import { demander, resumerChapitre, verifier } from "./reponse.mjs";
import { trouver } from "./texte.mjs";

const WAL_MD = readFileSync(new URL("../../cours/bdd/02-journal-wal.md", import.meta.url), "utf8");

describe("RAG markdown & chunking", () => {
  it("aligns heading slugs with Carnet accent-stripped ids and skips mermaid fences", () => {
    const { titre, chunks } = extractChunks(WAL_MD, {
      sourceId: "bdd/02-journal-wal",
      courseId: "bdd",
      courseTitle: "Bases de données",
      pageTitle: "Le journal WAL en profondeur",
      url: "/bdd/02-journal-wal/",
    });
    assert.equal(titre, "Le journal WAL en profondeur");
    assert.ok(chunks.length > 3);
    const usages = chunks.find((c) => c.section_slug === "usages-concrets-du-wal");
    assert.ok(usages, "section usages-concrets-du-wal attendue");
    assert.ok(usages.texte.includes("PRAGMA journal_mode = WAL"));
    assert.ok(!chunks.some((c) => c.texte.includes("flowchart LR")));
  });

  it("drops a heading that only introduces subsections", () => {
    const fiche = extractChunks("## Oignon et Clean {#oignon}\n\nLe domaine au centre.\n", {
      sourceId: "a/carte",
      courseId: "a",
      courseTitle: "A",
      pageTitle: "Carte",
      url: "/a/carte/",
    }).chunks[0];
    assert.equal(fiche.section_slug, "oignon");
    assert.equal(fiche.section_title, "Oignon et Clean");

    const { chunks } = extractChunks("## Parent\n\n### Enfant\n\nUn paragraphe.\n", {
      sourceId: "x/y",
      courseId: "x",
      courseTitle: "X",
      pageTitle: "Y",
      url: "/x/y/",
    });
    assert.deepEqual(
      chunks.map((c) => c.texte),
      ["Enfant\n\nUn paragraphe."],
    );
  });

  it("matches verbatim citations despite smart quotes and spacing", () => {
    const pos = trouver(
      "Le mode WAL laisse les lecteurs consulter le fichier principal pendant qu’une écriture s’ajoute.",
      "le mode wal laisse les lecteurs consulter le fichier principal pendant qu'une écriture",
    );
    assert.ok(pos, "la citation doit correspondre");
  });
});

describe("SQLite hybrid retrieval, scope isolation & RAG verification", () => {
  function setupDb() {
    const db = new DatabaseSync(":memory:");
    initSchema(db);

    const wal = extractChunks(WAL_MD, {
      sourceId: "bdd/02-journal-wal",
      courseId: "bdd",
      courseTitle: "Bases de données",
      pageTitle: "Le journal WAL en profondeur",
      url: "/bdd/02-journal-wal/",
    });
    const walRows = indexerSource(
      db,
      {
        id: "bdd/02-journal-wal",
        course: "bdd",
        course_title: "Bases de données",
        page_title: wal.titre,
        url: "/bdd/02-journal-wal/",
        is_draft: true,
        body_hash: wal.bodyHash,
      },
      wal.chunks,
    );

    const pub = extractChunks(
      `---\ntitle: "Conteneurs"\norder: 1\n---\n\n# Conteneurs\n\n## Isolation\n\nDocker isole chaque processus dans un espace de noms dédié.\n`,
      {
        sourceId: "docker/01-conteneurs",
        courseId: "docker",
        courseTitle: "Docker",
        pageTitle: "Conteneurs",
        url: "/docker/01-conteneurs/",
      },
    );
    const pubRows = indexerSource(
      db,
      {
        id: "docker/01-conteneurs",
        course: "docker",
        course_title: "Docker",
        page_title: pub.titre,
        url: "/docker/01-conteneurs/",
        is_draft: false,
        body_hash: pub.bodyHash,
      },
      pub.chunks,
    );

    // Ajoute des vecteurs synthétiques pour tester la fusion hybride + base64 roundtrip.
    const vWal = normaliserL2([1, 0, 0, 0]);
    const roundtrip = decoderBase64(encoderBase64(vWal), 4);
    for (const { n, chunk } of walRows) {
      const vec =
        chunk.section_slug === "usages-concrets-du-wal" ? roundtrip : normaliserL2([0, 1, 0, 0]);
      enregistrerPlongementChunk(db, n, "test-embed", vec);
    }
    for (const { n } of pubRows) {
      enregistrerPlongementChunk(db, n, "test-embed", normaliserL2([0, 0, 1, 0]));
    }
    return { db, wal };
  }

  it("falls back to public courses when the request scope is malformed", () => {
    for (const body of [{}, { scope: "course" }, { scope: "chapter", pageId: 42 }, "texte"]) {
      assert.equal(filtrePerimetre(body).sql, "s.is_draft = 0");
    }
  });

  it("hides draft courses in global scope but finds them in course/chapter scope", async () => {
    const { db } = setupDb();
    const globalRes = await chercher(
      db,
      undefined,
      "comment fonctionne le mode WAL dans SQLite ?",
      filtrePerimetre({ scope: "all" }),
    );
    assert.ok(!globalRes.candidats.some((c) => c.course === "bdd"));

    const courseRes = await chercher(
      db,
      undefined,
      "comment fonctionne le mode WAL dans SQLite ?",
      filtrePerimetre({ scope: "course", courseId: "bdd" }),
    );
    assert.ok(courseRes.candidats.length > 0);
    assert.ok(courseRes.candidats.some((c) => c.section_slug === "usages-concrets-du-wal"));
    db.close();
  });

  it("merges FTS5 and vector candidates via RRF and reranks", async () => {
    const { db } = setupDb();
    const fakeModeles = {
      modelePlongement: "test-embed",
      jugeActif: true,
      async plongerTexte() {
        return { vecteur: normaliserL2([1, 0, 0, 0]), modele: "test-embed" };
      },
      async reclasser(_q, docs) {
        return docs
          .map((d, index) => ({
            index,
            score: d.includes("PRAGMA journal_mode = WAL") ? 0.92 : 0.2,
          }))
          .sort((a, b) => b.score - a.score);
      },
    };

    // Requête purement paraphrasée sans mot-clé exact : le vecteur ramène le bon passage !
    const res = await chercher(
      db,
      fakeModeles,
      "ne pas bloquer les lectures pendant qu'on ecrit",
      filtrePerimetre({ scope: "course", courseId: "bdd" }),
      0.5,
    );
    assert.equal(res.horsCorpus, false);
    assert.equal(res.retenus[0].section_slug, "usages-concrets-du-wal");
    assert.equal(res.score, 0.92);
    db.close();
  });

  it("retries failed verbatim quotes and returns verified citation with #slug anchor", async () => {
    const { db } = setupDb();
    let calls = 0;
    const fakeModeles = {
      modelePlongement: "test-embed",
      jugeActif: true,
      async plongerTexte() {
        return { vecteur: normaliserL2([1, 0, 0, 0]), modele: "test-embed" };
      },
      async reclasser(_q, docs) {
        return docs
          .map((d, index) => ({
            index,
            score: d.includes("PRAGMA journal_mode = WAL") ? 0.95 : 0.3,
          }))
          .sort((a, b) => b.score - a.score);
      },
      async generer() {
        calls++;
        if (calls === 1) {
          return {
            texte: JSON.stringify({
              affirmations: [
                {
                  texte: "SQLite utilise un mode WAL.",
                  extrait: 1,
                  citation: "citation inventee introuvable dans le texte",
                },
              ],
            }),
            modele: "fake",
          };
        }
        return {
          texte: JSON.stringify({
            affirmations: [
              {
                texte:
                  "En mode WAL, SQLite permet de lire le fichier principal pendant une écriture.",
                extrait: 1,
                citation:
                  "le mode WAL laisse les lecteurs consulter le fichier principal pendant qu'une écriture s'ajoute dans le fichier -wal",
              },
            ],
          }),
          modele: "fake",
        };
      },
      async soutenir() {
        return { probabilite: 0.98, modele: "fake-judge" };
      },
    };

    const steps = [];
    const result = await demander(
      db,
      fakeModeles,
      "Comment fonctionne le WAL dans SQLite ?",
      filtrePerimetre({ scope: "course", courseId: "bdd" }),
      { etape: (s) => steps.push(s) },
    );
    assert.equal(calls, 2);
    assert.equal(result.etat, "answered");
    assert.equal(result.affirmations.length, 1);
    assert.equal(result.affirmations[0].url, "/bdd/02-journal-wal/#usages-concrets-du-wal");
    assert.ok(result.affirmations[0].prefix.length > 0);
    assert.ok(steps.length >= 2);
    db.close();
  });

  it("refuses out-of-corpus queries when reranker score is below threshold", async () => {
    const { db } = setupDb();
    const fakeModeles = {
      async reclasser(_q, docs) {
        return docs.map((_, index) => ({ index, score: 0.12 }));
      },
    };
    const result = await demander(
      db,
      fakeModeles,
      "Comment configurer Kubernetes ?",
      filtrePerimetre({ scope: "course", courseId: "bdd" }),
    );
    assert.equal(result.etat, "out_of_corpus");
    db.close();
  });

  it("generates a verified grounded chapter summary", async () => {
    const { wal } = setupDb();
    const fakeModeles = {
      async generer() {
        return {
          texte: JSON.stringify({
            essential:
              "Le journal WAL garantit la durabilité des écritures rapides et la reprise après panne.",
            affirmations: [
              {
                texte:
                  "Toute modification est écrite dans le journal avant les fichiers principaux.",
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
    const summary = await resumerChapitre(fakeModeles, wal.chunks, wal.titre);
    assert.ok(summary);
    assert.equal(summary.points.length, 1);
    assert.ok(summary.points[0].quote.includes("fichier séquentiel"));
  });

  it("merges duplicate chunks cleanly in fusionnerHybride", () => {
    const merged = fusionnerHybride(
      [{ source_id: "a", id: "chk_0", rang_fts: 1 }],
      [
        { source_id: "a", id: "chk_0", rang_vecteur: 2, similarite: 0.8 },
        { source_id: "b", id: "chk_1", rang_vecteur: 1, similarite: 0.9 },
      ],
    );
    assert.equal(merged.length, 2);
    assert.equal(merged[0].source_id, "a");
  });

  it("handles verifier rejection on short quotes", () => {
    const v = verifier({ affirmations: [{ texte: "X", extrait: 1, citation: "trop court" }] }, [
      { source_id: "a", id: "chk_0", texte: "trop court ici", titre: "T", debut: 0, url: "/a/" },
    ]);
    assert.equal(v.affirmations.length, 0);
    assert.ok(v.erreurs[0].includes("citation trop courte"));
  });
});

describe("Rate limiter", () => {
  it("enforces hourly per-IP and global daily caps and resets on next day", () => {
    let clock = Date.parse("2026-12-10T10:00:00Z");
    const rl = createRateLimiter({ perIpPerHour: 2, dailyCap: 3, now: () => clock });
    assert.equal(rl.check("1.2.3.4").allowed, true);
    assert.equal(rl.check("1.2.3.4").allowed, true);
    assert.equal(rl.check("1.2.3.4").allowed, false);
    assert.equal(rl.check("5.6.7.8").allowed, true);
    // Daily cap hit (3 total)
    const cap = rl.check("9.9.9.9");
    assert.equal(cap.allowed, false);
    assert.equal(cap.reason, "daily_cap");
    // Next day resets both
    clock = Date.parse("2026-12-11T10:00:00Z");
    assert.equal(rl.check("1.2.3.4").allowed, true);
  });
});
