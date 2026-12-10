---
title: "Ce que fait un moteur"
order: 2
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-09"
---

# Ce que fait un moteur

**Question du chapitre : que se passe-t-il entre `INSERT` et une donnée vraiment enregistrée ?**

Quand une application envoie une requête SQL, elle reçoit une réponse en quelques millisecondes. Cette apparente simplicité masque un ensemble de mécanismes délicats : entre l'envoi du texte et le retour des résultats, le moteur a choisi une stratégie d'exécution, lu des blocs précis sur le disque, garanti que l'écriture survivrait à une coupure de courant et isolé plusieurs utilisateurs qui travaillaient au même instant.

Tu n'as pas besoin de savoir coder un moteur de base de données pour concevoir une application. En revanche, comprendre les grandes pièces qui le composent explique concrètement pourquoi certaines requêtes sont instantanées et d'autres lentes, pourquoi un index a un coût caché, et pourquoi deux bases ne réagissent pas pareil sous forte charge.

## Les quatre responsabilités d'un moteur

Un moteur de base de données (ou **SGBD**, pour système de gestion de base de données) prend en charge quatre responsabilités que ton code applicatif n'auras plus à faire :

1. **Interpréter la requête** et choisir un plan d'exécution efficace.
2. **Organiser les données sur le disque** afin de les relire avec le moins d'accès possible.
3. **Garantir la durabilité**, pour qu'une écriture confirmée survive à un crash ou à une coupure électrique.
4. **Orchestrer la concurrence**, afin que plusieurs utilisateurs puissent lire et écrire en même temps sans corrompre les données.

```mermaid
flowchart LR
    accTitle: Les composants internes d'un moteur de base de données
    accDescr: Une requête SQL traverse l'analyseur, le planificateur, puis le moteur d'exécution qui s'appuie sur le gestionnaire de concurrence et le moteur de stockage composé des pages de données et du journal WAL.
    req["Requête SQL"]
    parse["Analyseur<br/>syntaxe et schéma"]
    plan["Planificateur<br/>choix des index et du coût"]
    exec["Moteur d'exécution<br/>et concurrence"]
    store[("Pages sur disque<br/>tables et index")]
    wal[("Journal WAL<br/>écritures séquentielles")]
    req --> parse --> plan --> exec
    exec --> store
    exec --> wal
```

<details class="course-details">
<summary>Aller plus loin : un dossier de fichiers texte ou Markdown est-il une base de données ?</summary>

Un dossier structuré de fichiers `.md` ou `.txt` (comme dans les CMS sans base de données Statamic et Kirby, un générateur de site statique ou un wiki Markdown) constitue bien une **base de données** au sens large, car il conserve des données sources organisées et réutilisables. En revanche, il ne joue pas le rôle de **SGBD** : sans moteur dédié, ton application doit composer avec l'absence d'index natif (il faut parcourir les fichiers ou maintenir un cache dérivé), l'absence de transaction atomique sur plusieurs fichiers en cas de panne et le risque d'écrasement lors d'écritures simultanées. Ce compromis reste très pertinent pour du contenu éditorial ou une base de connaissances peu concurrente (voir [Les bases en fichiers plats](/bdd/04-familles-de-bases/#les-bases-en-fichiers-plats)).

</details>

## Le parcours d'une requête

Une requête SQL est **déclarative** : elle décrit le résultat souhaité sans préciser l'algorithme pour l'obtenir, et c'est le moteur qui se charge de trouver la meilleure méthode.

D'abord, la requête passe par un **analyseur** qui vérifie que la syntaxe est valide et que les tables et colonnes citées existent bien. Ensuite, le **planificateur** (ou optimiseur) explore plusieurs chemins possibles : parcourir toute la table, utiliser un index, ou inverser l'ordre d'une jointure. Il s'appuie sur des statistiques internes sur la taille des tables et la répartition des valeurs pour estimer le chemin le moins coûteux. Enfin, le **moteur d'exécution** déroule ce plan et renvoie les lignes.

C'est le planificateur qui décide l'essentiel des performances. Avec SQLite, la commande `EXPLAIN QUERY PLAN` affiche le choix retenu. Dans **La Fabrique**, chercher les projets d'un membre donne ceci :

