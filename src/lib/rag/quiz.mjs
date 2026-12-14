// Génération de quiz QCM ancrés sur le cours et vérifiés mot pour mot :
// - `genererQuizChapitre()` : pré-génération statique par chapitre (`npm run quizzes`)
// - `creerQuizTransversal()` : quiz à la demande sur un thème via recherche hybride RAG (`/api/quiz`)
import { PanneModele } from "./modeles.mjs";
import { chercher } from "./recherche.mjs";
import { juger, lireJson, urlCitation } from "./reponse.mjs";
import { extraitContexte, longueur, tranche, trouver } from "./texte.mjs";

export const DEFAULT_QUIZ_COUNT = 5;
export const MIN_QUIZ_COUNT = 3;
export const MAX_QUIZ_COUNT = 6;

const chaine = (x) => (typeof x === "string" ? x.trim() : "");
// Les extraits numérotés de la consigne restent invisibles pour l'apprenant.
const MENTION_EXTRAIT = /\bextraits?\b/i;
const normaliserCle = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Un passage fait surtout de code ou de liens donne des questions de syntaxe (« quelle ligne
 * importe realpath ? ») ou de navigation (« quel lien mène à X ? »). Trop court, il ne porte pas
 * de notion. La recherche du panneau « Question » garde ces passages : le code y est souvent la réponse.
 */
export const passageQuizzable = (c) => (c.prose ?? 1) >= 0.5 && longueur(c.texte) >= 150;

/** Un chapitre sans deux passages de prose (aide-mémoire, annexes de liens) n'a pas de quiz. */
export const aMatierePourQuiz = (chunks) => chunks.filter(passageQuizzable).length >= 2;

const MESSAGE_PANNE =
  "Le générateur de quiz est momentanément indisponible. Réessayez dans un instant.";

function melanger(liste) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

function formaterExtraitsQuiz(chunks) {
  return chunks
    .map((c, i) => `[Extrait ${i + 1} — ${c.titre || c.page_title || ""}]\n${c.texte}`)
    .join("\n\n---\n\n");
}

function consigneQuiz(nbQuestions, transversal = false) {
  const cadre = transversal
    ? "Tu crees un quiz transversal de revision a partir d'extraits issus de plusieurs chapitres d'un carnet de cours de developpement, et de RIEN d'autre."
    : "Tu crees un quiz de revision sur un chapitre de cours de developpement a partir de ses extraits, et de RIEN d'autre.";

  return `${cadre}

Regles, sans exception :
1. Rends uniquement un objet JSON valide, sans texte ni balise autour, de cette forme :
   {
     "questions": [
       {
         "question": "Question claire et precise en francais qui teste la comprehension d'un mecanisme ou d'un compromis.",
         "choices": ["Proposition A", "Proposition B", "Proposition C", "Proposition D"],
         "answer": 1,
         "explanation": "1 a 2 phrases courtes qui expliquent pourquoi cette reponse est exacte, sans mentionner les extraits.",
         "extrait": 2,
         "citation": "passage de 5 a 35 mots recopie EXACTEMENT mot pour mot de cet extrait"
       }
     ]
   }
2. Si les extraits ne permettent pas de poser de questions pertinentes, rends exactement {"refus": true}.
3. Cree exactement ${nbQuestions} questions qui couvrent des extraits differents (ne repete pas le meme sujet deux fois).
4. Chaque question comporte exactement 4 propositions distinctes et plausibles dans "choices", une seule etant correcte. Varie l'indice "answer" (0, 1, 2 ou 3) d'une question a l'autre.
5. Chaque "citation" doit faire 5 a 35 mots et etre recopiee EXACTEMENT mot pour mot, d'un seul tenant, de l'extrait indique, sans points de suspension ni guillemets ajoutes, et prouver la bonne reponse.
6. Ne pose jamais de question qui depend d'une connaissance absente des extraits, ni de question triviale.
   Pas de question de syntaxe : nom exact d'une fonction, d'une option, d'un import, d'une commande ou contenu d'une ligne de code. Pas de question sur un lien, une ressource a lire ou l'organisation du cours. Teste pourquoi et quand on fait quelque chose, pas comment cela s'ecrit.
7. Le lecteur ne voit pas les extraits : le mot "extrait" et leurs numeros n'apparaissent jamais dans "question", "choices" ni "explanation". Enonce directement la notion ("Pourquoi un LLM est-il sans etat ?", pas "Selon l'extrait 2, ...").`;
}

