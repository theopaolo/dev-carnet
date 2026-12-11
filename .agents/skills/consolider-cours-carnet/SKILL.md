---
name: consolider-cours-carnet
description: >-
  Procédure en plusieurs passes pour auditer, approfondir et consolider un cours
  ou un chapitre de Carnet (src/cours/) après une première rédaction, afin de
  l'amener au niveau du cours étalon bdd/ et aux règles de REDACTION.md. À
  utiliser après toute première passe de rédaction, ou dès qu'on demande de
  "consolider", "remettre à niveau", "auditer" ou "aligner sur bdd" un cours.
---

# Consolider un cours Carnet (Passe 2 et mise à niveau)

Cette skill complète `redaction-cours-carnet` en automatisant le passage d'un premier jet (ou d'un cours ancien) à un cours modulaire complet, au niveau technique et éditorial de `src/cours/bdd/`.

## Étape 1 : Diagnostic mécanique (avant toute réécriture)

Exécute toujours l'audit quantitatif du cours cible pour mesurer précisément l'écart par rapport à `bdd` :

```sh
node scripts/audit-cours.mjs <cours>
```

Relève en particulier :
- Si `index.md` répète la liste des chapitres de la sidebar ou manque d'une section `## Pour aller plus loin`.
- Si un lexique (`*-lexique.md`) existe et couvre les notions du cours.
- Les chapitres trop courts, sans diagramme Mermaid, sans volet `<details class="course-details">`, sans `## Exercice` ou présentant des écarts `REDACTION.md` / `scan-cours.py`.
- Les liens internes dans le reste du dépôt qui pointent vers `/<cours>/` (`grep -rn "<cours>" src/`) afin de conserver les URLs existantes sans rien casser.

## Étape 2 : Revue éditoriale à contexte neuf

Ne laisse jamais l'auteur d'une première passe s'auto-évaluer seul sur le fond. Délègue la critique à un subagent `research` (lecture seule, contexte vierge) avec ce mandat précis :

- Lire `src/cours/bdd/index.md` et `src/cours/bdd/02-ce-que-fait-un-moteur.md` comme étalon.
- Lire l'intégralité du cours cible (ou des chapitres modifiés).
- Évaluer chaque fichier selon les **8 axes de consolidation** et renvoyer uniquement une liste numérotée d'écarts concrets (`fichier:section — problème — amélioration attendue`) :
  1. **Accueil (`index.md`)** : pas de répétition de la sidebar, problème d'ingénierie posé d'emblée, projet exemple crédible (jamais appelé "fil rouge") avec schéma de contexte, bibliographie regroupée dans `## Pour aller plus loin` (pas de sections `## Ressources` dispersées en fin de chaque chapitre).
  2. **Profondeur "iceberg"** : chaque concept majeur dispose de sa propre section `##`, explique le **mécanisme interne réel** (pas une définition de deux lignes), donne un ordre de grandeur chiffré et expose honnêtement la contrepartie.
  3. **Partie immergée et niveau** : les détails avancés, calculs ou cas limites vivent dans `<details class="course-details"><summary>Aller plus loin : ...</summary>`, et les sections plus exigeantes portent `*Approfondissement*` ou `*Avancé*` seul sous leur titre `##`.
  4. **Visuels utiles et accessibles** : chaque mécanisme non trivial a un diagramme Mermaid clair en français avec `accTitle:` et `accDescr:` (remplacer toute image marketing anglaise ou vieillissante) ; `mermaid play` réservé aux flux où l'ordre des flèches porte un sens pédagogique.
  5. **Anti-gabarits et prose française** : zéro mur de blocs répétitifs (`**Mot.** Texte.`), prose avant tout tableau récapitulatif, connecteurs logiques, zéro calque anglais, zéro jargon non défini, zéro signe interdit (`—`, `;`, `·`, `« »`).
  6. **Modularité (`REDACTION.md`)** : frontmatter `niveau`, `**Question du chapitre : … ?**`, aucune section `##` débutant par un pronom, aucun renvoi par position ou numéro, zéro référence à une séance, `## Exercice` autonome avec mini-exemple compact, `## À retenir` avec exactement 3 phrases numérotées autonomes.
  7. **Cohérence du projet exemple** : exemples ancrés dans un même système réaliste du terrain, rappelé brièvement dans chaque section pour rester lisible seul.
  8. **Lexique synchronisé** : présence d'un fichier `XX-lexique.md` (`| Terme | Sens | Chapitre |`) dont chaque ancre existe exactement dans le HTML construit, activant les infobulles au survol sur tout le cours.

## Étape 3 : Passe de consolidation

Applique les corrections retenues par lots de chapitres cohérents en conservant les slugs existants (pour ne pas casser les liens entrants ni les marque-pages) :

1. Réécris ou complète `index.md` et les chapitres signalés.
2. Crée ou mets à jour `XX-lexique.md` en vérifiant chaque ancre (`## A : B` devient `#a--b` avec double tiret).
3. Mets à jour `updatedAt` (format `"YYYY-MM-DD"`) dans le frontmatter des fichiers modifiés, sans toucher à `publishedAt` sur les pages existantes.
4. Si le cours entier est désormais conforme, ajoute son identifiant dans `modularCourses` de `src/lib/writing-rules.mjs` afin que `npm run check` protège durablement son niveau.

## Étape 4 : Validation complète avant livraison

Exécute systématiquement ces quatre vérifications et corrige tout signalement avant de conclure :

```sh
ASTRO_TELEMETRY_DISABLED=1 npm run build
node scripts/check-writing.mjs
python3 .agents/skills/redaction-cours-carnet/scripts/scan-cours.py src/cours/<cours>/
node scripts/audit-cours.mjs <cours>
```

Si `src/lib/writing-rules.mjs` a été modifié, lance aussi `npm run format:check && npm test`.
