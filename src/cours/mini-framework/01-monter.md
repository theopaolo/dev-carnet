---
title: "Monter une première interface"
order: 1
niveau: fondamental
publishedAt: "2026-10-15"
updatedAt: "2026-12-06"
---

# Monter une première interface

**Question du chapitre : comment une première fonction `monter` installe-t-elle l'interface des ateliers dans une page web ?**

L'application d'ateliers sait déjà réserver une place et refuser une demande invalide. Ce chapitre la relie à une page web. Le navigateur déclenche les actions de la personne, et une première fonction `monter` installe l'interface. C'est l'[inversion de contrôle](/poo-patterns-frameworks/08-frameworks/) que le cours POO présente avec la définition de Ralph Johnson et Brian Foote.

## Préparer le projet

Le programme web réutilise les règles de réservation d'`ateliers.ts`, mais son point d'entrée sera une page. Comme les navigateurs n'exécutent pas directement TypeScript, [Vite](https://vite.dev/guide/) transforme les fichiers `.ts` et fournit un serveur de développement. Créez le projet dans un nouveau dossier de travail :

```sh
npm create vite@latest ateliers-ui -- --template vanilla-ts
cd ateliers-ui
npm install
```

Le modèle `vanilla-ts` crée une page `index.html`, qui contient un élément `<div id="app">` et charge `src/main.ts`. Vous remplacerez ce fichier après avoir écrit la première fonction du framework. Les autres fichiers de démonstration de `src/` ne serviront pas, et vous pouvez les supprimer.

Copiez ensuite [`inscriptions.ts` du corrigé](/ressources/poo-patterns-frameworks/mini-framework/src/inscriptions.ts) dans `src/`. Il reprend les règles de réservation d'`ateliers.ts`, sans le catalogue ni les assertions. Il ajoute le type `AtelierAvecPlaces`, qui décrit un atelier accompagné de son nombre de places libres et que renvoie `listerAteliers`.

Ce fichier est un **module**. Le mot `export` placé devant ses types et sa classe permet aux autres fichiers de les importer. Les champs privés comme `#reservations` restent en revanche inaccessibles hors de la classe. L'interface passera donc par les méthodes publiques d'`Inscriptions`, et les règles de capacité et de doublon resteront dans la classe. Le [guide des modules de MDN](https://developer.mozilla.org/fr/docs/Web/JavaScript/Guide/Modules) détaille `import` et `export`.

## Écrire la première fonction du framework

Créez `src/framework.ts` pour y placer le code qui installe une interface, sans connaître les ateliers ni les réservations. Cette première version ne fait que construire un élément, l'ajouter à la page et fournir une façon de le retirer. Le type `HTMLElement` désigne l'objet JavaScript qui représente un élément HTML.

```ts
export type Composant = () => HTMLElement;

export function monter(racine: HTMLElement, composant: Composant): () => void {
  const element = composant();
  racine.append(element);
  return () => element.remove();
}
```

Un **composant** est ici une fonction qui construit un morceau d'interface et renvoie son élément HTML. La fonction `monter` reçoit cette fonction de construction et la **racine**, c'est-à-dire l'élément de la page qui accueillera son résultat. Elle appelle le composant, puis insère l'élément obtenu dans la page. Elle renvoie enfin une fonction qui pourra retirer cet élément. Cette fonction prépare le **démontage**, pour l'instant limité au retrait du DOM, l'arbre d'éléments qui représente la page. Le type de retour `() => void` indique que l'appel à la fonction de montage fournit une autre fonction, sans argument ni valeur de retour.

En recevant une fonction, `monter` choisit le moment de construction. Si on lui fournissait seulement un élément déjà construit, le composant se serait exécuté avant l'appel au framework. Dans cette première version, `monter` l'appelle immédiatement. Dans le [chapitre sur le nettoyage](/mini-framework/05-nettoyage/), ce même point d'appel permettra aussi de recueillir les opérations de nettoyage créées pendant la construction.

Remplacez ensuite le contenu de `src/main.ts`.

```ts
import { Inscriptions } from "./inscriptions.ts";
import { monter } from "./framework.ts";

const inscriptions = new Inscriptions([
  { id: 1, titre: "Dessin", capacite: 2, prixCentimes: 2000 },
  { id: 2, titre: "Photo", capacite: 1, prixCentimes: 3000 },
]);

function PageAteliers(): HTMLElement {
  const page = document.createElement("main");
  const champ = document.createElement("input");
  champ.type = "email";
  const etiquette = document.createElement("label");
  etiquette.append("Courriel ", champ);
  const statut = document.createElement("p");
  statut.setAttribute("role", "status");
  const liste = document.createElement("ul");

  for (const atelier of inscriptions.listerAteliers()) {
    const bouton = document.createElement("button");
    bouton.textContent = "Réserver";
    bouton.addEventListener("click", () => {
      try {
        const reservation = inscriptions.reserver(atelier.id, champ.value);
        statut.textContent = `Réservation ${reservation.id} confirmée pour ${reservation.email}`;
      } catch (erreur) {
        statut.textContent = erreur instanceof Error ? erreur.message : String(erreur);
      }
    });
    const ligne = document.createElement("li");
    ligne.append(`${atelier.titre}, places libres : ${atelier.places} `, bouton);
    liste.append(ligne);
  }

  page.append(etiquette, liste, statut);
  return page;
}

monter(document.querySelector<HTMLElement>("#app")!, PageAteliers);
```

Les imports se terminent par `.ts`, comme dans le reste du cours. Vite les accepte, et Node.js pourra exécuter les mêmes fichiers dans les tests ajoutés au fil de l'atelier. Le nom `PageAteliers` commence par une majuscule, une convention des frameworks pour distinguer un composant d'une fonction ordinaire. L'attribut `role="status"` demande aux lecteurs d'écran d'annoncer les changements du message.

Le `try` regroupe l'appel à `reserver` et la préparation du message de confirmation. Si la réservation est refusée, le traitement passe dans le bloc d'erreur et affiche le motif, par exemple "Atelier complet". La règle de capacité reste dans `Inscriptions`, tandis que l'interface traduit le résultat en message pour la personne.

## Vérifier

Lancez `npm run dev`, puis ouvrez l'adresse affichée, en général `http://localhost:5173`. Saisissez `lea@example.test` et cliquez sur le bouton de l'atelier Dessin. Au premier essai, le message doit confirmer la réservation 1. Cliquez à nouveau avec la même adresse pour observer le refus d'une double inscription. Le message change, mais la réservation précédente reste enregistrée.

Après la première réservation, la ligne affiche pourtant toujours "places libres : 2". Le calcul des places est juste. Le décalage vient de `PageAteliers`, qui a lu les données une seule fois, au montage, puis créé un texte qui ne change plus. La réservation a modifié les données internes, sans déclencher de nouvelle lecture pour l'affichage. Il manque donc un lien entre le changement de données et la mise à jour de la vue. Le [chapitre sur l'état observé](/mini-framework/02-etat/) construit ce lien.

