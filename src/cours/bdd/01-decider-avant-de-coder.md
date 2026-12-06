---
title: "Décider avant de coder"
order: 1
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
---

# Décider avant de coder

**Question du chapitre : pourquoi le choix de la base se fait-il avant la première ligne de code ?**

Quand on commence un projet, on a envie d'ouvrir l'éditeur et de coder la première page. La base de données semble être un détail qu'on réglera plus tard. Ce chapitre montre pourquoi c'est l'inverse : le code se réécrit facilement, les données beaucoup moins. Il montre aussi ce qu'on peut laisser de côté au début, pour éviter de construire un système trop lourd.

| Section | Niveau | Durée indicative |
| --- | --- | --- |
| Les données durent plus longtemps que le code | fondamental | 10 min |
| Une même donnée vit à plusieurs endroits | fondamental | 10 min |
| Données sources et données dérivées | fondamental | 10 min |
| Ce qui coûte cher à changer | fondamental | 10 min |
| Mini-cas | fondamental | 10 min |

La version complète dure environ 50 minutes. Le calcul est le suivant : quatre sections de 10 minutes font 40 minutes, et le mini-cas en ajoute 10.

## Les données durent plus longtemps que le code

Imagine une application de tournois de jeux vidéo pour ton lycée. La première version est codée en un mois. Deux ans plus tard, l'interface a été refaite deux fois, le serveur a changé de langage, mais les résultats de tous les tournois passés sont toujours là. Les élèves veulent retrouver leur historique et leur classement.

Le code est une suite d'instructions. Si une version est mauvaise, on la remplace par une autre, et l'ancienne disparaît. Les données sont une mémoire. On ne peut pas les jeter quand on change d'avis : il faut les transformer, les déplacer et vérifier qu'aucune n'a été perdue ou abîmée en route. Le cours SQL et ORM appelle ce travail une [migration](/sql-orm/06-migrations-et-documentation/).

L'**architecture des données** désigne l'ensemble des choix qui décident où vivent les données, sous quelle forme, en combien d'exemplaires et qui peut y accéder. Ces choix sont pris tôt, souvent sans y penser, et ils pèsent sur tout le reste du projet.

## Une même donnée vit à plusieurs endroits

On parle souvent de "la base" comme d'un seul endroit. En pratique, une même donnée existe vite en plusieurs exemplaires. Prenons une contribution de l'Atelier : Chloé rejoint le projet "Typographie variable" comme designer.

```mermaid
flowchart LR
    accDescr: La contribution de Chloé part du navigateur, est enregistrée dans la base principale, puis copiée dans un cache, dans un index de recherche et dans une sauvegarde.
    navigateur["Navigateur de Chloé<br/>affiche la contribution tout de suite"]
    base[("Base principale<br/>la version qui fait foi")]
    cache["Cache<br/>page du projet déjà calculée"]
    recherche["Index de recherche<br/>pour retrouver le projet"]
    sauvegarde["Sauvegarde<br/>copie de la nuit"]
    navigateur --> base
    base --> cache
    base --> recherche
    base --> sauvegarde
```

Chacune de ces copies pose une question. Que se passe-t-il si Chloé perd sa connexion avant que la base ait reçu la contribution ? Combien de temps la page du projet affiche-t-elle l'ancienne liste de contributeurs ? Si Chloé demande la suppression de son compte, faut-il aussi l'effacer de la sauvegarde ?

Un petit projet n'a pas forcément toutes ces copies. Mais dès qu'il en a une deuxième, il faut savoir laquelle a raison quand elles ne disent pas la même chose. Les chapitres 5, 6 et 7 reviennent sur ces copies et sur la façon de les garder cohérentes.

## Données sources et données dérivées

Pour s'y retrouver, on distingue deux sortes de données.

Une **donnée source** est la version qui fait foi. Si elle est perdue, l'information est perdue. Dans l'Atelier, la table des contributions est une donnée source : rien d'autre ne permet de savoir que Chloé est designer sur ce projet.

Une **donnée dérivée** est calculée à partir des données sources. Si elle est perdue, on peut la recalculer. Le nombre de contributeurs d'un projet, la page mise en cache et l'index de recherche sont des données dérivées. Les perdre fait perdre du temps, mais aucune information.

Cette distinction a des conséquences très concrètes :

- Les données sources doivent être sauvegardées, protégées et modifiées avec soin. Ce sont elles qui justifient une base fiable.
- Les données dérivées peuvent vivre dans des systèmes plus rapides et moins sûrs, comme un cache en mémoire, parce qu'on sait les reconstruire.
- Quand deux copies se contredisent, c'est la donnée source qui a raison. Il faut donc toujours savoir où elle se trouve.

Une erreur fréquente consiste à garder une donnée source dans un système prévu pour des données dérivées. Par exemple, une application enregistre les paniers d'achat uniquement dans un cache en mémoire. Au premier redémarrage du serveur, tous les paniers disparaissent.

## Ce qui coûte cher à changer

Tous les choix ne se valent pas. Certains se changent en une après-midi, d'autres demandent des semaines. Le cours d'architecture logicielle appelle ce critère la [réversibilité](/architecture-logicielle/04-criteres/).

Voici ce qui coûte en général **cher** à changer une fois que le projet a des utilisateurs :

- La famille de la base principale, par exemple passer d'une base document à une base relationnelle. Il faut transformer toutes les données et réécrire une grande partie des requêtes.
- L'endroit où vivent les données sources, par exemple passer d'un stockage dans le navigateur à un serveur. Il faut ajouter des comptes, de la synchronisation et gérer les conflits.
- Le fournisseur, quand la base est un service hébergé sans export complet des données.

Voici ce qui coûte en général **peu** à changer :

- L'ajout d'un cache ou d'un index de recherche, puisque ce sont des données dérivées.
- Le passage de SQLite à PostgreSQL, si le code s'en tient à du SQL standard. Le travail existe, mais les données gardent la même forme.
- L'ajout de colonnes ou de tables, avec une migration.

On en tire une règle de travail. **Les choix coûteux à changer méritent d'être réfléchis et écrits dès le départ. Les choix peu coûteux peuvent attendre d'en avoir besoin.**

La seconde moitié de la règle compte autant que la première. Un lycée de 800 élèves n'a pas besoin d'une base répartie sur dix serveurs. Préparer une charge qui n'arrivera peut-être jamais ajoute de la complexité tout de suite, pour un bénéfice incertain. Choisir simple, c'est souvent garder la possibilité de changer plus tard.

## Mini-cas

Pour ton cas, réponds à ces trois questions en une ou deux phrases chacune.

1. Quelles sont tes données sources ? Cite les deux ou trois informations que ton application ne doit jamais perdre.
2. Quelles données dérivées pourrais-tu avoir ? Cite au moins une information qu'on pourrait recalculer.
3. Quel choix serait le plus coûteux à changer dans un an, et pourquoi ?

Voici un exemple pour l'application de tournois. Les données sources sont les inscriptions et les scores de chaque match. Le classement général est une donnée dérivée, puisqu'on peut le recalculer à partir des scores. Le choix le plus coûteux serait de stocker les scores seulement sur le téléphone de l'organisateur : le jour où il le perd, l'historique disparaît.

## À retenir

1. Le code se remplace, mais les données se transforment et se déplacent, ce qui rend les choix de base plus difficiles à défaire.
2. Une donnée source est la version qui fait foi, et une donnée dérivée peut être recalculée à partir d'elle.
3. On réfléchit tôt aux choix coûteux à changer, et on remet à plus tard ceux qu'on pourra ajouter quand le besoin sera réel.
