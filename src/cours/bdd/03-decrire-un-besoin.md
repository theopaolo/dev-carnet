---
title: "Décrire un besoin"
order: 3
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-08"
---

# Décrire un besoin

**Question du chapitre : que faut-il clarifier avant de choisir une base de données ?**

Quand on démarre un projet, le réflexe est souvent de comparer des noms de produits : PostgreSQL, MongoDB, SQLite, Redis. C'est prendre le problème à l'envers. Deux applications qui stockent exactement les mêmes informations, par exemple des clients et des commandes, peuvent avoir besoin de systèmes de données radicalement différents selon ce qu'elles en font. Avant de regarder les outils, il faut comprendre les usages, les volumes, les garanties attendues et les contraintes qui entourent le projet.

## Partir des utilisateurs et de leurs actions

Avant de dessiner la moindre table, il faut comprendre qui utilise l'application et ce que chacun vient y faire. La première étape consiste donc à recenser les utilisateurs, leurs actions concrètes, puis à traduire ces actions en questions précises posées aux données. Si le projet dispose déjà de *user stories* (voir [Stories et backlog](/stories-backlog/)), elles constituent un excellent point de départ.

Dans **La Fabrique**, trois usages suffisent à poser les bases de la réflexion :

- Un membre crée un projet, en rejoint un autre et retrouve l'ensemble de ses contributions. Côté données, l'application doit lister les projets d'un membre avec son rôle dans chacun.
- Un visiteur parcourt les projets publics et fait une recherche par mot-clé. Côté données, il faut retrouver rapidement un projet à partir de son titre ou de ses étiquettes.
- L'équipe d'animation suit l'activité globale du site. Côté données, elle doit compter le nombre de projets actifs mois par mois.

Inutile de recenser toutes les fonctionnalités secondaires : cinq à huit requêtes clés suffisent. Au-delà, les cas marginaux brouillent la comparaison et empêchent de voir quelles contraintes dominent réellement l'architecture.

## Distinguer lectures, écritures, OLTP et OLAP

Toutes les applications ne sollicitent pas leur base de la même manière, et ce profil d'accès oriente fortement les choix techniques.

Dans La Fabrique, si 200 membres ouvrent 30 pages par jour et effectuent 2 modifications, la base traite environ 6 000 lectures pour 400 écritures quotidiennes, soit un rapport d'environ 15 lectures pour 1 écriture. À l'opposé, une messagerie instantanée ou des capteurs qui envoient une mesure toutes les dix secondes écrivent presque en continu pour très peu de lectures. Quand une application lit beaucoup, elle tire parti des index et des caches. Quand elle écrit beaucoup, chaque index ajouté devient un coût sur chaque insertion. Inutile de chercher un chiffre exact : seul l'ordre de grandeur compte (des centaines, des milliers ou des millions d'opérations par jour).

Au-delà du simple rapport entre lectures et écritures, l'ingénierie des données distingue deux grandes catégories de charge de travail :

- Le traitement transactionnel, ou **OLTP** (*Online Transaction Processing*), correspond au travail quotidien d'une application face à ses utilisateurs. Les requêtes sont très fréquentes, lisent ou modifient un petit nombre de lignes précises (afficher une fiche projet, enregistrer une réservation) et doivent répondre en quelques millisecondes.
- Le traitement analytique, ou **OLAP** (*Online Analytical Processing*), consiste au contraire à parcourir des millions de lignes pour en tirer des statistiques, des tendances ou des rapports (calculer l'évolution des ventes par région sur cinq ans). Les requêtes sont moins nombreuses, mais chacune déplace un volume considérable de données.

Mélanger les deux sur la même base finit souvent par poser problème à grande échelle : une lourde requête analytique qui parcourt des années d'historique peut saturer le disque et ralentir les actions courantes des utilisateurs connectés au même moment.

## Estimer le volume réel, jusqu'aux entrepôts et lacs de données

On surestime presque toujours la taille d'une base de données. Dans La Fabrique, 10 000 lignes de contributions d'une centaine d'octets pèsent 1 mégaoctet, soit environ 3 mégaoctets en comptant large pour les index et la structure interne. C'est moins qu'une seule photo prise avec un téléphone. Même 50 capteurs envoyant une mesure de 30 octets toutes les 10 secondes ne représentent que 4,7 gigaoctets par an, pour environ 158 millions de mesures.

Dans les deux cas, tout tient sans difficulté sur un simple ordinateur portable. Les vrais problèmes de volume, ceux qui obligent à répartir les données sur plusieurs serveurs, apparaissent bien au-delà, à partir de plusieurs centaines de gigaoctets ou de téraoctets. En dessous de ce seuil, le volume brut ne devrait pas dicter ton choix de base.

Une exception fréquente concerne les fichiers lourds (images, vidéos, PDF, enregistrements audio). On les range rarement dans la base elle-même : ils vivent dans un espace de stockage dédié (disque ou stockage objet), et la base ne conserve que leur adresse et leurs métadonnées.

En revanche, lorsqu'une organisation grandit et accumule des téraoctets issus de plusieurs applications (boutique en ligne, facturation, journaux d'activité, capteurs), une seule base ne suffit plus. Deux architectures complémentaires apparaissent alors pour l'analyse et l'intelligence artificielle :

