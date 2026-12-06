---
title: 'Prendre en main Figma'
order: 9.5
niveau: fondamental
publishedAt: "2026-11-30"
updatedAt: "2026-12-06"
---

# Prendre en main Figma

**Question du chapitre : comment construire un premier écran dans Figma avec des frames et l'auto layout ?**

Vos [wireframes](/ux-ui/09-zoning-et-wireframes/#les-wireframes) de la fiche atelier se dessinent dans Figma. Cette page présente l'interface, les frames et l'auto layout, puis vous fait construire une première fiche en gris avec un bouton qui s'adapte à son libellé.

## Les outils de Figma

Figma permet de dessiner et de relier des écrans dans le navigateur. Plusieurs personnes peuvent modifier le même fichier en même temps. Nommez les calques et réutilisez les styles et les composants : vous retrouverez plus facilement un élément à corriger ou à reproduire en code.

Ce cours suit l'interface de Figma en anglais. Les libellés cités entre guillemets, comme "Share" ou "Fill", sont ceux que vous verrez à l'écran.

### L'interface

<img src="/ressources/ux-ui/figma-interface.webp" alt="L'interface de Figma avec cinq repères numérotés : 1 le panneau des pages et des calques à gauche, 2 le canvas au centre avec une frame vide, 3 la barre d'outils en bas, 4 le panneau de droite, 5 le bouton Share en haut à droite." width="1200" height="753" loading="lazy">

1. À gauche, le panneau des pages et des calques (*layers*) permet de changer de page et de sélectionner ses éléments.
2. Au centre, le *canvas* est l'espace où vous dessinez vos écrans.
3. En bas, la barre d'outils permet de créer des frames, des formes et du texte.
4. À droite, le panneau affiche les réglages de l'élément sélectionné : dimensions, disposition et couleurs.
5. En haut à droite, "Share" permet de partager le fichier. Le bouton de présentation, en forme de triangle, lance le prototype.

### La barre d'outils

Survolez un outil pour afficher son nom et son raccourci. À droite de la barre, gardez le mode "Design" sélectionné.

<img src="/ressources/ux-ui/figma-barre-outils.webp" alt="La barre d'outils de Figma avec ses raccourcis : Déplacer V, Frame F, Formes R, Plume P, Texte T, Commentaire C, Actions Cmd + K ou Ctrl + K, puis les modes." width="1200" height="303" loading="lazy">

Pour trouver une commande, un plugin ou un composant, ouvrez le menu "Actions" avec `Ctrl + K`, ou `Cmd + K` sur Mac, et tapez ce que vous cherchez : "auto layout", "Contrast"…

### Les pages et les frames

<img src="/ressources/ux-ui/figma-calques.webp" alt="Le panneau de gauche de Figma : le fichier UIUX-semaine, trois pages nommées Composants, Zoning-wireframing et Hi-fi, le message All 3 free pages used, puis les calques de la page ouverte." width="280" height="355" loading="lazy">

Une frame est un cadre qui contient des éléments. Elle peut représenter un écran entier, mais aussi un bouton ou une carte. Avec l'outil Frame (`F`), choisissez un préréglage de téléphone dans le panneau de droite, puis réglez la largeur sur 390 px, la largeur utilisée dans ce cours. Nommez cette frame "Fiche atelier".

Une page regroupe plusieurs frames. Avec un compte gratuit, un fichier rangé dans une équipe compte au plus trois pages, comme l'indique la [documentation de Figma pour les développeurs](https://developers.figma.com/docs/plugins/api/properties/figma-createpage/). Le fichier de la capture les utilise pour les composants, les wireframes et la maquette. Une section (`Maj + S`) permet de regrouper les écrans d'une même étape au sein d'une page.

Chaque élément a son calque dans le panneau de gauche. Nommez-le "Bouton réserver" plutôt que "Rectangle 12".

### La grille

Une grille de colonnes donne des repères pour aligner les éléments. Pour l'exercice sur téléphone, partez de 4 colonnes, avec 24 px de marge de chaque côté et 16 px de gouttière (*gutter*) entre les colonnes. Alignez les textes et les boutons à l'intérieur de ces marges.

Figma appelle ces repères des *layout guides*, anciennement *layout grids*. Sélectionnez la frame, cliquez sur "+" dans la section "Layout guide" du panneau de droite, puis choisissez des colonnes dans ses réglages. Les colonnes apparaissent en transparence sur la frame. Reprenez les mêmes réglages sur les autres écrans.

### L'auto layout

Si vous posez un texte sur un rectangle, allonger le libellé ne redimensionne pas le fond du bouton. L'auto layout (`Maj + A`) organise les éléments dans une frame. Avec une largeur réglée sur "Hug", cette frame s'adapte au texte et conserve l'espace prévu autour.

<img src="/ressources/ux-ui/figma-bouton-auto-layout.webp" alt="Deux boutons &quot;Réserver une séance d'essai&quot;. Sans auto layout, le libellé dépasse du rectangle orange. Avec l'auto layout, le fond orange entoure tout le texte et la frame indique Hug × 44." width="1200" height="295" loading="lazy">

Les réglages sont dans la section "Layout" du panneau de droite.

<img src="/ressources/ux-ui/figma-auto-layout-reglages.webp" alt="Le panneau de droite de Figma avec quatre repères : 1 le bouton d'auto layout en haut de la section Layout, 2 les choix de Flow, 3 le champ de largeur W, 4 le bouton pour créer un composant en haut du panneau." width="300" height="636" loading="lazy">

1. Le bouton en haut de "Layout" ajoute l'auto layout, comme le raccourci `Maj + A`.
2. "Flow" règle la disposition : en colonne, en ligne ou en grille. Le premier choix revient au placement libre, sans auto layout.
3. Les menus "W" (largeur) et "H" (hauteur) règlent les dimensions. Les options "Fixed", "Hug" et "Fill" sont expliquées ci-dessous.
4. Ce bouton crée un composant réutilisable. Son raccourci est `Ctrl + Alt + K`, ou `Cmd + Option + K` sur Mac.

Une fois l'auto layout ajouté, de nouveaux champs apparaissent : l'espacement entre les éléments (*gap*), le *padding* (l'espace intérieur) et l'alignement.

### Fixed, Hug, Fill

La largeur et la hauteur se règlent séparément. Les options disponibles dépendent de l'élément sélectionné et de la frame qui le contient.

<img src="/ressources/ux-ui/figma-fixed-hug-fill.webp" alt="Trois cartes avec les boutons Réserver et Voir la fiche. En Fixed, les deux boutons ont la même largeur. En Hug, chaque bouton suit son libellé. En Fill, les boutons prennent toute la largeur de la carte." width="1200" height="260" loading="lazy">

| Réglage | Ce que fait l'élément | Exemple |
| --- | --- | --- |
| Fixed | Il garde la dimension choisie. | Un écran de 390 px de large |
| Hug | La frame en auto layout s'ajuste à son contenu et à son padding. | Un bouton qui s'élargit avec son libellé |
| Fill | Il occupe l'espace disponible dans la frame parente en auto layout. | Un bouton qui remplit la largeur intérieure d'une carte |

### Des espacements réguliers

Utilisez quelques valeurs d'espacement et répétez-les sur les écrans. Pour commencer : 8 px entre un libellé et son champ, 16 px entre deux champs, 24 px autour du contenu d'une carte et 32 px entre deux sections.

<img src="/ressources/ux-ui/figma-padding-bouton.webp" alt="Un bouton Réserver avec 12 px de padding en haut et en bas et 24 px à gauche et à droite." width="351" height="139" loading="lazy">

Pour ce bouton, essayez 12 px de padding en haut et en bas, et 24 px sur les côtés. Visez une hauteur d'au moins 44 px, la taille de cible que recommande le [critère WCAG 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) (niveau AAA) pour un doigt ou un pointeur. Vérifiez ensuite le résultat à la taille d'un téléphone.

Les frames en auto layout peuvent s'emboîter, comme les `div` en HTML : une frame pour le bouton, une autre pour la ligne de boutons, puis une pour la section qui les contient.

### Le défi de l'auto layout

Combien d'auto layouts contient cet écran : 1, 7, 10 ou 23 ?

<img src="/ressources/ux-ui/figma-defi-auto-layout.webp" alt="Écran de téléphone d'une boutique : bouton retour, recherche et panier, photo d'une basket, nom et prix, grille de neuf tailles, bouton favori et bouton Ajouter au panier." width="300" height="641" loading="lazy">

<details>
<summary>Voir la réponse</summary>

Cette version en contient 23. Les pointillés montrent les frames et leur emboîtement dans les différentes parties de l'écran :

1. L'en-tête : le retour, la recherche et le panier.
2. La photo, puis le nom et le prix.
3. Chaque taille, chaque ligne de tailles, la grille.
4. La barre du bas : le favori et le panier.
5. L'écran entier, qui contient tout le reste.

<img src="/ressources/ux-ui/figma-defi-auto-layout-reponse.webp" alt="Le même écran avec des pointillés de couleur autour de chaque auto layout, emboîtés les uns dans les autres." width="300" height="644" loading="lazy">

Pour construire le vôtre, réglez d'abord un bouton. Placez-le ensuite dans une carte, puis la carte dans l'écran.

</details>

### Les raccourcis

| Outil | Raccourci | Pour quoi faire |
| --- | --- | --- |
| Frame | F | Créer un écran. Choisissez un format téléphone ou ordinateur dans le panneau de droite. |
| Rectangle | R | Dessiner une zone ou une image |
| Texte | T | Écrire les titres, les libellés et les boutons |
| Auto layout | Maj + A | Empiler des éléments avec un espace régulier |
| Composant | Ctrl + Alt + K, ou Cmd + Option + K sur Mac | Réutiliser un élément, comme un bouton ou une carte |
| Section | Maj + S | Ranger les écrans par étape |
| Actions | Ctrl + K, ou Cmd + K sur Mac | Chercher une commande, un plugin ou un composant |

## Exercice

1. Ouvrez votre fichier de projet dans Figma. Si vous n'en avez pas, créez un fichier de design nommé "MJC des Tilleuls, votre prénom".
2. Avec l'outil Frame (`F`), créez un écran au format téléphone. Nommez-le "Fiche atelier".
3. Avec Rectangle (`R`) et Texte (`T`), placez les grandes zones de la fiche atelier, en suivant votre [zoning](/ux-ui/09-zoning-et-wireframes/#le-zoning-1) si vous en avez dessiné un. Ajoutez le nom de l'atelier, une description et le texte "Réserver une séance d'essai".
4. Sélectionnez le texte du bouton et appliquez l'auto layout (`Maj + A`). Réglez la largeur sur "Hug". Ajoutez un fond gris dans "Fill" et du padding autour du texte dans "Layout".
5. Changez le libellé du bouton : sa frame doit s'adapter au texte. Renommez vos éléments dans le panneau des calques pour les retrouver.

Rendu : une fiche atelier en gris, avec un bouton qui s'adapte à son libellé. Gardez ce fichier pour [les wireframes](/ux-ui/09-zoning-et-wireframes/#les-wireframes).

## Pour aller plus loin

- [Guide de l'auto layout](https://help.figma.com/hc/fr/articles/360040451373-Guide-de-l-auto-layout), aide de Figma.
- [What is a wireframe and how to make one](https://penpot.app/blog/what-is-a-wireframe-and-how-to-make-one/), Penpot, l'équivalent libre de Figma. En anglais.

## À retenir

1. Dans Figma, une frame est un cadre qui contient des éléments et qui peut représenter un écran entier, un bouton ou une carte.
2. L'auto layout organise les éléments d'une frame, et le réglage "Hug" permet à un bouton de s'adapter à la longueur de son libellé.
3. Les réglages "Fixed", "Hug" et "Fill" de Figma décident si un élément garde la dimension choisie, s'ajuste à son contenu ou occupe l'espace disponible dans sa frame parente.
