// Génération ancrée et vérification déterministe des citations, adaptée de Thot (`src/core/reponse.ts`).
// Inclut aussi `resumerChapitre()` pour pré-générer des résumés de chapitre vérifiés mot pour mot.
import { PanneModele } from "./modeles.mjs";
import { chercher } from "./recherche.mjs";
import { extraitContexte, tranche, trouver } from "./texte.mjs";

export const MAX_AFFIRMATIONS = 8;
export const MAX_MOTS = 250;
export const MAX_BLOCS = 4;
const MAX_COLONNES = 4;
const MAX_TITRE = 60;
export const SEUIL_SOUTIEN = 0.5;
const DELAI_JUGE_MS = 4000;

export const SYSTEME_RAG = `Tu reponds a une personne qui apprend le developpement a partir d'extraits d'un corpus de cours
fourni par son enseignant, et de RIEN d'autre.

Regles, sans exception :
1. Chaque affirmation de ta reponse doit se trouver dans les extraits fournis.
   Tu n'ajoutes aucune connaissance personnelle, meme si tu es sur d'elle.
2. Si les extraits ne contiennent pas de quoi repondre, tu rends exactement {"refus": true}.
   Une reponse partielle vaut mieux qu'une invention, mais une invention ne vaut jamais
   mieux qu'un refus.
3. Tu rends uniquement un objet JSON, sans texte autour, de cette forme :
   {"affirmations": [{"texte": "...", "extrait": 2, "citation": "..."}]}
   - "texte" : une phrase de ta reponse, en francais, dans une langue simple et precise.
   - "extrait" : le numero de l'extrait qui justifie cette phrase.
   - "citation" : un passage de 5 a 40 mots recopie EXACTEMENT, mot pour mot, de cet
     extrait, et qui prouve la phrase. Un seul passage continu, sans points de
     suspension, sans guillemets ajoutes, sans corriger l'orthographe du cours.
4. Une affirmation porte un seul fait, pris dans un seul extrait, et ne dit rien de plus que
   sa citation : aucune cause, commande, nom ou precision venus d'un autre extrait ou de
   tes connaissances. Si la reponse a besoin de deux extraits, ecris deux affirmations.
5. Nomme le sujet de chaque affirmation comme l'extrait le nomme. Choisis une citation qui
   contient le fait affirme et, quand c'est possible, le nom de ce sujet.
6. Au plus ${MAX_AFFIRMATIONS} affirmations et ${MAX_MOTS} mots de reponse au total.
   Ecris seulement ce que la question demande. Chaque affirmation apporte un fait nouveau.
7. Si la question demande une procedure, une comparaison ou une enumeration, ajoute a cote de
   "affirmations" une cle "blocs" qui les range dans l'ordre de lecture :
   - "etapes" pour une procedure : {"type": "etapes", "titre": "...", "affirmations": [1, 2, 3]}
   - "liste" pour des elements sans ordre : {"type": "liste", "titre": "...", "affirmations": [1, 2]}
   - "paragraphe" pour une explication : {"type": "paragraphe", "affirmations": [1, 2]}
   - "tableau" pour comparer : {"type": "tableau", "colonnes": ["A", "B"], "lignes": [{"titre": "...", "affirmations": [4, 5]}]}
   Les nombres designent tes affirmations, 1 pour la premiere. Chaque affirmation sert une seule fois.
   Pour une question simple, n'ajoute pas de blocs.`;

const chaine = (x) => (typeof x === "string" ? x.trim() : "");

/** Extrait le premier objet JSON de la sortie brute du modèle. */
export function lireJson(sortie) {
  const debut = sortie.indexOf("{");
  const fin = sortie.lastIndexOf("}");
  if (debut < 0 || fin < debut) return null;
  try {
    return JSON.parse(sortie.slice(debut, fin + 1));
  } catch {
    return null;
  }
}

export const urlCitation = (chunk) =>
  chunk.section_slug ? `${chunk.url}#${encodeURIComponent(chunk.section_slug)}` : chunk.url;

/**
 * Contrôles déterministes : chaque citation doit apparaître mot pour mot, d'un seul tenant,
 * dans le chunk désigné. Enrichit chaque affirmation avec l'ancre exacte (`url`, `section_slug`,
 * `prefix`, `suffix`) pour le scroll-highlight dans Carnet.
 */
