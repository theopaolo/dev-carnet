---
title: "Écrire et protéger les données"
order: 3
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# Écrire et protéger les données

Dans l'Atelier, enregistrer une contribution ne se résume pas à exécuter une requête `INSERT`. Il faut d'abord vérifier ce que la personne a saisi, transmettre ces valeurs sans risque au moteur, puis s'assurer que la base respecte toutes ses contraintes. Le code de l'application, le pilote et le SQL se partagent ce travail, et chacun protège contre une famille d'erreurs différente.

## Insérer, modifier et supprimer

L'acronyme **CRUD** regroupe les quatre opérations de base sur des données : créer, lire, modifier et supprimer. En SQL, elles correspondent le plus souvent à `INSERT`, `SELECT`, `UPDATE` et `DELETE`.

L'exemple suivant crée une étiquette, change son libellé puis la supprime. On annule toute la transaction à la fin pour laisser le jeu d'essai intact.

```sql
BEGIN;
INSERT INTO tags (id, label) VALUES (7, 'brouillon');
SELECT id, label FROM tags WHERE id = 7;
UPDATE tags SET label = 'prototype' WHERE id = 7;
SELECT id, label FROM tags WHERE id = 7;
DELETE FROM tags WHERE id = 7;
ROLLBACK;
```

Les deux `SELECT` renvoient d'abord `brouillon`, puis `prototype`. Grâce au `ROLLBACK` final, les six étiquettes de départ restent en place, alors qu'une vraie écriture se terminerait par `COMMIT` pour valider les changements.

Attention à la clause `WHERE` : si tu l'oublies dans un `UPDATE` ou un `DELETE`, la requête modifie ou efface toutes les lignes de la table. Avant une intervention manuelle, tu peux exécuter un `SELECT` avec le même filtre pour vérifier quelles lignes seront touchées. Cette précaution reste toutefois ponctuelle, car un autre programme peut modifier ces lignes entre ta lecture et ton écriture.

## Faire respecter les contraintes

Dans `contributions`, le couple `(member_id, project_id)` est unique. Ines (le membre 5) peut donc rejoindre une première fois le projet 1, mais la base refusera une seconde insertion du même couple, même si le rôle change.

Avec SQLite, les clés étrangères ne sont pas actives par défaut : il faut les activer sur **chaque connexion**, avant d'ouvrir une transaction. Certaines bibliothèques le font déjà pour toi, mais mieux vaut toujours vérifier leur configuration.

```sql
PRAGMA foreign_keys = ON;
PRAGMA foreign_keys;
PRAGMA foreign_key_check;
```

La deuxième commande doit renvoyer `1` pour confirmer que le contrôle est actif, tandis que la troisième ne renvoie aucune ligne si toutes les références existantes sont valides. Garde en tête qu'activer ce réglage n'efface pas d'anciennes données déjà incohérentes (voir la [documentation SQLite des clés étrangères](https://www.sqlite.org/foreignkeys.html) pour le détail).

Comme ces contraintes vivent dans le schéma, elles s'appliquent aussi bien à l'application qu'à un script d'import ou à une requête exécutée sans ORM. Elles protègent donc les règles communes à tous les accès. En revanche, notre schéma ne vérifie pas qu'un propriétaire contribue lui-même à son projet : si cette règle devient nécessaire, il faudra décider comment l'application et la base la font respecter.

## Séparer SQL et valeurs avec les paramètres

Une **requête paramétrée** envoie la structure SQL d'un côté et les valeurs de l'autre. Le pilote (la bibliothèque qui communique avec le SGBD) fournit une API pour préparer la requête, puis lui associer ces valeurs en toute sécurité.

Si tu construis plutôt la requête par concaténation, comme `"SELECT * FROM members WHERE handle = '" + saisie + "'"`, le texte saisi par un utilisateur peut modifier la structure même du SQL. C'est ce qu'on appelle une **injection SQL**. Tenter d'échapper quelques caractères à la main reste fragile et difficile à maintenir, alors que les paramètres du pilote règlent le problème à la racine.

Le programme TypeScript ci-dessous fonctionne de façon autonome : place-le dans `exemple.ts`, à côté de `schema.sql` et `seed.sql`, puis lance `node exemple.ts` avec Node.js 26.

```ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(":memory:");
try {
    db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
    db.exec(readFileSync(new URL("./seed.sql", import.meta.url), "utf8"));
    const requete = db.prepare("SELECT id, handle FROM members WHERE handle = ?");
    const membre = requete.get("ada");
    assert(membre);
    assert.equal(membre.id, 2);
    assert.equal(requete.get("' OR 1 = 1 --"), undefined);
    console.log(membre.handle);
} finally {
    db.close();
}
```

Le terminal affiche `ada`. Lors de la seconde recherche, toute la chaîne `' OR 1 = 1 --` est traitée comme un simple pseudonyme, si bien qu'aucun membre n'est trouvé et que ni les apostrophes ni le commentaire ne sont interprétés comme du SQL.

Ce cours conserve `DatabaseSync` par cohérence avec la fiche SQL, même si Node.js 26 introduit le nom `Database` et garde `DatabaseSync` comme alias déprécié. Cette API est synchrone, donc elle bloque le thread JavaScript pendant que la requête s'exécute. Tu trouveras la liste des valeurs acceptées dans la documentation des [paramètres de node:sqlite](https://nodejs.org/api/sqlite.html#binding-parameters).

Note aussi que Node.js exécute ce fichier TypeScript directement en retirant les annotations de type, sans les vérifier. Comme l'explique la [documentation du support TypeScript de Node.js](https://nodejs.org/api/typescript.html), cette vérification revient au compilateur TypeScript ou à l'éditeur, et il faut toujours des assertions ou des tests pour contrôler le résultat à l'exécution.

Enfin, un paramètre représente uniquement une **valeur**, jamais un nom de table, une colonne ou un mot-clé. Si tu veux proposer un tri dynamique, ton code doit choisir la colonne dans une liste autorisée plutôt que de recopier un fragment fourni par l'utilisateur. La même vigilance s'impose quand on utilise les méthodes de SQL brut d'un query builder ou d'un ORM.

## Préparer une instruction et observer ses paramètres

La méthode `prepare()` prépare l'instruction une seule fois, puis `run()`, `get()` et `all()` l'exécutent autant de fois que nécessaire avec des valeurs différentes, ce qui est pratique pour un import. Placé dans le bloc `try` du programme précédent, cet exemple ajoute deux étiquettes avant d'annuler l'opération.

```ts
const ajouterEtiquette = db.prepare("INSERT INTO tags (label) VALUES (?)");
db.exec("BEGIN");
try {
    ajouterEtiquette.run("accessibilite");
    ajouterEtiquette.run("musique");
    assert.equal(ajouterEtiquette.sourceSQL, "INSERT INTO tags (label) VALUES (?)");
    assert(ajouterEtiquette.expandedSQL.includes("'musique'"));
} finally {
    db.exec("ROLLBACK");
}
```

La propriété `sourceSQL` conserve la requête avec son `?`, tandis que `expandedSQL` reconstitue la dernière exécution pour faciliter le débogage. Cet affichage ne veut pas dire que le code a concaténé la valeur avant l'envoi. En revanche, comme il peut exposer des données personnelles ou des secrets, évite de le journaliser sans filtre.

## Nommer plusieurs paramètres

Les paramètres positionnels (`?`) se remplissent dans l'ordre des arguments, si bien qu'une simple inversion peut renvoyer un résultat vide sans lever d'erreur. Les paramètres nommés évitent ce piège en associant chaque valeur à un nom explicite.

```ts
const filtrer = db.prepare(`
    SELECT id, title FROM projects
    WHERE owner_id = :owner AND status = :status ORDER BY id
`);
assert.deepEqual(filtrer.all({ owner: 1, status: "active" }).map((p) => p.id), [1]);
assert.deepEqual(filtrer.all({ owner: 1 }), []);
```

Dans la seconde exécution, le statut n'est pas fourni : avec `node:sqlite`, un paramètre manquant prend la valeur `NULL`, et la condition `status = NULL` ne renvoie aucune ligne. À l'inverse, passer un argument positionnel en trop déclenche une erreur. Le pilote ne devine donc pas quels champs du formulaire sont obligatoires, et c'est à ton application de les vérifier.

