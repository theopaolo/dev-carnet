---
title: "Les harnesses de code"
order: 2
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Les harnesses de code

**Question du chapitre : comment s'articulent modèle, harness, outils et environnement, et comment choisir ou construire le harness adapté à ton usage ?**

Claude Code, Grok Build (ex-Cursor), OpenCode, Cline et goose se présentent sous des formes très différentes : un terminal, un éditeur de code ou une application de bureau. Pourtant, tous reposent sur la même architecture interne.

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

Cette séparation implique deux limites symétriques. Un modèle plus performant ne corrige ni un outil ambigu, ni des permissions trop larges, ni un contexte mal construit. À l'inverse, le meilleur harness ne donne pas au modèle une capacité de raisonnement qu'il n'a pas. OpenCode, par exemple, est un harness : il orchestre les outils et appelle un modèle (Claude, Qwen ou un autre) chez un fournisseur comme OpenRouter.

## Où vit l'agent

Les harnesses actuels se répartissent en trois formats, et plusieurs produits se déclinent sous plusieurs formes : Claude Code existe ainsi en CLI, en application de bureau, sur le web et en extension d'IDE.

Le **terminal** accueille les CLI et les TUI (*terminal user interface*, une interface plein écran qui tourne dans le terminal) comme Claude Code, Codex CLI, Gemini CLI, OpenCode ou Pi. Ce format expose directement les fichiers, Git, les commandes shell et les journaux d'exécution. C'est celui qui reste le plus proche de la boucle technique d'un agent, et celui qui se scripte le mieux : la plupart de ces outils ont un mode sans interface qu'une CI peut lancer.

L'**IDE** place l'agent à côté de ton éditeur, sous forme d'éditeur complet (Grok Build, ex-Cursor, ou Zed) ou d'extension (GitHub Copilot, Cline). Tu suis les fichiers modifiés dans l'arborescence et tu relis les diffs dans ton environnement habituel. L'IDE ajoute souvent l'autocomplétion, qui repose sur un petit modèle rapide et non sur la boucle agentique.

L'**application graphique**, de bureau ou web, convient lorsque tu ne souhaites pas travailler dans un terminal, ou lorsque tu lances plusieurs tâches en arrière-plan pour relire les résultats plus tard. Les versions cloud de Codex ou de Claude Code exécutent la tâche sur une machine distante et la livrent sous forme de diff ou de pull request.

Le marché change tous les mois. La page [panorama des harnesses](/agentic-coding/02-panorama-harnesses/) recense les outils de chaque format avec leur éditeur, leur licence et les modèles qu'ils acceptent, dans un état daté.

## Choisir son harness

