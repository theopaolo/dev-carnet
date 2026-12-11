---
title: "Écrire un AGENTS.md"
order: 6
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Écrire un AGENTS.md

**Question du chapitre : quelles règles méritent de figurer dans un fichier `AGENTS.md` chargé à chaque session, et où s'arrête ce qu'une consigne en texte peut garantir ?**

À chaque nouvelle session, un agent de code découvre ton dépôt sans en connaître les conventions implicites. Le fichier `AGENTS.md`, placé à la racine du projet, lui fournit dès le démarrage ce qu'il ne peut pas deviner en parcourant l'arborescence : les vraies commandes de test, les zones sensibles de l'architecture, les opérations interdites et le critère qui définit une tâche terminée.

## Un format partagé entre harnesses

[AGENTS.md](https://agents.md/) est une convention ouverte née en 2025 d'un effort commun de plusieurs éditeurs d'agents de code, dont OpenAI pour Codex, Google pour Jules, Cursor, Amp et Factory. Elle est maintenue depuis décembre 2025 par l'Agentic AI Foundation (Linux Foundation) aux côtés de MCP et goose. Codex, Grok Build (ex-Cursor), OpenCode, Pi, goose et Cline le lisent nativement. Depuis sa version 2.1.277, Claude Code lit aussi `AGENTS.md` quand le projet n'a pas de `CLAUDE.md`, et un réglage permet de lire les deux ([documentation de Claude Code](https://code.claude.com/docs/en/memory)). Si un `CLAUDE.md` existe déjà, ajoute-lui une ligne d'import pour ne pas dupliquer tes règles :

```markdown
@AGENTS.md
```

Un dépôt peut aussi contenir plusieurs fichiers `AGENTS.md` répartis dans des sous-dossiers. Le moment où un fichier comme `packages/api/AGENTS.md` entre dans le contexte dépend du harness : certains le chargent au démarrage si tu lances l'agent dans ce dossier, d'autres quand l'agent lit un fichier de `packages/api/`. Codex, par exemple, concatène tous les fichiers trouvés de la racine du dépôt jusqu'au dossier courant, alors que Claude Code charge le fichier d'un sous-dossier quand il y lit un fichier. La spécification fixe une seule règle de priorité : en cas de conflit, le fichier le plus proche du code modifié l'emporte, et une consigne explicite de ta demande l'emporte sur les deux. Chaque harness l'applique à sa façon, donc une règle qui dépend de cette priorité mérite d'être vérifiée dans le contexte réellement chargé.

## Ce qui y va et ce qui n'y va pas

Un bon `AGENTS.md` ne retient que les informations vraies pour la majorité des tâches du dépôt. Pour Comptoir, la boutique en ligne d'une librairie indépendante, comme pour la plupart des dépôts, ce sont le but du projet en deux ou trois lignes, les commandes réelles d'installation et de vérification, les choix d'architecture peu visibles depuis les noms de fichiers, les conventions propres au projet, les opérations interdites et le critère de fin d'une modification.

Chaque ligne doit pouvoir modifier une décision concrète de l'agent. Écrire *"écris du code propre"* ne change rien à son comportement. Écrire *"les montants sont stockés en centimes, en entiers, jamais en flottants"* change directement le code qu'il produit.

Tout le reste alourdit inutilement le contexte et doit vivre ailleurs :

| Contenu à écarter | Emplacement adapté |
| --- | --- |
| Procédure propre à un type de tâche | Un [skill](/agentic-coding/08-skills/) chargé à la demande |
| Documentation technique détaillée | `docs/`, avec un simple lien depuis `AGENTS.md` |
| Règles déjà contrôlées par le linter ou le formateur | La configuration du linter, sans répétition |
| Consigne utile sur moins d'une tâche sur deux | Un skill ou un `AGENTS.md` de sous-dossier |
| Vœux pieux génériques (*"sois rigoureux"*) | Nulle part |

## Garder un fichier court

Un `AGENTS.md` efficace tient souvent en trente à cinquante lignes. Comme il est injecté à chaque appel pour chaque tâche, un document de 500 lignes qui couvre tous les cas particuliers met dès le démarrage des centaines de règles hors sujet en concurrence avec celles qui comptent pour la tâche.

Claude Code a longtemps accompagné `CLAUDE.md` d'un rappel qui précise que ce contexte peut ne pas concerner la tâche. Avec ce rappel, une règle importante noyée dans 500 lignes risque d'être traitée comme secondaire. Plus le fichier est court et ciblé, plus chaque consigne garde du poids.

<details class="course-details">
<summary>Aller plus loin : exemple complet d'AGENTS.md pour mini-harness</summary>

```markdown
# mini-harness

Harness d'agent minimal en TypeScript avec Bun : une boucle ReAct, un appel
à OpenRouter et sept outils. Support pédagogique, pas un outil de production.

## Commandes
- `bun install`
- `bun run typecheck` puis `bun run test` avant de conclure
- `bun run index.ts --debug "mission"` pour voir la requête envoyée au modèle
- Modèle obligatoire : `--model` ou `HARNESS_MODEL`

## Architecture
- `src/app/harness.ts` : la boucle, les limites de tours et les délais
- `src/app/systemPrompt.ts` : le prompt système du mini-harness
- `src/llm/openrouter.ts` : l'appel HTTP au fournisseur
- `src/tools/index.ts` : `toolDefinitions` et le `switch` de `executeTool`

## Ajouter un outil
1. Créer `src/tools/<nom>.ts` avec la définition et la fonction
2. Ajouter la définition à `toolDefinitions`
3. Ajouter le `case` dans `executeTool`, avec validation des arguments
4. Ajouter les tests dans `src/tools/tools.test.ts`

## Sécurité
- Aucun outil ne sort du répertoire courant, y compris par un lien symbolique
- `run_js` applique un filtre textuel. Ce n'est pas une sandbox.
- Ne jamais lire ni afficher `.env.local`

## Mémoire et livrables
- `notes/memory.md` garde les notes de l'agent d'une session à l'autre
- `documents/` reçoit le livrable final, écrit une seule fois

## Fin d'une modification
Typecheck et tests verts, diff relu, limites signalées.
```

</details>

## Deux harnesses dans la même pièce

Quand tu utilises un agent de code (OpenCode, Pi, Claude Code) pour modifier le code d'un autre agent comme `mini-harness`, deux harnesses coexistent sur le même dépôt :

```text
toi → OpenCode ou Pi → outils d'édition → dépôt mini-harness
mission → mini-harness → OpenRouter → modèle → outils du mini-harness
```

OpenCode ou Pi lit `AGENTS.md` pour savoir comment modifier le projet. En revanche, lorsque `mini-harness` s'exécute lui-même, il lit son propre `src/app/systemPrompt.ts` et ignore `AGENTS.md`. Avant de conclure qu'une règle a fonctionné ou échoué, vérifie toujours quel programme a construit le contexte.

## Vérifier que le fichier est chargé et utile

Une différence intuitive dans une réponse ne prouve pas que `AGENTS.md` a bien été lu. Cherche une preuve directe dans l'en-tête de session, les traces ou la commande d'inspection du contexte (`/context` dans Claude Code, informations de session dans OpenCode).

Pour mesurer l'effet réel de tes règles, envoie exactement le même prompt de planification avant et après avoir écrit `AGENTS.md` :

```text
Sans modifier les fichiers, explique comment tu ajouterais un outil
edit_file(path, old_string, new_string) à ce projet. Cite tous les
fichiers concernés et les vérifications à effectuer.
```

Compare les deux réponses : chaque règle utile doit produire une différence observable dans le plan proposé. Sur `mini-harness`, la section "Ajouter un outil" de l'exemple doit faire apparaître `src/tools/index.ts`, `executeTool` et `tools.test.ts` dans le plan, alors qu'une session sans `AGENTS.md` les découvre parfois au hasard de son exploration.

## Une règle textuelle n'est pas une garantie

`AGENTS.md` oriente le modèle, mais il n'empêche matériellement aucune action. La phrase *"ne jamais lancer `git push --force`"* reste une consigne en langage naturel que le modèle peut ignorer quand le contexte est long ou qu'une autre consigne la contredit. Tout ce qui doit être garanti passe par du code déterministe :

| Besoin | Mécanisme fiable |
| --- | --- |
| Lancer le linter systématiquement | Hook, script de pré-commit ou CI |
| Interdire une commande | Liste de commandes refusées dans le harness |
| Protéger un fichier sensible | Permission en écriture ou isolation |
| Vérifier une convention de code | Test automatisé ou règle de linter |

Un hook est un script que le harness lance de lui-même à un moment précis de la boucle, par exemple avant chaque appel d'outil. S'il refuse, l'action n'a pas lieu, quoi qu'ait décidé le modèle. La page [hooks et garde-fous déterministes](/agentic-coding/07-hooks/) montre leur contrat réel et leurs limites.

## Exercice

Rédige un `AGENTS.md` de 25 à 40 lignes pour **Comptoir**, la boutique en ligne d'une librairie indépendante : TypeScript, montants en centimes entiers, tests avec `npm test`, une API de paiement appelée depuis `src/orders/` et des fichiers `.env.local` et `.env.production` qui contiennent ses clés. Tu peux aussi l'écrire pour une application que tu utilises ou que tu aimerais créer.

1. Inclus uniquement les commandes réelles, les points d'architecture peu évidents, deux conventions capables de changer une décision de code et un critère vérifiable de fin de tâche.
2. Retire toute règle générique ou déjà vérifiée par un linter, puis liste deux éléments que tu places volontairement ailleurs.
3. Choisis une règle critique de ton fichier et indique par quel mécanisme déterministe tu la rendrais impossible à contourner.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

```markdown
# Comptoir

Boutique en ligne de la librairie. Node 22, TypeScript, PostgreSQL.

## Commandes
- `npm install`
- `npm run typecheck && npm test` avant de conclure
- `npm run dev` lance la boutique sur le port 3000

## Architecture
- `src/orders/` : commandes, retours et remboursements
- `src/payment/client.ts` est le seul module qui appelle l'API de paiement
- `src/auth/` : sessions et jetons, ne pas modifier sans test d'intégration

## Conventions
- Montants en centimes, entiers, jamais en flottants. Affichage par `formatPrice`
- Les tests n'appellent jamais l'API de paiement réelle : utiliser `fakePayment`

## Fin d'une tâche
Typecheck et tests verts, diff limité aux fichiers annoncés.
```

La procédure de mise en production et le guide de style des fiches livres vont ailleurs : la première dans un skill `release`, le second dans `docs/`. La règle critique "ne jamais lire les fichiers `.env` autres que `.env.example`" devient une règle de refus dans la configuration des permissions du harness (`Read(./.env.local)` et `Read(./.env.production)` en refus dans Claude Code), doublée d'une clé de test sans valeur dans l'environnement de l'agent.

</details>

## À retenir

1. `AGENTS.md` est un fichier Markdown ouvert, lu au démarrage par la plupart des harnesses, qui rassemble les commandes réelles, l'architecture peu visible, les conventions concrètes et le critère de fin du dépôt.
2. Parce qu'il est injecté à chaque appel, `AGENTS.md` doit rester court et actionnable : les procédures récurrentes propres à certaines tâches vont dans des skills, la documentation longue dans `docs/` et les règles de style dans le linter.
3. Une consigne dans `AGENTS.md` guide le modèle sans le contraindre : tout ce qui doit être garanti (sécurité, formatage, blocage de commandes) passe par des permissions, des hooks ou de la CI.
