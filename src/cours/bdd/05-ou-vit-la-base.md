---
title: "Où vit la base"
order: 5
niveau: fondamental
publishedAt: "2026-12-07"
updatedAt: "2026-12-08"
---

# Où vit la base

**Question du chapitre : la base tourne-t-elle dans ton programme, sur un serveur, chez un fournisseur ou dans le navigateur ?**

Choisir une famille de bases ne suffit pas. Une même base relationnelle peut vivre dans un simple fichier à côté du programme, sur un serveur que ton équipe administre, chez un hébergeur spécialisé ou directement dans le navigateur de chaque utilisateur. Cet emplacement ne change pas la syntaxe de tes requêtes, mais il transforme la vitesse de l'application, sa résistance aux pannes, le temps passé à l'administrer et le coût d'un changement d'hébergeur plus tard.

## La distance coûte du temps

Chaque requête réseau effectue un aller-retour physique entre ton programme et la base de données. Même à la vitesse de la lumière dans une fibre optique, la distance géographique impose un plancher incompressible :

| Emplacement de la base | Durée d'un aller-retour |
| --- | --- |
| Dans le même programme, dans un fichier local | quelques microsecondes |
| Sur un autre serveur du même centre de données | environ 0,5 milliseconde |
| Dans un centre de données voisin (Paris à Francfort) | environ 10 millisecondes |
| De l'autre côté de l'Atlantique (Paris à la côte est des États-Unis) | environ 80 millisecondes |

Cet écart paraît anodin sur une requête isolée, mais les allers-retours s'additionnent dès qu'une page envoie ses requêtes l'une après l'autre. Prenons une page de **La Fabrique** qui exécute 10 requêtes successives pour charger un projet, son auteur, ses contributeurs et ses étiquettes. Si la base vit dans le même centre de données que le serveur web, l'attente réseau vaut 10 × 0,5 = 5 millisecondes. Si la base est hébergée aux États-Unis alors que le serveur tourne en Europe, cette même page passe à 10 × 80 = **800 millisecondes** d'attente pure, avant même que le moteur ait lu la moindre ligne sur le disque.

La règle d'architecture qui en découle est simple : **place toujours ton application au plus près de sa base**. Une base très rapide installée à 6 000 kilomètres du code produit invariablement une interface molle, en particulier si le code souffre de requêtes en chaîne (le problème N+1, où une boucle déclenche une nouvelle requête SQL par élément d'une liste).

```mermaid
flowchart LR
    accTitle: Comparaison des emplacements possibles pour une base de données
    accDescr: Une application peut stocker ses données dans le navigateur de l'utilisateur, dans un fichier embarqué au sein du processus serveur, ou sur un serveur de base séparé (auto-hébergé ou géré) via un pool de connexions.
    user["Navigateur<br/>(IndexedDB / SQLite WASM)<br/>0 ms, hors connexion"]
    subgraph srv["Serveur applicatif"]
        app["Programme<br/>(API / site web)"]
        emb[("Base embarquée<br/>SQLite / DuckDB<br/>~0,01 ms")]
        app --- emb
    end
    pool["Pool de connexions"]
    db[("Serveur dédié ou base gérée<br/>PostgreSQL / MariaDB<br/>~0,5 ms même région")]
    user <-->|"Réseau Internet"| app
    app <-->|"Réseau local"| pool <--> db
```

## La base embarquée dans le programme

Une **base embarquée** n'est pas un serveur séparé : c'est une bibliothèque logicielle chargée directement dans ton programme, qui lit et écrit un simple fichier sur le disque local. **SQLite** pour les applications transactionnelles et **DuckDB** pour l'analyse de données en sont les deux exemples phares.

Comme aucun réseau ne sépare le code des données, une lecture prend quelques microsecondes : même une page qui déclenche cinquante petites requêtes reste quasi instantanée. Le déploiement devient lui aussi remarquablement sobre, sans processus supplémentaire à surveiller ni port réseau à sécuriser. Pour un site de petite ou moyenne taille hébergé sur une seule machine, un logiciel de bureau, une application mobile ou un outil en ligne de commande, SQLite tient très souvent la charge sans broncher.

Les limites apparaissent dès que l'architecture dépasse une seule machine. Si tu déploies trois serveurs web en parallèle derrière un répartiteur de charge, ils ne peuvent pas partager proprement le même fichier SQLite (les systèmes de fichiers réseau supportent mal ses verrous). De plus, SQLite n'exécute qu'une écriture à la fois. Enfin, sauvegarder une base embarquée demande une précaution : copier brutalement le fichier pendant qu'une écriture modifie des pages peut produire une sauvegarde corrompue. Il faut utiliser l'API de sauvegarde dédiée ou la commande `VACUUM INTO 'sauvegarde.db'`, qui fabrique une copie cohérente à chaud.

