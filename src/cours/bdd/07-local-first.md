---
title: "Local-first et synchronisation"
order: 7
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-07"
---

# Local-first et synchronisation

**Question du chapitre : pourquoi certaines applications ne te font jamais attendre le serveur ?**

Dans la plupart des applications web, chaque clic part vers un serveur, et l'interface attend sa réponse. D'autres applications, comme Linear pour la gestion de tâches ou Figma pour le design, répondent instantanément, même quand le réseau faiblit. Elles gardent une copie des données sur l'appareil et la synchronisent avec un serveur en arrière-plan. Ce chapitre explique comment fonctionne cette approche, appelée **local-first**, ce qu'elle coûte et quand elle vaut la peine.

## L'attente dans une application classique

Dans une application web classique, la donnée source vit sur le serveur. Quand Chloé rejoint un projet de l'Atelier, son navigateur envoie la demande au serveur, qui écrit dans la base, puis renvoie la réponse. L'interface affiche un indicateur de chargement pendant ce temps.

Comptons cette attente avec des ordres de grandeur. L'aller-retour entre un navigateur en France et un serveur en Europe prend environ 30 millisecondes sur une bonne connexion. Le serveur met environ 20 millisecondes à traiter la demande. Le total vaut 30 plus 20, soit 50 millisecondes, ce qui reste à peine perceptible. Sur un réseau mobile chargé, l'aller-retour peut dépasser 300 millisecondes, et le total devient 300 plus 20, soit 320 millisecondes : l'interface paraît lente. Sans réseau, rien ne fonctionne.

Le problème ne vient pas de la base, qui répond en quelques millisecondes. Il vient de la distance entre la personne et ses données.

## L'interface optimiste

L'interface optimiste est la première étape pour supprimer l'attente. L'application affiche tout de suite le résultat attendu, envoie la demande au serveur en arrière-plan, et revient en arrière seulement si le serveur refuse.

Quand Chloé clique sur "Rejoindre", son nom apparaît immédiatement dans la liste des contributeurs. Si le serveur confirme, rien ne change à l'écran. Si le serveur refuse, par exemple parce que Chloé contribue déjà à ce projet, l'interface retire son nom et affiche un message.

Cette technique suffit pour beaucoup d'applications. Elle a deux limites. Les lectures attendent toujours le serveur : ouvrir un autre projet affiche encore un indicateur de chargement. Et sans réseau, les demandes échouent.

## Le moteur de synchronisation

Un moteur de synchronisation va plus loin. L'application garde sur l'appareil une **copie locale** des données dont la personne a besoin, par exemple dans IndexedDB ou dans SQLite compilé pour le navigateur. Toute l'interface lit cette copie. Le moteur s'occupe d'échanger les modifications avec le serveur.

Le fonctionnement suit quatre étapes :

1. Au démarrage, le moteur télécharge les données utiles et les range dans la copie locale.
2. Quand la personne modifie une donnée, le moteur l'écrit dans la copie locale, et l'interface se met à jour immédiatement. Le moteur ajoute aussi la modification à une file d'envoi.
3. Le moteur envoie la file au serveur dès que le réseau le permet. Le serveur vérifie chaque modification, l'enregistre dans la base principale et lui donne une place dans l'ordre de toutes les modifications.
4. Le serveur transmet les modifications aux autres appareils, souvent par une connexion WebSocket qui reste ouverte. Chaque moteur les applique à sa copie locale.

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

Dans ce modèle, l'interface ne parle plus jamais directement au serveur. Elle lit et écrit seulement la copie locale. Les clics répondent en quelques millisecondes, quelle que soit la qualité du réseau.

## Le cas de Linear

Linear est un outil de gestion de tâches connu pour la vitesse de son interface. Tuomas Artman, l'un de ses fondateurs, a présenté son moteur de synchronisation dans plusieurs conférences et dans l'article *Scaling the Linear Sync Engine*. Le principe correspond aux quatre étapes du moteur de synchronisation : le navigateur garde une copie locale des données de l'équipe, l'interface la lit directement, et les modifications partent vers le serveur, qui les enregistre puis les transmet aux autres personnes connectées.

