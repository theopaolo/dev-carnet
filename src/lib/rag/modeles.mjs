// Client OpenRouter adapté de Thot (`src/core/modeles.ts`).
// ZDR + data_collection: deny par défaut ; aucune donnée d'apprenant stockée.
import { setTimeout as attendre } from "node:timers/promises";
import { normaliserL2 } from "./plongements.mjs";

/** Une panne de fournisseur. Elle ne doit jamais se lire comme un refus hors corpus. */
export class PanneModele extends Error {
  constructor(message, code = "MODEL_UNAVAILABLE") {
    super(message);
    this.code = code;
  }
}

export function configFromEnv(env = process.env) {
  const val = (k, def) => (env[k] ?? "").trim() || def;
  // Un seuil illisible (NaN) désactiverait l'abstention hors corpus sans rien dire.
  const seuil = Number(val("CARNET_SEUIL_ABSTENTION", "0.5"));
  if (!Number.isFinite(seuil)) throw new Error("CARNET_SEUIL_ABSTENTION doit être un nombre.");
  return {
    cle: (env.OPENROUTER_API_KEY ?? "").trim() || undefined,
    url: val("CARNET_OPENROUTER_URL", "https://openrouter.ai/api/v1"),
    reclasseur: val("CARNET_RERANK_MODEL", "cohere/rerank-4-pro"),
    generation: val("CARNET_RAG_MODEL", "deepseek/deepseek-v4.1-flash-1017"),
    // Même modèle que la génération : il a un hébergeur sans rétention (ZDR), condition de chaque appel.
    quiz: val("CARNET_QUIZ_MODEL", val("CARNET_RAG_MODEL", "deepseek/deepseek-v4.1-flash-1017")),
    soutien: val("CARNET_JUDGE_MODEL", "deepseek/deepseek-v4.1-flash-1017"),
    plongement: (env.CARNET_EMBED_MODEL ?? "cohere/embed-v4").trim(),
    effort: val("CARNET_RAG_EFFORT", "none"),
    effortQuiz: val("CARNET_QUIZ_EFFORT", "none"),
    effortSoutien: val("CARNET_JUDGE_EFFORT", "none"),
    seuil,
    jugeActif: val("CARNET_JUDGE_ENABLED", "1") !== "0",
  };
}

const CONSIGNE_SOUTIEN = `Tu controles une reponse faite a un apprenant. On te donne une phrase
de la reponse, le titre de l'extrait du cours et le passage cite pour la prouver.

Le titre peut donner le sujet de la phrase : la personne, la notion ou l'objet dont
parle l'extrait. Tout le reste doit venir du passage.

Reponds "oui" si le titre et le passage suffisent a etablir tout ce que dit la phrase.
Reponds "non" si la phrase ajoute, generalise, inverse ou attribue a quelqu'un d'autre
ce que dit le passage.

Reponds par un seul mot : oui ou non.`;

export function probabiliteOui(tops) {
  const masse = (mot) =>
    tops
      .filter((t) => t.token.trim().toLowerCase() === mot)
      .reduce((s, t) => s + Math.exp(t.logprob), 0);
  const oui = masse("oui");
  const non = masse("non");
  return oui + non ? oui / (oui + non) : undefined;
}

export function lireVerdict(choix) {
  const contenu = choix?.message?.content;
  const ecrit = (
    Array.isArray(contenu)
      ? contenu
          .filter((p) => p.type === "text")
          .map((p) => p.text ?? "")
          .join("")
      : String(contenu ?? "")
  )
    .split("</think>")
    .at(-1)
    .trim()
    .toLowerCase();
  const jetons = choix?.logprobs?.content ?? [];
  let i = jetons.findLastIndex((j) => j.token.includes("</think>")) + 1;
  while (i < jetons.length && !jetons[i].token.trim()) i++;
  const tops = jetons[i]?.top_logprobs;
  return (
    (tops && probabiliteOui(tops)) ??
    (/^[^\p{L}\p{N}]*(oui)(?![\p{L}\p{N}_])/u.test(ecrit)
      ? 1
      : /^[^\p{L}\p{N}]*(non)(?![\p{L}\p{N}_])/u.test(ecrit)
        ? 0
        : undefined)
  );
}

