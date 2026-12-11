// Carte des architectures (src/pages/architecture-logicielle/carte.astro).
// Une ligne par échelle du logiciel, une fiche par architecture.
// accords : avec quoi l'architecture se combine, les liens [texte](#id) visent d'autres fiches.
// Chaque fiche suit la grille de Shaw et Garlan : les pièces, leurs échanges, ce qui est interdit.
export const lignes = [
  {
    id: 1,
    nom: "Interface",
    question: "Comment organiser un écran et ses données.",
  },
  {
    id: 2,
    nom: "Intérieur de l'application",
    question: "Comment découper le code d'un seul programme.",
  },
  {
    id: 3,
    nom: "Données et état",
    question: "Comment modéliser, stocker et faire évoluer l'état.",
  },
  {
    id: 4,
    nom: "Système entier",
    question: "Comment répartir le logiciel entre programmes et machines.",
  },
];

export const architectures = [
  {
    id: "mvc",
    ligne: 1,
    nom: "MVC",
    origine: "Trygve Reenskaug, Xerox PARC, 1979 (Smalltalk)",
    idee: "Le modèle contient les données et les règles. La vue les affiche. Le contrôleur reçoit les actions de l'utilisateur et les transmet au modèle.",
    pieces: "Un modèle, une ou plusieurs vues, un contrôleur par vue.",
    echanges:
      "Dans la version d'origine, le modèle prévient les vues quand il change (pattern Observer), et les vues se redessinent elles-mêmes.",
    interdit: "Le modèle ne connaît ni les vues ni les contrôleurs.",
    utile: "Quand plusieurs vues montrent les mêmes données en même temps.",
    piege:
      "Le MVC des frameworks web (Rails, Laravel, Symfony) est une adaptation pour des requêtes HTTP, sans notification du modèle vers la vue. Les deux sens du mot cohabitent et créent des malentendus.",
    exercice:
      "Une liste de tâches en JavaScript sans framework. Le modèle émet un événement à chaque changement, et deux vues l'écoutent : la liste et un compteur.",
    accords:
      "Va bien avec l'[hexagonale](#hexagonale) et [REST](#rest) : MVC organise l'écran, l'hexagonale protège le métier et REST expose l'application. Frotte avec [l'oignon et la Clean Architecture](#oignon) dans les frameworks web comme Rails ou Laravel. Ils utilisent le pattern Active Record, où l'objet métier sait se sauvegarder lui-même en base, alors que la Clean Architecture interdit au métier de connaître la base. On finit par lutter contre son framework à chaque fichier.",
    lecture: "Trygve Reenskaug, notes originales sur MVC (1979), disponibles sur son site.",
  },
  {
    id: "mvp",
    ligne: 1,
    nom: "MVP",
    origine: "Mike Potel, Taligent (IBM), 1996",
    idee: "La vue devient passive. Le présentateur récupère les données du modèle, les prépare et dit à la vue quoi afficher.",
    pieces: "Un modèle, une vue réduite à une interface, un présentateur.",
    echanges:
      "La vue transmet chaque action au présentateur. Le présentateur appelle le modèle puis met à jour la vue par des méthodes simples comme afficherErreur().",
    interdit: "La vue ne lit jamais le modèle directement.",
    utile:
      "Quand on veut tester la logique d'un écran sans afficher d'écran, en remplaçant la vue par un faux objet.",
    piege: "Le présentateur grossit vite et finit par tout faire.",
    exercice:
      "Reprends ta liste de tâches. Écris une fausse vue qui enregistre les appels reçus, et teste le présentateur avec elle.",
    accords:
      "Va bien avec l'[hexagonale](#hexagonale) : le présentateur appelle les ports d'entrée du domaine, et il se teste sans écran comme le domaine se teste sans base. Moins bien avec [MVVM](#mvvm) sur un même écran, parce que les deux répondent différemment à la même question : soit la vue se met à jour seule par liaison, soit le présentateur lui dit quoi afficher.",
    lecture: 'Mike Potel, "MVP: Model-View-Presenter, The Taligent Programming Model" (1996).',
  },
  {
    id: "mvvm",
    ligne: 1,
    nom: "MVVM",
    origine: "John Gossman, Microsoft, 2005",
    idee: "La vue-modèle expose l'état de l'écran sous forme de propriétés. La vue s'y attache par liaison de données (data binding) et se met à jour toute seule.",
    pieces: "Un modèle, une vue déclarative, une vue-modèle, un mécanisme de liaison.",
    echanges:
      "La liaison marche dans les deux sens : changer la propriété change l'écran, et taper dans un champ change la propriété.",
    interdit: "La vue-modèle ne connaît pas la vue concrète.",
    utile:
      "Pour des formulaires riches avec beaucoup d'états dérivés. Vue.js et Knockout reposent sur cette idée.",
    piege:
      "Avec la liaison dans les deux sens, il devient difficile de savoir qui a changé quoi, et dans quel ordre.",
    exercice:
      "Écris un petit mécanisme de liaison avec un Proxy JavaScript : quand une propriété change, les éléments marqués data-bind se mettent à jour.",
    accords:
      "Va bien avec [CQRS](#cqrs) : le côté lecture fournit des données déjà organisées pour l'écran, que la vue-modèle expose sans les retravailler. Frotte avec le [flux à sens unique](#flux), parce que la liaison dans les deux sens et le flux à sens unique sont deux idées contraires de la circulation des données. Dans un même écran, on ne sait plus qui détient la vérité sur l'état.",
    lecture: 'John Gossman, "Introduction to Model/View/ViewModel pattern" (blog, 2005).',
  },
  {
    id: "flux",
    ligne: 1,
    nom: "Flux à sens unique",
    origine: "Evan Czaplicki (Elm, 2012) et Facebook (Flux, 2014)",
    idee: "L'état de toute l'application est une seule valeur, et la vue est une fonction de cet état. Chaque action produit un message, et une fonction update calcule le nouvel état.",
    pieces: "Un état, une fonction view, une fonction update, des messages.",
    echanges:
      "Toujours dans le même sens : l'état produit la vue, la vue émet un message, update calcule un nouvel état.",
    interdit: "Personne ne modifie l'état directement. Tout passe par update.",
    utile: "Quand on veut pouvoir rejouer, annuler ou déboguer chaque changement d'état.",
    piege:
      "Il y a beaucoup de cérémonie pour un petit écran. Redux a souvent été adopté là où un simple état local suffisait.",
    exercice:
      'Écris une boucle view et update en une trentaine de lignes de JavaScript, puis ajoute un bouton "annuler" qui garde l\'historique des états.',
    accords:
      "Va bien avec l'[hexagonale](#hexagonale) et [REST](#rest) : le flux organise l'écran, l'hexagonale protège le métier et REST expose l'application. Va bien aussi avec l'[event sourcing](#event-sourcing), qui applique la même idée aux données stockées : une liste de messages et une fonction qui calcule l'état. Frotte avec [MVVM](#mvvm), parce que la liaison dans les deux sens laisse la vue modifier l'état sans passer par update.",
    lecture: "The Elm Architecture, guide officiel sur guide.elm-lang.org.",
  },
  {
    id: "couches",
    ligne: 2,
    nom: "Couches",
    origine:
      "Edsger Dijkstra, système THE (1968), puis Martin Fowler pour les applications de gestion (2002)",
    idee: "On empile des couches par rôle technique : présentation (contrôleur), logique métier (service), accès aux données (repository). Chaque couche s'appuie sur celle du dessous.",
    pieces: "Des contrôleurs, des services, des repositories, une base de données.",
    echanges: "Par appels de fonction, du haut vers le bas.",
    interdit:
      "Une couche n'appelle jamais celle du dessus. Dans la version stricte, elle ne saute pas non plus de couche.",
    utile:
      "Pour la plupart des applications de gestion de taille moyenne, parce que c'est simple à expliquer et à faire respecter.",
    piege:
      "Le métier dépend de la base de données. Et beaucoup de services ne font que relayer l'appel au repository, ce que John Ousterhout appelle des modules superficiels.",
    exercice:
      "Une petite API de bibliothèque avec Node.js sans framework, rangée en trois dossiers : controllers, services, repositories.",
    accords:
      "Va bien avec le [monolithe](#monolithe) : des couches dans un seul programme suffisent à beaucoup d'applications de gestion. Frotte avec les [tranches verticales](#tranches), parce qu'on ne peut pas ranger le premier niveau de dossiers à la fois par rôle technique et par fonctionnalité. On peut en revanche avoir de petites couches à l'intérieur de chaque tranche.",
    lecture:
      "Martin Fowler, Patterns of Enterprise Application Architecture (2002), chapitres Service Layer et Repository.",
  },
  {
    id: "hexagonale",
    ligne: 2,
    nom: "Hexagonale",
    origine: 'Alistair Cockburn, 2005. Aussi appelée "ports et adaptateurs"',
    idee: "Le cœur métier est au centre et ne dépend de rien. Il déclare ce dont il a besoin par des interfaces (les ports), et le monde extérieur s'y branche par des adaptateurs.",
    pieces:
      "Un domaine, des ports d'entrée (ce que l'application sait faire), des ports de sortie (ce dont elle a besoin), des adaptateurs.",
    echanges:
      "Les adaptateurs appellent les ports d'entrée. Le domaine appelle les ports de sortie sans savoir quel adaptateur se cache derrière.",
    interdit:
      "Le domaine n'importe aucun framework, aucune bibliothèque de base de données, aucun module HTTP.",
    utile:
      "Quand la logique métier est riche et qu'on veut la tester sans base ni serveur, ou pouvoir changer d'infrastructure.",
    piege:
      "Sur une application qui fait surtout passer des formulaires vers une base, on écrit trois fichiers par opération sans rien y gagner.",
    exercice:
      "Reprends l'API de bibliothèque. Écris un adaptateur de stockage en mémoire et un autre en fichier JSON. Le domaine ne doit pas changer d'une ligne.",
    accords:
      "Va bien avec les [tranches verticales](#tranches), parce qu'elles règlent deux choses différentes : les tranches choisissent le découpage des dossiers, l'hexagonale choisit le sens des dépendances, et chaque tranche peut avoir ses propres ports. Va bien aussi avec [REST](#rest), qui n'est pour elle qu'un adaptateur d'entrée : on pourrait le remplacer par une interface en ligne de commande sans toucher au domaine. Frotte avec le [MVC](#mvc) des frameworks web qui utilisent Active Record, où l'objet métier sait se sauvegarder en base. Le domaine dépend alors de la base, ce que l'hexagonale interdit.",
    lecture: 'Alistair Cockburn, "Hexagonal Architecture" (2005), sur alistair.cockburn.us.',
  },
  {
    id: "oignon",
    ligne: 2,
    nom: "Oignon et Clean",
    origine: "Jeffrey Palermo (Onion, 2008), Robert C. Martin (Clean Architecture, 2012)",
    idee: "Le même principe que l'hexagonale, présenté en cercles : le domaine au centre, les cas d'utilisation autour, puis l'infrastructure à l'extérieur.",
    pieces:
      "Des entités, des cas d'utilisation, des adaptateurs d'interface, des frameworks et pilotes.",
    echanges:
      "Par inversion de dépendance : les cercles extérieurs implémentent les interfaces définies par les cercles intérieurs.",
    interdit: "Les dépendances pointent toujours vers le centre.",
    utile: "Comme langage commun dans une équipe qui veut protéger son métier.",
    piege:
      "Elle est souvent appliquée comme une recette, avec beaucoup de dossiers obligatoires. Le livre de Robert Martin est plus dogmatique que l'article de Cockburn.",
    exercice:
      "Génère le graphe des dépendances de ton projet hexagonal (avec l'outil madge pour Node.js, par exemple) et vérifie qu'aucune flèche ne sort du centre.",
    accords:
      "Va bien avec les [tranches verticales](#tranches) : les cercles fixent le sens des dépendances et les tranches fixent le rangement des dossiers. Frotte avec le [MVC](#mvc) des frameworks web comme Rails ou Laravel. Ils utilisent le pattern Active Record, où l'objet métier sait se sauvegarder lui-même en base, alors que la Clean Architecture interdit au métier de connaître la base.",
    lecture: 'Jeffrey Palermo, "The Onion Architecture" (blog, 2008).',
  },
  {
    id: "tranches",
    ligne: 2,
    nom: "Tranches verticales",
    origine: "Jimmy Bogard, vers 2018",
    idee: "On regroupe le code par fonctionnalité. Chaque tranche contient tout ce qu'il faut pour une action : la route, la logique et l'accès aux données.",
    pieces: "Un dossier par fonctionnalité, par exemple emprunter-livre ou rendre-livre.",
    echanges:
      "Les tranches partagent le moins possible. Ce qui est commun reste petit et explicite.",
    interdit: "Une tranche ne va pas lire l'intérieur d'une autre tranche.",
    utile:
      "Quand on ajoute souvent des fonctionnalités et qu'on veut ne toucher qu'un dossier à chaque fois.",
    piege:
      "Il y a du code dupliqué entre tranches. Il faut accepter cette duplication tant qu'elle reste petite.",
    exercice:
      'Réorganise l\'API de bibliothèque par fonctionnalité, puis ajoute "prolonger un emprunt". Compte les fichiers touchés dans cette version et dans la version en couches.',
    accords:
      "Va bien avec l'[hexagonale](#hexagonale) : les tranches choisissent le découpage des dossiers, l'hexagonale choisit le sens des dépendances, et chaque tranche peut avoir ses propres ports et adaptateurs. Frotte avec les [couches](#couches) comme découpage principal, parce que le premier niveau de dossiers ne peut pas suivre à la fois le rôle technique et la fonctionnalité. De petites couches à l'intérieur de chaque tranche restent possibles.",
    lecture: 'Jimmy Bogard, "Vertical Slice Architecture" (article et conférence, 2018).',
  },
  {
    id: "pipes",
    ligne: 2,
    nom: "Pipes and filters",
    origine: "Doug McIlroy, pipes Unix, 1973",
    idee: "Les données traversent une chaîne de filtres. Chaque filtre reçoit un flux, le transforme et le transmet au suivant.",
    pieces: "Des filtres indépendants et des tuyaux qui les relient.",
    echanges: "Seulement par les données qui passent dans les tuyaux.",
    interdit: "Un filtre ne connaît pas ses voisins et ne partage pas d'état avec eux.",
    utile: "Compilateurs, traitement d'images ou de son, chaînes de transformation de données.",
    piege:
      "Ce style convient mal aux programmes interactifs où l'utilisateur doit revenir en arrière.",
    exercice:
      "Écris trois petits scripts qui lisent l'entrée standard et écrivent sur la sortie standard (nettoyer, compter, trier), puis enchaîne-les avec le caractère |.",
    accords:
      "Va bien avec le [serverless](#serverless) : un filtre ne garde pas d'état, il peut donc devenir une fonction déclenchée par l'arrivée du résultat du filtre d'avant. Moins bien avec le [tableau noir](#tableau-noir), qui repose sur un état partagé entre modules, ce que les filtres s'interdisent.",
    lecture: "Mary Shaw et David Garlan, Software Architecture (1996), chapitre 2.",
  },
  {
    id: "plugins",
    ligne: 2,
    nom: "Micro-noyau et plugins",
    origine:
      "Systèmes d'exploitation comme Mach (1985), puis des logiciels comme Eclipse et VS Code",
    idee: "Un cœur minimal fournit les services de base. Toutes les fonctionnalités en plus sont des extensions qui se branchent dessus.",
    pieces: "Un noyau, un registre d'extensions, une interface que chaque extension respecte.",
    echanges:
      "Le noyau appelle les extensions à des points prévus (des hooks). Les extensions n'utilisent que l'interface publique du noyau.",
    interdit: "Une extension ne touche pas à l'intérieur du noyau.",
    utile: "Éditeurs, logiciels de création, outils que d'autres personnes vont étendre.",
    piege:
      "Trouver la bonne interface d'extension est difficile, et la changer casse toutes les extensions existantes.",
    exercice:
      "Un petit éditeur de texte dans le navigateur où chaque commande (mettre en majuscules, compter les mots) est un plugin chargé depuis une liste.",
    accords:
      "Va bien avec l'architecture [pilotée par les événements](#evenements), appliquée à l'intérieur d'un seul programme : le noyau publie un événement à chaque point d'extension et les plugins s'y abonnent. Les extensions de VS Code fonctionnent ainsi.",
    lecture: "La documentation d'extension de VS Code, pour voir un système de plugins réel.",
  },
  {
    id: "tableau-noir",
    ligne: 2,
    nom: "Tableau noir",
    origine: "Système Hearsay-II, Carnegie Mellon, années 1970",
    idee: "Plusieurs modules spécialisés observent un espace de données partagé. Chacun y ajoute une hypothèse partielle quand il peut contribuer.",
    pieces: "Un tableau partagé, des sources de connaissance, un contrôleur qui décide qui agit.",
    echanges: "Uniquement par le tableau. Les modules ne s'appellent pas entre eux.",
    interdit: "Aucune communication directe entre les spécialistes.",
    utile:
      "Pour des problèmes sans algorithme connu à l'avance, comme la reconnaissance de la parole ou le diagnostic. L'idée revient dans certains systèmes multi-agents actuels.",
    piege:
      "Le système est difficile à déboguer et à prévoir, car l'ordre des contributions change d'une fois sur l'autre.",
    exercice:
      "Un solveur de sudoku où chaque règle de déduction est un module qui lit la grille partagée et y écrit ce qu'il trouve.",
    accords:
      "Va bien avec l'[event sourcing](#event-sourcing) : si le tableau est un journal de contributions qu'on ne fait qu'allonger, on peut les rejouer dans l'ordre pour comprendre une décision. Frotte avec le [modèle d'acteurs](#acteurs), parce que le tableau est un état partagé et que les acteurs n'en acceptent aucun. Il faut alors faire du tableau lui-même un acteur, qui reçoit les contributions par messages.",
    lecture: 'H. Penny Nii, "Blackboard Systems", AI Magazine (1986).',
  },
  {
    id: "cqrs",
    ligne: 3,
    nom: "CQRS",
    origine:
      "Greg Young (vers 2010), à partir du principe CQS de Bertrand Meyer (1988). Le sigle veut dire séparation des responsabilités de commande et de requête",
    idee: "On sépare le modèle qui modifie les données (les commandes) du modèle qui les lit (les requêtes). Chacun peut avoir sa propre structure.",
    pieces:
      "Un côté écriture qui porte les règles métier, un côté lecture organisé pour l'affichage.",
    echanges: "Le côté écriture met à jour le côté lecture, directement ou par des événements.",
    interdit:
      "Une requête ne modifie jamais rien. Une commande ne renvoie pas de données à afficher.",
    utile:
      "Quand la lecture et l'écriture ont des besoins très différents, par exemple un tableau de bord lu des milliers de fois et mis à jour rarement.",
    piege:
      "Si les deux côtés vivent dans deux bases séparées, l'affichage peut être en retard sur l'écriture.",
    exercice:
      "Dans l'API de bibliothèque, ajoute une table \"livres populaires\" mise à jour à chaque emprunt et lue seulement par la page d'accueil.",
    accords:
      "Va bien avec l'[event sourcing](#event-sourcing), au point que les deux vont presque toujours ensemble : recalculer l'état en rejouant tout le journal à chaque lecture coûte cher, alors on construit à côté des vues de lecture toutes prêtes, mises à jour à chaque événement. Va bien aussi avec [MVVM](#mvvm), dont la vue-modèle peut exposer telles quelles les données du côté lecture.",
    lecture: 'Greg Young, "CQRS Documents" (2010), document gratuit.',
  },
  {
    id: "event-sourcing",
    ligne: 3,
    nom: "Event sourcing",
    origine: "Greg Young, et l'article de Martin Fowler (2005)",
    idee: "On ne stocke pas l'état actuel. On stocke la liste de tous les événements qui se sont produits, et on recalcule l'état en les rejouant.",
    pieces:
      "Un journal d'événements qu'on ne fait qu'allonger, et des fonctions qui calculent l'état à partir de ce journal.",
    echanges:
      "On ajoute des événements au journal. Les lecteurs rejouent le journal ou s'y abonnent.",
    interdit:
      "On ne modifie et on ne supprime jamais un événement passé. Pour corriger, on ajoute un nouvel événement.",
    utile:
      "Comptabilité, audit, et tout domaine où l'historique compte autant que l'état. Git fonctionne de façon proche.",
    piege:
      "Changer la forme d'un événement après coup est compliqué. Le droit à l'effacement du règlement général sur la protection des données (RGPD) pose aussi de vraies questions.",
    exercice:
      "Un compte en banque fictif stocké comme une liste d'événements (dépôt, retrait) dans un fichier JSON. Calcule le solde à n'importe quelle date passée.",
    accords:
      "Va bien avec [CQRS](#cqrs) : rejouer tout le journal à chaque lecture coûte cher, alors on construit à côté des vues de lecture mises à jour à chaque événement. Frotte avec [REST](#rest), qui pense en ressources et en états alors que l'event sourcing pense en actions. On obtient des routes comme POST /emprunts/42/prolongation, où la ressource est en réalité une commande. Avec une architecture [pilotée par les événements](#evenements), ça marche à une condition : ne pas publier ses événements internes tels quels. Les autres services dépendraient de leur format et on ne pourrait plus le changer. Il vaut mieux publier des événements d'intégration séparés, pensés comme un contrat.",
    lecture: 'Martin Fowler, "Event Sourcing" (2005), sur martinfowler.com.',
  },
  {
    id: "contextes",
    ligne: 3,
    nom: "Contextes délimités",
    origine:
      "Eric Evans, Domain-Driven Design (2003). En français : conception pilotée par le domaine (DDD)",
    idee: 'Un grand domaine se découpe en contextes où chaque mot a un seul sens. Le mot "client" ne veut pas dire la même chose pour la facturation et pour la livraison, et c\'est normal.',
    pieces:
      "Des contextes délimités, un langage partagé dans chacun, une carte des relations entre contextes.",
    echanges:
      "Par des traductions explicites aux frontières : couche anti-corruption, événements ou API.",
    interdit: "Un contexte ne réutilise pas directement le modèle interne d'un autre.",
    utile: "Pour décider où couper un système, que ce soit en modules ou en services.",
    piege:
      "Le vocabulaire du livre (agrégats, entités, objets valeur) est souvent appliqué sans le travail avec les gens du métier, qui est pourtant le cœur de la méthode.",
    exercice:
      'Prends un domaine que tu connais, une école par exemple. Liste les sens différents du mot "cours" selon la personne qui parle, puis dessine les contextes.',
    accords:
      "Va bien avec le [monolithe modulaire](#monolithe-modulaire) et les [microservices](#microservices) : les contextes disent où passent les frontières, et ces deux architectures disent comment les déployer. On commence souvent par un module par contexte. Frotte avec l'architecture [orientée services](#soa) quand son bus impose un modèle de données commun à toute l'entreprise, puisqu'un contexte délimité admet au contraire qu'un mot change de sens d'une équipe à l'autre.",
    lecture:
      "Vlad Khononov, Learning Domain-Driven Design (2021), plus accessible que le livre d'Evans.",
  },
  {
    id: "acteurs",
    ligne: 3,
    nom: "Modèle d'acteurs",
    origine: "Carl Hewitt (1973), puis le langage Erlang de Joe Armstrong (1986)",
    idee: "Le programme est fait d'acteurs isolés. Chacun a son propre état et une boîte aux lettres, et traite ses messages un par un.",
    pieces: "Des acteurs, des messages, des superviseurs qui redémarrent les acteurs en panne.",
    echanges: "Seulement par des messages envoyés de façon asynchrone.",
    interdit: "Aucun état partagé entre acteurs.",
    utile:
      "Pour des systèmes très concurrents qui doivent résister aux pannes, comme la téléphonie ou la messagerie (WhatsApp a été construit en Erlang).",
    piege: "Suivre une chaîne de messages pour comprendre un bug demande de bons outils.",
    exercice:
      "En JavaScript, utilise des Web Workers comme acteurs qui ne communiquent que par postMessage.",
    accords:
      "Va bien avec l'[event sourcing](#event-sourcing) : un acteur qui enregistre ses événements retrouve son état en les rejouant quand son superviseur le redémarre. Frotte avec le [serverless](#serverless), parce qu'un acteur garde son état longtemps en mémoire et qu'une fonction serverless n'a le droit de rien garder entre deux appels. Il faudrait stocker l'état ailleurs à chaque message, ce qui fait perdre l'intérêt des acteurs.",
    lecture:
      'Joe Armstrong, thèse "Making reliable distributed systems in the presence of software errors" (2003).',
  },
  {
    id: "monolithe",
    ligne: 4,
    nom: "Monolithe",
    origine: "La forme par défaut depuis les débuts de l'informatique",
    idee: "Toute l'application est un seul programme, déployé d'un bloc, souvent avec une seule base de données.",
    pieces: "Un programme et une base.",
    echanges: "Par appels de fonction en mémoire, rapides et fiables.",
    interdit: "Rien par nature. C'est à la fois sa force et son risque.",
    utile:
      'Au début d\'un projet et pour une petite équipe. Martin Fowler conseille de commencer par là (son article "MonolithFirst").',
    piege: 'Sans frontières internes, il devient un "grand tas de boue" où tout dépend de tout.',
    exercice:
      "Ton API de bibliothèque est déjà un monolithe. Mesure combien de fichiers dépendent de chaque fichier.",
    accords:
      "Va bien avec les [couches](#couches) : des couches dans un seul programme suffisent à beaucoup d'applications de gestion. C'est un bon point de départ, à condition de surveiller les services qui ne font que relayer les appels.",
    lecture: 'Brian Foote et Joseph Yoder, "Big Ball of Mud" (1997).',
  },
  {
    id: "monolithe-modulaire",
    ligne: 4,
    nom: "Monolithe modulaire",
    origine: "Popularisé par Simon Brown et d'autres, années 2010",
    idee: "Un seul programme déployé, mais découpé en modules aux frontières strictes. Chaque module a son interface publique, et souvent ses propres tables.",
    pieces: "Des modules, une interface publique par module, un seul déploiement.",
    echanges:
      "Par appels de fonction, mais seulement à travers l'interface publique de chaque module.",
    interdit: "Un module n'accède pas aux tables ni au code interne d'un autre module.",
    utile:
      "Pour avoir la clarté des microservices sans le coût du réseau. C'est souvent le meilleur choix par défaut.",
    piege:
      "Les frontières ne tiennent que si un outil ou une règle de relecture les fait respecter.",
    exercice:
      "Découpe l'API en modules catalogue, membres et emprunts, chacun avec un seul fichier index.js exporté. Interdis les autres imports avec une règle de lint.",
    accords:
      "Va bien avec les [contextes délimités](#contextes), qui disent où placer les frontières : un module par contexte. Prépare aussi les [microservices](#microservices), puisqu'un module qui ne passe que par des interfaces publiques peut sortir en service le jour où une équipe ou une contrainte de charge le demande.",
    lecture: 'Simon Brown, conférence "Modular Monoliths" (2015).',
  },
  {
    id: "client-serveur",
    ligne: 4,
    nom: "Client-serveur",
    origine: "Années 1980",
    idee: "Un serveur offre un service et des clients le demandent. Le serveur ne sait pas à l'avance qui va l'appeler.",
    pieces: "Un serveur, des clients, un protocole.",
    echanges: "Le client envoie une requête et le serveur répond.",
    interdit:
      "Le serveur ne prend pas l'initiative de contacter le client, sauf avec des ajouts comme WebSocket.",
    utile: "C'est la base du web, des bases de données et du courriel.",
    piege: "Le serveur devient un point unique de panne.",
    exercice: "Écris un serveur HTTP avec le seul module http de Node.js, sans Express.",
    accords:
      "Va bien avec [REST](#rest), qui part du client-serveur et lui ajoute ses autres contraintes une à une. Moins bien avec le [pair-à-pair](#pair-a-pair) : le client-serveur donne à chaque machine un rôle fixe, alors qu'un pair tient les deux rôles à la fois.",
    lecture: "Roy Fielding, thèse (2000), chapitre 3, section sur le style client-serveur.",
  },
  {
    id: "pair-a-pair",
    ligne: 4,
    nom: "Pair-à-pair",
    origine: "Popularisé par Napster (1999) et BitTorrent (2001)",
    idee: "Chaque machine est à la fois client et serveur. Il n'y a pas de centre obligatoire.",
    pieces: "Des pairs égaux et un moyen de se trouver, comme une table de hachage distribuée.",
    echanges: "Directement de pair à pair.",
    interdit: "Aucun pair n'a d'autorité particulière.",
    utile:
      "Partage de fichiers, systèmes qui doivent survivre sans serveur central. Le fédivers (ActivityPub) se situe à mi-chemin : il est fédéré entre serveurs plutôt que pair-à-pair.",
    piege:
      "La sécurité, la confiance et les pairs qui disparaissent sans prévenir sont des problèmes difficiles.",
    exercice:
      "Deux onglets de navigateur qui se parlent avec BroadcastChannel, sans serveur, pour sentir l'idée. Ensuite, lis sur WebRTC.",
    accords:
      "Va bien avec l'[event sourcing](#event-sourcing) : deux pairs qui gardent chacun un journal d'événements peuvent se resynchroniser après une coupure en échangeant ce qui leur manque, comme le font deux dépôts Git. Moins bien avec le [client-serveur](#client-serveur), qui suppose un serveur toujours joignable, alors qu'un pair peut disparaître à tout moment.",
    lecture:
      'Petar Maymounkov et David Mazières, "Kademlia" (2002), la table de hachage distribuée utilisée par BitTorrent.',
  },
  {
    id: "soa",
    ligne: 4,
    nom: "Orientée services",
    origine: "Début des années 2000. Le sigle anglais est SOA (service-oriented architecture)",
    idee: "L'entreprise expose ses fonctions sous forme de services réutilisables, souvent reliés par un bus central, le bus de services d'entreprise (ESB).",
    pieces: "Des services, un bus, des contrats d'interface (souvent en SOAP et WSDL).",
    echanges: "Par des messages qui passent par le bus.",
    interdit: "Un consommateur ne dépend que du contrat du service, jamais de son implémentation.",
    utile: "Pour relier de vieux systèmes hétérogènes dans une grande organisation.",
    piege: "Le bus central accumule la logique et devient lui-même un monolithe.",
    exercice:
      "Plutôt à lire qu'à construire : compare un contrat WSDL et une description OpenAPI d'un même service.",
    accords:
      "Va bien avec le [monolithe](#monolithe) : elle sert justement à relier de gros programmes existants sans les réécrire. Les [microservices](#microservices) sont nés en réaction à ses défauts. Ils gardent l'idée de services, mais retirent toute logique du bus, ce que James Lewis et Martin Fowler résument par \"smart endpoints and dumb pipes\". Frotte avec les [contextes délimités](#contextes) quand le bus impose un modèle de données commun à tous les services.",
    lecture: "Gregor Hohpe et Bobby Woolf, Enterprise Integration Patterns (2003).",
  },
  {
    id: "microservices",
    ligne: 4,
    nom: "Microservices",
    origine: "James Lewis et Martin Fowler, article de 2014",
    idee: "Le système est découpé en petits services déployés séparément. Chacun a sa propre base de données et appartient à une seule équipe.",
    pieces: "Des services, une base par service, un réseau, souvent une passerelle d'API.",
    echanges: "Par le réseau : HTTP, gRPC ou messages.",
    interdit: "Un service ne lit jamais la base d'un autre service.",
    utile:
      "Quand plusieurs équipes doivent livrer sans s'attendre. La loi de Conway en est la vraie justification.",
    piege:
      'On remplace des appels de fonction par des appels réseau, qui peuvent échouer, être lents ou arriver en double. Un "monolithe distribué" cumule les défauts des deux mondes.',
    exercice:
      "Sépare le module emprunts de l'API dans un second serveur Node.js. Arrête-le, et observe ce que le reste du système doit gérer.",
    accords:
      "Va bien avec les [contextes délimités](#contextes), qui disent où couper : un service par contexte. Va bien aussi avec l'architecture [pilotée par les événements](#evenements) : quand les services se préviennent par événements au lieu de s'appeler directement, la panne de l'un ne bloque pas les autres. Le prix à payer est un système qui n'est cohérent qu'au bout d'un moment.",
    lecture: "Sam Newman, Building Microservices, 2e édition (2021).",
  },
  {
    id: "evenements",
    ligne: 4,
    nom: "Pilotée par les événements",
    origine: "Le modèle publication-abonnement, formalisé dans les années 1980 et 1990",
    idee: "Les composants publient des événements, comme \"un livre a été emprunté\", sans savoir qui les écoute. D'autres s'y abonnent et réagissent.",
    pieces: "Des producteurs, des consommateurs, un courtier de messages (RabbitMQ, Kafka, NATS).",
    echanges: "De façon asynchrone, par le courtier.",
    interdit: "Le producteur ne dépend pas des consommateurs.",
    utile: "Pour ajouter des réactions sans toucher au code qui produit l'événement.",
    piege:
      "Le déroulement complet d'un scénario n'est écrit nulle part. Il faut le reconstituer à partir des abonnements.",
    exercice:
      "Avec EventEmitter de Node.js : à chaque emprunt, un abonné envoie un rappel et un autre met à jour les statistiques.",
    accords:
      "Va bien avec les [microservices](#microservices) : des services qui se préviennent par événements ne s'attendent pas, et la panne de l'un ne bloque pas les autres. Avec l'[event sourcing](#event-sourcing), une précaution : si un service publie ses événements internes tels quels, les autres dépendent de leur format et on ne peut plus le changer. Il vaut mieux publier des événements d'intégration séparés, pensés comme un contrat.",
    lecture:
      'Martin Fowler, "What do you mean by Event-Driven?" (2017), qui distingue quatre usages du mot.',
  },
  {
    id: "serverless",
    ligne: 4,
    nom: "Serverless",
    origine: "AWS Lambda, 2014",
    idee: "On écrit des fonctions que l'hébergeur lance à la demande. On ne gère plus de serveur, et on paie à l'exécution.",
    pieces:
      "Des fonctions, des déclencheurs (requête HTTP, fichier déposé, minuterie), des services gérés autour.",
    echanges:
      "Chaque fonction est déclenchée par un événement et ne garde rien en mémoire entre deux appels.",
    interdit: "Aucun état durable en mémoire dans la fonction.",
    utile: "Pour des tâches ponctuelles ou un trafic très irrégulier.",
    piege:
      "Dépendance forte à un fournisseur, démarrages lents et coûts difficiles à prévoir. C'est peu compatible avec l'auto-hébergement, sauf avec des outils comme OpenFaaS.",
    exercice:
      "Simule l'idée chez toi : un serveur qui lance un script séparé pour chaque requête puis l'arrête, comme le faisait le vieux CGI.",
    accords:
      "Va bien avec l'architecture [pilotée par les événements](#evenements), puisqu'une fonction est par définition déclenchée par un événement. Va bien aussi avec les [pipes and filters](#pipes), dont chaque filtre sans état peut devenir une fonction. Frotte avec le [modèle d'acteurs](#acteurs) : un acteur garde son état en mémoire, et une fonction serverless n'a le droit de rien garder entre deux appels.",
    lecture:
      'Eric Jonas et al., "Cloud Programming Simplified: A Berkeley View on Serverless Computing" (2019).',
  },
  {
    id: "rest",
    ligne: 4,
    nom: "REST",
    origine: "Roy Fielding, thèse de doctorat, 2000",
    idee: "Un style défini par des contraintes ajoutées une à une : client-serveur, sans état, cache, interface uniforme, système en couches, et code à la demande en option.",
    pieces:
      "Des ressources identifiées par des URL, des représentations (HTML, JSON), des verbes standard.",
    echanges:
      "Par des requêtes sans état : chaque requête contient tout ce qu'il faut pour être comprise.",
    interdit: "Le serveur ne garde pas de session de conversation avec le client.",
    utile:
      "Pour comprendre pourquoi le web tient à grande échelle. La méthode de la thèse sert aussi à penser n'importe quelle architecture.",
    piege:
      "La plupart des API dites REST n'en respectent qu'une partie, et en particulier pas les liens hypermédia.",
    exercice:
      'Ajoute à ton API des liens dans chaque réponse ("emprunter", "rendre") et écris un client qui ne connaît que l\'URL d\'entrée.',
    accords:
      "Va bien avec le [client-serveur](#client-serveur), dont il part, et avec l'[hexagonale](#hexagonale), pour qui l'API REST est un adaptateur d'entrée parmi d'autres. Frotte avec l'[event sourcing](#event-sourcing) : REST pense en ressources et en états, l'event sourcing pense en actions. Ce n'est pas incompatible, mais on obtient des routes comme POST /emprunts/42/prolongation, où la ressource est en réalité une commande.",
    lecture:
      'Roy Fielding, "Architectural Styles and the Design of Network-based Software Architectures" (2000), chapitres 3 et 5.',
  },
];
