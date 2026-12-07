---
title: "Lire et joindre les données"
order: 2
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# Lire et joindre les données

Imagine une page de l'Atelier qui liste les projets actifs avec le nom de leur propriétaire. Le titre se trouve dans `projects`, mais le pseudonyme du propriétaire vit dans `members`. Dans ce chapitre, on commence par interroger une seule table, puis on apprend à relier plusieurs tables sans perdre au passage les membres qui n'ont encore créé aucun projet.

Toutes les requêtes qui suivent s'appuient sur le [jeu de données du cours](/sql-orm/#ressources) sans jamais le modifier, et conservent les noms anglais des tables et des colonnes.

## Sélectionner les colonnes utiles

`SELECT` indique les colonnes que tu veux récupérer et `FROM` précise la table à lire. Quant au mot-clé `AS`, il renomme une colonne uniquement dans le résultat affiché, sans toucher à la structure de la table.

```sql
SELECT id, title AS projet, status
FROM projects
ORDER BY id;
```

Cette requête renvoie les cinq projets de l'Atelier. Si `SELECT *` est pratique pour explorer rapidement une table dans un terminal, une page qui n'affiche que le titre et le statut a tout intérêt à demander uniquement ces colonnes, pour éviter de transférer des données inutiles.

En SQL, une **requête** décrit ce que tu veux obtenir, pas les étapes pour le calculer : le moteur choisit lui-même son plan d'exécution et les index à utiliser. En revanche, pour lire et comprendre le sens d'une requête, pense à cet ordre logique :

1. `FROM` et `JOIN` choisissent et rapprochent les lignes des tables concernées.
2. `WHERE` ne garde que les lignes qui respectent la condition.
3. `GROUP BY` regroupe les lignes et `HAVING` filtre ces groupes.
4. `SELECT` calcule et nomme les colonnes du résultat.
5. `ORDER BY` trie les lignes, puis `LIMIT` et `OFFSET` découpent la portion à renvoyer.

Le [chapitre sur les requêtes avancées](/sql-orm/04-sql-avance/) approfondit les regroupements et les calculs.

## Filtrer avec une condition explicite

`WHERE` ne garde que les lignes qui satisfont sa condition. Quand tu combines plusieurs critères avec `AND` et `OR`, souviens-toi que `AND` est prioritaire sur `OR` : ajoute toujours des parenthèses pour rendre ton intention évidente.

```sql
SELECT id, title
FROM projects
WHERE owner_id = 1
  AND (status = 'active' OR status = 'draft')
ORDER BY id;
```

On obtient `Carnet du dev` et `Synthé web`, les deux projets de theo. Sans les parenthèses, SQL regrouperait `owner_id = 1 AND status = 'active'` ensemble, puis ajouterait tous les projets en `draft` de n'importe quel propriétaire.

Trois opérateurs permettent d'écrire plus simplement les filtres les plus courants :

```sql
SELECT title FROM projects
WHERE status IN ('active', 'draft') ORDER BY id;

SELECT handle FROM members
WHERE id BETWEEN 2 AND 4 ORDER BY id;

SELECT title FROM projects
WHERE title LIKE '%web%' ORDER BY id;
```

La première requête écarte `Atlas sonore`, qui est archivé. La deuxième renvoie ada, bruno et chloe, car `BETWEEN` inclut ses deux bornes (2 et 4). Enfin, la troisième trouve `Synthé web` : dans un motif `LIKE`, `%` représente n'importe quelle suite de caractères, tandis que `_` correspond à un seul caractère.

Garde en tête que la gestion des majuscules et des accents dépend du SGBD et de ses réglages. Dans SQLite, l'opérateur `LIKE` par défaut ne gère pas les subtilités du français comme les accents : il ne suffit donc pas pour une vraie recherche plein texte.

## Reconnaître une absence de valeur

Dans `members`, la colonne `invited_by` vaut `NULL` quand personne n'est enregistré comme invitant. Cette absence de valeur n'a rien à voir avec un identifiant égal à `0` ou avec une chaîne vide.

```sql
SELECT handle FROM members WHERE invited_by = NULL;
SELECT handle FROM members WHERE invited_by IS NULL ORDER BY id;
SELECT handle FROM members WHERE invited_by <> 1 ORDER BY id;
```

La première requête ne renvoie rien, alors que la deuxième trouve bien theo et ines. Quant à la troisième, elle ne renvoie que chloe, invitée par ada (identifiant 2), et laisse de côté theo et ines.

