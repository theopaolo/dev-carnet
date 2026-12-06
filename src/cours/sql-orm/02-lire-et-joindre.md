---
title: "Lire et joindre les données"
order: 2
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Lire et joindre les données

**Question du chapitre : comment lire et relier des tables sans perdre les lignes qui n'ont pas de correspondance ?**

Une page de l'Atelier affiche les projets actifs avec le nom de leur propriétaire. Le titre se trouve dans `projects`, le nom dans `members`. On commence par lire une table, puis on relie les deux sans perdre les membres qui n'ont encore aucun projet.

Les exemples utilisent le [jeu de données du cours](/sql-orm/#ressources). Ils ne modifient aucune donnée. Les intitulés anglais des colonnes restent identiques dans tous les chapitres.

## Sélectionner les colonnes utiles

`SELECT` indique les colonnes à renvoyer et `FROM` la table à lire. `AS` donne un nom à une colonne du résultat, sans renommer la colonne dans la base.

```sql
SELECT id, title AS projet, status
FROM projects
ORDER BY id;
```

Le résultat contient cinq projets. `SELECT *` conviendrait pour explorer la table, mais une page qui affiche seulement un titre et un statut gagne à demander ces colonnes explicitement.

Une **requête** décrit le résultat souhaité. Le moteur choisit comment le produire, notamment les index et l'ordre des opérations. L'ordre suivant aide à comprendre le sens d'une lecture, sans décrire son plan physique exact.

1. `FROM` et `JOIN` désignent les lignes à rapprocher.
2. `WHERE` garde les lignes qui vérifient la condition.
3. `GROUP BY` forme les groupes et `HAVING` les filtre.
4. `SELECT` calcule les colonnes du résultat.
5. `ORDER BY` trie, puis `LIMIT` et `OFFSET` découpent le résultat.

Le [chapitre sur les requêtes avancées](/sql-orm/04-sql-avance/) reprend les groupes et les calculs.

## Filtrer avec une condition explicite

`WHERE` ne conserve que les lignes pour lesquelles sa condition est vraie. On combine les conditions avec `AND` et `OR`. Comme `AND` est prioritaire sur `OR`, les parenthèses rendent le regroupement voulu visible.

```sql
SELECT id, title
FROM projects
WHERE owner_id = 1
  AND (status = 'active' OR status = 'draft')
ORDER BY id;
```

On obtient `Carnet du dev` et `Synthé web`, les deux projets de theo. Sans les parenthèses, une autre combinaison de `AND` et `OR` pourrait inclure les brouillons d'autres propriétaires.

Les opérateurs suivants raccourcissent des conditions fréquentes.

```sql
SELECT title FROM projects
WHERE status IN ('active', 'draft') ORDER BY id;

SELECT handle FROM members
WHERE id BETWEEN 2 AND 4 ORDER BY id;

SELECT title FROM projects
WHERE title LIKE '%web%' ORDER BY id;
```

La première requête exclut `Atlas sonore`, qui est archivé. La deuxième renvoie ada, bruno et chloe, car `BETWEEN` inclut ses deux bornes. La troisième renvoie `Synthé web`, car `%` accepte une suite quelconque de caractères. Dans un motif `LIKE`, `_` accepte exactement un caractère.

La comparaison des majuscules et des accents dépend du moteur et de sa configuration. Le `LIKE` intégré à SQLite ne fournit pas, à lui seul, une recherche linguistique complète en français.

## Reconnaître une absence de valeur

Dans `members`, `invited_by` vaut `NULL` quand aucun membre invitant n'est enregistré. Cette absence diffère d'un identifiant égal à zéro ou d'une chaîne vide.

```sql
SELECT handle FROM members WHERE invited_by = NULL;
SELECT handle FROM members WHERE invited_by IS NULL ORDER BY id;
SELECT handle FROM members WHERE invited_by <> 1 ORDER BY id;
```

Alors que la première requête ne renvoie rien, la deuxième trouve theo et ines. La troisième renvoie seulement chloe, dont l'invitante est ada, d'identifiant 2.

Une comparaison ordinaire avec `NULL` produit une valeur inconnue, que `WHERE` écarte. Pour inclure aussi les membres sans invitant, la troisième condition devient `invited_by <> 1 OR invited_by IS NULL`. Pour chercher une valeur présente, on utilise `IS NOT NULL`.

## Trier avant de découper

Sans `ORDER BY`, l'ordre des lignes n'est pas garanti. Un tri peut encore comporter des égalités, donc on ajoute une clé unique quand la position exacte compte.

```sql
SELECT id, title, created_at
FROM projects
WHERE status = 'active'
ORDER BY created_at DESC, id DESC
LIMIT 2 OFFSET 0;
```

On obtient `Éthique des données`, puis `Typographie variable`. `DESC` trie du plus grand au plus petit, tandis que `ASC`, la valeur par défaut, fait l'inverse. `LIMIT 2` conserve deux lignes et `OFFSET 0` n'en saute aucune.

Un tri stable ne fige pas les données entre deux requêtes. Une insertion peut décaler une page suivante. Le [chapitre sur la performance](/sql-orm/07-performance-et-concurrence/) présente la pagination par curseur.

## Relier un projet à son propriétaire

Une **jointure** rapproche les lignes de deux tables selon une condition. Ici, la clé étrangère `projects.owner_id` référence `members.id`.

```sql
SELECT p.title, m.handle AS owner
FROM projects AS p
JOIN members AS m ON m.id = p.owner_id
ORDER BY p.id;
```

`p` et `m` sont des alias de tables, valables dans cette requête. Ils permettent de distinguer `p.id` et `m.id`. Le résultat comporte cinq lignes, avec theo comme propriétaire des projets 1 et 3.

`JOIN`, écrit seul, signifie `INNER JOIN`. Il garde les paires qui vérifient `ON`. Il ne produit aucune ligne pour ines, qui ne possède aucun projet.

## Garder aussi les membres sans projet

`LEFT JOIN` conserve chaque ligne de la table placée à gauche. Quand aucun projet ne correspond, SQLite remplit les colonnes de droite avec `NULL`.

```sql
SELECT m.handle, p.title
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
ORDER BY m.id, p.id;
```

Le résultat contient six lignes. Theo apparaît deux fois, une fois par projet, et ines apparaît une fois avec un titre absent. La jointure ne fabrique pas une liste de projets dans une seule cellule.

Pour obtenir un nombre par membre, on regroupe les lignes. `COUNT(p.id)` compte les identifiants présents, alors que `COUNT(*)` compte toutes les lignes du résultat intermédiaire.

```sql
SELECT m.handle, COUNT(p.id) AS project_count
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
GROUP BY m.id, m.handle
ORDER BY m.id;
```

Les nombres sont `2, 1, 1, 1, 0` pour theo, ada, bruno, chloe et ines. Avec `COUNT(*)`, ines aurait 1, car la jointure conserve sa ligne même sans projet.

### Placer le filtre du bon côté

Pour compter les projets actifs de tous les membres, la condition sur le statut appartient à `ON`.

```sql
SELECT m.handle, COUNT(p.id) AS active_count
FROM members AS m
LEFT JOIN projects AS p
  ON p.owner_id = m.id AND p.status = 'active'
GROUP BY m.id, m.handle
ORDER BY m.id;
```

On obtient `1, 1, 1, 0, 0`. Si la condition `p.status = 'active'` se trouvait dans `WHERE`, chloe et ines disparaîtraient. Pour ines, la comparaison porterait sur `NULL`. Pour chloe, le seul projet est archivé.

Pour chercher uniquement les membres sans projet, on conserve le premier `LEFT JOIN` et on ajoute `WHERE p.id IS NULL`. Le résultat contient ines.

## Traverser une table de liaison

Le propriétaire d'un projet et ses contributeurs sont deux liens différents. La table `contributions` relie un membre à un projet et porte son rôle dans ce projet.

```sql
SELECT m.handle, c.role
FROM contributions AS c
JOIN members AS m ON m.id = c.member_id
JOIN projects AS p ON p.id = c.project_id
WHERE p.id = 2
ORDER BY m.id;
```

Pour `Typographie variable`, theo intervient comme `dev`, ada comme `auteur` et chloe comme `design`. Le rôle appartient au couple membre-projet. Il ne décrit pas le membre dans tous les projets.

Une jointure peut produire plusieurs lignes par membre. `SELECT DISTINCT m.id, m.handle` supprime les doublons du résultat si la question demande une seule occurrence de chaque contributeur. On évite cependant de l'ajouter pour masquer une condition `ON` manquante.

## Lire un lien dans la même table

Une auto-jointure donne deux alias à la même table. Le premier représente le membre, le second la personne qui l'a invité.

```sql
SELECT m.handle, inviter.handle AS invited_by
FROM members AS m
LEFT JOIN members AS inviter ON inviter.id = m.invited_by
ORDER BY m.id;
```

Le résultat indique que theo a invité ada et bruno, puis qu'ada a invité chloe. Grâce au `LEFT JOIN`, theo et ines apparaissent aussi, sans invitant enregistré.

## Conserver le côté droit ou les deux côtés

`RIGHT JOIN` conserve toutes les lignes de la table placée à droite. Pour voir les membres qui ont invité quelqu'un et ceux qui n'ont invité personne, on conserve ici le rôle d'invitant.

```sql
SELECT inviter.handle AS invitant, invited.handle AS invite
FROM members AS invited
RIGHT JOIN members AS inviter ON inviter.id = invited.invited_by
ORDER BY inviter.id, invited.id;
```

On obtient six lignes. Theo apparaît avec ada puis bruno, et ada avec chloe. Bruno, chloe et ines apparaissent aussi, chacun avec un invité absent. Inverser les tables et écrire un `LEFT JOIN` donnerait le même résultat.

`FULL OUTER JOIN` conserve les lignes sans correspondance des deux côtés. La requête suivante garde donc aussi les membres sans invitant renseigné.

```sql
SELECT invited.handle AS membre, inviter.handle AS invitant
FROM members AS invited
FULL OUTER JOIN members AS inviter ON inviter.id = invited.invited_by
ORDER BY COALESCE(invited.id, inviter.id), invited.id;
```

Les huit lignes comprennent trois paires d'invitation, deux membres sans invitant et trois invitants sans invité. Ines apparaît dans deux rôles différents, une fois comme membre sans invitant et une fois comme invitante sans invité. Il ne s'agit pas de deux lignes différentes dans la table.

Ces deux variantes demandent [SQLite 3.39 ou plus récent](https://www.sqlite.org/releaselog/3_39_0.html). Elles sont donc disponibles dans la version 3.44 minimale utilisée par le cours. Le choix dépend des lignes que la question demande de conserver, pas du nom des tables.

## Produire toutes les combinaisons

`CROSS JOIN` produit une ligne pour chaque combinaison des deux côtés. Avec deux projets et deux étiquettes, on obtient quatre possibilités.

```sql
SELECT p.title, t.label
FROM projects AS p
CROSS JOIN tags AS t
WHERE p.id IN (1, 2) AND t.id IN (3, 4)
ORDER BY p.id, t.id;
```

Chaque titre apparaît avec `audio`, puis avec `web`. Ces combinaisons ne décrivent pas les étiquettes enregistrées des projets. Pour lire celles-ci, il faut traverser `project_tags`. La [référence SQLite de `SELECT`](https://www.sqlite.org/lang_select.html) détaille les conditions et la conservation des lignes pour chaque jointure.

## À retenir

1. Une comparaison ordinaire avec `NULL` produit une valeur inconnue, donc on cherche une valeur absente avec `IS NULL` et jamais avec `= NULL`.
2. `JOIN` garde seulement les lignes qui ont une correspondance, alors que `LEFT JOIN` conserve chaque ligne de la table de gauche et remplit les colonnes manquantes avec `NULL`.
3. Avec un `LEFT JOIN`, une condition sur la table de droite placée dans `WHERE` retire les lignes sans correspondance, et elle doit aller dans `ON` pour les conserver.
