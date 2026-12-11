---
title: "Les couches d'Internet et le transport"
order: 1
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
---

# Les couches d'Internet et le transport

**Question du chapitre : comment deux machines échangent-elles des données à travers Internet ?**

Quand un navigateur affiche la page `blog.exemple.fr`, quelques kilooctets de requête quittent un ordinateur, traversent une quinzaine de machines intermédiaires appartenant à des opérateurs différents et atteignent un serveur qui renvoie du HTML. Aucun programme ne gère seul toute cette chaîne : l'ingénierie d'Internet repose sur un découpage en couches où chaque niveau remplit un rôle précis sans connaître le fonctionnement interne de celui du dessous. Comprendre ces couches, puis les compromis de TCP, d'UDP et de QUIC, éclaire directement la latence d'une application, les pannes réseau et les réglages de pare-feu.

## Un serveur est un programme qui écoute

Le mot serveur désigne deux réalités distinctes qu'il vaut mieux séparer dès le départ : une machine physique ou virtuelle, et le programme qui tourne dessus. N'importe quel appareil relié à un réseau peut héberger un serveur, qu'il s'agisse d'un ordinateur portable, d'un Raspberry Pi dans un placard ou d'une lame rangée dans la baie d'un centre de données. Un serveur se définit par son rôle logiciel : un processus qui écoute activement sur un port en attendant des demandes pour y répondre.

Le client est le programme qui ouvre la conversation, comme un navigateur web, une application mobile ou l'outil en ligne de commande `curl`. Une même machine joue souvent les deux rôles en même temps. Quand tu lances un serveur de développement local pour tester une billetterie sur ton ordinateur et que tu l'ouvres dans ton navigateur à l'adresse `http://127.0.0.1:3000`, les paquets ne sortent même pas de ta carte réseau : ils empruntent la **boucle locale** (*loopback*), une interface virtuelle qui relie le client et le serveur à l'intérieur du même système d'exploitation.

## Les quatre couches d'Internet

Relier deux programmes séparés par des milliers de kilomètres pose quatre problèmes très différents : parler un langage commun, livrer les morceaux au bon programme sans perte, trouver un chemin à travers des réseaux multiples, et faire circuler des signaux physiques sur un câble ou des ondes. Le modèle **TCP/IP** (ou modèle Internet) confie chacun de ces problèmes à une couche indépendante.

La **couche application** définit le format des messages que s'échangent deux programmes : une requête web en HTTP, un courrier en SMTP, une session distante en SSH ou une interrogation d'annuaire en DNS. Juste en dessous, la **couche transport** découpe les données si nécessaire et les remet au bon programme sur la machine d'arrivée, avec des garanties de livraison fortes (TCP, QUIC) ou sans garantie pour gagner en vitesse (UDP). La **couche internet** s'occupe uniquement d'acheminer chaque paquet d'une machine source à une machine de destination en traversant des réseaux indépendants grâce au protocole IP. Enfin, la **couche accès** (ou liaison) transmet concrètement les bits sur le support physique local, comme un câble Ethernet, une fibre optique ou un réseau Wi-Fi.

```mermaid
flowchart LR
    accTitle: Les quatre couches côté client et côté serveur
    accDescr: Le client et le serveur ont chacun une pile de quatre couches, application, transport, internet et accès. Les données descendent la pile du client, traversent le support physique et remontent la pile du serveur. Chaque couche dialogue logiquement avec son homologue de l'autre côté.
    subgraph client["Client"]
        direction TB
        ca["Application"] --> ct["Transport"] --> ci["Internet"] --> cc["Accès"]
    end
    subgraph serveur["Serveur"]
        direction TB
        sa["Application"] ~~~ st["Transport"] ~~~ si["Internet"] ~~~ sc["Accès"]
    end
    ca -. "HTTP" .- sa
    ct -. "TCP ou UDP" .- st
    ci -. "IP" .- si
    cc == "Ethernet, fibre, Wi-Fi" ==> sc
    sc --> si --> st --> sa
```

Les liens en pointillés illustrent la force de ce découpage. Chaque couche agit comme si elle conversait directement avec son homologue de l'autre côté, alors que chaque octet descend toute la pile du client, traverse le support physique, puis remonte toute la pile du serveur. Le code d'une API HTTP ne change donc jamais selon que l'utilisateur se connecte en Wi-Fi depuis un café, en fibre au bureau ou en 5G dans un train. Le tableau suivant récapitule ce découpage.

