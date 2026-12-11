---
title: "Comprendre une stack technique"
order: 1
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Comprendre une stack technique

**Question du chapitre : que décrit vraiment une stack technique, et quelles questions laisse-t-elle ouvertes ?**

Lorsqu'une équipe présente son projet par un sigle comme "nous sommes en MERN" ou "le site tourne en TALL", elle donne une première idée des outils employés, mais elle passe sous silence l'essentiel de ce qui fait tenir le logiciel en production. Une stack technique recense les briques technologiques qui servent à construire, exécuter et livrer une application. Comprendre précisément ce que chaque couche prend en charge évite de confondre un nom de framework avec une architecture et permet de repérer rapidement les zones encore floues d'un projet.

## Le trajet d'une requête à travers les couches

Pour voir à quoi correspond concrètement une stack technique, suivons ce qui se passe quand une spectatrice ouvre la fiche d'un concert sur **La Nef**, le site d'une salle de concerts indépendante de 450 places. Entre le clic sur le lien et l'affichage de la jauge de billets disponibles, la requête traverse plusieurs couches matérielles et logicielles qui ont chacune un rôle distinct.

```mermaid
flowchart LR
    accTitle: Trajet d'une requête web à travers les couches d'une stack
    accDescr: Le navigateur envoie une requête HTTPS au serveur web qui joue le rôle de proxy inverse, transmet les appels dynamiques au backend exécuté dans son runtime, lequel interroge la base de données, l'ensemble tournant sur un système d'exploitation et un hébergement.
    nav["Navigateur<br/>HTML, CSS, JS"]
    web["Serveur web / Proxy inverse<br/>Nginx ou Caddy (TLS, statique)"]
    back["Backend et runtime<br/>Laravel/PHP ou Express/Node.js"]
    db[("Base de données<br/>PostgreSQL ou SQLite")]
    os["Système et hébergement<br/>Linux, conteneurs, VM"]
    nav -- "HTTPS" --> web
    web -- "requête interne" --> back
    back -- "SQL" --> db
    web -. "exécutés sur" .-> os
    back -. "exécutés sur" .-> os
    db -. "exécutés sur" .-> os
```

En arrivant sur le serveur de La Nef, la connexion chiffrée HTTPS est d'abord reçue par le **serveur web** (souvent Nginx ou Caddy), qui termine le chiffrement TLS et renvoie directement les images ou les feuilles CSS déjà prêtes. Lorsque la demande porte sur une page dynamique ou une réservation, ce serveur web transmet la requête au **backend** exécuté dans son **environnement d'exécution** (comme Node.js, PHP ou la JVM). Le code du backend vérifie les droits, applique les règles métier (par exemple empêcher de vendre le 451e billet), puis interroge la **base de données** qui conserve les données sources. Enfin, le navigateur reçoit le HTML ou le JSON, affiche l'**interface** et gère les interactions locales.

<details class="course-details">
<summary>Aller plus loin : pourquoi placer un proxy inverse devant le backend ?</summary>

Un framework backend comme Express, Django ou FastAPI sait écouter sur un port TCP, mais il est rarement exposé directement sur Internet en production. Un **proxy inverse** (*reverse proxy*) comme Nginx ou Caddy se place devant lui pour remplir quatre fonctions spécialisées : gérer les certificats HTTPS et la négociation TLS, compresser les réponses (Gzip ou Brotli) et distribuer les fichiers statiques sans mobiliser le processus applicatif, limiter le nombre de requêtes par adresse IP lors d'un pic abusif, et répartir le trafic entre plusieurs instances du backend lors d'une mise à jour sans coupure.

</details>

## Décrire le périmètre d'une stack

Une description rigoureuse d'une stack technique distingue sept couches qui couvrent la chaîne complète, du navigateur jusqu'à la machine physique ou virtuelle.