## La base sur un serveur dédié

Une base sur un serveur fonctionne comme un programme indépendant auquel les applications se connectent via le réseau. C'est le modèle standard de **PostgreSQL**, **MySQL** et **MariaDB**.

Séparer la base du code débloque aussitôt le travail à plusieurs machines : plusieurs serveurs web, des tâches en arrière-plan et des outils d'administration peuvent interroger la même base simultanément. Le serveur de base gère aussi des rôles et des droits fins (un service de statistiques peut par exemple recevoir un accès en lecture seule), accepte de nombreuses écritures concurrentes grâce aux verrous par ligne et se laisse répliquer sur d'autres machines pour résister aux pannes.

En contrepartie, quelqu'un doit assumer la vie quotidienne de ce serveur : installer les mises à jour de sécurité, surveiller l'espace disque et la mémoire, automatiser les sauvegardes et vérifier que les restaurations fonctionnent. Il faut également gérer le nombre de connexions ouvertes, car ouvrir une nouvelle connexion vers PostgreSQL à chaque requête HTTP finit vite par épuiser sa mémoire. On intercale donc presque toujours un **pool de connexions** (*connection pool*), qui maintient un petit lot de connexions déjà prêtes et les partage entre toutes les requêtes entrantes.

## La base gérée par un fournisseur

Une **base gérée** (souvent appelée *managée*) reste une base sur serveur, mais confiée à un prestataire qui se charge de l'installation, des mises à jour, de la surveillance et des sauvegardes automatiques. Ton équipe reçoit une adresse de connexion et reste concentrée sur son application. **Scaleway**, **OVHcloud** et **Clever Cloud** proposent du PostgreSQL géré en France, aux côtés d'acteurs spécialisés comme **Supabase** ou **Neon**.

Pour une petite équipe sans administrateur système, déléguer cette exploitation réduit fortement le risque d'incident grave (disque plein, sauvegarde oubliée, faille non corrigée). Mais cette tranquillité a trois contreparties à évaluer lucidement avant de signer :

1. **Le coût à l'échelle.** Une offre gratuite ou à quelques euros par mois peut grimper vite dès que le volume, la mémoire vive ou le nombre de connexions augmentent : il faut toujours chiffrer la facture au volume prévu dans un an.
2. **La localisation et le cadre légal.** Confier des données personnelles à un tiers implique de savoir dans quel pays se trouvent les serveurs et les sauvegardes, et de vérifier la conformité au [RGPD](/rgpd/).
3. **La dépendance au fournisseur.** Plus tu utilises les fonctions propriétaires ajoutées autour de la base (authentification maison, fonctions déclenchées propriétaires, API non standard), plus il devient coûteux de migrer ailleurs si les tarifs ou les conditions changent. Pouvoir exporter toute sa base dans un format standard (comme `pg_dump`) reste la meilleure assurance.

<details class="course-details">
<summary>Aller plus loin : pool de connexions et bases serverless</summary>

Dans PostgreSQL, chaque connexion client ouverte mobilise un processus dédié côté serveur et plusieurs mégaoctets de mémoire vive. Sans précaution, une application déployée en fonctions *serverless* qui connaît un pic de 500 requêtes simultanées ouvre 500 connexions d'un coup et sature la base. Un **pool de connexions** (comme PgBouncer, ou un pool intégré au fournisseur) absorbe ces 500 clients en entrée et les fait passer sur 20 ou 30 connexions réelles vers PostgreSQL, en les réutilisant dès qu'une transaction se termine.

Certaines bases gérées modernes (comme Neon) poussent la séparation plus loin en dissociant le **calcul** (la machine qui exécute les requêtes SQL) du **stockage** (les pages rangées durablement sur un stockage distribué). Lorsque personne n'utilise l'application, le nœud de calcul se met en veille et ne coûte presque plus rien. En échange, la toute première requête après une période de calme subit un temps de réveil (*cold start*) de quelques centaines de millisecondes, le temps de rallumer le moteur et de recharger son cache mémoire.

</details>

## La base dans le navigateur

Une base dans le navigateur stocke les données directement sur l'appareil de l'utilisateur. Les navigateurs embarquent deux mécanismes natifs de stockage local : `localStorage`, limité à de petites paires clé-valeur en texte brut, et **IndexedDB**, une vraie base clé-valeur asynchrone dotée d'index et de transactions. On peut également exécuter SQLite directement dans le navigateur (compilé en WebAssembly) en rangeant son fichier dans un espace privé réservé au site (*OPFS*).

