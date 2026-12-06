---
title: 'Les user stories'
order: 6
niveau: fondamental
publishedAt: "2026-09-27"
updatedAt: "2026-12-06"
---

# Les user stories

**Question du chapitre : comment décrire les besoins d'un utilisateur et choisir ceux qui entrent dans la première version ?**

Une user story décrit ce qu'une personne veut faire et dans quel but.

## Écrire une story

> En tant que [persona], je veux [action] afin de [but].

Par exemple : "En tant qu'Inès, lycéenne, je veux voir les menus et leurs prix afin de choisir un repas à moins de 7 €."

Décrivez ce que la personne veut faire. "Je veux un bouton vert" décrit déjà une solution.

## Vérifier la story

Un critère d'acceptation précise ce qu'on doit pouvoir constater sur la page. Pour la story d'Inès, qui veut voir les menus et leurs prix afin de choisir un repas à moins de 7 € :

- Chaque menu affiche son prix et ce qu'il contient.
- Un menu indisponible est signalé comme tel.
- Si aucun menu n'est disponible, la page affiche "Aucun menu disponible pour le moment".

## Une bonne story

En 2003, Bill Wake a proposé six critères pour vérifier une story, résumés par le mot anglais INVEST dans son article [INVEST in Good Stories, and SMART Tasks](https://xp123.com/invest-in-good-stories-and-smart-tasks/).

| Lettre | Critère | La question |
| --- | --- | --- |
| I | Indépendante | Peut-on la réaliser sans attendre une autre story ? |
| N | Négociable | L'équipe peut-elle encore en discuter les détails ? |
| V | Utile (_valuable_) | Apporte-t-elle quelque chose à l'utilisateur ou au client ? |
| E | Estimable | L'équipe peut-elle dire combien de temps elle prendra ? |
| S | Petite (_small_) | Peut-on la terminer sans la découper davantage ? |
| T | Testable | Des critères d'acceptation permettent-ils de vérifier qu'elle est finie ? |

Une story décrit un besoin. Une spécification technique décrit comment réaliser la solution.

| Spécification technique | User story |
| --- | --- |
| "Créer une table SQL des commandes." | "En tant que cliente du snack, je veux retrouver mes commandes passées afin de recommander mon menu habituel." |

## La story map

Une liste de stories ne montre pas le parcours en entier. La story map range les stories dans l'ordre où l'utilisateur les vit. Jeff Patton a rendu cette méthode populaire dans les équipes agiles.

Une équipe agile peut livrer un produit par petites versions, recueillir des retours, puis améliorer la suivante. La méthode Scrum est expliquée dans le cours [Stories et backlog](/stories-backlog/#la-methode-scrum).

### À quoi elle sert

- Voir le parcours complet, là où le backlog présente une liste de travaux à réaliser.
- Repérer les trous, par exemple une étape sans aucune story.
- Choisir ce qui entre dans la première version, et ce qui attend.
- Parler du produit avec toute l'équipe : design, développement, client.

### Les trois niveaux

- Les activités sont les grandes tâches de l'utilisateur, par exemple "Commander un repas".
- Les étapes découpent chaque activité, dans l'ordre, de gauche à droite.
- Les détails sont les actions précises de chaque étape. Ils s'empilent sous leur étape, le plus important en haut.

Chaque carte décrit ce que fait l'utilisateur. On écrit "Payer par carte", pas "Appeler l'API de paiement". Chaque détail devient ensuite une story, avec ses critères d'acceptation.

### La ligne de version

Une ligne horizontale, la *release line*, sépare la première version du reste. Au-dessus de la ligne, l'équipe place ce qu'elle livre d'abord. Cette première version doit permettre de faire tout le parcours, même simplement. On l'appelle le produit minimum viable, ou MVP (_minimum viable product_).

Dans votre projet, la première version est le parcours de réservation, du choix de l'atelier à la confirmation.

### Un exemple

Voici la story map de l'appli du snack. Elle se lit de gauche à droite, puis de haut en bas.

```mermaid
block-beta
  columns 4
  a["Commander un repas"]:4
  e1["Trouver<br>un plat"] e2["Composer<br>son menu"] e3["Payer"] e4["Récupérer"]
  v1["Version 1"]:4
  d1["Lire le menu<br>et les prix"] d2["Ajouter un plat<br>au panier"] d3["Payer<br>par carte"] d4["Montrer<br>son numéro"]
  d5["Voir le prix<br>étudiant"] d6["Choisir<br>sa boisson"] d7["Voir la<br>confirmation"] space
  v2["Plus tard"]:4
  d8["Voir les photos<br>des plats"] d9["Reprendre son<br>menu habituel"] d10["Payer avec<br>ses points"] d11["Être prévenue<br>quand c'est prêt"]
  classDef activite fill:#3b0764,stroke:#3b0764,color:#ffffff
  classDef etape fill:#7c3aed,stroke:#7c3aed,color:#ffffff
  classDef ligne fill:transparent,stroke-dasharray:6 4
  class a activite
  class e1,e2,e3,e4 etape
  class v1,v2 ligne
```

La première version permet à Inès de commander et de payer, sans photos ni points de fidélité. Elle répond à trois des quatre blocages relevés dans le [parcours d'Inès](/ux-ui/07-journey/#un-exemple), présenté dans le chapitre sur le parcours utilisateur. Le prix étudiant est affiché, une confirmation suit le paiement, et le numéro de commande évite la file unique au comptoir.

## Exercice

1. Partez du [brief de la MJC des Tilleuls](/ux-ui/04-brief-et-entretiens/#le-brief) et d'un persona construit pour ce projet. Si vous n'en avez pas, décrivez en deux phrases un ou une jeune de 17 ans qui veut essayer un atelier. En haut de la carte, notez l'activité "Réserver une séance d'essai". Placez les étapes de gauche à droite : choisir un atelier, réserver un créneau, connaître le résultat.
2. Sous chaque étape, placez les actions précises de la personne, une par carte. Rangez les plus importantes en haut. Prévoyez aussi ce qui se passe si la séance est complète ou si la personne est mineure.
3. Tracez une ligne entre la première version et les améliorations futures. Vérifiez qu'avec les cartes au-dessus de la ligne, la personne peut aller du choix de l'atelier au résultat de sa réservation. Les règles du brief doivent être respectées dès cette version, y compris la liste d'attente et le message sur l'autorisation parentale.
4. À partir des cartes de cette première version, écrivez trois user stories : une pour choisir un atelier, une pour réserver un créneau et une pour connaître le résultat. Utilisez la forme "En tant que…, je veux… afin de…".

Pour la réservation, ajoutez deux critères qui permettront de vérifier qu'elle fonctionne.

Rendu : la story map avec sa ligne de version, trois stories et deux critères dans la frame "4. Story map et user stories" de votre fichier de projet.

## Pour aller plus loin

- [Stories et backlog](/stories-backlog/) : scénarios, backlog et priorités.
- [Mapping User Stories in Agile](https://www.nngroup.com/articles/user-story-mapping/), Nielsen Norman Group : les trois niveaux, les lignes de version et la différence avec la journey map. En anglais.

## Pour la discussion

- Quelle story compte le plus pour votre persona ? Pourquoi ?
- Une de vos stories décrit-elle une solution plutôt qu'un besoin ?
- Parmi vos stories, lesquelles entrent dans la première version ?

## À retenir

1. Une user story suit la forme "En tant que [persona], je veux [action] afin de [but]" et décrit un besoin sans imposer de solution.
2. Les critères d'acceptation d'une user story précisent ce qu'on doit pouvoir constater sur la page pour vérifier que la story est réalisée.
3. Une story map range les stories dans l'ordre du parcours, en activités, étapes et détails, et sa ligne de version isole une première version qui permet déjà de faire tout le parcours.