L'**interface** regroupe les technologies qui structurent, mettent en forme et animent ce que l'utilisateur voit dans le navigateur (HTML, CSS, React, Angular, Vue ou Alpine.js). La **couche de rendu web** précise où et quand le HTML initial est fabriqué, qu'il soit calculé sur le serveur, précalculé au build ou assemblé dans le navigateur. Le **backend** porte les routes HTTP, l'authentification, les autorisations et les règles métier (Laravel, Django, Express, Spring), et repose sur un **environnement d'exécution** (*runtime*) comme PHP, Python, Node.js ou la JVM. La couche des **données** assure la persistance et les requêtes (PostgreSQL, SQLite, MySQL, MongoDB). Enfin, le **serveur web** (Nginx, Caddy, Apache) et le **système d'hébergement** (Linux, conteneurs Docker, machine virtuelle ou plateforme gérée) conditionnent la manière dont le logiciel est déployé, surveillé et sauvegardé.

| Couche | Rôle principal | Exemples de technologies |
| --- | --- | --- |
| Interface | Structure, présentation et interactions dans le navigateur | HTML, CSS, React, Vue, Angular, Alpine.js |
| Rendu web | Production du HTML et chargement initial des données | SSR serveur, génération statique, rendu client |
| Backend | Routes, autorisations et règles métier | Laravel, Express, Django, Spring |
| Environnement d'exécution | Exécution du code applicatif | Node.js, PHP, Python, JVM |
| Données | Stockage durable et interrogation des données | PostgreSQL, SQLite, MySQL, MongoDB |
| Serveur web | Terminaison TLS, proxy inverse et fichiers statiques | Nginx, Caddy, Apache |
| Système et hébergement | Exécution, déploiement et exploitation des services | Linux, conteneurs, machine virtuelle, plateforme gérée |

Une stack recense uniquement les briques qui structurent le développement, l'exécution ou le déploiement. Une petite bibliothèque utilitaire, comme un outil de formatage de dates, n'y figure que si elle impose une contrainte forte sur le reste du projet ou sur la chaîne de build.

L'expression **_full stack_** découle directement de ce découpage. Une application *full stack* comprend au moins une interface, un backend et un stockage persistant, et une développeuse *full stack* sait intervenir sur plusieurs de ces couches. En pratique, l'expression reste très large : elle n'indique ni quelles technologies sont retenues ni le niveau de profondeur maîtrisé sur chaque couche, par exemple en administration de base de données ou en accessibilité CSS.

## Stack, architecture, style et rendu

L'erreur la plus fréquente au démarrage d'un projet consiste à confondre la liste des outils avec l'architecture du système. Nommer Node.js et PostgreSQL indique le langage et le moteur de stockage, mais ne dit rien sur la façon dont le code est découpé, dont les pages sont rendues ou dont les services sont déployés.

Deux équipes peuvent choisir exactement la même stack et bâtir deux architectures opposées. Avec TypeScript, Node.js et PostgreSQL, une équipe peut construire un **monolithe modulaire** déployé sur une seule machine virtuelle, tandis qu'une autre équipe découpera la même application en six services séparés qui communiquent par files de messages. À l'inverse, une même architecture client-serveur avec API REST peut s'appuyer aussi bien sur React et Express que sur Vue et Laravel.

| Notion | Question à laquelle elle répond | Exemple concret |
| --- | --- | --- |
| Stack technique | Quelles technologies construisent et exécutent le projet ? | Vue 3, Laravel 11, PostgreSQL 16, Nginx sur Linux |
| Architecture | Comment les parties sont-elles découpées, reliées et déployées ? | Monolithe modulaire sur un serveur avec sauvegarde hors site |
| Pattern ou style | Quelle forme d'organisation récurrente structure le code ou les échanges ? | Architecture en couches, MVC, API REST |
| Stratégie de rendu | Où et quand le HTML de chaque page est-il produit ? | Pages publiques statiques, billetterie SSR, outil interne CSR |

