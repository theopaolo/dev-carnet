---
title: "Décrire un besoin"
order: 3
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
---

# Décrire un besoin

**Question du chapitre : quelles questions ton application posera-t-elle à ses données ?**

Pour choisir une base, il faut d'abord savoir ce qu'on va lui demander. Ce chapitre propose une méthode pour poser ce besoin à plat : qui utilise les données, à quelle fréquence on lit et on écrit, quel volume on stocke, ce que signifie "à jour" et ce qui se passe sans réseau. Toutes ces réponses tiennent dans une fiche d'une page, dont le [chapitre sur les familles de bases](/bdd/04-familles-de-bases/) montre ensuite comment se servir pour comparer les options.

## Partir des personnes et de leurs actions

Une base ne sert pas à "stocker des données" dans l'abstrait : elle répond à des personnes qui accomplissent des actions précises. Commence donc par lister qui utilise l'application et ce que chacun y fait.

Pour **La Fabrique**, on distingue trois profils :

- Un **membre** crée un projet, rejoint un projet existant et consulte ses contributions.
- Un **visiteur** parcourt les projets publics et cherche un projet par mot-clé.
- L'**équipe d'animation** suit combien de projets sont actifs chaque mois.

Chaque action se traduit ensuite en une question précise posée aux données : "consulter ses contributions" devient "lister les projets auxquels ce membre contribue, avec son rôle", et "suivre les projets actifs" devient "compter les projets actifs par mois".

Si ton projet possède déjà des *user stories*, elles forment un bon point de départ (le cours [Stories et backlog](/stories-backlog/) explique comment les rédiger). Ne garde toutefois que les cinq à huit questions les plus fréquentes ou les plus importantes, car une liste de trente questions rend toute comparaison illisible.

## Compter les lectures et les écritures

Une **lecture** consulte des données sans les modifier, tandis qu'une **écriture** en ajoute, en modifie ou en supprime. La plupart des applications lisent beaucoup plus qu'elles n'écrivent, mais ce n'est pas toujours le cas.

Faisons une estimation pour La Fabrique avec des hypothèses volontairement simples. Si ses 200 membres ouvrent chacun 30 pages par jour en moyenne et que chaque page déclenche une lecture, on atteint 6 000 lectures quotidiennes (200 × 30). S'ils font en parallèle 2 modifications par jour, cela représente 400 écritures quotidiennes (200 × 2), soit un rapport d'environ 15 lectures pour 1 écriture.

Une messagerie instantanée a un profil très différent : chaque message envoyé est une écriture, lue ensuite par quelques personnes seulement. De même, un capteur qui envoie une mesure toutes les dix secondes écrit sans arrêt, alors qu'on ne lit ses données que de temps en temps pour calculer des moyennes.

Ce rapport oriente directement le choix technique. Une application qui lit beaucoup tire parti des index et des caches, alors qu'une application qui écrit beaucoup doit limiter tout ce qui ralentit les écritures, à commencer par les index.

Les chiffres exacts importent peu, car seul compte l'**ordre de grandeur** : des centaines, des milliers ou des millions d'opérations par jour. Note toujours tes hypothèses à côté du résultat, afin qu'on puisse les ajuster facilement si elles changent.

## Estimer le volume

Le volume désigne la quantité totale de données stockées, et il reste souvent bien plus petit qu'on ne l'imagine.

Dans La Fabrique, une ligne de contribution ne contient que deux identifiants, un rôle et une date. Même en comptant large avec 100 octets par ligne, 10 000 contributions ne pèsent que 1 000 000 d'octets, soit 1 mégaoctet. En multipliant par trois pour tenir compte des index et de l'organisation interne de la base, on reste autour de 3 mégaoctets, soit moins qu'une photo prise avec un téléphone.

Comparons avec 50 capteurs de température qui envoient une mesure toutes les 10 secondes. Un seul capteur produit 6 mesures par minute, donc 360 par heure (6 × 60) et 8 640 par jour (360 × 24). Multiplié par 50 capteurs, cela représente 432 000 mesures quotidiennes, soit 157 680 000 mesures sur une année (432 000 × 365). Avec 30 octets par mesure, on atteint environ 4,7 milliards d'octets, c'est-à-dire 4,7 gigaoctets par an.

Ces deux exemples tiennent encore sur un ordinateur portable. Les problèmes de données massives, qui demandent plusieurs serveurs, commencent en général bien au-delà, avec des milliers de gigaoctets. Si ton estimation reste en dessous de quelques gigaoctets, la question du volume ne devrait donc pas guider ton choix.

