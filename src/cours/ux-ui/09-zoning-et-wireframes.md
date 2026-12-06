---
title: 'Le zoning et les wireframes'
order: 9
niveau: fondamental
publishedAt: "2026-09-27"
updatedAt: "2026-12-06"
---

# Le zoning et les wireframes

**Question du chapitre : quel livrable choisir, du zoning au prototype, pour examiner un choix de conception ?**

Inès ouvre l'appli du snack pour trouver un repas à moins de 7 €. Pour concevoir cet écran, il faut choisir où placer les plats et leurs prix, quelles informations afficher et comment passer une commande.

Le zoning, le wireframe, le mockup et le prototype permettent d'examiner ces choix à différents niveaux de détail. Vous allez les distinguer, puis dessiner le zoning et les wireframes de votre projet MJC.

## Du besoin UX aux écrans de la MJC

Reprenez le [brief](/ux-ui/04-brief-et-entretiens/), le [persona](/ux-ui/05-persona/) et les [user stories](/ux-ui/06-user-stories/). Ils précisent les règles du service, les besoins à traiter et les résultats à vérifier.

Distinguez une page et ses états : la confirmation peut s'afficher dans le formulaire, sans créer une page dans le sitemap. Le [schéma d'enchaînement](/ux-ui/10-user-flow-sequence-uml/) montre comment passer d'un écran ou d'un état à l'autre.

Pour la story "En tant que mineur, je veux réserver une séance afin de découvrir une activité", le brief impose de permettre la réservation dès 15 ans et d'indiquer l'autorisation parentale à apporter. Le wireframe prévoit ce message, la maquette le rend lisible et le test vérifie qu'il est compris. Un besoin du persona guide la présentation, sans supprimer une règle du brief.

Un test peut vous amener à revoir le contenu ou l'ordre des écrans. Le [style guide et les composants](/ux-ui/13-style-guide-et-composants/) vous aideront ensuite à appliquer les mêmes choix dans le code.

## Du zoning au prototype

Le zoning, le wireframe, le mockup et le prototype sont des livrables : des dessins ou des fichiers que l'on partage pour discuter des choix de conception.

| Livrable | Ce qu'on représente | La question à vérifier |
| --- | --- | --- |
| Zoning | Les grandes zones, avec leur nom et leur place | Où mettre les informations prioritaires ? |
| Wireframe | Les contenus et les éléments interactifs de chaque zone | Que faut-il lire, choisir ou remplir ? |
| Mockup, ou maquette graphique | L'apparence prévue : couleurs, typographie, images | Les éléments sont-ils lisibles et reconnaissables ? |
| Prototype | Les réactions aux actions, simulées sur un parcours | La personne arrive-t-elle à accomplir sa tâche ? |

Dans ce cours, *maquette* désigne la maquette graphique. Le mot peut avoir un sens plus large dans une équipe : précisez si vous attendez un dessin en gris, un écran avec ses styles ou un parcours à essayer.

On peut relier des wireframes pour les tester avant de travailler les couleurs. Si le test révèle qu'une information arrive trop tard, on peut revenir au zoning pour changer sa place.

Avant le zoning, un croquis au crayon suffit souvent pour essayer une idée. Voici le croquis, le zoning et le wireframe de la page d'une voiture électrique :

<img src="/ressources/ux-ui/croquis-zoning-wireframe.webp" alt="Trois versions d'une même page. Le croquis au crayon montre un en-tête, un titre, une voiture, un prix et trois encarts. Le zoning remplace ces éléments par des rectangles gris nommés : en-tête et navigation, titre, contenu de niveau 1, appel à l'action, trois encarts de niveau 2. Le wireframe ajoute les vrais textes, les onglets et les boutons." width="1200" height="382" loading="lazy">

## Le zoning

Le zoning fixe la place des grandes zones d'un écran. On dessine des blocs nommés, avant de détailler leur contenu dans le wireframe.

