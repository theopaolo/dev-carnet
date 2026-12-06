---
title: "Lexique SQL et ORM"
order: 9
annexe: true
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Lexique SQL et ORM

Les termes anglais permettent de retrouver les mêmes notions dans les documentations. Les définitions s'appliquent à tout le cours. Un nom de bibliothèque désigne un outil précis, dont les fonctions dépendent de sa version et de sa configuration.

## Données et modélisation

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Base de données | Ensemble organisé de données persistantes, comme les membres et les projets de l'Atelier. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| SGBD, système de gestion de base de données | Logiciel qui stocke les données, exécute les requêtes et applique les contraintes. SQLite et PostgreSQL en sont deux exemples. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| SQL | Langage de définition et de manipulation des données relationnelles. Les SGBD en proposent des dialectes différents. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Table | Ensemble de lignes de même structure. La table projects décrit les projets de l'Atelier. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Ligne, enregistrement | Ensemble des valeurs décrivant une occurrence dans une table, par exemple le projet 1. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Colonne, champ | Propriété définie dans la structure d'une table, comme le titre d'un projet. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Schéma | Structure des données, avec les tables, colonnes, types, contraintes et autres objets de base. Il se distingue des lignes stockées. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Clé primaire, primary key, PK | Colonne ou groupe de colonnes qui identifie chaque ligne d'une table de façon unique. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Clé composée, clé composite | Clé constituée de plusieurs colonnes. Dans contributions, member_id et project_id identifient ensemble une contribution. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Clé étrangère, foreign key, FK | Colonne ou groupe de colonnes soumis à une référence vers une clé primaire ou une clé déclarée unique. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Intégrité référentielle | Respect des références entre lignes. Un projet ne doit pas désigner un propriétaire inexistant. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Contrainte | Règle que la base applique aux données, comme une unicité ou une référence obligatoire. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| NULL | Marqueur d'absence ou de valeur inconnue dont le sens dépend de la colonne. Il diffère de zéro et d'une chaîne vide. | [Lectures](/sql-orm/02-lire-et-joindre/) |
| Cardinalité | Nombre minimal et maximal d'occurrences associées. Un membre possède ici de zéro à plusieurs projets. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Un-à-plusieurs, one-to-many, 1-n | Association dans laquelle une occurrence peut correspondre à plusieurs occurrences de l'autre côté, chacune liée à une seule première occurrence. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Plusieurs-à-plusieurs, many-to-many, n-n | Association dans laquelle plusieurs occurrences de chaque côté peuvent correspondre. Elle utilise une table de liaison dans notre schéma relationnel. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Table de liaison, table de jointure, table d'association | Table qui matérialise une association. Elle peut porter des propriétés, comme le rôle dans contributions. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Normalisation | Organisation des tables selon les dépendances entre propriétés pour réduire les répétitions et les anomalies de modification. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| Dénormalisation | Introduction volontaire de données redondantes pour un besoin de lecture, avec une stratégie pour les maintenir cohérentes. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| MCD | Modèle conceptuel des données. Il décrit les entités, associations et règles sans choisir les tables d'un SGBD. | [Modèles et documentation](/sql-orm/06-migrations-et-documentation/) |
| MLD | Modèle logique des données. Dans le cas relationnel, il traduit les règles en tables, clés et liens. | [Modèles et documentation](/sql-orm/06-migrations-et-documentation/) |
| MPD | Modèle physique des données. Il précise l'implémentation pour un moteur, notamment types, contraintes et index. | [Modèles et documentation](/sql-orm/06-migrations-et-documentation/) |
| ERD | Diagramme entité-relation. Celui du cours représente des tables et leurs clés. La notation seule ne précise pas le niveau de modélisation. | [Modèles et documentation](/sql-orm/06-migrations-et-documentation/) |

