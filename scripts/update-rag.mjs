// Met à jour tout ce qui dépend du contenu des cours, dans l'ordre :
// plongements des passages, résumés de chapitres, puis l'index SQLite local.
// Usage : npm run rag                  (tout le carnet)
//         npm run rag -- --course=bdd  (un seul cours)
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const lancer = (script, options = args) =>
  execFileSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...options], {
    stdio: "inherit",
  });

lancer("update-embeddings.mjs");
lancer("update-summaries.mjs");
lancer("update-quizzes.mjs");
// L'index couvre toujours tout le carnet, quel que soit le filtre de cours.
lancer("build-corpus.mjs", []);
