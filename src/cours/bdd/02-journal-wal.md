---
title: "Le journal WAL en profondeur"
order: 2.5
niveau: approfondissement
publishedAt: "2026-12-09"
updatedAt: "2026-12-09"
---

# Le journal WAL en profondeur

**Question du chapitre : comment un journal d'écriture anticipée garantit-il à la fois des écritures rapides et une reprise fiable après une panne ?**

Quand une base de données confirme un `COMMIT`, elle promet que la modification survivra à une coupure électrique une milliseconde plus tard. Écrire immédiatement chaque changement dans les pages dispersées des tables et des index résoudrait mal ce problème : une panne en plein milieu laisserait le fichier à moitié modifié et corrompu, et multiplier les sauts aléatoires sur le disque effondrerait les performances. Le **journal d'écriture anticipée** (**WAL**, pour *write-ahead log*) résout ces deux tensions ensemble en enregistrant toute modification dans un fichier séquentiel en ajout seul avant de toucher aux structures principales sur disque.

## La règle d'or et le cycle d'une écriture

Tout le fonctionnement d'un WAL repose sur une règle unique, stricte et non négociable : **aucune page de données modifiée ne peut être écrite durablement dans les fichiers principaux, et aucune transaction ne peut être confirmée au client, avant que la description de sa modification ne soit écrite physiquement dans le journal**.

Cette règle transforme une série d'écritures aléatoires et risquées en un flux séquentiel rapide sur disque dur comme sur SSD. Au quotidien, une modification traverse quatre étapes bien séparées :

1. **Modification en mémoire vive.** Le moteur charge la page cible dans son cache mémoire (*buffer pool* dans une base relationnelle, ou *memtable* dans un arbre LSM), applique le changement en mémoire et marque cette page comme **sale** (*dirty*), c'est-à-dire différente de sa version sur disque.
2. **Création de l'enregistrement WAL.** Le moteur fabrique un court enregistrement qui décrit le changement (identifiant de transaction, numéro de page, état avant et état après) et lui attribue un numéro d'ordre strictement croissant appelé **LSN** (*Log Sequence Number*).
3. **Écriture durable du journal.** Cet enregistrement est ajouté à la fin du fichier WAL, puis forcé sur le support physique via un appel système `fsync`. Dès que le disque accuse réception, le moteur peut confirmer le `COMMIT` à l'application.
4. **Écriture différée des pages principales.** Un processus d'arrière-plan recopie tranquillement les pages modifiées vers les fichiers principaux de tables et d'index. Comme le journal est déjà en sécurité sur le disque, l'application n'a jamais à attendre cette recopie.

```mermaid
flowchart LR
    accTitle: Cycle de vie d'une écriture avec un journal WAL
    accDescr: Une transaction modifie une page en mémoire et crée un enregistrement WAL numéroté par LSN. Le journal est forcé sur disque avant de confirmer le COMMIT, tandis que la page modifiée est recopiée plus tard dans les fichiers principaux.
    tx["Transaction<br/>(UPDATE / INSERT)"]
    mem["Page en mémoire<br/>marquée 'dirty'"]
    rec["Enregistrement WAL<br/>(LSN, TxID, avant/après)"]
    wal[("Journal WAL sur disque<br/>ajout séquentiel + fsync")]
    ok["COMMIT confirmé<br/>au client"]
    pages[("Fichiers principaux<br/>tables et index")]
    tx --> mem
    tx --> rec --> wal --> ok
    mem -.->|"Recopie différée en arrière-plan"| pages
```

## Anatomie d'un enregistrement WAL et chaîne de LSN

Un journal WAL n'est pas un simple texte libre : c'est une suite ordonnée d'enregistrements compacts qui permettent à la fois de **rejouer** une transaction validée (*Redo*) et d'**annuler** une transaction interrompue (*Undo*).

Chaque enregistrement porte un **LSN** unique qui fixe la chronologie globale de la base, un identifiant de transaction (`TxID`) et un pointeur **PrevLSN** vers l'enregistrement précédent de la même transaction. Prenons une transaction `Tx-42` qui met à jour un solde, insère une ligne puis supprime un ancien enregistrement avant de valider :

