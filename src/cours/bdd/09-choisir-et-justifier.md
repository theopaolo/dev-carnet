---
title: "Choisir et justifier"
order: 9
niveau: fondamental
publishedAt: "2026-12-08"
updatedAt: "2026-12-08"
---

# Choisir et justifier

**Question du chapitre : comment transformer une comparaison de bases en décision écrite ?**

Comparer des bases de données ne suffit pas : il faut trancher, expliquer ce choix par écrit pour que l'équipe le comprenne et préciser ce qui amènerait à le revoir. Ce chapitre rassemble tout ce que tu as vu sur le besoin, les familles de bases, leur emplacement et les responsabilités dans une méthode de décision, avant de montrer un exemple complet de décision d'architecture écrite (un **ADR**) pour La Fabrique.

## Éliminer, puis comparer

Une décision technique se prend en deux temps. D'abord, les **contraintes** éliminent les options qui ne conviennent pas. Ensuite, les **critères** permettent de comparer les options qui restent. Le cours d'architecture logicielle détaille cette méthode dans la section [éliminer les options incompatibles puis comparer](/architecture-logicielle/04-criteres/#eliminer-les-options-incompatibles-puis-comparer).

Une contrainte est une condition non négociable, comme un hébergement dans l'Union européenne, un fonctionnement hors connexion obligatoire ou un budget maximal. Dès qu'une option ne la respecte pas, on l'écarte, quelles que soient ses autres qualités. Un critère, au contraire, sert à comparer les options restantes entre elles : la simplicité d'exploitation, la maîtrise du coût ou la facilité à changer de solution.

Il faut fixer les contraintes, les critères et leurs poids **avant** de noter les options. Sinon, il devient très facile d'adapter la grille à l'option qu'on préfère déjà.

## Les critères propres aux données

Pour choisir une base de données, les critères suivants reviennent souvent. Retiens-en quatre à six, ceux qui comptent vraiment pour ton projet.

- **Les questions principales** : la base répond-elle facilement aux questions les plus fréquentes de l'application ? Le [chapitre sur les familles de bases](/bdd/04-familles-de-bases/) donne la méthode.
- **La cohérence** : la base garantit-elle la cohérence forte là où le besoin l'exige ?
- **L'exploitation** : combien de temps faut-il pour l'installer, la mettre à jour, la surveiller et la sauvegarder ?
- **Le coût** : combien coûtent l'hébergement, le stockage, les transferts et le temps humain sur un an, au volume prévu ?
- **La réversibilité** : peut-on exporter toutes les données dans un format standard, et combien coûterait un changement de base ?
- **Les compétences** : l'équipe connaît-elle déjà la base et son langage ?
- **L'hébergement** : où les données sont-elles stockées, sous quelle juridiction, et qui peut couper le service ?

La réversibilité mérite une attention particulière, car le [chapitre sur la décision avant le code](/bdd/01-decider-avant-de-coder/) montre que changer de base principale coûte cher une fois le projet lancé. Choisir une option facile à quitter laisse le droit de se tromper.

## Une grille pour La Fabrique

Reprenons La Fabrique, la plateforme où des membres créent des projets et y contribuent. Sa fiche de besoin indique environ 6 000 lectures et 400 écritures par jour, quelques mégaoctets de données, des adresses e-mail de membres, un petit budget et une équipe qui connaît SQL.

On pose deux contraintes : les données doivent rester hébergées dans l'Union européenne, et on doit pouvoir tout exporter facilement. Trois options passent ce filtre :

- **SQLite**, embarqué dans l'application, sur un serveur loué en France.
- **PostgreSQL géré** par un hébergeur français.
- **Firestore**, base document de Google, dans une région européenne.

Chaque critère reçoit un poids de 1 à 3 selon son importance, et chaque option est notée de 1 (défavorable) à 5 (favorable).

| Critère | Poids | SQLite | PostgreSQL géré | Firestore |
| --- | --- | --- | --- | --- |
| Questions principales | 3 | 5 | 5 | 3 |
| Exploitation | 2 | 4 | 5 | 4 |
| Coût | 2 | 5 | 3 | 3 |
| Réversibilité | 3 | 5 | 4 | 2 |
| Compétences | 1 | 5 | 4 | 2 |

Quelques notes méritent d'être expliquées. Firestore ne reçoit que 3 sur les questions principales, car lister les contributions d'un membre oblige à dupliquer des données dans plusieurs documents. En exploitation, SQLite obtient 4 plutôt que 5 parce qu'il faut organiser ses sauvegardes soi-même. Enfin, Firestore tombe à 2 en réversibilité : ses requêtes et ses règles d'accès lui sont propres, ce qui complique un départ.

Le total de chaque option se calcule en multipliant chaque note par son poids, puis en additionnant :

- **SQLite** : (3 × 5) + (2 × 4) + (2 × 5) + (3 × 5) + (1 × 5) = 15 + 8 + 10 + 15 + 5 = **53**.
- **PostgreSQL géré** : (3 × 5) + (2 × 5) + (2 × 3) + (3 × 4) + (1 × 4) = 15 + 10 + 6 + 12 + 4 = **47**.
- **Firestore** : (3 × 3) + (2 × 4) + (2 × 3) + (3 × 2) + (1 × 2) = 9 + 8 + 6 + 6 + 2 = **31**.

Le score maximal est de 55 : la somme des poids vaut 3 + 2 + 2 + 3 + 1 = 11, et 11 × 5 = 55.

## Vérifier que le résultat tient

Une grille donne un résultat fragile si un seul jugement suffit à le faire basculer. Pour le vérifier, modifie un poids à la fois et refais le calcul.

Donnons à l'exploitation un poids de 3 au lieu de 2. SQLite gagne 4 points, puisque sa note d'exploitation est 4, et passe de 53 à 57. PostgreSQL géré gagne 5 points et passe de 47 à 52. L'ordre ne change pas : le résultat résiste à ce changement.

Ajoutons maintenant une contrainte : La Fabrique doit tourner sur deux serveurs d'application pour rester disponible pendant les mises à jour. Comme le fichier SQLite ne se partage pas simplement entre deux machines, SQLite est éliminé et PostgreSQL géré devient le choix retenu. Ce test montre concrètement ce qui ferait basculer la décision, et il servira à rédiger les conditions de réexamen de l'ADR.

Garde en tête que les notes restent des jugements : une grille ne remplace pas la réflexion, elle la rend simplement visible et discutable. Pour qu'elle reste honnête, indique pour chaque note si elle s'appuie sur une mesure, sur une documentation ou sur une simple hypothèse.

## Écrire l'ADR

Un ADR, pour *architecture decision record*, garde la trace d'une décision et de ses raisons. Le cours d'architecture logicielle présente son [format et ses règles de rédaction](/architecture-logicielle/06-adr/). Voici l'ADR de La Fabrique, qui suit ce format.

```markdown
# ADR-001 : SQLite comme base principale de La Fabrique

## Contexte
La Fabrique compte environ 200 membres. Elle fait environ 6 000 lectures et 400 écritures
par jour et stocke quelques mégaoctets de données, dont les adresses e-mail des membres.
Les questions principales partent aussi bien des projets que des membres.
L'équipe connaît SQL et n'a pas d'administrateur système.

## Contraintes et critères
Contraintes : hébergement dans l'Union européenne, export complet possible.
Critères : questions principales (poids 3), réversibilité (3), exploitation (2),
coût (2), compétences (1).

## Hypothèses et preuves
Les volumes viennent d'une estimation, pas d'une mesure. Le calcul des écritures
simultanées donne moins d'une écriture par seconde en moyenne, ce que SQLite traite
sans difficulté. La durée réelle d'une restauration n'a pas encore été mesurée.

## Décision
Nous utilisons SQLite en mode WAL, embarqué dans l'application, sur un serveur loué en France.

## Alternatives considérées
PostgreSQL géré : total de 47 sur 55, plus cher et moins utile tant que La Fabrique
tourne sur un seul serveur.
Firestore : total de 31 sur 55, les contributions d'un membre demandent de dupliquer
des données, et le départ vers une autre base serait coûteux.

## Conséquences
Aucun serveur de base de données à administrer, et des requêtes très rapides.
Les sauvegardes sont à notre charge : une sauvegarde chaque nuit avec VACUUM INTO,
copiée hors du serveur et gardée 30 jours.
L'application ne peut pas tourner sur plusieurs serveurs avec cette base.
Le code s'en tient au SQL standard pour garder possible un passage à PostgreSQL.

## Réexamen
Nous rouvrons la décision si La Fabrique doit tourner sur plusieurs serveurs,
si plus de 1 % des écritures attendent plus de 500 ms sur une semaine,
ou si un essai de restauration dépasse une heure.
```

Remarque que la section Conséquences assume aussi des limites, car un ADR qui ne montre que des avantages fait douter du sérieux de l'analyse. De son côté, la section Réexamen transforme les tests de la grille en seuils mesurables.

## Défendre une décision à l'oral

Présenter une décision technique à l'oral suit la même logique que l'ADR. En cinq minutes, tu peux dérouler ton exposé dans cet ordre :

1. **Le besoin** : qui utilise l'application, ses questions principales, ses volumes et ses contraintes.
2. **Les options** : deux ou trois options sérieuses, et celles qui ont été éliminées par une contrainte.
3. **La comparaison** : les critères, leurs poids et le résultat.
4. **La décision** : l'option retenue et ses conséquences, y compris les points négatifs.
5. **Les conditions de réexamen** : ce qui ferait changer d'avis.

La question qui revient le plus souvent après un tel exposé est : "Pourquoi pas telle autre base ?" Pour bien y répondre, appuie-toi sur un fait lié aux données, à une contrainte ou à un critère. Dire "Firestore oblige à copier le pseudo d'un membre dans chaque projet" est un argument solide, alors que "Firestore, c'est moins bien" ne démontre rien.

## Les pièges d'un choix de base

Les mêmes erreurs reviennent dans beaucoup de projets :

- **Choisir par habitude ou par mode.** Une base utilisée dans le projet précédent ou très présente sur les réseaux sociaux n'est pas forcément adaptée aux besoins du nouveau projet.
- **Préparer une charge imaginaire.** Une base répartie sur plusieurs machines pour quelques centaines d'utilisateurs ajoute de la complexité sans rien apporter.
- **Ajouter une base sans question précise.** Chaque base supplémentaire est un système de plus à sauvegarder, sécuriser et garder cohérent.
- **Oublier la sortie.** Un service sans export complet rend le départ très coûteux le jour où ses prix ou ses conditions changent.
- **Fixer les critères après avoir noté.** La grille confirme alors un choix déjà fait, au lieu de l'éclairer.

## Exercice

Choisis une application que tu utilises ou que tu aimerais construire.

1. Écris deux contraintes et quatre critères avec leurs poids, avant de choisir les options.
2. Compare trois options dans une grille. Calcule chaque total étape par étape.
3. Change un poids et vérifie si l'ordre des options change.
4. Écris l'ADR de ta décision, avec au moins une conséquence négative et une condition de réexamen mesurable.

## À retenir

1. Une décision de base de données se prend en éliminant d'abord les options qui ne respectent pas les contraintes, puis en comparant les autres avec des critères pondérés fixés à l'avance.
2. Une grille de décision rend un jugement visible et discutable, et il faut vérifier qu'un seul poids ne suffit pas à changer le résultat.
3. Un ADR garde le contexte, les options écartées, les conséquences négatives et les conditions mesurables qui feraient rouvrir la décision.