```sql
EXPLAIN QUERY PLAN
SELECT title FROM projects WHERE owner_id = 1;
-- SEARCH projects USING INDEX projects_owner_id_idx (owner_id=?)
```

Le mot `SEARCH` indique que le moteur saute directement aux lignes pertinentes grâce à un index. À l'inverse, chercher les projets actifs produit un tout autre plan :

```sql
EXPLAIN QUERY PLAN
SELECT title FROM projects WHERE status = 'active';
-- SCAN projects
```

Ici, `SCAN` signifie que le moteur lit toute la table du début à la fin, ligne par ligne, faute d'index sur `status`. Avec cinq projets, l'écart est imperceptible, alors que sur un million de projets, on passe de quelques millisecondes à plusieurs secondes.

Pourtant, même si un index existait sur `status`, le planificateur pourrait volontairement choisir de l'ignorer si 90 % des projets étaient actifs. L'analogie du livre aide à comprendre pourquoi : dans un manuel de 500 pages, si tu cherches un mot rare qui n'apparaît que sur 3 pages, ouvrir l'index à la fin du livre pour sauter directement à ces 3 pages te fait gagner énormément de temps. En revanche, si ce mot figure sur 450 pages sur 500, consulter l'index puis faire 450 allers-retours vers des pages dispersées prend plus de temps que de simplement feuilleter le livre de la page 1 à la page 500 d'un seul trait. Sur un disque, c'est exactement pareil : une lecture séquentielle de toute la table est plus rapide que des milliers de sauts aléatoires guidés par un index.

## Les données sont rangées en pages

Un disque dur ou un SSD ne lit pas les données octet par octet : le matériel comme le système d'exploitation transfèrent toujours des **blocs de taille fixe** (en général 4 kilooctets). Un moteur de base de données s'aligne sur ce fonctionnement et découpe ses fichiers en cases de taille identique appelées **pages** : 4 096 octets (4 Ko) par défaut dans SQLite, 8 192 octets (8 Ko) dans PostgreSQL.

Imagine une page comme un tiroir de taille fixe. Dans un tiroir de 4 Ko, le moteur range plusieurs lignes de la même table côte à côte (par exemple une quarantaine de lignes de 100 octets chacune). Mais il ne mélange jamais deux tables ou deux index dans le même tiroir. Cela entraîne deux conséquences très concrètes :

- **On ne lit jamais moins qu'une page entière.** Même si ta requête ne demande qu'une seule petite ligne de 50 octets, le moteur doit charger en mémoire le bloc entier de 4 Ko qui la contient.
- **Une table presque vide occupe au moins une page.** Dans La Fabrique, même avec une poignée de lignes de test, le fichier de la base occupe déjà 14 pages, soit 57 344 octets (environ 56 Ko). Pourquoi ? Parce qu'il faut au minimum un tiroir de 4 Ko pour chacune des 5 tables, un tiroir pour chacun des 8 index (dont ceux que SQLite crée tout seul pour les clés primaires composées et les colonnes `UNIQUE`), plus 1 tiroir qui décrit le schéma de la base : 5 + 8 + 1 = 14 pages.

```sql
PRAGMA page_size;   -- 4096 octets par page
PRAGMA page_count;  -- 14 pages au total
```

Cette organisation explique une règle centrale en performance : **la vitesse d'une requête dépend avant tout du nombre de pages qu'elle oblige à lire sur le disque**. Lire une ligne ou lire les quarante lignes rangées dans la même page coûte presque le même prix, alors qu'aller ouvrir dix mille pages dispersées sur le disque devient très lent.

## Un index est un arbre trié

Pour éviter d'ouvrir toutes les pages d'une table, le moteur maintient des **index** : des structures séparées, triées sur une ou plusieurs colonnes, qui fonctionnent comme le sommaire d'un livre et indiquent dans quelle page se trouve chaque ligne.

La quasi-totalité des moteurs relationnels stockent leurs index sous forme d'**arbre B** (*B-tree*). Pour bien comprendre son intérêt, comparons deux façons de construire un arbre trié pour 15 millions de lignes :

