---
title: "Le MVCC dans PostgreSQL"
order: 2.6
niveau: approfondissement
publishedAt: "2026-12-09"
updatedAt: "2026-12-09"
---

# Le MVCC dans PostgreSQL

**Question du chapitre : comment PostgreSQL gère-t-il des lectures et des écritures simultanées sans verrous de lecture, et quel prix paie-t-il sur le disque ?**

Dans une application web classique, des dizaines d'utilisateurs consultent des listes ou des tableaux de bord pendant que d'autres modifient les mêmes tables. Si une lecture devait poser un verrou pour éviter de voir une mise à jour à moitié terminée, chaque rapport analytique gèlerait les écritures de tout le site. PostgreSQL, l'un des moteurs relationnels les plus déployés en production, règle ce conflit grâce à son implémentation du **MVCC** (*Multiversion Concurrency Control*). Au lieu d'écraser une ligne sur place, PostgreSQL crée une nouvelle version physique directement dans la table et laisse chaque transaction lire un instantané cohérent. Ce choix d'architecture explique autant la popularité du moteur que ses subtilités d'exploitation : `VACUUM`, gonflement des tables, mises à jour HOT et limite des identifiants de transaction.

## Des versions de lignes dans la table : xmin, xmax et ctid

Dans PostgreSQL, une table est stockée comme un ensemble de pages de 8 Ko appelé le **tas** (*heap*). Ce que l'application perçoit comme une seule ligne logique correspond en réalité à une ou plusieurs versions physiques rangées dans ces pages, appelées des **tuples**.

Pour savoir quelle version appartient à quelle transaction, PostgreSQL ajoute discrètement plusieurs colonnes système cachées dans l'en-tête de chaque tuple :

- **`xmin`** : le numéro de transaction (`xid`, pour *transaction ID*) qui a **créé** cette version de la ligne.
- **`xmax`** : le numéro de transaction qui a **supprimé ou remplacé** cette version. Il vaut `0` tant que le tuple est encore actif.
- **`ctid`** : l'adresse physique exacte du tuple sous la forme `(numéro de page, position dans la page)`, par exemple `(0, 1)`.

Dans **La Fabrique**, observons ce qui se passe dans la page `0` de la table `projects` lors de trois opérations successives sur le projet "Site de recettes" :

1. **Un `INSERT` par la transaction `101`.** PostgreSQL écrit un premier tuple à l'adresse `(0, 1)` avec `xmin = 101` et `xmax = 0`.
2. **Un `UPDATE` par la transaction `104`** qui renomme le projet en "Recettes de saison". PostgreSQL ne touche pas au texte du tuple `(0, 1)`. Il inscrit simplement `xmax = 104` sur l'ancienne version, crée un **nouveau tuple** complet à l'adresse `(0, 2)` avec `xmin = 104` et `xmax = 0`, et fait pointer l'ancien tuple vers le nouveau. Dans PostgreSQL, un `UPDATE` est donc physiquement équivalent à un `DELETE` suivi d'un `INSERT`.
3. **Un `DELETE` par la transaction `108`.** Aucun octet n'est effacé sur le moment : le moteur se contente d'inscrire `xmax = 108` sur le tuple `(0, 2)`.

```mermaid
flowchart LR
    accTitle: Cycle de vie des tuples dans une page PostgreSQL
    accDescr: L'insertion par la transaction 101 crée le tuple (0,1) avec xmin 101 et xmax 0. La mise à jour par la transaction 104 marque xmax 104 sur (0,1) et crée un nouveau tuple (0,2) avec xmin 104. La suppression par la transaction 108 marque xmax 108 sur (0,2).
    t1["Tuple (0, 1) après INSERT<br/>'Site de recettes'<br/>xmin : 101 | xmax : 0"]
    t1d["Tuple (0, 1) après UPDATE<br/>'Site de recettes'<br/>xmin : 101 | xmax : 104"]
    t2["Tuple (0, 2) après UPDATE<br/>'Recettes de saison'<br/>xmin : 104 | xmax : 0"]
    t2d["Tuple (0, 2) après DELETE<br/>'Recettes de saison'<br/>xmin : 104 | xmax : 108"]
    t1 -->|"Tx 104 : UPDATE"| t1d
    t1d -->|"Chaîne ctid"| t2
    t2 -->|"Tx 108 : DELETE"| t2d
```

