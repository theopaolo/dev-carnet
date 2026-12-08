---
title: "Les familles de bases"
order: 4
niveau: fondamental
publishedAt: "2026-12-03"
updatedAt: "2026-12-08"
---

# Les différentes familles de bdd

**Question du chapitre : quelle famille de bdd est la plus adaptée aux besoins de ton projet ?**

On entend souvent dire qu'une base est "rapide", "moderne" ou "faite pour le *big data*". Ces étiquettes ne permettent pas de décider. Ce qui distingue réellement les familles de bases de données, c'est leur **modèle de données** : la manière dont elles représentent et rangent les informations. Ce modèle a des conséquences profondes, car il rend certaines questions naturelles et d'autres nettement plus coûteuses à écrire, à maintenir ou à exécuter.

## Partir des questions posées aux données

Avant de comparer des produits, il faut partir des questions que l'application posera le plus souvent à ses données. Pour **La Fabrique**, prenons quatre questions aux profils très différents :

1. Afficher la fiche complète d'un projet, avec ses contributeurs et ses étiquettes.
2. Lister les projets auxquels un membre contribue, avec son rôle dans chacun.
3. Retrouver la session d'une personne connectée à partir d'un jeton.
4. Trouver les membres qui ont travaillé avec quelqu'un avec qui j'ai déjà travaillé.

Aucune famille ne répond à ces quatre questions avec la même aisance. Une question "complexe" n'est presque jamais impossible à traiter, mais elle oblige à écrire plus de code, à dupliquer des données ou à faire beaucoup plus de calcul. C'est ce coût réel qui fonde un choix d'architecture.

## Relationnel

Dans le modèle relationnel, les données sont organisées en **tables** composées de lignes et de colonnes, reliées entre elles par des **clés**. Chaque entité vit dans sa propre table afin de ne stocker chaque information qu'à un seul endroit : dans La Fabrique, le projet "Appli de covoiturage" désigne son propriétaire via `owner_id`, et la table `contributions` relie les membres aux projets. Le cours [SQL et ORM](/sql-orm/01-modele-relationnel/) détaille ce modèle.

**Question facile.** Afficher la fiche d'un projet et lister les contributions d'un membre sont tout aussi directs. Une jointure peut partir du projet ou du membre et produire exactement le résultat voulu. Le modèle relationnel ne privilégie aucun point d'entrée fixe, ce qui reste un atout majeur lorsque de nouveaux usages apparaissent en cours de vie du projet.

**Question complexe.** Suivre des liens sur un nombre variable de niveaux (comme les collègues de ses collègues) demande une requête récursive, plus délicate à écrire et à relire. Le modèle relationnel montre aussi ses limites lorsque chaque enregistrement possède des attributs différents, par exemple un catalogue de produits très hétérogènes dont les caractéristiques changent d'une catégorie à l'autre.

**Moteurs.** SQLite, PostgreSQL, MySQL et MariaDB couvrent la grande majorité des usages.

**Quand la choisir.** Le relationnel reste le choix par défaut le plus sûr pour la plupart des applications web et métier. Mieux vaut avoir une raison précise et mesurable avant de s'en écarter.

## Document

Les bases orientées document rangent les données sous forme de **documents** autonomes, généralement en JSON ou en BSON. L'idée est née d'une friction bien connue des développeurs, l'**inadéquation objet-relationnel** (*impedance mismatch*) : dans le code d'une application, un projet avec ses contributeurs et ses étiquettes ressemble à un seul objet imbriqué, alors qu'en relationnel il faut le découper en quatre tables puis le recoller par des jointures. Un document regroupe directement tout ce qu'on lit ensemble :

```json
{
  "_id": 2,
  "title": "Appli de covoiturage",
  "status": "active",
  "owner": { "id": 2, "handle": "ada" },
  "contributors": [
    { "id": 2, "handle": "ada", "role": "auteur" },
    { "id": 1, "handle": "theo", "role": "dev" },
    { "id": 4, "handle": "chloe", "role": "design" }
  ],
  "tags": ["mobilité", "web"]
}
```

**Question facile.** Afficher la fiche complète d'un projet ne demande qu'une seule lecture, sans jointure : le document sur le disque a déjà la forme exacte de l'objet attendu par la page. On profite en plus d'une forte **localité de stockage** : toutes les données de la fiche se trouvent au même endroit.