/**
 * Contrôles déterministes d'un quiz généré :
 * - 4 choix distincts non vides, indice `answer` dans 0..3
 * - citation vérifiée mot pour mot dans l'extrait désigné
 * - enrichissement avec l'ancre exacte (`sectionSlug`, `url`, `prefix`, `suffix`)
 * - propositions mélangées : les modèles ne placent presque jamais la bonne réponse en D
 *
 * `chunks[i]` est l'extrait qui prouve `questions[i]`. Ce contrôle établit que la citation existe,
 * pas que la réponse désignée est la bonne : c'est le rôle du juge dans `genererQuizChapitre()`.
 */
export function verifierQuiz(brute, extraits, { maxQuestions = MAX_QUIZ_COUNT } = {}) {
  const erreurs = [];
  const questions = [];
  const chunks = [];
  if (!brute || typeof brute !== "object") {
    return { erreurs: ["La sortie n'est pas un objet JSON."], questions, chunks, refus: false };
  }
  if (brute.refus) return { erreurs, questions, chunks, refus: true };

  const liste = Array.isArray(brute.questions) ? brute.questions.slice(0, maxQuestions) : [];
  if (!liste.length) {
    return {
      erreurs: ["Aucune question dans le champ 'questions'."],
      questions,
      chunks,
      refus: false,
    };
  }

  const vues = new Set();

  liste.forEach((item, i) => {
    const num = i + 1;
    const question = chaine(item?.question);
    const explanation = chaine(item?.explanation);
    const citation = chaine(item?.citation);
    const chunk = extraits[Number(item?.extrait) - 1];
    const choices = Array.isArray(item?.choices) ? item.choices.map(chaine).filter(Boolean) : [];
    const answer = Number(item?.answer);

    if (!question) return erreurs.push(`Question ${num} : énoncé vide.`);
    const cleQuestion = normaliserCle(question);
    if (vues.has(cleQuestion)) return erreurs.push(`Question ${num} : question en double.`);
    if (choices.length !== 4) {
      return erreurs.push(`Question ${num} : il faut exactement 4 propositions distinctes.`);
    }
    if (new Set(choices.map(normaliserCle)).size !== 4) {
      return erreurs.push(`Question ${num} : deux propositions sont identiques.`);
    }
    if (!Number.isInteger(answer) || answer < 0 || answer > 3) {
      return erreurs.push(`Question ${num} : 'answer' doit être un entier entre 0 et 3.`);
    }
    if (!explanation) return erreurs.push(`Question ${num} : explication vide.`);
    if (MENTION_EXTRAIT.test([question, explanation, ...choices].join(" "))) {
      return erreurs.push(
        `Question ${num} : le lecteur ne voit pas les extraits, ne les cite pas.`,
      );
    }
    if (!chunk) return erreurs.push(`Question ${num} : l'extrait ${item?.extrait} n'existe pas.`);
    // La consigne demande 5 à 35 mots : la borne haute garde une marge, les modèles comptent mal.
    const nbMots = citation.split(/\s+/).length;
    if (nbMots < 5) return erreurs.push(`Question ${num} : citation trop courte.`);
    if (nbMots > 45) return erreurs.push(`Question ${num} : citation trop longue.`);
    const trouve = trouver(chunk.texte, citation);
    if (!trouve) {
      return erreurs.push(
        `Question ${num} : la citation n'apparaît pas mot pour mot dans l'extrait ${item?.extrait}.`,
      );
    }

    const ancre = extraitContexte(chunk.texte, trouve[0], trouve[1]);
    const ordre = melanger([0, 1, 2, 3]);
    vues.add(cleQuestion);
    chunks.push(chunk);
    questions.push({
      question,
      choices: ordre.map((k) => choices[k]),
      answer: ordre.indexOf(answer),
      explanation,
      sourceId: chunk.source_id || "",
      pageTitle: chunk.page_title || "",
      sectionTitle: chunk.section_title || "",
      sectionSlug: chunk.section_slug || "",
      url: chunk.url ? urlCitation(chunk) : "",
      quote: tranche(chunk.texte, trouve[0], trouve[1]).replace(/\s+/g, " "),
      prefix: ancre.prefix,
      suffix: ancre.suffix,
    });
  });

  return { erreurs, questions, chunks, refus: false };
}

