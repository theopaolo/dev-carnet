---
title: 'Refactoriser'
order: 3
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Refactoriser

## Quand refactoriser

_Traduit et adapté de [Refactoring.Guru](https://refactoring.guru/refactoring/when)._

**La règle de trois**

1. La première fois que tu fais quelque chose, fais-le simplement fonctionner.
2. La deuxième fois que tu fais quelque chose de similaire, tu râles intérieurement de devoir te répéter, mais tu fais quand même pareil.
3. La troisième fois que tu fais encore la même chose, commence à refactoriser.

### Quand tu ajoutes une fonctionnalité

Le refactoring aide aussi à comprendre le code écrit par d'autres. Si tu dois travailler sur du code confus, commence par le refactoriser, car un code propre se comprend plus vite et facilite ensuite l'ajout de nouvelles fonctionnalités. Tu l'améliores ainsi pour toi comme pour les personnes qui l'utiliseront après toi.

### Quand tu corriges un bug

Les bugs dans le code se comportent comme les insectes dans la vraie vie : ils vivent dans les endroits les plus sombres et les plus encombrés. Quand tu nettoies ton code, les erreurs finissent souvent par apparaître d'elles-mêmes.

Les managers apprécient aussi ce refactoring continu, parce qu'il évite d'avoir à prévoir plus tard des tâches dédiées uniquement au nettoyage.

### Pendant une code review

La code review est parfois la dernière occasion de remettre le code au propre avant qu'il ne soit rendu public.

L'idéal est de faire ce type de review en binôme avec l'auteur ou l'autrice du code, car cela permet de corriger rapidement les problèmes simples et d'estimer le temps nécessaire pour traiter les plus complexes.

[Faire une revue de code constructive](/lire-une-codebase/05-revue-constructive/)

### Conseils génériques

**Ne pas tout réparer.** Face à beaucoup de problèmes, choisis-en un, corrige-le, commite, puis passe au suivant.

**Cartographier d'abord.** Lire le code dans le désordre, sans avoir vu la structure d'ensemble, t'embrouille pour rien.

**Vérifier ses modifications.** Avant chaque changement, demande-toi comment tu sauras que le programme fonctionne toujours, et teste le cas d'usage à la main avant et après.
