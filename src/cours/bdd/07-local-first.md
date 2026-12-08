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

Dans ce modèle, l'interface ne parle plus directement au serveur : elle lit et écrit uniquement dans la copie locale. Chaque clic répond donc en quelques millisecondes, quelle que soit la qualité du réseau.

## Le cas de Linear

Linear est un outil de gestion de tâches connu pour la rapidité de son interface. Son architecture reprend exactement ces quatre étapes : le navigateur conserve une copie locale des données de l'équipe, l'interface la lit directement, et les modifications partent vers le serveur, qui les enregistre puis les diffuse aux autres membres connectés.

Deux choix de Linear méritent d'être retenus. D'abord, l'équipe a conçu le moteur dès le premier jour au lieu de l'ajouter après coup : toute l'interface repose sur la lecture de la copie locale. Ensuite, le serveur reste l'autorité qui fixe l'ordre des modifications. Ce choix simplifie beaucoup la gestion des conflits, même s'il rend le serveur indispensable pour que les changements circulent entre les appareils.

## Quand deux modifications se contredisent

D'un point de vue architectural, un moteur de synchronisation est une forme extrême de [réplication multi-leader](/bdd/06-plusieurs-copies/#la-replication-multi-leader) : chaque appareil ou onglet agit comme un leader local, et le mode hors connexion n'est rien d'autre qu'un retard de réplication de plusieurs heures.

