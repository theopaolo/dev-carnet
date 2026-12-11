---
title: "Serveur web et reverse proxy"
order: 3
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
---

# Serveur web et reverse proxy

**Question du chapitre : que fait une machine serveur d'une requête HTTPS qui arrive sur son adresse IP ?**

Une fois le nom de domaine traduit en adresse IP par le DNS, le navigateur ouvre une connexion vers cette machine. En production, un même serveur héberge souvent plusieurs sites, une API, un espace de fichiers et des services internes, alors qu'il ne possède qu'une seule adresse IP publique et un seul port 443. Comprendre comment s'enchaînent le chiffrement TLS, la lecture de la requête HTTP et le tri effectué par le reverse proxy permet de configurer un déploiement proprement et de lire en quelques secondes la cause d'une erreur 502 ou d'un certificat refusé.

## Le trajet complet d'une requête

Lorsqu'une lectrice charge `https://blog.exemple.fr/articles`, son navigateur ne peut pas envoyer directement la requête HTTP. Quatre étapes s'enchaînent dans un ordre strict : la résolution DNS pour obtenir l'adresse `203.0.113.10`, la poignée de main TCP sur le port 443, l'ouverture du tunnel chiffré TLS, puis enfin l'envoi de la requête HTTP et le retour du HTML.

```mermaid
sequenceDiagram
    accTitle: Du nom de domaine à la réponse HTTP chiffrée
    accDescr: Le navigateur demande au résolveur DNS l'adresse IP de blog.exemple.fr et obtient 203.0.113.10. Il ouvre une connexion TCP sur le port 443, négocie le chiffrement TLS en annonçant le nom blog.exemple.fr via SNI, vérifie le certificat renvoyé, puis envoie sa requête GET /articles avec l'en-tête Host et reçoit une réponse 200 OK contenant le HTML.
    participant N as Navigateur
    participant R as Résolveur DNS
    participant S as Serveur 203.0.113.10
    N->>R: Adresse IP de blog.exemple.fr ?
    R-->>N: 203.0.113.10
    N->>S: Poignée de main TCP (port 443)
    S-->>N: Connexion TCP établie
    N->>S: TLS ClientHello (SNI : blog.exemple.fr)
    S-->>N: Certificat signé de blog.exemple.fr + partage de clé (ECDHE)
    N->>S: GET /articles HTTP/2 (Host : blog.exemple.fr)
    S-->>N: 200 OK + document HTML
```

Parce que l'URL commence par `https`, le navigateur vise le port 443 (avec `http`, il viserait le port 80). Un détail technique mérite attention : le nom `blog.exemple.fr` voyage **deux fois**. Il apparaît d'abord au tout début de la négociation TLS, dans l'extension **SNI** (*Server Name Indication*), afin que le serveur sache quel certificat présenter avant même de déchiffrer la suite. Il apparaît ensuite dans l'en-tête HTTP `Host` (ou `:authority` en HTTP/2 et HTTP/3), que le serveur web lit pour aiguiller la requête vers la bonne application.

## Anatomie d'un échange HTTP

**HTTP** (*Hypertext Transfer Protocol*) est le langage texte (ou binaire compacté depuis HTTP/2) qui structure chaque requête et chaque réponse web. Une requête HTTP suit une structure simple en trois parties : une ligne de départ, une liste d'en-têtes clé-valeur et un corps facultatif (par exemple du JSON envoyé par un formulaire).

```http
GET /articles HTTP/1.1
Host: blog.exemple.fr
Accept: text/html
Accept-Encoding: gzip, br

HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Encoding: br
Cache-Control: public, max-age=300
Content-Length: 4820

(corps HTML compressé en Brotli, 4 820 octets)
```

Dans la requête, `GET` indique l'action demandée (lire une ressource sans la modifier, contrairement à `POST`, `PUT` ou `DELETE`), `/articles` désigne le chemin, `Host` précise le site visé et `Accept-Encoding` annonce les algorithmes de compression compris par le navigateur. Dans la réponse, la première ligne porte un **code de statut** à trois chiffres que chaque développeur lit comme un diagnostic immédiat :

