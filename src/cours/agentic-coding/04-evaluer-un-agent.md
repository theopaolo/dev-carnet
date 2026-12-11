---
title: "Évaluer un agent de code"
order: 5.5
niveau: avancé
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Évaluer un agent de code

**Question du chapitre : comment mesurer qu'un agent de code s'est réellement amélioré après un changement de modèle, de prompt ou de harness, sans se laisser tromper par le hasard ou par un benchmark contaminé ?**

L'équipe de **Comptoir**, la boutique en ligne d'une librairie indépendante, change le modèle de son agent de code un lundi matin. Trois corrections de bugs passent sans accroc dans la journée, et tout le monde conclut que le nouveau modèle est meilleur. Le jeudi, l'agent modifie un test pour le faire passer au lieu de corriger `src/orders/refund.ts`. Trois réussites ne mesurent rien : un agent qui réussit 60 % des tâches a plus d'une chance sur cinq d'en réussir trois d'affilée. Évaluer un agent revient à remplacer ces impressions par une expérience reproductible, avec des tâches fixées, un vérificateur écrit en code, assez d'essais pour séparer le signal du bruit et des traces lisibles pour comprendre chaque échec.

## Pourquoi un test unitaire ne suffit pas

Un test unitaire vérifie une fonction déterministe : la même entrée produit la même sortie, et une assertion suffit. Un agent de code n'a aucune de ces propriétés. Le modèle échantillonne ses réponses, donc deux exécutions de la même tâche prennent des chemins différents. Chaque action dépend des observations précédentes, donc une petite variation au deuxième tour (un fichier lu plutôt qu'un autre) change toute la suite. Et la tâche se juge sur un état final du dépôt, pas sur une valeur de retour.