## Requêtes et garanties

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Requête | Instruction adressée au SGBD pour lire ou modifier des données, ou agir sur leur structure. | [Lectures](/sql-orm/02-lire-et-joindre/) |
| CRUD | Créer, lire, modifier et supprimer des données. SQL fournit notamment INSERT, SELECT, UPDATE et DELETE. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Jointure, join | Opération qui combine des lignes selon une condition. Une jointure produit une ligne par correspondance et peut donc multiplier les résultats. | [Lectures](/sql-orm/02-lire-et-joindre/) |
| Agrégat, agrégation | Calcul qui résume plusieurs lignes, comme COUNT ou SUM. GROUP BY définit des groupes à résumer. | [SQL avancé](/sql-orm/04-sql-avance/) |
| Sous-requête | Requête utilisée à l'intérieur d'une autre, par exemple pour tester l'existence d'une contribution. | [SQL avancé](/sql-orm/04-sql-avance/) |
| CTE | Expression de table commune, nommée avec WITH et réutilisable dans l'instruction qui la contient. | [SQL avancé](/sql-orm/04-sql-avance/) |
| Fonction de fenêtre | Calcul sur un ensemble de lignes défini par OVER, tout en conservant le détail des lignes du résultat. | [SQL avancé](/sql-orm/04-sql-avance/) |
| Vue, view | Requête SELECT enregistrée sous un nom et interrogée comme une table. Une vue ordinaire ne stocke pas le résultat. | [SQL avancé](/sql-orm/04-sql-avance/) |
| Requête paramétrée | Requête dont la structure SQL est séparée des valeurs transmises au pilote. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Instruction préparée, prepared statement | Instruction SQL préparée par le moteur pour être exécutée. Elle peut contenir des paramètres ou n'en contenir aucun. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Injection SQL | Modification de la structure d'une requête par une entrée externe insérée dans son texte SQL. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Validation | Vérification de la forme et du sens des entrées. Elle complète les paramètres et les contraintes sans les remplacer. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Transaction | Groupe d'opérations dont les écritures sont validées ensemble ou annulées. Les garanties de concurrence dépendent aussi du moteur et de l'isolation. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| ACID | Atomicité, cohérence, isolation et durabilité. Ces propriétés décrivent les garanties des transactions selon le moteur et sa configuration. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Rollback | Annulation d'une transaction encore ouverte. Cette opération diffère d'une migration inverse et d'une restauration de sauvegarde. | [Migrations](/sql-orm/06-migrations-et-documentation/) |
| Index | Structure supplémentaire qui aide certains accès aux lignes et ajoute un coût de stockage et d'écriture. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Plan d'exécution | Stratégie choisie par le moteur pour réaliser une requête, avec ses parcours et recherches. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| N+1 | Lecture de N objets suivie d'une requête supplémentaire par objet pour charger une relation. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Préchargement, eager loading | Chargement anticipé de données liées, souvent groupé pour éviter une requête par objet. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Lazy loading, chargement différé | Chargement d'une relation au moment où le code l'utilise. Cette fonction dépend de l'outil et peut déclencher un N+1. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Pagination par curseur, keyset pagination | Découpage des résultats en reprenant après les valeurs du dernier élément selon un ordre déterministe. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Mise à jour perdue, lost update | Écriture qui remplace une modification concurrente à partir d'une ancienne lecture, sans signaler le conflit. | [Concurrence](/sql-orm/07-performance-et-concurrence/) |
| Verrouillage optimiste, optimistic locking | Contrôle d'une version à l'écriture pour détecter une modification intervenue depuis la lecture. | [Concurrence](/sql-orm/07-performance-et-concurrence/) |

## Accès aux données et évolution

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Pilote, driver | Bibliothèque qui fournit au programme une API pour communiquer avec le SGBD. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Query builder, constructeur de requêtes | Bibliothèque qui construit des instructions SQL à partir d'appels de code. La sécurité des fragments bruts reste à vérifier. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| ORM | Outil de mapping objet-relationnel. Il fait correspondre les données du code et celles d'une base relationnelle et fournit des opérations de persistance. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Mapping | Correspondance entre deux représentations, par exemple created_at en SQL et createdAt dans un objet JavaScript. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Hydratation | Construction d'objets du programme à partir de lignes lues en base, avec les conversions nécessaires. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Déshydratation | Conversion de données d'un objet vers la représentation utilisée pour les écrire en base. | [Atelier](/sql-orm/08-atelier/) |
| Impedance mismatch, décalage objet-relationnel | Différences entre les façons d'organiser les données en objets et en relations, notamment collections, identité et héritage. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Active Record | Pattern dans lequel un objet associe les données d'une ligne, leur persistance et éventuellement des règles du domaine. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Data Mapper | Pattern qui confie les échanges avec la base à un objet distinct des objets du domaine. Ces derniers peuvent porter des comportements. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Identity Map | Mécanisme qui réutilise une instance d'objet pour une même identité dans un contexte de travail. Certains ORM le proposent. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Unit of Work | Mécanisme qui suit des modifications d'objets et organise leur écriture dans un contexte de travail. Sa présence dépend de l'ORM. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| DTO | Objet de transfert qui porte les données nécessaires à un échange. Sa forme peut différer de celle d'une table ou d'un objet du domaine. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
| Migration | Changement versionné du schéma ou des données, appliqué dans un historique contrôlé. | [Migrations](/sql-orm/06-migrations-et-documentation/) |
| Seed, jeu d'initialisation | Données ajoutées pour un contexte précis, comme les données fictives de cet atelier. Un seed ne remplace pas un historique de migrations. | [Migrations](/sql-orm/06-migrations-et-documentation/) |
| Backfill | Remplissage de données existantes après l'ajout d'une nouvelle représentation, souvent par lots. | [Migrations](/sql-orm/06-migrations-et-documentation/) |
| Dérive de schéma, schema drift | Écart entre le schéma réellement présent et celui attendu par l'historique ou le code du projet. | [Migrations](/sql-orm/06-migrations-et-documentation/) |
| Dictionnaire de données | Description du sens des colonnes, des valeurs autorisées, des unités et des règles applicables. | [Documentation](/sql-orm/06-migrations-et-documentation/) |

