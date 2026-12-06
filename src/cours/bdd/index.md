---
title: "Bases de données"
order: 0
status: draft
publishedAt: "2026-12-01"
updatedAt: "2026-12-06"
---

# Bases de données

Une application peut garder ses données dans une seule base relationnelle, dans plusieurs bases spécialisées, dans le navigateur de chaque personne ou dans une copie synchronisée avec un serveur. Ces choix décident de ce qui sera rapide, de ce qui sera pénible et de ce qui pourra être perdu. Ce cours aide à décrire le besoin d'un projet, à comparer les familles de bases et les façons de les déployer, puis à justifier un choix.

Le cours ne réapprend pas le SQL. Les requêtes, les jointures et les transactions vues depuis l'application sont dans le cours [SQL et ORM](/sql-orm/). La conception d'un modèle avec Merise est dans le chapitre [Données et Merise](/documentation/06-donnees-et-merise/). Ici, on regarde ce qui se passe autour de la base et à l'intérieur, juste assez pour comprendre les compromis.

## Comment lire un chapitre

Chaque chapitre s'ouvre sur une question à laquelle il répond. Il se termine par trois phrases à retenir. Si tu relis le cours plusieurs jours après une séance, commence par ces deux éléments : ils te diront si tu dois relire le reste.

Chaque chapitre se lit seul. Quand un chapitre renvoie à un autre, le renvoi ouvre une piste pour aller plus loin, et la lecture reste complète sans le suivre. Les sections intitulées **Exercice** proposent d'appliquer la méthode à une application de ton choix. Elles ne demandent aucun travail préparé à l'avance.

Les sections portent un niveau. Les sections **fondamentales** suffisent pour faire un choix argumenté sur un petit projet. Les sections d'**approfondissement** ajoutent des familles ou des mécanismes moins courants. Les sections **avancées** visent un public qui conçoit ou audite des systèmes plus importants. Une section sans mention est fondamentale.

## Le fil rouge

Les exemples reprennent **l'Atelier** du cours [SQL et ORM](/sql-orm/). Des membres portent des projets, y contribuent avec un rôle et leur associent des étiquettes. Les données de référence sont dans [seed.sql](/ressources/sql-orm/seed.sql). Chaque exemple rappelle ce dont il a besoin, donc il n'est pas nécessaire d'avoir suivi le cours SQL et ORM pour le comprendre.

Quand l'Atelier ne convient pas, par exemple pour des mesures de capteurs ou une recherche par ressemblance, le chapitre prend un petit exemple propre et le signale.
