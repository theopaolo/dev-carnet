---
title: "Plusieurs copies des mêmes données"
order: 6
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-07"
---

# Plusieurs copies des mêmes données

**Question du chapitre : que lis-tu juste après avoir écrit, quand les données existent en plusieurs exemplaires ?**

Dès qu'une application tourne en production, elle garde rarement ses données en un seul exemplaire : elle ajoute un cache pour aller plus vite, une réplique pour résister à une panne et une sauvegarde pour réparer une erreur. Chaque copie apporte un avantage, mais pose la même question : quand une donnée change, pendant combien de temps les copies se contredisent-elles ? Ce chapitre présente les principaux types de copies et les compromis qu'ils imposent.

## Les raisons de copier des données

On copie des données pour cinq besoins précis, et il vaut mieux savoir lequel on vise avant d'ajouter une nouvelle copie :

1. **Lire plus vite** : un cache garde une réponse déjà calculée pour éviter de refaire le travail à chaque visite.
2. **Résister à une panne** : une réplique prend le relais si la base principale s'arrête.
3. **Répartir les lectures** : plusieurs répliques se partagent les requêtes de lecture quand une seule machine ne suffit plus.
4. **Se rapprocher des utilisateurs** : une copie placée sur un autre continent raccourcit les allers-retours sur le réseau.
5. **Réparer une erreur** : une sauvegarde permet de revenir à l'état d'hier après une fausse manipulation.

Toutes ces copies sont des données dérivées, issues de la donnée source qui sert de référence. Dès que deux copies se contredisent, c'est toujours la donnée source qui a raison.

## Le cache garde une réponse toute prête

Un cache garde le résultat d'un calcul ou d'une requête pour le renvoyer ensuite sans refaire le travail. Il peut vivre dans la mémoire du serveur, dans un service dédié comme Redis, dans le navigateur ou sur un réseau de diffusion de contenu (en anglais *content delivery network* ou CDN).

Prenons la page d'un projet dans La Fabrique, mise en cache pendant 60 secondes. Quand Chloé rejoint le projet "Appli de covoiturage", les autres visiteurs voient encore l'ancienne liste de contributeurs pendant au plus une minute. Pour une page publique, ce décalage reste acceptable. En revanche, sur la page où Chloé vient de cliquer sur "Rejoindre", il ne l'est pas, car elle croirait que son action a échoué.

Il existe deux grandes façons de garder un cache à jour :

- **L'expiration** : on fixe une durée de vie à chaque réponse mise en cache. C'est simple à mettre en place, mais on accepte un décalage qui peut aller jusqu'à cette durée.
- **L'invalidation** : l'application efface la réponse du cache dès qu'une écriture modifie les données correspondantes. Le décalage disparaît, mais il faut recenser toutes les pages touchées par chaque écriture, car le moindre oubli laisse une information fausse qui ne se corrige jamais toute seule.

Un cache n'est utile que si la même réponse est demandée plusieurs fois. Si chaque utilisateur reçoit une page différente, le cache consomme de la mémoire sans faire gagner de temps.

## La réplication copie la base sur d'autres machines

La réplication maintient une ou plusieurs copies complètes de la base sur d'autres machines. Dans le montage le plus courant, une machine **principale** reçoit toutes les écritures, puis envoie chaque modification aux **répliques**, qui assurent les lectures et peuvent prendre le relais en cas de panne. C'est ainsi que fonctionnent PostgreSQL et MySQL.

La base principale transmet ses modifications aux répliques selon deux modes :

- **En mode synchrone**, la principale attend qu'au moins une réplique ait reçu la modification avant de confirmer l'écriture. Aucune écriture confirmée n'est perdue si la principale tombe en panne. En contrepartie, chaque écriture subit un aller-retour réseau supplémentaire. Si toutes les répliques étaient synchrones, la panne d'une seule d'entre elles bloquerait toutes les écritures : en pratique, on utilise souvent un mode semi-synchrone, où une seule réplique est synchrone et les autres restent asynchrones.
- **En mode asynchrone**, la principale confirme l'écriture tout de suite et envoie la modification ensuite. Les écritures restent rapides, mais les répliques accusent un léger retard, et une panne brutale de la principale peut faire perdre les toutes dernières écritures confirmées.

