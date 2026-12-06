---
title: "Migrations et documentation des données"
order: 6
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Migrations et documentation des données

**Question du chapitre : comment faire évoluer le schéma d'une base déjà utilisée et documenter le sens de ses données ?**

Ajouter `description` au modèle d'un projet ne crée pas la colonne dans les bases déjà utilisées. Une migration décrit cette transformation, et son historique indique quelles bases l'ont reçue. La documentation explique ensuite ce que contient la colonne et les règles qui l'accompagnent.

## Le schéma évolue avec l'application

Une **migration** est un changement versionné et ordonné du schéma ou des données. Le projet conserve les scripts dans son dépôt, et l'outil de migration mémorise les changements appliqués à chaque base.

Le fichier de schéma décrit un état attendu. Les migrations décrivent le chemin pour l'atteindre. Une base peut être en retard sur les fichiers du dépôt si le déploiement n'a pas appliqué les dernières migrations.

Dans l'Atelier, on distingue plusieurs opérations.

| Opération | Exemple |
| --- | --- |
| Migration de schéma | Ajouter `projects.description` |
| Migration de données | Remplir cette colonne à partir d'informations existantes |
| Seed | Créer les membres et projets fictifs d'une base d'exercice |
| Fixture | Préparer les lignes nécessaires à un test donné |

Le [seed du cours](/ressources/sql-orm/seed.sql) prépare une base d'apprentissage. Il n'est pas destiné à remplir une base de production. Des données de référence nécessaires au fonctionnement, comme des codes de statut, demandent en revanche un mécanisme de déploiement suivi.

## Une première migration sur les projets

On veut ajouter une description facultative. Le schéma initial de l'Atelier ne possède pas cette colonne. L'exemple suivant s'exécute une fois sur une copie de la base de l'atelier.

```sql
BEGIN;
ALTER TABLE projects ADD COLUMN description TEXT;
COMMIT;
```

Dans les cinq projets existants, `description` vaut désormais `NULL`. SQLite accepte l'ajout parce que la colonne autorise l'absence de valeur. Une colonne obligatoire demanderait de traiter les lignes existantes.

Cette seconde opération constitue une modification des données.

```sql
BEGIN;
UPDATE projects
SET description = 'Cours et ressources de développement'
WHERE id = 1;
COMMIT;
```

Le contrôle suivant vérifie les deux résultats.

```sql
SELECT id, description
FROM projects
ORDER BY id;
```

Le projet 1 possède la description indiquée. Les projets 2 à 5 conservent `NULL`. Il faut examiner ces lignes existantes en plus du résultat d'un nouvel `INSERT`.

Les transactions montrées ici protègent ces opérations SQLite. Dans un outil qui encadre déjà chaque migration par une transaction, on utilise son mécanisme au lieu d'ajouter un `BEGIN` imbriqué. Les garanties du DDL dépendent du moteur et des opérations utilisées.