- **Un arbre "haut" (ou profond), comme un arbre binaire** : chaque étape ne divise la recherche qu'en **2 branches** (plus petit à gauche, plus grand à droite). Pour isoler une valeur parmi 15 millions en coupant sans cesse en deux, il faut descendre **24 étages** (car 2 puissance 24 vaut environ 16,7 millions). Si chaque étage demande un accès disque, il faut jusqu'à 24 lectures sur le disque pour trouver une seule ligne.
- **Un arbre "plat" (très large, peu d'étages), comme l'arbre B** : au lieu de ne mettre qu'une seule clé par nœud, le moteur remplit **une page entière de 4 Ko** à chaque nœud. Si chaque entrée (la valeur + l'adresse de la page suivante) pèse environ 16 octets, une seule page contient environ **250 clés**, et donc **250 branches** qui partent d'un même nœud.

```mermaid
flowchart TD
    accTitle: Recherche dans un arbre B à trois niveaux
    accDescr: Le moteur part de la page racine, choisit l'intervalle contenant la clé 42, descend dans une page interne, puis atteint la feuille qui pointe vers la ligne complète.
    root["Étage 1 (page racine)<br/>[ 1..30 | 31..60 | 61..100 ] (jusqu'à 250 branches)"]
    n1["Étage 2 (page interne)<br/>[ 1..10 | 11..20 | 21..30 ]"]
    n2["Étage 2 (page interne)<br/>[ 31..40 | 41..50 | 51..60 ]"]
    n3["Étage 2 (page interne)<br/>[ 61..80 | 81..100 ]"]
    leaf["Étage 3 (page feuille)<br/>clé 42 → adresse de la ligne dans la table"]
    root --> n1
    root ==> n2
    root --> n3
    n2 ==> leaf
```

Grâce à ce facteur de 250 branches par page, le nombre de lignes couvertes explose en seulement quelques étages :

- **1 étage** (la racine seule) : 250 lignes.
- **2 étages** (250 branches × 250 branches) : 62 500 lignes.
- **3 étages** (62 500 × 250) : **15 625 000 lignes**.
- **4 étages** (15 625 000 × 250) : environ **3,9 milliards de lignes**.

C'est ce qu'on veut dire quand on dit qu'un arbre B est très **plat** : même avec quinze millions de lignes, le bâtiment n'a que **3 étages**. Pour retrouver une ligne précise, le moteur ne lit donc que **3 ou 4 pages** sur le disque (racine → page interne → feuille → ligne), au lieu d'en parcourir des centaines de milliers.

Deux subtilités comptent beaucoup en pratique. D'abord, **un index accélère certaines lectures au prix d'un ralentissement de toutes les écritures** : chaque `INSERT`, `UPDATE` ou `DELETE` doit mettre à jour la table et chacun de ses index. Dans La Fabrique, ajouter une contribution modifie la table `contributions`, l'index de sa clé primaire et l'index `contributions_project_id_idx`. On ne crée donc jamais un index "au cas où", mais pour servir une requête fréquente identifiée.

Ensuite, dans un **index composite** (portant sur plusieurs colonnes, par exemple `(project_id, role)`), l'ordre des colonnes est décisif. Comme un annuaire trié par nom puis par prénom, cet index accélère les recherches par `project_id` seul ou par `project_id` et `role` ensemble, mais ne sert à rien si l'on filtre uniquement sur `role`.

## Le journal protège les écritures validées

Quand une application reçoit la confirmation d'un `COMMIT`, le moteur lui fait une promesse : même si la machine perd son alimentation une milliseconde plus tard, cette modification ne disparaîtra pas. C'est la **durabilité**, le D des garanties **ACID**.

Si le moteur devait modifier immédiatement plusieurs pages dispersées sur le disque (la table plus ses index) avant de répondre, une panne en plein milieu laisserait le fichier à moitié écrit et corrompu, et chaque écriture serait lente. À la place, il inscrit d'abord le changement à la fin d'un fichier séquentiel séparé, appelé **journal d'écriture anticipée** (**WAL**, pour *write-ahead log*), puis demande au système d'exploitation de forcer son écriture physique sur le disque. Dès que ce journal est écrit, le moteur confirme le `COMMIT`. La recopie vers les pages principales de la base intervient plus tard, en arrière-plan.

