import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue, type SQLOutputValue } from "node:sqlite";

const db = new DatabaseSync(":memory:");
try {
  db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  db.exec(readFileSync(new URL("./seed.sql", import.meta.url), "utf8"));

  const lectures: [string, SQLOutputValue[][]][] = [
    ["SELECT COUNT(*) FROM members", [[5]]],
    ["SELECT COUNT(*) FROM projects", [[5]]],
    ["SELECT COUNT(*) FROM contributions", [[10]]],
    ["SELECT COUNT(*) FROM tags", [[6]]],
    ["SELECT COUNT(*) FROM project_tags", [[9]]],
    ["PRAGMA foreign_keys", [[1]]],
    ["PRAGMA foreign_key_check", []],
    ["SELECT handle FROM members WHERE invited_by IS NULL ORDER BY handle", [["ines"], ["theo"]]],
    [
      `SELECT m.handle, COUNT(p.id) FROM members m
       LEFT JOIN projects p ON p.owner_id = m.id
       GROUP BY m.id, m.handle ORDER BY m.id`,
      [["theo", 2], ["ada", 1], ["bruno", 1], ["chloe", 1], ["ines", 0]],
    ],
    [
      `SELECT handle FROM members m WHERE NOT EXISTS
       (SELECT 1 FROM contributions c WHERE c.member_id = m.id) ORDER BY handle`,
      [["ines"]],
    ],
    [
      `SELECT p.id, COUNT(*) FROM projects p
       JOIN contributions c ON c.project_id = p.id
       JOIN project_tags pt ON pt.project_id = p.id WHERE p.id = 2 GROUP BY p.id`,
      [[2, 6]],
    ],
    [
      `SELECT id FROM projects
       WHERE created_at > '2026-02-05 16:00:00'
          OR (created_at = '2026-02-05 16:00:00' AND id > 2)
       ORDER BY created_at, id LIMIT 2`,
      [[3], [4]],
    ],
  ];
  for (const [sql, attendu] of lectures) {
    assert.deepEqual(db.prepare(sql).all().map(Object.values), attendu, sql);
  }

  const membre = db.prepare("SELECT id FROM members WHERE handle = ?");
  assert.equal(membre.get("ada")?.id, 2);
  assert.equal(membre.get("' OR 1 = 1 --"), undefined);
  const filtre = db.prepare("SELECT id FROM projects WHERE owner_id = :owner AND status = :status ORDER BY id");
  assert.deepEqual(filtre.all({ owner: 1, status: "active" }).map(Object.values), [[1]]);
  assert.deepEqual(filtre.all({ owner: 1 }), []);
  assert.throws(() => membre.get("ada", "theo"), /range/i);
  for (const ids of [[1, 2, 5], []]) {
    const lignes = ids.length === 0 ? [] : db.prepare(
      `SELECT id FROM projects WHERE id IN (${ids.map(() => "?").join(", ")}) ORDER BY id`,
    ).all(...ids);
    assert.deepEqual(lignes.map(Object.values), ids.map((id) => [id]));
    assert.deepEqual(db.prepare(
      "SELECT id FROM projects WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id",
    ).all(JSON.stringify(ids)).map(Object.values), ids.map((id) => [id]));
  }
  const conversion = db.prepare("SELECT typeof(?) AS type");
  const conversions: [SQLInputValue, string][] = [[12, "real"], [12n, "integer"], ["12", "text"], [null, "null"]];
  for (const [valeur, type] of conversions) {
    assert.equal(conversion.get({}, valeur)?.type, type);
  }
  assert.throws(() => db.exec("INSERT INTO contributions VALUES (1, 1, 'dev', '2026-07-01')"), /UNIQUE/);
  assert.throws(() => db.exec("INSERT INTO contributions VALUES (999, 1, 'dev', '2026-07-01')"), /FOREIGN KEY/);
  assert.throws(() => db.exec("UPDATE projects SET status = 'inconnu' WHERE id = 1"), /CHECK/);
  assert.throws(() => db.exec("DELETE FROM members WHERE id = 1"), /FOREIGN KEY/);

  db.exec("BEGIN; INSERT INTO tags VALUES (7, 'prototype'); ROLLBACK;");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM tags").get()?.n, 6);
  assert.equal(Number(db.prepare("INSERT INTO tags VALUES (6, 'sqlite') ON CONFLICT(id) DO NOTHING").run().changes), 0);

  db.exec("BEGIN; ALTER TABLE projects ADD COLUMN version INTEGER NOT NULL DEFAULT 0;");
  const modifier = db.prepare("UPDATE projects SET title = ?, version = version + 1 WHERE id = ? AND version = ?");
  assert.equal(Number(modifier.run("Carnet SQL", 1, 0).changes), 1);
  assert.equal(Number(modifier.run("Ancien formulaire", 1, 0).changes), 0);
  db.exec("ROLLBACK;");
  assert.equal(db.prepare("SELECT title FROM projects WHERE id = 1").get()?.title, "Carnet du dev");

  db.exec("ALTER TABLE projects ADD COLUMN description TEXT;");
  db.exec("UPDATE projects SET description = 'Cours partagés' WHERE id = 1;");
  assert.equal(db.prepare("SELECT description FROM projects WHERE id = 1").get()?.description, "Cours partagés");
  db.exec("ALTER TABLE projects DROP COLUMN description;");
  db.exec("ALTER TABLE projects ADD COLUMN description TEXT;");
  assert.equal(db.prepare("SELECT description FROM projects WHERE id = 1").get()?.description, null);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM projects").get()?.n, 5);

  const membres = db.prepare("SELECT id, handle FROM members ORDER BY id").all().map(({ id, handle }) => {
    assert(typeof id === "number" && typeof handle === "string");
    return { id, handle };
  });
  const parMembre = db.prepare("SELECT id FROM projects WHERE owner_id = ? ORDER BY id");
  const nPlusUn = membres.map((m) => ({ handle: m.handle, projets: parMembre.all(m.id).map(({ id }) => {
    assert(typeof id === "number");
    return id;
  }) }));
  const projets = db.prepare("SELECT id, owner_id FROM projects ORDER BY id").all();
  const parProprietaire = new Map<number, number[]>(membres.map((m) => [m.id, []]));
  for (const { id, owner_id } of projets) {
    assert(typeof id === "number" && typeof owner_id === "number");
    const ids = parProprietaire.get(owner_id);
    assert(ids);
    ids.push(id);
  }
  const prechargement = membres.map((m) => ({ handle: m.handle, projets: parProprietaire.get(m.id) }));
  assert.deepEqual(prechargement, nPlusUn);
  assert.deepEqual(prechargement[4], { handle: "ines", projets: [] });
  console.log("Atelier vérifié : données, lectures, contraintes, paramètres, listes, types, transaction, migration et préchargement.");
} finally {
  db.close();
}
