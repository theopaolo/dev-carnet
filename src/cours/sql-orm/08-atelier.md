---
title: "Pratiquer sur l'Atelier et sur son projet"
order: 8
publishedAt: "2026-10-30"
updatedAt: "2026-12-10"
---

# Pratiquer sur l'Atelier et sur son projet

Dans cet atelier, tu vas d'abord construire un tableau des projets de l'Atelier en SQL, puis examiner la couche d'accès aux données de ton propre projet. Les corrections servent à comparer tes résultats, pas à remplacer la recherche. Sauf indication contraire, chaque exercice repart du jeu de données initial.

## Préparer la base

Crée un dossier de travail vide et télécharges-y [schema.sql](/ressources/sql-orm/schema.sql), [seed.sql](/ressources/sql-orm/seed.sql) et [verifier.ts](/ressources/sql-orm/verifier.ts). Les données sont fictives, et tu n'as besoin ni d'un serveur de base de données ni d'un paquet npm pour lancer ce contrôle.

Avec Node.js 26, lance le script de contrôle TypeScript depuis ce dossier :

```sh
node verifier.ts
```

Le programme crée une base en mémoire, exécute une série d'assertions puis la ferme, en affichant `Atelier vérifié` suivi de la liste des points contrôlés. Il teste les données initiales, plusieurs lectures, les contraintes, les paramètres nommés, les listes normales et vides, les types de stockage, une annulation de transaction, une migration et l'équivalence entre deux façons de charger les projets, le tout sans ORM.