```mermaid
sequenceDiagram
    accTitle: Le chemin d'une écriture avec un journal WAL
    accDescr: L'application envoie un INSERT puis un COMMIT. Le moteur ajoute la modification à la fin du journal et force son écriture sur le disque avant de confirmer. Plus tard, il recopie le journal dans les pages de la base.
    participant A as Application
    participant M as Moteur
    participant J as Journal WAL
    participant B as Pages de la base
    A->>M: INSERT puis COMMIT
    M->>J: Ajoute la modification à la fin
    M->>J: Force l'écriture physique sur le disque
    M-->>A: COMMIT confirmé
    Note over M,B: Plus tard, en arrière-plan
    M->>B: Recopie les modifications dans les pages
```

Ce détour apporte deux bénéfices majeurs. En cas de panne brutale, il suffit au moteur de relire le journal au redémarrage pour rejouer les modifications validées qui n'avaient pas encore atteint les pages principales. De plus, ajouter des octets à la fin d'un seul fichier est beaucoup plus rapide que de déplacer la tête d'écriture sur plusieurs pages éparses.

PostgreSQL repose toujours sur ce mécanisme. SQLite utilise par défaut un autre procédé (le journal d'annulation), mais propose le mode WAL via `PRAGMA journal_mode = WAL`, qui est recommandé pour toute application web.

La durabilité dépend toutefois des réglages choisis. Forcer une écriture physique sur le disque (*fsync*) a un coût, et certains moteurs permettent de l'espacer pour gagner en débit. Quand on active la persistance sur disque de Redis, son journal n'est synchronisé par défaut qu'une fois par seconde : en cas de panne électrique, la dernière seconde d'écritures confirmées peut être perdue. Un tel compromis est acceptable pour un cache ou des compteurs, mais exclu pour un paiement. Enfin, un journal local protège contre un crash logiciel ou une coupure de courant, jamais contre la destruction du disque lui-même : la vraie résilience associe toujours journal, réplication et sauvegardes hors site (voir [Le journal WAL en profondeur](/bdd/02-journal-wal/) pour les LSN, les points de contrôle, Redo/Undo et le PITR).

## Plusieurs personnes écrivent en même temps

Une base partagée sert plusieurs utilisateurs simultanément. Le moteur doit empêcher deux écritures de se corrompre mutuellement et éviter qu'une lecture observe une transaction à moitié appliquée. Les moteurs adoptent sur ce point des architectures très différentes.

**SQLite n'autorise qu'une seule écriture à la fois sur toute la base.** Deux utilisateurs qui modifient deux projets distincts passent l'un après l'autre. En mode WAL, les lectures continuent en parallèle sans attendre les écritures, et les écritures n'attendent pas les lectures. Comme une transaction courte dure souvent moins d'une milliseconde, cette file d'attente reste invisible tant que le débit d'écritures reste modeste.

**PostgreSQL exécute plusieurs écritures en parallèle.** Deux transactions qui modifient deux lignes différentes travaillent simultanément. Seules deux écritures portant sur la même ligne s'attendent, grâce à un verrou au niveau de la ligne : la seconde patiente jusqu'à ce que la première valide ou annule sa transaction.

Ces garde-fous protègent l'intégrité interne de la base, mais pas automatiquement toute la logique métier. Si deux personnes lisent le même compteur (disons `10`), calculent chacune `10 + 1` dans le code de l'application, puis écrivent `11` l'une après l'autre, la seconde écriture écrase silencieusement la première sans erreur : c'est une **mise à jour perdue** (*lost update*). On l'évite en faisant le calcul directement dans la requête (`SET count = count + 1`) ou en posant un verrou explicite dans une transaction.

## Arbre B ou arbre LSM

*Approfondissement*

Pour saisir la différence entre ces deux moteurs de stockage, imagine deux façons de ranger des factures dans un bureau :

- **L'arbre B fonctionne comme un classeur alphabétique.** À chaque nouvelle facture (ou modification), tu ouvres le bon tiroir, tu cherches la bonne chemise et tu remplaces la feuille sur place. Retrouver une facture ensuite est immédiat, car tout est toujours rangé au seul endroit où il doit être. En revanche, quand il arrive des milliers de factures par seconde, ouvrir et refermer des tiroirs partout dans le bureau devient un goulot d'étranglement : sur le disque, modifier une petite ligne oblige à réécrire une page entière de 4 ou 8 Ko, plus le journal WAL, plus les pages d'index concernées (c'est l'**amplification d'écriture**).
- **L'arbre LSM (*log-structured merge tree*) fonctionne comme une pile sur le bureau, rangée plus tard en cartons scellés.** Quand une écriture arrive, le moteur ne cherche rien sur le disque : il l'ajoute simplement dans une liste triée en mémoire vive (la *memtable*), sécurisée par un journal WAL. Quand cette liste est pleine, il la vide d'un seul trait sur le disque dans un fichier trié et **immuable** (une *SSTable*), qu'on ne modifiera plus jamais. Plus tard, en arrière-plan, une tâche de **compaction** fusionne ces cartons entre eux et supprime les anciennes versions ou les doublons.

