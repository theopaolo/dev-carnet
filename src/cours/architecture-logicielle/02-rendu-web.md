---
title: "Frontend, backend et rendu"
order: 2
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Frontend, backend et stratégies de rendu

**Question du chapitre : où et quand le HTML d'une page doit-il être produit entre le build, le serveur et le navigateur ?**

Une page web qui met trois secondes à s'afficher sur un téléphone en 4G n'a pas toujours un problème de base de données. Bien souvent, le goulot d'étranglement vient de la manière dont le travail est réparti entre le moment du build, le serveur et le navigateur de l'utilisateur. Choisir une stratégie de rendu web revient à arbitrer entre la fraîcheur du contenu, la vitesse du premier affichage, la charge serveur et la simplicité d'hébergement.

## Séparer les responsabilités entre frontend et backend

Toute application web distribue son exécution entre deux environnements de confiance radicalement différents : le navigateur de l'utilisateur (**frontend**) et les machines contrôlées par l'équipe ou son hébergeur (**backend**).

Le frontend affiche l'interface, réagit aux gestes locaux (filtrer un tableau déjà chargé, valider un format d'e-mail pour aider la saisie) et appelle les services dont il dépend. Comme son code tourne sur l'appareil de l'utilisateur, n'importe qui peut l'inspecter, modifier le DOM ou envoyer une requête HTTP forgée à la main. Le frontend peut donc masquer un bouton "Annuler le concert" pour un compte non administrateur afin d'alléger l'écran, mais seul le backend fait autorité sur le droit d'exécuter l'action.

