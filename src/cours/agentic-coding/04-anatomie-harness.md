---
title: "Anatomie d'un harness"
order: 4
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Anatomie d'un harness

**Question du chapitre : quelles responsabilités un harness doit-il assumer autour de la boucle pour qu'un agent reste fiable, observable et maîtrisable en production ?**

La boucle de base d'un agent tient en trente lignes de code, mais un harness utilisable au quotidien demande bien plus. Chacune des huit responsabilités qui suivent répond à une panne concrète observée sur le terrain : une boucle infinie, un outil mal choisi, un secret qui fuit dans les journaux ou une tâche déclarée finie sans aucune preuve.

## Orchestration et arrêt

L'orchestrateur appelle le modèle et les outils, transmet leurs résultats au tour suivant et gère les erreurs, les nouvelles tentatives, les délais et les budgets (voir [la boucle agentique](/agentic-coding/03-boucle-agentique/#conditions-darret)).

Une nouvelle tentative automatique demande de la prudence. Relancer une lecture de fichier après un délai dépassé ne pose aucun problème. En revanche, relancer une écriture ou un appel d'API non idempotent risque de l'exécuter deux fois, car la première tentative a pu réussir alors que sa réponse s'est perdue en chemin.

## Construction du contexte

Le harness décide de ce que le modèle voit à chaque appel : instructions système, règles du projet, demande initiale, extraits de fichiers, résultats récents, plan en cours et éléments relus depuis une mémoire externe. Comme la fenêtre de contexte a une taille finie, le harness doit sélectionner, résumer ou compacter les informations inutiles (voir [le context engineering](/agentic-coding/05-context-engineering/)).

## Interface des outils

Un outil expose au modèle quatre éléments : un nom, une description, un schéma d'arguments et un format de résultat. Voici comment `read_file` est déclaré dans `mini-harness` au format envoyé à OpenRouter :

```json
{
  "type": "function",
  "function": {
    "name": "read_file",
    "description": "Lit un fichier texte situé sous le répertoire courant de la harness. Refuse les chemins qui sortent du cwd et les fichiers cachés (commençant par '.').",
    "parameters": {
      "type": "object",
      "properties": {
        "path": {
          "type": "string",
          "description": "Chemin relatif au cwd de la harness. Exemples: 'README.md', 'src/app/harness.ts', 'notes/rapport.md'."
        }
      },
      "required": ["path"],
      "additionalProperties": false
    }
  }
}
```

La description d'un outil fait partie intégrante de l'interface entre le modèle et la machine. Un nom vague, des arguments ambigus ou un retour brut de 5 000 lignes multiplient les erreurs de sélection. Un bon outil reste simple, borné et renvoie un message d'erreur exploitable qui aide le modèle à corriger son appel suivant.

Attention à une confusion fréquente : le schéma JSON décrit l'appel attendu, mais il ne le valide pas et ne constitue pas une permission. L'option `additionalProperties: false` indique au modèle de ne pas ajouter d'argument, mais c'est bien le code d'exécution du harness (`executeTool`) qui contrôle réellement les valeurs reçues et les droits d'accès.

## Vérification

Après une modification, l'agent a besoin d'une observation exploitable pour savoir si son action a réussi. Un message générique comme `commande terminée` apporte très peu d'information. À l'inverse, la sortie d'une suite de tests, une erreur du compilateur, une capture d'écran, un diff Git, une validation de schéma JSON ou un contrôle métier écrit en code déterministe permettent au modèle de comparer le résultat réel à l'objectif.

