---
title: "Panorama des harnesses (décembre 2026)"
order: 2.5
niveau: fondamental
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Panorama des harnesses (décembre 2026)

**Question du chapitre : quels harnesses de code existent en décembre 2026, sous quelle forme, avec quels modèles et quels protocoles pour les relier ?**

Ce catalogue décrit l'état du marché au 11 décembre 2026 et vieillira vite : en un an, plusieurs produits ont été rachetés, renommés, fusionnés ou abandonnés. Chaque ligne des tableaux a été vérifiée sur le site officiel ou le dépôt du produit à cette date. Les critères pour choisir un harness (où tourne l'agent, choix du modèle, permissions, lisibilité du code, outils de relecture) changent beaucoup moins vite et restent dans le chapitre sur [les harnesses de code](/agentic-coding/02-harnesses/).

## Trois formats et des produits qui les traversent

Un harness se présente sous l'un de trois formats. Dans le **terminal**, il prend la forme d'une interface plein écran (TUI) ou d'une commande lancée sans interface, au plus près du shell, de Git et des tests. Dans l'**éditeur**, il s'installe comme extension ou constitue l'éditeur lui-même, et tu relis ses diffs dans l'arborescence habituelle. Dans une **application graphique** ou dans le **cloud**, il tourne sur ta machine ou sur une machine distante, et tu reviens relire son travail sous forme de diff ou de pull request.

Ces formats décrivent des points d'entrée plus que des produits. Claude Code existe en CLI, en application de bureau, sur le web et en extension d'IDE. GitHub Copilot vit dans l'éditeur, dans le terminal, dans une application et dans GitHub. La mécanique interne reste la même boucle de harness, et trois protocoles ouverts relient ces pièces entre elles.

```mermaid
flowchart LR
    accTitle: Trois formats de harness et les protocoles qui les relient
    accDescr: Un éditeur parle à un harness par le protocole ACP. Le harness, qu'il tourne dans le terminal, dans l'éditeur ou dans le cloud, appelle un modèle chez un fournisseur et se connecte à des outils par MCP. Deux agents distincts communiquent entre eux par A2A.
    subgraph formats["Points d'entrée"]
        term["Terminal (CLI, TUI)"]
        ide["Éditeur (Zed, JetBrains, Neovim...)"]
        app["Application et cloud"]
    end
    ide -->|"ACP"| h["Harness"]
    term --> h
    app --> h
    h <-->|"API du fournisseur"| m["Modèle"]
    h -->|"MCP"| t["Outils et données"]
    h <-->|"A2A"| other["Autre agent"]
```

## Une année de rachats et de fusions

Le paysage de décembre 2026 diffère nettement de celui de janvier. Cursor, l'éditeur d'Anysphere, a été racheté par SpaceX pendant l'été et porte désormais le nom de [Grok Build](https://cursor.com/). OpenAI a fusionné le 9 juillet 2026 son application Codex dans l'application ChatGPT de bureau, où Codex devient un mode à côté du chat. Google a déplacé l'accès gratuit à Gemini CLI vers [Antigravity CLI](https://github.com/google-gemini/gemini-cli) le 18 juin 2026, et Gemini CLI vise désormais les offres d'entreprise et les clés d'API payantes.

Les projets open source ont bougé aussi. Pi a été racheté par Earendil en avril et son dépôt a changé d'organisation. Continue a publié une version finale 2.0 en juin, puis a passé son dépôt en lecture seule. Amp, sorti de Sourcegraph fin 2025, a retiré ses extensions d'éditeur en mars pour se concentrer sur son CLI et ses applications. goose, créé par Block, appartient depuis décembre 2025 à l'[Agentic AI Foundation](https://aaif.io/), une fondation de la Linux Foundation qui héberge aussi MCP et AGENTS.md.

Pour un projet de plusieurs années, le harness choisi doit donc pouvoir être remplacé. Garder ses règles dans un `AGENTS.md` lisible par tous les outils, ses extensions sous forme de serveurs MCP et ses tâches de vérification dans des scripts du dépôt permet de changer de harness sans tout réécrire.

## Dans le terminal

Le terminal reste le format le plus proche de la boucle technique d'un agent. Le harness y voit les fichiers, Git, les commandes shell et les journaux d'exécution sans couche intermédiaire, et le même outil se lance aussi sans interface, dans un script ou une intégration continue.

