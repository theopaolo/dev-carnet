---
title: "Faire des choix techniques"
order: 5
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Comment faire des choix techniques

**Question du chapitre : comment distinguer une décision d'architecture d'un détail local et transformer une intuition en choix argumenté ?**

Sur un projet réel, une équipe prend des dizaines de décisions chaque semaine : nommer une fonction, ajouter une dépendance, choisir un format d'authentification, séparer un service ou changer de stratégie de rendu. Tout documenter paralyserait le développement, mais ne rien documenter condamne l'équipe à subir des choix hérités dont personne ne comprend plus la raison. Savoir décider consiste d'abord à repérer quels choix engagent l'avenir du système, puis à rendre visibles les faits, les hypothèses et les compromis qui les soutiennent.

## Tout choix comporte un compromis

Dans *Fundamentals of Software Architecture* (2020), Mark Richards et Neal Ford formulent une première loi simple à vérifier sur le terrain : **en architecture logicielle, tout est affaire de compromis**. Si une option semble n'avoir que des avantages, c'est uniquement parce que son coût caché n'a pas encore été identifié.

Sur **La Nef**, une salle de concerts associative de 450 places, remplacer un rendu serveur classique par une application entièrement rendue côté client allège le calcul du serveur, mais reporte ce travail sur le téléphone du spectateur et complique le référencement des concerts. Inversement, passer d'une base SQLite locale à un cluster PostgreSQL répliqué élimine la limite d'une seule écriture à la fois, mais ajoute un serveur à superviser, des coûts mensuels et une complexité réseau qui pèsent sur une équipe de deux personnes. Il n'existe donc pas de "meilleure technologie" dans l'absolu, seulement la solution dont l'équipe accepte le moins mauvais jeu d'inconvénients dans un contexte donné.

## Trier une décision d'architecture d'un détail local

Toutes les décisions techniques ne méritent pas le même niveau de formalisme. Michael Nygard définit une **décision d'architecture** comme un choix qui affecte la structure du système, ses caractéristiques de qualité, ses dépendances structurantes, ses interfaces ou la façon dont le projet est construit et déployé. À l'inverse, un choix limité à un seul fichier et remplaçable sans migration est un simple **détail de conception**.

```mermaid
flowchart TD
    accTitle: Arbre de tri entre détail de conception et décision d'architecture
    accDescr: Si un choix technique ne touche ni la structure, ni une qualité, ni une dépendance structurante, ni une interface, ni le déploiement, c'est un détail de conception. Sinon, si ses effets restent locaux et peu coûteux à inverser, c'est une décision de conception locale, sinon c'est une décision d'architecture qui demande des critères explicites et un ADR.
    A["Un choix technique"] --> B{"Touche la structure, une qualité,<br/>une dépendance, une interface<br/>ou le déploiement ?"}
    B -- "non" --> F["Détail de conception<br/>tranché directement dans le code"]
    B -- "oui" --> C{"Effets étendus, durables<br/>ou coûteux à inverser ?"}
    C -- "non" --> D["Décision de conception locale<br/>discutée en revue de code"]
    C -- "oui" --> E["Décision d'architecture"]
    E --> G["Critères explicites et ADR"]
```

Quatre signaux concrets aident à repérer une véritable décision d'architecture avant qu'elle ne passe inaperçue dans une pull request.

Le premier signal est la **portée du changement et le coût de retour en arrière**. Modifier la couleur d'un bouton ou la façon de trier un tableau en mémoire touche un seul composant et s'annule en cinq minutes. Changer de moteur de base de données ou remplacer une session serveur par des jetons JWT oblige à migrer des données, à adapter la sécurité de toutes les routes et à revoir le déploiement. Ce n'est pas le prestige de la technologie qui crée la différence, mais le nombre de composants touchés et l'effort de migration.

Le deuxième signal tient aux **options que le choix ouvre ou ferme pour la suite**. Adopter un framework frontend précis oriente durablement le routage, la gestion de l'état, la stratégie de rendu et les outils de test. Choisir SQLite embarqué dans un fichier local permet de démarrer sans serveur de base, mais ferme la porte au déploiement sur plusieurs serveurs web simultanés tant qu'on reste sur un fichier local classique.

Le troisième signal concerne les **effets sur une qualité mesurable du système**. Dès qu'une décision modifie un objectif de latence, de disponibilité, de sécurité ou de maintenabilité (par exemple activer un cache de trente secondes sur les fiches concerts de La Nef au risque d'afficher brièvement une place déjà vendue), elle relève de l'architecture.

Le quatrième signal est la création ou la modification d'un **contrat partagé**. Une route d'API publique, un format d'événement ou un schéma d'authentification coordonne plusieurs parties du système (sur La Nef, le site web, l'application mobile de scan à l'entrée et le serveur backend). Changer ce contrat impose d'identifier chaque consommateur et d'organiser une transition sans rupture.

## Séparer contraintes, critères, hypothèses et preuves

Une mauvaise décision naît souvent d'une confusion entre ce qui est vérifié et ce qui est supposé. Une équipe qui affirme "nos utilisateurs auront besoin de temps réel sous 50 ms" énonce peut-être une simple intuition déguisée en contrainte ferme, ce qui va éliminer d'office les solutions les plus simples.

Pour assainir la discussion, chaque élément qui nourrit la décision se range dans l'une des quatre catégories suivantes. Une **contrainte** pose une limite non négociable qui élimine les options incompatibles. Un **critère** permet de comparer les options qui passent ce filtre. Une **hypothèse** formule une information utile mais non encore vérifiée, et demande de préciser comment la confirmer. Une **preuve** apporte un fait vérifiable : mesure en production, test de charge, document contractuel ou avis de la personne concernée.

