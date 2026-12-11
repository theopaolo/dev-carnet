---
title: "Patterns, styles et abstractions"
order: 3
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Patterns, styles et abstractions

**Question du chapitre : comment organiser le code et les échanges d'une application sans mélanger les échelles ?**

Dans beaucoup de réunions techniques, des débats s'enlisent parce que les participants comparent des concepts qui ne vivent pas au même niveau : "faut-il faire du MVC ou du REST ?", "faut-il un ORM ou des microservices ?". Aucun de ces choix ne s'exclut mutuellement. Un style d'architecture répond à un problème précis à une échelle donnée : le déploiement, l'organisation interne du code, les contrats d'interface ou l'accès aux données.

## Quatre échelles d'organisation qui se combinent

Une application web combine presque toujours quatre niveaux d'organisation. Le **déploiement** décide combien d'unités exécutables l'équipe construit et met en ligne (un seul processus ou plusieurs services séparés). L'**organisation interne** fixe comment les dossiers, les modules et les responsabilités se découpent à l'intérieur d'un processus. Le **style d'interface** définit le contrat d'échange entre un client et un serveur. Enfin, l'**accès aux données** choisit comment le code applicatif dialogue avec la base.

```mermaid
flowchart TD
    accTitle: Les quatre échelles d'architecture combinées dans La Nef
    accDescr: Le système de La Nef combine quatre échelles : au niveau déploiement un client-serveur avec un monolithe modulaire backend, à l'intérieur des modules organisés en couches ou MVC, à la frontière une API REST, et vers la base un accès aux données par requêtes SQL ou ORM.
    dep["1. Déploiement<br/>client-serveur + monolithe modulaire"]
    org["2. Organisation interne<br/>modules métier, couches ou MVC"]
    api["3. Style d'interface<br/>API REST sur HTTP/JSON"]
    data["4. Accès aux données<br/>SQL direct, query builder ou ORM"]
    dep --> org --> api --> data
```

Sur **La Nef**, une salle de concerts associative de 450 places, un monolithe modulaire déployé sur un seul serveur peut très bien s'organiser en couches à l'intérieur, exposer une API REST pour le site et le scanner mobile d'entrée, et interroger PostgreSQL via un *query builder* ou un ORM. Ranger chaque pattern à son échelle évite les fausses oppositions et force à justifier chaque niveau indépendamment. Pour explorer vingt-quatre architectures classées par échelle avec leurs règles et leurs compatibilités, tu peux consulter la [carte des architectures](/architecture-logicielle/carte/).

## Client-serveur et séparation frontend et backend

Dans une architecture **client-serveur**, le navigateur ou une application mobile envoie des requêtes sur le réseau à un serveur qui traite la demande et renvoie une réponse. Lorsque l'équipe sépare le frontend et le backend en deux applications distinctes, le backend expose uniquement des données et des opérations via une API, tandis que le frontend se charge entièrement de l'affichage et de la navigation.

Sur **La Nef**, cette séparation devient utile dès qu'une même API backend alimente deux clients différents : le tableau de bord web utilisé au bureau par les permanents et l'application mobile qui scanne les billets le soir à la porte. Les deux équipes ou les deux projets peuvent alors être versionnés, testés et déployés à des rythmes indépendants, qu'ils vivent dans deux dossiers `client/` et `server/` d'un même dépôt ou dans deux dépôts séparés.

