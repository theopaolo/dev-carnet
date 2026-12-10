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

  const aFaire = [];
  let skipped = 0;
  for (const page of pages) {
    const extracted = extractChunks(page.md, {
      sourceId: page.id,
      courseId: page.course,
      courseTitle: page.courseTitle,
      pageTitle: page.title,
      url: page.url,
    });
    if (!args.force && summaries[page.id]?.hash === extracted.bodyHash) skipped++;
    else aFaire.push({ id: page.id, extracted });
  }
  console.log(`${aFaire.length} résumés à générer, ${skipped} inchangés.`);

  let updated = 0;
  let failed = 0;
  // Quatre chapitres à la fois : assez pour aller vite sans buter sur les limites d'OpenRouter.
  const travailleur = async () => {
    for (let item; (item = aFaire.shift());) {
      const { id, extracted } = item;
      try {
        const result = await resumerChapitre(modeles, extracted.chunks, extracted.titre);
        if (!result) {
          console.log(`${id} : échec (citations non vérifiées)`);
          failed++;
          continue;
        }
        summaries[id] = {
          hash: extracted.bodyHash,
          essential: result.essential,
          points: result.points,
        };
        updated++;
        console.log(`${id} : OK (${result.points.length} points vérifiés)`);
      } catch (err) {
        console.log(`${id} : erreur, ${err.message}`);
        failed++;
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: 4 }, travailleur));
  } finally {
    // Une interruption garde les résumés déjà payés.
    mkdirSync(dirname(OUT_PATH), { recursive: true });
    const sorted = Object.fromEntries(
      Object.entries(summaries).sort(([a], [b]) => a.localeCompare(b)),
    );
    writeFileSync(OUT_PATH, JSON.stringify(sorted, null, 2) + "\n");
    console.log(
      `Résumés : ${updated} générés, ${skipped} inchangés, ${failed} échecs (${Object.keys(sorted).length} disponibles).`,
    );
  }
}
