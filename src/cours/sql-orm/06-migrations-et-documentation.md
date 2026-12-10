---
title: "Migrations et documentation des données"
order: 6
publishedAt: "2026-10-30"
updatedAt: "2026-12-10"
---

# Migrations et documentation des données

Ajouter un champ `description` dans le code de ton application ne crée pas la colonne pour autant dans les bases déjà en service. C'est le rôle d'une migration, qui décrit cette transformation étape par étape et garde en mémoire quelles bases l'ont déjà reçue. La documentation prend ensuite le relais pour expliquer ce que contient la colonne et quelles règles s'y appliquent.

## Le schéma évolue avec l'application

Une **migration** est une modification versionnée et ordonnée du schéma ou des données. Les scripts vivent dans le dépôt Git du projet, tandis que l'outil de migration enregistre dans chaque base la liste des changements déjà appliqués.

Alors que le fichier de schéma décrit l'état cible, les migrations tracent le chemin pour y parvenir. Si un déploiement oublie de jouer les derniers scripts, une base peut donc se retrouver en retard par rapport aux fichiers du dépôt.

Dans l'Atelier, on distingue quatre types d'opérations autour du schéma et des données :

| Opération | Exemple |
| --- | --- |
| Migration de schéma | Ajouter `projects.description` |
| Migration de données | Remplir cette colonne à partir d'informations existantes |
| Seed | Créer les membres et projets fictifs d'une base d'exercice |
| Fixture | Préparer les lignes nécessaires à un test donné |

Le [seed du cours](/ressources/sql-orm/seed.sql) sert uniquement à peupler une base d'apprentissage, pas une base de production. En revanche, les données de référence nécessaires au fonctionnement de l'application (comme une liste de codes de statut) doivent passer par un déploiement suivi, au même titre que les migrations.

## Une première migration sur les projets

Imaginons qu'on veuille ajouter une description facultative aux projets de l'Atelier, dont le schéma initial ne contient pas cette colonne. Tu peux exécuter cette première étape une seule fois sur une copie de ta base :

```sql
BEGIN;
ALTER TABLE projects ADD COLUMN description TEXT;
COMMIT;
```

Pour les cinq projets déjà présents, `description` vaut maintenant `NULL`. SQLite accepte l'ajout sans broncher parce que la colonne autorise l'absence de valeur, alors qu'une colonne obligatoire t'imposerait de définir une valeur par défaut ou de remplir d'abord les lignes existantes.

La requête suivante effectue cette fois une migration de données en renseignant la description du premier projet :

```sql
BEGIN;
UPDATE projects
SET description = 'Cours et ressources de développement'
WHERE id = 1;
COMMIT;
```

Un simple `SELECT` permet de vérifier les deux étapes :

```sql
SELECT id, description
FROM projects
ORDER BY id;
```

Le projet 1 affiche bien sa description, tandis que les projets 2 à 5 gardent `NULL`. Quand tu testes une migration, vérifie toujours l'état des anciennes lignes en plus de tester un nouvel `INSERT`.

Les blocs `BEGIN` et `COMMIT` utilisés ici protègent ces changements dans SQLite. Si ton outil de migration ouvre déjà une transaction autour de chaque script, laisse-le faire au lieu d'imbriquer un `BEGIN` supplémentaire. Sache aussi que les garanties transactionnelles des commandes de structure (le DDL) varient selon le moteur et l'opération.