Cette autonomie a un prix opérationnel immédiat. Deux applications imposent deux chaînes de build et de déploiement, une stratégie pour synchroniser les formats JSON (afin qu'une mise à jour du serveur ne casse pas un vieux client mobile encore ouvert) et une configuration **CORS** (*Cross-Origin Resource Sharing*) si l'interface et l'API répondent sur deux origines différentes. Pour un site vitrine ou une petite application gérée par une seule personne, un monolithe qui rend son HTML côté serveur évite cette double plomberie. Les implications côté rendu sont détaillées dans le chapitre [Frontend, backend et stratégies de rendu](/architecture-logicielle/02-rendu-web/).

## Le monolithe modulaire

Un **monolithe** est une application compilée et livrée comme une seule unité déployable. Contrairement à une idée reçue tenace, "monolithe" décrit le mode de déploiement, pas la qualité du code. Un **monolithe modulaire** découpe ce programme unique en grands modules alignés sur le métier, qui exposent chacun une interface publique claire et gardent leurs détails internes privés.

Dans le backend de **La Nef**, trois modules se dégagent naturellement : **Programmation** (concerts, artistes, horaires), **Billetterie** (tarifs, paniers, réservations, contrôle des billets) et **Production** (contrats, feuilles de route techniques). Comme tous ces modules tournent dans le même processus et partagent la même base de données, les appels entre modules restent de simples appels de fonctions en mémoire (quelques nanosecondes, au lieu de plusieurs millisecondes sur le réseau) et une opération comme valider un paiement et décrémenter la jauge tient dans une seule transaction locale.

La fragilité du monolithe modulaire n'est pas technique, elle est disciplinaire. Sans garde-fous automatisés (règles d'imports vérifiées par le linter ou le compilateur, séparation claire des schémas ou des dépôts), un développeur pressé finit par importer directement une fonction interne ou lire la table SQL d'un autre module. En quelques mois, les frontières s'effacent et le monolithe modulaire dégénère en "grosse boule de boue" où chaque modification casse un module voisin.

<details class="course-details">
<summary>Aller plus loin : monolithe modulaire ou microservices ?</summary>

Une architecture **microservices** découpe chaque module métier en un service indépendant, avec son propre déploiement et idéalement sa propre base de données. Elle résout avant tout un problème d'organisation à grande échelle : permettre à dix équipes de cinquante développeurs de déployer sans se bloquer mutuellement, ou faire passer à l'échelle un seul module très sollicité (par exemple l'encodage vidéo) indépendamment du reste. En contrepartie, chaque appel entre modules traverse désormais le réseau : il faut gérer les délais d'attente (*timeouts*), les pannes partielles, le traçage distribué et la cohérence sans transaction locale. Pour une équipe de deux à dix développeurs, démarrer par un monolithe modulaire bien cloisonné offre la quasi-totalité des bénéfices de découpage sans payer le coût d'un système distribué. Si un module sature vraiment plus tard, ses frontières propres faciliteront son extraction.

</details>

## Architecture en couches et pattern MVC

À l'intérieur d'un module ou d'une application, deux organisations classiques dominent le développement web : l'architecture en couches et le pattern MVC.

Une **architecture en couches** découpe le code selon son rôle technique, souvent en quatre strates : la **présentation** (routes HTTP, formulaires, vues), les **cas d'usage** (orchestration d'une action comme "réserver deux billets"), le **domaine** (règles métier pures comme le calcul d'un tarif réduit ou le refus d'une surréservation) et l'**infrastructure** (requêtes SQL, envoi d'e-mails, appels au prestataire de paiement). La règle structurante est la direction des dépendances : une couche appelle celle qui est au-dessous, jamais l'inverse, et la présentation ne contourne pas les cas d'usage pour lire la base directement. Ce découpage protège les règles métier lorsqu'une même action est déclenchée depuis une page web, une API mobile et une tâche planifiée. Son coût apparaît sur les petits écrans simples de lecture-écriture, où l'ajout d'un champ oblige à traverser quatre fichiers qui ne font que passer la donnée sans calcul.

Le pattern **MVC** (*Modèle, Vue, Contrôleur*) organise une interface autour de trois responsabilités : le **modèle** porte les données et les règles métier, la **vue** produit l'affichage (HTML ou JSON), et le **contrôleur** reçoit la requête entrante, sollicite le modèle et passe le résultat à la vue. Laravel, Rails, Symfony et Django reprennent cette famille d'organisation.

```mermaid play
flowchart LR
    accTitle: Circulation d'une requête dans le pattern MVC
    accDescr: Le navigateur envoie une requête au contrôleur, qui interroge le modèle pour appliquer les règles métier et lire les données, transmet le résultat à la vue, puis celle-ci renvoie le HTML au navigateur.
    U["Navigateur"] -- "1. requête HTTP" --> C["Contrôleur"]
    C -- "2. demande les données" --> M["Modèle"]
    M -- "3. règles métier et données" --> C
    C -- "4. transmet les données" --> V["Vue"]
    V -- "5. renvoie le HTML" --> U
```

