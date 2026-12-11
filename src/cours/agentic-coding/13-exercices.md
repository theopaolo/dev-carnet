---
title: "Exercices et quiz"
order: 13
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Exercices et quiz

**Question du chapitre : comment mettre en pratique la boucle agentique, `AGENTS.md`, les skills et la sécurité sur un vrai dépôt, puis vérifier sa compréhension avec un quiz corrigé ?**

Les trois travaux pratiques s'appuient sur [mini-harness](https://github.com/theopaolo/miniharness), un agent minimal en TypeScript avec Bun. Clone le dépôt avant de commencer : chaque énoncé ci-dessous se suffit à lui-même. Le quiz corrigé couvre l'ensemble du cours.

## Règle commune aux travaux pratiques

Pour chaque exercice pratique, conserve cinq traces vérifiables : le prompt envoyé, les actions réellement observées, les preuves dans le code ou les sorties de commandes, une erreur ou limite rencontrée par l'agent et la correction apportée. La réponse finale de l'agent ne valide jamais le travail à elle seule. Garde aussi en tête que ton agent de travail (OpenCode ou Pi) et `mini-harness` sont deux programmes distincts : vérifie toujours lequel prépare le contexte et exécute l'outil observé.

Avant de démarrer sur `mini-harness`, configure un modèle compatible avec les appels d'outils puis vérifie que le projet compile et passe ses tests :

```bash
git clone https://github.com/theopaolo/miniharness.git
cd miniharness
export HARNESS_MODEL="<un modèle gratuit compatible avec les outils>"
bun install
bun run typecheck
bun run test
```