```mermaid
flowchart LR
    accTitle: Chaîne d'enregistrements WAL d'une transaction reliés par LSN et PrevLSN
    accDescr: La transaction Tx-42 produit cinq enregistrements successifs de LSN 1001 à LSN 1005 pour BEGIN, UPDATE, INSERT, DELETE et COMMIT, chacun pointant vers le LSN précédent de la transaction.
    r1["BEGIN<br/>LSN : 1001<br/>PrevLSN : NULL<br/>Tx-42"]
    r2["UPDATE (Page 145)<br/>LSN : 1002 | PrevLSN : 1001<br/>Avant : 100 | Après : 200<br/>Infos Undo / Redo"]
    r3["INSERT (Page 146)<br/>LSN : 1003 | PrevLSN : 1002<br/>Ligne : id 501, Ada"]
    r4["DELETE (Page 147)<br/>LSN : 1004 | PrevLSN : 1003<br/>Ligne : id 205"]
    r5["COMMIT<br/>LSN : 1005<br/>PrevLSN : 1004<br/>Tx-42"]
    r1 --> r2 --> r3 --> r4 --> r5
```

Ce double chaînage donne deux leviers au moteur. En lisant le journal vers l'avant (de `LSN 1001` à `LSN 1005`), il reconstruit exactement l'état validé des pages. En remontant les pointeurs `PrevLSN` à rebours pour une transaction qui n'a jamais atteint `COMMIT`, il défait une à une ses modifications partielles grâce aux informations "avant modification".

De plus, chaque page de données sur disque conserve dans son en-tête le **pageLSN**, c'est-à-dire le numéro du dernier enregistrement WAL déjà appliqué à cette page. Ce simple entier sert de point de repère pour savoir ce qui a déjà atteint les fichiers principaux et ce qui manque encore.

<details class="course-details">
<summary>Aller plus loin : journalisation physique, logique et physiologique</summary>

Un moteur de base de données peut décrire une modification dans le WAL à trois niveaux d'abstraction différents :

1. **Journalisation physique.** L'enregistrement stocke les octets bruts avant et après à un décalage précis d'une page. Le rejeu est trivial et mécanique, mais chaque changement d'index qui décale des octets dans une page produit des enregistrements volumineux.
2. **Journalisation logique.** L'enregistrement décrit l'opération métier de haut niveau (par exemple "insérer telle ligne dans telle table"). C'est très compact, mais délicat à rejouer en cas de panne en plein milieu d'un découpage de nœud d'arbre B qui touche plusieurs pages à la fois.
3. **Journalisation physiologique.** C'est le compromis adopté par la majorité des moteurs relationnels modernes : l'enregistrement cible physiquement un numéro de page précis (`Page 145`), mais décrit logiquement l'opération à l'intérieur de cette page ("insérer tel tuple dans la page 145"). On obtient des journaux compacts tout en restant sûr page par page.

</details>

## Points de contrôle et nettoyage du journal

Un fichier en ajout seul qui ne serait jamais nettoyé finirait par saturer le disque et transformerait chaque redémarrage en une relecture de plusieurs heures. Pour borner la taille du journal et le temps de reprise, le moteur exécute périodiquement un **point de contrôle** (**checkpoint**).

Lors d'un checkpoint, le moteur s'assure que toutes les pages modifiées jusqu'à un certain LSN ont bien été écrites dans les fichiers de données principaux, puis inscrit un marqueur de checkpoint dans le journal. Tout ce qui précède ce marqueur est désormais gravé dans les tables et index sur disque : les anciens segments WAL peuvent donc être recyclés, tronqués ou archivés.

En production, le blocage de ce nettoyage est une panne classique. Dans PostgreSQL, si un mécanisme retient les anciens segments WAL, par exemple un *replication slot* dont la réplique associée est éteinte depuis plusieurs jours, le moteur refuse de supprimer les segments non encore consommés. Le répertoire WAL grossit alors sans limite jusqu'à remplir le disque à 100 % et arrêter la base. Surveiller l'espace disque et les slots inactifs fait donc partie intégrante de l'exploitation.

