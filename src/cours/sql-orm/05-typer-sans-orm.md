---
title: "Typer ses requêtes sans ORM"
order: 5.5
publishedAt: "2026-10-30"
updatedAt: "2026-12-10"
---

# Typer ses requêtes sans ORM

Ta requête SQL peut être parfaitement valide sans que TypeScript sache quelles colonnes elle va renvoyer. À l'inverse, un type déclaré dans ton code peut paraître juste alors que le schéma de la base a déjà changé. Plusieurs outils permettent de rapprocher ces deux mondes tout en gardant le SQL bien visible.

Alors que le [chapitre sur les outils d'accès](/sql-orm/05-sql-query-builder-orm/) compare SQL direct, query builder et ORM, cette page se concentre sur ce qui vérifie concrètement les noms de colonnes, les paramètres et les résultats d'une requête.

## Exécuter TypeScript et vérifier ses types

Node.js 26 sait exécuter directement les fichiers `.ts` du cours en retirant leurs annotations de types à la volée. En revanche, lancer `node exemple.ts` ne vérifie pas tes types, comme le rappelle la [documentation de Node.js sur TypeScript](https://nodejs.org/api/typescript.html).

Pour contrôler un fichier autonome dans un dossier d'exercice vide, initialise d'abord un projet ESM (car le code utilise `import.meta`, qui suppose des modules ES), puis installe TypeScript et lance le compilateur :

```sh
npm init -y
npm pkg set type=module
npm install --save-dev typescript @types/node
npx tsc --noEmit --strict --target ES2022 --module nodenext exemple.ts
```

L'option `--noEmit` vérifie uniquement les types sans produire de fichier JavaScript (dans une application existante, utilise simplement la commande du projet et son `tsconfig.json`). En revanche, `tsc` s'appuie uniquement sur les déclarations de ton projet : il ne se connecte pas à SQLite pour lire tes requêtes SQL.

## Donner un sens aux lignes reçues

Avec `node:sqlite`, `all()` renvoie des objets génériques dont chaque valeur peut être un nombre, du texte, des données binaires ou `NULL`, car le pilote ne lit pas ta chaîne SQL pour en deviner les colonnes.

Dans l'extrait suivant, `db` est déjà ouvert sur le [jeu de l'Atelier](/sql-orm/08-atelier/). On contrôle les deux champs dont on a besoin avant de renvoyer un objet dont TypeScript connaît précisément la forme :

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

Grâce à la [réduction des types de TypeScript](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) (le *narrowing*), les tests `typeof` suffisent au compilateur pour déduire que `projects` est de type `{ id: number; title: string }[]`.

À l'inverse, forcer ce type avec un simple `as` laisserait passer sans bruit une colonne renommée ou manquante. Le contrôle ci-dessus attrape l'erreur à l'exécution, dès que les données sortent du pilote, même s'il ne remplace pas une analyse statique avant le lancement.

Si ton application valide beaucoup de requêtes, tu peux définir ces contrats avec une bibliothèque de validation et en dériver les types TypeScript. Pour quelques colonnes, un contrôle direct suffit, à condition de garder la vérification alignée sur le `SELECT`, y compris pour les colonnes qui peuvent valoir `NULL` après un `LEFT JOIN`.

## Décrire le schéma pour un query builder typé

Kysely s'appuie sur une interface TypeScript qui décrit les tables accessibles, ce qui lui permet de contrôler les noms de colonnes, les types des filtres et la forme du résultat. Voici un extrait du schéma de l'Atelier :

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

En supposant un client Kysely branché sur ton moteur, cette fonction renvoie une promesse de lignes `{ id: number; title: string }[]`. Si tu écris `"titel"` par erreur ou si tu compares `owner_id` à `"un"`, TypeScript bloque immédiatement.

Ici, `Generated<number>` indique simplement que la base peut remplir `id` elle-même lors d'un `INSERT`, ce qui ne dispense pas de valider un identifiant reçu depuis une URL. Pour éviter de recopier le schéma à la main, la [documentation de génération des types Kysely](https://kysely.dev/docs/generating-types) présente notamment `kysely-codegen`, qui inspecte la base pour produire ces interfaces automatiquement.

Maintenir ces types à la main fonctionne bien pour un petit exemple, mais les générer depuis une base à jour des migrations évite de décrire deux fois la même chose dans un vrai projet. Dans tous les cas, si une migration manque sur l'environnement de production, la base pourra encore rejeter la requête à l'exécution.

## Partir du SQL pour générer les fonctions

Avec sqlc, tu écris le schéma et les requêtes directement dans des fichiers SQL. Un commentaire spécial nomme chaque requête et précise si elle renvoie une ou plusieurs lignes, puis le générateur analyse le SQL et produit une fonction prête à l'emploi avec ses paramètres et son résultat typés.

Voici un exemple écrit pour PostgreSQL dans un fichier destiné à sqlc (il n'est pas exécutable tel quel dans le parcours SQLite du cours) :

```sql
-- PostgreSQL, fichier queries.sql lu par sqlc
-- name: ProjectsByOwner :many
SELECT id, title, created_at
FROM projects
WHERE owner_id = $1 AND created_at >= $2
ORDER BY created_at, id;
```

Le générateur déduit chaque type à partir du schéma de la base, du langage et du pilote visés : si `created_at` est un `timestamp` sous PostgreSQL, son type généré ne sera pas le même que pour notre colonne SQLite en `TEXT`.

Avant de miser sur cet outil, consulte la [matrice des moteurs et langages de sqlc](https://docs.sqlc.dev/en/latest/reference/language-support.html). Son générateur TypeScript fonctionne sous forme de plugin et n'annonce que PostgreSQL et MySQL en bêta, sans prendre SQLite en charge : ce n'est pas parce que sqlc gère bien SQLite en Go qu'il offre le même parcours en TypeScript.

Pour le duo TypeScript et PostgreSQL, [PgTyped](https://pgtyped.dev/docs/) suit une autre piste : il se connecte directement à une base PostgreSQL pour analyser les requêtes et générer les types correspondants, ce qui suppose là encore un schéma local bien à jour.

Ces deux exemples illustrent le principe de la génération de code, sans t'obliger à installer un second moteur pour finir l'atelier SQLite. Avant d'adopter un générateur, vérifie toujours la compatibilité réelle entre ton moteur, ton langage et les requêtes qu'il sait analyser.

## Distinguer un gabarit marqué d'une concaténation

Dans une chaîne gabarit JavaScript ordinaire (entre backticks), `${valeur}` colle simplement du texte dans la chaîne. En revanche, quand tu places une fonction marqueur (ou *tag*) juste devant le gabarit, la bibliothèque reçoit les morceaux de SQL et les valeurs séparément, ce qui lui permet de transformer chaque interpolation en paramètre sécurisé.

Avec un client Postgres.js configuré, `ownerId` reste donc une valeur liée et non du texte concaténé :

```ts
const ownerId = 1;
const rows = await sql`
    SELECT id, title FROM projects WHERE owner_id = ${ownerId}
`;
```

Comme l'explique la [documentation de Postgres.js](https://github.com/porsager/postgres#queries), tout repose sur la présence du marqueur `sql` : si tu l'oublies, le gabarit redevient une simple concaténation de texte vulnérable.

De même, ne te fie pas au seul nom d'une bibliothèque pour juger de la sécurité d'un appel, et examine toujours la méthode utilisée. Dans Drizzle (présenté dans le [chapitre sur les ORM](/sql-orm/05-sql-query-builder-orm/)), le tag `sql` gère correctement les paramètres, tandis que `sql.raw()` injecte la chaîne telle quelle dans la requête.

Enfin, un gabarit marqué ne règle pas la question des identifiants SQL comme les noms de tables ou de colonnes. Si l'utilisateur choisit un tri depuis l'interface, associe chaque option autorisée à une colonne connue de ton code au lieu d'injecter un texte libre.

## Analyser le SQL écrit dans le programme

Un outil d'analyse statique inspecte ton code source pour repérer des erreurs avant même de l'exécuter. [SafeQL](https://safeql.dev/guide/introduction.html), par exemple, est un plugin ESLint pour PostgreSQL qui contrôle les requêtes écrites dans le code et vérifie que leur résultat correspond bien au type annoncé.

Cette analyse complète les requêtes paramétrées sans les remplacer : les paramètres protègent la structure SQL contre les saisies malveillantes, tandis que l'analyseur repère une colonne inexistante ou une comparaison impossible entre deux types, à condition d'être configuré pour la connexion utilisée.

Tu retrouveras la même idée dans d'autres écosystèmes, comme la macro [`query!` de SQLx](https://docs.rs/sqlx/latest/sqlx/macro.query.html) en Rust ou [phpstan-dba](https://github.com/staabm/phpstan-dba) pour PHPStan en PHP. Avant d'en adopter un, vérifie qu'il prend bien en charge le pilote de ton projet.

## Vérifier les entrées et les résultats séparément

Ne confonds pas le typage d'une requête et la validation des entrées utilisateur. Ta requête typée attend peut-être un `number`, mais un paramètre d'URL arrive toujours sous forme de texte, comme `"12"` ou `"douze"` : il faut donc encore convertir la première valeur et rejeter la seconde.

Le [chapitre sur les types et la validation](/sql-orm/03-types-et-validation/) montre comment contrôler cette entrée avec Zod. En sortie, le résultat SQL a son propre contrat, qui dépend des colonnes choisies, des jointures et des conversions opérées par le pilote.

| Contrôle | Ce qu'il vérifie |
| --- | --- |
| Validation des entrées | La forme et le sens des valeurs reçues |
| Paramètres du pilote | La séparation entre les valeurs et la structure SQL |
| Analyse du SQL | La cohérence des requêtes avec un schéma connu |
| Types du programme | La compatibilité du code avec les déclarations disponibles |
| Contrôle des résultats | La forme réellement reçue à l'exécution |
| Contraintes SQL | Les règles appliquées aux écritures dans la base |

Sur un petit projet, du SQL paramétré combiné à une validation aux frontières suffit souvent. Dès que le schéma ou les requêtes bougent beaucoup, générer les types ou analyser le SQL statiquement permet de détecter les écarts beaucoup plus tôt. Comme le propose l'[atelier](/sql-orm/08-atelier/), le plus sûr est de tester ton choix sur trois cas concrets : une lecture avec relation, une écriture et une migration.
