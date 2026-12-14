// Schéma et ouverture en lecture seule de `corpus.sqlite3` (node:sqlite natif).
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sources (
      id TEXT PRIMARY KEY,
      course TEXT NOT NULL,
      course_title TEXT NOT NULL,
      page_title TEXT NOT NULL,
      url TEXT NOT NULL,
      is_draft INTEGER NOT NULL DEFAULT 0,
      body_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chunks (
      n INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL,
      source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
      course TEXT NOT NULL,
      course_title TEXT NOT NULL,
      page_title TEXT NOT NULL,
      section_title TEXT NOT NULL,
      section_slug TEXT NOT NULL,
      url TEXT NOT NULL,
      titre TEXT NOT NULL,
      debut INTEGER NOT NULL,
      fin INTEGER NOT NULL,
      texte TEXT NOT NULL,
      rappel TEXT NOT NULL,
      prose REAL NOT NULL DEFAULT 1,
      hash TEXT NOT NULL
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(titre, texte);

    CREATE TABLE IF NOT EXISTS chunk_embeddings (
      chunk_n INTEGER PRIMARY KEY REFERENCES chunks(n) ON DELETE CASCADE,
      modele TEXT NOT NULL,
      dimensions INTEGER NOT NULL,
      vecteur BLOB NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chunks_source ON chunks(source_id);
    CREATE INDEX IF NOT EXISTS idx_chunks_course ON chunks(course);
    CREATE INDEX IF NOT EXISTS idx_embeddings_modele ON chunk_embeddings(modele);
  `);
}

let cached = null;

/**
 * Ouvre `corpus.sqlite3` en lecture seule et garde la connexion pour les requêtes suivantes.
 * Si le fichier a été reconstruit (en dev, à chaque modification d'un cours), la connexion
 * est rouverte. Retourne `null` si l'index n'a pas encore été construit (`npm run corpus`).
 */
export function openCorpusDb() {
  const path = process.env.CARNET_CORPUS_DB || resolve(process.cwd(), "dist/corpus.sqlite3");
  const stat = statSync(path, { throwIfNoEntry: false });
  if (!stat) return cached?.db ?? null;
  if (cached?.mtimeMs !== stat.mtimeMs) {
    // Une requête encore en cours peut utiliser l'ancienne connexion : on la ferme plus tard.
    const ancienne = cached?.db;
    if (ancienne) setTimeout(() => ancienne.close(), 60_000).unref();
    cached = { db: new DatabaseSync(path, { readOnly: true }), mtimeMs: stat.mtimeMs };
  }
  return cached.db;
}
