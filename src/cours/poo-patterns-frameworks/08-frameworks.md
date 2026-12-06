---
title: "Bibliothèque, framework et inversion de contrôle"
order: 9
niveau: fondamental
publishedAt: "2026-10-15"
updatedAt: "2026-12-06"
---

# Bibliothèque, framework et inversion de contrôle

**Question du chapitre : qu'est-ce qui distingue un framework d'une bibliothèque ?**

Dans le programme des ateliers, votre code appelle `inscriptions.reserver` au moment qu'il choisit. Dans une page web, c'est le navigateur qui déclenche cet appel après un clic. Ce chapitre explique ce changement de responsable, qui distingue un framework d'une bibliothèque.

L'[atelier mini-framework](/mini-framework/) met cette idée en pratique. Il construit en sept chapitres un petit framework qui réutilise Observer et l'injection de dépendances, pour retrouver des mécanismes de React, Vue, Svelte ou Angular.

## Ce que dit la définition

En 1988, Ralph Johnson et Brian Foote décrivent les frameworks orientés objet dans l'article [*Designing Reusable Classes*](http://www.laputan.org/drc/drc.html), publié dans le *Journal of Object-Oriented Programming*. Ralph Johnson est aussi l'un des quatre auteurs du catalogue GoF. Voici leur définition, traduite :

> Une caractéristique importante d'un framework est que les méthodes définies par l'utilisateur pour l'adapter sont souvent appelées depuis le framework lui-même, et non depuis le code de l'application. Le framework joue souvent le rôle du programme principal : il coordonne et ordonne l'activité de l'application. Cette inversion du contrôle donne aux frameworks le pouvoir de servir de squelettes extensibles.

En 2005, Martin Fowler reprend cette citation dans son article [*InversionOfControl*](https://martinfowler.com/bliki/InversionOfControl.html). Il y écrit que l'inversion de contrôle est ce qui distingue un framework d'une bibliothèque. Il cite aussi son surnom, le *principe d'Hollywood*, d'après la phrase qu'on prête aux studios : "Ne nous appelez pas, nous vous appellerons."

## En clair

Une **bibliothèque** fournit des fonctions que l'application appelle pour effectuer une tâche. Le code de l'application choisit quand demander cette tâche et comment utiliser son résultat. Par exemple, dans `inscriptions.reserver(1, "lea@example.test")`, il demande une réservation, puis poursuit son traitement. L'exemple est synchrone, et une bibliothèque peut aussi être asynchrone. La différence tient à qui décide du moment de l'appel.

Un **framework** organise une partie de l'exécution et appelle le code que l'application lui fournit aux moments prévus. Vous écrivez par exemple comment construire une vue, et le framework décide quand appeler cette fonction. L'**inversion de contrôle**, souvent abrégée IoC, désigne ce changement de responsable. Pour la partie concernée, l'application fournit une réaction au lieu de déclencher elle-même chaque appel. Elle garde toutefois la responsabilité de ses règles et des opérations qu'elle demande depuis cette réaction.

## Le repérer dans le code

Suivez l'appel d'une fonction de l'application. Si votre code la transmet au navigateur ou au framework, qui la déclenche ensuite selon son propre cycle, l'appel est inversé. Ce transfert du moment de l'appel caractérise l'inversion de contrôle, même quand l'ordre des instructions reste facile à suivre.

## Avant, le terminal pose les questions dans son ordre

Martin Fowler compare deux versions d'un même programme pour montrer qui pilote l'échange. On peut faire cette comparaison avec les ateliers, sans modifier les règles de réservation. Dans une copie d'[`ateliers.ts`](/ressources/poo-patterns-frameworks/ateliers.ts), remplacez l'import d'`assert` par celui de `readline`. Conservez le catalogue et la création de l'objet d'inscription, puis remplacez les assertions et les `console.log` de la fin par ces lignes.

```ts
import { createInterface } from "node:readline/promises";

// Les types, la classe Inscriptions et le catalogue ne changent pas.

const terminal = createInterface({ input: process.stdin, output: process.stdout });
const email = await terminal.question("Courriel : ");
const atelierId = Number(await terminal.question("Numéro d'atelier : "));
console.log(inscriptions.reserver(atelierId, email));
terminal.close();
```

Exécutez `node ateliers.ts` et répondez aux deux questions avec un courriel valide et un identifiant d'atelier. La réservation s'affiche ensuite dans le terminal. Dans cette version, le programme fixe l'ordre de l'échange. Il attend le courriel avant de demander l'atelier, puis attend l'identifiant avant de réserver. La personne ne peut pas inverser ces deux étapes sans que l'on change le programme.

```mermaid
sequenceDiagram
  accTitle: Le programme du terminal pilote l'échange
  accDescr: Le programme pose la question du courriel au terminal et attend la réponse. Il pose ensuite la question de l'atelier, attend la réponse, puis appelle reserver.
  participant Programme
  participant Terminal
  Programme->>Terminal: question("Courriel")
  Terminal-->>Programme: lea@example.test
  Programme->>Terminal: question("Numéro d'atelier")
  Terminal-->>Programme: 1
  Programme->>Programme: inscriptions.reserver(1, email)
```

## Après, le navigateur appelle vos fonctions

Dans le formulaire web que l'on veut construire, les champs et les boutons restent disponibles en même temps. La personne peut saisir son courriel, choisir un atelier, puis revenir corriger l'adresse. Au lieu d'attendre chaque réponse dans une suite d'instructions, l'application enregistre une fonction à appeler lors du clic. Le navigateur la déclenche lorsque cet événement survient.

```ts
bouton.addEventListener("click", () => {
  inscriptions.reserver(atelier.id, champ.value);
});
```

L'appel à `addEventListener` illustre déjà une inversion de contrôle à petite échelle. La fonction passée en second argument n'est pas exécutée au moment de l'inscription. Le navigateur conserve l'écouteur et l'appelle lorsque le bouton reçoit un clic. L'application n'a donc pas à écrire une boucle qui surveille ce bouton. Le navigateur prend en charge le déclenchement des appels à travers sa [boucle d'événements](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Execution_model).

