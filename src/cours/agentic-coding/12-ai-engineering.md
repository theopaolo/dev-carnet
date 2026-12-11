---
title: "Vers l'AI engineering"
order: 12
niveau: avancé
publishedAt: "2026-09-23"
updatedAt: "2026-12-11"
---

# Vers l'AI engineering

**Question du chapitre : comment passer d'un agent qui aide à écrire du code à la conception d'applications logicielles intégrant elles-mêmes des modèles, des workflows, du RAG et des évaluations ?**

Utiliser un agent pour coder n'est qu'une moitié du sujet. L'**AI engineering** consiste à concevoir des logiciels dont un ou plusieurs modèles font partie intégrante : un support client qui répond à partir de la documentation, un outil qui classe des tickets ou un assistant métier intégré à un produit. On y retrouve les mêmes briques : contexte, outils, boucles, récupération d'information et évaluations.

## Un autre métier que le machine learning

Chip Huyen trace une ligne nette entre les deux disciplines dans *AI Engineering* (O'Reilly, 2025). Le *machine learning engineer* conçoit et entraîne des modèles à partir de jeux de données. L'*AI engineer* part d'un modèle existant, appelé par API ou hébergé localement, et construit le système logiciel autour : prompts, récupération d'informations, outils, évaluations, maîtrise des coûts, latence et interface. Le travail relève davantage de l'ingénierie produit que de la recherche.

La brique de base qu'Anthropic appelle **augmented LLM** (LLM augmenté) relie un modèle à des outils (shell, API, navigateur), à une récupération de documents (recherche lexicale, SQL ou RAG) et à une mémoire. Un agent de code est un LLM augmenté qui appelle ses outils en boucle sur un dépôt, jusqu'à une condition d'arrêt. La même architecture alimente des applications très éloignées du développement.

## Workflows et agents

Tout problème ne réclame pas une boucle autonome. Dans ["Building effective agents"](https://www.anthropic.com/engineering/building-effective-agents), Anthropic sépare les **workflows**, dont l'enchaînement est écrit dans le code, des **agents**, où le modèle décide lui-même de la prochaine étape. Un workflow reste plus prévisible, moins cher et plus facile à tester qu'un agent : commence toujours par le motif le plus simple qui règle le problème. On passe à un agent quand on ne peut pas fixer à l'avance le nombre ni l'ordre des étapes.

| Motif | Principe | Exemple concret |
| --- | --- | --- |
| Chaîne de prompts | Chaque appel traite la sortie du précédent | Rédiger, traduire, puis vérifier le ton |
| Routage | Un premier appel classe la demande vers le bon traitement | Ticket de facturation ou ticket technique |
| Parallélisation | Plusieurs appels sur la même entrée, résultats combinés | Trois relectures indépendantes d'un contrat |
| Orchestrateur et exécutants | Un modèle découpe la tâche et délègue | Modifier dix fichiers dans un dépôt |
| Évaluateur et optimiseur | Un appel produit, un autre critique, on boucle | Traduction relue jusqu'à validation |
| Agent | Le modèle choisit ses actions en boucle | Claude Code, OpenCode |

## Router vers plusieurs modèles

Une application IA peut confier chaque étape au modèle le mieux dimensionné plutôt qu'à un seul grand modèle. Le service client de Comptoir, la boutique en ligne d'une librairie indépendante, en donne un exemple : chaque message entrant traverse plusieurs modèles, et seul le cas difficile atteint le plus cher.

```mermaid
flowchart LR
  accTitle: Router un message client vers plusieurs modèles
  accDescr: Un petit modèle classe chaque message entrant. Une photo de colis abîmé part vers un modèle multimodal, une question sur la politique de retour vers une recherche par embedding puis un reranker et le modèle principal, un litige complexe vers un modèle de raisonnement.
  E["Message client"] --> C["Petit modèle : classement"]:::accent
  C -->|"photo jointe"| V["Modèle multimodal"]
  C -->|"question sur les retours"| B["Embedding et recherche"]
  B --> R["Reranker"]
  R --> P["Modèle principal"]
  C -->|"litige complexe"| Z["Modèle de raisonnement"]
  V --> S["Réponse proposée au libraire"]:::store
  P --> S
  Z --> S
```

Les **modèles de raisonnement** consacrent davantage de calcul interne avant de répondre : ils aident à diagnostiquer une panne complexe ou à comparer des architectures, au prix d'une latence et d'un coût plus élevés. Comme un modèle plus grand, un modèle de raisonnement ne corrige ni un contexte mal construit ni des outils ambigus.

De nombreux grands modèles reposent aussi sur une architecture **Mixture of Experts** (MoE) : un routeur interne n'active qu'une fraction des paramètres pour chaque token. Le calcul par token baisse, mais tous les paramètres doivent tenir en mémoire, ce qui rend ces modèles coûteux à héberger soi-même. Les *"experts"* sont des sous-réseaux d'une même couche. Leur spécialisation porte sur des motifs de tokens, pas sur des thèmes comme le JavaScript ou le droit. Ce routeur interne au réseau n'a rien à voir avec le routage applicatif décrit dans le tableau des workflows.

## Embeddings, RAG et recherche agentique

Un modèle d'**embedding** convertit un texte (ou une image) en un tableau de nombres de taille fixe afin que deux contenus proches par le sens se retrouvent voisins dans l'espace vectoriel (voir [les bases vectorielles en profondeur](/bdd/04-bases-vectorielles/)).

Le **RAG** (*Retrieval-Augmented Generation*, Lewis et al., 2020) injecte dans le contexte les extraits les plus pertinents retrouvés dans tes documents pour que le modèle réponde à partir de sources vérifiables. Le cours sur les bases de données consacre une [section à l'architecture RAG](/bdd/04-bases-vectorielles/#un-usage-majeur-parmi-dautres--larchitecture-rag) et une page aux [index vectoriels à grande échelle](/bdd/04-index-vectoriels-echelle/). Ce qui suit retient ce qui compte pour un agent. La qualité du système dépend d'abord de la **segmentation** (*chunking*) : découper selon la structure réelle (titres, paragraphes, fonctions), ajouter un léger chevauchement et attacher des métadonnées (`titre`, `source`, `date`) pour filtrer et citer. L'approche [contextual retrieval](https://www.anthropic.com/news/contextual-retrieval) d'Anthropic fait rédiger par un modèle un court contexte (50 à 100 tokens) placé devant chaque segment avant l'indexation. Sur leurs tests, les échecs de récupération parmi les 20 premiers résultats baissent de 35 % avec les seuls embeddings, de 49 % en ajoutant une recherche par mots exacts (BM25) sur ces segments et de 67 % avec un reranker.

```animated
sequenceDiagram
  accTitle: Une requête RAG
  accDescr: Sur la documentation de Comptoir, la recherche vectorielle trouve 20 segments, le reranker en garde 3, seuls ces 3 entrent dans le contexte.
  participant U as Utilisateur
  participant A as Application
  participant E as Embedding
  participant V as Base vectorielle
  participant R as Reranker
  participant M as LLM
  %% ctx: system 400 Instructions : réponds à partir des sources et cite-les
  U->>A: Puis-je retourner un livre après 30 jours ?
  %% ctx: user 20 Puis-je retourner un livre après 30 jours ?
  A->>E: Vectoriser la question
  E-->>A: Vecteur de 1 024 dimensions
  A->>V: 20 segments les plus proches
  V-->>A: 20 segments, environ 8 000 tokens
  %% note: Ces 20 segments ne vont pas au modèle. Beaucoup parlent de retours sans répondre à la question des 30 jours.
  A->>R: Trier les 20 segments par pertinence
  R-->>A: 3 segments retenus
  %% ctx: docs 900 CGV article 4, FAQ retours, politique de remboursement
  %% note: 900 tokens utiles au lieu de 8 000. Le RAG est du context engineering.
  A->>M: Instructions, question et 3 segments
  M-->>A: Réponse avec citations
  %% ctx: assistant 180 Réponse citant l'article 4 des CGV
  A-->>U: Réponse et liens vers les sources
```

La recherche purement vectorielle confond facilement les références exactes (numéro de commande, nom de fonction, code d'erreur). On la combine donc souvent avec une recherche lexicale BM25, l'algorithme classique des moteurs de recherche qui note un document selon les mots exacts qu'il partage avec la requête (**recherche hybride**). Un **reranker**, modèle qui lit la question et chaque segment ensemble pour noter leur pertinence, trie ensuite les 20 meilleurs candidats.

Sur un dépôt de code où les identifiants exacts dominent, une **recherche agentique** (`grep`, `glob`, `read_file`) donne souvent de meilleurs résultats qu'un index vectoriel et n'a aucun index à maintenir. En contrepartie, chaque question coûte plusieurs tours d'outils, donc plus de tokens et de latence.

## Évaluer une application IA

Comme un harness (voir [anatomie d'un harness](/agentic-coding/04-anatomie-harness/#evaluations) et la page [évaluer un agent de code](/agentic-coding/04-evaluer-un-agent/)), une application IA se pilote par des **évaluations**. Le jeu de test réunit des questions représentatives et des assertions en code (format JSON, citation présente, montant exact). Un juge automatique (*LLM-as-judge*), calibré sur un échantillon noté à la main, note le reste. Chaque incident de production devient un test de régression. Sur un RAG, mesure toujours séparément la **récupération** (les bons extraits remontent-ils ?) et la **génération** (la réponse reste-t-elle fidèle aux extraits ?) afin de savoir quelle étape corriger.

## Faire tourner un agent sans interface

Pour des chantiers longs, un agent peut tourner en mode sans interface (`claude -p`, `codex exec`, `opencode run`) dans une CI ou sur des issues. Geoffrey Huntley a popularisé ce principe sous le nom de [boucle Ralph Wiggum](https://ghuntley.com/ralph/) :

```bash
for i in $(seq 1 30); do
  grep -q "TERMINÉ" progress.md && break
  cat PROMPT.md | claude -p --dangerously-skip-permissions
done
```

`PROMPT.md` demande à l'agent d'écrire `TERMINÉ` dans `progress.md` quand les tests passent, et la boucle s'arrête de toute façon après 30 itérations. En mode `-p`, personne n'est là pour accepter une confirmation : sans l'option qui les supprime, l'agent ne pourrait ni éditer ni lancer les tests. Cette option n'a sa place que dans un conteneur jetable, sans secrets et au réseau restreint, comme le détaille la page [isoler un agent](/agentic-coding/10-isoler-un-agent/#le-mode-tout-autoriser).

Chaque itération repart d'un contexte vide, avance d'un pas, lance les tests et met à jour l'état dans Git et dans le fichier de progression (voir [mémoire et état](/agentic-coding/06-memoire/#le-depot-et-le-fichier-de-progression)). La fiabilité d'une boucle longue dépend moins de la sophistication de l'orchestrateur que de la clarté du critère de fin, de la qualité des tests et de l'état persisté sur disque.

## Exercice

**Comptoir**, la boutique en ligne d'une librairie indépendante, reçoit 300 e-mails de clients par jour et veut proposer un brouillon de réponse au libraire pour chacun. Tu peux aussi concevoir une fonctionnalité intégrant un modèle pour une application que tu utilises ou que tu aimerais créer.

1. Choisis le motif le plus simple du tableau des workflows, indique si une étape de RAG s'y ajoute et explique pourquoi un motif plus complexe serait inutile.
2. Indique quels modèles tu combines et où intervient chaque étape.
3. Définis deux métriques d'évaluation concrètes, dont au moins une vérifiable par du code déterministe.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Le motif adapté est le routage : un premier appel classe l'e-mail (suivi de colis, retour, question sur un livre, litige), puis chaque catégorie suit une chaîne de prompts fixe. Les questions de retour ajoutent une étape de RAG sur les CGV et la FAQ. Un agent autonome serait inutile, car chaque catégorie suit toujours les mêmes étapes et le libraire valide le brouillon de toute façon.

Un petit modèle classe, un modèle d'embedding et un reranker servent la recherche dans la documentation, et un modèle intermédiaire rédige le brouillon. Seuls les litiges passent par un modèle plus grand.

Métrique déterministe : tout brouillon qui cite un article des CGV cite un article qui existe, et tout montant cité correspond au montant de la commande en base. Métrique jugée : un juge LLM, calibré sur 50 brouillons notés par les libraires, note la justesse de la réponse sur 200 e-mails réels anonymisés, rejoués avant chaque changement de prompt ou de modèle.

</details>

## À retenir

1. L'**AI engineering** construit des produits fiables autour de modèles existants (contexte, outils, récupération, routage et évaluations), en commençant toujours par le motif le plus simple (workflow avant agent autonome).
2. Un système en production combine souvent plusieurs modèles spécialisés (petit modèle rapide, embedding, reranker, modèle principal) et choisit entre recherche hybride RAG et recherche agentique (`grep`/`glob`) selon la nature du corpus.
3. Une application IA, comme une boucle d'agent sans interface, se pilote par des évaluations qui mesurent chaque étape séparément et par un critère de fin vérifiable par du code.
