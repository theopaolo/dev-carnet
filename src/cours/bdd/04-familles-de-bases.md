---
title: "Les familles de bases"
order: 4
niveau: fondamental
publishedAt: "2026-12-03"
updatedAt: "2026-12-09"
---

# Les familles de bases de données

**Question du chapitre : comment choisir le modèle de données adapté aux questions de ton application ?**

Dans les présentations commerciales, chaque base de données promet d'être "rapide", "moderne" ou "scalable". Ces slogans n'aident pas à décider. Ce qui distingue profondément les familles de bases de données, c'est leur **modèle de données** : la façon dont elles représentent les informations, organisent leur stockage et relient les enregistrements entre eux. Ce choix pèse sur toute la vie d'un projet, car certaines questions deviennent naturelles en une ligne, tandis que d'autres exigent du code fragile, des copies multiples ou des calculs lourds.

Pour comparer les premières grandes familles sur un terrain concret, appuyons-nous sur quatre questions que pose **La Fabrique** :

1. Afficher la fiche complète d'un projet, avec ses contributeurs et ses étiquettes.
2. Lister tous les projets auxquels un membre contribue, avec son rôle dans chacun.
3. Retrouver la session d'un utilisateur connecté à partir d'un jeton.
4. Trouver les membres qui ont travaillé avec quelqu'un avec qui j'ai déjà travaillé.

À mesure que les besoins d'une application s'élargissent (statistiques massives, flux de capteurs, moteur de recherche tolérant aux fautes, recherche par proximité de sens), d'autres familles spécialisées entrent en jeu. Une opération difficile dans une famille n'est presque jamais impossible, mais elle se paie en complexité, en données dupliquées ou en temps de calcul.

## Le modèle relationnel

Inventé par Edgar Codd en 1970 et toujours dominant aujourd'hui, le modèle relationnel organise les données en **tables** reliées entre elles par des **clés**. Chaque entité vit dans sa propre table afin que chaque fait ne soit enregistré qu'à un seul endroit : dans La Fabrique, le projet "Appli de covoiturage" référence son propriétaire par `owner_id`, et la table de liaison `contributions` associe les membres aux projets (voir [Comprendre le modèle relationnel](/sql-orm/01-modele-relationnel/)).

La grande force de ce modèle est sa **symétrie**. Afficher la fiche d'un projet ou lister les contributions d'un membre sont deux opérations tout aussi directes : une jointure part indifféremment du projet ou du membre. Parce que le relationnel n'impose aucun point d'entrée figé au moment où l'on conçoit le schéma, il encaisse très bien les évolutions d'un produit dont on ne connaît pas encore toutes les futures fonctionnalités.

Ses limites apparaissent surtout dans deux situations. Parcourir un graphe de relations sur un nombre variable de niveaux (les collègues de ses collègues) demande une requête récursive plus difficile à écrire et à optimiser. Par ailleurs, un schéma fixe en colonnes devient pesant quand chaque enregistrement possède une structure différente, comme un catalogue de composants électroniques aux centaines d'attributs hétérogènes. Malgré cela, avec des moteurs éprouvés comme **SQLite**, **PostgreSQL**, **MySQL** et **MariaDB**, le relationnel reste le choix par défaut le plus polyvalent pour la grande majorité des applications.

## Le modèle document

Dans le code d'une application, on manipule rarement des tables séparées : un projet avec ses contributeurs et ses étiquettes ressemble plutôt à un seul objet imbriqué. L'écart entre cette représentation en mémoire et les tables SQL porte un nom célèbre : l'**inadéquation objet-relationnel** (*impedance mismatch*). Les bases orientées document réduisent cet écart en stockant directement des **documents** autonomes, le plus souvent au format JSON :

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

Afficher la fiche complète d'un projet devient alors trivial : une seule lecture suffit, sans aucune jointure. Tout ce que la page doit afficher est rangé au même endroit sur le disque, ce qui offre une excellente **localité de stockage** et s'adapte facilement aux objets dont les champs varient d'un document à l'autre.

Le revers surgit dès qu'on interroge les données sous un autre angle, ou qu'on les modifie. Lister les projets de Théo reste possible en ajoutant un index sur `contributors.handle`, mais la vraie difficulté apparaît à l'écriture : comme le pseudo `theo` a été recopié dans chaque document projet auquel il participe, un changement de pseudo oblige l'application à retrouver et modifier tous ces documents. Si le serveur s'arrête au milieu ou si une copie est oubliée, la base contient désormais des versions contradictoires du même utilisateur.

Les moteurs les plus connus sont **MongoDB**, **Firestore** (service géré de Google) et **Apache CouchDB**, une alternative open source conçue dès le départ pour la réplication et la synchronisation avec des clients comme PouchDB dans le navigateur (voir [Local-first et synchronisation](/bdd/07-local-first/)). PostgreSQL offre lui aussi un terrain hybride en stockant du JSON indexable dans des colonnes `jsonb`.

## Normalisation et dénormalisation

Opposer relationnel et document met en lumière un arbitrage qui traverse toute l'architecture des données : faut-il **normaliser** ou **dénormaliser** ?

**Normaliser** consiste à stocker chaque information une seule fois et à y faire référence par un identifiant. C'est la discipline du relationnel : modifier un pseudo touche une unique ligne dans `members`, sans risque d'incohérence, mais recomposer une fiche complète coûte des jointures à la lecture. **Dénormaliser** consiste à l'inverse à dupliquer volontairement une donnée à plusieurs endroits (comme le pseudo dans chaque document projet) pour lire un bloc complet en un seul accès, au prix d'écritures plus complexes et plus risquées.

