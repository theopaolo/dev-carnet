---
title: "Context engineering"
order: 5
niveau: approfondissement
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Context engineering

**Question du chapitre : pourquoi un contexte trop chargé dégrade-t-il un agent bien avant la limite annoncée, et quelles techniques permettent de ne montrer au modèle que l'information utile ?**

Un modèle de langage ne voit que ce qui figure dans sa fenêtre de contexte au moment de l'appel. Un fichier sur disque, une décision prise la veille ou une règle écrite dans un wiki n'existent pas pour lui tant que le harness ne les a pas lus et injectés. Le **context engineering** consiste à sélectionner et structurer ce qui entre dans cette fenêtre à chaque tour.

## Ce qui occupe la fenêtre avant le premier message

[Anthropic définit le context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) comme la recherche du plus petit ensemble de tokens utiles qui maximise les chances d'obtenir le comportement attendu. Là où le *prompt engineering* travaille la formulation d'une consigne précise, le *context engineering* décide quelles informations le modèle doit avoir sous les yeux à cet instant.

Sur une session d'une heure, la demande initiale ne représente qu'une fraction minuscule du contexte. La fenêtre rassemble en parallèle le prompt système du harness, les définitions des outils disponibles, les règles du projet (`AGENTS.md`), les descriptions des skills, l'historique de la conversation, les appels d'outils et leurs résultats, les notes relues depuis le disque et les rapports des sous-agents.

Une mesure réelle prise avec la commande `/context` dans Claude Code illustre ce coût de départ avant même la lecture d'une seule ligne de code :

| Élément | Tokens |
| --- | --- |
| Prompt système | 2 400 |
| Définitions des outils intégrés | 12 200 |
| Liste de 85 skills (noms et descriptions) | 9 900 |
| Définitions de 12 sous-agents | 2 600 |
| `CLAUDE.md` et `AGENTS.md` | 1 700 |
| Noms de 126 outils MCP (schémas chargés à la demande) | 851 |

Près de 30 000 tokens sont déjà occupés avant que l'agent ait ouvert un fichier du dépôt. Si les schémas complets des 126 outils MCP avaient été chargés dès le démarrage, ils auraient ajouté 62 500 tokens de plus. Ne garder que leurs noms et charger un schéma uniquement quand le modèle en a besoin applique le context engineering aux outils eux-mêmes.

## Pourquoi trier le contexte

### Le budget d'attention et le context rot