Ce stockage des versions directement dans la table offre un avantage immédiat en cas d'échec : un `ROLLBACK` est quasi instantané, même après avoir modifié un million de lignes. PostgreSQL n'a rien à défaire page par page. Il lui suffit de marquer la transaction `104` comme annulée dans son journal d'état des transactions (`pg_xact`), et toutes les versions qu'elle a écrites deviennent automatiquement invisibles aux autres requêtes.

<details class="course-details">
<summary>Aller plus loin : observer xmin, xmax, ctid et les bits d'indice (hint bits)</summary>

Dans n'importe quelle instance PostgreSQL, ces colonnes système sont directement interrogeables par une simple requête `SELECT` :

```sql
SELECT ctid, xmin, xmax, title
FROM projects
WHERE id = 1;
```

Après un `UPDATE`, on voit immédiatement `ctid` passer par exemple de `(0, 1)` à `(0, 2)` et `xmin` prendre le numéro de la nouvelle transaction.

Par ailleurs, vérifier l'état d'une transaction dans `pg_xact` à chaque lecture de tuple serait coûteux. Pour éviter cet aller-retour répété, la première requête qui consulte un tuple après le `COMMIT` ou le `ROLLBACK` de sa transaction met à jour deux petits drapeaux directement dans l'en-tête du tuple : les **bits d'indice** (*hint bits*). Les lectures suivantes savent alors en un coup d'œil si `xmin` ou `xmax` est validé ou annulé, sans plus consulter `pg_xact`. Un détail surprenant en découle : dans PostgreSQL, un simple `SELECT` peut parfois marquer une page comme modifiée (*dirty*) en mémoire uniquement pour poser ces bits d'indice.

</details>

## Instantanés et règles de visibilité

Avoir plusieurs versions d'une même ligne dans la table ne suffit pas : il faut une règle déterministe pour que chaque requête sache exactement quelle version afficher et laquelle ignorer. PostgreSQL résout ce problème à l'aide d'un **instantané** (*snapshot*).

Un instantané est une structure mémoire très légère composée de trois informations prises à un instant précis :

