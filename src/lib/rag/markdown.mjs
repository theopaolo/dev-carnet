// Extraction Markdown et découpage en chunks alignés sur les ancres de Carnet.
// Utilise la même normalisation d'ancre que `src/lib/rehype-heading-ids.mjs` (github-slugger sans accents)
// afin que chaque citation pointe directement vers `/cours/chapitre/#section`.
import { createHash } from "node:crypto";
import Slugger from "github-slugger";
import { longueur } from "./texte.mjs";

const SKIP_FENCES = new Set(["mermaid", "animated"]);
const MAX_CHUNK = 1800;
const SEPARATEUR = "\n\n";

const RE_IMAGE = /!\[[^\]]*(?:\]\([^)]*\))?/g;
const RE_LIEN = /\[([^\]]+)\]\([^)]*\)/g;
const RE_REFERENCE = /\[([^\]]+)\]\[[^\]]*\]/g;
const RE_BALISE = /<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi;
const RE_GRAS = /(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g;
const RE_BARRE = /~~(?=\S)(.+?)(?<=\S)~~/g;
const RE_ITALIQUE = /\*(?=\S)(.+?)(?<=\S)\*/g;
const RE_URL = /<?https?:\/\/\S+>?/g;
const RE_SOULIGNE = /(?<![\p{L}\p{N}])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\p{N}])/gu;

const ENTITES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "’",
  lsquo: "‘",
  laquo: "«",
  raquo: "»",
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

function decoderEntites(s) {
  return s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (tout, hex, dec, nom) => {
    if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
    if (dec) return String.fromCodePoint(Number.parseInt(dec, 10));
    return ENTITES[nom.toLowerCase()] ?? tout;
  });
}

function nettoyerLigne(s) {
  // Protège le code en ligne pour ne pas retirer les `*` ou `_` à l'intérieur.
  const codes = [];
  const sansCode = s
    .replace(RE_IMAGE, "")
    .replace(RE_LIEN, "$1")
    .replace(RE_REFERENCE, "$1")
    .replace(/`([^`]+)`/g, (_, c) => `\uE000${codes.push(c) - 1}\uE001`)
    .replace(/<\/t[dh]>\s*<t[dh]\b[^>]*>/gi, " | ")
    .replace(RE_BALISE, " ");

  const reduit = decoderEntites(
    sansCode
      .replace(RE_GRAS, "$2")
      .replace(RE_BARRE, "$1")
      .replace(RE_ITALIQUE, "$1")
      .replace(RE_SOULIGNE, "$1")
      .replace(/\\([!-/:-@[-`{-~])/g, "$1"),
  ).replace(/\uE000(\d+)\uE001/g, (_, i) => codes[Number(i)]);

  return reduit.replace(/[ \t\u00A0\u202F]+/g, " ").trim();
}

/**
 * Une ligne faite d'un lien et de quelques mots (« [Docker docs](…) : la doc ») n'apprend rien :
 * les listes « Pour aller plus loin » donnent sinon des questions du type « quel lien mène à X ? ».
 */
function estLigneDeLien(brut) {
  const reste = brut.replace(RE_LIEN, "").replace(RE_REFERENCE, "").replace(RE_URL, "");
  if (reste === brut) return false;
  return reste.split(/\s+/).filter((mot) => /\p{L}{2,}/u.test(mot)).length < 6;
}

/**
 * Lit le front matter YAML en tête d'un fichier Markdown de Carnet.
 */
