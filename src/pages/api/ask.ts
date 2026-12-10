// API RAG en streaming SSE : recherche hybride → reclassement → génération ancrée →
// vérification mot pour mot (+ juge d'entailment). Stateless, sans compte ni journalisation.
import type { APIRoute } from "astro";
import { openCorpusDb } from "../../lib/rag/db.mjs";
import { configFromEnv, openrouter } from "../../lib/rag/modeles.mjs";
import { clientIp, createRateLimiter } from "../../lib/rag/rate-limit.mjs";
import { filtrePerimetre } from "../../lib/rag/recherche.mjs";
import { demander } from "../../lib/rag/reponse.mjs";

export const prerender = false;

const limiter = createRateLimiter({
  perIpPerHour: Number(process.env.CARNET_RATE_LIMIT_HOUR ?? "20"),
  dailyCap: Number(process.env.CARNET_DAILY_CAP ?? "500"),
});

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

export const POST: APIRoute = async ({ request }) => {
  let body: {
    question?: unknown;
    previousQuestion?: unknown;
    scope?: unknown;
    courseId?: unknown;
    pageId?: unknown;
  };
  try {
    body = (await request.json()) ?? {};
  } catch {
    return json({ etat: "failed", code: "BAD_REQUEST", message: "Requête JSON invalide." }, 400);
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (question.length < 3 || question.length > 400) {
    return json(
      {
        etat: "failed",
        code: "BAD_REQUEST",
        message: "La question doit contenir entre 3 et 400 caractères.",
      },
      400,
    );
  }

  const previousQuestion =
    typeof body.previousQuestion === "string" ? body.previousQuestion.trim().slice(0, 400) : "";

  const cfg = configFromEnv(process.env);
  if (!cfg.cle) {
    return json(
      {
        etat: "failed",
        code: "NO_KEY",
        message:
          "L'assistant de cours n'est pas configuré sur cette instance (clé OpenRouter absente).",
      },
      503,
    );
  }

  const db = openCorpusDb();
  if (!db) {
    return json(
      { etat: "failed", code: "NO_CORPUS", message: "L'index du cours n'est pas disponible." },
      503,
    );
  }

  const rate = limiter.check(clientIp(request));
  if (!rate.allowed) {
    return json(
      {
        etat: "rate_limited",
        code: rate.reason,
        message: rate.message,
        retryAfterSec: rate.retryAfterSec,
      },
      429,
      { "Retry-After": String(rate.retryAfterSec) },
    );
  }

  const filtre = filtrePerimetre(body);
  const modeles = openrouter(cfg);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, payload: unknown) => {
        if (request.signal.aborted) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`),
          );
        } catch {
          /* flux déjà fermé */
        }
      };

      try {
        const result = await demander(db, modeles, question, filtre, {
          seuil: cfg.seuil,
          etape: (message: string) => send("step", { message }),
          questionPrecedente: previousQuestion,
          signal: request.signal,
        });
        send("result", result);
      } catch (err) {
        if (!request.signal.aborted) {
          send("result", {
            etat: "failed",
            code: "INTERNAL_ERROR",
            message: (err as Error).message || "Erreur inattendue.",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* déjà fermé */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
};
