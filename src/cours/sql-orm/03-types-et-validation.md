---
title: "Types et validation des données"
order: 3.5
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# Types et validation des données

Quand quelqu'un crée un projet, le formulaire peut demander un budget, une échéance et une adresse de contact. Une requête paramétrée empêche bien une injection SQL, mais elle n'interdit pas un montant négatif ni un 30 février. Pour éviter d'enregistrer n'importe quoi, l'application, le pilote et le SGBD jouent chacun un rôle complémentaire.

Les exemples de cette page utilisent Node.js 26 et SQLite 3.44 ou plus récent. Les tables d'essai restent indépendantes des cinq tables du [jeu de l'Atelier](/sql-orm/#ressources), si bien qu'elles ne modifient pas son schéma de référence.

## Distinguer validation, conversion et contrainte

La **validation** vérifie la forme et le sens de ce que l'utilisateur envoie. C'est elle qui permet à l'application de refuser un titre trop court et d'afficher un message clair juste à côté du champ. Un type TypeScript t'aide pendant le développement, mais il disparaît à l'exécution et ne contrôle pas les données reçues d'un formulaire ou d'un fichier.

Le **pilote** se charge ensuite de convertir les valeurs du langage en valeurs SQL. Il ne juge pas si la donnée a du sens, il adapte simplement sa représentation : transformer un texte en nombre ne prouve pas que ce nombre est un budget valable.

Enfin, les **contraintes** de la base forment le dernier filet de sécurité, car elles s'appliquent à toute écriture, y compris un script ou un import qui ne passe pas par le formulaire. Même après avoir validé la saisie, ton application doit donc savoir réagir si la base refuse une écriture.

## Observer les conversions de `node:sqlite`

Avec Node.js 26, chaque type JavaScript est traduit à sa façon avant d'atteindre SQLite. La fonction SQL `typeof(?)` montre précisément quel type reçoit le moteur avant même qu'il range la valeur dans une colonne.

| Valeur du programme | Valeur SQL | Résultat de `typeof(?)` |
| --- | --- | --- |
| `12` ou `12.5` | Nombre à virgule | `real` |
| `12n` | Entier | `integer` |
| `"12"` | Texte | `text` |
| `true` ou `false` | Entier 1 ou 0 | `integer` |
| `null` ou `undefined` | Valeur absente | `null` |
| `Date`, tableau ou objet ordinaire | Conversion explicite nécessaire | Valeur non acceptée comme paramètre scalaire |

La [documentation de `node:sqlite`](https://nodejs.org/api/sqlite.html#type-conversion-between-javascript-and-sqlite) détaille ces correspondances. Une fois la valeur reçue, SQLite peut encore l'adapter à la colonne cible : le nombre `12`, pourtant transmis comme `real`, sera ainsi stocké comme entier dans une colonne `INTEGER`.

Fais attention à un piège courant : si tu passes un objet en premier argument de `get()` ou `all()`, `node:sqlite` peut l'interpréter comme un jeu de paramètres nommés. Ne compte donc pas sur une erreur de conversion pour repérer un tableau passé par mégarde, et reporte-toi au [chapitre sur les paramètres](/sql-orm/03-ecrire-et-proteger/) pour savoir comment transmettre une liste à `IN`.

De même, `undefined` se transforme silencieusement en `NULL`, ce qui peut masquer un champ oublié. Pour les types sans équivalent scalaire, il faut convertir explicitement : on passe un texte au format convenu pour une date, et une chaîne produite par `JSON.stringify` pour du JSON.

## Comprendre l'affinité des tables ordinaires

Dans une table SQLite ordinaire, déclarer une colonne `INTEGER` n'interdit pas d'y ranger du texte. Le moteur applique une règle d'**affinité** : il essaie de convertir la valeur vers le type annoncé, mais s'il n'y arrive pas, il la stocke quand même telle quelle.

```sql
CREATE TABLE budget_test (budget_cents INTEGER CHECK (budget_cents >= 0));
INSERT INTO budget_test VALUES ('douze');
SELECT budget_cents, typeof(budget_cents) AS stockage FROM budget_test;
DROP TABLE budget_test;
```

Ici, la requête renvoie bien `douze` avec le type `text`. Même la contrainte `CHECK` n'a rien bloqué, car SQLite classe toute chaîne de caractères au-dessus des nombres lorsqu'il compare deux classes de stockage différentes. Vérifier les bornes d'une valeur ne suffit donc pas si son type n'est pas garanti.

Pour fermer cette porte, on ajoute le mot-clé **STRICT** à la création de la table. Une table `STRICT` exige des types compatibles avec chaque colonne : elle accepte encore `'12'` dans une colonne `INTEGER`, puisque la conversion en entier ne perd rien, mais elle rejette `'douze'` et `12.5`. La [documentation des tables STRICT](https://www.sqlite.org/stricttables.html) précise toutes les conversions admises.

## Déclarer les règles d'un brouillon

La table suivante modélise un brouillon de projet tel qu'il sort d'un formulaire. Le budget y est stocké en centimes entiers, tandis que l'échéance suit la convention UTC du cours au format `YYYY-MM-DD HH:MM:SS`.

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

La requête affiche `Carnet SQL`, `1500` et `1`. À l'inverse, toutes les entrées ci-dessous seraient rejetées par le schéma :

| Colonne | Valeur refusée | Règle concernée |
| --- | --- | --- |
| `title` | `'Té'` | La longueur minimale est trois caractères |
| `budget_cents` | `'douze'`, `15.5` ou `-1` | Le budget doit être un entier positif ou nul |
| `due_at` | `'2027-02-30 09:00:00'` ou `'16/01/2027'` | La date doit exister et conserver le format convenu |
| `contact_email` | `'ada'` | Le contrôle minimal attend une forme d'adresse |
| `is_public` | `2` ou `'false'` | La colonne accepte seulement les entiers 0 et 1 |
| `preferences` | `'courriel'` ou `'{}'` | La valeur doit être un tableau JSON valide |

Remarque le `CASE` autour de `json_type` : il évite d'appeler `json_type` sur un texte JSON invalide. Avec un simple `AND`, rien ne garantit que le moteur évalue `json_valid` en premier, ce qui risquerait de provoquer une erreur. Les [fonctions JSON de SQLite](https://www.sqlite.org/json1.html) permettent ensuite à la fois de valider et d'interroger ce contenu.

## Choisir les représentations selon le sens

Stocker un montant dans un nombre à virgule expose aux erreurs d'arrondi binaire : dans SQLite, `0.1 + 0.2 = 0.3` est faux. Compter en centimes entiers supprime ce problème tant que les montants s'expriment au centime. Côté JavaScript, pense tout de même à vérifier que les sommes restent dans les limites des entiers exacts, ou passe à `bigint` si tu dépasses ce seuil.

Pour l'échéance, l'astuce `datetime(due_at, '+0 days')` force SQLite à normaliser puis réécrire la date au format attendu, y compris sur les versions plus anciennes visées par le cours. Si le texte est illisible, la fonction renvoie `NULL`, que la comparaison avec `IS` rejette. Si la date n'existe pas, comme le 30 février, SQLite la décale au mois de mars, si bien qu'elle ne correspond plus au texte d'origine. Ce contrôle ne fixe toutefois aucun fuseau horaire : c'est à ton application d'appliquer la convention UTC (voir les [fonctions de date SQLite](https://www.sqlite.org/lang_datefunc.html)).

Le filtre SQL sur l'adresse e-mail reste volontairement simple : il élimine les erreurs grossières sans prétendre valider toutes les adresses possibles ni prouver que la boîte existe. C'est aussi à l'application de définir comment comparer la casse, par exemple en créant un index sur `lower(email)` pour garantir l'unicité sans distinguer majuscules et minuscules, après avoir vérifié les données déjà présentes.

Du côté des booléens, méfie-toi des cases à cocher envoyées sous forme de texte : en JavaScript, `Boolean("false")` vaut `true` parce que la chaîne n'est pas vide. Compare donc explicitement les valeurs attendues ou confie ce travail à un validateur. En base, PostgreSQL offre un vrai type `boolean`, alors que notre table SQLite combine `INTEGER` et une contrainte `CHECK`.

Enfin, le JSON convient bien aux préférences si tu les enregistres et les affiches toujours d'un seul bloc. En revanche, pour filtrer ou compter les étiquettes des projets, le schéma de l'Atelier garde des tables dédiées (`tags` et `project_tags`), avec leurs clés et leurs index. Le JSON et les tables liées répondent donc à deux usages distincts.

```sql
SELECT title
FROM project_drafts
WHERE EXISTS (
    SELECT 1 FROM json_each(project_drafts.preferences) WHERE value = 'courriel'
);
DROP TABLE project_drafts;
```

Cette requête retrouve `Carnet SQL`, puis supprime la table d'essai afin de laisser les données de référence de l'Atelier intactes.

## Valider l'entrée avec Zod

Zod permet d'écrire les règles de validation une seule fois et d'en déduire automatiquement le type TypeScript correspondant. Cet exemple est optionnel et nécessite Zod 4 dans un dossier de travail (`npm install zod`), mais le vérificateur du cours fonctionne sans cette dépendance.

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

Ce schéma convertit le budget reçu en texte vers un entier et transforme `"on"` en booléen, tout en refusant une chaîne vide ou un booléen à la place du montant. Tu peux ajuster ces règles de [coercition et de validation Zod](https://zod.dev/api) selon le format exact envoyé par ton formulaire.

Ici, `due_at` attend une date ISO terminée par le suffixe UTC `Z`. Une fois l'entrée validée, `new Date(draft.due_at).toISOString().slice(0, 19).replace("T", " ")` la convertit au format SQLite du cours. Passer directement par `new Date()` ne remplacerait pas cette étape, car JavaScript corrige silencieusement certaines dates impossibles au lieu de les refuser.

Pour l'appel, `parse` renvoie les données validées ou lève une exception, tandis que `safeParse` retourne un objet de résultat plus pratique pour afficher les erreurs dans un formulaire. Quelle que soit la méthode choisie, les contraintes SQL restent indispensables au moment d'écrire en base.

## Adapter les contrôles à PostgreSQL

PostgreSQL dispose nativement des types `integer`, `numeric`, `timestamptz`, `boolean`, des tableaux et de `jsonb`, ce qui offre d'emblée des garanties qu'une table SQLite ordinaire n'assure pas. Même dans ce cas, il reste nécessaire de contrôler les conversions autorisées, le fuseau horaire de l'application et les règles métier.

Ne compte pas non plus sur `CAST` pour valider une donnée, car son comportement change d'un moteur à l'autre : `CAST('douze' AS INTEGER)` renvoie `0` dans SQLite, mais déclenche une erreur dans PostgreSQL. Mieux vaut donc exprimer clairement chaque règle dans la validation applicative et dans les contraintes `CHECK` plutôt que de miser sur une conversion implicite. L'[aide-mémoire](/sql-orm/10-aide-memoire/) récapitule les autres écarts entre dialectes.
