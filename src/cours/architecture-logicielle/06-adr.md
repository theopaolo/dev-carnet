---
title: "ADR"
order: 6
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# ADR

**Question du chapitre : comment consigner une décision d'architecture pour qu'une équipe comprenne encore ses raisons six mois plus tard ?**

Lorsqu'une nouvelle développeuse arrive sur un projet et découvre une base de données inattendue ou un découpage surprenant, le code lui montre comment le système fonctionne, jamais pourquoi il a été construit ainsi. Les discussions qui ont mené au choix ont disparu dans des fils de messagerie ou des réunions oubliées. Les **ADR** (*Architecture Decision Records*) répondent à ce problème par une méthode légère : un fichier court par décision, écrit en texte brut et versionné dans le même dépôt que le code.

## Pourquoi les grands documents d'architecture échouent

Michael Nygard a formalisé les ADR en 2011 à partir d'un constat récurrent sur les projets logiciels : les dossiers d'architecture de cinquante pages rédigés au démarrage sont presque toujours abandonnés dès les premières semaines de développement. Ils demandent trop d'effort pour être mis à jour à chaque changement de cap, finissent par contredire le code réel et personne ne leur fait plus confiance.

Un ADR inverse cette approche. Au lieu de maintenir un document global qui décrit l'état complet du système, l'équipe tient un journal chronologique de décisions courtes (une à deux pages au maximum), rangées dans un dossier du dépôt comme `docs/adr/` et numérotées dans l'ordre (`0001-`, `0002-`, `0003-`). Comme chaque fichier vit dans Git aux côtés du code, une même pull request peut modifier le logiciel et enregistrer la décision qui explique ce changement.

## Anatomie d'un ADR complet

Le modèle d'origine de Michael Nygard repose sur cinq éléments : un titre court, un statut, le contexte, la décision et les conséquences. En pratique, ajouter trois sections courtes (**contraintes et critères**, **hypothèses et preuves**, **alternatives considérées** et **réexamen**) rend la décision beaucoup plus facile à relire et à remettre en question le jour où le projet évolue.

Voici un ADR complet rédigé pour **La Nef**, une salle de concerts associative de 450 places exploitée par deux développeurs.

```markdown
# ADR-004 : Rendu hybride pour le site public et l'outil interne de La Nef

- Statut : Accepté
- Date : 2026-04-12
- Auteurs : Camélia, Théo
- Périmètre : frontend et rendu web

## Contexte
La Nef expose trois ensembles de pages aux besoins opposés : des pages fixes
(accès, histoire, mentions légales) qui changent moins de dix fois par an,
une programmation publique avec jauge de places qui reçoit des pics de 1 500
requêtes en trois minutes à l'ouverture d'une vente, et un outil interne de
production utilisé chaque jour par six permanents authentifiés. L'équipe compte
deux développeurs qui maîtrisent TypeScript et ne dispose pas d'administrateur
système dédié.

## Contraintes et critères
Contraintes : les pages de concerts doivent être indexables par les moteurs de
recherche et affichables en moins d'une seconde sur réseau mobile 4G.
Critères : temps du premier affichage, résistance aux pics de billetterie,
simplicité d'exploitation et coût de maintenance pour deux personnes.

## Hypothèses et preuves
Les journaux de la saison passée (preuve) confirment un pic maximal de 920
requêtes en trois minutes lors de l'ouverture d'un concert complet. L'objectif
de 1 500 requêtes en trois minutes intègre une marge de croissance (hypothèse
à revérifier après la rentrée d'automne).

## Décision
Nous utilisons un rendu hybride : génération statique (SSG) pour les pages
fixes, rendu serveur (SSR) avec cache HTTP de 30 secondes sur les pages de
programmation publiques, et rendu côté client (CSR) pour l'outil interne de
production. Les routes de réservation et de paiement restent en SSR sans cache.

## Alternatives considérées
Application 100 % CSR (SPA) : hébergement très simple, mais premier affichage
plus lent sur mobile et vérification SEO fragile pour les fiches concerts.
Application 100 % SSR sans cache : fraîcheur absolue, mais charge CPU élevée
au moment des pics de mise en vente et risque de saturation de la base.

## Conséquences
Positives : les pages fixes et la programmation encaissent un pic de trafic
sans solliciter la base à chaque visite, et l'outil interne reste réactif.
Négatives : trois politiques de cache et de déploiement cohabitent dans le
même projet. Une erreur de configuration (par exemple lire un cookie de
session dans un composant partagé) peut faire basculer une page statique ou
mise en cache en SSR dynamique. Le nombre de places affiché sur la fiche
concert peut avoir jusqu'à 30 secondes de retard avant l'entrée dans le tunnel
de réservation.

## Réexamen
Nous rouvrons cette décision si les tests de charge montrent plus de 1 % de
requêtes en erreur lors d'un pic de 1 500 requêtes en trois minutes, si le
décalage de 30 secondes provoque des abandons répétés au panier, ou si
l'équipe décide de séparer l'outil interne dans un dépôt indépendant.
```

