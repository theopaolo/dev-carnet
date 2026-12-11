---
title: "Agentic coding"
order: 1
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
theme: outils
summary: "Distinguer le modèle du harness dans un agent de code, pour mieux le piloter, comprendre ses erreurs et protéger ses dépôts."
---

# Agentic coding

Un agent de code comme Claude Code, Codex, OpenCode ou Pi ne se résume pas à un modèle de langage branché sur un terminal. Comprendre ce qui relève du modèle et ce qui relève du programme autour de lui (le **harness**) change complètement la façon dont tu pilotes ces outils, diagnostiques leurs erreurs et sécurises tes dépôts. Ce cours démonte la mécanique complète d'un agent de code, de la boucle de *tool calling* jusqu'au context engineering, aux skills, à MCP, à l'isolation et aux évaluations.

> Un agent de code est un programme qui prépare un contexte, interroge un modèle, exécute des outils autorisés, observe leurs résultats et recommence jusqu'à une condition d'arrêt.

Tu peux suivre ce cours si tu utilises surtout un chat en copier-coller et n'as encore jamais configuré d'agent de code ni de clé d'API. Aucune connaissance en apprentissage automatique n'est requise.

## Deux projets exemples : mini-harness et Comptoir

Le cours observe chaque mécanisme des deux côtés : depuis l'intérieur d'un harness, et depuis le dépôt sur lequel un agent travaille.