```mermaid
sequenceDiagram
  accTitle: Le navigateur pilote l'échange
  accDescr: L'application inscrit sa réaction auprès du navigateur puis rend la main. Quand la personne clique, le navigateur appelle la réaction, qui appelle reserver.
  participant Application
  participant Navigateur
  Application->>Navigateur: addEventListener("click", réaction)
  Note over Navigateur: la personne clique
  Navigateur->>Application: réaction()
  Application->>Application: inscriptions.reserver(1, email)
```


## Nuance, une frontière qui dépend du point de vue

La limite entre bibliothèque et framework dépend de la partie du programme que l'on observe. React se présente comme une bibliothèque, et votre code l'appelle bien pour démarrer le rendu. Pourtant, son moteur appelle ensuite vos composants pendant les phases de [rendu et de commit](https://react.dev/learn/render-and-commit). Pour cette partie de l'exécution, React se comporte comme un framework, tandis que d'autres choix, comme le routage, restent à votre charge.

L'application garde ses décisions, mais confie certains déclenchements au framework. Suivre l'exécution demande alors de connaître ses points d'appel. Une erreur dans un composant peut apparaître dans une pile qui traverse le framework, et l'ordre des mises à jour ne se déduit plus du seul fichier du composant.

## À retenir

1. Une bibliothèque fournit des fonctions que l'application appelle au moment qu'elle choisit, alors qu'un framework appelle le code que l'application lui fournit aux moments qu'il a prévus.
2. L'inversion de contrôle désigne ce transfert du moment de l'appel vers le navigateur ou le framework, comme lorsque `addEventListener` confie au navigateur le déclenchement d'une réaction à un clic.
3. La frontière entre bibliothèque et framework dépend de la partie du programme observée, et React, qui se présente comme une bibliothèque, se comporte comme un framework quand son moteur appelle les composants.
