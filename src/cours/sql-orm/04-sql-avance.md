---
title: "Structurer les requêtes SQL"
order: 4
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# Structurer les requêtes SQL

Pour afficher une page de synthèse dans l'Atelier, il faut compter les contributions, repérer les membres qui n'ont encore rejoint aucun projet et suivre l'évolution des inscriptions dans le temps. SQL sait calculer tout cela directement dans la base, ce qui t'évite de charger toutes les lignes en mémoire pour les parcourir en JavaScript.

Les premières sections prolongent le chapitre sur les [lectures et jointures](/sql-orm/02-lire-et-joindre/), tandis que les fonctions de fenêtre et les requêtes récursives vont un cran plus loin. Tous les exemples repartent du jeu de données initial.

## Résumer des lignes avec les agrégats

Une fonction d'**agrégat** résume plusieurs lignes en une seule valeur : `COUNT(*)` compte toutes les lignes, `COUNT(colonne)` ne compte que les valeurs non nulles et `COUNT(DISTINCT colonne)` élimine les doublons.

```sql
SELECT COUNT(*) AS projects,
       COUNT(DISTINCT owner_id) AS owners,
       MIN(created_at) AS first_project,
       MAX(created_at) AS last_project
FROM projects;
```

Cette requête renvoie cinq projets et quatre propriétaires. De la même façon, `SUM` calcule une somme et `AVG` une moyenne, en ignorant les valeurs `NULL` tout comme `MIN` et `MAX`. En revanche, sur un ensemble vide, `COUNT` renvoie `0`, alors que `SUM` et `AVG` renvoient `NULL` (voir la [référence des agrégats SQLite](https://www.sqlite.org/lang_aggfunc.html)).

### Former puis filtrer les groupes

`GROUP BY` rassemble les lignes qui partagent les mêmes valeurs. Pour filtrer, `WHERE` s'applique avant le regroupement sur les lignes d'origine, tandis que `HAVING` filtre les groupes une fois les agrégats calculés.

```sql
SELECT p.title, COUNT(c.member_id) AS contributors
FROM projects AS p
JOIN contributions AS c ON c.project_id = p.id
WHERE p.status = 'active'
GROUP BY p.id, p.title
HAVING COUNT(c.member_id) >= 2
ORDER BY contributors DESC, p.id;
```

On obtient trois contributeurs pour `Typographie variable`, puis deux chacun pour `Carnet du dev` et `Éthique des données`. Remarque que toutes les colonnes affichées hors agrégat apparaissent dans `GROUP BY`, ce qui évite au moteur de choisir un titre arbitraire pour représenter le groupe.

Si tu veux compter plusieurs statuts en une seule requête, tu peux écrire `SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END)`, ou utiliser la syntaxe plus concise `COUNT(*) FILTER (WHERE status = 'active')`, acceptée par SQLite comme par PostgreSQL.

## Demander si une ligne existe

Une **sous-requête** est une requête imbriquée dans une autre. L'opérateur `EXISTS` vérifie simplement si elle renvoie au moins une ligne, ce qui permet avec `NOT EXISTS` de trouver les membres qui n'ont aucune contribution.

```sql
SELECT m.handle
FROM members AS m
WHERE NOT EXISTS (
  SELECT 1 FROM contributions AS c WHERE c.member_id = m.id
)
ORDER BY m.id;
```

Ici, seule `ines` ressort. On dit que la sous-requête est _corrélée_ parce que sa condition s'appuie sur `m.id`, qui vient de la requête extérieure. Ne crains pas pour autant une avalanche d'appels réseau : c'est le moteur qui choisit le plan d'exécution le plus adapté en interne.

### Éviter le piège de `NOT IN` avec `NULL`

Les deux requêtes suivantes cherchent toutes les deux les membres qui n'ont invité personne, mais une seule donne la bonne réponse.

```sql
SELECT handle FROM members
WHERE id NOT IN (SELECT invited_by FROM members);

SELECT m.handle FROM members AS m
WHERE NOT EXISTS (
  SELECT 1 FROM members AS invited WHERE invited.invited_by = m.id
)
ORDER BY m.id;
```

La première ne renvoie aucune ligne, parce que la colonne `invited_by` contient des `NULL` : en SQL, comparer un identifiant à une liste qui contient `NULL` donne un résultat inconnu, jamais vrai. La seconde renvoie bien `bruno`, `chloe` et `ines`. Réserve donc `NOT IN` aux cas où l'absence de `NULL` est certaine, et préfère `NOT EXISTS` dès que tu veux tester l'absence de correspondance (voir la [référence des expressions SQLite](https://www.sqlite.org/lang_expr.html)).

## Nommer une étape avec `WITH`

Une **CTE** (pour _Common Table Expression_) nomme un résultat intermédiaire le temps d'une seule requête. Dans l'exemple suivant, `counts` calcule le nombre de contributions de chaque membre, y compris ceux qui sont à zéro, puis la requête principale ne garde que ceux qui dépassent la moyenne.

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

Seul `theo` ressort avec quatre contributions, puisque la moyenne est de deux (dix contributions réparties sur cinq membres). Une CTE rend surtout la requête plus lisible : elle ne force ni un stockage temporaire en mémoire ni un gain de vitesse automatique.

## Calculer une valeur d'affichage

`CASE` choisit une valeur selon une condition, tandis que `COALESCE` renvoie le premier argument non nul de sa liste. C'est pratique pour remplacer une valeur absente par un libellé lisible à l'affichage.

```sql
SELECT m.handle,
       CASE WHEN m.invited_by IS NULL
         THEN 'sans invitant' ELSE 'invité' END AS origin,
       COALESCE(inviter.handle, 'aucun') AS inviter
FROM members AS m
LEFT JOIN members AS inviter ON inviter.id = m.invited_by
ORDER BY m.id;
```

Pour `theo` et `ines`, `origin` vaut `sans invitant` et `inviter` affiche `aucun`, sans que la base cesse pour autant de stocker `NULL`. Dans le sens inverse, `NULLIF(a, b)` renvoie `NULL` si les deux valeurs sont égales et `a` sinon : écrire `NULLIF(total, 0)` au dénominateur évite ainsi une division par zéro en produisant `NULL`.

SQLite propose aussi le raccourci `iif(condition, valeur_si_vrai, valeur_si_faux)`, si bien que `iif(invited_by IS NULL, 'sans invitant', 'invité')` équivaut au `CASE` ci-dessus. Garde néanmoins `CASE` en priorité, car il fonctionne sur tous les moteurs du cours.

Quand tu calcules une proportion, surveille aussi le type des nombres : dans SQLite comme dans PostgreSQL, `1 / 2` vaut `0` parce que les deux opérandes sont des entiers. En écrivant `100.0 * 1 / 2`, le nombre à virgule force une division décimale et renvoie bien `50`.

### Manipuler du texte et des dates

```sql
SELECT handle || ' <' || email || '>' AS contact,
       substr(created_at, 1, 10) AS signup_day,
       strftime('%Y-%m', created_at) AS signup_month
FROM members
ORDER BY id;
```

L'opérateur `||` assemble des chaînes de caractères et `substr` en extrait un morceau. Tu peux aussi compter sur `trim` pour retirer les espaces aux extrémités, ainsi que sur `lower` et `upper` pour changer la casse dans les limites du moteur.

Comme SQLite n'a pas de type date dédié, le cours enregistre toutes les dates en texte au même format afin qu'elles restent directement comparables. Ensuite, `date(created_at)` extrait le jour et `julianday(fin) - julianday(debut)` donne l'écart en jours (voir les [fonctions de date SQLite](https://www.sqlite.org/lang_datefunc.html)). Veille surtout à ne jamais mélanger heure locale, UTC et horodatage Unix sans conversion explicite.

### Concaténer même quand une valeur manque

Avec l'opérateur `||`, il suffit qu'un seul élément soit `NULL` pour que toute la chaîne devienne `NULL`. Les fonctions `concat` et `concat_ws` ignorent au contraire les valeurs absentes, et `concat_ws` insère automatiquement un séparateur uniquement entre les valeurs présentes.

```sql
SELECT m.handle || ' / ' || inviter.handle AS avec_operateur,
       concat_ws(' / ', m.handle, inviter.handle) AS avec_separateur,
       concat(m.handle, ' / ', inviter.handle) AS avec_concat
FROM members AS m
LEFT JOIN members AS inviter ON inviter.id = m.invited_by
WHERE m.id IN (1, 2)
ORDER BY m.id;
```

Pour `theo`, qui n'a pas d'invitant, la première colonne renvoie `NULL`, la deuxième `theo` et la troisième `theo / ` (car le séparateur est un argument non nul que `concat` conserve). Pour `ada`, les trois expressions renvoient `ada / theo`.

### Trier le texte réuni par un agrégat

La fonction `string_agg` assemble les valeurs d'un groupe en une seule chaîne. Placer un `ORDER BY` à l'intérieur de l'appel fixe l'ordre des éléments dans cette chaîne, indépendamment du tri final des lignes.

```sql
SELECT p.id, p.title,
       string_agg(m.handle, ', ' ORDER BY m.handle) AS contributeurs
FROM projects AS p
LEFT JOIN contributions AS c ON c.project_id = p.id
LEFT JOIN members AS m ON m.id = c.member_id
GROUP BY p.id, p.title
ORDER BY p.id;
```

Pour le projet 2, on obtient ainsi `ada, chloe, theo`, tandis qu'un projet sans contributeur apparaîtrait tout de même grâce au `LEFT JOIN`, avec `NULL` dans la colonne `contributeurs`. Note que `concat`, `concat_ws`, `string_agg` et le tri interne aux agrégats sont arrivés avec [SQLite 3.44](https://www.sqlite.org/releaselog/3_44_0.html) : sur une version plus ancienne, `group_concat` assemble bien les textes mais ne garantit pas leur ordre avec cette syntaxe.

### Préciser les règles de recherche du texte

La **collation** définit les règles qui servent à comparer et trier du texte. Par défaut dans SQLite, `LIKE` ignore la casse des lettres ASCII, mais pas celle des accents, si bien que `'é' LIKE 'É'` vaut faux. De même, les fonctions `lower` et `upper` intégrées ne gèrent pas complètement toutes les écritures Unicode.

Si tu veux distinguer majuscules et minuscules, utilise `GLOB`, dont les motifs emploient `*` pour une suite de caractères et `?` pour un caractère unique.

```sql
SELECT title FROM projects WHERE title GLOB 'A*' ORDER BY id;
SELECT title FROM projects WHERE title GLOB 'a*' ORDER BY id;
```

La première requête renvoie `Atlas sonore`, alors que la seconde ne trouve rien. SQLite reconnaît aussi l'opérateur `REGEXP` pour les expressions régulières, mais il exige qu'une fonction `regexp` soit enregistrée sur la connexion : un client `sqlite3` peut l'inclure alors que `node:sqlite` ne la fournit pas par défaut. Vérifie donc toujours le motif et l'environnement avant de porter une requête d'un outil à l'autre (voir la [référence des expressions SQLite](https://www.sqlite.org/lang_expr.html)).

### Définir les bornes d'une période

Les modificateurs des fonctions de date s'enchaînent dans l'ordre où tu les écris, ce qui permet par exemple de revenir au début d'un mois puis d'ajouter une durée.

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

La première requête renvoie `2026-02-12`, `2026-02-01`, `2026-02-28` et `7`, tandis que la seconde retrouve les projets 4 et 5. Remarque la borne de fin exclusive (`< '2026-05-01 00:00:00'`) : elle couvre tout le mois d'avril jusqu'au dernier instant, sans avoir à bricoler une fin de journée à 23 h 59.

Dans le jeu d'essai, toutes les dates sont enregistrées en UTC. `datetime('now')` renvoie lui aussi une heure UTC, alors que le modificateur `localtime` dépend du fuseau de la machine. Réserve cette conversion à l'affichage, car une requête exécutée sur deux serveurs ne doit pas changer de résultat selon leur fuseau horaire.

## Combiner plusieurs résultats

Alors qu'une jointure accole les colonnes de plusieurs tables, les opérateurs d'ensemble combinent les lignes de plusieurs requêtes. Pour cela, chaque requête doit renvoyer le même nombre de colonnes avec des valeurs comparables.

```sql
SELECT member_id FROM contributions WHERE project_id = 1
INTERSECT
SELECT member_id FROM contributions WHERE project_id = 2
ORDER BY member_id;
```

Ici, `INTERSECT` renvoie les membres 1 et 2, qui contribuent aux deux projets. Si tu le remplaces par `UNION`, tu obtiens les membres 1, 2 et 4 sans doublon, tandis que `UNION ALL` garde les cinq lignes brutes, doublons compris. Enfin, `EXCEPT` conserve les lignes du premier résultat absentes du second : comme tous les contributeurs du projet 1 travaillent aussi sur le projet 2, il renvoie un résultat vide.

## Approfondir avec les fenêtres

Contrairement à `GROUP BY` qui fusionne les lignes d'un groupe en une seule, une **fonction de fenêtre** ajoute un calcul à chaque ligne tout en conservant le détail. La clause `OVER` précise quelles lignes entrent dans ce calcul.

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

Le cumul progresse de 1 à 5 au fil des inscriptions. `LAG` lit la ligne précédente (donc la première valeur vaut `NULL`), tandis que `LEAD` lit la suivante (donc la dernière vaut `NULL`). Le cadre `ROWS` compte ligne par ligne, avec `id` pour départager les dates égales : attention, `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` porte sur trois lignes au maximum, et pas forcément sur trois mois calendaires.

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

Cette requête trouve le premier contributeur de chaque projet, soit les membres `1, 2, 1, 4, 3`. Ici, `PARTITION BY` remet le compteur à un pour chaque projet. Pour classer les lignes, `ROW_NUMBER` attribue toujours un numéro distinct, `RANK` donne le même rang aux ex æquo puis saute les positions suivantes, et `DENSE_RANK` garde les ex æquo sans laisser de trous (voir la [documentation des fenêtres SQLite](https://www.sqlite.org/windowfunctions.html)).

### Classer des résultats avec des ex æquo

Pour observer la différence entre ces trois classements, trions les projets selon leur nombre de contributions, sachant que trois projets comptent exactement deux contributeurs.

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

Les fonctions `RANK` et `DENSE_RANK` trient uniquement sur `total` pour préserver les égalités, alors que `ROW_NUMBER` ajoute `id` pour départager les projets. Le `ORDER BY` final garantit quant à lui un affichage toujours identique.

### Calculer une moyenne mobile

Une fonction de fenêtre peut aussi s'appliquer sur un agrégat déjà calculé. On compte ici les contributions par mois, puis on calcule leur moyenne sur la ligne courante et les deux précédentes.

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

Les totaux mensuels valent `1, 3, 1, 4, 1`, ce qui donne les moyennes successives `1`, `2`, `1,67`, `2,67` et `2` (les deux premières fenêtres ne comptant qu'une puis deux lignes). Note qu'un mois sans aucune contribution n'apparaîtrait pas dans la CTE : pour obtenir une vraie moyenne sur trois mois calendaires, il faudrait d'abord générer ces mois vides avec un total à zéro.

## Approfondir avec une CTE récursive

Une CTE récursive part d'un point de départ, puis découvre étape par étape les lignes liées à celles qu'elle a déjà trouvées. Pour remonter la chaîne d'invitations, on part de `theo` et on suit la colonne `invited_by`.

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

On obtient `theo` au niveau 0, `ada` et `bruno` au niveau 1, puis `chloe` au niveau 2. La colonne `path` empêche de repasser par un membre déjà visité, ce qui protège contre une boucle infinie puisque la clé étrangère vérifie bien que l'invitant existe, mais n'interdit pas les cycles. De son côté, la limite `depth < 10` borne le parcours (au risque de tronquer une chaîne plus profonde). La [référence SQLite de `WITH`](https://www.sqlite.org/lang_with.html) présente d'autres exemples de parcours récursifs.

## Donner un nom durable à une lecture

Une **vue** enregistre la définition d'une requête dans le schéma afin de pouvoir l'interroger comme une table. En revanche, une vue ordinaire ne stocke aucune donnée : le moteur réexécute sa requête à chaque lecture.

```sql
CREATE VIEW active_projects AS
SELECT id, title, owner_id FROM projects WHERE status = 'active';

SELECT title FROM active_projects ORDER BY id;

DROP VIEW active_projects;
```

La requête renvoie les projets 1, 2 et 5, puis `DROP VIEW` supprime uniquement la vue sans toucher aux projets. À l'inverse, une _vue matérialisée_ stocke le résultat sur disque et demande d'être actualisée, mais SQLite ne propose pas de `CREATE MATERIALIZED VIEW` natif (voir la [référence de `CREATE VIEW`](https://www.sqlite.org/lang_createview.html) pour les vues ordinaires).

Comme une vue ordinaire ne met rien en cache, elle n'accélère pas les lectures par elle-même. Dans SQLite, elle est aussi en lecture seule : pour autoriser des écritures sur une vue et les reporter sur ses tables sous-jacentes, il faut créer un **trigger** (déclencheur) `INSTEAD OF`, alors que PostgreSQL accepte directement certaines écritures sur des vues simples.

Enfin, SQLite ne connaît pas `CREATE OR REPLACE VIEW`. Pour modifier une vue, il faut donc la supprimer avec `DROP VIEW` puis la recréer, en vérifiant qu'aucun autre objet ou requête ne dépend de son ancienne définition.