| Couche | Problème résolu | Exemples de protocoles ou supports |
| --- | --- | --- |
| Application | Format des messages échangés par deux programmes | HTTP, SMTP, SSH, DNS |
| Transport | Livraison au bon programme, avec ou sans fiabilité | TCP, UDP, QUIC |
| Internet | Adressage global et acheminement entre réseaux | IPv4, IPv6 |
| Accès | Transmission physique sur le réseau local | Ethernet, fibre optique, Wi-Fi, 4G/5G |

<details class="course-details">
<summary>Aller plus loin : modèle Internet en quatre couches ou modèle OSI en sept couches ?</summary>

Dans les documentations réseau et les entretiens techniques, tu rencontreras souvent le **modèle OSI** (*Open Systems Interconnection*), publié par l'ISO en 1984. Il découpe les communications en sept couches : physique (1), liaison (2), réseau (3), transport (4), session (5), présentation (6) et application (7).

Les protocoles qui font tourner Internet suivent en pratique le modèle TCP/IP en quatre couches, où les couches session et présentation sont absorbées par la couche application (ou par TLS entre transport et application) et où physique et liaison forment la couche accès. Le vocabulaire OSI reste pourtant courant sur le terrain : quand une équipe parle de "pare-feu de couche 4" (L4), elle désigne un filtrage sur les adresses IP et les ports TCP/UDP, et un "équilibreur de charge de couche 7" (L7) désigne un reverse proxy capable de lire les en-têtes et les chemins HTTP.

</details>

## L'encapsulation, des enveloppes dans des enveloppes

L'**encapsulation** est le mécanisme par lequel chaque couche ajoute son propre en-tête autour des données reçues de la couche supérieure. Lorsque ton navigateur demande `/articles` sur `blog.exemple.fr`, la couche application produit le texte HTTP, la couche transport l'enferme dans un segment portant les ports et un numéro d'ordre, la couche internet place ce segment dans un paquet portant les adresses IP, et la couche accès glisse l'ensemble dans une trame portant les adresses physiques du réseau local.

```text
┌ Accès (trame) : adresse MAC source, adresse MAC destination ─────────┐
│ ┌ Internet (paquet) : IP source, IP destination, TTL ──────────────┐ │
│ │ ┌ Transport (segment) : port source, port destination, numéro ─┐ │ │
│ │ │ ┌ Application (données) ───────────────────────────────────┐ │ │ │
│ │ │ │ GET /articles HTTP/1.1                                   │ │ │ │
│ │ │ │ Host: blog.exemple.fr                                    │ │ │ │
│ │ │ └──────────────────────────────────────────────────────────┘ │ │ │
│ │ └──────────────────────────────────────────────────────────────┘ │ │
│ └──────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

Chaque couche lit uniquement son propre en-tête et traite tout l'intérieur comme une charge utile opaque. Les **adresses MAC** (*Media Access Control*) identifient les cartes réseau sur un même réseau local, par exemple entre ton ordinateur et ta box. Le **TTL** (*Time To Live*), inscrit dans l'en-tête IP, est un compteur entier (souvent fixé à 64 sous Linux et macOS, ou 128 sous Windows) qui diminue de 1 à chaque routeur traversé afin d'éviter qu'un paquet égaré ne boucle indéfiniment.

Une enveloppe de transport transporte toujours les données d'une seule conversation applicative. Un segment TCP qui porte une requête HTTP ne mélange jamais ses octets avec ceux d'un courrier SMTP ou d'une session SSH : chaque conversation dispose de ses propres segments.

<details class="course-details">
<summary>Aller plus loin : pourquoi la taille d'un paquet plafonne autour de 1 500 octets ?</summary>

Sur un réseau Ethernet classique, une trame transporte au maximum **1 500 octets** de données utiles : c'est la **MTU** (*Maximum Transmission Unit*). Si un en-tête IPv4 occupe 20 octets et un en-tête TCP occupe 20 octets, il reste **1 460 octets** pour les données applicatives dans un segment, une limite appelée **MSS** (*Maximum Segment Size*). Avec IPv6 (en-tête de 40 octets), la MSS descend à 1 440 octets.

Une page HTML de 45 Ko ne voyage donc jamais d'un seul bloc : la couche transport la découpe en une trentaine de segments qui traversent le réseau séparément et peuvent même emprunter des chemins légèrement différents avant d'être réassemblés sur la machine d'arrivée. Lorsqu'un tunnel (comme un VPN WireGuard) ajoute ses propres en-têtes autour du paquet, la MTU utile baisse encore autour de 1 420 octets : si un équipement intermédiaire bloque silencieusement les messages de découverte de MTU (ICMP), certaines pages lourdes se figent alors que de courtes commandes répondent normalement.

</details>

## Le voyage à travers les routeurs

Un **routeur** est une machine spécialisée qui relie plusieurs réseaux entre eux et choisit la prochaine étape de chaque paquet. Pour aller vite et traiter des millions de paquets par seconde, un routeur ouvre les enveloppes uniquement jusqu'à la couche internet : il lit l'adresse IP de destination, consulte sa table de routage et renvoie le paquet vers le lien suivant. Il ne s'occupe ni des numéros de segments TCP ni du contenu HTTP.

```mermaid play
flowchart LR
    accTitle: Trajet d'un paquet à travers les routeurs
    accDescr: Un paquet part du client, passe par la box domestique, puis par les routeurs du fournisseur d'accès, des opérateurs de transit et de l'hébergeur avant d'atteindre le serveur. Les routeurs intermédiaires ne lisent que la couche internet, tandis que le client et le serveur remontent toutes les couches.
    client["Client<br/>4 couches"]
    box["Box domestique<br/>jusqu'au transport (NAT)"]
    fai["Routeurs du<br/>fournisseur d'accès"]
    transit["Routeurs de transit<br/>couche internet"]
    hebergeur["Routeurs de<br/>l'hébergeur"]
    serveur["Serveur<br/>4 couches"]
    client --> box --> fai --> transit --> hebergeur --> serveur