- L'**entrepôt de données** (*data warehouse*) rassemble des copies nettoyées et structurées issues des différentes bases **OLTP**, afin d'exécuter des requêtes analytiques **OLAP** et d'alimenter des tableaux de bord sans perturber les applications en production.
- Le **lac de données** (*data lake*) va plus loin en stockant massivement des données brutes dans tous leurs formats (journaux, JSON, fichiers Parquet, textes, images, audio) sur du stockage objet, sans imposer de schéma rigide à l'entrée. C'est devenu le socle courant des projets de *machine learning* et d'intelligence artificielle, qui ont besoin de vastes corpus hétérogènes pour entraîner des modèles ou construire des moteurs de recherche sémantique.

```mermaid
flowchart LR
    accTitle: Des bases applicatives vers l'entrepôt et le lac de données
    accDescr: Plusieurs bases OLTP alimentent d'un côté un entrepôt de données structuré pour l'analyse OLAP et les tableaux de bord, et de l'autre un lac de données brutes utilisé pour le machine learning et l'IA.
    app1[("Base OLTP<br/>Commandes")]
    app2[("Base OLTP<br/>Comptes")]
    logs["Fichiers, images,<br/>journaux bruts"]
    dw[("Entrepôt de données<br/>Data warehouse")]
    dl[("Lac de données<br/>Data lake")]
    bi["Tableaux de bord<br/>et analyse OLAP"]
    ia["Modèles IA<br/>et machine learning"]
    app1 --> dw
    app2 --> dw
    app1 --> dl
    app2 --> dl
    logs --> dl
    dw --> bi
    dl --> ia
```

Un premier projet web n'a besoin ni d'un entrepôt ni d'un lac de données, mais connaître cette frontière évite de demander à une base transactionnelle ce qu'elle n'est pas faite pour encaisser.

## Cohérence forte ou cohérence faible

Dès qu'une donnée existe en plusieurs exemplaires (dans un cache, sur une réplique de lecture ou sur l'appareil d'un utilisateur), une question se pose : quand une copie est modifiée, à quel moment les autres doivent-elles refléter ce changement ?

- Un système en **cohérence forte** garantit que toute lecture reflète immédiatement les modifications précédentes intervenues sur n'importe quelle copie. De l'extérieur, toutes les copies se comportent comme s'il n'existait qu'une seule base toujours à jour.
- Un système en **cohérence faible** (souvent appelée cohérence à terme, ou *eventual consistency*) garantit seulement que les modifications finiront par se propager à toutes les copies au bout d'un certain temps : entre-temps, une lecture peut encore renvoyer une version légèrement ancienne.

En pratique, le choix se fait donnée par donnée plutôt que pour toute l'application. Que le nombre de vues d'un projet ou la liste publique des projets affiche quelques secondes de retard ne gêne personne : une cohérence faible suffit et permet d'utiliser des caches rapides. En revanche, on ne peut pas vendre deux fois la dernière place d'un concert ni attribuer deux fois le même créneau chez un médecin. Pour un stock, un solde bancaire, une réservation ou un paiement, la cohérence forte est indispensable, même si elle oblige les copies à se coordonner et coûte plus cher en temps de réponse.

## Prévoir le fonctionnement hors connexion

Une autre question pèse très lourd sur l'architecture : l'application doit-elle continuer à fonctionner sans connexion internet ? Ce n'est pas un cas marginal. Pense à des équipes médicales ou humanitaires qui interviennent dans des zones de crise où l'infrastructure réseau est faible ou coupée, à des équipages de cabine en plein vol, ou encore à des techniciens et naturalistes qui travaillent sur le terrain sans couverture mobile.

