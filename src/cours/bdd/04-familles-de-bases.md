---
title: "Les familles de bases"
order: 4
niveau: fondamental
publishedAt: "2026-12-03"
updatedAt: "2026-12-08"
---

# Les familles de bases de données

**Question du chapitre : comment choisir le modèle de données adapté aux questions de ton application ?**

Dans les présentations commerciales, chaque base de données promet d'être "rapide", "moderne" ou "scalable". Ces slogans n'aident pas à décider. Ce qui distingue profondément les familles de bases de données, c'est leur **modèle de données** : la façon dont elles représentent les informations et les relations entre elles. Ce choix compte énormément, car il façonne la manière dont tu penses ton application : certaines opérations deviennent naturelles en une ligne, tandis que d'autres exigent du code fragile, des copies multiples ou des calculs lourds.

Pour comparer les grandes familles concrètement, appuyons-nous sur quatre questions que pose **La Fabrique** :

1. Afficher la fiche complète d'un projet, avec ses contributeurs et ses étiquettes.
2. Lister tous les projets auxquels un membre contribue, avec son rôle dans chacun.
3. Retrouver la session d'un utilisateur connecté à partir d'un jeton.
4. Trouver les membres qui ont travaillé avec quelqu'un avec qui j'ai déjà travaillé.

Aucune famille ne traite ces quatre questions avec la même aisance. Une opération difficile n'est presque jamais impossible, mais elle se paie en complexité, en données dupliquées ou en temps de calcul.

## Le modèle relationnel

Inventé dans les années 1970 et toujours dominant aujourd'hui, le modèle relationnel organise les données en **tables** reliées entre elles par des **clés**. Chaque entité vit dans sa propre table afin que chaque fait ne soit enregistré qu'à un seul endroit : dans La Fabrique, le projet "Appli de covoiturage" référence son propriétaire par `owner_id`, et la table de liaison `contributions` associe les membres aux projets (voir [Comprendre le modèle relationnel](/sql-orm/01-modele-relationnel/)).

La grande force de ce modèle est sa **symétrie**. Afficher la fiche d'un projet ou lister les contributions d'un membre sont deux opérations tout aussi directes : une jointure part indifféremment du projet ou du membre. Parce que le relationnel n'impose aucun point d'entrée figé, il encaisse très bien les évolutions d'un produit dont on ne connaît pas encore toutes les futures fonctionnalités.

Ses limites apparaissent surtout dans deux cas. Parcourir un graphe de relations sur un nombre variable de niveaux (les collègues de ses collègues) demande une requête récursive plus difficile à écrire et à optimiser. Par ailleurs, un schéma rigide en colonnes devient pesant quand chaque enregistrement a une structure différente, comme un catalogue de produits techniques aux attributs très hétérogènes. Malgré cela, avec des moteurs éprouvés comme **SQLite**, **PostgreSQL**, **MySQL** et **MariaDB**, le relationnel reste le choix par défaut le plus solide pour la grande majorité des applications.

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

Le revers de la médaille surgit dès qu'on interroge les données sous un autre angle, ou qu'on les modifie. Lister les projets de Théo reste possible en ajoutant un index sur `contributors.handle`, mais le vrai problème apparaît à l'écriture : comme le pseudo `theo` a été recopié dans chaque document projet auquel il participe, un changement de pseudo oblige l'application à retrouver et modifier tous ces documents. Si le serveur s'arrête au milieu ou si un endroit est oublié, la base contient désormais des versions contradictoires du même utilisateur.

Les moteurs les plus connus sont **MongoDB**, **Firestore** (service géré de Google) et **Apache CouchDB**, une alternative open source conçue dès le départ pour la réplication et la synchronisation avec des clients (comme PouchDB dans le navigateur, voir [Local-first et synchronisation](/bdd/07-local-first/)). PostgreSQL offre lui aussi un terrain hybride en stockant du JSON indexable dans des colonnes `jsonb`.

