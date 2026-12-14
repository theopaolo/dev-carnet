# Réécritures avant et après

Ces exemples viennent d'un cahier de formation sur la POO et les design patterns. Un relecteur a signalé chaque passage "avant" comme difficile à
lire. Il a cité comme modèle l'article de Philippe Vialatte sur SOLID : https://philippe.developpez.com/articles/SOLIDdotNet/

## 1. Un tableau de fragments devient une explication

Avant, un tableau à trois colonnes :

| Principe                 | Ce que tu vois dans le code                                                                                       | Ce qu'on fait en général                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| S, responsabilité unique | Une même classe est modifiée à la demande de personnes différentes : la compta, le marketing, l'équipe technique. | On la découpe : une partie par personne ou équipe qui demande des changements. |

Après, une section par principe :

> **Définition.** Robert C. Martin l'a formulé ainsi en 2002 : "Une classe ne
> devrait avoir qu'une seule raison de changer." En 2017, dans _Clean
> Architecture_, il a précisé ce qu'il entendait par "raison de changer" :
> une classe ne devrait répondre qu'à un seul acteur, c'est-à-dire à une seule
> personne ou équipe susceptible de demander des modifications.
>
> **En clair.** Si la comptabilité, l'équipe communication et la responsable
> des ateliers peuvent toutes les trois te demander de modifier la même
> classe, cette classe porte trois responsabilités. Le jour où tu modifies le
> texte d'un e-mail, tu touches au même fichier que le calcul des prix, et tu
> dois relire et retester un code qui n'a rien à voir avec ta modification.

Suivent "Comment le repérer", un exemple de code avant et après, et une
nuance (ne pas découper à l'excès).

Ce qui a changé : chaque idée a son sujet et son verbe, la conséquence est
dite ("tu dois relire et retester"), et un exemple concret remplace la
catégorie abstraite.

## 2. Une chaîne d'abstractions devient une image concrète

Avant :

> Le métier et l'infrastructure dépendent d'une abstraction définie selon les
> besoins du métier.

Après :

> Le code des règles ne dépend pas de la base de données : il définit une
> interface, et le code de la base de données la réalise.

Puis, dans le lexique, chaque mot reçoit sa définition et un exemple : "Le
métier, ce sont les règles de l'activité que l'application sert. Elles
existeraient même sans ordinateur : un atelier a 12 places, on ne s'inscrit
pas deux fois."

## 3. Une formule elliptique devient une question claire

Avant :

> Qu'est-ce qui fait d'un objet plus qu'un paquet de données ?

Après :

> En POO, qu'est-ce qu'un objet apporte de plus qu'un simple ensemble de
> valeurs comme `{ nom: "Léa", soldeCentimes: 10000 }` ?

L'exemple concret montre ce que "paquet de données" voulait dire.

## 4. Une affirmation sans contexte devient une explication avec exemple

Avant :

> Martin Fowler parle de modèle anémique quand les objets n'ont que des
> données et que toutes les règles sont écrites ailleurs. C'est un défaut
> quand l'application a de vraies règles.

Le relecteur a demandé : "tu veux dire quoi par vraies règles ?"

Après : la section définit les règles par des exemples (une capacité, une
interdiction de s'inscrire deux fois, un délai d'annulation), montre le code
d'un import CSV qui contourne la règle dans un modèle anémique, puis le même
code avec la règle dans l'objet. Elle conclut : "Pour une application qui
enregistre et affiche des données sans rien vérifier, comme un carnet
d'adresses, il n'y a rien à protéger. Des objets de données simples
suffisent."

## 5. Une notation devient un schéma

Avant :

> Dans `Commande *-- LigneDeCommande`, le losange plein côté Commande
> signifie :

Le relecteur a demandé : "tu parles de quel losange ?"

Après : la question affiche le diagramme dessiné, puis demande "Que veut dire
le losange plein, collé à la boîte Commande ?". L'explication ajoute que
`*--` est la façon d'écrire ce losange en Mermaid.

## 6. Un terme supposé connu devient explicite

Avant :

> Ce switch sur un type pourrait-il devenir un appel de méthode ?

Le relecteur a demandé : "tu parles de switch() ?"

Après : "Le code contient-il un `switch`, ou une suite de `if`, qui teste la
sorte d'objet pour choisir quoi faire ?", suivi d'un exemple de code avec le
`switch`, puis de la version polymorphe.
