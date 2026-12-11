// Calcule et met en cache les plongements vectoriels des chunks dans `src/data/embeddings-cache.json`.
// Incrémental par empreinte SHA-256 : seuls les passages nouveaux ou modifiés sont envoyés à OpenRouter.
// Usage : npm run embeddings -- --course=bdd
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCoursePages } from "../src/lib/rag/corpus-files.mjs";
import { extractChunks } from "../src/lib/rag/markdown.mjs";
import { configFromEnv, openrouter } from "../src/lib/rag/modeles.mjs";
import { encoderBase64 } from "../src/lib/rag/plongements.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CACHE_PATH = resolve(ROOT, "src/data/embeddings-cache.json");
const BATCH_SIZE = 16;

function parseArgs(argv) {
  const get = (flag) => argv.find((a) => a.startsWith(`${flag}=`))?.slice(flag.length + 1);
  return {
    course: get("--course"),
    force: argv.includes("--force"),
  };
}

if (import.meta.main) {
  const args = parseArgs(process.argv.slice(2));
  const cfg = configFromEnv(process.env);
  if (!cfg.cle) {
    console.error("OPENROUTER_API_KEY absente. Renseignez-la dans .env avant de lancer ce script.");
    process.exit(1);
  }
  if (!cfg.plongement) {
    console.error("CARNET_EMBED_MODEL est vide : aucun modèle de plongement configuré.");
    process.exit(1);
  }

  const modeles = openrouter(cfg);
  const existing = existsSync(CACHE_PATH)
    ? JSON.parse(readFileSync(CACHE_PATH, "utf8"))
    : { model: cfg.plongement, dimensions: 0, vectors: {} };

  const reset = args.force || (existing.model && existing.model !== cfg.plongement);
  const vectors = reset ? {} : { ...existing.vectors };
  let dimensions = reset ? 0 : Number(existing.dimensions || 0);

  const pages = loadCoursePages({ courseFilter: args.course, annexes: true });
  const pending = [];
  const seen = new Set();

  for (const page of pages) {
    const { chunks } = extractChunks(page.md, {
      sourceId: page.id,
      courseId: page.course,
      courseTitle: page.courseTitle,
      pageTitle: page.title,
      url: page.url,
    });
    for (const chunk of chunks) {
      if (seen.has(chunk.hash)) continue;
      seen.add(chunk.hash);
      if (!vectors[chunk.hash]) pending.push(chunk);
    }
  }

  console.log(
    `${pages.length} pages analysées (${seen.size} passages uniques), ${pending.length} à vectoriser avec ${cfg.plongement}.`,
  );

  // Sans filtre de cours, les passages disparus quittent le cache.
  if (!args.course) {
    for (const hash of Object.keys(vectors)) if (!seen.has(hash)) delete vectors[hash];
  }

  let computed = 0;
  try {
    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const batch = pending.slice(i, i + BATCH_SIZE);
      const res = await modeles.plongerDocuments(batch.map((c) => c.rappel));
      for (let j = 0; j < batch.length; j++) {
        dimensions ||= res[j].length;
        vectors[batch[j].hash] = encoderBase64(res[j]);
        computed++;
      }
      console.log(`  ${Math.min(i + BATCH_SIZE, pending.length)}/${pending.length}…`);
    }
  } finally {
    // Une panne au milieu garde les plongements déjà payés.
    mkdirSync(dirname(CACHE_PATH), { recursive: true });
    const sorted = Object.fromEntries(
      Object.entries(vectors).sort(([a], [b]) => a.localeCompare(b)),
    );
    writeFileSync(
      CACHE_PATH,
      JSON.stringify({ model: cfg.plongement, dimensions, vectors: sorted }, null, 2) + "\n",
    );
    console.log(
      `${computed} nouveaux plongements enregistrés (${Object.keys(sorted).length} en cache) → ${CACHE_PATH}`,
    );
  }
}
