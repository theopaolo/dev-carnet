---
title: 'La maquette et le test'
order: 14
niveau: fondamental
publishedAt: "2026-09-27"
updatedAt: "2026-12-06"
---

# La maquette et le test

**Question du chapitre : comment transformer des wireframes en prototype et vérifier par un test qu'une personne arrive à réserver ?**

Transformez vos wireframes en maquettes, puis reliez les écrans pour créer un prototype. Faites tester la réservation et corrigez les difficultés observées.

## De la maquette au prototype

La maquette, ou *mockup*, ajoute aux wireframes les styles et les composants choisis. Ajustez la mise en page si un titre déborde ou si une information passe inaperçue.

Le prototype relie les écrans pour essayer le parcours : choisir une séance, remplir le formulaire et voir la confirmation. Il peut utiliser des [wireframes en gris](/ux-ui/09-zoning-et-wireframes/#le-prototype) ou, comme ici, des maquettes avec leurs styles.

Précisez à la personne qui teste que la réservation est simulée : aucune place n'est enregistrée et aucun e-mail n'est envoyé.

Pour relier les écrans dans Figma :

1. Ouvrez l'onglet "Prototype", dans le panneau de droite.
2. Sélectionnez le bouton. Au survol, un cercle "+" apparaît sur son bord : tirez-le jusqu'à l'écran qui doit s'afficher. Une flèche relie alors le bouton à cet écran.
3. Gardez le déclencheur "On click" et l'action "Navigate to".
4. Lancez le prototype avec le bouton de présentation, en haut à droite.

Penpot a un mode Prototype qui fonctionne de la même façon.

## Une page en mobile et en desktop

Créez le parcours mobile dans une frame de 390 px de large. Adaptez ensuite la fiche atelier à une frame de 1280 px pour l'ordinateur. Essayez-la aussi à 320 px si possible. Ces largeurs servent à tester la mise en page. Dans le code, les *breakpoints* sont les largeurs auxquelles la disposition change. Choisissez-les selon l'espace nécessaire au contenu.

Vérifiez les titres longs, les boutons, les messages d'erreur et l'ordre des informations. Sur grand écran, limitez la largeur du texte. Sur petit écran, empilez les éléments et laissez le texte passer à la ligne.

Notez deux règles pour le code, par exemple : "les cartes passent en une colonne quand elles ne tiennent plus" et "le bouton occupe la largeur disponible sur téléphone". Adaptez la disposition au lieu de réduire une capture. Vous vérifierez ces règles dans le navigateur une fois la page codée.

## Les informations utiles pour coder

Près de votre maquette, indiquez :

- Les styles, les tokens et les composants utilisés.
- Ce qui varie dans chaque composant : texte, disponibilité, sélection, erreur.
- Les réactions attendues au clavier et les messages à annoncer.
- Le [schéma d'enchaînement](/ux-ui/10-user-flow-sequence-uml/#exercice) et les règles d'adaptation aux largeurs.

Décrivez aussi un composant en deux phrases simples en anglais. Exemple : "The button label describes the action. Keyboard focus is shown with a visible outline."

### Données et éco-conception

Utilisez des données fictives et les champs du brief. Justifiez tout champ ajouté. Prévoyez près du formulaire une explication sur l'usage des données et un lien vers les informations de confidentialité, dont la CNIL décrit le contenu dans sa page [Informer les personnes](https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence).

Prévoyez des messages distincts pour une réservation confirmée, une demande en attente et un échec d'envoi.

Expliquez un choix d'éco-conception : utiliser une police système, réduire la taille des images ou éviter les vidéos automatiques pour limiter les téléchargements. Le [Référentiel général d'écoconception des services numériques](https://ecoresponsable.numerique.gouv.fr/publications/referentiel-general-ecoconception/) propose d'autres critères. Vous mesurerez le poids des pages et le nombre de requêtes sur le site codé.

### Avant de faire tester

Comparez chaque règle du [brief MJC](/ux-ui/04-brief-et-entretiens/#les-regles-du-projet) avec un contenu ou un état de votre maquette. Cette vérification relie les critères d'acceptation des stories aux écrans à développer.

| Règle du brief | Ce que les écrans doivent permettre de vérifier |
| --- | --- |
| Essai gratuit, sans engagement, pour les 15–25 ans, débutants compris | Ces informations sont accessibles avant de réserver. Aucun paiement n'est demandé. |
| Matériel fourni | La fiche et le récapitulatif précisent quoi apporter : tenue adaptée pour le sport, téléphone suffisant pour la photo. |
| Prénom, nom, âge, e-mail et séance | Le formulaire comporte ces informations avec leurs libellés et les messages de correction utiles. |
| Réservation autorisée aux mineurs | Une personne de 17 ans peut réserver. Un message lui demande d'apporter une autorisation parentale le jour de la séance. |
| Dix places par séance | Une séance complète propose la liste d'attente. Son résultat annonce l'attente et le contact par e-mail si une place se libère, sans annoncer de place réservée. |
| Confirmation | Le récapitulatif donne l'atelier, la date, l'heure, le lieu et ce qu'il faut apporter. |

Le prototype simule ces résultats. Le code devra ensuite appliquer et tester les règles, notamment les âges autorisés et le nombre de places.

Vérifiez aussi que :

- Les écrans affichent les noms d'ateliers, les libellés et les messages prévus pour le site.
- Les cas d'erreur, de confirmation, de séance complète et d'accord parental ont chacun un écran ou un message.
- Le parcours permet de vérifier les critères de votre story de réservation.
- Le texte courant atteint le contraste minimal de 4,5:1.
- Un titre d'atelier long tient dans sa carte.

## Le test d'utilisabilité

Un test d'utilisabilité consiste à observer une personne qui essaie d'accomplir une tâche avec le prototype.

| Étape | Ce que vous faites |
| --- | --- |
| 1. Donner une tâche | "Choisis un atelier pour ton âge, puis réserve une séance d'essai." |
| 2. Demander de penser à voix haute (*think aloud*) | Invitez la personne à dire ce qu'elle cherche et ce qu'elle s'attend à obtenir en cliquant. |
| 3. Observer sans guider | Laissez-la choisir ses actions. Si elle demande où cliquer, demandez-lui ce qu'elle essaierait. |
| 4. Prendre des notes | Relevez les hésitations, les blocages et le résultat de la tâche. |

En cas de blocage, notez ce que la personne cherchait et ce que l'écran affichait. Cherchez ce qui peut être amélioré dans l'interface.

La consigne "Réserve une séance" permet de vérifier si la personne trouve comment faire. "Clique sur Réserver" lui indique déjà où agir.

Un seul essai peut révéler une difficulté, mais ne suffit pas à repérer tous les problèmes.

## Exercice

### Assembler la maquette

Travaillez dans votre fichier de projet.

1. Partez de vos trois wireframes en gris de la MJC des Tilleuls et gardez-en une copie. Si vous n'en avez pas, dessinez rapidement la liste des ateliers, la fiche et la réservation.
2. Choisissez les contenus à partir du [brief](/ux-ui/04-brief-et-entretiens/#le-brief) et des besoins recueillis en entretien.
3. Appliquez vos styles et composants, puis reliez les écrans.
4. Vérifiez les points de la liste "Avant de faire tester".

Rendu : le prototype avec ses trois écrans et les états du brief, son schéma d'enchaînement et les notes pour le code. Ces notes comprennent la fiche atelier en mobile et en desktop, les règles d'adaptation, les données et le choix d'éco-conception.

Pour une première version, terminez d'abord la fiche dans les deux formats, le formulaire et la confirmation. La liste peut rester en wireframe. Dessinez les messages d'erreur et de liste d'attente. Signalez les interactions manquantes : elles restent à terminer et à tester.

### Tester l'inscription

Faites tester votre prototype par une personne qui n'a pas participé à sa conception. Donnez cette tâche, puis observez sans guider :

> Tu veux essayer une activité à la MJC des Tilleuls. Choisis un atelier qui correspond à ton âge et à tes disponibilités, puis réserve une séance d'essai. À la fin, dis ce que tu as réservé et ce qu'il te reste à faire avant de venir.

Corrigez le principal problème, puis faites réessayer. Vérifiez aussi que les messages de séance complète et d'accord parental sont compréhensibles.

Notez dans votre rendu la tâche donnée, une action ou une hésitation observée, votre correction et le résultat du nouvel essai. Si vous n'avez pas pu refaire l'essai, indiquez "à retester" et le résultat attendu. Sans test, indiquez "non testé" et préparez la tâche à donner. N'inventez pas de retour utilisateur.

Ce test porte sur la compréhension des écrans et du parcours. Vérifiez ensuite la navigation au clavier et le fonctionnement réel du formulaire sur la page codée.

### Vérifier votre rendu individuel

Ouvrez votre fichier et vérifiez qu'il contient :

- Une variable appliquée et sa correspondance CSS.
- Un composant, deux instances et leurs états.
- Le parcours cliquable et son schéma.
- La fiche atelier en mobile et en desktop, avec un contraste mesuré.
- Votre observation de test, la correction et ce qui reste à vérifier.

## Pour aller plus loin

- [Guide de prototypage dans Figma](https://help.figma.com/hc/fr/articles/360040314193-Guide-de-prototypage-dans-Figma), aide de Figma.
- [Thinking Aloud: The #1 Usability Tool](https://www.nngroup.com/articles/thinking-aloud-the-1-usability-tool/), Nielsen Norman Group, sur le test où la personne pense à voix haute. En anglais.

## Pour la discussion

- Quel choix UI aide votre persona à décider de s'inscrire ?
- Quel état manquait dans vos wireframes ?
- Qu'avez-vous changé après avoir vu quelqu'un utiliser la maquette ?

## À retenir

1. Une maquette ajoute aux wireframes les styles et les composants choisis, et un prototype relie les écrans pour essayer le parcours.
2. Avant de faire tester une maquette, on vérifie que chaque règle du brief correspond à un contenu ou à un état des écrans.
3. Un test d'utilisabilité donne une tâche sans dire où cliquer, invite la personne à penser à voix haute et l'observe sans la guider.