export function parseFrontMatter(md) {
  const texte = md.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const m = texte.match(/^---\n(?:([\s\S]{0,16384}?)\n)?---[ \t]*(?:\n|$)/);
  if (!m) return { body: texte };
  const cle = (nom) => {
    const val = m[1]?.match(new RegExp(`^${nom}:(.+)$`, "m"))?.[1];
    return val ? val.trim().replace(/^(["'])(.*)\1$/, "$2") : undefined;
  };
  const orderRaw = cle("order");
  const order = orderRaw !== undefined ? Number(orderRaw) : 999;
  return {
    title: cle("title"),
    order: Number.isFinite(order) ? order : 999,
    hidden: cle("hidden") === "true",
    status: cle("status"),
    atelier: cle("atelier") === "true",
    body: texte.slice(m[0].length),
  };
}

const sha256 = (s) => createHash("sha256").update(s).digest("hex");

/** Empreinte du corps d'une page, sans le front matter. Les résumés pré-générés la gardent. */
export const empreinteCorps = (md) => sha256(parseFrontMatter(md).body);

/**
 * Calcule le slug d'un titre exactement comme `src/lib/rehype-heading-ids.mjs`.
 */
export const slugTitre = (slugger, titre) =>
  slugger.slug(titre.normalize("NFD").replace(/\p{M}/gu, ""));

/**
 * Extrait les parties textuelles d'une page Markdown avec leurs sections et ancres `#slug`.
 */
export function extraireParties(md, titreParDefaut) {
  const { title: titreFm, body } = parseFrontMatter(md);
  const titre = titreFm || titreParDefaut;
  const slugger = new Slugger();
  const parties = [];
  let sectionTitle = "";
  let sectionSlug = "";
  let courant = "";
  let liens = 0;

  const fermer = () => {
    if (courant) {
      parties.push({ texte: courant, sectionTitle, sectionSlug, liens });
      courant = "";
      liens = 0;
    }
  };

  const ajouter = (ligne, nouvelleLigne, lien = false) => {
    if (!ligne) return;
    courant = courant ? `${courant}${nouvelleLigne ? "\n" : " "}${ligne}` : ligne;
    if (lien) liens += longueur(ligne);
  };

  const lignes = body.split("\n");
  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i];
    const t = ligne.trim();
    const ouvre = ligne.match(/^(\s*)(`{3,}|~{3,})/);
    const atx = ligne.match(/^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/);

    if (!t) {
      fermer();
    } else if (ouvre) {
      fermer();
      const [, retrait, cloture] = ouvre;
      const langage = ligne.slice(ouvre[0].length).trim().split(/\s/)[0].toLowerCase();
      const code = [];
      for (i++; i < lignes.length; i++) {
        const f = lignes[i].trim();
        if (f.length >= cloture.length && f === cloture[0].repeat(f.length)) break;
        code.push(lignes[i].replace(new RegExp(`^ {0,${retrait.length}}`), ""));
      }
      if (!SKIP_FENCES.has(langage)) {
        const texteCode = code
          .join("\n")
          .replace(/^(?:[^\S\n]*\n)+/, "")
          .trimEnd();
        if (texteCode) {
          parties.push({ texte: texteCode, sectionTitle, sectionSlug, code: true, langage });
        }
      }
    } else if (atx) {
      fermer();
      const niveau = atx[1].length;
      // "## Titre {#ancre}" : ancre imposée, pour les pages dont les ancres ne viennent pas du titre
      const [, texteTitre, ancre] = atx[2].match(/^(.*?)(?:\s*\{#([\w-]+)\})?$/);
      const propre = nettoyerLigne(texteTitre);
      const slug = ancre ?? slugTitre(slugger, propre);
      if (niveau === 1 && !sectionTitle && propre === titre) {
        // Le H1 reprend le titre de la page : on ne crée pas de section redondante, mais le slugger
        // a bien consommé le H1 comme le fait rehype-heading-ids.
        sectionSlug = "";
        sectionTitle = "";
      } else {
        sectionTitle = propre;
        sectionSlug = slug;
        parties.push({ texte: propre, sectionTitle, sectionSlug, niveau });
      }
    } else if (/^ {0,3}([-*_])( *\1){2,} *$/.test(ligne)) {
      fermer();
    } else if (/^[\s|:-]+$/.test(t) && t.includes("|") && t.includes("-")) {
      continue;
    } else if (/^ {0,3}\[[^\]]+\]:\s*\S/.test(ligne)) {
      continue;
    } else if (t.startsWith("|")) {
      const cellules = t
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((c) => nettoyerLigne(c))
        .join(" | ");
      ajouter(cellules, true);
    } else {
      const puce = ligne.match(/^\s*(?:[-*+]|(\d+)[.)])\s+(.*)$/);
      const brut = puce ? puce[2] : ligne.replace(/^\s{0,3}(?:>\s?)+/, "");
      ajouter(nettoyerLigne(brut), Boolean(puce), estLigneDeLien(brut));
    }
  }
  fermer();

  return { titre, parties, bodyHash: empreinteCorps(md) };
}

/**
 * Assemble et découpe une page Markdown de Carnet en chunks prêts pour l'indexation SQLite
 * (FTS5 + plongements + vérification de citations).
 */
export function extractChunks(md, { sourceId, courseId, courseTitle, pageTitle, url }) {
  const { titre, parties, bodyHash } = extraireParties(md, pageTitle);
  const effectiveTitle = pageTitle || titre;

  // Assemblage avec offsets en points de code (comme `assembler()` de Thot).
  const blocs = [];
  let documentTexte = "";
  let curseur = 0;
  for (const p of parties) {
    const t = p.texte.trimEnd();
    if (!t) continue;
    if (documentTexte) {
      documentTexte += SEPARATEUR;
      curseur += SEPARATEUR.length;
    }
    const n = longueur(t);
    blocs.push({ ...p, texte: t, debut: curseur, fin: curseur + n });
    documentTexte += t;
    curseur += n;
  }

  // Découpage par section borné à MAX_CHUNK points de code (comme `decouper()` de Thot).
  const chunks = [];
  let courant = [];
  const fermer = () => {
    // Un titre suivi directement d'un sous-titre ne forme pas un passage à lui seul.
    if (courant.length === 1 && courant[0].niveau) courant = [];
    if (!courant.length) return;
    const premier = courant[0];
    const debut = premier.debut;
    const fin = courant.at(-1).fin;
    const texte = courant.map((b) => b.texte).join(SEPARATEUR);
    // Part du passage écrite en phrases : ni bloc de code, ni ligne de lien. Le quiz l'utilise.
    const total = courant.reduce((n, b) => n + b.fin - b.debut, 0);
    const horsProse = courant.reduce((n, b) => n + b.horsProse, 0);
    const prose = total ? Math.round((1 - horsProse / total) * 100) / 100 : 1;
    const sectionTitle = premier.sectionTitle;
    const sectionSlug = premier.sectionSlug;
    const chunkTitre = sectionTitle ? `${effectiveTitle} — ${sectionTitle}` : effectiveTitle;
    const rappel = `${courseTitle} · ${chunkTitre}\n${texte}`;
    chunks.push({
      id: `chk_${chunks.length}`,
      source_id: sourceId,
      course: courseId,
      course_title: courseTitle,
      page_title: effectiveTitle,
      section_title: sectionTitle,
      section_slug: sectionSlug,
      url,
      titre: chunkTitre,
      debut,
      fin,
      texte,
      rappel,
      prose,
      hash: sha256(`${sourceId}\n${sectionSlug}\n${texte}`),
    });
    courant = [];
  };

  for (const b of blocs) {
    if (
      courant.length &&
      (b.sectionSlug !== courant[0].sectionSlug || b.fin - courant[0].debut > MAX_CHUNK)
    ) {
      fermer();
    }
    const caracteres = Array.from(b.texte);
    for (let debut = 0; debut < caracteres.length;) {
      let fin = Math.min(debut + MAX_CHUNK, caracteres.length);
      if (fin < caracteres.length) {
        let espace = fin;
        while (espace > debut && !/\s/.test(caracteres[espace - 1])) espace--;
        if (espace > debut) fin = espace;
      }
      const n = fin - debut;
      courant.push({
        ...b,
        debut: b.debut + debut,
        fin: b.debut + fin,
        texte: caracteres.slice(debut, fin).join(""),
        horsProse: b.code ? n : b.liens ? (n * b.liens) / caracteres.length : 0,
      });
      debut = fin;
      if (debut < caracteres.length) fermer();
    }
  }
  fermer();

  return { titre: effectiveTitle, bodyHash, texte: documentTexte, chunks };
}
