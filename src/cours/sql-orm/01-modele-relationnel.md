---
title: "Comprendre le modèle relationnel"
order: 1
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Comprendre le modèle relationnel

**Question du chapitre : comment une base relationnelle organise-t-elle les données de l'Atelier et fait-elle respecter leurs règles ?**

L'Atelier doit retrouver le propriétaire d'un projet, ses contributeurs et ses étiquettes. On pourrait tout placer dans un fichier JSON. Une base relationnelle organise ces informations en tables et fait respecter des règles communes aux programmes qui y accèdent.

## Base de données, SGBD et SQL

Une **base de données** est un ensemble organisé de données persistantes. Le **SGBD**, ou système de gestion de base de données, est le logiciel qui les stocke, exécute les requêtes et applique les contraintes. SQLite et PostgreSQL sont deux SGBD relationnels.

**SQL**, pour *Structured Query Language*, est un langage utilisé pour définir et manipuler des données relationnelles. Dans une requête, on décrit le résultat souhaité. Le moteur choisit un plan pour le produire.

SQLite fonctionne comme une bibliothèque intégrée au programme et peut conserver une base dans un fichier. PostgreSQL fonctionne habituellement comme un serveur auquel les applications se connectent. SQL est commun aux deux, mais leurs types, fonctions et commandes présentent des différences. Dans ce cours, les blocs SQL visent SQLite sauf indication explicite. La [documentation du langage SQLite](https://www.sqlite.org/lang.html) précise ce dialecte.

## Distinguer les familles d'instructions

Les instructions SQL sont souvent regroupées selon leur rôle. Ces sigles aident à lire une documentation ou un journal de requêtes. Le classement de `SELECT` varie selon les présentations, qui le séparent parfois du langage de manipulation.

| Famille | Rôle | Exemples |
| --- | --- | --- |
| DDL, langage de définition des données | Créer ou modifier la structure | `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE` |
| DML, langage de manipulation des données | Ajouter, modifier ou supprimer des lignes | `INSERT`, `UPDATE`, `DELETE` |
| DQL, langage d'interrogation des données | Lire des résultats | `SELECT`, aussi classé parmi le DML |
| DCL, langage de contrôle des données | Attribuer ou retirer des droits SQL | `GRANT`, `REVOKE` dans PostgreSQL et MySQL |
| TCL, langage de contrôle des transactions | Valider ou annuler un groupe d'opérations | `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

Une modification de structure peut aussi détruire des données. `DROP TABLE` retire une table et ses lignes, et supprimer une colonne efface les valeurs qu'elle contenait. Le [chapitre sur les migrations](/sql-orm/06-migrations-et-documentation/) explique comment préparer ces changements.

SQLite n'a pas de comptes SQL ni d'instructions `GRANT` et `REVOKE`. L'accès au fichier dépend notamment des permissions du système et du programme qui l'ouvre. Les autorisations de l'application restent à définir, par exemple pour savoir qui peut modifier un projet. La [liste des fonctionnalités SQL absentes de SQLite](https://www.sqlite.org/omitted.html) distingue ces mécanismes de ceux d'un SGBD serveur.

## Tables, lignes et colonnes

Une **table** regroupe des lignes de même structure. Dans `projects`, une **ligne** décrit un projet et une **colonne** décrit une propriété, comme son titre. La valeur de `title` pour le projet 1 est `Carnet du dev`.

Le **schéma** décrit cette structure, avec les noms, les types et les contraintes. Les données sont les lignes présentes à un instant donné. Changer le titre d'un projet modifie les données. Ajouter une colonne modifie le schéma.

Une table SQL n'a pas d'ordre de lecture garanti. La colonne `id` sert à identifier une ligne. Elle ne promet pas que les résultats arriveront dans l'ordre des identifiants. Une requête qui exige un ordre le demande avec `ORDER BY`.

## Le modèle de l'Atelier

Chaque projet a exactement un propriétaire. Un membre peut posséder plusieurs projets et contribuer à d'autres projets. Le rôle de contribution appartient au couple membre-projet. Un même membre peut être auteur sur un projet et relecteur sur un autre.

Le diagramme suivant représente les **tables relationnelles**. Ce n'est pas un MCD Merise. Les symboles près d'une table indiquent combien de ses lignes peuvent correspondre à une ligne de l'autre table.

```mermaid
erDiagram
    accDescr: Un membre possède zéro à plusieurs projets. Les contributions relient les membres aux projets avec un rôle. Les projets et les étiquettes sont reliés par project_tags.
    members ||--o{ projects : "possède"
    members ||--o{ contributions : "contribue"
    projects ||--o{ contributions : "reçoit"
    projects ||--o{ project_tags : "est étiqueté"
    tags ||--o{ project_tags : "classe"
    members {
        INTEGER id PK
        TEXT handle UK
        TEXT email UK
        INTEGER invited_by FK "facultatif"
        TEXT created_at
    }
    projects {
        INTEGER id PK
        INTEGER owner_id FK
        TEXT title
        TEXT status
        TEXT created_at
    }
    contributions {
        INTEGER member_id PK,FK
        INTEGER project_id PK,FK
        TEXT role
        TEXT since
    }
    tags {
        INTEGER id PK
        TEXT label UK
    }
    project_tags {
        INTEGER project_id PK,FK
        INTEGER tag_id PK,FK
    }
```

`||` signifie exactement un. `o{` signifie zéro à plusieurs. Chaque ligne de `contributions` concerne donc un membre et un projet, et chacun peut n'avoir aucune contribution. `members.invited_by`, absent des liens du dessin pour garder celui-ci lisible, référence aussi un membre.

## Clés et intégrité référentielle

Une **clé primaire** identifie chaque ligne de façon unique. `projects.id` est une clé primaire simple. Dans `contributions`, la clé est **composée** de `member_id` et `project_id`. Le même couple ne peut apparaître qu'une fois.

Une **clé étrangère** soumet une ou plusieurs colonnes à une référence vers une clé primaire ou une clé déclarée unique. `projects.owner_id` doit ici désigner un membre existant. Cette règle protège l'**intégrité référentielle**. Avec `NOT NULL`, le propriétaire est aussi obligatoire.

```sql
CREATE TABLE projects (
    id INTEGER PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'active', 'archived')),
    created_at TEXT NOT NULL
);
```

Cet extrait explique la table déjà créée par `schema.sql`. Il ne faut pas la créer une seconde fois. `ON DELETE RESTRICT` empêche de supprimer un membre tant qu'un projet le référence comme propriétaire.

Dans `contributions`, `ON DELETE CASCADE` supprime les contributions d'un projet supprimé. Pour les invitations, `ON DELETE SET NULL` retire la référence vers l'invitant supprimé. Ces choix expriment des règles différentes. Une cascade demande de vérifier quelles lignes disparaissent avec leur parent. Les [clés étrangères de SQLite](https://www.sqlite.org/foreignkeys.html) détaillent ces actions et leur activation par connexion.

## Traduire les associations

Un lien **un-à-plusieurs** se traduit ici par une clé étrangère du côté plusieurs. Un propriétaire peut porter plusieurs projets, donc `owner_id` se trouve dans `projects`.

Un lien **plusieurs-à-plusieurs** utilise une **table de liaison**. `project_tags` associe un projet à une étiquette. Sa clé `(project_id, tag_id)` empêche d'appliquer deux fois la même étiquette au même projet.

`contributions` est aussi une table de liaison, mais porte des propriétés supplémentaires. `role` et `since` décrivent la contribution, pas le membre seul ni le projet seul. Un ORM doit préserver ces propriétés quand il reconstruit les relations du code.

Un lien **un-à-un** demande une contrainte d'unicité sur la référence. Si une table `profiles` avait un `member_id` à la fois obligatoire et unique, chaque profil concernerait un membre et chaque membre aurait au plus un profil. Cela n'obligerait pas chaque membre à avoir un profil.

## Réduire les répétitions avec la normalisation

Si `projects` contenait une chaîne `"pedagogie,web"`, rechercher les projets portant l'étiquette `web` demanderait de découper du texte. Renommer une étiquette demanderait aussi de modifier de nombreuses lignes. Avec `tags` et `project_tags`, le libellé existe à un seul endroit et les associations sont explicites.

La **normalisation** organise les tables selon les dépendances entre leurs propriétés. On vise d'abord une valeur par cellule, puis des propriétés qui dépendent de toute la clé et pas d'une autre propriété non clé. Dans `contributions`, le rôle dépend du couple membre-projet. L'e-mail du membre reste dans `members`.

Ces règles correspondent aux premières formes normales dans les cas simples. Une **dénormalisation** peut stocker une donnée redondante pour une lecture particulière, par exemple un compteur de contributions. Il faut alors définir comment ce compteur reste cohérent quand une contribution change. Une optimisation mérite d'abord une observation du besoin.

## Types, absence de valeur et contraintes

Le schéma utilise `INTEGER` pour les identifiants et `TEXT` pour les titres et dates. SQLite associe un type de stockage à chaque valeur et une affinité aux colonnes des tables ordinaires. Déclarer `INTEGER` n'offre donc pas les mêmes garanties que dans tous les autres SGBD. Les tables `STRICT` renforcent les contrôles de types à partir de SQLite 3.37. La [documentation des types SQLite](https://www.sqlite.org/datatype3.html) explique cette différence.

Les dates du jeu d'essai sont des textes au format `YYYY-MM-DD HH:MM:SS`, utilisés ici comme dates UTC. Une application doit préciser son format et son fuseau, puis les conserver à l'écriture. Un texte libre ne valide pas à lui seul une date.

**NULL** indique une valeur absente ou inconnue selon le sens de la colonne. Pour `invited_by`, il signifie "aucun invitant renseigné". Il diffère de `0` et de la chaîne vide. Le [chapitre de lecture](/sql-orm/02-lire-et-joindre/) montre pourquoi `= NULL` ne convient pas pour le chercher.

Les contraintes du schéma ont des rôles distincts.

| Contrainte | Effet dans l'Atelier |
| --- | --- |
| `PRIMARY KEY` | Identifie un projet ou un couple de contribution |
| `NOT NULL` | Exige un titre, sans interdire une chaîne vide |
| `UNIQUE` | Interdit deux membres avec le même e-mail stocké |
| `REFERENCES` | Exige un propriétaire existant |
| `CHECK` | Restreint les statuts à `draft`, `active`, `archived` |
| `DEFAULT` | Fournit `draft` si l'insertion omet le statut |

`DEFAULT` n'est pas une validation. Une contrainte d'unicité sur l'e-mail ne vérifie pas son format et ne définit pas à elle seule une comparaison sans distinction de casse. La validation de la saisie et les contraintes de la base se complètent.

## À retenir

1. Une base relationnelle range les données dans des tables de lignes et de colonnes, et son schéma décrit leurs noms, leurs types et leurs contraintes.
2. Une clé primaire identifie chaque ligne d'une table, et une clé étrangère oblige une référence à désigner une ligne existante, ce qui protège l'intégrité référentielle.
3. Un lien plusieurs-à-plusieurs se traduit par une table de liaison, qui peut porter ses propres propriétés comme le rôle d'une contribution.
