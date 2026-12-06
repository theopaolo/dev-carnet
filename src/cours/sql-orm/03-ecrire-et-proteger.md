---
title: "Écrire et protéger les données"
order: 3
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Écrire et protéger les données

**Question du chapitre : comment écrire des données sans laisser une saisie modifier le SQL ni contourner les règles de la base ?**

Une contribution relie un membre à un projet avec un rôle. Son enregistrement demande de contrôler la saisie, de transmettre les valeurs au moteur et de préserver les contraintes. Le SQL, le pilote et le code de l'application ont chacun une part de ce travail.

## Insérer, modifier et supprimer

**CRUD** désigne quatre opérations courantes, créer, lire, modifier et supprimer. En SQL, elles correspondent notamment à `INSERT`, `SELECT`, `UPDATE` et `DELETE`.

Ce premier exemple crée une étiquette, modifie son libellé, puis la supprime. On annule ensuite toute la transaction pour conserver le jeu d'essai.

```sql
BEGIN;
INSERT INTO tags (id, label) VALUES (7, 'brouillon');
SELECT id, label FROM tags WHERE id = 7;
UPDATE tags SET label = 'prototype' WHERE id = 7;
SELECT id, label FROM tags WHERE id = 7;
DELETE FROM tags WHERE id = 7;
ROLLBACK;
```

Les deux lectures renvoient successivement `brouillon` et `prototype`. Après `ROLLBACK`, les six étiquettes de départ sont toujours présentes. Dans une opération réelle validée, `COMMIT` remplace cette annulation.

Sans `WHERE`, `UPDATE` ou `DELETE` concerne toutes les lignes de la table. Avant une écriture manuelle, lire les lignes avec le même filtre permet de contrôler sa portée. Cela ne remplace pas la gestion de la concurrence si d'autres programmes peuvent modifier ces lignes entre-temps.

## Faire respecter les contraintes

Le couple `(member_id, project_id)` est unique dans `contributions`. Ines, membre 5, peut contribuer une première fois au projet 1. Une seconde insertion du même couple est refusée, même avec un autre rôle.

Dans SQLite, on active les clés étrangères sur **chaque connexion**, avant d'ouvrir la transaction. Une bibliothèque peut déjà les activer, mais il faut vérifier sa configuration.

```sql
PRAGMA foreign_keys = ON;
PRAGMA foreign_keys;
PRAGMA foreign_key_check;
```

