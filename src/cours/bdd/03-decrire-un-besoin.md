---
title: "Décrire un besoin"
order: 3
publishedAt: "2026-12-06"
updatedAt: "2026-12-06"
---

# Décrire un besoin

**Question du chapitre : quelles questions ton application posera-t-elle à ses données ?**

Pour choisir une base, il faut d'abord savoir ce qu'on va lui demander. Ce chapitre donne une méthode pour décrire ce besoin : qui utilise les données, combien de fois on lit et on écrit, quel volume on stocke, ce que veut dire "à jour" et ce qui se passe sans réseau. À la fin, tu remplis une fiche de besoin pour ton cas. Le [chapitre sur les familles de bases](/bdd/04-familles-de-bases/) s'appuie directement sur cette fiche.

| Section | Niveau | Durée indicative |
| --- | --- | --- |
| Partir des personnes et de leurs actions | fondamental | 10 min |
| Compter les lectures et les écritures | fondamental | 10 min |
| Estimer le volume | fondamental | 10 min |
| Savoir ce que veut dire "à jour" | fondamental | 10 min |
| Prévoir l'absence de réseau | fondamental | 5 min |
| Lister les contraintes | fondamental | 5 min |
| Remplir la fiche de besoin | fondamental | 20 min |

La version complète dure environ 1 h 10. Le calcul est le suivant : quatre sections de 10 minutes font 40 minutes, deux sections de 5 minutes en font 10, et la fiche en ajoute 20. 40 plus 10 plus 20 font 70 minutes.

## Partir des personnes et de leurs actions

Une base ne sert pas à "stocker des données" en général. Elle répond à des personnes qui font des actions précises. Commence donc par lister qui utilise l'application et ce que chacun fait.

Pour l'Atelier :

- Un **membre** crée un projet, rejoint un projet existant et consulte ses contributions.
- Un **visiteur** parcourt les projets publics et cherche un projet par mot-clé.
- Une **personne qui anime l'Atelier** regarde combien de projets sont actifs chaque mois.

Chaque action se traduit ensuite en une question posée aux données. "Consulter ses contributions" devient : "lister les projets auxquels ce membre contribue, avec son rôle". "Regarder les projets actifs" devient : "compter les projets actifs par mois".

Si ton projet a déjà des user stories, elles sont un bon point de départ. Le cours [Stories et backlog](/stories-backlog/) explique comment les écrire. Garde les cinq à huit questions les plus fréquentes ou les plus importantes. Une liste de trente questions rend la comparaison illisible.

## Compter les lectures et les écritures

Une **lecture** consulte des données sans les modifier. Une **écriture** ajoute, modifie ou supprime des données. La plupart des applications lisent beaucoup plus qu'elles n'écrivent, mais pas toutes.

Faisons une estimation pour l'Atelier, avec des hypothèses volontairement simples. L'Atelier a 200 membres. Chacun ouvre en moyenne 30 pages par jour, et chaque page fait une lecture. Cela donne 200 fois 30, soit 6 000 lectures par jour. Chaque membre fait en moyenne 2 modifications par jour. Cela donne 200 fois 2, soit 400 écritures par jour. En divisant 6 000 par 400, on obtient 15 : l'Atelier fait environ 15 lectures pour 1 écriture.

Une application de chat en direct a un profil très différent : chaque message envoyé est une écriture, et il est lu par quelques personnes seulement. Un capteur qui envoie une mesure toutes les dix secondes écrit sans arrêt, et on ne lit ses données que de temps en temps pour faire des moyennes.

Ce rapport oriente le choix. Une application qui lit beaucoup profite d'index et de caches. Une application qui écrit beaucoup doit éviter tout ce qui ralentit les écritures, et les index en font partie.

Les nombres exacts importent peu. Ce qui compte, c'est l'**ordre de grandeur** : des centaines, des milliers ou des millions d'opérations par jour. Écris toujours tes hypothèses à côté du résultat, pour qu'on puisse les corriger.

## Estimer le volume

Le volume est la quantité de données stockées. Il est souvent beaucoup plus petit qu'on ne l'imagine.

Reprenons l'Atelier. Une ligne de contribution contient deux identifiants, un rôle et une date. Comptons large : 100 octets par ligne. Avec 10 000 contributions, on obtient 10 000 fois 100, soit 1 000 000 d'octets, c'est-à-dire 1 mégaoctet. Même en multipliant par trois pour tenir compte des index et de l'organisation interne de la base, on reste autour de 3 mégaoctets. Une photo prise avec un téléphone pèse souvent davantage.

Comparons avec 50 capteurs de température qui envoient une mesure toutes les 10 secondes. Un capteur envoie 6 mesures par minute. Il en envoie donc 6 fois 60, soit 360 par heure, puis 360 fois 24, soit 8 640 par jour. Les 50 capteurs envoient 8 640 fois 50, soit 432 000 mesures par jour. Sur une année, cela fait 432 000 fois 365, soit 157 680 000 mesures. Avec 30 octets par mesure, on obtient environ 4,7 milliards d'octets, c'est-à-dire 4,7 gigaoctets par an.

