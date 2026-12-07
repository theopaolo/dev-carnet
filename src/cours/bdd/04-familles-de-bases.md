---
title: "Les familles de bases"
order: 4
niveau: fondamental
publishedAt: "2026-12-03"
updatedAt: "2026-12-07"
---

# Les différentes familles de bdd

**Question du chapitre : quelle famille de bdd est la plus adaptée aux besoins de ton projet ?**

On entend souvent qu'une base est "rapide", "moderne" ou "faite pour le *big data*". Ces étiquettes n'aident pas à choisir. Chaque famille organise les données à sa manière, ce qui rend certaines questions simples et d'autres beaucoup plus lourdes. Ce chapitre passe en revue les principales familles pour t'aider à choisir celle qui convient à ton projet.

## Partir des questions posées aux données

Avant de comparer des produits, liste les questions que ton application posera le plus souvent à ses données. Pour **La Fabrique**, en voici quatre :

1. Afficher la fiche complète d'un projet, avec ses contributeurs et ses étiquettes.
2. Lister les projets auxquels un membre contribue, avec son rôle.
3. Retrouver la session d'une personne connectée à partir d'un jeton.
4. Trouver les membres qui ont travaillé avec quelqu'un avec qui j'ai déjà travaillé.

Aucune famille ne répond à ces quatre questions avec la même aisance. Pour chacune, on regardera comment elle range les données, une question facile, une question complexe, quelques moteurs connus et les cas où elle a du sens.

Une question "complexe" n'est pas impossible à traiter, mais elle demande plus de code, des données dupliquées ou davantage de calcul. C'est ce coût qui te permet de justifier ton choix.

## Relationnel

Les données sont rangées dans des **tables** reliées par des **clés**, pour que chaque information ne soit enregistrée qu'une seule fois. Le projet "Appli de covoiturage" pointe vers son propriétaire via `owner_id`, et la table `contributions` relie les membres aux projets. Le cours [SQL et ORM](/sql-orm/01-modele-relationnel/) détaille ce modèle.

**Question facile.** Afficher la fiche d'un projet ou lister les contributions d'un membre sont deux questions directes. Une jointure fonctionne aussi bien en partant du projet qu'en partant du membre. Le relationnel n'impose aucun point d'entrée fixe, ce qui reste un vrai avantage quand les besoins évoluent en cours de projet.

**Question complexe.** Trouver les collègues de ses collègues demande une requête récursive qui suit les liens étape par étape, plus difficile à écrire et à relire. Le modèle relationnel est aussi moins à l'aise quand chaque entrée a une structure différente, par exemple des fiches produit dont les caractéristiques varient d'une catégorie à l'autre.

**Moteurs.** SQLite, PostgreSQL, MySQL et MariaDB sont les plus répandus.

**Quand la choisir.** C'est le meilleur choix par défaut pour la plupart des applications web. Mieux vaut avoir une raison concrète avant d'aller chercher autre chose.

## Document

Les données sont rangées en **documents**, le plus souvent au format JSON. Chaque document regroupe tout ce qu'on lit en une seule fois. La fiche du projet "Appli de covoiturage" peut ainsi embarquer directement ses contributeurs et ses étiquettes :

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

**Question facile.** Afficher la fiche complète d'un projet tient en une seule lecture, sans jointure : le document a déjà la forme exacte de ce que la page doit afficher.

**Question complexe.** Lister les contributions d'un membre oblige à partir du membre, alors que les documents sont découpés par projet. Un index sur `contributors.handle` garde la recherche rapide, mais le vrai problème survient à l'écriture : comme le pseudo `theo` est copié dans chaque projet auquel il participe, s'il change de pseudo, il faut modifier tous ces documents. Le moindre oubli laisse des données incohérentes. En document, on simplifie la lecture au prix d'écritures plus délicates.

**Moteurs.** Les plus connus sont MongoDB, Firestore (service géré de Google) et **Apache CouchDB**, une alternative open source pensée dès le départ pour la synchronisation. PostgreSQL gère aussi des documents dans des colonnes `jsonb` qu'on peut indexer.

**Quand la choisir.** Cette famille convient quand tu lis presque toujours le même bloc complet, quand la forme des données varie beaucoup d'un objet à l'autre, ou quand un moteur comme CouchDB (avec PouchDB côté navigateur) ou Firestore t'apporte directement la synchronisation avec les clients. Le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/) revient sur ce point.

## Clé-valeur

Les données sont stockées comme dans un dictionnaire : une **clé** mène directement à une **valeur**, sans que la base cherche à comprendre ce que contient cette valeur. Voici trois commandes Redis :

```text
SET session:8f3a2c "{\"member_id\": 2}" EX 3600
GET session:8f3a2c
INCR views:project:2
```

La première ligne enregistre une session qui expire au bout de 3 600 secondes (une heure), la deuxième la relit et la troisième ajoute 1 au compteur de vues du projet 2.