/** Ajoute au fil de la conversation la demande de correction pour le prochain essai. */
function relancer(messages, texte, erreurs) {
  messages.push(
    { role: "assistant", content: texte },
    {
      role: "user",
      content:
        `Le quiz ne passe pas la verification :\n- ${erreurs.join("\n- ")}\n` +
        "Rends le JSON complet corrige avec 4 propositions distinctes par question et des citations recopiees exactement mot pour mot.",
    },
  );
}

const manque = (n, cible) =>
  `Il faut ${cible} questions valides, ${n} seulement passent la verification.`;

/**
 * Écarte les questions dont l'extrait n'établit pas la réponse désignée (juge d'entailment de
 * `/api/ask`). Réservé à la pré-génération : un appel au juge par question coûterait trop de
 * latence au quiz à la demande. Un juge en panne laisse passer la question.
 */
async function jugerReponses(modeles, v, signal) {
  const j = await juger(
    modeles,
    v.questions.map((q, i) => ({
      texte: `À la question « ${q.question} », la bonne réponse est : ${q.choices[q.answer]}`,
      citation: v.chunks[i].texte,
      titre: v.chunks[i].titre || v.chunks[i].page_title || "",
      q,
    })),
    signal,
  );
  const gardees = new Set(j.soutenues.map((a) => a.q));
  return {
    questions: v.questions.filter((q) => gardees.has(q)),
    erreurs: v.questions
      .filter((q) => !gardees.has(q))
      .map((q) => `Question « ${q.question} » : l'extrait n'etablit pas la reponse designee.`),
  };
}

function choisirExtraitsChapitre(chunks) {
  // Privilégie les sections de cours (écarte la section Exercice si d'autres sections existent).
  const quizzables = chunks.filter(passageQuizzable);
  const utiles = quizzables.filter((c) => c.section_slug !== "exercice");
  const base = utiles.length >= 2 ? utiles : quizzables;
  if (base.length <= 12) return base;
  return Array.from({ length: 12 }, (_, i) => base[Math.floor((i * (base.length - 1)) / 11)]);
}

/**
 * Sélectionne jusqu'à `limite` extraits pertinents en diversifiant les chapitres et sections,
 * afin qu'un quiz transversal croise réellement plusieurs pages du carnet.
 */
export function diversifierExtraits(
  candidats,
  { seuil = 0.5, panneReclasseur = false, limite = 8 } = {},
) {
  const plancher = Math.max(0.25, seuil * 0.6);
  const eligibles = panneReclasseur
    ? candidats.slice(0, limite * 2)
    : candidats.filter((c, i) => i < 5 || (c.score ?? 0) >= plancher);

  const selection = [];
  const cles = new Set();
  const sourcesVues = new Set();

  // Passe 1 : un meilleur passage par chapitre distinct pour couvrir tout le carnet.
  for (const c of eligibles) {
    if (selection.length >= limite) break;
    const cle = `${c.source_id}/${c.id}`;
    if (cles.has(cle) || sourcesVues.has(c.source_id)) continue;
    sourcesVues.add(c.source_id);
    cles.add(cle);
    selection.push(c);
  }

  // Passe 2 : complète avec les meilleurs passages restants (en évitant les doublons de section).
  const sectionsVues = new Set(selection.map((c) => `${c.source_id}#${c.section_slug}`));
  for (const c of eligibles) {
    if (selection.length >= limite) break;
    const cle = `${c.source_id}/${c.id}`;
    const sec = `${c.source_id}#${c.section_slug}`;
    if (cles.has(cle) || sectionsVues.has(sec)) continue;
    sectionsVues.add(sec);
    cles.add(cle);
    selection.push(c);
  }

  // Passe 3 : dernier recours si le thème porte sur un seul chapitre court.
  for (const c of eligibles) {
    if (selection.length >= limite) break;
    const cle = `${c.source_id}/${c.id}`;
    if (cles.has(cle)) continue;
    cles.add(cle);
    selection.push(c);
  }

  return selection;
}

/**
 * Génère un quiz statique pour un chapitre (`npm run quizzes`) : citations vérifiées mot pour
 * mot, puis réponses contrôlées par le juge.
 */
