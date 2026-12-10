---
title: "Vers l'AI engineering"
order: 12
niveau: avancé
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Vers l'AI engineering

**Question du chapitre : comment passer d'un agent qui aide à écrire du code à la conception d'applications logicielles intégrant elles-mêmes des modèles, des workflows, du RAG et des évaluations ?**

Utiliser un agent pour coder n'est qu'une moitié du sujet. L'**AI engineering** consiste à concevoir des logiciels dont un ou plusieurs modèles font partie intégrante : un support client qui répond à partir de la documentation, un outil qui classe des tickets ou un assistant métier intégré à un produit. On y retrouve les mêmes briques : contexte, outils, boucles, récupération d'information et évaluations.

## Un autre métier que le machine learning

Chip Huyen trace une ligne nette entre les deux disciplines dans *AI Engineering* (O'Reilly, 2025). Le *machine learning engineer* conçoit et entraîne des modèles à partir de jeux de données. L'*AI engineer* part d'un modèle existant, appelé par API ou hébergé localement, et construit le système logiciel autour : prompts, récupération d'informations, outils, évaluations, maîtrise des coûts, latence et interface. Le travail relève davantage de l'ingénierie produit que de la recherche.

La brique de base qu'Anthropic appelle **augmented LLM** (LLM augmenté) relie un modèle à des outils (shell, API, navigateur), à une récupération de documents (recherche lexicale, SQL ou RAG) et à une mémoire. Un agent de code n'est qu'un LLM augmenté dont les outils agissent sur un dépôt, et la même architecture alimente des applications très éloignées du développement.

## Workflows et agents

Tout problème ne réclame pas une boucle autonome. Dans ["Building effective agents"](https://www.anthropic.com/engineering/building-effective-agents), Anthropic sépare les **workflows**, dont l'enchaînement est écrit dans le code, des **agents**, où le modèle décide lui-même de la prochaine étape. Un workflow reste plus prévisible, moins cher et plus facile à tester qu'un agent : commence toujours par le motif le plus simple qui règle le problème.

| Motif | Principe | Exemple concret |
| --- | --- | --- |
| Chaîne de prompts | Chaque appel traite la sortie du précédent | Rédiger, traduire, puis vérifier le ton |
| Routage | Un premier appel classe la demande vers le bon traitement | Ticket de facturation ou ticket technique |
| Parallélisation | Plusieurs appels sur la même entrée, résultats combinés | Trois relectures indépendantes d'un contrat |
| Orchestrateur et exécutants | Un modèle découpe la tâche et délègue | Modifier dix fichiers dans un dépôt |
| Évaluateur et optimiseur | Un appel produit, un autre critique, on boucle | Traduction relue jusqu'à validation |
| Agent | Le modèle choisit ses actions en boucle | Claude Code, OpenCode |

## Router vers plusieurs modèles

Une application IA en production appelle rarement un seul grand modèle pour tout faire. Elle route chaque étape vers le modèle le mieux dimensionné :

```text
application
   ↓
routeur
   ├── petit modèle           → classer un e-mail
   ├── modèle de code         → générer une requête SQL
   ├── modèle multimodal      → lire une facture scannée
   ├── modèle d'embedding     → transformer un texte en vecteur
   ├── reranker               → trier des résultats de recherche
   ├── speech-to-text         → transcrire un appel
   └── modèle de raisonnement → planifier une migration
```

Les **modèles de raisonnement** consacrent davantage de calcul interne avant de répondre : ils aident à diagnostiquer une panne complexe ou à comparer des architectures, au prix d'une latence et d'un coût plus élevés. Plus de calcul de raisonnement ne compense toutefois jamais un contexte mal construit ou des outils ambigus.

De nombreux grands modèles reposent aussi sur une architecture **Mixture of Experts** (MoE) : un routeur interne n'active qu'une fraction des paramètres pour chaque token, ce qui augmente la capacité totale sans multiplier le coût de chaque calcul. Ces *"experts"* sont une spécialisation mathématique interne au réseau, pas des modules thématiques dédiés au JavaScript ou au droit.

## Embeddings, RAG et recherche agentique

Un modèle d'**embedding** convertit un texte (ou une image) en un tableau de nombres de taille fixe afin que deux contenus proches par le sens se retrouvent voisins dans l'espace vectoriel (voir [les bases vectorielles en profondeur](/bdd/04-bases-vectorielles/)).

Le **RAG** (*Retrieval-Augmented Generation*, Lewis et al., 2020) injecte dans le contexte les extraits les plus pertinents retrouvés dans tes documents pour que le modèle réponde à partir de sources vérifiables. La qualité du système dépend d'abord de la **segmentation** (*chunking*) : découper selon la structure réelle (titres, paragraphes, fonctions), ajouter un léger chevauchement et attacher des métadonnées (`titre`, `source`, `date`) pour filtrer et citer. L'approche [contextual retrieval](https://www.anthropic.com/news/contextual-retrieval) d'Anthropic ajoute même une phrase de situation à chaque segment avant vectorisation, réduisant de 49 % les échecs de récupération (et de 67 % avec un reranker).

```animated
sequenceDiagram
  accTitle: Une requête RAG
  accDescr: La recherche vectorielle trouve 20 segments, le reranker en garde 3, seuls ces 3 entrent dans le contexte.
  participant U as Utilisateur
  participant A as Application
  participant E as Embedding
  participant V as Base vectorielle
  participant R as Reranker
  participant M as LLM
  %% ctx: system 400 Instructions : réponds à partir des sources et cite-les
  U->>A: Comment annuler une réservation après 48 h ?
  %% ctx: user 20 Comment annuler une réservation après 48 h ?
  A->>E: Vectoriser la question
  E-->>A: Vecteur de 1 024 dimensions
  A->>V: 20 segments les plus proches
  V-->>A: 20 segments, environ 8 000 tokens
  %% note: Ces 20 segments ne vont pas au modèle. Beaucoup sont proches par les mots et hors sujet.
  A->>R: Trier les 20 segments par pertinence
  R-->>A: 3 segments retenus
  %% ctx: docs 900 CGV article 4, FAQ annulation, politique de remboursement
  %% note: 900 tokens utiles au lieu de 8 000. Le RAG est du context engineering.
  A->>M: Instructions, question et 3 segments
  M-->>A: Réponse avec citations
  %% ctx: assistant 180 Réponse citant l'article 4 des CGV
  A-->>U: Réponse et liens vers les sources
```

La recherche purement vectorielle confond facilement les références exactes (numéro de commande, nom de fonction, code d'erreur) : on la combine donc souvent avec une recherche lexicale BM25 (**recherche hybride**) puis un **reranker** qui trie finement les 20 meilleurs candidats. Sur un dépôt de code où les identifiants exacts dominent, une **recherche agentique** (`grep`, `glob`, `read_file`) surpasse souvent un index vectoriel tout en évitant tout index dérivé à maintenir.

## Évaluer et faire tourner des boucles longues

Comme un harness (voir [anatomie d'un harness](/agentic-coding/04-anatomie-harness/#evaluations)), une application IA se pilote par des **évaluations** : un jeu de questions représentatives, des assertions déterministes en code (format JSON, présence d'une citation, montant exact), un juge automatique (*LLM-as-judge*) calibré sur un échantillon noté à la main, et l'ajout de chaque incident de production comme test de régression. Sur un RAG, mesure toujours séparément la **récupération** (les bons extraits remontent-ils ?) et la **génération** (la réponse reste-t-elle fidèle aux extraits ?) afin de savoir quelle étape corriger.

Pour des chantiers longs, un agent peut aussi tourner en mode sans interface (`claude -p`, `codex exec`, `opencode run`) dans une CI ou sur des issues. Geoffrey Huntley a popularisé ce principe sous le nom de [boucle Ralph Wiggum](https://ghuntley.com/ralph/) :

```bash
while :; do cat PROMPT.md | agent ; done
```

Chaque itération repart d'un contexte vide, lit l'état dans Git et un fichier de progression, avance d'un pas, lance les tests et met à jour la progression. La fiabilité d'une boucle longue dépend moins de la sophistication de l'orchestrateur que de la clarté du critère de fin, de la qualité des tests et de l'état persisté sur disque.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, et conçois une fonctionnalité qui intègre un modèle d'IA (par exemple triage de tickets, assistant sur documentation interne ou contrôle qualité de contenus).

1. Choisis le motif d'architecture le plus simple adapté (workflow fixe, routage, chaîne de prompts, RAG ou agent autonome) et explique pourquoi un motif plus complexe serait inutile.
2. Indique quels modèles tu combines (petit modèle, embedding, reranker, modèle principal) et où intervient chaque étape.
3. Définis deux métriques d'évaluation concrètes (au moins une vérifiable par du code déterministe) pour détecter les régressions avant mise en production.

## À retenir

1. L'**AI engineering** construit des produits fiables autour de modèles existants (contexte, outils, récupération, routage et évaluations), en commençant toujours par le motif le plus simple (workflow avant agent autonome).
2. Un système en production combine souvent plusieurs modèles spécialisés (petit modèle rapide, embedding, reranker, modèle principal) et choisit entre recherche hybride RAG et recherche agentique (`grep`/`glob`) selon la nature du corpus.
3. Une application IA comme une boucle longue sans interface ne tient en production que grâce à des évaluations mesurant séparément chaque étape et à des critères de fin vérifiables par du code.
