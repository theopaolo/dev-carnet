---
title: "SQL et ORM"
order: 4.5
publishedAt: "2026-10-30"
updatedAt: "2026-12-10"
theme: construire
summary: "Partir des tables et du SQL brut pour comprendre ce qu'un ORM automatise, vérifier ses requêtes, gérer ses migrations et repérer ses limites."
---

# SQL et ORM

Une application enregistre des données, les relie entre elles et les fait évoluer sans casser leurs règles. Ce cours part donc des tables et du SQL brut pour comprendre ce qu'un ORM automatise vraiment, puis pour apprendre à vérifier ses requêtes, gérer ses migrations et repérer ses limites.

Tout au long du parcours, les exemples s'appuient sur un même projet : **l'Atelier**. Des membres y créent des projets, contribuent à ceux des autres avec un rôle précis et les classent à l'aide d'étiquettes. Ces cinq tables servent autant aux exemples SQL qu'à la comparaison des outils et aux exercices.

## Parcourir le cours

Les premiers chapitres posent les bases de SQL, en incluant les requêtes paramétrées, les types et la validation des données. Les chapitres suivants présentent les outils qui relient le code à la base et montrent comment les intégrer dans un projet réel. Si tu découvres SQL, tu peux garder les fonctions de fenêtre et les requêtes récursives pour une seconde lecture.

1. [Comprendre le modèle relationnel](/sql-orm/01-modele-relationnel/)
2. [Lire et relier les données](/sql-orm/02-lire-et-joindre/)
3. [Écrire et protéger les données](/sql-orm/03-ecrire-et-proteger/)
4. [Valider les valeurs et leurs types](/sql-orm/03-types-et-validation/)
5. [Structurer des requêtes SQL](/sql-orm/04-sql-avance/)
6. [Choisir entre SQL, query builder et ORM](/sql-orm/05-sql-query-builder-orm/)
7. [Typer le SQL sans ORM](/sql-orm/05-typer-sans-orm/)
8. [Faire évoluer et documenter le schéma](/sql-orm/06-migrations-et-documentation/)
9. [Observer les performances et la concurrence](/sql-orm/07-performance-et-concurrence/)
10. [Pratiquer sur l'Atelier et sur son projet](/sql-orm/08-atelier/)
11. [Consulter le lexique](/sql-orm/09-lexique/)
12. [Retrouver la syntaxe et les dialectes dans l'aide-mémoire](/sql-orm/10-aide-memoire/)

## Préparer les exemples

Pour tester les requêtes SQL, il suffit d'un terminal et de SQLite 3.44 (ou une version plus récente), car cette version introduit `concat_ws`, `string_agg` ainsi que le tri des arguments dans un agrégat. L'[atelier](/sql-orm/08-atelier/#preparer-la-base) t'explique pas à pas comment charger les fichiers du cours dans SQLite.

De leur côté, les exemples en TypeScript s'appuient sur Node.js 26 et son module intégré `node:sqlite`. Tu peux les lancer directement avec `node exemple.ts`, sans installer de compilateur : Node.js retire simplement les annotations de type à la volée, sans les vérifier. Quand un exemple fait appel à Zod, Kysely ou Drizzle, ses dépendances et sa configuration sont précisées à part.

## Ressources

Télécharge ces trois fichiers dans un nouveau dossier de travail :

- [schema.sql](/ressources/sql-orm/schema.sql) crée les cinq tables de l'Atelier, avec leurs contraintes et leurs index.
- [seed.sql](/ressources/sql-orm/seed.sql) remplit ces tables avec les données fictives de référence.
- [verifier.ts](/ressources/sql-orm/verifier.ts) contrôle les résultats, les contraintes, les paramètres, les listes, les types, une transaction et une migration dans une base en mémoire, sans aucune dépendance externe.

Ce jeu de référence rassemble 5 membres, 5 projets, 10 contributions, 6 étiquettes et 9 associations entre projets et étiquettes. Deux cas vides y ont été glissés exprès pour les exercices : Ines ne possède aucun projet et ne participe à aucune contribution, tandis que l'étiquette `sqlite` n'est rattachée à aucun projet.

Tous les exemples de lecture partent de cet état initial. Quant aux exemples d'écriture, ils s'exécutent dans une transaction annulée ou dans une base en mémoire, pour ne pas altérer tes données de référence. Si tu testes des modifications dans un vrai projet à côté, elles restent donc indépendantes de ces exercices.

## Outils

Ces outils t'aident à explorer un schéma, à contrôler tes requêtes SQL ou à valider les données dans ton code. Comme ils interviennent à des étapes différentes, tu peux les combiner selon tes besoins.

| Outil | Usage dans le cours |
| --- | --- |
| [Azimutt](https://azimutt.app/) | Explorer les tables et leurs relations, concevoir un modèle et documenter le sens des données. |
| [Liam ERD](https://liambx.com/) | Générer et parcourir un diagramme interactif du schéma, puis le garder lié à la documentation du projet. |
| [SafeQL](https://safeql.dev/) | Vérifier les requêtes PostgreSQL écrites dans le code avec un plugin ESLint et en déduire les types des résultats. |
| [Kysely](https://kysely.dev/) | Construire des requêtes SQL en TypeScript avec des noms de colonnes, des paramètres et des résultats typés. |
| [PgTyped](https://pgtyped.dev/) | Écrire le SQL PostgreSQL puis générer les types TypeScript de ses paramètres et de ses résultats. |
| [Pydantic](https://pydantic.dev/) | Valider et convertir des données en Python à partir de modèles typés, comme Zod le fait dans les exemples TypeScript. |

Le chapitre [Migrations et documentation](/sql-orm/06-migrations-et-documentation/) précise ce qu'un bon diagramme doit montrer, tandis que [Typer ses requêtes sans ORM](/sql-orm/05-typer-sans-orm/) compare les outils qui vérifient le SQL. Si tu travailles en Python, la [documentation de Pydantic Validation](https://docs.pydantic.dev/latest/) couvre la même démarche de validation que Zod.

## Relier les notions au reste du carnet

Dans le reste du carnet, le chapitre [Données et Merise](/documentation/06-donnees-et-merise/) montre comment documenter les règles métier et leurs modèles, et le pattern [Repository](/poo-patterns-frameworks/07-repository/) décrit comment isoler l'accès aux données derrière une interface. Ici, on descend d'un cran pour voir comment fonctionnent les tables, le SQL et les outils qui enregistrent concrètement ces données.

Les noms des tables et des colonnes restent en anglais afin de correspondre exactement au code des exemples. Si un terme t'échappe, le [lexique](/sql-orm/09-lexique/) rassemble leurs équivalents français et toutes les définitions du cours.
