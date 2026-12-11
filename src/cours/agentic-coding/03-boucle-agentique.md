---
title: "La boucle agentique"
order: 3
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# La boucle agentique

**Question du chapitre : comment la boucle d'un harness fait-elle dialoguer le modèle et les outils message par message, et qu'est-ce qui l'empêche de tourner sans fin ?**

Derrière un terminal, un IDE ou une application web, tous les agents de code exécutent la même boucle : appeler le modèle, exécuter l'outil demandé, ajouter son résultat au contexte et rappeler le modèle jusqu'à obtenir une réponse finale. Comprendre ce cycle message par message permet de diagnostiquer la majorité des pannes d'un agent.

## Deux tours de tool calling

Prenons la demande `"Lis README.md et résume le projet"`. Le harness a besoin de deux appels successifs au modèle : le premier renvoie une demande d'outil, et le second produit la réponse finale une fois le fichier lu. Avance pas à pas dans le diagramme et arrête-toi avant le retour de l'outil pour observer ce que le modèle sait à chaque instant.

```animated
sequenceDiagram
  accTitle: Deux tours de tool calling
  accDescr: Le modèle demande un outil, le harness l'exécute, le résultat revient dans messages[].
  participant U as Personne
  participant H as Harness
  participant M as Modèle
  participant T as read_file
  %% ctx: system 1200 Prompt système
  %% ctx: tools 150 Définition de read_file
  U->>H: Lis README.md et résume le projet
  %% ctx: user 15 Lis README.md et résume le projet
  %% note: Le harness ajoute la demande à messages[]. Le modèle ne l'a pas encore vue.
  H->>M: messages[] + définition des outils
  %% note: Le modèle reçoit le contexte. Il ne connaît pas le dépôt.
  M-->>H: tool_call call_1 : read_file("README.md")
  %% ctx: assistant 25 tool_call call_1 : read_file("README.md")
  %% note: Écrire read_file(...) ne lit pas le fichier. Le modèle renvoie une demande d'outil avec un identifiant.
  H->>H: Contrôle de permission
  %% note: Le harness valide les arguments et la permission avant d'exécuter.
  H->>T: read_file("README.md")
  T-->>H: Contenu du fichier
  %% ctx: tool 800 Résultat de call_1 : contenu de README.md
  %% note: Le résultat entre dans messages[] avec role: tool et le même tool_call_id.
  H->>M: messages[] complet
  %% note: Le modèle ne garde rien entre deux appels. Le harness renvoie tout le contexte.
  M-->>H: Réponse finale
  %% ctx: assistant 180 Résumé du projet
  %% note: Pas de nouvelle demande d'outil : la boucle s'arrête.
  H-->>U: Résumé du projet
```

Le harness maintient un tableau `messages[]` et l'envoie en entier à chaque appel au modèle, accompagné de la liste des outils disponibles. À la fin des deux tours, ce tableau contient cinq entrées :

```json
[
  { "role": "system", "content": "Tu es un agent. Tu peux utiliser des outils…" },
  { "role": "user", "content": "Lis README.md et résume le projet" },
  {
    "role": "assistant",
    "content": null,
    "tool_calls": [
      { "id": "call_1", "type": "function",
        "function": { "name": "read_file", "arguments": "{\"path\":\"README.md\"}" } }
    ]
  },
  { "role": "tool", "tool_call_id": "call_1", "content": "# Mini harness\nUne boucle et un outil." },
  { "role": "assistant", "content": "Le projet est un harness minimal…" }
]
```

Ce format correspond à l'API Chat Completions utilisée par OpenRouter et par `mini-harness`. L'API d'Anthropic et la Responses API d'OpenAI emploient d'autres enveloppes JSON, mais la mécanique de boucle reste identique.

## Les deux règles de la boucle

Deux invariants maintiennent l'historique `messages[]` cohérent d'un tour à l'autre.

D'abord, **le message assistant doit conserver ses `tool_calls`**. Si le harness oublie d'enregistrer la demande avant d'ajouter le résultat de l'outil, le modèle reçoit une observation qu'il n'a jamais demandée et la plupart des API rejettent la requête.

```typescript
// Le message complet, avec ses tool_calls
messages.push(turn.message);
```

Ensuite, **chaque appel d'outil doit recevoir un résultat portant le même identifiant**. L'identifiant `call_1` relie une demande précise à son observation. Lorsque le modèle demande trois outils dans un même tour, le harness renvoie trois messages `role: "tool"`, chacun relié à son `tool_call_id`. Si un résultat manque, l'API refuse aussi la requête suivante.

