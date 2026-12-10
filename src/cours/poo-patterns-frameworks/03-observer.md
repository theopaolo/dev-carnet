---
title: 'Faire réagir les vues avec Observer'
order: 8
publishedAt: "2026-10-15"
updatedAt: "2026-10-23"
---

# Faire réagir les vues avec Observer

Après chaque confirmation ou annulation, une vue des places disponibles doit se mettre à jour. Cette vue est la partie de l'interface qui affiche les places restantes. D'autres réactions viendront ensuite, comme l'envoi d'un courriel. Quand l'utilisateur ferme la vue, elle ne doit plus rien recevoir.

Travaillez dans une copie d'[`ateliers.ts`](/ressources/poo-patterns-frameworks/ateliers.ts). Dans cette séance, un petit objet simule la vue, sans interface réelle.

## Le problème

La solution directe appelle chaque réaction dans `reserver`, juste après l'enregistrement, puis fait de même dans `annuler`.

```ts
this.#notifications.push(`Confirmation ${reservation.id} pour ${adresse}`);
this.#vue.actualiser(reservation);
this.#courriel.envoyer(reservation);
```

`Inscriptions` doit alors connaître chaque réaction et la recevoir dans son constructeur. Ajouter une réaction modifie la classe à plusieurs endroits, et une vue fermée n'a aucun moyen de se retirer.

Avec Observer, `Inscriptions` garde une liste d'abonnés, appelés observateurs, et les prévient tous après chaque changement. Elle ne connaît d'eux que leur contrat, et chacun peut s'abonner ou se retirer à tout moment.

## La refacto pas à pas

### Étape 1, le contrat

Ajoutez ce type et cette interface au-dessus de la classe `Inscriptions`. Un **événement** décrit un changement qui a déjà eu lieu, et tout observateur sait le recevoir.

```ts
type Evenement = { type: "confirmation" | "annulation"; reservation: Reservation };

interface Observateur {
	recevoir(evenement: Evenement): void;
}
```

### Étape 2, les classes qui le respectent

La vue devient un observateur. Pour la simulation, elle note le type de chaque changement reçu. Ajoutez-la sous l'interface.

```ts
class VueReservations implements Observateur {
	changements: string[] = [];

	recevoir(evenement: Evenement): void {
		this.changements.push(evenement.type);
	}
}
```

### Étape 3, le code qui utilise le contrat

Dans la classe `Inscriptions`, ajoutez les lignes marquées `+`. `abonner` et `desabonner` gèrent la liste, `#notifier` prévient chaque observateur, et `reserver` comme `annuler` appellent `#notifier` après leur travail.

```diff
 class Inscriptions {
 	// Les champs, le constructeur et les autres méthodes ne changent pas.
+	#observateurs = new Set<Observateur>();
+
+	abonner(observateur: Observateur): void {
+		this.#observateurs.add(observateur);
+	}
+
+	desabonner(observateur: Observateur): void {
+		this.#observateurs.delete(observateur);
+	}
+
+	#notifier(type: Evenement["type"], reservation: Reservation): void {
+		const evenement = { type, reservation: { ...reservation } };
+		for (const observateur of [...this.#observateurs]) {
+			try {
+				observateur.recevoir(evenement);
+			} catch (erreur) {
+				console.error("Réaction en échec :", erreur);
+			}
+		}
+	}
 
 	reserver(atelierId: number, email: string): Reservation {
 		// Les vérifications et l'enregistrement ne changent pas.
 		this.#notifications.push(`Confirmation ${reservation.id} pour ${adresse}`);
+		this.#notifier("confirmation", reservation);
 		return { ...reservation };
 	}
 
 	annuler(reservationId: number): void {
 		// La recherche et le retrait ne changent pas.
 		this.#notifications.push(`Annulation ${reservation.id} pour ${reservation.email}`);
+		this.#notifier("annulation", reservation);
 	}
 }
```

La boucle parcourt une copie de la liste, si bien qu'un désabonnement pendant l'envoi ne la perturbe pas. Le `try` affiche l'erreur d'un observateur sans bloquer les suivants ni annuler la réservation déjà enregistrée.

### Étape 4, le branchement

Le code qui crée la vue l'abonne, puis la retire quand la vue se ferme. Ajoutez ce scénario après les assertions du départ. L'atelier Photo a encore une place à cet endroit.