La syntaxe varie selon la bibliothèque : `node:sqlite` accepte notamment `?` et `:nom`, tandis que `pg` pour PostgreSQL utilise `$1`, `$2`. Avec SQLite, tu peux aussi réutiliser un même nom de paramètre plusieurs fois dans une requête sans avoir à répéter la valeur dans l'objet passé en argument.

## Passer une liste à `IN`

Un `?` ne reçoit qu'une seule valeur et ne déplie pas un tableau dans `IN (?)`. Pour filtrer sur une liste, on génère autant de `?` que d'éléments, puis on passe les valeurs séparément. Le texte injecté dans la requête se limite ainsi à des `?` et des virgules.

```ts
const ids: number[] = [1, 2, 5];
const lignes = ids.length === 0 ? [] : db.prepare(`
    SELECT id, title FROM projects
    WHERE id IN (${ids.map(() => "?").join(", ")}) ORDER BY id
`).all(...ids);
assert.deepEqual(lignes.map((p) => p.id), [1, 2, 5]);
```

Quand la liste d'identifiants est vide, le code renvoie directement un tableau vide sans interroger la base, ce qui évite un problème de portabilité : SQLite accepte `IN ()`, mais PostgreSQL le rejette. Avec SQLite, une autre approche consiste à ne garder qu'un seul paramètre et à déplier un tableau JSON en lignes.

```ts
const viaJson = db.prepare(`
    SELECT id, title FROM projects
    WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id
`).all(JSON.stringify(ids));
assert.deepEqual(viaJson, lignes);
```

La fonction SQLite `json_each` transforme chaque élément du tableau JSON en ligne exploitable par `IN`. Sous PostgreSQL avec `pg`, on obtient le même résultat en passant directement un tableau à `WHERE id = ANY($1)`. Chaque moteur a donc sa propre syntaxe sur ce point.

Rappelle-toi enfin qu'un paramètre ne peut pas définir la colonne de tri : écrire `ORDER BY ?` avec `"title"` trie sur une chaîne constante, et non sur la colonne `title`. Si le tri vient d'un paramètre d'URL, c'est ton code qui doit choisir le nom de la colonne dans une liste fermée.

```ts
const choix: string = "created_at";
const colonne = choix === "created_at" ? "created_at" : "title";
const projetsTries = db.prepare(`SELECT id, title FROM projects ORDER BY ${colonne}, id`).all();
assert.equal(projetsTries.length, 5);
```

## Valider la saisie et traiter les erreurs

La validation contrôle le sens des données avant même d'appeler la base, par exemple pour exiger un rôle non vide et une date bien formée. Ensuite, les paramètres empêchent la saisie de devenir du SQL, et les contraintes du schéma vérifient les règles côté base.

Le chapitre [Types et validation](/sql-orm/03-types-et-validation/) approfondit ces trois niveaux avec les conversions du pilote, une table `STRICT` et un schéma Zod. Il montre notamment pourquoi déclarer une colonne `INTEGER` dans une table SQLite ordinaire ne suffit pas à filtrer toutes les entrées.

Aucun de ces contrôles ne remplace les autres. Une requête paramétrée n'empêche pas de recevoir un identifiant de projet inexistant, un objet TypeScript bien typé peut contenir un rôle vide, et une vérification d'e-mail disponible peut être contredite si une autre inscription arrive une milliseconde plus tard.

Ton code doit donc aussi gérer les erreurs renvoyées par la base : il transforme un conflit d'unicité en message clair pour l'utilisateur et garde les détails techniques dans les journaux. Enfin, n'oublie pas les droits d'accès dans l'application, car connaître l'identifiant d'un projet ne donne pas la permission de le modifier.

## Grouper les écritures avec une transaction

Une **transaction** regroupe plusieurs opérations qui doivent réussir ensemble ou échouer ensemble. Quand on crée un projet et sa première contribution, on veut enregistrer les deux lignes ou n'en garder aucune, jamais laisser un projet orphelin.

Tu peux placer le fragment suivant dans le `try` du programme précédent, après le chargement de `schema.sql` et `seed.sql`. La transaction est volontairement annulée à la fin pour préserver le jeu de données initial.

