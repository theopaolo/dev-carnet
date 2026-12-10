---
title: "Lexique de l'agentic coding"
order: 14
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
---

# Lexique de l'agentic coding

Ce lexique regroupe les notions clés du cours. Sur les autres pages, survoler ou cliquer sur un terme mis en valeur affiche sa définition sans quitter ta lecture, et les liens te mènent vers la section dédiée pour creuser le sujet.

## Modèle, harness et boucle

| Terme | Sens | Chapitre |
| --- | --- | --- |
| LLM, grand modèle de langage | Programme entraîné sur de vastes corpus pour prédire la suite la plus probable d'une séquence de tokens, sans état entre deux appels. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Token, tokens | Unité de texte traitée par un LLM (un mot, un fragment de mot, une ponctuation ou un bout de code, soit environ trois quarts de mot en français). | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Fenêtre de contexte | Nombre maximal de tokens qu'un modèle peut recevoir et traiter en une seule requête (prompt système, outils, historique et réponse). | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Sorties structurées | Réponse d'un modèle contrainte à respecter un schéma JSON précis afin d'être exploitée de façon fiable par un programme. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#sorties-structurees-tool-calling-et-harness) |
| Tool calling, function calling | Mécanisme par lequel un modèle formule une demande JSON d'exécution d'outil que le harness valide puis exécute. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#sorties-structurees-tool-calling-et-harness) |
| Harness | Programme qui entoure le modèle : il prépare le contexte, applique les permissions, exécute les outils et entretient la boucle agentique. | [Les harnesses de code](/agentic-coding/02-harnesses/#les-quatre-couches-dun-systeme-agentique) |
| Vibe coding | Pratique qui consiste à décrire une intention en langage courant et à tester le code généré sans forcément relire chaque ligne. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#vibe-coding-et-agentic-coding) |
| Agentic coding | Pratique qui confie un objectif borné, des contraintes et des preuves vérifiables à un harness qui enchaîne des outils en boucle. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#vibe-coding-et-agentic-coding) |
| ReAct | Patron de boucle qui alterne raisonnement, appel d'outil (action) et observation du résultat avant de décider de l'étape suivante. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#le-patron-react) |
| Trajectoire | Trace complète d'une session d'agent : objectif, appels d'outils, résultats, modifications, tests et réponse finale. | [Anatomie d'un harness](/agentic-coding/04-anatomie-harness/#observabilite) |

## Contexte, mémoire et extensions

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Context engineering | Discipline consistant à choisir le plus petit ensemble de tokens utiles à envoyer au modèle pour la décision en cours. | [Context engineering](/agentic-coding/05-context-engineering/#ce-qui-occupe-la-fenetre-avant-le-premier-message) |
| Context rot | Dégradation progressive de la qualité des réponses lorsque des informations inutiles, redondantes ou erronées s'accumulent dans la fenêtre. | [Context engineering](/agentic-coding/05-context-engineering/#pourquoi-trier-le-contexte) |
| Compaction | Résumé de l'historique déclenché par le harness lorsque le contexte dépasse un budget afin de repartir avec une fenêtre allégée. | [Context engineering](/agentic-coding/05-context-engineering/#les-quatre-techniques-de-maitrise-du-contexte) |
| Summarization drift | Perte progressive de détails ou de contraintes rares au fil de plusieurs passes successives de compaction. | [Context engineering](/agentic-coding/05-context-engineering/#les-quatre-techniques-de-maitrise-du-contexte) |
| Sous-agent | Agent secondaire exécuté dans sa propre fenêtre de contexte pour isoler une tâche bruyante et ne renvoyer qu'un rapport court. | [Context engineering](/agentic-coding/05-context-engineering/#les-quatre-techniques-de-maitrise-du-contexte) |
| AGENTS.md | Fichier Markdown ouvert placé à la racine d'un dépôt pour fournir au harness les commandes, conventions et critères de fin permanents. | [Écrire un AGENTS.md](/agentic-coding/07-agents-md/#un-format-partage-entre-harnesses) |
| Skill, skills | Dossier contenant un fichier `SKILL.md` chargé progressivement à la demande lorsqu'une tâche correspond à sa description. | [Créer un skill](/agentic-coding/08-skills/#definition-et-chargement-progressif) |
| MCP, Model Context Protocol | Protocole ouvert sur JSON-RPC 2.0 permettant à un harness (hôte) de découvrir et d'appeler les outils, ressources et prompts d'un serveur externe. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#hote-client-et-serveur) |

## Sécurité et AI engineering

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Prompt injection | Entrée directe ou indirecte (cachée dans un fichier, une page web ou un retour d'outil) qui tente de détourner le modèle de sa mission. | [Permissions et prompt injection](/agentic-coding/10-securite/#la-prompt-injection) |
| Lethal trifecta | Combinaison risquée d'un agent ayant à la fois accès à des données privées, à des contenus non fiables et à une communication vers l'extérieur. | [Permissions et prompt injection](/agentic-coding/10-securite/#ce-qui-ne-suffit-pas-et-le-trio-mortel) |
| AI engineering | Ingénierie logicielle qui construit des applications fiables autour de modèles existants (contexte, outils, workflows, RAG et évaluations). | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#un-autre-metier-que-le-machine-learning) |
| Augmented LLM | Modèle de langage relié à des outils, à une récupération de documents et à une mémoire. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#un-autre-metier-que-le-machine-learning) |
| Workflow | Enchaînement d'appels au modèle dont le chemin est fixé dans le code, plus prévisible et moins cher qu'un agent autonome. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#workflows-et-agents) |
