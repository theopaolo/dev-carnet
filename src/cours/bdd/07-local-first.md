---
title: "Local-first et synchronisation"
order: 7
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-07"
---

# Local-first et synchronisation

**Question du chapitre : pourquoi certaines applications ne te font jamais attendre le serveur ?**

Dans la plupart des applications web, chaque clic part vers un serveur et l'interface attend sa réponse. D'autres applications, comme Linear pour la gestion de tâches ou Figma pour le design, répondent instantanément, même quand le réseau faiblit. Elles gardent une copie des données sur l'appareil et la synchronisent avec un serveur en arrière-plan. Ce chapitre explique comment fonctionne cette approche, appelée **local-first**, ce qu'elle coûte et quand elle en vaut la peine.

## L'attente dans une application classique

Dans une application web classique, la donnée source vit sur le serveur. Quand Chloé rejoint un projet de La Fabrique, son navigateur envoie la demande au serveur, qui écrit dans la base puis renvoie la réponse. Pendant ce temps, l'interface affiche un indicateur de chargement.

Mesurons cette attente avec quelques ordres de grandeur. Sur une bonne connexion, l'aller-retour entre un navigateur en France et un serveur en Europe prend environ 30 millisecondes, auxquelles s'ajoutent 20 millisecondes de traitement serveur. Avec 50 millisecondes au total, le délai reste à peine perceptible. Sur un réseau mobile chargé, en revanche, l'aller-retour dépasse facilement 300 millisecondes, ce qui porte l'attente à 320 millisecondes : l'interface paraît alors lente, et sans réseau, plus rien ne fonctionne.

Le problème ne vient donc pas de la base de données, qui répond en quelques millisecondes, mais de la distance entre l'utilisateur et ses données.

## L'interface optimiste

L'interface optimiste est la première étape pour supprimer cette attente. L'application affiche tout de suite le résultat attendu, envoie la demande au serveur en arrière-plan et revient en arrière seulement si le serveur refuse.

Quand Chloé clique sur "Rejoindre", son nom apparaît immédiatement dans la liste des contributeurs. Si le serveur confirme, rien ne change à l'écran. S'il refuse, par exemple parce que Chloé contribue déjà à ce projet, l'interface retire son nom et affiche un message d'erreur.

Cette technique suffit pour beaucoup d'applications, mais elle a deux limites : les lectures continuent d'attendre le serveur (ouvrir un autre projet affiche encore un indicateur de chargement) et, sans réseau, les demandes échouent.

## Le moteur de synchronisation

Un moteur de synchronisation va plus loin. L'application garde sur l'appareil une **copie locale** des données utiles à l'utilisateur, par exemple dans IndexedDB (la base intégrée au navigateur) ou dans SQLite compilé pour le web. Toute l'interface lit alors cette copie, pendant que le moteur se charge d'échanger les modifications avec le serveur.

Son fonctionnement suit quatre étapes :

1. Au démarrage, le moteur télécharge les données utiles et les range dans la copie locale.
2. Quand l'utilisateur modifie une donnée, le moteur l'écrit dans la copie locale, ce qui met l'interface à jour immédiatement, puis place la modification dans une file d'envoi.
3. Dès que le réseau le permet, le moteur envoie cette file au serveur. Le serveur vérifie chaque modification, l'enregistre dans la base principale et lui attribue une place dans l'ordre global des changements.
4. Le serveur diffuse ensuite les modifications aux autres appareils, souvent par une connexion WebSocket qui reste ouverte en permanence, et chaque moteur les applique à sa copie locale.

```mermaid
sequenceDiagram
    accTitle: Une modification synchronisée entre deux personnes
    accDescr: Ada renomme un projet. Son interface lit la copie locale mise à jour tout de suite. Le moteur envoie la modification au serveur, qui l'enregistre puis la transmet au moteur de Bruno, dont la copie locale et l'interface se mettent à jour.
    participant A as Interface d'Ada
    participant LA as Copie locale d'Ada
    participant S as Serveur
    participant LB as Copie locale de Bruno
    participant B as Interface de Bruno
    A->>LA: Renomme le projet
    LA-->>A: Affiche le nouveau nom tout de suite
    LA->>S: Envoie la modification
    S->>S: Vérifie, enregistre et numérote
    S->>LB: Transmet la modification
    LB-->>B: Affiche le nouveau nom
```

Dans ce modèle, l'interface ne parle plus jamais directement au serveur : elle lit et écrit uniquement dans la copie locale, si bien que chaque clic répond en quelques millisecondes quelle que soit la qualité du réseau.

## Le cas de Linear