| Catégorie | Rôle dans la décision | Exemple sur l'hébergement de La Nef |
| --- | --- | --- |
| Contrainte | Élimine immédiatement les options incompatibles | Les données des acheteurs de billets doivent être hébergées dans l'Union européenne |
| Critère | Compare les options encore en lice | Temps d'exploitation mensuel et coût total sur trois ans |
| Hypothèse | Rend visible une incertitude à vérifier | Le pic de mise en vente ne dépassera pas 1 500 requêtes en trois minutes |
| Preuve | Appuie ou contredit une affirmation par un fait | Les journaux de la saison passée montrent un pic maximal de 920 requêtes en trois minutes |

L'habitude la plus rentable consiste à traiter les contraintes en premier, puis à marquer ostensiblement toute estimation non mesurée comme une hypothèse. Une estimation de coût de migration qui n'a ni décomposition par tâche ni essai technique reste une hypothèse, jamais une preuve.

<details class="course-details">
<summary>Aller plus loin : lever une hypothèse risquée par un spike</summary>

Lorsqu'une hypothèse peut faire basculer une décision coûteuse à inverser (par exemple "SQLite tient-il 200 réservations simultanées sur notre machine ?"), discuter trois heures autour d'un tableau blanc n'apporte aucune preuve. Un **spike** est une expérience courte et jetable, bornée à quelques heures, dont le seul but est de mesurer un fait : lancer un script de charge qui simule 200 réservations concurrentes, chronométrer la durée réelle d'une restauration de sauvegarde ou tester l'export complet d'un service tiers. Le code du spike est ensuite supprimé, mais la mesure reste dans la décision comme une preuve solide.

</details>

## Transformer une préférence en décision argumentée

Avoir une préférence technique ou des convictions de valeurs n'est pas interdit en ingénierie. Ce qui pose problème, c'est de laisser une préférence implicite ou non discutable. Expliciter les raisons, les observations et la condition de réexamen transforme une simple préférence en véritable décision.

Considérons un choix de base de données pour un petit outil interne. Dire "je préfère SQLite" exprime seulement un goût personnel. Formuler la décision complète change la nature de l'échange : "nous choisissons SQLite parce que l'application tourne sur une seule machine, que les écritures observées restent inférieures à une par seconde et que l'équipe n'a pas d'administrateur système pour gérer un serveur de base séparé. Nous réexaminerons ce choix si plusieurs serveurs doivent accéder aux données ou si plus de 1 % des écritures attendent plus de 500 ms sur sept jours". L'option retenue est identique, mais ses limites, ses hypothèses et le moment exact où il faudra la remplacer deviennent visibles pour tout le monde.

La même discipline s'applique aux critères de valeurs. Dire "je ne veux pas d'outil d'un géant américain" ferme la discussion. Écrire "nous retenons une solution open source auto-hébergée en Europe permettant l'export complet des données, parce que l'autonomie numérique fait partie du mandat de la structure associative, et nous acceptons en contrepartie deux heures d'exploitation système par mois" transforme une conviction en critère transparent, assumé avec son coût.

## L'importance du pourquoi dans le temps

La seconde loi de Richards et Ford complète la première : **le pourquoi compte plus que le comment**. Le dépôt de code montre toujours comment le système fonctionne aujourd'hui (quel framework, quelle base, quel cache), mais il ne garde aucune trace des contraintes qui prévalaient au moment du choix ni des alternatives qui ont été écartées.

Sans cette mémoire, une équipe qui arrive un an plus tard tombe dans l'un des deux pièges opposés : soit elle supprime une précaution dont elle ne comprend plus l'utilité (comme un verrou ou un cache précis) et réintroduit un incident déjà résolu, soit elle conserve par crainte un outil devenu inadapté alors que la contrainte d'origine a disparu. Consigner les décisions structurantes au moment où elles sont prises dans un [ADR](/architecture-logicielle/06-adr/) protège l'équipe contre ces deux dérives.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réalise les trois étapes suivantes :

1. Cite trois choix techniques liés à ce projet et classe chacun dans l'une des trois catégories : détail de conception, décision locale ou décision d'architecture, en justifiant en une phrase.
2. Pour la décision d'architecture retenue, liste une contrainte, un critère, une hypothèse encore non vérifiée et une façon concrète de la transformer en preuve.
3. Prends une préférence personnelle sur un outil de ton projet (par exemple "j'aime bien tel framework") et réécris-la sous forme de décision argumentée incluant au moins une contrepartie et un seuil de réexamen.

Exemple avec un cabinet médical qui gère la prise de rendez-vous : choisir le format d'affichage d'une date dans l'interface est un détail de conception, choisir une bibliothèque de calendrier isolée dans un composant est une décision locale, mais choisir l'hébergement des données de santé certifié HDS est une décision d'architecture. Une contrainte est la certification légale d'hébergement, un critère est le temps de mise en place, une hypothèse est le nombre de rendez-vous pris simultanément le lundi matin, vérifiable en analysant les journaux du trimestre précédent.

## À retenir

1. Tout choix technique comporte un compromis : si une option paraît sans inconvénient, son coût en complexité, en latence, en exploitation ou en réversibilité n'a pas encore été identifié.
2. Une décision d'architecture se distingue d'un détail local par sa portée, son coût de retour en arrière, ses effets sur les qualités mesurables et les contrats partagés qu'elle engage.
3. Expliciter contraintes, critères, hypothèses, preuves et seuils de réexamen transforme une préférence implicite en décision discutable et révisable dans le temps.