```ts
const vue = new VueReservations();
inscriptions.abonner(vue);
const mia = inscriptions.reserver(2, "mia@example.test");
assert.deepEqual(vue.changements, ["confirmation"]);

inscriptions.desabonner(vue);
inscriptions.annuler(mia.id);
assert.deepEqual(vue.changements, ["confirmation"]);
assert.equal(inscriptions.notifications.at(-1), `Annulation ${mia.id} pour mia@example.test`);
```

Le diagramme suivant montre l'ordre de ces appels. La vue ne reçoit pas l'annulation, car elle s'est désabonnée avant. Supprimer une vue du HTML ne suffirait pas, puisque `#observateurs` garde une référence vers elle.

```mermaid
sequenceDiagram
  accTitle: La vue reçoit les changements jusqu'à son désabonnement
  accDescr: La vue s'abonne auprès de l'objet inscriptions. Après l'enregistrement de la réservation, le sujet prévient la vue. Après le désabonnement, l'annulation ne la prévient plus.
  participant Vue
  participant Sujet as inscriptions
  Vue->>Sujet: abonner(vue)
  Sujet->>Sujet: reserver() enregistre la réservation
  Sujet->>Vue: recevoir(confirmation)
  Vue->>Sujet: desabonner(vue)
  Sujet->>Sujet: annuler() retire la réservation
  Note over Vue: La vue ne reçoit plus l'annulation
```

## À vous

Ajoutez un observateur `CompteurAnnulations` qui compte les annulations, sans modifier la classe `Inscriptions`. Après une réservation puis son annulation, son compteur doit valoir 1.

## La même idée avec des fonctions

Dans le code web, un observateur est le plus souvent une simple fonction. L'interface devient alors un type de fonction, et `abonner` peut renvoyer la fonction qui retire l'abonnement, ce qui remplace `desabonner`.

```ts
type Observateur = (evenement: Evenement) => void;

class Inscriptions {
	// Les autres membres ne changent pas. La méthode desabonner disparaît.

	abonner(observateur: Observateur): () => void {
		this.#observateurs.add(observateur);
		return () => {
			this.#observateurs.delete(observateur);
		};
	}
}
```

Dans `#notifier`, l'appel devient `observateur(evenement)`. Le code qui s'abonne garde la fonction de retrait qu'il reçoit.

```ts
const changements: string[] = [];
const desabonner = inscriptions.abonner(evenement => changements.push(evenement.type));
const mia = inscriptions.reserver(2, "mia@example.test");
desabonner();
inscriptions.annuler(mia.id);
assert.deepEqual(changements, ["confirmation"]);
```

Les stores de Svelte, la méthode `subscribe` de Redux et le store de [Mini-framework 2](/mini-framework/02-etat/) suivent cette forme. Le DOM garde l'autre forme, car [`removeEventListener`](https://developer.mozilla.org/fr/docs/Web/API/EventTarget/removeEventListener) doit recevoir la même fonction que `addEventListener`. On peut aussi transmettre un `AbortSignal` à `addEventListener`, puis appeler `abort()` sur son contrôleur.

## Pour réviser

Le schéma suivant vient de la [fiche Observer](/ressources/poo-patterns-frameworks/fiches/observer.html). Il applique le pattern au panier d'une boutique, au lieu des réservations des ateliers.