## Normalisation et dénormalisation

Opposer relationnel et document met en lumière un arbitrage qui traverse toute l'architecture des données : faut-il **normaliser** ou **dénormaliser** ?

- **Normaliser** consiste à stocker chaque information une seule fois et à y faire référence par un identifiant. C'est la discipline du relationnel : modifier un pseudo touche une unique ligne dans `members`, sans risque d'incohérence, mais recomposer une fiche complète coûte des jointures à la lecture.
- **Dénormaliser** consiste à dupliquer volontairement une donnée à plusieurs endroits (comme le pseudo dans chaque document projet) pour lire un bloc complet en un seul accès. On gagne en simplicité et en vitesse à la lecture, au prix d'écritures plus complexes et plus risquées.

La nature des relations tranche souvent la question. Lorsque tes données forment un arbre autonome qu'on lit presque toujours entier (un CV, une page éditoriale et ses blocs), le document dénormalisé est très confortable. Dès que les relations deviennent **plusieurs-à-plusieurs** (des membres liés à plusieurs projets, des projets qui partagent plusieurs étiquettes), les duplications se multiplient et le modèle relationnel normalisé reprend vite l'avantage.

## Les bases clé-valeur

Une base clé-valeur adopte le modèle le plus minimaliste qui soit : un immense dictionnaire où chaque **clé** pointe directement vers une **valeur** opaque. La base ne cherche pas à comprendre ce qu'elle stocke, ce qui lui permet de répondre en une fraction de milliseconde, souvent directement depuis la mémoire vive. Voici trois commandes Redis :

```text
SET session:8f3a2c "{\"member_id\": 2}" EX 3600
GET session:8f3a2c
INCR views:project:2
```

La première commande enregistre une session qui expire automatiquement au bout d'une heure, la deuxième la relit instantanément à partir du jeton, et la troisième incrémente un compteur de vues. En contrepartie, dès qu'il faut chercher par le contenu de la valeur (par exemple retrouver toutes les sessions ouvertes par Ada), le modèle ne fournit aucune aide : il faudrait parcourir toutes les clés ou maintenir soi-même un index parallèle.

**Redis** et **Valkey** dominent cet espace. L'histoire récente de Redis rappelle d'ailleurs que la licence fait partie d'un choix d'architecture : après l'abandon de sa licence open source en 2024, la Linux Foundation a lancé le fork Valkey à partir de la dernière version libre, avant que Redis 8 ne réintroduise une licence libre (l'AGPL) en 2025. En pratique, comme ces moteurs vivent en mémoire vive et peuvent perdre les dernières écritures lors d'un arrêt brutal selon leur réglage de persistance, on les emploie presque toujours **en complément** d'une base principale (cache, sessions, compteurs, limitation de débit ou file de tâches).

## Les bases en graphe

*Approfondissement*

Lorsque les relations plusieurs-à-plusieurs deviennent si nombreuses que tout finit par être connecté à tout (réseaux sociaux, détection de fraude, recommandations, cartographie de dépendances logicielles), les jointures en cascade deviennent vite illisibles. Une base en graphe fait des relations des citoyennes de première classe en stockant des **nœuds** (entités) reliés par des **arêtes** nommées et orientées.

Dans La Fabrique, les membres et les projets sont des nœuds, et `CONTRIBUE_A` est une relation. En langage Cypher, demander "qui a contribué aux mêmes projets qu'Ada ?" se lit presque comme un schéma :

```text
MATCH (ada:Membre {handle: "ada"})-[:CONTRIBUE_A]->(:Projet)<-[:CONTRIBUE_A]-(autre:Membre)
RETURN DISTINCT autre.handle
```