Les éditeurs de modèles y publient chacun leur outil (Claude Code, Codex CLI, Gemini CLI, Copilot CLI), lié à leurs modèles ou à leur abonnement. Les projets open source y sont les plus nombreux, et la plupart laissent choisir le fournisseur. [Aider](https://aider.chat/), lancé par Paul Gauthier en 2023, a ouvert la voie : il construit une **carte du dépôt** (*repo map*) en extrayant les définitions de symboles de chaque fichier avec l'analyseur [tree-sitter](https://aider.chat/2023/10/22/repomap.html), et envoie au modèle cette carte compacte plutôt que tout le code. Il crée aussi un commit Git pour chaque modification. Sa dernière version publiée date d'août 2025 et le rythme du projet a nettement ralenti depuis.

[OpenCode](https://opencode.ai/) et [Pi](https://pi.dev/) se prêtent bien à l'apprentissage. OpenCode accepte plus de 200 fournisseurs, dont des modèles gratuits ou locaux, et son code TypeScript se lit sans difficulté. Pi pousse la sobriété plus loin : quatre outils de base (`read`, `write`, `edit`, `bash`), et tout le reste passe par des extensions TypeScript et des skills. Ses auteurs ont volontairement écarté les sous-agents et le mode plan.

| Outil | Éditeur et licence | Modèles | Particularité |
| --- | --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/overview) | Anthropic, propriétaire | Claude, aussi via Bedrock, Vertex AI et Foundry | Skills, sous-agents, hooks, MCP. Existe aussi en application de bureau, sur le web et en extension VS Code et JetBrains. |
| [Codex CLI](https://github.com/openai/codex) | OpenAI, open source (Apache 2.0) | Modèles OpenAI | Bac à sable configurable. Existe aussi en extension d'IDE, dans l'application ChatGPT et dans le cloud. |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli) | Google, open source (Apache 2.0) | Gemini | Fichiers `GEMINI.md`, points de restauration. Réservé depuis juin 2026 aux offres payantes, l'accès gratuit passant par Antigravity CLI. |
| [Copilot CLI](https://docs.github.com/en/copilot) | GitHub, propriétaire | OpenAI, Anthropic, Google et autres | L'agent Copilot dans le terminal, utilisable comme agent ACP dans un éditeur. |
| [OpenCode](https://opencode.ai/) | Anomaly, open source (MIT) | Plus de 200 fournisseurs, modèles locaux | TUI, mode sans interface, application de bureau, SDK. |
| [Pi](https://pi.dev/) | Earendil (créé par Mario Zechner), open source (MIT) | Multi-fournisseurs, Ollama | Quatre outils de base, extensions TypeScript, mode RPC pour l'intégrer à un autre programme. |
| [goose](https://github.com/aaif-goose/goose) | Agentic AI Foundation (créé par Block), open source (Apache 2.0) | Plus de 85 fournisseurs, inférence locale | CLI et application de bureau, recettes YAML, extensions MCP. Peut piloter Claude Code ou Codex par ACP. |
| [Qwen Code](https://github.com/QwenLM/qwen-code) | Alibaba, open source (Apache 2.0) | Qwen, API compatibles OpenAI, Anthropic et Gemini, Ollama, vLLM | Fork de Gemini CLI devenu indépendant. |
| [Aider](https://github.com/Aider-AI/aider) | Paul Gauthier, open source (Apache 2.0) | Presque tous les modèles, y compris locaux | Pionnier open source, carte du dépôt par tree-sitter, un commit par modification. Peu actif depuis 2025. |
| [Amp](https://ampcode.com/) | Amp Inc. (issu de Sourcegraph), propriétaire | Plusieurs fournisseurs, choix automatique du modèle | CLI, applications et web, fils de discussion partagés. Extensions d'éditeur retirées en mars 2026. |

## Dans l'éditeur

Un harness dans l'éditeur place l'agent à côté du code que tu lis. Tu suis les fichiers modifiés dans l'arborescence, tu relis les diffs avec les outils habituels et tu gardes l'autocomplétion pour les petites modifications. Le prix de ce confort est un lien plus fort avec un éditeur précis, que les protocoles ouverts commencent à desserrer.

[GitHub Copilot](https://docs.github.com/en/copilot) couvre le spectre le plus large. Dans VS Code, JetBrains ou Visual Studio, son **mode agent** enchaîne lectures, modifications et commandes comme un harness de terminal. Sur GitHub, son **agent cloud** (d'abord appelé *coding agent*) reçoit une tâche, travaille sur une branche dans un environnement fondé sur GitHub Actions, puis ouvre une pull request à relire. Copilot laisse choisir entre des modèles d'OpenAI, d'Anthropic, de Google et d'autres fournisseurs.

[Zed](https://zed.dev/) prend le problème par l'autre bout. C'est un éditeur open source écrit en Rust, avec un agent intégré qui accepte des modèles hébergés, ta clé d'API ou des modèles locaux (Ollama, LM Studio). Il sait aussi faire tourner des [agents externes](https://zed.dev/docs/ai/external-agents) comme Claude Code, Codex, Gemini CLI ou OpenCode, installés depuis un registre, grâce au protocole ACP qu'il a lancé.

| Outil | Forme et licence | Modèles | Particularité |
| --- | --- | --- | --- |
| [Grok Build](https://cursor.com/) (ex-Cursor) | IDE dérivé de VS Code, propriétaire, Anysphere (SpaceX) | OpenAI, Anthropic, Gemini, Grok, modèle maison | Autocomplétion, agents dans l'éditeur et dans le cloud, CLI, relecture de pull requests. |
| [Antigravity](https://antigravity.google/) | Google, propriétaire, gratuit pour les particuliers | Gemini, Claude | Gestionnaire d'agents parallèles, IDE, CLI `agy`, navigateur piloté par l'agent. |
| [GitHub Copilot](https://docs.github.com/en/copilot) | Extension VS Code, JetBrains, Visual Studio et autres, propriétaire | OpenAI, Anthropic, Google et autres | Mode agent dans l'éditeur, agent cloud qui ouvre des pull requests, CLI. |
| [Zed](https://zed.dev/) | Éditeur natif, open source (GPL 3.0, bibliothèques en Apache 2.0) | Modèles hébergés, clé d'API, Ollama, LM Studio | Agent intégré et agents externes par ACP. |
| [Cline](https://github.com/cline/cline) | Extension VS Code et JetBrains, open source (Apache 2.0) | Ta clé d'API, Ollama, LM Studio | Validation humaine à chaque étape par défaut. CLI et application de bureau. |
| [Kilo Code](https://github.com/Kilo-Org/kilocode) | Extension VS Code et JetBrains, open source (MIT) | Plus de 500 modèles, facturés au prix du fournisseur | Modes spécialisés, CLI dérivé d'OpenCode, agent cloud. |
| [Continue](https://github.com/continuedev/continue) | Extension VS Code et JetBrains, CLI, open source (Apache 2.0) | Multi-fournisseurs, modèles locaux | Plus maintenu : dépôt en lecture seule après la version finale 2.0 de juin 2026. |

## Dans une application ou dans le cloud

Les applications de bureau et les interfaces web conviennent quand tu ne veux pas travailler dans un terminal, ou quand tu lances plusieurs tâches en parallèle pour les relire plus tard. Le harness tourne alors sur ta machine, dans des worktrees Git séparés, ou sur une machine distante qui clone le dépôt. Le résultat revient sous forme de diff ou de pull request.

La plupart de ces applications réutilisent le harness d'un outil de terminal. L'application Claude fait tourner Claude Code, l'application ChatGPT fait tourner Codex, goose Desktop et OpenCode Desktop reprennent leur CLI. [OpenHands](https://github.com/OpenHands/OpenHands) fait exception : projet open source sous licence MIT, il fournit sa propre interface web, un CLI et une offre cloud, et peut faire tourner son propre agent ou n'importe quel agent compatible ACP.

| Outil | Particularité |
| --- | --- |
| Claude (bureau, web, mobile) | Claude Code dans une fenêtre, sessions locales ou dans le cloud, tâches planifiées. |
| Application ChatGPT (mode Codex) | L'ancienne application Codex, fusionnée en juillet 2026. Tâches locales dans des worktrees ou dans un environnement distant, livrées en diff ou en pull request. |
| GitHub Copilot (application et agent cloud) | Application de bureau depuis juin 2026. L'agent cloud travaille dans un environnement GitHub Actions et ouvre une pull request. |
| Antigravity | Vue de gestion qui suit plusieurs agents en parallèle et leurs artefacts (plans, captures d'écran). |
| goose Desktop, OpenCode Desktop, Cline | Même harness que le CLI, avec une interface graphique. |
| [OpenHands](https://github.com/OpenHands/OpenHands) | Open source (MIT). Interface web locale, CLI ou cloud. Agent maison ou agent ACP au choix. |
| [Amp](https://ampcode.com/) | Applications de bureau et mobiles, web, machines distantes pour exécuter les tâches. |

## Les protocoles qui relient les pièces

Trois protocoles ouverts découpent l'écosystème en couches remplaçables. Chacun relie deux pièces différentes, et les confondre mène à de mauvais choix d'architecture.

**MCP** (*Model Context Protocol*) relie un harness à des outils et à des sources de données. Un serveur MCP qui expose la base de commandes de Comptoir, la boutique en ligne de librairie qui sert d'exemple dans ce cours, fonctionne avec Claude Code, goose, Zed ou Copilot sans modification. Le chapitre sur [MCP](/agentic-coding/09-mcp/) en détaille le fonctionnement.

**ACP** (*Agent Client Protocol*) relie un éditeur à un harness. Zed l'a [annoncé en août 2025](https://zed.dev/blog/bring-your-own-agent-to-zed) avec Gemini CLI comme premier agent, sur le modèle du *Language Server Protocol* qui a permis à chaque éditeur de parler à n'importe quel serveur de langage. L'éditeur lance le harness comme sous-processus et dialogue avec lui en JSON-RPC sur l'entrée et la sortie standard, la prise en charge d'agents distants étant encore en chantier. Le [protocole](https://agentclientprotocol.com/) est sous licence Apache 2.0 et vit désormais dans sa propre organisation GitHub. En décembre 2026, JetBrains, Neovim, Emacs et Zed font partie des clients, et Gemini CLI, Copilot CLI, goose, OpenCode, Qwen Code, Cline et OpenHands le parlent nativement. Claude Code, Codex et Pi passent par des adaptateurs.

**A2A** (*Agent2Agent*) relie deux agents entre eux, quels que soient leur framework et leur éditeur. Un agent y publie une fiche qui décrit ses compétences, et un autre peut lui déléguer une tâche puis récupérer le résultat. Google l'a lancé en avril 2025 et confié à la Linux Foundation. Le protocole IBM du même sigle ACP (*Agent Communication Protocol*, sans rapport avec celui de Zed) s'y est fondu en août 2025, la version 1.0 est sortie en mars 2026, et A2A a [rejoint l'Agentic AI Foundation](https://aaif.io/blog/a2a-joins-aaif) en août 2026. Il sert surtout aux agents d'entreprise qui coopèrent entre services. Un développeur qui travaille sur un dépôt le croise rarement en décembre 2026.

| Protocole | Relie | Porté par | État en décembre 2026 |
| --- | --- | --- | --- |
| MCP | Harness et outils | Agentic AI Foundation | Largement adopté par les harnesses de code |
| ACP (Agent Client Protocol) | Éditeur et harness | Créé par Zed, organisation dédiée | Une soixantaine d'agents et une dizaine d'éditeurs |
| A2A | Agent et agent | Agentic AI Foundation | Version 1.0 stable, usage surtout en entreprise |

## Exercice

L'équipe de Comptoir (boutique en ligne de librairie en TypeScript et Node, tests lancés par `npm test`, code d'authentification dans `src/auth/`) veut outiller deux développeurs : l'un travaille dans Zed, l'autre dans le terminal, et la gérante souhaite déléguer de petites corrections depuis GitHub sans ouvrir d'éditeur. Tu peux aussi raisonner sur une application que tu utilises ou que tu aimerais créer.

1. Propose un harness par usage en t'appuyant sur les tableaux de cette page, et indique pour chacun la licence et la façon dont le modèle est choisi.
2. Indique quel protocole permettrait aux deux développeurs d'utiliser le même agent malgré des interfaces différentes, et lequel permettrait de partager un accès en lecture à la base des commandes entre tous les harnesses.
3. Cite deux mesures qui limitent le coût d'un changement de harness si l'un des produits choisis est racheté ou abandonné dans un an.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

1. Le développeur sous Zed peut garder l'agent intégré de Zed (éditeur open source sous GPL 3.0, modèles hébergés, clé d'API ou modèles locaux) ou y brancher un agent externe. Le développeur du terminal peut prendre OpenCode (MIT, plus de 200 fournisseurs, choix du modèle dans la configuration) ou Claude Code (propriétaire, modèles Claude). Pour la gérante, l'agent cloud de GitHub Copilot (propriétaire, modèle choisi parmi ceux proposés par l'abonnement) reçoit une tâche depuis GitHub et ouvre une pull request que les développeurs relisent.
2. ACP permet au développeur sous Zed de lancer OpenCode ou Claude Code comme agent externe dans son éditeur, donc d'utiliser le même harness que son collègue du terminal. MCP permet d'écrire un seul serveur qui expose la base des commandes en lecture seule, utilisable par OpenCode, Claude Code, Zed et Copilot.
3. Garder les règles du projet dans un `AGENTS.md` versionné plutôt que dans un format propre à un outil, et exposer les outils maison (base des commandes, scripts de vérification de `src/auth/`) comme serveurs MCP ou scripts `npm`. Un nouveau harness lit alors les mêmes règles et appelle les mêmes outils dès son installation.

</details>

## À retenir

1. En décembre 2026, les harnesses de code se répartissent entre terminal, éditeur et application ou cloud, mais la plupart des produits existent sous plusieurs de ces formes avec la même boucle de harness derrière.
2. Le marché a connu en 2026 des rachats, des fusions et des abandons (Cursor devenu Grok Build, Codex fusionné dans ChatGPT, Continue en lecture seule), ce qui pousse à garder règles et outils dans des formats ouverts comme `AGENTS.md` et MCP.
3. MCP relie un harness à ses outils, ACP relie un éditeur à un harness, et A2A relie deux agents entre eux, trois couches distinctes qu'il faut choisir séparément.
