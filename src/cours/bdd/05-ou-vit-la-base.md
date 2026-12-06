---
title: "Où vit la base"
order: 5
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-07"
---

# Où vit la base

**Question du chapitre : la base tourne-t-elle dans ton programme, sur un serveur ou dans le navigateur ?**

Choisir une famille de bases ne suffit pas. Une même base relationnelle peut vivre dans un fichier à côté du programme, sur un serveur que l'équipe administre, chez un fournisseur qui s'en occupe, ou dans le navigateur de chaque personne. Cet emplacement décide de la vitesse des requêtes, de ce qui arrive en cas de panne, de qui fait les sauvegardes et de ce que coûte un changement d'avis.

## La distance coûte du temps

Une requête vers une base fait un aller et retour entre le programme et la base. La durée de cet aller-retour dépend surtout de la distance. Voici des ordres de grandeur courants :

| Emplacement de la base | Durée d'un aller-retour |
| --- | --- |
| Dans le même programme, dans un fichier | quelques microsecondes |
| Sur un autre serveur du même centre de données | environ 0,5 milliseconde |
| Dans un centre de données d'un pays voisin, par exemple de Paris à Francfort | environ 10 millisecondes |
| De l'autre côté de l'Atlantique, de Paris à la côte est des États-Unis | environ 80 millisecondes |

Ces durées s'additionnent quand une page envoie ses requêtes l'une après l'autre. Prenons une page de l'Atelier qui fait 10 requêtes successives. Si la base est dans le même centre de données, l'attente vaut 10 fois 0,5 milliseconde, soit 5 millisecondes. Si la base est de l'autre côté de l'Atlantique, elle vaut 10 fois 80 millisecondes, soit 800 millisecondes. La page met alors presque une seconde à s'afficher, avant même que la base ait commencé à travailler.