Chaque section remplit une fonction précise. Le **contexte** pose les chiffres et les limites humaines sans jugement de valeur. Les **alternatives considérées** évitent qu'un collègue propose six mois plus tard une piste déjà écartée pour de bonnes raisons. Les **conséquences** assument explicitement ce que l'équipe perd. Enfin, la section **réexamen** fixe des seuils observables qui éviteront de débattre à l'intuition.

## Adapter la taille au risque avec la version minimale

Un ADR n'a pas besoin de faire deux pages lorsque le choix reste circonscrit et peu risqué. Une décision sur une bibliothèque HTTP ou un outil de formatage tient très bien en dix lignes, à condition de conserver le contexte et au moins une conséquence négative.

```markdown
# ADR-003 : Utiliser fetch natif plutôt qu'Axios

- Statut : Accepté
- Date : 2026-03-18

## Contexte
L'outil interne cible uniquement des navigateurs récents et Node.js 22 LTS,
qui fournissent tous l'API fetch nativement.

## Décision
Utiliser fetch natif enveloppé dans une petite fonction interne pour les appels
à l'API de La Nef.

## Conséquences
+ Une dépendance externe en moins à auditer et à mettre à jour.
+ API standard connue de l'équipe et sans surpoids dans le bundle client.
- Gestion des erreurs HTTP (statuts 4xx et 5xx) et des délais d'attente à
  écrire nous-mêmes dans la fonction d'enveloppe.
```

Dosée au risque réel de la décision, cette sobriété empêche l'écriture d'ADR de devenir une corvée bureaucratique. Un changement de base de données ou d'authentification mérite une page complète, alors qu'un choix de client HTTP tient en un écran.

## Remplacer un ADR sans jamais le réécrire

Une règle fondamentale gouverne le cycle de vie d'un ADR : **un ADR accepté ne se réécrit jamais quand l'équipe change d'avis**. Modifier l'ancien fichier effacerait les raisons pour lesquelles le système a fonctionné d'une certaine manière pendant des mois.

Lorsque le contexte évolue et rend une décision caduque, l'équipe rédige un nouvel ADR avec un nouveau numéro, y décrit le nouveau contexte et le nouveau choix, puis passe le statut de l'ancien ADR à **Remplacé** en ajoutant un lien vers son successeur.

```mermaid
stateDiagram-v2
    accTitle: Cycle de vie d'un ADR
    accDescr: Un ADR naît à l'état Proposé, puis passe à Accepté ou Rejeté après revue d'équipe. Un ADR accepté n'est pas réécrit : lorsqu'un choix change, un nouvel ADR le fait passer à l'état Remplacé.
    [*] --> Proposé
    Proposé --> Accepté : revue d'équipe
    Proposé --> Rejeté : revue d'équipe
    Accepté --> Remplacé : un nouvel ADR prend le relais
    Remplacé --> [*]
```

<details class="course-details">
<summary>Aller plus loin : exemple de remplacement entre deux ADR</summary>

Imagine qu'une association culturelle ait d'abord adopté **ADR-002 : SQLite embarqué pour la gestion des adhérents** en 2025, parce que l'outil tournait sur un seul poste pour 400 membres sans administrateur système. Un an plus tard, l'association ouvre un portail web sur deux serveurs pour assurer la continuité pendant les mises à jour : le seuil de réexamen inscrit dans ADR-002 est franchi.