```typescript
messages.push({ role: "tool", tool_call_id: toolCall.id, content: result });
```

La sortie normale de la boucle vient du modèle : dès que sa réponse ne contient plus de `tool_calls`, il considère la tâche terminée. Le harness ne devine pas cet état à partir du texte. L'API le lui donne dans un champ dédié, `finish_reason` dans Chat Completions et `stop_reason` dans l'API d'Anthropic :

| Valeur renvoyée | Sens | Réaction du harness |
| --- | --- | --- |
| `tool_calls` (`tool_use` chez Anthropic) | Le modèle demande un ou plusieurs outils | Exécuter les outils, ajouter les résultats, rappeler le modèle |
| `stop` (`end_turn`) | Le modèle a terminé sa réponse | Sortir de la boucle et rendre la réponse |
| `length` (`max_tokens`) | La réponse a été coupée par la limite de tokens de sortie | Ne pas la traiter comme finale : relancer avec une limite plus haute ou signaler l'échec |

`mini-harness` normalise ces valeurs en deux états, `tool_use` et `end_turn`, quel que soit le modèle choisi sur OpenRouter. Le harness impose enfin ses propres garde-fous d'arrêt pour encadrer les dérives.

<details class="course-details">
<summary>Aller plus loin : appels parallèles et raisonnement entrelacé</summary>

Un modèle peut demander plusieurs outils dans un même message, par exemple lire `src/price.ts` et `src/price.test.ts` d'un coup. Le message assistant porte alors un tableau `tool_calls` de deux entrées, et le harness renvoie deux messages `role: "tool"` avant de rappeler le modèle. Le harness peut exécuter deux lectures en parallèle, mais il exécute deux écritures sur le même fichier l'une après l'autre. Certaines API laissent désactiver ce comportement (`parallel_tool_calls: false` chez OpenAI).

Les modèles de raisonnement ajoutent une contrainte. Avec la réflexion étendue d'Anthropic, le message assistant contient des blocs `thinking` avant ses appels d'outils, et le harness doit les renvoyer tels quels, signature comprise, au tour suivant. S'il les retire, l'API rejette la requête ou le modèle perd le fil de son raisonnement entre deux outils. Cette règle s'ajoute aux deux invariants de la boucle : on conserve le message assistant complet, sans le nettoyer.

</details>

## Une erreur est aussi une observation

Si `README.md` n'existe pas, le harness ne plante pas et n'interrompt pas la session. Il renvoie simplement le message d'erreur comme résultat de l'outil, ce qui permet au modèle de changer de stratégie : explorer le dossier, demander une précision ou signaler l'absence du fichier sans inventer son contenu.

```animated
sequenceDiagram
  accTitle: Un outil qui échoue
  accDescr: L'erreur revient au modèle comme un résultat normal, et il change de stratégie.
  participant H as Harness
  participant M as Modèle
  participant T as Outils
  %% ctx: system 1200 Prompt système
  %% ctx: tools 300 read_file, list_files
  %% ctx: user 15 Lis README.md et résume le projet
  H->>M: messages[]
  M-->>H: tool_call call_1 : read_file("README.md")
  %% ctx: assistant 25 read_file("README.md")
  H->>T: read_file("README.md")
  T-->>H: Erreur : README.md introuvable
  %% ctx: tool 12 Erreur : README.md introuvable
  %% note: Le harness renvoie l'erreur avec role: tool et tool_call_id: call_1. La boucle continue.
  H->>M: messages[]
  M-->>H: tool_call call_2 : list_files(".")
  %% ctx: assistant 20 list_files(".")
  %% note: Le modèle change de stratégie. Il explore avant de relire.
  H->>T: list_files(".")
  T-->>H: docs/README.md, src/, package.json
  %% ctx: tool 60 Arborescence
  H->>M: messages[]
  M-->>H: tool_call call_3 : read_file("docs/README.md")
  %% ctx: assistant 25 read_file("docs/README.md")
  H->>T: read_file("docs/README.md")
  T-->>H: Contenu du fichier
  %% ctx: tool 800 Contenu de docs/README.md
  H->>M: messages[]
  M-->>H: Réponse finale
  %% ctx: assistant 180 Résumé du projet
```

Si tu joues le rôle du harness face à un appel `read_file("README.md")` sur un fichier absent, voici exactement le message que tu ajoutes à `messages[]` :