```mermaid
flowchart TB
    accTitle: Comparaison entre modèle relationnel normalisé et modèle document dénormalisé
    accDescr: En modèle normalisé, le pseudo theo vit dans une seule ligne de la table members, référencée par identifiant depuis contributions. En modèle dénormalisé, le pseudo theo est recopié à l'intérieur de chaque document projet.
    subgraph norm["Relationnel (normalisé)"]
        m["members<br/>id=1 | handle=theo"]
        c["contributions<br/>member_id=1 → project_id=2<br/>member_id=1 → project_id=5"]
        p1["projects<br/>id=2 | Covoiturage<br/>id=5 | Recettes"]
        c --> m
        c --> p1
    end
    subgraph denorm["Document (dénormalisé)"]
        d1["Document projet 2<br/>Covoiturage<br/>contributors: [..., theo]"]
        d2["Document projet 5<br/>Recettes<br/>contributors: [..., theo]"]
    end
```

La nature des relations tranche souvent la question. Lorsque les données forment un arbre autonome qu'on lit presque toujours entier (un CV, une facture figée dans le temps, une page éditoriale et ses blocs), le document dénormalisé est très confortable. Dès que les relations deviennent **plusieurs-à-plusieurs** (des membres liés à plusieurs projets, des projets qui partagent plusieurs étiquettes), les duplications se multiplient et le modèle relationnel normalisé reprend vite l'avantage.

## Les bases clé-valeur

Une base clé-valeur adopte le modèle le plus minimaliste qui soit : un immense dictionnaire où chaque **clé** pointe directement vers une **valeur**. La base ne cherche pas à imposer un schéma ni à relier des tables entre elles, ce qui lui permet de répondre en moins d'une milliseconde, le plus souvent directement depuis la mémoire vive. Voici quatre commandes courantes sur Redis ou Valkey :

```text
SET session:8f3a2c "{\"member_id\": 2}" EX 3600
GET session:8f3a2c
INCR views:project:2
ZADD leaderboard:2026 420 "ada"
```

La première commande enregistre une session munie d'une durée de vie automatique appelée **TTL** (*time to live*, ici `EX 3600` pour une heure), la deuxième la relit instantanément à partir du jeton, la troisième incrémente un compteur de vues de façon atomique et la quatrième met à jour un classement trié. En contrepartie, dès qu'il faut chercher par le contenu de la valeur (par exemple retrouver toutes les sessions ouvertes par Ada), le modèle ne fournit aucune aide : il faudrait parcourir toutes les clés ou maintenir soi-même un index parallèle.

Dans la pratique, on utilise rarement une base clé-valeur comme base principale. On l'associe plutôt à une base relationnelle comme PostgreSQL, dans un duo très courant en production : PostgreSQL conserve les **données sources** fiables sur disque, tandis que **Redis** ou **Valkey** accélère les accès brûlants et porte les états éphémères (sessions avec expiration, limitation de débit d'une API, files de tâches asynchrones ou classements en direct). Le patron le plus répandu pour soulager la base principale s'appelle le **cache-aside** :

```mermaid
flowchart LR
    accTitle: Fonctionnement du patron cache-aside avec Redis et PostgreSQL
    accDescr: L'application interroge d'abord Redis. Si la clé est présente, elle répond en moins d'une milliseconde. En cas d'absence, elle lit PostgreSQL, recopie le résultat dans Redis avec un TTL, puis répond.
    app["Application"]
    redis[("Redis / Valkey<br/>Mémoire vive")]
    pg[("PostgreSQL<br/>Source de vérité")]
    app -->|"1. GET project:2"| redis
    redis -.->|"Si présent : réponse < 1 ms"| app
    app -->|"2. Si absent : SELECT"| pg
    pg -->|"3. Ligne complète"| app
    app -->|"4. SET project:2 EX 300"| redis
```

Ce duo fonctionne particulièrement bien sur les sites d'e-commerce (fiches produits et paniers), les réseaux sociaux (fils d'actualité, compteurs de vues, sessions) ou les API exposées au public (compteur de requêtes par utilisateur et par minute pour bloquer les abus). En revanche, dès qu'un cache existe, deux copies de la même information cohabitent : quand Ada modifie le titre de son projet dans PostgreSQL, il faut soit supprimer la clé `project:2` dans Redis, soit accepter que les visiteurs voient l'ancien titre jusqu'à l'expiration du TTL.

<details class="course-details">
<summary>Aller plus loin : mémoire vive, persistance et gouvernance (Redis vs Valkey)</summary>

Comme Redis et Valkey travaillent d'abord en mémoire vive, deux limites structurelles encadrent leur usage. La première est le coût matériel : la mémoire vive coûte beaucoup plus cher que le SSD au gigaoctet, donc tout le jeu de données actif doit tenir dans une empreinte maîtrisée. La seconde concerne la durabilité en cas de panne électrique. Redis propose deux mécanismes de sauvegarde sur disque : **RDB**, qui prend un instantané complet toutes les quelques minutes (au risque de perdre plusieurs minutes d'écritures), et **AOF** (*append-only file*), un journal d'opérations synchronisé par défaut une fois par seconde (au risque de perdre la dernière seconde). Ce compromis convient parfaitement à un cache ou à des compteurs, mais explique pourquoi on ne confie pas des commandes ou des soldes bancaires à Redis seul.