```mermaid
flowchart LR
    accTitle: Fonctionnement d'un arbre LSM
    accDescr: Les écritures vont dans le journal WAL et la memtable en mémoire. Une fois pleine, la memtable est écrite en SSTables immuables sur disque, puis fusionnée en arrière-plan par la compaction.
    w["Écriture"] --> wal["Journal WAL"]
    w --> mem["Memtable<br/>triée en mémoire"]
    mem -->|"Vidage séquentiel"| s1["SSTable 1<br/>immuable"]
    mem -->|"Vidage séquentiel"| s2["SSTable 2<br/>immuable"]
    s1 --> comp["Compaction<br/>fusion et nettoyage"]
    s2 --> comp
    comp --> s3["SSTable fusionnée"]
```

Comme les écritures sont purement séquentielles, le débit grimpe en flèche. Le prix se paie ailleurs : en lecture, une clé peut se trouver en mémoire ou dans n'importe laquelle des SSTables précédentes, que le moteur doit inspecter de la plus récente à la plus ancienne (ce qui crée une **amplification de lecture**, partiellement atténuée par des filtres de Bloom qui indiquent rapidement qu'une clé est absente d'un fichier). De plus, la compaction consomme par à-coups du disque et du processeur, ce qui peut provoquer des pics de latence imprévisibles.

SQLite, PostgreSQL et MySQL reposent sur des arbres B, bien adaptés aux charges transactionnelles équilibrées et aux transactions strictes. RocksDB, Cassandra et ScyllaDB reposent sur des arbres LSM, conçus pour absorber des flux massifs d'écritures.

## Garder plusieurs versions d'une ligne : le MVCC

*Approfondissement*

Comment permettre à une longue requête de lecture de parcourir une table sans bloquer les utilisateurs qui la modifient au même instant, et sans voir un état incohérent à moitié modifié ? La réponse la plus répandue dans les bases modernes (PostgreSQL, MySQL avec InnoDB, Oracle) s'appelle le **MVCC** (*multiversion concurrency control*).

L'idée centrale est simple : une mise à jour ne remplace pas la ligne existante, elle écrit une **nouvelle version** de la ligne en conservant temporairement l'ancienne, chacune étiquetée par les numéros des transactions qui l'ont créée ou remplacée. Chaque transaction lit ainsi un **instantané** cohérent de la base : elle ne voit que les versions déjà validées au moment de son instantané, et ignore les écritures en cours ou plus récentes. Les lectures ne bloquent jamais les écritures, et les écritures ne bloquent jamais les lectures.

Dans La Fabrique, si Ada renomme "Site de recettes" en "Recettes de saison" sans avoir encore exécuté `COMMIT`, Bruno qui affiche la liste des projets continue de lire l'ancienne version ("Site de recettes") sans attendre. Dès qu'Ada valide sa transaction, les nouvelles lectures voient immédiatement "Recettes de saison". Comme ces anciennes versions finissent par encombrer le disque, PostgreSQL les nettoie périodiquement en arrière-plan grâce au processus `VACUUM`.