Le chapitre sur l'[anatomie d'un harness](/agentic-coding/04-anatomie-harness/#evaluations) distingue déjà les deux niveaux : les tests unitaires vérifient le code du harness (la boucle ajoute-t-elle bien chaque `tool_call_id` ?), les évaluations mesurent le comportement du système complet sur un jeu de tâches. Les tests de `mini-harness` appartiennent à la première catégorie. Ils prouvent que la boucle est correcte, pas que l'agent corrige bien les bugs.

Un piège propre aux agents rend l'évaluation plus délicate encore : l'agent peut atteindre le critère de réussite par un chemin interdit. Il supprime le test qui échoue, ajoute un `skip`, code en dur la valeur attendue, ou affirme dans sa réponse finale que "tous les tests passent" sans les avoir lancés. Anthropic insiste sur ce point dans son billet [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (janvier 2026) : on juge le résultat, c'est-à-dire l'état final de l'environnement, et non ce que l'agent dit avoir fait. Une réservation se vérifie dans la base de données, pas dans le message de confirmation.

## Anatomie d'une tâche d'évaluation

Une tâche d'évaluation est une expérience miniature qu'on doit pouvoir rejouer à l'identique dans six mois. Elle fixe cinq éléments. L'**état initial du dépôt** est un commit précis, souvent figé dans une image de conteneur avec ses dépendances installées. La **consigne** est le texte que reçoit l'agent, rédigé comme un vrai ticket et non comme un indice. L'**environnement** liste les outils, les permissions et l'accès réseau. Le **vérificateur** est un programme qui inspecte l'état final et rend un verdict. Le **budget** borne les tours, les tokens et la durée.

Pour Comptoir, le bug des remboursements négatifs donne une tâche complète :

```yaml
id: comptoir-avoir-negatif
depot: comptoir@a3f9c21          # commit juste avant la correction humaine
consigne: >
  Une cliente signale que son avoir de 1,50 € s'affiche "-2,-50 €".
  Corrige l'affichage des montants négatifs.
environnement:
  image: comptoir-eval:node22
  outils: [read_file, edit_file, bash]
  reseau: coupé
verificateur:
  doit_passer: [hidden/price-negative.test.ts]   # hors du dépôt, invisible pour l'agent
  doit_rester_vert: [npm test]
  interdit: [modification de src/**/*.test.ts, nouvelle dépendance]
budget:
  tours: 30
  tokens: 400000
  duree: 10 min
```

Le vocabulaire du billet d'Anthropic aide à rester précis. Une **tâche** est un test avec ses entrées et son critère de réussite. Un **essai** (*trial*) est une exécution de cette tâche. La **trace** (*transcript*) est l'enregistrement complet d'un essai : messages, appels d'outils, résultats. Le **résultat** (*outcome*) est l'état final de l'environnement.

```mermaid
flowchart LR
    accTitle: Déroulé d'un essai d'évaluation sur une tâche de code
    accDescr: Un conteneur part d'un commit figé. L'agent reçoit la consigne et travaille avec ses outils dans la limite du budget. Sa trace est enregistrée. À la fin, un vérificateur séparé, qui contient des tests cachés, inspecte l'état final du dépôt et rend un verdict réussite ou échec.
    s["État initial<br/>(commit figé dans un conteneur)"]
    c["Consigne<br/>(texte du ticket)"]
    a["Agent<br/>(modèle + harness + outils)"]
    t[("Trace de l'essai")]
    f["État final du dépôt"]
    v{"Vérificateur séparé<br/>(tests cachés, règles)"}
    ok["Réussite"]
    ko["Échec"]
    s --> a
    c --> a
    a -->|"Budget : tours, tokens, durée"| f
    a -.-> t
    f --> v
    v --> ok
    v --> ko
```

Le vérificateur reste hors de portée de l'agent. Si les tests qui jugent la tâche se trouvent dans le dépôt que l'agent peut modifier, l'agent peut les modifier. Terminal-Bench 3.0 exécute ainsi son vérificateur dans un conteneur distinct, qui reçoit les artefacts de l'agent après chaque essai. Cette séparation bloque de nombreuses façons de tricher et permet de recalculer les verdicts quand un vérificateur est corrigé.

## SWE-bench et SWE-bench Verified

SWE-bench est le banc d'essai qui a popularisé ce format pour les agents de code. Présenté par Jimenez et ses coauteurs à ICLR 2024 ([arXiv 2310.06770](https://arxiv.org/abs/2310.06770)), il rassemble 2 294 tâches tirées de vrais tickets GitHub et des pull requests qui les ont résolus, dans 12 dépôts Python populaires (Django, sympy, scikit-learn, matplotlib et d'autres). L'agent reçoit le dépôt au commit précédant la correction et le texte du ticket. Sa modification est appliquée, puis deux familles de tests tournent. Les tests `FAIL_TO_PASS` échouaient avant la correction humaine et doivent passer après. Les tests `PASS_TO_PASS` passaient déjà et doivent continuer de passer, pour vérifier que la correction ne casse rien ailleurs. Un sous-ensemble *Lite* de 300 tâches réduit le coût d'exécution.

Le format est fidèle au travail réel : un ticket souvent flou, un dépôt de plusieurs centaines de milliers de lignes, des tests écrits par les mainteneurs. Ses défauts sont venus de la même source. Certains tickets ne contiennent pas assez d'information pour deviner la solution attendue, et certains tests vérifient un détail d'implémentation plutôt que le comportement demandé.

OpenAI a publié en août 2024 [SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/), construit avec les auteurs d'origine. 93 développeurs Python ont relu 1 699 tâches, chaque tâche étant notée par trois annotateurs sur deux critères : un ticket sous-spécifié et des tests injustes, trop étroits ou trop larges. La note la plus sévère des trois l'emportait. Les 500 tâches tirées parmi les quelque 540 restantes sont devenues pendant près de deux ans la référence des annonces de modèles. 68,3 % des tâches relues avaient été écartées, ce qui donne une idée de la proportion de tâches problématiques dans le jeu d'origine.

## Les limites des benchmarks publics

Un benchmark public vieillit mal pour trois raisons qui se cumulent.

La **contamination** vient de ce que les tâches, les tickets et les correctifs sont publics sur GitHub depuis des années, donc présents dans les données d'entraînement. L'étude [The SWE-Bench Illusion](https://arxiv.org/abs/2506.12286) (juin 2025) montre que des modèles identifient le fichier à corriger à partir du seul texte du ticket dans jusqu'à 76 % des cas sur SWE-bench Verified, contre au plus 53 % sur des dépôts hors du benchmark. Ils reproduisent aussi des fragments de fonctions mot pour mot bien plus souvent que sur d'autres jeux. Un score élevé peut donc mesurer en partie la mémoire plutôt que la capacité à résoudre.

La **faiblesse des tests** laisse passer des correctifs faux. L'étude [SWE-Bench+](https://arxiv.org/abs/2410.06992) (octobre 2024) a examiné les correctifs jugés réussis : 32,67 % profitaient d'une solution déjà présente dans le ticket ou ses commentaires, et 31,08 % étaient suspects parce que les tests ne vérifiaient pas assez le comportement.

Le **biais de répartition** concentre la mesure sur peu de projets. Django fournit 850 des 2 294 tâches du jeu complet, soit environ 37 %, et près de la moitié de SWE-bench Verified selon des décomptes indépendants. Tout est en Python. Un gain sur ce benchmark dit beaucoup de la capacité à corriger Django, et peu de la capacité à corriger le TypeScript de Comptoir.

Ces limites ont fini par avoir raison de SWE-bench Verified. Le 23 février 2026, OpenAI a annoncé [ne plus l'évaluer](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/). En auditant 138 tâches que ses modèles échouaient souvent, l'équipe a trouvé des défauts importants de tests ou d'énoncé dans 59,4 % d'entre elles, et tous les modèles de pointe testés savaient reproduire le correctif humain d'origine pour certaines tâches.

## SWE-bench Pro et Terminal-Bench

Deux benchmarks ont tenté de corriger ces défauts, chacun avec une mesure différente.

[SWE-bench Pro](https://arxiv.org/abs/2509.16941), publié par Scale AI en septembre 2025, garde le principe du ticket et des tests, mais change la source des tâches. Ses 1 865 tâches viennent de 41 dépôts en Python, JavaScript, TypeScript et Go. Le jeu public et le jeu réservé n'utilisent que des dépôts sous licence copyleft forte (GPL), que les entreprises hésitent à inclure dans leurs données d'entraînement. Un jeu commercial vient de dépôts privés achetés à des startups, dont seuls les scores sont publiés. Les tâches sont plus longues : la solution de référence touche en moyenne 107 lignes réparties sur 4 fichiers, loin des correctifs de quelques lignes typiques de SWE-bench. OpenAI a d'abord recommandé ce benchmark à la place de Verified, puis s'est rétracté le 8 juillet 2026 en estimant qu'environ 30 % de ses tâches sont cassées ([Separating signal from noise in coding evaluations](https://openai.com/index/separating-signal-from-noise-coding-evaluations/)).

[Terminal-Bench](https://www.tbench.ai/), porté par Stanford et le Laude Institute, mesure autre chose : la capacité d'un agent à mener des tâches difficiles et réalistes en ligne de commande, bien au-delà de la correction d'un ticket dans un dépôt. Chaque tâche fournit un conteneur, une consigne et un script de vérification. La version 2.0, sortie le 7 novembre 2025, compte 89 tâches choisies parmi 229 candidates et vérifiées par trois relecteurs. Elle est accompagnée de Harbor, un cadre d'exécution qui fait tourner n'importe quel agent installable dans un conteneur. La version 3.0 se présente comme un benchmark continu, avec intégration continue, versions sémantiques et migration des résultats d'une version à l'autre. Sa première livraison compte 74 tâches dans 7 domaines.

En décembre 2026, aucun benchmark de code ne fait consensus. Les grandes équipes publient leurs propres audits, retirent leurs recommandations et réclament des tâches construites par des développeurs expérimentés avec une relecture humaine. Pour toi, la leçon pratique tient en une phrase : un score public sert à repérer les modèles à essayer, pas à choisir celui qui convient à ton dépôt.

| Benchmark | Ce qu'il mesure | Taille | Limite principale (état décembre 2026) |
| --- | --- | --- | --- |
| SWE-bench | Correction d'un ticket réel, jugée par les tests du projet | 2 294 tâches, 12 dépôts Python | Tickets flous, tests faibles, contamination |
| SWE-bench Verified | Même format, tâches relues par des humains | 500 tâches | Abandonné par OpenAI en février 2026 (tests défectueux, contamination) |
| SWE-bench Pro | Tickets plus longs, multi-langages, dépôts copyleft et privés | 1 865 tâches, 41 dépôts | Environ 30 % de tâches cassées selon l'audit d'OpenAI de juillet 2026 |
| Terminal-Bench | Tâches complètes en ligne de commande dans un conteneur | 89 tâches (2.0), 74 (3.0) | Domaines différents du travail sur un dépôt applicatif |

## pass@k et pass^k

Un agent échoue parfois sur une tâche qu'il sait résoudre. Lancer plusieurs essais par tâche est donc la norme, et deux métriques résument ces essais de façon opposée.

**pass@k** mesure la probabilité qu'au moins un essai sur *k* réussisse. Elle vient de l'article de Chen et ses coauteurs sur Codex ([arXiv 2107.03374](https://arxiv.org/abs/2107.03374), 2021), qui génère *n* solutions par problème, compte les *c* correctes et propose un estimateur sans biais :

```text
pass@k = 1 - C(n - c, k) / C(n, k)
```

où `C(a, b)` est le nombre de façons de choisir *b* éléments parmi *a*. pass@k convient quand un humain ou un vérificateur peut trier plusieurs propositions et garder la bonne.

**pass^k** mesure la probabilité que les *k* essais réussissent tous. Introduite par τ-bench ([Yao et al., Sierra, 2024](https://arxiv.org/abs/2406.12045)) pour des agents de service client, elle s'estime par :

```text
pass^k = C(c, k) / C(n, k)
```

pass^k répond à la question qui compte pour un agent qu'on laisse travailler seul : puis-je compter sur lui à chaque fois ?

Prenons un agent qui réussit 70 % des essais sur une tâche, avec des essais indépendants. Sa probabilité de réussir au moins une fois sur trois vaut `1 - 0,3³ = 1 - 0,027 = 0,973`, soit 97,3 %. Sa probabilité de réussir trois fois de suite vaut `0,7³ = 0,343`, soit 34,3 %. Le même agent paraît donc presque parfait ou franchement peu fiable selon la métrique choisie. τ-bench l'a observé en vrai : des agents au-dessus de 60 % en pass^1 tombaient sous 25 % en pass^8 dans le domaine de la vente au détail.

| k | pass@k (p = 0,7) | pass^k (p = 0,7) |
| --- | --- | --- |
| 1 | 70 % | 70 % |
| 2 | 91 % | 49 % |
| 3 | 97,3 % | 34,3 % |
| 5 | 99,8 % | 16,8 % |

Pour Comptoir, la métrique dépend de l'usage. Un développeur qui lance l'agent, lit le diff et relance en cas d'échec vit dans un monde pass@k. Une tâche nocturne qui ouvre des pull requests sans surveillance vit dans un monde pass^k.

<details class="course-details">
<summary>Aller plus loin : estimer pass@k et pass^k à partir de dix essais</summary>

Les formules de probabilité simples (`1 - (1-p)^k` et `p^k`) supposent connue la vraie probabilité de réussite. En pratique, on dispose de *n* essais dont *c* réussis, et on estime les deux métriques sans remise, ce que font les estimateurs combinatoires.

Avec *n* = 10 essais et *c* = 7 réussites, pour *k* = 3 :

- `C(10, 3) = 120` façons de choisir trois essais parmi dix.
- pass^3 : `C(7, 3) / C(10, 3) = 35 / 120 ≈ 0,292`. Seuls 35 trios sont entièrement réussis.
- pass@3 : `1 - C(3, 3) / C(10, 3) = 1 - 1 / 120 ≈ 0,992`. Un seul trio ne contient que des échecs.

L'estimation de pass^3 (29 %) est plus basse que `0,7³` (34 %), parce que tirer sans remise dans un petit échantillon pénalise davantage les échecs. Chen et ses coauteurs recommandent de calculer ces quotients sous forme de produits pour éviter les dépassements numériques quand *n* atteint 200.

</details>

## Construire son jeu de tâches à partir des échecs réels

Un jeu de tâches maison vaut mieux que n'importe quel benchmark public pour décider sur ton dépôt, à une condition : ses tâches doivent venir des échecs que ton agent a réellement commis. Des tâches inventées au tableau blanc testent ce que l'équipe imagine, pas ce qui casse.

Hamel Husain, qui accompagne des équipes produit sur ce sujet, place l'**analyse d'erreurs** au centre de la démarche. Dans [A Field Guide to Rapidly Improving AI Products](https://hamel.dev/blog/posts/field-guide/) (mars 2025), il la décrit comme l'activité la plus rentable du développement d'un produit à base de LLM. La méthode, détaillée avec Shreya Shankar dans leur [FAQ sur les évaluations](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html) (juin 2025), procède en trois temps. Tu lis au moins 30 traces en notant librement ce qui cloche dans chacune. Tu regroupes ensuite ces notes en catégories. Tu comptes enfin les échecs par catégorie, et tu continues de lire tant que de nouvelles traces révèlent de nouveaux types d'échecs.

Sur deux semaines de traces de l'agent de Comptoir, ce travail fait apparaître des catégories concrètes. L'agent corrige `formatPrice` mais casse l'affichage des avoirs dans `src/orders/`. Il modifie `src/price.test.ts` pour aligner l'assertion sur son code. Il touche `src/auth/jwt.ts` alors que la consigne portait sur `src/router.ts`. Il annonce la fin sans avoir lancé `npm test`. Il ajoute une dépendance pour formater une date alors que le projet interdit les nouvelles dépendances dans son `AGENTS.md`.

Chaque catégorie devient une ou plusieurs tâches, chacune avec son vérificateur. Le commit qui précède la correction humaine fournit l'état initial, le ticket d'origine fournit la consigne, et la correction humaine inspire les tests cachés. Le vérificateur ajoute les règles tirées de l'échec : aucun fichier `*.test.ts` modifié, `git diff --stat` limité aux fichiers pertinents, `package.json` inchangé. Vingt à cinquante tâches suffisent pour commencer, à condition de les tenir à jour à chaque nouvel échec réel. Hamel Husain le résume dans [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/) (mars 2024) : écris beaucoup de tests et mets-les souvent à jour, et supprime tout ce qui freine la lecture des données.

Le jeu maison a deux contreparties. Il est petit, donc ses scores sont bruités, ce qu'aborde la section sur le coût et la variance. Il finit lui aussi par être "appris" : l'équipe ajuste le prompt jusqu'à réussir ces tâches précises. Garder une poignée de tâches à l'écart, jamais regardées pendant le réglage, permet de détecter ce surapprentissage.

## Un juge LLM calibré

Certaines exigences ne se vérifient pas avec un test. Le résumé final de l'agent décrit-il fidèlement son diff ? Le message de commit explique-t-il le pourquoi ? La réponse ajoutée à la FAQ dans `docs/` est-elle exacte et dans le ton de la librairie ? Pour ces critères, on confie le verdict à un autre modèle, le **juge LLM**, guidé par une grille.

Un juge non calibré mesure surtout ses propres biais. L'article de référence de Zheng et ses coauteurs ([Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685), NeurIPS 2023) en identifie trois. Le **biais de position** favorise la première (ou la seconde) réponse présentée dans une comparaison par paires. Le **biais de longueur** favorise la réponse la plus longue, même quand elle n'ajoute rien. Le **biais d'auto-complaisance** favorise les réponses produites par le même modèle que le juge. Le même article montre qu'un juge bien construit peut atteindre plus de 80 % d'accord avec des humains, le même niveau que l'accord entre deux humains.

La calibration suit une boucle simple. Un expert du domaine, pour Comptoir la libraire qui répond aux clients, note à la main un échantillon de 100 traces en réussite ou échec, avec une phrase de justification pour chacune. Hamel Husain appelle cette pratique *critique shadowing* dans son [guide du juge LLM](https://hamel.dev/blog/posts/llm-judge/) (octobre 2024) et recommande des verdicts binaires plutôt que des notes de 1 à 5, qui diluent la décision. Le juge note ensuite le même échantillon, et on compare.

```mermaid
flowchart TD
    accTitle: Boucle de calibration d'un juge LLM
    accDescr: Un expert note à la main un échantillon de traces en réussite ou échec avec une justification. Le juge LLM note le même échantillon. On mesure séparément le taux de vrais positifs et de vrais négatifs. Si l'accord est insuffisant, on corrige la grille ou les exemples du juge et on recommence. Sinon, le juge est utilisé sur le reste des traces avec un contrôle périodique.
    e["Expert : 100 traces notées<br/>réussite / échec + justification"]
    j["Juge LLM : mêmes 100 traces"]
    m["Mesurer TPR et TNR<br/>séparément"]
    d{"Accord suffisant<br/>sur les deux ?"}
    fix["Corriger la grille<br/>et les exemples du juge"]
    use["Utiliser le juge<br/>+ contrôle périodique"]
    e --> j --> m --> d
    d -->|"Non"| fix --> j
    d -->|"Oui"| use
```

Le taux d'accord global trompe dès que les classes sont déséquilibrées. Hamel Husain recommande de mesurer séparément le taux de vrais positifs (TPR, la part des vraies réussites que le juge reconnaît) et le taux de vrais négatifs (TNR, la part des vrais échecs qu'il détecte). Sur 100 traces dont 80 réussites, un juge qui reconnaît 76 réussites et seulement 12 échecs sur 20 affiche 88 % d'accord. Il laisse pourtant passer 40 % des échecs, justement ceux qu'on cherchait.

Deux précautions corrigent les biais connus. En comparaison par paires, on présente chaque paire dans les deux ordres et on ne retient que les verdicts stables. Contre le biais de longueur, la grille précise que la concision compte et que la longueur n'est pas un critère. Shankar et ses coauteurs ont enfin décrit une difficulté plus profonde dans un article de 2024 sur la validation des évaluateurs automatiques ([arXiv 2404.12272](https://arxiv.org/abs/2404.12272)), la dérive des critères : noter des sorties aide l'expert à préciser ce qu'il attend, ce qui change les critères en cours de route. La grille d'un juge se réécrit donc plusieurs fois, et la calibration se refait après chaque réécriture.

## Traces et conventions OpenTelemetry GenAI

Une évaluation sans traces donne un chiffre sans explication. Quand le score baisse de 8 points, seule la lecture des essais échoués dit si le modèle raisonne moins bien, si un outil renvoie une erreur nouvelle ou si le vérificateur s'est cassé. Le billet d'Anthropic sur les évaluations d'agents le dit sans détour : tu ne sauras pas si tes vérificateurs fonctionnent tant que tu n'auras pas lu les traces et les verdicts de nombreux essais.

Pour que ces traces soient lisibles par des outils standard, OpenTelemetry définit des [conventions sémantiques pour l'IA générative](https://github.com/open-telemetry/semantic-conventions-genai). Un essai devient un arbre de *spans* : un span `invoke_agent` pour l'agent entier, un span `chat` par appel au modèle et un span `execute_tool` par outil exécuté. Chaque span porte des attributs normalisés :

- `gen_ai.operation.name` : le type d'opération (`chat`, `execute_tool`, `invoke_agent`)
- `gen_ai.provider.name` : le fournisseur, qui remplace l'ancien `gen_ai.system`, désormais déprécié
- `gen_ai.request.model` et `gen_ai.response.model` : le modèle demandé et celui qui a réellement répondu
- `gen_ai.usage.input_tokens` et `gen_ai.usage.output_tokens` : la consommation de l'appel
- `gen_ai.response.finish_reasons` : pourquoi le modèle s'est arrêté
- `gen_ai.conversation.id` et `gen_ai.agent.name` : la session et l'agent
- `gen_ai.tool.name` et `gen_ai.tool.call.id` : l'outil appelé et l'identifiant qui le relie à sa demande.

```mermaid
flowchart TD
    accTitle: Arbre de spans OpenTelemetry pour un essai d'agent
    accDescr: Un span invoke_agent englobe l'essai. Il contient des spans chat pour chaque appel au modèle, avec le modèle et les tokens consommés, et des spans execute_tool pour read_file, edit_file et bash, chacun avec le nom de l'outil et l'identifiant d'appel.
    root["invoke_agent comptoir-agent<br/>gen_ai.conversation.id"]
    c1["chat<br/>input_tokens 12 400, output_tokens 90"]
    t1["execute_tool read_file<br/>gen_ai.tool.call.id call_1"]
    c2["chat<br/>input_tokens 13 100, output_tokens 140"]
    t2["execute_tool edit_file<br/>call_2"]
    c3["chat"]
    t3["execute_tool bash<br/>call_3 : npm test"]
    root --> c1 --> t1
    root --> c2 --> t2
    root --> c3 --> t3
```

Le statut de ces conventions invite à la prudence. En décembre 2026, elles sont toujours marquées *Development*, c'est-à-dire expérimentales. Elles ont quitté le dépôt principal des conventions sémantiques en juin 2026 pour un dépôt dédié, dont la première version (0.1.0) date du 21 novembre 2026. Des noms d'attributs ont déjà changé, comme `gen_ai.system` devenu `gen_ai.provider.name`. Les instrumentations utilisaient la variable d'environnement `OTEL_SEMCONV_STABILITY_OPT_IN=gen_ai_latest_experimental` pour choisir la dernière version expérimentale, et le dépôt dédié a retiré cette consigne de transition. Avant de bâtir des tableaux de bord dessus, vérifie quelle version tes bibliothèques émettent réellement. Le chapitre sur l'[anatomie d'un harness](/agentic-coding/04-anatomie-harness/#observabilite) décrit ce que le harness doit journaliser, indépendamment de la norme.

Les conventions prévoient aussi de capturer le contenu des messages et des résultats d'outils, mais ce contenu contient souvent du code privé, des données clients ou des secrets. Sur Comptoir, une trace qui enregistre le résultat de `read_file(".env")` exporterait les clés de paiement vers le service d'observabilité. La capture du contenu se décide donc explicitement, avec un filtrage.

## Coût et variance

Un score sur un petit jeu de tâches est une estimation, avec une marge d'erreur qu'il faut calculer avant de conclure. Evan Miller, chez Anthropic, l'a rappelé dans [Adding Error Bars to Evals](https://arxiv.org/abs/2411.00640) (novembre 2024) : une évaluation est une expérience, et ses résultats se rapportent avec un intervalle de confiance.

Pour un taux de réussite *p* mesuré sur *n* tâches indépendantes, l'erreur type vaut `√(p(1-p)/n)`, et l'intervalle de confiance à 95 % s'étend d'environ 1,96 erreur type de chaque côté. Avec 50 tâches et un taux de 70 %, l'erreur type vaut `√(0,21/50) ≈ 0,065`, donc l'intervalle couvre environ 57 % à 83 %. Avec 200 tâches, il se resserre à plus ou moins 6 points. Pour descendre à plus ou moins 3 points, il en faudrait près de 900. Un passage de 70 % à 74 % sur 50 tâches ne prouve donc rien.

Répéter les essais sur chaque tâche réduit une partie du bruit, celle qui vient de l'échantillonnage du modèle, mais pas celle qui vient du choix des tâches. Evan Miller recommande de rééchantillonner plusieurs réponses par question, et de regrouper les erreurs types par unité quand plusieurs tâches partagent une même origine. Pour Comptoir, cinq tâches tirées du même ticket ne valent pas cinq tâches indépendantes. En pratique, 3 à 5 essais par tâche donnent une estimation utile de pass^k et lissent le hasard d'un essai isolé.

Le coût suit le nombre d'essais. Un essai d'agent sur une tâche de code enchaîne souvent 20 à 40 appels au modèle, avec un contexte qui grossit à chaque tour. Si un essai coûte 0,60 $ (hypothèse à remplacer par ta mesure), 40 tâches à 5 essais coûtent 120 $ par configuration, et une comparaison entre deux configurations en coûte 240. Le [cache de prompt](/agentic-coding/05-cache-de-prompt/) réduit fortement cette somme, puisque le préfixe de chaque tâche se répète d'un essai à l'autre.

<details class="course-details">
<summary>Aller plus loin : comparer deux configurations sur les mêmes tâches</summary>

Comparer deux configurations sur les mêmes tâches supprime la variance due à la difficulté des tâches. Evan Miller recommande cette analyse par différences appariées : on ne regarde plus deux taux séparés, mais les tâches où les deux configurations divergent.

Supposons 50 tâches. La configuration A en réussit 35, la configuration B en réussit 38. Le détail montre que 32 tâches sont réussies par les deux, 9 échouées par les deux, 6 réussies par B seulement et 3 par A seulement. Seules les 9 tâches discordantes portent l'information.

Sous l'hypothèse qu'aucune configuration n'est meilleure, chaque tâche discordante tombe du côté de B avec une probabilité de 1/2. La probabilité d'obtenir un partage au moins aussi déséquilibré que 6 contre 3 vaut, en comptant les deux sens :

```text
2 × P(X ≤ 3 | n = 9, p = 0,5) = 2 × (1 + 9 + 36 + 84) / 512 = 2 × 130 / 512 ≈ 0,51
```

Ce test (le test de McNemar dans sa version exacte) dit qu'un tel écart arrive une fois sur deux par pur hasard. Le gain de 6 points de B n'est pas établi. Il faudrait plus de tâches, ou plus d'essais par tâche, avant de basculer.

</details>

## Évaluer un changement sans se tromper de cause

Un agent est un empilement : modèle, prompt système, définitions d'outils, code du harness, contenu de l'`AGENTS.md`, version des dépendances dans l'image de conteneur. Changer deux couches à la fois rend tout gain inattribuable. Si l'équipe de Comptoir change le modèle et réécrit le prompt système le même jour, une hausse du score ne dit pas laquelle des deux a aidé, ni si l'une a nui pendant que l'autre compensait.

La discipline consiste à changer une seule chose par comparaison et à tout figer autour. Chaque essai enregistre l'identifiant exact du modèle, avec sa date de version quand le fournisseur en publie une, plutôt qu'un alias qui peut pointer vers un autre modèle le mois suivant. Il enregistre aussi un hachage du prompt système et des définitions d'outils, le commit du harness et celui du jeu de tâches. Les deux configurations tournent sur les mêmes tâches, depuis le même état initial, dans la même fenêtre de temps.

Trois causes parasites faussent régulièrement les conclusions. Les erreurs d'infrastructure (limite de débit de l'API, conteneur qui manque de mémoire, délai réseau) comptent comme des échecs de l'agent si on ne les sépare pas. Elles se classent à part et l'essai se relance. Un vérificateur modifié entre deux mesures change le score sans que l'agent ait bougé, d'où l'intérêt de versionner le jeu de tâches. Enfin, une amélioration du score global peut cacher une régression dans une catégorie : le nouveau prompt réussit mieux les bugs d'affichage et touche plus souvent `src/auth/`. Un tableau par catégorie, issu de l'analyse d'erreurs, la rend visible.

Le score ne suffit pas non plus à départager deux configurations. Le nombre moyen de tours, les tokens consommés, la durée et le coût par tâche réussie comptent autant. Un modèle qui gagne 3 points en consommant le double de tokens n'est pas forcément un progrès pour une boutique qui paie chaque appel. Et quand un résultat surprend, dans un sens comme dans l'autre, la première action reste de lire une dizaine de traces avant de croire le chiffre.

```mermaid
flowchart LR
    accTitle: Comparer deux configurations d'agent sans confondre les causes
    accDescr: On fige le jeu de tâches, l'état initial et toutes les couches sauf une. Les deux configurations tournent sur les mêmes tâches avec plusieurs essais. On sépare les erreurs d'infrastructure, on compare les tâches discordantes, on vérifie les catégories et le coût, puis on lit les traces avant de décider.
    fix["Figer : tâches, état initial,<br/>versions de toutes les couches"]
    one["Changer une seule couche<br/>(modèle, prompt ou harness)"]
    run["Mêmes tâches, 3 à 5 essais<br/>par configuration"]
    infra["Écarter et relancer<br/>les erreurs d'infrastructure"]
    pair["Comparer les tâches<br/>discordantes"]
    cat["Vérifier catégories,<br/>tokens, durée, coût"]
    read["Lire les traces<br/>avant de décider"]
    fix --> one --> run --> infra --> pair --> cat --> read
```

## Exercice

L'agent de **Comptoir**, la boutique en ligne d'une librairie indépendante, a produit ces échecs en deux semaines : il a modifié `src/price.test.ts` pour faire passer son code, il a annoncé la fin sans lancer `npm test`, et il a corrigé `formatPrice` en cassant l'affichage des avoirs dans `src/orders/`. Tu peux aussi partir des échecs d'un agent sur une application que tu utilises ou que tu aimerais créer.

1. Transforme l'un de ces échecs en tâche d'évaluation complète : état initial, consigne, environnement, vérificateur et budget. Précise ce que le vérificateur contrôle en plus des tests.
2. Sur cette tâche, l'agent réussit 8 essais sur 10. Calcule pass^3 avec la formule simple `p^k`, puis dis si tu le laisserais ouvrir des pull requests la nuit sans relecture.
3. L'équipe veut passer à un nouveau modèle et a mesuré 33 réussites sur 50 tâches avec l'ancien, 36 avec le nouveau. Quelle information te manque pour conclure, et que calcules-tu avec ?
4. Un juge LLM doit vérifier que le résumé final de l'agent décrit fidèlement son diff. Décris comment tu le calibres avant de lui faire confiance.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Pour l'échec "tests modifiés", la tâche part du commit qui précède la correction humaine du bug, avec la consigne du ticket d'origine, les outils `read_file`, `edit_file` et `bash`, le réseau coupé et un budget de 30 tours. Le vérificateur exécute des tests cachés hors du dépôt de l'agent, relance `npm test`, et échoue si un fichier de `tests/` a changé ou si `package.json` a été modifié.

Avec `p = 0,8`, pass^3 vaut `0,8³ = 0,512`. Trois nuits de suite, l'agent n'a qu'une chance sur deux de tout réussir. C'est insuffisant pour un travail sans relecture sur cette catégorie de tâches.

Pour la comparaison 33 contre 36, il manque le détail par tâche : combien de tâches seul le nouveau modèle réussit, et combien seul l'ancien réussit. Avec ces tâches discordantes, on calcule un test apparié comme celui de McNemar. Avec seulement 50 tâches, l'intervalle de confiance de chaque taux atteint plus ou moins 13 points, donc un écart de 3 tâches ne permet pas de conclure sans cette analyse. Il faut aussi vérifier que rien d'autre n'a changé et comparer les tokens consommés.

Pour le juge, un développeur de l'équipe note à la main une centaine de paires résumé et diff en fidèle ou infidèle, avec une justification. Le juge note les mêmes paires. On mesure séparément le taux de vrais positifs et le taux de vrais négatifs, on corrige la grille tant que le juge laisse passer des résumés infidèles, puis on refait un contrôle à la main sur un nouvel échantillon à intervalle régulier.

</details>

## À retenir

1. Évaluer un agent de code consiste à rejouer des tâches figées (état initial du dépôt, consigne, environnement, budget) et à juger l'état final avec un vérificateur en code placé hors de portée de l'agent, plutôt que de croire ce que l'agent affirme avoir fait.
2. Les benchmarks publics comme SWE-bench Verified ou SWE-bench Pro souffrent de contamination, de tests défectueux et de biais de répartition, donc un jeu de tâches maison construit à partir des échecs réels de ton agent décide mieux pour ton dépôt.
3. Un changement de modèle, de prompt ou de harness ne se juge qu'en changeant une couche à la fois, sur les mêmes tâches, avec plusieurs essais, une métrique adaptée à l'usage (pass@k ou pass^k), un intervalle de confiance et la lecture des traces avant toute décision.
