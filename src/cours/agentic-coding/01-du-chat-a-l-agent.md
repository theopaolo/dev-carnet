---
title: "Du chat à l'agent"
order: 1
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Du chat à l'agent

**Question du chapitre : comment passe-t-on d'un modèle de langage qui prédit du texte à un agent capable de lire, modifier et vérifier un dépôt de code ?**

Avec un chat classique (ChatGPT, Claude, Gemini), c'est toi qui fais le lien entre le modèle et ton poste de travail. Tu copies sa réponse, tu la colles dans ton éditeur, tu exécutes le code dans ton navigateur ou ton terminal, puis tu renvoies le message d'erreur dans le chat pour recommencer.

Un **agent de code** supprime cette étape manuelle. Il donne au modèle un moyen structuré de demander des actions à un programme, qui les exécute directement sur ton dépôt.

## Ce que fait réellement un LLM

Un **LLM** (*Large Language Model*, ou grand modèle de langage) est un programme entraîné sur de vastes corpus de texte et de code pour prédire la suite d'une entrée. Il reçoit une séquence de **tokens** (un mot, un fragment de mot, un signe de ponctuation ou un bout de code), la fait passer dans une architecture de réseau de neurones appelée *transformer*, puis calcule une distribution de probabilités sur le token suivant.

À partir du contexte `Le ciel est`, le modèle attribue par exemple une probabilité à chaque suite possible :

```text
bleu        0.63
gris        0.14
couvert     0.07
magnifique  0.03
```

Le modèle tire ensuite un token dans cette distribution, puis recommence avec la séquence allongée. Ce tirage s'appelle l'**échantillonnage**. Un réglage nommé *température* le rend plus ou moins conservateur : à température basse, `bleu` sort presque toujours, à température haute, `magnifique` sort de temps en temps. Deux appels identiques peuvent donc produire deux réponses différentes.

La règle courante veut qu'un token vaille environ trois quarts de mot, mais cette mesure vient de l'anglais. Les découpeurs de texte (*tokenizers*) apprennent leur vocabulaire sur des corpus majoritairement anglais, et le français, le code ou les langues non latines se découpent en davantage de tokens par mot. Une même consigne coûte donc plus cher et occupe plus de place dans la fenêtre quand elle est écrite en français. La page [sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/) détaille la tokenisation, l'échantillonnage et l'entraînement qui apprend au modèle à appeler un outil.

L'ingénieur en IA Andrej Karpathy compare un LLM à un processeur et sa **fenêtre de contexte** à sa mémoire vive. Cette analogie aide à séparer le calcul effectué par le modèle des informations dont il dispose au moment précis où on l'interroge.

Quatre limites découlent directement de ce fonctionnement. D'abord, le modèle produit une réponse tirée dans une distribution de probabilités et non le résultat déterministe d'un algorithme classique. Ensuite, il est sans état entre deux appels : il ne se souvient de rien tant que le programme client ne lui renvoie pas l'historique. De plus, il ne lit pas tes fichiers, n'exécute pas de code et n'appelle aucune API de lui-même. Enfin, il ne peut vérifier aucun fait dans le monde réel sans outil ni source fournie dans son contexte.

<details class="course-details">
<summary>Aller plus loin : pourquoi un LLM est sans état entre deux messages</summary>