Pourquoi ce résultat ? Parce qu'en SQL, toute comparaison classique avec `NULL` (`=` ou `<>`) donne un résultat inconnu, que `WHERE` rejette aussitôt. Si tu veux inclure aussi les membres sans invitant dans la troisième requête, il faut écrire `invited_by <> 1 OR invited_by IS NULL`. À l'inverse, pour ne garder que les lignes qui possèdent une valeur, on utilise `IS NOT NULL`.

## Trier avant de découper

Sans `ORDER BY`, la base peut renvoyer les lignes dans n'importe quel ordre. Même avec un tri, deux lignes peuvent partager la même date : quand la position exacte compte (par exemple pour une pagination), on ajoute donc une colonne unique comme `id` pour départager les égalités.

```sql
SELECT id, title, created_at
FROM projects
WHERE status = 'active'
ORDER BY created_at DESC, id DESC
LIMIT 2 OFFSET 0;
```

Cette requête renvoie `Éthique des données`, puis `Typographie variable`. Le mot-clé `DESC` trie du plus récent au plus ancien (du plus grand au plus petit), alors que `ASC`, appliqué par défaut, fait l'inverse. Ensuite, `LIMIT 2` ne garde que deux résultats et `OFFSET 0` démarre dès la première ligne.

Même avec un tri stable, les données peuvent changer entre deux appels : si un nouveau projet est ajouté pendant que l'utilisateur lit la page 1, un décalage par `OFFSET` risque de lui montrer un doublon sur la page 2. Le [chapitre sur la performance](/sql-orm/07-performance-et-concurrence/) montre comment éviter ce piège avec la pagination par curseur.

## Relier un projet à son propriétaire

Une **jointure** associe les lignes de deux tables à partir d'une condition commune. Ici, on relie chaque projet à son propriétaire en faisant correspondre la clé étrangère `projects.owner_id` à `members.id`.

```sql
SELECT p.title, m.handle AS owner
FROM projects AS p
JOIN members AS m ON m.id = p.owner_id
ORDER BY p.id;
```

Dans cette requête, `p` et `m` sont des alias temporaires pour `projects` et `members` : ils raccourcissent l'écriture et lèvent toute ambiguïté entre `p.id` et `m.id`. Le résultat contient cinq lignes, avec theo comme propriétaire des projets 1 et 3.

Écrit seul, `JOIN` est un raccourci pour `INNER JOIN`. Il ne conserve que les paires qui vérifient la condition `ON` : comme ines ne possède aucun projet, elle n'apparaît tout simplement pas dans le résultat.

## Garder aussi les membres sans projet

Si tu veux afficher tous les membres, y compris ceux qui n'ont encore créé aucun projet, il faut passer à `LEFT JOIN`. Il conserve chaque ligne de la table placée à gauche (`members`) et remplit les colonnes de droite (`projects`) avec `NULL` lorsqu'aucune correspondance n'existe.

```sql
SELECT m.handle, p.title
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
ORDER BY m.id, p.id;
```

On obtient six lignes : theo apparaît deux fois (une ligne par projet) et ines apparaît une fois avec `NULL` à la place du titre. Une jointure multiplie donc les lignes quand il y a plusieurs correspondances, au lieu d'empiler les projets dans une seule cellule.

Pour connaître le nombre de projets par membre, on regroupe ensuite ces lignes avec `GROUP BY`. Fais bien attention au choix de l'agrégat : `COUNT(p.id)` ne compte que les projets réellement présents, alors que `COUNT(*)` compte toutes les lignes du résultat intermédiaire.

```sql
SELECT m.handle, COUNT(p.id) AS project_count
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
GROUP BY m.id, m.handle
ORDER BY m.id;
```

On obtient bien `2, 1, 1, 1, 0` pour theo, ada, bruno, chloe et ines. Si on avait écrit `COUNT(*)`, ines afficherait `1` par erreur, puisque le `LEFT JOIN` a conservé sa ligne malgré l'absence de projet.

### Placer le filtre du bon côté

Quand tu veux compter uniquement les projets actifs tout en gardant chaque membre dans le résultat, la condition sur le statut doit se placer dans le `ON`, et non dans le `WHERE`.

```sql
SELECT m.handle, COUNT(p.id) AS active_count
FROM members AS m
LEFT JOIN projects AS p
  ON p.owner_id = m.id AND p.status = 'active'
GROUP BY m.id, m.handle
ORDER BY m.id;
```

On obtient ainsi `1, 1, 1, 0, 0`. Si la condition `p.status = 'active'` était placée dans `WHERE`, elle s'appliquerait après la jointure et éliminerait chloe et ines : pour ines, la comparaison porterait sur `NULL`, et pour chloe, son unique projet est archivé.

