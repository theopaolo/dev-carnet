---
title: "Observer les performances et la concurrence"
order: 7
niveau: approfondissement
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Observer les performances et la concurrence

**Question du chapitre : comment repérer une requête trop coûteuse et empêcher deux écritures concurrentes de se remplacer ?**

Une requête peut renvoyer le bon résultat tout en lisant beaucoup de données. Deux écritures correctes prises séparément peuvent aussi se remplacer. Pour comprendre ces situations, on observe le SQL exécuté, son plan, le nombre d'appels et les règles de concurrence du moteur.

## Repérer les requêtes N+1

Le problème **N+1** apparaît quand une lecture récupère N objets, puis déclenche une requête par objet pour charger une relation. Avec les cinq membres de l'Atelier, lire les membres puis leurs projets un par un produit six requêtes.

Ce fragment TypeScript utilise la connexion `db` du [programme de lecture](/sql-orm/03-ecrire-et-proteger/#separer-sql-et-valeurs-avec-les-parametres). Les assertions vérifient les valeurs renvoyées avant de les utiliser comme identifiants. Le compteur décrit seulement les appels de lecture visibles dans cet extrait.

```ts
let requetes = 1;
const membres = db.prepare("SELECT id, handle FROM members ORDER BY id").all().map(({ id, handle }) => {
    assert(typeof id === "number" && typeof handle === "string");
    return { id, handle };
});
const parMembre = db.prepare("SELECT id FROM projects WHERE owner_id = ? ORDER BY id");
const avecNPlusUn = membres.map((membre) => {
    requetes += 1;
    const projets = parMembre.all(membre.id).map(({ id }) => {
        assert(typeof id === "number");
        return id;
    });
    return { handle: membre.handle, projets };
});
assert.equal(requetes, 6);
```

Une solution charge tous les projets nécessaires en une requête supplémentaire. C'est un **préchargement**. L'application regroupe ensuite les résultats par propriétaire.

```ts
const projets = db.prepare("SELECT id, owner_id FROM projects ORDER BY id").all();
const parProprietaire = new Map<number, number[]>(membres.map((m) => [m.id, []]));
for (const { id, owner_id } of projets) {
    assert(typeof id === "number" && typeof owner_id === "number");
    const idsProjets = parProprietaire.get(owner_id);
    assert(idsProjets);
    idsProjets.push(id);
}
const avecPrechargement = membres.map((membre) => ({
    handle: membre.handle,
    projets: parProprietaire.get(membre.id),
}));
assert.deepEqual(avecPrechargement, avecNPlusUn);
assert.deepEqual(avecPrechargement[4], { handle: "ines", projets: [] });
```

En repartant du jeu initial, la lecture des membres puis celle des projets demande deux requêtes au total. Une jointure peut produire le même besoin en une requête, avec un résultat en lignes qu'il faudra regrouper. Le nombre d'appels ne mesure pas à lui seul le temps total. On compare aussi les lignes transférées et le travail de reconstruction.

Dans une vraie application, limiter le préchargement aux membres de la page évite de charger tous les projets. Un ORM peut proposer un chargement anticipé, ou *eager loading*, et un chargement à la demande, ou *lazy loading*. Le chargement à la demande n'est pas présent dans tous les ORM. Le nombre réel de requêtes se vérifie dans les journaux du pilote ou de l'outil.

Le coût dépend aussi de l'endroit où tourne la base. SQLite s'exécute dans le même processus et évite l'aller-retour réseau d'un serveur PostgreSQL ou MySQL. Plusieurs petites requêtes peuvent donc y être raisonnables. La page [Many Small Queries Are Efficient In SQLite](https://www.sqlite.org/np1queryprob.html) explique cette différence. Une lecture qui fonctionne bien en SQLite doit être réévaluée si son moteur change.

## Regrouper les écritures d'un import

Le coût d'une requête comprend la préparation, les lectures du moteur, le volume renvoyé et, pour une écriture, la validation de la transaction. Un moteur distant ajoute le trajet entre l'application et le serveur. Répéter une validation par ligne peut coûter davantage que l'insertion elle-même.

```sql
BEGIN;
INSERT INTO tags (id, label) VALUES (7, 'accessibilite');
INSERT INTO tags (id, label) VALUES (8, 'musique');
INSERT INTO tags (id, label) VALUES (9, 'cartographie');
SELECT COUNT(*) AS etiquettes FROM tags;
ROLLBACK;
```

La lecture compte neuf étiquettes pendant l'import. Les trois écritures partagent une seule transaction. Dans le code, on prépare aussi l'`INSERT` une fois avant la boucle. Une instruction `INSERT ... VALUES (...), (...), (...)` permet également d'insérer plusieurs lignes ensemble. La démonstration annule le travail, et un import réel utiliserait `COMMIT` après ses contrôles.

Pour un import volumineux, des lots limitent la durée des verrous et la mémoire nécessaire. La taille d'un lot se choisit selon le moteur et les mesures du projet. Les temps d'un petit exemple en mémoire ne prouvent pas un gain sur une base persistante.

## Éviter de multiplier deux collections

Le projet 2 a trois contributions et deux étiquettes. Joindre les deux collections produit six combinaisons avant le comptage.

```sql
SELECT p.id, COUNT(*) AS combinaisons
FROM projects AS p
JOIN contributions AS c ON c.project_id = p.id
JOIN project_tags AS pt ON pt.project_id = p.id
WHERE p.id = 2
GROUP BY p.id;
```

Le résultat `6` ne compte ni les contributeurs ni les étiquettes. Pour compter les contributeurs et charger les étiquettes, on peut agréger les contributions avant la seconde jointure, ou charger les deux collections séparément. `COUNT(DISTINCT c.member_id)` corrige ce compte précis, mais ne réduit pas les lignes intermédiaires. Ajouter `DISTINCT` partout peut masquer une jointure mal comprise.

## Choisir et observer un index

Un **index** est une structure supplémentaire qui aide le moteur à retrouver certaines lignes. Le schéma de l'Atelier possède déjà `projects_owner_id_idx` sur `projects(owner_id)`. Il sert notamment aux lectures des projets d'un propriétaire.

```sql
EXPLAIN QUERY PLAN
SELECT id, title FROM projects WHERE owner_id = 1;
```

Le **plan d'exécution** décrit la stratégie choisie. Dans SQLite, `SEARCH` indique une recherche sur une partie des entrées et `SCAN` un parcours. Un parcours peut concerner un index plutôt que la table. Avec seulement cinq projets, un parcours complet peut être raisonnable. Le moteur décide selon les structures et les statistiques disponibles.

Le détail textuel des plans peut changer entre versions. On l'utilise pour enquêter, sans en faire un format stable pour une application. La [documentation EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html) explique les parcours de tables et d'index.

Un index composé `(owner_id, status)` peut servir à une lecture qui filtre sur les deux colonnes et souvent sur `owner_id` seul. Son ordre dépend des requêtes attendues. On ne peut pas conclure qu'il sera utile pour `status` seul sans observer le moteur et son plan.

Chaque index occupe de l'espace et ajoute du travail aux écritures. Une clé primaire ou une contrainte `UNIQUE` peut déjà fournir une structure utile. Dans SQLite, déclarer une clé étrangère ne crée pas automatiquement l'index des colonnes qui la portent. Dans une table de liaison, la clé composée couvre déjà certains accès, ce qui explique les index complémentaires du [schéma téléchargeable](/ressources/sql-orm/schema.sql).

### Indexer une expression et lire le plan

Une recherche sur `lower(email)` n'utilise pas nécessairement l'index ordinaire d'`email`. Un **index sur expression** correspond à ce calcul. Dans une transaction d'essai, on compare le plan avant et après sa création.

```sql
BEGIN;
EXPLAIN QUERY PLAN SELECT id FROM members WHERE lower(email) = 'ada@atelier.test';
CREATE INDEX members_email_lower_idx ON members(lower(email));
EXPLAIN QUERY PLAN SELECT id FROM members WHERE lower(email) = 'ada@atelier.test';
ROLLBACK;
```

Le second plan peut chercher dans `members_email_lower_idx`. Sur une grande base, les statistiques et la sélectivité influencent encore le choix. La [documentation des index sur expression](https://www.sqlite.org/expridx.html) explique notamment pourquoi l'expression recherchée doit correspondre à celle de l'index.

Un **index couvrant** contient toutes les valeurs nécessaires à une lecture. Le plan SQLite affiche alors `USING COVERING INDEX`, et le moteur peut éviter de relire les lignes de la table. Ajouter des colonnes à un index augmente toutefois sa taille et son coût d'entretien.

Dans `sqlite3`, `.eqp on` affiche le plan avant chaque requête et `.timer on` affiche sa durée. PostgreSQL distingue `EXPLAIN`, qui présente des estimations, et `EXPLAIN ANALYZE`, qui exécute la requête et ajoute les observations. Les coûts estimés ne sont pas des millisecondes. Sur une écriture, `EXPLAIN ANALYZE` peut réellement modifier les données. La [documentation PostgreSQL de EXPLAIN](https://www.postgresql.org/docs/current/sql-explain.html) précise ces effets.

## Paginer avec un ordre stable

Une pagination par `LIMIT` et `OFFSET` saute un nombre de lignes. L'ordre doit être déterministe, par exemple `ORDER BY created_at, id`. Si plusieurs projets ont la même date, `id` les départage. Une insertion entre deux pages peut toutefois décaler les résultats.

La **pagination par curseur** reprend après une valeur observée plutôt qu'après un nombre de lignes. Après les deux premiers projets, le curseur du jeu d'essai est la paire `2026-02-05 16:00:00`, `2`.

```sql
SELECT id, title, created_at
FROM projects
WHERE created_at > '2026-02-05 16:00:00'
   OR (created_at = '2026-02-05 16:00:00' AND id > 2)
ORDER BY created_at, id
LIMIT 2;
```

Cette page contient les projets 3 et 4. Dans le code de l'application, les deux valeurs du curseur passent par des paramètres. Un index sur `(created_at, id)` peut aider cet accès sur une grande table. Le curseur doit correspondre aux filtres et à l'ordre choisis. Il ne permet pas directement de demander "page 400" et ne fige pas les données entre les requêtes.

## Comprendre une mise à jour perdue

Deux personnes ouvrent le même projet. Elles lisent le titre initial, puis chacune enregistre un nouveau titre. Si la seconde écriture ne vérifie rien, elle remplace la première sans signaler le conflit. C'est une **mise à jour perdue**.

Pour une augmentation de compteur, une écriture atomique comme `SET compteur = compteur + 1` évite le calcul sur une ancienne valeur dans l'application. Pour modifier un texte, on peut utiliser le **verrouillage optimiste**, avec une version que chaque écriture compare et incrémente.

Cet exemple est autonome sur le schéma initial. Il simule deux lectures de la version 0 et annule la modification du schéma à la fin.

```sql
BEGIN;
ALTER TABLE projects ADD COLUMN version INTEGER NOT NULL DEFAULT 0;
UPDATE projects
SET title = 'Carnet SQL', version = version + 1
WHERE id = 1 AND version = 0;
SELECT changes() AS premiere_ecriture;
UPDATE projects
SET title = 'Ancien formulaire', version = version + 1
WHERE id = 1 AND version = 0;
SELECT changes() AS seconde_ecriture;
ROLLBACK;
```

La première écriture modifie une ligne. La seconde en modifie zéro, car la version vaut déjà 1. L'application doit reconnaître ce résultat comme un conflit, proposer de relire le projet et éviter d'écraser automatiquement la modification. Une ligne absente peut aussi produire zéro modification. Le traitement doit distinguer les situations selon le besoin.

## Adapter la transaction au moteur

Dans SQLite, `BEGIN IMMEDIATE` tente de prendre le droit d'écrire dès le début de la transaction. Si un autre écrivain le détient, la connexion attend selon sa configuration ou reçoit une erreur de verrouillage. Toutes les lectures dont dépend l'écriture doivent se trouver dans la transaction appropriée. En cas de reprise, on recommence l'ensemble avec des données à jour.

PostgreSQL propose notamment des niveaux d'isolation et des verrous de lignes. Une instruction `SELECT ... FOR UPDATE` existe dans ce moteur, mais ne se copie pas telle quelle dans SQLite. Une transaction assure l'atomicité sans rendre automatiquement correcte toute séquence de lectures et d'écritures.

Une règle comme "ne pas dépasser le nombre de places" dépend de plusieurs lignes. Elle demande une stratégie adaptée au moteur, avec contrôle atomique ou verrouillage et traitement du conflit. Un simple test dans un formulaire ne couvre pas deux demandes simultanées. Les [garanties d'isolation de SQLite](https://www.sqlite.org/isolation.html) et le [contrôle de concurrence de PostgreSQL](https://www.postgresql.org/docs/current/mvcc.html) permettent de vérifier cette stratégie.

## À retenir

1. Le problème N+1 apparaît quand une lecture de N objets déclenche une requête par objet, et un préchargement charge les relations nécessaires en une seule requête supplémentaire.
2. Un index aide le moteur à retrouver certaines lignes mais ajoute du travail aux écritures, et le plan d'exécution, affiché par `EXPLAIN QUERY PLAN` dans SQLite, montre si le moteur s'en sert.
3. Une mise à jour perdue survient quand une écriture remplace sans le signaler une modification faite depuis sa lecture, et le verrouillage optimiste la détecte en comparant une version à chaque écriture.
