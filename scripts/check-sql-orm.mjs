// Exécute chaque bloc ```sql du cours SQL et ORM sur le schéma et les données de l'Atelier.
// Le chapitre 01 crée les tables lui-même et part d'une base vide.
// Un bloc qui commence par "-- PostgreSQL" n'est pas exécuté par SQLite.
// Le bloc qui insère le membre 999 doit échouer sur la clé étrangère.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const course = "src/cours/sql-orm/";
const base = read("public/ressources/sql-orm/schema.sql") + read("public/ressources/sql-orm/seed.sql");

let count = 0;
for (const page of readdirSync(new URL(course, root)).filter((name) => name.endsWith(".md")).sort()) {
  const db = new DatabaseSync(":memory:");
  if (!page.startsWith("01-")) db.exec(base);
  for (const [, block] of read(course + page).matchAll(/^```sql\n(.*?)^```/gms)) {
    if (block.trimStart().startsWith("-- PostgreSQL")) continue;
    if (block.includes("VALUES (999, 1,")) {
      assert.throws(() => db.exec(block), /FOREIGN KEY/, `${page} : l'insertion invalide est passée`);
    } else {
      try {
        db.exec(block);
      } catch (error) {
        assert.fail(`${page} : ${error.message}\n${block}`);
      }
    }
    count++;
  }
  db.close();
}
assert.ok(count > 50, `seulement ${count} blocs SQL trouvés`);
console.log(`SQL et ORM : ${count} blocs SQL exécutés.`);
