# Règles de rédaction dans `src/cours/`

Tout travail de création, réécriture ou relecture dans `src/cours/` (hors `src/cours/documentation/`, importé automatiquement) suit strictement deux passes obligatoires.

## Avant d'écrire

1. Lis `REDACTION.md` et la skill `.agents/skills/redaction-cours-carnet/SKILL.md`.
2. Pour une consolidation ou une mise à niveau d'un cours existant au standard `bdd/`, applique aussi `.agents/skills/consolider-cours-carnet/SKILL.md`.

## Protocole en deux passes

- **Passe 1 (fond et structure)** : rédige ou réécris en prose d'ingénierie calme (mécanisme interne, ordre de grandeur chiffré, compromis réel, diagramme Mermaid accessible, volets `<details class="course-details">` pour la partie immergée). Ne répète jamais la liste des chapitres de la sidebar dans `index.md`.
- **Passe 2 (consolidation obligatoire avant de conclure)** :
  1. Relis à froid contre la grille de `consolider-cours-carnet` (ou délègue la relecture à un subagent `research` à contexte neuf dès que plusieurs chapitres changent).
  2. Synchronise le lexique du cours (`*-lexique.md`) et ses ancres exactes.
  3. Vérifie le cours avec les trois contrôles :
     - `ASTRO_TELEMETRY_DISABLED=1 npm run build`
     - `node scripts/check-writing.mjs`
     - `python3 .agents/skills/redaction-cours-carnet/scripts/scan-cours.py src/cours/<cours>/`

## Invariants non négociables

- Frontmatter : `title`, `order`, `niveau` (`fondamental`, `approfondissement` ou `avancé`, absent sur `index.md`), `publishedAt`, `updatedAt`.
- Chaque chapitre s'ouvre par `# Titre` suivi de `**Question du chapitre : … ?**` et se termine par `## À retenir` contenant exactement 3 phrases numérotées autonomes.
- Aucune section `##` ne commence par un pronom (`Il`, `Elle`, `Cela`, `Cette`, etc.), aucun renvoi par position ou numéro (`plus haut`, `chapitre 3`), aucune référence à une séance (`ton cas`, `durée indicative`).
- Ponctuation en prose : zéro tiret cadratin (`—`), zéro point-virgule (`;`), zéro point médian (`·`), zéro guillemet français (`« »`), espace avant `:`, `?`, `!`, `%`.
- Tout bloc Mermaid porte `accTitle:` et `accDescr:`.
