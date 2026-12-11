---
title: "Construire un mini-framework"
order: 1
publishedAt: "2026-10-15"
updatedAt: "2026-11-30"
atelier: true
summary: "Écrire un petit framework d'interface en TypeScript, un pattern orienté objet par chapitre, pour reconnaître ensuite les mécanismes de React, Vue ou Svelte."
---

# Construire un mini-framework

Vous allez construire un petit framework d'interface d'environ 130 lignes, en TypeScript, pour l'application de réservation d'ateliers. Chaque chapitre corrige une limite du précédent avec un pattern de programmation orientée objet. À la fin, vous reconnaîtrez dans React, Vue, Svelte ou Angular les mécanismes que vous avez écrits.

## Avant de commencer

L'atelier met en pratique le cours [POO, design patterns et frameworks](/poo-patterns-frameworks/). Lisez d'abord ces chapitres :

- [Les bases de la POO](/poo-patterns-frameworks/01-fondations/), pour les classes, l'encapsulation et la composition
- [Observer](/poo-patterns-frameworks/03-observer/), sur lequel reposent le store et les signaux
- [Bibliothèque, framework et inversion de contrôle](/poo-patterns-frameworks/08-frameworks/), qui explique qui appelle le code de l'application

Il faut aussi Node.js 24 et npm, pour créer un projet [Vite](https://vite.dev/guide/).

## Chapitres

Les chapitres font évoluer les mêmes fichiers et se suivent dans l'ordre.

1. [Monter une première interface](/mini-framework/01-monter/) : le navigateur déclenche les actions, et une fonction `monter` installe la page.
2. [Un état observé et un rendu naïf](/mini-framework/02-etat/) : un store fondé sur Observer relie les données à l'affichage. Le rendu par `innerHTML` révèle trois défauts.
3. [Composants en fonctions ou en classes](/mini-framework/03-composants/) : découper l'interface et comparer deux façons de donner un cycle de vie, avec les Web Components et Template Method.
4. [Des signaux qui s'abonnent seuls](/mini-framework/04-signaux/) : le framework observe les données lues pendant un calcul.
5. [Monter et nettoyer](/mini-framework/05-nettoyage/) : rattacher les abonnements à la durée de vie de la vue.
6. [Fournir les services](/mini-framework/06-injection/) : séparer les composants du choix des objets qu'ils utilisent, avec l'injection de dépendances.
7. [Comparer avec les frameworks réels](/mini-framework/07-bilan/) : situer le DOM virtuel et la compilation par rapport aux mécanismes construits.

Le [corrigé final](/ressources/poo-patterns-frameworks/mini-framework/src/framework.ts) rassemble le framework obtenu à la fin du chapitre 6. Le dossier [`mini-framework`](/ressources/poo-patterns-frameworks/mini-framework/package.json) contient aussi l'application complète et ses vérifications.
