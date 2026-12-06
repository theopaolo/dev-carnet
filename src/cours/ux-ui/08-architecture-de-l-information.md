---
title: "L'architecture de l'information"
order: 8
niveau: fondamental
publishedAt: "2026-09-27"
updatedAt: "2026-12-06"
---

# L'architecture de l'information

**Question du chapitre : comment organiser et nommer les pages d'un site pour que les personnes trouvent ce qu'elles cherchent ?**

L'architecture de l'information organise et nomme les contenus pour aider les personnes à les trouver.

## Trois cercles

Louis Rosenfeld et Peter Morville ont écrit *Information Architecture for the World Wide Web*, publié chez O'Reilly en 1998. Dans la deuxième édition, en 2002, ils placent l'architecture de l'information au croisement de trois cercles.

```mermaid
%%{init: {"venn": {"width": 440, "height": 400}}}%%
venn-beta
  set U["Utilisateurs"]
  set C["Contenu"]
  set X["Contexte"]
  union U,C,X["Architecture de l'information"]
  style U fill:#3b82f6, fill-opacity:0.25
  style C fill:#eab308, fill-opacity:0.25
  style X fill:#ec4899, fill-opacity:0.25
```

| Cercle | La question | Dans votre projet |
| --- | --- | --- |
| Utilisateurs | Qui sont-ils, et de quoi ont-ils besoin ? | Votre persona et vos entretiens |
| Contenu | Quelles informations le site doit-il montrer ? | Le brief et vos user stories |
| Contexte | Où, quand, pourquoi et sur quel appareil consultent-ils ce contenu ? | Votre journey |

Un menu rangé avec les mots du restaurateur peut être difficile à comprendre pour ses clients. Si ces clients commandent sur leur téléphone, une interface conçue seulement pour un grand écran risque aussi de les gêner.

## Le sitemap

Le sitemap, ou arborescence, montre comment les pages du site sont regroupées. L'accueil est à la racine. Les liens de navigation déterminent ensuite le chemin réel entre les pages.

Le sitemap dit quelles pages prévoir. Les [wireframes](/ux-ui/09-zoning-et-wireframes/) montrent ensuite le contenu de chaque page, et le [user flow](/ux-ui/10-user-flow-sequence-uml/) le passage d'une page à l'autre.

Voici le sitemap de l'appli d'un snack de quartier :

```mermaid
%%{init: {"flowchart": {"rankSpacing": 32, "nodeSpacing": 24}}}%%
flowchart LR
    accTitle: Le sitemap de l'appli du snack
    accDescr: L'accueil mène au menu, à la commande, à la fidélité, aux infos pratiques et au compte. Le menu se divise en plats, boissons et desserts. La commande contient le paiement et la confirmation.
    A[Accueil] --> M[Menu]
    M --> M1[Plats]
    M --> M2[Boissons]
    M --> M3[Desserts]
    A --> C[Ma commande]
    C --> C1[Paiement]
    C --> C2[Confirmation]
    A --> F[Fidélité]
    A --> I[Infos pratiques]
    I --> I1[Horaires et adresse]
    I --> I2[Allergènes]
    A --> K[Mon compte]
```

### Plat ou profond

Un sitemap plat a peu de niveaux : la plupart des pages sont juste sous l'accueil, donc on les atteint en un clic. Il convient tant que le menu reste court. Un sitemap profond range les pages dans plusieurs niveaux de catégories. Le premier niveau reste court, mais une page devient difficile à trouver si sa catégorie est mal nommée. Le site de la MJC a peu de pages, donc un sitemap plat lui convient. Une boutique avec des centaines de produits a besoin de catégories.

| | Sitemap plat | Sitemap profond |
| --- | --- | --- |
| Sa forme | Peu de niveaux. Beaucoup de pages juste sous l'accueil. | Plusieurs niveaux de catégories. |
| Ses avantages | Les pages principales sont proches de l'accueil. Le menu montre tout. | Le premier niveau reste court. On peut ajouter des pages dans chaque catégorie. |
| Ses défauts | Le menu devient long quand les pages se multiplient. | Certaines pages sont plus difficiles à trouver si les catégories sont mal nommées. Un fil d'Ariane peut aider à se repérer. |
| Il convient à | Un petit site, une page de réservation | Un site avec beaucoup de contenus, comme une boutique |
## La navigation

La navigation relie les pages entre elles. Un site combine en général plusieurs types.

| Type | Ce qu'elle fait | Un exemple |
| --- | --- | --- |
| Globale | Mène aux grandes rubriques depuis n'importe quelle page | Le menu en haut de l'écran |
| Locale | Mène aux pages d'une même rubrique | Le sous-menu d'une rubrique |
| Contextuelle | Mène à un contenu lié à ce qu'on lit | Un lien "Voir aussi" dans un article |
| Linéaire | Guide étape par étape vers un but | Choix de la séance, puis formulaire, puis confirmation |
| Fil d'Ariane | Montre où l'on est et permet de remonter | Accueil › Menu › Plats › Tacos poulet |

## Exercice

Dessinez l'arbre des pages du site de la MJC des Tilleuls. Donnez-leur des noms clairs et indiquez où se trouvent les informations nécessaires à l'inscription.

Vérifiez qu'un ou une jeune qui découvre la MJC peut trouver un atelier et réserver. Distinguez les pages de leur contenu : une confirmation peut être un état du formulaire.

Rendu : le sitemap dans votre fichier de projet. Un schéma simple suffit.

## À lire

- [What is information architecture?](https://www.figma.com/resource-library/what-is-information-architecture/), Figma : les trois cercles, les systèmes d'organisation, de nommage (*labeling*), de navigation et de recherche, et les huit principes de Dan Brown. En anglais.
- [Breadcrumbs: 11 Design Guidelines](https://www.nngroup.com/articles/breadcrumbs/), Nielsen Norman Group, sur le fil d'Ariane. En anglais.

## Pour la discussion

- Quelle page a été la plus difficile à ranger ? Pourquoi ?
- En combien de clics votre persona arrive-t-il à la réservation depuis l'accueil ?

## À retenir

1. L'architecture de l'information organise et nomme les contenus pour aider les personnes à les trouver, au croisement des utilisateurs, du contenu et du contexte.
2. Un sitemap montre comment les pages d'un site sont regroupées : un sitemap plat convient à un petit site, et un sitemap profond à un site avec beaucoup de contenus, comme une boutique.
3. Un site combine en général plusieurs types de navigation, comme la navigation globale, locale, contextuelle ou linéaire et le fil d'Ariane.
