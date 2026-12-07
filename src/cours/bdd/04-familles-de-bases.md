---
title: "Les familles de bases"
order: 4
niveau: fondamental
publishedAt: "2026-12-03"
updatedAt: "2026-12-07"
---

# Les différentes familles de bdd

**Question du chapitre : quelle famille de bdd est la plus adaptée aux besoins de ton projet ?**

On entend souvent qu'une base est "rapide", "moderne" ou "faite pour le *big data*". Ces étiquettes ne suffisent pas pour choisir, car chaque famille range les données à sa manière, ce qui rend certaines questions faciles et d'autres moins. Ce chapitre passe en revue les principales familles, puis propose de l'appliquer à un projet de ton choix.

## Partir des questions posées aux données

Avant de comparer des produits, écris les questions que ton application posera à ses données. Pour **La Fabrique**, en voici quatre :

1. Afficher la fiche complète d'un projet, avec ses contributeurs et ses étiquettes.
2. Lister les projets auxquels un membre contribue, avec son rôle.
3. Retrouver la session d'une personne connectée à partir d'un jeton.
4. Trouver les membres qui ont travaillé avec quelqu'un qui a travaillé avec moi.

Aucune base ne traite ces questions de la même façon. Pour chaque famille, on regardera : comment elle range les données, une question facile, une question complexe, quelques moteurs connus et quand faire un choix.

Une question "compliqué" n'est pas impossible, mais demande plus de code, plus de données dupliquées ou plus de calcul. C'est ce coût que tu compareras pour justifier ton choix d'architecture.

## Relationnel

Les données sont rangées en **tables** reliées par des **clés**, si bien que chaque information n'est enregistrée qu'une seule fois. Le projet "Appli de covoiturage" désigne son propriétaire avec `owner_id`, et la table `contributions` relie les membres aux projets. Le cours [SQL et ORM](/sql-orm/01-modele-relationnel/) détaille ce modèle.

**Question facile.** Afficher la fiche d'un projet et lister les contributions d'un membre sont deux questions simples. Une jointure peut partir du projet comme du membre et donner le même résultat dans les deux sens. Le relationnel ne favorise aucun point de départ, et c'est sa grande force quand on ne connaît pas encore toutes les questions futures.

**Question complexe.** Trouver les membres qui ont travaillé avec quelqu'un qui a lui même travaillé avec moi demande une requête récursive, qui suit les liens d'étape en étape et reste plus difficile à écrire et à lire. Le relationnel rencontre des difficultés quand chaque ligne a une forme différente, par exemple des fiches produit dont les caractéristiques changent d'une catégorie à l'autre.

**Moteurs.** Les plus répandus sont SQLite, PostgreSQL, MySQL et MariaDB.

**Quand la choisir.** C'est le choix par défaut raisonnable pour la plupart des applications web, et mieux vaut avoir une raison précise avant de s'en écarter.

## Document

Les données sont rangées en **documents**, souvent au format JSON. Un document regroupe tout ce qu'on lit ensemble. La fiche du projet "Appli de covoiturage" peut ainsi contenir directement ses contributeurs et ses étiquettes :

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

**Question facile.** Afficher la fiche complète d'un projet ne demande qu'une seule lecture, sans jointure, puisque le document a déjà la forme exacte de la page à afficher.

**Question pénible.** Lister les contributions d'un membre oblige à partir du membre, alors que le document est organisé autour du projet. Un index sur `contributors.handle` permet de garder la recherche rapide, mais le vrai coût apparaît à l'écriture : comme le pseudo `theo` est copié dans chaque projet auquel il contribue, un changement de pseudo oblige à mettre à jour tous ces documents, et le moindre oubli laisse des données contradictoires. Le modèle document échange donc des lectures simples contre des écritures plus délicates.

**Moteurs.** Les plus connus sont MongoDB et Firestore. PostgreSQL stocke aussi des documents dans des colonnes de type `jsonb`, qu'on peut indexer.

**Quand la choisir.** Choisis cette famille quand tu lis presque toujours le même bloc complet, quand la structure des données varie beaucoup d'un objet à l'autre, ou quand un service comme Firestore t'apporte aussi la synchronisation avec les clients. Le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/) revient sur ce point.

## Clé-valeur

Les données sont rangées comme dans un dictionnaire : chaque **clé** donne accès à une **valeur**, sans que la base regarde ce que contient cette valeur. Voici trois commandes Redis :

```text
SET session:8f3a2c "{\"member_id\": 2}" EX 3600
GET session:8f3a2c
INCR views:project:2
```

La première ligne enregistre une session qui expire au bout de 3 600 secondes (une heure), la deuxième la relit et la troisième ajoute 1 au compteur de vues du projet 2.

**Question facile.** Retrouver la session d'une personne à partir de son jeton est le cas idéal, car on connaît déjà la clé et la lecture est quasi immédiate.

