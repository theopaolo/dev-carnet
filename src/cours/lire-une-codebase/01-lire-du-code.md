---
title: 'Lire du code'
order: 1
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Lire du code

Les développeurs et développeuses passent près de 60 % de leur temps à comprendre du code, et bien moins à en écrire (Xia et al., "Measuring Program Comprehension", _IEEE Transactions on Software Engineering_, 2018).

Dans _The Programmer's Brain_ (2021), Felienne Hermans distingue trois sources de confusion quand on lit du code :

1. La **syntaxe** ou un **concept** inconnus : il manque une connaissance en mémoire à long terme.
2. Ce que fait **un bout de code** : trop d'informations à tenir en même temps dans la mémoire à court terme.
3. L'**exécution globale** : la mémoire de travail sature.

Nommer le type de confusion indique quoi faire : chercher dans la doc, noter sur papier, ou zoomer sur un bloc plus petit.

[Programmers_brain.pdf](/ressources/lire-une-codebase/files/019e683b-91d4-728f-b60b-b102c6e0c100/Programmers_brain.pdf)

## Relire son vieux code

Reprendre un projet écrit il y a quelques mois demande presque autant d'effort que lire le code de quelqu'un d'autre, car les détails, les évidences du moment et les raisons des décisions se sont effacés.

Pour relire ton code avec un regard critique, suis quatre étapes : **cartographier**, **repérer les beacons**, **lire en surface** et **modifier pour comprendre**.

### Cartographier

Avant de chercher des problèmes, parcours les fichiers sans toucher au code, le temps de te souvenir. Pose-toi ces questions :

- Qu'est-ce que cette appli fait, en une phrase ?
- De quelle fonctionnalité tirais-tu le plus de fierté ?
- Qu'est-ce que tu savais ne pas avoir eu le temps de faire correctement ?

La dernière question donne souvent la réponse la plus honnête, car elle mène directement aux *smells* à traiter en premier.

Parcours le projet dans cet ordre : **arborescence**, **README**, **package.json et imports**, puis **point d'entrée**.

### Repérer les beacons

Les *beacons* (balises) sont des identifiants, noms de fonctions, de variables ou de classes, qui signalent l'intention du code. Ce sont les premières prises de sens dans une codebase inconnue.

Cherche d'abord les fonctions et variables dont le nom dit clairement ce qu'elles font, car elles servent de points d'appui. Note ce que tu crois comprendre, puis vérifie ensuite.

Repère aussi les endroits où le nom ne dit rien, comme `data`, `val`, `tmp` ou `handleClick2` : ce sont tes premières cibles.

### Lire en surface avant de lire en profondeur

Lis une fonction, note ce que tu penses qu'elle fait, puis passe à la suivante. Ne descends pas dans les dépendances avant d'avoir vu l'ensemble.

L'erreur classique consiste à entrer dans une fonction, puis dans ses dépendances, puis dans les dépendances de ces dépendances, jusqu'à perdre le fil.

### Modifier pour mieux comprendre

Renomme une variable floue, simplifie une condition, supprime du code mort. Ces petits gestes aident à s'approprier le code autant qu'à l'améliorer. Si tu casses quelque chose, Git te ramène au dernier commit.
