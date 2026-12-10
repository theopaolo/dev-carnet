---
title: 'Ajouter un tarif avec Strategy'
order: 5
publishedAt: "2026-10-15"
updatedAt: "2026-12-10"
---

# Ajouter un tarif avec Strategy

Le programme des ateliers applique le prix du catalogue à chaque réservation. Vous allez y ajouter un tarif solidaire, égal à la moitié du prix normal arrondie au centime le plus proche. Pour un prix de 2 001 centimes, la réservation enregistre donc 1 001 centimes.

Travaillez dans une copie du [programme de départ `ateliers.ts`](/ressources/poo-patterns-frameworks/ateliers.ts). Le [démarrage de l'atelier](/poo-patterns-frameworks/10-exercice/) explique comment l'exécuter. Les assertions du départ doivent passer après chaque étape.

## Le problème

La solution la plus directe ajoute un troisième paramètre à `reserver` et une condition dans son calcul.

```ts
const montantCentimes = tarif === "solidaire"
	? Math.round(atelier.prixCentimes / 2)
	: atelier.prixCentimes;
```

Elle fonctionne pour deux tarifs. Pourtant, chaque nouveau tarif, étudiant ou groupe, ajoute une branche dans `reserver`, une méthode qui vérifie déjà l'atelier, le courriel, les doublons et les places. Les règles de prix et les règles d'inscription finissent mélangées au même endroit.

Strategy range chaque façon de calculer dans son propre objet, derrière un contrat commun. `reserver` reçoit l'un de ces objets et l'utilise sans savoir lequel.

## La refacto pas à pas

### Étape 1, le contrat

Ajoutez cette interface au-dessus de la classe `Inscriptions`. Elle décrit ce que tout tarif sait faire : recevoir un prix en centimes et renvoyer un montant en centimes entiers, positif ou nul.

```ts
interface Tarif {
	appliquer(prixCentimes: number): number;
}
```

### Étape 2, les classes qui le respectent

Écrivez une classe par tarif, juste sous l'interface. Chacune implémente `Tarif` avec sa propre règle.

```ts
class TarifNormal implements Tarif {
	appliquer(prixCentimes: number): number {
		return prixCentimes;
	}
}

class TarifSolidaire implements Tarif {
	appliquer(prixCentimes: number): number {
		return Math.round(prixCentimes / 2);
	}
}
```

### Étape 3, le code qui utilise le contrat

`reserver` reçoit maintenant un tarif et lui confie le calcul du montant. Remplacez la méthode `reserver` par celle-ci. Deux choses changent : le troisième paramètre et le calcul de `montantCentimes`.

```ts
class Inscriptions {
	// Les champs, le constructeur et les autres méthodes ne changent pas.

	reserver(atelierId: number, email: string, tarif: Tarif = new TarifNormal()): Reservation {
		const atelier = this.#ateliers.find(a => a.id === atelierId);
		if (!atelier) throw new Error("Atelier inconnu");
		const adresse = email.trim().toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) throw new Error("Courriel invalide");
		if (this.#reservations.some(r => r.atelierId === atelierId && r.email === adresse))
			throw new Error("Déjà inscrit");
		if (this.#reservations.filter(r => r.atelierId === atelierId).length >= atelier.capacite)
			throw new Error("Atelier complet");
		const montantCentimes = tarif.appliquer(atelier.prixCentimes);
		if (!Number.isSafeInteger(montantCentimes) || montantCentimes < 0)
			throw new Error("Montant invalide");
		const reservation = {
			id: this.#prochainId++, atelierId, email: adresse, montantCentimes,
		};
		this.#reservations.push(reservation);
		this.#notifications.push(`Confirmation ${reservation.id} pour ${adresse}`);
		return { ...reservation };
	}
}
```

La valeur par défaut garde valides les appels à deux arguments du départ. Le contrôle refuse un montant impossible, comme `NaN` ou une valeur négative, avant d'enregistrer quoi que ce soit.

### Étape 4, le branchement

Le code qui appelle `reserver` choisit le tarif et le lui transmet. Ajoutez ces lignes après les assertions du départ. L'atelier Photo a encore une place à cet endroit.

```ts
ateliers[1].prixCentimes = 2001;
const mia = inscriptions.reserver(2, "mia@example.test", new TarifSolidaire());
assert.equal(mia.montantCentimes, 1001);
```

Fournir ainsi l'objet en paramètre s'appelle une **injection de dépendance**. Le [corrigé `ateliers-tarifs.ts`](/ressources/poo-patterns-frameworks/ateliers-tarifs.ts) contient le programme complet, avec d'autres vérifications.

## À vous

Ajoutez un tarif étudiant, égal à 70 % du prix arrondi au centime, sans modifier la classe `Inscriptions`. `new TarifEtudiant().appliquer(2001)` doit valoir 1 401.

## La même idée avec une fonction

Le contrat `Tarif` ne contient qu'une méthode, qui reçoit un prix et renvoie un montant. Une fonction fait exactement cela. En TypeScript, un type de fonction peut donc remplacer l'interface, et chaque tarif devient une constante.

```ts
type CalculTarif = (prixCentimes: number) => number;

const tarifNormal: CalculTarif = prix => prix;
const tarifSolidaire: CalculTarif = prix => Math.round(prix / 2);
```

Dans cette version, `reserver` déclare `tarif: CalculTarif = tarifNormal` et calcule `tarif(atelier.prixCentimes)`. L'appel devient `inscriptions.reserver(2, "mia@example.test", tarifSolidaire)`. Vous utilisez déjà ce mécanisme pour trier un tableau. Dans `[...ateliers].sort((a, b) => a.prixCentimes - b.prixCentimes)`, `sort` garde l'algorithme de tri, et la fonction de comparaison décide de l'ordre.

Les classes restent préférables quand une stratégie regroupe plusieurs opérations, par exemple un tarif qui calcule un montant et fournit aussi son libellé. Elles conviennent aussi quand un framework comme Angular ou NestJS crée les objets à partir de classes.

## Pour réviser

Le schéma suivant vient de la [fiche Strategy](/ressources/poo-patterns-frameworks/fiches/strategy.html). Il applique le pattern aux modes de livraison d'une boutique, au lieu des tarifs des ateliers.

<figure class="croquis">
<svg viewBox="0 0 360 476" role="img" aria-labelledby="strategy-sk-titre strategy-sk-desc">
<title id="strategy-sk-titre">Strategy appliqué aux modes de livraison</title>
<desc id="strategy-sk-desc">Commande utilise l'interface ModeLivraison. Standard, Express et Relais implémentent cette interface. Un nouveau mode, Coursier, s'ajouterait sans modifier Commande.</desc>
<defs>
<filter id="strategy-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="476">
<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7"/>
<feDisplacementMap in="SourceGraphic" scale="2"/>
</filter>
<marker id="strategy-fleche-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
<marker id="strategy-fleche-trait" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse">
<path class="tete-trait" d="M1 1 L8 5 L1 9"/>
</marker>
</defs>
<g filter="url(#strategy-crayon)">
<rect class="sk-box" x="16" y="22" width="150" height="54"/>
<path class="sk-line sk-dash" d="M91 76 L91 127" marker-end="url(#strategy-fleche-trait)"/>
<rect class="sk-box" x="16" y="130" width="230" height="82"/>
<path class="sk-line" d="M16 176 L246 176"/>
<path class="sk-line sk-dash" d="M131 226 L131 246 M64 246 L296 246 M64 246 L64 268 M180 246 L180 268 M296 246 L296 268"/>
<polygon class="sk-tri" points="131,212 123,226 139,226"/>
<rect class="sk-box" x="12" y="268" width="104" height="70"/>
<rect class="sk-box" x="128" y="268" width="104" height="70"/>
<rect class="sk-box" x="244" y="268" width="104" height="70"/>
<path class="sk-line" d="M12 298 L116 298 M128 298 L232 298 M244 298 L348 298"/>
<rect class="sk-ghost" x="244" y="374" width="104" height="50"/>
<path class="sk-pen" d="M188 82 C178 82 172 74 171 62" marker-end="url(#strategy-fleche-stylo)"/>
<path class="sk-pen" d="M300 213 C290 222 262 216 252 202" marker-end="url(#strategy-fleche-stylo)"/>
<path class="sk-pen" d="M132 362 Q128 348 106 343" marker-end="url(#strategy-fleche-stylo)"/>
<path class="sk-pen" d="M322 437 Q326 431 318 428" marker-end="url(#strategy-fleche-stylo)"/>
</g>
<text class="t-name" x="91" y="46" text-anchor="middle">Commande</text>
<text class="t-code-muted" x="91" y="65" text-anchor="middle">recapitulatif(mode)</text>
<text class="t-stereo" x="131" y="149" text-anchor="middle">«interface»</text>
<text class="t-name" x="131" y="167" text-anchor="middle">ModeLivraison</text>
<text class="t-code" x="28" y="194">frais(sousTotal): number</text>
<text class="t-code" x="28" y="207">delaiJours(): number</text>
<text class="t-name" x="64" y="290" text-anchor="middle">Standard</text>
<text class="t-code-muted" x="64" y="316" text-anchor="middle">490 centimes</text>
<text class="t-code-muted" x="64" y="330" text-anchor="middle">3 jours</text>
<text class="t-name" x="180" y="290" text-anchor="middle">Express</text>
<text class="t-code-muted" x="180" y="316" text-anchor="middle">990 + 5 %</text>
<text class="t-code-muted" x="180" y="330" text-anchor="middle">1 jour</text>
<text class="t-name" x="296" y="290" text-anchor="middle">Relais</text>
<text class="t-code-muted" x="296" y="316" text-anchor="middle">290 centimes</text>
<text class="t-code-muted" x="296" y="330" text-anchor="middle">4 jours</text>
<text class="t-ghost" x="296" y="396" text-anchor="middle">Coursier</text>
<text class="t-hand" x="296" y="415" text-anchor="middle">demain&nbsp;?</text>
<text class="t-hand"><tspan class="b" x="186" y="34">Le client.</tspan><tspan x="186" y="52">Il appelle mode.frais()</tspan><tspan x="186" y="70">sans savoir qui répond.</tspan></text>
<text class="t-hand" x="100" y="108">utilise</text>
<text class="t-hand"><tspan class="b" x="258" y="146">Le contrat.</tspan><tspan x="258" y="164">La même</tspan><tspan x="258" y="182">question</tspan><tspan x="258" y="200">pour tous.</tspan></text>
<text class="t-hand" x="190" y="240">implémentent</text>
<text class="t-hand"><tspan class="b" x="18" y="368">Les variantes.</tspan><tspan x="18" y="386">Même contrat, chacune</tspan><tspan x="18" y="404">sa règle de calcul.</tspan></text>
<text class="t-hand" text-anchor="end"><tspan x="346" y="452">Un mode de plus&nbsp;? Une classe de plus.</tspan><tspan x="346" y="470">Commande ne change pas.</tspan></text>
</svg>
</figure>

La fiche ajoute les rôles, les cas où l'on reconnaît le pattern et une question. La [fiche de Refactoring.Guru](https://refactoring.guru/fr/design-patterns/strategy) le présente avec d'autres exemples. Si plusieurs endroits du programme doivent choisir le même tarif, la séance [Factory](/poo-patterns-frameworks/04-factory/) regroupe ce choix.
