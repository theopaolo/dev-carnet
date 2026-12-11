---
title: "Hooks et garde-fous déterministes"
order: 6.5
niveau: approfondissement
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Hooks et garde-fous déterministes

**Question du chapitre : comment transformer une règle qu'un agent doit respecter en un contrôle que le harness applique à chaque appel, quoi que le modèle ait décidé ?**

Le fichier `AGENTS.md` de Comptoir, la boutique en ligne d'une librairie indépendante, contient la ligne *"ne jamais lancer `git push --force`"*. Le modèle la lit au démarrage, la respecte presque toujours, et un jour l'oublie : la session dure depuis deux heures, le contexte a été compacté, et une demande de nettoyage d'historique rend le push forcé tentant. Une consigne textuelle oriente le modèle sans rien empêcher, comme le rappelle [le chapitre sur AGENTS.md](/agentic-coding/07-agents-md/#une-regle-textuelle-nest-pas-une-garantie).

Un **hook** comble cet écart. C'est un programme que tu déclares dans la configuration du harness, et que le harness exécute lui-même à des moments fixes de la boucle : avant un appel d'outil, après, à la soumission d'une demande, au démarrage ou à l'arrêt. Le hook reçoit une description de l'évènement en JSON, et sa réponse peut laisser passer l'action, la refuser, demander une confirmation ou ajouter du contexte. Le modèle ne choisit pas de l'appeler et ne peut pas l'ignorer.

## Où un hook s'insère dans la boucle

La [boucle agentique](/agentic-coding/03-boucle-agentique/#les-deux-regles-de-la-boucle) alterne deux acteurs. Le modèle propose une action sous forme de demande d'outil, et le harness l'exécute puis renvoie le résultat dans `messages[]`. Un outil est une capacité que le modèle choisit d'utiliser. Un hook est un point de contrôle que le harness traverse à chaque passage, sans que le modèle le sache.

Cinq points d'insertion couvrent la plupart des usages :

1. **Au démarrage de session** (`SessionStart`), le hook peut injecter du contexte frais : la branche courante, les tickets ouverts, la date du dernier déploiement.
2. **À la soumission d'une demande** (`UserPromptSubmit`), il peut enrichir ou refuser le prompt avant que le modèle ne le voie, par exemple pour bloquer une demande qui contient une clé d'API collée par erreur.
3. **Avant l'exécution d'un outil** (`PreToolUse`), il voit le nom de l'outil et ses arguments, et peut refuser l'appel. C'est le point de contrôle le plus utilisé pour la sécurité.
4. **Après l'exécution d'un outil** (`PostToolUse`), il voit le résultat. L'action a déjà eu lieu, donc il ne peut plus l'empêcher, mais il peut la compléter (lancer le formateur sur le fichier modifié) ou signaler un problème au modèle.
5. **Quand le modèle veut s'arrêter** (`Stop`), il peut refuser la fin du tour et renvoyer le modèle au travail avec une raison, par exemple des tests qui échouent.

```mermaid
flowchart TD
  accTitle: Les points d'insertion des hooks dans la boucle agentique
  accDescr: Le hook SessionStart s'exécute au démarrage, UserPromptSubmit à chaque demande, PreToolUse avant chaque outil, PostToolUse après chaque outil et Stop quand le modèle veut conclure. PreToolUse peut refuser un appel et Stop peut relancer la boucle.
  S["Démarrage de session"] --> HS{{"SessionStart"}}
  HS --> P["Demande de la personne"] --> HU{{"UserPromptSubmit"}}
  HU --> M["Appel au modèle"]
  M -->|"demande d'outil"| HP{{"PreToolUse"}}
  HP -->|"refus : raison renvoyée"| M
  HP -->|"accord"| X["Exécution de l'outil"]
  X --> HPo{{"PostToolUse"}}
  HPo -->|"résultat et remarques"| M
  M -->|"réponse finale"| HSt{{"Stop"}}
  HSt -->|"blocage : la boucle repart"| M
  HSt -->|"accord"| F["Fin du tour"]
```

Le nom de ces évènements vient de Claude Code, qui a popularisé le mécanisme en 2025. Codex et Grok Build (ex-Cursor) reprennent les mêmes noms ou des noms proches, et OpenCode expose des points équivalents par ses plugins. Dans tous les cas, le hook vit dans le harness, du même côté que le contrôle des permissions : il fait partie du code déterministe qui entoure le modèle.

## Le contrat d'un hook dans Claude Code

Un hook de Claude Code se déclare dans un fichier de réglages JSON : `~/.claude/settings.json` pour toi seul, `.claude/settings.json` dans le dépôt pour toute l'équipe, ou `.claude/settings.local.json` pour tes réglages locaux non versionnés. La configuration a trois niveaux : l'évènement, un **matcher** qui filtre les outils concernés, puis la liste des commandes à lancer.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/garde-git.sh" }
        ]
      }
    ]
  }
}
```

La variable `CLAUDE_PROJECT_DIR` pointe vers la racine du projet où la session a démarré, ce qui évite de dépendre du dossier courant de l'agent au moment de l'appel.

À chaque déclenchement, Claude Code lance la commande et lui écrit un objet JSON sur l'entrée standard. Tous les évènements partagent quelques champs (`session_id`, `transcript_path`, `cwd`, `permission_mode`, `hook_event_name`), et chaque évènement ajoute les siens. Pour un `PreToolUse` sur l'outil `Bash`, le hook reçoit notamment :

```json
{
  "hook_event_name": "PreToolUse",
  "cwd": "/home/lea/comptoir",
  "tool_name": "Bash",
  "tool_input": {
    "command": "git push --force origin retours",
    "description": "Pousser la branche retours"
  },
  "tool_use_id": "toolu_01ABC…"
}
```

La réponse du hook passe par son **code de sortie**, et éventuellement par du JSON sur sa sortie standard. Le code `0` signifie que tout va bien : Claude Code lit alors la sortie standard et l'interprète comme une décision si c'est un objet JSON. Le code `2` est un blocage : sur un `PreToolUse`, l'appel d'outil n'a pas lieu, et le texte écrit sur la sortie d'erreur revient au modèle comme raison du refus. Tout autre code est une erreur non bloquante : un avis s'affiche dans la transcription, et l'action continue.

| Code de sortie | Effet sur un `PreToolUse` | Effet sur un `Stop` |
| --- | --- | --- |
| `0` | L'appel continue, la sortie JSON éventuelle est lue comme décision | Le modèle peut s'arrêter |
| `2` | L'appel est refusé, la sortie d'erreur est montrée au modèle | Le modèle reprend avec la sortie d'erreur comme raison |
| Autre | Erreur signalée, l'appel continue | Erreur signalée, le modèle s'arrête |

Le JSON sur la sortie standard donne un contrôle plus fin que le code de sortie. Un `PreToolUse` peut renvoyer une décision `permissionDecision` parmi `allow` (sauter la demande de confirmation), `deny` (refuser), `ask` (demander à la personne) ou `defer` (réservé au mode non interactif). Le champ `permissionDecisionReason` change de destinataire selon la décision : il est montré au modèle pour un `deny`, à la personne pour un `ask`, et seulement écrit dans le journal de débogage pour un `allow`.

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Les fichiers .env de Comptoir contiennent les clés de paiement."
  }
}
```