```json
{ "role": "tool", "tool_call_id": "call_1", "content": "Erreur : README.md introuvable" }
```

## La boucle complète

Une tâche réelle demande plusieurs tours. Chaque tour ajoute une demande d'outil et son résultat, ce qui fait grossir le contexte jusqu'à la réponse finale. Le harness reste au centre de chaque échange : le modèle et les outils ne communiquent jamais directement. Les outils côté serveur, comme la recherche web hébergée par le fournisseur, font exception : l'API les exécute sans passer par le harness.

```animated loop
sequenceDiagram
  accTitle: La boucle agentique
  accDescr: Chaque tour ajoute une demande d'outil et son résultat. Le contexte grandit jusqu'à la réponse finale.
  participant U as Personne
  participant H as Harness
  participant M as Modèle
  participant T as Outils
  %% ctx: system 1200 Prompt système
  %% ctx: tools 600 Définitions de read_file, edit_file, bash
  U->>H: Dans Comptoir, corrige formatPrice pour les montants négatifs
  %% ctx: user 40 Corrige formatPrice pour les montants négatifs
  loop Tant que le modèle demande un outil
    H->>M: messages[]
    %% note: Premier tour. Le modèle ne connaît que la mission et la liste des outils.
    M-->>H: tool_call read_file("src/price.ts")
    %% ctx: assistant 25 read_file("src/price.ts")
    H->>T: read_file("src/price.ts")
    T-->>H: 48 lignes
    %% ctx: tool 700 Contenu de src/price.ts
    %% note: Les résultats d'outils pèsent le plus lourd dans le contexte.
    H->>M: messages[]
    %% note: Deuxième tour. Le contexte contient maintenant le fichier lu.
    M-->>H: tool_call edit_file("src/price.ts", …)
    %% ctx: assistant 120 edit_file("src/price.ts", …)
    H->>T: edit_file("src/price.ts", …)
    T-->>H: Fichier modifié
    %% ctx: tool 40 Diff appliqué
    H->>M: messages[]
    %% note: Troisième tour. Le modèle demande une preuve : les tests.
    M-->>H: tool_call bash("npm test")
    %% ctx: assistant 20 bash("npm test")
    H->>T: npm test
    T-->>H: 12 tests passent
    %% ctx: tool 400 Sortie de npm test
  end
  H->>M: messages[]
  M-->>H: Réponse finale
  %% ctx: assistant 150 Diff et résultat des tests
  %% note: Le modèle répond sans demander d'outil. Le harness arrête la boucle.
  H-->>U: Diff et résultat des tests
```

En pseudo-code, la boucle intègre les limites que le modèle ne contrôle pas :

```text
charger l'état de la session

tant que le budget autorise une nouvelle étape :
  construire le contexte utile
  demander la prochaine action au modèle

  si le modèle produit une réponse finale :
    valider et retourner la réponse

  vérifier que l'action respecte la politique d'accès
  exécuter l'outil dans l'environnement prévu
  ajouter le résultat à l'état de la session

demander une décision humaine ou arrêter la tâche
```

## Conditions d'arrêt

S'appuyer uniquement sur la décision du modèle pour arrêter la boucle est risqué : un modèle peut répéter la même commande, tourner en rond sur une erreur ou accumuler des coûts d'API. Le harness ajoute donc cinq conditions d'arrêt externes : un nombre maximal de tours, un budget de tokens ou de dépense, un délai maximal (*timeout*) par appel au modèle ou à un outil, un blocage en cas d'action interdite ou d'échecs répétés, et une pause pour validation humaine sur les opérations sensibles.

Dans `mini-harness`, ces limites sont fixées à 15 tours, 120 secondes par appel au modèle et 60 secondes par outil. Au-delà de 15 tours, le programme s'arrête proprement avec le message `Arrêt propre: maximum de 15 tours dépassé.`

## Le patron ReAct

*Approfondissement*