Pour connaître exactement ce que SQLite accepte de modifier en place, consulte la [documentation SQLite sur `ALTER TABLE`](https://www.sqlite.org/lang_altertable.html). Au-delà des opérations prises en charge, il faut parfois créer une nouvelle table, y recopier les données, puis rétablir les index et les contraintes.

## Générer et appliquer sont deux opérations

Beaucoup d'outils savent comparer deux versions d'un schéma déclaratif pour générer automatiquement un fichier de migration SQL. Attention à ne pas confondre les deux temps : générer le script ne touche pas à la base, alors que l'appliquer exécute réellement les commandes sur une base précise.

Avec Drizzle Kit, la [documentation des migrations](https://orm.drizzle.team/docs/migrations) sépare ainsi `generate` et `migrate`. Tu peux tout aussi bien écrire tes migrations SQL à la main, puis mettre à jour ton mapping ORM pour qu'il reflète la base.

Dans les deux cas, relis toujours le SQL avant de l'exécuter. Un générateur ne peut pas deviner si un changement de nom correspond à un simple renommage ou à une suppression suivie d'une création, alors que cette nuance décide si tes données existantes survivent ou disparaissent.

Certains outils proposent aussi une synchronisation directe (souvent nommée `push` ou `sync`) qui aligne la base sur le schéma courant. Comme leurs protections varient d'un outil à l'autre, on préfère pour un vrai déploiement un script versionné, relu et testé sur des données existantes.

## L'historique appartient à chaque base

Chaque base conserve sa propre table d'historique qui recense les migrations déjà jouées, parfois accompagnées d'une empreinte de fichier pour détecter toute retouche. Dès qu'un script a tourné sur un environnement partagé, n'y touche plus : si quelque chose doit être corrigé, écris une nouvelle migration.

Si tu relances `ALTER TABLE ... ADD COLUMN description` sur une base qui a déjà la colonne, SQLite renvoie une erreur. C'est précisément la table d'historique qui évite de rejouer deux fois le même script, ce qui vaut bien mieux que d'ajouter des clauses pour avaler les erreurs au risque de masquer une base mal construite.

Modifier une base à la main en dehors des migrations crée une **dérive** (ou *drift*) : le schéma réel ne correspond plus aux fichiers du dépôt. Comparer régulièrement les colonnes et les contraintes de la base migrée avec celles attendues permet de repérer cet écart rapidement.

## Un retour arrière peut perdre des données

La partie `up` d'une migration applique un changement, et certains outils proposent une partie `down` chargée de l'annuler. Tous n'offrent cependant pas la même mécanique de retour arrière.

Pour retirer la colonne `description` de `projects`, tu peux exécuter le script suivant (à condition d'utiliser SQLite 3.35 ou plus récent et de respecter les limites de `DROP COLUMN`) :

```sql
BEGIN;
ALTER TABLE projects DROP COLUMN description;
COMMIT;
```

La table retrouve bien son ancienne structure, mais la description du projet 1 est perdue pour de bon : même si tu rejoues l'ajout de la colonne ensuite, ce texte ne reviendra pas. Un script `down` qui s'exécute sans erreur ne garantit donc pas que les données sont intactes.

Prends aussi soin de distinguer trois opérations très différentes dans ton plan de déploiement : revenir en arrière sur le code redéploie une ancienne version de l'application, un `ROLLBACK` SQL annule une transaction encore en cours, et une restauration recharge une sauvegarde complète.

En pratique, une fois qu'une migration a servi au nouveau code, il est souvent plus sûr d'avancer avec une nouvelle migration corrective plutôt que de tenter un `down` destructeur. Quant aux sauvegardes, elles ne te protègent vraiment que si tu as déjà testé leur restauration sur un vrai jeu de données.

## Faire cohabiter deux versions

Lors d'un déploiement progressif, l'ancienne et la nouvelle version de ton application tournent parfois en même temps sur la même base. Si tu renommes brutalement `projects.title` en `name`, toutes les requêtes de l'ancienne version cassent aussitôt.

Pour éviter cette coupure, le pattern *expand, migrate, contract* (décrit par Danilo Sato dans [Parallel Change](https://martinfowler.com/bliki/ParallelChange.html)) découpe la transition en cinq temps :

1. Ajoute la colonne `name` tout en gardant `title`, afin que les deux structures coexistent.
2. Déploie une version du code qui maintient les deux colonnes synchronisées à chaque écriture.
3. Recopie les anciens titres vers `name` pour remplir les lignes existantes.
4. Vérifie que les données correspondent, puis bascule les lectures sur `name`.
5. Supprime `title` uniquement quand l'ancienne version ne tourne plus et que tu n'as plus besoin de revenir en arrière.

Pendant la phase de transition, il faut maintenir les deux colonnes d'accord de façon explicite, soit dans le code applicatif, soit avec un trigger. La recopie des anciennes lignes doit en plus tolérer les écritures concurrentes et pouvoir reprendre si elle s'interrompt en chemin.

Si la table est volumineuse, procède par lots en suivant ta progression et sans écraser les nouvelles valeurs déjà saisies. La bonne stratégie dépend du volume de lignes, des verrous du moteur et de la durée de déploiement que tu peux accepter.

## Vérifier la base neuve et la base existante

Tester sur une base neuve et tester sur une base existante ne repèrent pas les mêmes bugs : la première vérifie que toute la chaîne de migrations construit un schéma complet, tandis que la seconde prouve que les données en place survivent à la transformation.

Avant de livrer une migration, déroule ces six étapes :

1. Crée d'abord une base vide et applique l'historique complet des migrations depuis le début.
2. Prépare une seconde base à la version précédente, remplie avec des données réalistes.
3. Applique ensuite la nouvelle migration sur cette seconde base.
4. Contrôle les lignes conservées, les valeurs transformées et les contraintes attendues.
5. Lance les lectures et les écritures du code qui s'appuie sur le nouveau schéma.
6. Teste enfin la procédure prévue en cas d'échec, en vérifiant quelles données seraient éventuellement perdues.

En production, le déploiement doit cibler une base clairement identifiée et exécuter les migrations dans une étape dédiée. Évite de laisser plusieurs instances de ton application lancer la même migration en parallèle sans le verrouillage prévu par l'outil.

## Les modèles ne montrent pas tous la même chose

Le [chapitre sur Merise](/documentation/06-donnees-et-merise/) distingue trois niveaux de modélisation (conceptuel, logique et physique) qui répondent chacun à une question différente pour l'Atelier.

Le **MCD** (modèle conceptuel de données) décrit les informations et les règles du métier sans parler de SQLite : il indique par exemple qu'un membre porte plusieurs projets et qu'une contribution a un rôle.

Le **MLD** (modèle logique de données) traduit ces règles en tables et en clés : il place `owner_id` dans `projects` et introduit la table `contributions` pour matérialiser le lien plusieurs-à-plusieurs qui porte des attributs.

Le **MPD** (modèle physique de données) descend au niveau du moteur choisi en fixant les types, les contraintes et les index, comme `INTEGER`, `ON DELETE RESTRICT` et l'index sur `projects.owner_id`.

À côté de Merise, tu croiseras aussi d'autres représentations. Un **ERD** (diagramme entité-relation) peut montrer aussi bien un modèle conceptuel qu'un schéma relationnel selon sa notation : celui du [premier chapitre](/sql-orm/01-modele-relationnel/) représente nos tables et leurs clés. Un diagramme de classes **UML** décrit quant à lui des classes, leurs attributs, leurs méthodes et leurs associations (une collection `Project.tags` peut y masquer la table `project_tags`), avec des multiplicités qui ne se lisent pas dans le même sens que les cardinalités Merise.

Enfin, un schéma ORM décrit encore autre chose, à savoir la correspondance entre le code et la base. Un diagramme de classes, un MCD et un schéma ORM ne sont donc pas trois copies interchangeables du même dessin.

## Documenter le sens et la protection des données

Un dictionnaire de données sert à expliquer le sens métier des tables et des colonnes. Dans l'Atelier, se contenter d'écrire "identifiant du propriétaire" ne dit ni qui peut devenir propriétaire, ni ce qui se passe si ce membre supprime son compte.

| Donnée | Sens et règle |
| --- | --- |
| `projects.owner_id` | Membre responsable du projet. La valeur est obligatoire et référence un membre existant. |
| `projects.status` | État parmi `draft`, `active` et `archived`. La valeur initiale est `draft`. |
| `contributions.role` | Rôle d'un membre dans un projet précis. Le même membre peut avoir d'autres rôles ailleurs. |
| `members.invited_by` | Membre à l'origine de l'invitation. `NULL` signifie qu'aucun invitant n'est renseigné. |

Précise aussi où chaque règle est appliquée. La base garantit qu'un propriétaire existe grâce à la clé étrangère, alors qu'une règle comme "seul le propriétaire peut archiver le projet" dépend de l'utilisateur connecté et relève donc du code applicatif.

Prends le temps d'expliquer clairement ce qui arrive lors d'une suppression : `RESTRICT` empêche de supprimer un membre qui possède encore un projet, `CASCADE` efface ses contributions, et `SET NULL` vide sa référence d'invitant sans supprimer les membres qu'il a invités.

Ces règles restent actives même si un autre programme écrit directement dans SQLite, à condition bien sûr que les clés étrangères soient activées sur sa connexion.

## Garder des liens vers les sources du projet

Plutôt que de recopier le schéma à la main dans un wiki qui va vite se périmer, génère la référence technique depuis une base à jour des migrations, complète-la avec le dictionnaire de données pour le sens métier, et laisse le code porter les règles applicatives en pointant directement vers les bons fichiers.

Pour garder la trace d'un choix structurant (par exemple pourquoi `contributions` est une table explicite où le couple membre-projet est unique et porte `role`), rédige une courte [ADR](/architecture-logicielle/06-adr/) qui explique la décision et ses conséquences.

Ajoute enfin deux repères pratiques pour l'équipe : une page sur la couche d'accès (où ouvrir une transaction, comment inspecter les requêtes, comment charger les relations) et une procédure d'exploitation expliquant comment jouer les migrations et comment réagir si l'une d'elles échoue.

Chaque fois qu'une colonne ou une règle évolue, vérifie l'ensemble dans la même revue : la migration, le mapping, les requêtes qui lisent la donnée et la documentation qui en explique le sens. L'[atelier](/sql-orm/08-atelier/) te propose justement de mener cette enquête sur un projet existant.