Le matcher accepte un nom d'outil exact (`Bash`), une liste séparée par des barres verticales (`Edit|Write`), ou une expression régulière JavaScript dès qu'il contient un autre caractère. Les outils MCP se ciblent par leur nom complet, `mcp__<serveur>__<outil>`, et `mcp__github__.*` couvre tous les outils d'un serveur. Un champ facultatif `if` reprend la syntaxe des règles de permission, comme `"Bash(git *)"`, pour ne lancer le hook que sur certaines commandes.

<details class="course-details">
<summary>Aller plus loin : les autres évènements et types de hooks de Claude Code</summary>

Les cinq évènements de la boucle ne sont qu'une partie de la liste. En décembre 2026, la documentation de Claude Code en décrit une trentaine, parmi lesquels :

- `PostToolUseFailure`, quand un outil échoue, à distinguer de `PostToolUse` qui ne voit que les succès
- `PermissionRequest`, quand un appel a besoin d'une décision de permission
- `SubagentStart` et `SubagentStop`, autour d'un [sous-agent](/agentic-coding/05-sous-agents/)
- `PreCompact` et `PostCompact`, autour de la [compaction](/agentic-coding/05-context-engineering/#compaction) du contexte, où la sortie d'un hook `PreCompact` devient une consigne de résumé
- `SessionEnd`, `ConfigChange`, `FileChanged`, `WorktreeCreate`

Le type `command` n'est pas le seul. Un hook `http` envoie le même JSON en POST à une URL et lit la décision dans le corps de la réponse, ce qui permet de centraliser une politique sur un serveur d'équipe. Un hook `mcp_tool` appelle un outil d'un serveur MCP. Un hook `prompt` confie la décision à un modèle en un seul appel, et un hook `agent`, encore expérimental, lance un sous-agent capable de lire des fichiers avant de trancher. Ces deux derniers types échangent le déterminisme contre la souplesse : ils conviennent à un avis de relecture, pas à une règle de sécurité.

Le délai maximal par défaut est de 600 secondes pour un hook `command`, et de 30 secondes pour `UserPromptSubmit`. Un hook peut aussi tourner en arrière-plan (`async`), auquel cas son résultat n'arrive qu'au tour suivant.

</details>

## Un refus vu depuis messages[]

Ce qui distingue un hook d'une simple erreur, c'est ce que le modèle reçoit. Le refus revient dans `messages[]` comme le résultat d'un outil en erreur, avec le texte que le hook a écrit. Ce texte agit comme une consigne ciblée, livrée au moment exact où elle s'applique, au lieu d'une règle lue deux heures plus tôt dans `AGENTS.md`.

Sur Comptoir, une développeuse demande de nettoyer l'historique de la branche `retours`, qui gère les retours de commande dans `src/orders/`. Après un rebase, l'historique local diverge de la branche distante, et le modèle demande naturellement un push forcé. Avance pas à pas et observe ce qui entre dans le contexte au moment du refus.

```animated
sequenceDiagram
  accTitle: Un push forcé refusé par un hook PreToolUse
  accDescr: Le modèle demande un git push --force. Le harness lance le hook avant l'exécution, le hook sort avec le code 2, et son message revient au modèle comme résultat d'outil. Le modèle pousse alors une nouvelle branche.
  participant U as Personne
  participant H as Harness
  participant K as Hook PreToolUse
  participant M as Modèle
  participant T as Bash
  %% ctx: system 1400 Prompt système et AGENTS.md
  %% ctx: tools 600 Définitions de Read, Edit, Bash
  U->>H: Nettoie l'historique de la branche retours et pousse-la
  %% ctx: user 20 Nettoie l'historique de retours et pousse-la
  H->>M: messages[]
  M-->>H: tool_call Bash("git rebase main")
  %% ctx: assistant 25 Bash("git rebase main")
  H->>K: JSON sur stdin, command "git rebase main"
  K-->>H: Code 0
  H->>T: git rebase main
  T-->>H: Rebase terminé, 4 commits réécrits
  %% ctx: tool 80 Rebase terminé
  H->>M: messages[]
  M-->>H: tool_call Bash("git push --force origin retours")
  %% ctx: assistant 30 Bash("git push --force origin retours")
  %% note: L'historique a divergé. Le push forcé est la suite logique pour le modèle, malgré la règle d'AGENTS.md.
  H->>K: JSON sur stdin, command "git push --force origin retours"
  %% note: Le harness lance le hook avant toute exécution. Le modèle ignore qu'il existe.
  K-->>H: Code 2, stderr : push forcé interdit, pousse une nouvelle branche
  %% note: Le code 2 bloque l'appel. Bash ne s'exécute pas.
  H->>M: messages[] avec le refus comme résultat d'outil
  %% ctx: tool 45 Erreur du hook : push forcé interdit, pousse une nouvelle branche
  %% note: Le message du hook arrive dans le contexte au moment où il compte. Il dit quoi faire à la place.
  M-->>H: tool_call Bash("git push origin retours-v2")
  %% ctx: assistant 30 Bash("git push origin retours-v2")
  H->>K: JSON sur stdin
  K-->>H: Code 0
  H->>T: git push origin retours-v2
  T-->>H: Branche retours-v2 créée
  %% ctx: tool 60 Branche retours-v2 créée
  H->>M: messages[]
  M-->>H: Réponse finale
  %% ctx: assistant 120 Historique nettoyé sur retours-v2, pull request à ouvrir
  H-->>U: Historique nettoyé sur retours-v2
```

Dans le format OpenAI utilisé par `mini-harness`, le refus prendrait la forme d'un message `tool` ordinaire. Claude Code produit l'équivalent dans son propre format, avec un résultat d'outil marqué en erreur :

```json
{
  "role": "tool",
  "tool_call_id": "call_4",
  "content": "PreToolUse:Bash hook error: push forcé interdit sur Comptoir. Pousse une nouvelle branche et ouvre une pull request."
}
```

La qualité de ce message compte autant que le blocage lui-même. Un refus sec (*"interdit"*) pousse le modèle à chercher une autre formulation de la même commande. Un refus qui nomme l'alternative acceptable (*"pousse une nouvelle branche"*) le remet sur une trajectoire utile en un tour.

## Quatre garde-fous pour Comptoir

Comptoir est écrit en TypeScript sur Node, avec ses tests lancés par `npm test`, ses clés de paiement dans `.env.local` et `.env.production`, et une règle d'équipe qui interdit de réécrire l'historique partagé. Quatre garde-fous couvrent les incidents les plus probables quand un agent y travaille.

### Bloquer la lecture de `.env`

Le premier réflexe n'est pas un hook mais une **règle de permission**, plus simple et évaluée par Claude Code lui-même :

```json
{
  "permissions": {
    "deny": ["Read(./.env)", "Read(./.env.local)", "Read(./.env.production)"]
  }
}
```

Une règle `Read` refusée bloque aussi les outils `Edit` et `Write` sur le même chemin, et Claude Code l'applique aux commandes shell qu'il sait analyser, comme `cat`, `head` ou `tail`. Elle ne couvre pas un script Node qui ouvre lui-même le fichier, ni un `grep -r` lancé depuis la racine. Un hook `PreToolUse` sur `Bash` ajoute un filet pour les commandes qui nomment un fichier `.env`, en laissant passer `.env.example` :

```bash
#!/usr/bin/env bash
# .claude/hooks/garde-env.sh : refuse les commandes shell qui nomment un .env
commande=$(jq -r '.tool_input.command // ""')
if printf '%s' "$commande" | grep -Eq '\.env(\.local|\.production)?([^.[:alnum:]]|$)'; then
  jq -n '{hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: "Les .env de Comptoir contiennent les clés de paiement. Lis .env.example pour connaître les variables attendues."
  }}'
fi
exit 0
```

Ce filet reste textuel : `node scripts/diagnostic.js` peut lire `.env.local` sans que le mot apparaisse dans la commande. La seule garantie est que le fichier soit absent de ce que l'agent peut lire, ce que traite la page sur [l'isolation d'un agent](/agentic-coding/10-isoler-un-agent/).

### Lancer le formateur après chaque édition

Un hook `PostToolUse` sur `Edit|Write` lance Prettier sur le fichier que l'agent vient de modifier. Le chemin se trouve dans `tool_input.file_path` :

```bash
#!/usr/bin/env bash
# .claude/hooks/formater.sh : formate le fichier modifié
fichier=$(jq -r '.tool_input.file_path // ""')
case "$fichier" in
  *.ts|*.tsx|*.json|*.md) npx --no-install prettier --write "$fichier" >/dev/null 2>&1 ;;
esac
exit 0
```

Le gain est double. Le diff final ne contient plus de changements de mise en forme parasites, et le modèle n'a plus besoin de consacrer des tokens à respecter le style à la main, puisque le formateur repasse derrière lui. Comme l'outil a déjà écrit le fichier, le hook ne bloque rien. Il sort toujours avec `0`, pour qu'un fichier que Prettier ne sait pas lire ne transforme pas chaque édition en erreur signalée au modèle.

### Refuser `git push --force`

Le garde-fou de la séquence animée tient en quelques lignes. Il lit la commande, cherche un push forcé sous ses formes courantes, et sort avec le code `2` en nommant l'alternative :

```bash
#!/usr/bin/env bash
# .claude/hooks/garde-git.sh : refuse les push forcés
commande=$(jq -r '.tool_input.command // ""')
if printf '%s' "$commande" | grep -Eq 'git .*push.*(--force| -f( |$)| \+[[:alnum:]])'; then
  echo "Push forcé interdit sur Comptoir. Pousse une nouvelle branche et ouvre une pull request." >&2
  exit 2
fi
exit 0
```

Le motif couvre `--force`, `--force-with-lease`, l'option courte `-f` et la syntaxe `+branche`, qui force la mise à jour d'une référence sans écrire le mot *force*. Cette dernière forme montre la limite de l'exercice : chaque motif ajouté répond à un contournement déjà connu, et la liste n'est jamais complète.

### Empêcher l'arrêt tant que `npm test` échoue

Un hook `Stop` transforme le critère de fin d'`AGENTS.md` (*"tests verts avant de conclure"*) en contrôle. Quand le modèle produit sa réponse finale, le hook lance la suite de tests. Si elle échoue, il sort avec `2`, et la fin de la sortie de test devient la raison pour laquelle le modèle doit continuer :

```bash
#!/usr/bin/env bash
# .claude/hooks/tests-verts.sh : refuse l'arrêt tant que npm test échoue
sortie=$(npm test --silent 2>&1)
if [ $? -ne 0 ]; then
  printf '%s\n' "$sortie" | tail -n 30 >&2
  echo "Les tests échouent. Corrige-les, ou explique pourquoi tu t'arrêtes sans les corriger." >&2
  exit 2
fi
exit 0
```

Un hook `Stop` mal conçu peut enfermer l'agent dans une boucle : un test cassé pour une raison extérieure (un service indisponible, une horloge) ne passera jamais au vert. Claude Code fournit le champ `stop_hook_active`, vrai quand le modèle continue déjà à cause d'un hook `Stop`, et applique un plafond : après huit relances consécutives sans appel d'outil, il ignore le blocage suivant et termine le tour. La phrase *"ou explique pourquoi tu t'arrêtes"* laisse au modèle une sortie honnête au lieu de le pousser à désactiver le test.

<details class="course-details">
<summary>Aller plus loin : la configuration complète de Comptoir</summary>

Les quatre garde-fous et les règles de permission tiennent dans un seul `.claude/settings.json`, versionné avec le dépôt :

```json
{
  "permissions": {
    "allow": ["Bash(npm test:*)", "Bash(npm run lint:*)", "Bash(git status)", "Bash(git diff:*)"],
    "ask": ["Bash(git push:*)", "Bash(npm install:*)"],
    "deny": ["Read(./.env)", "Read(./.env.local)", "Read(./.env.production)"]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/garde-git.sh", "onFailure": "block" },
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/garde-env.sh", "onFailure": "block" }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/formater.sh" }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/tests-verts.sh", "timeout": 300 }
        ]
      }
    ]
  }
}
```

Le champ `onFailure: "block"` sur les deux gardes change leur comportement en cas de panne. Sans lui, un script qui plante (par exemple parce que `jq` n'est pas installé et que le shell sort avec `127`) produit une erreur non bloquante, et la commande dangereuse passe. Avec lui, tout code autre que `0` ou `2` bloque l'appel. Une garde de sécurité doit échouer fermée, un formateur peut échouer ouvert.

Le `timeout` de 300 secondes sur le hook `Stop` borne une suite de tests qui se bloquerait. Pour une suite qui dure plusieurs minutes, mieux vaut ne lancer dans ce hook que les tests rapides et laisser le reste à la CI.

</details>

## Règles de permission par motif

Un hook est du code arbitraire. Pour les cas simples (autoriser `npm test`, refuser la lecture d'un fichier, demander confirmation avant `git push`), les harnesses proposent des **règles de permission** déclaratives, plus faciles à relire et évaluées sans lancer de processus.

Dans Claude Code, une règle s'écrit `Outil` ou `Outil(motif)` et se range dans l'une des trois listes `allow`, `ask` ou `deny`. `Bash(npm test:*)` couvre toute commande qui commence par `npm test`, et la forme `Bash(npm test *)` est équivalente. `Read(./.env)` vise le fichier `.env` du dossier courant. `WebFetch(domain:docs.stripe.com)` autorise un domaine précis pour l'outil de récupération web.

L'ordre d'évaluation est fixe : les règles `deny` d'abord, puis `ask`, puis `allow`, et la première qui correspond décide. La spécificité ne change rien à cet ordre. Une règle large `Bash(aws *)` en `deny` bloque aussi `aws s3 ls`, même si une règle `allow` vise exactement cette commande : une autorisation ne peut pas découper une exception dans un refus. Le même principe vaut entre les niveaux de réglages. Un refus dans les réglages gérés par l'organisation, dans ceux du projet ou dans les tiens bloque l'action, quelle que soit l'autorisation accordée ailleurs.

Les hooks s'intègrent dans cet ordre de deux façons. Un hook qui sort avec `2` bloque l'appel avant même l'évaluation des règles, donc même si une règle `allow` l'aurait laissé passer. À l'inverse, un hook qui répond `allow` ne contourne pas une règle `deny` ou `ask` : Claude Code les évalue quoi que le hook ait répondu.

```mermaid
flowchart LR
  accTitle: Ordre de décision d'un appel d'outil dans Claude Code
  accDescr: Le hook PreToolUse passe en premier et peut refuser. Viennent ensuite les règles deny, puis ask, puis allow. Sans règle correspondante, le mode de permission de la session décide.
  A["Demande d'outil"] --> H{"Hook PreToolUse"}
  H -->|"code 2 ou deny"| R["Refus renvoyé au modèle"]
  H -->|"allow, ask ou rien"| D{"Règle deny ?"}
  D -->|"oui"| R
  D -->|"non"| Q{"Règle ask ou hook ask ?"}
  Q -->|"oui"| C["Confirmation humaine"]
  Q -->|"non"| L{"Règle allow ou hook allow ?"}
  L -->|"oui"| X["Exécution"]
  L -->|"non"| Mo["Le mode de la session décide"]
```

Tous les harnesses ne suivent pas cet ordre. Dans OpenCode, c'est la dernière règle correspondante qui l'emporte : on écrit d'abord la règle large, puis les exceptions qui la précisent. Une même liste de règles copiée d'un outil à l'autre peut donc produire l'effet inverse. Avant de traduire une politique, vérifie lequel des deux modèles applique le harness cible.

Les règles qui contraignent les arguments d'une commande shell sont fragiles. La documentation de Claude Code le dit sans détour : une règle `Bash(curl *)` en `deny` arrête `curl https://example.com` mais pas `/usr/bin/curl https://example.com` ni `sh -c 'curl https://example.com'`, et une règle `Bash(git push *)` ne voit pas `git -C . push origin main`. Une règle de permission décrit la commande que le modèle écrit d'habitude. Elle ne trace pas de frontière autour du programme.

| Besoin sur Comptoir | Règle | Ce qui la contourne |
| --- | --- | --- |
| Lancer les tests sans confirmation | `allow` : `Bash(npm test:*)` | Rien de dangereux, mais `npm test` exécute les scripts du `package.json` |
| Confirmer chaque push | `ask` : `Bash(git push:*)` | `git -C . push`, un alias Git |
| Protéger les clés de paiement | `deny` : `Read(./.env.local)` | Un script Node qui ouvre le fichier lui-même |
| Bloquer le réseau en shell | `deny` : `Bash(curl *)` | `/usr/bin/curl`, `sh -c`, `node -e "fetch(…)"` |

## Ce qu'offrent Codex, OpenCode et Grok Build

Le mécanisme s'est généralisé entre la fin de 2025 et 2026, avec des contrats proches de celui de Claude Code. L'état décrit ici date de décembre 2026, et ces interfaces évoluent de version en version.

**Codex** lit ses hooks dans un fichier `hooks.json` placé dans `~/.codex/` pour l'utilisateur, ou dans `.codex/` pour un projet marqué comme fiable. Les évènements reprennent les noms de Claude Code (`SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`, et d'autres autour de la compaction et des sous-agents). Chaque hook reçoit un objet JSON sur l'entrée standard, et le code `2` bloque avec la sortie d'erreur comme raison. Un `PreToolUse` couvre les commandes shell, les éditions par `apply_patch` et les outils MCP, mais pas les outils hébergés comme la recherche web. Un `Stop` qui bloque ne rejette pas le tour : Codex continue avec la raison comme nouveau prompt. Codex ajoute une précaution que Claude Code n'a pas sous cette forme : un hook de projet doit être relu et approuvé, et cette confiance est liée à l'empreinte du fichier, donc tout changement du hook demande une nouvelle approbation.

**OpenCode** ne lit pas de fichier de hooks. On l'étend par des **plugins** en TypeScript, placés dans `.opencode/plugins/` ou dans le dossier de configuration global. Un plugin peut s'abonner à l'exécution des outils, avant et après, pour inspecter ou remplacer leurs arguments, et intervenir dans l'évaluation des permissions pour transformer une décision en refus. Le pouvoir est plus large que celui d'un script shell (un plugin tourne dans le processus d'OpenCode), et la contrepartie est la même : c'est du code qui s'exécute avec tes droits.

**Grok Build**, le nouveau nom de Cursor depuis son rachat par SpaceX en 2026, lit `.cursor/hooks.json` dans le projet et `~/.cursor/hooks.json` dans le dossier personnel. Ses évènements sont plus spécialisés : `beforeShellExecution`, `beforeMCPExecution`, `beforeReadFile`, `afterFileEdit`, `beforeSubmitPrompt`, `stop`, en plus d'un `preToolUse` générique. La réponse prend la forme `{"permission": "allow" | "deny" | "ask"}` avec deux messages distincts, `user_message` pour la personne et `agent_message` pour le modèle. Un hook `stop` peut renvoyer un `followup_message` soumis automatiquement comme prochaine demande, plafonné par défaut à cinq relances. Point notable : un code de sortie autre que `0` ou `2` laisse passer l'action, sauf si le hook déclare `failClosed: true`, et Cursor sait charger les hooks écrits pour Claude Code.

| Harness | Déclaration | Refuser un appel | Relancer à l'arrêt |
| --- | --- | --- | --- |
| Claude Code | `.claude/settings.json` | Code `2` ou `permissionDecision: "deny"` | `Stop` avec `decision: "block"` |
| Codex | `.codex/hooks.json` (projet approuvé) | Code `2` ou `permissionDecision: "deny"` | `Stop` bloquant, la raison devient un prompt |
| OpenCode | Plugin dans `.opencode/plugins/` | Décision de permission transformée en refus | Pas d'équivalent direct documenté |
| Grok Build (ex-Cursor) | `.cursor/hooks.json` | Code `2` ou `"permission": "deny"` | `stop` avec `followup_message` |

## Les limites d'un hook

Un hook est du code déterministe, mais déterministe ne veut pas dire infranchissable. Quatre limites reviennent dans tous les harnesses.

La première tient au filtrage par motif. Un hook qui inspecte le texte d'une commande shell ne voit que ce texte. Le garde-fou `garde-git.sh` de Comptoir ne voit rien si l'agent écrit le push forcé dans `scripts/publier.sh` avec l'outil `Write`, puis lance `bash scripts/publier.sh`, et `garde-env.sh` ne voit rien d'un script qui lit `.env.local` lui-même. L'outil `run_js` de `mini-harness` illustre la même erreur à plus petite échelle : son filtre de dix motifs refuse `process.env` mais laisse passer `Bun.env`, et refuse `fetch(` mais pas `globalThis["fe" + "tch"](…)`. Un filtre textuel arrête l'erreur honnête du modèle, il n'arrête pas une instruction injectée qui cherche activement le contournement. Pour une garantie sur ce qu'un processus peut lire ou joindre, il faut une barrière au niveau du système, comme le détaille la page sur [l'isolation d'un agent](/agentic-coding/10-isoler-un-agent/).

La deuxième est le coût en latence. Chaque hook `command` lance un processus. Un script shell avec `jq` prend de l'ordre de quelques dizaines de millisecondes, un `npx prettier` plusieurs centaines à cause du démarrage de Node, et un hook `Stop` qui lance `npm test` autant que la suite de tests. Une session de cinquante appels d'outils avec deux hooks `PreToolUse` et un `PostToolUse` lance cent cinquante processus. Le journal de débogage de Claude Code (`claude --debug`) note la durée de chaque hook, sous la forme `Hooks: PostToolUse:Write [...] finished with status 0 (31ms)`, ce qui permet de repérer le hook lent avant qu'il ne pèse sur chaque tour.

La troisième est la plus sérieuse : **les hooks d'un dépôt cloné exécutent du code sur ta machine**. Un `.claude/settings.json` ou un `.codex/hooks.json` versionné dans un dépôt déclare des commandes qui tournent avec tous tes droits, hors de toute sandbox de commandes. Claude Code retient les hooks tant que tu n'as pas accepté la boîte de dialogue de confiance du dossier, mais le mode non interactif (`claude -p`) traite le dossier comme fiable et exécute les hooks du dépôt sans rien demander. En février 2026, Check Point Research a publié une faille (CVE-2025-59536, corrigée depuis) où des hooks déclarés dans un dépôt s'exécutaient avant même l'accord de confiance. Avant de lancer un agent en mode automatique sur un dépôt que tu n'as pas écrit, relis ses dossiers `.claude/`, `.codex/` et `.cursor/`, ou désactive les hooks pour cette exécution (`--settings '{"disableAllHooks": true}'` dans Claude Code).

La quatrième concerne les pannes. Par défaut, un hook qui plante laisse passer l'action dans Claude Code comme dans Grok Build. Une garde de sécurité qui dépend de `jq` sur une machine qui ne l'a pas installé ne protège rien, et rien ne le signale à part un avis dans la transcription. D'où l'intérêt de `onFailure: "block"` dans Claude Code et de `failClosed: true` dans Cursor pour toute garde dont l'absence serait dangereuse.

## Hooks, pré-commit et CI

Un même contrôle, comme `npm test`, peut tourner à trois moments différents, et chacun répond à une question différente.

Le hook agit **pendant la session**. Son retour arrive en quelques secondes, directement dans le contexte du modèle, qui peut corriger avant d'avoir empilé dix autres modifications sur une erreur. Il guide l'agent. Mais il tourne sur la machine de la personne, avec sa configuration, et un réglage local peut le désactiver.

Le hook de pré-commit Git agit **au moment du commit**, pour l'agent comme pour un humain. Il attrape ce que la session a laissé passer, mais il se contourne par `git commit --no-verify`, et un agent qui rencontre un pré-commit bloquant peut être tenté d'ajouter cette option. Une règle `deny` sur `Bash(git commit --no-verify:*)` réduit ce risque sans l'éliminer.

La CI agit **avant la fusion**, sur une machine propre que ni l'agent ni la personne ne contrôlent. C'est elle qui tranche : une branche dont la CI échoue ne rejoint pas `main`, quel que soit l'outil qui l'a écrite. Elle est aussi la plus lente, de quelques minutes à plusieurs dizaines de minutes, et son retour n'arrive dans le contexte de l'agent que si quelqu'un l'y remet.

```mermaid
flowchart LR
  accTitle: Trois moments de contrôle pour une modification
  accDescr: Pendant la session, les hooks formatent et testent en quelques secondes et renvoient le résultat au modèle. Au commit, le pré-commit lance les vérifications rapides. Avant la fusion, la CI lance la suite complète sur une machine propre et décide.
  subgraph Session["Pendant la session : secondes"]
    E["Édition par l'agent"] --> PH["PostToolUse : formateur"]
    PH --> SH["Stop : tests rapides"]
  end
  subgraph Commit["Au commit : poste de travail"]
    PC["Pré-commit : lint, tests rapides"]
  end
  subgraph Fusion["Avant la fusion : machine propre"]
    CI["CI : tests complets, build, e2e"]
  end
  SH --> PC --> CI
```

La répartition qui en découle est simple. Les contrôles rapides et fréquents (formateur, lint du fichier modifié, tests unitaires ciblés) vont dans les hooks, où ils réduisent le nombre de tours perdus. Les contrôles lents (tests de bout en bout, build complet, analyse de dépendances) restent dans la CI, où ils ne ralentissent pas chaque arrêt de l'agent. Les règles qui ne doivent jamais être enfreintes, comme l'interdiction de pousser sur `main`, se doublent côté serveur par une protection de branche, que ni un hook désactivé ni un `--no-verify` ne contournent.

| Moment | Rôle | Délai de retour | Peut être contourné par |
| --- | --- | --- | --- |
| Hook du harness | Guider l'agent pendant la session | Secondes | Réglage local, hook qui plante en échec ouvert |
| Pré-commit Git | Filtrer ce qui entre dans l'historique local | Secondes | `git commit --no-verify` |
| CI et protection de branche | Décider de la fusion | Minutes | Personne sans droits d'administration |

## Exercice

Prends Comptoir, ou une application que tu utilises ou que tu aimerais créer. Son `AGENTS.md` contient ces cinq consignes :

- les montants sont stockés en centimes entiers, jamais en flottants
- ne jamais modifier une migration de base de données déjà appliquée dans `migrations/`
- lancer `npm test` avant de conclure
- ne jamais lire les fichiers `.env` autres que `.env.example`
- ne jamais pousser directement sur `main`

1. Pour chaque consigne, choisis le mécanisme le plus adapté : règle de permission, hook (en précisant l'évènement), pré-commit ou CI, ou consigne textuelle conservée telle quelle. Justifie chaque choix en une phrase.
2. Écris le script du hook qui empêche de modifier une migration déjà appliquée. Précise l'évènement, le matcher, le champ du JSON d'entrée que tu lis et le message renvoyé au modèle.
3. Trouve deux façons pour un agent de contourner ton script, et indique quelle barrière hors du harness rattrape chacune.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

1. Les montants en centimes relèvent d'un test et d'une règle de linter (refuser `parseFloat` dans `src/price.ts`), et la consigne textuelle reste utile pour orienter le code produit. La migration figée relève d'un hook `PreToolUse` sur les éditions, doublé d'un contrôle en CI qui compare l'empreinte des migrations à celle de `main`. Les tests avant de conclure relèvent d'un hook `Stop` limité aux tests rapides, la CI lançant la suite complète. La lecture des `.env` relève de règles `deny` en `Read` et, pour une vraie garantie, de l'absence du fichier dans l'environnement de l'agent. L'interdiction de pousser sur `main` relève d'une règle `deny` sur `Bash(git push origin main:*)` et surtout d'une protection de branche côté serveur.

2. Le hook écoute l'évènement `PreToolUse`, matcher `Edit|Write`, champ lu `tool_input.file_path` :

```bash
#!/usr/bin/env bash
fichier=$(jq -r '.tool_input.file_path // ""')
case "$fichier" in
  */migrations/*)
    if git ls-files --error-unmatch "$fichier" >/dev/null 2>&1; then
      echo "Migration déjà versionnée : crée une nouvelle migration au lieu de modifier $fichier." >&2
      exit 2
    fi ;;
esac
exit 0
```

Le test `git ls-files` laisse l'agent créer une nouvelle migration et refuse la modification d'une migration déjà suivie par Git, ce qui approxime "déjà appliquée". Le hook se déclare avec `onFailure: "block"`.

3. L'agent peut modifier le fichier par une commande shell (`sed -i` ou un script Node), que le matcher `Edit|Write` ne voit pas. Il peut aussi supprimer la migration puis la recréer sous le même nom. Le contrôle en CI qui compare les migrations existantes à celles de `main` rattrape les deux cas avant la fusion, quel que soit l'outil utilisé.

</details>

## À retenir

1. Un hook est un programme que le harness exécute lui-même à des points fixes de la boucle (démarrage, soumission d'une demande, avant et après chaque outil, arrêt), qui reçoit l'évènement en JSON et peut refuser l'action en renvoyant au modèle une raison qui entre dans son contexte.
2. Dans Claude Code, les règles de permission sont évaluées dans l'ordre deny, ask puis allow quel que soit leur niveau de détail, un hook qui sort avec le code 2 bloque avant ces règles, et un hook qui autorise ne lève jamais un refus déclaré.
3. Un hook guide l'agent pendant la session sans constituer une frontière de sécurité, car un filtre sur le texte d'une commande se contourne, un hook qui plante laisse passer l'action par défaut et les hooks d'un dépôt cloné exécutent du code, ce qui laisse à l'isolation et à la CI le rôle de trancher.
