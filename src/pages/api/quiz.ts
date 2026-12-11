// API de quiz transversal en streaming SSE : recherche hybride (FTS5 + plongements) →
// reclassement → génération QCM ancrée → vérification mot pour mot. Stateless, sans compte.
import type { APIRoute } from "astro";
import { openCorpusDb } from "../../lib/rag/db.mjs";
import { configFromEnv, openrouter } from "../../lib/rag/modeles.mjs";
import {
  creerQuizTransversal,
  DEFAULT_QUIZ_COUNT,
  MAX_QUIZ_COUNT,
  MIN_QUIZ_COUNT,
} from "../../lib/rag/quiz.mjs";
import { clientIp, createRateLimiter } from "../../lib/rag/rate-limit.mjs";
import { filtrePerimetre } from "../../lib/rag/recherche.mjs";

export const prerender = false;

const limiter = createRateLimiter({
  perIpPerHour: Number(process.env.CARNET_QUIZ_RATE_LIMIT_HOUR ?? "15"),
  dailyCap: Number(process.env.CARNET_QUIZ_DAILY_CAP ?? "300"),
});

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

export const POST: APIRoute = async ({ request }) => {
  let body: {
    theme?: unknown;
    count?: unknown;
    scope?: unknown;
    courseId?: unknown;
    pageId?: unknown;
  };
  try {
    body = (await request.json()) ?? {};
  } catch {
    return json({ etat: "failed", code: "BAD_REQUEST", message: "Requête JSON invalide." }, 400);
  }

  const theme = typeof body.theme === "string" ? body.theme.trim() : "";
  if (theme.length < 3 || theme.length > 200) {
    return json(
      {
        etat: "failed",
        code: "BAD_REQUEST",
        message: "Le thème du quiz doit contenir entre 3 et 200 caractères.",
      },
      400,
    );
  }

  const rawCount = Number(body.count);
  const nbQuestions = Number.isFinite(rawCount)
    ? Math.max(MIN_QUIZ_COUNT, Math.min(MAX_QUIZ_COUNT, Math.round(rawCount)))
    : DEFAULT_QUIZ_COUNT;

  const cfg = configFromEnv(process.env);
  if (!cfg.cle) {
    return json(
      {
        etat: "failed",
        code: "NO_KEY",
        message:
          "Le générateur de quiz n'est pas configuré sur cette instance (clé OpenRouter absente).",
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
        const result = await creerQuizTransversal(db, modeles, theme, filtre, {
          seuil: cfg.seuil,
          nbQuestions,
          etape: (message: string) => send("step", { message }),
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