Si le fonctionnement hors connexion est requis, les données ne peuvent plus vivre uniquement sur un serveur distant. Une copie utilisable doit exister directement sur l'appareil de chaque utilisateur, puis se synchroniser avec un serveur dès que le réseau revient. Cette approche porte le nom de **[local-first](/bdd/07-local-first/)**.

Dès que deux appareils peuvent modifier la même donnée séparément sans se voir, des conflits de fusion deviennent inévitables au retour de la connexion. L'architecture doit alors intégrer un moteur de synchronisation capable de réconcilier ces historiques divergents, en s'appuyant selon les cas sur des règles métier côté serveur ou sur des types de données répliqués sans conflit, abrégés **[CRDT](/bdd/07-local-first/#les-crdt)** (*conflict-free replicated data types*).

## Au-delà de la technique : droit, organisation et budget

L'architecture des données ne répond pas seulement à des objectifs techniques. Elle dépend aussi du cadre légal et des réalités humaines de l'organisation qui fait vivre le projet.

Dès qu'une application enregistre des informations sur des personnes (noms, adresses e-mail, trajets, données de santé), la réglementation influence directement les choix d'ingénierie. En Europe, le [RGPD](/rgpd/) accorde aux utilisateurs des droits précis, comme celui de faire effacer leurs données sur demande. Ce principe juridique soulève des défis techniques très concrets : comment garantir qu'un compte supprimé disparaît réellement des caches, des index de recherche, des copies locales sur les téléphones, des journaux et des sauvegardes ? Réfléchir à ces mécanismes dès la conception évite de construire un système impossible à mettre en conformité plus tard.

D'autres réalités, plus matérielles, éliminent certaines options avant même de comparer les performances. Les compétences présentes dans l'équipe comptent beaucoup, car adopter une base que personne ne maîtrise coûte du temps de formation et augmente le risque d'incident en production. Le contexte du projet peut aussi imposer un hébergeur précis ou un stockage sur le territoire européen. Enfin, le coût réel d'un service géré doit s'évaluer au volume prévu dans un an, et non sur son offre gratuite de démarrage.

## Résumer le besoin sur un coin de table

En entreprise, avant de choisir une base dans un document d'architecture ou un ADR, on pose ces ordres de grandeur en dix minutes : c'est ce qu'on appelle un **calcul de coin de table** (*back-of-the-envelope estimation*). Voici ce résumé pour La Fabrique :

| Dimension | La Fabrique |
| --- | --- |
| Utilisateurs et actions | Membres (créent et rejoignent des projets), visiteurs (parcourent et cherchent), animation (suit l'activité) |
| Requêtes principales | Fiche projet, contributions d'un membre, recherche par mot-clé, projets actifs par mois |
| Profil et ratio | OLTP, ~6 000 lectures et ~400 écritures par jour (15 pour 1) |
| Volume | Quelques mégaoctets sur plusieurs années, hors images |
| Cohérence forte | Un membre ne peut pas contribuer deux fois au même projet |
| Hors connexion | Non nécessaire |
| Contraintes | E-mails (RGPD), petit budget, équipe qui connaît SQL |

## Exercice

Prépare ce résumé pour le [cas](https://github.com/theopaolo/supports-bdd/tree/main/cas) que tu as choisi (en reprenant ce tableau ou en quelques lignes libres en Markdown : tes 4 ou 5 requêtes principales, tes calculs de volume et de lectures/écritures, et tes 2 contraintes fortes). Note ton calcul de départ à côté de tes estimations (par exemple "200 utilisateurs × 10 pages par jour"), même approximatif : ce bloc te servira directement de section Contexte dans ton ADR.

## À retenir

1. On décrit un besoin à partir des utilisateurs, de leurs requêtes principales et du profil de charge (OLTP pour l'application courante, OLAP pour l'analyse de masse).
2. Estimer les ordres de grandeur évite de surdimensionner : quelques gigaoctets tiennent sur une seule machine, alors que les entrepôts et lacs de données répondent à des volumes et des usages d'analyse ou d'IA bien plus larges.
3. La cohérence forte, le mode hors connexion (local-first et CRDT) et les contraintes légales ou humaines (RGPD, équipe, budget, hébergement) pèsent souvent plus lourd sur l'architecture que le volume brut.
