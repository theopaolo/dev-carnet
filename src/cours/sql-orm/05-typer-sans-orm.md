---
title: "Typer ses requêtes sans ORM"
order: 5.5
niveau: approfondissement
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Typer ses requêtes sans ORM

**Question du chapitre : comment vérifier les noms, les paramètres et les résultats d'une requête SQL sans passer par un ORM ?**

Une lecture SQL peut être correcte sans que TypeScript connaisse les colonnes de son résultat. À l'inverse, un type déclaré dans le code peut sembler correct alors que la base a changé. Plusieurs outils rapprochent ces deux descriptions tout en laissant les requêtes SQL visibles.

Le [chapitre sur les outils d'accès](/sql-orm/05-sql-query-builder-orm/) compare SQL direct, query builder et ORM. Cette page examine plus précisément ce qui vérifie les noms, les paramètres et les résultats d'une requête.

## Exécuter TypeScript et vérifier ses types

Node.js 26 peut exécuter les fichiers `.ts` du cours en retirant leurs annotations de types. La commande `node exemple.ts` ne réalise pas pour autant une vérification TypeScript. La [documentation de Node.js sur TypeScript](https://nodejs.org/api/typescript.html) distingue ces opérations.

Pour vérifier un fichier autonome dans un dossier d'exercice neuf, initialise un paquet ESM avant d'installer les outils de développement. Le programme utilise `import.meta`, qui doit être interprété comme du code de module.

```sh
npm init -y
npm pkg set type=module
npm install --save-dev typescript @types/node
npx tsc --noEmit --strict --target ES2022 --module nodenext exemple.ts
```

`--noEmit` demande seulement la vérification des types. Dans une application existante, on utilise sa commande de vérification et son `tsconfig.json`. Le compilateur vérifie le programme avec les déclarations disponibles, sans se connecter spontanément à SQLite pour analyser le SQL.

## Donner un sens aux lignes reçues

Avec `node:sqlite`, `all()` renvoie des objets dont les valeurs peuvent être des nombres, des textes, des données binaires ou `NULL`. Les déclarations du pilote ne déduisent pas les noms et types précis à partir de la chaîne SQL.

Le fragment suivant se place après l'ouverture de `db` sur le [jeu de l'Atelier](/sql-orm/08-atelier/). Il valide les deux propriétés réellement utilisées, puis construit une représentation dont TypeScript peut déduire le type.

```ts
const projectRows = db.prepare(`
    SELECT id, title FROM projects WHERE owner_id = ? ORDER BY id
`).all(1);
const projects = projectRows.map((row) => {
    if (typeof row.id !== "number" || typeof row.title !== "string") {
        throw new TypeError("Le résultat doit contenir un id numérique et un titre texte.");
    }
    return { id: row.id, title: row.title };
});
assert.deepEqual(projects, [
    { id: 1, title: "Carnet du dev" },
    { id: 3, title: "Synthé web" },
]);
```

Après le contrôle, le résultat a la forme `{ id: number; title: string }[]`. La [réduction des types de TypeScript](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) permet cette déduction à partir de `typeof`.

Écrire une assertion de type pour imposer cette forme sans contrôle laisserait passer une propriété absente ou mal nommée. Le contrôle présenté ici détecte cette situation à l'exécution, au moment où les données franchissent la frontière du pilote. Il ne remplace pas l'analyse statique de la requête.

Quand une application valide beaucoup de résultats, elle peut définir ce contrat dans un schéma de validation et en dériver son type. Pour quelques colonnes d'un exemple, des contrôles directs suffisent. La forme doit rester alignée avec la sélection SQL, y compris les valeurs rendues facultatives par un `LEFT JOIN`.

## Décrire le schéma pour un query builder typé

Kysely utilise une description TypeScript des tables accessibles. Il peut alors vérifier une colonne, le type d'un filtre et la forme du résultat. Voici une description partielle du schéma de l'Atelier.

```ts
import type { Generated, Kysely } from "kysely";

interface Atelier {
    projects: {
        id: Generated<number>;
        owner_id: number;
        title: string;
        status: "draft" | "active" | "archived";
        created_at: string;
    };
}

async function projectsByOwner(db: Kysely<Atelier>, ownerId: number) {
    return db.selectFrom("projects")
        .select(["id", "title"])
        .where("owner_id", "=", ownerId)
        .orderBy("id")
        .execute();
}
```

Ce fragment suppose un client Kysely configuré pour le moteur choisi. La fonction renvoie une promesse de lignes `{ id: number; title: string }[]`. Une sélection de `"titel"` ou un filtre qui compare `owner_id` au texte `"un"` est refusé par les types de cette API.

`Generated<number>` décrit ici une colonne que la base peut remplir lors d'une insertion. Cela ne valide pas un identifiant reçu d'une URL. La [documentation de génération des types Kysely](https://kysely.dev/docs/generating-types) présente notamment `kysely-codegen`, qui inspecte une base pour produire cette description.

Écrire les types à la main convient à un petit exemple. Les générer depuis une base créée par les migrations réduit les doubles descriptions dans un projet. Dans les deux cas, un environnement auquel une migration manque peut encore refuser la requête à l'exécution.

## Partir du SQL pour générer les fonctions

Avec sqlc, on écrit le schéma et les requêtes dans des fichiers SQL. Une annotation donne un nom à chaque requête et indique si elle renvoie plusieurs lignes. Le générateur vérifie la requête et produit une fonction avec ses paramètres et son résultat typés.

Voici un fragment destiné à PostgreSQL, dans un fichier de requêtes analysé par sqlc. Il ne se colle pas tel quel dans le parcours SQLite du cours.

```sql
-- PostgreSQL, fichier queries.sql lu par sqlc
-- name: ProjectsByOwner :many
SELECT id, title, created_at
FROM projects
WHERE owner_id = $1 AND created_at >= $2
ORDER BY created_at, id;
```

Le générateur s'appuie sur les types du schéma utilisé. Si `created_at` y est un `timestamp`, son type généré diffère de celui de notre colonne SQLite `TEXT`. Le type exact dépend aussi du langage et du pilote ciblés.

La [matrice des moteurs et langages de sqlc](https://docs.sqlc.dev/en/latest/reference/language-support.html) distingue ces combinaisons. Son générateur TypeScript est proposé comme plugin et indique PostgreSQL et MySQL en bêta, sans prise en charge de SQLite. Le support de SQLite pour Go ne permet donc pas de promettre le même parcours en TypeScript.

[PgTyped](https://pgtyped.dev/docs/) suit une autre approche pour TypeScript et PostgreSQL. Il interroge une base PostgreSQL afin de vérifier les requêtes et d'en déduire les types. Il faut lui fournir un schéma à jour, comme aux autres outils qui analysent une base.

Ces exemples expliquent le principe de génération. Ils ne demandent pas d'installer un deuxième moteur pour terminer l'atelier SQLite. Le choix doit tenir compte du moteur, du langage et des opérations que le générateur prend réellement en charge.

## Distinguer un gabarit marqué d'une concaténation

Dans un gabarit JavaScript ordinaire, `${valeur}` insère du texte. Une bibliothèque peut au contraire recevoir les fragments et les valeurs séparément grâce à un marqueur, aussi appelé *tag*. Elle peut alors convertir les interpolations en paramètres.

Avec un client Postgres.js configuré, cette lecture garde `ownerId` comme valeur liée.

```ts
const ownerId = 1;
const rows = await sql`
    SELECT id, title FROM projects WHERE owner_id = ${ownerId}
`;
```

La [documentation de Postgres.js](https://github.com/porsager/postgres#queries) décrit ce mécanisme. C'est le marqueur `sql` qui construit la requête paramétrée. Retirer ce marqueur change le comportement du gabarit.

Les méthodes qui acceptent directement une chaîne SQL demandent un examen distinct. Avec Drizzle, `sql.raw()` reçoit du texte, tandis que le tag `sql` connaît les paramètres et les éléments SQL de l'outil. On vérifie la méthode employée, sans déduire la sécurité du seul nom de la bibliothèque. Le [chapitre sur les ORM](/sql-orm/05-sql-query-builder-orm/) donne cet exemple Drizzle.

Les noms de tables et de colonnes restent des éléments de structure. Un tri proposé par l'interface doit choisir parmi des colonnes connues du code. Un gabarit marqué ne transforme pas automatiquement un texte libre en identifiant autorisé.

## Analyser le SQL écrit dans le programme

Un outil d'analyse statique lit le code pour signaler des erreurs avant son exécution. [SafeQL](https://safeql.dev/guide/introduction.html) est un plugin ESLint pour PostgreSQL. Il peut vérifier les requêtes écrites dans le code et confronter leur résultat au type annoncé.

Une telle analyse complète les paramètres. Les paramètres protègent la structure SQL contre la saisie, tandis que l'analyse peut repérer une colonne inexistante ou une comparaison incompatible. Elle dépend de la connexion et de la configuration prises en charge par l'outil.

Le même principe existe dans d'autres langages. La macro [`query!` de SQLx](https://docs.rs/sqlx/latest/sqlx/macro.query.html) vérifie les requêtes Rust contre un schéma connu. [phpstan-dba](https://github.com/staabm/phpstan-dba) ajoute des contrôles SQL à PHPStan. On vérifie leur compatibilité avec les pilotes du projet avant de les choisir.

## Vérifier les entrées et les résultats séparément

Les types d'une requête et ceux d'un formulaire répondent à deux besoins. Une requête typée peut attendre un nombre, alors qu'une URL fournit le texte `"12"` ou `"douze"`. La validation doit encore convertir la première valeur et refuser la seconde.

Le [chapitre sur les types et la validation](/sql-orm/03-types-et-validation/) propose un schéma Zod pour cette entrée. Le résultat SQL a son propre contrat, qui tient compte des colonnes sélectionnées, des jointures et des conversions du pilote.

| Contrôle | Ce qu'il vérifie |
| --- | --- |
| Validation des entrées | La forme et le sens des valeurs reçues |
| Paramètres du pilote | La séparation des valeurs et de la structure SQL |
| Analyse du SQL | La cohérence des requêtes avec un schéma connu |
| Types du programme | La compatibilité du code avec les déclarations disponibles |
| Contrôle des résultats | La forme réellement reçue à l'exécution |
| Contraintes SQL | Les règles appliquées aux écritures dans la base |

Pour une petite application, SQL paramétré et validation aux frontières peuvent suffire. Quand les requêtes ou le schéma évoluent souvent, une génération ou une analyse SQL peut signaler les écarts plus tôt. Le choix se vérifie sur une lecture avec relation, une écriture et une migration, comme le propose l'[atelier](/sql-orm/08-atelier/).

## À retenir

1. Node.js exécute les fichiers TypeScript en retirant les types sans les vérifier, donc la vérification des types demande une commande comme `tsc --noEmit`.
2. Les déclarations d'un pilote comme `node:sqlite` ne déduisent pas le type des lignes à partir du SQL, et un contrôle à l'exécution détecte une colonne absente qu'une simple assertion de type laisserait passer.
3. Un query builder typé, un générateur comme sqlc ou un analyseur comme SafeQL rapprochent les types du code et le schéma de la base, sans remplacer la validation des entrées.