## Reprise après panne : Redo, Undo et idempotence

Imagine que le serveur perde son alimentation électrique alors que certaines transactions viennent d'être confirmées (`COMMIT`) et que d'autres étaient encore en cours. Au redémarrage, le moteur relit le WAL à partir du dernier checkpoint valide et ramène la base dans un état cohérent en deux phases complémentaires :

- **La phase Redo (réexécution).** Le moteur parcourt le journal vers l'avant et réapplique les modifications des transactions validées dont les pages modifiées n'avaient pas encore été recopiées sur le disque avant la panne.
- **La phase Undo (annulation).** Si une transaction non validée avait déjà laissé quelques pages modifiées atteindre le disque avant le crash, le moteur suit sa chaîne `PrevLSN` à rebours et utilise les valeurs "avant" pour effacer ces changements partiels.

```mermaid
flowchart TD
    accTitle: Algorithme de reprise après panne avec un journal WAL
    accDescr: Au redémarrage, le moteur lit le WAL depuis le dernier checkpoint. Pour chaque enregistrement, il compare le LSN avec le pageLSN de la page : si la page est déjà à jour, il ignore l'enregistrement, sinon il applique Redo. Il annule ensuite via PrevLSN les transactions sans COMMIT.
    start["Redémarrage après crash"]
    read["Lire le WAL depuis le dernier checkpoint"]
    cmp{"pageLSN >= LSN<br/>de l'enregistrement ?"}
    skip["Ignorer l'enregistrement<br/>(déjà présent sur disque)"]
    redo["Appliquer Redo sur la page<br/>et mettre à jour pageLSN"]
    undo["Pour chaque transaction sans COMMIT :<br/>remonter PrevLSN et appliquer Undo"]
    ready["Base cohérente prête à servir"]
    start --> read --> cmp
    cmp -->|"Oui"| skip --> undo
    cmp -->|"Non"| redo --> undo
    undo --> ready
```

Un détail rend cette mécanique remarquablement robuste : l'**idempotence** du rejeu. Si le serveur plante une deuxième fois en plein milieu de sa propre reprise, le redémarrage suivant relira exactement les mêmes enregistrements WAL. Parce que le moteur compare systématiquement le `LSN` de chaque enregistrement avec le `pageLSN` gravé dans la page cible, un changement déjà appliqué est simplement ignoré, sans jamais créer de doublon ni compter une opération deux fois.

## Arbitrages de performance et de durabilité

Le journal WAL donne des garanties fortes, mais chaque garantie se paie sur le disque et sur le temps de réponse. Trois mécanismes expliquent les réglages qu'on rencontre en production.

D'abord, un appel `fsync` isolé prend plusieurs centaines de microsecondes à quelques millisecondes selon le matériel. Si mille clients exécutent un `COMMIT` par seconde, forcer mille écritures physiques séparées devient un goulot d'étranglement. Les moteurs utilisent donc le **group commit** : lorsqu'une transaction demande à valider, le moteur patiente une infime fraction de milliseconde pour regrouper toutes les validations arrivées presque au même instant et ne lancer qu'un **seul `fsync`** pour l'ensemble du lot. Le débit grimpe fortement sans sacrifier la durabilité.

Ensuite, certains moteurs autorisent à assouplir la promesse de durabilité pour réduire encore la latence. Dans PostgreSQL, régler `synchronous_commit = off` permet de confirmer le `COMMIT` au client avant la fin du `fsync` (le journal reste écrit en mémoire système et part sur disque quelques millisecondes plus tard). C'est le même compromis que le mode `appendfsync everysec` du journal AOF de Redis. On gagne en vitesse, mais on accepte explicitement de perdre les dernières millisecondes ou la dernière seconde de transactions confirmées en cas de coupure brutale. Un tel réglage peut convenir à des journaux d'activité ou à des statistiques, jamais à un paiement ni à une commande.

