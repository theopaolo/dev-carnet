---
title: "Structurer les requêtes SQL"
order: 4
niveau: fondamental
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Structurer les requêtes SQL

**Question du chapitre : comment produire des comptes, des recherches d'absence et des comparaisons directement dans la base avec SQL ?**

Une page de synthèse de l'Atelier compte les contributions, repère les membres sans projet et compare les arrivées dans le temps. SQL permet de produire ces résultats dans la base, sans charger toutes les lignes pour les parcourir dans le code.

Les premiers exemples prolongent les [lectures et jointures](/sql-orm/02-lire-et-joindre/). Les fenêtres et la récursivité constituent un approfondissement. Chaque exemple repart du jeu de données initial.

## Résumer des lignes avec les agrégats

Un **agrégat** calcule une valeur à partir de plusieurs lignes. `COUNT(*)` compte les lignes, `COUNT(colonne)` compte les valeurs présentes et `COUNT(DISTINCT colonne)` compte les valeurs distinctes présentes.

```sql
SELECT COUNT(*) AS projects,
       COUNT(DISTINCT owner_id) AS owners,
       MIN(created_at) AS first_project,
       MAX(created_at) AS last_project
FROM projects;
```

On obtient cinq projets et quatre propriétaires. Les fonctions `SUM` et `AVG` calculent une somme et une moyenne. Comme `MIN` et `MAX`, elles ignorent les valeurs `NULL`. Sur un ensemble vide, `COUNT` renvoie 0, tandis que `SUM` et `AVG` renvoient `NULL`. La [référence des agrégats SQLite](https://www.sqlite.org/lang_aggfunc.html) précise ces résultats.

### Former puis filtrer les groupes

`GROUP BY` forme un groupe par combinaison de valeurs. `HAVING` filtre ces groupes après le calcul des agrégats, tandis que `WHERE` filtre les lignes avant le regroupement.

```sql
SELECT p.title, COUNT(c.member_id) AS contributors
FROM projects AS p
JOIN contributions AS c ON c.project_id = p.id
WHERE p.status = 'active'
GROUP BY p.id, p.title
HAVING COUNT(c.member_id) >= 2
ORDER BY contributors DESC, p.id;
```

`Typographie variable` compte trois contributeurs. `Carnet du dev` et `Éthique des données` en comptent deux chacun. Toutes les colonnes sélectionnées hors agrégat figurent ici dans `GROUP BY`, ce qui évite de demander un titre arbitraire pour un groupe.

Pour compter les statuts dans une seule lecture, `SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END)` compte les projets actifs. SQLite et PostgreSQL acceptent aussi `COUNT(*) FILTER (WHERE status = 'active')`.

## Demander si une ligne existe

Une **sous-requête** est une requête utilisée dans une autre requête. `EXISTS` vérifie si elle produit au moins une ligne. Avec `NOT EXISTS`, on cherche les membres sans contribution.

```sql
SELECT m.handle
FROM members AS m
WHERE NOT EXISTS (
  SELECT 1 FROM contributions AS c WHERE c.member_id = m.id
)
ORDER BY m.id;
```

Le résultat contient ines. La sous-requête est corrélée, car sa condition utilise `m.id`, une colonne de la requête extérieure. Le moteur choisit son plan d'exécution. Cette écriture ne signifie pas qu'une nouvelle requête réseau part pour chaque membre.

### Éviter le piège de `NOT IN` avec `NULL`

Les deux lectures suivantes cherchent les membres qui n'ont invité personne.

```sql
SELECT handle FROM members
WHERE id NOT IN (SELECT invited_by FROM members);

SELECT m.handle FROM members AS m
WHERE NOT EXISTS (
  SELECT 1 FROM members AS invited WHERE invited.invited_by = m.id
)
ORDER BY m.id;
```

La première ne renvoie rien, car la sous-requête contient `NULL`. Pour un identifiant absent de la liste, le test reste inconnu. La seconde renvoie bruno, chloe et ines. `NOT IN` convient quand l'absence de `NULL` est garantie. `NOT EXISTS` exprime directement l'absence de correspondance. La [référence des expressions SQLite](https://www.sqlite.org/lang_expr.html) détaille cette logique.

## Nommer une étape avec `WITH`

Une **CTE** donne un nom à un résultat intermédiaire pendant une instruction. Ici, `counts` compte les contributions par membre, y compris zéro. La requête suivante compare chaque nombre à la moyenne de tous les membres.

```sql
WITH counts AS (
  SELECT m.id, m.handle, COUNT(c.project_id) AS total
  FROM members AS m
  LEFT JOIN contributions AS c ON c.member_id = m.id
  GROUP BY m.id, m.handle
)
SELECT handle, total
FROM counts
WHERE total > (SELECT AVG(total) FROM counts)
ORDER BY total DESC, id;
```

On obtient theo avec quatre contributions. La moyenne est de deux, soit dix contributions pour cinq membres. Une CTE améliore ici la lecture. Sa présence ne garantit ni un stockage temporaire ni un gain de performance.

## Calculer une valeur d'affichage

`CASE` choisit une valeur selon une condition. `COALESCE` renvoie le premier argument différent de `NULL`, ce qui permet d'afficher un texte quand aucun invitant n'est enregistré.

```sql
SELECT m.handle,
       CASE WHEN m.invited_by IS NULL
         THEN 'sans invitant' ELSE 'invité' END AS origin,
       COALESCE(inviter.handle, 'aucun') AS inviter
FROM members AS m
LEFT JOIN members AS inviter ON inviter.id = m.invited_by
ORDER BY m.id;
```

Pour theo et ines, `origin` vaut `sans invitant` et `inviter` vaut `aucun`. La base conserve `NULL`, car ce texte n'existe que dans le résultat. `NULLIF(a, b)` renvoie `NULL` quand les deux valeurs sont égales, sinon `a`. Un dénominateur écrit `NULLIF(total, 0)` permet de produire `NULL` au lieu d'une division par zéro.

SQLite propose aussi `iif(condition, valeur_si_vrai, valeur_si_faux)`. L'expression `iif(invited_by IS NULL, 'sans invitant', 'invité')` exprime le même choix que le `CASE` ci-dessus. `CASE` reste l'écriture commune aux moteurs du cours.

Un calcul de proportion demande aussi de contrôler ses types. Dans SQLite et PostgreSQL, `1 / 2` vaut zéro, car les deux opérandes sont entières. `100.0 * 1 / 2` vaut 50. Le nombre à virgule impose ici une division non entière.

### Manipuler du texte et des dates

```sql
SELECT handle || ' <' || email || '>' AS contact,
       substr(created_at, 1, 10) AS signup_day,
       strftime('%Y-%m', created_at) AS signup_month
FROM members
ORDER BY id;
```

`||` concatène les textes et `substr` en extrait une partie. `trim` retire les espaces aux extrémités, tandis que `lower` et `upper` changent la casse selon les capacités du moteur.

Comme SQLite ne possède pas de type date dédié, le cours stocke des textes au même format pour que les dates soient comparables. `date(created_at)` extrait le jour et `julianday(fin) - julianday(debut)` calcule un écart en jours. Les [fonctions de date SQLite](https://www.sqlite.org/lang_datefunc.html) précisent les formats acceptés. On évite de mélanger texte local, UTC et horodatage Unix sans conversion explicite.

### Concaténer même quand une valeur manque

Avec `||`, un opérande `NULL` rend toute la concaténation `NULL`. Les fonctions `concat` et `concat_ws` ignorent les valeurs absentes. La seconde ajoute un séparateur entre les valeurs présentes.

```sql
SELECT m.handle || ' / ' || inviter.handle AS avec_operateur,
       concat_ws(' / ', m.handle, inviter.handle) AS avec_separateur,
       concat(m.handle, ' / ', inviter.handle) AS avec_concat
FROM members AS m
LEFT JOIN members AS inviter ON inviter.id = m.invited_by
WHERE m.id IN (1, 2)
ORDER BY m.id;
```

Pour theo, la première colonne vaut `NULL`, la deuxième `theo` et la troisième `theo / `. Dans cette dernière, le séparateur est un argument présent, donc `concat` le conserve. Pour ada, les trois colonnes valent `ada / theo`.

### Trier le texte réuni par un agrégat

`string_agg` rassemble les valeurs d'un groupe dans un texte. Le `ORDER BY` à l'intérieur de la fonction détermine leur ordre, indépendamment de l'ordre des lignes finales.

```sql
SELECT p.id, p.title,
       string_agg(m.handle, ', ' ORDER BY m.handle) AS contributeurs
FROM projects AS p
LEFT JOIN contributions AS c ON c.project_id = p.id
LEFT JOIN members AS m ON m.id = c.member_id
GROUP BY p.id, p.title
ORDER BY p.id;
```

Pour le projet 2, la liste vaut `ada, chloe, theo`. Un projet sans contributeur conserverait sa ligne avec une liste `NULL`. `concat`, `concat_ws`, `string_agg` et le tri interne d'un agrégat sont disponibles depuis [SQLite 3.44](https://www.sqlite.org/releaselog/3_44_0.html). Dans une version plus ancienne, `group_concat` réunit les valeurs sans garantir leur ordre avec cette syntaxe.

### Préciser les règles de recherche du texte

La **collation** définit comment comparer et trier du texte. Dans la configuration ordinaire de SQLite, `LIKE` ignore la casse des lettres ASCII, mais `'é' LIKE 'É'` reste faux. `lower` et `upper` intégrés ne fournissent pas non plus une conversion complète de toutes les écritures Unicode.

`GLOB` distingue la casse. Ses motifs utilisent `*` pour une suite de caractères et `?` pour un seul caractère.

```sql
SELECT title FROM projects WHERE title GLOB 'A*' ORDER BY id;
SELECT title FROM projects WHERE title GLOB 'a*' ORDER BY id;
```

La première lecture trouve `Atlas sonore`, la seconde ne trouve rien. `REGEXP` désigne un autre mécanisme, celui des expressions régulières. SQLite reconnaît cet opérateur, mais son exécution exige qu'une fonction `regexp` ait été ajoutée à la connexion. Un outil `sqlite3` peut la fournir alors que `node:sqlite` ne la fournit pas par défaut. Le motif et la bibliothèque doivent donc être vérifiés avant de déplacer une requête entre les deux. La [référence des expressions SQLite](https://www.sqlite.org/lang_expr.html) décrit ces différences.

### Définir les bornes d'une période

Les modificateurs des fonctions de date s'appliquent dans l'ordre indiqué. On peut ajouter une durée ou revenir au début d'un mois.

```sql
SELECT date('2026-02-05 16:00:00', '+7 days') AS une_semaine_apres,
       date('2026-02-05', 'start of month') AS debut_mois,
       date('2026-02-05', 'start of month', '+1 month', '-1 day') AS fin_mois,
       julianday('2026-02-12') - julianday('2026-02-05') AS jours;

SELECT id, title
FROM projects
WHERE created_at >= '2026-04-01 00:00:00'
  AND created_at < '2026-05-01 00:00:00'
ORDER BY created_at, id;
```

La première instruction donne `2026-02-12`, `2026-02-01`, `2026-02-28` et 7. La seconde trouve les projets 4 et 5. La borne de fin exclusive inclut toutes les heures d'avril, sans inventer une dernière fraction de seconde à 23 h 59.

Le jeu d'essai conserve les dates en UTC. `datetime('now')` produit aussi une heure UTC, tandis que le modificateur `localtime` utilise le fuseau de la machine. On réserve cette conversion à un besoin d'affichage défini. Une requête exécutée sur deux machines ne doit pas changer de période parce que leurs fuseaux diffèrent.

## Combiner plusieurs résultats

Les opérateurs d'ensemble combinent des lignes. Les deux côtés doivent renvoyer le même nombre de colonnes, avec des valeurs comparables. Une jointure, elle, rapproche les colonnes de plusieurs tables.

```sql
SELECT member_id FROM contributions WHERE project_id = 1
INTERSECT
SELECT member_id FROM contributions WHERE project_id = 2
ORDER BY member_id;
```

Les membres 1 et 2 contribuent aux deux projets. En remplaçant `INTERSECT` par `UNION`, on obtient les membres 1, 2 et 4, sans doublon. `UNION ALL` conserve les cinq lignes des deux lectures, doublons compris. `EXCEPT` garde les valeurs du premier résultat absentes du second. Ici, le projet 1 n'a aucun contributeur absent du projet 2, donc le résultat est vide.

## Approfondir avec les fenêtres

Une **fonction de fenêtre** ajoute un calcul à chaque ligne sans réduire le résultat à une ligne par groupe. La clause `OVER` décrit les lignes concernées.

```sql
SELECT handle, created_at,
       COUNT(*) OVER (
         ORDER BY created_at, id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS signups_so_far,
       LAG(handle) OVER (ORDER BY created_at, id) AS previous_member,
       LEAD(handle) OVER (ORDER BY created_at, id) AS next_member
FROM members
ORDER BY created_at, id;
```

Le cumul passe de 1 à 5. `LAG` lit la ligne précédente, donc sa première valeur est `NULL`. `LEAD` lit la suivante, donc sa dernière valeur est `NULL`. Le cadre `ROWS` exprime un calcul ligne par ligne, et `id` départage les dates égales. `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` couvrirait trois lignes au plus, pas nécessairement trois mois.

### Numéroter à l'intérieur d'un groupe

```sql
WITH ranked AS (
  SELECT project_id, member_id, since,
         ROW_NUMBER() OVER (
           PARTITION BY project_id ORDER BY since, member_id
         ) AS position
  FROM contributions
)
SELECT project_id, member_id, since
FROM ranked WHERE position = 1 ORDER BY project_id;
```

On obtient le premier contributeur de chaque projet, soit les membres `1, 2, 1, 4, 3`. `PARTITION BY` recommence le numérotage pour chaque projet. `ROW_NUMBER` attribue un numéro distinct, tandis que `RANK` donne le même rang aux ex æquo puis saute des positions. `DENSE_RANK` conserve les ex æquo sans laisser de trous. La [documentation des fenêtres SQLite](https://www.sqlite.org/windowfunctions.html) détaille leurs cadres.

### Classer des résultats avec des ex æquo

Pour voir la différence entre les rangs, on classe les projets selon leur nombre de contributions. Trois projets ont chacun deux contributeurs.

```sql
WITH counts AS (
  SELECT p.id, COUNT(c.member_id) AS total
  FROM projects AS p
  LEFT JOIN contributions AS c ON c.project_id = p.id
  GROUP BY p.id
)
SELECT id, total,
       ROW_NUMBER() OVER (ORDER BY total DESC, id) AS numero,
       RANK() OVER (ORDER BY total DESC) AS rang,
       DENSE_RANK() OVER (ORDER BY total DESC) AS rang_dense
FROM counts
ORDER BY total DESC, id;
```

| Projet | Contributions | Numéro | Rang | Rang dense |
| --- | --- | --- | --- | --- |
| 2 | 3 | 1 | 1 | 1 |
| 1 | 2 | 2 | 2 | 2 |
| 4 | 2 | 3 | 2 | 2 |
| 5 | 2 | 4 | 2 | 2 |
| 3 | 1 | 5 | 5 | 3 |

Le tri des deux fonctions de rang porte seulement sur `total`, afin de conserver les égalités. Pour `ROW_NUMBER`, `id` départage les projets. L'ordre extérieur rend aussi l'affichage déterministe.

### Calculer une moyenne mobile

Une fenêtre peut porter sur un agrégat déjà calculé. Ici, on compte les contributions par mois avant de calculer leur moyenne sur la ligne courante et les deux précédentes.

```sql
WITH monthly AS (
  SELECT substr(since, 1, 7) AS mois, COUNT(*) AS total
  FROM contributions
  GROUP BY substr(since, 1, 7)
)
SELECT mois, total,
       ROUND(AVG(total) OVER (
         ORDER BY mois ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       ), 2) AS moyenne_mobile
FROM monthly
ORDER BY mois;
```

Les comptes mensuels valent `1, 3, 1, 4, 1`, et les moyennes successives sont `1`, `2`, `1,67`, `2,67` et `2`. Les premières fenêtres contiennent seulement une ou deux lignes. Si un mois n'avait aucune contribution, il serait absent de la CTE. Une moyenne sur trois mois calendaires demanderait alors de construire aussi ces mois manquants avec un compte à zéro.

## Approfondir avec une CTE récursive

Une CTE récursive part d'un résultat initial, puis cherche les lignes suivantes à partir de celles déjà trouvées. Pour les invitations, on part de theo et on suit `invited_by`.

```sql
WITH RECURSIVE invitations AS (
  SELECT id, handle, 0 AS depth, '/' || id || '/' AS path
  FROM members WHERE id = 1
  UNION ALL
  SELECT m.id, m.handle, i.depth + 1, i.path || m.id || '/'
  FROM members AS m
  JOIN invitations AS i ON m.invited_by = i.id
  WHERE i.depth < 10
    AND instr(i.path, '/' || m.id || '/') = 0
)
SELECT handle, depth FROM invitations ORDER BY depth, id;
```

Le résultat contient theo au niveau 0, ada et bruno au niveau 1, puis chloe au niveau 2. Le chemin empêche de revisiter un membre. La limite de dix liens borne le parcours et tronquerait une chaîne plus profonde. La clé étrangère vérifie l'existence d'un invitant, mais elle n'interdit pas les cycles. La [référence SQLite de `WITH`](https://www.sqlite.org/lang_with.html) présente d'autres parcours récursifs.

## Donner un nom durable à une lecture

Une **vue** conserve la définition d'une requête dans le schéma. Elle se relit comme une table, mais une vue ordinaire ne stocke pas le résultat de cette lecture.

```sql
CREATE VIEW active_projects AS
SELECT id, title, owner_id FROM projects WHERE status = 'active';

SELECT title FROM active_projects ORDER BY id;

DROP VIEW active_projects;
```

La lecture renvoie les projets 1, 2 et 5, puis la dernière instruction retire seulement la vue. Une vue matérialisée conserve, elle, un résultat qu'il faut actualiser. SQLite ne fournit pas d'instruction native `CREATE MATERIALIZED VIEW`. Sa [référence de `CREATE VIEW`](https://www.sqlite.org/lang_createview.html) décrit les vues ordinaires.

Une vue ordinaire ne met pas les résultats en cache, donc son nom ne garantit aucun gain de vitesse. Dans SQLite, elle est aussi en lecture seule. Pour traduire une écriture sur une vue en écritures sur ses tables, il faut définir un **trigger**, ou déclencheur, `INSTEAD OF`. PostgreSQL accepte au contraire certaines écritures sur des vues simples, selon leur définition.

SQLite ne propose pas `CREATE OR REPLACE VIEW`. Une modification de définition passe par `DROP VIEW`, puis par une nouvelle création, en tenant compte des objets et requêtes qui utilisent la vue.

## À retenir

1. En SQL, `WHERE` filtre les lignes avant le regroupement, tandis que `HAVING` filtre les groupes après le calcul des agrégats.
2. Pour chercher une absence de correspondance, `NOT EXISTS` est plus sûr que `NOT IN`, qui ne renvoie aucune ligne dès que sa sous-requête contient `NULL`.
3. Une fonction de fenêtre ajoute un calcul à chaque ligne sans réduire le résultat, alors qu'un agrégat avec `GROUP BY` produit une ligne par groupe.