1. Placez d'abord ce dont la personne a besoin pour décider.
2. Organisez les zones autour des besoins du persona.
3. Dessinez des blocs et nommez-les. Gardez les textes détaillés, les images et les couleurs pour la suite.

Voici le zoning de la page menu du snack, sur téléphone :

```mermaid
block-beta
  columns 1
  a["En-tête"]
  b["Recherche"]
  c["Catégories"]
  d["Liste des plats, avec les prix"]
  e["Bouton Commander"]
```

Le parcours d'Inès a montré qu'elle cherchait le prix du menu étudiant. On prévoit donc de l'afficher dans la liste des plats.

Imaginez deux zonings : dans le premier, une grande présentation du snack repousse la liste des plats en bas. Dans le second, la liste apparaît juste après les catégories. Pour Inès, qui doit choisir pendant sa pause, le second donne plus tôt accès aux prix. Vous pouvez comparer ces deux organisations avec quelques rectangles.

Un autre exemple montre une page d'accueil en zoning, en wireframe puis en prototype. Le bleu repère ici les éléments prévus pour être cliquables. Cette image fixe ne permet pas d'essayer leurs réactions : il faut ouvrir le prototype pour cela.

<img src="/ressources/ux-ui/zoning-wireframe-prototype.webp" alt="Trois écrans côte à côte. Le zoning n'a que des blocs gris et des cercles. Le wireframe ajoute des lignes de texte dans les mêmes blocs. Le prototype colore en bleu les liens et les boutons." width="960" height="600" loading="lazy">

## Le wireframe

Un wireframe, ou *maquette fil de fer*, détaille le contenu des zones : titres, textes, champs et boutons. Dans ce cours, il reste en gris pour concentrer la discussion sur ce que la personne comprend et peut faire.

Vérifiez d'abord si les horaires sont faciles à trouver, les libellés compris et les actions complètes.
Voici le wireframe de la même page :

<div class="diagram">
<div class="wf" role="img" aria-label="Wireframe de la page menu : en-tête Snack du coin avec le lien Panier, champ de recherche, trois catégories, trois plats avec image, nom et prix, bouton Commander.">
<div class="wf-bar"><strong>Snack du coin</strong><span>Panier</span></div>
<div class="wf-field">Chercher un plat</div>
<div class="wf-chips"><span>Kebab</span><span>Tacos</span><span>Soda</span></div>
<div class="wf-row"><i></i><span>Menu étudiant</span><b>6,50 €</b></div>
<div class="wf-row"><i></i><span>Tacos poulet</span><b>7 €</b></div>
<div class="wf-row"><i></i><span>Assiette falafel</span><b>8 €</b></div>
<div class="wf-btn">Commander</div>
</div>
</div>

Un rectangle barré d'une croix remplace une image.

Le zoning disait "Liste des plats, avec les prix". Le wireframe écrit "Menu étudiant, 6,50 €". Inès peut maintenant comparer ce prix à son budget. Le libellé "Commander" indique l'action proposée.

Le dessin laisse toutefois une décision ouverte : comment sélectionner un plat avant de commander ? Le wireframe doit trancher entre un bouton "Ajouter" sur chaque ligne et une fiche de plat qui permet de choisir. Une annotation note le comportement retenu. Un bouton dessiné indique une action possible, mais ne la fait pas encore fonctionner.

Un wireframe peut aussi se dessiner à la main. Sur ces deux écrans d'une appli de commandes, les croix marquent les images et des vagues remplacent les paragraphes. Les titres et les boutons gardent leurs vrais mots : "Cancel", "Accept".

<img src="/ressources/ux-ui/wireframe-papier.webp" alt="Deux écrans de téléphone dessinés à la main. La liste des commandes montre des images barrées, des noms et des prix. La fiche d'une commande montre une grande image, un prix, les boutons Cancel et Accept et des lignes ondulées à la place du texte." width="768" height="604" loading="lazy">

### Basse et haute fidélité

