---
title: "Aide-mémoire SQL et ORM"
order: 10
publishedAt: "2026-10-30"
updatedAt: "2026-10-30"
---

# Aide-mémoire SQL et ORM

Cette page rassemble les formes de requêtes et les points de contrôle vus dans le cours, illustrés sur les tables de l'Atelier. Si un terme te manque, le [lexique](/sql-orm/09-lexique/) en donne la définition.

## Lire, relier et compter

```sql
SELECT p.id, p.title, m.handle
FROM projects AS p
JOIN members AS m ON m.id = p.owner_id
WHERE p.status = 'active'
ORDER BY p.created_at DESC, p.id DESC
LIMIT 10;

SELECT m.id, m.handle, COUNT(p.id) AS total
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
GROUP BY m.id, m.handle
HAVING COUNT(p.id) = 0
ORDER BY m.id;
```

La première requête renvoie les projets actifs avec leur propriétaire, tandis que la seconde renvoie `ines`, qui ne possède aucun projet.

| Besoin | Forme SQL |
| --- | --- |
| Valeur absente | `colonne IS NULL` |
| Valeur dans une liste | `colonne IN (...)` |
| Intervalle inclusif | `colonne BETWEEN debut AND fin` |
| Motif de texte | `colonne LIKE '%mot%'` |
| Condition sur les lignes | `WHERE condition` |
| Condition sur les groupes | `HAVING COUNT(*) > 1` |
| Relation obligatoire dans le résultat | `JOIN ... ON ...` |
| Lignes sans correspondance conservées | `LEFT JOIN ... ON ...` |
| Absence de relation | `NOT EXISTS (SELECT 1 FROM ... WHERE ...)` |
| Étape nommée dans une instruction | `WITH nom AS (...) SELECT ...` |

## Écrire dans une transaction

Cette démonstration annule sa modification pour conserver le jeu de données initial.

```sql
BEGIN;
UPDATE projects SET status = 'active' WHERE id = 3;
SELECT id, status FROM projects WHERE id = 3;
ROLLBACK;
```

| Action | Instruction |
| --- | --- |
| Ajouter une ligne | `INSERT INTO table_name (colonne) VALUES (?)` |
| Modifier les lignes ciblées | `UPDATE table_name SET colonne = ? WHERE id = ?` |
| Supprimer les lignes ciblées | `DELETE FROM table_name WHERE id = ?` |
| Ajouter une contrainte au schéma | Migration adaptée au moteur |
| Observer une lecture SQLite | `EXPLAIN QUERY PLAN SELECT ...` |

Les `?` représentent des valeurs transmises séparément par le pilote, mais ils ne peuvent jamais remplacer un nom de table, une colonne ou un sens de tri. Le [chapitre sur les écritures](/sql-orm/03-ecrire-et-proteger/) détaille comment valider ces valeurs et traiter les erreurs.

## Adapter une requête à son moteur

Un **dialecte** désigne la variante de SQL comprise par un moteur donné. Le tableau suivant récapitule les syntaxes vues dans le cours, en gardant à l'esprit que la forme des paramètres dépend aussi du pilote et que la configuration du serveur peut modifier la comparaison des textes ou l'interprétation des dates.