Avoir des dossiers `models/`, `views/` et `controllers/` ne garantit pourtant pas un code sain. Le piège le plus courant en MVC est le **contrôleur obèse** : au fil des semaines, toute la logique métier (vérification de la jauge, calcul des frais, envoi du billet) glisse dans le contrôleur, tandis que le modèle se réduit à un simple reflet des tables SQL. Dès que la même logique doit être réutilisée ailleurs, l'équipe se met à la dupliquer.

<details class="course-details">
<summary>Aller plus loin : architecture hexagonale (ports et adaptateurs)</summary>

Dans une architecture en couches classique, la couche métier finit souvent par dépendre directement du framework SQL ou de l'ORM situé dans la couche infrastructure, ce qui complique les tests unitaires sans base de données. L'**architecture hexagonale** (proposée par Alistair Cockburn en 2005) inverse cette dépendance : le cœur métier définit des **ports** (des interfaces comme `ReservationRepository` ou `PaymentGateway`) sans rien savoir de PostgreSQL ou de Stripe. Les **adaptateurs** (code HTTP entrant, implémentation SQL ou faux adaptateur en mémoire pour les tests) viennent se brancher sur ces ports depuis l'extérieur. Le domaine devient testable en quelques millisecondes sans réseau, au prix d'interfaces et d'objets de traduction supplémentaires qui ne se justifient vraiment que lorsque la logique métier est riche ou durable.

</details>

## Le style d'interface REST

*Approfondissement*

**REST** (*Representational State Transfer*, formalisé par Roy Fielding en 2000) est un style d'architecture conçu autour de **ressources** identifiées par des URL, d'une **interface uniforme** appuyée sur HTTP et d'échanges **sans état** (*stateless*) : chaque requête transporte toutes les informations nécessaires à son traitement (notamment le jeton ou le cookie de session), sans que le serveur ait besoin de garder un contexte implicite en mémoire entre deux appels.

Sur l'API de **La Nef**, une ressource concert s'identifie par `/api/concerts/42` et sa collection par `/api/concerts`. Les verbes HTTP expriment l'intention et leurs propriétés de sécurité :

- `GET /api/concerts/42` lit la représentation du concert sans modifier l'état du serveur.
- `POST /api/concerts` crée un nouveau concert (ou soumet une opération non idempotente).
- `PUT /api/concerts/42` remplace entièrement la ressource, tandis que `PATCH` n'en modifie que certains champs.
- `DELETE /api/concerts/42` supprime la ressource.

Les codes de statut HTTP communiquent le résultat au client sans qu'il ait à deviner à partir du corps JSON : `200 OK` ou `201 Created` confirment le succès, `400 Bad Request` signale une entrée invalide, `401` ou `403` distinguent l'absence d'authentification d'un défaut de permission, `404` indique une ressource introuvable, `409 Conflict` prévient qu'il n'y a plus de place disponible, et `500` traduit une défaillance interne du serveur.

Une propriété mérite une attention particulière en production : l'**idempotence**. Exécuter deux fois `GET`, `PUT` ou `DELETE` sur la même URL doit produire le même état final sur le serveur, ce qui autorise un client mobile à réessayer sans crainte si le réseau coupe en plein milieu. En revanche, `POST` n'est pas idempotent par défaut : si le téléphone d'un spectateur renvoie deux fois `POST /api/orders` après un délai réseau, le serveur risque de créer deux commandes et deux débits, sauf s'il exige une clé d'idempotence unique par tentative d'achat.

Enfin, le modèle par ressources atteint vite ses limites sur des verbes métier qui ne correspondent pas à une simple fiche, comme "annuler un concert et rembourser tous les acheteurs" ou "recalculer un itinéraire". Forcer ces opérations dans des noms de ressources artificiels rend souvent l'API opaque. Mieux vaut suivre REST pour le cœur des ressources, documenter explicitement les points de terminaison d'action (par exemple `POST /api/concerts/42/cancel`), paginer systématiquement les listes et prévoir comment une évolution de contrat cohabite avec d'anciens clients mobiles.

## L'accès aux données et les ORM

