---
title: "Agentic coding"
order: 1
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Agentic coding

Un agent de code comme Claude Code, Codex, OpenCode ou Pi ne se résume pas à un modèle de langage branché sur un terminal. Comprendre ce qui relève du modèle et ce qui relève du programme autour de lui (le **harness**) change complètement la façon dont tu pilotes ces outils, diagnostiques leurs erreurs et sécurises tes dépôts. Ce cours démonte la mécanique complète d'un agent de code, de la boucle de *tool calling* jusqu'au context engineering, aux skills, à MCP et aux évaluations.

> Un agent de code est un programme qui prépare un contexte, interroge un modèle, exécute des outils autorisés, observe leurs résultats et recommence jusqu'à une condition d'arrêt.

Tu peux suivre ce cours si tu utilises surtout un chat en copier-coller et n'as encore jamais configuré d'agent de code ni de clé d'API. Aucune connaissance en apprentissage automatique n'est requise.

## Projet exemple : mini-harness

Pour rendre chaque mécanisme observable, la plupart des chapitres s'appuient sur un même dépôt minimal : **mini-harness**, une boucle ReAct écrite en TypeScript avec Bun, reliée à OpenRouter et équipée de sept outils (`read_file`, `write_document`, `memory_read`, `memory_append`, `memory_rewrite`, `run_js` et l'ajout de `list_files` en TP). Le script `demo-harness.ts` rejoue aussi les pannes classiques de la boucle sans compte ni clé d'API.

Si tu utilises le point d'accès gratuit d'OpenRouter pour pratiquer, garde en tête que ces sessions sont journalisées : n'y envoie jamais de donnée confidentielle ou personnelle, et ne publie jamais une clé d'API.

Les diagrammes animés de ce cours se lisent pas à pas avec les boutons ‹ et ›. La barre sous chaque diagramme affiche le contenu de `messages[]` à l'étape en cours, avec des ordres de grandeur de tokens choisis pour illustrer la dynamique du contexte.

## Pour aller plus loin

Une fois les bases du cours assimilées, les ouvrages, articles d'ingénierie et spécifications ci-dessous permettent d'approfondir chaque couche.

### Ouvrages et guides d'ingénierie

- ***AI Engineering: Building Applications with Foundation Models* (2025)**, de Chip Huyen (O'Reilly) : la référence complète sur la conception de systèmes logiciels autour de modèles de fondation (prompts, RAG, outils, évaluations, coûts et latence).
- **[Building effective agents (Anthropic)](https://www.anthropic.com/engineering/building-effective-agents)** et **[Trustworthy agents in practice (Anthropic)](https://www.anthropic.com/research/trustworthy-agents)** : séparation entre workflows et agents, couches d'un système agentique et principes de sûreté.
- **[Harness engineering: leveraging Codex in an agent-first world (OpenAI)](https://openai.com/index/harness-engineering/)** et **[Writing effective tools for agents (Anthropic)](https://www.anthropic.com/engineering/writing-tools-for-agents)** : conception d'outils, boucles de vérification et retours d'expérience en production.

### Contexte, mémoire et recherche

- **[Effective context engineering for AI agents (Anthropic)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)**, **[Context Rot (Chroma Research, 2025)](https://www.trychroma.com/research/context-rot)** et **[Lost in the Middle (Liu et al., 2023)](https://arxiv.org/abs/2307.03172)** : pourquoi la qualité se dégrade avant la limite de la fenêtre.
- **[ReAct (Yao et al., 2022)](https://arxiv.org/abs/2210.03629)**, **[Reflexion (Shinn et al., 2023)](https://arxiv.org/abs/2303.11366)**, **[MemGPT (Packer et al.)](https://arxiv.org/abs/2310.08560)** et **[Contextual Retrieval (Anthropic)](https://www.anthropic.com/news/contextual-retrieval)** : boucle raisonnement/action, mémoire hiérarchique et récupération documentaire.

### Standards ouverts et sécurité

- **[AGENTS.md](https://agents.md/)**, **[Agent Skills](https://agentskills.io/)** et **[Model Context Protocol (MCP)](https://modelcontextprotocol.io/docs/learn/architecture)** : les trois spécifications ouvertes pour les règles de dépôt, les procédures réutilisables et la connexion aux outils externes.
- **[OWASP LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)** et **[The lethal trifecta for AI agents (Simon Willison)](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)** : modèles de menace et défenses déterministes autour des agents.
