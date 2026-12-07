---
title: "Bases de données"
order: 0
status: draft
publishedAt: "2026-12-01"
updatedAt: "2026-12-07"
---

# Bases de données

Une application peut stocker ses données dans une seule base relationnelle, les répartir entre plusieurs bases spécialisées, les laisser dans le navigateur de chaque utilisateur ou encore maintenir une copie locale synchronisée avec un serveur. Ce choix pèse vite sur la suite du projet, car il détermine ce qui restera rapide à lire, ce qui deviendra coûteux à faire évoluer et ce qui risque d'être perdu en cas de panne. Ce cours te montre comment décrire les besoins d'un projet, comparer les familles de bases et leurs modes de déploiement, puis justifier ta décision.

Ce cours ne revient pas sur la syntaxe SQL. Si tu veux travailler les requêtes, les jointures ou les transactions depuis ton code, commence plutôt par [SQL et ORM](/sql-orm/). Pour la modélisation avec Merise, tu trouveras les bases dans le chapitre [Données et Merise](/documentation/06-donnees-et-merise/). Ici, on regarde surtout ce qui se passe à l'intérieur du moteur et autour de la base, juste assez pour comprendre les compromis derrière chaque option.

## Projet exemple : La Fabrique

Pour rendre les comparaisons concrètes, la plupart des chapitres s'appuient sur un même exemple : **La Fabrique**, une plateforme collaborative fictive d'environ 200 membres. Chacun peut y créer un projet (comme "Appli de covoiturage" ou "Site de recettes"), rejoindre les projets des autres avec un rôle précis (auteur, designer, relecteur) et les classer avec des étiquettes.

```mermaid
erDiagram
    accTitle: Modèle de données de La Fabrique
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

Ce schéma reprend le modèle présenté dans [Comprendre le modèle relationnel](/sql-orm/01-modele-relationnel/) (où l'application s'appelle l'Atelier), avec les mêmes données d'essai dans [seed.sql](/ressources/sql-orm/seed.sql). Tu n'as rien à coder ni besoin d'avoir suivi le cours SQL et ORM pour lire la suite, car chaque exemple rappelle le contexte utile. Enfin, quand La Fabrique ne se prête pas à une notion particulière, par exemple pour des mesures de capteurs ou une recherche par ressemblance, le chapitre prend un exemple dédié.

## Pour aller plus loin

Une fois les bases du cours assimilées, trois lectures permettent d'approfondir le fonctionnement interne des moteurs, les systèmes distribués et la synchronisation :

- ***Designing Data-Intensive Applications* (2e édition, 2026)**, de Martin Kleppmann et Chris Riccomini (O'Reilly). C'est l'ouvrage de référence sur l'architecture des systèmes de données : modèles de données, moteurs de stockage (arbres B, arbres LSM, stockage en colonnes, index vectoriels), réplication, partitionnement, transactions, cohérence et systèmes *local-first*. La deuxième édition actualise l'ensemble avec les architectures *cloud native* (séparation du calcul et du stockage sur du stockage objet), les moteurs de synchronisation et les besoins liés à l'intelligence artificielle. Toutes les références citées dans le livre sont maintenues sur [ddia2-references](https://github.com/ept/ddia2-references).
- ***Database Internals* (2019)**, d'Alex Petrov (O'Reilly), pour plonger encore plus bas dans l'implémentation des moteurs de stockage sur disque et des algorithmes distribués.
- ***Local-first software: you own your data, in spite of the cloud* (2019)**, l'[article d'Ink & Switch](https://www.inkandswitch.com/local-first/) coécrit par Martin Kleppmann, Adam Wiggins, Peter van Hardenberg et Mark McGranaghan, qui fonde l'approche *local-first* et ses sept idéaux.
