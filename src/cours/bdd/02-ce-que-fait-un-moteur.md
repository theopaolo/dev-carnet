---
title: "Ce que fait un moteur"
order: 2
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-07"
---

# Ce que fait un moteur

**Question du chapitre : que se passe-t-il entre `INSERT` et une donnée vraiment enregistrée ?**

Quand une application envoie une requête SQL, elle reçoit une réponse en quelques millisecondes. Entre les deux, le moteur de la base a choisi un chemin d'accès, lu des données sur le disque, protégé l'écriture contre une panne et évité que deux utilisateurs écrasent le travail l'un de l'autre. Tu n'as pas besoin de savoir construire un moteur, mais comprendre quelques-uns de ses mécanismes explique pourquoi une base est rapide pour certaines requêtes, lente pour d'autres, et plus ou moins fiable selon sa configuration.

## Les quatre tâches d'un moteur

Un moteur de base de données (ou SGBD, pour système de gestion de base de données) prend en charge quatre tâches que ton application n'a plus à coder elle-même :

1. **Comprendre la requête** et choisir comment y répondre.
2. **Ranger les données** sur le disque et les retrouver rapidement.
3. **Protéger les écritures validées**, même si le courant est coupé une seconde plus tard.
4. **Faire travailler plusieurs personnes en même temps** sans qu'elles écrasent le travail des autres.