**Question complexe.** Dès qu'on a besoin de partir d'un autre point d'entrée, comme lister les contributions d'un membre, les limites apparaissent. Un index sur `contributors.handle` permet certes de garder la recherche rapide, mais le vrai coût surgit à l'écriture : comme le pseudo `theo` est recopié dans chaque projet auquel il contribue, s'il change de pseudo, l'application doit retrouver et mettre à jour tous ces documents. Le moindre oubli laisse des données contradictoires dans la base.

**Moteurs.** Les plus répandus sont MongoDB, Firestore (service géré de Google) et **Apache CouchDB**, une alternative open source pensée dès l'origine pour la réplication et la synchronisation. PostgreSQL gère également des documents dans des colonnes `jsonb` indexables.

**Quand la choisir.** Cette famille convient particulièrement aux données arborescentes (relations un-à-plusieurs lues d'un bloc, comme un CV ou un contenu éditorial), aux structures très variables d'un objet à l'autre, ou lorsqu'un moteur comme CouchDB (avec PouchDB dans le navigateur) ou Firestore fournit la synchronisation avec les clients (voir [Local-first et synchronisation](/bdd/07-local-first/)).

## Normalisation et dénormalisation

La différence entre le relationnel et le document révèle un arbitrage fondamental qui traverse toute l'architecture des données : faut-il **normaliser** ou **dénormaliser** ?

- **Normaliser** consiste à stocker chaque fait à un seul endroit et à y faire référence par un identifiant. Dans La Fabrique, le pseudo `theo` n'existe que dans la table `members`. S'il change, une seule ligne est modifiée et aucune incohérence n'est possible. En contrepartie, reconstruire une vue complète exige des jointures à la lecture.
- **Dénormaliser** consiste à dupliquer volontairement une information à plusieurs endroits (par exemple recopier le pseudo dans chaque document projet) pour éliminer les jointures et accélérer la lecture. En contrepartie, toute modification doit se propager à toutes les copies, ce qui alourdit et fragilise les écritures.

Ce choix dépend directement de la nature des relations. Si les données forment un arbre isolé qu'on lit presque toujours entier (un article et ses blocs de mise en page), dénormaliser simplifie la vie. Dès que les relations deviennent **plusieurs-à-plusieurs** (des membres qui contribuent à plusieurs projets, des projets qui partagent plusieurs étiquettes), les copies se multiplient et le modèle normalisé reprend l'avantage.

## Clé-valeur

Une base clé-valeur fonctionne comme un immense dictionnaire : chaque **clé** donne accès à une **valeur** opaque, sans que la base cherche à inspecter ce qu'elle contient. Voici trois commandes Redis :

```text
SET session:8f3a2c "{\"member_id\": 2}" EX 3600
GET session:8f3a2c
INCR views:project:2
```

La première commande stocke une session qui expire automatiquement au bout de 3 600 secondes (une heure), la deuxième la relit, et la troisième incrémente de 1 le compteur de vues du projet 2.

**Question facile.** Retrouver la session d'un utilisateur à partir de son jeton est immédiat : on connaît la clé exacte et la lecture en mémoire vive se mesure en fractions de milliseconde.

**Question complexe.** Chercher "quelles sessions appartiennent à Ada ?" oblige à parcourir toutes les clés ou à maintenir manuellement une seconde clé servant d'index inversé. Dès qu'il faut interroger le contenu de la valeur, le modèle clé-valeur n'aide plus.

**Moteurs.** Redis et Valkey dominent cette famille. En 2024, Redis a abandonné sa licence libre, poussant la Linux Foundation à créer le fork Valkey à partir de la dernière version libre. En 2025, Redis 8 a réintroduit une licence libre (l'AGPL). La gouvernance et la licence d'un projet font pleinement partie des critères techniques.

**Quand la choisir.** On l'utilise presque toujours en complément d'une base principale, pour un cache, des sessions, des compteurs, un limiteur de débit (*rate limiting*) ou une file de tâches simple. Comme Redis conserve ses données en mémoire vive et peut perdre les dernières écritures au redémarrage selon sa configuration, il joue rarement le rôle de donnée source principale.

## Graphe

*Approfondissement*

Lorsque les relations plusieurs-à-plusieurs deviennent si denses que tout est connecté à tout, le modèle relationnel oblige à enchaîner de nombreuses tables de liaison et de lourdes jointures. Une base en graphe représente directement les données sous forme de **nœuds** (entités) reliés par des **arêtes** (relations nommées et typées).

Dans La Fabrique, les membres et les projets sont des nœuds, et `CONTRIBUE_A` est une relation. En langage Cypher, demander "qui a contribué aux mêmes projets qu'Ada ?" s'écrit presque comme un dessin :

```text
MATCH (ada:Membre {handle: "ada"})-[:CONTRIBUE_A]->(:Projet)<-[:CONTRIBUE_A]-(autre:Membre)
RETURN DISTINCT autre.handle
```

**Question facile.** Suivre des liens sur plusieurs niveaux de profondeur devient naturel. Il suffit d'écrire `-[:CONTRIBUE_A*1..6]-` pour explorer jusqu'à six degrés de séparation, sans alourdir la syntaxe.

**Question complexe.** Les agrégats globaux sur l'ensemble de la base, comme le nombre moyen de contributeurs par projet et par mois, ne tirent aucun parti du parcours de graphe. Une base relationnelle ou analytique les traite plus simplement.

**Moteurs.** Neo4j et Memgraph sont les moteurs les plus connus. Avant d'ajouter une base en graphe, rappelle-toi qu'une base relationnelle sait aussi parcourir des liens avec une [requête récursive](/sql-orm/04-sql-avance/#approfondir-avec-une-cte-recursive), ce qui suffit souvent sur deux ou trois niveaux de profondeur.

**Quand la choisir.** Cette famille se justifie quand la traversée de relations complexes forme le cœur du produit : réseau social, détection de fraude bancaire, moteur de recommandations ou cartographie de dépendances.

## Analytique en colonnes

*Approfondissement*

Comme nous l'avons vu en décrivant les besoins, une organisation gère deux charges très différentes : l'**OLTP** (lire et modifier quelques lignes précises en quelques millisecondes pour les utilisateurs) et l'**OLAP** (parcourir des millions de lignes pour calculer des statistiques et des tendances).

Une base relationnelle classique range ses données **ligne par ligne** sur le disque : toutes les colonnes d'une même ligne sont collées ensemble. C'est idéal pour lire ou modifier une fiche complète en un seul accès, mais très inefficace pour calculer la moyenne d'une seule colonne parmi cinquante, car le moteur doit quand même charger les quarante-neuf autres colonnes.

Une base analytique range au contraire les données **colonne par colonne** : toutes les valeurs de la colonne `montant` sont stockées à la suite, séparées de `date` ou `client_id`.

```mermaid
flowchart TB
    accTitle: Stockage en lignes vs stockage en colonnes
    accDescr: En lignes, chaque enregistrement regroupe toutes ses colonnes côte à côte. En colonnes, toutes les valeurs d'une même colonne sont regroupées ensemble, ce qui évite de lire les colonnes inutiles.
    subgraph row["Stockage en lignes (OLTP)"]
        r1["Ligne 1 : id=1 | date=Jan | montant=45 | ville=Lyon"]
        r2["Ligne 2 : id=2 | date=Jan | montant=80 | ville=Paris"]
    end
    subgraph col["Stockage en colonnes (OLAP)"]
        c1["Colonne date : Jan, Jan, Fév, Fév..."]
        c2["Colonne montant : 45, 80, 12, 95..."]
        c3["Colonne ville : Lyon, Paris, Lyon..."]
    end
```

Ce rangement apporte deux gains massifs pour l'analyse : le moteur ne lit sur le disque que les colonnes citées dans la requête, et comme les valeurs d'une même colonne partagent le même type et se répètent souvent (par exemple une liste de pays ou de statuts), elles se compressent extrêmement bien.

**Question facile.** Calculer des sommes, moyennes ou groupements par période sur des centaines de millions de lignes s'exécute en une fraction de seconde.

**Question complexe.** Modifier une ligne isolée ou relire un enregistrement complet coûte cher, car une ligne se trouve éclatée dans autant de fichiers que de colonnes. Ces bases sont conçues pour ingérer des données par lots et les analyser en masse.

**Moteurs.** DuckDB tourne directement dans le programme (comme SQLite, mais pour l'analytique), alors que ClickHouse fonctionne comme un serveur dédié. Les deux parlent SQL. De nombreuses architectures d'entrepôts ou de lacs de données stockent aussi leurs tables au format de fichiers en colonnes **Parquet** sur du stockage objet, puis les interrogent à la demande avec ce type de moteur.

**Quand la choisir.** Pour des tableaux de bord lourds, des statistiques historiques ou des journaux d'évènements, presque toujours alimentés en copie depuis la base OLTP principale.

Attention à un piège de vocabulaire courant : **Apache Cassandra** et ScyllaDB sont souvent rangées dans les bases "orientées colonnes" (*wide-column* ou familles de colonnes), mais elles ne servent pas à l'analytique OLAP. Basées sur des [arbres LSM](/bdd/02-ce-que-fait-un-moteur/#arbre-b-ou-arbre-lsm), elles regroupent des lignes par clé de partition pour encaisser de gigantesques volumes d'écritures répartis sur des dizaines de serveurs.

## Séries temporelles

*Approfondissement*

Prenons un cas concret hors de La Fabrique : des capteurs de niveau d'eau le long d'une rivière qui envoient une mesure toutes les trente secondes. Chaque enregistrement associe une date, une station et une valeur numérique. Les données arrivent dans l'ordre chronologique et ne sont presque jamais modifiées après coup.

**Question facile.** Calculer le débit moyen par heure sur la dernière semaine ou comparer deux crues à trois ans d'intervalle est immédiat. Ces moteurs intègrent aussi des politiques de rétention automatiques pour effacer les mesures brutes trop anciennes ou les condenser en moyennes horaires.

**Question complexe.** Gérer tout ce qui n'est pas organisé autour du temps (les fiches des techniciens, les droits d'accès ou les relations complexes entre équipements) reste mal adapté.

**Moteurs.** TimescaleDB s'ajoute comme une extension à PostgreSQL (ce qui permet de garder ses tables relationnelles classiques dans la même base), tandis qu'InfluxDB est un moteur indépendant.

**Quand la choisir.** Pour des capteurs industriels, la surveillance de serveurs (*monitoring*) ou des données financières, dès que le volume rend une table relationnelle ordinaire trop lourde à indexer et purger.

## Recherche plein texte

*Approfondissement*

En SQL classique, une requête `WHERE title LIKE '%covoit%'` ne peut pas utiliser un arbre B classique et force le moteur à lire chaque titre en entier. Un moteur de recherche construit à la place un **index inversé**, qui associe chaque mot (ramené à sa racine linguistique) à la liste des documents où il apparaît. Il classe les résultats par pertinence, tolère les fautes de frappe et ignore les accents.

**Question facile.** Un visiteur tape `covoiturag` dans la barre de recherche et tombe immédiatement sur "Appli de covoiturage".

**Question complexe.** Maintenir cet index à jour complique l'architecture. Comme le moteur de recherche est souvent une deuxième base alimentée de façon asynchrone depuis la base principale, un léger décalage existe entre une modification et sa visibilité dans les résultats, et il faut gérer les suppressions avec soin.

**Moteurs.** Meilisearch et OpenSearch tournent comme des serveurs séparés. Avant d'ajouter une seconde brique, pense aux solutions intégrées : SQLite propose l'extension FTS5 et PostgreSQL intègre un moteur de recherche plein texte complet.

**Quand la choisir.** Un moteur dédié se justifie quand la recherche est au cœur du produit (catalogue e-commerce, moteur documentaire). Sur un site de taille modeste, la recherche intégrée à la base principale suffit largement.

## Vectoriel

*Avancé*

Un modèle d'intelligence artificielle peut convertir un texte, une image ou un extrait audio en une liste de nombres appelée **vecteur** (ou *embedding*). Deux contenus proches par le sens produisent des vecteurs géométriquement voisins dans cet espace, même s'ils ne partagent aucun mot commun. Une base vectorielle est optimisée pour retrouver les vecteurs les plus proches d'un vecteur requête.

**Question facile.** Retrouver tous les projets qui traitent de mobilité partagée même si le titre ne contient pas le mot "voiture" devient direct. C'est le socle des systèmes de recherche sémantique et des assistants qui consultent une base documentaire avant de répondre (voir [Agentic coding](/agentic-coding/)).

**Question complexe.** Garantir la réponse mathématiquement exacte à 100 % sur des millions de vecteurs coûterait trop cher. Ces moteurs s'appuient donc sur des index approchés (comme HNSW) : ils trouvent de très bons voisins très vite, sans certitude absolue qu'il n'en existe pas un légèrement plus proche. De plus, les vecteurs dépendent étroitement du modèle qui les a générés : changer de modèle oblige à tout recalculer.

**Moteurs.** PostgreSQL dispose de l'extension `pgvector` et SQLite de `sqlite-vec`. Des moteurs dédiés existent aussi pour les très gros volumes, comme Qdrant.

**Quand la choisir.** Quand la recherche par proximité de sens apporte une vraie valeur au produit. Dans la majorité des applications, une extension de la base relationnelle évite d'administrer un système supplémentaire.

## Les frontières se brouillent et l'échelle compte

Le terme "NoSQL", né autour de 2010 pour désigner tout ce qui n'était pas relationnel, n'éclaire plus grand-chose aujourd'hui. Les bases document prennent désormais en charge des transactions sur plusieurs documents, tandis que les bases relationnelles modernes intègrent du JSON indexé, de la recherche plein texte, des séries temporelles et des vecteurs grâce à leurs extensions. PostgreSQL couvre ainsi à lui seul quatre ou cinq familles, et SQLite en couvre plusieurs directement dans le programme.

Cette convergence compte pour une raison pragmatique : **chaque base supplémentaire est un système de plus** à installer, sauvegarder, sécuriser, surveiller et synchroniser. Avant d'ajouter une base spécialisée ou de répartir les données sur plusieurs serveurs (**scalabilité horizontale**), demande-toi si une base principale bien indexée sur une machine un peu plus puissante (**scalabilité verticale**) ne suffit pas. Dans l'immense majorité des projets, la simplicité gagne : on n'introduit une seconde base que pour répondre à une question précise qui met réellement la première en difficulté.

Quatre erreurs reviennent souvent quand on oublie ce principe :

- Choisir une base NoSQL ou distribuée par effet de mode avant d'avoir calculé les ordres de grandeur réels.
- Dénormaliser une table relationnelle en stockant une liste séparée par des virgules (`"web,mobilité"`) au lieu d'une table de liaison, ce qui rend le filtrage et le contrôle d'intégrité très fragiles.
- Ajouter un moteur de recherche ou une base en graphe pour quelques milliers d'enregistrements qu'un index intégré ou une requête récursive traite en quelques millisecondes.
- Oublier de consigner les raisons d'un choix d'architecture dans un document court comme un [ADR](/architecture-logicielle/06-adr/).

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis écris trois questions qu'elle posera souvent à ses données. Pour chacune, indique la famille qui y répond facilement et celle où la réponse devient complexe, en expliquant pourquoi en une phrase.

Termine par la phrase : "Ma base principale est … parce que …". Si tu ajoutes une deuxième base, précise la question qui la justifie.

Voici un exemple avec La Fabrique. Afficher la fiche d'un projet est simple en document comme en relationnel, mais lister les contributions d'un membre reste simple en relationnel et devient complexe en document, à cause des pseudos copiés dans chaque projet. On peut donc conclure : "Ma base principale est relationnelle, parce que La Fabrique lit les contributions aussi bien depuis les projets que depuis les membres." À cette taille, une base clé-valeur pour les sessions est inutile : une table dans la base relationnelle suffit.

## À retenir

1. On choisit une famille de bases à partir du modèle de données et des questions principales de l'application, en comparant ce qui devient naturel et ce qui devient complexe.
2. Normaliser évite les incohérences à l'écriture au prix de jointures à la lecture, tandis que dénormaliser simplifie la lecture au prix d'écritures plus délicates.
3. La base relationnelle reste le choix par défaut le plus solide, et chaque base supplémentaire doit être justifiée par un besoin précis que la base principale traite mal.