Linear est un outil de gestion de tâches connu pour la rapidité de son interface. Tuomas Artman, l'un de ses fondateurs, a présenté son moteur de synchronisation dans plusieurs conférences et dans l'article *Scaling the Linear Sync Engine*. Son architecture reprend exactement ces quatre étapes : le navigateur conserve une copie locale des données de l'équipe, l'interface la lit directement, et les modifications partent vers le serveur, qui les enregistre puis les diffuse aux autres membres connectés.

Deux choix de Linear méritent d'être retenus. D'abord, l'équipe a conçu le moteur dès le premier jour au lieu de l'ajouter après coup, si bien que toute l'interface repose sur la lecture de la copie locale. Ensuite, le serveur reste l'autorité qui fixe l'ordre des modifications. Ce choix simplifie beaucoup la gestion des conflits, même s'il rend le serveur indispensable pour que les changements circulent entre les appareils.

Les détails internes de ce moteur évoluent vite et ne sont pas tous publics : l'important ici est de retenir le principe plutôt que la recette exacte.

## Quand deux modifications se contredisent

Un conflit apparaît quand deux personnes modifient la même donnée sans avoir vu la modification de l'autre. C'est fréquent avec un moteur de synchronisation, et encore plus hors connexion. Dans La Fabrique, imagine qu'Ada renomme "Site de recettes" en "Recettes de saison" dans le train, sans réseau, pendant que Théo le renomme "Site de recettes v2" au bureau. Quel nom faut-il garder ?

Il existe cinq grandes stratégies, de la plus simple à la plus riche :

- **La dernière écriture l'emporte** (en anglais *last write wins*) : on garde la modification qui porte l'horodatage le plus récent, ou celle qui arrive en dernier sur le serveur. C'est simple, mais l'une des deux modifications disparaît sans que personne ne s'en aperçoive. De plus, quand l'horodatage vient des appareils eux-mêmes, leurs horloges ne sont jamais parfaitement synchronisées : une écriture plus ancienne peut alors écraser une écriture plus récente.
- **La fusion champ par champ** : si Ada change le nom pendant que Théo change le statut, le serveur garde les deux modifications. Il n'y a conflit que si tous les deux touchent au même champ.
- **La règle métier côté serveur** : le serveur refuse toute modification qui contredit une règle, par exemple deux contributions du même membre au même projet. Le moteur annule alors la modification locale et prévient l'utilisateur.
- **La fusion automatique par CRDT** : une structure de données dédiée garantit que toutes les copies arrivent au même résultat, quel que soit l'ordre d'arrivée des modifications. C'est l'approche des éditeurs de texte collaboratifs.
- **Le choix humain** : l'application montre les deux versions et demande à l'utilisateur laquelle garder, comme lors d'un conflit Git.

La plupart des applications combinent ces stratégies : elles laissent la dernière écriture l'emporter pour un champ simple comme un nom, appliquent une règle métier pour les données qui ne tolèrent aucune erreur, et recourent à une fusion automatique pour le texte long.

## Les CRDT

*Approfondissement*

Un CRDT, pour *conflict-free replicated data type*, est un type de données conçu pour être modifié sur plusieurs copies en même temps puis fusionné sans conflit. Le terme vient des travaux de Marc Shapiro et de ses collègues, publiés en 2011.

Prenons un texte modifié en même temps par deux personnes : Ada ajoute un mot au début pendant que Théo corrige une faute à la fin. Un CRDT de texte ne mémorise pas "le caractère à la position 12", car cette position change dès qu'on insère un mot avant. Il attribue plutôt un identifiant unique à chaque caractère et retient après quel caractère il a été placé, si bien que les deux modifications donnent exactement le même texte quel que soit l'ordre dans lequel chaque copie les applique.

Les bibliothèques Yjs et Automerge mettent en œuvre ces structures pour JavaScript. Elles servent surtout à l'édition collaborative de texte, de dessins ou de tableaux.

Les CRDT ont toutefois un coût. Comme ils conservent des informations sur l'historique des modifications, les données prennent plus de place. Surtout, ils garantissent que toutes les copies arrivent au même résultat, pas que ce résultat respecte les règles de l'application : si deux personnes réservent la même salle hors connexion, le CRDT fusionnera sans erreur deux réservations incompatibles. Pour empêcher ce cas, il faut une autorité, en général un serveur.

## Les sept idéaux du local-first

En 2019, Martin Kleppmann, Adam Wiggins, Peter van Hardenberg et Mark McGranaghan, du laboratoire Ink & Switch, ont publié l'article *Local-first software: you own your data, in spite of the cloud*. Ils y proposent sept idéaux pour une application :

1. **Rapide** : l'interface ne te fait pas attendre le serveur pour lire ou écrire.
2. **Multi-appareils** : tes données se retrouvent sur tous tes appareils.
3. **Hors connexion** : l'application continue de fonctionner sans réseau.
4. **Collaborative** : plusieurs personnes travaillent ensemble.
5. **Durable** : tes données restent lisibles même si l'entreprise qui édite l'application disparaît.
6. **Privée** : les données sont protégées, par exemple par un chiffrement de bout en bout.
7. **Sous ton contrôle** : tu peux copier, exporter et supprimer tes données librement.