Le patron [ReAct](https://arxiv.org/abs/2210.03629) (Yao et al., 2022) formalise cette alternance entre raisonnement (*Reasoning*), action (*Acting*) et observation :

```text
Tour 1 : raisonnement → "Je dois lire ce fichier"
         action       → read_file("README.md")
         observation  → "# Mini harness…"

Tour 2 : raisonnement → "J'ai ce qu'il faut"
         réponse finale
```

Dans un harness réel, on observe surtout les demandes d'outils et les réponses. Le raisonnement interne du modèle n'est pas toujours exposé, et le texte qu'il affiche avant un appel ne reflète pas nécessairement l'intégralité de son calcul.

Une machine à états ou un graphe fixe une partie du parcours à l'avance, alors qu'une boucle ReAct laisse le modèle choisir la prochaine action. En pratique, les deux approches se combinent souvent dans un même système : un workflow fixe encadre les grandes étapes, et une boucle ReAct traite les parties ouvertes.

## Dans le code de mini-harness

*Approfondissement*

Toute la boucle de [mini-harness](https://github.com/theopaolo/miniharness) tient dans la fonction `runHarness` de `src/app/harness.ts`. Trois passages résument son fonctionnement : l'enregistrement du message assistant complet (`messages.push(turn.message)`), l'ajout de chaque résultat d'outil avec son `tool_call_id`, et le `continue` qui relance le tour suivant. `mini-harness` n'a pas d'outil d'édition : il écrit seulement des livrables dans `documents/`. La page sur [les outils d'édition de fichiers](/agentic-coding/03-outils-edition/) montre comment les vrais harnesses modifient un fichier et pourquoi ces outils échouent.

<details class="course-details">
<summary>Aller plus loin : rejouer les pannes de la boucle sans clé d'API</summary>

Le script `cours/demo-harness.ts` rejoue cinq scénarios sans réseau ni clé d'API pour montrer exactement ce qui casse lorsqu'un message manque dans `messages[]` :

```bash
bun cours/demo-harness.ts normal          # la boucle complète
bun cours/demo-harness.ts missing-call    # résultat sans demande enregistrée
bun cours/demo-harness.ts missing-result  # demande sans résultat
bun cours/demo-harness.ts tool-error      # fichier absent, puis récupération
bun cours/demo-harness.ts max-turns       # arrêt par la limite de tours
```

Avant de lancer chaque incident, essaie de deviner quel message manque dans `messages[]` et quel composant (modèle ou harness) devait l'ajouter. Avec un vrai modèle, l'option `--debug` affiche la requête complète avant chaque appel :

```bash
bun run index.ts --debug "Lis README.md et résume le projet"
```

</details>

## Exercice

Dans **Comptoir**, la boutique en ligne d'une librairie indépendante, un agent doit corriger `formatPrice` dans `src/price.ts` pour que `formatPrice(-150)` renvoie `"-1,50 €"` au lieu de `"-2,-50 €"`. Tu peux aussi imaginer une tâche équivalente sur une application que tu utilises ou que tu aimerais créer.

1. Écris la suite des messages ajoutés à `messages[]` pour deux appels d'outils (une lecture, puis une édition) suivis de la réponse finale, en précisant les rôles et les `tool_call_id`.
2. Décris ce que le harness doit renvoyer si la lecture échoue parce que le fichier s'appelle en réalité `src/money/price.ts`.
3. Choisis trois conditions d'arrêt adaptées à cette tâche et justifie chaque seuil.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

```text
system    : prompt système du harness
user      : Corrige formatPrice pour que formatPrice(-150) renvoie "-1,50 €"
assistant : tool_calls [call_1 read_file("src/price.ts")]
tool      : tool_call_id call_1, contenu de src/price.ts
assistant : tool_calls [call_2 edit_file("src/price.ts", …)]
tool      : tool_call_id call_2, "Fichier modifié"
assistant : réponse finale avec le diff
```

Si la lecture échoue, le harness ajoute `{ "role": "tool", "tool_call_id": "call_1", "content": "Erreur : src/price.ts introuvable" }`. Le modèle peut alors chercher la fonction avec `grep` ou lister `src/` au lieu d'inventer le contenu du fichier.

Trois seuils raisonnables pour un correctif d'une fonction : 10 tours (au-delà, l'agent tourne en rond sur une tâche aussi petite), 120 secondes par appel au modèle et une confirmation humaine avant toute commande autre que `npm test`.

</details>

## À retenir

1. La boucle agentique maintient un tableau `messages[]` renvoyé en entier à chaque appel : le harness doit y conserver le message assistant avec ses `tool_calls` et associer chaque résultat d'outil à son `tool_call_id`.
2. Une erreur d'outil ne fait pas planter le harness : elle revient au modèle comme une observation normale (`role: "tool"`), ce qui lui permet d'ajuster sa stratégie au tour suivant.
3. Comme un modèle peut tourner en rond ou accumuler des coûts, le harness complète la condition de sortie naturelle par des garde-fous externes (nombre maximal de tours, budget, délais et validations humaines).
