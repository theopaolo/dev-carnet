---
title: "Critères d'un choix technique"
order: 4
niveau: fondamental
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Les critères d'un choix technique

**Question du chapitre : sur quels critères mesurables comparer deux options techniques avant de trancher ?**

Lorsque deux développeurs débattent d'un outil en disant "c'est plus moderne" ou "c'est plus propre", ils ne comparent pas vraiment des options : ils défendent leurs habitudes. Pour sortir du débat d'opinion, une équipe pose d'abord les contraintes non négociables, puis définit des critères mesurables avant même d'examiner les candidats. Sans cet ordre, le biais de confirmation pousse inconsciemment à inventer des critères sur mesure pour justifier la technologie déjà choisie en tête.

## Contraintes éliminatoires et critères de comparaison

Une évaluation rigoureuse sépare strictement deux filtres qui ne jouent pas le même rôle.

Une **contrainte** est une exigence ferme imposée par le métier, le budget, le droit ou l'infrastructure existante : par exemple héberger les données des spectateurs dans l'Union européenne, respecter un budget d'hébergement sous 150 euros par mois, ou pouvoir exporter l'intégralité des données sans format propriétaire. Une option qui échoue sur une contrainte sort immédiatement de la comparaison, même si elle est plus rapide ou plus familière.

Un **critère**, à l'inverse, sert à départager les options encore en lice. Il traduit une qualité souhaitée (maintenabilité, latence, coût sur trois ans, réversibilité) que chaque option satisfait plus ou moins bien. Toutes les qualités ne pèsent pas autant selon le projet : la billetterie de **La Nef** (une salle de concerts de 450 places) donne beaucoup de poids à la fiabilité lors des pics d'ouverture et à la simplicité d'exploitation pour deux développeurs, alors qu'une plateforme financière mettra d'abord l'accent sur l'auditabilité et la tolérance aux pannes.

## Maintenabilité, complexité et testabilité

Le premier piège d'un choix d'architecture consiste à évaluer seulement le temps nécessaire pour écrire la première version, en oubliant que le code passe plus de 80 % de sa vie en maintenance.

La **maintenabilité** mesure la facilité avec laquelle une personne qui n'a pas écrit le code pourra le comprendre, corriger un bug et ajouter une fonction six mois plus tard. Elle dépend autant de l'architecture choisie que de l'écosystème : clarté de la documentation, maîtrise déjà présente dans l'équipe et facilité à diagnostiquer une erreur récurrente.

La **complexité** se mesure très concrètement en comptant les services en cours d'exécution, les dépendances externes, les fichiers de configuration et les concepts spécifiques que l'équipe doit garder en tête. Chaque brique supplémentaire (un courtier de messages, un serveur de cache, un orchestrateur) se paie à chaque incident à deux heures du matin et à chaque nouveau recrutement. Il faut aussi distinguer la **simplicité** de la **maturité** : un outil récent peut rester simple à exploiter, tandis qu'une technologie vieille de quinze ans accumule parfois des couches de rétrocompatibilité et des dizaines d'options qui alourdissent son usage. La maturité se juge sur des signes observables : fréquence des sorties, durée de prise en charge des versions, réactivité face aux failles de sécurité, nombre de mainteneurs actifs et stabilité des interfaces.

La **testabilité** évalue si les règles métier peuvent être vérifiées automatiquement sans lancer trois services tiers ni dépendre du réseau. Sur **La Nef**, pouvoir tester la règle qui refuse la vente du 451e billet en quelques millisecondes en mémoire, sans contacter le prestataire de paiement ni démarrer un serveur externe, permet de déployer chaque semaine sans appréhension. Une architecture impossible à isoler ralentit la boucle de vérification et laisse les régressions passer en production.

## Évolutivité, performance et observabilité