[OpenAI décrit ce principe](https://openai.com/index/harness-engineering/) dans son retour d'expérience sur Codex : l'agent lance lui-même les tests, les linters et les outils d'inspection, et les contraintes d'architecture sont vérifiées par du code plutôt que par de simples recommandations en prose.

## État, mémoire et sessions

L'état d'une session regroupe tout ce qui décrit l'avancement courant : messages, actions exécutées, résultats, plan et budget restant. La mémoire conserve ce qui doit survivre au-delà d'une session. Pour permettre de reprendre une tâche longue après une coupure, le harness enregistre des points de contrôle réguliers (voir [mémoire et état](/agentic-coding/06-memoire/)).

## Isolation, permissions et secrets

Les outils donnent à l'agent un effet direct sur le monde extérieur. Le harness limite ce rayon d'action en combinant cinq barrières : l'exécution isolée (conteneur, machine virtuelle ou WebAssembly), des permissions accordées au plus juste, une liste explicite des hôtes réseau autorisés, une confirmation humaine avant toute action destructive ou coûteuse, et la conservation des secrets hors de la fenêtre de contexte.

La règle de fond ne varie pas : le modèle peut demander une action, mais une politique extérieure au modèle décide seule si elle est autorisée (voir [permissions et prompt injection](/agentic-coding/10-securite/)).

## Observabilité

Les journaux et traces doivent permettre de reconstruire exactement ce que l'agent a fait : appels au modèle et versions utilisées, outils appelés avec leurs arguments et résultats, erreurs, tokens consommés, latence, validations humaines et identifiant de session.

La suite formée par l'objectif, les fichiers lus, les commandes exécutées, les modifications et les tests constitue une **trajectoire** :

```text
objectif
 → list_files(".")
 → read_file("src/price.js")
 → edit_file("src/price.js")
 → npm test : 1 échec
 → edit_file("src/price.js")
 → npm test : 12 tests passent
 → réponse finale
```

Relire une trajectoire révèle vite la cause d'un échec : une information arrivée trop tard, un outil manquant, une règle inutile, une action répétée ou une tâche déclarée finie sans test. [OpenTelemetry](https://opentelemetry.io/) fournit un format commun pour collecter traces et métriques, mais il ne remplace pas les événements métier nécessaires pour comprendre une décision.

## Évaluations

Les tests unitaires vérifient le code du harness, tandis que les **évaluations** mesurent le comportement du système complet sur un jeu de tâches représentatives. Une évaluation utile consigne la tâche et l'état initial du dépôt, les outils et permissions disponibles, un critère de réussite vérifiable par du code, le nombre maximal d'étapes, le coût et la latence observés, ainsi que les versions exactes du modèle, du prompt et du harness.

Conserver chaque échec réel comme test de régression évite de naviguer à vue : tu sais alors si un gain vient d'une mise à jour du modèle ou d'une amélioration du harness.

## Prompt, contexte et harness

Le prompt engineering, le context engineering et le harness engineering se complètent sans se remplacer. Le premier porte sur la formulation d'un appel précis, le deuxième sur les informations visibles par le modèle à cet instant, et le troisième sur l'exécution contrôlée de toute la tâche.

| Niveau | Question centrale | Exemple concret |
| --- | --- | --- |
| Prompt engineering | Comment formuler l'instruction de cet appel ? | Rôle, tâche et format de réponse |
| Context engineering | Quelles informations le modèle doit-il voir maintenant ? | Fichiers, résultats d'outils et souvenirs utiles |
| Harness engineering | Comment le système exécute-t-il la tâche de façon contrôlée ? | Boucle, outils limités, état, mesures |

## Commencer petit

La tentation classique consiste à concevoir un routeur, un planificateur, un critique et un superviseur avant d'avoir exécuté la moindre tâche. Mieux vaut démarrer avec un modèle, quelques outils et une boucle simple, puis n'ajouter une brique qu'en réponse à une panne réellement observée.

| Problème observé | Réponse adaptée |
| --- | --- |
| Le modèle oublie des informations | Travailler le contexte |
| Une capacité manque pour agir | Ajouter un outil |
| Une procédure revient souvent | Écrire un skill |
| Le contexte devient trop volumineux | Compaction ou sous-agent |
| Une opération est dangereuse | Permission ou isolation |
| Les sessions s'étendent sur plusieurs jours | Mémoire externe |

Les modèles progressent plus vite que l'orchestration. Une machine à états rigide utile en 2024 peut devenir un frein avec des modèles récents qui planifient seuls une grande partie du travail. Évite donc de coder dans le harness une logique que le modèle gère déjà : le harness fournit les outils, le contexte, les retours de vérification, les permissions et le critère de réussite, tandis que le modèle choisit les actions.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis imagine qu'un agent doit y automatiser une tâche récurrente (par exemple mettre à jour des dépendances ou corriger des erreurs signalées par un linter).

1. Rédige le contrat d'un outil utile à cette tâche (nom, description précise, arguments attendus et exemple de message d'erreur exploitable).
2. Liste deux vérifications déterministes que le harness doit lancer après chaque modification pour prouver que la tâche progresse.
3. Décris une panne plausible (boucle infinie, commande dangereuse ou secret exposé) et indique quelle responsabilité du harness la prévient.

## À retenir

1. Un harness utilisable en production couvre huit responsabilités complémentaires : orchestration, contexte, interface des outils, vérification déterministe, état et mémoire, sécurité, observabilité des trajectoires et évaluations.
2. Le schéma JSON d'un outil ne remplace ni la validation des arguments ni les permissions : c'est toujours le code du harness, à l'extérieur du modèle, qui contrôle et autorise chaque action.
3. On conçoit un harness en partant d'une boucle simple et de quelques outils, puis en n'ajoutant de la complexité qu'en réponse à une panne réellement observée dans les trajectoires.