L'histoire récente de Redis rappelle aussi que la licence fait partie d'un choix d'architecture. Après l'abandon de sa licence open source en 2024, la Linux Foundation a lancé le fork **Valkey** à partir de la dernière version libre, rapidement adopté par les grands hébergeurs cloud, avant que Redis 8 ne réintroduise une licence libre (l'AGPL) en 2025. Aujourd'hui, les deux moteurs restent largement compatibles sur les commandes de base.

</details>

## Les bases en graphe

*Approfondissement*

Lorsque les relations plusieurs-à-plusieurs deviennent si nombreuses que tout finit par être connecté à tout (réseaux sociaux, détection de fraude bancaire, moteurs de recommandation, cartographie de dépendances logicielles ou réseaux routiers), les jointures SQL en cascade deviennent vite lourdes à écrire et à exécuter. Une base en graphe fait des relations des éléments de premier plan en stockant des **nœuds** (les entités) reliés directement par des **arêtes** nommées et orientées.

Dans La Fabrique, les membres et les projets deviennent des nœuds, et chaque participation devient une arête `CONTRIBUE_A` qui peut elle-même porter des propriétés comme le rôle :

```mermaid
graph LR
    accTitle: Représentation en graphe des contributions dans La Fabrique
    accDescr: Ada et Théo sont reliés au projet Covoiturage. Théo et Chloé sont reliés au projet Recettes. Pour trouver les collaborateurs de second degré d'Ada, le moteur suit simplement les arêtes de proche en proche jusqu'à Chloé.
    ada(("Ada<br/>Membre"))
    theo(("Théo<br/>Membre"))
    chloe(("Chloé<br/>Membre"))
    p1["Appli de covoiturage<br/>Projet"]
    p2["Site de recettes<br/>Projet"]
    ada -->|"CONTRIBUE_A (auteur)"| p1
    theo -->|"CONTRIBUE_A (dev)"| p1
    theo -->|"CONTRIBUE_A (auteur)"| p2
    chloe -->|"CONTRIBUE_A (design)"| p2
```

En langage **Cypher** (utilisé par Neo4j et Memgraph), demander "qui a contribué aux mêmes projets qu'Ada ?" se lit presque comme ce dessin :

```text
MATCH (ada:Membre {handle: "ada"})-[:CONTRIBUE_A]->(:Projet)<-[:CONTRIBUE_A]-(autre:Membre)
RETURN DISTINCT autre.handle
```

L'intérêt éclate dès que la profondeur de recherche varie : écrire `-[:CONTRIBUE_A*1..6]-` explore jusqu'à six degrés de séparation sans allonger la requête. Sous le capot, un moteur de graphe stocke directement sur chaque nœud des pointeurs vers ses voisins (c'est l'adjacence sans index), ce qui permet de sauter d'un nœud à l'autre sans dépendre de la taille globale de la base, contrairement à une jointure sur une immense table de liaison.

À l'inverse, une base en graphe n'apporte aucun avantage pour des statistiques globales sur toute la base, où le relationnel ou l'analytique restent bien plus efficaces. Les moteurs phares sont **Neo4j** et **Memgraph**.

<details class="course-details">
<summary>Aller plus loin : avant d'ajouter Neo4j, jusqu'où va SQL ?</summary>

Déployer une base en graphe dédiée ajoute un serveur, un nouveau langage de requête et une synchronisation à maintenir. Si ton application n'explore que deux ou trois niveaux de liens (par exemple les filleuls d'un membre, un arbre de catégories ou les collègues directs sur quelques milliers de comptes), une [requête récursive SQL](/sql-orm/04-sql-avance/#approfondir-avec-une-cte-recursive) (`WITH RECURSIVE`) dans PostgreSQL ou SQLite répond déjà très proprement. Une base en graphe se justifie vraiment quand les traversées multi-sauts sur des millions de relations sont au cœur du produit, comme repérer un cercle de fraude entre comptes bancaires en quelques millisecondes.

</details>

## Les bases analytiques en colonnes

*Approfondissement*

Comme nous l'avons vu en décrivant les besoins, une organisation exécute deux types de requêtes aux exigences opposées : l'**OLTP** (lire et modifier quelques lignes précises en quelques millisecondes pour les utilisateurs) et l'**OLAP** (parcourir des millions de lignes pour produire des sommes, des moyennes et des tendances).

Une base relationnelle classique range ses données **ligne par ligne** sur le disque : toutes les colonnes d'un enregistrement sont stockées côte à côte. Ce rangement est très efficace pour ouvrir ou modifier une fiche complète en un seul accès, mais coûteux quand une requête analytique veut calculer la somme d'une seule colonne `montant` parmi cinquante colonnes, car le moteur doit quand même lire sur le disque les quarante-neuf colonnes inutiles.

Une base analytique inverse cette organisation en stockant les données **colonne par colonne** : toutes les valeurs de `montant` se suivent sur le disque, séparées de `date` ou de `ville`.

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

Le gain est double. D'abord, le moteur ne lit sur le disque que les colonnes mentionnées dans la requête. Ensuite, comme les valeurs d'une même colonne partagent le même type et se répètent fréquemment (des milliers de fois `"Lyon"` ou `"Paris"`), elles se compressent drastiquement, souvent d'un facteur cinq à dix, et le processeur peut calculer des sommes sur plusieurs valeurs en une seule instruction.

En échange, modifier une seule ligne isolée coûte cher, car une ligne se retrouve dispersée dans autant de blocs que de colonnes. Ces moteurs, comme **DuckDB** (embarqué dans le programme, à la manière de SQLite pour l'analyse locale) ou **ClickHouse** (serveur dédié aux grands volumes), s'alimentent donc par lots depuis la base principale et interrogent souvent directement des fichiers en colonnes au format **Parquet**.

Attention à une confusion de vocabulaire tenace : **Apache Cassandra** et **ScyllaDB** sont souvent qualifiées de bases "orientées colonnes" (*wide-column* ou familles de colonnes), alors qu'elles ne sont pas conçues pour l'analytique OLAP. Bâties sur des [arbres LSM](/bdd/02-ce-que-fait-un-moteur/#arbre-b-ou-arbre-lsm), elles regroupent des lignes par clé de partition pour encaisser d'immenses volumes d'écritures répartis sur de nombreux serveurs.

## Les séries temporelles

*Approfondissement*

Les bases de **séries temporelles** (*time-series databases*) sont conçues pour un profil très particulier : un flux continu de mesures datées qu'on ajoute sans cesse à la fin et qu'on ne modifie presque jamais après coup. On retrouve cette forme partout : capteurs de niveau d'eau d'une rivière, température d'une serre, charge processeur de centaines de serveurs, consommation électrique d'un bâtiment ou évolution seconde par seconde d'un cours boursier.

Chaque point suit toujours la même structure simple : un **horodatage** (`timestamp`), une ou plusieurs étiquettes qui identifient la source (`capteur_id = "rhone-lyon"`) et une ou plusieurs valeurs numériques (`niveau_cm = 142`). On pourrait bien sûr ranger ces lignes dans une table relationnelle ordinaire, et pour quelques milliers de points cela fonctionne sans problème.

Les difficultés apparaissent dès que le flux dure des mois et accumule des centaines de millions de mesures :

1. **Les écritures arrivent en continu à un rythme soutenu**, souvent par milliers de points par seconde, et l'entretien d'un grand arbre B sur une table unique finit par saturer le disque.
2. **Les lectures portent presque toujours sur des fenêtres de temps** : afficher la courbe des dernières 24 heures, calculer la moyenne par heure sur un mois, repérer un pic soudain.
3. **La purge des vieilles données devient un cauchemar en SQL classique.** Exécuter `DELETE FROM mesures WHERE ts < NOW() - INTERVAL '1 year'` sur 100 millions de lignes oblige le moteur à marquer et réécrire des millions de pages d'arbres B, ce qui déclenche d'immenses écritures disque et laisse la table fragmentée.

Pour régler ces trois problèmes ensemble, un moteur de séries temporelles combine trois mécanismes spécialisés. D'abord, il découpe automatiquement la table en **tranches de temps** (*chunks* ou partitions temporelles, par exemple un fichier par jour ou par semaine). Les nouvelles mesures s'écrivent uniquement dans la tranche courante, qui reste chaude en mémoire, et effacer les données vieilles d'un an revient simplement à supprimer un fichier entier en quelques millisecondes. Ensuite, il applique une **compression temporelle** sur les tranches fermées : comme deux mesures successives d'un capteur sont presque toujours espacées de 10 secondes et varient peu (`142, 142, 143, 143`), le moteur ne stocke que les petits écarts, ce qui réduit l'espace disque de 80 % à 95 %. Enfin, il gère l'**agrégation continue** (*downsampling*) : une règle automatique calcule les moyennes, minimums et maximums horaires en arrière-plan afin de conserver des années d'historique léger tout en supprimant les points bruts seconde par seconde.

```mermaid
flowchart LR
    accTitle: Cycle de vie des données dans une base de séries temporelles
    accDescr: Les capteurs écrivent dans la tranche active du jour. Les tranches passées sont compressées, résumées en agrégations continues horaires, puis les tranches brutes expirées sont supprimées d'un bloc.
    src["Capteurs<br/>1 mesure / 10 s"]
    hot["Tranche active<br/>Aujourd'hui (en mémoire)"]
    cold["Tranches récentes<br/>Compressées par jour"]
    agg["Agrégation continue<br/>Min / Max / Moyenne / heure"]
    drop["Purge instantanée<br/>Suppression du fichier après 1 an"]
    src --> hot --> cold
    cold --> agg
    cold -->|"Politique de rétention"| drop
```

Côté outils, **TimescaleDB** offre un avantage pragmatique majeur : c'est une extension de PostgreSQL. Tu profites du découpage temporel, de la compression et de l'agrégation continue tout en gardant des tables relationnelles ordinaires à côté pour stocker les métadonnées des capteurs, leurs emplacements et les comptes utilisateurs, avec de vraies jointures SQL. Face à lui, **InfluxDB** et **VictoriaMetrics** sont des moteurs autonomes dédiés, tandis que **Prometheus** domine la surveillance technique des serveurs et conteneurs.

<details class="course-details">
<summary>Aller plus loin : un exemple concret avec TimescaleDB</summary>

Sur un réseau de stations mesurant le niveau d'une rivière toutes les dix secondes, 50 capteurs produisent environ 158 millions de lignes par an. Avec TimescaleDB dans PostgreSQL, on transforme une table classique en *hypertable* découpée par temps, puis on agrège directement par tranches horaires grâce à `time_bucket` :

```sql
SELECT
  time_bucket('1 hour', measured_at) AS heure,
  station_id,
  AVG(level_cm) AS niveau_moyen,
  MAX(level_cm) AS pic_cm
FROM river_levels
WHERE measured_at >= NOW() - INTERVAL '7 days'
GROUP BY heure, station_id
ORDER BY heure DESC;
```

Le planificateur n'ouvre que les sept tranches journalières concernées et ignore complètement le reste de l'année. On peut ensuite attacher à cette requête une politique de rétention (`add_retention_policy`) qui efface automatiquement les tranches brutes de plus de douze mois tout en gardant les résumés horaires sur dix ans.

</details>

## La recherche plein texte

*Approfondissement*

Presque toutes les applications finissent par afficher une barre de recherche. En SQL, le premier réflexe consiste à écrire `WHERE title LIKE '%covoit%'`. Ce réflexe se heurte vite à quatre murs.

Le premier mur est la performance : un arbre B trie les chaînes de gauche à droite, à partir du premier caractère. Il peut accélérer `LIKE 'covoit%'`, mais dès qu'un joker `%` apparaît au début, le moteur ne peut plus utiliser l'arbre et doit parcourir toute la table (`SCAN`). Les trois autres murs concernent la qualité des résultats : `LIKE` ne pardonne ni les accents oubliés (`velo` ne trouve pas `vélo`), ni les pluriels ou variantes (`covoiturer` ne trouve pas `covoiturage`), ni les fautes de frappe (`covoiturag`), et il renvoie les lignes dans un ordre arbitraire au lieu de placer les résultats les plus pertinents en tête.

Un moteur de **recherche plein texte** (*full-text search*) résout ce problème grâce à une autre structure de données : l'**index inversé**. C'est exactement le principe de l'index alphabétique à la fin d'un manuel technique. Au lieu de stocker "le document 1 contient les mots A, B, C", le moteur inverse la table et stocke "le mot A apparaît dans les documents 1 et 2".

Avant de ranger les mots dans cet index, chaque texte passe par un **analyseur linguistique** qui nettoie et uniformise les termes : découpage en mots (*tokenization*), passage en minuscules, suppression des accents, filtrage des mots vides très fréquents ("de", "le", "à") et **racinisation** (*stemming*, qui ramène "covoiturage" et "covoiturer" à une racine commune `covoitur`).

```mermaid
flowchart LR
    accTitle: Construction d'un index inversé pour la recherche plein texte
    accDescr: Trois titres de projets passent par l'analyseur qui normalise les mots et retire les mots vides, puis remplit l'index inversé associant chaque racine à la liste des documents correspondants.
    subgraph docs["Documents sources"]
        d1["Doc 1 : Appli de covoiturage"]
        d2["Doc 2 : Covoiturer à vélo"]
        d3["Doc 3 : Recettes de vélo cargo"]
    end
    pipe["Analyseur<br/>minuscules, sans accents,<br/>mots vides, racinisation"]
    subgraph inv["Index inversé"]
        i1["appli → [Doc 1]"]
        i2["covoitur → [Doc 1, Doc 2]"]
        i3["recett → [Doc 3]"]
        i4["velo → [Doc 2, Doc 3]"]
        i5["cargo → [Doc 3]"]
    end
    d1 --> pipe
    d2 --> pipe
    d3 --> pipe
    pipe --> inv
```

Quand un visiteur tape `"covoiturer velo"`, sa requête traverse exactement le même analyseur, devient `covoitur` et `velo`, puis le moteur consulte deux entrées de l'index inversé et croise les listes `[Doc 1, Doc 2]` et `[Doc 2, Doc 3]` pour remonter immédiatement `Doc 2` en tête.

À cette recherche rapide s'ajoutent deux fonctions attendues sur le web moderne : le **classement par pertinence** (le plus souvent via l'algorithme **BM25**) et la **tolérance aux fautes de frappe**, qui retrouve `"covoiturage"` même si l'utilisateur a tapé `"covoiturag"`.

Là encore, la sobriété paie. Avant d'ajouter un nouveau serveur, vérifie les capacités intégrées à ta base relationnelle : **SQLite FTS5** et la recherche intégrée de **PostgreSQL** (`tsvector` + index `GIN`) couvrent très bien des dizaines ou centaines de milliers de fiches, avec l'avantage énorme de rester synchronisées dans la même transaction que tes tables. Un moteur dédié comme **Meilisearch**, **Typesense** ou **OpenSearch** (fork open source d'Elasticsearch) devient pertinent quand la recherche est au centre de l'expérience utilisateur : frappe instantanée à chaque lettre, tolérance aux fautes très fine, synonymes métier ("vélo" = "bicyclette") et filtres à facettes sur un gros catalogue. Le coût à payer est opérationnel : il faut maintenir un second serveur et propager chaque création, modification ou suppression depuis la base principale, avec un léger délai de **cohérence faible**.

<details class="course-details">
<summary>Aller plus loin : comment BM25 classe les résultats et gère les fautes de frappe</summary>

Tous les mots d'une requête ne se valent pas. Si un utilisateur cherche `"appli covoiturage"` sur une plateforme remplie d'applications, le mot `"appli"` figure dans la moitié des fiches, alors que `"covoiturage"` est beaucoup plus rare. L'algorithme **BM25** attribue un score à chaque document en combinant trois idées simples :

1. **La rareté du mot dans le corpus** : un mot rare pèse beaucoup plus lourd qu'un mot banal.
2. **Sa fréquence dans le document** : un mot répété plusieurs fois compte davantage, mais avec un rendement décroissant (répéter un mot cent fois ne multiplie pas son score par cent).
3. **La longueur du document** : trouver le mot dans un titre court de quatre mots vaut plus que le trouver une fois dans un texte de cinq mille mots.

Pour tolérer les fautes de frappe, les moteurs comme Meilisearch utilisent la **distance d'édition** (distance de Levenshtein) : ils acceptent un écart d'une ou deux lettres (ajout, suppression, inversion ou substitution) entre le mot tapé et les clés de l'index, grâce à une structure d'automate qui évite de parcourir tout le dictionnaire.

</details>

## Les bases vectorielles

*Approfondissement*

La recherche plein texte a une limite fondamentale : elle compare des mots, jamais des idées. Si un utilisateur écrit dans un outil d'assistance `"mon vélo ne s'arrête plus quand j'appuie sur la poignée"` et que la fiche d'aide s'intitule `"Régler la tension d'un câble de frein"`, aucun mot significatif n'est commun aux deux phrases. Même le meilleur index inversé renvoie zéro résultat.

Les bases **vectorielles** répondent à ce besoin en cherchant par **proximité de sens** (recherche sémantique), aussi bien sur du texte que sur des images ou de l'audio. Le mécanisme repose sur un modèle d'intelligence artificielle spécialisé, appelé modèle d'**embedding**, qui transforme n'importe quel contenu en une longue liste de nombres décimaux appelée **vecteur** (souvent entre 384 et 1 536 nombres).

Imagine une carte géographique du sens. Au lieu de seulement deux coordonnées (latitude et longitude), chaque texte reçoit plusieurs centaines de coordonnées qui encodent son sujet, son registre et ses nuances. L'entraînement du modèle garantit une propriété géométrique remarquable : deux phrases qui veulent dire presque la même chose atterrissent dans le même quartier de cette carte, même si elles n'emploient aucun mot en commun. Chercher les documents pertinents revient alors à trouver les vecteurs les plus proches de celui de la question.

```mermaid
flowchart LR
    accTitle: Parcours d'une recherche sémantique dans une base vectorielle
    accDescr: La question de l'utilisateur est convertie en vecteur par un modèle d'embedding, puis comparée via un index HNSW aux vecteurs stockés pour renvoyer les fiches les plus proches par le sens.
    q["Question :<br/>mon vélo ne s'arrête plus"]
    emb["Modèle d'embedding<br/>(IA)"]
    vec["Vecteur requête<br/>[0.18, -0.72, 0.41, ...]"]
    idx[("Index vectoriel<br/>(HNSW)")]
    res["Voisins les plus proches :<br/>1. Régler un câble de frein (0,91)<br/>2. Changer des patins usés (0,87)"]
    q --> emb --> vec --> idx --> res
```

Pourquoi ne peut-on pas simplement indexer ces vecteurs avec un arbre B classique ? Parce qu'un arbre B s'appuie sur un ordre unique en une dimension (42 est avant 43, "ada" est avant "bruno"). Dans un espace à 1 536 dimensions, il n'existe plus d'ordre linéaire simple : deux points proches dans l'espace peuvent avoir des coordonnées très différentes sur un axe donné. Comparer le vecteur de la question à tous les vecteurs de la base un par un (recherche exacte des *k* plus proches voisins, ou *k-NN*) fonctionne sur quelques milliers de fiches, mais devient trop lent à partir de quelques centaines de milliers ou millions d'entrées.

Les bases vectorielles utilisent donc des index de **recherche approchée des plus proches voisins** (*ANN*, pour *approximate nearest neighbors*), dont le plus répandu s'appelle **HNSW** (*Hierarchical Navigable Small World*). L'index construit un graphe de raccourcis sur plusieurs étages : les étages supérieurs relient quelques points très espacés comme un réseau d'autoroutes pour rejoindre rapidement le bon quartier, puis les étages inférieurs empruntent les rues locales jusqu'aux voisins les plus proches. On échange une infime part de précision mathématique (retrouver 97 % ou 99 % des vrais meilleurs voisins au lieu de 100 %) contre une réponse en quelques millisecondes.

Ce pouvoir s'accompagne de trois contraintes d'ingénierie importantes :

1. **Un vecteur est une donnée dérivée liée à un modèle précis.** Les nombres produits par deux modèles d'embedding différents ne vivent pas dans la même carte. Si tu changes de modèle d'IA, tu dois recalculer et réindexer l'ensemble des vecteurs depuis tes textes sources.
2. **Les vecteurs consomment beaucoup de mémoire.** Un index HNSW vit en grande partie en mémoire vive pour rester rapide : un million de vecteurs de 1 536 flottants pèsent déjà environ 6 gigaoctets bruts avant même le surcoût du graphe.
3. **La recherche purement vectorielle rate parfois les correspondances exactes.** Si un utilisateur tape une référence précise comme `"facture FAC-2026-041"` ou un code d'erreur `"ERR_CONN_REFUSED"`, un vecteur a tendance à mélanger cette chaîne avec d'autres références ressemblantes, là où un index inversé trouve la correspondance exacte du premier coup.

C'est pourquoi les applications réelles, notamment les architectures **RAG** (*Retrieval-Augmented Generation*, qui vont chercher les bons passages dans une base documentaire avant de les transmettre à un grand modèle de langage), combinent presque toujours les deux mondes dans une **recherche hybride** : recherche plein texte (BM25) pour la précision lexicale, recherche vectorielle pour le sens, puis fusion des deux classements.

Côté déploiement, le même principe de sobriété s'applique : les extensions **pgvector** (pour PostgreSQL) et **sqlite-vec** (pour SQLite) suffisent très largement jusqu'à quelques millions de vecteurs, avec l'avantage décisif de pouvoir filtrer en même temps sur tes colonnes SQL (`WHERE organisation_id = 12 AND visible = true`) dans la même base. Les moteurs spécialisés comme **Qdrant**, **Milvus** ou **Weaviate** prennent le relais lorsque l'indexation vectorielle devient massive et doit évoluer indépendamment du reste de l'application. Pour reprendre pas à pas ce qu'est un vecteur, les mesures de distance, le chunking, `pgvector` et la place réelle du RAG, consulte [Les bases vectorielles](/bdd/04-bases-vectorielles/), puis [Index vectoriels et recherche à grande échelle](/bdd/04-index-vectoriels-echelle/) pour HNSW, IVF, la quantification et la recherche hybride.

<details class="course-details">
<summary>Aller plus loin : distance cosinus, filtrage et recherche hybride</summary>

Pour mesurer si deux vecteurs sont proches, on utilise très souvent la **similarité cosinus**, qui mesure l'angle entre deux flèches partant de l'origine plutôt que leur longueur brute. Un score proche de `1` indique deux textes qui pointent dans la même direction de sens, `0` signifie qu'ils n'ont aucun rapport. L'avantage est que la longueur du texte (un résumé court face à un paragraphe détaillé) fausse moins la comparaison.

Un piège classique des bases vectorielles concerne le **filtrage combiné** (*pre-filtering* vs *post-filtering*). Imagine que tu cherches les 5 fiches les plus proches d'une question, mais uniquement parmi celles appartenant au client `42` (qui représente 1 % de la base). Si le moteur cherche d'abord les 10 meilleurs voisins dans toute la base puis filtre sur `client_id = 42`, il risque de ne renvoyer aucun résultat. Les moteurs modernes (comme Qdrant ou les versions récentes de `pgvector` avec index itératif) intègrent le filtre directement pendant le parcours du graphe HNSW.

Enfin, dans une **recherche hybride**, comment fusionner un score BM25 (qui varie de 0 à 40) et une similarité cosinus (qui varie de 0 à 1) ? La méthode la plus courante et la plus stable s'appelle le **RRF** (*Reciprocal Rank Fusion*) : au lieu de mélanger des scores incompatibles, on ne garde que le rang de chaque document dans les deux listes, et les documents bien classés à la fois par mots-clés et par sens remontent en tête.

</details>

## Les bases en fichiers plats

Avant d'installer un serveur de base de données, une question pratique surgit souvent dans les projets éditoriaux ou les outils de documentation : un simple dossier de fichiers Markdown (`.md`) ou texte (`.txt`) peut-il servir de base de données ? La réponse tient dans la différence entre une **base de données** et un **SGBD**.

Au sens large, une base de données est un ensemble organisé de données persistantes qu'un programme peut lire, filtrer et faire évoluer. Un dossier régi par des conventions claires remplit bien ce rôle : on parle de **base en fichiers plats** (*flat-file database*). Le chemin du fichier joue le rôle d'identifiant unique (`projets/covoiturage.md`), son en-tête YAML (*frontmatter*) rassemble des champs structurés à la façon d'un document, et les liens Markdown entre fichiers forment un graphe léger sans serveur dédié.

En revanche, un dossier sur disque n'est pas un moteur de base de données, car il n'offre aucun des quatre garde-fous d'un SGBD ([Ce que fait un moteur](/bdd/02-ce-que-fait-un-moteur/#les-quatre-responsabilites-dun-moteur)). Sans index natif, filtrer les fiches par statut ou par étiquette oblige le programme à ouvrir et analyser tous les fichiers un par un (`SCAN`). Sans transaction couvrant plusieurs fichiers, une panne pendant la mise à jour de trois fiches liées laisse le dossier dans un état à moitié cohérent. Enfin, sans verrouillage ni MVCC, deux écritures simultanées sur le même fichier exposent à une mise à jour perdue où la dernière écriture l'emporte silencieusement.

```mermaid
flowchart LR
    accTitle: Organisation d'une base en fichiers plats avec index dérivé
    accDescr: Un dossier de fichiers Markdown versionné dans Git sert de source de vérité. Un processus de build ou un cache maintient un index dérivé en mémoire ou dans SQLite pour accélérer les lectures et les recherches.
    git["Dépôt Git (source de vérité)<br/>dossier de fichiers .md et .txt"]
    parse["Analyseur<br/>en-tête YAML, texte et liens"]
    idx[("Index dérivé jetable<br/>cache, HTML statique ou SQLite")]
    app["Site web, CMS<br/>ou agent IA"]
    git --> parse --> idx --> app
    git -.->|"Lecture directe ou diff"| app
```

Les CMS sans base de données comme **Statamic** ou **Kirby**, tout comme les générateurs de sites statiques tels qu'**Astro** (qui propulse d'ailleurs ce Carnet), tirent parti de la séparation entre données sources et données dérivées. Les fichiers texte forment la source de vérité : ils restent lisibles par un humain, versionnables ligne par ligne dans Git, faciles à copier hors connexion et dotés d'une réversibilité maximale. Pour éviter de relire tout le dossier à chaque requête, l'outil construit à côté un index dérivé jetable (comme le cache *Stache* de Statamic ou les pages compilées au *build*), qu'on peut supprimer et recalculer à tout moment.

Un usage plus récent applique la même idée à la mémoire documentaire des assistants d'intelligence artificielle. Le patron **LLM-Wiki** et sa spécification ouverte **OKF** (*Open Knowledge Format*) organisent des connaissances dans un dossier de fiches Markdown interliées, munies d'un en-tête YAML homogène et de fichiers d'entrée comme `index.md` et `log.md`. Les humains et les agents consultent et corrigent alors les mêmes fichiers en texte brut, sans infrastructure vectorielle lourde ni risque de dérive entre une base opaque et des textes sources.

Ce modèle fonctionne très bien tant que les lectures dominent largement les écritures, que le corpus reste de l'ordre de quelques dizaines à quelques milliers de fichiers et que les modifications arrivent à un rythme modéré (via Git ou une interface d'administration à faible concurrence). Dès qu'une application encaisse des écritures concurrentes en temps réel, des transactions strictes entre plusieurs entités (un stock, une commande et un paiement) ou des agrégations sur des centaines de milliers d'enregistrements, un véritable moteur relationnel comme SQLite ou PostgreSQL reprend nettement l'avantage. Statamic illustre cette limite concrètement en permettant de basculer certaines collections vers SQL lorsque le volume ou la concurrence augmentent.

<details class="course-details">
<summary>Aller plus loin : anatomie d'une fiche en fichiers plats</summary>

Si l'on stockait une fiche projet de La Fabrique dans un dossier Markdown plutôt que dans une table SQL, le fichier `content/projets/covoiturage.md` réunirait l'identifiant (son chemin), les métadonnées structurées (son en-tête YAML) et les relations sortantes (les liens Markdown) :

```markdown
---
title: "Appli de covoiturage"
status: active
owner: ada
tags: [mobilité, web]
---

Plateforme de trajets partagés construite avec [Ada](../membres/ada.md)
et [Chloé](../membres/chloe.md).
```

Lire cette fiche entière demande une seule ouverture de fichier, et suivre le lien vers `ada.md` se fait sans requête SQL. En revanche, renommer le fichier `ada.md` ou lister tous les projets où Ada est designer oblige à parcourir toutes les fiches ou à maintenir un index dérivé à jour.

</details>

## Comparer les familles d'un coup d'œil

Maintenant que le fonctionnement de chaque famille est posé, voici un tableau récapitulatif pour orienter un premier tri avant d'approfondir une option :

| Famille | Organisation des données | Ce qu'elle rend naturel | Ce qui coûte cher | Exemples (et extensions) |
| --- | --- | --- | --- | --- |
| Relationnelle | Tables normalisées reliées par clés | Jointures symétriques, transactions ACID, évolution du schéma | Parcours profonds de graphes, schémas très hétérogènes | PostgreSQL, SQLite, MySQL, MariaDB |
| Document | Documents JSON imbriqués | Lire un arbre complet en un accès, champs variables | Mettre à jour une donnée dupliquée dans beaucoup de documents | MongoDB, Firestore, CouchDB (`jsonb` dans PostgreSQL) |
| Clé-valeur | Dictionnaire clé → valeur en mémoire | Accès sous la milliseconde, TTL, compteurs, cache, files | Rechercher par le contenu de la valeur, durabilité stricte | Redis, Valkey |
| Graphe | Nœuds et arêtes orientées | Traversées multi-sauts à profondeur variable | Statistiques globales sur l'ensemble des enregistrements | Neo4j, Memgraph |
| Analytique (colonnes) | Données rangées colonne par colonne | Agrégations OLAP rapides sur millions de lignes, compression | Modifier ou supprimer une ligne isolée fréquemment | DuckDB, ClickHouse (format Parquet) |
| Séries temporelles | Tranches chronologiques compressées | Flux continus de mesures, fenêtres de temps, rétention auto | Relations complexes entre entités métier classiques | TimescaleDB (PostgreSQL), InfluxDB, Prometheus |
| Plein texte | Index inversé + analyse linguistique | Recherche par mots, pertinence BM25, tolérance aux fautes | Transactions relationnelles, synchronisation d'un second serveur | Meilisearch, OpenSearch (FTS5 SQLite, `tsvector` PostgreSQL) |
| Vectorielle | Vecteurs haute dimension + index HNSW | Recherche par proximité de sens, images, RAG | Correspondances exactes, recalcul si le modèle change, RAM | Qdrant, Milvus (`pgvector` PostgreSQL, `sqlite-vec`) |
| Fichiers plats | Dossier de fichiers texte ou Markdown (en-tête YAML + liens) | Lisibilité humaine, versionnage Git, réversibilité maximale, zéro serveur | Écritures concurrentes, transactions multi-fichiers, gros volumes sans cache | Statamic, Kirby, Astro, LLM-Wiki / OKF |

## Les frontières se brouillent : sobriété et scalabilité

Le mot "NoSQL", apparu autour de 2010 pour désigner tout ce qui s'écartait du relationnel, n'aide plus guère à choisir aujourd'hui. Les bases document prennent désormais en charge des transactions sur plusieurs documents, et les bases relationnelles couvrent grâce à leurs extensions le JSON indexé, la recherche plein texte, les séries temporelles et la recherche vectorielle. PostgreSQL réunit à lui seul plusieurs familles dans un unique serveur, et SQLite en fait autant directement dans le processus de l'application.

Cette convergence compte pour une raison très concrète : **chaque base supplémentaire est un système entier à exploiter**, sauvegarder, sécuriser, surveiller et maintenir cohérent avec les autres. Avant de rajouter une base spécialisée ou de passer à une **scalabilité horizontale** (répartir les données sur plusieurs serveurs), vérifie toujours si une base principale bien indexée sur une machine un peu plus musclée (**scalabilité verticale**) ne règle pas déjà le problème.

Dans la pratique, quelques erreurs classiques reviennent sans cesse : choisir une base NoSQL par effet de mode avant d'avoir estimé le volume réel, stocker une liste séparée par des virgules dans une colonne SQL (`"web,mobilité"`) au lieu d'une table de liaison, ou déployer un moteur de recherche séparé et une base vectorielle dédiée pour deux mille fiches. Chaque ajout d'outil doit répondre à une question précise que la base principale traite mal, et mérite d'être consigné dans un [ADR](/architecture-logicielle/06-adr/).

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis écris trois questions qu'elle posera souvent à ses données. Pour chacune, indique la famille qui y répond naturellement et celle où la réponse devient complexe, en expliquant le mécanisme en jeu en une ou deux phrases.

Termine par la phrase : "Ma base principale est … parce que …". Si tu ajoutes une deuxième base ou une extension spécialisée (cache Redis, `pgvector`, TimescaleDB, Meilisearch), précise exactement la question qui la justifie et ce que tu acceptes de payer en échange (synchronisation, mémoire vive ou cohérence faible).

Par exemple, sur La Fabrique, afficher la fiche d'un projet est simple en document comme en relationnel, mais lister les contributions d'un membre reste naturel en relationnel et devient fragile en document à cause des pseudos recopiés dans chaque projet. Pour la barre de recherche sur quelques centaines de projets, la recherche plein texte intégrée (FTS5 ou `tsvector`) suffit sans ajouter de serveur externe. On conclut donc : "Ma base principale est relationnelle, parce que La Fabrique interroge les contributions aussi bien depuis les projets que depuis les membres, et son volume ne justifie ni cache Redis ni moteur de recherche dédié."

## À retenir

1. On choisit une famille de bases à partir de son modèle de données et de sa structure interne (tables, documents, mémoire clé-valeur, graphe, colonnes, tranches temporelles, index inversé ou graphe HNSW), jamais d'après des étiquettes marketing.
2. Normaliser protège la cohérence à l'écriture au prix de jointures à la lecture, tandis que dénormaliser simplifie la lecture au prix d'écritures plus délicates.
3. Les familles spécialisées (séries temporelles, plein texte, vectoriel, analytique, cache clé-valeur) répondent à des limites précises d'un moteur relationnel classique, mais chaque outil ajouté impose un coût d'exploitation et souvent une synchronisation en cohérence faible : commence toujours par vérifier si ta base principale et ses extensions ne couvrent pas déjà le besoin.