Quand tu échanges avec un assistant, tu as l'impression qu'il mémorise toute la conversation. En pratique, l'API d'un LLM fonctionne comme une requête HTTP sans état : à chaque nouveau message, le client renvoie l'intégralité du tableau `messages[]` depuis le début de l'échange (consigne système, questions et réponses précédentes, résultats d'outils).

L'historique s'allonge à chaque tour : une conversation longue finit par saturer la fenêtre de contexte, et chaque appel coûte plus cher que le précédent puisqu'il est facturé sur tout ce qu'il reçoit (le chapitre sur le [context engineering](/agentic-coding/05-context-engineering/#un-cout-qui-grandit-plus-vite-que-la-session) chiffre cet effet).

</details>

## Sorties structurées, tool calling et harness

Pour qu'un modèle de langage puisse agir sur un projet de code sans que tu fasses le facteur entre le chat et l'éditeur, deux capacités techniques entrent en jeu.

La première est la production de **sorties structurées**. Au lieu de rédiger une phrase libre difficile à analyser par un programme, le modèle renvoie un objet JSON conforme à un schéma fixé à l'avance :

```json
{ "city": "Lyon", "temperature": 21 }
```

La seconde est le **tool calling** (ou *function calling*, [guide OpenAI](https://developers.openai.com/api/docs/guides/function-calling)). Un outil est un contrat que tu déclares au modèle (un nom, une description et un schéma d'arguments). Il permet au modèle de formuler une demande d'action plutôt qu'une réponse directe à l'utilisateur :

```json
{
  "id": "call_1",
  "name": "read_file",
  "arguments": { "path": "README.md" }
}
```

Dans cet exemple, le modèle demande l'exécution de l'outil `read_file` avec l'argument `path` fixé à `README.md`. Cette sortie JSON ne lit pas le fichier pour autant : c'est une simple demande. Un autre programme la reçoit, vérifie que l'action est autorisée, lit réellement `README.md` sur le disque et renvoie son contenu au modèle pour le tour suivant.

Ce programme autour du modèle s'appelle un **harness** (littéralement *le harnais*, l'équipement de sangles et de rênes qui relie un cheval à sa charge et canalise sa force). Le modèle propose la prochaine étape, tandis que le harness prépare le contexte, applique les règles d'accès, exécute les outils et renvoie les observations dans la boucle.

```mermaid
flowchart LR
    accTitle: Différence entre une boucle de chat manuelle et une boucle d'agent avec harness
    accDescr: Dans un chat, l'humain copie le code et les erreurs entre le modèle et son éditeur. Dans un agent, le harness reçoit les demandes d'outils du modèle, exécute les actions sur le dépôt et renvoie les résultats au modèle.
    subgraph chat["Chat manuel"]
        u1["Humain"] -->|"Copie-colle code et erreurs"| m1["Modèle (LLM)"]
        m1 --> u1
    end
    subgraph agent["Boucle d'agent"]
        u2["Objectif"] --> h["Harness"]
        h -->|"Contexte + résultats"| m2["Modèle (LLM)"]
        m2 -->|"Demande d'outil (JSON)"| h
        h <-->|"Lecture, édition, tests"| repo[("Dépôt et outils")]
    end
```

## Vibe coding et agentic coding

En février 2025, Andrej Karpathy a popularisé l'expression de **vibe coding** ([message d'origine](https://x.com/karpathy/status/1886192184808149383)). Cette pratique repose sur une description en langage courant de ce que tu veux obtenir. L'IA génère le code, tu testes le résultat et tu ajustes tes consignes sans forcément relire chaque ligne. Elle convient bien à un prototype jetable ou à une exploration rapide, tant que la maintenance n'est pas un enjeu. Le terme désigne une posture : Karpathy pilotait un agent dans Cursor et acceptait les diffs sans les lire.

L'**agentic coding** adopte une posture d'ingénierie différente : tu confies un objectif précis, des contraintes et des preuves de réussite vérifiables à un système qui choisit et enchaîne lui-même plusieurs actions dans la boucle du harness. Sur un dépôt réel, une tâche d'agent suit typiquement cet enchaînement :

1. Explorer l'arborescence du dépôt et repérer les fichiers concernés.
2. Lire le code et les tests existants.
3. Lancer la suite de tests pour observer l'état initial.
4. Identifier la cause d'un échec ou concevoir la modification.
5. Modifier les fichiers nécessaires.
6. Relancer les tests et les vérifications de types ou de lint.
7. Présenter un diff lisible avec les résultats obtenus.

Comparer les deux approches d'un coup d'œil montre où se déplace ta responsabilité :

| Critère | Vibe coding | Agentic coding |
| --- | --- | --- |
| Relecture du code | Rare, on juge le résultat à l'usage | Diff relu, tests et vérifications exigés |
| Ton rôle | Guider et valider chaque itération | Définir l'objectif, les limites et les preuves attendues |
| Durée d'exécution | Quelques échanges courts | Une suite d'actions pouvant durer de quelques minutes à plusieurs heures |
| État | La conversation en cours | Géré par le harness, parfois conservé entre sessions |

## Choisir un modèle selon la tâche

Un harness ne se comporte pas de la même façon selon le modèle qui l'alimente. Cinq paramètres orientent le choix : la taille du modèle, sa latence (temps de réponse), son coût par appel, sa fenêtre de contexte et sa fiabilité lorsqu'il enchaîne des appels d'outils sur plusieurs tours.

Un modèle léger répond en quelques centaines de millisecondes. Il convient bien à l'autocomplétion dans l'éditeur ou au classement automatique de tickets, mais il perd vite le fil sur une refactorisation qui touche dix fichiers. À l'inverse, un grand modèle tient mieux sur de longues séquences d'outils et suit des consignes complexes avec plus de précision, au prix d'une latence et d'un coût plus élevés.

| Tâche | Type de modèle | Critère décisif |
| --- | --- | --- |
| Autocomplétion dans l'IDE | Petit modèle de code, hébergé (Copilot, Grok Build) ou local (Ollama) | Latence de quelques centaines de millisecondes |
| Modification courante | Modèle intermédiaire | Compromis entre capacité, latence et coût |
| Tâche longue sur plusieurs fichiers | Grand modèle | Fiabilité sur de longues séquences d'outils |
| Classement, routage | Petit modèle ou classifieur | Coût par appel |
| Image, capture d'écran | Modèle multimodal | Prise en charge de l'entrée image |

Les ordres de grandeur de fin 2026 donnent une idée des écarts. Les fenêtres de contexte des grands modèles vont de 200 000 tokens (environ 150 000 mots en anglais, nettement moins en français) à 1 million de tokens. Les prix d'entrée s'étalent d'environ 0,10 $ à 10 $ par million de tokens selon la taille du modèle, et un token produit en sortie coûte en général cinq à six fois plus cher qu'un token lu en entrée. Un petit modèle commence à répondre en quelques centaines de millisecondes, alors qu'un modèle de raisonnement peut réfléchir plusieurs secondes avant d'émettre son premier token. Ces chiffres changent tous les trimestres, mais leurs rapports restent stables : la taille du modèle et le volume de contexte décident de la facture.

## Exercice

Prends **Comptoir**, la boutique en ligne d'une librairie indépendante : un avoir de 1,50 € s'affiche `-2,-50 €` sur la facture, parce que `formatPrice` dans `src/price.ts` traite mal les montants négatifs. Tu peux aussi partir d'un bug d'une application que tu utilises ou que tu aimerais créer.

1. Liste les étapes manuelles que tu ferais dans un chat classique en copier-coller pour corriger ce bug.
2. Traduis ces mêmes étapes en appels d'outils qu'un harness pourrait exécuter (`read_file`, `edit_file`, `run_command`), en précisant ce qui reste décidé par le modèle et ce qui est exécuté par le harness.
3. Indique quelle **preuve observable** permettrait au harness de vérifier que la tâche est réellement terminée.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Dans un chat, tu copies `formatPrice` dans la conversation, tu recopies la correction proposée dans ton éditeur, tu lances `npm test`, tu colles la sortie dans le chat, puis tu recommences jusqu'à ce que les tests passent. Tu fais le facteur à chaque aller-retour.

Avec un harness, la même tâche devient une suite d'appels : `run_command("grep -rn formatPrice src")` pour trouver la fonction et ses appelants, `read_file("src/price.ts")`, `edit_file("src/price.ts", …)`, puis `run_command("npm test")`. Le modèle choisit quel fichier lire, quelle modification proposer et quand s'arrêter. Le harness exécute chaque commande, vérifie qu'elle est autorisée et renvoie sa sortie.

La preuve attendue est un test qui échoue avant la correction et passe après, par exemple `formatPrice(-150)` qui doit renvoyer `"-1,50 €"`, accompagné du diff limité à `src/price.ts` et à `src/price.test.ts`.

</details>

## À retenir

1. Un LLM prédit des suites de tokens à partir d'une fenêtre de contexte et reste probabiliste, sans état entre deux appels et incapable d'agir seul sur tes fichiers ou ton terminal.
2. Un agent de code associe un modèle capable de sorties structurées et de *tool calling* à un **harness**, le programme qui prépare le contexte, applique les permissions, exécute les outils et renvoie leurs résultats dans la boucle.
3. Contrairement au *vibe coding* guidé échange par échange, l'*agentic coding* confie au harness un objectif borné et des preuves vérifiables, en choisissant le modèle selon la latence, le coût et la longueur des séquences d'outils attendues.