La [documentation SQLite sur `ALTER TABLE`](https://www.sqlite.org/lang_altertable.html) décrit les changements pris en charge et leurs restrictions. Une modification plus complexe peut demander de reconstruire une table, de recopier ses données puis de recréer ses index et ses contraintes.

## Générer et appliquer sont deux opérations

Un outil peut comparer deux versions d'un schéma déclaratif pour proposer une migration SQL. Générer ce fichier ne modifie pas nécessairement la base. Appliquer la migration exécute les opérations sur une base précise.

Avec Drizzle Kit, la [documentation des migrations](https://orm.drizzle.team/docs/migrations) distingue `generate` et `migrate`. Le projet peut aussi choisir d'écrire lui-même ses migrations SQL, puis d'aligner son mapping ORM sur la base.

Dans les deux cas, la revue du SQL reste nécessaire. L'outil ne peut pas déduire si un changement de nom signifie un renommage ou une suppression suivie d'un ajout. Cette différence détermine si les données existantes survivent.

Les commandes de synchronisation directe, souvent nommées `push` ou `sync`, rapprochent la base du schéma demandé. Leurs garanties et leurs confirmations varient selon l'outil. Pour un déploiement suivi, on préfère ici un script versionné, relu et répété sur des données existantes.

## L'historique appartient à chaque base

La table d'historique indique quelles migrations ont été appliquées. Certains outils enregistrent aussi une empreinte du fichier pour détecter sa modification. Un script déjà utilisé dans un environnement partagé reste inchangé, et une correction prend la forme d'une nouvelle migration.

Relancer `ALTER TABLE ... ADD COLUMN description` échoue si la colonne existe déjà. C'est l'historique qui évite de rejouer cette migration. Ajouter des conditions qui ignorent toutes les erreurs masquerait aussi une mauvaise structure de départ.

Une modification manuelle de la base peut créer une **dérive**, aussi appelée *drift*. Le schéma réel s'écarte alors de l'état décrit par les fichiers versionnés. Comparer les colonnes et les contraintes de la base migrée aide à repérer cet écart.

## Un retour arrière peut perdre des données

La fonction `up` d'une migration applique un changement. Quand l'outil utilise une fonction `down`, celle-ci décrit une transformation inverse. Tous les outils ne proposent pas la même mécanique de retour arrière.

Pour supprimer la colonne ajoutée, le SQL peut être le suivant. Cet exemple demande SQLite 3.35 ou une version ultérieure, et une colonne qui respecte les restrictions de `DROP COLUMN`.

```sql
BEGIN;
ALTER TABLE projects DROP COLUMN description;
COMMIT;
```

La structure retrouve son état précédent, mais la description du projet 1 disparaît. Rejouer ensuite l'ajout de colonne ne récupère pas ce texte. Un `down` qui fonctionne techniquement ne prouve donc pas que les informations sont préservées.

Un retour arrière du code déploie une ancienne application. Un `ROLLBACK` SQL annule une transaction encore ouverte. Une restauration recharge une sauvegarde. Ces opérations ont des effets différents, et le plan de déploiement doit préciser celle qui permet de traiter l'échec attendu.

Après une migration déjà utilisée par le nouveau code, une correction par une nouvelle migration est souvent plus adaptée. Une sauvegarde ne protège les données que si sa restauration a été vérifiée avec les besoins de l'application.

## Faire cohabiter deux versions

Pendant un déploiement progressif, plusieurs versions du code peuvent accéder à la même base. Renommer directement `projects.title` en `name` casserait les requêtes de l'ancienne version.

Le pattern *expand, migrate, contract* organise cette transition en plusieurs étapes. Danilo Sato le décrit dans [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html).

1. Ajouter `name` en conservant `title` permet aux deux structures de coexister.
2. Déployer une version qui maintient les deux colonnes cohérentes prépare la transition.
3. Recopier les titres existants vers `name` remplit les anciennes lignes.
4. Vérifier les données puis faire lire `name` aux nouveaux consommateurs termine leur migration.
5. Retirer `title` attend la disparition des anciens consommateurs et la fin de la période de retour arrière.

La cohérence des écritures pendant la transition demande un mécanisme explicite. Selon le projet, l'application ou un trigger maintient les deux valeurs. La recopie doit aussi gérer les écritures concurrentes et pouvoir reprendre après une interruption.

Une copie volumineuse peut se faire par lots, en conservant une progression et en ne remplaçant pas les nouvelles valeurs déjà saisies. Le choix dépend du volume, des verrous du moteur et de la durée de déploiement acceptable.

## Vérifier la base neuve et la base existante

Les deux scénarios révèlent des défauts différents. Une base neuve vérifie que la suite de migrations construit tout le schéma. Une base existante vérifie la conservation et la transformation des données.

Avant de livrer une migration, on la répète avec cette procédure.

1. Recréer une base vide en appliquant l'historique complet.
2. Préparer une base à la version précédente avec des données représentatives.
3. Appliquer la nouvelle migration sur cette seconde base.
4. Contrôler les lignes conservées, les valeurs transformées et les contraintes attendues.
5. Exécuter les lectures et écritures du code qui utilise le nouveau schéma.
6. Tester la procédure prévue en cas d'échec, avec sa limite de perte de données.

En production, le déploiement cible une base identifiée et lance les migrations dans une étape coordonnée. Les instances applicatives ne doivent pas se disputer une même transformation sans le mécanisme de verrouillage prévu par l'outil.

## Les modèles ne montrent pas tous la même chose

Le [chapitre sur Merise](/documentation/06-donnees-et-merise/) présente les étapes conceptuelle, logique et physique. Pour l'Atelier, elles répondent à des questions différentes.

Le MCD décrit les informations et les associations du domaine, sans imposer SQLite. Il peut énoncer qu'un membre porte plusieurs projets et qu'une contribution possède un rôle.

Le MLD relationnel traduit ces règles en tables et en clés. Il place `owner_id` dans `projects` et crée `contributions` pour le lien plusieurs-à-plusieurs porteur de données.

Le MPD précise les types, les contraintes et les index du moteur retenu. Il décide ici de `INTEGER`, de `ON DELETE RESTRICT` et de l'index sur `projects.owner_id`.

Un ERD est un diagramme entité-relation. Selon sa notation et son niveau de détail, il peut montrer un modèle conceptuel ou un schéma relationnel. L'ERD du [chapitre sur le modèle relationnel](/sql-orm/01-modele-relationnel/) représente nos tables et leurs clés.

Un diagramme de classes UML décrit des classes, leurs propriétés, leurs méthodes et leurs associations. Une collection `Project.tags` peut y remplacer le détail de la table `project_tags`. Les multiplicités et les cardinalités Merise se lisent selon leur notation respective.

Le schéma ORM décrit encore une autre correspondance, entre le code et la base. Un diagramme de classes, un MCD et un schéma ORM ne sont donc pas des copies interchangeables du même dessin.

## Documenter le sens et la protection des données

Le dictionnaire de données explique le sens des tables et des colonnes. Dans l'Atelier, écrire "identifiant du propriétaire" ne suffit pas à expliquer qui peut devenir propriétaire ou ce qui se passe lors d'une suppression.

| Donnée | Sens et règle |
| --- | --- |
| `projects.owner_id` | Membre responsable du projet. La valeur est obligatoire et référence un membre existant. |
| `projects.status` | État parmi `draft`, `active` et `archived`. La valeur initiale est `draft`. |
| `contributions.role` | Rôle d'un membre dans un projet précis. Le même membre peut avoir d'autres rôles ailleurs. |
| `members.invited_by` | Membre à l'origine de l'invitation. `NULL` signifie qu'aucun invitant n'est renseigné. |

On documente ensuite où chaque règle est appliquée. La base protège l'existence du propriétaire avec une clé étrangère. Une règle comme "seul le propriétaire peut archiver le projet" dépend aussi de l'utilisateur connecté et relève du code applicatif.

Le comportement de suppression mérite une explication. `RESTRICT` bloque la suppression d'un membre propriétaire d'un projet. `CASCADE` retire les contributions d'un membre supprimé. `SET NULL` efface sa référence comme invitant sans supprimer les membres invités.

Ces comportements existent même si un autre programme écrit directement dans SQLite, à condition que les clés étrangères soient activées sur sa connexion.

## Garder des liens vers les sources du projet

La référence de structure peut être produite depuis une base créée par les migrations. Le dictionnaire ajoute le sens des informations, et le code reste la source des règles applicatives. Les documents renvoient à ces fichiers plutôt que de recopier leur contenu.

Pour expliquer le choix d'une table de contributions explicite, une [ADR](/architecture-logicielle/06-adr/) conserve la décision et ses conséquences. Elle peut préciser que `role` appartient au couple membre-projet et que ce couple ne peut apparaître qu'une fois.

Une courte page sur la couche d'accès indique où ouvrir une transaction, comment observer les requêtes et comment charger les relations. Une procédure d'exploitation décrit enfin l'application des migrations et la marche à suivre en cas d'échec.

Lorsqu'une colonne ou une règle change, la même revue vérifie la migration, le mapping, les requêtes qui la lisent et la documentation qui en explique le sens. L'[atelier](/sql-orm/08-atelier/) propose d'effectuer cette enquête sur un projet existant.

## À retenir

1. Une migration est un changement versionné et ordonné du schéma ou des données, et l'historique de chaque base indique quelles migrations elle a déjà reçues.
2. Une migration inverse qui supprime une colonne efface aussi ses valeurs, donc un retour arrière du schéma ne remplace pas une sauvegarde vérifiée.
3. Le dictionnaire de données explique le sens de chaque colonne et indique si chaque règle est appliquée par la base ou par le code de l'application.
