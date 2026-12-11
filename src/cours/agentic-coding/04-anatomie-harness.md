---
title: "Anatomie d'un harness"
order: 5
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Anatomie d'un harness

**Question du chapitre : quelles responsabilités un harness doit-il assumer autour de la boucle pour qu'un agent reste fiable, observable et maîtrisable en production ?**

La boucle de base d'un agent tient en trente lignes de code, mais un harness utilisable au quotidien demande bien plus. Chacune des huit responsabilités qui suivent répond à une panne concrète observée sur le terrain : une boucle infinie, un outil mal choisi, un secret qui fuit dans les journaux ou une tâche déclarée finie sans aucune preuve. Plusieurs d'entre elles ont leur propre chapitre ou leur page d'approfondissement, et cette page sert de carte pour les situer.

```mermaid
flowchart TB
  accTitle: Les huit responsabilités d'un harness autour de la boucle
  accDescr: L'orchestration porte la boucle. Avant l'appel au modèle, le harness construit le contexte à partir de l'état et de la mémoire. Après la demande d'outil, il contrôle les permissions, exécute l'outil puis vérifie le résultat. L'observabilité enregistre chaque étape et les évaluations rejouent des tâches sur l'ensemble.
  O["Orchestration et arrêt"]:::accent --> C["Construction du contexte"]
  S[("État, mémoire et sessions")] --> C
  C --> M["Appel au modèle"]
  M --> I["Interface des outils"]
  I --> P["Isolation, permissions et secrets"]
  P --> X["Exécution de l'outil"]
  X --> V["Vérification"]
  V --> S
  V --> O
  T["Observabilité"] -.->|"trace chaque étape"| O
  E["Évaluations"] -.->|"rejouent des tâches"| O
```

## Orchestration et arrêt

L'orchestrateur appelle le modèle et les outils, transmet leurs résultats au tour suivant et gère les erreurs, les nouvelles tentatives, les délais et les budgets (voir [la boucle agentique](/agentic-coding/03-boucle-agentique/#conditions-darret)).

Une nouvelle tentative automatique demande de la prudence. Relancer une lecture de fichier après un délai dépassé ne pose aucun problème. En revanche, relancer une écriture ou un appel d'API non idempotent (qui produit un nouvel effet à chaque exécution, comme débiter une carte bancaire) risque de l'exécuter deux fois, car la première tentative a pu réussir alors que sa réponse s'est perdue en chemin.

## Construction du contexte

Le harness décide de ce que le modèle voit à chaque appel : instructions système, règles du projet, demande initiale, extraits de fichiers, résultats récents, plan en cours et éléments relus depuis une mémoire externe. Comme la fenêtre de contexte a une taille finie, le harness doit écarter les informations inutiles et résumer ou compacter le reste (voir [le context engineering](/agentic-coding/05-context-engineering/)).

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

