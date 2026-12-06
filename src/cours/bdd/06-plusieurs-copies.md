---
title: "Plusieurs copies des mêmes données"
order: 6
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-07"
---

# Plusieurs copies des mêmes données

**Question du chapitre : que lis-tu juste après avoir écrit, quand les données existent en plusieurs exemplaires ?**

Une application sérieuse garde rarement ses données en un seul exemplaire. Elle ajoute un cache pour aller plus vite, une réplique pour résister à une panne, une sauvegarde pour réparer une erreur. Chaque copie apporte un avantage et pose la même question : quand une donnée change, combien de temps les copies racontent-elles des choses différentes ? Ce chapitre présente les principales sortes de copies et les compromis qu'elles imposent.

## Les raisons de copier des données

Les copies de données répondent à cinq besoins différents. Il vaut mieux savoir lequel on cherche avant d'en ajouter une.

1. **Lire plus vite.** Un cache garde une réponse déjà calculée.
2. **Résister à une panne.** Une réplique prend le relais si la base principale s'arrête.
3. **Répartir les lectures.** Plusieurs répliques se partagent les lectures quand une seule machine ne suffit plus.
4. **Se rapprocher des utilisateurs.** Une copie placée dans un autre pays raccourcit les allers-retours.
5. **Réparer une erreur.** Une sauvegarde permet de revenir à l'état d'hier.

Toutes ces copies sont des données dérivées : elles viennent d'une donnée source, la version qui fait foi. Quand deux copies se contredisent, c'est la donnée source qui a raison.

## Le cache garde une réponse toute prête

Un cache garde le résultat d'un calcul ou d'une requête pour le resservir sans refaire le travail. Il peut se trouver dans la mémoire du serveur, dans un service comme Redis, dans le navigateur ou chez un réseau de diffusion de contenu, en anglais *content delivery network* ou CDN.

Prenons la page d'un projet de l'Atelier, gardée en cache pendant 60 secondes. Chloé rejoint le projet "Typographie variable". Pendant au plus 60 secondes, les visiteurs voient encore l'ancienne liste de contributeurs. Pour la page publique d'un projet, ce retard est acceptable. Pour la page où Chloé vient de cliquer sur "Rejoindre", il ne l'est pas : elle croirait que son action a échoué.

Il existe deux grandes façons de garder un cache à jour :

- **L'expiration.** Chaque réponse a une durée de vie. Simple à mettre en place, elle accepte un retard égal à cette durée.
- **L'invalidation.** L'application efface la réponse du cache dès qu'une écriture la concerne. Le retard disparaît, mais il faut connaître toutes les réponses touchées par chaque écriture. Un oubli produit une page fausse qui ne se corrige jamais seule.

Un cache n'est utile que si la même réponse est demandée plusieurs fois. Si chaque page est différente pour chaque personne, le cache occupe de la mémoire sans faire gagner de temps.

## La réplication copie la base sur d'autres machines

La réplication tient une ou plusieurs copies complètes de la base sur d'autres machines. Dans l'organisation la plus courante, une machine **principale** reçoit toutes les écritures. Elle envoie ensuite chaque modification aux **répliques**, qui servent aux lectures et peuvent remplacer la principale en cas de panne. PostgreSQL et MySQL fonctionnent ainsi.

L'envoi des modifications aux répliques se fait de deux façons :

- **En mode synchrone**, la principale attend qu'une réplique ait reçu la modification avant de confirmer l'écriture. Aucune écriture confirmée n'est perdue si la principale tombe en panne. En échange, chaque écriture attend un aller-retour de plus, et une réplique en panne peut bloquer les écritures.
- **En mode asynchrone**, la principale confirme tout de suite et envoie la modification ensuite. Les écritures sont rapides. En échange, les répliques ont un peu de retard, et une panne de la principale peut faire perdre les dernières écritures confirmées.

Le mode asynchrone est le réglage par défaut de PostgreSQL. Le retard des répliques est en général inférieur à une seconde, mais il peut grandir quand la charge augmente.

## Relire ce qu'on vient d'écrire

Le retard des répliques crée un problème très visible pour l'utilisateur. Chloé rejoint un projet. L'écriture part vers la principale. La page se recharge, et la lecture part vers une réplique qui n'a pas encore reçu la modification. La contribution de Chloé a disparu de l'écran.

```mermaid
sequenceDiagram
    accTitle: Une lecture sur une réplique en retard
    accDescr: Chloé enregistre sa contribution sur la base principale. Sa page se recharge en lisant une réplique qui n'a pas encore reçu la modification, donc la contribution n'apparaît pas. La réplique la reçoit un peu plus tard.
    participant C as Navigateur de Chloé
    participant P as Base principale
    participant R as Réplique
    C->>P: Ajoute la contribution de Chloé
    P-->>C: Écriture confirmée
    C->>R: Recharge la page du projet
    R-->>C: Liste sans Chloé
    Note over C,R: La réplique n'a pas encore reçu la modification
    P->>R: Envoie la modification
```

Une application doit garantir qu'une personne **relit ses propres écritures**. Les solutions les plus courantes sont les suivantes :

- Lire sur la principale pendant quelques secondes après une écriture de cette personne.
- Toujours lire sur la principale les données que la personne peut modifier elle-même, comme son profil.
- Afficher dans l'interface la valeur envoyée, sans attendre de la relire. C'est le principe de l'interface optimiste, présenté dans le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/).

Pour un petit projet sans réplique, le problème n'existe pas. C'est un argument de plus pour n'ajouter une réplique de lecture que lorsque la principale ne suffit vraiment plus.

## Une réplique ne remplace pas une sauvegarde