```

À chaque saut, le routeur retire la trame de la couche accès et en crée une nouvelle avec l'adresse MAC de sa propre interface de sortie et celle du prochain routeur. Les adresses IP source et destination restent en revanche inchangées d'un bout à l'autre du voyage. À chaque passage, le routeur retranche 1 au compteur TTL : si le TTL tombe à 0, le paquet est jeté et le routeur renvoie un message d'erreur ICMP (*Time Exceeded*) à l'expéditeur. L'outil `traceroute` exploite précisément cette règle en envoyant des paquets avec un TTL de 1, puis 2, puis 3, afin de faire apparaître chaque routeur sur la route.

La box domestique constitue une exception à cette règle. Comme une connexion résidentielle ne dispose généralement que d'une seule adresse IPv4 publique pour tous les téléphones et ordinateurs du foyer, la box doit réécrire les adresses et les ports de chaque connexion sortante (un mécanisme nommé NAT) : elle ouvre donc les enveloppes jusqu'à la couche transport.

À l'échelle mondiale, Internet n'appartient à aucune entreprise unique. Il assemble des dizaines de milliers de réseaux indépendants appelés **systèmes autonomes** (*Autonomous Systems*, AS) : le réseau de ton fournisseur d'accès, ceux des opérateurs de transit internationaux, ceux des universités et ceux des hébergeurs. Ces réseaux échangent leurs paquets selon des accords commerciaux ou d'échange direct (*peering*).

<details class="course-details">
<summary>Aller plus loin : comment les systèmes autonomes savent-ils où envoyer un paquet avec BGP ?</summary>

Aucun annuaire central ne dicte la route d'un paquet sur Internet. Les routeurs placés à la frontière de chaque système autonome se parlent grâce au protocole **BGP** (*Border Gateway Protocol*), qui annonce quels blocs d'adresses IP (appelés préfixes, comme `203.0.113.0/24`) sont joignables à travers quel réseau.

Quand un opérateur publie une annonce erronée ou qu'un câble sous-marin est coupé, les routeurs recalculent leurs chemins en quelques secondes à quelques minutes. Ce modèle décentralisé rend Internet très résilient aux pannes locales, mais il repose historiquement sur la confiance entre opérateurs : une faute de configuration BGP chez un grand acteur peut temporairement détourner le trafic d'un service entier, ce qui explique le déploiement progressif de signatures cryptographiques des annonces de routes (**RPKI**).

</details>

## Adresses IP et ports

Une **adresse IP** désigne une interface réseau sur Internet ou sur un réseau local. Une adresse **IPv4** est codée sur 32 bits et s'écrit en quatre nombres compris entre 0 et 255 séparés par des points, comme `203.0.113.10`. Elle offre environ 4,3 milliards d'adresses possibles, ce qui est devenu insuffisant pour le nombre d'appareils connectés. La version **IPv6**, codée sur 128 bits et écrite en hexadécimal comme `2001:db8::10`, fournit un espace pratiquement inépuisable (environ 3,4 × 10³⁸ adresses). Certaines plages IPv4, définies par la RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), sont réservées aux réseaux privés : elles ne circulent jamais directement sur Internet et peuvent donc être réutilisées dans chaque foyer ou chaque réseau Docker.

Une seule machine héberge fréquemment plusieurs programmes en écoute, par exemple un serveur SSH, un serveur web et une base de données. Le **port**, un entier compris entre 1 et 65 535, identifie le programme destinataire sur cette machine. L'adresse IP joue le rôle de l'adresse postale d'un immeuble, tandis que le port indique le numéro de l'appartement. Certains ports sont attribués par convention afin que les clients sachent où frapper sans configuration supplémentaire : 22 pour SSH, 25 pour SMTP, 53 pour DNS, 80 pour HTTP et 443 pour HTTPS. Sur une même adresse IP et un même protocole (TCP ou UDP), un seul programme à la fois peut écouter sur un port donné.

Une connexion réseau complète est identifiée de manière unique par un **quadruplet** : adresse IP source, port source, adresse IP de destination et port de destination. Quand tu ouvres deux onglets vers `blog.exemple.fr`, le système d'exploitation de ton ordinateur attribue à chaque connexion un **port éphémère** différent (souvent choisi entre 49 152 et 65 535), par exemple 51 234 pour le premier onglet et 51 235 pour le second. Grâce à ce port source distinct, ton ordinateur et le serveur distinguent parfaitement les deux conversations alors qu'elles relient les deux mêmes machines.

<details class="course-details">
<summary>Aller plus loin : pourquoi IPv4 résiste-t-il encore malgré l'épuisement de ses adresses ?</summary>

Les registres régionaux ont épuisé leurs réserves d'adresses IPv4 libres au cours des années 2010, ce qui a créé un marché secondaire où une seule adresse IPv4 publique se négocie plusieurs dizaines de dollars. IPv4 reste pourtant présent partout grâce au **NAT** : une seule adresse publique suffit pour un foyer entier, et les opérateurs mobiles ou fibre empilent même un second niveau de traduction (le **CGNAT**) pour partager une adresse IPv4 entre des centaines d'abonnés.

IPv6 supprime ce bricolage en donnant une adresse joignable à chaque appareil, mais la transition avance par double pile (*dual-stack*), où un serveur porte à la fois une adresse IPv4 et une adresse IPv6. Tant qu'une fraction significative des réseaux d'entreprise ou des petits hébergeurs reste uniquement en IPv4, couper IPv4 rend un site inaccessible à ces utilisateurs.

</details>

## TCP, un transport fiable

**TCP** (*Transmission Control Protocol*) construit un canal fiable et ordonné au-dessus d'un réseau IP qui, par nature, peut perdre, dupliquer ou réordonner les paquets. TCP découpe le flux en segments numérotés, attend des accusés de réception (**ACK**), remet les segments dans l'ordre exact à l'arrivée et renvoie automatiquement tout segment resté sans réponse après un délai. Ce mécanisme convient dès que la moindre corruption ou perte rendrait les données inutilisables : une page web, un virement, un fichier téléchargé ou une session SSH.

Pour s'assurer que les deux machines sont prêtes et synchroniser leurs numéros de séquence initiaux, TCP commence par une **poignée de main en trois temps** (*three-way handshake*). Le client envoie un segment `SYN`, le serveur répond `SYN-ACK`, puis le client confirme par un `ACK`. Les données applicatives ne partent qu'après cet échange initial.

```mermaid
sequenceDiagram
    accTitle: Poignée de main TCP, échange de données et retransmission
    accDescr: Le client envoie SYN, le serveur répond SYN-ACK, puis le client confirme avec ACK. Le client transmet deux segments de données. Le second est perdu en chemin et renvoyé après expiration du délai. La connexion se ferme ensuite par un échange FIN et ACK dans les deux sens.
    participant C as Client
    participant S as Serveur
    C->>S: SYN (numéro initial client)
    S-->>C: SYN-ACK (numéro initial serveur + ACK)
    C->>S: ACK
    C->>S: Données, segment 1
    S-->>C: ACK du segment 1
    C-xS: Données, segment 2 (perdu)
    Note over C: Délai expiré sans ACK
    C->>S: Données, segment 2 (renvoyé)
    S-->>C: ACK du segment 2
    C->>S: FIN
    S-->>C: ACK
    S->>C: FIN
    C-->>S: ACK