L'avantage se ressent immédiatement à l'usage : aucune attente réseau pour lire les données, fonctionnement possible hors connexion et confidentialité accrue puisque les informations restent sur la machine de l'utilisateur.

Pourtant, **une base dans le navigateur ne doit jamais être l'unique copie de données importantes**. Deux contraintes pratiques l'interdisent :

- **Le navigateur peut effacer les données sans prévenir.** Quand le disque de l'appareil se remplit, le navigateur libère de l'espace en purgeant les sites qui n'ont pas obtenu un stockage persistant (`navigator.storage.persist()`). Safari applique une règle encore plus stricte : il efface le stockage local d'un site que l'utilisateur n'a pas rouvert depuis sept jours (sauf s'il a été installé sur l'écran d'accueil).
- **Les données restent prisonnières d'un seul appareil.** Si l'utilisateur change de téléphone, vide son navigateur ou passe sur son ordinateur, il ne retrouve rien.

On utilise donc le stockage navigateur soit pour des préférences qu'on peut perdre sans drame, soit comme **copie locale** d'une base serveur synchronisée en arrière-plan (c'est l'objet du chapitre [Local-first et synchronisation](/bdd/07-local-first/)).

## La base répliquée en périphérie

*Approfondissement*

Une base répliquée en périphérie (*edge*) maintient des copies en lecture seule dans de nombreux centres de données à travers le monde, au plus près des utilisateurs. Des services comme **Turso** (fondé sur un fork de SQLite) ou **Cloudflare D1** reposent sur ce principe.

Un visiteur à Tokyo lit alors sa copie locale en quelques millisecondes au lieu de traverser la planète. Les écritures, en revanche, continuent le plus souvent de transiter par une copie principale unique avant d'être propagées aux autres régions. Ce compromis favorise nettement les applications lues mondialement et rarement modifiées (catalogues, documentation, pages publiques), mais il expose aux relectures légèrement périmées juste après une écriture et n'apporte aucun bénéfice à un service utilisé dans une seule région.

## Comparer les emplacements

| Emplacement | Latence par requête | Administration | Hors connexion | Point de vigilance principal |
| --- | --- | --- | --- | --- |
| Embarquée | quelques microsecondes | l'équipe, quasi nulle | possible sur l'appareil | une seule machine, une écriture à la fois |
| Serveur dédié | ~0,5 ms dans la même région | l'équipe | non | mises à jour, sauvegardes, pool de connexions |
| Base gérée | ~0,5 ms dans la même région | le fournisseur | non | coût à 1 an, localisation RGPD, dépendance |
| Navigateur | instantanée (locale) | aucune | oui | purge possible par le navigateur, un seul appareil |
| Périphérie (*edge*) | très faible partout en lecture | le fournisseur | non | écritures plus lentes, relecture brièvement ancienne |

Un même projet combine souvent plusieurs emplacements : La Fabrique pourrait par exemple confier ses données sources à un PostgreSQL géré en France, tout en conservant dans IndexedDB une copie locale des projets que le membre consulte fréquemment.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, puis réponds à ces quatre questions :

1. Où tourne ton application : sur un seul serveur, sur plusieurs serveurs, sur mobile ou dans un navigateur ?
2. Quel emplacement choisis-tu pour les données sources (embarquée, serveur dédié, gérée en Europe), et quel compromis acceptes-tu ?
3. Une copie locale dans le navigateur ou sur l'appareil serait-elle utile ? Pour quelles données exactement ?
4. Si la base était hébergée de l'autre côté de l'Atlantique, combien de temps perdrait une page qui exécute 6 requêtes successives rien qu'en attente réseau ? Écris le calcul étape par étape.

**Éléments de réponse.** Pour le calcul de latence transatlantique, 6 requêtes successives à environ 80 millisecondes par aller-retour donnent `6 × 80 = 480 millisecondes`, soit près d'une demi-seconde perdue uniquement dans le transport réseau.

## À retenir

1. Chaque aller-retour réseau s'additionne sur les requêtes successives : placer l'application dans le même centre de données que sa base compte souvent plus que la vitesse brute du moteur.
2. Une base embarquée minimise la latence et l'administration sur une seule machine, alors qu'une base sur serveur (ou gérée par un fournisseur) permet le partage entre plusieurs serveurs et les écritures parallèles, au prix de l'exploitation ou du coût et de la localisation.
3. Une base dans le navigateur rend l'interface instantanée et autorise le hors connexion, mais ne doit jamais rester l'unique copie de données importantes à cause des purges automatiques et de l'absence de partage entre appareils.