À l'inverse, pour repérer uniquement les membres qui n'ont aucun projet, on reprend le premier `LEFT JOIN` et on ajoute `WHERE p.id IS NULL`. Seule ines ressort alors du résultat.

## Traverser une table de liaison

Posséder un projet et y contribuer sont deux relations distinctes. Pour lister l'équipe d'un projet, on passe par la table de liaison `contributions`, qui relie chaque membre au projet tout en précisant son rôle.

```sql
SELECT m.handle, c.role
FROM contributions AS c
JOIN members AS m ON m.id = c.member_id
JOIN projects AS p ON p.id = c.project_id
WHERE p.id = 2
ORDER BY m.id;
```

Sur `Typographie variable`, theo intervient comme `dev`, ada comme `auteur` et chloe comme `design`. Comme ce rôle dépend du couple membre-projet, la même personne peut tout à fait occuper un autre rôle sur un autre projet.

Puisqu'un membre peut contribuer à plusieurs projets, une jointure peut le faire apparaître plusieurs fois. Si tu ne veux chaque contributeur qu'une seule fois, ajoute `SELECT DISTINCT m.id, m.handle` pour retirer les doublons. En revanche, n'utilise jamais `DISTINCT` comme rustine pour cacher une condition `ON` oubliée ou mal écrite.

## Lire un lien dans la même table

Quand une table fait référence à elle-même, on utilise une **auto-jointure** en lui donnant deux alias différents. Ici, `m` représente le membre et `inviter` désigne la personne qui l'a invité.

```sql
SELECT m.handle, inviter.handle AS invited_by
FROM members AS m
LEFT JOIN members AS inviter ON inviter.id = m.invited_by
ORDER BY m.id;
```

La requête montre que theo a invité ada et bruno, et qu'ada a ensuite invité chloe. Grâce au `LEFT JOIN`, theo et ines restent visibles même si personne ne les a invités.

## Conserver le côté droit ou les deux côtés

`RIGHT JOIN` fonctionne à l'inverse de `LEFT JOIN` : il conserve toutes les lignes de la table placée à droite. Si tu veux voir à la fois les membres qui ont parrainé quelqu'un et ceux qui n'ont encore invité personne, il suffit de conserver tous les invitants.

```sql
SELECT inviter.handle AS invitant, invited.handle AS invite
FROM members AS invited
RIGHT JOIN members AS inviter ON inviter.id = invited.invited_by
ORDER BY inviter.id, invited.id;
```

On obtient six lignes : theo apparaît face à ada puis bruno, ada face à chloe, tandis que bruno, chloe et ines apparaissent avec `NULL` dans la colonne `invite`. En pratique, inverser l'ordre des deux tables et écrire un `LEFT JOIN` donnerait exactement le même résultat, et c'est souvent plus naturel à lire.

Si tu veux conserver les lignes sans correspondance des deux côtés à la fois, utilise `FULL OUTER JOIN`. La requête suivante garde donc autant les invitants sans invité que les membres sans invitant renseigné.

```sql
SELECT invited.handle AS membre, inviter.handle AS invitant
FROM members AS invited
FULL OUTER JOIN members AS inviter ON inviter.id = invited.invited_by
ORDER BY COALESCE(invited.id, inviter.id), invited.id;
```

Les huit lignes rassemblent les trois paires d'invitation, les deux membres sans invitant et les trois invitants sans invité. Ines apparaît donc deux fois, mais dans deux rôles distincts : une fois comme membre sans invitant et une fois comme invitante sans invité, alors qu'elle n'a bien qu'une seule ligne dans `members`.

Ces deux jointures nécessitent [SQLite 3.39 ou plus récent](https://www.sqlite.org/releaselog/3_39_0.html), et fonctionnent donc sans souci avec la version 3.44 recommandée pour ce cours. Pour choisir la bonne jointure, demande-toi toujours quelles lignes sans correspondance tu veux garder dans le résultat.

## Produire toutes les combinaisons

Enfin, `CROSS JOIN` associe chaque ligne de la première table à toutes les lignes de la seconde, sans condition `ON`. Avec deux projets et deux étiquettes, il génère donc quatre combinaisons.

```sql
SELECT p.title, t.label
FROM projects AS p
CROSS JOIN tags AS t
WHERE p.id IN (1, 2) AND t.id IN (3, 4)
ORDER BY p.id, t.id;
```

Chaque projet ressort ainsi associé à `audio`, puis à `web`. Ce produit cartésien ne reflète cependant pas les vraies étiquettes attribuées aux projets (pour les lire, il faut passer par `project_tags`). Si tu veux revoir les règles de chaque jointure en détail, consulte la [référence SQLite de `SELECT`](https://www.sqlite.org/lang_select.html).
