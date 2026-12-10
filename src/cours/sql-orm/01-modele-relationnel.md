---
title: "Comprendre le modèle relationnel"
order: 1
publishedAt: "2026-10-30"
updatedAt: "2026-12-10"
---

# Comprendre le modèle relationnel

Dans l'Atelier, l'application doit retrouver le propriétaire d'un projet, ses contributeurs et ses étiquettes. On pourrait tout ranger dans un simple fichier JSON, mais dès que plusieurs écrans ou programmes modifient ces données, garantir leur cohérence devient vite fragile. Une base relationnelle répond à ce problème en organisant l'information en tables et en faisant respecter des règles communes à tout programme qui y accède.

## Base de données, SGBD et SQL

Une **base de données** est un ensemble organisé d'informations conservées dans la durée. Pour la manipuler, on passe par un **SGBD** (système de gestion de base de données), le logiciel qui stocke les données, exécute les requêtes et vérifie les contraintes. SQLite et PostgreSQL sont deux SGBD relationnels très répandus.

**SQL** (*Structured Query Language*) est le langage qui sert à définir ces tables et à y lire ou modifier des données. Sa particularité est d'être déclaratif : dans une requête, tu décris le résultat que tu veux obtenir, et c'est le moteur de la base qui choisit la meilleure façon de le calculer.

