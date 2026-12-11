---
name: redaction-cours-carnet
description: >-
  Guide éditorial et pédagogique pour rédiger, approfondir ou relire les cours
  modulaires de Carnet (carnet-de-dev) et leurs supports associés (fiches,
  ateliers, questionnaires, plans de séance). À utiliser dès qu'on crée, réécrit,
  développe ou relit un chapitre de cours, un lexique, un exercice ou un
  support de formation pour ce projet.
---

# Rédaction des cours Carnet

Ce skill fixe la ligne éditoriale spécifique aux cours de **Carnet** (`src/cours/`), construite à partir de `REDACTION.md`, `PRODUCT.md` et des corrections réelles de l'auteur. Il complète les skills générales `redaction-francaise` et `unsloppify` sans répéter leurs règles de base.

## 1. Voix et posture éditoriale

- **Prose d'ingénierie calme et adulte.** Vise le ton de *Designing Data-Intensive Applications* (Martin Kleppmann) : un praticien qui explique posément un mécanisme réel et le compromis qu'il impose, sans slogan, sans dramatisation et sans ton scolaire.
- **Exemples crédibles du quotidien ou du terrain.** Bannis les scénarios clichés ou artificiels (tournoi de lycée, cahier de classe, gala, serre scolaire). Utilise des systèmes réels : librairie indépendante, cabinet médical, billetterie de concert, réseau de bus, capteurs de rivière, équipes médicales ou humanitaires en zone sans réseau, équipage de cabine en vol, rédaction de journal.
- **Un projet exemple cohérent, jamais appelé "fil rouge".** Nomme directement le projet du cours (**La Fabrique** dans `bdd`, **l'Atelier** dans `sql-orm`) et rappelle en quelques mots le contexte utile dans chaque section. Quand ce projet ne se prête pas naturellement à une notion (capteurs, recherche sémantique, stock de billets), prends un exemple dédié.
- **Zéro méta-discours pédagogique.** N'écris pas de mode d'emploi de lecture (*"Comment lire ce chapitre"*, *"Nous allons voir en quatre points : A, B, C"*). Ouvre directement sur le problème concret que rencontre un développeur.
- **Une tension d'ingénierie par paragraphe.** Explique le problème vécu avant de nommer le jargon, déroule le mécanisme, illustre par un fait ou un ordre de grandeur chiffré, puis expose honnêtement la contrepartie (ce qu'on gagne, ce qu'on paie).

## 2. Profondeur en "iceberg" et visuels

Un chapitre doit se lire d'une traite à la surface tout en offrant une vraie profondeur technique à ceux qui veulent creuser, sans jamais effleurer trois concepts majeurs en un seul paragraphe.

1. **Une section `##` par concept majeur.** Toute notion qui possède son propre mécanisme interne (ex. séries temporelles, recherche plein texte, bases vectorielles) mérite sa propre section `##` afin d'apparaître dans le Sommaire et d'être ciblée par les ancres du lexique.
2. **Des diagrammes Mermaid pour tout mécanisme non trivial.** Flux de requête, structure disque, normalisation vs dénormalisation, pipeline d'index inversé, réplication, fusion de conflits : montre ce dont tu parles.
   - Ajoute toujours `accTitle:` et `accDescr:` en tête du bloc Mermaid.
   - Mets entre guillemets tout libellé contenant des parenthèses, crochets ou deux-points (`id["Libellé (détail)"]`).
   - N'utilise ```` ```mermaid play ```` que lorsque l'ordre des flèches porte un sens pédagogique.
3. **Des volets dépliables `<details class="course-details">` pour la partie immergée.** Place les mécanismes avancés, requêtes détaillées, calculs ou cas limites dans un bloc `<details class="course-details">` intitulé `<summary>Aller plus loin : ...</summary>`, en laissant une ligne vide avant et après le contenu Markdown intérieur.
4. **Un lexique interactif au survol.** Maintiens le lexique du cours (ex. `10-lexique.md`, tableau `| Terme | Sens | Chapitre |`) synchronisé avec les notions clés du chapitre et leurs ancres exactes.
5. **Des marqueurs de niveau explicites.** Sur une section plus exigeante que le niveau du chapitre, place `*Approfondissement*` ou `*Avancé*` seul sur la ligne qui suit immédiatement le titre `##`.

## 3. Anti-gabarits et discipline de langue

### Chasser les structures mécaniques

- **Aucun patron répété d'une section à l'autre.** Ne reproduis jamais des blocs identiques de type `**Question facile.** / **Question complexe.** / **Moteurs.** / **Quand la choisir.**` ou `**Ce qu'elle apporte.** / **Ce qu'elle limite.** / **Quand la choisir.**`. Laisse la logique propre à chaque notion dicter son déroulement en prose.
- **Tableau après l'explication, jamais à la place.** Développe d'abord chaque option en paragraphes, puis place un tableau récapitulatif en fin de parcours (*"Comparer … d'un coup d'œil"*).
- **Phrases aérées et unités concrètes.** Évite d'empiler deux longues propositions autour d'un deux-points quand deux phrases distinctes se lisent mieux, et traduis les unités abstraites en ordres de grandeur parlants (ex. `512 tokens (environ 380 mots)`).
- **Liens sobres et bibliographie regroupée.** Ne surcharge pas la prose de liens internes ou de références de livres au milieu d'une explication. Regroupe les ouvrages de référence dans la section *Pour aller plus loin* de `index.md`, et limite les liens inline aux ouvertures vraiment utiles en fin de phrase.

### Ponctuation et expressions corrigées par l'auteur

En prose (hors blocs de code et URL) :

- **Signes exclus** : aucun tiret cadratin (`—`), aucun point-virgule (`;`), aucun point médian (`·`), aucun guillemet français (`« »`). Utilise les guillemets droits `"..."` pour les citations ou libellés d'interface, l'italique pour les termes étrangers ou techniques introduits pour la première fois, et une espace avant `:`, `?`, `!`, `%`.
- **Tournures à remplacer systématiquement** :

| À éviter | Remplacer par |
| --- | --- |
| `si bien que` | `ce qui`, `donc`, ou deux phrases liées |
| `mettre à plat` | `poser`, `clarifier`, `résumer` |
| `pénible` | `complexe`, `coûteux`, `délicat` |
| `qui fait foi` | `version de référence`, `source de vérité` |
| `peine à` | `rencontre des difficultés à`, `devient lent quand` |
| `écrivain unique` | `une seule écriture à la fois` |
| `dernier écrivain gagne` | `la dernière écriture l'emporte` |
| `adresser`, `impacter`, `supporter`, `faire du sens` | `traiter`, `influencer` / `orienter` / `affecter`, `prendre en charge`, `être pertinent` |
| `crucial`, `essentiel`, `vital`, `incontournable` | supprimer ou nommer la conséquence concrète |

## 4. Règles des cours modulaires (`REDACTION.md`)

Tout cours listé dans `src/lib/writing-rules.mjs` (à commencer par `bdd/`) doit passer `node scripts/check-writing.mjs` sans erreur :

- **Frontmatter** : `title`, `order`, `niveau` (`fondamental`, `approfondissement` ou `avancé`, absent sur `index.md`), `publishedAt`, `updatedAt`.
- **Ouverture et clôture** : le `# Titre` est suivi immédiatement de `**Question du chapitre : … ?**`. La dernière section s'intitule `## À retenir` et contient **exactement 3 phrases numérotées**, autonomes.
- **Autonomie de chaque section (parcours modulaires et RAG)** :
  - Ne commence jamais une section `##` par un pronom (`Il`, `Elle`, `Cela`, `Ça`, `Cette`, `Ces`, `Celle`, `Celui`, `Ceux`). Nomme son sujet dès la première phrase.
  - Ne renvoie jamais par position ni par numéro (*"plus haut"*, *"précédemment"*, *"la section précédente"*, *"le chapitre 6"*, *"la question 4"*). Nomme le sujet ou reformule l'élément.
- **Séparation stricte cours / séance.** Un chapitre de `carnet-de-dev` ne mentionne jamais une durée de séance, un déroulé, un devoir ni *"ton cas"* ou *"cette semaine"*. Les exercices s'intitulent exactement `## Exercice` et portent sur *"une application que tu utilises ou que tu aimerais créer"*. Tout ce qui dépend d'une session vit dans le dépôt pratique (`supports-bdd/`, `kit-bdd-evaluation/`, `plans/`).
- **Ancres exactes.** Attention au slugger Astro sur les titres contenant une espace avant `:` : `## A : B` produit l'ancre `#a--b` (double tiret). Vérifie toujours les ancres contre le HTML construit.

## 5. Supports associés (ateliers, fiches, questionnaires)

Quand tu rédiges ou relis le matériel d'accompagnement hors de `carnet-de-dev` :

- **Cadrage professionnel concret.** Privilégie des formats réels d'équipe (*calcul de coin de table* pour le contexte d'un ADR, *cartographie de stockage* multi-modèles, labo exécutable avec mesures vérifiées) plutôt que des fiches scolaires bureaucratiques.
- **Un mini-exemple hors-liste.** Pour tout atelier pratique, ajoute un exemple compact sur un cas neutre (ex. la librairie en ligne) qui montre le format exact attendu sans mâcher les cas des élèves.
- **Questionnaires notés sans barème affiché côté élève.** N'affiche pas le nombre de points à côté des questions dans la partie `## Questions`. Place le total et la répartition uniquement dans `## Corrigé et barème (sur X points)`. Choisis des nombres ronds qui évitent les fractions tordues et vérifie que chaque question correspond exactement à ce qui a été enseigné.

## 6. Consolidation et vérification obligatoire avant de livrer

Après chaque première passe importante ou pour remettre un cours existant au niveau de `bdd/`, applique la procédure de la skill `.agents/skills/consolider-cours-carnet/SKILL.md` (audit quantitatif + revue éditoriale à contexte neuf + synchronisation du lexique).

Après chaque création ou réécriture dans `carnet-de-dev`, exécute ces contrôles et corrige toute anomalie avant de conclure :

1. **Build statique Astro** :
   ```sh
   ASTRO_TELEMETRY_DISABLED=1 npm run build
   ```
2. **Contrôle des règles modulaires et des ancres** :
   ```sh
   node scripts/check-writing.mjs
   ```
3. **Contrôle ponctuation, tics de style et accessibilité Mermaid** :
   ```sh
   python3 .agents/skills/redaction-cours-carnet/scripts/scan-cours.py src/cours/<cours>/
   ```
4. **Audit comparatif du cours** :
   ```sh
   node scripts/audit-cours.mjs <cours>
   ```