Le backend s'exécute dans un environnement fermé. Il vérifie l'identité et les autorisations à chaque requête, applique les règles métier partagées, accède aux données persistantes et conserve les secrets (clés d'API de paiement, identifiants de base de données). Il est important de ne pas confondre le backend avec la base de données : le backend porte le code qui orchestre les opérations, alors que la base stocke les données et garantit les contraintes de schéma et les transactions.

```mermaid
flowchart LR
    accTitle: Frontière de confiance entre frontend, backend et base de données
    accDescr: Le navigateur exécute le frontend dans un environnement non maîtrisé et envoie des requêtes HTTPS au backend en zone contrôlée, qui vérifie les droits, utilise les secrets et exécute des requêtes paramétrées sur la base de données.
    subgraph client["Navigateur (environnement non contrôlé)"]
        front["Frontend<br/>affichage, confort de saisie"]
    end
    subgraph serveur["Zone contrôlée par l'équipe"]
        back["Backend<br/>autorisations, règles métier, secrets"]
        db[("Base de données<br/>stockage et contraintes")]
        back -- "requêtes paramétrées" --> db
    end
    front -- "HTTPS (données non fiables)" --> back
```

Sur le plan organisationnel, frontend et backend peuvent vivre dans un même dépôt et se déployer ensemble, ou former deux applications séparées. Ce choix d'organisation est indépendant de la frontière de confiance : même dans un seul dépôt, tout ce qui est envoyé au navigateur devient public.

## Le rendu côté client (CSR)

Avec le rendu côté client (**CSR**, pour *client-side rendering*), le serveur renvoie un document HTML minimal, presque vide, accompagné de liens vers des fichiers JavaScript. Le navigateur télécharge ce JavaScript, l'analyse, l'exécute, appelle une ou plusieurs API pour récupérer les données en JSON, puis construit le DOM de la page.

```mermaid
sequenceDiagram
    accTitle: Cycle de rendu côté client (CSR)
    accDescr: Le navigateur demande la page à l'hébergeur statique, reçoit le HTML minimal et le JavaScript, exécute le script, appelle l'API pour récupérer les données en JSON, puis construit l'interface.
    participant N as Navigateur
    participant H as Hébergeur statique
    participant A as API backend
    N->>H: GET /tableau-de-bord
    H-->>N: HTML minimal + bundle JS (200 Ko)
    N->>N: télécharge, analyse et exécute le JS
    N->>A: GET /api/concerts
    A-->>N: données JSON
    N->>N: construit l'interface dans le DOM
```

Cette mécanique explique immédiatement les forces et les coûts du CSR. Côté hébergement, servir des fichiers statiques sur un CDN coûte presque rien et encaisse facilement des pics de trafic sans calcul serveur pour le HTML. Une fois l'application chargée, les interactions complexes et l'accès aux API du navigateur (glisser-déposer, raccourcis clavier, état local riche) répondent sans aller-retour serveur.

En contrepartie, l'utilisateur attend la fin d'une chaîne séquentielle avant de voir le contenu utile : téléchargement du bundle JavaScript, exécution sur le processeur de son appareil, puis au moins un aller-retour réseau supplémentaire vers l'API. Sur un téléphone d'entrée de gamme en réseau mobile, un bundle de 300 Ko compressés représente souvent plus d'un mégaoctet de JavaScript à analyser, ce qui peut retarder le premier affichage utile de plus d'une seconde. L'interface doit aussi gérer explicitement les états de chargement et d'erreur pour chaque appel API.

Le CSR convient donc très bien aux outils internes authentifiés où le référencement public ne compte pas, comme le tableau de bord de production de **La Nef** utilisé chaque matin par les six permanents. Sur un site public, même si certains moteurs de recherche exécutent désormais JavaScript, le délai d'indexation et la fiabilité des aperçus de liens (réseaux sociaux, messageries) restent plus incertains qu'avec du HTML déjà rempli. Par ailleurs, citer React, Vue ou Angular ne suffit pas à déduire qu'une application est en CSR : ces bibliothèques prennent aussi en charge le rendu serveur et le prérendu selon le framework ou la configuration retenue.

## Le rendu côté serveur (SSR)

Avec le rendu côté serveur (**SSR**, pour *server-side rendering*), un serveur reçoit la requête pour une URL précise, interroge les données nécessaires (base de données ou API métier) et fabrique le document HTML complet à la volée avant de le renvoyer au navigateur.

```mermaid
sequenceDiagram
    accTitle: Cycle de rendu côté serveur (SSR)
    accDescr: Le navigateur demande une fiche concert au serveur de rendu, qui interroge la base de données ou l'API, assemble le HTML complet et le renvoie au navigateur pour un affichage immédiat.
    participant N as Navigateur
    participant S as Serveur de rendu
    participant A as API ou base de données
    N->>S: GET /concerts/quatuor-nord
    S->>A: lit la fiche et les places restantes
    A-->>S: renvoie les données
    S-->>N: renvoie le HTML complet
    N->>N: affiche la page immédiatement
```

Le navigateur peut ainsi afficher le texte, les tarifs et la disponibilité dès la réception des premiers kilo-octets, avant même d'exécuter le moindre script d'interface. Les moteurs de recherche et les aperçus de liens reçoivent un document directement exploitable, et le contenu reflète l'état exact des données au moment de la requête. Sur **La Nef**, la fiche d'un concert qui affiche en direct le nombre de places restantes profite naturellement de ce fonctionnement.

Ce confort a un coût d'exploitation et de latence. Le serveur doit rester en ligne, encaisser le calcul CPU du rendu pour chaque requête non mise en cache, et terminer ses appels de données avant d'envoyer le HTML. Si une requête lente sur la base prend 400 ms, le temps avant le premier octet (*TTFB*, *time to first byte*) augmente d'autant pour chaque visiteur. Lorsque des pages publiques affichent le même contenu pour tout le monde, un cache HTTP ou un CDN placé devant le serveur absorbe l'essentiel de cette charge. Enfin, produire du HTML sur un serveur ne signifie pas que ce serveur doit absorber toute la logique métier : un serveur de rendu Next.js, Nuxt ou SvelteKit peut très bien rester une couche de présentation qui appelle un backend séparé.

<details class="course-details">
<summary>Aller plus loin : streaming SSR et politiques de cache HTTP</summary>

Deux techniques réduisent le coût de latence du SSR sans revenir au CSR :

- **Le *streaming SSR*** permet au serveur d'envoyer l'en-tête et la structure de la page dès qu'ils sont prêts, sans attendre la requête la plus lente (par exemple les recommandations personnalisées). Le navigateur commence à afficher le contenu principal tandis que les fragments tardifs arrivent dans le même flux HTTP.
- **L'en-tête `Cache-Control` avec `stale-while-revalidate`** autorise un proxy inverse ou un CDN à servir une version HTML légèrement ancienne (par exemple vieille de 30 secondes) de manière instantanée, tout en demandant au serveur de recalculer une version fraîche en arrière-plan. Sur la page programme de La Nef, cette stratégie absorbe un pic de 2 000 visiteurs simultanés avec une seule génération par minute.

</details>

## La génération statique (SSG)

Avec la génération statique (**SSG**, pour *static site generation*), toutes les pages HTML sont construites une fois pour toutes pendant l'étape de build, avant même le déploiement. L'hébergement ou le CDN se contente ensuite de distribuer des fichiers précalculés.

```mermaid
flowchart LR
    accTitle: Pipeline de génération statique (SSG)
    accDescr: Au moment du build, le générateur combine les fichiers sources, les données et les gabarits pour produire des fichiers HTML, CSS et JS déposés sur un CDN, que le navigateur télécharge directement sans calcul serveur.
    src["Sources et gabarits<br/>Markdown, CMS, composants"]
    build["Étape de build<br/>génération des fichiers HTML"]
    cdn["Hébergement statique / CDN<br/>fichiers prêts à servir"]
    nav["Navigateur<br/>affichage quasi instantané"]
    src --> build --> cdn --> nav
```

La génération statique excelle sur les contenus consultés beaucoup plus souvent qu'ils ne changent : une documentation technique, un portfolio, un blog ou les pages pratiques de **La Nef** (accès, tarifs réduits, histoire du lieu, mentions légales). Sans serveur de calcul à exécuter par visite, la surface d'attaque diminue, le temps de réponse tombe sous quelques dizaines de millisecondes depuis un CDN et un pic de trafic ne fait pas tomber la machine.

La contrepartie apparaît dès que le volume de pages ou la fréquence des modifications augmente. Modifier une simple coquille impose de regénérer au moins la page concernée, et reconstruire 20 000 fiches produits à chaque changement de prix devient vite trop lent. Deux compléments existent pour repousser cette limite : déclencher des appels API depuis le navigateur pour une zone ponctuellement dynamique (comme un panier), ou utiliser la **régénération statique incrémentale** (parfois appelée *ISR*), qui ne reconstruit une page statique en arrière-plan que lorsqu'elle est consultée après expiration de son délai de cache.

## Hydratation, SPA et MPA

*Approfondissement*

Comprendre les stratégies de rendu demande de distinguer deux notions souvent mélangées dans les discussions techniques : le moment où le HTML initial est créé (CSR, SSR, SSG) et la façon dont l'utilisateur navigue ensuite d'une page à l'autre.

Lorsqu'une page produite en SSR ou en SSG contient des composants interactifs écrits avec un framework JavaScript (comme React, Vue ou Svelte), le navigateur affiche d'abord le HTML reçu, puis télécharge le JavaScript correspondant pour **hydrater** la page. L'hydratation consiste à relier le code JavaScript au DOM déjà présent et à attacher les gestionnaires d'événements (clics, saisies, filtres). Si ce bundle d'hydratation est lourd, la page paraît prête à l'œil nu pendant quelques centaines de millisecondes alors que les boutons ne répondent pas encore : c'est un défaut fréquent de réactivité mesuré par l'indicateur *INP* (*Interaction to Next Paint*).

Parallèlement, deux modèles de navigation coexistent :

- Dans une **application multipage** (**MPA**, *multi-page application*), chaque clic sur un lien demande au navigateur de charger un nouveau document HTML complet depuis le serveur ou le CDN. L'état JavaScript repart à zéro à chaque page, ce qui garde le navigateur léger et prévisible.
- Dans une **application monopage** (**SPA**, *single-page application*), un routeur JavaScript intercepte les clics, met à jour l'URL via l'API History du navigateur, récupère uniquement les données manquantes et remplace la vue sans recharger tout le document.

```mermaid
flowchart TD
    accTitle: Différence entre mode de rendu initial et mode de navigation
    accDescr: Le premier chargement utilise soit CSR, soit SSR, soit SSG. Les navigations suivantes utilisent soit le rechargement complet MPA, soit le routage côté client SPA. Une application SSR ou SSG peut utiliser une navigation SPA après hydratation.
    init["Premier chargement de l'URL"]
    init --> csr["CSR<br/>HTML minimal + construction JS"]
    init --> ssr["SSR<br/>HTML calculé à la requête"]
    init --> ssg["SSG<br/>HTML précalculé au build"]
    ssr --> hyd["Hydratation (si JS interactif)"]
    ssg --> hyd
    csr --> spa["Navigation SPA<br/>routage en JavaScript"]
    hyd --> spa
    hyd --> mpa["Navigation MPA<br/>nouveau document HTML par lien"]
```

**SPA et CSR ne sont donc pas synonymes.** Une SPA purement CSR construit son premier écran dans le navigateur. En revanche, une application Next.js, Nuxt ou SvelteKit peut rendre la première page en SSR ou en SSG, l'hydrater, puis basculer sur une navigation SPA pour les clics suivants afin de conserver un lecteur audio actif ou un état de filtres entre deux écrans.

<details class="course-details">
<summary>Aller plus loin : architecture en îlots (islands) et hydratation partielle</summary>

Sur une page de contenu où seul un composant est interactif (par exemple un sélecteur de places sur une page d'article de 2 000 mots), hydrater l'ensemble du document oblige le navigateur à télécharger le code de textes qui ne changeront jamais. L'**architecture en îlots** (*islands architecture*, popularisée par Astro) laisse tout le reste de la page en HTML pur sans JavaScript et n'hydrate que les zones interactives isolées, parfois seulement lorsqu'elles deviennent visibles à l'écran. On réduit ainsi drastiquement la quantité de JavaScript exécutée par le navigateur sans renoncer aux composants interactifs.

</details>

## Combiner les modes avec le rendu hybride

La plupart des applications réelles n'appliquent pas une seule stratégie uniforme à toutes leurs routes, car leurs pages n'ont pas toutes les mêmes contraintes de fraîcheur, d'audience et d'interactivité.

Sur **La Nef**, un **rendu hybride** règle chaque cas sans compromis inutile : les pages d'informations pratiques et l'historique sont générés en SSG au build, les fiches de concerts et la jauge de billets sont rendus en SSR avec un cache court de trente secondes, et l'outil de production interne (accessible uniquement après connexion) tourne en CSR. Un quotidien d'information adopte souvent une répartition proche : articles précalculés et regénérés à la publication, page d'accueil mise en cache en SSR, espace abonné dynamique.

Cette souplesse a pourtant une contrepartie qu'il faut anticiper. Combiner plusieurs modes multiplie les politiques de cache, les chemins de chargement et les comportements de déploiement. Si l'équipe ne documente pas explicitement le mode attendu par groupe de routes, une simple mise à jour de framework ou l'ajout d'une lecture de cookie dans un composant partagé peut faire basculer silencieusement des pages statiques en SSR à chaque requête et saturer le serveur au mauvais moment.

Les tableaux ci-dessous résument les compromis entre les trois grands modes de rendu et la manière dont les principaux frameworks les proposent.

| Critère | CSR | SSR | SSG |
| --- | --- | --- | --- |
| Moment du rendu HTML | Dans le navigateur | À chaque requête hors cache | Pendant le build |
| Hébergement du HTML | Fichiers statiques ou CDN | Serveur applicatif (souvent devant un cache) | Fichiers statiques ou CDN |
| Données personnalisées dès le HTML initial | Chargées après exécution du JS | Disponibles immédiatement | Limitées aux variantes connues au build |
| Fraîcheur des données | À l'instant de l'appel API | À l'instant de la requête | Au dernier build ou à la dernière régénération |
| Usage typique | Outil interne authentifié, éditeur riche | Catalogue vivant, billetterie, contenu personnalisé | Documentation, vitrine, blog, pages fixes |
| Principal coût à surveiller | Taille du bundle JS, affichage tardif, indexation | Charge CPU, latence TTFB, gestion du cache | Temps de build, fraîcheur du contenu |

| Framework | Modes pris en charge | Point d'attention |
| --- | --- | --- |
| Next.js | SSR, SSG, CSR, régénération incrémentale | Le mode effectif dépend des composants serveur, des requêtes et des en-têtes lus |
| Nuxt | Rendu universel (SSR + SPA), CSR, prérendu, hybride | Les `routeRules` permettent de fixer finement le mode par groupe d'URL |
| SvelteKit | SSR, prérendu, CSR, SPA | Chaque route déclare ses options (`ssr`, `prerender`) dans ses fichiers de page |
| Astro | SSG par défaut, SSR par route, hydratation en îlots | Zéro JavaScript envoyé au client sauf sur les composants explicitement hydratés |
| Angular (`@angular/ssr`) | CSR par défaut, SSR et prérendu | Les anciens projets mentionnent encore son nom historique Angular Universal |

Pour trancher entre ces options sur un projet concret, pose-toi cinq questions avant de regarder les frameworks : le contenu est-il public ou réservé aux personnes connectées ? À quelle fréquence change-t-il ? Quel délai de retard sur une mise à jour est tolérable ? L'équipe a-t-elle la capacité d'exploiter un serveur de rendu et son cache ? Enfin, quelles mesures réelles (sur réseau mobile ralenti) valideront le choix ?

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis découpe-la en trois groupes de routes distincts :

1. Identifie au moins une page publique peu changeante, une page publique dont les données évoluent souvent et un écran réservé aux utilisateurs connectés.
2. Attribue une stratégie de rendu (SSG, SSR, CSR ou hybride) à chaque groupe et précise en une ou deux phrases quel compromis tu acceptes pour chacun.
3. Indique si la navigation entre ces écrans gagnerait à être en MPA ou en SPA, et pourquoi.

Exemple avec une librairie indépendante en ligne : les pages horaires, accès et coups de cœur de l'équipe passent en SSG pour un affichage quasi instantané sans charge serveur. Les fiches livres avec stock en magasin passent en SSR avec un cache court de deux minutes, au prix d'un léger décalage possible sur le dernier exemplaire. Le back-office de saisie des arrivages reste en CSR avec navigation SPA, car il est réservé aux libraires connectés et privilégie la fluidité de saisie plutôt que l'indexation.

## À retenir

1. Le frontend s'exécute dans un environnement que l'équipe ne contrôle pas, de sorte que les autorisations, les règles métier critiques et les secrets doivent toujours rester dans le backend.
2. Le choix entre CSR, SSR et SSG arbitre entre la vitesse du premier affichage, la fraîcheur des données, la charge serveur et la simplicité d'hébergement, indépendamment du choix entre navigation SPA et MPA.
3. Le rendu hybride adapte la stratégie à chaque groupe de routes, à condition de documenter explicitement les règles de rendu et de cache pour éviter les bascules involontaires.
