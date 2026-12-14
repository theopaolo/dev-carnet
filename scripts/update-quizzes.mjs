// Pré-génère les quiz statiques par chapitre vérifiés mot pour mot dans `src/data/chapter-quizzes.json`.
// Incrémental par empreinte SHA-256 : seuls les chapitres nouveaux ou modifiés sont régénérés.
// Usage : npm run quizzes -- --course=bdd
//         npm run quizzes -- --chapter=bdd/04-index-vectoriels-echelle --force
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCoursePages } from "../src/lib/rag/corpus-files.mjs";
import { extractChunks } from "../src/lib/rag/markdown.mjs";
import { configFromEnv, openrouter } from "../src/lib/rag/modeles.mjs";
import { aMatierePourQuiz, genererQuizChapitre } from "../src/lib/rag/quiz.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const OUT_PATH = resolve(ROOT, "src/data/chapter-quizzes.json");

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
  const quizzes = existsSync(OUT_PATH) ? JSON.parse(readFileSync(OUT_PATH, "utf8")) : {};

  const toutes = loadCoursePages({ courseFilter: args.course });
  if (!args.course && !args.chapter) {
    const ids = new Set(toutes.map((p) => p.id));
    for (const id of Object.keys(quizzes)) if (!ids.has(id)) delete quizzes[id];
  }

  // Ne génère des quiz que sur les chapitres (pas les pages d'accueil ni les lexiques).
  const pages = toutes.filter((p) => {
    if (p.isIndex) return false;
    if (/(?:lexique|glossaire)$/.test(p.id)) return false;
    return !args.chapter || p.id === args.chapter;
  });
  if (args.chapter && !pages.length) {
    console.error(`Aucun chapitre « ${args.chapter} » (les accueils et lexiques n'ont pas de quiz).`);
    process.exit(1);
  }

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
    // Aide-mémoire ou annexe de liens : la page n'affiche pas de quiz, l'ancien ne sert plus.
    if (!aMatierePourQuiz(extracted.chunks)) delete quizzes[page.id];
    else if (!args.force && quizzes[page.id]?.hash === extracted.bodyHash) skipped++;
    else aFaire.push({ id: page.id, extracted });
  }
  console.log(`${aFaire.length} quiz à générer (${cfg.quiz}), ${skipped} inchangés.`);

  let updated = 0;
  let failed = 0;
  const travailleur = async () => {
    for (let item; (item = aFaire.shift());) {
      const { id, extracted } = item;
      try {
        const result = await genererQuizChapitre(modeles, extracted.chunks, extracted.titre);
        if (!result || !result.questions.length) {
          console.log(`${id} : échec (questions non vérifiées)`);
          failed++;
          continue;
        }
        quizzes[id] = {
          hash: extracted.bodyHash,
          questions: result.questions,
        };
        updated++;
        console.log(`${id} : OK (${result.questions.length} questions vérifiées)`);
      } catch (err) {
        console.log(`${id} : erreur, ${err.message}`);
        failed++;
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: 4 }, travailleur));
  } finally {
    mkdirSync(dirname(OUT_PATH), { recursive: true });
    const sorted = Object.fromEntries(
      Object.entries(quizzes).sort(([a], [b]) => a.localeCompare(b)),
    );
    writeFileSync(OUT_PATH, JSON.stringify(sorted, null, 2) + "\n");
    console.log(
      `Quiz : ${updated} générés, ${skipped} inchangés, ${failed} échecs (${Object.keys(sorted).length} disponibles).`,
    );
  }
}