Un **ORM** (*Object-Relational Mapping*, comme Prisma, Drizzle, Doctrine, Eloquent ou Hibernate) sert de traducteur entre les objets ou structures de ton langage de programmation et les tables relationnelles d'une base SQL. Au lieu d'écrire des requêtes SQL manuelles et de reconvertir chaque ligne en objet, le code manipule des méthodes typées comme `concert.artists` ou `order.create(...)`, et l'ORM génère les requêtes paramétrées correspondantes. Ces requêtes paramétrées séparent le texte SQL des valeurs saisies par l'utilisateur, ce qui neutralise le risque classique d'injection SQL tant que le code n'insère pas de fragments SQL bruts.

L'abstraction a toutefois un angle mort coûteux : elle cache le nombre et la forme des requêtes réellement envoyées à la base. L'anomalie la plus célèbre est le **problème N+1**. Imagine la page de programmation de **La Nef** affichant les 50 prochains concerts avec le nom de leurs artistes :

```sql
-- 1 requête pour charger les 50 concerts
SELECT id, title, date FROM concerts ORDER BY date LIMIT 50;

-- Puis, dans une boucle, 1 requête séparée par concert (50 requêtes de plus)
SELECT id, name FROM artists WHERE concert_id = 1;
SELECT id, name FROM artists WHERE concert_id = 2;
-- ... jusqu'à concert_id = 50
```

Le code applicatif paraît propre (`for (const concert of concerts) { ... concert.artists }`), mais le serveur exécute **51 allers-retours réseau** vers la base de données pour une seule page. Si chaque aller-retour prend 2 ms, la page passe de 4 ms à plus de 100 ms, et s'effondre dès que plusieurs visiteurs arrivent ensemble. Charger les relations en une seule passe (chargement groupé ou jointure explicite) ramène le coût à une ou deux requêtes.

<details class="course-details">
<summary>Aller plus loin : SQL direct, query builder ou ORM ?</summary>

L'accès aux données ne se résume pas à un choix binaire entre tout écrire à la main et tout confier à un ORM complet. Trois niveaux d'abstraction existent : le **SQL direct** avec requêtes paramétrées donne un contrôle total sur le plan d'exécution, le **query builder** (comme Knex ou Kysely) compose des requêtes SQL typées sans masquer les jointures, et l'**ORM** automatise la projection en objets et le suivi des modifications au prix d'une API propre à apprendre et d'une surveillance constante des requêtes générées. Le cours [SQL, query builder ou ORM](/sql-orm/05-sql-query-builder-orm/) compare ces trois niveaux code en main.

</details>

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds aux trois questions suivantes :

1. Place un choix concret sur chacune des quatre échelles (déploiement, organisation interne, style d'interface et accès aux données) en expliquant en une phrase pourquoi ils se combinent sans conflit.
2. Identifie un écran de cette application qui affiche une liste d'éléments liés (par exemple des commandes avec leurs articles) et explique comment un problème N+1 pourrait s'y produire si les requêtes ne sont pas groupées.
3. Cite une opération métier de ton application qui se modélise facilement en ressource REST et une autre qui résiste au modèle par ressources.

Exemple avec une librairie indépendante en ligne : l'application peut tourner en monolithe modulaire (déploiement) découpé en couches Catalogue, Panier et Commandes (organisation interne), exposer une API REST pour le panier et le stock (interface) et utiliser un *query builder* SQL (données). Sur la page listant 40 livres avec leurs auteurs, charger les auteurs dans une boucle déclencherait 41 requêtes au lieu de 2. Lire ou modifier un livre correspond bien à `/api/books/18`, alors que "valider la commande et réserver le stock" résiste au simple `PUT` et appelle un point d'action dédié protégé par une clé d'idempotence.

## À retenir

1. Les styles et patterns d'architecture opèrent à quatre échelles distinctes (déploiement, organisation interne, interface et accès aux données) qui se combinent au lieu de s'opposer.
2. Un monolithe modulaire évite le coût réseau des microservices tout en isolant les responsabilités métier, à condition de faire respecter les frontières entre modules par des règles automatisées.
3. Toute abstraction, comme une séparation front-back, un découpage en couches, une API REST ou un ORM, simplifie une dimension précise au prix d'une indirection ou d'un coût caché (comme le N+1) qu'il faut mesurer.
