// Pré-génère les résumés de chapitres vérifiés mot pour mot dans `src/data/chapter-summaries.json`.
// Incrémental par empreinte SHA-256 : seuls les chapitres nouveaux ou modifiés sont régénérés.
// Usage : npm run summaries -- --course=bdd
//         npm run summaries -- --chapter=bdd/02-journal-wal --force
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCoursePages } from "../src/lib/rag/corpus-files.mjs";
import { extractChunks } from "../src/lib/rag/markdown.mjs";
import { configFromEnv, openrouter } from "../src/lib/rag/modeles.mjs";
import { resumerChapitre } from "../src/lib/rag/reponse.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT_PATH = resolve(ROOT, "src/data/chapter-summaries.json");

function parseArgs(argv) {
  const get = (flag) => argv.find((a) => a.startsWith(`${flag}=`))?.slice(flag.length + 1);
  return {
    course: get("--course"),
    chapter: get("--chapter"),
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

  const modeles = openrouter(cfg);
  const summaries = existsSync(OUT_PATH) ? JSON.parse(readFileSync(OUT_PATH, "utf8")) : {};

  const toutes = loadCoursePages({ courseFilter: args.course });
  // Sans filtre, les résumés de chapitres supprimés disparaissent du fichier.
  if (!args.course && !args.chapter) {
    const ids = new Set(toutes.map((p) => p.id));
    for (const id of Object.keys(summaries)) if (!ids.has(id)) delete summaries[id];
  }

  // Ne résume que les chapitres (pas les pages d'accueil `index.md` ni les lexiques).
  const pages = toutes.filter((p) => {
    if (args.chapter) return p.id === args.chapter;
    if (p.isIndex) return false;
    if (/(?:lexique|glossaire)$/.test(p.id)) return false;
    return true;
  });

  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const page of pages) {
    const extracted = extractChunks(page.md, {
      sourceId: page.id,
      courseId: page.course,
      courseTitle: page.courseTitle,
      pageTitle: page.title,
      url: page.url,
    });

    const prev = summaries[page.id];
    if (!args.force && prev && prev.hash === extracted.bodyHash) {
      skipped++;
      continue;
    }

    process.stdout.write(`Résumé : ${page.id}… `);
    try {
      const result = await resumerChapitre(modeles, extracted.chunks, extracted.titre);
      if (!result) {
        console.log("échec (citations non vérifiées)");
        failed++;
        continue;
      }
      summaries[page.id] = {
        hash: extracted.bodyHash,
        essential: result.essential,
        points: result.points,
      };
      updated++;
      console.log(`OK (${result.points.length} points vérifiés)`);
    } catch (err) {
      console.log(`erreur : ${err.message}`);
      failed++;
    }
  }

  mkdirSync(dirname(OUT_PATH), { recursive: true });
  const sorted = Object.fromEntries(
    Object.entries(summaries).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(OUT_PATH, JSON.stringify(sorted, null, 2) + "\n");
  console.log(
    `Résumés : ${updated} générés, ${skipped} inchangés, ${failed} échecs (${Object.keys(sorted).length} disponibles).`,
  );
}
