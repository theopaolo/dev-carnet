---
title: "SQL, query builder et ORM"
order: 5
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# SQL, query builder et ORM

**Question du chapitre : comment SQL direct, query builder et ORM se partagent-ils l'accès aux données, et comment choisir entre eux ?**

Pour afficher les projets actifs de l'Atelier, l'application doit envoyer une requête à SQLite puis exploiter les lignes reçues. SQL direct, query builder et ORM répartissent ce travail différemment. Comprendre cette répartition aide à choisir un outil et à retrouver la cause d'une requête incorrecte.

## Le pilote exécute la requête

Un **pilote**, ou *driver*, relie le programme au système de gestion de base de données. Il ouvre la connexion, transmet le SQL avec ses paramètres et renvoie un résultat ou une erreur. Pour SQLite, il appelle un moteur embarqué dans le processus. Pour PostgreSQL, il communique généralement avec un serveur.

Avec SQL direct, l'application écrit elle-même le texte de la requête. Le pilote peut déjà renvoyer des objets JavaScript dont les propriétés portent les noms des colonnes. Recevoir un objet ne suffit donc pas à caractériser un ORM.

Le fragment suivant suppose que `sqlite` est une connexion `node:sqlite` déjà ouverte sur le [jeu de données de l'atelier](/sql-orm/08-atelier/).

```ts
const rows = sqlite.prepare(`
	SELECT id, title
	FROM projects
	WHERE status = ?
	ORDER BY id
`).all('active');
```

Le résultat contient les projets 1, 2 et 5, dans cet ordre. Le SQL décrit les données attendues, et la valeur `'active'` reste un paramètre. Le [chapitre sur les écritures](/sql-orm/03-ecrire-et-proteger/) explique pourquoi cette séparation protège la structure de la requête.

## Le query builder construit du SQL

Un **query builder** construit une requête avec des fonctions ou des méthodes. Les opérations restent proches de SQL, mais l'outil assemble le texte et ses paramètres. Un query builder typé peut signaler une colonne inconnue pendant le développement.

Voici le même besoin avec Kysely. Ce fragment suppose un client `kyselyDb` configuré pour SQLite et des types décrivant le schéma de l'Atelier.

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

La [référence de Kysely](https://kysely-org.github.io/kysely-apidoc/interfaces/SelectQueryBuilder.html) décrit ces méthodes. La [compilation d'une requête](https://kysely.dev/docs/recipes/splitting-query-building-and-execution) produit son SQL et ses paramètres sans l'exécuter. L'exécution reste une étape distincte.

Le typage vérifie le programme par rapport aux types déclarés. Si une migration manque dans la base, le moteur peut encore refuser une colonne que TypeScript accepte.

## L'ORM décrit les correspondances

Un **ORM**, pour *Object-Relational Mapper*, utilise un mapping entre le modèle du programme et le schéma relationnel. Le **mapping** décrit notamment les tables, les colonnes, les types et les associations utilisés par le code.

Selon l'outil, les résultats sont des instances de classes ou des objets de données. L'**hydratation** construit ces objets à partir des lignes et peut convertir leurs valeurs. Une date stockée en texte ne devient toutefois un objet `Date` que si le mapping ou le pilote réalise cette conversion.

Drizzle permet de décrire le schéma en TypeScript tout en conservant une API proche de SQL. Les catégories se recouvrent donc. Un ORM peut proposer un query builder sans imposer des classes qui savent s'enregistrer.

Voici un fragment de schéma Drizzle pour `projects`. Il suppose que `members` désigne déjà le mapping de la table correspondante.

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

`ownerId` correspond à `owner_id`, et `createdAt` à `created_at`. Le nom de propriété peut donc différer du nom de colonne. Les [colonnes SQLite de Drizzle](https://orm.drizzle.team/docs/sqlite/column-types) décrivent ces déclarations.

L'option `enum` de `text` aide TypeScript à restreindre les valeurs. La contrainte `check` demande une protection dans la base. Il faut encore générer puis appliquer la migration pour que cette contrainte existe dans SQLite. La [documentation des contraintes](https://orm.drizzle.team/docs/indexes-constraints) distingue les déclarations correspondantes.

Le même besoin de lecture s'écrit alors ainsi. `drizzleDb` représente ici un client Drizzle configuré pour SQLite.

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

La [documentation de sélection](https://orm.drizzle.team/docs/select) décrit cette API. La méthode [`.toSQL()`](https://orm.drizzle.team/docs/goodies#printing-sql-query) permet d'inspecter le SQL et ses paramètres avant l'exécution. Les trois versions cherchent le même résultat, mais leur texte SQL exact dépend du dialecte et de l'outil.

Ces exemples Kysely et Drizzle sont des fragments de comparaison. Ils ne constituent pas un projet à installer. La connexion, les imports du schéma complet et la configuration dépendent de l'application qui les utilise.

## Les objets et les tables n'organisent pas les données de la même façon

L'expression *object-relational impedance mismatch* désigne ce décalage entre modèle objet et modèle relationnel. Il apparaît dès que l'application manipule `project.owner`, tandis que la table stocke seulement `projects.owner_id`.

Dans le programme, deux objets distincts peuvent porter le même identifiant. Modifier l'un ne modifie ni l'autre ni la base. Un objet chargé peut aussi conserver une ancienne valeur après la modification de la ligne par une autre requête.

Les associations demandent également une traduction. `project.tags` peut être un tableau en mémoire, alors que SQL utilise `project_tags`. L'ORM peut masquer cette table de liaison, mais elle reste nécessaire dans le schéma relationnel.

Pour les contributions, le couple membre-projet possède ses propres informations, notamment `role` et `since`. Un simple tableau de membres perdrait ces informations. Le mapping doit conserver la contribution comme objet ou structure explicite.

```sql
SELECT m.handle, c.role, c.since
FROM contributions AS c
JOIN members AS m ON m.id = c.member_id
WHERE c.project_id = 2
ORDER BY m.id;
```

Le projet 2 reçoit les contributions de `theo` comme `dev`, d'`ada` comme `auteur` et de `chloe` comme `design`. Le rôle appartient à chaque contribution. Déplacer `role` dans `members` empêcherait un membre d'avoir des rôles différents selon les projets.

## Traduire un héritage en tables

En TypeScript, une classe décrit les données et les méthodes de ses instances. `extends` permet à une classe de reprendre celles d'une autre. Le cours [sur les fondations de la POO](/poo-patterns-frameworks/01-fondations/) détaille ces mécanismes. Un modèle qui hérite d'une classe de bibliothèque reçoit des méthodes de persistance, mais cela ne signifie pas que ses données occupent plusieurs tables.

Pour distinguer l'héritage du code et son stockage, imaginons des projets audio avec une durée et des projets éditoriaux avec un nombre de pages. Une référence vers le même type de base peut manipuler les deux dans le programme. Le schéma relationnel doit, lui, choisir comment ranger leurs propriétés.

Avec la **table unique**, ou *single table inheritance*, une colonne discriminante choisit la variante. Les colonnes propres aux autres variantes restent absentes. Ce schéma d'essai est indépendant des cinq tables de l'Atelier et disparaît à l'annulation.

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

La lecture renvoie `Atlas sonore` et `180`. Elle n'a pas besoin de jointure. En revanche, chaque nouveau sous-type ajoute des colonnes et des règles. Un `NOT NULL` global sur `duration_seconds` empêcherait les projets éditoriaux, donc le `CHECK` exprime une obligation conditionnelle.

Avec les **tables reliées**, ou *joined table inheritance*, une table conserve les propriétés communes. Chaque table de sous-type possède une clé primaire qui référence la ligne parente.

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

La lecture renvoie les mêmes valeurs, mais demande une jointure. Ces clés ne suffisent pas à imposer qu'un parent ait exactement un sous-type. Cette règle demande un contrôle supplémentaire si le domaine l'exige. Le chargement de sous-types peut aussi provoquer des requêtes supplémentaires, selon l'ORM.

Les possibilités varient entre outils. La [documentation SQLAlchemy sur l'héritage](https://docs.sqlalchemy.org/en/20/orm/inheritance.html) présente ces stratégies, et [MikroORM documente notamment la table unique](https://mikro-orm.io/docs/inheritance-mapping). On vérifie les fonctions de la version utilisée avant de choisir le schéma. Si les variantes n'apportent pas de comportements distincts, une composition ou une simple propriété `kind` peut suffire.

## Active Record et Data Mapper répartissent la persistance

Avec **Active Record**, un objet représentant une ligne porte aussi les opérations d'accès à la base. Dans une API de ce type, `project.save()` enregistre ses changements. Cette organisation rapproche le code des tables et convient à des opérations qui suivent leur structure.

Avec **Data Mapper**, un composant distinct transfère les données entre les objets et la base. Le projet peut porter une méthode `archive()` qui applique une règle, tandis qu'un mapper s'occupe de l'enregistrement. Les objets du domaine peuvent donc contenir des comportements tout en ignorant SQL.

Martin Fowler décrit [Active Record](https://martinfowler.com/eaaCatalog/activeRecord.html) et [Data Mapper](https://martinfowler.com/eaaCatalog/dataMapper.html) dans *Patterns of Enterprise Application Architecture*, publié en 2002. Ces patterns indiquent où se trouve la persistance. Ils ne disent pas, à eux seuls, comment les relations sont chargées.

Un accès plus direct peut suffire. Un Table Data Gateway rassemble les requêtes d'une table dans un composant. Un Row Data Gateway représente une ligne avec ses opérations de persistance. Ces patterns n'imposent pas un ORM complet.

Le [pattern Repository](/poo-patterns-frameworks/07-repository/) décrit plutôt le contrat utilisé par le reste de l'application pour retrouver et enregistrer des objets. Son implémentation peut utiliser du SQL direct, un query builder ou un ORM.

## Certains ORM suivent les objets chargés

Une **Identity Map** conserve un objet par identité de ligne dans une portée donnée. Deux chargements du membre 2 peuvent alors renvoyer la même instance. La portée est souvent une session ou une requête applicative, selon l'outil.

Une **Unit of Work** suit les objets créés, modifiés ou supprimés et coordonne leur écriture. Certains ORM déclenchent ces écritures lors d'un `flush()`. Un `flush()` n'implique pas nécessairement le `COMMIT` d'une transaction.

Fowler décrit [Identity Map](https://martinfowler.com/eaaCatalog/identityMap.html) et [Unit of Work](https://martinfowler.com/eaaCatalog/unitOfWork.html) comme deux patterns distincts. Leur présence dépend de l'ORM. Il faut consulter sa documentation avant de supposer un cache d'objets ou un suivi automatique des changements.

Un **DTO**, pour *Data Transfer Object*, transporte les données nécessaires à un échange. Pour une réponse HTTP, `{ id, title }` peut suffire. Un DTO n'a pas besoin de contenir toute l'entité, ses relations et son adresse e-mail interne.

## Vérifier le SQL et les limites du typage

Pour une lecture avec relation, observe le SQL exécuté, les paramètres, le nombre de requêtes et les colonnes renvoyées. Une propriété de relation peut provoquer un chargement supplémentaire. Le [chapitre sur les performances](/sql-orm/07-performance-et-concurrence/) explique le problème N+1.

La validation de la saisie reste une responsabilité explicite. Un type TypeScript disparaît à l'exécution, une conversion transforme une valeur, et une contrainte SQL protège la base. Ces opérations répondent à des questions différentes.

Les API de SQL brut demandent aussi de vérifier la manière de lier les valeurs. Avec Drizzle, le [tag `sql`](https://orm.drizzle.team/docs/sql) traite ses interpolations comme des paramètres ou des éléments SQL connus de l'outil. `sql.raw()` reçoit au contraire du texte SQL. Une saisie utilisateur ne doit pas devenir ce texte.

Les paramètres ne remplacent pas un nom de table ou un sens de tri. Pour un tri choisi dans l'interface, l'application associe chaque choix autorisé à une colonne connue.

## Choisir selon le travail à faire

Pour quelques requêtes stables, SQL direct rend le texte exécuté visible et demande peu de configuration. Quand de nombreux filtres se combinent, un query builder peut assembler ces variantes tout en conservant les opérations SQL.

Un ORM devient utile quand le mapping, les relations et les écritures répétitives occupent une part importante du programme. Il faut alors vérifier ses règles de chargement, ses conversions et la manière dont il traite les transactions. Une requête de rapport peut rester en SQL même si le reste de l'application utilise un ORM.

Le choix se justifie sur un cas concret. Compare une lecture avec relation, une écriture protégée par contrainte et une migration. Note le SQL produit, les erreurs possibles et le travail de maintenance demandé à l'équipe.

Un ORM n'est pas nécessaire pour obtenir des résultats typés. Le chapitre [Typer le SQL sans ORM](/sql-orm/05-typer-sans-orm/) compare le contrôle des lignes reçues, les query builders typés, les générateurs et les outils d'analyse du SQL.

## À retenir

1. Le pilote exécute le SQL et renvoie les lignes, un query builder assemble le texte SQL et ses paramètres, et un ORM ajoute un mapping entre les objets du programme et les tables.
2. Le modèle objet et le modèle relationnel n'organisent pas les données de la même façon, donc un ORM doit traduire les associations, l'identité des objets et l'héritage.
3. Quel que soit l'outil d'accès aux données, on vérifie le SQL exécuté, ses paramètres et le nombre de requêtes avant de se fier au résultat.