L'**évolutivité** (*scaling*) consiste à vérifier quelle charge réaliste l'option encaisse aujourd'hui et comment elle réagit si cette charge est multipliée par cinq ou par dix. Dimensionner une application associative pour un million d'utilisateurs simultanés quand la salle contient 450 places ajoute des coûts d'hébergement et une complexité de déploiement qui ne répondent à aucun besoin réel. En revanche, ignorer le profil précis de la charge est tout aussi risqué : sur **La Nef**, le trafic moyen est faible la semaine (quelques centaines de visites par jour), mais l'ouverture de la billetterie pour un groupe populaire peut concentrer 1 500 requêtes en trois minutes. La bonne question n'est donc pas "est-ce que cela passe à l'échelle ?", mais "quelle charge de pointe précise l'option encaisse-t-elle, et combien coûtera la migration si ce plafond est atteint ?".

L'**observabilité** conditionne la capacité de l'équipe à expliquer ce qui se passe pendant un incident en production. Elle repose sur trois signaux complémentaires : les **journaux** (*logs*, événements horodatés structurés), les **métriques** (compteurs et latences agrégées dans le temps, par exemple le 95e centile de temps de réponse) et les **traces** (suivi d'une requête de bout en bout à travers plusieurs composants). Collecter des gigaoctets de journaux sans savoir quelle question opérationnelle on veut poser coûte cher sans aider au diagnostic. Une architecture observable permet en quelques minutes de relier une erreur signalée par un utilisateur à la requête exacte, au composant fautif et à la durée de l'incident.

<details class="course-details">
<summary>Aller plus loin : le modèle de qualité ISO/IEC 25010 et les scénarios SEI</summary>

Lorsque plusieurs équipes doivent partager un vocabulaire commun sur la qualité logicielle, la norme **ISO/IEC 25010:2023** classe les caractéristiques d'un produit en neuf familles : adéquation fonctionnelle, efficacité de performance, compatibilité, capacité d'interaction, fiabilité, sécurité, maintenabilité, flexibilité et sûreté. Pour éviter que ces mots restent des vœux pieux ("le système doit être rapide"), le Software Engineering Institute (SEI) propose de traduire chaque critère en **scénario de qualité mesurable** : qui déclenche quoi, dans quel état du système, avec quelle réponse attendue et quel seuil chiffré. Cette technique est détaillée dans le chapitre [Auditer et justifier une architecture](/architecture-logicielle/07-atelier/).

</details>

## Coût total, délai et réversibilité

Une comparaison financière limitée au prix mensuel d'un serveur fausse presque toujours la décision. Le **coût total** sur deux ou trois ans additionne quatre postes : le temps de développement initial, le temps d'apprentissage si l'équipe découvre l'outil, le temps d'exploitation récurrent (mises à jour, sauvegardes, astreintes) et les factures d'hébergement ou de licences. Une technologie légèrement plus rapide sur un banc d'essai mais inconnue de l'équipe coûte souvent beaucoup plus cher qu'une option déjà maîtrisée.

La **réversibilité** mesure le travail nécessaire pour revenir en arrière si le choix s'avère inadapté : convertir les données, réécrire le code couplé, reformer l'équipe et gérer une éventuelle coupure de service. Cette dimension sert de boussole pour doser l'effort d'analyse : une bibliothèque d'interface isolée derrière un composant se remplace en une journée et peut être essayée sans long débat, alors qu'un changement de base de données principale ou de protocole d'authentification engage plusieurs semaines de migration et mérite une comparaison écrite rigoureuse.

## Sécurité et interopérabilité

La **sécurité** ne se juge pas sur une réputation ancienne, mais sur des recommandations vérifiées et datées auprès d'organismes de référence comme l'OWASP, les bulletins CVE et les RFC. Par exemple, pour hacher les mots de passe dans une nouvelle application, la fiche OWASP *Password Storage* recommande **Argon2id** et réserve *bcrypt* aux systèmes anciens qui ne disposent pas d'Argon2 ou de *scrypt*. Une option technique qui impose un modèle de sécurité obsolète, des mises à jour lentes face aux vulnérabilités ou une gestion floue des secrets fait porter un risque direct au produit.

L'**interopérabilité** vérifie comment le système échange avec le reste du monde : prestataire de paiement, service d'envoi d'e-mails, outil comptable ou application mobile de scan. Elle porte sur les formats d'échange (JSON, CSV, iCalendar, OpenAPI), les protocoles standards et la gestion des versions d'API. Un contrat bien pensé précise comment un client ancien réagit quand un champ est ajouté ou renommé, afin qu'un déploiement serveur ne bloque pas les téléphones des agents de contrôle à l'entrée de la salle.

## Critères de contexte et de valeurs

*Approfondissement*

Au-delà des mesures purement techniques, une organisation retient souvent des critères liés à son autonomie juridique, financière ou éthique. Ces critères méritent la même rigueur que les autres, car ils entraînent eux aussi des coûts réels.

La **licence** définit ce que l'équipe a le droit d'utiliser, de modifier et de redistribuer, ainsi que les conditions commerciales si le projet grandit. Vérifier l'accès au code source et la présence d'un export complet des données protège le projet le jour où un éditeur triple ses tarifs ou ferme son service.

La **gouvernance et la santé du projet** regardent qui pilote réellement une dépendance : une entreprise unique, une fondation ou une communauté diversifiée. Une bibliothèque populaire mais maintenue par une seule personne bénévole, ou connue pour casser son API tous les six mois, crée un risque de maintenance élevé qu'il faut voir avant de l'adopter.

La **souveraineté** pose quatre questions terre à terre : dans quel pays résident les données, quelle juridiction peut en exiger l'accès, comment les exporter proprement et qui détient le pouvoir de couper le service. Dès que l'application traite des données personnelles (noms et adresses des acheteurs de billets) ou de santé, le cadre réglementaire et contractuel resserre encore ces choix. Prévoir le scénario de sortie dès le départ permet d'estimer le format d'export et le coût réel d'une migration.

La **sobriété des dépendances** rappelle que chaque paquet ajouté au projet apporte du code tiers à auditer, des mises à jour de sécurité à suivre et une surface d'attaque supplémentaire. Par exemple, le `fetch` natif couvre aujourd'hui la plupart des appels HTTP dans les navigateurs modernes et dans Node.js récent. Ajouter Axios uniquement par habitude introduit une dépendance superflue, alors qu'Axios reste un choix défendable si le projet exploite réellement ses intercepteurs ou doit prendre en charge un environnement que `fetch` ne couvre pas.

Enfin, **un critère de valeur s'évalue avec son coût**. Choisir un outil auto-hébergé et souverain plutôt qu'un service géré peut demander plusieurs heures d'administration système par mois et des compétences internes supplémentaires. Inscrire honnêtement ce coût dans la comparaison permet de savoir ce que l'équipe accepte de payer et de réexaminer le choix si la situation change.

## Éliminer puis pondérer sans se tromper

Une grille pondérée ne remplace jamais le jugement d'ingénierie, mais elle empêche les arguments cachés et rend la discussion vérifiable par toute l'équipe. La méthode suit six étapes dans un ordre fixe :

1. Liste les contraintes non négociables et retire les options qui ne les respectent pas.
2. Retiens quatre à six critères qui comptent réellement pour le projet.
3. Attribue un poids à chaque critère avant d'évaluer les options.
4. Fixe une échelle commune de notation (par exemple de 1, défavorable, à 5, favorable).
5. Indique pour chaque note sa source (mesure, documentation, devis) ou marque-la comme hypothèse.
6. Fais varier un poids à la fois (**test de sensibilité**) pour vérifier si le classement tient ou bascule sur un seul jugement fragile.

Prenons l'exemple d'une association culturelle qui compare deux options pour gérer la réservation de ses salles de répétition : un service **SaaS** européen et un outil **auto-hébergé** sur un serveur loué en France. Deux contraintes ont déjà éliminé les autres candidats : hébergement dans l'Union européenne et export complet des réservations en format ouvert. Les poids vont de 1 à 3, et les notes de 1 à 5.

| Critère | Poids | SaaS (note) | SaaS (score) | Auto-hébergé (note) | Auto-hébergé (score) |
| --- | --- | --- | --- | --- | --- |
| Délai de mise en route | 3 | 5 | 15 | 2 | 6 |
| Simplicité d'exploitation | 3 | 5 | 15 | 2 | 6 |
| Coût total estimé sur 3 ans | 2 | 2 | 4 | 4 | 8 |
| Souveraineté des données | 3 | 2 | 6 | 5 | 15 |
| Réversibilité | 2 | 3 | 6 | 5 | 10 |
| **Total** | | | **46** | | **45** |

À première vue, le SaaS l'emporte d'un point (46 contre 45). Le test de sensibilité montre pourtant que ce résultat ne tranche rien à lui seul : il suffit de monter le poids du coût sur trois ans de 2 à 3 pour que l'option auto-hébergée passe devant (49 contre 48). Cet écart minuscule est en réalité une excellente nouvelle : il prouve que les deux options sont viables et met au jour le véritable arbitrage politique à discuter avec l'association (démarrer vite sans administration système, ou investir du temps interne pour maîtriser le coût et les données). La grille aura rempli son rôle en rendant ce compromis explicite.

```mermaid
flowchart LR
    accTitle: Processus d'évaluation d'options techniques en six étapes
    accDescr: On filtre d'abord les options par les contraintes éliminatoires, on choisit quatre à six critères pondérés avant de noter, on note chaque option avec ses preuves ou hypothèses, puis on applique un test de sensibilité pour vérifier si le résultat résiste avant de décider.
    opt["Options candidates"] --> cont["Filtre des contraintes<br/>élimination directe"]
    cont --> crit["Critères et poids<br/>fixés à l'avance"]
    crit --> note["Notation sur sources<br/>ou hypothèses marquées"]
    note --> sens["Test de sensibilité<br/>un poids modifié à la fois"]
    sens --> dec["Décision écrite<br/>et seuil de réexamen"]
```

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, ainsi qu'un choix technique concret (par exemple hébergement géré contre serveur dédié, ou framework léger contre framework complet) :

1. Écris deux contraintes éliminatoires qui pourraient disqualifier une option dès le départ.
2. Choisis quatre critères pertinents pour ton projet et attribue-leur un poids de 1 à 3 avant de comparer.
3. Note deux options crédibles de 1 à 5 sur ces quatre critères, calcule les totaux, puis modifie un seul poids pour observer si le gagnant change.

Exemple avec une librairie indépendante qui compare une boutique hébergée (SaaS) et un site sur mesure auto-hébergé : les deux contraintes sont l'hébergement des données clients en Union européenne et l'export complet du catalogue en CSV. Quatre critères pondérés (exploitation poids 3, délai de lancement poids 3, coût sur 3 ans poids 2, personnalisation poids 2) donnent souvent un avantage net au SaaS la première année, même en augmentant le poids du coût, tant que la librairie n'a aucun développeur permanent.

## À retenir

1. Une évaluation technique élimine d'abord les options incompatibles grâce aux contraintes non négociables, puis compare les options restantes à l'aide de critères pondérés fixés à l'avance.
2. Un critère n'est exploitable que s'il renvoie à un coût ou un comportement observable, qu'il s'agisse de maintenabilité, de charge de pointe, de réversibilité, de sécurité ou de souveraineté.
3. Une grille pondérée ne décide pas mécaniquement : le test de sensibilité sert à repérer si le résultat est robuste ou s'il révèle un arbitrage de fond à trancher explicitement.