Enfin, le WAL entraîne une **amplification d'écriture** (*write amplification*). Chaque modification est écrite au moins deux fois sur le disque : une première fois séquentiellement dans le journal, puis une seconde fois dans la page de données lors des checkpoints. Sur PostgreSQL, la première modification d'une page après un checkpoint écrit même une copie complète de la page dans le WAL (*full-page write*) afin de se protéger contre une page à moitié écrite lors d'une coupure électrique. Ce surcoût reste le prix normal d'une vraie durabilité.

## Usages concrets du WAL

On manipule rarement les enregistrements WAL à la main, mais ce principe d'architecture se retrouve bien au-delà de la seule reprise après panne :

- **PostgreSQL : réplication et restauration à la seconde près.** Comme le WAL décrit déjà toutes les modifications dans l'ordre exact, PostgreSQL envoie directement ce flux d'enregistrements à ses répliques secondaires pour les maintenir à jour (réplication en streaming). En archivant les segments WAL en continu au-dessus d'une sauvegarde complète, on obtient aussi le **PITR** (*Point-in-Time Recovery*), qui permet de rejouer l'historique jusqu'à une seconde précise, juste avant une suppression accidentelle.
- **SQLite en mode WAL (`PRAGMA journal_mode = WAL`).** Contrairement au journal d'annulation utilisé par défaut, le mode WAL laisse les lecteurs consulter le fichier principal pendant qu'une écriture s'ajoute dans le fichier `-wal`. Les lectures ne bloquent plus l'écriture et l'écriture ne bloque plus les lectures.
- **Moteurs en arbres LSM (RocksDB, Cassandra, ScyllaDB).** Les écritures arrivent d'abord dans un WAL (souvent appelé *commit log*) et dans une structure triée en mémoire vive (*memtable*). Si le nœud redémarre avant d'avoir vidé cette mémoire sur disque dans un fichier SSTable, la relecture du WAL reconstruit la *memtable* à l'identique.
- **Systèmes distribués et streaming (Raft, Paxos, Kafka).** Les algorithmes de consensus comme Raft répliquent un journal ordonné d'opérations entre serveurs avant de les appliquer à leur état interne, et des plateformes comme Apache Kafka font du journal séquentiel en ajout seul le cœur même du transport d'évènements.

<details class="course-details">
<summary>Aller plus loin : comment le PITR sauve une erreur humaine à la seconde près</summary>

Une sauvegarde quotidienne prise à 2 h du matin ne protège pas les douze heures d'activité survenues avant une erreur à 14 h 03 (comme un `DELETE` sans clause `WHERE`). Avec le **PITR** dans PostgreSQL, on associe deux ingrédients :

1. Une **sauvegarde complète de base** prise par exemple dimanche à 2 h 00.
2. L'**archivage continu des segments WAL** produits depuis dimanche 2 h 00 vers un stockage objet séparé.

Si la mauvaise requête passe mardi à 14 h 03 min 12 s, l'équipe restaure la sauvegarde de dimanche sur une machine neuve, puis demande à PostgreSQL de rejouer les segments WAL archivés en s'arrêtant exactement à `mardi 14 h 03 min 11 s`. Toutes les commandes passées entre dimanche et la seconde précédant l'erreur sont récupérées.

</details>

## Les alternatives au journal WAL

Le WAL domine les bases transactionnelles, mais ce n'est pas le seul moyen de protéger les données sur disque. Trois autres approches existent selon les contraintes du moteur.

Le **journal d'annulation** (*rollback journal* ou *undo log*, mode par défaut de SQLite) fonctionne à l'envers : avant de modifier une page sur place dans le fichier principal, le moteur copie son ancien contenu dans un fichier séparé. Si la transaction annule ou si la machine plante, il suffit de recopier les anciennes pages pour revenir en arrière. Le mécanisme est simple, mais il impose des écritures aléatoires directes sur le fichier principal et limite davantage la concurrence entre lectures et écritures.