Séparer ces quatre niveaux clarifie les discussions d'équipe. Quand un développeur propose "passons à Next.js", il mélange souvent un changement de stack (React et Node.js), un changement de stratégie de rendu (SSR ou hybride) et un changement d'hébergement (ajout d'un serveur Node.js à exploiter).

## Ce que cachent les acronymes : MEAN, TALL et LAMP

Les acronymes de stacks résument des combinaisons populaires, mais chacun couvre un périmètre différent et laisse de nombreux angles morts qu'il faut combler avant de livrer en production.

La stack **MEAN** associe **M**ongoDB (base orientée documents), **E**xpress (framework HTTP), **A**ngular (framework d'interface web) et **N**ode.js (runtime JavaScript côté serveur). Dans la variante **MERN**, React remplace Angular. Le navigateur charge l'application front, envoie des requêtes HTTP à Express et reçoit du JSON issu de MongoDB. Utiliser JavaScript ou TypeScript des deux côtés facilite le partage de types et réduit le nombre de langages à maîtriser, mais cela ne supprime ni les contrats de données entre l'interface et l'API, ni le besoin de valider chaque entrée côté serveur. Surtout, le sigle MEAN ne dit rien sur le serveur web, l'hébergeur, les tests ou les versions majeures : un vieux projet MEAN repose parfois sur AngularJS (abandonné depuis 2021), alors qu'un projet récent utilise Angular moderne.

La stack **TALL** vient de l'écosystème PHP et regroupe **T**ailwind CSS (classes utilitaires CSS), **A**lpine.js (interactions légères dans le navigateur), **L**aravel (framework backend) et **L**ivewire (composants PHP mis à jour par requêtes serveur).

```mermaid
sequenceDiagram
    accTitle: Cycle d'une mise à jour avec Livewire dans la stack TALL
    accDescr: L'utilisateur déclenche une action dans le navigateur, qui envoie une requête à Laravel et Livewire. Le serveur lit ou modifie la base de données puis renvoie le HTML mis à jour, que le navigateur applique sur les éléments concernés.
    actor U as Utilisateur
    participant N as Navigateur
    participant L as Laravel et Livewire
    participant D as Base de données
    U->>N: filtre la programmation par date
    N->>L: envoie la mise à jour du composant
    L->>D: lit les concerts correspondants
    D-->>L: renvoie les lignes
    L-->>N: renvoie le fragment HTML mis à jour
    N->>N: applique la différence dans le DOM
```

Dans une application TALL, le développeur garde l'essentiel de la logique côté serveur en PHP avec Livewire, tout en confiant à Alpine.js les gestes purement locaux comme ouvrir un menu ou afficher une modale. L'équipe écrit beaucoup moins de JavaScript métier, mais chaque interaction Livewire déclenche un aller-retour réseau vers le serveur : sur une connexion mobile lente à l'entrée d'une salle de concerts, cette latence impose de bien délimiter ce qui reste local dans Alpine.js et ce qui remonte au serveur. Par ailleurs, TALL ne précise ni la base de données, ni le serveur web, ni l'hébergement.

L'acronyme historique **LAMP** (Linux, Apache, MySQL et PHP, le P désignant parfois Python ou Perl) illustre le biais inverse : il couvre le système d'exploitation, le serveur web, la base et le langage, mais ne dit rien du framework applicatif ni de l'organisation du frontend. Une équipe n'a d'ailleurs nul besoin d'un acronyme connu pour annoncer une stack claire. Écrire "Vue 3 pour l'interface, Laravel 11 pour le backend, PostgreSQL 16 pour les données et Caddy sur Linux" informe bien mieux qu'un sigle à quatre lettres.

<details class="course-details">
<summary>Aller plus loin : pourquoi noter les versions majeures dès la fiche de stack ?</summary>

Nommer un outil sans sa version majeure masque des ruptures d'architecture. Entre Vue 2 et Vue 3, le modèle de réactivité et la syntaxe des composants changent profondément. Entre Next.js avec le Pages Router et le App Router, le modèle de rendu serveur et de cache change complètement. En pratique, la version majeure conditionne la durée de maintenance sécurité (LTS), la compatibilité des bibliothèques tierces et le coût d'une montée de version dans dix-huit mois.

</details>

## Documenter la stack d'un projet

Pour qu'une fiche de stack serve réellement à l'équipe (et aux personnes qui rejoindront le projet six mois plus tard), elle doit relier chaque brique à son rôle concret, à la raison de son choix et à la condition qui justifierait de la remettre en cause. Voici ce que donne une fiche complète pour **La Nef**, exploitée par deux développeurs sans administrateur système dédié.

| Couche | Technologie et version | Rôle dans La Nef | Raison principale | Condition de réexamen |
| --- | --- | --- | --- | --- |
| Interface | HTML, CSS, JavaScript léger (Alpine.js 3) + Vue 3 pour l'outil interne | Pages publiques légères et tableau de bord de production réactif | Faible poids réseau côté public, richesse d'interaction côté interne | Refonte unifiée si l'équipe passe à une seule stack front |
| Rendu | Astro 5 (statique et SSR) | Pages fixes précalculées et fiches concerts dynamiques | Temps d'affichage court et bon référencement des concerts | Besoin d'un framework full-stack unique avec le backend |
| Backend | Node.js 22 LTS et Express 5 | API REST, règles de billetterie et intégration paiement | Langage commun à toute l'équipe (TypeScript) | Complexité métier croissante demandant un framework plus structuré |
| Données | PostgreSQL 16 (hébergé en UE) | Concerts, commandes, billets et droits d'accès | Transactions fiables sur le stock de places lors des pics | Volume dépassant les capacités d'une seule instance gérée |
| Serveur web | Caddy 2 | Terminaison TLS automatique et proxy inverse | Configuration courte et renouvellement HTTPS sans intervention | Besoins avancés de routage ou de cache distribué |
| Hébergement | Serveur Linux géré en France + sauvegardes quotidiennes hors site | Exécution des services et reprise sur panne | Maîtrise du coût et souveraineté des données des spectateurs | Nécessité d'une haute disponibilité multi-régions |

Ce tableau reste court, mais il répond aux vraies questions opérationnelles : ce que fait chaque technologie, pourquoi elle est là, et quel signal observable amènerait à la remplacer.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds aux trois consignes suivantes :

1. Dresse la fiche de stack de cette application en remplissant au moins cinq couches (interface, rendu, backend, données et hébergement) avec une technologie et une version majeure plausible pour chacune.
2. Indique deux aspects importants que ta fiche de stack ne dit pas encore (par exemple l'organisation interne du code, la stratégie de sauvegarde ou le découpage en services).
3. Choisis une technologie de ta fiche et rédige en une phrase la condition concrète qui te ferait la remplacer dans un an.

Exemple avec une librairie indépendante en ligne : la fiche peut retenir Astro 5 pour les pages catalogue statiques, Node.js 22 et Fastify pour l'API de commande, SQLite 3 pour le stock, Caddy 2 comme proxy inverse et une machine virtuelle Linux en France. Cette fiche ne dit encore rien du découpage des modules ni de la fréquence des sauvegardes. Condition de réexamen pour SQLite : passer à PostgreSQL si la librairie ouvre une deuxième boutique qui accède au même stock depuis plusieurs serveurs.

## À retenir

1. Une stack technique recense les briques technologiques qui construisent, exécutent et déploient une application, mais elle ne suffit pas à décrire son architecture ni son organisation interne.
2. Les acronymes populaires comme MEAN, TALL ou LAMP résument une combinaison d'outils tout en omettant les versions majeures, le serveur web, l'hébergement et les contrats d'échange.
3. Une fiche de stack exploitable relie chaque couche à une technologie versionnée, à son rôle précis, à la raison de son choix et à une condition observable de réexamen.
