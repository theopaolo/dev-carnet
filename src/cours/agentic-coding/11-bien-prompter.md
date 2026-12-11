---
title: "Formuler une tâche"
order: 4
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Formuler une tâche

**Question du chapitre : comment formuler une demande à un agent de code pour qu'il livre le résultat attendu, vérifiable et facile à relire ?**

Un agent travaille d'autant mieux qu'il connaît le résultat attendu et la preuve qui permet de le vérifier. Une consigne vague comme `"Améliore cette application"` l'oblige à deviner tes priorités : il choisira avec assurance une direction arbitraire et t'annoncera `"Terminé !"` sur une modification que tu n'avais pas demandée.

## Les quatre éléments d'une demande exploitable

Une tâche bien cadrée réunit quatre informations : l'**objectif** (le comportement à obtenir), le **contexte** (les points d'entrée, les erreurs exactes et les exemples utiles), les **contraintes** (le périmètre autorisé, les conventions à suivre et ce qu'il ne faut pas toucher) et le **critère de fin** (la preuve observable que la tâche est terminée).

La différence entre une demande floue (`"Améliore mon code"`) et une demande bornée se voit immédiatement sur un correctif ciblé dans Comptoir, la boutique en ligne d'une librairie indépendante :

```text
Dans src/price.ts, corrige formatPrice pour conserver le signe
des montants négatifs : formatPrice(-150) doit renvoyer "-1,50 €"
et non "-2,-50 €" (les montants sont en centimes).
Ne modifie que cette fonction.
Lance npm test, puis montre le diff et la sortie des tests.
```

Le même cadrage s'applique à une évolution d'interface :

```text
Sur la page /connexion, empêche l'envoi du formulaire si l'adresse e-mail
est invalide. Réutilise le système de validation déjà présent dans
src/forms/. La tâche est terminée quand :
- le message d'erreur apparaît sous le champ
- le formulaire n'est pas envoyé
- les tests existants passent
- un nouveau test couvre ce comportement.
```

## Définir la fin et donner des points d'entrée

Pour une correction simple, deux phrases suffisent. Pour une fonctionnalité, écris les critères d'acceptation avant de lancer l'agent : lorsqu'un résultat déçoit, une cause fréquente est que personne n'avait défini ce que *"terminé"* voulait dire. Un critère utile est observable par du code ou par une inspection directe : un test précis qui passe, une commande qui ne produit plus l'erreur, un comportement visible dans l'interface, une compilation sans nouvel avertissement et un diff limité aux fichiers annoncés.

Inutile en revanche de copier tout le projet dans ton premier message. Donne l'objectif, quelques fichiers de départ et l'erreur complète (plutôt qu'un résumé), puis laisse l'agent explorer le dépôt :

```text
Avant de modifier quoi que ce soit, examine les appelants de formatPrice
et les conventions de formatage déjà présentes dans le dépôt.
```

Pour un problème visuel, joins une capture d'écran. Cite le fichier et la ligne dès que tu les connais. L'agent sait chercher avec `grep` et lire les fichiers lui-même, inutile de coller leur contenu.

## Séparer recherche, plan et implémentation

Sur un problème complexe, découpe le travail en trois temps : comprendre le problème sans rien modifier, valider un plan d'action, puis implémenter. La plupart des harnesses proposent un mode plan qui bloque l'écriture pendant l'exploration. À défaut, demande-le explicitement :

```text
Sans modifier les fichiers, explique comment tu ajouterais le
remboursement partiel d'une commande dans src/orders/. Cite les fichiers
concernés, les tests existants à relancer et ceux à écrire.
```

Relire et corriger un plan coûte bien moins cher que de défaire un diff de 400 lignes (inutile en revanche de planifier pour trois lignes de CSS). Si ton idée reste encore floue, tu peux aussi demander à l'agent de t'interroger d'abord : `"Pose-moi les questions nécessaires pour lever les ambiguïtés, une à la fois."`

```mermaid
flowchart LR
  accTitle: Séparer recherche, plan et implémentation
  accDescr: L'agent explore le dépôt sans écrire, propose un plan que la personne relit, puis implémente et vérifie. Un plan refusé renvoie à l'exploration, un test qui échoue renvoie à l'implémentation.
  R["Explorer sans écrire"] --> P["Proposer un plan"]
  P --> V{"Plan relu par toi"}
  V -->|"à corriger"| R
  V -->|"validé"| I["Implémenter"]
  I --> T["Lancer les tests"]
  T -->|"échec"| I
  T -->|"vert"| D["Diff et sortie des tests"]:::accent
```

## Écrire le test ou la spécification d'abord

*Approfondissement*

Un agent qui modifie du code sans test pour le juger a deux façons de conclure : relire son propre travail ou te demander ton avis. Un test écrit avant l'implémentation lui donne une troisième voie, déterministe. La méthode du développement piloté par les tests (*test-driven development*) se transpose directement : demande d'abord un test qui échoue et montre l'échec, relis ce test, puis demande l'implémentation qui le fait passer sans modifier le test.

```text
Écris dans src/price.test.ts un test qui vérifie que formatPrice(-150)
renvoie "-1,50 €". Lance-le et montre qu'il échoue. Ne touche pas encore
à src/price.ts.
```

La séparation compte parce qu'un agent sous pression de faire passer des tests peut affaiblir le test au lieu de corriger le code. Relire le test avant l'implémentation, puis vérifier dans le diff final que le fichier de test n'a pas bougé, ferme cette porte.

Pour une fonctionnalité plus large, la même logique s'applique à une spécification écrite (*spec-driven development*). Un fichier court décrit le comportement attendu, les cas limites et les critères d'acceptation, et sert de contrat entre toi et l'agent. Ce fichier vit dans le dépôt, survit à la session et se relit au démarrage suivant, comme un fichier de progression. Une spécification trop détaillée a la contrepartie inverse : elle fige des choix d'implémentation que l'agent aurait mieux faits en lisant le code.

<details class="course-details">
<summary>Aller plus loin : une spécification de fonctionnalité pour Comptoir</summary>

```markdown
# Remboursement partiel d'une commande

## Comportement
Un libraire rembourse une partie d'une commande depuis la fiche commande.
Le montant remboursé ne dépasse jamais le montant payé moins les
remboursements déjà faits.

## Cas limites
- Montant nul ou négatif : refusé avec un message
- Commande non payée : bouton absent
- Deux remboursements simultanés : un seul passe

## Critères d'acceptation
- Tests unitaires dans src/orders/refund.test.ts
- Le total remboursé est stocké en centimes entiers
- Aucun appel réel à l'API de paiement dans les tests
```

</details>

## Garder une portée bornée et travailler dans Git

Une tâche courte reste plus facile à exécuter, à tester, à relire et à annuler. `"Corrige la validation du formulaire de connexion"` fonctionne nettement mieux que `"Refactorise tout le frontend"`. Découpe les chantiers vastes en tranches livrables, sans pour autant saucissonner artificiellement une modification cohérente que l'agent peut traiter d'un bloc.

Travaille toujours sur une branche ou dans un *worktree* Git (une seconde copie de travail du dépôt, rattachée à sa propre branche), et crée un commit avant de lancer l'agent. Chaque changement reste ainsi inspectable par `git diff`. Pour tout annuler, `git restore .` rétablit les fichiers suivis et `git clean -fd` supprime ceux que l'agent a créés.

## Vérifier le résultat, pas le discours

Les modèles produisent facilement des conclusions rassurantes (*"L'implémentation devrait maintenant fonctionner"*, *"J'ai soigneusement vérifié le code"*). Ce discours ne prouve rien. Les seuls signaux fiables viennent de l'environnement réel : build réussi, types et lint propres, tests verts, application lancée et diff relu ligne par ligne. Demande aussi explicitement les angles morts :

```text
Termine par la liste des vérifications que tu n'as pas pu faire.
```

L'agent lance les tests pendant son travail, mais son résultat ne suffit pas pour fusionner. L'intégration continue (CI) relance build, typage, lint, tests et analyse de sécurité dans un environnement propre que l'agent ne contrôle pas, puis une personne relit avant la fusion.

## Ce que coûte la relecture

*Approfondissement*

L'impression de vitesse ne vaut pas une mesure. En juillet 2025, l'organisme de recherche METR a publié un [essai contrôlé](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) sur 16 développeurs expérimentés travaillant sur leurs propres projets open source, avec 246 tâches réelles tirées au sort avec ou sans IA. Avec les outils du début 2025, principalement Cursor et des modèles Claude, ils ont mis 19 % de temps en plus. Avant l'étude, ils prévoyaient un gain de 24 %, et après l'étude, ils pensaient encore avoir gagné 20 %. Le résultat porte sur des experts de grands dépôts qu'ils connaissaient par cœur, avec des modèles depuis dépassés : il ne se généralise pas à tous les contextes, mais il montre qu'un ressenti de productivité ne remplace pas une mesure.

L'étude pointe une partie du coût : le temps passé à formuler, attendre, relire et corriger. Ce coût grandit avec la taille du diff, ce qui justifie de borner chaque tâche. Un autre coût se voit plus tard. Un code accepté sans être compris crée une dette de compréhension : le jour où il casse, personne dans l'équipe ne sait l'expliquer. Relire chaque diff comme celui d'un collègue, et écrire soi-même régulièrement les parties qu'on veut maîtriser, garde cette dette sous contrôle.

## Réagir quand une session dérape

Si une piste part dans la mauvaise direction, interromps tôt : chaque tour supplémentaire amplifie le bruit et le coût. Après deux corrections qui n'aboutissent pas, ferme la session et repars d'un contexte propre en reformulant ton prompt avec ce que tu viens d'apprendre, car l'historique des tentatives ratées pollue la fenêtre. Enfin, quand une même erreur revient d'une session à l'autre, cherche ce qui manque au système : une règle durable dans `AGENTS.md`, une procédure dédiée dans un skill ou un outil de vérification manquant.

## Exercice

Un libraire de **Comptoir**, la boutique en ligne d'une librairie indépendante, signale que la page des retours est lente et confuse. La demande arrive sous la forme `"Améliore la page des retours"`. Tu peux aussi partir d'une demande vague d'une application que tu utilises ou que tu aimerais créer.

1. Réécris cette demande avec les quatre éléments (objectif, contexte avec points d'entrée, contraintes de périmètre et critère de fin observable).
2. Indique si la tâche mérite une phase de planification préalable sans écriture, et écris le prompt de cette première passe si c'est le cas.
3. Liste les trois vérifications concrètes que tu contrôles sur le diff et dans le terminal avant d'accepter le résultat.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

La demande vague cache deux problèmes distincts, la lenteur et la confusion. Une tâche bornée en traite un seul :

```text
La page /compte/retours met plus de 3 secondes à s'afficher pour un
client qui a 40 commandes. Mesure d'abord le temps de la requête dans
src/orders/returns.ts. Objectif : moins de 500 ms sur ce cas.
Ne change pas le rendu de la page. Ajoute un test qui crée 40 commandes
et vérifie le nombre de requêtes à la base. Montre le diff, la mesure
avant et après, et la sortie de npm test.
```

La cause est inconnue, donc une passe de recherche sans écriture se justifie : `"Sans modifier les fichiers, trouve pourquoi /compte/retours est lent pour un client qui a 40 commandes. Montre la requête en cause et propose deux corrections."`

Avant d'accepter : le diff ne touche que `src/orders/` et le test ajouté, `npm test` passe en entier, et la mesure après correction est reproduite par toi et non seulement annoncée par l'agent.

</details>

## À retenir

1. Une tâche confiée à un agent gagne en fiabilité lorsqu'elle réunit quatre éléments précis : objectif, contexte (points d'entrée et erreurs exactes), contraintes de périmètre et critère de fin vérifiable.
2. Sur un chantier non trivial, valider un plan avant d'écrire et borner la portée de chaque tâche gardent le diff assez petit pour être relu, et une branche Git dédiée le rend réversible.
3. On juge le travail d'un agent sur des preuves réelles (diff, tests, build, CI et rendu observé), jamais sur l'assurance de sa réponse finale, et on repart d'une session propre dès que deux corrections échouent de suite.