SQLite et PostgreSQL partagent le même langage SQL, mais ils ne s'utilisent pas de la même manière. SQLite s'intègre directement dans ton programme comme une bibliothèque et enregistre toute la base dans un simple fichier, tandis que PostgreSQL tourne habituellement comme un serveur indépendant auquel les applications se connectent. Leurs types, leurs fonctions et certaines commandes diffèrent donc légèrement. Dans ce cours, tous les exemples SQL visent SQLite, sauf mention contraire. Tu peux consulter la [documentation du langage SQLite](https://www.sqlite.org/lang.html) pour vérifier les détails de ce dialecte.

## Distinguer les familles d'instructions

Dans les documentations et les journaux de requêtes, les instructions SQL sont souvent classées en cinq familles selon leur rôle. Tu verras parfois `SELECT` rangé dans le DML plutôt que dans une famille à part, car les auteurs ne s'accordent pas tous sur ce découpage.

| Famille | Rôle | Exemples |
| --- | --- | --- |
| DDL, langage de définition des données | Créer ou modifier la structure | `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE` |
| DML, langage de manipulation des données | Ajouter, modifier ou supprimer des lignes | `INSERT`, `UPDATE`, `DELETE` |
| DQL, langage d'interrogation des données | Lire des résultats | `SELECT`, aussi classé parmi le DML |
| DCL, langage de contrôle des données | Attribuer ou retirer des droits SQL | `GRANT`, `REVOKE` dans PostgreSQL et MySQL |
| TCL, langage de contrôle des transactions | Valider ou annuler un groupe d'opérations | `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

Modifier la structure d'une table n'est pas sans risque, car cette opération peut aussi détruire des données. Par exemple, `DROP TABLE` supprime à la fois la table et toutes ses lignes, et retirer une colonne efface sans retour possible les valeurs qu'elle contenait. Le [chapitre sur les migrations](/sql-orm/06-migrations-et-documentation/) montre comment préparer ces changements sans rien perdre.

Côté droits d'accès, SQLite ne gère ni comptes SQL ni instructions `GRANT` et `REVOKE`, puisque toute la base tient dans un fichier : l'accès dépend avant tout des permissions du système d'exploitation et du programme qui ouvre ce fichier. C'est donc ton application qui décide qui a le droit de modifier un projet. La [liste des fonctionnalités SQL absentes de SQLite](https://www.sqlite.org/omitted.html) détaille ce qui distingue SQLite d'un SGBD serveur.

## Tables, lignes et colonnes

Une **table** rassemble des enregistrements qui partagent tous la même structure. Dans `projects`, chaque **ligne** représente un projet et chaque **colonne** porte une de ses propriétés, comme son titre : pour le projet 1, la colonne `title` vaut `Carnet du dev`.

Il faut bien distinguer le **schéma** des **données**. Le schéma décrit le plan des tables (leurs noms, leurs colonnes, leurs types et leurs contraintes), alors que les données correspondent aux lignes stockées à un instant donné. Renommer un projet modifie donc les données, tandis qu'ajouter une colonne modifie le schéma.

Contrairement à un tableau en mémoire, une table SQL ne garantit aucun ordre de lecture. Même si une colonne `id` identifie chaque ligne par un numéro croissant, le moteur ne promet pas de renvoyer les résultats dans cet ordre : dès que l'ordre d'affichage compte, il faut l'exiger avec `ORDER BY`.

## Le modèle de l'Atelier

Dans l'Atelier, chaque projet a exactement un propriétaire, mais un membre peut posséder plusieurs projets et contribuer à ceux d'autres membres. Le rôle ne dépend pas du membre seul, mais du couple membre-projet : une même personne peut ainsi être auteur sur un projet et relecteur sur un autre.

Le diagramme suivant montre les cinq **tables relationnelles** du projet. Les symboles placés aux extrémités des traits indiquent combien de lignes d'une table peuvent correspondre à une ligne de l'autre.

```mermaid
erDiagram
    accTitle: Modèle relationnel de l'Atelier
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

Sur ce schéma, `||` signifie "exactement un" et `o{` signifie "zéro à plusieurs". Chaque ligne de `contributions` relie donc exactement un membre à exactement un projet, tandis qu'un membre ou un projet peut très bien n'avoir aucune contribution. Pour ne pas surcharger le dessin, le lien de `members.invited_by` n'est pas tracé, mais cette colonne référence elle aussi un autre membre.

## Clés et intégrité référentielle

Une **clé primaire** identifie chaque ligne de manière unique dans sa table. Dans `projects`, la colonne `id` forme une clé primaire simple. Dans `contributions`, la clé est **composée** de `member_id` et `project_id`, ce qui garantit qu'un même couple membre-projet ne peut apparaître qu'une seule fois.

Une **clé étrangère** relie une ou plusieurs colonnes à une clé primaire (ou à une colonne déclarée unique) d'une autre table. Ici, `projects.owner_id` doit obligatoirement pointer vers un membre qui existe dans `members` : c'est cette règle qui protège l'**intégrité référentielle** et empêche les projets orphelins. En ajoutant `NOT NULL`, on interdit aussi de créer un projet sans propriétaire.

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

Cet extrait montre comment la table `projects` est déjà définie dans `schema.sql` (inutile de l'exécuter une seconde fois). La clause `ON DELETE RESTRICT` empêche de supprimer un membre tant qu'au moins un projet le désigne comme propriétaire.

On ne choisit pas la même réaction pour toutes les relations. Dans `contributions`, `ON DELETE CASCADE` efface automatiquement toutes les contributions d'un projet quand on supprime ce projet, ce qui oblige à bien vérifier quelles lignes disparaissent par ricochet. Pour les invitations, `ON DELETE SET NULL` se contente de vider `invited_by` si l'invitant quitte la plateforme, afin de conserver le compte du membre invité. La documentation sur les [clés étrangères de SQLite](https://www.sqlite.org/foreignkeys.html) détaille ces comportements et rappelle qu'il faut les activer sur chaque connexion.

## Traduire les associations

Pour traduire un lien **un-à-plusieurs**, on place la clé étrangère du côté "plusieurs". Comme un membre peut posséder plusieurs projets mais qu'un projet n'a qu'un seul propriétaire, c'est la table `projects` qui porte la colonne `owner_id`.

Un lien **plusieurs-à-plusieurs** passe par une **table de liaison**. Ainsi, `project_tags` relie les projets aux étiquettes, et sa clé primaire `(project_id, tag_id)` empêche de coller deux fois la même étiquette sur le même projet.

La table `contributions` joue aussi ce rôle de liaison, mais elle porte en plus ses propres colonnes : `role` et `since` caractérisent la participation d'un membre à un projet, et non le membre ou le projet pris séparément. Quand un ORM reconstruit ces relations dans ton code, il doit donc exposer cette table intermédiaire au lieu de la cacher.

Enfin, un lien **un-à-un** s'obtient en ajoutant une contrainte d'unicité sur la clé étrangère. Si on créait une table `profiles` avec un `member_id` obligatoire et unique, chaque profil appartiendrait à un seul membre et chaque membre aurait au plus un profil, sans pour autant obliger chaque membre à en posséder un.

## Réduire les répétitions avec la normalisation

Imagine que `projects` stocke les étiquettes dans une simple chaîne comme `"pedagogie,web"`. Pour trouver tous les projets liés à `web`, il faudrait fouiller dans du texte, et renommer une étiquette obligerait à mettre à jour toutes les lignes concernées au risque d'en oublier. En passant par `tags` et `project_tags`, chaque libellé n'est stocké qu'à un seul endroit et chaque lien est explicite.

C'est tout l'objectif de la **normalisation** : répartir les colonnes dans les bonnes tables selon ce dont elles dépendent vraiment. On commence par ne mettre qu'une seule valeur par cellule, puis on vérifie que chaque colonne dépend de toute la clé primaire, et non d'une autre colonne ordinaire. Dans `contributions`, le rôle dépend bien du couple membre-projet, alors que l'e-mail ne dépend que du membre et reste donc dans `members`.

Ces principes couvrent les premières formes normales dans les cas simples. Il arrive toutefois qu'on choisisse une **dénormalisation** volontaire pour accélérer une lecture fréquente, par exemple en stockant un compteur de contributions directement sur le projet. En contrepartie, il faut maintenir ce compteur à jour à chaque ajout ou suppression de contribution : mieux vaut donc mesurer un vrai besoin avant d'introduire cette complexité.

## Types, absence de valeur et contraintes

Dans notre schéma, les identifiants utilisent le type `INTEGER`, tandis que les titres et les dates utilisent `TEXT`. Attention toutefois à une particularité de SQLite : dans une table ordinaire, le type d'une colonne n'est qu'une préférence (une *affinité*), car chaque valeur garde son propre type de stockage. Déclarer `INTEGER` n'offre donc pas le même verrou qu'avec PostgreSQL. Depuis SQLite 3.37, le mot-clé `STRICT` permet d'imposer un contrôle de type rigoureux, comme l'explique la [documentation des types SQLite](https://www.sqlite.org/datatype3.html).

Les dates du jeu de données sont enregistrées sous forme de texte au format `YYYY-MM-DD HH:MM:SS`, en temps universel (UTC). Comme une colonne `TEXT` accepte n'importe quelle chaîne, c'est à ton application de fixer ce format et ce fuseau horaire, puis de les vérifier avant d'écrire en base.

En SQL, **NULL** marque une valeur absente ou inconnue. Dans la colonne `invited_by`, il signifie simplement "aucun invitant renseigné" et ne doit pas être confondu avec `0` ni avec une chaîne vide. Le [chapitre de lecture](/sql-orm/02-lire-et-joindre/) explique pourquoi écrire `= NULL` ne fonctionne pas quand on veut filtrer ces lignes.

Chaque contrainte du schéma joue un rôle bien précis :

| Contrainte | Effet dans l'Atelier |
| --- | --- |
| `PRIMARY KEY` | Identifie un projet ou un couple de contribution |
| `NOT NULL` | Exige un titre, sans interdire une chaîne vide |
| `UNIQUE` | Interdit deux membres avec le même e-mail stocké |
| `REFERENCES` | Exige un propriétaire existant |
| `CHECK` | Restreint les statuts à `draft`, `active`, `archived` |
| `DEFAULT` | Fournit `draft` si l'insertion omet le statut |

Garde en tête que `DEFAULT` fournit une valeur par défaut, mais ne valide rien. De même, une contrainte `UNIQUE` sur `email` ne vérifie pas que l'adresse est bien formée et ne règle pas seule la question des majuscules et minuscules. Les contrôles dans ton code et les contraintes de la base se complètent, sans pouvoir se remplacer l'un l'autre.
