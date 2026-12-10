// API de recherche hybride (FTS5 Snowball + vecteurs SQLite + reclasseur Cohere Rerank).
import type { APIRoute } from "astro";
import { openCorpusDb } from "../../lib/rag/db.mjs";
import { configFromEnv, openrouter } from "../../lib/rag/modeles.mjs";
import { clientIp, createRateLimiter } from "../../lib/rag/rate-limit.mjs";
import { chercher, filtrePerimetre } from "../../lib/rag/recherche.mjs";
import { urlCitation } from "../../lib/rag/reponse.mjs";
import { mots, sansAccents } from "../../lib/rag/texte.mjs";

export const prerender = false;

const limiter = createRateLimiter({
  perIpPerHour: Number(process.env.CARNET_SEARCH_RATE_LIMIT_HOUR ?? "60"),
  dailyCap: Number(process.env.CARNET_SEARCH_DAILY_CAP ?? "2000"),
});

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

function buildSnippet(texte: string, query: string) {
  const clean = texte.replace(/\s+/g, " ").trim();
  const norm = sansAccents(clean.toLowerCase());
  const terms = mots(query);
  let pos = -1;
  for (const t of terms) {
    const idx = norm.indexOf(t);
    if (idx >= 0 && (pos < 0 || idx < pos)) pos = idx;
  }
  const start = pos > 40 ? Math.max(0, clean.lastIndexOf(" ", pos - 40) + 1) : 0;
  const end = Math.min(clean.length, start + 210);
  const excerpt = clean.slice(start, end).trim();
  return `${start > 0 ? "… " : ""}${excerpt}${end < clean.length ? " …" : ""}`;
}

export const POST: APIRoute = async ({ request }) => {
  let body: { query?: unknown; scope?: unknown; courseId?: unknown; pageId?: unknown };
  try {
    body = (await request.json()) ?? {};
  } catch {
    return json({ error: "Requête JSON invalide." }, 400);
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (query.length < 2 || query.length > 300) {
    return json({ error: "La recherche doit contenir entre 2 et 300 caractères." }, 400);
  }

  const db = openCorpusDb();
  if (!db) {
    return json({ error: "Index de recherche indisponible." }, 503);
  }

  const cfg = configFromEnv(process.env);
  const usesApi = Boolean(cfg.cle);
  if (usesApi) {
    const rate = limiter.check(clientIp(request));
    if (!rate.allowed) {
      return json({ error: rate.message, rateLimited: true }, 429, {
        "Retry-After": String(rate.retryAfterSec),
      });
    }
  }

  const modeles = usesApi ? openrouter(cfg) : undefined;
  const filtre = filtrePerimetre(body);

  try {
    const res = await chercher(db, modeles, query, filtre, cfg.seuil, request.signal);
    const ranked = res.panneReclasseur
      ? res.candidats
      : res.candidats.filter((c) => (c.score ?? 0) >= Math.max(cfg.seuil * 0.4, res.score * 0.25));

    const results = ranked.slice(0, 10).map((c) => ({
      url: urlCitation(c),
      sourceId: c.source_id,
      pageTitle: c.page_title,
      courseTitle: c.course_title,
      sectionTitle: c.section_title,
      sectionSlug: c.section_slug,
      snippet: buildSnippet(c.texte, query),
      score:
        typeof c.score === "number" && !res.panneReclasseur ? Number(c.score.toFixed(3)) : null,
    }));

    const mode = res.panneReclasseur
      ? "fts"
      : res.candidats.some((c) => c.rang_vecteur != null)
        ? "hybrid"
        : "reranked";

    return json({
      results,
      mode,
      horsCorpus: res.horsCorpus,
      score: res.score,
    });
  } catch (err) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    return json({ error: (err as Error).message || "Erreur de recherche." }, 500);
  }
};