```

La fermeture propre d'une connexion exige également un échange `FIN` et `ACK` dans chaque direction. Cette fiabilité a un prix direct en latence : l'établissement d'une connexion TCP coûte un aller-retour complet (1 **RTT**, pour *Round-Trip Time*) avant même que la requête HTTP ne parte. Entre Paris et Francfort, un RTT mesure environ 15 à 25 ms, ce qui reste discret. Entre Paris et New York, il atteint 80 à 95 ms, et il grimpe à plus de 180 ms vers Tokyo ou Sydney. Si l'on ajoute la négociation de chiffrement TLS par-dessus, plusieurs centaines de millisecondes s'écoulent avant le premier octet utile de la page.

<details class="course-details">
<summary>Aller plus loin : fenêtre glissante, contrôle de congestion et état TIME_WAIT</summary>

TCP ne se contente pas de renvoyer les paquets perdus : il régule aussi la vitesse d'envoi grâce à deux mécanismes complémentaires.

- **Le contrôle de flux (fenêtre glissante)** empêche un serveur rapide de saturer la mémoire tampon d'un client lent. Chaque accusé de réception indique la taille de fenêtre encore libre côté récepteur, ce qui borne le volume de données pouvant circuler "en vol" sans attendre chaque ACK un par un.
- **Le contrôle de congestion** protège le réseau lui-même. Une connexion TCP démarre prudemment (*slow start*) en envoyant une dizaine de segments (environ 14 Ko), puis double ce débit à chaque aller-retour tant qu'aucune perte ni hausse de latence ne signale un routeur saturé. Des algorithmes modernes comme **CUBIC** ou **BBR** pilotent cette montée en régime : c'est pourquoi un serveur tout juste sollicité met quelques allers-retours avant d'atteindre son débit maximal, et pourquoi réutiliser une connexion TCP existante (*keep-alive*) accélère sensiblement les requêtes suivantes.

Enfin, lorsqu'un côté ferme activement une connexion TCP, le système conserve le quadruplet en état **`TIME_WAIT`** pendant 60 secondes (sous Linux) afin qu'un paquet retardé d'une ancienne connexion ne soit jamais confondu avec une nouvelle connexion ouverte sur les mêmes ports. Sur un reverse proxy très chargé qui ouvre des milliers de courtes connexions vers un backend local, épuiser les ports éphémères bloqués en `TIME_WAIT` provoque des échecs de connexion : maintenir un pool de connexions persistantes vers le backend évite ce goulot.

</details>

## UDP, un transport sans garantie

À l'opposé de TCP, **UDP** (*User Datagram Protocol*) adopte le compromis de la légèreté sans garantie. Son en-tête tient sur seulement 8 octets (port source, port destination, longueur et somme de contrôle), contre 20 octets au minimum pour TCP. Il expédie des messages indépendants appelés **datagrammes** sans poignée de main, sans numéro d'ordre et sans accusé de réception. Si un routeur surchargé jette un datagramme, la couche transport ne le sait pas et ne le renvoie pas.

```mermaid
sequenceDiagram
    accTitle: Envoi de datagrammes UDP sans garantie
    accDescr: Le client envoie trois datagrammes directement sans ouverture de connexion. Le deuxième est perdu et n'est jamais retransmis, tandis que le troisième arrive immédiatement.
    participant C as Client
    participant S as Serveur
    C->>S: Datagramme 1
    C-xS: Datagramme 2 (perdu)
    C->>S: Datagramme 3
    Note over C,S: Aucune poignée de main, aucune confirmation, aucun renvoi