Deux choix de Linear sont intéressants pour un projet. D'abord, le moteur a été écrit dès le début de l'application, pas ajouté ensuite : toute l'interface a été pensée pour lire une copie locale. Ensuite, le serveur reste l'autorité qui décide de l'ordre des modifications. Cette organisation simplifie beaucoup les conflits, au prix d'un serveur indispensable pour que les modifications des uns atteignent les autres.

Les détails internes de ce moteur évoluent et ne sont pas tous publics. Pour un cours, retiens le principe plutôt que l'implémentation.

## Quand deux modifications se contredisent

Un conflit apparaît quand deux personnes modifient la même donnée sans avoir vu la modification de l'autre. C'est fréquent avec un moteur de synchronisation, et encore plus hors connexion. Dans l'Atelier, Ada renomme "Synthé web" en "Synthé modulaire" dans le train, sans réseau. Au même moment, Théo le renomme "Synthé web 2". Quel nom garder ?

Il existe plusieurs stratégies, de la plus simple à la plus riche :

- **Le dernier écrivain gagne.** Le serveur garde la modification qu'il reçoit en dernier. C'est simple et prévisible, mais l'une des deux modifications disparaît sans que personne le sache.
- **La fusion champ par champ.** Si Ada change le nom et que Théo change le statut, les deux modifications sont gardées. Le conflit ne reste que si les deux changent le même champ.
- **Le serveur applique une règle métier.** Le serveur refuse une modification qui contredit une règle, par exemple deux contributions du même membre au même projet. Le moteur annule alors la modification locale et prévient la personne.
- **La fusion automatique par CRDT.** Une structure de données spéciale garantit que toutes les copies arrivent au même résultat, quel que soit l'ordre des modifications. C'est l'approche des éditeurs de texte collaboratifs.
- **Le choix humain.** L'application montre les deux versions et demande laquelle garder, comme un conflit Git.

La plupart des applications combinent ces stratégies. Le dernier écrivain gagne pour les champs simples comme un nom, une règle métier pour les données qui ne tolèrent aucune erreur, et une fusion automatique pour le texte long.

## Les CRDT

*Approfondissement*

Un CRDT, pour *conflict-free replicated data type*, est un type de données conçu pour être modifié sur plusieurs copies en même temps puis fusionné sans conflit. Le terme vient des travaux de Marc Shapiro et de ses collègues, publiés en 2011.

Prenons un texte modifié par deux personnes. Ada ajoute un mot au début pendant que Théo corrige une faute à la fin. Un CRDT de texte ne mémorise pas "le caractère à la position 12", qui change dès qu'on ajoute un mot avant. Il donne à chaque caractère un identifiant unique et retient après quel caractère il a été inséré. Les deux modifications peuvent alors être appliquées dans n'importe quel ordre, sur n'importe quelle copie, et donnent le même texte.

Les bibliothèques Yjs et Automerge mettent en œuvre ces structures pour JavaScript. Elles servent surtout à l'édition collaborative de texte, de dessins ou de tableaux.

Les CRDT ont aussi un coût. Ils gardent des informations sur l'historique des modifications, ce qui fait grossir les données. Ils garantissent que toutes les copies arrivent au même résultat, pas que ce résultat respecte les règles de l'application : deux personnes peuvent réserver la même salle, et le CRDT fusionnera sans erreur deux réservations incompatibles. Pour ce genre de règle, il faut une autorité, en général un serveur.

## Les sept idéaux du local-first

En 2019, Martin Kleppmann, Adam Wiggins, Peter van Hardenberg et Mark McGranaghan, du laboratoire Ink & Switch, ont publié l'article *Local-first software: you own your data, in spite of the cloud*. Ils y proposent sept idéaux pour une application :

1. **Rapide** : pas d'attente du serveur pour lire ou écrire.
2. **Multi-appareils** : les données se retrouvent sur chaque appareil de la personne.
3. **Hors connexion** : l'application fonctionne sans réseau.
4. **Collaborative** : plusieurs personnes travaillent ensemble.
5. **Durable** : les données restent lisibles même si l'entreprise disparaît.
6. **Privée** : les données sont protégées, par exemple par un chiffrement de bout en bout.
7. **Sous le contrôle de la personne** : elle peut copier, exporter et supprimer ses données.

