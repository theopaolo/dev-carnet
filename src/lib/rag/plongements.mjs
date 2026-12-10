// Recherche vectorielle légère dans SQLite (Float32Array normalisés L2 en BLOB).
// Adapté de Thot (`src/core/plongements.ts`) pour les chunks de texte de Carnet.

/** Normalise un vecteur en norme L2 unitaire (Float32Array). */
export function normaliserL2(valeurs) {
  if (!valeurs?.length) throw new Error("Plongement vide.");
  let somme = 0;
  for (let i = 0; i < valeurs.length; i++) {
    const x = valeurs[i];
    if (typeof x !== "number" || !Number.isFinite(x)) {
      throw new Error("Plongement invalide : valeur non finie.");
    }
    somme += x * x;
  }
  const norme = Math.sqrt(somme);
  if (!norme) throw new Error("Plongement invalide : norme nulle.");
  const out = new Float32Array(valeurs.length);
  for (let i = 0; i < valeurs.length; i++) out[i] = valeurs[i] / norme;
  return out;
}

/** Représentation binaire d'un Float32Array pour un BLOB SQLite. */
export const encoderVecteur = (v) => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);

/** Décode un BLOB SQLite en Float32Array en assurant l'alignement 4 octets. */
export function decoderVecteur(blob, dimensions) {
  if (blob.byteLength !== dimensions * 4) {
    throw new Error(
      `Taille de plongement incohérente : ${blob.byteLength} octets pour ${dimensions} dimensions.`,
    );
  }
  if (blob.byteOffset % 4 === 0) {
    return new Float32Array(blob.buffer, blob.byteOffset, dimensions);
  }
  const copie = new Uint8Array(blob.byteLength);
  copie.set(blob);
  return new Float32Array(copie.buffer);
}

/** Encodage base64 compact d'un Float32Array (pour le cache JSON commité). */
export const encoderBase64 = (v) =>
  Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString("base64");

/** Décodage base64 vers Float32Array. */
export function decoderBase64(b64, dimensions) {
  const buf = Buffer.from(b64, "base64");
  return decoderVecteur(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), dimensions);
}

/** Produit scalaire de deux vecteurs normalisés L2 (= similarité cosinus). */
export function produitScalaire(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Enregistre le plongement normalisé L2 d'un chunk dans SQLite. */
export function enregistrerPlongementChunk(db, chunkN, modele, vecteur) {
  const normalise = normaliserL2(vecteur);
  db.prepare(
    `INSERT OR REPLACE INTO chunk_embeddings (chunk_n, modele, dimensions, vecteur)
     VALUES (?, ?, ?, ?)`,
  ).run(chunkN, modele, normalise.length, encoderVecteur(normalise));
}

/** Vrai si le périmètre contient au moins un chunk vectorisé par `modele`. */
export function aDesPlongements(db, modele, filtre) {
  return (
    db
      .prepare(
        `SELECT 1 FROM chunk_embeddings p
         JOIN chunks c ON c.n = p.chunk_n
         JOIN sources s ON s.id = c.source_id
         WHERE p.modele = $plongement_modele AND ${filtre.sql}
         LIMIT 1`,
      )
      .get({ ...filtre.params, plongement_modele: modele }) !== undefined
  );
}

/**
 * Retourne les `limite` chunks les plus proches du vecteur dans le périmètre `filtre`.
 */
export function chercherChunksParVecteur(db, vecteur, modele, filtre, limite = 20, seuilMin = 0.2) {
  const requete = normaliserL2(vecteur);
  const lignes = db
    .prepare(
      `SELECT c.*, p.dimensions, p.vecteur
       FROM chunk_embeddings p
       JOIN chunks c ON c.n = p.chunk_n
       JOIN sources s ON s.id = c.source_id
       WHERE p.modele = $plongement_modele AND p.dimensions = $plongement_dim AND ${filtre.sql}`,
    )
    .all({
      ...filtre.params,
      plongement_modele: modele,
      plongement_dim: requete.length,
    });

  const scores = [];
  for (const l of lignes) {
    const { dimensions, vecteur: blob, ...chunk } = l;
    const similarite = produitScalaire(requete, decoderVecteur(blob, dimensions));
    if (similarite >= seuilMin) {
      scores.push({ ...chunk, similarite });
    }
  }
  scores.sort((a, b) => b.similarite - a.similarite);
  return scores.slice(0, limite).map((c, i) => ({ ...c, rang_vecteur: i + 1 }));
}
