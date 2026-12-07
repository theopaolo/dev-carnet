---
title: "Décrire un besoin"
order: 3
niveau: fondamental
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
---

# Décrire un besoin

**Question du chapitre : quelles questions ton application posera-t-elle à ses données ?**

Avant de choisir une base, il faut savoir ce qu'on va lui demander. Ce chapitre t'aide à résumer ton besoin en une fiche courte : qui utilise l'application, quelles questions reviennent le plus, dans quels volumes et sous quelles contraintes.

## Partir des personnes et de leurs actions

Une base ne sert pas à "stocker des données" dans l'abstrait : elle répond à des personnes qui font des actions précises. Commence par lister qui utilise l'application et ce que chacun y fait.

Pour **La Fabrique**, trois profils suffisent :

- Un **membre** crée un projet, rejoint un projet existant et consulte ses contributions.
- Un **visiteur** parcourt les projets publics et cherche un projet par mot-clé.
- L'**équipe d'animation** suit le nombre de projets actifs chaque mois.

Traduis ensuite chaque action en question posée aux données. "Consulter ses contributions" devient "lister les projets auxquels ce membre contribue, avec son rôle". "Suivre les projets actifs" devient "compter les projets actifs par mois".

Les *user stories* sont un outil très pratique pour faire ce travail (un cours [Stories et backlog](/stories-backlog/) est disponible si tu veux approfondir). Limite-toi à cinq à huit questions essentielles : au-delà, la comparaison devient difficile.

## Compter les lectures et les écritures

Une **lecture** consulte des données sans les modifier. Une **écriture** en ajoute, en modifie ou en supprime. Selon l'application, l'équilibre entre les deux change du tout au tout.

Prenons **La Fabrique** avec des ordres de grandeur simples : 200 membres qui ouvrent 30 pages par jour font environ 6 000 lectures quotidiennes. S'ils font 2 modifications par jour, cela représente 400 écritures, soit environ 15 lectures pour 1 écriture.

À l'inverse, une messagerie instantanée écrit beaucoup pour peu de lecteurs par message. Un capteur qui envoie une mesure toutes les dix secondes écrit en continu, alors qu'on ne lit ses données que ponctuellement pour calculer des moyennes.

Ce rapport oriente directement les choix techniques : une base qui lit beaucoup profite des index et des caches, tandis qu'une base qui écrit beaucoup doit limiter tout ce qui ralentit les écritures, à commencer par les index.

Inutile de viser un chiffre exact : seul l'**ordre de grandeur** compte (des centaines, des milliers ou des millions d'opérations par jour).

## Estimer le volume

Le volume total de données est souvent bien plus petit qu'on ne l'imagine.

Dans La Fabrique, une ligne de contribution contient deux identifiants, un rôle et une date. Même en comptant large avec 100 octets par ligne, 10 000 contributions pèsent 1 mégaoctet. En triplant ce chiffre pour les index et le fonctionnement interne de la base, on reste autour de 3 mégaoctets, soit moins qu'une photo de téléphone.

Comparons avec 50 capteurs de température qui envoient une mesure de 30 octets toutes les 10 secondes : cela fait environ 158 millions de mesures par an, soit 4,7 gigaoctets par an.

Ces deux exemples tiennent encore sur un ordinateur portable. Les vrais problèmes de volume, qui demandent plusieurs serveurs, commencent plutôt à partir de plusieurs milliers de gigaoctets. Tant que tu restes sous quelques gigaoctets, le volume ne devrait pas dicter ton choix.

Pour les **fichiers** (images, vidéos, PDF), on les stocke presque toujours hors de la base, dans un espace dédié, et la base ne garde que leur adresse.

## Savoir ce que veut dire "à jour"

Quand une donnée change, combien de temps peut-on afficher l'ancienne version sans que ce soit gênant ?

- Le **nombre de vues** d'un projet peut avoir une minute de retard sans problème.
- La **liste des projets** peut avoir quelques secondes de retard.
- La **dernière place** d'un concert, elle, ne peut pas être vendue deux fois : tout le monde doit voir la même disponibilité au même instant.

Cette exigence s'appelle la **cohérence**. Une cohérence forte coûte cher, car toutes les copies d'une donnée doivent se synchroniser avant de répondre. Accepter un léger décalage permet au contraire d'utiliser des caches qui répondent plus vite.

Repère simplement les quelques données qui exigent une cohérence forte : un stock, un solde bancaire, une réservation ou un vote. Pour le reste, un léger retard est généralement acceptable.

## Prévoir l'absence de réseau

L'application doit-elle fonctionner sans connexion ? Pense à une appli de notes dans le métro, à un outil de chantier dans un sous-sol ou à un formulaire rempli en zone blanche.

Si oui, une partie des données doit vivre sur l'appareil et se synchroniser au retour du réseau, ce qui change beaucoup l'architecture (nous y reviendrons dans le chapitre sur le local-first). Sinon, la question reste utile pour prévoir ce que l'utilisateur voit pendant le chargement ou en cas de coupure brève.

## Lister les contraintes

Une contrainte élimine des options d'entrée, alors qu'un critère sert à départager celles qui restent. Quatre contraintes reviennent souvent :

- **Les données personnelles** : noms, e-mails ou données de santé sont encadrés par le [RGPD](/rgpd/) (hébergement, durée de conservation, suppression).
- **Le budget** : un service gratuit au démarrage peut devenir cher dès que le trafic augmente.
- **Les compétences de l'équipe** : choisir une base que personne ne connaît ajoute du temps d'apprentissage.
- **L'hébergement imposé** : une école, une entreprise ou un client peut exiger un serveur précis ou un hébergement en Europe.

## Résumer le besoin dans une fiche

Voici la fiche complète pour La Fabrique :

| Rubrique | La Fabrique |
| --- | --- |
| Personnes et actions | Membres qui créent et rejoignent des projets, visiteurs qui les parcourent et cherchent, équipe d'animation qui suit l'activité |
| Questions principales | Afficher la fiche d'un projet, lister les contributions d'un membre, chercher un projet par mot-clé, compter les projets actifs par mois |
| Lectures et écritures | Environ 6 000 lectures et 400 écritures par jour (15 pour 1) |
| Volume | Quelques mégaoctets sur plusieurs années, hors images |
| Cohérence forte | Un membre ne doit pas contribuer deux fois au même projet |
| Hors connexion | Non nécessaire |
| Contraintes | Adresses e-mail (données personnelles), petit budget, équipe qui connaît SQL |

## Exercice

Remplis la même fiche pour une application que tu utilises ou que tu aimerais créer. Pour tes estimations, indique rapidement ton calcul de départ (par exemple "200 utilisateurs × 10 pages par jour") : même approximatif, c'est beaucoup plus facile à ajuster ensuite qu'un chiffre posé sans contexte.

## À retenir

1. On décrit un besoin en partant des utilisateurs et de leurs actions, puis en les traduisant en cinq à huit questions clés.
2. Un simple ordre de grandeur suffit pour estimer les lectures, les écritures et le volume, qui restent souvent bien plus modestes qu'on ne le pense.
3. Peu de données exigent une cohérence forte ou un mode hors connexion, mais ce sont elles qui pèsent le plus sur l'architecture.