| Besoin | SQLite | PostgreSQL | MySQL |
| --- | --- | --- | --- |
| Identifiant généré | `INTEGER PRIMARY KEY` | `GENERATED ALWAYS AS IDENTITY` | `AUTO_INCREMENT` |
| Booléen | `INTEGER` avec 0 ou 1 | `boolean` | `BOOLEAN`, alias de `TINYINT(1)` |
| Liste stockée sans table liée | Texte JSON | Tableau comme `text[]`, ou `jsonb` | `JSON` |
| Paramètre positionnel du pilote | `?` avec `node:sqlite` | `$1` avec `pg` | `?` avec `mysql2` |
| Concaténation | `a \|\| b`, `concat(a, b)` | `a \|\| b`, `concat(a, b)` | `CONCAT(a, b)` |
| Heure courante | `datetime('now')`, en UTC | `now()` | `NOW()` |
| Ajouter sept jours | `date(d, '+7 days')` | `d + INTERVAL '7 days'` | `d + INTERVAL 7 DAY` |
| Formater le mois | `strftime('%Y-%m', d)` | `to_char(d, 'YYYY-MM')` | `DATE_FORMAT(d, '%Y-%m')` |
| Début du mois | `date(d, 'start of month')` | `date_trunc('month', d)` | `DATE_FORMAT(d, '%Y-%m-01')` |
| Écart de dates en jours | `julianday(b) - julianday(a)` | `b::date - a::date` | `DATEDIFF(b, a)` |
| Jour de la semaine | `strftime('%w', d)`, dimanche vaut 0 | `EXTRACT(DOW FROM d)`, dimanche vaut 0 | `DAYOFWEEK(d)`, dimanche vaut 1 |
| Réunir du texte | `string_agg(x, ', ')` depuis 3.44 | `string_agg(x, ', ')` | `GROUP_CONCAT(x SEPARATOR ', ')` |
| Motif sans distinction de casse | `LIKE` pour les lettres ASCII | `ILIKE` | `LIKE`, selon la collation |
| Expression régulière | `REGEXP` avec une fonction ajoutée | `~` | `REGEXP` |
| Choix conditionnel | `CASE`, `iif(c, a, b)` | `CASE` | `CASE`, `IF(c, a, b)` |
| Jointure externe | `LEFT`, `RIGHT`, `FULL`, ces deux dernières depuis 3.39 | `LEFT`, `RIGHT`, `FULL` | `LEFT`, `RIGHT`, sans `FULL` natif |
| `INTERSECT` et `EXCEPT` | Oui | Oui | Depuis 8.0.31 |
| Droits par `GRANT` | Pas de comptes SQL | Oui | Oui |
| Vue matérialisée native | Non | Oui | Non |
| Observer le plan sans exécuter | `EXPLAIN QUERY PLAN` | `EXPLAIN` | `EXPLAIN` |

Pour aller plus loin, la documentation des [fonctions de date PostgreSQL](https://www.postgresql.org/docs/current/functions-datetime.html) précise le rôle du fuseau horaire de session, tandis que les pages MySQL sur les [jointures](https://dev.mysql.com/doc/refman/8.0/en/join.html) et les [opérations ensemblistes](https://dev.mysql.com/doc/refman/8.0/en/set-operations.html) indiquent les variantes disponibles selon la version.

Dans PostgreSQL et MySQL, `EXPLAIN ANALYZE` exécute réellement la requête pour enrichir le plan avec les temps observés : vérifie donc toujours l'instruction avant de l'utiliser sur une écriture. Pour le typage et les conversions, reporte-toi à [Types et validation](/sql-orm/03-types-et-validation/) et à [SQL typé sans ORM](/sql-orm/05-typer-sans-orm/), qui précise ce que le compilateur peut contrôler.

## Repérer les erreurs fréquentes

- `= NULL` ne teste pas une absence : utilise `IS NULL`.
- `COUNT(*)` compte aussi la ligne sans correspondance conservée par un `LEFT JOIN`.
- Un filtre sur la table de droite placé dans `WHERE` peut retirer les lignes sans correspondance.
- Une jointure peut multiplier les lignes, et ajouter `DISTINCT` ne corrige pas une condition de jointure manquante.
- Une sous-requête contenant `NULL` peut fausser un test `NOT IN`.
- Sans tri complet, une pagination n'a pas d'ordre garanti.
- Un index accélère certaines lectures, mais ajoute du travail aux écritures.
- Un ORM peut produire plusieurs requêtes pour une seule expression dans le code.
- Une migration inverse ne récupère pas les données déjà supprimées.

## Contrôler une couche d'accès aux données

Pour une lecture, vérifie le résultat obtenu, le SQL réellement envoyé, les paramètres transmis et le nombre total de requêtes. Pour une écriture, contrôle en plus les contraintes en base, la transaction, les droits d'accès et le comportement en cas d'échec.

Le choix entre SQL brut, query builder et ORM dépend du projet, de la complexité des requêtes et de l'équipe. Le [chapitre sur les outils](/sql-orm/05-sql-query-builder-orm/) compare leurs responsabilités respectives, et l'[atelier](/sql-orm/08-atelier/) te guide pour vérifier ce choix sur un projet réel.