[**mini-harness**](https://github.com/theopaolo/miniharness) est le harness du cours : une boucle ReAct de 150 lignes en TypeScript avec Bun (environ 900 lignes avec les outils), reliée à OpenRouter et équipée de sept outils. `read_file` et `list_files` lisent le dépôt sans en sortir, `run_js` exécute un calcul derrière un filtre textuel qui n'est pas une sandbox, `write_document` écrit un livrable dans `documents/`, et `memory_read`, `memory_append` et `memory_rewrite` gèrent des notes dans `notes/memory.md`. Il n'a volontairement ni shell ni outil d'édition, et un travail pratique lui ajoute un outil de chercher/remplacer. Le script `cours/demo-harness.ts` rejoue les pannes classiques de la boucle sans compte ni clé d'API.

```mermaid
flowchart LR
  accTitle: Le parcours d'une mission dans mini-harness
  accDescr: La mission entre par index.ts. La boucle de harness.ts envoie messages[] et les définitions d'outils à OpenRouter, qui appelle le modèle. Quand le modèle demande un outil, executeTool l'exécute sous le répertoire courant et le résultat revient dans messages[].
  U["Mission en ligne de commande"] --> I["index.ts"]
  I --> H["harness.ts : la boucle"]:::accent
  S["systemPrompt.ts"] --> H
  H <-->|"messages[] + outils"| O["openrouter.ts"]
  O <--> M["Modèle choisi"]
  H --> X["executeTool"]
  X --> T["7 outils, bornés au répertoire courant"]
  T --> D[("Fichiers, documents/, notes/memory.md")]:::store
```

**Comptoir** est le dépôt sur lequel on fait travailler les agents dans les exemples et les exercices : la boutique en ligne d'une librairie indépendante, en TypeScript. On y croise toujours les mêmes fichiers. `src/price.ts` contient `formatPrice`, qui affiche des montants stockés en centimes entiers et dont les tests vivent dans `src/price.test.ts`, `src/auth/` gère les sessions et les jetons, `src/orders/` les commandes et les retours, et `docs/` la FAQ et les conditions générales de vente. Comptoir est fictif, mais ses problèmes sont ceux d'un vrai dépôt : un avoir de 1,50 € affiché `-2,-50 €`, une connexion qui échoue avec un jeton expiré, des fichiers `.env.local` et `.env.production` qui contiennent les clés de l'API de paiement, à côté d'un `.env.example` sans valeur.

Si tu utilises le point d'accès gratuit d'OpenRouter pour pratiquer, garde en tête que ces sessions sont journalisées : n'y envoie jamais de donnée confidentielle ou personnelle, et ne publie jamais une clé d'API.

## Niveaux et pages d'approfondissement

Chaque chapitre porte un niveau. Les chapitres **fondamentaux**, de la découverte du chat à l'agent jusqu'aux skills, suffisent pour utiliser un agent de code avec méthode. Les chapitres d'**approfondissement** expliquent ce qui se passe quand une session grandit (contexte, mémoire, MCP, sécurité). Le niveau **avancé** s'adresse à qui construit ou évalue un harness. Certaines notions ont leur propre page d'approfondissement, placée juste après le chapitre qu'elle prolonge, comme le cache de prompt après le context engineering. Dans un chapitre, une section plus exigeante que le reste porte la mention *Approfondissement* ou *Avancé* sous son titre.

Les diagrammes animés se lisent pas à pas avec les boutons ‹ et ›. La barre sous chaque diagramme affiche le contenu de `messages[]` à l'étape en cours, avec des ordres de grandeur de tokens choisis pour illustrer la dynamique du contexte.

## Pour aller plus loin

Une fois les bases du cours assimilées, les ouvrages, articles d'ingénierie et spécifications ci-dessous permettent d'approfondir chaque couche.

### Ouvrages

- ***AI Engineering: Building Applications with Foundation Models* (2025)**, de Chip Huyen (O'Reilly) : la référence complète sur la conception de systèmes logiciels autour de modèles de fondation (prompts, RAG, outils, évaluations, coûts et latence).
- ***Prompt Engineering for LLMs* (2024)**, de John Berryman et Albert Ziegler (O'Reilly) : l'assemblage du contexte et la conception d'agents, par deux ingénieurs de GitHub Copilot.
- ***Hands-On Large Language Models* (2024)**, de Jay Alammar et Maarten Grootendorst (O'Reilly) : tokenisation, embeddings et attention, très illustré.
- ***Build a Large Language Model (From Scratch)* (2024)**, de Sebastian Raschka (Manning) : construire un petit modèle pour comprendre ce qui se passe sous le capot.
- ***Beyond Vibe Coding* (2025)**, d'Addy Osmani (O'Reilly) : la pratique professionnelle du développement assisté par IA.
- ***Vibe Coding* (2025)**, de Gene Kim et Steve Yegge (IT Revolution) : le point de vue d'une organisation qui adopte les agents.

### Construire et piloter un agent

- **[How to Build an Agent (Thorsten Ball, 2025)](https://ampcode.com/how-to-build-an-agent)** : un agent de code en moins de 400 lignes, la même démarche que `mini-harness`.
- **[Building effective agents (Anthropic)](https://www.anthropic.com/engineering/building-effective-agents)** et **[Trustworthy agents in practice (Anthropic)](https://www.anthropic.com/research/trustworthy-agents)** : séparation entre workflows et agents, couches d'un système agentique et principes de sûreté.
- **[Harness engineering: leveraging Codex in an agent-first world (OpenAI)](https://openai.com/index/harness-engineering/)** et **[Writing effective tools for agents (Anthropic)](https://www.anthropic.com/engineering/writing-tools-for-agents)** : conception d'outils, boucles de vérification et retours d'expérience en production.
- **[Claude Code: Best practices for agentic coding (Anthropic)](https://www.anthropic.com/engineering/claude-code-best-practices)** et **[Designing agentic loops (Simon Willison, 2025)](https://simonwillison.net/2025/Sep/30/designing-agentic-loops/)** : la pratique quotidienne d'un agent de code.
- **[Attention Is All You Need (Vaswani et al., 2017)](https://arxiv.org/abs/1706.03762)** et **[Defeating Nondeterminism in LLM Inference (Thinking Machines, 2025)](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/)** : l'article fondateur du transformer, puis pourquoi deux appels identiques ne donnent pas toujours la même réponse.
- **[Text editor tool (Anthropic)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/text-editor-tool)** et **[Unified diffs make GPT-4 Turbo 3X less lazy (Aider, 2023)](https://aider.chat/docs/unified-diffs.html)** : deux façons de faire éditer un fichier par un modèle, et ce qu'elles changent.
- **[Guide tool use (Anthropic)](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)**, **[function calling (OpenAI)](https://developers.openai.com/api/docs/guides/function-calling)** et **[JSON-RPC 2.0](https://www.jsonrpc.org/specification)** : les contrats techniques sous la boucle.

### Contexte, mémoire et boucles longues

- **[Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)**, **[Context Rot (Chroma Research, 2025)](https://www.trychroma.com/research/context-rot)** et **[Lost in the Middle (Liu et al., 2023)](https://arxiv.org/abs/2307.03172)** : pourquoi la qualité se dégrade avant la limite de la fenêtre.
- **[Context Engineering for AI Agents: Lessons from Building Manus (2025)](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)** et **[How Long Contexts Fail (Drew Breunig, 2025)](https://www.dbreunig.com/2025/06/22/how-contexts-fail-and-how-to-fix-them.html)** : cache KV, contexte en ajout seul et pannes typiques d'un long contexte.
- **[Lessons from building Claude Code: Prompt caching is everything (Anthropic, 2026)](https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything)** et **[Prompt caching (documentation Anthropic)](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)** : pourquoi un harness se construit autour du cache de prompt.
- **[Effective harnesses for long-running agents (Anthropic, 2025)](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)** : fichier de progression et liste de fonctionnalités pour tenir sur plusieurs sessions.
- **[How we built our multi-agent research system (Anthropic, 2025)](https://www.anthropic.com/engineering/multi-agent-research-system)** et **[Don't Build Multi-Agents (Cognition, 2025)](https://cognition.ai/blog/dont-build-multi-agents)** : deux positions opposées à lire ensemble.
- **[ReAct (Yao et al., 2022)](https://arxiv.org/abs/2210.03629)**, **[Reflexion (Shinn et al., 2023)](https://arxiv.org/abs/2303.11366)**, **[MemGPT (Packer et al.)](https://arxiv.org/abs/2310.08560)** et **[Contextual Retrieval (Anthropic)](https://www.anthropic.com/news/contextual-retrieval)** : boucle raisonnement/action, mémoire hiérarchique et récupération documentaire.

### Standards ouverts et sécurité

- **[AGENTS.md](https://agents.md/)**, **[Agent Skills](https://agentskills.io/)** et **[Model Context Protocol (MCP)](https://modelcontextprotocol.io/docs/learn/architecture)** : les trois spécifications ouvertes pour les règles de dépôt, les procédures réutilisables et la connexion aux outils externes.
- **[Equipping agents for the real world with Agent Skills (Anthropic, 2025)](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)** et **[Code execution with MCP (Anthropic, 2025)](https://www.anthropic.com/engineering/code-execution-with-mcp)** : les choix de conception derrière les skills et MCP.
- **[Révision 2026-07-28 de MCP](https://modelcontextprotocol.io/specification/2026-07-28/changelog)**, **[Autorisation MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)** et **[Security Best Practices MCP](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices)** : le protocole sans état, OAuth 2.1 et les attaques propres à MCP.
- **[Hooks reference](https://code.claude.com/docs/en/hooks)** et **[Sandboxing](https://code.claude.com/docs/en/sandboxing)** (documentation Claude Code) : les garde-fous déterministes et l'isolation d'un agent dans un harness réel.
- **[OWASP LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)** et **[The lethal trifecta for AI agents (Simon Willison)](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)** : modèles de menace et défenses déterministes autour des agents.
- **[CaMeL (Google DeepMind, 2025)](https://arxiv.org/abs/2503.18813)** et **[Agents Rule of Two (Meta, 2025)](https://ai.meta.com/blog/practical-ai-agent-security/)** : séparer instructions et données par l'architecture plutôt que par le prompt.

### Mesurer

- **[Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity (METR, 2025)](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)** : un essai contrôlé qui confronte le ressenti de productivité à la mesure.
- **[Demystifying evals for AI agents (Anthropic, 2026)](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)** et **[A Field Guide to Rapidly Improving AI Products (Hamel Husain, 2025)](https://hamel.dev/blog/posts/field-guide/)** : construire ses propres évaluations à partir des échecs réels.
- **[SWE-bench](https://www.swebench.com/)** et **[Terminal-Bench](https://www.tbench.ai/)** : les bancs publics les plus cités pour comparer des agents de code.

### Vidéos

- ***Deep Dive into LLMs like ChatGPT*** et ***Software Is Changing (Again)*** d'Andrej Karpathy (2025) : le fonctionnement d'un LLM puis sa place dans le développement logiciel.
- La série ***Neural networks*** de 3Blue1Brown : l'attention et les transformers expliqués visuellement.