L'isolation par instantané protège remarquablement bien les lectures, mais elle laisse passer une anomalie subtile entre deux écritures concurrentes : le **biais d'écriture** (*write skew*). Imagine deux médecins d'astreinte dans un hôpital où la règle impose qu'au moins un médecin reste de garde. Tous deux ouvrent l'application au même instant pour demander leur soirée : chacun lit le même instantané qui indique "2 médecins de garde", constate qu'il reste un collègue pour assurer la garde, puis met à jour **sa propre ligne** pour passer hors astreinte. Comme ils modifient deux lignes différentes, aucun verrou ne les arrête, les deux transactions réussissent, et l'hôpital se retrouve avec zéro médecin de garde. Empêcher ce scénario exige soit un verrouillage explicite (`SELECT ... FOR UPDATE`), soit le niveau d'isolation le plus strict (`SERIALIZABLE`). Pour explorer comment PostgreSQL implémente concrètement ce modèle sur disque (colonnes `xmin` et `xmax`, instantanés, `VACUUM`, mises à jour HOT et comparaison avec MySQL InnoDB), consulte [Le MVCC dans PostgreSQL](/bdd/02-mvcc-postgresql/).

## Relier ces mécanismes à un choix de base

Chaque mécanisme interne éclaire une question concrète au moment de choisir une base pour un projet :

| Mécanisme | Question à poser pour ton projet |
| --- | --- |
| Plan de requête | Les requêtes fréquentes évitent-elles de parcourir toute une table (`SCAN`) ? |
| Pages et index | Quels index sont indispensables, et le volume d'écritures permet-il d'en payer le coût ? |
| Journal WAL | Quelle perte de données est tolérable en cas de panne : aucune ou une seconde ? |
| Concurrence et MVCC | Combien d'écritures arrivent en même temps, et touchent-elles les mêmes lignes ou des règles métier transversales ? |
| Arbre B ou arbre LSM | Le profil penche-t-il vers des lectures et transactions classiques, ou vers des écritures massives en continu ? |

Pour la grande majorité des applications web, un moteur relationnel fondé sur des arbres B, un journal WAL et quelques index ciblés couvre l'ensemble du besoin. Les architectures spécialisées deviennent décisives quand une contrainte sort clairement de l'ordinaire : des millions d'écritures par minute, zéro tolérance de perte ou une forte concurrence sur les mêmes données.

## Exercice

Pour chaque situation, identifie le mécanisme en jeu et précise ce que tu vérifierais avant de trancher, calculs à l'appui :

1. Une application de vote en direct tourne sur SQLite. Pendant une émission, 1 500 personnes votent dans la même minute. Quelqu'un affirme que SQLite va s'effondrer parce qu'il n'exécute qu'une écriture à la fois.
2. Un tableau de bord liste les contributions par rôle. La page met plusieurs secondes à répondre depuis que la table a dépassé un million de lignes.
3. Un hébergeur propose une option qui multiplie par dix la vitesse d'écriture en confirmant le `COMMIT` avant que le journal WAL soit écrit physiquement sur le disque.

Pour observer le planificateur en vrai, télécharge [schema.sql](/ressources/sql-orm/schema.sql) et [seed.sql](/ressources/sql-orm/seed.sql), charge-les dans SQLite, puis compare le résultat de `EXPLAIN QUERY PLAN SELECT * FROM contributions WHERE role = 'auteur'` avant et après `CREATE INDEX contributions_role_idx ON contributions(role)`.

**Éléments de réponse.** Pour la situation 1, 1 500 votes en 60 secondes représentent 25 écritures par seconde (1 500 / 60). À une milliseconde par écriture, le moteur n'est occupé que 25 millisecondes par seconde : la file reste négligeable et il faut mesurer avant de changer de base. Pour la situation 2, le plan affiche probablement `SCAN contributions` : un index sur `role` est à étudier, en vérifiant son impact sur les écritures. Pour la situation 3, l'option sacrifie la durabilité : en cas de panne, des écritures pourtant confirmées à l'application peuvent être perdues.

## À retenir

1. Un moteur lit et écrit le disque par pages : un index en arbre B permet de localiser une ligne parmi des millions en trois ou quatre lectures de pages, au prix d'écritures un peu plus lourdes.
2. Le journal d'écriture anticipée (WAL) garantit qu'une écriture confirmée survit à une coupure brutale, tandis que les arbres LSM optimisent les écritures massives au prix de lectures plus coûteuses.
3. Le MVCC permet aux lectures et aux écritures de cohabiter sans se bloquer, mais n'empêche pas toutes les anomalies applicatives comme la mise à jour perdue ou le biais d'écriture.
