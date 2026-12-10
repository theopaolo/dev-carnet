---
title: "Les harnesses de code"
order: 2
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Les harnesses de code

**Question du chapitre : comment s'articulent modèle, harness, outils et environnement, et comment choisir ou construire le harness adapté à ton usage ?**

Claude Code, Cursor, OpenCode, Cline et Goose se présentent sous des formes très différentes : un terminal, un éditeur de code ou une application de bureau. Pourtant, tous reposent sur la même architecture interne : un programme appelé **harness** qui entoure un modèle de langage pour transformer ses réponses en actions réelles sur un dépôt.

## Les quatre couches d'un système agentique

Un **harness** est le programme qui pilote la boucle de l'agent. Il prépare le contexte, appelle le modèle, interprète ses demandes d'outils, puis exécute ces outils en respectant les règles d'accès tout en conservant l'état de la session d'un tour à l'autre.

Pour clarifier les responsabilités, [Anthropic distingue quatre couches](https://www.anthropic.com/research/trustworthy-agents). Le **modèle** propose la prochaine action ou la réponse finale. Le **harness** orchestre la boucle, assemble le contexte et applique les règles. Les **outils** exposent des opérations précises, comme lire un fichier, lancer une commande ou appeler une API. Enfin, l'**environnement** définit les ressources réellement accessibles : le dépôt local, un conteneur Docker ou une machine distante.

```text
système agentique = modèle + harness + outils + environnement
```

L'interface (chat, IDE, terminal) n'ajoute pas une couche technique supplémentaire : elle sert uniquement à transmettre l'objectif et à suivre le travail. De même, le fournisseur d'API donne accès au modèle, tandis que les règles de projet, les skills, MCP et la mémoire se greffent au harness selon les besoins, sans former une pile obligatoire.

```mermaid
flowchart TB
  accTitle: Les couches d'un système agentique
  accDescr: L'interface transmet l'objectif au harness. Le harness appelle le modèle par un fournisseur et exécute les outils dans l'environnement.
  U["Personne"] --> I["Interface"]
  I --> H["Harness"]:::accent
  H <-->|"appel et réponse"| P["Fournisseur d'API"]
  P <--> M["Modèle"]
  H --> T["Outils"]
  T --> E["Environnement"]:::store
  R["Règles et skills"] -.-> H
  X["MCP"] -.-> T
  S["Mémoire externe"] <--> H
```

Une analogie robotique aide à fixer cette répartition. Le modèle joue le rôle du logiciel de décision, le harness est le système de contrôle (permissions, mémoire, boucle, câblage), les outils sont les capteurs et les moteurs, et l'environnement est la pièce dans laquelle le robot se déplace. Sans harness, la décision du modèle reste du simple texte.

Cette séparation implique deux limites symétriques. Un modèle plus performant ne corrige ni un outil ambigu, ni des permissions trop larges, ni un contexte mal construit. À l'inverse, le meilleur harness ne donne pas au modèle une capacité de raisonnement qu'il n'a pas. OpenCode, par exemple, n'est pas un modèle : c'est le produit agent dont le harness orchestre les outils et appelle un modèle (comme Claude ou Qwen) via un fournisseur tel qu'OpenRouter.

## Où vit l'agent

Les harnesses actuels se répartissent en trois formats principaux, et plusieurs produits se déclinent sous plusieurs formes (Claude Code existe ainsi en CLI, en application de bureau, sur le web et en extension d'IDE).

### Dans le terminal (CLI et TUI)

Un **TUI** (*terminal user interface*) est une interface plein écran qui tourne dans le terminal. Ce format expose directement les fichiers, Git, les commandes shell et les journaux d'exécution : c'est celui qui reste le plus proche de la boucle technique d'un agent.

| Outil | Éditeur | Modèles | Particularité |
| --- | --- | --- | --- |
| [Claude Code](https://code.claude.com/) | Anthropic | Claude | Skills, sous-agents, hooks, MCP. Existe aussi en application de bureau et en extension d'IDE. |
| [Codex CLI](https://github.com/openai/codex) | OpenAI | GPT | Exécution dans un bac à sable configurable. Existe aussi en application et dans le cloud. |
| [OpenCode](https://opencode.ai/) | Anomaly, open source (MIT) | Plus de 75 fournisseurs | TUI, mode `opencode run` sans interface, application de bureau. Code TypeScript lisible. |
| [Pi](https://pi.dev/) | Mario Zechner, open source (MIT) | Multi-fournisseurs | Quatre outils de base (`read`, `write`, `edit`, `bash`). Le reste s'ajoute par extensions TypeScript et skills. |
| [Goose](https://github.com/aaif-goose/goose) | Agentic AI Foundation, open source (Apache 2.0) | Multi-fournisseurs, Ollama | CLI et application de bureau. Extensions par MCP, conçu aussi pour des tâches hors code. |
| [Qwen Code](https://github.com/QwenLM/qwen-code) | Alibaba | Qwen | Harness conçu par le laboratoire qui entraîne le modèle. |

### Dans l'IDE

Un IDE agentique ou une extension place l'agent directement à côté de ton éditeur. Tu suis les fichiers modifiés dans l'arborescence et tu relis les diffs dans ton environnement habituel.

| Outil | Forme | Modèles | Particularité |
| --- | --- | --- | --- |
| [Cursor](https://cursor.com/) | IDE dérivé de VS Code | Multi-fournisseurs | Autocomplétion, agent dans l'éditeur, agents en arrière-plan, CLI. |
| [Antigravity](https://antigravity.google/) | IDE | Gemini et autres | IDE de Google centré sur des agents qui travaillent en parallèle. |
| [Cline](https://cline.bot/) | Extension VS Code et JetBrains, open source (Apache 2.0) | Ta clé d'API, modèles locaux | Validation humaine à chaque étape par défaut, CLI disponible. |
| [Kilo Code](https://kilo.ai/) | Extension VS Code, open source | Multi-fournisseurs, Ollama | Modes spécialisés et autocomplétion. |
| [Continue](https://docs.continue.dev/) | Extension VS Code et JetBrains, open source | Multi-fournisseurs, Ollama | Chat et autocomplétion avec des modèles locaux. |

### Dans une application graphique

Les applications de bureau et les interfaces web conviennent lorsque tu ne souhaites pas travailler dans un terminal, ou lorsque tu lances plusieurs tâches en arrière-plan pour relire les résultats plus tard.

| Outil | Particularité |
| --- | --- |
| Claude (application de bureau et web) | Claude Code dans une fenêtre, sessions locales ou dans le cloud. |
| ChatGPT et l'application Codex | Tâches lancées dans un environnement distant, livrées sous forme de diff ou de pull request. |
| Goose Desktop | Même harness que le CLI Goose, avec une interface graphique. |
| OpenCode Desktop | Même harness que le TUI OpenCode. |
| [OpenHands](https://www.openhands.dev/) | Agent dans un environnement isolé, piloté depuis une interface web. |

## Choisir son harness

Le bon outil dépend de ton cadre de travail et de ton niveau d'exigence sur le contrôle. Cinq critères permettent de trancher rapidement : l'endroit où tourne l'agent (ta machine, un conteneur ou le cloud), la liberté de choisir ton modèle plutôt que celui imposé par un éditeur, le niveau de contrôle sur les permissions, la lisibilité ou l'extensibilité du code du harness, et enfin la qualité des outils de relecture (diff, trace d'exécution, journaux).

Pour expérimenter ou comprendre la mécanique interne, OpenCode et Pi ont deux atouts pratiques : ils fonctionnent avec des modèles gratuits via OpenRouter et leur code source reste lisible. Pi montre aussi qu'un harness complet peut démarrer avec seulement quatre outils (`read`, `write`, `edit`, `bash`).

## Agents de code et assistants généralistes

Les harnesses de développement travaillent sur un dépôt avec un shell, Git et des tests. Une seconde famille regroupe les assistants généralistes, comme OpenClaw ou Hermes, conçus pour agir sur l'environnement numérique quotidien d'une personne : messagerie, calendrier, navigateur.

La frontière entre les deux familles reste poreuse. Un agent de code peut appeler une API HTTP, et un outil comme Goose vise autant le développement que des tâches bureautiques. Ce qui distingue vraiment deux harnesses tient moins à leur étiquette qu'aux outils qu'ils exposent et à l'environnement pour lequel ils ont été pensés.

## Construire son propre harness

Un harness fonctionnel tient en quelques centaines de lignes de code. Le `mini-harness` utilisé dans ce cours se résume à une boucle, un appel à OpenRouter et sept outils : le construire soi-même joue le même rôle qu'écrire un mini React pour comprendre comment fonctionne React.

Pour un produit d'équipe en production, un SDK évite de réécrire toute la plomberie : [Vercel AI SDK](https://ai-sdk.dev/), [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/), [Claude Agent SDK](https://docs.claude.com/en/docs/agent-sdk/overview) ou [LangChain](https://www.langchain.com/) fournissent déjà la gestion des appels d'outils, du streaming et des traces.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis identifie un harness que tu connais (ou que tu envisages d'essayer : terminal, IDE ou application web).

1. Classe les quatre couches du système que tu utiliserais : quel **modèle**, quel **harness**, quels **outils** minimaux et quel **environnement** d'exécution (machine locale, conteneur, cloud).
2. Évalue ce harness sur trois critères : choix du modèle, réglage des permissions et facilité de relecture du diff.
3. Indique dans quel cas tu choisirais plutôt un harness prêt à l'emploi et dans quel cas construire ton propre harness avec un SDK deviendrait justifié.

## À retenir

1. Un système agentique combine quatre couches distinctes : le modèle (décision), le harness (orchestration et règles), les outils (actions précises) et l'environnement (ressources accessibles).
2. Terminal, IDE et application graphique ne sont que des interfaces différentes posées devant la même mécanique de harness, qui se choisissent selon le contrôle voulu sur le modèle, les permissions et la relecture des diffs.
3. Un harness minimal tient en quelques centaines de lignes pour comprendre la boucle, tandis qu'un SDK (Vercel AI SDK, OpenAI Agents SDK, Claude Agent SDK) prend le relais dès qu'un projet d'équipe a besoin de plomberie prête pour la production.