**Question pénible.** Chercher "quelles sessions appartiennent à Ada ?" oblige à parcourir toutes les clés, ou à maintenir soi-même une deuxième clé qui liste les sessions d'Ada. Dès qu'on cherche par le contenu de la valeur, le modèle clé-valeur n'aide plus.

**Moteurs.** Redis et Valkey dominent cette famille. En 2024, Redis a abandonné sa licence libre, et la Linux Foundation a lancé Valkey à partir de la dernière version libre. En 2025, Redis 8 a réintroduit une licence libre, l'AGPL. Ce type de changement de licence compte aussi quand on choisit ses outils.

**Quand la choisir.** Cette famille sert surtout de complément à une autre base, pour un cache, des sessions, des compteurs ou une file d'attente simple. Comme Redis garde ses données en mémoire et qu'un redémarrage peut effacer les dernières écritures selon sa configuration, on l'utilise rarement comme base principale.

## Graphe

*Approfondissement*

Les données sont rangées en **nœuds** reliés par des **relations** nommées. Les membres et les projets sont des nœuds, et `CONTRIBUE_A` est une relation qui les relie. Dans le langage Cypher, la question "qui a contribué aux mêmes projets qu'Ada ?" s'écrit presque comme un dessin :

```text
MATCH (ada:Membre {handle: "ada"})-[:CONTRIBUE_A]->(:Projet)<-[:CONTRIBUE_A]-(autre:Membre)
RETURN DISTINCT autre.handle
```

Avec les données de La Fabrique, cette requête renvoie `theo` et `chloe`.

**Question facile.** Trouver les membres qui ont travaillé avec quelqu'un qui a travaillé avec moi demande juste d'ajuster le motif. On écrit `-[:CONTRIBUE_A*1..6]-` pour suivre jusqu'à six relations d'affilée, quel que soit le nombre d'étapes intermédiaires.

**Question pénible.** Les calculs sur l'ensemble des données, comme le nombre moyen de contributeurs par projet et par mois, ne tirent pas parti du modèle en graphe. Une base relationnelle ou analytique les traite plus simplement.