La règle qui en découle est simple : le programme qui interroge la base doit être placé près d'elle. Une base rapide installée loin de l'application donne une application lente. Le problème des requêtes en cascade, appelé N+1, aggrave encore cet effet. Le cours SQL et ORM explique comment [repérer les requêtes N+1](/sql-orm/07-performance-et-concurrence/#reperer-les-requetes-n1).

## La base embarquée dans le programme

Une base embarquée est une bibliothèque chargée par le programme lui-même. Elle range ses données dans un fichier local. SQLite pour le travail courant et DuckDB pour l'analyse sont les deux exemples les plus répandus.

**Ce qu'elle apporte.** Il n'y a pas de serveur à installer ni de réseau entre le programme et les données, donc chaque requête prend quelques microsecondes. Le déploiement se résume à un fichier. Pour un site de petite ou moyenne taille, SQLite tient souvent la charge sans difficulté, comme le montre le calcul du vote en direct dans le [chapitre sur le fonctionnement d'un moteur](/bdd/02-ce-que-fait-un-moteur/).

**Ce qu'elle limite.** La base vit sur une seule machine. Si l'application tourne sur plusieurs serveurs, ils ne peuvent pas partager simplement le même fichier. SQLite accepte aussi un seul écrivain à la fois. Enfin, la sauvegarde demande un peu de soin : copier le fichier pendant qu'une écriture est en cours peut produire une copie abîmée. SQLite fournit pour cela la commande `VACUUM INTO` et une interface de sauvegarde dédiée.

**Quand la choisir.** Pour une application qui tourne sur un seul serveur, une application de bureau ou mobile, un outil en ligne de commande, ou une analyse de données faite sur un poste.

## La base sur un serveur

Une base sur un serveur fonctionne comme un programme séparé, auquel les applications se connectent par le réseau. PostgreSQL, MySQL et MariaDB fonctionnent ainsi.

**Ce qu'elle apporte.** Plusieurs serveurs d'application peuvent partager la même base. La base gère des comptes et des droits : un programme peut avoir le droit de lire sans avoir le droit de modifier. Plusieurs écrivains travaillent en même temps. La base peut être copiée sur d'autres machines pour résister à une panne, comme l'explique le [chapitre sur les copies multiples des données](/bdd/06-plusieurs-copies/).

**Ce qu'elle demande.** Quelqu'un doit installer le serveur, appliquer les mises à jour de sécurité, surveiller l'espace disque et organiser les sauvegardes. Chaque requête traverse le réseau. Le nombre de connexions simultanées est aussi limité : une application qui ouvre une connexion par visiteur atteint vite cette limite. On place alors entre l'application et la base un **groupement de connexions**, en anglais *connection pool*, qui réutilise un petit nombre de connexions.

**Quand la choisir.** Quand plusieurs programmes ou plusieurs serveurs partagent les mêmes données, ou quand l'application a besoin de nombreux écrivains simultanés.

## La base gérée par un fournisseur

Une base gérée est une base sur un serveur, administrée par un fournisseur. On parle aussi de base "managée". Le fournisseur installe, met à jour, sauvegarde et surveille. L'équipe se contente de se connecter. Supabase et Neon proposent du PostgreSQL géré. Scaleway, OVHcloud et Clever Cloud en proposent aussi, avec des centres de données en France.

**Ce qu'elle apporte.** Une base prête en quelques minutes, des sauvegardes automatiques et des mises à jour faites par des spécialistes. Pour une petite équipe sans administrateur, c'est souvent la solution la plus sûre.

**Ce qu'elle demande.** Le coût augmente avec le volume et le trafic, et une offre gratuite peut changer de conditions. Les données sont hébergées chez un tiers, ce qui pose les questions de juridiction et de données personnelles présentées dans le cours [RGPD](/rgpd/). Certains fournisseurs ajoutent des fonctions propres, comme l'authentification ou des fonctions déclenchées par la base. Plus le projet s'appuie sur ces fonctions, plus il devient difficile de partir.

**Quand la choisir.** Quand personne dans l'équipe ne veut administrer un serveur de base. Avant de choisir, vérifie trois points : l'endroit où les données sont hébergées, la possibilité d'exporter toutes les données dans un format standard, et le prix au volume prévu dans un an.

Certaines offres, dites *serverless*, arrêtent la base quand personne ne l'utilise et la relancent à la première requête. Le coût baisse pour un projet peu utilisé. En échange, la première requête après une période de calme peut attendre plusieurs centaines de millisecondes, le temps du redémarrage.

## La base dans le navigateur

Une base dans le navigateur garde les données sur l'appareil de la personne. Les navigateurs proposent deux stockages principaux. `localStorage` garde de petites paires de clé et de valeur, sous forme de texte. **IndexedDB** est une vraie base clé-valeur, avec des index et des transactions. Il est aussi possible de faire tourner SQLite dans le navigateur, compilé en WebAssembly, avec ses données dans un espace de fichiers privé du site.

**Ce qu'elle apporte.** Les lectures sont instantanées, sans réseau. L'application peut fonctionner hors connexion. Les données restent chez la personne, ce qui peut être un argument de confidentialité.

**Ce qu'elle limite.** Le navigateur peut effacer ces données. Quand l'espace disque manque, il libère d'abord le stockage des sites qui n'ont pas demandé un stockage persistant avec `navigator.storage.persist()`. Safari va plus loin : il peut effacer les données d'un site que la personne n'a pas utilisé pendant sept jours, sauf si le site a été installé sur l'écran d'accueil. Les données d'un navigateur ne se retrouvent pas non plus sur un autre appareil. Une base dans le navigateur ne peut donc pas être la seule copie de données importantes, sauf si l'application les synchronise avec un serveur. Le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/) montre comment.

**Quand la choisir.** Comme copie locale d'une base serveur, pour accélérer l'interface et permettre le travail hors connexion. Seule, pour des données que la personne peut perdre sans dommage, comme des préférences d'affichage.

## La base répliquée près des utilisateurs

*Approfondissement*

Une base répliquée en périphérie garde des copies de la base dans plusieurs centres de données, près des utilisateurs. Turso, qui s'appuie sur une variante de SQLite, et Cloudflare D1 suivent cette approche.

Les lectures sont rapides partout, puisqu'elles se font sur la copie la plus proche. Les écritures, elles, partent en général vers une copie principale unique, puis se propagent aux autres. Une personne à Tokyo lit vite, mais attend plus longtemps quand elle écrit, et peut brièvement relire une ancienne valeur après avoir écrit. Ce compromis est le sujet du [chapitre sur les copies multiples des données](/bdd/06-plusieurs-copies/).

Cette approche convient à une application lue dans le monde entier et peu modifiée, comme un catalogue ou une documentation. Pour un projet local, comme le site d'un lycée, elle ajoute de la complexité sans gain visible.

## Comparer les emplacements

| Emplacement | Vitesse d'une requête | Qui administre | Hors connexion | Point de vigilance |
| --- | --- | --- | --- | --- |
| Embarquée | quelques microsecondes | l'équipe, très peu | possible sur l'appareil | une seule machine, un seul écrivain |
| Serveur | environ une milliseconde au même endroit | l'équipe | non | mises à jour, sauvegardes, connexions |
| Gérée | comme un serveur | le fournisseur | non | coût, hébergement, possibilité de partir |
| Navigateur | instantanée | personne | oui | effacement possible, un seul appareil |
| Répliquée en périphérie | rapide en lecture partout | le fournisseur | non | écritures plus lentes, relectures anciennes |

Un même projet combine souvent plusieurs emplacements. L'Atelier pourrait utiliser une base PostgreSQL gérée, hébergée en France, comme source des données, et garder dans le navigateur une copie des projets que la personne consulte souvent.

## Exercice

Choisis une application que tu utilises ou que tu aimerais construire. Réponds aux questions suivantes.

1. Où l'application tourne-t-elle : sur un serveur, sur un téléphone, dans un navigateur, sur plusieurs serveurs ?
2. Quel emplacement de base choisirais-tu pour les données sources, et pourquoi ?
3. Une copie dans le navigateur serait-elle utile ? Pour quelles données ?
4. Si la base était de l'autre côté de l'Atlantique, combien de temps prendrait une page qui fait 6 requêtes successives ? Fais le calcul étape par étape.

Éléments de réponse pour la dernière question : 6 requêtes à environ 80 millisecondes chacune font 6 fois 80, soit 480 millisecondes d'attente due à la distance seule.

## À retenir

1. Chaque aller-retour vers la base coûte un temps qui dépend de la distance, donc l'application doit être placée près de sa base.
2. Une base embarquée est la plus rapide et la plus simple, une base sur un serveur se partage entre plusieurs programmes, et une base gérée confie l'administration à un fournisseur contre un coût et une dépendance.
3. Une base dans le navigateur rend l'interface instantanée, mais le navigateur peut l'effacer, donc elle ne doit pas être la seule copie de données importantes.