Ces idéaux vont donc bien au-delà de la vitesse, car les quatre derniers posent une question politique : à qui appartiennent tes données quand tu utilises un service en ligne ? Si tout vit sur le serveur de l'éditeur, tes données disparaissent avec lui, alors qu'une application local-first t'en laisse au moins une copie. L'[article d'Ink & Switch](https://www.inkandswitch.com/local-first/) développe cet argument.

Linear, par exemple, vise surtout la vitesse et la collaboration : comme son serveur reste indispensable, il ne remplit pas les idéaux de durabilité ni de contrôle au sens de l'article. Le local-first décrit donc un ensemble de propriétés qu'une application atteint plus ou moins complètement.

## Le prix du local-first

Une architecture local-first offre une interface instantanée, mais elle ajoute du travail sur cinq points :

- **Le premier chargement** : l'application doit télécharger les données avant de pouvoir les lire localement. Pour une équipe de dix personnes, c'est rapide, mais pour une entreprise de dix mille personnes, il faut choisir quelles données télécharger d'emblée et charger le reste à la demande.
- **Les droits d'accès** : chaque appareil ne doit recevoir que les données que l'utilisateur a le droit de voir. Le serveur doit filtrer ce qu'il envoie et ajuster ce filtre dès que les droits changent.
- **Les règles métier** : le serveur doit vérifier à nouveau toute modification locale, puisqu'un utilisateur peut toujours modifier le code qui tourne dans son navigateur.
- **L'évolution du schéma** : quand la structure des données change, il faut aussi transformer les copies locales sur chaque appareil, y compris ceux qui ne se sont pas connectés depuis un mois.
- **La sécurité de l'appareil** : comme les données résident sur l'ordinateur ou le téléphone, un appareil perdu ou partagé les expose directement.

Le local-first convient bien aux outils de travail utilisés toute la journée, avec beaucoup d'interactions sur un volume de données raisonnable : gestion de tâches, prise de notes, design ou édition de documents. En revanche, il convient mal aux données qui demandent une cohérence stricte et immédiate, comme un stock de billets ou un solde bancaire, ainsi qu'aux applications consultées rarement, où le premier chargement coûte plus qu'il ne rapporte.

## Les outils de synchronisation

*Approfondissement*

Écrire son propre moteur de synchronisation demande beaucoup de travail, mais plusieurs outils en fournissent déjà un, avec des approches différentes :

- **Firestore**, de Google, est une base document qui peut garder une copie locale sur l'appareil et la synchroniser automatiquement.
- **Apache CouchDB** (associé à **PouchDB** dans le navigateur) propose une approche similaire en open source, avec une synchronisation native entre documents JSON.
- **Zero**, **ElectricSQL** et **PowerSync** synchronisent une partie d'une base PostgreSQL vers une copie locale sur l'appareil.
- **Yjs** et **Automerge** fournissent des CRDT et laissent à l'application le choix du serveur.

Ce domaine évolue très vite : des outils apparaissent, changent de modèle économique ou s'arrêtent d'une année à l'autre. Avant d'en choisir un, vérifie l'état actuel du projet, sa licence, la possibilité de l'héberger toi-même et la façon de récupérer tes données s'il disparaît. Ces critères sont détaillés dans le cours [Architecture logicielle](/architecture-logicielle/04-criteres/).

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds à ces trois consignes :

1. Liste trois actions fréquentes dans cette application. Pour chacune, indique si une interface optimiste suffirait ou si une copie locale serait utile.
2. Imagine deux personnes qui modifient la même donnée hors connexion. Choisis une stratégie pour régler le conflit et justifie ton choix.
3. Parmi les sept idéaux du local-first, lesquels cette application atteint-elle aujourd'hui ? Lequel serait le plus utile à ajouter ?

Pour observer une copie locale en vrai, ouvre une application web que tu utilises, puis les outils de développement du navigateur. Dans l'onglet consacré au stockage (appelé Application dans Chrome), explore IndexedDB et Local Storage. Coupe ensuite le réseau dans l'onglet Réseau et regarde ce qui continue de fonctionner.

## À retenir

1. Une application local-first lit et écrit dans une copie locale des données, tandis qu'un moteur de synchronisation échange les modifications avec un serveur en arrière-plan.
2. On règle les conflits entre deux modifications grâce à une stratégie décidée à l'avance : la dernière écriture l'emporte, le serveur applique une règle métier, un CRDT fusionne les changements ou l'utilisateur tranche.
3. Le local-first rend l'interface instantanée et peut redonner le contrôle des données à l'utilisateur, mais il complique le premier chargement, les droits d'accès et l'évolution du schéma.
