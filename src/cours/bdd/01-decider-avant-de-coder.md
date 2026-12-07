---
title: "Décider avant de coder"
order: 1
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
---

# Décider avant de coder

**Question du chapitre : pourquoi choisir la base de données avant d'écrire la première ligne de code ?**

Quand on démarre un projet, on a envie d'ouvrir l'éditeur et de coder la première page, en remettant la base de données à plus tard. Pourtant, le code se réécrit facilement, alors que les données accumulées sont difficiles à déplacer. Ce chapitre explique pourquoi ces choix comptent dès le début, et lesquels peuvent au contraire attendre.

## Les données durent plus longtemps que le code

Imagine la boutique en ligne d'une librairie indépendante. La première version est codée en un mois. Deux ans plus tard, l'interface a été refaite deux fois et le serveur a changé de langage, mais les comptes clients et l'historique des commandes sont toujours là : les acheteurs veulent retrouver leurs factures et leurs anciens achats.

Le code n'est qu'une suite d'instructions. Si une version ne convient plus, on la remplace et l'ancienne disparaît. Les données, elles, forment une mémoire qu'on ne peut pas jeter : dès qu'on change d'avis, il faut les transformer, les déplacer et vérifier qu'on n'en a perdu aucune. C'est ce qu'on appelle une [migration](/sql-orm/06-migrations-et-documentation/).

L'**architecture des données** regroupe les choix qui définissent où ces données sont stockées, sous quelle forme, en combien d'exemplaires et avec quelles règles d'accès. On prend souvent ces décisions par défaut au début d'un projet, alors qu'elles pèsent sur toute sa durée de vie.

## Une même donnée vit à plusieurs endroits

On parle souvent de "la base" au singulier, mais une même information existe vite en plusieurs exemplaires. Prenons un exemple dans **La Fabrique**, la plateforme de projets présentée sur l'[accueil du cours](/bdd/) (son modèle est aussi détaillé dans [Comprendre le modèle relationnel](/sql-orm/01-modele-relationnel/)). Chloé vient de rejoindre le projet "Appli de covoiturage" comme designer :

```mermaid
flowchart LR
    accDescr: La contribution de Chloé part du navigateur, est enregistrée dans la base principale, puis copiée dans un cache, dans un index de recherche et dans une sauvegarde quotidienne.
    navigateur["Navigateur de Chloé<br/>affiche la contribution tout de suite"]
    base[("Base principale<br/>version de référence")]
    cache["Cache<br/>page du projet déjà calculée"]
    recherche["Index de recherche<br/>pour retrouver le projet"]
    sauvegarde["Sauvegarde quotidienne<br/>copie de secours"]
    navigateur --> base
    base --> cache
    base --> recherche
    base --> sauvegarde
```

Chaque copie supplémentaire pose une question concrète. Que se passe-t-il si Chloé perd sa connexion avant que la base reçoive sa contribution ? Pendant combien de temps la page du projet affiche-t-elle encore l'ancienne liste de contributeurs ? Si Chloé supprime son compte, faut-il aussi l'effacer des sauvegardes ?

Un petit projet n'a pas besoin de toutes ces copies. Mais dès qu'il en existe deux, il faut savoir laquelle sert de référence quand elles ne sont plus d'accord. Les chapitres sur [l'emplacement de la base](/bdd/05-ou-vit-la-base/), [les copies multiples](/bdd/06-plusieurs-copies/) et [la synchronisation](/bdd/07-local-first/) montrent comment gérer ces écarts.

## Données sources et données dérivées

Une **donnée source** est la version de référence : si on la perd, l'information disparaît pour de bon. Dans La Fabrique, la table des contributions est une donnée source, car rien d'autre n'indique que Chloé est designer sur ce projet.

Une **donnée dérivée** est calculée à partir des données sources : si on la perd, on perd du temps à la reconstruire, mais aucune information. Le nombre de contributeurs d'un projet, une page mise en cache ou un index de recherche sont des données dérivées.

Cette distinction guide trois décisions pratiques :

- On sauvegarde et on protège avant tout les données sources, dans une base fiable.
- On peut placer les données dérivées dans des systèmes plus rapides et moins sûrs, comme un cache en mémoire, puisqu'on sait les recalculer.
- Si deux copies se contredisent, la donnée source a toujours raison.

Une erreur classique consiste à ranger une donnée source dans un outil prévu pour des données dérivées. Par exemple, si une boutique stocke les paniers d'achat uniquement dans un cache en mémoire, tous les paniers disparaissent au premier redémarrage du serveur.

## Ce qui coûte cher à changer

Certains choix se corrigent en une après-midi, d'autres demandent des semaines de travail. En architecture logicielle, on appelle cela la [réversibilité](/architecture-logicielle/04-criteres/).

Une fois que l'application a de vrais utilisateurs, trois changements coûtent cher :

- **Changer de famille de base**, par exemple passer d'une base document à une base relationnelle, car il faut convertir toutes les données et réécrire la plupart des requêtes.
- **Déplacer les données sources**, par exemple passer d'un stockage dans le navigateur à un serveur, ce qui oblige à ajouter des comptes, de la synchronisation et une gestion des conflits.
- **Quitter un fournisseur** quand la base est hébergée sur un service qui ne permet pas d'exporter facilement les données.

À l'inverse, trois changements restent simples à faire plus tard :

- **Ajouter un cache ou un index de recherche**, puisqu'il s'agit de données dérivées.
- **Passer de SQLite à PostgreSQL**, tant que le code reste sur du SQL standard, car les données gardent la même structure.
- **Ajouter des colonnes ou des tables** au fil des besoins, à l'aide d'une migration.

**En pratique : réfléchis tôt aux choix difficiles à défaire, et remets les autres au moment où le besoin existe vraiment.** Une librairie de 800 clients n'a pas besoin d'une base répartie sur dix serveurs. Construire pour une charge qui n'arrivera peut-être jamais complique le projet dès le premier jour, alors qu'un choix simple reste plus facile à faire évoluer.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds à ces trois questions en une ou deux phrases chacune :

1. Quelles sont tes données sources ? Cite deux ou trois informations que ton application ne doit jamais perdre.
2. Quelles données dérivées pourrais-tu avoir ? Cite au moins une information qu'on peut recalculer.
3. Quel choix serait le plus coûteux à changer dans un an, et pourquoi ?

Exemple avec la librairie en ligne : les données sources sont le catalogue des livres et les commandes passées. Le chiffre d'affaires du mois et le classement des meilleures ventes sont des données dérivées, puisqu'on peut les recalculer à partir des commandes. Le choix le plus risqué serait de garder les commandes uniquement dans un fichier sur l'ordinateur du gérant : si la machine tombe en panne, tout l'historique disparaît.

## À retenir

1. Le code se remplace facilement, alors que les données doivent être transformées et déplacées sans perte.
2. Une donnée source est la version de référence à protéger, tandis qu'une donnée dérivée peut toujours être recalculée.
3. On réfléchit tôt aux choix difficiles à inverser (famille de base, emplacement, fournisseur) et on garde le reste simple tant que le besoin n'est pas là.