## Types, outils et dialectes

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Dialecte | Variante de SQL comprise par un SGBD, avec ses fonctions, ses types et ses extensions. | [Aide-mémoire](/sql-orm/10-aide-memoire/) |
| DDL | Famille d'instructions qui définit ou modifie la structure, notamment CREATE, ALTER et DROP. Ces opérations peuvent aussi supprimer des données. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| DML | Famille d'instructions qui manipule les données, notamment INSERT, UPDATE et DELETE. Selon le classement, SELECT y appartient aussi. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| DQL | Nom donné à la partie lecture, principalement SELECT, dans certains classements des instructions SQL. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| DCL | Famille d'instructions de contrôle des droits, comme GRANT et REVOKE dans les moteurs qui les proposent. SQLite n'a pas de comptes SQL. | [Modèle relationnel](/sql-orm/01-modele-relationnel/) |
| TCL | Famille d'instructions de contrôle des transactions, comme BEGIN, COMMIT et ROLLBACK. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Paramètre nommé | Valeur associée à un nom dans la requête, par exemple :owner, plutôt qu'à une position parmi plusieurs arguments. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Point de sauvegarde, savepoint | Repère dans une transaction auquel on peut revenir pour annuler une partie du travail sans terminer toute la transaction. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Upsert | Insertion qui prévoit une mise à jour en cas de conflit sur une contrainte ciblée. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Affinité de type | Règles par lesquelles une colonne SQLite ordinaire tente de convertir une valeur avant de la conserver. Elles n'imposent pas toutes les garanties d'une table STRICT. | [Types et validation](/sql-orm/03-types-et-validation/) |
| STRICT, table stricte | Mode de table SQLite qui exige des types de stockage compatibles, en autorisant certaines conversions sans perte. | [Types et validation](/sql-orm/03-types-et-validation/) |
| Coercition, conversion de type | Transformation d'une valeur vers une autre représentation, comme le texte "1500" vers le nombre 1500. Elle ne valide pas à elle seule le sens de la valeur. | [Types et validation](/sql-orm/03-types-et-validation/) |
| JSON | Format textuel de données qui peut représenter notamment des objets et des tableaux. Une colonne JSON ne remplace pas automatiquement une table liée. | [Types et validation](/sql-orm/03-types-et-validation/) |
| json_each | Fonction SQLite qui expose en lignes les éléments d'un tableau ou d'un objet JSON. | [Paramètres et listes](/sql-orm/03-ecrire-et-proteger/) |
| PRAGMA | Commande SQLite utilisée pour examiner ou régler des fonctions du moteur, comme le contrôle des clés étrangères. | [Écritures](/sql-orm/03-ecrire-et-proteger/) |
| Collation | Règle de comparaison et de tri des textes, qui peut notamment modifier la prise en compte de la casse. | [SQL avancé](/sql-orm/04-sql-avance/) |
| Index sur expression | Index construit sur le résultat d'un calcul, comme lower(email), pour les requêtes qui utilisent cette expression. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Index couvrant, covering index | Index qui contient toutes les valeurs nécessaires à une lecture et peut ainsi éviter de relire les lignes de la table. | [Performances](/sql-orm/07-performance-et-concurrence/) |
| Héritage | Relation entre classes dans laquelle une classe reprend les propriétés et méthodes d'une autre. Son stockage dans des tables demande un choix de mapping. | [ORM](/sql-orm/05-sql-query-builder-orm/) |
| Table unique, single table inheritance | Stratégie qui stocke plusieurs sous-types dans une seule table avec une colonne discriminante et des colonnes spécifiques. | [ORM](/sql-orm/05-sql-query-builder-orm/) |
| Tables reliées, joined table inheritance | Stratégie qui sépare les propriétés communes et les propriétés des sous-types dans des tables reliées par leurs clés. | [ORM](/sql-orm/05-sql-query-builder-orm/) |
| Analyse statique | Examen du code ou du SQL sans exécuter l'opération applicative, afin de signaler des incohérences avec les types ou un schéma connu. | [SQL typé](/sql-orm/05-typer-sans-orm/) |
| Générateur de requêtes typées | Outil qui analyse un schéma et du SQL pour produire des fonctions et des types utilisables dans le programme. | [SQL typé](/sql-orm/05-typer-sans-orm/) |
| DAO, Data Access Object | Composant qui rassemble l'accès à certaines données et propose des opérations au reste de l'application. Son organisation dépend du projet. | [Outils d'accès](/sql-orm/05-sql-query-builder-orm/) |
