---
title: "Types et validation des données"
order: 3.5
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Types et validation des données

**Question du chapitre : comment l'application, le pilote et la base se partagent-ils le contrôle des valeurs reçues ?**

Le formulaire d'un projet peut recevoir un budget, une échéance et une adresse de contact. Une requête paramétrée protège sa structure SQL, mais elle peut encore recevoir un montant négatif ou une date impossible. Pour protéger les données, l'application, le pilote et le SGBD réalisent des contrôles complémentaires.

Les exemples de cette page utilisent Node.js 26 et SQLite 3.44 ou plus récent. Les tables d'essai sont indépendantes des cinq tables du [jeu de l'Atelier](/sql-orm/#ressources). Elles ne modifient pas son schéma de référence.

## Distinguer validation, conversion et contrainte

La **validation** vérifie la forme et le sens de la saisie. L'application peut refuser un titre trop court et expliquer l'erreur près du champ concerné. Un type TypeScript aide le programmeur, mais il ne vérifie pas automatiquement le contenu reçu d'un formulaire ou d'un fichier.

Le **pilote** convertit ensuite les valeurs du langage en valeurs SQL. Cette conversion répond à une question de représentation. Transformer un texte en nombre ne prouve pas que ce nombre convient au budget.

Enfin, les **contraintes** de la base s'appliquent à toutes les écritures qui la visent. Elles protègent aussi contre un import ou un script qui contourne le formulaire. L'application doit donc traiter un refus de contrainte, même après avoir validé sa saisie.

## Observer les conversions de `node:sqlite`

Avec Node.js 26, les valeurs suivantes ne sont pas toutes transmises de la même manière. La fonction SQL `typeof(?)` permet d'observer le type d'une valeur liée avant son rangement dans une colonne.

| Valeur du programme | Valeur SQL | Résultat de `typeof(?)` |
| --- | --- | --- |
| `12` ou `12.5` | Nombre à virgule | `real` |
| `12n` | Entier | `integer` |
| `"12"` | Texte | `text` |
| `true` ou `false` | Entier 1 ou 0 | `integer` |
| `null` ou `undefined` | Valeur absente | `null` |
| `Date`, tableau ou objet ordinaire | Conversion explicite nécessaire | Valeur non acceptée comme paramètre scalaire |

La [documentation de `node:sqlite`](https://nodejs.org/api/sqlite.html#type-conversion-between-javascript-and-sqlite) précise ces conversions. Le moteur peut ensuite convertir une valeur selon la colonne. Ainsi, le nombre 12 transmis comme `real` peut être rangé comme entier dans une colonne `INTEGER`.

Un objet en première position de `get()` ou `all()` peut être interprété comme un ensemble de paramètres nommés. Il ne faut donc pas compter sur une erreur de conversion pour détecter un tableau passé par mégarde. Le [chapitre sur les paramètres](/sql-orm/03-ecrire-et-proteger/) montre comment transmettre une liste avec `IN`.

`undefined` peut aussi masquer une valeur oubliée en devenant `NULL`. Pour une date, on transmet un texte au format convenu. Pour du JSON, on sérialise la structure avec `JSON.stringify`.

## Comprendre l'affinité des tables ordinaires

Dans une table SQLite ordinaire, déclarer `INTEGER` n'empêche pas tout texte d'être stocké. L'affinité de la colonne demande une conversion quand elle est possible, puis conserve la valeur si elle ne l'est pas.

```sql
CREATE TABLE budget_test (budget_cents INTEGER CHECK (budget_cents >= 0));
INSERT INTO budget_test VALUES ('douze');
SELECT budget_cents, typeof(budget_cents) AS stockage FROM budget_test;
DROP TABLE budget_test;
```

Cette lecture renvoie `douze` et `text`. Le `CHECK` n'a pas arrêté le texte, car SQLite compare ici un texte et un nombre selon leurs classes de stockage. Il faut donc associer le contrôle du type au contrôle de ses limites.

Une table **STRICT** exige des types de stockage compatibles avec ses colonnes. Elle accepte encore la chaîne `'12'` dans une colonne `INTEGER`, car la conversion conserve sa valeur. Elle refuse en revanche `'douze'` et `12.5` dans cette colonne. La [documentation des tables STRICT](https://www.sqlite.org/stricttables.html) détaille les conversions autorisées.

## Déclarer les règles d'un brouillon

La table suivante représente un formulaire de brouillon de projet. Le budget utilise des centimes entiers. L'échéance suit la convention UTC du cours, avec un texte `YYYY-MM-DD HH:MM:SS`.

```sql
CREATE TABLE project_drafts (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 100),
    budget_cents INTEGER NOT NULL DEFAULT 0 CHECK (budget_cents >= 0),
    due_at TEXT NOT NULL CHECK (due_at IS datetime(due_at, '+0 days')),
    contact_email TEXT CHECK (contact_email LIKE '%_@_%._%'),
    is_public INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
    preferences TEXT NOT NULL DEFAULT '[]'
        CHECK (CASE WHEN json_valid(preferences)
            THEN json_type(preferences) = 'array' ELSE 0 END)
) STRICT;

INSERT INTO project_drafts
    (title, budget_cents, due_at, contact_email, is_public, preferences)
VALUES
    ('Carnet SQL', 1500, '2027-01-16 09:00:00',
     'ada@atelier.test', 1, '["courriel", "resume"]');

SELECT title, budget_cents, is_public FROM project_drafts;
```

Le résultat contient `Carnet SQL`, `1500` et `1`. Les valeurs suivantes seraient refusées par la table.

| Colonne | Valeur refusée | Règle concernée |
| --- | --- | --- |
| `title` | `'Té'` | La longueur minimale est trois caractères |
| `budget_cents` | `'douze'`, `15.5` ou `-1` | Le budget doit être un entier positif ou nul |
| `due_at` | `'2027-02-30 09:00:00'` ou `'16/01/2027'` | La date doit exister et conserver le format convenu |
| `contact_email` | `'ada'` | Le contrôle minimal attend une forme d'adresse |
| `is_public` | `2` ou `'false'` | La colonne accepte seulement les entiers 0 et 1 |
| `preferences` | `'courriel'` ou `'{}'` | La valeur doit être un tableau JSON valide |

Le `CASE` protège l'appel à `json_type` quand le texte JSON est invalide. Une expression booléenne ne garantit pas à elle seule que le moteur évaluera ses deux fonctions dans l'ordre espéré. Les [fonctions JSON de SQLite](https://www.sqlite.org/json1.html) permettent de contrôler puis d'interroger ce texte.

## Choisir les représentations selon le sens

Un montant stocké dans un nombre à virgule peut subir des arrondis binaires. Dans SQLite, `0.1 + 0.2 = 0.3` vaut faux. Les centimes entiers évitent cet écart pour les montants exprimés au centime. Le programme doit aussi contrôler les limites des entiers exacts de JavaScript, ou employer `bigint` pour les valeurs qui les dépassent.

Pour l'échéance, `datetime(due_at, '+0 days')` force la normalisation puis réécrit la date au format SQLite, y compris avec les anciennes versions visées par le cours. La comparaison avec `IS` refuse aussi une entrée que la fonction ne sait pas lire, car elle renvoie alors `NULL`. Une date telle que le 30 février est normalisée, puis diffère du texte d'origine. Ce contrôle n'attribue toutefois aucun fuseau à un texte sans indication. La convention UTC doit être appliquée dans l'application. Les [fonctions de date SQLite](https://www.sqlite.org/lang_datefunc.html) décrivent ces formats.

Le contrôle SQL d'e-mail est volontairement minimal. Il ne vérifie pas toutes les formes d'adresse et ne prouve pas que la boîte reçoit des messages. L'application choisit aussi sa politique de comparaison et de casse. Un index sur `lower(email)` peut imposer une unicité sans distinction de casse selon cette expression, après examen des données existantes.

Pour une case à cocher, `Boolean("false")` vaut `true`, car ce texte n'est pas vide. Le code compare explicitement les valeurs attendues ou utilise un validateur adapté. PostgreSQL possède un type `boolean`, tandis que notre colonne SQLite associe `INTEGER` à un `CHECK`.

Enfin, les préférences peuvent rester un tableau JSON si elles sont enregistrées puis affichées ensemble. Pour rechercher ou compter les étiquettes des projets, le schéma de l'Atelier conserve au contraire `tags` et `project_tags`, avec leurs clés et leurs index. JSON et table liée répondent à des besoins différents.

```sql
SELECT title
FROM project_drafts
WHERE EXISTS (
    SELECT 1 FROM json_each(project_drafts.preferences) WHERE value = 'courriel'
);
DROP TABLE project_drafts;
```

Cette dernière lecture retrouve `Carnet SQL`, puis retire la table d'essai. Les données de référence de l'Atelier sont conservées.

## Valider l'entrée avec Zod

Zod décrit les règles de saisie et produit un type TypeScript à partir du schéma. Cet exemple optionnel demande Zod 4 dans un dossier de travail, avec `npm install zod`. Le vérificateur de base du cours reste utilisable sans cette dépendance.

```ts
import assert from "node:assert/strict";
import { z } from "zod";

const ProjectDraftInput = z.object({
    title: z.string().trim().min(3).max(100),
    budget_cents: z.union([z.number(), z.string().trim().min(1)])
        .transform(Number).pipe(z.number().int().nonnegative()),
    due_at: z.iso.datetime(),
    contact_email: z.email().optional(),
    is_public: z.stringbool().default(false),
    preferences: z.array(z.string()).default([]),
});
type ProjectDraftInput = z.infer<typeof ProjectDraftInput>;

const input = {
    title: "Carnet SQL", budget_cents: "1500",
    due_at: "2027-01-16T09:00:00Z", is_public: "on",
    preferences: ["courriel", "resume"],
};
const draft: ProjectDraftInput = ProjectDraftInput.parse(input);
assert.equal(draft.budget_cents, 1500);
assert.equal(draft.is_public, true);
assert.equal(ProjectDraftInput.safeParse({ ...input, budget_cents: 15.5 }).success, false);
```

Le schéma transforme le budget texte en entier et `"on"` en booléen. La vérification préalable du nombre refuse aussi une chaîne vide ou un booléen fourni à la place du budget. Les règles de [coercition et de validation Zod](https://zod.dev/api) restent à choisir selon les valeurs que le formulaire transmet.

Ici, `due_at` demande un texte ISO avec le suffixe UTC `Z`. Après validation, `new Date(draft.due_at).toISOString().slice(0, 19).replace("T", " ")` produit le format SQLite du cours. Une conversion directe par `new Date()` ne remplace pas cette validation, car elle peut normaliser une date impossible.

`parse` renvoie les données validées ou lève une exception. `safeParse` renvoie un résultat qui permet d'afficher les erreurs sans exception de validation. Dans les deux cas, les contraintes SQL restent nécessaires quand l'écriture atteint la base.

## Adapter les contrôles à PostgreSQL

PostgreSQL propose notamment `integer`, `numeric`, `timestamptz`, `boolean`, des tableaux et `jsonb`. Ces types offrent des contrôles que SQLite ordinaire ne réalise pas. Il faut néanmoins vérifier les conversions autorisées, le fuseau de l'application et les contraintes de sens.

Un `CAST` n'est pas une validation universelle. Dans SQLite, `CAST('douze' AS INTEGER)` produit 0. Dans PostgreSQL, la conversion d'un texte non numérique vers `integer` échoue. Une contrainte `CHECK` et la validation de l'application doivent exprimer la règle attendue, plutôt que compter sur une conversion implicite. L'[aide-mémoire](/sql-orm/10-aide-memoire/) rassemble les différences de dialectes.

## À retenir

1. La validation vérifie la forme et le sens d'une saisie, le pilote convertit les valeurs du langage en valeurs SQL, et les contraintes de la base protègent toutes les écritures.
2. Dans une table SQLite ordinaire, une colonne déclarée `INTEGER` peut stocker du texte, alors qu'une table `STRICT` refuse les valeurs qu'elle ne peut pas convertir sans perte.
3. Une conversion de type ne remplace pas une validation, car `CAST('douze' AS INTEGER)` produit 0 dans SQLite au lieu de signaler une erreur.