**Moteurs.** Neo4j et Memgraph sont les moteurs les plus connus. Une base relationnelle sait aussi parcourir un graphe avec une [requête récursive](/sql-orm/04-sql-avance/#approfondir-avec-une-cte-recursive), ce qui suffit souvent sur deux ou trois niveaux de relations.

**Quand la choisir.** Cette famille convient quand les relations forment le cœur du produit, par exemple pour un réseau social, la détection de fraude, un moteur de recommandations ou une cartographie de dépendances.

## Analytique en colonnes

*Approfondissement*

Une application fait deux sortes de travail. Le **traitement transactionnel** lit et modifie quelques lignes à la fois, très souvent, par exemple pour afficher un projet ou ajouter une contribution. Le **traitement analytique** parcourt au contraire des millions de lignes pour en tirer un résumé, comme le nombre de contributions par mois depuis trois ans.

Une base relationnelle classique range les données **ligne par ligne** : pour calculer la moyenne d'une seule colonne, elle doit quand même lire les autres colonnes de chaque ligne. Une base analytique les range **colonne par colonne**. Elle ne lit donc que les colonnes utiles, et comme les valeurs d'une même colonne se ressemblent, elles se compressent très bien.

**Question facile.** Les calculs sur de gros volumes, comme des sommes, des moyennes ou des comptages par période, s'exécutent très vite.

**Question pénible.** Modifier une seule ligne ou lire un enregistrement complet coûte cher, car ces bases sont conçues pour ajouter des données par lots et les lire en masse.

**Moteurs.** DuckDB tourne directement dans le programme, comme SQLite, tandis que ClickHouse fonctionne comme un serveur séparé. Les deux comprennent SQL. De nombreuses architectures analytiques stockent aussi leurs données dans des fichiers en colonnes (comme le format Parquet) sur du stockage objet, puis les interrogent à la demande avec ce type de moteur, sans charger toute la base sur un même serveur.

**Quand la choisir.** Utilise cette famille pour des tableaux de bord, des statistiques ou des journaux d'évènements, souvent alimentés à partir de la base principale.

Attention à un piège de vocabulaire : Cassandra est souvent classée parmi les bases "orientées colonnes", mais elle n'appartient pas à cette famille. Elle range des lignes regroupées par clé et sert surtout à écrire de très gros volumes sur de nombreuses machines.

## Séries temporelles

*Approfondissement*

La Fabrique ne produit pas ce genre de données, donc prenons un autre exemple : des capteurs de température qui envoient une mesure toutes les dix secondes. Chaque mesure associe un instant, une source et une valeur. Les données arrivent dans l'ordre chronologique et on ne les modifie presque jamais.

**Question facile.** Calculer la température moyenne par heure dans la salle B sur la dernière semaine est naturel pour cette famille. Ces bases savent aussi supprimer automatiquement les mesures trop anciennes ou les remplacer par des moyennes.

**Question pénible.** Tout ce qui ne s'organise pas autour du temps, comme les relations entre les capteurs, leurs propriétaires et les salles, reste mal adapté.

**Moteurs.** TimescaleDB s'ajoute comme une extension à PostgreSQL, alors qu'InfluxDB est un moteur indépendant.

**Quand la choisir.** Choisis cette famille pour des objets connectés, la surveillance de serveurs ou des données financières, dès que le volume rend une table ordinaire trop lente.

## Recherche plein texte

*Approfondissement*

Une requête `WHERE title LIKE '%typo%'` oblige la base à parcourir chaque titre en entier. Un moteur de recherche construit à la place un **index inversé**, qui associe chaque mot à la liste des documents où il apparaît. Il sait aussi classer les résultats par pertinence, tolérer les fautes de frappe et ignorer les accents.

**Question facile.** Une personne tape `covoiturag` dans la barre de recherche et obtient "Appli de covoiturage" en premier résultat.

**Question pénible.** Garder l'index à jour complique l'architecture, car le moteur de recherche est souvent une deuxième base alimentée à partir de la première. Entre une modification et sa mise à jour dans l'index, la recherche peut donc renvoyer un résultat périmé.

**Moteurs.** Meilisearch et OpenSearch tournent sur des serveurs séparés. SQLite propose aussi l'extension FTS5, et PostgreSQL intègre sa propre recherche plein texte.

**Quand la choisir.** Cette famille se justifie quand la recherche est au cœur de l'application. Sur un petit site, la recherche intégrée à la base principale suffit souvent.

## Vectoriel

*Avancé*

Un modèle d'intelligence artificielle peut transformer un texte ou une image en une liste de nombres, appelée **vecteur** (ou *embedding* en anglais). Deux contenus proches par le sens donnent des vecteurs proches, et une base vectorielle sait retrouver les vecteurs les plus voisins d'un vecteur donné.

**Question facile.** Trouver les projets qui traitent d'un sujet proche d'un autre, même sans aucun mot en commun, devient direct. C'est la base des assistants qui consultent des documents avant de répondre, présentés dans le cours [Agentic coding](/agentic-coding/).

**Question pénible.** Obtenir une réponse exacte est plus difficile. Pour rester rapides, ces bases s'appuient sur des index approchés : elles trouvent de très bons voisins, sans garantir que ce sont les plus proches. De plus, les vecteurs dépendent du modèle utilisé, si bien que changer de modèle oblige à tout recalculer.

**Moteurs.** PostgreSQL dispose de l'extension pgvector et SQLite de sqlite-vec. Il existe aussi des moteurs spécialisés, comme Qdrant.

**Quand la choisir.** Opte pour cette approche quand l'application cherche par ressemblance de sens. Dans la plupart des projets, une extension de la base principale suffit.

## Les frontières se brouillent

Le mot "NoSQL" date des années 2010, à l'époque où il désignait simplement tout ce qui n'était pas relationnel, mais il n'éclaire plus grand-chose aujourd'hui. Les bases document gèrent désormais des transactions sur plusieurs documents, et les bases relationnelles stockent du JSON, du texte indexé, des séries temporelles et des vecteurs grâce à leurs extensions.

PostgreSQL couvre ainsi le document, la recherche plein texte, les séries temporelles et le vectoriel grâce à ses extensions. SQLite en couvre plusieurs de la même façon, directement dans le programme.

Cela compte pour une raison simple : **chaque base supplémentaire est un système de plus** à installer, sauvegarder, sécuriser, surveiller et garder cohérent avec les autres. Combiner plusieurs bases spécialisées dans un même projet peut être pertinent, à condition de le justifier par une question précise que la base principale traite mal. C'est l'argument central d'une décision d'architecture écrite, comme l'[ADR](/architecture-logicielle/06-adr/) présenté dans le cours d'architecture logicielle.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis écris trois questions qu'elle posera souvent à ses données. Pour chacune, note la famille qui y répond facilement et celle qui y répondrait mal, en expliquant pourquoi en une phrase.

Termine par la phrase : "Ma base principale est … parce que …". Si tu ajoutes une deuxième base, précise la question qui la justifie.

Voici un exemple avec La Fabrique. Afficher la fiche d'un projet est facile en document comme en relationnel, mais lister les contributions d'un membre reste facile en relationnel et devient pénible en document, à cause des pseudos copiés dans chaque projet. On peut donc conclure : "Ma base principale est relationnelle, parce que La Fabrique lit les contributions aussi bien depuis les projets que depuis les membres." À cette taille, une base clé-valeur pour les sessions n'est pas nécessaire, car une table dans la base relationnelle suffit.

## À retenir

1. On choisit une famille de bases à partir des questions posées aux données, en comparant ce qui devient facile et ce qui devient pénible.
2. Dupliquer des données pour simplifier la lecture rend l'écriture plus délicate, parce que toutes les copies doivent rester cohérentes.
3. La base relationnelle reste le choix par défaut raisonnable, et chaque base supplémentaire doit être justifiée par une question précise qu'elle traite mieux.