Pense enfin aux **fichiers** : les images, les vidéos et les documents se rangent rarement dans la base elle-même. On les stocke plutôt dans un espace dédié, et la base ne conserve que leur adresse.

## Savoir ce que veut dire "à jour"

Quand une donnée change, combien de temps peut-on accepter d'afficher l'ancienne version ? La réponse dépend du type d'information :

- Le **nombre de vues** d'un projet peut avoir une minute de retard sans gêner personne.
- La **liste des projets** affichée à un visiteur peut avoir quelques secondes de retard.
- En revanche, la **dernière place** d'un concert ne peut pas être vendue deux fois, si bien que tous les acheteurs doivent voir la même disponibilité au même instant.

Cette exigence s'appelle la **cohérence**. Une cohérence forte coûte cher, parce qu'elle oblige les différentes copies d'une donnée à se mettre d'accord avant de répondre. À l'inverse, accepter un léger décalage permet d'utiliser des caches et des copies qui répondent plus vite. Le [chapitre sur les copies multiples des données](/bdd/06-plusieurs-copies/) explique ce compromis en détail.

Pour ta fiche, repère donc les quelques données qui exigent une cohérence forte. Il y en a en général peu : un stock, un solde bancaire, une réservation ou un vote. Pour tout le reste, un léger retard reste acceptable.

## Prévoir l'absence de réseau

L'application doit-elle fonctionner sans connexion ? Pense à un carnet de notes utilisé dans le métro, à une application de chantier dans un sous-sol ou à un formulaire rempli dans une zone sans réseau.

Si la réponse est oui, une partie des données doit vivre sur l'appareil de l'utilisateur, et il faudra synchroniser les modifications au retour du réseau. Ce besoin change profondément l'architecture, raison pour laquelle le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/) lui est entièrement consacré.

Même si ton application n'a pas besoin de fonctionner hors connexion, te poser la question aide à prévoir ce que l'utilisateur voit pendant que le serveur répond ou si sa connexion coupe brièvement.

## Lister les contraintes

Une contrainte élimine d'emblée certaines pistes, alors qu'un critère sert à départager celles qui restent (le cours d'architecture logicielle explique cette démarche pour [éliminer les options incompatibles](/architecture-logicielle/04-criteres/#eliminer-les-options-incompatibles-puis-comparer)). Pour les données, quatre contraintes reviennent souvent :

- **Les données personnelles** : si tu stockes des noms, des adresses ou des données de santé, le RGPD impose des règles strictes sur l'hébergement, la durée de conservation et la suppression (voir le cours [RGPD](/rgpd/)).
- **Le budget** : un service hébergé gratuit au démarrage peut vite devenir payant dès que le volume ou le trafic augmente.
- **Les compétences de l'équipe** : choisir une base que personne ne connaît demande du temps d'apprentissage.
- **L'hébergement imposé** : une école, une entreprise ou un client peut exiger un serveur précis ou un hébergement en Europe.

## Résumer le besoin dans une fiche

Voici la fiche remplie pour La Fabrique. Elle tient volontairement en une page, afin de pouvoir se relire en deux minutes.

| Rubrique | La Fabrique |
| --- | --- |
| Personnes et actions | Membres qui créent et rejoignent des projets, visiteurs qui les parcourent et font des recherches, équipe d'animation qui suit l'activité |
| Questions principales | Afficher la fiche d'un projet, lister les contributions d'un membre, chercher un projet par mot-clé, compter les projets actifs par mois |
| Lectures et écritures | Environ 6 000 lectures et 400 écritures par jour, soit 15 lectures pour 1 écriture |
| Volume | Quelques mégaoctets sur plusieurs années, hors images des projets |
| Données à cohérence forte | Aucune vraiment critique, si ce n'est qu'un même membre ne doit pas contribuer deux fois au même projet |
| Hors connexion | Non nécessaire |
| Contraintes | Adresses e-mail des membres (données personnelles), petit budget, équipe qui connaît déjà SQL |

## Exercice

Remplis la même fiche pour une application que tu utilises ou que tu aimerais construire. Pour chaque chiffre, note l'hypothèse qui le justifie, même si elle reste approximative : une estimation imparfaite mais expliquée se corrige facilement, alors qu'un nombre posé sans justification ne se discute même pas.

## À retenir

1. On décrit un besoin en partant des personnes et de leurs actions, puis en les traduisant en questions posées aux données.
2. Un ordre de grandeur accompagné de ses hypothèses suffit pour estimer les lectures, les écritures et le volume, qui restent souvent bien plus modestes qu'on ne l'imagine.
3. Peu de données exigent une cohérence forte ou un fonctionnement hors connexion, mais ce sont elles qui transforment le plus l'architecture.