export function verifier(brute, retenus) {
  const erreurs = [];
  const parRang = [];
  if (!brute) return { erreurs: ["La sortie n'est pas un objet JSON."], affirmations: [], parRang };
  if (brute.refus) return { erreurs, affirmations: [], parRang, refus: true };

  const liste = Array.isArray(brute.affirmations)
    ? brute.affirmations.slice(0, MAX_AFFIRMATIONS)
    : [];
  if (!liste.length) erreurs.push("Aucune affirmation.");
  parRang.length = liste.length;

  liste.forEach((a, i) => {
    const c = retenus[Number(a?.extrait) - 1];
    const texte = chaine(a?.texte);
    const citation = chaine(a?.citation);
    if (!texte) return erreurs.push(`Affirmation ${i + 1} : texte vide.`);
    if (!c) return erreurs.push(`Affirmation ${i + 1} : l'extrait ${a?.extrait} n'existe pas.`);
    if (citation.split(/\s+/).length < 3) {
      return erreurs.push(`Affirmation ${i + 1} : citation trop courte.`);
    }
    const trouve = trouver(c.texte, citation);
    if (!trouve) {
      return erreurs.push(
        `Affirmation ${i + 1} : la citation n'apparaît pas mot pour mot dans l'extrait ${a?.extrait}.`,
      );
    }
    const ancre = extraitContexte(c.texte, trouve[0], trouve[1]);
    parRang[i] = {
      texte,
      citation: tranche(c.texte, trouve[0], trouve[1]).replace(/\s+/g, " "),
      source_id: c.source_id,
      chunk_id: c.id,
      course: c.course,
      page_title: c.page_title,
      section_title: c.section_title,
      section_slug: c.section_slug,
      url: urlCitation(c),
      titre: c.titre,
      prefix: ancre.prefix,
      suffix: ancre.suffix,
      debut: c.debut + trouve[0],
      fin: c.debut + trouve[1],
    };
  });

  return {
    erreurs,
    affirmations: parRang.filter((a) => a !== undefined),
    parRang,
    refus: false,
  };
}

/** Range les affirmations vérifiées dans les blocs demandés par le modèle. */
export function ranger(brutes, parRang) {
  const plat = { affirmations: parRang.filter((a) => a !== undefined) };
  if (!Array.isArray(brutes) || !brutes.length || brutes.length > MAX_BLOCS) return plat;

  const invalide = () => {
    throw new Error("structure invalide");
  };
  const titre = (x, requis = false) => {
    const t = chaine(x);
    return (requis && !t) || t.length > MAX_TITRE ? invalide() : t;
  };
  const liste = (x) => (Array.isArray(x) ? x : invalide());
  const affirmations = [];
  const vus = new Set();

  const placer = (x) => {
    const n = Number.isInteger(x) ? x : 0;
    if (n < 1 || n > parRang.length || vus.has(n)) invalide();
    vus.add(n);
    const a = parRang[n - 1];
    return a ? affirmations.push(a) - 1 : null;
  };

  try {
    const blocs = brutes.flatMap((b) => {
      const t = titre(b?.titre);
      const avecTitre = t ? { titre: t } : {};
      const type = b?.type;
      if (type === "tableau") {
        const colonnes = liste(b?.colonnes).map((c) => titre(c, true));
        if (!colonnes.length || colonnes.length > MAX_COLONNES) invalide();
        const lignes = liste(b?.lignes)
          .map((l) => {
            const cases = liste(l?.affirmations);
            if (cases.length > colonnes.length) invalide();
            return {
              titre: titre(l?.titre, true),
              affirmations: cases.map((x) => (x === null ? null : placer(x))),
            };
          })
          .filter((l) => l.affirmations.some((n) => n !== null));
        return lignes.length ? [{ type, ...avecTitre, colonnes, lignes }] : [];
      }
      if (type !== "paragraphe" && type !== "liste" && type !== "etapes") return invalide();
      const indices = liste(b?.affirmations)
        .map(placer)
        .filter((n) => n !== null);
      return indices.length ? [{ type, ...avecTitre, affirmations: indices }] : [];
    });

    const reste = plat.affirmations.filter((a) => !affirmations.includes(a));
    if (reste.length) {
      blocs.push({
        type: "paragraphe",
        affirmations: reste.map((a) => affirmations.push(a) - 1),
      });
    }
    return { affirmations, blocs };
  } catch {
    return plat;
  }
}

