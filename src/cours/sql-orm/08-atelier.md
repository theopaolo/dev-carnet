---
title: "Pratiquer sur l'Atelier et sur son projet"
order: 8
annexe: true
publishedAt: "2026-10-30"
updatedAt: "2026-12-06"
---

# Pratiquer sur l'Atelier et sur son projet

On construit un tableau des projets de l'Atelier, puis on examine la couche d'accès aux données d'une application. Les corrections permettent de comparer les résultats sans remplacer la recherche. Chaque exercice part du jeu initial, sauf indication contraire.

## Préparer la base

Crée un dossier de travail neuf et télécharge [schema.sql](/ressources/sql-orm/schema.sql), [seed.sql](/ressources/sql-orm/seed.sql) et [verifier.ts](/ressources/sql-orm/verifier.ts) dedans. Les données sont fictives. Aucun serveur de base de données ni paquet npm n'est nécessaire pour ce contrôle.

Avec Node.js 26, lance le contrôle TypeScript autonome depuis ce dossier.

```sh
node verifier.ts
```

Le programme crée une base en mémoire, exécute ses assertions puis la ferme. Il affiche `Atelier vérifié` suivi de la liste des contrôles. Il vérifie les données, plusieurs lectures, les contraintes, les paramètres nommés, les listes normales et vides, les types de stockage, une annulation de transaction, une migration et l'égalité entre deux chargements des projets. Il n'exécute pas un ORM.

Pour écrire les requêtes à la main, utilise le programme `sqlite3`, version 3.44 ou plus récente. Vérifie sa présence avec `sqlite3 --version`. S'il manque, la [page de téléchargement SQLite](https://www.sqlite.org/download.html) fournit les outils de ligne de commande. Ouvre ensuite une base en mémoire depuis le dossier des fichiers.

```sh
sqlite3 :memory:
```

Dans l'invite SQLite, exécute les commandes suivantes. Les commandes qui commencent par un point appartiennent à l'outil `sqlite3`. Les autres sont du SQL.

```text
.bail on
.headers on
.mode column
.read schema.sql
.read seed.sql
PRAGMA foreign_keys;
SELECT COUNT(*) AS membres FROM members;
```

Les deux dernières instructions renvoient `1` et `5`. Pour repartir du début, quitte avec `.quit`, ouvre une nouvelle base `:memory:` et recharge les deux fichiers. Ils servent à initialiser une base vide, et leur seconde exécution dans une base déjà chargée échoue. Aucune suppression de fichier existant n'est nécessaire. Le [manuel de sqlite3](https://www.sqlite.org/cli.html) décrit ces commandes.

## Lire des relations sans perdre les absences

Écris une requête qui donne le pseudonyme et le nombre de projets possédés par chaque membre. Trie par identifiant de membre et conserve ceux qui n'ont aucun projet. Le résultat doit contenir cinq lignes avec les comptes `2, 1, 1, 1, 0`.

<details class="course-details">
<summary>Comparer avec une correction expliquée</summary>

```sql
SELECT m.handle, COUNT(p.id) AS projets
FROM members AS m
LEFT JOIN projects AS p ON p.owner_id = m.id
GROUP BY m.id, m.handle
ORDER BY m.id;
```

Le `LEFT JOIN` conserve Ines. `COUNT(p.id)` ignore son identifiant de projet absent et renvoie zéro. `COUNT(*)` compterait la ligne conservée et donnerait un résultat incorrect pour ce besoin.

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

Les tables interrogées diffèrent selon la question. Une personne sans projet possédé pourrait quand même contribuer au projet d'une autre personne. Les données actuelles donnent Ines dans les deux cas, mais cela ne rend pas les deux relations équivalentes.

</details>

## Construire le tableau des projets

Affiche chaque projet avec son titre, le pseudonyme du propriétaire, le nombre de contributions et le nombre d'étiquettes. Le projet 2 doit afficher trois contributions et deux étiquettes. Évite de compter les combinaisons des deux collections.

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

Les couples de comptes sont `(2, 2)`, `(3, 2)`, `(1, 2)`, `(2, 1)` et `(2, 2)`. Chaque CTE produit au plus une ligne par projet. Les jointures finales ne multiplient donc plus les contributions par les étiquettes.

</details>

## Tester une écriture refusée

Dans une nouvelle session `sqlite3`, active les clés étrangères. Essaie ensuite d'ajouter une contribution pour le membre 999. Observe l'erreur, puis vérifie que le nombre de contributions reste dix. La commande suivante est **volontairement invalide**. Avec `.bail on`, elle interrompt un script lu avec `.read`, ce qui permet de voir l'échec.

```sql
INSERT INTO contributions (member_id, project_id, role, since)
VALUES (999, 1, 'relecture', '2026-07-01');
```

<details class="course-details">
<summary>Expliquer le refus</summary>

La clé étrangère `member_id` référence `members.id`, et aucun membre 999 n'existe. Le moteur refuse l'instruction. Avec les clés étrangères désactivées, elle pourrait créer une référence invalide. Le contrôle téléchargeable vérifie ce refus et l'absence de violation dans le jeu initial.

Une seconde contribution `(1, 1)` serait refusée pour une autre raison, la clé primaire composée existe déjà. Le programme doit distinguer ces erreurs pour répondre correctement à la personne.