Un conflit apparaît dès que deux écritures sont **concurrentes**, c'est-à-dire qu'aucune des deux n'avait connaissance de l'autre au moment où elle a été effectuée (même si elles ont eu lieu à plusieurs heures d'intervalle hors connexion). Dans La Fabrique, imagine qu'Ada renomme "Site de recettes" en "Recettes de saison" dans le train, sans réseau, pendant que Théo le renomme "Site de recettes v2" au bureau. Quel nom faut-il garder ?

Il existe cinq grandes stratégies, de la plus simple à la plus riche :

- **La dernière écriture l'emporte** (en anglais *last write wins*, ou LWW) : on garde la modification portant l'horodatage le plus élevé. L'expression est trompeuse : pour deux écritures concurrentes, savoir laquelle est "la dernière" n'a pas de sens physique, et les horloges des appareils dérivent. En réalité, LWW choisit une version de façon arbitraire et **efface silencieusement** l'autre, pourtant confirmée localement.
- **La fusion champ par champ** : si Ada change le nom pendant que Théo change le statut, le serveur garde les deux modifications. Il n'y a conflit que si tous les deux touchent au même champ.
- **La règle métier côté serveur** : le serveur refuse toute modification qui contredit une règle, par exemple deux contributions du même membre au même projet. Le moteur annule alors la modification locale et prévient l'utilisateur.
- **La fusion automatique par CRDT ou OT** : un algorithme dédié garantit que toutes les copies qui reçoivent le même ensemble d'opérations convergent vers exactement le même état, quel que soit leur ordre d'arrivée (on parle de **cohérence à terme forte**).
- **Conserver les versions concurrentes (*siblings*) et laisser trancher** : comme CouchDB ou Git, le système garde les deux versions concurrentes et demande au code ou à l'utilisateur de les fusionner. Attention aux fusions naïves : sur un panier d'achat où deux appareils retirent chacun un article différent hors connexion, fusionner les paniers par simple union d'ensembles fait mystérieusement réapparaître les articles supprimés. Pour éviter cette anomalie célèbre du panier Amazon, il faut mémoriser explicitement les suppressions (des *tombstones*).

La plupart des applications combinent ces stratégies : elles laissent la dernière écriture l'emporter pour un champ secondaire, appliquent une règle métier côté serveur pour les invariants critiques (réservation, stock), et recourent à une fusion automatique pour le texte collaboratif.

## Les CRDT

*Approfondissement*

Deux grandes familles d'algorithmes permettent de fusionner automatiquement des modifications concurrentes sur du texte, des listes ou des compteurs : la **transformation opérationnelle** (**OT**, pour *operational transformation*, utilisée par exemple par Google Docs) et les **CRDT** (*conflict-free replicated data types*, utilisés par Yjs, Automerge ou certaines bases distribuées).

Prenons un exemple classique : deux appareils partent du mot `ice`. En parallèle, le premier insère `n` au début pour obtenir `nice`, et le second ajoute `!` à la fin pour obtenir `ice!`. Les deux doivent converger vers `nice!`, mais ils s'y prennent très différemment :

```mermaid
flowchart TB
    accTitle: Fusion concurrente de nice et ice! par OT puis par CRDT
    accDescr: En OT, l'index d'insertion du point d'exclamation est transformé de 3 vers 4 après l'insertion de n à l'index 0. En CRDT, chaque caractère a un identifiant immuable et l'insertion référence le caractère précédent sans aucune transformation.
    subgraph ot["Approche OT (index transformés)"]
        o0["Départ : i(0) c(1) e(2)"]
        o1["Appareil 1 : insère 'n' à l'index 0 → nice"]
        o2["Appareil 2 : insère '!' à l'index 3 → ice!"]
        o3["Fusion : l'index 3 est décalé en 4 → nice!"]
        o0 --> o1 --> o3
        o0 --> o2 --> o3
    end
    subgraph crdt["Approche CRDT (identifiants immuables)"]
        c0["Départ : i(1A) c(2A) e(3A)"]
        c1["Appareil 1 : insère 'n'(4A) après début → nice"]
        c2["Appareil 2 : insère '!'(4B) après 3A → ice!"]
        c3["Fusion directe dans n'importe quel ordre → nice!"]
        c0 --> c1 --> c3
        c0 --> c2 --> c3
    end
```

- **Avec OT**, chaque opération enregistre une position numérique (`insérer '!' à l'index 3`). Si on appliquait brutalement cette opération sur `nice`, on obtiendrait `nic!e`. Il faut donc **transformer** les index en tenant compte des opérations concurrentes déjà appliquées (l'index 3 devient 4). En pratique, cela repose presque toujours sur un serveur central pour arbitrer l'ordre des transformations.
- **Avec un CRDT**, on abandonne les positions numériques : chaque caractère reçoit un **identifiant unique et immuable** (`1A`, `2A`, `3A`) et chaque insertion précise après quel identifiant elle se place (`'!'` après `3A`). Si deux utilisateurs insèrent exactement au même endroit, un ordre déterministe sur les identifiants départage les caractères. Toutes les copies convergent ainsi sans serveur central et quel que soit l'ordre de réception des messages.

Les bibliothèques **Yjs** et **Automerge** mettent en œuvre des CRDT pour JavaScript (texte, listes, objets JSON). Les CRDT ont toutefois deux limites importantes. D'abord, mémoriser les identifiants et les suppressions consomme davantage de mémoire et d'espace disque. Surtout, un CRDT garantit uniquement la **convergence** des copies, jamais le respect d'une règle métier globale : si deux personnes réservent la même salle hors connexion, un CRDT fusionnera proprement deux réservations incompatibles. Pour faire respecter une contrainte d'unicité ou un stock limité, une autorité centrale reste indispensable.

## Offline-first, local-first et les sept idéaux

On confond souvent deux expressions proches :

- Une application **offline-first** permet de lire et d'écrire sans connexion grâce à une copie locale et un moteur de synchronisation, même si ses données dépendent entièrement des serveurs d'un éditeur précis (comme un client mobile synchronisé avec un service propriétaire).
- Un logiciel **local-first** va plus loin : non seulement il fonctionne hors connexion et répond instantanément, mais il reste utilisable même si l'entreprise qui l'a créé ferme ses serveurs, par exemple grâce à des fichiers locaux ou à un protocole de synchronisation ouvert que plusieurs hébergeurs peuvent prendre en charge. Git en est un exemple célèbre (même s'il n'est pas temps réel) : tu peux synchroniser ton dépôt avec GitHub, GitLab ou ton propre serveur.

Le laboratoire Ink & Switch a formalisé cette vision autour de sept idéaux :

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

Ce domaine évolue très vite : des outils apparaissent, changent de modèle économique ou s'arrêtent d'une année à l'autre. Avant d'en choisir un, vérifie l'état actuel du projet, sa licence, la possibilité de l'héberger toi-même et la façon de récupérer tes données s'il disparaît.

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
