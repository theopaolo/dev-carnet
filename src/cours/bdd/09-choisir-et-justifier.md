---
title: "Choisir et justifier"
order: 9
niveau: fondamental
publishedAt: "2026-12-08"
updatedAt: "2026-12-08"
---

# Choisir et justifier

**Question du chapitre : comment transformer une comparaison de bases en décision écrite ?**

Comparer des bases de données ne suffit pas. Il faut arriver à une décision, l'écrire pour que d'autres la comprennent, et savoir à quelles conditions on la remettra en question. Ce chapitre rassemble la description du besoin, les familles de bases, leur emplacement et les responsabilités dans une méthode de décision. Il se termine par un ADR complet pour l'Atelier.

## Éliminer, puis comparer

Une décision technique se prend en deux temps. D'abord, les **contraintes** éliminent les options qui ne conviennent pas. Ensuite, les **critères** permettent de comparer les options qui restent. Le cours d'architecture logicielle détaille cette méthode dans la section [éliminer les options incompatibles puis comparer](/architecture-logicielle/04-criteres/#eliminer-les-options-incompatibles-puis-comparer).

Une contrainte est une condition qu'on ne négocie pas : un hébergement dans l'Union européenne, un fonctionnement hors connexion obligatoire, un budget maximal. Une option qui ne la respecte pas sort de la comparaison, quelles que soient ses qualités. Un critère est une qualité qu'on veut maximiser : la simplicité d'exploitation, le coût, la facilité de partir.

Il faut fixer les contraintes, les critères et leurs poids **avant** de noter les options. Sinon, il devient très facile d'adapter la grille à l'option qu'on préfère déjà.

## Les critères propres aux données

Pour un choix de base de données, les critères suivants reviennent souvent. Choisis-en quatre à six, ceux qui comptent vraiment pour le projet.

- **Les questions principales** : la base répond-elle facilement aux questions les plus fréquentes de l'application ? Le [chapitre sur les familles de bases](/bdd/04-familles-de-bases/) donne la méthode.
- **La cohérence** : la base garantit-elle la cohérence forte là où le besoin l'exige ?
- **L'exploitation** : combien de temps faut-il pour l'installer, la mettre à jour, la surveiller et la sauvegarder ?
- **Le coût** : hébergement, stockage, transferts et temps humain, à un an et au volume prévu.
- **La réversibilité** : peut-on exporter toutes les données dans un format standard, et combien coûterait un changement de base ?
- **Les compétences** : l'équipe connaît-elle déjà la base et son langage ?
- **L'hébergement** : où sont les données, sous quelle juridiction, et qui peut couper le service ?

La réversibilité mérite une attention particulière. Le [chapitre sur la décision avant le code](/bdd/01-decider-avant-de-coder/) montre que changer de base principale coûte cher une fois le projet lancé. Une option facile à quitter laisse le droit de se tromper.

## Une grille pour l'Atelier

Reprenons l'Atelier, l'exemple où des membres portent des projets et y contribuent. Sa fiche de besoin indique environ 6 000 lectures et 400 écritures par jour, quelques mégaoctets de données, des adresses e-mail de membres, un petit budget et une équipe qui connaît SQL.

Deux contraintes sont posées : les données restent hébergées dans l'Union européenne, et l'export complet des données doit être possible. Trois options les respectent :

- **SQLite**, embarqué dans l'application, sur un serveur loué en France.
- **PostgreSQL géré** par un hébergeur français.
- **Firestore**, base document de Google, dans une région européenne.

Les critères ont un poids de 1 à 3, et les notes vont de 1, défavorable, à 5, favorable.

| Critère | Poids | SQLite | PostgreSQL géré | Firestore |
| --- | --- | --- | --- | --- |
| Questions principales | 3 | 5 | 5 | 3 |
| Exploitation | 2 | 4 | 5 | 4 |
| Coût | 2 | 5 | 3 | 3 |
| Réversibilité | 3 | 5 | 4 | 2 |
| Compétences | 1 | 5 | 4 | 2 |

Voici quelques justifications de notes. Firestore obtient 3 sur les questions principales, parce que lister les contributions d'un membre oblige à dupliquer des données dans plusieurs documents. SQLite obtient 4 en exploitation, parce que ses sauvegardes restent à organiser soi-même. Firestore obtient 2 en réversibilité, parce que ses requêtes et ses règles d'accès sont propres à ce service.

Le total de chaque option se calcule en multipliant chaque note par son poids, puis en additionnant :

- **SQLite** : 3 fois 5 font 15, 2 fois 4 font 8, 2 fois 5 font 10, 3 fois 5 font 15, 1 fois 5 fait 5. Le total vaut 15 plus 8 plus 10 plus 15 plus 5, soit 53.
- **PostgreSQL géré** : 3 fois 5 font 15, 2 fois 5 font 10, 2 fois 3 font 6, 3 fois 4 font 12, 1 fois 4 fait 4. Le total vaut 15 plus 10 plus 6 plus 12 plus 4, soit 47.
- **Firestore** : 3 fois 3 font 9, 2 fois 4 font 8, 2 fois 3 font 6, 3 fois 2 font 6, 1 fois 2 fait 2. Le total vaut 9 plus 8 plus 6 plus 6 plus 2, soit 31.

Le maximum possible est de 55 : la somme des poids vaut 3 plus 2 plus 2 plus 3 plus 1, soit 11, et 11 fois 5 font 55.

## Vérifier que le résultat tient

Une grille donne un résultat fragile si un seul jugement le fait basculer. Pour le vérifier, modifie un poids à la fois et refais le calcul.

Donnons à l'exploitation un poids de 3 au lieu de 2. SQLite gagne 4 points, puisque sa note d'exploitation est 4, et passe de 53 à 57. PostgreSQL géré gagne 5 points et passe de 47 à 52. L'ordre ne change pas : le résultat résiste à ce changement.

Ajoutons maintenant une contrainte : l'Atelier doit tourner sur deux serveurs d'application pour rester disponible pendant les mises à jour. Le fichier SQLite ne se partage pas simplement entre deux machines, donc SQLite est éliminé. PostgreSQL géré devient le choix. Ce test montre ce qui pourrait faire changer la décision. Il servira à écrire les conditions de réexamen de l'ADR.

Les notes restent des jugements. Une grille ne remplace pas la réflexion, elle la rend visible et discutable. Indique pour chaque note si elle repose sur une mesure, une documentation ou une hypothèse.

## Écrire l'ADR

Un ADR, pour *architecture decision record*, garde la trace d'une décision et de ses raisons. Le cours d'architecture logicielle présente son [format et ses règles de rédaction](/architecture-logicielle/06-adr/). Voici l'ADR de l'Atelier, qui suit ce format.

```markdown
# ADR-001 : SQLite comme base principale de l'Atelier

## Contexte
L'Atelier compte environ 200 membres. Il fait environ 6 000 lectures et 400 écritures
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
PostgreSQL géré : total de 47 sur 55, plus cher et moins utile tant que l'Atelier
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
Nous rouvrons la décision si l'Atelier doit tourner sur plusieurs serveurs,
si plus de 1 % des écritures attendent plus de 500 ms sur une semaine,
ou si un essai de restauration dépasse une heure.
```

Les conséquences contiennent des points négatifs. Un ADR qui ne montre que des avantages fait douter de son analyse. La section de réexamen transforme le test de la grille en conditions mesurables.

## Défendre une décision à l'oral

Présenter une décision technique devant un groupe suit la même logique que l'ADR. Une présentation de cinq minutes peut suivre cet ordre :

1. **Le besoin** : qui utilise l'application, ses questions principales, ses volumes et ses contraintes.
2. **Les options** : deux ou trois options sérieuses, et celles qui ont été éliminées par une contrainte.
3. **La comparaison** : les critères, leurs poids et le résultat.
4. **La décision** et ses conséquences, y compris les négatives.
5. **Les conditions de réexamen** : ce qui ferait changer d'avis.

La question la plus fréquente après une telle présentation est : "Pourquoi pas telle autre base ?" Une bonne réponse cite une question posée aux données, une contrainte ou un critère, avec un fait. "Firestore oblige à copier le pseudo d'un membre dans chaque projet" est une réponse. "Firestore, c'est moins bien" n'en est pas une.

## Les pièges d'un choix de base

Les mêmes erreurs reviennent dans beaucoup de projets :

- **Choisir par habitude ou par mode.** Une base utilisée dans le projet précédent ou très présente sur les réseaux sociaux n'est pas forcément adaptée aux questions de ce projet.
- **Préparer une charge imaginaire.** Une base répartie sur plusieurs machines pour une application qui aura quelques centaines d'utilisateurs ajoute de la complexité sans bénéfice.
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