Ce chapitre reprend ces quatre tâches avec les données de **La Fabrique**, la plateforme collaborative où des membres créent des projets et y contribuent (son modèle est détaillé dans [Comprendre le modèle relationnel](/sql-orm/01-modele-relationnel/)). Le découpage vient de l'article *Architecture of a Database System* de Hellerstein, Stonebraker et Hamilton, publié en 2007, qui reste une référence pour comprendre l'intérieur d'un moteur relationnel. La [page sur l'architecture de SQLite](https://www.sqlite.org/arch.html) reprend la même organisation sur un moteur plus léger.

## Le parcours d'une requête

Une requête SQL décrit le résultat voulu, sans dire comment l'obtenir. Le moteur la traite en trois étapes : d'abord, il **analyse** le texte pour vérifier la syntaxe et les noms de tables, ensuite il **planifie** la réponse en choisissant un chemin parmi plusieurs possibles, et enfin il **exécute** ce plan et renvoie les lignes correspondantes.

C'est l'étape de planification qui pèse le plus sur les performances. Avec SQLite, la commande `EXPLAIN QUERY PLAN` affiche le plan choisi. Sur la base de La Fabrique, voici ce qu'on obtient en cherchant les projets d'un membre :

```sql
EXPLAIN QUERY PLAN
SELECT title FROM projects WHERE owner_id = 1;
-- SEARCH projects USING INDEX projects_owner_id_idx (owner_id=?)
```

`SEARCH` signifie que le moteur va directement aux bonnes lignes grâce à un index. En revanche, chercher les projets actifs donne un tout autre plan :

```sql
EXPLAIN QUERY PLAN
SELECT title FROM projects WHERE status = 'active';
-- SCAN projects
```

`SCAN` signifie que le moteur lit toute la table, ligne par ligne, parce qu'aucun index ne porte sur `status`. Avec cinq projets, la différence est invisible, mais avec un million de projets, elle se compte en secondes. Le cours SQL et ORM montre comment [choisir et observer un index](/sql-orm/07-performance-et-concurrence/#choisir-et-observer-un-index) sur un exemple complet.

## Les données sont rangées en pages

Un moteur ne lit pas le disque ligne par ligne, mais par **pages**, c'est-à-dire par blocs de taille fixe : 4 096 octets par défaut dans SQLite et 8 192 octets dans PostgreSQL. Même pour lire une seule ligne, le moteur doit donc charger toute la page qui la contient.

La base de La Fabrique l'illustre bien : même avec très peu de données, elle occupe déjà 14 pages, soit 57 344 octets (environ 56 kilooctets). La raison est simple : chaque table et chaque index occupe au moins sa propre page. La Fabrique compte 5 tables, 8 index (dont ceux que SQLite crée seul pour les clés primaires composées et les colonnes `UNIQUE`) et une page qui décrit le schéma, soit 14 pages au total (5 + 8 + 1).

```sql
PRAGMA page_size;   -- 4096
PRAGMA page_count;  -- 14
```

Cette organisation a deux conséquences pratiques. D'une part, lire une seule ligne coûte presque autant que lire toutes ses voisines rangées dans la même page. D'autre part, la rapidité d'un moteur dépend avant tout du nombre de pages qu'il doit lire pour répondre à une requête.

## Un index est un arbre trié

Un index est une structure à part, triée sur une ou plusieurs colonnes, qui indique où trouver chaque ligne. La plupart des moteurs relationnels rangent leurs index dans un **arbre B**. Chaque page de l'arbre contient des clés triées et des pointeurs vers les pages du niveau inférieur. Pour trouver une valeur, le moteur part de la racine et descend d'un niveau à chaque page lue.

Un arbre B est très peu profond. Supposons qu'une entrée d'index occupe environ 16 octets : une page de 4 096 octets en contient alors environ 256 (4 096 / 16). Arrondissons à 250 :

- Avec un niveau, l'arbre pointe vers 250 lignes.
- Avec deux niveaux, il atteint 62 500 lignes (250 × 250).
- Avec trois niveaux, il atteint 15 625 000 lignes (62 500 × 250).
- Avec quatre niveaux, il atteint environ 3,9 milliards de lignes.

Trouver une ligne parmi quinze millions demande donc de lire trois ou quatre pages, au lieu de parcourir toute la table.

Un index a cependant un prix : il ralentit les écritures. Dès qu'on ajoute, modifie ou supprime une ligne, le moteur doit aussi mettre à jour tous les index de la table. Dans La Fabrique, enregistrer une contribution modifie trois endroits : la table `contributions`, l'index de sa clé primaire et l'index `contributions_project_id_idx`. Un index accélère donc certaines lectures, mais il alourdit toutes les écritures. C'est pourquoi on n'en crée un que pour répondre à une requête fréquente, jamais par simple précaution.

## Le journal protège les écritures validées

Quand une application reçoit la confirmation d'un `COMMIT`, elle compte sur une promesse : la modification survivra à une panne. C'est la **durabilité**, le D de ACID, présentée dans le cours SQL et ORM avec les [garanties ACID](/sql-orm/03-ecrire-et-proteger/#lire-les-garanties-acid).

Pour tenir cette promesse, un moteur ne modifie pas directement les pages de la base. Il note d'abord le changement à la fin d'un fichier à part, appelé **journal d'écriture anticipée** (*write-ahead log*, ou WAL), puis demande au système d'exploitation de l'écrire physiquement sur le disque. C'est seulement à ce moment-là qu'il confirme le `COMMIT`. Les pages principales de la base sont mises à jour plus tard, en arrière-plan.

```mermaid
sequenceDiagram
    accTitle: Le chemin d'une écriture avec un journal
    accDescr: L'application envoie un INSERT puis un COMMIT. Le moteur ajoute la modification au journal et force son écriture sur le disque avant de confirmer. Plus tard, il recopie le journal dans le fichier de la base.
    participant A as Application
    participant M as Moteur
    participant J as Journal
    participant B as Fichier de la base
    A->>M: INSERT puis COMMIT
    M->>J: Ajoute la modification à la fin
    M->>J: Force l'écriture sur le disque
    M-->>A: COMMIT confirmé
    Note over M,B: Plus tard, en dehors de la requête
    M->>B: Recopie les modifications dans les pages
```

Si le courant est coupé après la confirmation, le journal est déjà sur le disque. Au redémarrage, le moteur le relit et rejoue les modifications qui n'avaient pas encore été recopiées. De plus, écrire à la fin d'un fichier est bien plus rapide que de modifier des pages dispersées sur le disque.

PostgreSQL utilise toujours ce mécanisme. SQLite emploie par défaut un autre procédé, le journal d'annulation, mais propose le mode WAL en option avec `PRAGMA journal_mode = WAL`, ce qui est généralement recommandé pour une application web. La [documentation de SQLite sur le mode WAL](https://www.sqlite.org/wal.html) détaille ses avantages et ses limites.

La durabilité dépend aussi de la configuration. Forcer l'écriture sur le disque prend du temps, si bien que certains réglages l'espacent pour aller plus vite. Quand on active son journal, Redis l'écrit sur le disque une fois par seconde par défaut : on risque donc de perdre la dernière seconde d'écritures en cas de panne. Ce compromis peut convenir à un cache, mais certainement pas à des paiements. Enfin, un journal sur disque protège contre un arrêt brutal du serveur, mais pas contre la destruction du disque lui-même : la durabilité complète repose toujours sur l'association du journal, de la réplication et des sauvegardes.

## Plusieurs personnes écrivent en même temps

Une base partagée reçoit des requêtes de plusieurs personnes au même moment. Le moteur doit éviter qu'une écriture en écrase une autre ou qu'une lecture voie une modification à moitié faite. Les moteurs ne règlent pas ce problème de la même façon, et cette différence pèse dans le choix d'une base.

**SQLite ne traite qu'une seule écriture à la fois pour toute la base.** Deux personnes qui modifient deux projets différents passent donc l'une après l'autre. En mode WAL, les lectures continuent pendant une écriture et une écriture n'attend pas la fin des lectures. Comme une écriture dure souvent moins d'une milliseconde, cette file d'attente reste invisible pour la plupart des sites.

**PostgreSQL traite plusieurs écritures en même temps.** Deux personnes qui modifient deux lignes différentes travaillent en parallèle, tandis que deux personnes qui modifient la même ligne passent l'une après l'autre : la seconde attend que la première ait validé ou annulé sa transaction.

Ces règles protègent la base, mais pas toujours la logique de l'application. Par exemple, deux personnes peuvent lire la même valeur, la modifier chacune de leur côté, puis enregistrer leur changement l'une après l'autre : la seconde écriture efface alors la première sans déclencher d'erreur. Le cours SQL et ORM explique cette [mise à jour perdue](/sql-orm/07-performance-et-concurrence/#comprendre-une-mise-a-jour-perdue) et la façon de l'éviter.

## Arbre B ou arbre LSM

*Approfondissement*

L'arbre B met à jour les pages sur place, ce qui oblige chaque écriture à modifier plusieurs blocs dispersés sur le disque. Pour une application qui écrit énormément, par exemple des millions de mesures de capteurs par heure, ce coût devient un frein.

L'**arbre LSM** (*log-structured merge tree*) fait le compromis inverse. Les écritures arrivent d'abord dans une table triée en mémoire, protégée par un journal. Quand cette table est pleine, le moteur l'écrit d'un seul bloc dans un nouveau fichier trié qui ne sera plus jamais modifié. En arrière-plan, une tâche de **compaction** fusionne régulièrement ces fichiers et retire les anciennes versions des données.

Les écritures deviennent ainsi très rapides, puisqu'elles se contentent d'ajouter des données en fin de fichier. En contrepartie, les lectures coûtent plus cher : une même valeur peut se trouver en mémoire ou dans l'un des fichiers précédents, que le moteur doit parcourir du plus récent au plus ancien (les moteurs ajoutent souvent des filtres de Bloom pour savoir rapidement qu'une clé est absente d'un fichier). De plus, la compaction consomme du disque et du processeur à des moments qu'on ne contrôle pas toujours. À l'inverse, l'arbre B garde chaque clé à un seul endroit, ce qui facilite la pose de verrous et l'isolation forte des transactions.

RocksDB, Cassandra et ScyllaDB reposent sur des arbres LSM, tandis que SQLite, PostgreSQL et MySQL utilisent des arbres B. Les livres *Designing Data-Intensive Applications* (2e édition) de Martin Kleppmann et Chris Riccomini et *Database Internals* d'Alex Petrov comparent ces deux structures en détail.

## Garder plusieurs versions d'une ligne

*Approfondissement*

Le contrôle de concurrence multiversion (*multiversion concurrency control*, ou MVCC) permet aux lectures de ne jamais attendre la fin des écritures. C'est le mécanisme utilisé par PostgreSQL, MySQL (avec InnoDB) et Oracle.

Le principe tient en une idée : une modification ne remplace pas la ligne existante, elle en crée une nouvelle version tout en gardant l'ancienne. Chaque transaction lit alors un **instantané** de la base, c'est-à-dire les versions déjà validées au moment où cet instantané est pris, en ignorant les modifications plus récentes. Selon le niveau d'isolation choisi, cet instantané est pris au début de chaque requête ou au début de la transaction.

Prenons un exemple dans La Fabrique. Ada renomme le projet "Site de recettes" en "Recettes de saison", sans avoir encore validé. Pendant ce temps, Bruno affiche la liste des projets : il voit encore "Site de recettes", sans avoir à attendre et sans tomber sur un changement à moitié appliqué. Dès que la transaction d'Ada est validée, les nouvelles lectures voient "Recettes de saison". Attention toutefois : les instantanés protègent les lectures, mais n'empêchent pas toutes les anomalies entre écritures concurrentes. Deux transactions peuvent par exemple lire le même instantané, vérifier chacune qu'une règle métier est respectée, puis modifier deux lignes différentes et violer cette règle une fois réunies (un phénomène appelé biais d'écriture, ou *write skew*).

Comme ces anciennes versions finissent par occuper de l'espace disque, PostgreSQL les supprime régulièrement grâce à une tâche de nettoyage automatique appelée `VACUUM`. Si une table est modifiée très souvent et que ce nettoyage prend du retard, sa taille peut alors augmenter sensiblement. La [documentation de PostgreSQL sur le MVCC](https://www.postgresql.org/docs/current/mvcc-intro.html) présente ce mécanisme et les niveaux d'isolation. Le cours SQL et ORM montre comment [adapter la transaction au moteur](/sql-orm/07-performance-et-concurrence/#adapter-la-transaction-au-moteur).

## Ce que ces mécanismes changent dans un choix

Les mécanismes d'un moteur se traduisent en questions concrètes au moment de choisir une base.

| Mécanisme | Question à poser pour un projet |
| --- | --- |
| Plan de requête | Les requêtes fréquentes de l'application peuvent-elles éviter de lire toute une table ? |
| Pages et index | Combien d'index faut-il, et l'application écrit-elle assez souvent pour que leur coût compte ? |
| Journal | Quelle perte de données est acceptable en cas de panne : aucune, une seconde ou une heure ? |
| Concurrence | Combien de personnes écrivent en même temps, et modifient-elles les mêmes lignes ou des lignes différentes ? |
| Arbre B ou arbre LSM | L'application fait-elle surtout des lectures, ou bien des écritures en très grand volume ? |

Pour la plupart des applications web, un moteur relationnel avec des arbres B, un journal et quelques index bien choisis répond à toutes ces questions. Ces différences deviennent vraiment décisives quand un besoin sort de l'ordinaire : des écritures massives, aucune perte de données tolérée ou des centaines de modifications simultanées sur les mêmes lignes.

## Exercice

Pour chaque situation, indique le mécanisme en jeu et ce que tu vérifierais avant de conclure, en posant les calculs étape par étape.

1. Une application de vote en direct utilise SQLite. Pendant un concert, 1 500 personnes votent dans la même minute. Quelqu'un affirme que SQLite ne tiendra pas, parce qu'il ne traite qu'une seule écriture à la fois.
2. Un tableau de bord affiche les contributions par rôle. La page met plusieurs secondes à s'afficher depuis que la table a dépassé un million de lignes.
3. Un service de base de données hébergée propose une option qui rend les écritures dix fois plus rapides, en confirmant le `COMMIT` avant que le journal soit écrit sur le disque.

Pour t'entraîner sur une vraie base, télécharge [schema.sql](/ressources/sql-orm/schema.sql) et [seed.sql](/ressources/sql-orm/seed.sql), charge-les dans SQLite, puis compare le plan de `SELECT * FROM contributions WHERE role = 'auteur'` avant et après `CREATE INDEX contributions_role_idx ON contributions(role)`.

**Éléments de réponse.** Pour la première situation, 1 500 votes en 60 secondes représentent 25 écritures par seconde (1 500 / 60). Si chacune dure environ une milliseconde, elles n'occupent le moteur que 25 millisecondes par seconde : la file d'attente reste donc très courte, et mieux vaut mesurer avant d'envisager un changement de base. Pour la deuxième situation, le plan montre probablement `SCAN contributions`, si bien qu'un index sur `role` est à envisager. Pour la troisième situation, cette option sacrifie la durabilité au profit de la vitesse : en cas de panne, des écritures déjà confirmées à l'application peuvent disparaître.

## À retenir

1. Un moteur lit et écrit le disque par pages, et un index en arbre B permet de retrouver une ligne parmi des millions en lisant seulement trois ou quatre pages.
2. Un index accélère certaines lectures mais ralentit toutes les écritures, tandis que le journal d'écriture anticipée garantit qu'une écriture validée survit à une panne.
3. SQLite ne traite qu'une seule écriture à la fois alors que PostgreSQL en exécute plusieurs en parallèle, mais cet écart ne compte vraiment qu'une fois calculé le nombre réel d'écritures simultanées.
