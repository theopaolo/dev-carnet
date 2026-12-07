---
title: "Où vit la base"
order: 5
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-07"
---

# Où vit la base

**Question du chapitre : la base tourne-t-elle dans ton programme, sur un serveur ou dans le navigateur ?**

Choisir une famille de bases ne suffit pas, car une même base relationnelle peut vivre dans un fichier à côté du programme, sur un serveur que ton équipe administre, chez un fournisseur ou directement dans le navigateur de chaque utilisateur. Cet emplacement détermine la vitesse des requêtes, ce qui se passe en cas de panne, qui s'occupe des sauvegardes et combien coûte un changement d'avis.

## La distance coûte du temps

Chaque requête fait un aller-retour entre le programme et la base, et sa durée dépend surtout de la distance qui les sépare. Voici des ordres de grandeur courants :

| Emplacement de la base | Durée d'un aller-retour |
| --- | --- |
| Dans le même programme, dans un fichier | quelques microsecondes |
| Sur un autre serveur du même centre de données | environ 0,5 milliseconde |
| Dans un centre de données d'un pays voisin, par exemple de Paris à Francfort | environ 10 millisecondes |
| De l'autre côté de l'Atlantique, de Paris à la côte est des États-Unis | environ 80 millisecondes |

Ces durées s'additionnent dès qu'une page envoie ses requêtes l'une après l'autre. Prenons une page de **La Fabrique** qui lance 10 requêtes successives. Si la base est dans le même centre de données, l'attente vaut 10 fois 0,5 milliseconde, soit 5 millisecondes. Si la base est de l'autre côté de l'Atlantique, elle grimpe à 10 fois 80 millisecondes, soit 800 millisecondes : la page met alors presque une seconde à s'afficher, avant même que la base ait commencé à travailler.

La règle est donc simple : il faut placer le programme près de sa base. Une base rapide installée loin de l'application donne toujours une application lente, et le problème des requêtes en cascade (appelé N+1) aggrave encore cet effet. Le cours SQL et ORM explique comment [repérer les requêtes N+1](/sql-orm/07-performance-et-concurrence/#reperer-les-requetes-n1).

## La base embarquée dans le programme

Une base embarquée est une bibliothèque chargée directement par le programme, qui range ses données dans un fichier local. SQLite pour le travail courant et DuckDB pour l'analyse en sont les deux exemples les plus répandus.

