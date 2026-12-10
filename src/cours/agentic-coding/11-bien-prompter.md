---
title: "Formuler une tâche"
order: 11
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Formuler une tâche

**Question du chapitre : comment formuler une demande à un agent de code pour qu'il livre le résultat attendu, vérifiable et facile à relire ?**

Un agent travaille d'autant mieux qu'il connaît le résultat attendu et la preuve qui permet de le vérifier. Une consigne vague comme `"Améliore cette application"` l'oblige à deviner tes priorités : il choisira avec assurance une direction arbitraire et t'annoncera `"Terminé !"` sur une modification que tu n'avais pas demandée.

## Les quatre éléments d'une demande exploitable

Une tâche bien cadrée réunit quatre informations : l'**objectif** (le comportement à obtenir), le **contexte** (les points d'entrée, les erreurs exactes et les exemples utiles), les **contraintes** (le périmètre autorisé, les conventions à suivre et ce qu'il ne faut pas toucher) et le **critère de fin** (la preuve observable que la tâche est terminée).

La différence entre une demande floue (`"Améliore mon code"`) et une demande bornée se voit immédiatement sur un correctif ciblé :

```text
Dans src/price.js, corrige formatPrice pour conserver le signe
des montants négatifs : formatPrice(-5) doit renvoyer "-5,00 €".
Ne modifie que cette fonction.
Lance npm test, puis montre le diff et la sortie des tests.
```

Le même cadrage s'applique à une évolution d'interface :

```text
Sur la page /login, empêche l'envoi du formulaire si l'adresse e-mail
est invalide. Réutilise le système de validation déjà présent dans
src/forms/. La tâche est terminée quand :
- le message d'erreur apparaît sous le champ
- le formulaire n'est pas envoyé
- les tests existants passent
- un nouveau test couvre ce comportement.
```

## Définir la fin et donner des points d'entrée

Pour une correction simple, deux phrases suffisent. Pour une fonctionnalité, écris les critères d'acceptation avant de lancer l'agent : lorsqu'un résultat déçoit, la cause la plus fréquente est que personne n'avait défini ce que *"terminé"* voulait dire. Un critère utile est observable par du code ou par une inspection directe : un test précis qui passe, une commande qui ne produit plus l'erreur, un comportement visible dans l'interface, une compilation sans nouvel avertissement et un diff limité aux fichiers annoncés.

Inutile en revanche de copier tout le projet dans ton premier message. Donne l'objectif, quelques fichiers de départ et l'erreur complète (plutôt qu'un résumé), puis laisse le harness explorer le dépôt :

```text
Avant de modifier quoi que ce soit, examine les appelants de formatPrice
et les conventions de formatage déjà présentes dans le dépôt.
```

Pour un problème visuel, joins une capture d'écran. Cite le fichier et la ligne dès que tu les connais : le harness sait chercher avec `grep` et `read_file`, tu n'as pas besoin d'en faire une archive textuelle.

## Séparer recherche, plan et implémentation

Sur un problème complexe, découpe le travail en trois temps : comprendre le problème sans rien modifier, valider un plan d'action, puis implémenter. La plupart des harnesses proposent un mode plan qui bloque l'écriture pendant l'exploration. À défaut, demande-le explicitement :

```text
Sans modifier les fichiers, explique comment tu ajouterais un outil
list_files(path). Cite les fichiers concernés et les vérifications à faire.
```

Relire et corriger un plan coûte bien moins cher que de défaire un diff de 400 lignes (inutile en revanche de planifier pour trois lignes de CSS). Si ton idée reste encore floue, tu peux aussi demander à l'agent de t'interroger d'abord : `"Pose-moi les questions nécessaires pour lever les ambiguïtés, une à la fois."`

## Garder une portée bornée et travailler dans Git

Une tâche courte reste plus facile à exécuter, à tester, à relire et à annuler. `"Corrige la validation du formulaire de connexion"` fonctionne nettement mieux que `"Refactorise tout le frontend"`. Découpe les chantiers vastes en tranches livrables, sans pour autant saucissonner artificiellement une modification cohérente que l'agent peut traiter d'un bloc.

Travaille toujours sur une branche ou dans un *worktree* Git propre, et crée un commit avant de lancer l'agent. Chaque changement reste ainsi inspectable par `git diff` et réversible en une commande avec `git restore`.

## Vérifier le résultat, pas le discours

Les modèles produisent facilement des conclusions rassurantes (*"L'implémentation devrait maintenant fonctionner"*, *"J'ai soigneusement vérifié le code"*). Ce discours ne prouve rien. Les seuls signaux fiables viennent de l'environnement réel : build réussi, types et lint propres, tests verts, application lancée et diff relu ligne par ligne. Demande aussi explicitement les angles morts :

```text
Termine par la liste des vérifications que tu n'as pas pu faire.
```

Garde aussi en tête que **l'agent n'est pas la CI**. L'agent écrit du code, rédige des tests et ouvre une pull request, mais les vérifications déterministes (build, typage, lint, suite de tests, analyse de sécurité) restent exécutées par la CI, suivies d'une relecture humaine avant la fusion.

## Réagir quand une session dérape

Si une piste part dans la mauvaise direction, interromps tôt : chaque tour supplémentaire amplifie le bruit et le coût. Après deux corrections qui n'aboutissent pas, ferme la session et repars d'un contexte propre en reformulant ton prompt avec ce que tu viens d'apprendre, car l'historique des tentatives ratées pollue la fenêtre. Enfin, quand une même erreur revient d'une session à l'autre, cherche ce qui manque au système : une règle durable dans `AGENTS.md`, une procédure dédiée dans un skill ou un outil de vérification manquant.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis identifie une amélioration concrète que tu résumerais habituellement par *"Améliore ce module"*.

1. Réécris cette demande avec les quatre éléments (objectif, contexte avec points d'entrée, contraintes de périmètre et critère de fin observable).
2. Indique si la tâche mérite une phase de planification préalable sans écriture, et écris le prompt de cette première passe si c'est le cas.
3. Liste les trois vérifications concrètes que tu contrôles sur le diff et dans le terminal avant d'accepter le résultat.

## À retenir

1. Une tâche confiée à un agent gagne en fiabilité lorsqu'elle réunit quatre éléments précis : objectif, contexte (points d'entrée et erreurs exactes), contraintes de périmètre et critère de fin vérifiable.
2. Sur un chantier non trivial, séparer exploration, planification et implémentation sur une branche Git propre évite les diffs massifs impossibles à relire.
3. On juge le travail d'un agent sur des preuves réelles (diff, tests, build, CI et rendu observé), jamais sur l'assurance de sa réponse finale, et on repart d'une session propre dès que deux corrections échouent de suite.
