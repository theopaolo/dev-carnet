---
title: "SQL et ORM"
order: 4.5
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# SQL et ORM

Une application conserve des données, les relie et les modifie sans perdre leurs règles. Ce cours part des tables et des requêtes SQL pour comprendre ce qu'un ORM prend en charge, puis comment vérifier ses requêtes, ses migrations et ses limites.

Le fil rouge est **l'Atelier**. Des membres portent des projets, y contribuent avec un rôle et leur associent des étiquettes. Les mêmes tables servent aux exemples SQL, à la comparaison des outils et aux exercices.

## Parcourir le cours

Les premiers chapitres construisent les bases SQL, avec les paramètres, les types et la validation. Les suivants expliquent les outils d'accès aux données et leur utilisation dans un projet. Les approfondissements sur les fenêtres et la récursivité peuvent attendre une seconde lecture.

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

Pour suivre le SQL, il suffit de savoir ouvrir un terminal et de disposer de SQLite 3.44 ou plus récent, comme dans la fiche SQL de référence. Cette version apporte notamment `concat_ws`, `string_agg` et le tri des arguments d'un agrégat. L'[atelier](/sql-orm/08-atelier/#preparer-la-base) explique comment charger les fichiers dans SQLite.

Les exemples exécutables sont en TypeScript et utilisent Node.js 26 avec son module `node:sqlite`. Node.js les exécute directement avec `node exemple.ts`, sans compilateur à installer pour cette exécution. Il retire les types sans les vérifier. Les exemples utilisant Zod, Kysely ou Drizzle précisent leurs dépendances et leur configuration séparément.

## Ressources

Télécharge ces trois fichiers dans un même dossier de travail neuf.

- [schema.sql](/ressources/sql-orm/schema.sql) crée les cinq tables, leurs contraintes et leurs index.
- [seed.sql](/ressources/sql-orm/seed.sql) ajoute les données fictives de référence.
- [verifier.ts](/ressources/sql-orm/verifier.ts) vérifie les résultats, les contraintes, les paramètres, les listes, les types, une transaction et une migration dans une base en mémoire. Il fonctionne sans dépendance supplémentaire.

Le jeu de référence contient 5 membres, 5 projets, 10 contributions, 6 étiquettes et 9 liens entre projets et étiquettes. Ines n'a aucun projet ni contribution. L'étiquette `sqlite` n'est utilisée par aucun projet. Ces absences font partie des exercices.

Chaque exemple de lecture part de ce jeu initial. Les exemples d'écriture sont isolés dans une transaction annulée ou dans une base en mémoire. Une modification faite dans une application réelle reste indépendante de ces exercices.

## Outils

Ces outils aident à explorer un schéma, à vérifier le SQL ou à valider les données du programme. Ils interviennent à des étapes différentes et peuvent se compléter.

| Outil | Usage dans le cours |
| --- | --- |
| [Azimutt](https://azimutt.app/) | Explorer les tables et leurs relations, concevoir un modèle et documenter le sens des données. |
| [Liam ERD](https://liambx.com/) | Générer et parcourir un diagramme interactif du schéma, puis le garder lié à la documentation du projet. |
| [SafeQL](https://safeql.dev/) | Vérifier les requêtes PostgreSQL écrites dans le code avec un plugin ESLint et en déduire les types des résultats. |
| [Kysely](https://kysely.dev/) | Construire des requêtes SQL en TypeScript avec des noms de colonnes, des paramètres et des résultats typés. |
| [PgTyped](https://pgtyped.dev/) | Écrire le SQL PostgreSQL puis générer les types TypeScript de ses paramètres et de ses résultats. |
| [Pydantic](https://pydantic.dev/) | Valider et convertir des données en Python à partir de modèles typés, comme Zod le fait dans les exemples TypeScript. |

Le chapitre [Migrations et documentation](/sql-orm/06-migrations-et-documentation/) explique ce qu'un diagramme doit montrer. [Typer ses requêtes sans ORM](/sql-orm/05-typer-sans-orm/) compare les outils de contrôle du SQL. La [documentation de Pydantic Validation](https://docs.pydantic.dev/latest/) présente la validation en Python.

## Relier les notions au reste du carnet

Le chapitre [Données et Merise](/documentation/06-donnees-et-merise/) explique comment documenter les règles et leurs modèles. Le pattern [Repository](/poo-patterns-frameworks/07-repository/) définit un contrat de persistance. Ici, on examine les tables, le SQL et les outils qui réalisent cette persistance.

Les noms des tables et colonnes restent en anglais pour correspondre au code. Le [lexique](/sql-orm/09-lexique/) donne les équivalents français et les définitions utilisées dans tout le cours.
