---
title: "SQL, query builder et ORM"
order: 5
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# SQL, query builder et ORM

Pour afficher les projets actifs de l'Atelier, ton application doit envoyer une requête à SQLite puis exploiter les lignes qu'il renvoie. SQL direct, query builder et ORM se partagent ce travail de trois façons différentes. Comprendre qui fait quoi à chaque étape t'aide à choisir le bon outil et à trouver plus vite l'origine d'une requête qui se comporte mal.

## Le pilote exécute la requête

Un **pilote** (ou *driver*) sert de passerelle entre ton programme et le système de gestion de base de données. Il ouvre la connexion, envoie le SQL accompagné de ses paramètres, puis retourne soit les lignes trouvées, soit une erreur. Avec SQLite, il parle directement à un moteur embarqué dans le processus de l'application, alors qu'avec PostgreSQL il dialogue le plus souvent avec un serveur distant.

Quand tu écris du SQL direct, ton code rédige lui-même le texte de la requête. Comme le pilote peut déjà transformer chaque ligne en objet JavaScript dont les propriétés reprennent les noms des colonnes, recevoir des objets ne signifie pas que tu utilises un ORM.

Dans l'exemple qui suit, `sqlite` est une connexion `node:sqlite` déjà ouverte sur le [jeu de données de l'atelier](/sql-orm/08-atelier/).

```ts
const rows = sqlite.prepare(`
	SELECT id, title
	FROM projects
	WHERE status = ?
	ORDER BY id
`).all('active');
```

Cette requête renvoie les projets 1, 2 et 5, dans cet ordre. Le texte SQL décrit la structure attendue, tandis que `'active'` passe séparément comme paramètre. Comme on l'a vu dans le [chapitre sur les écritures](/sql-orm/03-ecrire-et-proteger/), cette séparation empêche une valeur extérieure de modifier la requête elle-même.

## Le query builder construit du SQL

Un **query builder** assemble une requête SQL à partir d'appels de fonctions ou de méthodes. Tu retrouves des opérations très proches du SQL, mais c'est l'outil qui fabrique le texte final et collecte les paramètres. S'il est typé, il peut aussi te prévenir dès l'écriture du code que tu as tapé un nom de colonne inexistant.

Voici comment écrire la même lecture avec Kysely, en supposant un client `kyselyDb` branché sur SQLite et accompagné des types du schéma de l'Atelier.

```typescript
const query = kyselyDb
	.selectFrom('projects')
	.select(['id', 'title'])
	.where('status', '=', 'active')
	.orderBy('id');

const compiled = query.compile();
console.log(compiled.sql, compiled.parameters);
const rows = await query.execute();
```

