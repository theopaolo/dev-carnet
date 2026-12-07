---
title: "Observer les performances et la concurrence"
order: 7
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# Observer les performances et la concurrence

Une requête peut renvoyer le bon résultat tout en lisant beaucoup trop de données. De la même façon, deux écritures parfaitement valides prises séparément peuvent s'écraser l'une l'autre si elles arrivent en même temps. Pour comprendre et corriger ces situations, on observe le SQL réellement exécuté, son plan d'exécution, le nombre d'appels à la base et les règles de concurrence du moteur.

## Repérer les requêtes N+1

Le problème **N+1** apparaît quand une première lecture récupère N objets, puis déclenche une requête supplémentaire par objet pour charger une relation. Avec les cinq membres de l'Atelier, lire d'abord les membres puis chercher les projets de chacun un par un produit donc six requêtes.

Ce fragment TypeScript réutilise la connexion `db` du [programme de lecture](/sql-orm/03-ecrire-et-proteger/#separer-sql-et-valeurs-avec-les-parametres). Les assertions vérifient le type des valeurs renvoyées avant de les utiliser comme identifiants, tandis que le compteur ne suit que les appels de lecture visibles dans cet extrait.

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

Pour éviter cette boucle d'appels, on peut charger tous les projets nécessaires en une seule requête supplémentaire, puis laisser l'application les regrouper par propriétaire. C'est ce qu'on appelle un **préchargement**.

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

En repartant du jeu initial, lire les membres puis les projets ne demande plus que deux requêtes au total. Une jointure peut aussi répondre au même besoin en une seule requête, mais elle renvoie des lignes répétées qu'il faudra ensuite regrouper dans le code. Le nombre d'appels ne suffit d'ailleurs pas à mesurer le temps total, car il faut aussi comparer le volume de lignes transférées et le coût de reconstruction des objets.

Dans une vraie application, on limite ce préchargement aux seuls membres affichés sur la page afin d'éviter de charger toute la table `projects`. Certains ORM proposent pour cela un chargement anticipé (*eager loading*) en plus du chargement à la demande (*lazy loading*), même si ce dernier n'existe pas dans tous les outils. Dans tous les cas, on vérifie le nombre réel de requêtes dans les journaux du pilote ou de l'ORM.

Le coût réel dépend aussi de l'endroit où tourne la base. Comme SQLite s'exécute dans le même processus que l'application, il évite l'aller-retour réseau imposé par un serveur PostgreSQL ou MySQL, si bien que plusieurs petites requêtes peuvent y rester rapides. La page [Many Small Queries Are Efficient In SQLite](https://www.sqlite.org/np1queryprob.html) détaille cette différence. Une lecture fluide sous SQLite doit donc être réévaluée si tu changes de moteur.

## Regrouper les écritures d'un import

Le coût d'une requête cumule la préparation de l'instruction, les lectures effectuées par le moteur, le volume de données renvoyé et, pour une écriture, la validation de la transaction. Avec un serveur distant, chaque appel ajoute en plus un aller-retour réseau entre l'application et la base. Si on valide une transaction distincte pour chaque ligne insérée, ce surcoût finit vite par dépasser le temps de l'insertion elle-même.

```sql
BEGIN;
INSERT INTO tags (id, label) VALUES (7, 'accessibilite');
INSERT INTO tags (id, label) VALUES (8, 'musique');
INSERT INTO tags (id, label) VALUES (9, 'cartographie');
SELECT COUNT(*) AS etiquettes FROM tags;
ROLLBACK;
```

Pendant l'import, la lecture compte bien neuf étiquettes, car les trois écritures partagent une seule transaction. Dans du code applicatif, on prépare aussi l'instruction `INSERT` une seule fois avant la boucle, ou on insère plusieurs lignes d'un coup avec `INSERT ... VALUES (...), (...), (...)`. Ici la démonstration annule tout avec `ROLLBACK`, mais un vrai import terminerait par `COMMIT` après ses contrôles.

Sur un import volumineux, découper les écritures en lots limite la durée des verrous et la mémoire consommée. On choisit la taille de chaque lot d'après le moteur utilisé et des mesures réelles sur le projet, car les temps observés sur un petit exemple en mémoire ne prouvent rien pour une base stockée sur disque.

## Éviter de multiplier deux collections

Le projet 2 possède trois contributions et deux étiquettes. Si on joint ces deux collections dans la même requête, le moteur génère les six combinaisons possibles avant même de compter.

```sql
SELECT p.id, COUNT(*) AS combinaisons
FROM projects AS p
JOIN contributions AS c ON c.project_id = p.id
JOIN project_tags AS pt ON pt.project_id = p.id
WHERE p.id = 2
GROUP BY p.id;
```

Le résultat `6` ne correspond donc ni au nombre de contributeurs ni au nombre d'étiquettes. Pour éviter cette multiplication, on agrège les contributions avant la seconde jointure, ou on charge simplement les deux collections dans deux requêtes séparées. Écrire `COUNT(DISTINCT c.member_id)` corrige ce compte précis, mais ne supprime pas les lignes intermédiaires générées par la jointure. D'ailleurs, ajouter `DISTINCT` par réflexe masque souvent une jointure mal comprise.

## Choisir et observer un index

Un **index** est une structure supplémentaire que le moteur entretient pour retrouver certaines lignes plus vite, sans parcourir toute la table. Le schéma de l'Atelier définit déjà `projects_owner_id_idx` sur `projects(owner_id)`, ce qui sert justement lorsqu'on lit les projets d'un propriétaire.

```sql
EXPLAIN QUERY PLAN
SELECT id, title FROM projects WHERE owner_id = 1;
```

Le **plan d'exécution** montre la stratégie choisie par le moteur. Dans SQLite, `SEARCH` indique une recherche ciblée sur une partie des entrées, tandis que `SCAN` signale un parcours complet, qui peut porter sur un index aussi bien que sur la table. Avec seulement cinq projets, parcourir toute la table reste parfois le choix le plus rapide, car le moteur arbitre d'après les index disponibles et les statistiques de la base.

La formulation exacte des plans peut varier d'une version à l'autre. On s'en sert pour diagnostiquer une requête, jamais comme d'un format fiable à analyser dans du code applicatif. La [documentation EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html) détaille les différents parcours de tables et d'index.

Un index composé `(owner_id, status)` peut accélérer une requête qui filtre sur les deux colonnes, et souvent aussi une requête qui filtre uniquement sur `owner_id`. L'ordre des colonnes dépend donc des requêtes les plus fréquentes, et on ne peut pas supposer que cet index aidera un filtre sur `status` seul sans vérifier le plan produit par le moteur.

Chaque index occupe de l'espace disque et ralentit légèrement les écritures, puisque le moteur doit le tenir à jour. Avant d'en ajouter un, vérifie si une clé primaire ou une contrainte `UNIQUE` ne fournit pas déjà une structure exploitable. En revanche, déclarer une clé étrangère dans SQLite ne crée pas automatiquement d'index sur les colonnes concernées. Dans une table de liaison, la clé primaire composée couvre déjà un sens de lecture, ce qui explique les index complémentaires présents dans le [schéma téléchargeable](/ressources/sql-orm/schema.sql).

### Indexer une expression et lire le plan

Une recherche qui filtre sur `lower(email)` n'utilise pas forcément l'index ordinaire posé sur `email`. Pour couvrir ce calcul, on crée un **index sur expression**, puis on compare le plan avant et après dans une transaction d'essai.

```sql
BEGIN;
EXPLAIN QUERY PLAN SELECT id FROM members WHERE lower(email) = 'ada@atelier.test';
CREATE INDEX members_email_lower_idx ON members(lower(email));
EXPLAIN QUERY PLAN SELECT id FROM members WHERE lower(email) = 'ada@atelier.test';
ROLLBACK;
```

Une fois l'index créé, le second plan peut s'appuyer sur `members_email_lower_idx`. Sur une grande base, les statistiques et la sélectivité des valeurs continuent toutefois d'influencer la décision du moteur. La [documentation des index sur expression](https://www.sqlite.org/expridx.html) explique notamment pourquoi l'expression de la requête doit correspondre exactement à celle de l'index.

Un **index couvrant** contient toutes les colonnes dont une lecture a besoin. Le plan SQLite affiche alors `USING COVERING INDEX`, car le moteur répond directement depuis l'index sans relire les lignes de la table. En contrepartie, ajouter des colonnes à un index augmente sa taille et son coût de mise à jour.

Dans `sqlite3`, `.eqp on` affiche le plan avant chaque requête et `.timer on` mesure sa durée. PostgreSQL distingue de son côté `EXPLAIN`, qui renvoie uniquement des estimations, et `EXPLAIN ANALYZE`, qui exécute réellement la requête pour ajouter les temps et volumes observés. Garde deux points en tête : les coûts estimés ne sont pas des millisecondes, et `EXPLAIN ANALYZE` appliqué à une écriture modifie vraiment les données. La [documentation PostgreSQL de EXPLAIN](https://www.postgresql.org/docs/current/sql-explain.html) précise ces effets.

## Paginer avec un ordre stable

Paginer avec `LIMIT` et `OFFSET` consiste à sauter un nombre fixe de lignes. Pour éviter des résultats imprévisibles, le tri doit être déterministe, par exemple `ORDER BY created_at, id`, où `id` départage les projets créés à la même date. Même avec un tri stable, une insertion survenue entre deux pages peut encore décaler les résultats et faire apparaître un élément deux fois.

La **pagination par curseur** évite ce décalage en reprenant après une valeur déjà vue plutôt qu'après un nombre de lignes. Après les deux premiers projets du jeu d'essai, le curseur vaut ainsi la paire `2026-02-05 16:00:00` et `2`.

```sql
SELECT id, title, created_at
FROM projects
WHERE created_at > '2026-02-05 16:00:00'
   OR (created_at = '2026-02-05 16:00:00' AND id > 2)
ORDER BY created_at, id
LIMIT 2;
```

Cette requête renvoie les projets 3 et 4. Dans le code applicatif, on transmet les deux valeurs du curseur comme paramètres, et un index sur `(created_at, id)` aide le moteur à accéder directement au bon endroit sur une grande table. Le curseur doit toujours correspondre aux filtres et au tri actifs. En contrepartie, cette approche ne permet pas de sauter directement à la "page 400" et ne fige pas les données entre deux appels.

## Comprendre une mise à jour perdue

Imagine deux personnes qui ouvrent le même projet au même moment. Chacune lit le titre initial, puis enregistre sa propre modification. Si la seconde écriture ne vérifie rien, elle écrase la première sans prévenir personne : c'est une **mise à jour perdue**.

Pour incrémenter un compteur, une écriture atomique comme `SET compteur = compteur + 1` règle le problème, car l'application ne recalcule pas la nouvelle valeur à partir d'une lecture périmée. Quand on modifie un texte, on recourt plutôt au **verrouillage optimiste** : la ligne porte un numéro de version que chaque écriture vérifie puis incrémente.

L'exemple suivant s'exécute directement sur le schéma initial : il simule deux lectures de la version 0, puis annule la modification du schéma à la fin.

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

La première écriture modifie une ligne, mais la seconde n'en modifie aucune puisque la version vaut déjà 1. L'application détecte alors le conflit, évite d'écraser la première modification et propose de relire le projet à jour. Comme une ligne supprimée renvoie elle aussi zéro modification, le code doit distinguer un conflit de version d'une absence de ligne selon le besoin.

## Adapter la transaction au moteur

Dans SQLite, `BEGIN IMMEDIATE` demande le droit d'écrire dès l'ouverture de la transaction. Si une autre écriture le détient déjà, la connexion attend selon sa configuration ou reçoit une erreur de verrouillage. Toutes les lectures dont dépend la décision d'écriture doivent se dérouler dans cette même transaction, et en cas de reprise, il faut relancer toute la séquence avec des données fraîches.

PostgreSQL fonctionne différemment et propose des niveaux d'isolation ainsi que des verrous par ligne. On y trouve par exemple `SELECT ... FOR UPDATE`, qui ne se transpose pas tel quel dans SQLite. Retiens qu'une transaction garantit l'atomicité, mais ne rend pas automatiquement sûre n'importe quelle suite de lectures et d'écritures.

Une règle comme "ne pas dépasser le nombre de places disponibles" dépend de plusieurs lignes à la fois. Un simple contrôle dans le formulaire ne suffit pas face à deux demandes simultanées : il faut une stratégie adaptée au moteur, combinant contrôle atomique ou verrouillage et gestion explicite du conflit. Pour vérifier tes choix, tu peux consulter les [garanties d'isolation de SQLite](https://www.sqlite.org/isolation.html) et le [contrôle de concurrence de PostgreSQL](https://www.postgresql.org/docs/current/mvcc.html).