PostgreSQL utilise le mode asynchrone par défaut. Le retard des répliques reste en général inférieur à une seconde, mais il s'allonge dès que le trafic augmente.

## Relire ce qu'on vient d'écrire

Le retard des répliques provoque vite un problème très visible pour l'utilisateur. Chloé rejoint un projet et son écriture est enregistrée sur la base principale. Aussitôt après, la page se recharge en lisant une réplique qui n'a pas encore reçu la modification, si bien que la contribution de Chloé semble avoir disparu de l'écran.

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

Pour éviter cette confusion, une application doit garantir que chaque utilisateur **relit ses propres écritures**. On règle généralement ce problème de trois façons :

- Envoyer les lectures d'un utilisateur vers la principale pendant quelques secondes après chacune de ses écritures.
- Lire systématiquement sur la principale les données que l'utilisateur modifie lui-même, comme son profil.
- Afficher immédiatement dans l'interface la valeur envoyée sans attendre la relecture : c'est le principe de l'interface optimiste, présenté dans le [chapitre sur le local-first et la synchronisation](/bdd/07-local-first/).

Un autre effet surprend souvent les utilisateurs quand plusieurs répliques n'ont pas le même retard : un visiteur recharge une page deux fois de suite, tombe d'abord sur une réplique à jour puis sur une réplique en retard, et voit une donnée apparaître puis disparaître comme si le temps reculait. On évite ce phénomène (en garantissant des **lectures monotones**) en dirigeant toujours un même utilisateur vers la même réplique pendant sa session.

Pour un petit projet sans réplique, ces problèmes n'existent pas. C'est une raison de plus pour n'ajouter une réplique de lecture que lorsque la principale ne suffit vraiment plus.

## Une réplique ne remplace pas une sauvegarde

Une réplique copie fidèlement chaque modification, y compris les erreurs. Si un programme exécute par mégarde `DELETE FROM contributions;` sur la principale, la suppression se propage à toutes les répliques en moins d'une seconde. Les répliques protègent donc contre la panne d'une machine, mais pas contre une erreur humaine, une erreur de code ou une attaque.

Une **sauvegarde** est une copie figée à un instant donné et rangée à part, qui permet de revenir à l'état d'avant l'erreur. Une bonne politique de sauvegarde répond à quatre questions :

1. **À quelle fréquence la faire ?** Cette fréquence fixe la quantité maximale de données que tu acceptes de perdre.
2. **Où la ranger ?** Une sauvegarde stockée sur la même machine que la base disparaît en même temps qu'elle.
3. **Combien de temps la conserver ?** Si tu découvres une erreur au bout de trois semaines, il te faut une sauvegarde plus ancienne que trois semaines.
4. **As-tu déjà testé la restauration ?** Tant qu'une sauvegarde n'a jamais été restaurée, on ne sait pas si elle fonctionne vraiment.

Conserver des sauvegardes pose aussi une question de données personnelles : si un utilisateur demande la suppression de son compte, ses données restent présentes dans les sauvegardes jusqu'à leur expiration. Le cours [RGPD](/rgpd/) explique comment traiter ce cas.

## Le partitionnement découpe les données

*Approfondissement*

Le partitionnement (en anglais *sharding*) répartit les données entre plusieurs machines à partir d'une clé. On peut par exemple ranger les membres dont l'identifiant est pair sur une machine et les identifiants impairs sur une autre, si bien que chaque machine ne stocke qu'une partie de la base et n'absorbe qu'une partie des écritures.

On recourt au partitionnement quand une seule machine ne suffit plus à contenir les données ou à absorber les écritures. En contrepartie, son coût en complexité est élevé : une requête qui couvre plusieurs partitions doit interroger plusieurs machines puis rassembler leurs réponses, une transaction qui touche deux partitions devient difficile à garantir, et ajouter une nouvelle machine oblige à déplacer une partie des données. Il faut aussi éviter les **points chauds** : si une clé concentre beaucoup plus d'activité que les autres, par exemple un projet très populaire, la partition qui l'héberge sature pendant que les autres restent peu sollicitées.