const formaterExtraits = (retenus) =>
  retenus.map((c, i) => `[${i + 1}] ${c.titre}\n${c.texte}`).join("\n\n");

/** Juge d'entailment adapté de Thot : vérifie que chaque passage prouve toute la phrase. */
export async function juger(modeles, affirmations, signal) {
  if (!modeles.jugeActif || !modeles.soutenir || !affirmations.length) {
    return { soutenues: affirmations, erreurs: [], jugeIndisponible: false };
  }
  signal?.throwIfAborted();
  const verdicts = await Promise.allSettled(
    affirmations.map((a) => {
      const controle = new AbortController();
      let minuteur;
      return Promise.race([
        modeles.soutenir(
          a.texte,
          a.citation,
          a.titre,
          AbortSignal.any([controle.signal, ...(signal ? [signal] : [])]),
        ),
        new Promise((_, non) => {
          minuteur = setTimeout(() => {
            const err = new Error("juge au-delà du délai");
            controle.abort(err);
            non(err);
          }, DELAI_JUGE_MS);
        }),
      ]).finally(() => clearTimeout(minuteur));
    }),
  );
  signal?.throwIfAborted();

  const soutenues = [];
  const erreurs = [];
  let jugeIndisponible = false;
  verdicts.forEach((v, i) => {
    const a = affirmations[i];
    if (v.status === "rejected") {
      jugeIndisponible = true;
      soutenues.push(a);
      return;
    }
    if (v.value.probabilite >= SEUIL_SOUTIEN) {
      soutenues.push(a);
      return;
    }
    erreurs.push(
      `L'affirmation « ${a.texte} » dit plus que sa citation. Reformule-la au plus près de la citation, sans rien ajouter, ou retire-la.`,
    );
  });
  return { soutenues, erreurs, jugeIndisponible };
}

/**
 * Pipeline RAG complet : reformulation (relance) → recherche hybride + reclassement →
 * génération JSON ancrée → vérification mot pour mot (+ juge d'entailment).
 */
export async function demander(
  db,
  modeles,
  question,
  filtre,
  { seuil = 0.5, etape = () => {}, questionPrecedente = "", signal } = {},
) {
  let gardees = { affirmations: [] };
  try {
    let requete = question;
    let panneReformulation;
    if (questionPrecedente && modeles.reformuler) {
      etape("Mise en contexte de la question…");
      try {
        const ref = (await modeles.reformuler(questionPrecedente, question, signal)).trim();
        if (ref && ref.length <= 1000) requete = ref;
      } catch (e) {
        panneReformulation = e.message;
      }
    }

    etape("Recherche dans les passages du cours…");
    const r = await chercher(db, modeles, requete, filtre, seuil, signal);

    if (panneReformulation && r.horsCorpus) {
      return { etat: "failed", code: "MODEL_UNAVAILABLE", message: panneReformulation };
    }
    if (r.horsCorpus) {
      return { etat: "out_of_corpus", raison: "seuil", score: r.score };
    }

    etape("Rédaction à partir des extraits retenus…");
    const messages = [
      { role: "system", content: SYSTEME_RAG },
      {
        role: "user",
        content: `Extraits du corpus :\n\n${formaterExtraits(r.retenus)}\n\n${
          questionPrecedente ? `Question précédente : ${questionPrecedente}\n` : ""
        }Question de l'apprenant : ${question}`,
      },
    ];

    for (let essai = 0; essai < 2; essai++) {
      const { texte } = await modeles.generer(messages, signal);
      etape("Vérification des citations…");
      const brute = lireJson(texte);
      const v = verifier(brute, r.retenus);
      if (v.refus) {
        if (gardees.affirmations.length) {
          return { etat: "answered", partielle: true, ...gardees };
        }
        const panne = r.panneReclasseur ?? panneReformulation;
        if (panne) return { etat: "failed", code: "MODEL_UNAVAILABLE", message: panne };
        return { etat: "out_of_corpus", raison: "refus_modele", score: r.score };
      }

      const j = await juger(modeles, v.affirmations, signal);
      const erreurs = [...v.erreurs, ...j.erreurs];
      const rangee = {
        ...ranger(
          brute?.blocs,
          v.parRang.map((a) => (a && j.soutenues.includes(a) ? a : undefined)),
        ),
        ...(j.jugeIndisponible && { juge_indisponible: true }),
      };

      if (rangee.affirmations.length > gardees.affirmations.length) gardees = rangee;
      if (!erreurs.length) return { etat: "answered", ...rangee };

      messages.push(
        { role: "assistant", content: texte },
        {
          role: "user",
          content:
            `Ta reponse ne passe pas la verification :\n- ${erreurs.join("\n- ")}\n` +
            "Rends le JSON complet corrige. Chaque citation doit etre recopiee mot pour mot de l'extrait indique.",
        },
      );
    }

    if (gardees.affirmations.length) {
      return { etat: "answered", partielle: true, ...gardees };
    }
    return {
      etat: "failed",
      code: "CITATION_UNVERIFIED",
      message:
        "La réponse proposée cite des passages introuvables dans le cours, ou qui ne prouvent pas ses phrases.",
    };
  } catch (e) {
    const code = e instanceof PanneModele ? e.code : "INTERNAL_ERROR";
    if (gardees.affirmations.length) {
      return { etat: "answered", partielle: true, ...gardees };
    }
    return { etat: "failed", code, message: e.message };
  }
}