```

Cette sobriété rend UDP beaucoup plus réactif dès qu'une donnée en retard perd toute valeur. Lors d'un appel vidéo ou d'une conversation de voix sur IP (**VoIP**, avec le protocole **RTP**), attendre 200 ms la retransmission d'un fragment audio de 20 ms ferait geler toute la conversation : il vaut mieux tolérer un micro-blanc imperceptible et jouer immédiatement la suite. Le même raisonnement s'applique aux jeux en réseau, où la position d'un joueur à l'instant suivant rend caduque celle qui s'est perdue une fraction de seconde avant. Les requêtes **DNS** passent elles aussi par UDP dans la grande majorité des cas, parce qu'une question et sa réponse tiennent chacune dans un seul datagramme de quelques dizaines d'octets et qu'une poignée de main TCP doublerait au moins le temps de résolution.

## QUIC et HTTP/3

*Approfondissement*

HTTP/2 a permis de faire circuler plusieurs requêtes en parallèle dans une même connexion TCP (le multiplexage), ce qui évite d'ouvrir six connexions par domaine comme à l'époque de HTTP/1.1. Cette optimisation se heurte pourtant à une limite inscrite dans TCP lui-même : le **blocage en tête de file** (*head-of-line blocking*). Comme TCP ne voit qu'un flux unique d'octets ordonnés, la perte d'un seul paquet qui transportait une image secondaire force le système d'exploitation à retenir tous les segments arrivés ensuite, même ceux qui portent le CSS ou le JSON d'autres requêtes déjà reçus intacts.

**QUIC** (normalisé par la RFC 9000) résout ce verrou en construisant un transport fiable et chiffré directement au-dessus d'**UDP**. Il réimplémente le contrôle de congestion et la retransmission dans l'espace applicatif, tout en gérant des flux réellement indépendants au sein d'une même connexion : un paquet perdu ne ralentit que le flux concerné, jamais les autres. Il fusionne aussi son ouverture avec le chiffrement TLS 1.3, ce qui réduit le démarrage d'une nouvelle connexion à 1 RTT (et même 0 RTT lors d'une reconnexion récente), au lieu de 2 RTT pour TCP suivi de TLS 1.3.

```mermaid
sequenceDiagram
    accTitle: Comparaison du démarrage entre TCP suivi de TLS 1.3 et QUIC
    accDescr: Avec TCP et TLS 1.3, le client effectue d'abord un aller-retour TCP puis un aller-retour TLS avant d'envoyer sa requête HTTP. Avec QUIC sur UDP, la négociation du transport et du chiffrement TLS 1.3 tient en un seul aller-retour.
    participant C as Client
    participant T as Serveur (HTTP/2 sur TCP)
    participant Q as Serveur (HTTP/3 sur QUIC)
    Note over C,T: HTTP/2 : 2 RTT avant la requête
    C->>T: TCP SYN
    T-->>C: TCP SYN-ACK
    C->>T: TCP ACK + TLS ClientHello
    T-->>C: TLS ServerHello + Certificat
    C->>T: Requête HTTP/2
    Note over C,Q: HTTP/3 : 1 RTT avant la requête
    C->>Q: QUIC Initial + TLS ClientHello (UDP)
    Q-->>C: QUIC + TLS ServerHello + Certificat
    C->>Q: Requête HTTP/3
