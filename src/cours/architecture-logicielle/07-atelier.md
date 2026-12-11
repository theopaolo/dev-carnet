---
title: "Auditer et justifier une architecture"
order: 7
niveau: approfondissement
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Auditer et justifier une architecture

**Question du chapitre : comment auditer l'architecture d'un projet existant et défendre ses décisions de bout en bout ?**

Reprendre un projet déjà démarré (ou présenter sa propre architecture devant une équipe) confronte souvent à un empilement de choix pris dans l'urgence : un framework installé parce qu'il figurait dans un tutoriel, une base choisie par habitude, une API qui a grandi sans contrat clair. Auditer une architecture ne consiste pas à tout réécrire. La démarche consiste à rendre visibles les frontières du système, inventorier les choix existants par échelle, mesurer ce qui compte vraiment et consigner des décisions défendables par écrit comme à l'oral.

## Délimiter le système avec une vue de contexte

Avant d'ouvrir le dossier `src/` ou de débattre d'un framework, la première étape consiste à tracer une **vue de contexte**. Ce schéma représente le système comme une seule boîte noire au centre, entourée uniquement des personnes qui l'utilisent et des systèmes externes avec lesquels il échange. Aucun langage, aucune base interne ni aucune bibliothèque n'apparaît encore.

```mermaid
flowchart LR
    accTitle: Vue de contexte du système de La Nef
    accDescr: Le système La Nef au centre interagit avec trois groupes d'utilisateurs (le public, l'équipe de production, les agents de contrôle d'entrée) et trois systèmes externes (prestataire de paiement, service d'envoi d'e-mails et outil comptable de l'association).
    public["Public<br/>achète des billets"]
    prod["Équipe de production<br/>gère la saison"]
    agents["Agents à l'entrée<br/>scannent les billets"]
    sys["Système La Nef<br/>(périmètre du projet)"]
    pay["Prestataire de paiement<br/>(externe)"]
    mail["Service d'e-mails<br/>(externe)"]
    compta["Logiciel comptable<br/>(externe)"]
    public -- "consulte et réserve" --> sys
    prod -- "programme et suit" --> sys
    agents -- "valide les entrées" --> sys
    sys -- "encaissement" --> pay
    sys -- "envoi billets PDF" --> mail
    sys -- "export mensuel CSV" --> compta
```

Cette vue fixe immédiatement la ligne de partage des responsabilités. Sur **La Nef** (une salle de concerts associative de 450 places), l'équipe contrôle les données de programmation et de billets, mais dépend de trois tiers : si le prestataire de paiement est indisponible, les ventes s'arrêtent, et si le service d'e-mails bloque, les acheteurs ne reçoivent plus leur billet. Omettre une dépendance externe dès cette étape conduit presque toujours à oublier son mode dégradé ou son coût d'exploitation.

## Inventorier les choix par échelle et classer les arguments

Une fois le périmètre posé, l'audit recense les choix déjà présents dans le projet en les rangeant par échelle (déploiement, rendu web, organisation interne, interfaces, accès aux données et dépendances). Ce classement empêche de mélanger un choix d'hébergement avec une bibliothèque de dates et met en lumière la portée réelle d'un remplacement.

| Échelle | Choix observé dans La Nef | Origine | Parties touchées par un changement | Coût ou risque connu |
| --- | --- | --- | --- | --- |
| Déploiement | Monolithe Node.js sur une VM Linux | Décision d'équipe | Déploiement, supervision, sauvegardes | Faible tant qu'un serveur suffit |
| Rendu web | Astro (SSG + SSR) et Vue (CSR) | Décision d'équipe | Routes publiques, cache HTTP, build | Politiques de cache à documenter |
| Organisation interne | Modules Programmation, Billetterie, Production | Décision d'équipe | Imports internes, tests | Risque d'accès croisés sans linter |
| Interfaces | API REST JSON partagée web et mobile | Décision d'équipe | Site, outil interne, appli de scan | Rétrocompatibilité des vieux mobiles |
| Accès aux données | ORM avec chargement paresseux | Copié d'un tutoriel | Requêtes SQL, performances des listes | Risque de N+1 non encore mesuré |
| Dépendances | Bibliothèque tierce pour formater les dates | Installée par réflexe | Composants d'affichage | Dépendance superflue (`Intl` suffit) |