**Question facile.** Retrouver la session d'une personne à partir de son jeton est immédiat : on connaît la clé exacte, la lecture est quasi instantanée.

**Question complexe.** Chercher "quelles sessions appartiennent à Ada ?" oblige à parcourir toutes les clés, ou à tenir soi-même une deuxième clé qui liste ses sessions. Dès qu'il faut filtrer sur le contenu de la valeur, le modèle clé-valeur ne suit plus.

**Moteurs.** Redis et Valkey dominent cette famille. En 2024, Redis a quitté sa licence libre, et la Linux Foundation a créé Valkey à partir de la dernière version libre. En 2025, Redis 8 a réintroduit une licence libre, l'AGPL. Le choix d'une licence fait aussi partie des critères quand on retient un outil.

**Quand la choisir.** On l'utilise surtout en complément d'une autre base, pour un cache, des sessions, des compteurs ou une file d'attente simple. Comme Redis stocke ses données en mémoire vive et qu'un redémarrage peut perdre les dernières écritures selon sa configuration, il sert rarement de base principale.

## Graphe

*Approfondissement*

Les données sont rangées en **nœuds** reliés par des **relations** nommées. Les membres et les projets sont des nœuds, et `CONTRIBUE_A` est la relation qui les relie. En Cypher, la question "qui a contribué aux mêmes projets qu'Ada ?" s'écrit presque comme un schéma :

```text
MATCH (ada:Membre {handle: "ada"})-[:CONTRIBUE_A]->(:Projet)<-[:CONTRIBUE_A]-(autre:Membre)
RETURN DISTINCT autre.handle
```

Avec les données de La Fabrique, cette requête renvoie `theo` et `chloe`.

**Question facile.** Trouver les membres reliés à soi sur plusieurs niveaux demande juste d'ajuster le motif. On écrit `-[:CONTRIBUE_A*1..6]-` pour suivre jusqu'à six liens d'affilée, sans compliquer la requête.

**Question complexe.** Les statistiques globales, comme le nombre moyen de contributeurs par projet et par mois, ne profitent pas du modèle en graphe. Une base relationnelle ou analytique s'en sort mieux.

