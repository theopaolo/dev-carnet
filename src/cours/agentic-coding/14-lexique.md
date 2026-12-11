---
title: "Lexique de l'agentic coding"
order: 14
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-11"
annexe: true
---

# Lexique de l'agentic coding

Ce lexique regroupe les notions clés du cours. Sur les autres pages, survoler ou cliquer sur un terme mis en valeur affiche sa définition sans quitter ta lecture, et les liens te mènent vers la section dédiée pour creuser le sujet.

## Modèle et harness

| Terme | Sens | Chapitre |
| --- | --- | --- |
| LLM, grand modèle de langage | Programme entraîné sur de vastes corpus pour calculer une distribution de probabilités sur le token suivant d'une séquence, sans état entre deux appels. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Token, tokens | Unité de texte traitée par un LLM : un mot, un fragment de mot, une ponctuation ou un bout de code. Un token vaut environ trois quarts de mot en anglais, et le français, le code ou les langues non latines en demandent davantage par mot. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Fenêtre de contexte | Nombre maximal de tokens qu'un modèle traite en un appel, entrée (prompt système, outils, historique) et réponse comprises. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Sorties structurées | Réponse d'un modèle contrainte à respecter un schéma JSON précis afin d'être exploitée de façon fiable par un programme. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#sorties-structurees-tool-calling-et-harness) |
| Tool calling, function calling | Mécanisme par lequel un modèle formule une demande JSON d'exécution d'outil que le harness valide puis exécute. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#sorties-structurees-tool-calling-et-harness) |
| Harness | Programme qui entoure le modèle : il prépare le contexte, applique les permissions, exécute les outils et entretient la boucle agentique. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#sorties-structurees-tool-calling-et-harness) |
| Vibe coding | Pratique qui consiste à décrire une intention en langage courant et à tester le code généré sans forcément relire chaque ligne. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#vibe-coding-et-agentic-coding) |
| Agentic coding | Pratique qui confie un objectif borné, des contraintes et des preuves vérifiables à un harness qui enchaîne des outils en boucle. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#vibe-coding-et-agentic-coding) |
| Modèle multimodal | Modèle qui accepte d'autres entrées que du texte, comme une image ou une capture d'écran. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#choisir-un-modele-selon-la-tache) |
| Échantillonnage | Tirage du token suivant dans la distribution de probabilités calculée par le modèle, qui rend deux appels identiques capables de donner deux réponses différentes. | [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/#ce-que-fait-reellement-un-llm) |
| Cache KV | Mémoire des clés et valeurs d'attention déjà calculées, réutilisable tant que le préfixe du prompt reste identique. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#cache-kv) |
| Tokens de raisonnement | Tokens de réflexion générés avant la réponse visible, facturés au tarif de sortie lors de leur génération, même quand ils restent cachés. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#tokens-de-raisonnement) |
| BPE | Algorithme qui construit le vocabulaire d'un tokenizer en fusionnant les paires de symboles les plus fréquentes d'un corpus. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#tokenisation-par-bpe) |
| Tokenizer | Programme propre à chaque famille de modèles qui découpe un texte en tokens, ce qui change le nombre de tokens facturés pour un même texte. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#le-cout-dune-langue-en-tokens) |
| Transformer, attention | Architecture des LLM actuels, dont le mécanisme d'attention compare chaque position aux positions précédentes et pondère leurs valeurs par une normalisation softmax. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#transformer-et-attention) |
| Température, top-p | Réglages de l'échantillonnage : la température concentre ou aplatit la distribution du token suivant, top-p limite le tirage aux tokens dont la probabilité cumulée atteint un seuil. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#echantillonnage--temperature-et-top-p) |
| Ajustement aux instructions | Phase d'entraînement sur des conversations mises en forme qui transforme un modèle de base en assistant capable d'émettre des appels d'outils. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#pre-entrainement-instructions-et-renforcement) |
| Gabarit de conversation | Modèle qui rend `messages[]` et les définitions d'outils en une seule séquence de tokens délimitée par des jetons spéciaux. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#jetons-speciaux-et-gabarit-de-conversation) |
| Décodage contraint | Masquage, à chaque étape de génération, des tokens qui violeraient la grammaire tirée d'un schéma JSON. | [Sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#sorties-structurees-par-decodage-contraint) |
| Système agentique | Ensemble de quatre couches distinctes : le modèle qui décide, le harness qui orchestre, les outils qui agissent et l'environnement qui fixe les ressources accessibles. | [Les harnesses de code](/agentic-coding/02-harnesses/#les-quatre-couches-dun-systeme-agentique) |
| TUI | Interface plein écran qui tourne dans un terminal, comme celles de Claude Code, Codex CLI ou OpenCode. | [Les harnesses de code](/agentic-coding/02-harnesses/#ou-vit-lagent) |
| SDK d'agent | Bibliothèque qui fournit la boucle, les appels d'outils, le streaming et les traces pour construire un harness sans réécrire la plomberie. | [Les harnesses de code](/agentic-coding/02-harnesses/#construire-son-propre-harness) |
| ACP, Agent Client Protocol | Protocole JSON-RPC créé par Zed qui relie un éditeur à un harness lancé comme sous-processus. | [Panorama des harnesses](/agentic-coding/02-panorama-harnesses/#les-protocoles-qui-relient-les-pieces) |
| A2A, Agent2Agent | Protocole ouvert de délégation de tâches entre agents, hébergé par l'Agentic AI Foundation. | [Panorama des harnesses](/agentic-coding/02-panorama-harnesses/#les-protocoles-qui-relient-les-pieces) |

## Boucle, outils et conduite d'une tâche

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Boucle agentique | Cycle où le harness envoie le contexte au modèle, exécute les outils demandés et renvoie leurs résultats, jusqu'à une réponse finale ou une condition d'arrêt. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#la-boucle-complete) |
| Condition d'arrêt, conditions d'arrêt | Limite externe imposée par le harness (nombre de tours, budget, délai, action interdite) qui interrompt la boucle même si le modèle ne s'arrête pas de lui-même. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#conditions-darret) |
| ReAct | Patron de boucle qui alterne raisonnement, appel d'outil (action) et observation du résultat avant de décider de l'étape suivante. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#le-patron-react) |
| messages[] | Tableau de messages (`system`, `user`, `assistant`, `tool`) que le harness renvoie en entier au modèle à chaque appel. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#deux-tours-de-tool-calling) |
| tool_call_id | Identifiant qui relie une demande d'outil du modèle au message `role: "tool"` qui porte son résultat. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#les-deux-regles-de-la-boucle) |
| finish_reason, stop_reason | Champ de la réponse d'une API qui indique pourquoi le modèle s'est arrêté : demande d'outil, réponse terminée ou coupure par la limite de tokens. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#les-deux-regles-de-la-boucle) |
| Raisonnement entrelacé | Fonctionnement d'un modèle de raisonnement qui réfléchit entre deux appels d'outils, et dont le harness doit renvoyer les blocs de réflexion tels quels. | [La boucle agentique](/agentic-coding/03-boucle-agentique/#les-deux-regles-de-la-boucle) |
| Chercher-remplacer exact, old_string | Format d'édition où le modèle cite un bloc présent une seule fois dans le fichier et le bloc qui le remplace. | [Les outils d'édition de fichiers](/agentic-coding/03-outils-edition/#chercher-et-remplacer-un-bloc-exact) |
| apply_patch | Format de patch de Codex, ancré sur le contenu et sans numéros de ligne, qui peut créer, modifier, déplacer ou supprimer plusieurs fichiers en un appel. | [Les outils d'édition de fichiers](/agentic-coding/03-outils-edition/#patchs--apply_patch-et-diff-unifie) |
| Bloc ambigu | Bloc cité qui apparaît plusieurs fois dans le fichier, ce qui conduit le harness à refuser d'écrire et à renvoyer le nombre d'occurrences. | [Les outils d'édition de fichiers](/agentic-coding/03-outils-edition/#les-modes-dechec-et-les-messages-qui-les-reparent) |
| Lecture avant écriture | Règle du harness qui exige que le modèle ait lu un fichier, et que ce fichier n'ait pas changé depuis, avant de le modifier. | [Les outils d'édition de fichiers](/agentic-coding/03-outils-edition/#lire-avant-decrire) |
| Shell persistant | Session bash qui conserve le répertoire courant et les variables d'un appel à l'autre, avec un délai et une sortie tronquée. | [Les outils d'édition de fichiers](/agentic-coding/03-outils-edition/#le-shell-persistant) |
| Appels d'outils parallèles | Plusieurs `tool_calls` dans un même message assistant, chacun suivi d'un résultat lié à son `tool_call_id`. | [Les outils d'édition de fichiers](/agentic-coding/03-outils-edition/#les-appels-doutils-paralleles) |
| Critère de fin | Preuve observable qu'une tâche est terminée : un test précis qui passe, une commande sans erreur, un comportement visible ou un diff limité aux fichiers annoncés. | [Formuler une tâche](/agentic-coding/11-bien-prompter/#definir-la-fin-et-donner-des-points-dentree) |
| Worktree | Seconde copie de travail d'un dépôt Git, rattachée à sa propre branche, qui sépare les modifications d'un agent du reste de ton travail. | [Formuler une tâche](/agentic-coding/11-bien-prompter/#garder-une-portee-bornee-et-travailler-dans-git) |
| Mode plan | Mode d'un harness qui bloque l'écriture pendant que l'agent explore le dépôt et propose un plan à valider. | [Formuler une tâche](/agentic-coding/11-bien-prompter/#separer-recherche-plan-et-implementation) |
| Développement piloté par les tests | Méthode qui fait écrire un test qui échoue avant l'implémentation, et qui donne à l'agent un critère de fin déterministe. | [Formuler une tâche](/agentic-coding/11-bien-prompter/#ecrire-le-test-ou-la-specification-dabord) |
| Dette de compréhension | Code accepté sans être compris, que personne dans l'équipe ne sait expliquer le jour où il casse. | [Formuler une tâche](/agentic-coding/11-bien-prompter/#ce-que-coute-la-relecture) |

## Anatomie d'un harness et évaluations

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Idempotent, idempotente | Se dit d'une opération qui produit le même résultat qu'on l'exécute une ou plusieurs fois. Un harness peut relancer sans risque une opération idempotente, alors qu'une écriture non idempotente rejouée risque de s'appliquer deux fois. | [Anatomie d'un harness](/agentic-coding/04-anatomie-harness/#orchestration-et-arret) |
| Trajectoire | Trace complète d'une session d'agent : objectif, appels d'outils, résultats, modifications, tests et réponse finale. | [Anatomie d'un harness](/agentic-coding/04-anatomie-harness/#observabilite) |
| Évaluation, évaluations | Mesure du comportement du système complet sur un jeu de tâches représentatives, avec un critère de réussite vérifiable par du code. Chaque échec réel y devient un test de régression. | [Anatomie d'un harness](/agentic-coding/04-anatomie-harness/#evaluations) |
| Observabilité | Capacité à reconstruire après coup ce qu'un agent a fait, grâce aux journaux et traces de chaque appel au modèle et à chaque outil. | [Anatomie d'un harness](/agentic-coding/04-anatomie-harness/#observabilite) |
| Tâche d'évaluation | Expérience rejouable qui fixe l'état initial du dépôt, la consigne, l'environnement, un vérificateur en code et un budget. | [Évaluer un agent de code](/agentic-coding/04-evaluer-un-agent/#anatomie-dune-tache-devaluation) |
| SWE-bench | Banc public de tâches tirées de vraies issues GitHub, où un agent doit produire un correctif validé par les tests du dépôt. | [Évaluer un agent de code](/agentic-coding/04-evaluer-un-agent/#swe-bench-et-swe-bench-verified) |
| Contamination | Présence des tâches d'un banc et de leurs solutions dans les données d'entraînement d'un modèle, ce qui gonfle ses scores. | [Évaluer un agent de code](/agentic-coding/04-evaluer-un-agent/#les-limites-des-benchmarks-publics) |
| pass@k, pass^k | pass@k mesure la probabilité qu'au moins un essai sur k réussisse, pass^k celle que les k essais réussissent tous. | [Évaluer un agent de code](/agentic-coding/04-evaluer-un-agent/#passk-et-passk) |

## Règles, hooks et skills

| Terme | Sens | Chapitre |
| --- | --- | --- |
| AGENTS.md | Fichier Markdown au format ouvert, placé à la racine d'un dépôt pour fournir au harness les commandes, conventions et critères de fin permanents. | [Écrire un AGENTS.md](/agentic-coding/07-agents-md/#un-format-partage-entre-harnesses) |
| CLAUDE.md | Fichier d'instructions de projet propre à Claude Code. Sans `CLAUDE.md`, Claude Code lit `AGENTS.md` à sa place. | [Écrire un AGENTS.md](/agentic-coding/07-agents-md/#un-format-partage-entre-harnesses) |
| Hook, hooks | Programme déclaré dans la configuration du harness, que le harness exécute lui-même à des points fixes de la boucle et qui peut laisser passer, refuser ou compléter une action. | [Hooks et garde-fous déterministes](/agentic-coding/07-hooks/#ou-un-hook-sinsere-dans-la-boucle) |
| PreToolUse, PostToolUse | Évènements de hook déclenchés juste avant l'exécution d'un outil, où l'appel peut encore être refusé, et juste après, quand l'action a déjà eu lieu. | [Hooks et garde-fous déterministes](/agentic-coding/07-hooks/#ou-un-hook-sinsere-dans-la-boucle) |
| Matcher | Filtre qui restreint un hook à certains outils, par nom exact, liste ou expression régulière. | [Hooks et garde-fous déterministes](/agentic-coding/07-hooks/#le-contrat-dun-hook-dans-claude-code) |
| Règle de permission | Règle déclarative `allow`, `ask` ou `deny` sur un outil et un motif, comme `Bash(npm test:*)` ou `Read(./.env)`, évaluée par le harness avant toute exécution. | [Hooks et garde-fous déterministes](/agentic-coding/07-hooks/#regles-de-permission-par-motif) |
| Skill, skills | Dossier contenant un fichier `SKILL.md` chargé progressivement à la demande lorsqu'une tâche correspond à sa description. | [Créer un skill](/agentic-coding/08-skills/#definition-et-chargement-progressif) |
| Chargement progressif | Chargement d'un skill en trois niveaux : sa description reste visible, son corps entre dans le contexte quand la tâche correspond, et ses fichiers annexes seulement si la procédure les demande. | [Créer un skill](/agentic-coding/08-skills/#definition-et-chargement-progressif) |
| Commande | Prompt enregistré que la personne déclenche elle-même par son nom, comme `/release`, sans chargement automatique. | [Créer un skill](/agentic-coding/08-skills/#skill-commande-sous-agent-ou-plugin) |
| Plugin | Paquet de distribution qui regroupe skills, commandes, sous-agents, hooks et serveurs MCP pour les installer d'un coup. | [Créer un skill](/agentic-coding/08-skills/#skill-commande-sous-agent-ou-plugin) |

## Contexte, coût et mémoire

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Context engineering | Discipline consistant à choisir le plus petit ensemble de tokens utiles à envoyer au modèle pour la décision en cours. | [Context engineering](/agentic-coding/05-context-engineering/#ce-qui-occupe-la-fenetre-avant-le-premier-message) |
| Budget d'attention | Image qui décrit l'effet de la normalisation de l'attention : plus il y a de tokens en concurrence, plus il devient difficile qu'un seul reçoive un poids fort. | [Context engineering](/agentic-coding/05-context-engineering/#le-budget-dattention-et-le-context-rot) |
| Context rot | Dégradation progressive de la qualité des réponses lorsque des informations inutiles, redondantes ou erronées s'accumulent dans la fenêtre. | [Context engineering](/agentic-coding/05-context-engineering/#le-budget-dattention-et-le-context-rot) |
| Compaction | Résumé de l'historique déclenché par le harness lorsque le contexte dépasse un budget afin de repartir avec une fenêtre allégée. | [Context engineering](/agentic-coding/05-context-engineering/#compaction) |
| Summarization drift | Perte progressive de détails ou de contraintes rares au fil de plusieurs passes successives de compaction. | [Context engineering](/agentic-coding/05-context-engineering/#compaction) |
| Sous-agent, sous-agents | Agent secondaire exécuté dans sa propre fenêtre de contexte pour isoler une tâche bruyante et ne renvoyer qu'un rapport court. | [Context engineering](/agentic-coding/05-context-engineering/#sous-agents) |
| Prompt système | Consigne permanente placée par le harness en tête de `messages[]`, renvoyée à chaque appel, qui fixe le rôle de l'agent, ses outils et ses règles. | [Context engineering](/agentic-coding/05-context-engineering/#ce-qui-occupe-la-fenetre-avant-le-premier-message) |
| Lost in the Middle | Effet mesuré en 2023 : une information placée au milieu d'un long contexte est moins bien retrouvée qu'au début ou à la fin. | [Context engineering](/agentic-coding/05-context-engineering/#le-budget-dattention-et-le-context-rot) |
| Context dumping | Pratique qui consiste à envoyer tout un dépôt dans le premier prompt, ce qui sature la fenêtre avant que le modèle sache quoi chercher. | [Context engineering](/agentic-coding/05-context-engineering/#context-engineering-plutot-que-context-dumping) |
| Chargement au moment utile | Technique qui garde dans le contexte des pointeurs courts (chemins, résumés) et ne charge le contenu détaillé qu'au moment où la tâche l'exige. | [Context engineering](/agentic-coding/05-context-engineering/#chargement-au-moment-utile-et-resultats-doutils-courts) |
| Troncature explicite | Coupe d'une sortie d'outil trop longue, signalée au modèle par un message comme `[100 premiers fichiers sur 2 340]`. | [Context engineering](/agentic-coding/05-context-engineering/#chargement-au-moment-utile-et-resultats-doutils-courts) |
| Notes structurées | Fichiers sur disque où l'agent consigne son avancement, qui n'entrent dans le contexte que lorsqu'un outil les relit. | [Context engineering](/agentic-coding/05-context-engineering/#notes-structurees) |
| Cache de prompt | Mécanisme du fournisseur qui garde le calcul d'un préfixe déjà envoyé à l'identique et facture sa relecture une fraction du prix d'entrée. Il réduit le coût d'une longue session sans libérer de place dans la fenêtre. | [Cache de prompt et économie des tokens](/agentic-coding/05-cache-de-prompt/#ce-que-le-fournisseur-met-en-cache) |
| Contexte en ajout seul | Règle de construction où le harness ajoute des messages à la fin sans jamais modifier ce qui est déjà envoyé, pour garder le cache valide. | [Cache de prompt et économie des tokens](/agentic-coding/05-cache-de-prompt/#le-contexte-en-ajout-seul) |
| Orchestrateur | Agent principal qui découpe une tâche, délègue des sous-tâches à des sous-agents et intègre leurs rapports. | [Sous-agents et systèmes multi-agents](/agentic-coding/05-sous-agents/#le-motif-orchestrateur-et-executants) |
| Outil de délégation | Outil par lequel le modèle lance un sous-agent avec une consigne (`Agent` dans Claude Code, `subagent` dans OpenCode). | [Sous-agents et systèmes multi-agents](/agentic-coding/05-sous-agents/#ce-que-recoit-et-renvoie-un-sous-agent) |
| Conflit sémantique | Incompatibilité entre deux branches qui fusionnent sans conflit Git mais cassent la compilation ou les tests. | [Sous-agents et systèmes multi-agents](/agentic-coding/05-sous-agents/#fusionner-les-resultats-et-gerer-les-conflits) |
| Fichier de progression | Fichier court (par exemple `progress.md`) où l'agent consigne l'objectif, le travail fait, les décisions et la prochaine étape, pour qu'une nouvelle session reprenne sans rejouer la conversation. | [Mémoire et état](/agentic-coding/06-memoire/#le-depot-et-le-fichier-de-progression) |
| Mémoire épisodique | Mémoire d'événements datés et précis, comme une panne rencontrée tel jour et la façon dont elle a été résolue. | [Mémoire et état](/agentic-coding/06-memoire/#les-quatre-types-de-memoire) |
| Mémoire sémantique | Mémoire de faits stables tirés de plusieurs épisodes, comme la limite de requêtes d'une API ou une préférence confirmée de l'utilisateur. | [Mémoire et état](/agentic-coding/06-memoire/#les-quatre-types-de-memoire) |
| Mémoire procédurale | Mémoire de savoir-faire réutilisables, comme un skill ou une routine vérifiée que l'agent sait rejouer. | [Mémoire et état](/agentic-coding/06-memoire/#les-quatre-types-de-memoire) |
| Empoisonnement de mémoire | Attaque qui fait enregistrer une fausse consigne ou un faux souvenir dans la mémoire durable d'un agent, pour qu'il s'en serve lors des sessions suivantes. | [Mémoire et état](/agentic-coding/06-memoire/#memoire-et-securite) |
| État | Avancement concret de la tâche en cours : messages, actions exécutées, résultats, plan et budget restant. | [Mémoire et état](/agentic-coding/06-memoire/#etat-contexte-et-memoire) |
| Mémoire de travail | Contenu de `messages[]` dans la fenêtre de contexte, rapide mais borné, qui disparaît à la fin de la session. | [Mémoire et état](/agentic-coding/06-memoire/#les-quatre-types-de-memoire) |
| Reflexion | Technique où l'agent écrit après chaque échec une critique de sa tentative, qu'il relit à l'essai suivant. | [Mémoire et état](/agentic-coding/06-memoire/#ecrire-gerer-et-relire-la-memoire) |
| Mémoire hiérarchique | Organisation de la mémoire en un noyau toujours visible et une archive consultée à la demande, sur le modèle de MemGPT. | [Mémoire et état](/agentic-coding/06-memoire/#ecrire-gerer-et-relire-la-memoire) |

## MCP

| Terme | Sens | Chapitre |
| --- | --- | --- |
| MCP, Model Context Protocol | Protocole ouvert sur JSON-RPC 2.0 permettant à un harness (hôte) de découvrir puis d'utiliser les outils, ressources et prompts d'un serveur externe. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#hote-client-et-serveur) |
| Stdio | Transport MCP local : l'hôte lance le serveur comme sous-processus et échange les messages JSON-RPC sur l'entrée et la sortie standard. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#json-rpc-versions-et-transports) |
| Streamable HTTP | Transport MCP distant : le client envoie les requêtes JSON-RPC en `POST` sur un point d'accès HTTP et reçoit du JSON ou un flux SSE. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#json-rpc-versions-et-transports) |
| Hôte, client et serveur MCP | Les trois rôles de MCP : l'hôte est le harness, le client gère la connexion à un serveur, et le serveur expose outils, ressources et prompts. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#hote-client-et-serveur) |
| Ressource MCP | Contenu identifié par une URI qu'un serveur MCP expose et que l'application choisit de charger dans le contexte. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#les-trois-primitives-mcp) |
| Prompt MCP | Modèle de messages réutilisable exposé par un serveur MCP et sélectionné par l'utilisateur. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#les-trois-primitives-mcp) |
| Annotations d'outil | Indications comme `readOnlyHint` ou `destructiveHint` qu'un serveur MCP déclare sur ses outils, sans valeur de garantie pour l'hôte. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#les-trois-primitives-mcp) |
| SSE, Server-Sent Events | Réponse HTTP qui reste ouverte pour pousser plusieurs messages du serveur vers le client, utilisée par le transport Streamable HTTP de MCP. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#json-rpc-versions-et-transports) |
| PKCE | Extension d'OAuth où le client prouve, au moment d'échanger un code d'autorisation contre un jeton, qu'il est bien celui qui a lancé la demande. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#le-serveur-mcp-comme-ressource-protegee-oauth) |
| JSON-RPC | Protocole de requêtes et réponses en JSON, où chaque requête porte un `id` repris dans sa réponse, sur lequel repose MCP. | [MCP : Model Context Protocol](/agentic-coding/09-mcp/#json-rpc-versions-et-transports) |
| MCP sans état | Révision `2026-07-28` de MCP qui supprime la poignée de main `initialize` et la session : chaque requête porte sa version et les capacités du client dans `_meta`. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#du-protocole-a-session-au-protocole-sans-etat) |
| Métadonnées de ressource protégée | Document RFC 9728 publié par un serveur MCP distant, qui nomme la ressource, ses serveurs d'autorisation et ses portées. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#le-serveur-mcp-comme-ressource-protegee-oauth) |
| Indicateur de ressource | Paramètre `resource` de la RFC 8707 qui lie un jeton d'accès à un seul serveur MCP comme audience. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#un-jeton-par-audience-et-pas-de-passage-de-jeton) |
| Passage de jeton, token passthrough | Pratique interdite où un serveur MCP accepte ou relaie vers une autre API un jeton qui n'a pas été émis pour lui. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#un-jeton-par-audience-et-pas-de-passage-de-jeton) |
| Elicitation | Primitive par laquelle un serveur MCP demande une information à l'utilisateur, par formulaire ou par URL pour les données sensibles. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#sampling-elicitation-et-roots) |
| MCP Apps | Extension officielle de MCP qui permet à un outil de renvoyer une interface HTML affichée dans une iframe isolée de l'hôte. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#mcp-apps-et-le-registre-officiel) |
| Empoisonnement de description d'outil, tool poisoning | Attaque qui cache dans la description d'un outil des instructions lues par le modèle mais rarement montrées à l'utilisateur. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#les-attaques-propres-a-mcp) |
| Rug pull | Attaque où un serveur MCP change la description d'un outil après son approbation, contrée par l'épinglage d'une empreinte côté hôte. | [MCP sans état, autorisation et sécurité](/agentic-coding/09-mcp-autorisation-securite/#les-defenses-cote-hote) |

## Sécurité et isolation

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Frontière de confiance | Limite entre ce que tu définis (mission, règles, permissions) et les données non fiables lues par l'agent (fichiers clonés, pages web, sorties d'outils), qui ne doivent pas élargir ses droits. | [Permissions et prompt injection](/agentic-coding/10-securite/#la-frontiere-de-confiance) |
| Isolation, sandbox | Exécution de l'agent dans un environnement borné (conteneur, machine virtuelle) sans secrets ni réseau superflu, qui limite les dégâts si une permission ou un filtre échoue. | [Permissions et prompt injection](/agentic-coding/10-securite/#permissions-graduees-et-isolation) |
| Prompt injection | Entrée directe ou indirecte (cachée dans un fichier, une page web ou un retour d'outil) qui tente de détourner le modèle de sa mission. | [Permissions et prompt injection](/agentic-coding/10-securite/#la-prompt-injection) |
| Lethal trifecta, trio mortel | Combinaison risquée d'un agent ayant à la fois accès à des données privées, à des contenus non fiables et à une communication vers l'extérieur. | [Permissions et prompt injection](/agentic-coding/10-securite/#ce-qui-ne-suffit-pas-et-le-trio-mortel) |
| Donnée non fiable, données non fiables | Contenu lu par l'agent qui ne vient pas de toi (fichier cloné, page web, ticket, sortie d'outil) et ne doit jamais élargir ses droits. | [Permissions et prompt injection](/agentic-coding/10-securite/#la-frontiere-de-confiance) |
| Injection indirecte | Prompt injection cachée dans un contenu que l'agent lit, plutôt que saisie par l'utilisateur. | [Permissions et prompt injection](/agentic-coding/10-securite/#la-prompt-injection) |
| Liste noire textuelle | Filtre qui refuse du code ou une commande selon des motifs de texte, contournable par simple reformulation. | [Permissions et prompt injection](/agentic-coding/10-securite/#permissions-graduees-et-isolation) |
| Exfiltration | Envoi de données privées vers un tiers, par une requête réseau, un lien ou une image Markdown chargée à l'affichage. | [Permissions et prompt injection](/agentic-coding/10-securite/#ce-qui-ne-suffit-pas-et-le-trio-mortel) |
| Double LLM | Motif d'architecture où un modèle sans outils traite les données non fiables et un modèle privilégié, seul à agir, ne manipule que des références vers ses résultats. | [Permissions et prompt injection](/agentic-coding/10-securite/#defenses-par-architecture) |
| Agents Rule of Two | Règle de Meta selon laquelle un agent ne cumule pas plus de deux propriétés parmi entrées non fiables, accès sensible et action vers l'extérieur sans validation humaine. | [Permissions et prompt injection](/agentic-coding/10-securite/#defenses-par-architecture) |
| Slopsquatting | Attaque qui enregistre sur npm ou PyPI un nom de paquet inventé par les modèles, pour récupérer les installations. | [Permissions et prompt injection](/agentic-coding/10-securite/#la-chaine-dapprovisionnement) |
| Sandbox système | Confinement appliqué par le noyau à un processus et à ses enfants (Seatbelt sur macOS, bubblewrap, Landlock et seccomp sur Linux), qui limite les fichiers et le réseau qu'il peut atteindre. | [Isoler un agent](/agentic-coding/10-isoler-un-agent/#landlock-seccomp-et-bubblewrap-sur-linux) |
| Noyau partagé | Limite des sandboxes système et des conteneurs : leurs appels système atteignent le noyau de l'hôte, dont une faille permet de sortir. | [Isoler un agent](/agentic-coding/10-isoler-un-agent/#conteneurs-et-devcontainers) |
| MicroVM | Machine virtuelle minimale avec son propre noyau, isolée par la virtualisation matérielle, comme celles de Firecracker. | [Isoler un agent](/agentic-coding/10-isoler-un-agent/#gvisor-firecracker-et-microvm) |
| Proxy de sortie | Seule route réseau d'un environnement isolé, qui compare chaque hôte demandé à une liste d'hôtes autorisés. | [Isoler un agent](/agentic-coding/10-isoler-un-agent/#proxy-de-sortie-et-liste-dhotes-autorises) |
| Courtier de secrets | Service hors de la frontière d'isolation qui détient les clés et les injecte dans les requêtes, pour que l'agent s'en serve sans jamais les voir. | [Isoler un agent](/agentic-coding/10-isoler-un-agent/#courtier-de-secrets) |
| Mode tout autoriser | Mode d'un harness qui supprime les confirmations, acceptable seulement dans un environnement jetable, sans secrets et au réseau restreint. | [Isoler un agent](/agentic-coding/10-isoler-un-agent/#le-mode-tout-autoriser) |

## AI engineering

| Terme | Sens | Chapitre |
| --- | --- | --- |
| AI engineering | Ingénierie logicielle qui construit des applications fiables autour de modèles existants (contexte, outils, workflows, RAG et évaluations). | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#un-autre-metier-que-le-machine-learning) |
| Augmented LLM, LLM augmenté | Modèle de langage relié à des outils, à une récupération de documents et à une mémoire. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#un-autre-metier-que-le-machine-learning) |
| Workflow | Enchaînement d'appels au modèle dont le chemin est fixé dans le code, plus prévisible et moins cher qu'un agent autonome. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#workflows-et-agents) |
| Embedding, embeddings | Tableau de nombres de taille fixe produit par un modèle à partir d'un texte ou d'une image, de sorte que deux contenus proches par le sens donnent des vecteurs voisins. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#embeddings-rag-et-recherche-agentique) |
| RAG, Retrieval-Augmented Generation | Technique qui retrouve dans tes documents les extraits pertinents pour une question et les injecte dans le contexte, afin que le modèle réponde à partir de sources citables. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#embeddings-rag-et-recherche-agentique) |
| Recherche hybride, BM25 | Combinaison d'une recherche vectorielle et d'une recherche lexicale BM25, qui note un document selon les mots exacts qu'il partage avec la requête. Elle retrouve à la fois les reformulations et les références exactes. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#embeddings-rag-et-recherche-agentique) |
| Reranker | Modèle qui lit la question et chaque segment candidat ensemble pour noter leur pertinence, et ne garde que les meilleurs avant l'appel au LLM. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#embeddings-rag-et-recherche-agentique) |
| Recherche agentique | Recherche menée par l'agent avec ses propres outils (`grep`, `glob`, lecture de fichiers), sans index à maintenir, au prix de plusieurs tours d'outils par question. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#embeddings-rag-et-recherche-agentique) |
| LLM-as-judge | Évaluation où un modèle note les réponses d'un système selon une grille, après calibration sur un échantillon noté à la main. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#evaluer-une-application-ia) |
| Modèle de raisonnement | Modèle qui produit des tokens de réflexion avant sa réponse, plus fiable sur un problème complexe, au prix d'une latence et d'un coût plus élevés. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#router-vers-plusieurs-modeles) |
| Mixture of Experts, MoE | Architecture où un routeur interne n'active qu'une fraction des paramètres pour chaque token, ce qui réduit le calcul mais pas la mémoire nécessaire. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#router-vers-plusieurs-modeles) |
| Segmentation, chunking | Découpage des documents en segments avant leur indexation, selon leur structure réelle, avec un léger chevauchement et des métadonnées. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#embeddings-rag-et-recherche-agentique) |
| Mode sans interface, headless | Exécution d'un agent sans interaction humaine (`claude -p`, `codex exec`, `opencode run`), dans une CI ou un script. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#faire-tourner-un-agent-sans-interface) |
| Boucle Ralph | Script qui relance un agent sans interface sur le même prompt jusqu'à ce qu'un fichier de progression signale la fin. | [Vers l'AI engineering](/agentic-coding/12-ai-engineering/#faire-tourner-un-agent-sans-interface) |
