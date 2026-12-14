// Recherche hybride dans `corpus.sqlite3` :
// FTS5 racinisé (français + anglais Snowball) + similarité cosinus sur plongements de chunks
// + reclasseur Cohere Rerank (avec seuil d'abstention hors corpus).
import snowball from "snowball-stemmers";
import { PanneModele } from "./modeles.mjs";
import { aDesPlongements, chercherChunksParVecteur } from "./plongements.mjs";
import { mots } from "./texte.mjs";

const TOP_K_FTS = 20;
const TOP_K_VEC = 15;
const DELAI_PLONGEMENT_MS = 2_500;

const francais = snowball.newStemmer("french");
const anglais = snowball.newStemmer("english");

/** Racines françaises ou anglaises. Retire l'élision française (`l'`, `d'`, `qu'`…). */
export const racines = (texte, enAnglais = false) =>
  mots(texte).map((m) =>
    enAnglais ? anglais.stem(m) : francais.stem(m.replace(/^(qu|[cdjlmnst])'/, "")),
  );

/**
 * Construit le filtre SQL sur l'alias `sources s` selon le périmètre choisi dans Carnet :
 * `chapter` (un chapitre), `course` (un cours), ou `all` (tous les cours publics).
 * Accepte le corps JSON brut d'une requête : toute valeur inattendue retombe sur `all`.
 */
export function filtrePerimetre({ scope, courseId, pageId } = {}) {
  if (scope === "chapter" && typeof pageId === "string" && pageId) {
    return { sql: "s.id = $scope_page", params: { scope_page: pageId } };
  }
  if (scope === "course" && typeof courseId === "string" && courseId) {
    return { sql: "s.course = $scope_course", params: { scope_course: courseId } };
  }
  // Les cours en brouillon (status: draft) restent hors de la recherche globale,
  // mais restent interrogeables quand on lit déjà ce cours ou ce chapitre.
  return { sql: "s.is_draft = 0", params: {} };
}

/**
 * Insère une source et ses chunks dans `corpus.sqlite3` (index FTS5 racinisé FR + EN pour
 * couvrir le vocabulaire technique anglais des cours de développement).
 * La base est reconstruite de zéro à chaque build : aucune mise à jour en place.
 */
export function indexerSource(db, source, chunks) {
  db.prepare(
    `INSERT INTO sources (id, course, course_title, page_title, url, is_draft, body_hash)
     VALUES (:id, :course, :course_title, :page_title, :url, :is_draft, :body_hash)`,
  ).run({ ...source, is_draft: source.is_draft ? 1 : 0 });

  const ins = db.prepare(
    `INSERT INTO chunks
      (id, source_id, course, course_title, page_title, section_title, section_slug, url, titre, debut, fin, texte, rappel, prose, hash)
     VALUES
      (:id, :source_id, :course, :course_title, :page_title, :section_title, :section_slug, :url, :titre, :debut, :fin, :texte, :rappel, :prose, :hash)`,
  );
  const fts = db.prepare("INSERT INTO chunks_fts (rowid, titre, texte) VALUES (?, ?, ?)");
  const deuxLangues = (s) => [...new Set([...racines(s, false), ...racines(s, true)])].join(" ");

  return chunks.map((c) => {
    const { lastInsertRowid } = ins.run({ ...c, prose: c.prose ?? 1 });
    fts.run(lastInsertRowid, deuxLangues(c.titre), deuxLangues(c.rappel));
    return { n: Number(lastInsertRowid), chunk: c };
  });
}

/** Recherche FTS5 BM25 racinisée (FR + EN) dans le périmètre. */
export function chercherFts(db, question, filtre, k = TOP_K_FTS) {
  const termes = [...new Set([...racines(question, false), ...racines(question, true)])];
  if (!termes.length) return [];
  const requeteFts = termes.map((t) => `"${t.replaceAll('"', "")}"`).join(" OR ");
  const lignes = db
    .prepare(
      `SELECT c.* FROM chunks_fts f
       JOIN chunks c ON c.n = f.rowid
       JOIN sources s ON s.id = c.source_id
       WHERE chunks_fts MATCH $fts_query AND ${filtre.sql}
       ORDER BY bm25(chunks_fts, 3.0, 1.0)
       LIMIT $fts_limit`,
    )
    .all({ ...filtre.params, fts_query: requeteFts, fts_limit: k });
  return lignes.map((l, i) => ({ ...l, rang_fts: i + 1 }));
}

/** Candidats vectoriels par plongement de chunks (repli silencieux sur FTS5 seul en cas de panne). */
async function candidatsVectoriels(db, modeles, question, filtre, signal) {
  const modele = modeles?.modelePlongement;
  if (!modele || !modeles.plongerTexte) return { candidats: [] };
  if (!aDesPlongements(db, modele, filtre)) return { candidats: [] };
  try {
    const signalCourt = AbortSignal.any([
      AbortSignal.timeout(DELAI_PLONGEMENT_MS),
      ...(signal ? [signal] : []),
    ]);
    const { vecteur, modele: modeleResolu } = await modeles.plongerTexte(question, signalCourt);
    const candidats = chercherChunksParVecteur(db, vecteur, modeleResolu, filtre, TOP_K_VEC);
    return { candidats };
  } catch (e) {
    if (signal?.aborted) throw e;
    return { candidats: [], pannePlongement: e.message };
  }
}

/**
 * Fusion par Reciprocal Rank Fusion (RRF) entre candidats FTS5 et vectoriels.
 * Garantit un bon ordre de repli même si le reclasseur est indisponible.
 */
export function fusionnerHybride(fts, vec, k = 60) {
  const parCle = new Map();
  for (const c of fts) {
    const cle = `${c.source_id}/${c.id}`;
    parCle.set(cle, { ...c, rrf: 1 / (k + c.rang_fts) });
  }
  for (const c of vec) {
    const cle = `${c.source_id}/${c.id}`;
    const deja = parCle.get(cle);
    const bonus = 1 / (k + c.rang_vecteur);
    if (deja) {
      deja.rang_vecteur = c.rang_vecteur;
      deja.similarite = c.similarite;
      deja.rrf += bonus;
    } else {
      parCle.set(cle, { ...c, rang_fts: null, rrf: bonus });
    }
  }
  return [...parCle.values()].sort((a, b) => b.rrf - a.rrf);
}

/**
 * Recherche hybride (FTS5 + vecteurs SQLite) suivie du reclassement Cohere Rerank.
 * Sous `seuil`, la question est déclarée `horsCorpus`.
 */
export async function chercher(db, modeles, question, filtre, seuil = 0.5, signal) {
  const fts = chercherFts(db, question, filtre, TOP_K_FTS);
  const vec = await candidatsVectoriels(db, modeles, question, filtre, signal);
  const candidats = fusionnerHybride(fts, vec.candidats).slice(0, 25);

  if (!candidats.length) {
    return {
      candidats: [],
      retenus: [],
      score: 0,
      horsCorpus: true,
      ...(vec.pannePlongement && { pannePlongement: vec.pannePlongement }),
    };
  }

  let ordre;
  let panneReclasseur;
  if (modeles?.reclasser) {
    try {
      ordre = await modeles.reclasser(
        question,
        candidats.map((c) => c.rappel),
        signal,
      );
    } catch (e) {
      if (!(e instanceof PanneModele)) throw e;
      panneReclasseur = e.message;
      ordre = candidats.map((_, index) => ({ index, score: 0 }));
    }
  } else {
    panneReclasseur = "Reclasseur non configuré.";
    ordre = candidats.map((_, index) => ({ index, score: 0 }));
  }

  for (const { index, score } of ordre) candidats[index].score = score;
  const classes = ordre.map(({ index }) => candidats[index]);
  const score = classes[0]?.score ?? 0;

  return {
    candidats: classes,
    retenus: classes.slice(0, 5),
    score,
    horsCorpus: !classes.length || (!panneReclasseur && score < seuil),
    panneReclasseur,
    ...(vec.pannePlongement && { pannePlongement: vec.pannePlongement }),
  };
}