1. Le plus ancien numéro de transaction encore en cours (`xmin` de l'instantané) : toute transaction plus ancienne est déjà terminée.
2. Le prochain numéro de transaction pas encore attribué (`xmax` de l'instantané) : toute transaction à partir de ce numéro a démarré après l'instantané.
3. La liste des transactions en cours d'exécution entre ces deux bornes.

Lorsqu'une requête parcourt une page, elle confronte chaque tuple à son instantané. Un tuple est **visible** si deux conditions sont réunies : sa transaction créatrice (`xmin`) était déjà validée avant l'instantané (ou correspond à la transaction courante), et sa transaction de suppression ou remplacement (`xmax`) est soit vide (`0`), soit annulée, soit encore en cours ou plus récente que l'instantané.

Dans **La Fabrique**, supposons qu'Ada ouvre la transaction `104` pour renommer "Site de recettes" en "Recettes de saison", tandis que Bruno lance la transaction `105` au même moment pour afficher la liste des projets :

```mermaid
sequenceDiagram
    accTitle: Lecture concurrente pendant une mise à jour dans PostgreSQL
    accDescr: La transaction 104 d'Ada met à jour le projet sans encore valider. La transaction 105 de Bruno prend son instantané et lit l'ancienne version sans être bloquée. Après le COMMIT d'Ada, une nouvelle requête voit la version mise à jour.
    participant A as Ada (Tx 104)
    participant PG as PostgreSQL (table projects)
    participant B as Bruno (Tx 105)
    A->>PG: BEGIN puis UPDATE (crée tuple (0,2), marque xmax=104 sur (0,1))
    B->>PG: SELECT title FROM projects (instantané : Tx 104 en cours)
    PG-->>B: Renvoie tuple (0,1) : "Site de recettes" (aucun blocage)
    A->>PG: COMMIT (Tx 104 validée)
    B->>PG: Nouvelle requête SELECT (nouvel instantané en READ COMMITTED)
    PG-->>B: Renvoie tuple (0,2) : "Recettes de saison"
```

Le moment exact où PostgreSQL capture cet instantané dépend du **niveau d'isolation** choisi pour la transaction :

- **`READ COMMITTED` (niveau par défaut de PostgreSQL).** Un nouvel instantané est pris au début de **chaque instruction SQL** dans la transaction. Si Bruno exécute deux `SELECT` dans la même transaction et qu'Ada valide entre les deux, le second `SELECT` voit déjà "Recettes de saison".
- **`REPEATABLE READ`.** Un seul instantané est pris au début de la **première requête** de la transaction et conservé jusqu'au `COMMIT`. Toutes les lectures de la transaction observent une photographie figée de la base, ce qui est idéal pour exporter un bilan comptable cohérent sur plusieurs tables. Si deux transactions en `REPEATABLE READ` tentent de modifier la même ligne, la seconde échoue proprement avec une erreur de concurrence au lieu d'écraser silencieusement la première.
- **`SERIALIZABLE` (*Serializable Snapshot Isolation*, SSI).** PostgreSQL conserve la même vitesse de lecture sans verrous bloquants, mais surveille les dépendances lecture-écriture entre transactions concurrentes. Ce niveau détecte les anomalies transversales comme le **biais d'écriture** (*write skew*), où deux médecins d'astreinte lisent le même instantané indiquant "2 médecins de garde" et mettent chacun hors astreinte sa propre ligne. En `SERIALIZABLE`, la seconde transaction est rejetée avec le code d'erreur `40001`, charge à l'application de la réessayer.

## Le coût caché : tuples morts, gonflement et VACUUM

Conserver les anciennes versions directement dans les pages de la table a une contrepartie directe : chaque `UPDATE` et chaque `DELETE` laisse derrière lui un **tuple mort** (*dead tuple*). Tant qu'au moins une transaction ouverte possède un instantané assez ancien pour voir ce tuple, PostgreSQL doit le garder intact. Mais une fois toutes ces transactions terminées, ce tuple ne sert plus à personne et continue pourtant d'occuper de l'espace sur le disque, dans le cache mémoire et dans les index.

Si rien ne nettoyait ces tuples morts, une table qui subit beaucoup de mises à jour subirait un **gonflement** (*table bloat*) : une table de 50 000 lignes pesant utilement 20 Mo peut finir par occuper plusieurs gigaoctets presque vides. Les parcours séquentiels deviennent alors dix fois plus lents, car le moteur doit lire des milliers de pages remplies de versions périmées.

Pour éviter cette dérive, PostgreSQL fait tourner en arrière-plan le processus **`autovacuum`**, qui déclenche automatiquement la commande `VACUUM` sur les tables modifiées :

```mermaid
flowchart TD
    accTitle: Cycle de nettoyage d'un tuple mort par autovacuum
    accDescr: Une mise à jour ou une suppression transforme un tuple actif en tuple mort. Tant qu'une vieille transaction détient un instantané actif, autovacuum ne peut pas le récupérer, ce qui provoque du gonflement. Une fois les anciens instantanés fermés, autovacuum libère l'emplacement dans la Free Space Map.
    live["Tuple actif<br/>(xmin validé, xmax = 0)"]
    dead["Tuple mort<br/>(xmax validé)"]
    check{"Un instantané actif<br/>peut-il encore le voir ?"}
    hold["Nettoyage bloqué<br/>risque de gonflement (bloat)"]
    vac["autovacuum nettoie le tuple<br/>et ses entrées d'index"]
    fsm["Espace marqué réutilisable<br/>dans la Free Space Map"]
    live -->|"UPDATE / DELETE"| dead --> check
    check -->|"Oui (transaction longue)"| hold
    check -->|"Non"| vac --> fsm
```

Deux nuances opérationnelles piègent souvent les équipes qui découvrent PostgreSQL :

- **`VACUUM` standard ne réduit presque jamais la taille du fichier sur le disque.** Il retire les tuples morts, nettoie les pointeurs d'index associés et inscrit les emplacements libérés dans la **Free Space Map** (FSM) pour que les prochains `INSERT` et `UPDATE` réutilisent cette place sans agrandir le fichier. Surtout, il travaille **sans bloquer les lectures ni les écritures** de l'application. À l'inverse, `VACUUM FULL` réécrit entièrement la table dans un fichier neuf et rend l'espace libre au système d'exploitation, mais il pose un verrou exclusif (`ACCESS EXCLUSIVE`) qui bloque toutes les requêtes sur la table pendant toute sa durée. En production, sur une grosse table, lancer un `VACUUM FULL` en pleine journée provoque une panne applicative.
- **Une seule transaction longue paralyse le nettoyage sur toute la base.** Si un outil de reporting ouvre une transaction à 9 h et reste bloqué en état `idle in transaction` pendant quatre heures, son instantané reste ouvert. Pendant ces quatre heures, `autovacuum` ne peut nettoyer **aucun** tuple mort apparu après 9 h, même sur des tables totalement indépendantes qui subissent des milliers de mises à jour par seconde. Configurer un garde-fou comme `idle_in_transaction_session_timeout` fait partie des réglages standards en production.

## Mises à jour HOT et amplification d'écriture sur les index

Le stockage des versions dans la table pose un deuxième problème de performance. Supposons qu'une table `orders` possède une clé primaire et cinq index secondaires (sur `customer_id`, `status`, `created_at`, etc.). Si un processus met à jour une colonne non indexée comme `notes`, la création d'un nouveau tuple à une nouvelle adresse physique `ctid` obligerait normalement PostgreSQL à insérer une nouvelle entrée dans **chacun des six index**, puisque les index de PostgreSQL pointent directement vers l'adresse physique `ctid` du tuple. C'est l'un des reproches historiques adressés au MVCC de PostgreSQL : une forte amplification d'écriture sur les index.

Pour contourner ce coût sur le cas le plus courant, PostgreSQL introduit les **mises à jour HOT** (*Heap-Only Tuples*). Lorsque deux conditions sont réunies, le moteur évite totalement de toucher aux index :

1. **Aucune colonne indexée n'est modifiée** par l'`UPDATE`.
2. **Il reste assez de place libre dans la même page de 8 Ko** pour y loger la nouvelle version du tuple.

Quand ces deux conditions sont satisfaites, PostgreSQL écrit le nouveau tuple dans la même page, relie l'ancien tuple au nouveau par un chaînage interne marqué HOT et **laisse tous les index intacts**. Lors d'une recherche par index, le moteur arrive sur l'ancien tuple dans la page, suit le pointeur interne en mémoire sur quelques octets et lit la version à jour. Encore mieux : quand cette page se remplit, PostgreSQL peut nettoyer lui-même les anciens tuples HOT morts au vol (*HOT pruning*), sans même attendre le passage d'`autovacuum`.

Pour favoriser ces mises à jour HOT sur une table très souvent modifiée (comme une file de tâches ou des compteurs de session), les équipes abaissent le paramètre **`fillfactor`** de la table, par exemple de `100` (valeur par défaut, pages remplies à ras bord lors des insertions) à `70` ou `80`. Laisser volontairement 20 % à 30 % de marge libre dans chaque page à l'insertion consomme un peu plus d'espace disque au départ, mais évite ensuite des millions d'écritures inutiles dans les index.

<details class="course-details">
<summary>Aller plus loin : le contournement des identifiants de transaction (XID wraparound)</summary>

PostgreSQL numérote chaque transaction qui écrit par un entier non signé sur **32 bits**, ce qui représente environ **4 milliards** de valeurs possibles. Comme PostgreSQL compare les numéros en arithmétique circulaire, la moitié de l'espace (environ 2 milliards de transactions) représente le passé et l'autre moitié le futur.

Si une vieille ligne insérée lors de la transaction `101` restait marquée `xmin = 101` après 2 milliards de nouvelles transactions, le compteur ferait un tour complet : la transaction `101` semblerait soudain située "dans le futur" et la ligne disparaîtrait purement et simplement des requêtes. Ce phénomène s'appelle le **XID wraparound**.

Pour l'empêcher, `autovacuum` effectue périodiquement un **gel** (*freeze*) des anciens tuples : dès qu'un tuple est plus vieux qu'un certain seuil (par défaut 200 millions de transactions), `VACUUM` marque ce tuple comme **gelé** (*frozen*), ce qui indique au moteur qu'il est visible par toutes les transactions présentes et futures sans plus comparer son `xmin`. Si un administrateur désactive `autovacuum` ou si le gel ne parvient plus à suivre le rythme d'une base très sollicitée, PostgreSQL finit par refuser toute nouvelle écriture avant d'atteindre la limite critique, préférant s'arrêter proprement plutôt que de corrompre la visibilité des données.

</details>

## PostgreSQL face à MySQL InnoDB : deux architectures MVCC

Le MVCC n'est pas propre à PostgreSQL : MySQL (avec son moteur InnoDB) et Oracle l'utilisent aussi. Pourtant, leurs architectures internes reposent sur deux philosophies opposées qui expliquent pourquoi deux moteurs relationnels ne se comportent pas de la même manière en production.

**PostgreSQL stocke toutes les versions directement dans le tas de la table.** Ce modèle rend les `ROLLBACK` instantanés, simplifie la reprise après panne et permet à une longue requête de lecture de parcourir des pages sans reconstruire des lignes à partir d'un journal séparé. En contrepartie, il génère des tuples morts dans les tables et les index, impose une surveillance attentive d'`autovacuum`, nécessite parfois d'ajuster le `fillfactor` pour profiter des mises à jour HOT et introduit le mécanisme de gel contre le XID wraparound.

**MySQL InnoDB modifie la ligne sur place et déporte les anciennes versions dans un journal d'annulation (*undo log*).** La table principale ne contient toujours que la dernière version de chaque ligne (rangée dans l'arbre B de la clé primaire), et les index secondaires stockent la clé primaire plutôt qu'une adresse physique. Une mise à jour sur une colonne non indexée n'oblige donc pas à réécrire les index secondaires, et il n'existe pas de `VACUUM` à régler pour nettoyer la table principale. En revanche, un `ROLLBACK` massif devient long parce qu'InnoDB doit rejouer le journal d'annulation en sens inverse, et une vieille transaction qui lit des lignes très modifiées doit remonter de longues chaînes dans l'undo log pour reconstruire l'état de son instantané.

Comparer les deux approches d'un coup d'œil aide à comprendre ce que chaque moteur optimise :

| Aspect | PostgreSQL (versions dans le tas) | MySQL InnoDB (journal d'annulation) |
| --- | --- | --- |
| Emplacement des anciennes versions | Dans les pages principales de la table (*heap*) | Dans un espace séparé (*undo log*) |
| Coût d'un `ROLLBACK` massif | Quasi instantané (marquage dans `pg_xact`) | Proportionnel au volume modifié (rejeu de l'undo log) |
| Mise à jour d'une colonne non indexée | Réécrit les index sauf si mise à jour HOT | Ne touche pas aux index secondaires |
| Nettoyage de l'espace | `autovacuum` et *HOT pruning*, risque de gonflement | Thread de purge sur l'undo log |
| Impact d'une transaction longue | Bloque `autovacuum` et fait gonfler les tables | Fait grossir l'undo log et ralentit les lectures anciennes |
| Identifiants de transaction | 32 bits avec gel périodique (`VACUUM FREEZE`) | 48 bits internes, pas de gel périodique similaire |

## Exercice

Analyse ces trois situations d'exploitation PostgreSQL en t'appuyant sur les mécanismes du MVCC :

1. Une table `jobs` d'une application que tu utilises ou que tu aimerais créer contient en permanence autour de 40 000 lignes, mais son fichier disque passe en deux jours de 15 Mo à 8 Go. Les métriques montrent qu'une connexion d'outil d'analyse est restée en état `idle in transaction` depuis 48 heures. Pourquoi la table a-t-elle gonflé, pourquoi `autovacuum` n'a-t-il rien pu libérer, et pourquoi faut-il éviter de lancer `VACUUM FULL` en pleine journée ?
2. Sur une table `users` dotée de six index, un service met à jour la colonne non indexée `last_seen_at` à chaque requête utilisateur. Quel mécanisme de PostgreSQL permet d'éviter de réécrire les six index à chaque mise à jour, et quel réglage de table favorise ce comportement ?
3. Deux transactions concurrentes sur PostgreSQL (au niveau d'isolation par défaut `READ COMMITTED`) vérifient qu'il reste au moins deux membres d'astreinte avant de passer chacune son propre membre hors astreinte. Pourquoi le MVCC de PostgreSQL laisse-t-il les deux transactions réussir, et quelles sont les deux solutions pour empêcher cette anomalie ?

**Éléments de réponse.** Pour la situation 1, chaque mise à jour de statut dans `jobs` produit un tuple mort, mais la connexion `idle in transaction` conserve un vieil instantané qui interdit à `autovacuum` de récupérer les tuples morts plus récents, d'où le gonflement. Il faut fermer cette connexion puis laisser `autovacuum` (ou un `VACUUM` standard, voire un outil de réécriture en ligne comme `pg_repack`) travailler, car `VACUUM FULL` poserait un verrou `ACCESS EXCLUSIVE` bloquant toute l'application. Pour la situation 2, les mises à jour **HOT** (*Heap-Only Tuples*) évitent toute écriture d'index tant que la nouvelle version tient dans la même page de 8 Ko : abaisser le `fillfactor` de la table (par exemple à `80`) laisse l'espace libre nécessaire dans chaque page. Pour la situation 3, c'est un biais d'écriture (*write skew*) : les deux transactions modifient deux lignes distinctes, donc aucun verrou de ligne ne les arrête et chacune lit un instantané antérieur au `COMMIT` de l'autre. On l'empêche soit en passant en niveau d'isolation `SERIALIZABLE` (avec réessai applicatif sur erreur `40001`), soit en posant un verrou explicite (`SELECT ... FOR UPDATE`) sur les lignes concernées.

## À retenir

1. PostgreSQL implémente le MVCC en stockant les nouvelles versions de lignes (*tuples*) directement dans les pages de la table avec des métadonnées `xmin`, `xmax` et `ctid`, ce qui rend les lectures non bloquantes et les `ROLLBACK` instantanés.
2. Chaque requête confronte ces métadonnées à son instantané (par instruction en `READ COMMITTED`, par transaction en `REPEATABLE READ`), tandis que `SERIALIZABLE` ajoute le suivi des dépendances pour stopper les biais d'écriture.
3. Conserver les versions dans la table impose de gérer les tuples morts via `autovacuum`, de limiter les transactions longues qui bloquent le nettoyage, de favoriser les mises à jour HOT via le `fillfactor` et de surveiller le gel des identifiants de transaction (XID wraparound).