Une réplique copie fidèlement chaque modification, y compris les erreurs. Si un programme exécute par erreur `DELETE FROM contributions;` sur la principale, la suppression arrive sur toutes les répliques en moins d'une seconde. Les répliques protègent contre la panne d'une machine. Elles ne protègent pas contre une erreur humaine, un bogue ou une attaque.

Une **sauvegarde** est une copie figée à un instant donné, gardée à part. Elle permet de revenir à l'état d'avant l'erreur. Une bonne politique de sauvegarde répond à quatre questions :

1. À quelle fréquence la sauvegarde est-elle faite ? La fréquence fixe la quantité maximale de données perdues.
2. Où est-elle gardée ? Une sauvegarde sur la même machine que la base disparaît avec elle.
3. Combien de temps est-elle conservée ? Une erreur découverte au bout de trois semaines demande une sauvegarde plus ancienne que trois semaines.
4. A-t-on déjà essayé de la restaurer ? Tant qu'une sauvegarde n'a jamais été restaurée, on ignore si elle fonctionne.

La conservation des sauvegardes a aussi des conséquences pour les données personnelles. Une personne qui demande l'effacement de son compte reste présente dans les sauvegardes jusqu'à leur expiration. Le cours [RGPD](/rgpd/) explique comment traiter ce cas.

## Le partitionnement découpe les données

*Approfondissement*

Le partitionnement, en anglais *sharding*, répartit les données entre plusieurs machines selon une clé. Par exemple, les membres dont l'identifiant est pair vont sur une machine, ceux dont l'identifiant est impair sur une autre. Chaque machine ne garde qu'une partie des données et ne reçoit qu'une partie des écritures.

Le partitionnement répond à un problème précis : une seule machine ne peut plus contenir les données ou absorber les écritures. Il a un coût élevé. Une requête qui concerne plusieurs partitions doit interroger plusieurs machines et rassembler leurs réponses. Une transaction qui touche deux partitions devient difficile à garantir. Ajouter une machine oblige à déplacer une partie des données.

Les ordres de grandeur du [chapitre sur la description d'un besoin](/bdd/03-decrire-un-besoin/) aident à situer ce seuil. L'Atelier occupe quelques mégaoctets, et 50 capteurs produisent environ 4,7 gigaoctets par an. Un seul serveur actuel garde sans difficulté des centaines de gigaoctets. Le partitionnement concerne des services à très grande échelle, et rarement un premier projet.

## Cohérence, disponibilité et latence

*Approfondissement*

Les copies d'une base communiquent par le réseau, et le réseau peut se couper. Le **théorème CAP**, formulé par Eric Brewer en 2000 puis démontré par Seth Gilbert et Nancy Lynch en 2002, décrit ce qui se passe alors. Pendant une coupure entre deux copies, un système doit choisir entre deux comportements :

- **Rester cohérent**, en anglais *consistent* : refuser de répondre tant que les copies ne peuvent pas se mettre d'accord.
- **Rester disponible**, en anglais *available* : répondre quand même, avec une valeur qui peut être ancienne.

On résume souvent CAP par "choisir deux propriétés sur trois". Cette formule est trompeuse : le choix ne se pose que pendant une coupure, et une coupure n'est pas un choix. La vraie question est donc la suivante : pendant une coupure, préfère-t-on une erreur ou une réponse peut-être ancienne ?

Le modèle **PACELC**, proposé par Daniel Abadi en 2010, complète CAP par la situation normale. Sans coupure, un système choisit encore entre une **latence** faible et une cohérence forte. Attendre l'accord des copies avant de répondre prend du temps, même quand tout fonctionne. Ce modèle décrit mieux les choix quotidiens, puisque les coupures sont rares et l'attente permanente.

## Choisir la cohérence donnée par donnée

Une application n'a pas besoin du même niveau de cohérence pour toutes ses données. Le [chapitre sur la description d'un besoin](/bdd/03-decrire-un-besoin/) propose de repérer les quelques données qui demandent une cohérence forte : un stock, un solde, une réservation, un vote. Ces données vont sur la base principale, dans une transaction, sans cache. Les autres peuvent passer par des caches et des répliques.

Pour l'Atelier, la règle pourrait être la suivante :

| Donnée | Retard acceptable | Où la lire |
| --- | --- | --- |
| Nombre de vues d'un projet | une minute | cache |
| Liste publique des projets | quelques secondes | réplique ou cache |
| Contributions d'un membre, vues par ce membre | aucun après sa propre écriture | principale |
| Règle "un membre ne contribue qu'une fois par projet" | aucun | contrainte sur la principale |

Ce tableau se décide avant d'ajouter la moindre copie. Il évite d'appliquer partout la cohérence la plus forte, qui coûte cher, ou partout la plus faible, qui produit des erreurs visibles.

## Exercice

Choisis une application que tu utilises ou que tu aimerais construire.

1. Liste trois de ses données. Pour chacune, indique le retard acceptable et l'endroit où tu la lirais : cache, réplique ou base principale.
2. Décris une situation où une personne pourrait ne pas voir sa propre modification, et la solution que tu choisirais.
3. Écris sa politique de sauvegarde en répondant aux quatre questions : fréquence, emplacement, durée de conservation et test de restauration.

## À retenir

1. Un cache, une réplique et une sauvegarde sont des copies qui répondent à des besoins différents, et chacune peut raconter brièvement une autre histoire que la donnée source.
2. Une personne doit toujours relire ses propres écritures, ce qui demande une attention particulière dès qu'on lit sur une réplique ou un cache.
3. Une réplique copie aussi les erreurs, donc seule une sauvegarde gardée à part et déjà restaurée une fois protège contre une suppression accidentelle.