L'intérêt éclate dès que la profondeur varie : écrire `-[:CONTRIBUE_A*1..6]-` explore jusqu'à six degrés de séparation sans compliquer la requête. À l'inverse, une base en graphe n'apporte aucun avantage pour des statistiques globales sur toute la base, où le relationnel ou l'analytique restent bien plus efficaces. Les moteurs phares sont **Neo4j** et **Memgraph**, mais avant d'introduire un second serveur à administrer, vérifie toujours si une [requête récursive SQL](/sql-orm/04-sql-avance/#approfondir-avec-une-cte-recursive) ne suffit pas déjà sur deux ou trois niveaux de liens.

## Les bases analytiques en colonnes

*Approfondissement*

Comme nous l'avons vu en décrivant les besoins, une organisation exécute deux types de requêtes aux exigences opposées : l'**OLTP** (lire et modifier quelques lignes précises en quelques millisecondes pour les utilisateurs) et l'**OLAP** (parcourir des millions de lignes pour produire des sommes, des moyennes et des tendances).

Une base relationnelle classique range ses données **ligne par ligne** sur le disque : toutes les colonnes d'un enregistrement sont stockées côte à côte. Ce rangement est parfait pour ouvrir ou modifier une fiche complète en un seul accès, mais très coûteux quand une requête analytique veut calculer la moyenne d'une seule colonne parmi cinquante, car le moteur doit quand même charger les quarante-neuf autres colonnes.

Une base analytique inverse l'organisation en stockant les données **colonne par colonne** : toutes les valeurs de `montant` se suivent sur le disque, séparées de `date` ou `ville`.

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

Le gain est double : le moteur ne lit sur le disque que les colonnes mentionnées dans la requête, et comme les valeurs d'une même colonne partagent le même type et se répètent fréquemment, elles se compressent drastiquement. En échange, modifier une seule ligne isolée coûte cher, car une ligne se retrouve dispersée dans autant de blocs que de colonnes. Ces moteurs, comme **DuckDB** (embarqué dans le programme, à la manière de SQLite) ou **ClickHouse** (serveur dédié), s'alimentent donc par lots depuis la base principale et interrogent souvent directement des fichiers en colonnes au format **Parquet**.

Attention à une confusion de vocabulaire tenace : **Apache Cassandra** et ScyllaDB sont souvent qualifiées de bases "orientées colonnes" (*wide-column* ou familles de colonnes), alors qu'elles ne sont pas conçues pour l'analytique OLAP. Bâties sur des [arbres LSM](/bdd/02-ce-que-fait-un-moteur/#arbre-b-ou-arbre-lsm), elles regroupent des lignes par clé de partition pour encaisser d'immenses volumes d'écritures répartis sur de nombreux serveurs.

## Séries temporelles, recherche plein texte et bases vectorielles

*Approfondissement*

Trois familles spécialisées complètent le paysage lorsque l'application repose sur le temps, la recherche textuelle ou la proximité de sens.

Les bases de **séries temporelles** répondent aux flux chronologiques continus qu'on ne modifie presque jamais après insertion : capteurs de niveau d'eau d'une rivière, métriques de serveurs ou cours boursiers. Chaque entrée lie un horodatage, une source et une mesure. Ces moteurs calculent très vite des moyennes par fenêtre temporelle et gèrent automatiquement la rétention (effacer les points bruts au bout d'un an tout en conservant les moyennes horaires). En revanche, ils restent mal adaptés aux données relationnelles classiques. **TimescaleDB** offre un compromis pratique en s'installant comme une extension de PostgreSQL, face à des moteurs indépendants comme **InfluxDB**.

Les moteurs de **recherche plein texte** résolvent une limite bien connue de SQL : une clause `WHERE title LIKE '%covoit%'` ne peut pas exploiter un arbre B classique et force la lecture de toute la table. À la place, un moteur de recherche construit un **index inversé** qui associe chaque mot (débarrassé de ses accents et ramené à sa racine) à la liste des documents qui le contiennent. Taper `covoiturag` remonte aussitôt "Appli de covoiturage", classé par pertinence. Des serveurs dédiés comme **Meilisearch** ou **OpenSearch** excellent quand la recherche est au cœur du produit, mais imposent de synchroniser une seconde base (avec un léger délai après chaque modification). Sur un projet de taille modeste, l'extension **FTS5** de SQLite ou la recherche intégrée de PostgreSQL suffisent souvent largement.

Enfin, les bases **vectorielles** (*Avancé*) répondent à la recherche par proximité de sens. Un modèle d'intelligence artificielle transforme un texte ou une image en une liste de nombres appelée **vecteur** (*embedding*), de sorte que deux contenus proches par le sens produisent des vecteurs géométriquement voisins, même sans aucun mot commun. Pour rester rapides sur des millions de vecteurs, ces moteurs utilisent des index approchés (comme HNSW) : ils renvoient d'excellents voisins sans garantir mathématiquement le résultat exact à 100 %, et tout changement de modèle d'IA oblige à recalculer les vecteurs. Là encore, les extensions **pgvector** (PostgreSQL) et **sqlite-vec** (SQLite) évitent souvent de déployer un serveur dédié comme **Qdrant** tant que le volume reste raisonnable.

## Les frontières se brouillent : sobriété et scalabilité

Le mot "NoSQL", apparu autour de 2010 pour désigner tout ce qui s'écartait du relationnel, n'aide plus guère à choisir aujourd'hui. Les bases document prennent désormais en charge des transactions sur plusieurs documents, et les bases relationnelles couvrent grâce à leurs extensions le JSON indexé, la recherche plein texte, les séries temporelles et la recherche vectorielle. PostgreSQL réunit à lui seul plusieurs familles dans un unique serveur, et SQLite en fait autant directement dans le processus de l'application.

Cette convergence compte pour une raison très concrète : **chaque base supplémentaire est un système entier à exploiter**, sauvegarder, sécuriser, surveiller et maintenir cohérent avec les autres. Avant de rajouter une base spécialisée ou de passer à une **scalabilité horizontale** (répartir les données sur plusieurs serveurs), vérifie toujours si une base principale bien indexée sur une machine un peu plus musclée (**scalabilité verticale**) ne règle pas déjà le problème.

Dans la pratique, quelques erreurs classiques reviennent sans cesse : choisir une base NoSQL par effet de mode avant d'avoir estimé le volume réel, stocker une liste séparée par des virgules dans une colonne SQL (`"web,mobilité"`) au lieu d'une table de liaison, ou déployer un moteur de recherche séparé pour deux mille fiches. Chaque ajout d'outil devrait répondre à une question précise que la base principale traite mal, et mérite d'être consigné dans un [ADR](/architecture-logicielle/06-adr/).

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis écris trois questions qu'elle posera souvent à ses données. Pour chacune, indique la famille qui y répond naturellement et celle où la réponse devient complexe, en expliquant pourquoi en une phrase.

Termine par la phrase : "Ma base principale est … parce que …". Si tu ajoutes une deuxième base, précise la question qui la justifie.

Par exemple, sur La Fabrique, afficher la fiche d'un projet est simple en document comme en relationnel, mais lister les contributions d'un membre reste naturel en relationnel et devient fragile en document à cause des pseudos recopiés dans chaque projet. On conclut donc : "Ma base principale est relationnelle, parce que La Fabrique interroge les contributions aussi bien depuis les projets que depuis les membres." À cette échelle, une base clé-valeur dédiée aux sessions est superflue : une simple table relationnelle suffit.

## À retenir

1. On choisit une famille de bases à partir de son modèle de données et des questions principales de l'application, pas d'après des étiquettes marketing.
2. Normaliser protège la cohérence à l'écriture au prix de jointures à la lecture, tandis que dénormaliser simplifie la lecture au prix d'écritures plus délicates.
3. La base relationnelle reste le choix par défaut le plus polyvalent, et chaque base supplémentaire doit répondre à un besoin précis que la base principale ne couvre pas proprement.