La fidélité désigne le degré de ressemblance avec le produit prévu. L'apparence, les contenus et les interactions peuvent avoir des niveaux de détail différents. Un croquis simple peut ainsi contenir des textes réalistes.

| Représentation | Ce qu'elle permet d'examiner |
| --- | --- |
| Croquis ou wireframe peu détaillé | L'ordre des contenus et les actions proposées |
| Wireframe détaillé | Les textes, les dimensions et les différents états d'un écran |
| Maquette graphique | Le rendu des contenus avec les couleurs, les polices et les images prévues |

<img src="/ressources/ux-ui/basse-haute-fidelite.webp" alt="Le même écran d'envoi de colis en trois versions. En basse fidélité, les logos des transporteurs sont des rectangles barrés. En haute fidélité, les vrais logos et prix apparaissent. Le design final ajoute la couleur bleue de la marque et des étiquettes colorées." width="1200" height="304" loading="lazy">

Dans cette illustration, *haute fidélité* désigne le wireframe plus détaillé du milieu. Le niveau de détail visuel ne dit pas si un écran est interactif : une image très soignée peut être statique, et un croquis peut servir à tester un parcours. [Nielsen Norman Group distingue ces dimensions de la fidélité](https://www.nngroup.com/articles/ux-prototype-hi-lo-fidelity/).

Pour l'exercice de ce chapitre, restez en basse fidélité, avec de vrais libellés. Les styles se travaillent dans la [maquette](/ux-ui/14-maquette-et-test/).

### Pourquoi faire des wireframes

- Pour vérifier l'ordre des contenus avant de choisir les couleurs.
- Pour discuter avec le client et les développeurs à partir d'un même dessin.
- Pour déplacer un champ ou une section sans reprendre les styles d'une maquette détaillée.

### Ce qu'on évite

- Les couleurs, les polices décoratives et les photos. On les choisit à l'étape de la maquette.
- Le faux texte *lorem ipsum* dans les titres et les boutons. Écrivez les vrais libellés : "Commander" dit ce que fait le bouton.
- Les détails : ombres, arrondis, icônes.

### Pourquoi utiliser du vrai texte

*Lorem ipsum* remplit une surface, mais ne permet pas de vérifier si une personne comprend quoi faire. "Rejoindre la liste d'attente" indique une autre action que "Réserver". Le message sur l'autorisation parentale permet de vérifier si un mineur comprend ce qu'il doit apporter.

Les vrais libellés révèlent aussi les problèmes de longueur : un nom d'atelier peut prendre deux lignes, un bouton peut déborder. Utilisez-les dès le wireframe, avec les règles du brief. Les noms, dates et coordonnées peuvent être fictifs. Signalez les textes provisoires et gardez une longueur réaliste.

## Le mockup, ou maquette graphique

Le mockup montre l'apparence prévue de l'écran. On applique le [style guide](/ux-ui/13-style-guide-et-composants/) aux contenus du wireframe : typographie, couleurs, espacements, images et icônes.

Sur la page du snack, les rectangles barrés deviennent des photos de plats. On règle la taille et le contraste du prix de 6,50 € pour qu'il soit lisible sur téléphone. Le bouton "Commander" reprend le style des actions principales.

Examinez la maquette à la taille d'un téléphone : le prix se distingue-t-il de la description ? Un nom de plat long reste-t-il lisible ? Le bouton se reconnaît-il comme une action ? Si un texte ne tient pas, adaptez la mise en page. Le wireframe reste une base que l'on peut corriger.

À ce stade, vous pouvez montrer l'aspect du panier. Pour observer comment Inès y ajoute un menu puis corrige sa commande, il faut simuler ces actions.

## Le prototype

Un prototype permet d'essayer une partie du fonctionnement prévu. On prépare les réactions aux actions de la personne, par exemple l'ouverture du panier ou l'affichage d'une confirmation.

Pour le snack, reliez uniquement les écrans nécessaires au scénario :

1. Sur la liste des plats, "Ajouter" place le menu étudiant dans un panier simulé.
2. Le panier affiche le menu, sa quantité et le total. "Retirer" permet de revenir à un panier vide.
3. "Commander" ouvre le récapitulatif et les étapes prévues pour valider la commande.
4. Une confirmation donne le numéro de commande et l'heure de retrait.

Pour ce parcours, la consigne du test pourrait être : "Tu as 7 € et vingt minutes pour déjeuner. Commande un repas, puis indique quand tu pourras le récupérer." On observe alors si la personne trouve le prix, comprend le total et repère l'heure de retrait.

Si une action n'a pas été préparée, notez cette limite au lieu de conclure que la personne ne sait pas utiliser l'interface.

### Tester dès les wireframes

Vous pouvez faire ce premier essai avec des écrans en gris reliés dans Figma ou Penpot. La page [Prendre en main Figma](/ux-ui/09-2-prendre-en-main-figma/) présente l'outil. Sur papier, la personne qui teste pointe un bouton ou un lien du doigt et vous présentez la feuille correspondant au résultat. Dans les deux cas, vous observez ses choix avant de finaliser les styles.

Si la personne cherche comment retirer le menu du panier, ajoutez ou clarifiez cette action et refaites l'essai. Les étapes pour relier les écrans et conduire le test sont détaillées dans [La maquette et le test](/ux-ui/14-maquette-et-test/).

## Choisir le livrable

Choisissez le livrable selon la question à résoudre.

| Situation dans le projet MJC | Travail utile maintenant |
| --- | --- |
| Vous hésitez entre placer les créneaux avant ou après la description | Comparer deux zonings de la fiche atelier |
| Vous ne savez pas quoi afficher quand une séance est complète | Dessiner le wireframe de cet état, avec l'accès à la liste d'attente |
| Le bouton de réservation se confond avec le texte | Revoir sa présentation dans la maquette graphique |
| Vous voulez savoir si une personne comprend qu'elle est sur liste d'attente | Lui faire essayer ce cas dans un prototype |

### À vous de reconnaître

Pour chaque cas, nommez le livrable et dites ce qu'il permet de vérifier :

1. Une feuille contient quatre rectangles : "En-tête", "Atelier", "Créneaux", "Réservation".
2. Un écran gris montre le champ "E-mail", un exemple de saisie et un message d'erreur.
3. Une image de la fiche atelier présente les photos, les couleurs et les polices retenues. On ne peut pas agir dessus.
4. Trois écrans en gris sont reliés. Un clic sur "Réserver" ouvre le formulaire, puis la confirmation.

<details>
<summary>Voir le corrigé</summary>

1. Le zoning permet d'examiner l'ordre des grandes zones de la fiche.
2. Le wireframe montre les informations nécessaires pour remplir le champ et corriger la saisie.
3. Le mockup montre l'apparence prévue de la fiche.
4. Le prototype réalisé avec des wireframes permet d'essayer la réservation, même si les écrans sont encore en gris.

</details>

## Exercice

Dessinez les écrans du site de la MJC des Tilleuls. Travaillez dans votre fichier Figma ou Penpot. Si vous découvrez Figma, faites l'exercice du chapitre [Prendre en main Figma](/ux-ui/09-2-prendre-en-main-figma/#exercice) entre le zoning et les wireframes. Si vous reprenez des documents UX réalisés en groupe, copiez-les et indiquez leur origine. Concevez vos propres écrans. Un camarade peut les tester. Si vous n'avez pas construit de persona, partez du [brief de la MJC](/ux-ui/04-brief-et-entretiens/#le-brief) et d'un ou une jeune de 17 ans qui découvre la MJC.

### Le zoning

Dessinez les grandes zones de la fiche atelier. Placez en premier ce dont votre persona a besoin pour décider de réserver. Des rectangles avec un nom suffisent.

Essayez deux ordres différents pour la description et les informations pratiques. Choisissez-en un en vous appuyant sur un besoin de votre persona, puis notez la raison en une phrase.

Avant de détailler l'écran, demandez à une autre personne de repérer sur votre zoning les créneaux et l'accès à la réservation. Si une zone manque ou semble mal placée, déplacez-la maintenant.

### Les wireframes

Dessinez trois écrans en gris, avec les vrais titres, libellés et boutons :

| Écran | Contenu à prévoir |
| --- | --- |
| Liste des ateliers | Nom et description des activités, public concerné, accès à chaque fiche |
| Fiche atelier | Activité, âge accepté, matériel, lieu, créneaux et accès à la réservation |
| Réservation | Séance choisie, prénom, nom, âge, e-mail et bouton de validation |

Ajoutez les états du parcours :

- Une confirmation avec l'atelier, la date, l'heure, le lieu et le matériel à prévoir.
- Une erreur de saisie qui indique quel champ corriger et comment.
- Une séance complète avec accès à la liste d'attente.
- Un message qui demande aux moins de 18 ans d'apporter une autorisation parentale.

Vérifiez qu'on peut suivre le parcours depuis la liste des ateliers jusqu'au résultat de la réservation.

Demandez à une autre personne de trouver un atelier adapté à son âge, de choisir une séance et d'indiquer ce qu'elle doit apporter. Laissez-la chercher sans la guider. Elle peut pointer les actions pendant que vous lui montrez l'écran suivant.

Avant de rendre, vérifiez que :

- La gratuité de la séance d'essai, les âges acceptés et le matériel sont indiqués.
- Chaque champ a un libellé et l'erreur explique comment corriger la saisie.
- La réservation confirmée et l'inscription sur liste d'attente donnent des messages distincts.
- Le cas d'une personne mineure autorise la réservation et rappelle l'autorisation à apporter.

Corrigez une hésitation observée et gardez une courte note de ce que vous avez changé.

Rendu : le zoning et les trois écrans avec leurs états, dans votre fichier de projet. Ils serviront de base à [la maquette UI](/ux-ui/14-maquette-et-test/).

## Pour aller plus loin

- [Quelle est la différence entre le zoning, wireframe, mockup et prototype ?](https://blog-ux.com/quelle-est-la-difference-entre-le-zoning-wireframe-mockup-et-prototype/), Blog UX, pour comparer les quatre livrables.
- [UX Prototypes: Low Fidelity vs. High Fidelity](https://www.nngroup.com/articles/ux-prototype-hi-lo-fidelity/), Nielsen Norman Group, sur les niveaux de fidélité et les tests sur papier ou écran. En anglais.
- [Un wireframe, c'est quoi ?](https://blog-ux.com/un-wireframe-cest-quoi/), blog-ux.
- [Maquettage UX Design : wireframe, maquette ou prototype ?](https://www.arquen.fr/blog/maquettage-ux-wireframe-maquette-ou-prototype/), Arquen.
- [Appliquez les bonnes pratiques de prototypage](https://openclassrooms.com/fr/courses/3013856-decouvrez-les-fondamentaux-de-l-ux-design/4041901-appliquez-les-bonnes-pratiques-de-prototypage), OpenClassrooms.
- [What is a wireframe and how to make one](https://penpot.app/blog/what-is-a-wireframe-and-how-to-make-one/), Penpot, l'équivalent libre de Figma. En anglais.

## Pour la discussion

- Qu'est-ce qui a changé entre votre zoning et vos wireframes ?
- Que peut-on apprendre en faisant essayer un prototype en gris ? Que reste-t-il à vérifier sur le site codé ?

## À retenir

1. Le zoning place les grandes zones d'un écran, le wireframe détaille leur contenu en gris, le mockup montre l'apparence prévue et le prototype simule les réactions aux actions.
2. Un wireframe utilise les vrais libellés plutôt que du faux texte, ce qui permet de vérifier si une personne comprend quoi faire et de révéler les problèmes de longueur.
3. On choisit le livrable selon la question à résoudre, et des wireframes en gris reliés en prototype suffisent déjà pour tester un parcours avant de travailler les styles.
