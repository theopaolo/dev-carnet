import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { privateCourses } from "../src/lib/private-courses.mjs";

const dist = new URL("../dist/client/", import.meta.url);

for (const id of privateCourses) {
  for (const path of [`${id}/`, `ressources/${id}/`]) {
    assert(!existsSync(new URL(path, dist)), `Contenu privé publié : ${path}`);
  }
}
for (const path of readdirSync(dist, { recursive: true })) {
  if (!/\.(html|json|js|css|xml|txt|map)$/.test(path)) continue;
  const content = readFileSync(new URL(path, dist), "utf8");
  for (const id of privateCourses) {
    assert(!content.includes(`/${id}/`), `Lien privé dans ${path}`);
  }
}

// Vérifie aussi que `dist/corpus.sqlite3` ne contient aucun cours privé.
const corpusUrl = new URL("../dist/corpus.sqlite3", import.meta.url);
if (existsSync(corpusUrl)) {
  const db = new DatabaseSync(fileURLToPath(corpusUrl), { readOnly: true });
  for (const id of privateCourses) {
    const row = db.prepare("SELECT 1 FROM sources WHERE course = ? LIMIT 1").get(id);
    assert(!row, `Cours privé indexé dans corpus.sqlite3 : ${id}`);
  }
  db.close();
}

// Brouillons (status: draft) : pages construites en noindex, citées nulle part ailleurs
const cours = new URL("../src/cours/", import.meta.url);
const drafts = readdirSync(cours).filter((id) => {
  if (privateCourses.includes(id)) return false;
  const index = new URL(`${id}/index.md`, cours);
  return existsSync(index) && /^status: draft$/m.test(readFileSync(index, "utf8").split("---")[1]);
});
for (const id of drafts) {
  const html = readFileSync(new URL(`${id}/index.html`, dist), "utf8");
  assert(html.includes('<meta name="robots" content="noindex">'), `${id} : noindex manquant`);
  for (const path of readdirSync(dist, { recursive: true })) {
    if (path.startsWith(`${id}/`) || !/\.(html|json)$/.test(path)) continue;
    assert(!readFileSync(new URL(path, dist), "utf8").includes(`"/${id}/`), `${id} cité dans ${path}`);
  }
}
console.log(`Cours privés absents du build, ${drafts.length} brouillon(s) en noindex et non listé(s).`);