Le **Copy-on-Write** (souvent appelé *shadow paging*) refuse au contraire de jamais écraser une page sur place. Chaque modification écrit une nouvelle version de la page dans un espace libre ailleurs sur le disque, puis bascule de façon atomique un pointeur racine vers la nouvelle arborescence. Utilisé par des moteurs comme LMDB et des systèmes de fichiers comme ZFS ou Btrfs, il évite toute corruption sur place et rend les instantanés (*snapshots*) quasi instantanés, mais favorise la fragmentation et complique la récupération de l'espace libre.

Enfin, certains systèmes choisissent soit l'**écriture synchrone directe** sans journal (simple sur un fichier isolé, mais lent en accès aléatoire et fragile dès qu'il faut mettre à jour table et index ensemble), soit la **mémoire volatile sans WAL** (comme un cache Redis pur), qui atteint une latence minimale en acceptant de perdre l'état local au redémarrage ou en s'appuyant sur des copies sur d'autres machines.

| Mécanisme | Principe | Point fort | Limite principale |
| --- | --- | --- | --- |
| Journal WAL | Ajout séquentiel avant écriture différée dans les pages | Écritures rapides, reprise fiable, réplication et PITR | Amplification d'écriture, gestion des checkpoints et de l'espace |
| Journal d'annulation | Sauvegarde l'ancienne page avant d'écraser sur place | Simple à mettre en œuvre et à annuler | Écritures aléatoires immédiates, concurrence plus limitée |
| Copy-on-Write (*shadow paging*) | Écrit une nouvelle page ailleurs et bascule un pointeur | Pas d'écrasement sur place, instantanés faciles | Fragmentation sur disque, gestion de l'espace libre |
| Mémoire volatile sans WAL | Tout reste en RAM sans journal disque local | Latence minimale | Perte des données locales en cas de redémarrage ou panne |

## Exercice

Analyse ces trois situations d'exploitation en t'appuyant sur les mécanismes du WAL :

1. Un serveur PostgreSQL perd brutalement son alimentation juste après avoir confirmé la transaction `Tx-42` (`LSN 1005`), qui avait modifié la page `145` à l'étape `LSN 1002`. Au redémarrage, que fait le moteur si la page `145` sur disque affiche `pageLSN = 980` ? Que ferait-il si elle affichait déjà `pageLSN = 1002` ?
2. En production, le disque d'une base PostgreSQL se remplit soudainement de dizaines de gigaoctets de segments WAL alors que le volume des tables bouge à peine. Quelle cause fréquente vérifies-tu en premier ?
3. Une application enregistre à la fois des paiements clients et des statistiques de clics sur ses pages. Sur lequel de ces deux flux pourrais-tu envisager de relâcher le `fsync` (par exemple `synchronous_commit = off`), et quel risque précis acceptes-tu ?

**Éléments de réponse.** Pour le redémarrage après crash, lorsque `pageLSN = 980` est inférieur à `1002`, le moteur applique la phase Redo pour recopier la modification sur la page `145`. Si `pageLSN` vaut déjà `1002`, il ignore l'enregistrement grâce à l'idempotence du rejeu. Pour le disque saturé par le WAL, il faut vérifier en priorité si un checkpoint échoue ou si un *replication slot* inactif (ou un archivage WAL bloqué) empêche PostgreSQL de recycler les anciens segments. Pour le compromis `fsync`, on ne relâche jamais la durabilité sur les paiements, mais on peut l'envisager sur les statistiques de clics en acceptant de perdre quelques millisecondes ou la dernière seconde d'évènements en cas de coupure électrique.

## À retenir

1. Un journal d'écriture anticipée (WAL) enregistre chaque changement séquentiellement sur disque avant de toucher aux pages principales ou de confirmer un `COMMIT`, ce qui garantit à la fois la durabilité et de bonnes performances d'écriture.
2. Les numéros de séquence (LSN), les pointeurs `PrevLSN` et les points de contrôle permettent au moteur de rejouer les transactions validées (Redo) de façon idempotente, d'annuler les transactions incomplètes (Undo) et de recycler les anciens segments.
3. Au-delà de la reprise après panne, le flux WAL sert de socle à la réplication en streaming, à la restauration à la seconde près (PITR) et à la concurrence en mode WAL de SQLite, au prix d'une amplification d'écriture et d'une surveillance de l'espace disque.
