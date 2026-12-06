---
title: Du chat à l’agent
order: 1
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-06"
---

# Du Chat (interface conversationelle) à l’Agent

**Question du chapitre : qu'est-ce qui sépare un LLM utilisé dans un chat d'un agent de code ?**

Dans le chat avec un llm (ex: chat-gpt, gemini, claude) pour du `code` on : 
- copie la réponse
- colle dans un éditeur de code - IDE
- on execute, par exemple dans un navigateur
- si erreur on relis et on copie-colle de nouveau dans le chat
- et on recommence en boucle.  
L'idée de l'agent de code, est d'automatise une partie de cette boucle.

## C'est quoi un LLM

Un **Large Language Model** (grand modèle de langage) est un programme "entraîné" sur de grande quantité de donnée textuelle capable de répondre à nombre varié de tâches. Il reçois en entrée des données, souvent sous la forme de texte, mouline l'entrée dans ce qu'on appel un "transformeur" puis ressort de la donnée qui serait la plus probablement alignée avec l'entrée. On parle aussi de token en entrée et en sortie.

Un token, est un mot, un morceau de mot, un signe de ponctuation ou un fragment de code. À partir du contexte `Le ciel est`, le modèle calcule une distribution de probabilités :

```text
bleu        0.63
gris        0.14
couvert     0.07
magnifique  0.03
```

Andrej Karpathy compare le LLM à un processeur et la fenêtre de contexte à sa mémoire de travail. L’analogie aide à séparer le calcul du modèle des informations dont il dispose.

**Retenir**
- le modèle produit une réponse probable, pas le résultat d’un programme déterministe
- il ne garde rien entre deux appels, sauf si le programme lui renvoie l’historique
- il ne lit pas vos fichiers, n’exécute pas de code et n’appelle pas d’API de lui-même
- il ne peut pas vérifier une affirmation dans le monde réel sans outil ni source.
 
## Agent

Un LLM peut servir de base à un agent grâce à deux capacités :

1. La capacité de produire des **sorties structurées** en format JSON conforme à un schéma, lisible et prévisible, pouvant être lu par un autre programme :

Exemple : 

```json
{ "city": "Lyon", "temperature": 21 }
```

2. La capacité d'appeler des outils le **tool calling**, un outils est une demande d’action à un autre programme.

Exemple :

```json
{
  "id": "call_1",
  "name": "read_file",
  "arguments": { "path": "README.md" }
}
```

Dans notre exemple, le nom de l'outil est `read_file`, avec un argument qui indique le chemin vers un fichier à lire `README.md`. Cette réponse de réalise pas la tâche de lire, c'est une demande. Un autre programme peu la recevoir, lire le fichier et renvoyer le contenu au modèle. Ce programme qui exécute les demandes du LLM s'appel un **Harness** (atelage en français), c'est l'équipement utilisé pour lier un cheval à un dispositif de tractage, il peux comprendre : la sellette, la bride et plusieurs cordages.

## Le vibe coding vs Agentic coding
|                 | Vibe coding                        | Agentic coding                                           |
| --------------- | ---------------------------------- | -------------------------------------------------------- |
| Prochaine étape | Choisie par vous à chaque échange  | Choisie dans la boucle par le modèle et le harness       |
| Votre rôle      | Guider et valider chaque itération | Définir l’objectif, les limites et les preuves attendues |
| Durée           | Quelques échanges                  | Une suite d’actions qui peut durer des heures            |
| Outils          | Utilisés par vous                  | Disponibles dans la boucle selon une politique d’accès   |
| État            | La conversation en cours           | Géré par le harness, parfois conservé entre sessions     |

C'est l'ingénieur en IA Andrej Karpathy qui a popularisé l’expression de *vibe coding* en 2025. Il définit la pratique comme la description d'une intention, l’IA génère du code, vous testez et réorientez **sans** forcément lire les lignes de code produite par le LLM.
L’agentic coding, c'est l'acte de confier un objectif à un système qui choisit et exécute plusieurs actions à l'intérieure de la boucle agentic.

Une tâche d’agent ressemble à ceci :

1. ouvrir le dépôt et lire son arborescence
2. lire les fichiers concernés
3. lancer les tests
4. identifier la cause d’un échec
5. modifier le code
6. relancer les tests
7. montrer le diff.

## Choisir un modèle selon la tâche

La taille du modèle, sa latence, son coût, sa fenêtre de contexte et sa fiabilité en tool calling changent le comportement du harness.

| Tâche | Type de modèle | Critère |
| --- | --- | --- |
| Autocomplétion dans l’IDE | Petit modèle de code, souvent local | Latence de quelques centaines de millisecondes |
| Modification courante | Modèle intermédiaire | Compromis entre capacité, latence et coût |
| Tâche longue sur plusieurs fichiers | Grand modèle | Fiabilité sur de longues séquences d’outils |
| Classement, routage | Petit modèle ou classifieur | Coût par appel |
| Image, capture d’écran | Modèle multimodal | Entrée image |

## Sources

- Andrej Karpathy, [message d’origine sur le vibe coding](https://x.com/karpathy/status/1886192184808149383), février 2025
- [OpenAI, guide du function calling](https://developers.openai.com/api/docs/guides/function-calling)

## À retenir

1. Un LLM produit la suite de tokens la plus probable à partir de son contexte, et seul, il ne lit pas de fichiers, n'exécute pas de code et ne garde rien entre deux appels.
2. Un agent de code s'appuie sur deux capacités du modèle, les sorties structurées en JSON et l'appel d'outils, et c'est un programme appelé harness qui reçoit ces demandes et les exécute.
3. En agentic coding, la personne définit l'objectif, les limites et les preuves attendues, puis le modèle et le harness choisissent et exécutent les actions dans une boucle.