export async function genererQuizChapitre(
  modeles,
  chunks,
  pageTitle,
  { nbQuestions = DEFAULT_QUIZ_COUNT, signal } = {},
) {
  if (!aMatierePourQuiz(chunks)) return null;
  const selection = choisirExtraitsChapitre(chunks);
  const cible = Math.max(
    MIN_QUIZ_COUNT,
    Math.min(nbQuestions, Math.max(MIN_QUIZ_COUNT, selection.length)),
  );

  const messages = [
    { role: "system", content: consigneQuiz(cible, false) },
    {
      role: "user",
      content: `Chapitre : ${pageTitle}\n\nExtraits du chapitre :\n\n${formaterExtraitsQuiz(selection)}`,
    },
  ];

  let meilleur = null;
  for (let essai = 0; essai < 2; essai++) {
    const { texte } = await modeles.genererQuiz(messages, signal);
    const v = verifierQuiz(lireJson(texte), selection, { maxQuestions: cible });
    if (v.refus) break;
    const j = await jugerReponses(modeles, v, signal);
    const erreurs = [...v.erreurs, ...j.erreurs];
    if (j.questions.length < cible) erreurs.push(manque(j.questions.length, cible));

    if (j.questions.length) {
      const compact = j.questions.map((q) => ({
        question: q.question,
        choices: q.choices,
        answer: q.answer,
        explanation: q.explanation,
        sectionTitle: q.sectionTitle,
        sectionSlug: q.sectionSlug,
        quote: q.quote,
        prefix: q.prefix,
        suffix: q.suffix,
      }));
      if (!meilleur || compact.length > meilleur.questions.length) {
        meilleur = { questions: compact };
      }
      if (!erreurs.length) return meilleur;
    }

    relancer(messages, texte, erreurs);
  }
  return meilleur;
}

/**
 * Génère un quiz transversal à la demande sur un thème à partir de `corpus.sqlite3`
 * (recherche hybride FTS5 + plongements vectoriels + reclassement, puis vérification mot pour mot).
 */
export async function creerQuizTransversal(
  db,
  modeles,
  theme,
  filtre,
  { seuil = 0.5, nbQuestions = DEFAULT_QUIZ_COUNT, etape = () => {}, signal } = {},
) {
  const cible = Math.max(
    MIN_QUIZ_COUNT,
    Math.min(MAX_QUIZ_COUNT, Number(nbQuestions) || DEFAULT_QUIZ_COUNT),
  );
  let meilleur = [];
  const pret = (questions) => ({
    etat: "ready",
    theme,
    questions,
    demandees: cible,
    partielle: questions.length < cible,
  });

  try {
    etape("Recherche des passages pertinents dans le carnet…");
    const r = await chercher(db, modeles, theme, filtre, seuil, signal);

    if (r.horsCorpus) {
      return { etat: "out_of_corpus", raison: "seuil", score: r.score };
    }

    const selection = diversifierExtraits(r.candidats.filter(passageQuizzable), {
      seuil,
      panneReclasseur: Boolean(r.panneReclasseur),
      limite: 8,
    });
    if (!selection.length) {
      return { etat: "out_of_corpus", raison: "seuil", score: r.score };
    }

    etape("Rédaction des questions du quiz…");
    const messages = [
      { role: "system", content: consigneQuiz(cible, true) },
      {
        role: "user",
        content: `Thème demandé : ${theme}\n\nExtraits du corpus :\n\n${formaterExtraitsQuiz(selection)}`,
      },
    ];

    for (let essai = 0; essai < 2; essai++) {
      const { texte } = await modeles.genererQuiz(messages, signal);
      etape("Vérification des citations dans le cours…");
      const v = verifierQuiz(lireJson(texte), selection, { maxQuestions: cible });

      if (v.refus) {
        if (meilleur.length) return pret(meilleur);
        if (r.panneReclasseur) {
          return { etat: "failed", code: "MODEL_UNAVAILABLE", message: MESSAGE_PANNE };
        }
        return { etat: "out_of_corpus", raison: "refus_modele", score: r.score };
      }

      if (v.questions.length > meilleur.length) meilleur = v.questions;
      if (v.questions.length < cible) v.erreurs.push(manque(v.questions.length, cible));
      if (!v.erreurs.length) return pret(v.questions);

      relancer(messages, texte, v.erreurs);
    }

    if (meilleur.length) return pret(meilleur);
    return {
      etat: "failed",
      code: "CITATION_UNVERIFIED",
      message: "Les questions générées n'ont pas pu être vérifiées dans les passages du cours.",
    };
  } catch (e) {
    if (meilleur.length) return pret(meilleur);
    // La cause (réponse brute du fournisseur) reste dans le journal du serveur, pas chez l'apprenant.
    if (!signal?.aborted) console.error(`Quiz : ${e.message}`);
    return {
      etat: "failed",
      code: e instanceof PanneModele ? e.code : "INTERNAL_ERROR",
      message: MESSAGE_PANNE,
    };
  }
}
