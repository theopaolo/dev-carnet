// Construit `dist/corpus.sqlite3` (lecture seule en production) à partir de `src/cours/`, des pages annexes
// et du cache de plongements `src/data/embeddings-cache.json`.
// Aucun appel réseau : le build Docker reste déterministe.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { loadCoursePages } from "../src/lib/rag/corpus-files.mjs";
import { initSchema } from "../src/lib/rag/db.mjs";
import { extractChunks } from "../src/lib/rag/markdown.mjs";
import { decoderBase64, enregistrerPlongementChunk } from "../src/lib/rag/plongements.mjs";
import { indexerSource } from "../src/lib/rag/recherche.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DEFAULT_OUT = resolve(ROOT, "dist/corpus.sqlite3");
const EMBEDDINGS_CACHE = resolve(ROOT, "src/data/embeddings-cache.json");
const SUMMARIES = resolve(ROOT, "src/data/chapter-summaries.json");
const QUIZZES = resolve(ROOT, "src/data/chapter-quizzes.json");

// Un cache illisible fait échouer le build : mieux vaut ça qu'une recherche sans vecteurs.
const lireJson = (path, vide) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : vide);

export function buildCorpus({
  outPath = DEFAULT_OUT,
  cachePath = EMBEDDINGS_CACHE,
  courseFilter,
} = {}) {
  mkdirSync(dirname(outPath), { recursive: true });
  // Construit à côté puis remplace d'un coup : le serveur de dev ne lit jamais un index à moitié écrit.
  const tmpPath = `${outPath}.tmp`;
  rmSync(tmpPath, { force: true });

  const db = new DatabaseSync(tmpPath);
  initSchema(db);

  const cache = lireJson(cachePath, { model: "", dimensions: 0, vectors: {} });
  const resumes = lireJson(SUMMARIES, {});
  const quiz = lireJson(QUIZZES, {});
  const pages = loadCoursePages({ courseFilter, annexes: true });

  let totalChunks = 0;
  let embeddedChunks = 0;
  const resumesPerimes = [];
  const quizPerimes = [];

  db.exec("BEGIN");
  try {
    for (const page of pages) {
      const extracted = extractChunks(page.md, {
        sourceId: page.id,
        courseId: page.course,
        courseTitle: page.courseTitle,
        pageTitle: page.title,
        url: page.url,
      });

      const inserted = indexerSource(
        db,
        {
          id: page.id,
          course: page.course,
          course_title: page.courseTitle,
          page_title: extracted.titre,
          url: page.url,
          is_draft: page.isDraft,
          body_hash: extracted.bodyHash,
        },
        extracted.chunks,
      );

      const resume = resumes[page.id];
      if (resume && resume.hash !== extracted.bodyHash) resumesPerimes.push(page.id);
      const q = quiz[page.id];
      if (q && q.hash !== extracted.bodyHash) quizPerimes.push(page.id);

      totalChunks += inserted.length;
      if (cache.model && cache.dimensions > 0) {
        for (const { n, chunk } of inserted) {
          const b64 = cache.vectors[chunk.hash];
          if (!b64) continue;
          const vec = decoderBase64(b64, cache.dimensions);
          enregistrerPlongementChunk(db, n, cache.model, vec);
          embeddedChunks++;
        }
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    db.close();
    throw err;
  }

  db.close();
  renameSync(tmpPath, outPath);
  return {
    pages: pages.length,
    chunks: totalChunks,
    embeddedChunks,
    resumesPerimes,
    quizPerimes,
    outPath,
  };
}

if (import.meta.main) {
  const courseArg = process.argv.find((a) => a.startsWith("--course="))?.slice("--course=".length);
  const res = buildCorpus({ courseFilter: courseArg });
  console.log(
    `Corpus SQLite construit : ${res.pages} pages, ${res.chunks} passages (${res.embeddedChunks} avec plongements) → ${res.outPath}`,
  );
  if (res.resumesPerimes.length) {
    console.warn(
      `Résumés masqués car le chapitre a changé depuis (npm run summaries) : ${res.resumesPerimes.join(", ")}`,
    );
  }
  if (res.quizPerimes.length) {
    console.warn(
      `Quiz statiques masqués car le chapitre a changé depuis (npm run quizzes) : ${res.quizPerimes.join(", ")}`,
    );
  }
}
