---
title: "Bases de données"
order: 0
status: draft
publishedAt: "2026-12-01"
updatedAt: "2026-12-06"
---

# Bases de données

Une application peut garder ses données dans une seule base relationnelle, dans plusieurs bases spécialisées, dans le navigateur de chaque personne ou dans une copie synchronisée avec un serveur. Ces choix décident de ce qui sera rapide, de ce qui sera pénible et de ce qui pourra être perdu. Ce cours aide à décrire le besoin d'un projet, à comparer les familles de bases et les façons de les déployer, puis à justifier un choix dans un ADR.

Le cours ne réapprend pas le SQL. Les requêtes, les jointures et les transactions vues depuis l'application sont dans le cours [SQL et ORM](/sql-orm/). La conception d'un modèle avec Merise est dans le chapitre [Données et Merise](/documentation/06-donnees-et-merise/). Ici, on regarde ce qui se passe autour de la base et à l'intérieur, juste assez pour comprendre les compromis.

## Comment lire un chapitre

Chaque chapitre s'ouvre sur une question à laquelle il répond. Il se termine par trois phrases à retenir. Si tu relis le cours plusieurs jours après une séance, commence par ces deux éléments : ils te diront si tu dois relire le reste.

Les sections portent un niveau. Les sections **fondamentales** suffisent pour faire un choix argumenté sur un petit projet. Les sections d'**approfondissement** ajoutent des familles ou des mécanismes moins courants. Les sections **avancées** visent un public qui conçoit ou audite des systèmes plus importants. Une section sans mention est fondamentale.

## Chapitres

| Chapitre | Question | État |
| --- | --- | --- |
| 1. [Décider avant de coder](/bdd/01-decider-avant-de-coder/) | Pourquoi le choix de la base se fait-il avant la première ligne de code ? | brouillon |
| 2. Ce que fait un moteur | Que se passe-t-il entre `INSERT` et une donnée vraiment enregistrée ? | à écrire |
| 3. [Décrire un besoin](/bdd/03-decrire-un-besoin/) | Quelles questions ton application posera-t-elle à ses données ? | brouillon |
| 4. [Les familles de bases](/bdd/04-familles-de-bases/) | Quelle famille répond facilement à tes questions, et laquelle y répond mal ? | brouillon |
| 5. Où vit la base | La base tourne-t-elle dans ton programme, sur un serveur ou dans le navigateur ? | à écrire |
| 6. Plusieurs copies des mêmes données | Que lis-tu juste après avoir écrit, quand les données existent en plusieurs exemplaires ? | à écrire |
| 7. Local-first et synchronisation | Pourquoi certaines applications ne te font jamais attendre le serveur ? | à écrire |
| 8. Les responsabilités | Qui sauvegarde, qui accède, qui efface, et combien cela coûte-t-il ? | à écrire |
| 9. Choisir et justifier | Comment transformer une comparaison en décision écrite ? | à écrire |

## Choisir un parcours

Le même cours sert à des formats différents. Les durées sont indicatives et seront précisées à mesure que les chapitres seront écrits.

- **Quelques heures.** Chapitres 1, 3 et 4 en version fondamentale, puis le mini-cas du chapitre 4.
- **Une journée.** Ajouter le chapitre 5 et la partie fondamentale du chapitre 7, puis rédiger un ADR court avec le chapitre 9.
- **Une semaine.** Tous les chapitres en version fondamentale, une conception avec Merise et un diagramme entité-relation, puis un ADR complet présenté à l'oral.
- **Public de master.** Le parcours d'une semaine avec les sections d'approfondissement et les sections avancées.

## Le fil rouge

Les exemples reprennent **l'Atelier** du cours [SQL et ORM](/sql-orm/). Des membres portent des projets, y contribuent avec un rôle et leur associent des étiquettes. Comme tu connais déjà ses tables, tu peux concentrer ton attention sur ce qui change d'une famille de bases à l'autre. Les données de référence sont dans [seed.sql](/ressources/sql-orm/seed.sql).

Quand l'Atelier ne convient pas, par exemple pour des mesures de capteurs ou une recherche par ressemblance, le chapitre prend un petit exemple propre et le signale.