</details>

## Faire l'aller-retour entre une ligne et un objet

Dans le programme du [chapitre sur les écritures](/sql-orm/03-ecrire-et-proteger/#separer-sql-et-valeurs-avec-les-parametres), lis le membre 2. Transforme sa date texte en `Date` JavaScript, puis reconstruis le texte d'origine. Le schéma du cours utilise des dates UTC. Vérifie que le résultat ne dépend pas du fuseau de la machine.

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

Le suffixe `Z` indique UTC. Sans indication de fuseau, une conversion pourrait interpréter le texte comme une heure locale. Ce mapping suppose le format défini pour le jeu d'essai. Pour une donnée externe, valide le format et la date avant de les utiliser.

</details>

## Vérifier une migration et une optimisation

Sur une base d'essai, ajoute une colonne facultative `description` à `projects`. Renseigne une description, retire la colonne, puis ajoute-la à nouveau. Vérifie le nombre de projets et le contenu de la description. Le [chapitre sur les migrations](/sql-orm/06-migrations-et-documentation/) fournit les étapes.

Le schéma retrouve sa forme après `up`, `down`, `up`, mais la description effacée ne revient pas. Le script `verifier.ts` démontre ce cas sur les cinq projets. Explique pourquoi une migration inverse ne remplace pas une sauvegarde.

Reproduis ensuite le [chargement N+1](/sql-orm/07-performance-et-concurrence/#reperer-les-requetes-n1) et son préchargement. Compare les objets, le membre sans projet et le nombre d'appels. Un changement qui économise des requêtes mais perd Ines ne remplit pas le même besoin.

## Vérifier les nouveaux contrôles de saisie

Reprends la table d'essai du chapitre [Types et validation](/sql-orm/03-types-et-validation/). Essaie un budget texte, une fraction de centime, une date impossible, un booléen égal à 2 et du JSON invalide. Vérifie le refus de chaque valeur et le message qui l'explique. Retire ensuite cette table d'essai pour conserver les cinq tables de référence.

Avec le fragment Zod, compare `"1500"`, `15.5`, une chaîne vide et `true` pour le budget. Explique la différence entre conversion et validation. Le programme `node exemple.ts` exécute les assertions, tandis que `tsc --noEmit` vérifie les types sans exécuter les requêtes.

Pour une liste de projets, teste enfin les identifiants `[1, 2, 5]` puis `[]`. Les deux écritures du [chapitre sur les paramètres](/sql-orm/03-ecrire-et-proteger/#passer-une-liste-a-in) doivent produire les mêmes lignes. Une valeur oubliée dans un objet de paramètres nommés doit être détectée par la validation de ton application.

## Enquêter sur son application

Choisis une application que tu utilises et dont tu peux lire le code, par exemple un projet open source ou une application que tu as commencé à construire. Repère une page qui affiche des données liées, par exemple des articles et leurs auteurs. Produis une note courte accompagnée des extraits nécessaires. Utilise des données d'essai et masque les valeurs personnelles dans les journaux.

1. Identifie le SGBD, le pilote et l'éventuel query builder ou ORM. Relève leurs versions dans les dépendances verrouillées du projet.
2. Retrouve le schéma, ses contraintes et l'historique des migrations. Compare la structure attendue à la base de développement réellement utilisée.
3. Capture le code de lecture, le SQL produit et ses paramètres séparés. Repère l'appel qui construit la requête et celui qui l'exécute. Précise si le filtrage intervient dans le SGBD ou après le chargement dans l'application. Compte les requêtes pour une page connue, puis pour une page avec davantage d'éléments.
4. Écris le SQL équivalent. Compare les résultats sur un cas normal et un cas sans relation. Vérifie les doublons, l'ordre et les colonnes sélectionnées.
5. Suis une valeur provenant d'un formulaire jusqu'au pilote. Montre sa validation, son passage comme paramètre et le traitement d'un refus de contrainte.
6. Justifie l'outil choisi pour cette lecture. Si tu proposes un changement, donne le résultat attendu et une mesure reproductible adaptée au problème observé.

La note doit permettre à une autre personne de refaire la vérification. Un nom de bibliothèque et une capture d'écran de table ne montrent pas à eux seuls ce que l'application exécute.

## Réviser les distinctions

Réponds avant d'ouvrir la correction. Pourquoi une requête paramétrée n'empêche-t-elle pas un e-mail en double ? Pourquoi un ORM ne supprime-t-il pas les migrations ? Une transaction empêche-t-elle toute mise à jour perdue ?

<details class="course-details">
<summary>Vérifier ses réponses</summary>

Les paramètres séparent les valeurs du SQL. L'unicité vient d'une contrainte de base, avec le traitement de son refus dans l'application.

Un ORM peut décrire un schéma souhaité et générer des requêtes. Les migrations décrivent et appliquent les changements de la base dans le temps. Il faut encore les relire et les tester sur les données existantes.

Une transaction garantit notamment l'atomicité. La protection contre une mise à jour perdue dépend aussi des lectures, de l'isolation et de la stratégie d'écriture. La comparaison d'une version peut signaler un conflit au lieu de remplacer silencieusement une modification.

</details>