Ces idéaux vont au-delà de la vitesse. Les quatre derniers posent une question politique : à qui appartiennent les données d'une personne quand elle utilise un service en ligne ? Une application dont toutes les données vivent sur le serveur de l'éditeur disparaît avec lui. Une application local-first laisse au moins une copie à la personne. L'[article d'Ink & Switch](https://www.inkandswitch.com/local-first/) développe cet argument.

Linear vise surtout la vitesse et la collaboration. Comme son serveur reste nécessaire, il ne répond pas aux idéaux de durabilité et de contrôle au sens de l'article. Le local-first décrit donc un ensemble de propriétés, qu'une application atteint plus ou moins.

## Le prix du local-first

Une architecture local-first apporte une interface instantanée, mais elle ajoute du travail dans plusieurs domaines.

**Le premier chargement.** L'application doit télécharger les données avant de pouvoir les lire localement. Pour une équipe de dix personnes, c'est rapide. Pour une entreprise de dix mille personnes, il faut choisir quelles données télécharger, et charger le reste à la demande.

**Les droits d'accès.** Chaque appareil ne doit recevoir que les données que la personne a le droit de voir. Le serveur doit filtrer ce qu'il envoie, et ce filtre doit suivre les changements de droits.

**Les règles métier.** Toute modification locale doit être vérifiée à nouveau par le serveur, puisqu'une personne peut modifier le code qui tourne dans son navigateur.

**L'évolution du schéma.** Quand la structure des données change, il faut aussi transformer les copies locales sur chaque appareil, y compris ceux qui ne se sont pas connectés depuis un mois.

**La sécurité de l'appareil.** Les données sont stockées sur l'ordinateur ou le téléphone de la personne. Un appareil perdu ou partagé expose ces données.

Le local-first convient bien aux outils de travail utilisés toute la journée, avec beaucoup d'interactions sur un volume de données raisonnable : gestion de tâches, notes, design, édition de documents. Il convient mal aux données qui demandent une cohérence forte et immédiate, comme un stock de billets ou un solde bancaire, et aux applications consultées rarement, pour lesquelles le premier chargement coûte plus qu'il ne rapporte.

## Les outils de synchronisation

*Approfondissement*

Écrire son propre moteur de synchronisation demande beaucoup de travail. Plusieurs outils en fournissent un, avec des approches différentes :

- **Firestore**, de Google, est une base document qui peut garder une copie locale sur l'appareil et la synchroniser automatiquement.
- **Zero**, **ElectricSQL** et **PowerSync** synchronisent une partie d'une base PostgreSQL vers une copie locale sur l'appareil.
- **Yjs** et **Automerge** fournissent des CRDT et laissent à l'application le choix du serveur.

Ce domaine change très vite : des outils apparaissent, changent de modèle économique ou s'arrêtent d'une année à l'autre. Avant d'en choisir un, vérifie l'état actuel du projet, sa licence, la possibilité de l'héberger soi-même et la façon de récupérer ses données s'il disparaît. Ces critères sont détaillés dans le cours [Architecture logicielle](/architecture-logicielle/04-criteres/).

## Exercice

Choisis une application que tu utilises ou que tu aimerais construire.

1. Liste trois actions fréquentes dans cette application. Pour chacune, indique si une interface optimiste suffirait, ou si une copie locale serait utile.
2. Imagine deux personnes qui modifient la même donnée hors connexion. Choisis une stratégie de résolution du conflit et justifie-la.
3. Parmi les sept idéaux du local-first, lesquels l'application atteint-elle aujourd'hui ? Lequel serait le plus utile d'ajouter ?

Pour observer une copie locale, ouvre une application web que tu utilises, puis les outils de développement du navigateur. Dans l'onglet consacré au stockage, appelé Application dans Chrome, cherche IndexedDB et Local Storage. Coupe ensuite le réseau dans l'onglet Réseau et observe ce qui fonctionne encore.

## À retenir

1. Une application local-first lit et écrit une copie locale des données, et un moteur de synchronisation échange les modifications avec un serveur en arrière-plan.
2. Les conflits entre deux modifications se règlent par une stratégie choisie à l'avance : le dernier écrivain gagne, une règle métier vérifiée par le serveur, une fusion automatique ou un choix humain.
3. Le local-first rend l'interface instantanée et peut rendre les données à la personne, mais il complique le premier chargement, les droits d'accès et l'évolution du schéma.