La description d'un outil fait partie intégrante de l'interface entre le modèle et la machine. Un nom vague, des arguments ambigus ou un retour brut de 5 000 lignes multiplient les erreurs de sélection. Un bon outil reste simple, borné et renvoie un message d'erreur exploitable qui aide le modèle à corriger son appel suivant. Les outils d'édition de fichiers concentrent ces difficultés, car un remplacement de texte peut échouer de plusieurs façons : la page sur [les outils d'édition de fichiers](/agentic-coding/03-outils-edition/) les détaille.

Sans mode strict, le modèle peut s'écarter du schéma. Avec le mode strict proposé par OpenAI et Anthropic, le fournisseur garantit un JSON conforme. Dans les deux cas, le schéma ne constitue pas une permission : c'est le code d'exécution du harness (`executeTool`) qui contrôle les valeurs reçues et les droits d'accès.

## Vérification

Après une modification, l'agent a besoin d'une observation exploitable pour savoir si son action a réussi. Un message générique comme `commande terminée` apporte très peu d'information. À l'inverse, la sortie d'une suite de tests, une erreur du compilateur, une capture d'écran, un diff Git, une validation de schéma JSON ou un contrôle métier écrit en code déterministe permettent au modèle de comparer le résultat réel à l'objectif.

[OpenAI décrit ce principe](https://openai.com/index/harness-engineering/) dans son retour d'expérience sur Codex : l'agent lance lui-même les tests, les linters et les outils d'inspection, et les contraintes d'architecture sont vérifiées par du code plutôt que par de simples recommandations en prose.

## État, mémoire et sessions

L'état d'une session regroupe tout ce qui décrit l'avancement courant : messages, actions exécutées, résultats, plan et budget restant. La mémoire conserve ce qui doit survivre au-delà d'une session. Pour permettre de reprendre une tâche longue après une coupure, le harness enregistre des points de contrôle réguliers (voir [mémoire et état](/agentic-coding/06-memoire/)).

## Isolation, permissions et secrets

Les outils donnent à l'agent un effet direct sur le monde extérieur. Le harness limite ce rayon d'action en combinant cinq barrières : l'exécution isolée (conteneur, machine virtuelle ou WebAssembly), des permissions accordées au plus juste, une liste explicite des hôtes réseau autorisés, une confirmation humaine avant toute action destructive ou coûteuse, et la conservation des secrets hors de la fenêtre de contexte.

La règle de fond ne varie pas : le modèle peut demander une action, mais une politique extérieure au modèle décide seule si elle est autorisée (voir [permissions et prompt injection](/agentic-coding/10-securite/)). Les [hooks](/agentic-coding/07-hooks/) appliquent cette politique en code à chaque appel d'outil, et la page [isoler un agent](/agentic-coding/10-isoler-un-agent/) décrit les mécanismes du système d'exploitation qui bornent ce qu'un processus peut atteindre.

## Observabilité

Les journaux et traces doivent permettre de reconstruire exactement ce que l'agent a fait : appels au modèle et versions utilisées, outils appelés avec leurs arguments et résultats, erreurs, tokens consommés, latence, validations humaines et identifiant de session.

La suite formée par l'objectif, les fichiers lus, les commandes exécutées, les modifications et les tests constitue une **trajectoire** :

```text
objectif
 → list_files(".")
 → read_file("src/price.ts")
 → edit_file("src/price.ts")
 → npm test : 1 échec
 → edit_file("src/price.ts")
 → npm test : 12 tests passent
 → réponse finale
```

Relire une trajectoire révèle vite la cause d'un échec : une information arrivée trop tard, un outil manquant, une règle inutile, une action répétée ou une tâche déclarée finie sans test. [OpenTelemetry](https://opentelemetry.io/) fournit un format commun pour collecter traces et métriques, avec des conventions dédiées aux appels de modèles (attributs `gen_ai.*`), mais il ne remplace pas les événements métier nécessaires pour comprendre une décision.

<details class="course-details">
<summary>Aller plus loin : un événement de trace exploitable</summary>

Une ligne de journal par appel d'outil suffit pour reconstruire une trajectoire, à condition qu'elle porte les bons champs. Voici un événement possible pour l'agent qui corrige `formatPrice` dans Comptoir, la boutique en ligne d'une librairie indépendante :

```json
{
  "session": "s_2026-12-11_0931",
  "tour": 4,
  "modele": "fournisseur/modele-intermediaire",
  "outil": "bash",
  "arguments": { "command": "npm test -- price" },
  "permission": "auto",
  "duree_ms": 2140,
  "resultat": "1 échec : formatPrice(-150) renvoie \"-2,-50 €\"",
  "tokens": { "entree": 18450, "sortie": 32, "cache_lu": 16800 }
}
```

Le champ `permission` indique qui a autorisé l'action (règle automatique, humain ou refus). Le champ `resultat` reste court et lisible, la sortie complète vit dans un fichier à part. Les compteurs de tokens permettent de relier une dérive de coût à un tour précis. Un secret ne doit jamais apparaître dans `arguments` ni dans `resultat` : le harness masque les valeurs connues avant d'écrire la ligne.

</details>

## Évaluations

*Approfondissement*

Les tests unitaires vérifient le code du harness, tandis que les **évaluations** mesurent le comportement du système complet sur un jeu de tâches représentatives. Une évaluation utile consigne la tâche et l'état initial du dépôt, les outils et permissions disponibles, un critère de réussite vérifiable par du code, le nombre maximal d'étapes, le coût et la latence observés, ainsi que les versions exactes du modèle, du prompt et du harness.

Conserver chaque échec réel comme test de régression évite de naviguer à vue : tu sais alors si un gain vient d'une mise à jour du modèle ou d'une amélioration du harness. Un agent est probabiliste, donc une tâche se rejoue plusieurs fois et on mesure un taux de réussite plutôt qu'un résultat unique. La page [évaluer un agent de code](/agentic-coding/04-evaluer-un-agent/) détaille les bancs publics comme SWE-bench, les métriques pass@k et pass^k et la construction d'un jeu de tâches maison.

## Commencer petit

Le prompt engineering, le context engineering et le harness engineering se complètent sans se remplacer. Le premier porte sur la formulation d'un appel précis, le deuxième sur les informations visibles par le modèle à cet instant, et le troisième sur l'exécution contrôlée de toute la tâche. Aucun des trois ne justifie de tout construire d'emblée.

La tentation classique consiste à concevoir un routeur, un planificateur, un critique et un superviseur avant d'avoir exécuté la moindre tâche. Mieux vaut démarrer avec un modèle, quelques outils et une boucle simple, puis n'ajouter une brique qu'en réponse à une panne réellement observée.

| Problème observé | Réponse adaptée |
| --- | --- |
| Le modèle oublie des informations | Travailler le contexte |
| Une capacité manque pour agir | Ajouter un outil |
| Une procédure revient souvent | Écrire un skill |
| Le contexte devient trop volumineux | Compaction ou sous-agent |
| Une opération est dangereuse | Permission ou isolation |
| Les sessions s'étendent sur plusieurs jours | Mémoire externe |

Une machine à états écrite pour compenser les limites d'un modèle de 2024 peut brider un modèle récent qui planifie seul une grande partie du travail. Évite donc de coder dans le harness une logique que le modèle gère déjà : le harness fournit les outils, le contexte, les retours de vérification, les permissions et le critère de réussite, tandis que le modèle choisit les actions.

## Exercice

L'équipe de **Comptoir**, la boutique en ligne d'une librairie indépendante, veut qu'un agent corrige chaque nuit les erreurs signalées par le linter dans `src/`. Tu peux aussi partir d'une tâche récurrente d'une application que tu utilises ou que tu aimerais créer.

1. Rédige le contrat d'un outil utile à cette tâche (nom, description précise, arguments attendus et exemple de message d'erreur exploitable).
2. Liste deux vérifications déterministes que le harness lance après chaque modification pour prouver que la tâche progresse.
3. Décris une panne plausible et indique quelle responsabilité du harness la prévient.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Un outil `run_lint(path)` décrit comme "Lance ESLint sur un fichier ou un dossier sous src/ et renvoie au plus 50 erreurs, avec fichier, ligne et règle". Son seul argument est un chemin relatif qui doit rester sous `src/`. En cas d'appel sur `../.env`, il renvoie `Erreur : chemin hors de src/ refusé, donne un chemin comme src/orders/returns.ts`, ce qui indique au modèle comment corriger son appel.

Après chaque modification, le harness relance le linter sur le fichier touché et `npm test`. Un nombre d'erreurs qui ne baisse pas d'un tour à l'autre est un signal d'arrêt.

Panne plausible : l'agent désactive une règle du linter avec un commentaire `eslint-disable` pour faire baisser le compteur. La vérification déterministe la prévient si elle compte aussi les commentaires de désactivation ajoutés dans le diff, et l'observabilité permet de retrouver le tour où l'agent a pris ce raccourci.

</details>

## À retenir

1. Un harness utilisable en production couvre huit responsabilités complémentaires : orchestration, contexte, interface des outils, vérification déterministe, état et mémoire, sécurité, observabilité des trajectoires et évaluations.
2. Le schéma JSON d'un outil ne remplace ni la validation des arguments ni les permissions : c'est toujours le code du harness, à l'extérieur du modèle, qui contrôle et autorise chaque action.
3. On conçoit un harness en partant d'une boucle simple et de quelques outils, puis en n'ajoutant de la complexité qu'en réponse à une panne réellement observée dans les trajectoires.
