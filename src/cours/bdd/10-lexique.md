---
title: "Lexique des bases de données"
order: 10
niveau: fondamental
publishedAt: "2026-12-08"
updatedAt: "2026-12-09"
---

# Lexique des bases de données

Ce lexique regroupe les notions clés du cours. Sur les autres pages, survoler ou cliquer sur un terme mis en valeur affiche sa définition sans quitter ta lecture, et les liens te mènent vers la section dédiée pour creuser le sujet.

## Besoin, volumes et profils de charge

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Donnée source, données sources | Version de référence d'une information : la perdre fait disparaître l'information pour de bon. | [Décider avant de coder](/bdd/01-decider-avant-de-coder/#donnees-sources-et-donnees-derivees) |
| Donnée dérivée, données dérivées | Information recalculable à partir des données sources, comme un cache, un index ou un total mensuel. | [Décider avant de coder](/bdd/01-decider-avant-de-coder/#donnees-sources-et-donnees-derivees) |
| OLTP, Online Transaction Processing | Traitement transactionnel : requêtes courtes et fréquentes qui lisent ou modifient quelques lignes précises pour les utilisateurs en direct. | [Décrire un besoin](/bdd/03-decrire-un-besoin/#distinguer-lectures-ecritures-oltp-et-olap) |
| OLAP, Online Analytical Processing | Traitement analytique : requêtes qui parcourent de gros volumes de lignes pour calculer des statistiques, moyennes et tendances. | [Décrire un besoin](/bdd/03-decrire-un-besoin/#distinguer-lectures-ecritures-oltp-et-olap) |
| Entrepôt de données, data warehouse | Base analytique alimentée depuis plusieurs bases applicatives, avec des données nettoyées et structurées pour les tableaux de bord et l'OLAP. | [Décrire un besoin](/bdd/03-decrire-un-besoin/#estimer-le-volume-reel-jusquaux-entrepots-et-lacs-de-donnees) |
| Lac de données, data lake | Stockage massif de données brutes de formats variés (journaux, JSON, Parquet, textes, images), très utilisé pour le machine learning et l'IA. | [Décrire un besoin](/bdd/03-decrire-un-besoin/#estimer-le-volume-reel-jusquaux-entrepots-et-lacs-de-donnees) |
| Cohérence forte | Garantie que toute lecture sur n'importe quelle copie reflète immédiatement les modifications précédentes. | [Décrire un besoin](/bdd/03-decrire-un-besoin/#coherence-forte-ou-coherence-faible) |
| Cohérence faible, cohérence à terme | Garantie que toutes les copies finissent par converger après un certain délai, une lecture pouvant brièvement voir une version ancienne. | [Décrire un besoin](/bdd/03-decrire-un-besoin/#coherence-forte-ou-coherence-faible) |

## Moteur et stockage interne

| Terme | Sens | Chapitre |
| --- | --- | --- |
| SGBD | Système de gestion de base de données : moteur logiciel qui exécute les requêtes, stocke les pages, assure la durabilité et gère la concurrence. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#les-quatre-responsabilites-dun-moteur) |
| Page, pages | Bloc de taille fixe (souvent 4 ou 8 kilooctets) lu et écrit d'un seul tenant par le moteur sur le disque. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#les-donnees-sont-rangees-en-pages) |
| Arbre B, B-tree | Structure d'index arborescente et triée qui retrouve une ligne parmi des millions en trois ou quatre lectures de pages. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#un-index-est-un-arbre-trie) |
| Index composite | Index portant sur plusieurs colonnes dans un ordre précis : il accélère surtout les filtres commençant par la première colonne. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#un-index-est-un-arbre-trie) |
| WAL, journal d'écriture anticipée | Fichier séquentiel où le moteur écrit chaque modification sur disque avant de confirmer un COMMIT, pour survivre aux pannes. | [Le journal WAL en profondeur](/bdd/02-journal-wal/) |
| LSN, Log Sequence Number | Numéro de séquence croissant attribué à chaque enregistrement WAL pour ordonner les changements et rendre la reprise après panne idempotente. | [Le journal WAL en profondeur](/bdd/02-journal-wal/#anatomie-dun-enregistrement-wal-et-chaine-de-lsn) |
| Checkpoint, point de contrôle | Opération périodique qui écrit sur disque les pages modifiées en mémoire puis marque un point sûr dans le WAL pour recycler les anciens segments. | [Le journal WAL en profondeur](/bdd/02-journal-wal/#points-de-controle-et-nettoyage-du-journal) |
| Group commit | Regroupement de plusieurs transactions validées presque au même instant dans un seul appel fsync disque pour augmenter le débit sans sacrifier la durabilité. | [Le journal WAL en profondeur](/bdd/02-journal-wal/#arbitrages-de-performance-et-de-durabilite) |
| PITR, Point-in-Time Recovery | Restauration d'une base à une seconde précise en combinant une sauvegarde complète et le rejeu des segments WAL archivés. | [Le journal WAL en profondeur](/bdd/02-journal-wal/#usages-concrets-du-wal) |
| Copy-on-Write, shadow paging | Stratégie où chaque modification écrit une nouvelle copie de la page ailleurs sur le disque avant de basculer atomiquement un pointeur racine. | [Le journal WAL en profondeur](/bdd/02-journal-wal/#les-alternatives-au-journal-wal) |
| Arbre LSM, log-structured merge tree | Structure de stockage optimisée pour des écritures massives séquentielles, fusionnées en arrière-plan par compaction. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#arbre-b-ou-arbre-lsm) |
| Compaction | Opération en arrière-plan qui fusionne les fichiers immuables d'un arbre LSM et supprime les anciennes versions des données. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#arbre-b-ou-arbre-lsm) |
| MVCC | Contrôle de concurrence multiversion : conserve plusieurs versions d'une ligne pour que les lectures ne bloquent jamais les écritures. | [Le MVCC dans PostgreSQL](/bdd/02-mvcc-postgresql/) |
| Tuple mort, tuples morts | Ancienne version d'une ligne laissée dans une table PostgreSQL après un UPDATE ou un DELETE, en attente de nettoyage par VACUUM. | [Le MVCC dans PostgreSQL](/bdd/02-mvcc-postgresql/#le-cout-cache--tuples-morts-gonflement-et-vacuum) |
| VACUUM, autovacuum | Processus de maintenance de PostgreSQL qui retire les tuples morts devenus invisibles, rend leur espace réutilisable et gèle les anciennes transactions. | [Le MVCC dans PostgreSQL](/bdd/02-mvcc-postgresql/#le-cout-cache--tuples-morts-gonflement-et-vacuum) |
| HOT, Heap-Only Tuples | Optimisation de PostgreSQL qui place la nouvelle version d'une ligne dans la même page lorsqu'aucune colonne indexée ne change, évitant de réécrire les index. | [Le MVCC dans PostgreSQL](/bdd/02-mvcc-postgresql/#mises-a-jour-hot-et-amplification-decriture-sur-les-index) |
| XID wraparound | Risque de débordement du compteur circulaire sur 32 bits des identifiants de transaction dans PostgreSQL, prévenu par le gel périodique des tuples (`VACUUM FREEZE`). | [Le MVCC dans PostgreSQL](/bdd/02-mvcc-postgresql/#mises-a-jour-hot-et-amplification-decriture-sur-les-index) |
| Mise à jour perdue | Anomalie où deux utilisateurs lisent puis réécrivent une même donnée en parallèle, la seconde écriture écrasant silencieusement la première. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#plusieurs-personnes-ecrivent-en-meme-temps) |
| Biais d'écriture, write skew | Anomalie où deux transactions lisent le même instantané puis modifient deux lignes différentes, violant ensemble une règle métier. | [Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#garder-plusieurs-versions-dune-ligne--le-mvcc) |

## Familles de bases et modélisation

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Normaliser, normalisation | Ranger chaque fait à un seul endroit et le relier par identifiant, pour garantir la cohérence à l'écriture au prix de jointures à la lecture. | [Les familles de bases](/bdd/04-familles-de-bases/#normalisation-et-denormalisation) |
| Dénormaliser, dénormalisation | Dupliquer volontairement des données pour lire un bloc complet sans jointure, au prix de mises à jour plus délicates. | [Les familles de bases](/bdd/04-familles-de-bases/#normalisation-et-denormalisation) |
| TTL | Durée de vie (*time to live*) fixée sur une clé de cache ou de session, au bout de laquelle le moteur la supprime automatiquement. | [Les familles de bases](/bdd/04-familles-de-bases/#les-bases-cle-valeur) |
| Cache-aside | Patron où l'application lit d'abord le cache, puis interroge la base principale en cas d'absence avant d'y ranger le résultat avec un TTL. | [Les familles de bases](/bdd/04-familles-de-bases/#les-bases-cle-valeur) |
| Série temporelle, séries temporelles | Flux continu de mesures datées (capteurs, métriques, cours) rangé en tranches chronologiques compressées et purgé automatiquement. | [Les familles de bases](/bdd/04-familles-de-bases/#les-series-temporelles) |
| Agrégation continue | Calcul automatique en arrière-plan de résumés par fenêtre de temps (moyenne, min, max) pour garder un historique léger sur plusieurs années. | [Les familles de bases](/bdd/04-familles-de-bases/#les-series-temporelles) |
| Index inversé | Structure qui associe chaque mot normalisé à la liste des documents où il figure, pour la recherche plein texte rapide. | [Les familles de bases](/bdd/04-familles-de-bases/#la-recherche-plein-texte) |
| BM25 | Algorithme de classement plein texte qui note chaque document selon la rareté des mots cherchés, leur fréquence et la longueur du texte. | [Les familles de bases](/bdd/04-familles-de-bases/#la-recherche-plein-texte) |
| Vecteur, embedding | Tableau fixe de nombres produit par un modèle d'IA pour représenter des données non structurées (texte, image, audio) et mesurer leur proximité. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#un-vecteur-est-un-tableau-de-nombres) |
| Similarité cosinus | Mesure de l'angle entre deux vecteurs (proche de 1 pour des contenus similaires, 0 pour deux sujets sans lien), peu sensible à la longueur du contenu. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#mesurer-la-proximite-entre-deux-vecteurs) |
| Chunk, chunking | Découpage d'un document long en passages cohérents (avec léger chevauchement et métadonnées) avant de calculer leurs vecteurs. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#preparer-stocker-et-interroger-des-vecteurs) |
| ANN | Recherche approchée des plus proches voisins (*Approximate Nearest Neighbor*) : compromis qui retrouve presque tous les meilleurs vecteurs en quelques millisecondes. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#indexer-a-grande-echelle--hnsw-ivf-et-quantification) |
| HNSW | Index vectoriel approché organisé en graphe de raccourcis multi-étages pour trouver les voisins proches en quelques millisecondes. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#indexer-a-grande-echelle--hnsw-ivf-et-quantification) |
| IVF, Inverted File | Index vectoriel qui partitionne l'espace en cellules autour de centroïdes (*k-means*) afin de ne parcourir que quelques cellules par requête. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#indexer-a-grande-echelle--hnsw-ivf-et-quantification) |
| Quantification | Compression des coordonnées d'un vecteur (scalaire `int8`, produit ou binaire 1 bit) pour diviser son empreinte en mémoire vive. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#indexer-a-grande-echelle--hnsw-ivf-et-quantification) |
| Recherche hybride | Combinaison d'une recherche plein texte (mots exacts) et d'une recherche vectorielle (proximité de sens) dont on fusionne les classements. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#recherche-hybride-fusion-rrf-et-reranking) |
| RRF, Reciprocal Rank Fusion | Méthode de fusion qui combine plusieurs classements (plein texte et vectoriel) à partir du seul rang des documents, sans dépendre de l'échelle des scores. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#recherche-hybride-fusion-rrf-et-reranking) |
| Reranker, cross-encoder | Modèle de seconde passe qui lit ensemble la question et chaque passage candidat pour trier finement le top des résultats. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#recherche-hybride-fusion-rrf-et-reranking) |
| RAG | Génération augmentée par récupération : architecture qui retrouve des passages pertinents (en plein texte, SQL, vectoriel ou hybride) avant de les transmettre à un LLM. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#un-usage-majeur-parmi-dautres--larchitecture-rag) |
| Hallucination | Réponse plausible en apparence mais inventée par un modèle de langage lorsqu'il ne dispose pas de l'information fiable dans son contexte. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#un-usage-majeur-parmi-dautres--larchitecture-rag) |
| Dégradation du contexte, context rot | Baisse de précision d'un modèle de langage lorsque sa fenêtre de contexte est remplie d'un trop grand volume de texte ou d'informations parasites. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#quand-eviter-une-base-vectorielle--lescalier-de-decision) |
| Écart sémantique | Situation où une requête et le document pertinent expriment la même idée sans partager de mots-clés exacts, ce qui met en échec `grep` et la recherche purement lexicale. | [Les bases vectorielles](/bdd/04-bases-vectorielles/#quand-eviter-une-base-vectorielle--lescalier-de-decision) |
| Scalabilité verticale | Augmenter la puissance d'une seule machine (processeur, mémoire vive, disque) pour absorber plus de charge sans changer l'architecture. | [Les familles de bases](/bdd/04-familles-de-bases/#les-frontieres-se-brouillent--sobriete-et-scalabilite) |
| Scalabilité horizontale | Répartir la charge sur plusieurs machines (répliques de lecture ou partitionnement) quand un seul serveur ne suffit plus. | [Les familles de bases](/bdd/04-familles-de-bases/#les-frontieres-se-brouillent--sobriete-et-scalabilite) |
| Base en fichiers plats, flat-file | Base de données stockée directement dans un dossier de fichiers texte ou Markdown (avec en-têtes structurés et liens), sans serveur SGBD dédié. | [Les familles de bases](/bdd/04-familles-de-bases/#les-bases-en-fichiers-plats) |

## Réplication, synchronisation et responsabilités

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Réplique, répliques | Copie complète d'une base maintenue à jour sur une autre machine pour absorber des lectures ou prendre le relais en cas de panne. | [Plusieurs copies](/bdd/06-plusieurs-copies/#la-replication-copie-la-base-sur-dautres-machines) |
| Multi-leader, réplication multi-leader | Architecture où plusieurs nœuds acceptent des écritures en parallèle et se répliquent mutuellement leurs changements de façon asynchrone. | [Plusieurs copies](/bdd/06-plusieurs-copies/#la-replication-multi-leader) |
| Partitionnement, sharding | Découpage des données entre plusieurs machines selon une clé quand un seul serveur ne peut plus tout stocker ou écrire. | [Plusieurs copies](/bdd/06-plusieurs-copies/#le-partitionnement-decoupe-les-donnees) |
| Théorème CAP | En cas de coupure réseau entre copies, un système distribué doit choisir entre cohérence stricte (linéarisabilité) et disponibilité. | [Plusieurs copies](/bdd/06-plusieurs-copies/#coherence-disponibilite-et-latence) |
| PACELC | Modèle qui complète CAP : même sans coupure réseau, un système distribué arbitre entre latence faible et cohérence forte. | [Plusieurs copies](/bdd/06-plusieurs-copies/#coherence-disponibilite-et-latence) |
| Offline-first | Application conçue pour continuer à lire et écrire sans réseau grâce à une copie locale synchronisée avec un serveur. | [Local-first et synchronisation](/bdd/07-local-first/#offline-first-local-first-et-les-sept-ideaux) |
| Local-first | Application offline-first dont les données restent sous le contrôle de l'utilisateur même si les serveurs de l'éditeur ferment. | [Local-first et synchronisation](/bdd/07-local-first/#offline-first-local-first-et-les-sept-ideaux) |
| CRDT | Type de données répliqué sans conflit (*conflict-free replicated data type*), conçu pour fusionner des modifications concurrentes sans perte. | [Local-first et synchronisation](/bdd/07-local-first/#les-crdt) |
| OT, transformation opérationnelle | Algorithme de fusion collaborative qui recalcule les positions des opérations concurrentes (utilisé notamment par Google Docs). | [Local-first et synchronisation](/bdd/07-local-first/#les-crdt) |
| RPO, perte maximale acceptable | Durée maximale de modifications qu'une organisation accepte de perdre en cas de panne, fixée par la fréquence des sauvegardes. | [Les responsabilités](/bdd/08-responsabilites/#sauvegarder-selon-la-perte-acceptable) |
| RTO, durée d'interruption acceptable | Temps maximal toléré pour restaurer la base et remettre l'application en service après un incident. | [Les responsabilités](/bdd/08-responsabilites/#sauvegarder-selon-la-perte-acceptable) |
| ADR | Document court (*architecture decision record*) qui consigne un choix technique, son contexte, ses alternatives et ses conditions de réexamen. | [Choisir et justifier](/bdd/09-choisir-et-justifier/#ecrire-ladr) |