```

QUIC apporte un dernier avantage très sensible sur mobile : chaque connexion porte un **identifiant de connexion** indépendant de l'adresse IP. Quand un smartphone passe du Wi-Fi de la maison à la 4G en sortant dans la rue, son adresse IP change brutalement. Une connexion TCP est immédiatement coupée et doit repartir de zéro, alors qu'une connexion QUIC survit à cette bascule sans interrompre un téléchargement ou une lecture vidéo. **HTTP/3** s'appuie sur QUIC, tandis que HTTP/1.1 et HTTP/2 reposent sur TCP. Un serveur web moderne comme Caddy ou Nginx peut annoncer HTTP/3 dans l'en-tête HTTP `Alt-Svc` tout en gardant HTTP/2 disponible en secours si un pare-feu d'entreprise bloque le port UDP 443.

<details class="course-details">
<summary>Aller plus loin : pourquoi ne pas avoir simplement modifié TCP ?</summary>

Modifier TCP sur l'ensemble d'Internet se heurte à l'**ossification du réseau**. Des millions de box domestiques, de pare-feu d'entreprise et d'équipements intermédiaires (*middleboxes*) inspectent les en-têtes TCP et rejettent tout paquet qui contient des options inconnues ou un comportement inhabituel. De plus, TCP vit dans le noyau du système d'exploitation : déployer une évolution demande des années de mises à jour d'OS côté clients et serveurs.

En plaçant QUIC dans des datagrammes UDP dont presque tout l'en-tête est chiffré, les protocoles évoluent au rythme des navigateurs et des serveurs web, et les équipements intermédiaires ne peuvent plus figer les options internes du transport. Le compromis reste un coût processeur légèrement supérieur côté serveur, car les cartes réseau ont bénéficié pendant trente ans d'accélérations matérielles dédiées à TCP, même si l'écart se réduit rapidement avec les noyaux Linux récents.

</details>

## Qui utilise quoi

Les protocoles applicatifs ne choisissent pas leur transport par hasard : chacun hérite de ses garanties et de ses compromis. Le schéma suivant classe les protocoles rencontrés dans ce chapitre selon la couche transport sur laquelle ils reposent. Il montre les dépendances logiques ("qui s'appuie sur quoi"), pas un mélange sur le câble où chaque trame porte le message d'une seule application.

```mermaid
flowchart TB
    accTitle: Protocoles applicatifs rangés par protocole de transport
    accDescr: SSH, SMTP et HTTP en versions 1.1 et 2 reposent sur TCP. HTTP/3 passe par QUIC au-dessus d'UDP, tandis que la voix sur IP avec RTP et la majorité des requêtes DNS reposent directement sur UDP. TCP et UDP reposent tous les deux sur IP.
    ssh["SSH (port 22)"] --> tcp
    smtp["SMTP (port 25 / 587)"] --> tcp
    http["HTTP/1.1, HTTP/2 (ports 80, 443)"] --> tcp
    h3["HTTP/3 (port 443)"] --> quic["QUIC"] --> udp
    voip["VoIP, RTP"] --> udp
    dns["DNS (port 53)"] --> udp
    tcp["TCP<br/>fiable, ordonné"] --> ip["IP<br/>adressage et routage"]
    udp["UDP<br/>rapide, sans garantie"] --> ip