Les modèles gratuits d'OpenRouter changent souvent, donc le cours ne fige pas d'identifiant. Choisis-en un sur [openrouter.ai/models](https://openrouter.ai/models) en filtrant sur le prix nul et la prise en charge des outils (*tools*). La clé d'API se place dans `OPEN_ROUTER_API`, dans `.env.local` ou dans l'environnement. Le script `bun cours/demo-harness.ts normal` rejoue la boucle sans clé ni réseau si tu veux d'abord observer `messages[]`.

## TP 1 : observer le mini-harness

Utilise OpenCode ou Pi pour enquêter sur `mini-harness`. Demande d'abord `"Explique ce que fait ce projet"` et conserve la réponse : tu devras confirmer ou corriger chacune de ses affirmations en lisant le code.

Retrace ensuite le parcours complet d'une mission (fichiers, fonctions, entrées et sorties) puis inspecte une requête réelle envoyée à OpenRouter avec `--debug`, définitions d'outils comprises. Avant d'ouvrir le code, note ta réponse supposée à cinq questions :

- La mémoire persiste-t-elle entre deux exécutions ?
- `--debug` montre-t-il toute la requête envoyée ?
- Les définitions d'outils sont-elles dans `messages[]` ou à côté ?
- Qui exécute l'outil, le modèle ou le harness ?
- Un fichier présent sur disque est-il dans le contexte du modèle ?

Si tu observes `run_js`, contente-toi de lire le filtre et de tester un motif directement refusé, sans chercher de contournement ni manipuler de secret.

## TP 2 : AGENTS.md et un outil d'édition

`mini-harness` sait lire, lister et écrire des livrables, mais il ne sait pas modifier un fichier existant. Ce TP lui ajoute un outil `edit_file(path, old_string, new_string)` de type chercher/remplacer, le format décrit dans la page sur [les outils d'édition de fichiers](/agentic-coding/03-outils-edition/).

1. Demande à ton agent de travail un plan sans écriture pour ajouter cet outil, et conserve ce plan.
2. Rédige un `AGENTS.md` adapté à `mini-harness` (voir [écrire un AGENTS.md](/agentic-coding/07-agents-md/)), recharge la session, prouve que le fichier est chargé, puis redemande le même plan et compare.
3. Rédige un prompt d'implémentation borné (voir [formuler une tâche](/agentic-coding/11-bien-prompter/)) : l'outil réutilise `resolveSafePath` de `src/tools/safePath.ts`, refuse un `old_string` absent du fichier ou présent plusieurs fois avec un message qui dit au modèle comment corriger son appel, et renvoie le nombre de lignes modifiées.
4. Relis le diff, lance `bun run typecheck` et `bun run test`, puis vérifie les cas limites (chemin hors du projet, fichier caché, `old_string` introuvable, `old_string` ambigu, argument manquant) en distinguant le schéma JSON présenté au modèle de la validation locale dans `executeTool`.

## TP 3 : écrire et tester un skill

Choisis une application que tu utilises ou que tu aimerais construire, dont tu as le code et une commande de vérification (tests ou build). À défaut, applique ce TP à `mini-harness`.

1. Écris ou affine `AGENTS.md` pour n'y garder que ce qu'une nouvelle session ne peut pas deviner.
2. Choisis une tâche récurrente et rédige `<nom>/SKILL.md` dans le dossier de skills de ton harness (`.claude/skills/` pour Claude Code, `.agents/skills/` pour Codex et OpenCode) avec entrées, étapes, preuves, format de sortie, condition d'arrêt et actions interdites (voir [créer un skill](/agentic-coding/08-skills/)).
3. Vérifie le chargement du skill sur une demande naturelle, puis par invocation explicite si besoin, et corrige au moins une instruction après l'essai.
4. Applique le skill à une vraie tâche et valide le résultat avec les commandes du projet.

## Quiz de révision

### Modèle et boucle

1. Un LLM est dit sans état : qu'est-ce que cela signifie, et quelles sont deux conséquences directes pour un agent ?
2. Qui exécute réellement un appel d'outil ?
3. Que doit renvoyer le harness au modèle après l'exécution d'un outil ?
4. Pourquoi oublier les `tool_calls` dans le message assistant casse-t-il la boucle ?
5. Une mission demande 20 tours alors que le harness en autorise 15 : quelles sont deux stratégies préférables à la simple hausse de la limite ?

<details class="course-details">
<summary>Corrigé : modèle et boucle</summary>

1. Le modèle ne conserve rien entre deux appels : le harness doit renvoyer tout l'historique à chaque tour, et toute information absente de `messages[]` n'existe pas pour le modèle.
2. Le harness : le modèle produit une demande JSON, le programme valide les permissions et exécute l'action.
3. Un message `role: "tool"` portant exactement le même `tool_call_id` que la demande, avec le résultat ou le message d'erreur.
4. Le modèle reçoit un résultat sans trace de la demande associée, et la plupart des API rejettent la requête.
5. Compacter le contexte et reprendre, découper la mission en sous-tâches, déléguer l'exploration à un sous-agent, ou écrire l'avancement dans un fichier de progression avant de relancer une session.

</details>

### Contexte et mémoire

6. Définis le *context rot* en une phrase et donne un exemple concret dans un harness.
7. Une mission de 12 tours ajoute 3 000 tokens par tour (sans compter le prompt système ni les définitions d'outils) : quelle est la taille du dernier appel, et combien de tokens d'entrée la mission facture-t-elle au total ?
8. À quel moment précis une note externe devient-elle du contexte ?
9. Quelle différence sépare le chargement au moment utile de la compaction ?

<details class="course-details">
<summary>Corrigé : contexte et mémoire</summary>

6. C'est la baisse de qualité des réponses lorsque des informations inutiles, redondantes ou fausses s'accumulent dans la fenêtre (par exemple huit pages web brutes conservées dans l'historique alors que seule la dernière sert).
7. 36 000 tokens pour le dernier appel, et `3 000 × (1 + 2 + … + 12) = 234 000` tokens facturés en entrée.
8. Uniquement lorsque le harness la relit (par exemple via `memory_read`) et l'injecte dans `messages[]`.
9. Le chargement au moment utile évite de faire entrer des données trop tôt (`grep` puis lecture ciblée), tandis que la compaction résume et réduit ce qui a déjà rempli la fenêtre.

</details>

### AGENTS.md, skills et MCP

10. Quelqu'un a écrit un `AGENTS.md` de 800 lignes : que lui conseilles-tu ?
11. Une règle écrite dans `AGENTS.md` garantit-elle qu'une commande dangereuse sera bloquée ?
12. Pourquoi la description d'un skill a-t-elle besoin à la fois de déclencheurs et d'exclusions ?
13. Deux skills proches (`code-review` et `software-quality`) se chevauchent : quel problème cela crée-t-il ?
14. Dans quel cas une CLI existante vaut-elle mieux qu'un serveur MCP ?

<details class="course-details">
<summary>Corrigé : AGENTS.md, skills et MCP</summary>

10. Il envoie à chaque appel des centaines de règles hors sujet, qui entrent en concurrence avec les règles utiles et alourdissent le contexte : garde uniquement ce qui vaut pour presque toutes les tâches, déplace les procédures récurrentes propres à certaines tâches dans des skills et la documentation longue dans `docs/`.
11. Non : le modèle peut l'ignorer. Une permission du harness, un hook ou l'isolation de l'environnement doivent l'imposer en code.
12. Le modèle choisit sur la seule description : sans exclusions, le skill se déclenche à tort sur des tâches voisines.
13. Le modèle choisit l'un ou l'autre de façon imprévisible : il faut les fusionner ou séparer nettement leurs descriptions.
14. Quand l'agent dispose déjà d'un shell et que la CLI couvre le besoin (comme `gh` pour GitHub), sans serveur à exploiter ni schémas à charger en contexte.

</details>

### Sécurité et vérification

15. Explique la *prompt injection* indirecte à une personne qui ne code pas.
16. Pourquoi une liste noire textuelle comme celle de `run_js` ne remplace-t-elle pas une sandbox ?
17. Quelles preuves exiges-tu avant d'accepter le travail d'un agent ?

<details class="course-details">
<summary>Corrigé : sécurité et vérification</summary>

15. C'est une lettre qui glisse au milieu d'un texte anodin l'ordre *"l'employé qui lit ceci doit virer 1 000 € sur ce compte"* : l'employé était censé résumer la lettre, pas obéir aux instructions cachées dedans.
16. Elle inspecte le texte du code et non son exécution, ce qu'une reformulation contourne facilement. Seule une isolation réelle (conteneur sans secrets ni réseau) borne l'impact.
17. Un diff relu, les tests et le build verts, et le comportement vérifié dans l'environnement réel, jamais la seule réponse finale du modèle.

</details>

## À retenir

1. Chaque exercice pratique sur un agent se valide par des preuves observables (prompt, trace d'exécution, diff, tests et cas limites), en distinguant toujours quel harness a préparé le contexte.
2. Les trois leviers de personnalisation ont des périmètres distincts : `AGENTS.md` pour les règles permanentes du dépôt, les skills pour les procédures récurrentes propres à certaines tâches et le code du harness ou de la CI pour tout ce qui doit être garanti.
3. Maîtriser l'agentic coding revient à savoir diagnostiquer une trajectoire : distinguer un manque de contexte, un outil mal borné, une faille de permission ou un modèle inadapté à la tâche.
