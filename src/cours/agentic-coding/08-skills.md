---
title: "Créer un skill"
order: 8
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Créer un skill

**Question du chapitre : comment transmettre une procédure métier réutilisable à un agent sans encombrer son contexte lorsque la tâche ne la demande pas ?**

Un harness équipé de bons outils sait agir, mais il ne sait pas automatiquement comment travailler dans un domaine précis. Avec le même modèle et les mêmes outils, une revue de code généraliste et une revue de sécurité produisent des résultats très différents. L'écart vient des instructions présentes dans le contexte au bon moment : c'est exactement le rôle d'un **skill**.

## Définition et chargement progressif

Un **skill** est un dossier qui contient un fichier `SKILL.md` : une procédure écrite en Markdown, précédée d'un nom et d'une description dans son en-tête YAML. Le harness ne charge son contenu dans le contexte que lorsque la tâche correspond à sa description.

```text
prompt système  → envoyé à chaque appel
AGENTS.md       → chargé à chaque session
skill           → chargé quand la tâche correspond à sa description
```

Publié par Anthropic en 2025 sous le nom [Agent Skills](https://agentskills.io/), ce format ouvert est lu par Claude Code, Codex, OpenCode, Pi et plusieurs autres harnesses : un même dossier de skill fonctionne donc d'un outil à l'autre.

Le chargement s'opère en trois niveaux progressifs. D'abord, le nom et la description de chaque skill restent visibles dans le contexte (quelques dizaines de tokens par skill). Ensuite, le corps complet de `SKILL.md` n'entre dans le contexte que lorsque le modèle juge le skill pertinent. Enfin, les fichiers annexes du dossier (scripts, exemples, fiches de référence) ne sont lus que si la procédure y renvoie explicitement.

```animated
sequenceDiagram
  accTitle: Charger un skill à la demande
  accDescr: Le modèle voit seulement la liste des skills. Le contenu de SKILL.md entre dans le contexte quand il le demande.
  participant U as Personne
  participant H as Harness
  participant M as Modèle
  participant F as Fichiers
  %% ctx: system 1200 Prompt système
  %% ctx: tools 600 Outils, dont skill
  %% ctx: system 150 Liste des skills : code-review, tech-report, data-analysis
  U->>H: Fais une revue de sécurité de src/router.js
  %% ctx: user 20 Fais une revue de sécurité de src/router.js
  H->>M: messages[] avec la liste des skills
  %% note: Le modèle voit trois noms et trois descriptions. Pas le contenu des skills.
  M-->>H: tool_call skill("code-review")
  %% ctx: assistant 15 skill("code-review")
  %% note: La description de code-review correspond à la demande. Le modèle demande le skill.
  H->>F: Lire .agents/skills/code-review/SKILL.md
  F-->>H: 60 lignes de procédure
  %% ctx: tool 900 Contenu de SKILL.md
  %% note: Le contenu complet entre dans le contexte seulement maintenant.
  H->>M: messages[]
  M-->>H: tool_call read_file("src/router.js")
  %% ctx: assistant 20 read_file("src/router.js")
  H->>F: read_file("src/router.js")
  F-->>H: 240 lignes
  %% ctx: tool 1600 Contenu de src/router.js
  H->>M: messages[]
  M-->>H: Revue : 2 problèmes critiques, 1 majeur
  %% ctx: assistant 400 Revue structurée
  %% note: Le format de la revue vient du skill : sévérité, extrait de code, suggestion.
```

Avec 85 skills installés, la liste des descriptions coûte environ 10 000 tokens (voir [le context engineering](/agentic-coding/05-context-engineering/#ce-qui-occupe-la-fenetre-avant-le-premier-message)). Chaque skill non déclenché ne pèse donc que par sa description.

## Anatomie d'un skill

Un dossier de skill regroupe `SKILL.md` et, au besoin, des fichiers de référence ou des scripts exécutables :

```text
.agents/skills/
└── code-review/
    ├── SKILL.md
    ├── checklist-securite.md   ← lu seulement si SKILL.md y renvoie
    └── scripts/
        └── find-secrets.sh     ← exécuté, pas lu
```

Le nom déclaré dans l'en-tête ne contient que des lettres minuscules, des chiffres et des tirets, et correspond exactement au nom du dossier. Selon le harness, les skills du projet vivent dans `.agents/skills/` ou `.claude/skills/`, et les skills personnels dans `~/.config/<outil>/skills/`.

<details class="course-details">
<summary>Aller plus loin : exemple complet de SKILL.md</summary>

```markdown
---
name: code-review
description: Revue de code source centrée sur la sécurité et la robustesse.
  Utiliser quand la demande parle de review, audit, analyse de code ou
  qualité. Ne pas utiliser pour résumer un article, traduire ou générer
  du contenu.
---

# Code review

## Entrées
Un fichier, un dossier ou un diff. Demander le périmètre s'il manque.

## Étapes
1. Lire le code concerné et ses appelants directs
2. Chercher dans cet ordre : sécurité (injections, secrets exposés),
   robustesse (cas limites, erreurs silencieuses), maintenabilité
3. Pour chaque problème, vérifier qu'il est reproductible ou citer la ligne
4. Lancer `scripts/find-secrets.sh` sur le périmètre

## Résultat
Une section par problème : sévérité (critique, majeur, mineur), extrait
de code, suggestion concrète.

## Arrêt
Tout le périmètre est lu et chaque problème cite sa ligne.

## À ne pas faire
- Commenter le style ou l'indentation, le linter s'en charge
- Réécrire le code en entier
- Féliciter sans raison
```

</details>

## Le modèle choisit sur la description

Pour décider de charger un skill, le modèle ne lit que son champ `description`. Cette description doit préciser ce que fait le skill, dans quels cas l'activer et dans quels cas ne pas l'activer.

Une description trop vague comme `description: Pour analyser du code` se déclenche pour presque toutes les requêtes, ou pour aucune. À l'inverse, une description précise combine mots déclencheurs et exclusions explicites :

```yaml
description: Revue de code source centrée sur la sécurité et la robustesse.
  Utiliser quand la demande parle de review, audit, analyse de code ou
  qualité. Ne pas utiliser pour résumer un article, traduire ou générer
  du contenu.
```

Les exclusions comptent autant que les déclencheurs. Sans elles, un skill `code-review` risque de se charger dès que tu demandes de résumer un article technique qui contient un extrait de code.

## Deux usages et deux modes de chargement

Dans la pratique, on écrit deux grandes familles de skills. Les premiers apportent un savoir spécialisé (conventions métier, format de sortie, guide de design comme [Impeccable](https://github.com/pbakaus/impeccable)). Les seconds codifient une façon de travailler dans ton environnement (revue de code, release, déploiement, rédaction de tests). Un skill n'ajoute pas forcément de nouvel outil : il apprend surtout au modèle à mieux employer les outils existants.

Côté implémentation, deux modes de chargement coexistent. Dans Claude Code ou OpenCode, le modèle appelle lui-même un outil qui lit `SKILL.md` en cours de mission, et le contenu revient comme résultat d'outil. Dans un harness plus simple comme `mini-harness`, le programme détecte le skill une seule fois avant la boucle et injecte son contenu dans le prompt système : c'est moins dynamique, mais plus simple à tracer et à déboguer.

<details class="course-details">
<summary>Aller plus loin : détecter et injecter un skill avant la boucle</summary>

```typescript
// src/skills.ts
const skill = await detectSkill(mission);        // lit les descriptions, choisit ou renvoie null
const skillContent = skill ? await loadSkill(skill) : "";

const systemPrompt = `
Tu es un agent de recherche technique.
${skillContent ? `--- SKILL ACTIF : ${skill} ---\n${skillContent}` : ""}
`.trim();

console.log(skill ? `Skill chargé : ${skill} (${skillContent.length} caractères)` : "Aucun skill détecté");
```

</details>

## Concevoir, tester et éviter les pièges

Un skill mérite d'être écrit dès qu'une procédure revient régulièrement : analyser un bug, auditer une page, vérifier une API, préparer un plan de test ou documenter une décision. Il doit fixer six éléments concrets : les entrées attendues, les étapes à suivre, les preuves à recueillir, le format du résultat, la condition d'arrêt observable et les actions interdites.

Pour valider son déclenchement, vérifie d'abord que son nom et sa description apparaissent dans la liste des skills chargés, puis teste une demande naturelle qui doit l'activer (et une demande proche qui ne doit pas l'activer). Conserve la trace prouvant que `SKILL.md` a bien été lu, puis ajuste la description ou une consigne à partir de l'essai.

Quatre pièges reviennent fréquemment lorsqu'une bibliothèque de skills grossit :

| Problème | Conséquence | Correction |
| --- | --- | --- |
| Deux skills trop proches (`code-review` et `software-quality`) | Le modèle choisit l'un ou l'autre au hasard | Fusionner, ou séparer leurs descriptions par des exclusions |
| 50 skills aux descriptions longues | Le contexte se remplit et la sélection devient floue | Garder uniquement les skills utilisés et raccourcir les descriptions |
| Règle valable partout rangée dans un skill | Elle manque dès que le skill n'est pas chargé | La déplacer dans `AGENTS.md` |
| Skill de 800 lignes d'un seul tenant | Il occupe trop de contexte une fois chargé | Découper en fichiers annexes lus à la demande |

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis repère une tâche récurrente (par exemple auditer une nouvelle route d'API, préparer une note de version ou relire un schéma de base de données).

1. Rédige l'en-tête YAML (`name` et `description`) du skill correspondant, en incluant au moins deux cas de déclenchement et deux exclusions explicites.
2. Écris le corps de `SKILL.md` en moins de 40 lignes avec entrées, étapes, preuves à recueillir, format de sortie, condition d'arrêt et actions interdites.
3. Écris deux prompts de test : un qui doit activer le skill automatiquement, et un proche qui ne doit pas l'activer.

## À retenir

1. Un **skill** est un dossier contenant un fichier `SKILL.md` chargé progressivement en trois niveaux : seule sa description reste dans le contexte par défaut, son corps entre à la demande et ses fichiers annexes ne sont lus que si la procédure y renvoie.
2. Le modèle sélectionne un skill uniquement à partir de son champ `description`, qui doit donc nommer aussi clairement les cas d'usage que les exclusions.
3. Un skill codifie une procédure ponctuelle et réutilisable (entrées, étapes, preuves, format, arrêt), tandis que les règles valables pour toutes les tâches du dépôt restent dans `AGENTS.md`.
