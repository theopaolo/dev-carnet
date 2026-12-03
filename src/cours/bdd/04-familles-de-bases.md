---
title: "Les familles de bases"
order: 4
publishedAt: "2026-12-03"
updatedAt: "2026-12-03"
---

# Les familles de bases

**Question du chapitre : quelle famille de bases répond facilement aux questions de ton projet, et laquelle y répond mal ?**

On entend souvent qu'une base est "rapide", "moderne" ou "faite pour le big data". Ces mots ne permettent pas de choisir. Chaque famille organise les données d'une certaine façon, et cette organisation rend certaines questions faciles et d'autres pénibles. Ce chapitre présente les principales familles avec la même grille, puis te fait appliquer cette grille à ton propre cas.

| Section | Niveau | Durée indicative |
| --- | --- | --- |
| Partir des questions posées aux données | fondamental | 10 min |
| Relationnel, document, clé-valeur | fondamental | 40 min |
| Graphe | approfondissement | 15 min |
| Analytique en colonnes, séries temporelles, recherche | approfondissement | 30 min |
| Vectoriel | avancé | 15 min |
| Les frontières se brouillent | fondamental | 15 min |
| Mini-cas | fondamental | 25 min |

La version fondamentale dure environ 1 h 30. Le calcul est le suivant : 10 minutes, plus 40 minutes, plus 15 minutes, plus 25 minutes, font 90 minutes. Pour les sections d'approfondissement, un tour rapide de 5 minutes par famille suffit à les reconnaître.

## Partir des questions posées aux données

Avant de comparer des produits, écris les questions que ton application posera à ses données. Pour l'Atelier, en voici quatre :

1. Afficher la fiche complète d'un projet, avec ses contributeurs et ses étiquettes.
2. Lister les projets auxquels un membre contribue, avec son rôle.
3. Retrouver la session d'une personne connectée à partir d'un jeton.
4. Trouver les membres qui ont travaillé avec quelqu'un qui a travaillé avec moi.

Une même base ne répond pas à ces quatre questions avec la même facilité. Pour chaque famille, on regardera donc la même chose : comment les données sont rangées, une question facile, une question pénible, quelques moteurs connus et le moment où cette famille est un bon choix.

Une question "pénible" n'est pas impossible. Elle demande plus de code, plus de données dupliquées ou plus de calcul. C'est ce coût que tu devras comparer dans ton ADR.

## Relationnel

Les données sont rangées en **tables** reliées par des **clés**. Chaque fait est écrit une seule fois. Le projet "Typographie variable" connaît son propriétaire par `owner_id`, et la table `contributions` relie les membres aux projets. Le cours [SQL et ORM](/sql-orm/01-modele-relationnel/) détaille ce modèle.

**Question facile.** Les questions 1 et 2 sont toutes les deux simples. Une jointure part du projet ou part du membre, et le résultat est le même dans les deux sens. Le relationnel ne favorise aucun point de départ, et c'est sa grande force quand on ne connaît pas encore toutes les questions futures.

**Question pénible.** La question 4 demande une requête récursive, plus difficile à écrire et à lire. Le relationnel peine aussi quand chaque ligne a une forme différente, par exemple des fiches produit dont les caractéristiques changent d'une catégorie à l'autre.

**Moteurs.** SQLite, PostgreSQL, MySQL et MariaDB.

**Quand la choisir.** C'est le choix par défaut raisonnable pour la plupart des applications web. Il faut une raison précise pour s'en écarter.

## Document

Les données sont rangées en **documents**, souvent au format JSON. Un document regroupe ce qu'on lit ensemble. La fiche du projet "Typographie variable" peut contenir directement ses contributeurs et ses étiquettes :

```json
{
  "_id": 2,
  "title": "Typographie variable",
  "status": "active",
  "owner": { "id": 2, "handle": "ada" },
  "contributors": [
    { "id": 2, "handle": "ada", "role": "auteur" },
    { "id": 1, "handle": "theo", "role": "dev" },
    { "id": 4, "handle": "chloe", "role": "design" }
  ],
  "tags": ["typographie", "web"]
}
```

**Question facile.** La question 1 se résout en une seule lecture. Le document a exactement la forme de la page à afficher, sans jointure.

**Question pénible.** La question 2 part du membre, alors que le document part du projet. Avec un index sur `contributors.handle`, la recherche reste rapide. Le vrai coût apparaît à l'écriture. Le pseudo `theo` est maintenant copié dans chaque projet auquel il contribue. S'il change de pseudo, il faut modifier tous ces documents. Si le programme en oublie un, les données se contredisent. Le modèle document échange une lecture simple contre des écritures plus délicates.

**Moteurs.** MongoDB et Firestore. PostgreSQL stocke aussi des documents dans des colonnes de type `jsonb`, qu'on peut indexer.

**Quand la choisir.** Quand on lit presque toujours une même unité complète, quand la forme des données varie beaucoup, ou quand un service comme Firestore apporte en plus la synchronisation avec les clients. Le chapitre 7 revient sur ce dernier point.