## Le trajet d'un clic

Le schéma suit un clic sur Réserver jusqu'au nombre de places actualisé. La réservation fonctionne déjà, mais le lien entre l'état et l'affichage reste à construire.

```mermaid
flowchart TB
  accTitle: Du clic au nouvel affichage
  accDescr: Le clic déclenche une action. Les règles de réservation acceptent ou refusent la demande. Le résultat met à jour l'état de l'interface, qui prévient la vue, et la vue actualise le DOM.
  Clic[Clic dans le DOM] --> Action[Action réserver]
  Action --> Regles[Règles de réservation]
  Regles -->|résultat| Etat[État de l'interface]
  Etat -->|notification| Vue[Rendu de la vue]
  Vue -->|actualise| DOM[DOM]
```

Chaque étape a un rôle distinct dans ce trajet.

| Élément | Responsabilité | Chapitres qui le traitent |
| --- | --- | --- |
| Événement DOM | Signaler le clic de la personne. | Ce chapitre |
| Action | Demander une réservation et traiter son résultat. | Ce chapitre, puis [l'injection de dépendances](/mini-framework/06-injection/) |
| Règles | Vérifier la capacité, le courriel et les doublons dans `Inscriptions`. | Point de départ |
| État de l'interface | Conserver les informations nécessaires à l'affichage. | [L'état observé](/mini-framework/02-etat/) |
| Notifications | Prévenir les vues d'un changement d'état. | [L'état observé](/mini-framework/02-etat/), puis [les signaux](/mini-framework/04-signaux/) |
| Rendu | Mettre l'affichage en accord avec l'état. | [L'état observé](/mini-framework/02-etat/), [les composants](/mini-framework/03-composants/) et [les signaux](/mini-framework/04-signaux/) |
| Nettoyage | Retirer les abonnements d'une vue démontée. | [Les composants](/mini-framework/03-composants/), puis [le nettoyage](/mini-framework/05-nettoyage/) |

Désactiver le bouton d'un atelier complet améliore l'interface, mais la règle de capacité reste dans `Inscriptions`. Un autre appelant, comme un import de fichier ou une autre page, pourrait demander une réservation sans passer par ce bouton.

## À retenir

1. Dans le mini-framework, un composant est une fonction qui construit un morceau d'interface et renvoie son élément HTML, et la fonction `monter` l'appelle, insère l'élément dans une racine et renvoie une fonction qui le retire.
2. La fonction `monter` reçoit la fonction du composant au lieu d'un élément déjà construit, ce qui laisse au framework le choix du moment de la construction.
3. Une interface qui lit les données une seule fois au montage n'affiche pas les changements suivants, et il lui faut un lien entre le changement des données et la mise à jour de la vue.