```ts
db.exec("BEGIN");
try {
    db.prepare(`
        INSERT INTO projects (id, owner_id, title, status, created_at)
        VALUES (?, ?, ?, ?, ?)
    `).run(6, 5, "Carnet SQL", "draft", "2026-07-01 10:00:00");
    db.prepare(`
        INSERT INTO contributions (member_id, project_id, role, since)
        VALUES (?, ?, ?, ?)
    `).run(5, 6, "auteur", "2026-07-01");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM projects").get()?.n, 6);
    db.exec("ROLLBACK");
} catch (erreur) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw erreur;
}
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM projects").get()?.n, 5);
```

Dans une vraie application, on termine le `try` par `COMMIT` pour valider les deux insertions. Si la seconde échoue, le bloc `catch` annule la première avec `ROLLBACK` avant de relancer l'erreur. Cette gestion explicite est indispensable, car dans SQLite une erreur sur une instruction n'annule pas automatiquement toute la transaction.

Une transaction peut aussi inclure un **point de sauvegarde** grâce à `SAVEPOINT`. On utilise ensuite `ROLLBACK TO` pour revenir à cet état, puis `RELEASE` pour retirer le point de sauvegarde, ce qui permet d'annuler une partie du travail sans ouvrir de transaction imbriquée.

```sql
BEGIN;
INSERT INTO tags (id, label) VALUES (7, 'prototype');
SAVEPOINT essai;
UPDATE tags SET label = 'temporaire' WHERE id = 7;
ROLLBACK TO essai;
RELEASE essai;
SELECT label FROM tags WHERE id = 7;
ROLLBACK;
```

Ici, le `SELECT` renvoie bien `prototype` avant que le dernier `ROLLBACK` n'annule toute la transaction.

Parfois, un doublon est normal et tu veux simplement l'ignorer sans masquer d'autres erreurs. Pour cela, cible précisément la contrainte avec `ON CONFLICT`.

```sql
INSERT INTO project_tags (project_id, tag_id) VALUES (1, 1)
ON CONFLICT(project_id, tag_id) DO NOTHING;
SELECT changes() AS lignes_ajoutees;
```

Comme le couple `(1, 1)` existe déjà, `changes()` renvoie zéro, mais une référence invalide ou toute autre erreur continuerait de remonter. Si le besoin consiste plutôt à mettre à jour la ligne existante, on utilise `ON CONFLICT ... DO UPDATE` (un _upsert_), mais uniquement quand le remplacement est vraiment voulu.

## Lire les garanties ACID

L'acronyme **ACID** résume les quatre propriétés d'une transaction, dont la portée exacte dépend du moteur et de sa configuration :

- L'**atomicité** garantit que toutes les écritures de la transaction sont validées ensemble ou entièrement annulées.
- La **cohérence** assure que toutes les contraintes déclarées dans le schéma restent respectées, mais les règles que tu n'y as pas écrites ne sont pas protégées pour autant.
- L'**isolation** définit comment deux opérations simultanées se voient l'une l'autre, avec des garanties qui varient selon le SGBD et son niveau d'isolation.
- La **durabilité** assure qu'une transaction validée survit à une coupure, selon les réglages de stockage et de synchronisation du moteur.

Ne confonds pas trois mécanismes qui répondent à des situations différentes : `ROLLBACK` annule une transaction encore ouverte, une migration inverse modifie un schéma déjà déployé, et une restauration recharge une sauvegarde. Le [chapitre sur les migrations](/sql-orm/06-migrations-et-documentation/) revient en détail sur cette distinction.

Enfin, SQLite autorise plusieurs lectures en parallèle, mais une seule écriture à la fois : garde donc tes transactions courtes et prévois le cas des conflits. Le [chapitre sur la concurrence](/sql-orm/07-performance-et-concurrence/) explique pourquoi lire une valeur puis la réécrire expose à perdre une mise à jour, et la [documentation SQLite des transactions](https://www.sqlite.org/lang_transaction.html) détaille `BEGIN`, `COMMIT`, `ROLLBACK` et `SAVEPOINT`.