L'équipe crée alors **ADR-011 : Migrer vers PostgreSQL géré en France**, qui référence `Remplace : ADR-002`, détaille le plan de migration des données, le surcoût mensuel accepté et la simplification du déploiement multi-serveurs. Dans ADR-002, on change uniquement l'en-tête en `Statut : Remplacé par ADR-011`. Toute personne qui parcourt `docs/adr/` comprend en deux minutes pourquoi SQLite a existé, combien de temps il a suffi et quel fait précis a déclenché la migration.

</details>

## Rédiger et relire un ADR en équipe

La valeur d'un dossier d'ADR se mesure à sa lisibilité pour quelqu'un qui n'a pas assisté aux discussions. Six habitudes de rédaction font toute la différence :

- **Chiffrer le contexte.** Écrire "l'application reçoit beaucoup de trafic" ne permet aucune vérification. Préciser "450 places, pic de 1 500 requêtes en trois minutes, deux développeurs" ancre immédiatement le choix dans la réalité.
- **Rester concis.** Une à deux pages suffisent. Si un ADR s'étire sur cinq pages, il mélange probablement plusieurs décisions qui gagneraient à être séparées.
- **Versionner avec le code.** Placer les fichiers dans `docs/adr/` relie directement chaque décision aux commits et aux pull requests qui la mettent en œuvre.
- **Assumer au moins une conséquence négative.** Un ADR qui ne cite que des avantages traduit un manque de recul ou une analyse orientée pour défendre une préférence.
- **Rendre l'incertitude visible.** Distinguer explicitement ce qui a été mesuré (preuve) de ce qui reste estimé (hypothèse), en précisant comment vérifier chaque hypothèse décisive.
- **Poser un seuil de réexamen observable.** Éviter les formules vagues comme "si les performances se dégradent" au profit d'un signal concret ("si plus de 1 % des écritures dépassent 500 ms sur sept jours" ou "si le service passe sur plusieurs machines").

En équipe, un ADR se relit dans une pull request exactement comme du code. Les *conventional comments* (commentaires préfixés par leur intention) aident à garder une revue précise et constructive :

```text
question: le seuil de 1 500 requêtes en trois minutes vient-il des journaux de
la saison passée ou d'une hypothèse de l'équipe ?

issue (blocking): aucune conséquence négative n'est listée dans l'ADR, alors
que le cache de 30 secondes crée un décalage sur le stock affiché.

suggestion: mentionner explicitement le plan de migration si le nombre de
serveurs passe à deux.

praise: les critères de réexamen sont mesurables et liés aux métriques réelles.
```

Dès qu'une discussion dans une revue de code touche à un choix structurant (par exemple "pourquoi introduire un ORM ici ?"), demander un court ADR évite que la raison du choix reste enfouie dans un fil de commentaires impossible à retrouver trois mois plus tard.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis rédige deux ADR distincts :

1. Un **ADR minimal** (une dizaine de lignes) pour un choix ciblé et peu risqué, par exemple une bibliothèque utilitaire ou un outil de validation, comprenant le contexte, la décision, deux conséquences positives et au moins une conséquence négative.
2. Un **ADR complet** (avec contexte chiffré, contraintes et critères, hypothèses et preuves, alternatives considérées, conséquences positives et négatives, et seuil de réexamen mesurable) pour une décision structurante comme la base de données, l'authentification ou le mode de rendu.

Exemple de couple cohérent pour une librairie indépendante : `ADR-001` (complet) justifie le choix d'un monolithe modulaire avec PostgreSQL géré pour le catalogue et les commandes (seuil de réexamen : temps de réponse p95 supérieur à 400 ms pendant sept jours malgré l'indexation), et `ADR-002` (minimal) choisit un formatage natif des prix avec `Intl.NumberFormat` plutôt qu'une bibliothèque externe.

## À retenir

1. Un ADR consigne une décision d'architecture dans un fichier court, versionné avec le code, afin de préserver le contexte, les alternatives écartées et les raisons du choix dans la durée.
2. Un ADR accepté ne se réécrit pas quand le contexte change : l'équipe crée un nouvel ADR qui remplace l'ancien et conserve ainsi l'historique complet des arbitrages.
3. La qualité d'un ADR tient à quatre preuves de sérieux : un contexte chiffré, la séparation entre preuves et hypothèses, au moins une conséquence négative assumée et un seuil de réexamen observable.
