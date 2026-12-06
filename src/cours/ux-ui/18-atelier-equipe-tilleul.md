---
title: "Atelier en équipe : le site de la MJC des Tilleuls"
order: 18
annexe: true
publishedAt: "2026-10-02"
updatedAt: "2026-12-06"
---

# Atelier en équipe : le site de la MJC des Tilleuls

En équipe, réalisez un parcours d’inscription en HTML, CSS et JavaScript pour le site de la MJC des Tilleuls. Appuyez-vous sur les documents de conception du projet si vous en avez : persona, user stories, wireframes ou maquette. Utilisez des données fictives : l’inscription est une simulation.

L’atelier se termine par une démonstration collective.

## Le parcours à réaliser

Choisissez une *user story* (US) : une phrase qui décrit le besoin d’un utilisateur. Le [chapitre sur les user stories](/ux-ui/06-user-stories/) explique comment l’écrire.

Exemple : "En tant que parent, je souhaite inscrire mon enfant à une activité adaptée à son âge."

Notez deux ou trois critères d’acceptation : des points à vérifier pour valider votre travail. Par exemple : "La fiche indique l’âge requis, les horaires et le tarif" et "Une adresse e-mail invalide affiche un message qui aide à la corriger".

Reliez ces cinq pages :

1. Accueil (`index.html`).
2. Liste des activités.
3. Détail d’une activité.
4. Formulaire d’inscription.
5. Confirmation de l’inscription simulée.

Quelques activités fictives suffisent, avec une seule fiche détaillée. Si le formulaire est mal rempli, affichez une erreur qui explique comment corriger la saisie. Une fois le formulaire correctement rempli, affichez la confirmation.

## Les composants au choix

Ajoutez un ou plusieurs composants accessibles, là où ils aident l’utilisateur :

- Une modale : une fenêtre au-dessus de la page, par exemple une aide. Partez de l’élément `<dialog>` et de sa méthode `showModal()`, qui gère Échap. Le [motif Dialog du W3C](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) décrit le comportement clavier attendu.
- Un accordéon : des sections que l’on ouvre et ferme, par exemple des questions fréquentes. Chaque section est un [disclosure sans JavaScript](/ux-ui/15-accessibilite-html-et-aria/#formulaires-et-messages) avec `<details>` et `<summary>`, ou un bouton avec `aria-expanded` comme dans [Un état qui change](/ux-ui/15-accessibilite-html-et-aria/#un-etat-qui-change).
- Des onglets : plusieurs panneaux de contenu, dont un seul est affiché à la fois. Suivez le [motif Tabs du W3C](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) : les rôles `tablist`, `tab` et `tabpanel`, `aria-selected` sur l’onglet actif et les flèches pour passer d’un onglet à l’autre.

## Les vérifications avant la démonstration

Avant la démonstration, gardez du temps pour tester et corriger le parcours complet.

- Faites le parcours sans souris : Tab et Maj+Tab pour vous déplacer, Entrée pour activer un lien, Entrée ou Espace pour un bouton. Le focus indique quel élément reçoit les actions du clavier : il doit avoir un repère visible. Testez aussi Échap pour fermer une modale ou les flèches pour changer d’onglet.
- Testez une erreur de formulaire, puis corrigez-la. Chaque champ doit avoir un libellé clair et l’erreur doit expliquer quoi corriger.
- Vérifiez les contrastes, le zoom à 200 % et l’affichage à 320 px de large. Tout doit rester lisible et utilisable.
- Avec un lecteur d’écran, comme VoiceOver ou NVDA, écoutez un champ, un bouton et le résultat du formulaire. Vérifiez les textes alternatifs des images utiles.
- Visez **100/100 en Accessibilité dans Lighthouse sur les cinq pages**. Utilisez un serveur local, comme Live Server. Ce score ne remplace pas les tests manuels.

Si vous n’avez pas terminé, indiquez ce qui fonctionne, ce qui reste à faire et les tests que vous n’avez pas pu effectuer.

## La démonstration

Pendant la démonstration, présentez votre US, le parcours au clavier, une erreur de formulaire et sa correction. Montrez le ou les composants choisis et expliquez vos tests et les difficultés restantes.

Chaque membre de l’équipe explique au moins un choix ou une correction qu’il a réalisé.

## La grille d’appréciation individuelle

Pour chaque équipe présentée, remplissez cette grille individuellement.

Votre prénom : …

Équipe observée : …

Pour chaque ligne, choisissez un avis et ajoutez un exemple court :

- **Satisfaisant** : ce qui a été montré fonctionne et se comprend.
- **À améliorer** : vous avez observé une difficulté. Précisez laquelle.
- **Non observé** : le point n’a pas été montré ou testé.

| Critère | Questions pour vous guider | Votre avis | Exemple ou remarque |
| --- | --- | --- | --- |
| Objectif et parcours | Le parcours répond-il à l’US ? Les informations et les actions sont-elles faciles à trouver ? | | |
| Lisibilité et images | Les textes sont-ils lisibles et contrastés ? Les images utiles ont-elles un texte alternatif adapté ? | | |
| Navigation au clavier | Peut-on terminer le parcours sans souris ? Le focus est-il visible et se déplace-t-il dans un ordre logique ? | | |
| Formulaire | Les champs sont-ils clairement nommés ? Peut-on corriger une erreur et obtenir une confirmation ? | | |
| Composants choisis | Peut-on les utiliser au clavier ? Sait-on si une section est ouverte ou fermée, ou quel onglet est actif ? | | |
| Tests | L’équipe explique-t-elle les résultats de ses tests et les points encore à vérifier ? | | |
| Choix et travail en équipe | L’équipe explique-t-elle ses choix ? Chaque membre présente-t-il sa contribution ? | | |

Terminez par :

- Un point réussi, avec un exemple.
- Une amélioration prioritaire, son intérêt pour l’utilisateur et une proposition concrète.

Exemple : "Les horaires et les tarifs sont faciles à trouver sur la fiche. Le bouton d’inscription est difficile à repérer. Augmenter son contraste aiderait les visiteurs à poursuivre leur inscription."