## Clé-valeur

Les données sont rangées comme dans un dictionnaire : une **clé** donne accès à une **valeur**. La base ne regarde pas l'intérieur de la valeur. Voici trois commandes Redis :

```text
SET session:8f3a2c "{\"member_id\": 2}" EX 3600
GET session:8f3a2c
INCR views:project:2
```

La première ligne enregistre une session qui expire après 3 600 secondes, soit une heure. La deuxième la relit. La troisième ajoute 1 au compteur de vues du projet 2.

**Question facile.** La question 3 est le cas idéal. On connaît la clé, et la lecture est quasi immédiate.

**Question pénible.** "Quelles sessions appartiennent à Ada ?" Pour répondre, il faudrait parcourir toutes les clés, ou bien maintenir soi-même une deuxième clé qui liste les sessions d'Ada. Dès qu'on cherche par le contenu de la valeur, le modèle clé-valeur ne t'aide plus.

**Moteurs.** Redis et Valkey. En 2024, Redis a quitté sa licence libre, et la Linux Foundation a lancé Valkey à partir de la dernière version libre. En 2025, Redis 8 a de nouveau proposé une licence libre, l'AGPL. Ce genre d'évènement fait partie des critères d'un choix de stack.

**Quand la choisir.** Pour un cache, des sessions, des compteurs ou une file d'attente simple, en complément d'une autre base. Redis garde ses données en mémoire. Selon sa configuration, un redémarrage peut faire perdre les dernières écritures. Il sert rarement de base principale.

## Graphe

*Approfondissement*

Les données sont rangées en **nœuds** reliés par des **relations** qui ont un nom. Les membres et les projets sont des nœuds, et `CONTRIBUE_A` est une relation entre eux. Dans le langage Cypher, la question "qui a contribué aux mêmes projets qu'Ada ?" s'écrit comme un dessin :

```text
MATCH (ada:Membre {handle: "ada"})-[:CONTRIBUE_A]->(:Projet)<-[:CONTRIBUE_A]-(autre:Membre)
RETURN DISTINCT autre.handle
```

Avec les données de l'Atelier, le résultat est `theo` et `chloe`.

**Question facile.** La question 4 se résout en changeant une seule partie du motif. On écrit `-[:CONTRIBUE_A*1..6]-` pour suivre jusqu'à six relations, quel que soit le nombre d'étapes intermédiaires.

**Question pénible.** Les calculs sur l'ensemble des données, comme "le nombre moyen de contributeurs par projet et par mois", ne profitent pas du modèle en graphe. Une base relationnelle ou analytique les traite plus simplement.