Les ordres de grandeur du [chapitre sur la description d'un besoin](/bdd/03-decrire-un-besoin/) aident à situer ce seuil. La Fabrique pèse quelques mégaoctets, et 50 capteurs produisent environ 4,7 gigaoctets par an, alors qu'un seul serveur actuel stocke sans difficulté des centaines de gigaoctets. Le partitionnement concerne donc des services à très grande échelle, et rarement un premier projet.

## Cohérence, disponibilité et latence

*Approfondissement*

Les copies d'une base communiquent par le réseau, qui peut toujours se couper. Le **théorème CAP**, formulé par Eric Brewer en 2000 puis démontré par Seth Gilbert et Nancy Lynch en 2002, décrit ce qui se passe alors. Pendant une coupure entre deux copies, un système doit choisir entre deux comportements :

- **Rester cohérent** (en anglais *consistent*) : refuser de répondre tant que les copies ne peuvent pas se mettre d'accord. Dans CAP, cette cohérence désigne précisément la **linéarisabilité**, c'est-à-dire l'illusion d'une copie unique toujours à jour, qui n'a rien à voir avec la cohérence des garanties ACID.
- **Rester disponible** (en anglais *available*) : répondre quand même, au risque de renvoyer une valeur ancienne.

On résume souvent CAP par "choisir deux propriétés sur trois", mais cette formule est trompeuse, car on ne choisit pas d'avoir une coupure réseau. De plus, CAP a un périmètre très étroit (uniquement la linéarisabilité face aux coupures réseau) et présente aujourd'hui surtout un intérêt historique. La vraie question pratique reste plus simple : pendant une coupure, préfères-tu renvoyer une erreur ou une réponse peut-être périmée ?

Le modèle **PACELC**, proposé par Daniel Abadi en 2010, complète CAP en décrivant la situation normale. Même sans coupure, un système doit arbitrer entre une **latence** faible (le temps d'attente avant la réponse) et une cohérence forte, car attendre l'accord des copies prend du temps. Ce modèle décrit mieux les compromis quotidiens, puisque les coupures restent rares alors que le temps de réponse compte à chaque requête. Le livre *Designing Data-Intensive Applications* (2e édition) de Martin Kleppmann et Chris Riccomini détaille ces modèles de cohérence et les limites du théorème CAP.

## Choisir la cohérence donnée par donnée

Toutes les données d'une application n'exigent pas le même niveau de cohérence. Comme le propose le [chapitre sur la description d'un besoin](/bdd/03-decrire-un-besoin/), il faut repérer les quelques informations qui demandent une cohérence stricte : un stock, un solde, une réservation ou un vote. On les lit et on les écrit sur la base principale, dans une transaction et sans cache, tandis que les autres peuvent passer par un cache ou une réplique.

Pour La Fabrique, on peut résumer ces choix ainsi :

| Donnée | Retard acceptable | Où la lire |
| --- | --- | --- |
| Nombre de vues d'un projet | une minute | cache |
| Liste publique des projets | quelques secondes | réplique ou cache |
| Contributions d'un membre, vues par ce membre | aucun après sa propre écriture | principale |
| Règle "un membre ne contribue qu'une fois par projet" | aucun | contrainte sur la principale |

Il vaut mieux trancher ce tableau avant d'ajouter la moindre copie. Tu évites ainsi d'imposer partout la cohérence la plus stricte, qui coûte cher, ou au contraire de tout relâcher et de montrer des erreurs visibles aux utilisateurs.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds à ces trois consignes :

1. Liste trois de ses données. Pour chacune, indique le retard acceptable et l'endroit où tu la lirais : cache, réplique ou base principale.
2. Décris une situation où un utilisateur pourrait ne pas voir sa propre modification, puis indique la solution que tu choisirais.
3. Écris sa politique de sauvegarde en répondant aux quatre questions : fréquence, emplacement, durée de conservation et test de restauration.

## À retenir

1. Un cache, une réplique et une sauvegarde répondent à des besoins différents, et chacun peut brièvement contredire la donnée source.
2. Un utilisateur doit toujours relire ses propres écritures, ce qui demande une règle claire dès qu'on lit sur un cache ou une réplique.
3. Une réplique copie aussi les erreurs : seule une sauvegarde rangée à part et déjà restaurée une fois protège contre une suppression accidentelle.
