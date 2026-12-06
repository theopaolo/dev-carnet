---
title: "Ce que fait un moteur"
order: 2
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
---

# Ce que fait un moteur

**Question du chapitre : que se passe-t-il entre `INSERT` et une donnée vraiment enregistrée ?**

Quand une application envoie une requête SQL, elle reçoit une réponse en quelques millisecondes. Entre les deux, le moteur de la base a lu des pages sur le disque, choisi un chemin, protégé l'écriture contre une panne et réglé les conflits avec les autres utilisateurs. Ce chapitre n'apprend pas à construire un moteur. Il présente juste assez de mécanismes pour comprendre pourquoi une base est rapide pour certaines questions, lente pour d'autres, et plus ou moins sûre selon sa configuration.

## Les quatre tâches d'un moteur

Un moteur de base de données, ou SGBD, prend en charge quatre tâches que l'application n'a plus à faire elle-même :

1. **Comprendre la requête** et choisir comment y répondre.
2. **Ranger les données** sur le disque et les retrouver rapidement.
3. **Protéger les écritures validées**, même si le courant est coupé une seconde plus tard.
4. **Faire travailler plusieurs personnes en même temps** sans qu'elles abîment les données des autres.

Ce chapitre reprend ces quatre tâches avec les données de l'Atelier, l'exemple du cours [SQL et ORM](/sql-orm/) où des membres portent des projets et y contribuent. Le découpage vient de l'article *Architecture of a Database System* de Hellerstein, Stonebraker et Hamilton, publié en 2007, qui reste une bonne carte d'un moteur relationnel. La [page sur l'architecture de SQLite](https://www.sqlite.org/arch.html) montre le même découpage pour un moteur plus petit.

## Le parcours d'une requête

Une requête SQL décrit le résultat voulu, sans dire comment l'obtenir. Le moteur la traite en trois étapes. Il **analyse** le texte pour vérifier la syntaxe et les noms de tables. Il **planifie** ensuite la réponse, c'est-à-dire qu'il choisit un chemin parmi plusieurs possibles. Il **exécute** enfin ce plan et renvoie les lignes.

La planification est l'étape la plus intéressante pour un projet. SQLite affiche le plan choisi avec `EXPLAIN QUERY PLAN`. Sur la base de l'Atelier, chercher les projets d'un membre donne ce plan :

```sql
EXPLAIN QUERY PLAN
SELECT title FROM projects WHERE owner_id = 1;
-- SEARCH projects USING INDEX projects_owner_id_idx (owner_id=?)
```

`SEARCH` signifie que le moteur va directement aux bonnes lignes grâce à un index. Chercher les projets actifs donne un autre plan :

```sql
EXPLAIN QUERY PLAN
SELECT title FROM projects WHERE status = 'active';
-- SCAN projects
```

`SCAN` signifie que le moteur lit toute la table, ligne par ligne, parce qu'aucun index ne porte sur `status`. Avec cinq projets, la différence ne se voit pas. Avec un million de projets, elle se compte en secondes. Le cours SQL et ORM montre comment [choisir et observer un index](/sql-orm/07-performance-et-concurrence/#choisir-et-observer-un-index) sur un exemple complet.

## Les données sont rangées en pages

Un moteur ne lit pas le disque ligne par ligne. Il le lit par **pages**, des blocs de taille fixe. Une page SQLite mesure 4 096 octets par défaut. Une page PostgreSQL mesure 8 192 octets. Pour lire une seule ligne, le moteur charge toute la page qui la contient.

La base de l'Atelier le montre bien. Elle contient très peu de données, mais elle occupe 14 pages. Le calcul est le suivant : 14 fois 4 096 octets font 57 344 octets, soit environ 56 kilooctets. Chaque table et chaque index occupe au moins sa propre page. L'Atelier a 5 tables, 8 index, dont ceux que SQLite crée seul pour les clés primaires composées et les colonnes `UNIQUE`, et une page qui décrit le schéma : 5 plus 8 plus 1 font 14 pages.

```sql
PRAGMA page_size;   -- 4096
PRAGMA page_count;  -- 14
```

Cette organisation explique deux réalités. Lire une ligne coûte presque autant que lire toutes les lignes voisines, qui sont dans la même page. Et le travail d'un moteur consiste surtout à lire le moins de pages possible pour répondre à une question.

## Un index est un arbre trié

Un index est une structure à part, triée sur une ou plusieurs colonnes, qui indique où se trouvent les lignes. La plupart des moteurs relationnels rangent leurs index dans un **arbre B**. Chaque page de l'arbre contient des clés triées et des pointeurs vers les pages du niveau inférieur. Pour trouver une valeur, le moteur part de la racine et descend d'un niveau à chaque page lue.

Un arbre B est très peu profond. Supposons qu'une entrée d'index occupe environ 16 octets. Une page de 4 096 octets en contient alors environ 4 096 divisé par 16, soit 256. Arrondissons à 250 :

- Avec un niveau, l'arbre désigne 250 lignes.
- Avec deux niveaux, il en désigne 250 fois 250, soit 62 500.
- Avec trois niveaux, il en désigne 62 500 fois 250, soit 15 625 000.
- Avec quatre niveaux, il en désigne 15 625 000 fois 250, soit environ 3,9 milliards.

Trouver une ligne parmi quinze millions demande donc de lire trois ou quatre pages, au lieu de parcourir toute la table.

Un index a pourtant un coût, qui se paie à l'écriture. Chaque ajout, modification ou suppression d'une ligne doit aussi mettre à jour tous les index de la table. Dans l'Atelier, ajouter une contribution écrit dans trois structures : la table `contributions`, l'index de sa clé primaire et l'index `contributions_project_id_idx`. Un index accélère donc certaines lectures et ralentit toutes les écritures. On en crée un pour une question fréquente, jamais par précaution.

## Le journal protège les écritures validées

Quand une application reçoit la confirmation d'un `COMMIT`, elle compte sur une promesse : la modification survivra à une panne. C'est la **durabilité**, le D de ACID, présentée dans le cours SQL et ORM avec les [garanties ACID](/sql-orm/03-ecrire-et-proteger/#lire-les-garanties-acid).

Pour tenir cette promesse, un moteur ne modifie pas directement les pages de la base. Il écrit d'abord la modification à la fin d'un fichier séparé, le **journal d'écriture anticipée**, en anglais *write-ahead log* ou WAL. Il demande ensuite au système d'exploitation de forcer l'écriture de ce journal sur le disque. Ce n'est qu'après qu'il confirme le `COMMIT`. Plus tard, il recopie les modifications du journal dans les pages de la base.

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

Si le courant est coupé après la confirmation, le journal est déjà sur le disque. Au redémarrage, le moteur le relit et rejoue les modifications qui n'avaient pas encore été recopiées. Ajouter à la fin d'un fichier est aussi beaucoup plus rapide que modifier des pages dispersées sur le disque.

PostgreSQL fonctionne toujours avec un journal de ce type. SQLite utilise par défaut un autre mécanisme, le journal d'annulation, et propose le journal d'écriture anticipée en option avec `PRAGMA journal_mode = WAL`. Ce mode est souvent recommandé pour une application web. La [documentation de SQLite sur le mode WAL](https://www.sqlite.org/wal.html) détaille ses avantages et ses limites.

La durabilité dépend aussi de la configuration. Forcer l'écriture sur le disque prend du temps, et certains réglages l'espacent pour aller plus vite. Redis, quand on active son journal, l'écrit sur le disque une fois par seconde par défaut : une panne peut faire perdre la dernière seconde d'écritures. Ce compromis peut convenir à un cache. Il ne convient pas à des paiements.

## Plusieurs personnes écrivent en même temps

Une base partagée reçoit des requêtes de plusieurs personnes au même moment. Le moteur doit éviter qu'une écriture en écrase une autre ou qu'une lecture voie une modification à moitié faite. Les moteurs ne règlent pas ce problème de la même façon, et la différence compte dans un choix.

**SQLite accepte un seul écrivain à la fois pour toute la base.** Deux personnes qui modifient deux projets différents passent l'une après l'autre. En mode WAL, les lectures continuent pendant une écriture, et une écriture n'attend pas la fin des lectures. Comme une écriture dure souvent moins d'une milliseconde, une file d'attente d'écrivains reste invisible pour la plupart des sites.

**PostgreSQL accepte plusieurs écrivains en même temps.** Deux personnes qui modifient deux lignes différentes travaillent en parallèle. Deux personnes qui modifient la même ligne passent l'une après l'autre : la seconde attend que la première ait validé ou annulé sa transaction.

Ces règles protègent la base, mais pas toujours la logique de l'application. Deux personnes peuvent lire la même valeur, la modifier chacune de leur côté et écrire l'une après l'autre. La seconde écriture efface alors la première sans erreur. Le cours SQL et ORM explique cette [mise à jour perdue](/sql-orm/07-performance-et-concurrence/#comprendre-une-mise-a-jour-perdue) et la façon de l'éviter.

## Arbre B ou arbre LSM

*Approfondissement*

L'arbre B modifie les pages là où elles se trouvent. Une écriture peut donc toucher des pages dispersées sur le disque. Pour une application qui écrit énormément, par exemple des millions de mesures de capteurs par heure, ce coût devient un frein.

L'**arbre LSM**, pour *log-structured merge tree*, fait le compromis inverse. Les écritures arrivent d'abord dans une table triée en mémoire, protégée par un journal. Quand cette table est pleine, le moteur l'écrit d'un seul bloc dans un nouveau fichier trié qui ne sera plus jamais modifié. En arrière-plan, un travail de **compaction** fusionne régulièrement ces fichiers et retire les anciennes versions des données.

Le résultat est le suivant. Les écritures sont très rapides, parce qu'elles ajoutent toujours à la fin. Les lectures sont plus coûteuses, parce qu'une valeur peut se trouver dans la mémoire ou dans plusieurs fichiers, du plus récent au plus ancien. La compaction consomme aussi du disque et du processeur à des moments qu'on ne choisit pas toujours.

RocksDB, Cassandra et ScyllaDB utilisent des arbres LSM. SQLite, PostgreSQL et MySQL utilisent des arbres B. Le livre *Database Internals* d'Alex Petrov compare ces deux structures en détail.

## Garder plusieurs versions d'une ligne

*Approfondissement*

Le contrôle de concurrence multiversion, en anglais *multiversion concurrency control* ou MVCC, permet aux lectures de ne jamais attendre les écritures. PostgreSQL, MySQL avec InnoDB et Oracle l'utilisent.

Le principe tient en une idée. Une modification ne remplace pas la ligne : elle crée une nouvelle version de la ligne et garde l'ancienne. Chaque transaction lit un **instantané** de la base. Elle voit les versions validées au moment où cet instantané a été pris, et ignore les versions plus récentes. Selon le niveau d'isolation choisi, l'instantané est pris au début de chaque requête ou au début de la transaction.

Prenons un exemple dans l'Atelier. Ada renomme le projet "Synthé web" en "Synthé modulaire", sans avoir encore validé. Pendant ce temps, Bruno affiche la liste des projets. Bruno voit "Synthé web", sans attendre et sans voir un changement inachevé. Dès que la transaction d'Ada est validée, les nouvelles lectures voient "Synthé modulaire".

Les anciennes versions finissent par occuper de la place. PostgreSQL les retire avec une opération de nettoyage, `VACUUM`, qu'il lance automatiquement. Une table très souvent modifiée peut grossir si ce nettoyage prend du retard. La [documentation de PostgreSQL sur le MVCC](https://www.postgresql.org/docs/current/mvcc-intro.html) présente ce mécanisme et les niveaux d'isolation. Le cours SQL et ORM montre comment [adapter la transaction au moteur](/sql-orm/07-performance-et-concurrence/#adapter-la-transaction-au-moteur).

## Ce que ces mécanismes changent dans un choix

Les mécanismes d'un moteur se traduisent en questions concrètes au moment de choisir une base.

| Mécanisme | Question à poser pour un projet |
| --- | --- |
| Plan de requête | Les questions fréquentes de l'application peuvent-elles éviter de lire toute une table ? |
| Pages et index | Combien d'index faut-il, et l'application écrit-elle assez souvent pour que leur coût compte ? |
| Journal | Quelle perte est acceptable après une panne : aucune, une seconde, une heure ? |
| Concurrence | Combien de personnes écrivent en même temps, et sur les mêmes lignes ou sur des lignes différentes ? |
| Arbre B ou arbre LSM | L'application lit-elle surtout, ou écrit-elle surtout et en très grand volume ? |

Pour la plupart des applications web, un moteur relationnel avec des arbres B, un journal et quelques index bien choisis répond à toutes ces questions. Les mécanismes deviennent décisifs quand une réponse sort de l'ordinaire : des écritures massives, une perte de données inacceptable ou des centaines d'écrivains sur les mêmes lignes.

## Exercice

Pour chaque situation, écris le mécanisme concerné et ce que tu vérifierais avant de conclure. Fais les calculs étape par étape.

1. Une application de vote en direct utilise SQLite. Pendant un concert, 1 500 personnes votent dans la même minute. Quelqu'un affirme que SQLite ne tiendra pas, parce qu'il n'accepte qu'un seul écrivain à la fois.
2. Un tableau de bord affiche les contributions par rôle. La page met plusieurs secondes à s'afficher depuis que la table a dépassé un million de lignes.
3. Un service de base de données hébergée propose une option qui rend les écritures dix fois plus rapides, en confirmant le `COMMIT` avant que le journal soit écrit sur le disque.

Pour t'entraîner sur une vraie base, télécharge [schema.sql](/ressources/sql-orm/schema.sql) et [seed.sql](/ressources/sql-orm/seed.sql), charge-les dans SQLite, puis compare le plan de `SELECT * FROM contributions WHERE role = 'auteur'` avant et après `CREATE INDEX contributions_role_idx ON contributions(role)`.

Éléments de réponse. Pour la première situation, 1 500 votes en 60 secondes font 1 500 divisé par 60, soit 25 écritures par seconde. Si chaque écriture dure environ une milliseconde, l'écrivain unique travaille 25 millisecondes par seconde : la file d'attente reste courte. Il faut mesurer avant de changer de base. Pour la deuxième situation, le plan montre probablement `SCAN contributions`, et un index sur `role` est à envisager. Pour la troisième situation, l'option échange la durabilité contre la vitesse : une panne peut faire perdre des écritures déjà confirmées à l'application.

## À retenir

1. Un moteur lit et écrit le disque par pages, et un index en arbre B permet de trouver une ligne parmi des millions en lisant trois ou quatre pages.
2. Un index accélère certaines lectures et ralentit toutes les écritures, et le journal d'écriture anticipée rend une écriture validée capable de survivre à une panne.
3. SQLite accepte un seul écrivain à la fois et PostgreSQL plusieurs, ce qui compte seulement quand on a calculé le nombre réel d'écritures simultanées.