Tu trouveras toutes ces méthodes dans la [référence de Kysely](https://kysely-org.github.io/kysely-apidoc/interfaces/SelectQueryBuilder.html). Ici, la [compilation de la requête](https://kysely.dev/docs/recipes/splitting-query-building-and-execution) génère simplement le SQL et ses paramètres sans rien envoyer à la base, car l'exécution n'intervient qu'au moment d'appeler `execute()`.

Garde toutefois une limite en tête : TypeScript ne compare ton code qu'aux types que tu lui as fournis. Si une migration n'a pas encore été jouée sur la base réelle, le moteur peut très bien rejeter une colonne que le compilateur acceptait sans broncher.

## L'ORM décrit les correspondances

Un **ORM** (pour *Object-Relational Mapper*) repose sur un **mapping**, c'est-à-dire une carte qui relie les objets de ton programme aux tables, aux colonnes, aux types et aux relations de la base.

À la lecture, l'outil transforme les lignes brutes en instances de classes ou en simples objets JavaScript. Cette étape s'appelle l'**hydratation**, et elle peut aussi convertir certaines valeurs en chemin. Attention cependant : une date stockée sous forme de texte ne deviendra un objet `Date` que si le pilote ou le mapping prévoit explicitement cette conversion.

En pratique, la frontière entre query builder et ORM est poreuse. Drizzle, par exemple, te laisse déclarer le schéma en TypeScript tout en offrant une API très proche du SQL, sans t'obliger à manipuler des classes capables de s'enregistrer toutes seules.

Voici comment déclarer la table `projects` avec Drizzle, en supposant que `members` désigne déjà le mapping de la table des membres.

```typescript
import { sql } from 'drizzle-orm';
import {
	check, index, integer, sqliteTable, text,
} from 'drizzle-orm/sqlite-core';

export const projects = sqliteTable('projects', {
	id: integer('id').primaryKey(),
	ownerId: integer('owner_id').notNull()
		.references(() => members.id, { onDelete: 'restrict' }),
	title: text('title').notNull(),
	status: text('status', {
		enum: ['draft', 'active', 'archived'],
	}).notNull().default('draft'),
	createdAt: text('created_at').notNull(),
}, (table) => [
	check('projects_status_check',
		sql`${table.status} IN ('draft', 'active', 'archived')`),
	index('projects_owner_id_idx').on(table.ownerId),
]);
```

Tu remarques que `ownerId` correspond à `owner_id` et `createdAt` à `created_at` : le nom dans ton code TypeScript peut différer du nom dans la table. Toutes ces options figurent dans la page sur les [colonnes SQLite de Drizzle](https://orm.drizzle.team/docs/sqlite/column-types).

L'option `enum` de `text` sert uniquement à TypeScript pour restreindre les valeurs acceptées dans le code, alors que `check` demande une vraie contrainte côté base de données. Tant que tu n'as pas généré puis appliqué la migration correspondante, cette contrainte n'existe pas encore dans SQLite. La [documentation des contraintes](https://orm.drizzle.team/docs/indexes-constraints) détaille ces déclarations.

Avec ce schéma en place et un client `drizzleDb` connecté à SQLite, la lecture des projets actifs s'écrit ainsi :

```typescript
import { eq } from 'drizzle-orm';

const query = drizzleDb
	.select({ id: projects.id, title: projects.title })
	.from(projects)
	.where(eq(projects.status, 'active'))
	.orderBy(projects.id);

console.log(query.toSQL());
const rows = await query;
```

Tu peux consulter la [documentation de sélection](https://orm.drizzle.team/docs/select) pour le détail de cette API, et appeler [`.toSQL()`](https://orm.drizzle.team/docs/goodies#printing-sql-query) pour inspecter la requête et ses paramètres avant de l'exécuter. Nos trois versions cherchent les mêmes données, mais le texte SQL exact varie selon l'outil et le dialecte visé.

Ces extraits Kysely et Drizzle servent seulement à comparer les styles : tu n'as pas besoin d'installer un projet complet pour suivre le cours, car la connexion, les imports et la configuration dépendent de chaque application.

## Les objets et les tables n'organisent pas les données de la même façon

On parle d'*object-relational impedance mismatch* pour désigner le décalage naturel entre des objets en mémoire et des tables relationnelles. Ce décalage apparaît très vite : dans ton code, tu aimerais lire `project.owner`, alors que la table `projects` ne stocke qu'un identifiant `owner_id`.

En mémoire, deux objets distincts peuvent aussi représenter la même ligne de base de données. Si tu modifies le premier, ni le second ni la base ne changent pour autant. À l'inverse, un objet déjà chargé en mémoire peut conserver une valeur périmée si une autre requête vient de mettre à jour la ligne dans SQLite.

Les relations demandent elles aussi une traduction. Ton code voit volontiers `project.tags` comme un simple tableau, alors que le schéma relationnel passe par la table de liaison `project_tags`. Même si un ORM cache cette table dans son API, elle reste indispensable côté base.

Dans le cas des contributions, le lien entre un membre et un projet porte ses propres attributs (`role` et `since`). Un simple tableau de membres perdrait ces informations, si bien que le mapping doit modéliser chaque contribution comme un objet ou une structure à part entière.

```sql
SELECT m.handle, c.role, c.since
FROM contributions AS c
JOIN members AS m ON m.id = c.member_id
WHERE c.project_id = 2
ORDER BY m.id;
```

Sur le projet 2, on retrouve `theo` en `dev`, `ada` en `auteur` et `chloe` en `design`. Comme le rôle est rattaché à la contribution, un même membre peut tenir des rôles différents d'un projet à l'autre, ce qui deviendrait impossible si on déplaçait la colonne `role` dans `members`.

## Traduire un héritage en tables

En TypeScript, une classe rassemble des données et des méthodes, et le mot-clé `extends` lui permet d'hériter de celles d'une autre classe (voir le cours [sur les fondations de la POO](/poo-patterns-frameworks/01-fondations/)). Attention à ne pas confondre héritage de code et stockage : un modèle qui hérite d'une classe fournie par une bibliothèque gagne des méthodes pour s'enregistrer, sans que ses données soient découpées en plusieurs tables pour autant.

Le vrai choix de stockage se pose quand tes données comportent des variantes. Imaginons des projets audio, qui ont une durée en secondes, et des projets éditoriaux, qui ont un nombre de pages. Dans ton code, une même référence de base peut manipuler les deux, mais dans la base relationnelle il faut décider comment ranger leurs colonnes respectives.

Avec la **table unique** (ou *single table inheritance*), toutes les variantes partagent la même table et une colonne discriminante indique de quel type il s'agit, tandis que les colonnes des autres variantes restent à `NULL`. L'exemple ci-dessous utilise une table temporaire indépendante des cinq tables de l'Atelier, annulée à la fin de la transaction.

```sql
BEGIN;
CREATE TABLE projects_single (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('audio', 'editorial')),
    duration_seconds INTEGER,
    pages INTEGER,
    CHECK (
        (kind = 'audio' AND duration_seconds IS NOT NULL AND duration_seconds > 0 AND pages IS NULL)
        OR (kind = 'editorial' AND pages IS NOT NULL AND pages > 0 AND duration_seconds IS NULL)
    )
);
INSERT INTO projects_single VALUES (1, 'Atlas sonore', 'audio', 180, NULL);
SELECT title, duration_seconds FROM projects_single WHERE kind = 'audio';
ROLLBACK;
```

La requête renvoie bien `Atlas sonore` et `180`, sans aucune jointure. En revanche, chaque nouvelle variante ajoute des colonnes et alourdit les contraintes : comme un simple `NOT NULL` sur `duration_seconds` bloquerait les projets éditoriaux, il faut passer par un `CHECK` conditionnel.

Avec les **tables reliées** (ou *joined table inheritance*), une table parente garde les colonnes communes et chaque sous-type dispose de sa propre table, dont la clé primaire référence la ligne parente.

```sql
BEGIN;
CREATE TABLE projects_joined (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
CREATE TABLE audio_details (
    id INTEGER PRIMARY KEY REFERENCES projects_joined(id) ON DELETE CASCADE,
    duration_seconds INTEGER NOT NULL CHECK (duration_seconds > 0)
);
INSERT INTO projects_joined VALUES (1, 'Atlas sonore');
INSERT INTO audio_details VALUES (1, 180);
SELECT p.title, a.duration_seconds
FROM projects_joined AS p JOIN audio_details AS a ON a.id = p.id;
ROLLBACK;
```

On obtient le même résultat, mais au prix d'une jointure. De plus, ces clés étrangères ne garantissent pas à elles seules qu'un projet parent possède exactement un sous-type : si ton métier l'exige, il faudra ajouter un contrôle dédié. Selon l'ORM, charger des sous-types peut aussi déclencher des requêtes supplémentaires.

Les outils ne prennent pas tous ces stratégies en charge de la même manière. La [documentation SQLAlchemy sur l'héritage](https://docs.sqlalchemy.org/en/20/orm/inheritance.html) les détaille en profondeur, tandis que [MikroORM documente notamment la table unique](https://mikro-orm.io/docs/inheritance-mapping). Vérifie donc ce que propose ta version avant d'arrêter le schéma, et demande-toi si l'héritage est vraiment nécessaire : si les variantes ne changent pas le comportement du code, une composition ou une simple colonne `kind` suffit souvent.

## Active Record et Data Mapper répartissent la persistance

Avec **Active Record**, l'objet qui représente une ligne porte lui-même les méthodes d'accès à la base, comme `project.save()`. Cette approche colle de près à la structure des tables et reste très directe quand les opérations suivent le schéma.

Avec **Data Mapper**, un composant séparé se charge de transférer les données entre les objets et la base. Un projet peut alors porter une méthode métier comme `archive()`, pendant que le mapper s'occupe de l'enregistrer : tes objets métier restent ainsi indépendants du SQL.

Martin Fowler a formalisé [Active Record](https://martinfowler.com/eaaCatalog/activeRecord.html) et [Data Mapper](https://martinfowler.com/eaaCatalog/dataMapper.html) dans *Patterns of Enterprise Application Architecture* (2002). Ces deux patterns disent où placer le code qui parle à la base, mais ils n'imposent pas à eux seuls la manière de charger les relations.

Tu n'as d'ailleurs pas besoin d'un ORM complet pour structurer tes accès. Un *Table Data Gateway* regroupe les requêtes d'une table dans un même module ou une même classe, et un *Row Data Gateway* encapsule une ligne avec ses opérations de lecture et d'écriture.

Enfin, le [pattern Repository](/poo-patterns-frameworks/07-repository/) définit le contrat que le reste de l'application utilise pour retrouver et enregistrer des objets, peu importe que l'arrière-plan repose sur du SQL direct, un query builder ou un ORM.

## Certains ORM suivent les objets chargés

Une **Identity Map** garantit qu'une même ligne chargée deux fois dans une portée donnée (souvent une session ou une requête HTTP) renvoie la même instance en mémoire. Si ton code charge deux fois le membre 2 au cours d'une requête, il récupère ainsi le même objet.

Une **Unit of Work** suit les objets créés, modifiés ou supprimés en mémoire, puis coordonne leur écriture en base au moment voulu. Certains ORM envoient ces écritures lors d'un appel à `flush()`, mais attention : un `flush()` envoie les requêtes au moteur sans forcément valider la transaction avec un `COMMIT`.

Martin Fowler présente [Identity Map](https://martinfowler.com/eaaCatalog/identityMap.html) et [Unit of Work](https://martinfowler.com/eaaCatalog/unitOfWork.html) comme deux mécanismes distincts. Comme tous les ORM ne les incluent pas, lis la documentation du tien avant de compter sur un cache d'objets ou sur un suivi automatique des modifications.

À l'opposé des entités riches, un **DTO** (pour *Data Transfer Object*) sert uniquement à transporter les champs utiles à un échange précis. Pour une réponse HTTP, `{ id, title }` suffit largement : inutile d'embarquer toute l'entité, ses relations et l'adresse e-mail interne du propriétaire.

## Vérifier le SQL et les limites du typage

Dès qu'une lecture embarque une relation, regarde ce que l'outil envoie vraiment à la base : le texte SQL, les paramètres, le nombre de requêtes et les colonnes renvoyées. Lire une propriété de relation peut en effet déclencher une requête cachée par ligne, un piège classique appelé problème N+1 et détaillé dans le [chapitre sur les performances](/sql-orm/07-performance-et-concurrence/).

Pense aussi à séparer trois rôles qu'on confond facilement : un type TypeScript vérifie ton code avant l'exécution puis disparaît, une validation contrôle et convertit une saisie extérieure à l'exécution, et une contrainte SQL protège l'intégrité de la base. Aucun des trois ne remplace les deux autres.

Même avec un ORM, reste vigilant dès que tu repasses en SQL brut. Dans Drizzle, le [tag `sql`](https://orm.drizzle.team/docs/sql) transforme automatiquement les valeurs interpolées en paramètres sécurisés, alors que `sql.raw()` injecte directement du texte SQL : une saisie utilisateur ne doit jamais finir dans `sql.raw()`.

De la même façon, les paramètres SQL ne servent pas à injecter un nom de table ou un sens de tri. Si ton interface laisse l'utilisateur trier les projets, associe chaque choix autorisé à une colonne connue côté serveur.

## Choisir selon le travail à faire

Quand une application n'a que quelques requêtes stables, le SQL direct garde tout visible et demande très peu de configuration. Si tu dois combiner de nombreux filtres dynamiques, un query builder facilite l'assemblage des clauses tout en restant proche du SQL.

Un ORM devient vraiment rentable lorsque le mapping, les relations et les écritures répétitives prennent beaucoup de place dans le projet. Il faut alors prendre le temps de vérifier comment il charge les relations, convertit les types et gère les transactions. Rien n'empêche d'ailleurs de garder du SQL direct pour une requête de rapport complexe au sein d'un projet qui utilise un ORM.

Le meilleur moyen de trancher reste de tester sur un cas réel : compare une lecture avec relation, une écriture protégée par contrainte et une migration, puis regarde le SQL généré, les erreurs possibles et l'effort de maintenance pour l'équipe.

Enfin, tu n'as pas besoin d'un ORM pour obtenir des résultats typés. Le chapitre [Typer le SQL sans ORM](/sql-orm/05-typer-sans-orm/) compare le contrôle des lignes reçues, les query builders typés, les générateurs et les outils d'analyse du SQL.