```

Ce classement reflète l'usage dominant plutôt qu'une frontière rigide. Le DNS bascule automatiquement vers TCP quand une réponse dépasse la taille d'un datagramme UDP (par exemple avec de longs enregistrements TXT ou des signatures DNSSEC) ou lors d'un transfert de zone entre serveurs. Un pare-feu qui héberge un serveur DNS doit donc ouvrir le port 53 en UDP **et** en TCP.

## Exercice

Choisis une application web que tu utilises ou que tu aimerais construire, et note son nom de domaine.

1. Lance `traceroute` suivi du nom de domaine (ou `tracert` sous Windows). Compte le nombre de routeurs traversés, observe la latence en millisecondes à chaque saut et repère à quel moment les noms changent de réseau, par exemple entre ton fournisseur d'accès et l'hébergeur.
2. Lance `nc -vz` suivi du nom de domaine et du port 443, puis du port 22. Observe quelle connexion TCP s'ouvre, laquelle est refusée immédiatement (`Connection refused`) et laquelle expire sans réponse (signe probable d'un filtrage par pare-feu).
3. Dessine la pile des quatre couches côté client et côté serveur pour le chargement de la page d'accueil de cette application, puis précise à chaque couche le protocole effectivement utilisé (en vérifiant dans l'onglet Réseau du navigateur si le site répond en `h2` ou `h3`).

**Éléments de réponse (sur l'exemple d'un blog hébergé en Europe)** : `traceroute` compte souvent entre 8 et 15 sauts (box locale, fournisseur d'accès, opérateur de transit, puis réseau de l'hébergeur), `nc -vz` réussit sur le port 443 tandis que le port 22 est refusé ou expire sans réponse, et la pile associe Wi-Fi ou Ethernet (accès), IPv4 ou IPv6 (internet), TCP ou QUIC sur UDP (transport) et HTTPS en `h2` ou `h3` (application).

## À retenir

1. Internet découpe chaque communication en quatre couches (application, transport, internet, accès) présentes dans le client et le serveur, et l'encapsulation ajoute à la descente un en-tête propre à chaque couche.
2. Les routeurs intermédiaires n'ouvrent les paquets que jusqu'à la couche internet pour lire l'adresse IP de destination, tandis que le port de la couche transport désigne le programme destinataire sur la machine d'arrivée.
3. TCP garantit l'intégralité et l'ordre des données au prix d'une poignée de main et de retransmissions, UDP privilégie la vitesse sans garantie, et QUIC construit sur UDP un transport fiable et chiffré dont les flux indépendants évitent le blocage en tête de file.
