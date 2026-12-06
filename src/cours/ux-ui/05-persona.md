---
title: 'Le persona'
order: 5
niveau: fondamental
publishedAt: "2026-09-27"
updatedAt: "2026-12-06"
---

# Le persona

**Question du chapitre : comment construire un persona qui aide vraiment à prendre des décisions de conception ?**

Un persona est un profil fictif construit à partir de besoins, d'objectifs et de difficultés observés. L'équipe s'y réfère pour choisir les contenus, les fonctionnalités et l'ordre des écrans. Sa fiche résume le brief et les entretiens, sans remplacer les échanges avec les utilisateurs.

## À quoi sert un persona

Si les personnes interrogées hésitent à réserver sans connaître le matériel nécessaire, notez ce frein dans le persona. L'équipe peut alors afficher le matériel avant le bouton de réservation.

Le persona sert aussi à vérifier les suppositions de l'équipe. "Les jeunes veulent tous réserver sur téléphone" est une hypothèse tant que personne ne l'a confirmé. Notez-la comme telle, puis confrontez-la aux entretiens et aux tests.

## Ce que contient la fiche

| Champ | La question à se poser |
| --- | --- |
| Prénom, âge et situation | Qui est-ce ? L'âge compte-t-il pour accéder à l'atelier ou obtenir un accord parental ? |
| Objectif | Que veut faire cette personne, dans ce projet précis ? |
| Motivation et freins | Pourquoi veut-elle venir ? Qu'est-ce qui pourrait l'en empêcher ? |
| Usage | Sur quel appareil agit-elle ? Utilise-t-elle une technologie d'assistance, comme un lecteur d'écran, ou une autre manière de naviguer, si vous le savez ? |
| Sa phrase | Quels mots a-t-elle employés en entretien ? N'inventez pas de citation. |
| Source | Qu'est-ce qui vient d'un entretien, du brief ou d'une hypothèse à vérifier ? |

Gardez les détails qui peuvent changer une décision de conception. Une profession ou une tranche d'âge sans lien avec l'objectif n'aide pas à choisir un écran.

## Un exemple suivi dans ce cours

Inès est le persona de l'appli d'un snack de quartier. Le snack veut éviter la queue à midi.

| Champ | Inès |
| --- | --- |
| Prénom, âge et situation | Inès, 17 ans, lycéenne. Elle mange près du lycée le midi. |
| Objectif | Manger en moins de 20 minutes pendant sa pause, sans dépasser 7 € |
| Motivation et freins | Elle veut gagner du temps sur sa pause. La queue à midi, les prix qui ne sont pas affichés et l'incertitude sur sa commande la freinent. |
| Usage | Son téléphone, uniquement |
| Sa phrase | "Le midi, j'ai une heure, et j'en passe la moitié à attendre." |
| Source | Exemple inventé pour le cours. Pour un vrai projet, chaque ligne vient d'un entretien ou porte la mention "à vérifier". |

Cet exemple conduit à afficher les prix avant la commande et à confirmer chaque commande payée. Vous retrouverez Inès dans les [user stories](/ux-ui/06-user-stories/) et le [parcours utilisateur](/ux-ui/07-journey/). Pour votre persona, utilisez les propos et les difficultés recueillis en entretien.

## Un persona et l'accessibilité

Pierre est un développeur aveugle qui utilise un lecteur d'écran. Sur un formulaire, une image sans texte alternatif ou un bouton sans nom lui cache une information ou une action.

Pour que Pierre comprenne la fiche d'un atelier de la MJC, les images qui portent une information ont un texte alternatif. Pour qu'il réserve une séance d'essai, chaque champ et chaque bouton du formulaire a un nom compréhensible, et son lecteur d'écran annonce la confirmation.

Un persona rend un obstacle concret, mais vos entretiens ne couvrent pas tous les besoins d'accessibilité. Pensez aussi aux personnes qui lisent difficilement, distinguent mal les couleurs ou utilisent seulement le clavier. Les [cinq personas d'Orange](https://a11y-guidelines.orange.com/fr/persona/) montrent d'autres situations à examiner. Si vous ajoutez un besoin que personne n'a exprimé, marquez-le "à vérifier", puis vérifiez-le sur votre page codée.

## Exercice

Créez un seul profil pour le site de la MJC des Tilleuls, à partir du [brief](/ux-ui/04-brief-et-entretiens/#le-brief) et d'un récit d'inscription recueilli auprès d'une personne réelle, avec les [questions à poser en entretien](/ux-ui/04-brief-et-entretiens/#les-questions-a-poser). Notez son objectif et ses principaux freins. Signalez ce que vous supposez avec "à vérifier". Notez ce que ce profil vous conduit à prévoir sur la page.

Rendu : une fiche persona dans votre fichier de projet.

## À lire

- [Définissez un persona](https://openclassrooms.com/fr/courses/3013856-decouvrez-les-fondamentaux-de-l-ux-design/4089011-definissez-un-persona), OpenClassrooms.
- [Persona en UX design : à quoi sert-il et comment le créer ?](https://www.usabilis.com/persona-ux-design/), Usabilis.
- [Qu'est-ce qu'un persona UX ?](https://blog-ux.com/quest-ce-quun-persona/), avec des exemples et des modèles.

## Pour la discussion

- Dans votre persona, qu'est-ce qui vient des entretiens ? Qu'est-ce qui reste à vérifier ?
- Quelle décision de votre page vient d'un besoin du persona ?
- Un persona inventé par une IA, sans entretien, est-ce de la recherche ?

## À retenir

1. Un persona est un profil fictif construit à partir de besoins, d'objectifs et de difficultés observés, auquel l'équipe se réfère pour choisir les contenus, les fonctionnalités et l'ordre des écrans.
2. Une fiche persona garde seulement les détails qui peuvent changer une décision de conception, et elle indique si chaque information vient d'un entretien, du brief ou d'une hypothèse à vérifier.
3. Un persona rend concret un obstacle d'accessibilité, mais il ne couvre pas tous les besoins, et un besoin que personne n'a exprimé reste marqué "à vérifier" jusqu'à son test sur la page codée.