La deuxième commande doit renvoyer `1`. La troisième ne renvoie aucune ligne si les références existantes sont valides. Activer le contrôle ne répare pas les anciennes données incohérentes. La [documentation SQLite des clés étrangères](https://www.sqlite.org/foreignkeys.html) décrit ces vérifications.

Les contraintes s'appliquent aussi à un import, à un script et à une requête écrite sans ORM. Elles protègent donc des règles partagées. En revanche, notre schéma ne vérifie pas qu'un propriétaire contribue lui-même à son projet. Si cette règle devient nécessaire, il faut préciser comment l'application et la base la garantissent.

## Séparer SQL et valeurs avec les paramètres

Une **requête paramétrée** transmet la structure SQL séparément des valeurs. Le pilote, la bibliothèque qui communique avec le SGBD, fournit une API pour préparer cette requête puis lui associer des paramètres.

Dans une concaténation comme `"SELECT * FROM members WHERE handle = '" + saisie + "'"`, la saisie peut modifier la structure SQL. C'est une **injection SQL**. Échapper quelques caractères à la main crée une protection difficile à maintenir. Les valeurs doivent passer par les paramètres du pilote.

Le programme TypeScript suivant est autonome. Place-le dans `exemple.ts`, à côté de `schema.sql` et `seed.sql`, puis lance `node exemple.ts` avec Node.js 26.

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

Le terminal affiche `ada`. La seconde recherche traite toute la chaîne comme un pseudonyme et ne trouve aucun membre. Les apostrophes et le commentaire supposé ne deviennent pas du SQL.

Le cours conserve `DatabaseSync`, également utilisé dans la fiche SQL. Node.js 26 propose aussi le nom `Database`, et conserve `DatabaseSync` comme alias déprécié. L'API est synchrone et bloque le thread JavaScript pendant l'exécution. Les [paramètres de node:sqlite](https://nodejs.org/api/sqlite.html#binding-parameters) précisent les valeurs acceptées.

Node.js exécute directement cette syntaxe TypeScript en retirant les annotations. Il ne vérifie pas les types. Ce contrôle appartient au compilateur TypeScript ou à l'éditeur, comme le précise la [documentation du support TypeScript de Node.js](https://nodejs.org/api/typescript.html). Une assertion ou un test reste nécessaire pour vérifier le résultat à l'exécution.

Un paramètre représente une **valeur**, pas un nom de table, une colonne ou un mot-clé. Pour proposer un tri, le code choisit une colonne parmi une liste autorisée. Il ne copie pas un fragment SQL fourni par la personne. Les méthodes de SQL brut des query builders et ORM demandent la même vigilance.

## Préparer une instruction et observer ses paramètres

`prepare()` prépare l'instruction. `run()`, `get()` et `all()` l'exécutent avec des valeurs. Une instruction préparée peut donc servir plusieurs fois, notamment dans un import. Placé dans le `try` du programme autonome qui charge `schema.sql` et `seed.sql` dans une base en mémoire, cet exemple ajoute deux étiquettes puis annule l'import.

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

`sourceSQL` garde le texte avec le `?`. `expandedSQL` reconstitue la dernière exécution pour l'observer. Ce texte d'affichage ne signifie pas que le code a concaténé la valeur avant de l'envoyer. Il peut contenir des données personnelles ou des secrets, donc on limite ce journal aux valeurs nécessaires.

## Nommer plusieurs paramètres

Les paramètres positionnels se remplissent dans l'ordre des arguments. Une inversion peut produire un résultat vide sans erreur. Les paramètres nommés associent chaque valeur à un emplacement explicite.

```ts
const filtrer = db.prepare(`
    SELECT id, title FROM projects
    WHERE owner_id = :owner AND status = :status ORDER BY id
`);
assert.deepEqual(filtrer.all({ owner: 1, status: "active" }).map((p) => p.id), [1]);
assert.deepEqual(filtrer.all({ owner: 1 }), []);
```

La seconde exécution omet le statut. Avec `node:sqlite`, un paramètre non fourni vaut `NULL`, et la condition ne conserve aucune ligne. Un argument positionnel en trop provoque au contraire une erreur. Le pilote ne déduit pas les champs obligatoires du formulaire à partir des paramètres. L'application doit les valider.

La notation dépend de la bibliothèque. `node:sqlite` accepte notamment `?` et `:nom`. Avec `pg`, les paramètres PostgreSQL s'écrivent `$1`, `$2`. Un même nom peut apparaître plusieurs fois dans une instruction SQLite sans répéter la valeur dans l'objet.

## Passer une liste à `IN`

Un `?` reçoit une seule valeur. Il ne déplie pas un tableau dans `IN (?)`. On construit un emplacement par élément, puis on transmet les valeurs séparément. Le texte ajouté au SQL contient seulement les `?` et leurs séparateurs.

```ts
const ids: number[] = [1, 2, 5];
const lignes = ids.length === 0 ? [] : db.prepare(`
    SELECT id, title FROM projects
    WHERE id IN (${ids.map(() => "?").join(", ")}) ORDER BY id
`).all(...ids);
assert.deepEqual(lignes.map((p) => p.id), [1, 2, 5]);
```

Le cas vide renvoie une liste vide sans requête. SQLite accepte `IN ()`, mais PostgreSQL le refuse. Une autre écriture SQLite conserve un seul paramètre en transformant un tableau JSON en lignes.

```ts
const viaJson = db.prepare(`
    SELECT id, title FROM projects
    WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id
`).all(JSON.stringify(ids));
assert.deepEqual(viaJson, lignes);
```

`json_each` est une fonction SQLite qui expose les éléments du tableau JSON. Avec PostgreSQL et `pg`, `WHERE id = ANY($1)` peut recevoir un tableau comme paramètre. Ce sont deux syntaxes propres à leurs moteurs.

Un paramètre ne remplace pas la structure du tri. `ORDER BY ?` avec la valeur `"title"` trie sur une constante, pas sur la colonne `title`. Pour un choix provenant d'une URL, le nom de colonne doit venir du code.

```ts
const choix: string = "created_at";
const colonne = choix === "created_at" ? "created_at" : "title";
const projetsTries = db.prepare(`SELECT id, title FROM projects ORDER BY ${colonne}, id`).all();
assert.equal(projetsTries.length, 5);
```

## Valider la saisie et traiter les erreurs

La validation vérifie le sens d'une entrée avant l'appel à la base. Un formulaire peut exiger un rôle non vide et une date au format attendu. Les paramètres empêchent cette saisie de devenir une instruction. Les contraintes vérifient ensuite les règles déclarées dans le schéma.

Le chapitre [Types et validation](/sql-orm/03-types-et-validation/) montre les conversions du pilote, une table `STRICT` et un schéma Zod. Il explique notamment pourquoi une colonne SQLite déclarée `INTEGER` ne valide pas toutes les entrées dans une table ordinaire.

Ces contrôles ne sont pas interchangeables. Une requête paramétrée peut recevoir un identifiant de projet inexistant. Un objet TypeScript peut avoir le bon type tout en contenant un rôle vide. Une vérification d'e-mail disponible peut devenir périmée si une autre inscription intervient juste après.

Le code doit donc traiter aussi les erreurs de la base. Il traduit un conflit d'unicité en message utile et conserve les détails techniques dans un journal adapté. Un refus d'accès au projet se vérifie également dans l'application. Connaître son identifiant ne donne pas le droit de le modifier.

## Grouper les écritures avec une transaction

Une **transaction** rassemble des opérations qui doivent réussir ensemble. Pour créer un projet et sa première contribution, on veut soit conserver les deux lignes, soit n'en conserver aucune.

Voici un fragment à placer dans le `try` du programme autonome qui ouvre une base en mémoire, après le chargement de `schema.sql` et `seed.sql`. La transaction est volontairement annulée pour garder le jeu initial.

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

Dans le cas réel, un `COMMIT` à la fin du `try` valide les deux insertions. Si la seconde échoue, le `catch` annule la première et propage l'erreur. Une erreur d'instruction SQLite n'annule pas nécessairement toute la transaction. Il faut donc gérer explicitement son issue.

Une transaction peut aussi contenir un **point de sauvegarde**, créé avec `SAVEPOINT`. `ROLLBACK TO` annule les modifications faites depuis ce point, puis `RELEASE` le retire. Cela permet d'annuler une partie du travail sans ouvrir une seconde transaction imbriquée.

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

La lecture renvoie `prototype`. Le dernier `ROLLBACK` annule ensuite toute l'opération. Pour ignorer un doublon attendu, on peut cibler une contrainte au lieu de masquer toutes les erreurs.

```sql
INSERT INTO project_tags (project_id, tag_id) VALUES (1, 1)
ON CONFLICT(project_id, tag_id) DO NOTHING;
SELECT changes() AS lignes_ajoutees;
```

Le couple existe déjà, donc le nombre ajouté vaut zéro. Cette instruction n'ignore pas une référence invalide ou une autre erreur. Une mise à jour avec `ON CONFLICT ... DO UPDATE` correspond à un *upsert*, à choisir seulement si le remplacement fait partie du besoin.

## Lire les garanties ACID

**ACID** nomme quatre propriétés des transactions. Leur portée dépend du moteur et de sa configuration.

- L'atomicité signifie que les écritures de la transaction sont validées ensemble ou annulées.
- La cohérence signifie que les contraintes déclarées restent respectées. Les règles absentes du schéma ne sont pas garanties automatiquement.
- L'isolation définit comment les opérations concurrentes peuvent interagir. Ses garanties varient selon le niveau d'isolation et le SGBD.
- La durabilité signifie qu'une validation réussie persiste selon les garanties de stockage et de synchronisation du moteur.

Un `ROLLBACK` annule une transaction encore ouverte. Une migration inverse modifie un schéma déjà validé. Une restauration recharge une sauvegarde. Ces opérations répondent à trois situations différentes, reprises dans le [chapitre sur les migrations](/sql-orm/06-migrations-et-documentation/).

SQLite permet plusieurs lecteurs, mais un seul écrivain à la fois. Il faut garder les transactions courtes et traiter les conflits. Le [chapitre sur la concurrence](/sql-orm/07-performance-et-concurrence/) montre pourquoi lire une valeur puis la réécrire peut perdre une mise à jour. La [documentation SQLite des transactions](https://www.sqlite.org/lang_transaction.html) décrit notamment `BEGIN`, `COMMIT`, `ROLLBACK` et les points de sauvegarde `SAVEPOINT`.

## À retenir

1. Une requête paramétrée transmet les valeurs séparément de la structure SQL, ce qui empêche une saisie de devenir une injection SQL.
2. Un paramètre SQL représente toujours une valeur, donc un nom de colonne ou un sens de tri doit être choisi par le code parmi une liste autorisée.
3. Une transaction regroupe des écritures qui sont validées ou annulées ensemble, et le code doit gérer explicitement son annulation quand une opération échoue.