- **`2xx` (succès)** : la requête a abouti, comme `200 OK` ou `201 Created`.
- **`3xx` (redirection)** : la ressource se trouve à une autre adresse, comme `301 Moved Permanently` (souvent utilisé pour renvoyer `http://` vers `https://`) ou `304 Not Modified` quand le navigateur peut réutiliser son cache.
- **`4xx` (erreur côté client)** : la demande pose problème, par exemple `400 Bad Request`, `401 Unauthorized`, `403 Forbidden` ou `404 Not Found`.
- **`5xx` (erreur côté serveur)** : la requête semblait valide, mais le serveur n'a pas pu répondre, comme `500 Internal Server Error` (plantage dans le code applicatif), `502 Bad Gateway` (le reverse proxy ne parvient pas à joindre l'application derrière lui) ou `504 Gateway Timeout` (l'application met trop de temps à répondre).

<details class="course-details">
<summary>Aller plus loin : de HTTP/1.1 à HTTP/2 et HTTP/3, ce qui change sur le fil</summary>

La sémantique de HTTP (verbes, en-têtes, statuts, cookies, cache) définie dans la RFC 9110 reste identique quelle que soit la version, mais la manière de transporter les messages a profondément évolué :

- **HTTP/1.1 (1997)** envoie les requêtes en texte clair l'une après l'autre sur une connexion TCP. Pour charger 40 images et scripts en parallèle, les navigateurs ouvrent jusqu'à 6 connexions TCP simultanées par domaine, ce qui multiplie les poignées de main.
- **HTTP/2 (2015)** encode les messages en trames binaires, compresse les en-têtes répétés (**HPACK**) et multiplexe des dizaines de requêtes en parallèle sur une seule connexion TCP. Un paquet TCP perdu fige toutefois temporairement tous les flux de cette connexion.
- **HTTP/3 (2022)** conserve le multiplexage de HTTP/2, compresse les en-têtes avec **QPACK** et remplace TCP par **QUIC** sur UDP, ce qui supprime le blocage entre flux et réduit la latence d'ouverture.

</details>

## HTTPS, TLS et les certificats

**HTTPS** transporte des messages HTTP à l'intérieur d'un canal chiffré par **TLS** (*Transport Layer Security*, aujourd'hui en version 1.3). Le nom **SSL** (*Secure Sockets Layer*) désigne l'ancêtre de TLS, abandonné pour ses failles de sécurité, même si l'expression "certificat SSL" survit encore dans beaucoup d'interfaces d'hébergeurs.

TLS apporte trois garanties complémentaires : la **confidentialité** (un observateur sur le Wi-Fi ne lit pas les mots de passe ni les cookies), l'**intégrité** (personne ne peut injecter une publicité ou altérer un script JavaScript en transit) et l'**authentification** (le navigateur vérifie qu'il parle bien au serveur légitime de `blog.exemple.fr`). Pour prouver son identité, le serveur présente un **certificat TLS** contenant sa clé publique et la liste des noms de domaine couverts, le tout signé par une **autorité de certification** (CA). Le système d'exploitation et le navigateur embarquent une liste restreinte d'autorités racines de confiance : si la chaîne de signatures remonte jusqu'à l'une d'elles et que le nom du certificat correspond à l'URL demandée, la connexion est acceptée.

Lors de l'ouverture TLS 1.3, le client et le serveur utilisent la cryptographie asymétrique (comme l'échange de clés ECDHE) uniquement pendant le premier aller-retour pour convenir d'un secret partagé. Tout le trafic HTTP qui suit est chiffré avec un algorithme symétrique très rapide (AES-GCM ou ChaCha20-Poly1305), car le chiffrement asymétrique serait trop lent pour transférer des mégaoctets de données.

**Let's Encrypt** est une autorité de certification gratuite et automatisée qui repose sur le protocole **ACME**. Avant d'émettre un certificat valable 90 jours (renouvelé automatiquement vers le 60e jour par le serveur web), elle doit vérifier que le demandeur contrôle réellement le nom de domaine. Deux preuves existent :

- **Le challenge HTTP-01** demande au serveur de déposer un jeton précis sous `/.well-known/acme-challenge/`, puis Let's Encrypt vient le lire sur le port 80 de l'adresse IP trouvée dans le DNS. C'est la méthode la plus simple dès que le serveur est joignable publiquement.
- **Le challenge DNS-01** demande d'ajouter un enregistrement `TXT` temporaire sous `_acme-challenge.exemple.fr`, que Let's Encrypt vérifie directement dans le DNS. Cette méthode est indispensable pour un serveur privé non exposé sur le port 80 ou pour obtenir un certificat générique couvrant `*.exemple.fr`. Le programme qui demande le certificat a alors besoin d'un jeton d'API permettant d'écrire dans la zone DNS.

<details class="course-details">
<summary>Aller plus loin : redirection HTTP vers HTTPS et en-tête HSTS</summary>

Lorsqu'un utilisateur tape `blog.exemple.fr` dans la barre d'adresse sans préciser le protocole, un navigateur ancien ou un client en ligne de commande peut envoyer la première requête en HTTP sur le port 80. Le serveur web répond alors par une redirection `301` ou `308` vers `https://blog.exemple.fr`. Le risque est qu'un attaquant placé sur le même réseau Wi-Fi intercepte précisément cette toute première requête en clair avant la redirection (*SSL stripping*).

L'en-tête HTTP **`Strict-Transport-Security`** (**HSTS**), par exemple `Strict-Transport-Security: max-age=31536000; includeSubDomains`, ordonne au navigateur de ne plus jamais contacter ce domaine en HTTP pendant un an, même si l'utilisateur clique sur un lien `http://`. Attention avant d'activer `includeSubDomains` : si un seul sous-domaine interne ne dispose pas encore d'un certificat valide, le navigateur en bloquera complètement l'accès.

</details>

## Le serveur web

Un **serveur web** est le programme spécialisé qui écoute en permanence sur les ports 80 et 443 pour recevoir les connexions HTTP et HTTPS. **Nginx**, **Caddy** et **Apache** dominent largement cet usage. À chaque requête reçue, le serveur web examine l'URL et sa configuration pour décider comment produire la réponse.

```mermaid
flowchart LR
    accTitle: Traitement d'une requête par le serveur web
    accDescr: Le serveur web écoute sur le port 443 et termine le chiffrement TLS. Selon la ressource demandée, il lit directement un fichier statique sur le disque avec compression, ou transmet la requête par le réseau interne à une application dynamique.
    req["Requête HTTPS<br/>GET /articles"] --> web["Serveur web<br/>écoute sur 80 et 443"]
    web --> choix{"Type de<br/>ressource ?"}
    choix -- "fichier présent sur disque" --> statique["Fichier statique<br/>HTML, CSS, image, police"]
    choix -- "route applicative" --> code["Application dynamique<br/>Node, PHP, Python, Go"]
```

Quand la ressource est un **fichier statique** déjà présent sur le disque (une feuille CSS, une image WebP, une page HTML générée par Astro), le serveur web le lit directement, le compresse en Gzip ou Brotli et le renvoie avec un en-tête `Cache-Control` adapté. Il peut servir des milliers de fichiers par seconde en consommant quelques mégaoctets de mémoire. Quand la route est **dynamique** (par exemple afficher le tableau de bord d'un client ou créer une réservation en base de données), du code métier doit s'exécuter. Apache peut intégrer PHP directement par module, mais l'architecture la plus courante aujourd'hui fait tourner l'application dans un processus séparé (PHP-FPM, Node.js, Gunicorn, binaire Go), et le serveur web lui relaie les requêtes : il endosse alors la casquette de reverse proxy.

Le choix entre Nginx et Caddy dépend surtout du temps d'exploitation disponible. **Caddy** obtient et renouvelle automatiquement les certificats Let's Encrypt pour chaque domaine présent dans son fichier de configuration, active HTTP/3 et redirige HTTP vers HTTPS par défaut. **Nginx** est présent sur une part massive d'Internet, excelle sous très forte charge et offre un contrôle très fin du cache et des tampons, au prix d'une configuration plus verbeuse et d'un outil séparé comme `certbot` pour les certificats.

## Le reverse proxy

Un **reverse proxy** (ou proxy inverse) est un serveur web placé en façade devant une ou plusieurs applications. Il résout une contrainte matérielle et réseau immédiate : notre serveur virtuel (**VPS**) `203.0.113.10` ne possède qu'une seule adresse IP publique et un seul port 443, et un seul processus à la fois peut écouter sur ce port. Si l'on veut publier à la fois `blog.exemple.fr` et `cloud.exemple.fr` en HTTPS sur cette machine, un programme unique doit recevoir toutes les connexions entrantes et distribuer chaque requête à la bonne application.

Dans notre exemple `exemple.fr`, Caddy écoute seul sur les ports 80 et 443, termine le chiffrement TLS pour chaque sous-domaine et transmet la requête en HTTP simple sur la boucle locale vers le port interne de chaque application.

```mermaid
flowchart LR
    accTitle: Tri des requêtes par un reverse proxy selon le nom de domaine
    accDescr: Le navigateur envoie des requêtes HTTPS vers le port 443 de 203.0.113.10. Le reverse proxy termine TLS, ajoute les en-têtes X-Forwarded-For et X-Forwarded-Proto, puis transmet blog.exemple.fr vers localhost:3000 et cloud.exemple.fr vers localhost:4000.
    nav["Navigateur<br/>HTTPS sur port 443"]
    subgraph vps["Serveur 203.0.113.10"]
        proxy["Reverse proxy (Caddy)<br/>ports 80 et 443<br/>TLS + en-têtes Forwarded"]
        blog["Application blog<br/>127.0.0.1:3000"]
        cloud["Application fichiers<br/>127.0.0.1:4000"]
    end
    nav -- "TLS (SNI) + Host" --> proxy
    proxy -- "Host : blog.exemple.fr" --> blog
    proxy -- "Host : cloud.exemple.fr" --> cloud
```

Avec Caddy, cette configuration tient en huit lignes lisibles :

```text
blog.exemple.fr {
    reverse_proxy 127.0.0.1:3000
}

cloud.exemple.fr {
    reverse_proxy 127.0.0.1:4000
}
```

Au-delà du tri par sous-domaine, le reverse proxy rend quatre services courants en production : il assure la **terminaison TLS** (les applications derrière lui n'ont plus à manipuler de certificats), il gère la **compression** et les fichiers statiques, il peut absorber des pics par **limitation de débit** (*rate limiting*) ou répartir le trafic entre plusieurs instances d'une même application (*load balancing*), et il maintient les connexions longues comme les WebSockets.

Ce découpage introduit une subtilité qui piège presque toutes les premières mises en production. Comme c'est le reverse proxy qui ouvre la connexion vers l'application locale, l'application voit toutes les requêtes arriver depuis `127.0.0.1` et en HTTP non chiffré. Si elle génère des liens absolus, pose des cookies `Secure` ou applique un quota par adresse IP, elle se trompera. Pour éviter ce problème, le reverse proxy ajoute des en-têtes spécifiques à la requête transmise : **`X-Forwarded-For`** (l'adresse IP réelle du visiteur), **`X-Forwarded-Proto`** (`https`) et **`X-Forwarded-Host`** (ou l'en-tête standardisé `Forwarded`). Caddy les renseigne automatiquement, tandis que Nginx demande de les déclarer explicitement avec des directives `proxy_set_header`. Côté application (Express, Laravel, Django), il faut activer la confiance envers le proxy local (`trust proxy`) pour lire ces en-têtes, sans jamais faire confiance à un `X-Forwarded-For` envoyé directement par un client externe qui pourrait le falsifier.

Le qualificatif "reverse" (inverse) distingue ce rôle d'un **proxy direct** (*forward proxy*). Un proxy direct se place côté clients (par exemple dans le réseau d'une entreprise) pour filtrer ou relayer leurs sorties vers Internet. Un reverse proxy se place devant les serveurs et agit pour leur compte, de façon transparente pour le visiteur.

<details class="course-details">
<summary>Aller plus loin : diagnostiquer une erreur 502 Bad Gateway ou 504 Gateway Timeout</summary>

Lorsque le reverse proxy fonctionne mais que quelque chose casse derrière lui, deux codes d'erreur HTTP reviennent sans cesse :

- **`502 Bad Gateway`** signifie que le reverse proxy a reçu une réponse invalide ou n'a pas réussi à joindre l'application sur le port cible (`Connection refused`). Les causes les plus fréquentes sont un processus applicatif arrêté ou planté, un mauvais numéro de port dans le `Caddyfile` ou le bloc `proxy_pass` de Nginx, ou un conteneur encore en train de démarrer.
- **`504 Gateway Timeout`** signifie que la connexion TCP vers l'application a réussi, mais que l'application n'a pas répondu avant l'expiration du délai configuré sur le proxy (60 secondes par défaut dans Nginx). Cela signale typiquement une requête SQL bloquée, un appel à une API tierce qui ne répond plus ou un export lourd exécuté de manière synchrone au lieu d'être délégué à une file de tâches en arrière-plan.

Dans les deux cas, consulter d'abord les journaux du reverse proxy puis ceux du processus applicatif pointe la cause exacte en moins d'une minute.

</details>

## Routeur, reverse proxy et routage d'application

Le mot "routage" revient à trois endroits différents du trajet d'une requête, et confondre ces trois niveaux fait perdre beaucoup de temps lors d'un débogage. Suivons la requête `https://blog.exemple.fr/articles` pour observer qui décide quoi.

Sur Internet, le **routeur réseau** opère dans la couche internet. Il ne connaît ni `blog.exemple.fr` ni `/articles` : il lit uniquement l'adresse IP `203.0.113.10` pour pousser le paquet vers le réseau de l'hébergeur. Une fois le paquet entré dans le serveur et déchiffré, le **reverse proxy** opère dans la couche application. Il ignore la structure interne du code de ton blog, mais lit le nom `blog.exemple.fr` (et éventuellement un préfixe comme `/api`) pour transmettre la requête au bon programme sur `127.0.0.1:3000`. Enfin, à l'intérieur même de ce programme, le **routeur d'un framework** (celui d'Express, de Laravel, de Django ou d'Astro) examine la méthode `GET` et le chemin `/articles` pour appeler la fonction ou le contrôleur chargé de construire la page.

| Composant | Couche | Donnée inspectée | Décision prise |
| --- | --- | --- | --- |
| Routeur réseau | Internet (IP) | Adresse IP de destination (`203.0.113.10`) | Choisir le prochain réseau vers lequel envoyer le paquet |
| Reverse proxy | Application (HTTP/TLS) | SNI et en-tête `Host` (`blog.exemple.fr`) | Choisir le programme ou conteneur destinataire (`127.0.0.1:3000`) |
| Routeur d'application | Code métier | Méthode HTTP et chemin (`/articles`) | Exécuter la fonction chargée de produire la réponse |

## Héberger derrière une box

*Approfondissement*

Un serveur installé dans un bureau ou à la maison (un mini-PC ou un Raspberry Pi) ne dispose généralement pas de sa propre adresse IPv4 publique. La box porte l'unique adresse IPv4 publique du foyer, tandis que chaque appareil du réseau local reçoit une adresse privée, comme `192.168.1.20`. Pour que tous les appareils accèdent simultanément à Internet, la box réalise de la **traduction d'adresses** (**NAT**, pour *Network Address Translation*).

Quand un ordinateur du foyer ouvre une connexion vers un site web, la box remplace son adresse privée et son port source par son adresse publique et un nouveau port disponible, puis enregistre cette correspondance dans une table en mémoire. Au retour de la réponse, la box consulte sa table et réécrit l'adresse de destination vers la bonne machine locale.

```text
Table NAT de la box (connexions sortantes)
Machine locale            Côté Internet
192.168.1.12:51234   ↔   203.0.113.10:40001
192.168.1.15:50822   ↔   203.0.113.10:40002
```

En revanche, lorsqu'un visiteur sur Internet ouvre une connexion vers le port 443 de la box sans requête sortante préalable, aucune ligne n'existe dans la table NAT et la box rejette le paquet. Pour héberger un serveur web chez soi, il faut donc ajouter manuellement une règle de **redirection de port** (*port forwarding*) qui envoie tout le trafic entrant des ports 80 et 443 vers `192.168.1.20`, et fixer cette adresse privée dans le serveur DHCP de la box (bail statique) afin qu'elle ne change pas après une coupure de courant.

Cet hébergement domestique rencontre deux obstacles fréquents. D'abord, certains fournisseurs d'accès modifient périodiquement l'adresse IP publique de la box : un petit client de **DNS dynamique** (*DynDNS*) surveille alors les changements et met automatiquement à jour l'enregistrement `A` grâce à l'API du fournisseur DNS. Ensuite, pour économiser les adresses IPv4, de nombreux opérateurs fibre et la quasi-totalité des opérateurs mobiles placent plusieurs abonnés derrière une même IPv4 publique grâce au **CGNAT** (*Carrier-Grade NAT*). Comme tu ne contrôles pas le routeur de l'opérateur, la redirection de port IPv4 devient impossible.

<details class="course-details">
<summary>Aller plus loin : exposer un service malgré un CGNAT</summary>

Lorsque le fournisseur d'accès impose un CGNAT en IPv4, deux sorties propres évitent d'être bloqué :

1. **Passer en IPv6**, si l'opérateur fournit un préfixe IPv6 routable : le serveur local obtient une véritable adresse IPv6 publique (déclarée dans un enregistrement `AAAA`), sans NAT, et il suffit d'autoriser les ports 80 et 443 dans le pare-feu de la box. Les visiteurs bloqués sur un réseau purement IPv4 ne pourront toutefois pas joindre le site.
2. **Ouvrir un tunnel sortant** depuis la machine domestique vers un petit VPS peu coûteux muni d'une IPv4 publique (par exemple avec **WireGuard** ou un tunnel SSH inversé), ou avec un service géré comme Cloudflare Tunnel. Comme la connexion est ouverte de l'intérieur vers l'extérieur, elle traverse sans difficulté le CGNAT, et le reverse proxy du VPS relaie les requêtes entrantes dans le tunnel jusqu'à la machine locale.

</details>

## Exercice

Choisis une application web que tu utilises ou que tu aimerais construire.

1. Lance `curl -v` suivi de son adresse en `https://`. Dans la sortie, relève l'adresse IP et le port joints, la version de TLS négociée, le nom couvert par le certificat, l'autorité de certification qui l'a signé et la valeur de l'en-tête `Host` envoyé.
2. Inspecte les en-têtes de la réponse : repère le code de statut, l'en-tête `server` (s'il est affiché), `content-encoding`, `cache-control` et l'éventuelle présence de `strict-transport-security`.
3. Rédige la configuration Caddy qui exposerait cette application en HTTPS sur un sous-domaine de `exemple.fr`, en supposant que le programme applicatif écoute localement sur `127.0.0.1:8080`.

**Éléments de réponse (format attendu)** : dans `curl -v`, les lignes précédées de `*` affichent `Connected to ... port 443`, `SSL connection using TLSv1.3` ainsi que `subject:` et `issuer:` du certificat, et la configuration Caddy attendue se limite à un bloc `mon-app.exemple.fr { reverse_proxy 127.0.0.1:8080 }`.

## À retenir

1. Pour charger une page HTTPS, le navigateur ouvre une connexion TCP sur le port 443, vérifie le certificat TLS sélectionné grâce au champ SNI, puis envoie sa requête HTTP portant le nom de domaine dans l'en-tête `Host`.
2. Un serveur web comme Nginx, Caddy ou Apache sert directement les fichiers statiques compressés et joue le rôle de reverse proxy pour relayer les routes dynamiques vers des processus applicatifs isolés sur des ports internes.
3. Un reverse proxy est l'unique programme en écoute sur les ports 80 et 443 d'une machine : il termine le chiffrement TLS, aiguille chaque sous-domaine vers le bon port interne et transmet l'adresse IP réelle du visiteur par les en-têtes `X-Forwarded-For` et `X-Forwarded-Proto`.