**Moteurs.** Neo4j et Memgraph sont les plus connus. Une base relationnelle sait aussi parcourir un graphe avec une [requête récursive](/sql-orm/04-sql-avance/#approfondir-avec-une-cte-recursive), ce qui suffit souvent sur deux ou trois niveaux de liens.

**Quand la choisir.** Cette famille a du sens quand les liens entre les données sont au cœur du produit : réseau social, détection de fraude, moteur de recommandations ou carte de dépendances.

## Analytique en colonnes

*Approfondissement*

Une application fait deux types de travail très différents. Le **traitement transactionnel** lit et modifie quelques lignes à la fois, très souvent, par exemple pour afficher un projet ou ajouter une contribution. Le **traitement analytique** parcourt au contraire des millions de lignes pour en tirer un résumé, comme le nombre de contributions par mois depuis trois ans.

Une base relationnelle classique stocke les données **ligne par ligne** : même si elle n'a besoin que d'une seule colonne pour calculer une moyenne, elle lit les autres colonnes de chaque ligne. Une base analytique range les données **colonne par colonne**. Elle ne lit que les colonnes utiles, et comme les valeurs d'une même colonne se ressemblent, elles se compressent beaucoup mieux.

**Question facile.** Les sommes, les moyennes ou les comptages par période sur des millions de lignes s'exécutent très vite.

**Question complexe.** Modifier une ligne isolée ou lire une fiche complète coûte cher, car ces bases sont pensées pour ingérer des données par lots et les analyser en masse.

**Moteurs.** DuckDB tourne directement dans le programme, comme SQLite, alors que ClickHouse fonctionne comme un serveur séparé. Les deux parlent SQL. Beaucoup d'équipes stockent aussi leurs données dans des fichiers en colonnes (au format Parquet) sur du stockage objet, puis les interrogent à la demande avec ce type de moteur.

**Quand la choisir.** Utilise cette famille pour des tableaux de bord, des statistiques ou des journaux d'évènements, souvent alimentés depuis la base principale.

Un piège de vocabulaire à connaître : Cassandra est souvent classée dans les bases "orientées colonnes", mais elle ne sert pas à l'analytique. Elle regroupe des lignes par clé pour encaisser de très gros volumes d'écriture sur de nombreuses machines.

## Séries temporelles

*Approfondissement*

Prenons un exemple différent de La Fabrique : des capteurs de température qui envoient une mesure toutes les dix secondes. Chaque mesure associe une date, un capteur et une valeur. Les données arrivent dans l'ordre du temps et on ne les modifie presque jamais.

**Question facile.** Calculer la température moyenne par heure dans la salle B sur la dernière semaine est immédiat. Ces bases savent aussi supprimer automatiquement les mesures trop anciennes ou les condenser en moyennes.

**Question complexe.** Tout ce qui ne tourne pas autour du temps, comme gérer les propriétaires des capteurs ou les liens entre les salles, y trouve vite ses limites.

**Moteurs.** TimescaleDB s'ajoute comme une extension à PostgreSQL, alors qu'InfluxDB est un moteur indépendant.

**Quand la choisir.** Cette famille convient aux objets connectés, à la surveillance de serveurs ou aux données financières, dès que le volume rend une table classique trop lente.

## Recherche plein texte

*Approfondissement*

Une requête `WHERE title LIKE '%covoit%'` oblige la base à parcourir chaque titre en entier. Un moteur de recherche construit à la place un **index inversé**, qui associe chaque mot à la liste des documents où il apparaît. Il classe les résultats par pertinence, tolère les fautes de frappe et ignore les accents.

**Question facile.** Une personne tape `covoiturag` dans la barre de recherche et tombe tout de suite sur "Appli de covoiturage".

**Question complexe.** Garder l'index à jour ajoute une couche de complexité, car le moteur de recherche est souvent une deuxième base alimentée depuis la première. Entre une modification et sa prise en compte dans l'index, la recherche peut renvoyer un résultat dépassé.

**Moteurs.** Meilisearch et OpenSearch tournent sur des serveurs séparés. SQLite propose aussi l'extension FTS5, et PostgreSQL intègre sa propre recherche plein texte.

**Quand la choisir.** Cette famille se justifie quand la recherche est une fonction centrale du produit. Sur un petit site, la recherche intégrée à la base principale suffit largement.

## Vectoriel

*Avancé*

Un modèle d'intelligence artificielle peut transformer un texte ou une image en une liste de nombres appelée **vecteur** (ou *embedding* en anglais). Deux contenus proches par le sens produisent des vecteurs proches, et une base vectorielle retrouve les vecteurs les plus voisins d'un vecteur donné.

**Question facile.** Trouver les projets qui parlent d'un sujet proche, même sans aucun mot en commun, devient direct. C'est ce mécanisme qu'utilisent les assistants qui fouillent une documentation avant de répondre, présentés dans le cours [Agentic coding](/agentic-coding/).

**Question complexe.** Obtenir une réponse exacte à 100 % reste difficile. Pour aller vite, ces bases utilisent des index approchés : elles renvoient de très bons voisins, sans garantir que ce sont les plus proches. De plus, les vecteurs dépendent du modèle choisi : changer de modèle oblige à tout recalculer.

**Moteurs.** PostgreSQL dispose de l'extension pgvector et SQLite de sqlite-vec. Il existe aussi des moteurs dédiés, comme Qdrant.

**Quand la choisir.** Choisis cette famille quand ton application cherche par proximité de sens. Sur la plupart des projets, une extension de la base principale suffit.

## Les frontières se brouillent

Le mot "NoSQL" date des années 2010, quand il servait à regrouper tout ce qui n'était pas relationnel, mais il n'éclaire plus grand-chose aujourd'hui. Les bases document gèrent désormais des transactions sur plusieurs documents, et les bases relationnelles stockent du JSON, du texte indexé, des séries temporelles et des vecteurs grâce à leurs extensions.

PostgreSQL couvre ainsi le document, la recherche plein texte, les séries temporelles et le vectoriel. SQLite en couvre plusieurs aussi, directement dans le programme.

C'est important pour une raison simple : **chaque base supplémentaire est un outil de plus** à installer, sauvegarder, sécuriser, surveiller et synchroniser avec les autres. Combiner plusieurs bases dans un projet se défend très bien, mais seulement si une question précise met réellement la base principale en difficulté. C'est ce genre d'arbitrage qu'on note dans un [ADR](/architecture-logicielle/06-adr/), présenté dans le cours d'architecture logicielle.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis écris trois questions qu'elle posera souvent à ses données. Pour chacune, indique la famille qui y répond facilement et celle qui aurait plus de mal, en expliquant pourquoi en une phrase.

Termine par la phrase : "Ma base principale est … parce que …". Si tu ajoutes une deuxième base, précise la question qui la justifie.

Voici un exemple avec La Fabrique. Afficher la fiche d'un projet est simple en document comme en relationnel, mais lister les contributions d'un membre reste simple en relationnel et devient complexe en document, à cause des pseudos copiés dans chaque projet. On peut donc conclure : "Ma base principale est relationnelle, parce que La Fabrique lit les contributions aussi bien depuis les projets que depuis les membres." À cette taille, une base clé-valeur pour les sessions est inutile : une table dans la base relationnelle suffit.

## À retenir

1. On choisit une famille de bases à partir des questions posées aux données, en comparant ce qui devient facile et ce qui devient complexe.
2. Dupliquer des données pour simplifier la lecture complique l'écriture, parce que toutes les copies doivent rester cohérentes.
3. La base relationnelle reste le choix par défaut le plus sûr, et chaque base supplémentaire doit répondre à un besoin précis que la base principale traite mal.