Ces deux exemples tiennent encore sur un ordinateur portable. Les problèmes de "grosses données", qui demandent plusieurs serveurs, commencent en général bien au-delà, avec des milliers de gigaoctets. Si ton estimation reste en dessous de quelques gigaoctets, la question du volume ne devrait pas guider ton choix.

Pense aussi aux **fichiers**. Les images, les vidéos et les documents se rangent rarement dans la base elle-même. On les stocke à part, et la base garde seulement leur adresse.

## Savoir ce que veut dire "à jour"

Quand une donnée change, combien de temps peut-on accepter d'afficher l'ancienne version ? La réponse dépend de la donnée.

- Le **nombre de vues** d'un projet peut avoir une minute de retard. Personne ne sera gêné.
- La **liste des projets** d'un visiteur peut avoir quelques secondes de retard.
- La **dernière place** d'un concert ne peut pas être vendue deux fois. Ici, toutes les personnes qui achètent doivent voir la même valeur au même instant.

Cette exigence s'appelle la **cohérence**. Une exigence forte coûte cher, parce qu'elle oblige les différentes copies d'une donnée à se mettre d'accord avant de répondre. Une exigence faible permet d'utiliser des caches et des copies qui répondent plus vite. Le chapitre 6 explique ce compromis en détail.

Pour ta fiche, repère les quelques données qui demandent une cohérence forte. Il y en a en général peu : un stock, un solde, une réservation, un vote. Pour tout le reste, un léger retard est acceptable.

## Prévoir l'absence de réseau

L'application doit-elle fonctionner sans connexion ? Pense à un carnet de notes utilisé dans le métro, à une application de chantier dans un sous-sol ou à un formulaire rempli dans une zone sans réseau.

Si la réponse est oui, une partie des données doit vivre sur l'appareil de la personne, et il faudra synchroniser les modifications au retour du réseau. Ce besoin change profondément l'architecture. Le chapitre 7 lui est consacré.

Même sans travail hors connexion, se poser la question aide à décider ce que la personne voit pendant que le serveur répond.

## Lister les contraintes

Une contrainte élimine des options, alors qu'un critère sert à comparer celles qui restent. Le cours d'architecture logicielle explique comment [éliminer les options incompatibles](/architecture-logicielle/04-criteres/#eliminer-les-options-incompatibles-puis-comparer) avant de comparer les autres. Pour les données, les contraintes les plus courantes sont les suivantes :

- **Les données personnelles.** Si tu stockes des noms, des adresses ou des données de santé, le RGPD impose des règles sur l'hébergement, la durée de conservation et l'effacement. Le cours [RGPD](/rgpd/) les présente.
- **Le budget.** Un service hébergé gratuit au début peut devenir payant au-delà d'un certain volume.
- **Les compétences de l'équipe.** Une base que personne ne connaît coûte du temps d'apprentissage.
- **L'hébergement imposé.** Une école ou un client peut exiger un serveur précis ou un hébergement en Europe.

## Remplir la fiche de besoin

Voici la fiche remplie pour l'Atelier. Elle tient en une page, et c'est voulu : elle doit pouvoir se relire en deux minutes.

| Rubrique | Atelier |
| --- | --- |
| Personnes et actions | Membres qui créent et rejoignent des projets, visiteurs qui parcourent et cherchent, animation qui suit l'activité |
| Questions principales | Afficher la fiche d'un projet. Lister les contributions d'un membre. Chercher un projet par mot-clé. Compter les projets actifs par mois. |
| Lectures et écritures | Environ 6 000 lectures et 400 écritures par jour, soit 15 lectures pour 1 écriture |
| Volume | Quelques mégaoctets sur plusieurs années, hors images des projets |
| Données à cohérence forte | Aucune vraiment critique. Un même membre ne doit pas contribuer deux fois au même projet. |
| Hors connexion | Non nécessaire |
| Contraintes | Adresses e-mail des membres, donc données personnelles. Petit budget. Équipe qui connaît SQL. |

Remplis la même fiche pour ton cas. Pour chaque nombre, écris l'hypothèse qui le justifie, même si elle est approximative. Une estimation fausse mais expliquée se corrige facilement. Un nombre sans explication ne se discute pas.

## À retenir

1. On décrit un besoin en partant des personnes et de leurs actions, puis en les traduisant en questions posées aux données.
2. Un ordre de grandeur accompagné de ses hypothèses suffit pour les lectures, les écritures et le volume, qui sont souvent plus petits qu'on ne le croit.
3. Peu de données demandent une cohérence forte ou un fonctionnement hors connexion, mais celles qui en demandent changent l'architecture.