**Moteurs.** Neo4j et Memgraph. Le relationnel sait aussi parcourir un graphe avec une [requête récursive](/sql-orm/04-sql-avance/#approfondir-avec-une-cte-recursive). Pour deux ou trois niveaux de relations, c'est souvent suffisant.

**Quand la choisir.** Quand les relations elles-mêmes sont le sujet de l'application : réseau social, détection de fraude, recommandations ou cartographie de dépendances.

## Analytique en colonnes

*Approfondissement*

Une application fait deux sortes de travail. Le **traitement transactionnel** lit et modifie peu de lignes à la fois, très souvent : afficher un projet, ajouter une contribution. Le **traitement analytique** lit des millions de lignes pour en tirer un résumé : le nombre de contributions par mois depuis trois ans.

Une base relationnelle classique range les données **ligne par ligne**. Pour faire la moyenne d'une seule colonne, elle lit quand même toutes les colonnes de chaque ligne. Une base analytique range les données **colonne par colonne**. Elle ne lit que les colonnes utiles, et des valeurs semblables placées côte à côte se compressent très bien.

**Question facile.** Les agrégats sur de gros volumes : sommes, moyennes et comptages par période.

**Question pénible.** Modifier une seule ligne ou lire un seul enregistrement complet. Ces bases sont conçues pour ajouter des données par lots et les lire en masse.

**Moteurs.** DuckDB fonctionne comme SQLite, à l'intérieur du programme. ClickHouse fonctionne comme un serveur. Les deux parlent SQL.

**Quand la choisir.** Pour des tableaux de bord, des statistiques ou des journaux d'évènements, souvent alimentés à partir de la base principale.

Attention à un piège de vocabulaire : Cassandra est souvent rangée parmi les bases "orientées colonnes", mais elle n'appartient pas à cette famille. Elle range des lignes regroupées par clé et sert surtout à écrire beaucoup de données sur de nombreuses machines.

## Séries temporelles

*Approfondissement*

L'Atelier ne produit pas ce genre de données. Prenons un autre exemple : des capteurs de température qui envoient une mesure toutes les dix secondes. Chaque donnée est un instant, une source et une valeur. Les données arrivent dans l'ordre du temps, et on ne les modifie presque jamais.

**Question facile.** "La température moyenne par heure dans la salle B, sur la dernière semaine." Ces bases savent aussi supprimer automatiquement les données trop anciennes, ou les remplacer par des moyennes.

**Question pénible.** Tout ce qui n'est pas organisé autour du temps, comme les relations entre les capteurs, leurs propriétaires et leurs salles.

**Moteurs.** TimescaleDB est une extension de PostgreSQL. InfluxDB est un moteur séparé.

**Quand la choisir.** Pour l'internet des objets, la supervision de serveurs ou des données financières, dès que le volume rend une table ordinaire trop lente.

## Recherche plein texte

*Approfondissement*

Chercher `WHERE title LIKE '%typo%'` oblige la base à lire chaque titre en entier. Un moteur de recherche construit un **index inversé** : pour chaque mot, la liste des documents qui le contiennent. Il sait aussi classer les résultats par pertinence, tolérer les fautes de frappe et ignorer les accents.

**Question facile.** Une personne tape `typographi` dans la barre de recherche et trouve "Typographie variable" en premier.

**Question pénible.** Garder l'index à jour. Le moteur de recherche est souvent une deuxième base, alimentée à partir de la première. Entre une modification et sa prise en compte dans l'index, la recherche peut renvoyer un résultat ancien.

**Moteurs.** Meilisearch et OpenSearch sont des serveurs séparés. SQLite propose l'extension FTS5, et PostgreSQL a sa propre recherche plein texte.

**Quand la choisir.** Quand la recherche est au centre de l'expérience. Pour une recherche simple dans un petit site, la fonction de la base principale suffit souvent.

## Vectoriel

*Avancé*

Un modèle d'intelligence artificielle peut transformer un texte ou une image en une liste de nombres, appelée **vecteur** ou *embedding*. Deux contenus proches par le sens donnent des vecteurs proches. Une base vectorielle retrouve les vecteurs les plus proches d'un vecteur donné.

**Question facile.** "Les projets qui parlent d'un sujet semblable à celui-ci", même s'ils n'emploient aucun mot en commun. C'est la base des assistants qui vont chercher des documents avant de répondre, présentés dans le cours [Agentic coding](/agentic-coding/).

**Question pénible.** Les réponses exactes. Pour rester rapides, ces bases utilisent des index approchés : elles trouvent des voisins proches, sans garantir qu'il s'agit des plus proches. Le résultat dépend aussi du modèle qui a produit les vecteurs. Changer de modèle oblige à tout recalculer.

**Moteurs.** Les extensions pgvector pour PostgreSQL et sqlite-vec pour SQLite. Il existe aussi des moteurs spécialisés comme Qdrant.

**Quand la choisir.** Quand l'application cherche par ressemblance. Dans la plupart des projets, une extension de la base principale suffit.

## Les frontières se brouillent

Le mot "NoSQL" date des années 2010. Il désignait les bases qui n'étaient pas relationnelles. Il est devenu peu utile. Les bases document acceptent maintenant des transactions sur plusieurs documents. Les bases relationnelles stockent du JSON, du texte indexé, des séries temporelles et des vecteurs grâce à leurs extensions.

PostgreSQL couvre ainsi une grande partie des familles de ce chapitre. SQLite en couvre plusieurs avec ses extensions, à l'intérieur même du programme.

Cela compte pour une raison simple : **chaque base supplémentaire est un système de plus**. Il faut l'installer, la sauvegarder, la sécuriser, la surveiller et la garder cohérente avec les autres. Utiliser plusieurs bases spécialisées dans un même projet peut être le bon choix. Ce choix doit alors être justifié par une question précise que la base principale traite mal. C'est l'argument central de l'ADR du chapitre 9.

## Mini-cas

Pour ton cas, remplis ce tableau. Écris trois questions que ton application posera souvent à ses données. Pour chacune, note la famille qui y répond facilement et celle qui y répondrait mal, avec une phrase d'explication.

| Question posée aux données | Famille qui répond facilement | Famille qui répond mal, et pourquoi |
| --- | --- | --- |
| | | |
| | | |
| | | |

Termine par une phrase : "Ma base principale est … parce que …". Puis, si tu ajoutes une deuxième base, écris la question précise qui la justifie.

Voici un exemple pour l'Atelier. La question "afficher la fiche d'un projet" est facile en document et facile en relationnel. La question "lister les contributions d'un membre" est facile en relationnel et pénible en document, à cause des pseudos copiés dans chaque projet. Conclusion : "Ma base principale est relationnelle, parce que l'Atelier lit les contributions depuis les projets et depuis les membres." Une base clé-valeur pour les sessions n'est pas nécessaire à cette taille, car la table des sessions d'une base relationnelle suffit.

## À retenir

1. On choisit une famille de bases d'après les questions qu'on posera aux données, en regardant ce qui devient facile et ce qui devient pénible.
2. Copier des données pour simplifier la lecture rend l'écriture plus délicate, parce que toutes les copies doivent rester cohérentes.
3. La base relationnelle est un choix par défaut raisonnable, et chaque base supplémentaire doit être justifiée par une question précise qu'elle traite mieux.