Le bon outil dépend de ton cadre de travail et de ton niveau d'exigence sur le contrôle. Cinq critères permettent de trancher rapidement : l'endroit où tourne l'agent (ta machine, un conteneur ou le cloud), la liberté de choisir ton modèle plutôt que celui imposé par un éditeur, le niveau de contrôle sur les permissions, la lisibilité ou l'extensibilité du code du harness, et enfin la qualité des outils de relecture (diff, trace d'exécution, journaux).

Pour expérimenter ou comprendre la mécanique interne, OpenCode et Pi ont deux atouts pratiques : ils fonctionnent avec des modèles gratuits via OpenRouter et leur code source reste lisible.

## Avant de lancer un agent

Un harness reçoit des droits dès la première session, et ses réglages par défaut méritent qu'on les lise. Claude Code et OpenCode demandent une confirmation avant d'écrire un fichier ou de lancer une commande, puis proposent d'élargir l'autorisation à toute la session. Codex fait un autre choix : il écrit et exécute librement dans le dossier de travail, mais à l'intérieur d'une sandbox du système d'exploitation, et demande une confirmation pour en sortir. Chacun offre aussi un mode qui supprime toutes les confirmations (`--dangerously-skip-permissions` dans Claude Code, `--dangerously-bypass-approvals-and-sandbox` dans Codex). Ce mode n'a sa place que dans un conteneur jetable, sans secrets et au réseau restreint.

Trois précautions couvrent l'essentiel des incidents d'un débutant. Crée un commit avant de lancer l'agent, pour que `git diff` montre tout ce qu'il a changé et que `git restore .` l'annule. Garde les secrets (`.env`, clés de paiement, jetons de production) hors du dossier de travail, ou refuse explicitement leur lecture dans la configuration des permissions. Lis enfin les fichiers d'instructions d'un dépôt cloné (`AGENTS.md`, skills, configuration MCP) avant de faire confiance au dossier, car le harness les charge comme des règles.

<details class="course-details">
<summary>Aller plus loin : à quoi ressemble une règle de permission</summary>

Les harnesses expriment leurs permissions sous forme de motifs par outil. Dans Claude Code, un fichier `.claude/settings.json` du projet peut autoriser les tests sans confirmation et refuser la lecture des secrets :

```json
{
  "permissions": {
    "allow": ["Bash(npm test:*)", "Bash(git diff:*)"],
    "deny": ["Read(./.env)", "Read(./.env.*)", "Bash(git push --force:*)"]
  }
}
```

Un refus l'emporte sur une autorisation. Ces motifs filtrent ce que le modèle demande, sans isoler le processus : un script lancé par `npm test` peut toujours lire `.env` si le système de fichiers le permet. Le chapitre sur [les permissions et la prompt injection](/agentic-coding/10-securite/#permissions-graduees-et-isolation) explique pourquoi l'isolation complète ces règles.

</details>

## Agents de code et assistants généralistes

Les harnesses de développement travaillent sur un dépôt avec un shell, Git et des tests. Une seconde famille regroupe les assistants généralistes, comme OpenClaw ou Hermes, conçus pour agir sur l'environnement numérique quotidien d'une personne : messagerie, calendrier, navigateur.

La frontière entre les deux familles reste poreuse. Un agent de code peut appeler une API HTTP, et un outil comme goose vise autant le développement que des tâches bureautiques. Ce qui distingue vraiment deux harnesses tient moins à leur étiquette qu'aux outils qu'ils exposent et à l'environnement pour lequel ils ont été pensés.

## Construire son propre harness

Un harness fonctionnel tient en quelques centaines de lignes de code. Le [mini-harness](https://github.com/theopaolo/miniharness) utilisé dans ce cours se résume à une boucle, un appel à OpenRouter et sept outils : le construire soi-même joue le même rôle qu'écrire un mini React pour comprendre comment fonctionne React. [*How to Build an Agent*](https://ampcode.com/how-to-build-an-agent) de Thorsten Ball suit la même démarche en Go, en moins de 400 lignes.

Pour un produit d'équipe en production, un SDK évite de réécrire toute la plomberie : [Vercel AI SDK](https://ai-sdk.dev/), [OpenAI Agents SDK](https://openai.github.io/openai-agents-python/), [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) ou [LangChain](https://www.langchain.com/) fournissent déjà la gestion des appels d'outils, du streaming et des traces.

## Exercice

L'équipe de **Comptoir**, la boutique en ligne d'une librairie indépendante, veut confier à un agent la correction des petits bugs signalés par les libraires. Le dépôt contient le code TypeScript de la boutique, ses tests et des fichiers `.env.local` et `.env.production` avec les clés de l'API de paiement. Tu peux aussi raisonner sur une application que tu utilises ou que tu aimerais créer.

1. Classe les quatre couches du système que tu proposes : quel **modèle**, quel **harness**, quels **outils** minimaux et quel **environnement** d'exécution.
2. Évalue ce harness sur trois critères : choix du modèle, réglage des permissions et facilité de relecture du diff.
3. Écris les deux règles de permission que tu poses avant la première session, et indique dans quel cas un harness maison construit avec un SDK deviendrait justifié.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Une réponse plausible : un modèle intermédiaire pour des correctifs courts, Claude Code ou OpenCode comme harness, les outils de lecture, d'édition et un shell limité à `npm test` et `git diff`, et un worktree Git sur le poste d'un développeur comme environnement. OpenCode garde le choix du fournisseur de modèle, Claude Code offre des règles de permission par motif et les deux montrent le diff avant validation.

Les deux règles minimales refusent la lecture des fichiers `.env.*` sauf `.env.example`, et `git push`, ce qui laisse la décision de publier à un humain. Un harness maison devient justifié si Comptoir veut intégrer l'agent à son propre outil de tickets, par exemple pour qu'il lise un signalement, ouvre une branche et propose un correctif sans qu'un développeur lance de session.

</details>

## À retenir

1. Un système agentique combine quatre couches distinctes : le modèle (décision), le harness (orchestration et règles), les outils (actions précises) et l'environnement (ressources accessibles).
2. Terminal, IDE et application graphique ne sont que des interfaces différentes posées devant la même mécanique de harness, qui se choisissent selon le contrôle voulu sur le modèle, les permissions et la relecture des diffs.
3. Un harness minimal tient en quelques centaines de lignes pour comprendre la boucle, tandis qu'un SDK (Vercel AI SDK, OpenAI Agents SDK, Claude Agent SDK) prend le relais dès qu'un projet d'équipe a besoin de plomberie prête pour la production.