<figure class="croquis">
<svg viewBox="0 0 360 494" role="img" aria-labelledby="observer-sk-titre observer-sk-desc">
<title id="observer-sk-titre">Observer appliqué au panier d'une boutique</title>
<desc id="observer-sk-desc">Panier garde une liste d'observateurs et envoie à chacun un EtatPanier après chaque changement. Badge, Recap et Sauvegarde implémentent l'interface ObservateurPanier. Un nouvel abonné, Fidelite, s'ajouterait par un appel à abonner sans modifier Panier.</desc>
<defs>
<filter id="observer-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="494">
<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7"/>
<feDisplacementMap in="SourceGraphic" scale="2"/>
</filter>
<marker id="observer-fleche-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
<marker id="observer-fleche-trait" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse">
<path class="tete-trait" d="M1 1 L8 5 L1 9"/>
</marker>
</defs>
<g filter="url(#observer-crayon)">
<rect class="sk-box" x="16" y="22" width="170" height="112"/>
<path class="sk-line" d="M16 54 L186 54 M16 80 L186 80"/>
<path class="sk-line" d="M101 134 L101 175" marker-end="url(#observer-fleche-trait)"/>
<rect class="sk-box" x="16" y="178" width="230" height="66"/>
<path class="sk-line" d="M16 222 L246 222"/>
<path class="sk-line sk-dash" d="M131 258 L131 276 M64 276 L296 276 M64 276 L64 296 M180 276 L180 296 M296 276 L296 296"/>
<polygon class="sk-tri" points="131,244 123,258 139,258"/>
<rect class="sk-box" x="12" y="296" width="104" height="58"/>
<rect class="sk-box" x="128" y="296" width="104" height="58"/>
<rect class="sk-box" x="244" y="296" width="104" height="58"/>
<path class="sk-line" d="M12 326 L116 326 M128 326 L232 326 M244 326 L348 326"/>
<rect class="sk-ghost" x="244" y="392" width="104" height="50"/>
<path class="sk-pen" d="M214 104 C204 110 196 104 192 96" marker-end="url(#observer-fleche-stylo)"/>
<path class="sk-pen" d="M300 246 C288 254 260 250 251 234" marker-end="url(#observer-fleche-stylo)"/>
<path class="sk-pen" d="M150 380 Q146 366 112 358" marker-end="url(#observer-fleche-stylo)"/>
<path class="sk-pen" d="M322 456 Q326 450 318 446" marker-end="url(#observer-fleche-stylo)"/>
</g>
<text class="t-name" x="101" y="44" text-anchor="middle">Panier</text>
<text class="t-code-muted" x="28" y="71">#observateurs: […]</text>
<text class="t-code" x="28" y="97">abonner(o)</text>
<text class="t-code" x="28" y="111">desabonner(o)</text>
<text class="t-code" x="28" y="125">#notifier()</text>
<text class="t-code-muted" x="110" y="171">*</text>
<text class="t-stereo" x="131" y="197" text-anchor="middle">«interface»</text>
<text class="t-name" x="131" y="214" text-anchor="middle">ObservateurPanier</text>
<text class="t-code" x="28" y="238">panierModifie(etat: EtatPanier)</text>
<text class="t-name" x="64" y="318" text-anchor="middle">Badge</text>
<text class="t-code-muted" x="64" y="344" text-anchor="middle">nombreArticles</text>
<text class="t-name" x="180" y="318" text-anchor="middle">Recap</text>
<text class="t-code-muted" x="180" y="344" text-anchor="middle">totalCentimes</text>
<text class="t-name" x="296" y="318" text-anchor="middle">Sauvegarde</text>
<text class="t-code-muted" x="296" y="344" text-anchor="middle">lignes</text>
<text class="t-ghost" x="296" y="414" text-anchor="middle">Fidelite</text>
<text class="t-hand" x="296" y="433" text-anchor="middle">demain&nbsp;?</text>
<text class="t-hand"><tspan class="b" x="198" y="36">Le sujet.</tspan><tspan x="198" y="54">Il garde la liste</tspan><tspan x="198" y="72">de ses abonnés</tspan><tspan x="198" y="90">et les prévient tous.</tspan></text>
<text class="t-hand" x="120" y="160">prévient</text>
<text class="t-hand"><tspan class="b" x="258" y="194">Le contrat.</tspan><tspan x="258" y="212">Une méthode</tspan><tspan x="258" y="230">pour tous.</tspan></text>
<text class="t-hand" x="190" y="270">implémentent</text>
<text class="t-hand"><tspan class="b" x="18" y="386">Les observateurs.</tspan><tspan x="18" y="404">Chacun lit dans etat</tspan><tspan x="18" y="422">ce qui l'intéresse.</tspan></text>
<text class="t-hand" text-anchor="end"><tspan x="346" y="470">Un abonné de plus&nbsp;? Un appel à abonner().</tspan><tspan x="346" y="488">Panier ne change pas.</tspan></text>
</svg>
</figure>

La fiche ajoute les rôles, les cas où l'on reconnaît le pattern et une question. La [fiche de Refactoring.Guru](https://refactoring.guru/fr/design-patterns/observer) le présente avec d'autres exemples. Le chapitre [Mini-framework 5](/mini-framework/05-nettoyage/) rattache la durée d'un abonnement à celle de la vue qui l'a créé.