**Ce qu'elle apporte.** Comme il n'y a ni serveur à installer ni réseau entre le programme et les données, chaque requête prend quelques microsecondes et le déploiement se résume à un fichier. Pour un site de petite ou moyenne taille, SQLite tient souvent la charge sans difficulté, comme le montre le calcul du vote en direct dans le [chapitre sur le fonctionnement d'un moteur](/bdd/02-ce-que-fait-un-moteur/).

**Ce qu'elle limite.** La base vit sur une seule machine : si l'application tourne sur plusieurs serveurs, ils ne peuvent pas partager simplement le même fichier. De plus, SQLite ne traite qu'une seule écriture à la fois. Enfin, la sauvegarde demande un peu de soin, car copier le fichier pendant une écriture peut produire une copie corrompue. SQLite fournit pour cela la commande `VACUUM INTO` et une interface de sauvegarde dédiée.

**Quand la choisir.** Cette option convient à une application qui tourne sur un seul serveur, à une application de bureau ou mobile, à un outil en ligne de commande ou à une analyse de données menée sur ton poste.

## La base sur un serveur

Une base sur un serveur tourne comme un programme séparé, auquel les applications se connectent par le réseau. C'est le fonctionnement de PostgreSQL, MySQL et MariaDB.

**Ce qu'elle apporte.** Plusieurs serveurs d'application peuvent partager la même base. Elle gère aussi des comptes et des droits, si bien qu'un programme peut lire des données sans avoir le droit de les modifier. Plusieurs écritures s'exécutent en parallèle, et on peut copier la base sur d'autres machines pour résister à une panne, comme l'explique le [chapitre sur les copies multiples des données](/bdd/06-plusieurs-copies/).

**Ce qu'elle demande.** Quelqu'un doit installer le serveur, appliquer les mises à jour de sécurité, surveiller l'espace disque et organiser les sauvegardes. Chaque requête traverse le réseau, et le nombre de connexions simultanées reste limité : une application qui ouvre une connexion par visiteur atteint vite ce plafond. On place donc entre l'application et la base un **pool de connexions** (en anglais *connection pool*), qui réutilise un petit nombre de connexions déjà ouvertes.

**Quand la choisir.** Choisis cette option quand plusieurs programmes ou plusieurs serveurs partagent les mêmes données, ou quand l'application doit absorber de nombreuses écritures simultanées.

## La base gérée par un fournisseur

Une base gérée (on parle aussi de base *managée*) tourne sur un serveur administré par un fournisseur. Celui-ci s'occupe de l'installation, des mises à jour, des sauvegardes et de la surveillance, si bien que ton équipe se contente de s'y connecter. Supabase et Neon proposent du PostgreSQL géré, tout comme Scaleway, OVHcloud et Clever Cloud avec des centres de données en France.

**Ce qu'elle apporte.** Tu obtiens une base prête en quelques minutes, avec des sauvegardes automatiques et des mises à jour assurées par des spécialistes. Pour une petite équipe sans administrateur système, c'est souvent la solution la plus sûre.

**Ce qu'elle demande.** La facture augmente avec le volume et le trafic, et les conditions d'une offre gratuite peuvent changer du jour au lendemain. Les données sont aussi hébergées chez un tiers, ce qui soulève les questions de localisation et de données personnelles vues dans le cours [RGPD](/rgpd/). Enfin, certains fournisseurs ajoutent leurs propres fonctions, comme l'authentification ou des tâches déclenchées par la base : plus ton projet s'appuie dessus, plus il devient difficile de partir.

**Quand la choisir.** Cette option s'impose quand personne dans l'équipe ne veut administrer un serveur de base. Avant de t'engager, vérifie trois points : où les données sont hébergées, si tu peux tout exporter dans un format standard, et combien coûtera le service au volume prévu dans un an.

Certaines offres, dites *serverless*, mettent la base en veille quand personne ne l'utilise et la relancent à la première requête. Elles y parviennent en séparant le calcul du stockage : les données restent durablement dans un stockage indépendant, tandis que la machine qui exécute les requêtes s'allume à la demande. Le coût baisse pour un projet peu fréquenté, mais en échange, la première requête après une période de calme peut attendre plusieurs centaines de millisecondes le temps du redémarrage.

## La base dans le navigateur

Une base dans le navigateur stocke les données directement sur l'appareil de l'utilisateur. Les navigateurs proposent deux outils principaux : `localStorage`, qui garde de petites paires clé-valeur sous forme de texte, et **IndexedDB**, une vraie base clé-valeur avec des index et des transactions. On peut aussi faire tourner SQLite dans le navigateur, compilé en WebAssembly, en enregistrant ses données dans un espace de fichiers privé réservé au site.

**Ce qu'elle apporte.** Les lectures sont instantanées puisqu'elles ne passent pas par le réseau, l'application peut fonctionner hors connexion et les données restent sur l'appareil de l'utilisateur, ce qui est souvent un atout pour la confidentialité.

**Ce qu'elle limite.** Le navigateur peut effacer ces données à tout moment. Quand l'espace disque manque, il vide d'abord le stockage des sites qui n'ont pas demandé un stockage persistant avec `navigator.storage.persist()`. Safari va plus loin : il peut supprimer les données d'un site que l'utilisateur n'a pas ouvert depuis sept jours, sauf si ce site a été installé sur l'écran d'accueil. De plus, les données d'un navigateur ne se retrouvent pas sur un autre appareil. Une base dans le navigateur ne peut donc pas être la seule copie de données importantes, sauf si l'application les synchronise avec un serveur, comme le montre le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/).

**Quand la choisir.** Utilise-la comme copie locale d'une base serveur pour rendre l'interface plus réactive et permettre le travail hors connexion. Seule, elle convient uniquement à des données qu'on peut perdre sans dommage, comme des préférences d'affichage.

## La base répliquée près des utilisateurs

*Approfondissement*

Une base répliquée en périphérie conserve des copies de la base dans plusieurs centres de données, au plus près des utilisateurs. Turso, qui s'appuie sur une variante de SQLite, et Cloudflare D1 fonctionnent sur ce principe.

Les lectures sont rapides partout, puisqu'elles interrogent la copie la plus proche. Les écritures, elles, partent en général vers une copie principale unique avant de se propager aux autres. Un utilisateur à Tokyo lit donc très vite, mais il attend plus longtemps quand il écrit, et il peut brièvement relire une ancienne valeur juste après une écriture. Le [chapitre sur les copies multiples des données](/bdd/06-plusieurs-copies/) détaille ce compromis.

Cette approche convient à une application lue dans le monde entier et peu modifiée, comme un catalogue ou une documentation. Pour un projet local, comme le site d'une librairie ou d'une association de quartier, elle ajoute de la complexité sans gain visible.

## Comparer les emplacements

| Emplacement | Vitesse d'une requête | Qui administre | Hors connexion | Point de vigilance |
| --- | --- | --- | --- | --- |
| Embarquée | quelques microsecondes | l'équipe, très peu | possible sur l'appareil | une seule machine, une seule écriture à la fois |
| Serveur | environ une milliseconde au même endroit | l'équipe | non | mises à jour, sauvegardes, connexions |
| Gérée | comme un serveur | le fournisseur | non | coût, hébergement, dépendance au fournisseur |
| Navigateur | instantanée | personne | oui | effacement possible, un seul appareil |
| Répliquée en périphérie | rapide en lecture partout | le fournisseur | non | écritures plus lentes, relectures anciennes |

Un même projet combine souvent plusieurs emplacements. La Fabrique pourrait ainsi utiliser une base PostgreSQL gérée, hébergée en France, comme donnée source, et garder dans le navigateur une copie des projets que l'utilisateur consulte souvent.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds aux quatre questions suivantes :

1. Où l'application tourne-t-elle : sur un serveur, sur un téléphone, dans un navigateur, sur plusieurs serveurs ?
2. Quel emplacement de base choisirais-tu pour les données sources, et pourquoi ?
3. Une copie dans le navigateur serait-elle utile ? Pour quelles données ?
4. Si la base était de l'autre côté de l'Atlantique, combien de temps prendrait une page qui fait 6 requêtes successives ? Fais le calcul étape par étape.

**Éléments de réponse.** Pour la dernière question, 6 requêtes à environ 80 millisecondes chacune représentent 6 fois 80, soit 480 millisecondes d'attente dues uniquement à la distance.

## À retenir

1. Chaque aller-retour vers la base prend un temps qui dépend de la distance, donc il faut placer l'application près de sa base.
2. Une base embarquée est la plus rapide et la plus simple, une base sur un serveur se partage entre plusieurs programmes, et une base gérée confie l'administration à un fournisseur en échange d'un coût et d'une dépendance.
3. Une base dans le navigateur rend l'interface instantanée, mais le navigateur peut l'effacer : elle ne doit jamais être la seule copie de données importantes.