Pour écrire tes requêtes à la main, utilise l'outil `sqlite3` en version 3.44 ou plus récente. Vérifie d'abord sa présence avec `sqlite3 --version`, et installe les outils en ligne de commande depuis la [page de téléchargement SQLite](https://www.sqlite.org/download.html) s'il manque. Ouvre ensuite une base en mémoire depuis ton dossier de travail :

```sh
sqlite3 :memory:
```

Dans l'invite SQLite, exécute les commandes suivantes : celles qui commencent par un point pilotent l'outil `sqlite3`, tandis que les autres sont du SQL.

```text
.bail on
.headers on
.mode column
.read schema.sql
.read seed.sql
PRAGMA foreign_keys;
SELECT COUNT(*) AS membres FROM members;
```

Les deux dernières instructions doivent renvoyer `1` et `5`. Pour repartir de zéro, quitte avec `.quit`, ouvre une nouvelle base `:memory:` et recharge les deux fichiers, sans avoir aucun fichier à supprimer. Ces scripts servent uniquement à initialiser une base vide : une seconde exécution sur une base déjà chargée échoue donc. Tu trouveras le détail de ces commandes dans le [manuel de sqlite3](https://www.sqlite.org/cli.html).

## Lire des relations sans perdre les absences

Écris une requête qui affiche le pseudonyme et le nombre de projets possédés par chaque membre, triés par identifiant de membre, en conservant ceux qui n'ont aucun projet. Le résultat attendu contient cinq lignes avec les totaux `2, 1, 1, 1, 0`.

<details class="course-details">
<summary>Comparer avec une correction expliquée</summary>

```sql
SELECT m.handle, COUNT(p.id) AS projets
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
GROUP BY m.id, m.handle
ORDER BY m.id;
```

Le `LEFT JOIN` conserve Ines même si elle n'a pas de projet. Comme `COUNT(p.id)` ignore les valeurs `NULL`, il renvoie bien zéro pour elle, alors que `COUNT(*)` compterait la ligne conservée et fausserait le total.

</details>

Cherche ensuite les membres qui n'ont aucune contribution, puis les étiquettes inutilisées. Les résultats attendus sont `ines` et `sqlite`.

<details class="course-details">
<summary>Comparer les deux recherches d'absence</summary>

```sql
SELECT m.handle
FROM members AS m
WHERE NOT EXISTS (
    SELECT 1 FROM contributions AS c WHERE c.member_id = m.id
)
ORDER BY m.handle;

SELECT t.label
FROM tags AS t
WHERE NOT EXISTS (
    SELECT 1 FROM project_tags AS pt WHERE pt.tag_id = t.id
)
ORDER BY t.label;
```

Chaque question interroge une table différente, car une personne qui ne possède aucun projet peut tout de même contribuer à celui d'une autre. Même si le jeu de données actuel renvoie Ines dans les deux cas, ces deux relations ne sont pas équivalentes.

</details>

## Construire le tableau des projets

Affiche chaque projet avec son titre, le pseudonyme de son propriétaire, son nombre de contributions et son nombre d'étiquettes. Vérifie notamment que le projet 2 affiche trois contributions et deux étiquettes, sans compter les combinaisons croisées des deux collections.

<details class="course-details">
<summary>Comparer avec des agrégations séparées</summary>

```sql
WITH comptes_contributions AS (
    SELECT project_id, COUNT(*) AS total FROM contributions GROUP BY project_id
), comptes_tags AS (
    SELECT project_id, COUNT(*) AS total FROM project_tags GROUP BY project_id
)
SELECT p.id, p.title, m.handle,
       COALESCE(c.total, 0) AS contributions,
       COALESCE(t.total, 0) AS etiquettes
FROM projects AS p
JOIN members AS m ON m.id = p.owner_id
LEFT JOIN comptes_contributions AS c ON c.project_id = p.id
LEFT JOIN comptes_tags AS t ON t.project_id = p.id
ORDER BY p.id;
```

Tu dois obtenir les paires de totaux `(2, 2)`, `(3, 2)`, `(1, 2)`, `(2, 1)` et `(2, 2)`. Comme chaque CTE ne renvoie au plus qu'une ligne par projet, les jointures finales ne multiplient plus les contributions par les étiquettes.

</details>

## Tester une écriture refusée

Dans une nouvelle session de travail, active les clés étrangères, puis essaie d'ajouter une contribution pour le membre 999. Observe l'erreur renvoyée et vérifie que la table compte toujours dix contributions. La commande ci-dessous est **volontairement invalide** : avec `.bail on`, elle interrompt un script exécuté par `.read`, ce qui rend l'échec immédiatement visible.

```sql
INSERT INTO contributions (member_id, project_id, role, since)
VALUES (999, 1, 'relecture', '2026-07-01');
```

<details class="course-details">
<summary>Expliquer le refus</summary>

Le moteur refuse l'insertion parce que la clé étrangère `member_id` pointe vers `members.id` et qu'aucun membre 999 n'existe. Si les clés étrangères étaient désactivées, cette même instruction créerait une référence orpheline. Le script `verifier.ts` vérifie à la fois ce refus et l'absence d'incohérence dans le jeu initial.

Une seconde contribution `(1, 1)` serait quant à elle refusée pour une autre raison, puisque cette clé primaire composée existe déjà. Ton code doit distinguer ces deux erreurs afin de renvoyer un message utile à l'utilisateur.

</details>

## Faire l'aller-retour entre une ligne et un objet

Dans le programme du [chapitre sur les écritures](/sql-orm/03-ecrire-et-proteger/#separer-sql-et-valeurs-avec-les-parametres), lis le membre 2, convertis sa date texte en objet `Date` JavaScript, puis reconstruis la chaîne d'origine. Comme le schéma du cours stocke des dates en UTC, vérifie que le résultat ne dépend pas du fuseau horaire de ta machine.

<details class="course-details">
<summary>Comparer avec un mapping explicite</summary>

Ce fragment se place dans le `try`, après le chargement des données.

```ts
const ligne = db.prepare("SELECT id, handle, created_at FROM members WHERE id = ?").get(2);
assert(ligne && typeof ligne.created_at === "string");
const membreHydrate = {
    id: ligne.id,
    handle: ligne.handle,
    createdAt: new Date(ligne.created_at.replace(" ", "T") + "Z"),
};
assert.equal(membreHydrate.createdAt.toISOString(), "2026-02-02T14:30:00.000Z");
const dateSql = membreHydrate.createdAt.toISOString().slice(0, 19).replace("T", " ");
assert.equal(dateSql, ligne.created_at);
```

Le suffixe `Z` précise que la date est en UTC, car sans indication de fuseau, JavaScript pourrait interpréter le texte comme une heure locale. Ce mapping s'appuie sur le format connu du jeu d'essai : face à une donnée externe, valide toujours le format et la date avant de les utiliser.

</details>

## Vérifier une migration et une optimisation

Sur une base d'essai, ajoute une colonne facultative `description` à `projects`, renseigne une valeur, retire la colonne, puis ajoute-la de nouveau en suivant les étapes du [chapitre sur les migrations](/sql-orm/06-migrations-et-documentation/). Vérifie ensuite le nombre de projets et le contenu de la colonne `description`.

Après l'enchaînement `up`, `down`, `up`, le schéma retrouve bien sa forme, mais la description effacée ne revient pas, comme le montre `verifier.ts` sur les cinq projets. Prends une minute pour formuler pourquoi une migration inverse ne remplace pas une sauvegarde.

Reproduis ensuite le [chargement N+1](/sql-orm/07-performance-et-concurrence/#reperer-les-requetes-n1) puis sa version avec préchargement, en comparant les objets renvoyés, le cas du membre sans projet et le nombre total d'appels. Une optimisation qui économise des requêtes mais fait disparaître Ines ne répond plus au même besoin.

## Vérifier les nouveaux contrôles de saisie

Reprends la table d'essai du chapitre [Types et validation](/sql-orm/03-types-et-validation/), puis teste cinq valeurs invalides : un budget en texte, une fraction de centime, une date impossible, un booléen égal à 2 et du JSON mal formé. Vérifie que chacune est refusée avec un message clair, puis supprime cette table d'essai pour ne garder que les cinq tables de référence.

Avec le fragment Zod, compare ce qui se passe pour le budget avec `"1500"`, `15.5`, une chaîne vide et `true`, puis explique la différence entre convertir une valeur et la valider. Contrairement à `tsc --noEmit`, qui contrôle uniquement les types sans lancer aucune requête, `node exemple.ts` exécute réellement les assertions.

Enfin, teste une recherche par liste d'identifiants avec `[1, 2, 5]` puis avec un tableau vide `[]`. Les deux approches du [chapitre sur les paramètres](/sql-orm/03-ecrire-et-proteger/#passer-une-liste-a-in) doivent renvoyer exactement les mêmes lignes, et la validation de ton application doit signaler toute valeur oubliée dans un objet de paramètres nommés.

## Enquêter sur son application

Choisis une page de ton projet qui affiche des données liées, par exemple des articles et leurs auteurs, puis rédige une courte note d'enquête appuyée sur des extraits concrets. Travaille uniquement sur des données d'essai et masque toute donnée personnelle dans tes journaux :

1. Identifie le SGBD, le pilote et l'éventuel query builder ou ORM, puis relève leurs versions exactes dans le fichier de verrouillage des dépendances.
2. Retrouve le schéma, ses contraintes et l'historique des migrations, et compare la structure attendue à la base de développement réellement utilisée.
3. Capture le code de lecture, le SQL généré et ses paramètres séparés. Repère l'appel qui construit la requête et celui qui l'exécute, précise si le filtrage a lieu dans le SGBD ou en mémoire dans l'application, puis compte les requêtes pour une page normale et pour une page plus fournie.
4. Écris le SQL équivalent à la main et compare les résultats sur un cas normal et sur un cas sans relation, en vérifiant les doublons, l'ordre et les colonnes sélectionnées.
5. Suis une valeur issue d'un formulaire jusqu'au pilote en montrant comment elle est validée, transmise comme paramètre, et comment l'application réagit si une contrainte la refuse.
6. Justifie le choix de l'outil retenu pour cette lecture. Si tu proposes une amélioration, indique le résultat attendu et une mesure reproductible adaptée au problème observé.

Ta note doit permettre à quelqu'un d'autre de reproduire la vérification de bout en bout, car un nom de bibliothèque et une capture d'écran de table ne disent rien de ce que l'application exécute réellement.

## Réviser les distinctions

Réponds à ces trois questions avant d'ouvrir la correction :

1. Pourquoi une requête paramétrée n'empêche-t-elle pas un e-mail en double ?
2. Pourquoi un ORM ne supprime-t-il pas les migrations ?
3. Une transaction empêche-t-elle toute mise à jour perdue ?

<details class="course-details">
<summary>Vérifier ses réponses</summary>

Les paramètres séparent les valeurs du SQL, ce qui empêche l'injection, mais pas les doublons. L'unicité repose sur une contrainte posée en base, complétée par la gestion de son refus dans l'application.

Un ORM peut décrire le schéma souhaité et générer des requêtes, mais les migrations restent nécessaires pour faire évoluer la base dans le temps sans casser l'existant. Il faut donc toujours les relire et les tester sur des données réelles ou proches de la production.

Une transaction garantit notamment l'atomicité, mais ne suffit pas à elle seule contre une mise à jour perdue. La protection dépend aussi du moment des lectures, du niveau d'isolation et de la stratégie d'écriture, par exemple en comparant un numéro de version pour signaler un conflit au lieu d'écraser une modification en silence.

</details>