Un modèle ne reste pas uniforme jusqu'au dernier token de sa fenêtre. En juillet 2025, [Chroma Research a testé 18 modèles](https://www.trychroma.com/research/context-rot) et montré que leurs performances baissent de façon irrégulière à mesure que le contexte grandit, y compris sur des tâches simples et bien avant la limite annoncée. L'étude ["Lost in the Middle"](https://arxiv.org/abs/2307.03172) (Liu et al., 2023) confirme qu'une information noyée au milieu d'un long contexte est moins bien retrouvée qu'au début ou à la fin.

Comme le mécanisme d'attention répartit sa capacité sur l'ensemble des tokens présents, chaque token ajouté dilue le **budget d'attention** accordé aux autres. Lorsque des éléments inutiles, redondants ou erronés s'accumulent, la qualité se dégrade : c'est le **context rot**. Dans un harness, ce phénomène provient surtout de sorties d'outils non filtrées (huit pages web brutes ou des milliers de lignes de logs), d'anciennes tentatives ratées laissées dans l'historique, d'un même fichier lu deux fois, d'un fichier entier chargé pour une seule fonction ou de règles d'`AGENTS.md` sans lien avec la tâche. Les symptômes sont visibles : réponses incohérentes, répétitions, oubli d'une décision validée plus tôt ou faits inventés.

### Un coût qui grandit plus vite que la session

Comme le modèle ne conserve rien entre deux appels, le harness renvoie l'intégralité de `messages[]` à chaque tour, et chaque appel est facturé sur tout ce qu'il reçoit. Sur une mission de 12 tours où chaque tour ajoute 3 000 tokens de résultats d'outils, le dernier appel envoie 36 000 tokens, mais la mission complète a facturé `3 000 × (1 + 2 + … + 12)`, soit 234 000 tokens en entrée. Le cache de prompt des fournisseurs réduit le prix des préfixes déjà envoyés, mais ne libère pas d'espace dans la fenêtre.

## Context engineering plutôt que context dumping

Envoyer tout un dépôt dans le premier prompt (*context dumping*) sature la fenêtre avant que le modèle sache quoi chercher. Mieux vaut lui donner l'objectif, les conventions utiles et des outils de recherche (`list_files`, `grep`, `glob`) pour qu'il explore le dépôt comme un développeur qui découvre un projet et ne lise que les fichiers pertinents.

## Les quatre techniques de maîtrise du contexte

### Chargement au moment utile et résultats d'outils courts

Garde dans le contexte des pointeurs courts (chemins, identifiants, résumés) et charge le contenu détaillé uniquement au moment où la tâche l'exige. C'est la logique de `AGENTS.md` chargé au démarrage puis complété par `glob` et `grep`, ou des [skills](/agentic-coding/08-skills/) dont seule la description reste visible tant qu'ils ne sont pas activés.

Côté outils, une commande qui renvoie 10 000 lignes peut remplir la fenêtre en un seul tour. Tronque les sorties longues en indiquant explicitement la coupe au modèle (`[100 premiers fichiers sur 2 340]`) et expose des filtres précis : une plage de lignes pour `read_file`, un motif ou un dossier pour `list_files`.

### Compaction

Lorsque le contexte franchit un seuil budgétaire, le harness demande au modèle (souvent un modèle léger) de résumer l'historique, puis repart sur une fenêtre neuve contenant le prompt système, les outils et ce résumé.

```animated
sequenceDiagram
  accTitle: Compaction du contexte
  accDescr: Au-delà du budget, le harness fait résumer l'historique et repart avec le résumé.
  participant H as Harness
  participant M as Modèle
  participant T as Outils
  %% budget: 6000
  %% ctx: system 1200 Prompt système
  %% ctx: tools 600 Définitions des outils
  %% ctx: user 40 Explore le dépôt hono et produis un rapport d'architecture
  H->>M: messages[]
  M-->>H: tool_call read_file("README.md")
  %% ctx: assistant 25 read_file("README.md")
  H->>T: read_file("README.md")
  T-->>H: README, 380 lignes
  %% ctx: tool 1800 Contenu du README
  H->>M: messages[]
  M-->>H: tool_call read_file("src/hono.ts")
  %% ctx: assistant 25 read_file("src/hono.ts")
  H->>T: read_file("src/hono.ts")
  T-->>H: 520 lignes
  %% ctx: tool 2100 Contenu de src/hono.ts
  %% note: Les résultats d'outils s'empilent. Le contexte approche du budget.
  H->>M: messages[]
  M-->>H: tool_call grep("middleware", "src/")
  %% ctx: assistant 25 grep("middleware", "src/")
  H->>T: grep("middleware", "src/")
  T-->>H: 64 correspondances
  %% ctx: tool 900 Résultats de grep
  %% note: 6 715 tokens. Le budget est dépassé.
  H->>H: Budget dépassé : compaction
  H->>M: Résume les décisions, les fichiers lus et les tâches restantes
  %% note: Un appel séparé, souvent confié à un petit modèle.
  M-->>H: Résumé en 12 lignes
  %% ctx: compact 350 Résumé : fichiers lus, architecture, prochaine étape
  %% note: Le harness remplace l'historique par le résumé. Le prompt système et les outils restent.
  H->>M: messages[] compactés
  %% note: Le travail reprend avec 2 150 tokens au lieu de 6 715.
  M-->>H: tool_call read_file("src/router.ts")
  %% ctx: assistant 25 read_file("src/router.ts")
```

La compaction introduit un risque précis : le **summarization drift** (dérive par résumés successifs). Chaque passe de résumé gomme des détails rares. Après trois ou quatre compactions, une contrainte comme `"ne jamais appeler la base de production"` peut disparaître. Le prompt de compaction doit donc préserver explicitement les décisions validées, les contraintes actives, les erreurs rencontrées et les tâches restantes, et un travail long doit aussi consigner ces points dans un fichier externe (voir [mémoire et état](/agentic-coding/06-memoire/)).

### Notes structurées et sous-agents

Les notes structurées (`NOTES.md`, `progress.md`, ou `notes/memory.md` dans `mini-harness` via `memory_read`, `memory_append` et `memory_rewrite`) stockent l'avancement sur disque : elles ne consomment des tokens que lorsqu'un appel les relit.

Pour isoler une exploration bruyante, un **sous-agent** reçoit une mission ciblée dans sa propre fenêtre de contexte. Il lit des fichiers, lance des `grep` et teste de son côté, puis ne renvoie au contexte principal qu'un rapport synthétique.

```animated
sequenceDiagram
  accTitle: Déléguer à un sous-agent
  accDescr: Le sous-agent lit les fichiers dans son propre contexte. Le contexte principal ne reçoit que son rapport.
  participant P as Agent principal
  participant S as Sous-agent
  participant T as Outils
  %% ctx: system 1200 Prompt système
  %% ctx: tools 800 Outils, dont task
  %% ctx: user 40 Pourquoi la connexion échoue avec un jeton expiré ?
  P->>S: task("Trouve où les jetons sont validés")
  %% ctx: assistant 40 task : trouver la validation des jetons
  %% note: Le sous-agent démarre avec son propre prompt et cette seule consigne.
  S->>T: grep("verifyToken")
  T-->>S: 9 correspondances
  S->>T: read_file("src/auth/session.ts")
  T-->>S: 310 lignes
  S->>T: read_file("src/auth/jwt.ts")
  T-->>S: 180 lignes
  %% note: Environ 6 000 tokens lus, tous dans le contexte du sous-agent. La barre du contexte principal ne bouge pas.
  S-->>P: Rapport : validation dans jwt.ts ligne 42, expiration non testée
  %% ctx: tool 300 Rapport du sous-agent
  %% note: Le contexte principal ne grandit que de 300 tokens.
```

Les sous-agents ont toutefois une contrepartie réelle : ils ajoutent des appels, du temps, de la coordination et parfois des conclusions divergentes. Un problème qui se règle avec un seul agent et trois outils n'a rien à gagner à être découpé en quatorze agents.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, où un agent doit corriger un test qui échoue. Parmi ces huit éléments, sélectionne ceux que le harness doit envoyer au prochain appel, ceux qui restent sur disque à la demande et ceux à exclure totalement :

- la mission et le critère de réussite
- l'erreur de test la plus récente
- une règle d'architecture du projet
- le chemin du fichier concerné
- 200 lignes de logs bruts
- un ancien essai qui a échoué
- une décision validée la veille
- un mot de passe d'API.

Pose-toi d'abord cette question : quelle est la prochaine décision du modèle, et quelles informations lui sont nécessaires pour la prendre ?

<details class="course-details">
<summary>Aller plus loin : éléments de corrigé</summary>

La mission et l'erreur de test la plus récente entrent immédiatement dans le contexte. La règle du projet, le chemin du fichier et la décision de la veille dépendent de la prochaine action prévue. Les 200 lignes de logs restent sur disque, consultables par un `grep` ciblé. L'ancien essai peut être résumé en une seule ligne si l'agent risque de répéter la même erreur. Le mot de passe est toujours exclu de la fenêtre de contexte.

</details>

## À retenir

1. Le **context engineering** consiste à envoyer au modèle le plus petit ensemble de tokens utiles pour la décision en cours, car le budget d'attention se dilue et le *context rot* dégrade les réponses bien avant que la fenêtre ne soit pleine.
2. Comme le harness renvoie tout `messages[]` à chaque tour, laisser des sorties d'outils brutes s'accumuler fait exploser le coût cumulé autant que le bruit.
3. Le chargement à la demande, la troncature explicite des sorties, la compaction (en surveillant le *summarization drift*), les notes sur disque et les sous-agents permettent de garder la fenêtre propre sur une session longue.
