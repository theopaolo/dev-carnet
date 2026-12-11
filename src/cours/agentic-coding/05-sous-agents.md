---
title: "Sous-agents et systèmes multi-agents"
order: 8.6
niveau: avancé
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Sous-agents et systèmes multi-agents

**Question du chapitre : quand vaut-il la peine de répartir le travail d'un agent entre plusieurs contextes, et que coûte cette répartition en tokens, en cohérence et en fusion des résultats ?**

Un agent seul accumule tout dans une seule fenêtre de contexte : la demande, chaque fichier lu, chaque sortie de commande, chaque tentative ratée. Sur une tâche d'exploration, la fenêtre se remplit de lectures dont seules quelques lignes serviront à la décision. Un **sous-agent** répond à ce problème en confiant une partie du travail à un autre agent, qui dispose de sa propre fenêtre et ne renvoie qu'un rapport. Le procédé est simple à décrire et facile à mal employer : chaque agent supplémentaire multiplie les tokens, et deux agents qui ne partagent pas leur contexte peuvent prendre des décisions incompatibles.

## Le motif orchestrateur et exécutants

Presque tous les systèmes multi-agents utilisés pour le code suivent le même motif. Un **orchestrateur** (l'agent principal, celui avec qui le développeur parle) découpe la tâche, rédige une consigne pour chaque morceau, lance des **exécutants** (les sous-agents), puis intègre leurs rapports et décide de la suite. Les exécutants ne se parlent pas entre eux. Chacun ne connaît que sa consigne et ce qu'il découvre lui-même.

Anthropic décrit ce motif en détail dans ["How we built our multi-agent research system"](https://www.anthropic.com/engineering/multi-agent-research-system) (juin 2025), l'article qui présente la fonction de recherche de Claude. Un agent principal analyse la question, enregistre son plan dans une mémoire externe pour le conserver si son contexte dépasse 200 000 tokens et doit être tronqué, puis lance plusieurs sous-agents de recherche en parallèle. Chaque sous-agent mène ses propres recherches web et renvoie ses trouvailles. L'agent principal décide s'il faut creuser davantage, puis un dernier agent spécialisé place les citations dans le rapport final.

```mermaid
flowchart TD
    accTitle: Topologie orchestrateur et exécutants
    accDescr: Le développeur parle à l'orchestrateur. L'orchestrateur envoie une consigne à trois sous-agents, qui travaillent chacun avec leurs propres outils et ne communiquent pas entre eux. Chaque sous-agent renvoie un rapport à l'orchestrateur, seul à modifier le dépôt.
    dev["Développeur"] <--> orch["Orchestrateur<br/>(agent principal)"]
    orch -->|"consigne"| s1["Sous-agent A<br/>lecture de src/auth/"]
    orch -->|"consigne"| s2["Sous-agent B<br/>lecture des tests"]
    orch -->|"consigne"| s3["Sous-agent C<br/>recherche dans la doc"]
    s1 -->|"rapport"| orch
    s2 -->|"rapport"| orch
    s3 -->|"rapport"| orch
    s1 --- t1[("Outils de lecture")]
    s2 --- t2[("Outils de lecture<br/>et npm test")]
    s3 --- t3[("Recherche web")]
    orch -->|"seul à écrire"| repo[("Dépôt Comptoir")]
```

La topologie a une conséquence qu'on oublie vite : l'orchestrateur est le seul à voir l'ensemble. Il porte la demande du développeur, les décisions déjà prises et les contraintes du projet. Un sous-agent ne connaît de tout cela que ce que l'orchestrateur a pensé à écrire dans sa consigne. Toute la qualité du système dépend de cette transmission.

## Ce que reçoit et renvoie un sous-agent

Un sous-agent démarre avec trois éléments. Un prompt système qui lui est propre, plus court que celui de l'agent principal. Une liste d'outils, souvent restreinte. Et une consigne, rédigée par l'orchestrateur au moment de la délégation. Il ne reçoit pas l'historique de la conversation. La [documentation de Claude Code](https://code.claude.com/docs/en/sub-agents) le dit sans ambiguïté : le sous-agent ne voit ni l'historique, ni les skills déjà invoqués, ni les fichiers que l'agent principal a déjà lus. Il travaille dans sa propre boucle, avec ses propres appels d'outils, puis s'arrête. Son dernier message devient le résultat de l'appel d'outil côté orchestrateur. Tout le reste de son contexte disparaît.

Les harnesses exposent cette délégation comme un outil ordinaire, que le modèle appelle avec la consigne en argument. Les noms ont bougé au fil des versions. En décembre 2026 :

- Claude Code appelle son outil `Agent`. Il s'appelait `Task` jusqu'à la version 2.1.63, et l'ancien nom reste accepté comme alias. Trois sous-agents sont fournis : `Explore` pour chercher dans le code, sans outil d'écriture, `Plan` pour préparer un plan, également sans écriture, et un sous-agent généraliste qui dispose de tous les outils. Un sous-agent peut à son tour en lancer d'autres, jusqu'à trois niveaux sous la conversation principale.
- OpenCode nomme l'outil `subagent`. Il lance une session enfant avec un agent configuré, comme les agents fournis `general` et `explore`. Le parent reçoit un rapport quand l'enfant a terminé, et une permission `subagent` contrôle quels agents il a le droit de lancer.
- Codex active les sous-agents par défaut dans ses versions actuelles, avec trois rôles fournis (`default`, `worker` pour implémenter, `explorer` pour lire le code). Les sous-agents héritent de la politique de sandbox de la session, et la commande `/subagents` permet de passer d'un fil d'agent à l'autre. Codex délègue surtout quand on le lui demande, ou quand un `AGENTS.md` ou un skill l'y invite.

Claude Code propose aussi un **fork**, une variante qui hérite de toute la conversation du parent au lieu de partir d'une consigne. Le fork voit tout ce que le parent a vu, ce qui supprime le problème de transmission, mais il ne protège plus la fenêtre du parent du coût de lecture initial. Il partage aussi le cache de prompt du parent, alors qu'un sous-agent classique, avec son propre prompt système, construit son propre cache (voir [cache de prompt et économie des tokens](/agentic-coding/05-cache-de-prompt/)).

La consigne est donc le seul canal d'entrée, et le rapport le seul canal de sortie. L'article d'Anthropic insiste sur ce point : chaque sous-agent a besoin d'un objectif, d'un format de sortie, d'indications sur les outils et les sources à utiliser, et de limites claires. Avec des consignes vagues, l'équipe a observé des sous-agents qui refaisaient le même travail ou s'éloignaient du sujet.

```mermaid
flowchart LR
    accTitle: Contextes séparés de l'orchestrateur et d'un sous-agent
    accDescr: Le contexte de l'orchestrateur contient son prompt système, ses outils, la conversation avec le développeur, puis l'appel de délégation et le rapport. Le contexte du sous-agent contient un autre prompt système, des outils de lecture, la consigne et environ 8 000 tokens de lectures de fichiers. Seules la consigne et le rapport traversent la frontière entre les deux contextes.
    subgraph P["Contexte de l'orchestrateur"]
        direction TB
        p1["Prompt système et outils<br/>30 000 tokens"]
        p2["Conversation avec le développeur<br/>décisions, contraintes"]
        p3["Appel Agent(consigne)"]
        p4["Rapport reçu<br/>350 tokens"]
        p1 --> p2 --> p3 --> p4
    end
    subgraph S["Contexte du sous-agent"]
        direction TB
        s1["Prompt système du sous-agent<br/>outils de lecture seuls"]
        s2["Consigne"]
        s3["grep, lectures de session.ts,<br/>jwt.ts, middleware<br/>environ 8 000 tokens"]
        s4["Rapport final"]
        s1 --> s2 --> s3 --> s4
    end
    p3 -->|"consigne seule"| s2
    s4 -->|"rapport seul"| p4
```

## Exemple : la connexion qui échoue avec un jeton expiré

Comptoir est la boutique en ligne d'une librairie indépendante, en TypeScript et Node. La connexion repose sur deux fichiers, `src/auth/session.ts` pour la session et `src/auth/jwt.ts` pour les jetons JWT (*JSON Web Token*, un jeton signé qui porte l'identité du client et sa date d'expiration). Un ticket de support signale qu'un client revenu après quelques jours reçoit une erreur 500 au lieu d'être renvoyé vers la page de connexion. Le développeur demande à l'agent principal de trouver la cause et de la corriger.

La recherche de la cause est un bon candidat à la délégation. Elle demande de lire beaucoup de code dont peu servira, et elle ne modifie rien. L'orchestrateur lance donc un sous-agent d'exploration en lecture seule, avec une consigne qui porte tout ce que le sous-agent doit savoir :

```text
Objectif : trouver pourquoi une requête avec un jeton JWT expiré produit une
erreur 500 au lieu d'une redirection vers /connexion dans Comptoir.

Périmètre : src/auth/ et src/router.ts. Ne modifie aucun fichier.

Ce que l'on sait déjà : le problème n'apparaît qu'avec un jeton expiré. Un jeton
invalide (signature fausse) redirige correctement.

Format du rapport, 20 lignes au plus :
- la chaîne d'appels de la requête au rejet, avec fichier:ligne pour chaque étape
- la cause probable, en une phrase
- les tests existants qui couvrent l'expiration, ou leur absence
```

Le sous-agent lance un `grep` sur `verify`, lit `jwt.ts`, `session.ts` et le middleware déclaré dans `router.ts`, et parcourt les tests de `src/auth/`. Il lit environ 8 000 tokens. Son rapport en fait 350 :

```text
Chaîne : router.ts:31 requireSession → session.ts:58 loadSession
→ jwt.ts:42 verifyToken (jsonwebtoken.verify).
Cause probable : session.ts:64 ne traite l'erreur que si
err.name === "JsonWebTokenError". Un jeton expiré lève une erreur nommée
"TokenExpiredError", qui n'est pas interceptée et remonte jusqu'au
gestionnaire global (erreur 500).
Tests : auth.test.ts couvre la signature invalide, aucun test ne couvre
l'expiration.
```

L'orchestrateur garde dans sa fenêtre la consigne et le rapport, soit environ 600 tokens, au lieu des 8 000 tokens de lectures. Il vérifie la ligne 64 citée par le rapport (une lecture ciblée de quelques lignes), corrige la condition dans `session.ts`, ajoute un test d'expiration et lance `npm test`. Ces écritures restent dans le contexte principal, celui qui connaît la demande et les conventions du projet. La délégation n'a servi qu'à chercher.

## Ce que coûte un système multi-agents

L'article d'Anthropic donne les chiffres les plus souvent cités sur le coût de ces systèmes. Un agent consomme en moyenne environ quatre fois plus de tokens qu'une conversation de chat, et un système multi-agents environ quinze fois plus. En contrepartie, le système de recherche multi-agents dépassait de 90,2 % un agent unique sur l'évaluation interne de recherche de l'équipe.

L'article explique aussi d'où vient ce gain. Sur BrowseComp, un banc d'essai qui mesure la capacité à retrouver des informations difficiles à localiser sur le web, trois facteurs expliquent 95 % de la variance des performances : la quantité de tokens consommés, le nombre d'appels d'outils et le choix du modèle. La quantité de tokens explique à elle seule 80 % de cette variance. La lecture honnête de ce résultat est qu'un système multi-agents fonctionne d'abord comme un moyen de dépenser plus de tokens utilement. Plusieurs fenêtres en parallèle permettent de lire plus que ce que tient une seule fenêtre, sans que le bruit de chaque lecture ne pollue le raisonnement des autres. Le découpage en agents apporte surtout de la capacité de lecture.

Ce constat fixe la règle économique : la valeur de la tâche doit justifier le multiplicateur. Anthropic donne des repères de dimensionnement à ses propres agents. Une recherche factuelle simple mobilise un agent et 3 à 10 appels d'outils. Une comparaison directe en mobilise deux à quatre, avec 10 à 15 appels chacun. Seule une recherche complexe justifie plus de dix sous-agents. L'article signale aussi une limite d'exécution : l'agent principal attend que tous les sous-agents d'une vague aient terminé avant de continuer, et le plus lent bloque l'ensemble.

<details class="course-details">
<summary>Aller plus loin : le coût d'une délégation sur Comptoir, en ordre de grandeur</summary>

Dans l'exemple du jeton expiré, le sous-agent part d'un prompt système et d'outils plus légers que l'agent principal, mettons 8 000 tokens. Il fait 6 lectures d'environ 1 300 tokens, soit 8 000 tokens de fichiers, donc 7 appels au modèle. Son entrée cumulée vaut `7 × 8 000 + 1 300 × (0 + 1 + 2 + … + 6) = 56 000 + 27 300 = 83 300` tokens, dont l'essentiel peut être lu en cache après le premier appel.

Sans délégation, les mêmes 8 000 tokens de lectures entreraient dans le contexte principal, qui pèse déjà 30 000 tokens de préfixe et, mettons, 20 000 tokens de conversation. Ils y resteraient jusqu'à la prochaine compaction, et chaque appel suivant les renverrait. Sur les dix appels qui restent à la session pour corriger, tester et conclure, cela fait `10 × 8 000 = 80 000` tokens d'entrée supplémentaires, eux aussi lus en cache pour l'essentiel.

En tokens, les deux options se valent donc à peu près sur cet exemple. La délégation gagne ailleurs : pendant toute la correction, le modèle principal raisonne sur 600 tokens de consigne et de rapport au lieu de 8 000 tokens de fichiers dont il n'utilise qu'une ligne. Elle devient nettement plus chère quand la tâche est petite (un fichier à lire, un `grep` qui renvoie trois lignes), car le sous-agent paie son propre prompt système, son propre cache et ses propres tours de boucle pour un résultat que l'agent principal aurait obtenu en un appel. Le calcul s'inverse aussi quand l'orchestrateur relit tous les fichiers cités par le rapport pour le vérifier : il paie alors deux fois la lecture.

</details>

## Le contre-argument de Cognition

La veille de la publication d'Anthropic, Walden Yan, de Cognition (l'entreprise qui développe l'agent Devin), publiait ["Don't Build Multi-Agents"](https://cognition.com/blog/dont-build-multi-agents) (juin 2025). L'article défend deux principes. Le premier : partager le contexte, et partager les traces complètes des agents, pas seulement des messages isolés. Le second : chaque action porte des décisions implicites, et des décisions contradictoires produisent de mauvais résultats.

L'exemple de l'article est volontairement simple. Une tâche consiste à cloner le jeu Flappy Bird. L'orchestrateur la découpe en deux : un sous-agent construit le décor avec les tuyaux verts, un autre l'oiseau qui monte et descend. Le premier livre un décor dans le style de Super Mario Bros., le second un oiseau qui ne ressemble pas à celui du jeu et ne se déplace pas comme lui. Chaque sous-agent a interprété sa consigne de façon raisonnable, mais les deux interprétations ne s'accordent pas, et l'agent final doit assembler deux pièces incompatibles. Transmettre la tâche d'origine ne suffit pas, car dans un vrai système la compréhension de la tâche s'est construite au fil de plusieurs échanges et appels d'outils que la consigne ne restitue pas.

Cognition en concluait que l'architecture la plus fiable reste un agent unique et linéaire, au contexte continu. Pour les tâches trop longues pour une fenêtre, l'article proposait un modèle dédié qui compresse l'historique en décisions et événements clés, en reconnaissant que ce modèle est difficile à mettre au point. Il notait aussi qu'en juin 2025, les sous-agents de Claude Code ne travaillaient jamais en parallèle de l'agent principal et servaient surtout à répondre à une question précise plutôt qu'à écrire du code.

Mis côte à côte, les deux articles s'opposent moins qu'il n'y paraît. Anthropic écrit lui-même que les domaines où tous les agents doivent partager le même contexte, ou qui comportent beaucoup de dépendances entre agents, se prêtent mal au multi-agents, et que la plupart des tâches de code offrent moins de sous-tâches parallélisables que la recherche. Le système d'Anthropic parallélise de la lecture et de la recherche, où deux sous-agents qui interprètent différemment leur consigne produisent deux rapports différents, pas un programme incohérent. L'exemple de Cognition parallélise de l'écriture.

Cognition a d'ailleurs précisé sa position dix mois plus tard dans ["Multi-Agents: What's Actually Working"](https://cognition.com/blog/multi-agents-working) (avril 2026). Selon Walden Yan, les systèmes multi-agents fonctionnent en pratique quand les écritures restent sur un seul fil et que les agents supplémentaires apportent de l'intelligence plutôt que des actions. Un agent de relecture qui examine une modification fonctionne même mieux quand il ne partage pas le contexte de l'agent qui l'a écrite : il juge le diff sans hériter de ses présupposés. Les essaims d'agents qui écrivent en parallèle restent, selon lui, peu adoptés. C'est la position que ce cours retient : plusieurs lecteurs, un seul rédacteur.

## Quand paralléliser et quand ne pas le faire

La question à poser avant de lancer plusieurs agents porte sur l'état partagé. Deux agents qui lisent le même dépôt ne se gênent pas. Deux agents qui modifient le même fichier se gênent toujours, et deux agents qui modifient des fichiers différents mais liés se gênent souvent sans que personne ne le voie.

La lecture et la recherche se parallélisent bien. Explorer trois modules indépendants, comparer trois bibliothèques, chercher les appels d'une fonction dans un grand dépôt, relire une modification sous trois angles (sécurité, performance, tests) : chaque sous-agent produit un rapport, et l'orchestrateur compare des textes, ce qui reste peu coûteux. Le pire résultat est un rapport inutile.

L'écriture se parallélise mal dès que les sous-tâches partagent des décisions. Sur Comptoir, faire écrire par un agent la logique des retours dans `src/orders/` pendant qu'un autre écrit la page de FAQ correspondante dans `docs/` semble indépendant. Pourtant, le délai de rétractation, le format des montants (les centimes entiers de `formatPrice`) et le nom des statuts de commande sont des décisions que les deux agents prendront chacun de leur côté. Le premier choisira peut-être 14 jours, le second recopiera 30 jours d'une ancienne version des conditions générales de vente.

Entre les deux, l'écriture parallèle reste raisonnable quand les tâches ne partagent vraiment aucune décision : corriger trois bugs sans rapport dans trois modules, mettre à jour des dépendances dans des paquets séparés d'un monorepo, traduire des fichiers indépendants. Même dans ce cas, chaque agent a besoin de son propre espace de travail.

| Tâche | Paralléliser ? | Raison |
| --- | --- | --- |
| Explorer plusieurs modules, chercher une cause | Oui | Lecture seule, rapports comparables |
| Relire une modification sous plusieurs angles | Oui | Lecture seule, contextes indépendants voulus |
| Corriger des bugs sans lien dans des modules séparés | Oui, avec un espace de travail par agent | Aucune décision partagée |
| Fonctionnalité qui touche code et documentation | Non, ou un rédacteur et des lecteurs | Décisions implicites partagées |
| Plusieurs agents sur les mêmes fichiers | Non | Conflits textuels et sémantiques assurés |

## Agents en parallèle sur des worktrees Git

Deux agents qui écrivent dans le même dossier de travail se marchent dessus : l'un modifie un fichier pendant que l'autre le lit, l'un lance `npm test` sur un état que l'autre est en train de changer. Un **worktree** Git résout la partie fichiers du problème. C'est un second dossier de travail rattaché au même dépôt, sur sa propre branche, qui partage l'historique et les objets Git sans copier tout le dépôt.

```bash
# Depuis le dépôt Comptoir : un dossier et une branche par agent
git worktree add ../comptoir-jwt -b fix/jeton-expire
git worktree add ../comptoir-retours -b feat/retours

# Chaque agent travaille dans son dossier, sur sa branche
git worktree list

# Après la fusion, on supprime le dossier
git worktree remove ../comptoir-jwt
```

Les harnesses intègrent ce mécanisme. Dans Claude Code, `claude --worktree <nom>` ouvre une session isolée dans un nouveau worktree, et un sous-agent déclaré avec `isolation: worktree` travaille dans un worktree temporaire, créé à partir de la branche par défaut et non du `HEAD` de la session parente. OpenCode fournit des outils `worktree_create`, `worktree_list` et `worktree_remove`.

Un worktree isole les fichiers suivis par Git, rien de plus. Les fichiers ignorés n'y sont pas : ni `node_modules`, qu'il faut réinstaller dans chaque dossier, ni le `.env` qui contient la configuration locale. Les ressources de la machine restent partagées. Deux agents qui lancent le serveur de développement de Comptoir sur le port 3000 entrent en conflit, et deux suites de tests qui écrivent dans la même base de données locale se perturbent mutuellement. Pour une isolation complète, il faut des conteneurs ou des machines séparées, sujet de la page [isoler un agent](/agentic-coding/10-isoler-un-agent/).

## Agents en arrière-plan et dans le cloud

Un agent n'a pas besoin d'occuper le terminal pendant qu'il travaille. Deux formes existent en décembre 2026.

Les agents en arrière-plan tournent sur la machine du développeur pendant qu'il continue à travailler. Dans Claude Code, un sous-agent lancé depuis la conversation principale démarre en arrière-plan par défaut, et son résultat arrive plus tard sous forme de notification. Dans Codex, la commande `/subagents` permet de suivre les fils d'agents en cours.

Les agents dans le cloud tournent sur une machine du fournisseur, qui clone le dépôt, travaille sur une branche et rend une proposition de modification. Claude Code lance une session distante avec `claude --cloud "<tâche>"`. La machine clone le dépôt GitHub à la branche courante (il faut donc avoir poussé ses commits), chaque commande crée une session indépendante, et `claude --teleport` rapatrie une session dans le terminal local. Ces sessions comptent dans les limites d'usage de l'abonnement, sans facturation séparée de la machine. Codex Cloud donne à chaque tâche son propre espace de travail, qui continue pendant que l'ordinateur du développeur est en veille, et puise dans la même allocation que les tâches locales. L'agent cloud de GitHub Copilot reçoit des tâches depuis les tickets, les pull requests ou l'onglet Agents d'un dépôt, s'exécute dans un bac à sable cloud ou sur GitHub Actions (59 minutes au plus par session sur Actions) et ouvre une pull request par tâche.

Ces trois offres déplacent le goulot d'étranglement. Lancer cinq tâches en parallèle prend une minute. Relire cinq pull requests en prend beaucoup plus, et chaque modification acceptée sans lecture attentive engage le développeur autant que s'il l'avait écrite. Le nombre d'agents utiles dépend donc moins de la puissance de calcul que de la capacité de relecture.

## Fusionner les résultats et gérer les conflits

Le travail parallèle se termine par une fusion, et la fusion n'est pas la même pour des rapports et pour du code.

Pour des rapports, l'orchestrateur compare des textes. Le risque principal est la contradiction : un sous-agent affirme que l'expiration des jetons est gérée dans `jwt.ts`, un autre qu'elle l'est dans le middleware. L'orchestrateur ne doit pas trancher en faveur du rapport le plus convaincant. Il lit les lignes citées. C'est pour cela qu'un bon format de rapport exige des références `fichier:ligne` : elles rendent chaque affirmation vérifiable en une lecture courte. L'article d'Anthropic décrit un second risque, la perte par relais : chaque passage par un rapport résumé perd de l'information. Pour les résultats volumineux, l'équipe fait écrire les sous-agents dans des fichiers ou un stockage externe, et ne transmet à l'orchestrateur qu'une référence.

Pour du code, chaque agent a travaillé sur sa branche, et la fusion passe par Git. Les **conflits textuels**, deux agents qui modifient les mêmes lignes, sont visibles : Git s'arrête et demande une résolution. Les **conflits sémantiques** sont plus dangereux, car Git ne les voit pas. Sur Comptoir, un agent renomme le paramètre `cents` de `formatPrice` en `amount` dans `src/price.ts`, pendant qu'un autre ajoute dans `src/orders/` un appel qui utilise l'ancienne signature. Les deux branches touchent des fichiers différents, la fusion réussit sans un seul conflit, et le projet ne compile plus.

La procédure qui limite ces risques est sans surprise. On fusionne une branche à la fois. On relance `npm test` et la vérification de types après chaque fusion, pas seulement à la fin. On rebase les branches restantes sur le résultat avant de les fusionner à leur tour. Et on confie la relecture de l'ensemble à un agent qui n'a écrit aucune des branches, conformément à ce que Cognition observe sur les relecteurs sans contexte partagé.

```mermaid
flowchart LR
    accTitle: Fusion séquentielle des branches de plusieurs agents
    accDescr: Trois branches d'agents partent de main. La première est fusionnée, puis les tests sont lancés. La deuxième est rebasée sur le nouveau main, fusionnée, puis testée. La troisième suit le même chemin. Un échec de test renvoie la branche fautive à son agent avant toute nouvelle fusion.
    main0["main"] --> b1["Branche agent 1"] --> m1["Fusion 1"] --> t1{"npm test<br/>et types"}
    t1 -->|"vert"| r2["Rebase de la branche agent 2"] --> m2["Fusion 2"] --> t2{"npm test<br/>et types"}
    t2 -->|"vert"| r3["Rebase de la branche agent 3"] --> m3["Fusion 3"] --> t3{"npm test<br/>et types"}
    t3 -->|"vert"| rel["Relecture par un agent<br/>sans contexte partagé"]
    t1 -->|"rouge"| fix["Retour à l'agent concerné"]
    t2 -->|"rouge"| fix
    t3 -->|"rouge"| fix
```

## Exercice

Sur Comptoir, la boutique en ligne d'une librairie indépendante, trois demandes arrivent le même matin :

- Corriger l'erreur 500 sur la connexion avec un jeton expiré (`src/auth/`).
- Ajouter la demande de retour d'une commande dans `src/orders/`, avec la page de FAQ correspondante dans `docs/`.
- Corriger `formatPrice` dans `src/price.ts`, qui affiche `-2,-50 €` pour un avoir de 1,50 €.

Pour chaque demande, décide ce qui peut être délégué à un sous-agent en lecture seule, ce qui reste à un rédacteur unique, et ce qui peut tourner en parallèle sur un worktree séparé. Rédige ensuite la consigne complète d'un des sous-agents (objectif, périmètre, ce que l'on sait déjà, format du rapport). Identifie enfin un conflit sémantique possible entre deux de ces chantiers et la vérification qui le détecterait. Tu peux aussi faire l'exercice sur une application que tu utilises ou que tu aimerais créer, avec trois demandes de ton choix.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

L'erreur de connexion se prête à une exploration déléguée en lecture seule dans `src/auth/` et `src/router.ts`, suivie d'une correction par l'agent principal dans un worktree `fix/jeton-expire`. La demande de retour touche le code et la documentation, qui partagent des décisions (délai de rétractation, statuts de commande, format des montants). Un sous-agent peut lire `src/orders/` et les conditions générales de vente dans `docs/` et rendre un rapport, mais un seul agent écrit le code puis la FAQ, dans un worktree `feat/retours`. La correction de `formatPrice` est petite : un seul agent, sans délégation, car un sous-agent coûterait plus cher que la lecture d'un fichier. Les trois chantiers peuvent tourner en parallèle sur trois worktrees, car leurs fichiers sont distincts.

Consigne du sous-agent de la demande de retour :

```text
Objectif : préparer l'ajout d'une demande de retour dans Comptoir.
Périmètre : src/orders/ et docs/conditions-generales.md. Ne modifie rien.
Ce que l'on sait : les montants sont en centimes entiers, formatés par
formatPrice dans src/price.ts.
Rapport, 25 lignes au plus : statuts de commande existants (fichier:ligne),
délai de rétractation inscrit dans les conditions générales, fonctions de
remboursement existantes, tests de src/orders/ à compléter.
```

Le conflit sémantique le plus probable oppose la correction de `formatPrice` et la demande de retour. Si la correction change la signature ou le comportement de `formatPrice` (par exemple pour accepter des euros au lieu de centimes), le code des retours, écrit contre l'ancienne version, fusionnera sans conflit Git mais affichera des montants faux. La vérification consiste à fusionner les branches une à une, à rebaser la branche des retours sur `main` après la fusion de la correction, puis à relancer `npm test` et la vérification de types, avec un test qui affiche le montant d'un remboursement.

</details>

## À retenir

1. Un sous-agent travaille dans sa propre fenêtre de contexte à partir d'une consigne écrite par l'orchestrateur et ne renvoie qu'un rapport, ce qui garde le contexte principal propre à condition que la consigne contienne l'objectif, le périmètre, ce que l'on sait déjà et le format du rapport.
2. Selon Anthropic, un système multi-agents consomme environ quinze fois plus de tokens qu'un chat, et la quantité de tokens explique 80 % de la variance de performance sur BrowseComp, donc la délégation ne se justifie que lorsque la valeur de la tâche paie ce multiplicateur.
3. Les sous-agents se parallélisent sans risque pour lire et chercher, alors que l'écriture reste confiée à un seul agent ou à des worktrees Git séparés fusionnés une branche à la fois, avec les tests relancés après chaque fusion pour détecter les conflits sémantiques que Git ne voit pas.