La colonne "Origine" révèle un tri salutaire. Toute justification existante tombe dans l'une de trois cases : une **décision argumentée** (elle s'appuie sur un contexte, des critères et des conséquences assumées), une **préférence assumée** ("l'équipe connaît mieux Vue que Svelte", qui reste légitime une fois explicitée avec ses coûts), ou un **choix par défaut non réexaminé** (copié d'un tutoriel ou installé par réflexe). L'audit se concentre en priorité sur les choix par défaut à forte portée, ici l'ORM configuré sans contrôle des requêtes générées, plutôt que de passer des heures sur un détail cosmétique.

## Formuler un scénario de qualité mesurable

*Approfondissement*

Dire qu'une architecture doit être "rapide", "fiable" ou "sécurisée" ne permet aucun arbitrage technique. Pour rendre une qualité testable, la méthode du Software Engineering Institute (SEI) la décrit sous la forme d'un **scénario de qualité en six composantes** :

1. **Source** : qui ou quoi déclenche l'événement (un utilisateur, un système externe, une panne matérielle) ?
2. **Stimulus** : quel événement précis arrive au système ?
3. **Environnement** : dans quel état se trouve le système à ce moment (charge normale, pic de trafic, maintenance) ?
4. **Partie du système** : quel composant ou quelle interface est sollicité ?
5. **Réponse attendue** : quel comportement le système doit-il produire ?
6. **Mesure** : quel seuil chiffré confirme que la réponse satisfait le besoin ?

Voici le scénario de performance et de cohérence appliqué à l'ouverture de billetterie de **La Nef** :

```text
Source            : 600 spectateurs sur mobile et ordinateur
Stimulus          : consultation de la fiche concert et lancement de réservations
Environnement     : pic d'ouverture de billetterie (1 500 requêtes en 3 minutes)
Partie du système : serveur de rendu, API de billetterie et base PostgreSQL
Réponse attendue  : les pages restent accessibles et aucune vente ne dépasse la
                    jauge de 450 places (pas de surréservation)
Mesure            : 95 % des pages concert servies en moins de 400 ms, 0 place
                    vendue au-delà de 450, moins de 0,5 % d'erreurs serveur
```

Un chiffre comme "400 ms" ou "1 500 requêtes" doit toujours porter son statut. S'il provient des journaux de la saison précédente ou d'un engagement contractuel, c'est une **preuve**. S'il a été choisi au jugé par l'équipe, il reste une **hypothèse** qu'il faut faire valider par le métier ou vérifier par une mesure réelle.

## Chiffrer une migration et défendre le choix à l'oral

Un audit sérieux ne se contente pas de critiquer un choix existant : lorsqu'il propose une alternative (par exemple remplacer un ORM paresseux par un *query builder* sur les routes critiques, ou migrer de SQLite vers PostgreSQL), il chiffre le coût de la transition.

Une estimation de migration ne se donne jamais en un seul bloc flou ("ça prendra deux semaines"). Elle se décompose en cinq postes vérifiables :

1. **Conversion des données** : écriture et test du script de transfert, vérification d'intégrité après copie.
2. **Adaptation du code** : nombre de fichiers, de requêtes ou de contrats d'interface à modifier.
3. **Tests** : adaptation des tests existants et écriture de tests ciblant les risques de la migration.
4. **Déploiement et bascule** : fenêtre de maintenance ou bascule sans coupure, mise à jour de l'hébergement.
5. **Retour arrière** : procédure concrète pour revenir à l'état précédent si la bascule échoue.

Quand un poste reste trop incertain, un essai limité de quelques heures sur un seul module (un *spike*) remplace avantageusement une estimation intuitive.

Une fois les comparaisons et les [ADR](/architecture-logicielle/06-adr/) rédigés, présenter et défendre son architecture à l'oral suit exactement la même ossature. En cinq minutes, la démonstration reste claire si elle déroule cinq étapes dans cet ordre :

1. **Le périmètre et le besoin** : la vue de contexte, les profils d'utilisateurs, les volumes et les contraintes fermes.
2. **Le scénario de qualité clé** : ce que le système doit encaisser et avec quelle mesure chiffrée.
3. **Les options comparées** : deux ou trois pistes crédibles, celles éliminées par contrainte et les critères pondérés.
4. **La décision et ses compromis** : l'option retenue, ses bénéfices et au moins une conséquence négative assumée.
5. **Les incertitudes et le réexamen** : les hypothèses encore à vérifier et les seuils observables qui rouvriraient la décision.

La question la plus fréquente en fin d'exposé est presque toujours : "Pourquoi ne pas avoir choisi telle autre option ?". La réponse la plus solide cite un fait lié au contexte, à une contrainte ou à un critère chiffré ("une SPA pure ralentit le premier affichage sur mobile et impose un travail SEO supplémentaire pour les concerts publics"), jamais un jugement de goût ("l'autre outil est moins propre").

<details class="course-details">
<summary>Aller plus loin : cinq pièges classiques dans une justification d'architecture</summary>

Lors d'une revue d'architecture ou d'une soutenance, cinq travers fragilisent immédiatement un dossier :

- **Le faux duel.** Comparer son option favorite à une alternative volontairement absurde ou dépassée pour s'assurer de gagner sur tous les critères. Une comparaison honnête met face à face deux options réellement crédibles.
- **L'architecture fantôme.** Concevoir une infrastructure distribuée complexe pour une charge hypothétique multipliée par cent, alors que le besoin mesuré tient sur une seule machine.
- **Les critères inventés après coup.** Ajuster les poids de la grille jusqu'à ce que la technologie préférée arrive en tête, au lieu de fixer les critères avant de noter.
- **La liste d'avantages sans coût.** Omettre les conséquences négatives de la solution retenue laisse croire que ses risques n'ont pas été compris.
- **L'incohérence entre les vues.** Dessiner une vue de contexte qui mentionne un prestataire externe ou une application mobile, puis l'oublier complètement dans la comparaison des interfaces ou dans l'ADR.

</details>

## Relire un dossier d'architecture sans contexte oral

Le véritable test d'un dossier d'architecture consiste à le faire lire à une personne qui n'a assisté à aucune des discussions d'origine. La relecture est réussie lorsque cette personne peut expliquer la décision avec ses propres mots, repérer ce qui reste encore à mesurer et proposer une correction sans avoir besoin d'une réunion d'explication.

La grille de contrôle ci-dessous rassemble les onze points qu'une relecture indépendante doit vérifier.

| Point de contrôle | Ce que vérifie la relecture |
| --- | --- |
| Périmètre et acteurs | La vue de contexte identifie les utilisateurs, le système et les services externes |
| Nature du choix | La décision porte bien sur la structure, une qualité, une dépendance structurante, une interface ou le déploiement |
| Contraintes et critères | Les contraintes éliminatoires sont séparées des critères de comparaison |
| Hypothèses visibles | Les informations non mesurées sont nommées comme hypothèses avec un moyen de vérification |
| Preuves sourcées | Chaque chiffre avancé comme preuve cite sa source, sa mesure ou la personne consultée |
| Comparaison équitable | Au moins deux options crédibles sont évaluées sur les mêmes critères et la même échelle |
| Scénario de qualité | Un scénario formule une réponse attendue et une mesure chiffrée vérifiable |
| Conséquences complètes | L'ADR assume explicitement des conséquences positives et au moins une conséquence négative |
| Coût de migration | Toute proposition de changement décompose le travail de migration ou s'appuie sur un essai |
| Seuil de réexamen | Les conditions qui rouvriraient la décision sont observables et mesurables |
| Cohérence d'ensemble | La vue de contexte, la fiche de stack, la grille et les ADR décrivent les mêmes frontières |

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, et conduis un audit d'architecture complet en six étapes :

1. **Délimite le système** : trace une vue de contexte montrant les utilisateurs, le système au centre et les systèmes externes, sans nommer de framework.
2. **Inventorie les choix existants** : recense cinq choix répartis sur les différentes échelles (déploiement, rendu, organisation interne, interfaces, accès aux données ou dépendances), puis classe chaque justification en décision argumentée, préférence assumée ou choix par défaut.
3. **Écris un scénario de qualité** : choisis une qualité clé (performance, fiabilité, sécurité ou maintenabilité) et remplis les six composantes SEI en précisant si la mesure est une preuve ou une hypothèse.
4. **Compare deux options crédibles** : élimine d'abord par contrainte, puis évalue deux options sur quatre critères pondérés et vérifie la sensibilité du résultat.
5. **Rédige deux ADR** : le premier confirme un choix existant en documentant ses limites et son seuil de réexamen, le second propose une alternative en décomposant le coût de migration en cinq postes.
6. **Fais relire ton dossier** : passe tes deux ADR au crible des onze points de contrôle (idéalement par une autre personne qui ne connaît pas le projet) et corrige tout passage qui demande une explication orale.

Exemple de piste d'audit sur une librairie indépendante en ligne : l'inventaire fait souvent apparaître un premier ADR confirmant le rendu statique des pages éditoriales (contexte chiffré, limite sur la fraîcheur, réexamen si le nombre de mises à jour dépasse 20 par jour), et un second ADR proposant de remplacer un ORM lourd par un *query builder* SQL sur les requêtes de recherche de stock afin d'éliminer les requêtes N+1 mesurées en charge.

## À retenir

1. Un audit d'architecture commence par une vue de contexte sans technologie puis un inventaire classé par échelle afin de distinguer les décisions argumentées des choix par défaut à forte portée.
2. Un scénario de qualité SEI en six composantes traduit une exigence floue en comportement mesurable, tandis que toute proposition de migration décompose son coût en données, code, tests, déploiement et retour arrière.
3. Un dossier d'architecture est solide lorsqu'une personne extérieure peut comprendre les choix, les compromis assumés, les hypothèses restantes et les seuils de réexamen sans explication orale supplémentaire.