const SYSTEME_RESUME = `Tu rediges le resume pedagogique d'un chapitre de cours de developpement a partir de ses extraits, et de RIEN d'autre.

Regles, sans exception :
1. Rends uniquement un objet JSON valide, sans texte autour :
   {
     "essential": "1 a 2 phrases claires qui expliquent le probleme resolu par le chapitre et l'idee centrale.",
     "affirmations": [
       {"texte": "Un point cle concret a retenir (notion, mecanisme ou commande).", "extrait": 1, "citation": "passage recopie mot pour mot de cet extrait"}
     ]
   }
2. Donne entre 3 et 5 points cles dans "affirmations", couvrant les grandes parties du chapitre dans l'ordre de lecture.
3. Chaque "citation" doit faire 5 a 35 mots et etre recopiee EXACTEMENT mot pour mot de l'extrait indique, sans points de suspension ni guillemets ajoutes.
4. Ecris en francais clair, concis et fidele au chapitre.`;

/**
 * Génère un résumé de chapitre vérifié mot pour mot (pré-calculé par `npm run summaries`).
 * Chaque point clé est ancré sur son `#section_slug` et son passage exact.
 */
export async function resumerChapitre(modeles, chunks, pageTitle, signal) {
  if (!chunks.length) return null;
  // Borne à 12 extraits bien répartis si un chapitre est très long.
  const selection =
    chunks.length <= 12
      ? chunks
      : Array.from({ length: 12 }, (_, i) => chunks[Math.floor((i * (chunks.length - 1)) / 11)]);

  const messages = [
    { role: "system", content: SYSTEME_RESUME },
    {
      role: "user",
      content: `Chapitre : ${pageTitle}\n\nExtraits du chapitre :\n\n${formaterExtraits(selection)}`,
    },
  ];

  let meilleur = null;
  for (let essai = 0; essai < 2; essai++) {
    const { texte } = await modeles.generer(messages, signal);
    const brute = lireJson(texte);
    const essential = chaine(brute?.essential);
    const v = verifier(brute, selection);
    const erreurs = [...(essential ? [] : ["Champ 'essential' manquant."]), ...v.erreurs];

    if (essential && v.affirmations.length) {
      const candidat = {
        essential,
        points: v.affirmations.slice(0, 5).map((a) => ({
          text: a.texte,
          sectionTitle: a.section_title,
          sectionSlug: a.section_slug,
          quote: a.citation,
          prefix: a.prefix,
          suffix: a.suffix,
        })),
      };
      if (!meilleur || candidat.points.length > meilleur.points.length) meilleur = candidat;
      if (!erreurs.length) return candidat;
    }

    messages.push(
      { role: "assistant", content: texte },
      {
        role: "user",
        content:
          `Le resume ne passe pas la verification :\n- ${erreurs.join("\n- ")}\n` +
          "Rends le JSON complet corrige avec des citations recopiees exactement mot pour mot.",
      },
    );
  }
  return meilleur;
}