function corpsChat(modele, messages, maxTokens, raisonnement = "none", temperature = 0) {
  const corps = {
    model: modele,
    messages,
    temperature,
    max_tokens: maxTokens,
    provider: { sort: "throughput", zdr: true, data_collection: "deny" },
  };
  if (raisonnement === false) corps.reasoning = { enabled: false };
  else if (typeof raisonnement === "string") corps.reasoning = { effort: raisonnement };
  return corps;
}

function lireVecteurs(json, attendu) {
  const liste = json?.data;
  if (!Array.isArray(liste) || liste.length !== attendu) {
    throw new PanneModele("Plongements du fournisseur invalides.", "MODEL_INVALID_RESPONSE");
  }
  return liste
    .slice()
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map((item) => {
      if (!Array.isArray(item?.embedding) || !item.embedding.length) {
        throw new PanneModele("Plongement du fournisseur invalide.", "MODEL_INVALID_RESPONSE");
      }
      return normaliserL2(item.embedding);
    });
}

export function openrouter(config) {
  async function post(chemin, corps, signal) {
    signal?.throwIfAborted();
    if (!config.cle) {
      throw new PanneModele("OPENROUTER_API_KEY absente : aucun modèle n'est joignable.", "NO_KEY");
    }
    let derniere = "";
    for (const attente of [0, 1500]) {
      signal?.throwIfAborted();
      if (attente) await attendre(attente, undefined, { signal });
      let reponse;
      try {
        reponse = await fetch((config.url ?? "https://openrouter.ai/api/v1") + chemin, {
          method: "POST",
          headers: {
            authorization: `Bearer ${config.cle}`,
            "content-type": "application/json",
            "X-OpenRouter-Cache": "false",
          },
          body: JSON.stringify(corps),
          signal: AbortSignal.any([AbortSignal.timeout(90_000), ...(signal ? [signal] : [])]),
        });
      } catch (e) {
        signal?.throwIfAborted();
        derniere = `OpenRouter injoignable : ${e.message}`;
        continue;
      }
      if (!reponse.ok) {
        derniere = `OpenRouter ${reponse.status} : ${(await reponse.text()).slice(0, 300)}`;
        if (reponse.status === 429 || reponse.status >= 500) continue;
        throw new PanneModele(derniere);
      }
      const json = await reponse.json().catch(() => {
        signal?.throwIfAborted();
        throw new PanneModele("Réponse JSON du fournisseur invalide.", "MODEL_INVALID_RESPONSE");
      });
      if (!json || typeof json !== "object" || Array.isArray(json)) {
        throw new PanneModele("Réponse du fournisseur invalide.", "MODEL_INVALID_RESPONSE");
      }
      if (json.error) {
        derniere = `OpenRouter : ${JSON.stringify(json.error).slice(0, 300)}`;
        continue;
      }
      signal?.throwIfAborted();
      return json;
    }
    throw new PanneModele(derniere);
  }

  async function chat(modele, messages, maxTokens, raisonnement = "none", signal, temperature = 0) {
    const json = await post(
      "/chat/completions",
      corpsChat(modele, messages, maxTokens, raisonnement, temperature),
      signal,
    );
    const choix = json.choices?.[0];
    return {
      texte: choix?.message?.content ?? "",
      coupe: choix?.finish_reason === "length",
    };
  }

  return {
    modelePlongement: config.plongement || undefined,
    jugeActif: config.jugeActif !== false,

    async reclasser(question, documents, signal) {
      if (!documents.length) return [];
      const json = await post(
        "/rerank",
        {
          model: config.reclasseur,
          query: question,
          documents: documents.map((d) => d.slice(0, 8000)),
          provider: { zdr: true, data_collection: "deny" },
        },
        signal,
      );
      const resultats = json.results;
      if (
        !Array.isArray(resultats) ||
        !resultats.length ||
        resultats.some(
          (r) =>
            !r ||
            !Number.isInteger(r.index) ||
            r.index < 0 ||
            r.index >= documents.length ||
            !Number.isFinite(r.relevance_score),
        ) ||
        new Set(resultats.map((r) => r.index)).size !== resultats.length
      ) {
        throw new PanneModele("Résultat du reclasseur invalide.", "MODEL_INVALID_RESPONSE");
      }
      return resultats
        .map((r) => ({ index: r.index, score: r.relevance_score }))
        .sort((a, b) => b.score - a.score);
    },

    async generer(messages, signal) {
      for (const budget of [2400, 6000]) {
        const { texte, coupe } = await chat(
          config.generation,
          messages,
          budget,
          config.effort ?? "none",
          signal,
        );
        if (texte.trim() && (!coupe || budget === 6000)) {
          return { texte, modele: config.generation };
        }
      }
      throw new PanneModele("Le générateur a rendu une sortie vide.", "MODEL_EMPTY_RESPONSE");
    },

    async genererQuiz(messages, signal) {
      const modele = config.quiz;
      for (const budget of [3000, 6000]) {
        const { texte, coupe } = await chat(
          modele,
          messages,
          budget,
          config.effortQuiz ?? "none",
          signal,
          0.2,
        );
        if (texte.trim() && (!coupe || budget === 6000)) {
          return { texte, modele };
        }
      }
      throw new PanneModele(
        "Le générateur de quiz a rendu une sortie vide.",
        "MODEL_EMPTY_RESPONSE",
      );
    },

    async reformuler(questionPrecedente, question, signal) {
      const { texte } = await chat(
        config.generation,
        [
          {
            role: "system",
            content:
              "Reformule la deuxième question pour qu'elle se comprenne seule, en ajoutant seulement le contexte nécessaire de la première. Si elle est déjà autonome, recopie-la. Une seule question, sans commentaire ni réponse.",
          },
          {
            role: "user",
            content: `Question précédente : ${questionPrecedente}\nNouvelle question : ${question}`,
          },
        ],
        600,
        "none",
        signal,
      );
      if (!texte.trim()) throw new PanneModele("Reformulation vide.", "MODEL_EMPTY_RESPONSE");
      return texte.trim();
    },

    async soutenir(texte, citation, titre, signal) {
      signal?.throwIfAborted();
      const json = await post(
        "/chat/completions",
        {
          model: config.soutien,
          messages: [
            { role: "system", content: CONSIGNE_SOUTIEN },
            {
              role: "user",
              content: `Titre : ${titre}\nPassage : « ${citation} »\nPhrase : « ${texte} »`,
            },
          ],
          temperature: 0,
          max_tokens: 300,
          reasoning: { effort: config.effortSoutien ?? "none" },
          logprobs: true,
          top_logprobs: 10,
          provider: {
            require_parameters: true,
            zdr: true,
            data_collection: "deny",
          },
        },
        signal,
      );
      const probabilite = lireVerdict(json.choices?.[0]);
      if (probabilite === undefined) {
        throw new PanneModele("Verdict du juge illisible.", "MODEL_EMPTY_RESPONSE");
      }
      return { probabilite, modele: config.soutien };
    },

    ...(config.plongement
      ? {
          async plongerDocuments(textes, signal) {
            if (!textes.length) return [];
            const embedBatch = async (items) => {
              const json = await post(
                "/embeddings",
                {
                  model: config.plongement,
                  input: items.map((t) => t.slice(0, 6000)),
                  input_type: "search_document",
                  provider: { zdr: true, data_collection: "deny" },
                },
                signal,
              );
              return lireVecteurs(json, items.length);
            };
            try {
              return await embedBatch(textes);
            } catch (e) {
              // Certains hébergeurs ZDR (ex. Vertex pour Gemini) refusent les lots > 1 : repli un par un.
              if (textes.length > 1 && e instanceof PanneModele && e.message.includes("404")) {
                const out = [];
                for (const t of textes) out.push((await embedBatch([t]))[0]);
                return out;
              }
              throw e;
            }
          },
          async plongerTexte(texte, signal) {
            const json = await post(
              "/embeddings",
              {
                model: config.plongement,
                input: texte.slice(0, 2000),
                input_type: "search_query",
                provider: { zdr: true, data_collection: "deny" },
              },
              signal,
            );
            return { vecteur: lireVecteurs(json, 1)[0], modele: config.plongement };
          },
        }
      : {}),
  };
}
