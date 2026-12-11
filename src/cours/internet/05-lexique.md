---
title: "Lexique d'Internet et des protocoles web"
order: 5
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
annexe: true
---

# Lexique d'Internet et des protocoles web

Ce lexique regroupe les notions clés du cours. Sur les autres pages, survoler ou cliquer sur un terme mis en valeur affiche sa définition sans quitter ta lecture, et les liens te mènent vers la section dédiée pour creuser le sujet.

## Couches, adressage et transport

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Boucle locale, loopback | Interface réseau virtuelle (`127.0.0.1` en IPv4, `::1` en IPv6) qui permet à deux programmes d'une même machine de communiquer sans passer par la carte réseau physique. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#un-serveur-est-un-programme-qui-ecoute) |
| Encapsulation | Ajout par chaque couche réseau de son propre en-tête autour des données reçues de la couche supérieure avant la transmission sur le support physique. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#lencapsulation-des-enveloppes-dans-des-enveloppes) |
| Adresse MAC, adresses MAC | Identifiant matériel d'une carte réseau utilisé uniquement sur un réseau local pour acheminer une trame d'un équipement au suivant. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#lencapsulation-des-enveloppes-dans-des-enveloppes) |
| MTU, Maximum Transmission Unit | Taille maximale en octets de la charge utile d'une trame sur un lien réseau, typiquement 1 500 octets sur Ethernet. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#lencapsulation-des-enveloppes-dans-des-enveloppes) |
| Routeur | Équipement réseau qui lit uniquement l'adresse IP de destination d'un paquet pour l'envoyer vers le réseau suivant selon sa table de routage. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#le-voyage-a-travers-les-routeurs) |
| Système autonome, systèmes autonomes | Réseau indépendant (fournisseur d'accès, opérateur de transit, hébergeur) qui administre ses propres plages d'adresses IP et échange ses routes par BGP. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#le-voyage-a-travers-les-routeurs) |
| BGP | Protocole de routage (*Border Gateway Protocol*) qui permet aux systèmes autonomes d'annoncer les plages d'adresses IP joignables à travers leur réseau. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#le-voyage-a-travers-les-routeurs) |
| Adresse IP, IPv4, IPv6 | Identifiant numérique attribué à une interface réseau pour acheminer les paquets entre machines, codé sur 32 bits en IPv4 ou sur 128 bits en IPv6. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#adresses-ip-et-ports) |
| Port éphémère, ports éphémères | Numéro de port temporaire choisi par le système d'exploitation du client (souvent entre 49 152 et 65 535) pour distinguer plusieurs connexions simultanées vers un même serveur. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#adresses-ip-et-ports) |
| Quadruplet | Ensemble des quatre valeurs (IP source, port source, IP destination, port destination) qui identifie une connexion réseau de manière unique. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#adresses-ip-et-ports) |
| TCP | Protocole de transport fiable (*Transmission Control Protocol*) qui ouvre une connexion en trois temps, ordonne les segments et renvoie automatiquement les paquets perdus. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#tcp-un-transport-fiable) |
| Poignée de main en trois temps, three-way handshake | Échange initial de trois segments (`SYN`, `SYN-ACK`, `ACK`) qui ouvre une connexion TCP avant la transmission des données utiles. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#tcp-un-transport-fiable) |
| RTT, Round-Trip Time | Durée d'un aller-retour réseau complet entre un client et un serveur, mesurée en millisecondes. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#tcp-un-transport-fiable) |
| UDP | Protocole de transport léger (*User Datagram Protocol*) qui expédie des datagrammes indépendants sans poignée de main ni retransmission. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#udp-un-transport-sans-garantie) |
| Datagramme, datagrammes | Message autonome envoyé par UDP sans garantie d'arrivée ni d'ordre. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#udp-un-transport-sans-garantie) |
| QUIC | Protocole de transport fiable et chiffré construit au-dessus d'UDP, qui porte HTTP/3, gère des flux indépendants et réduit la latence d'ouverture. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#quic-et-http3) |
| Blocage en tête de file, head-of-line blocking | Ralentissement où la perte d'un seul paquet TCP retient tous les autres flux multiplexés dans la même connexion en attendant sa retransmission. | [Les couches d'Internet et le transport](/internet/01-couches-et-transport/#quic-et-http3) |

## DNS et noms de domaine

| Terme | Sens | Chapitre |
| --- | --- | --- |
| DNS | Annuaire hiérarchique et réparti (*Domain Name System*) qui associe des noms de domaine à des adresses IP et d'autres enregistrements. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#le-dns-un-annuaire-hierarchique-et-reparti) |
| FQDN | Nom de domaine complet et absolu (*Fully Qualified Domain Name*), terminé par le point racine, comme `blog.exemple.fr.`. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#le-dns-un-annuaire-hierarchique-et-reparti) |
| TLD | Extension de premier niveau d'un nom de domaine (*Top-Level Domain*), comme `.fr`, `.com` ou `.dev`. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#le-dns-un-annuaire-hierarchique-et-reparti) |
| Registre | Organisation qui administre une extension de premier niveau entière (comme l'AFNIC pour `.fr`) et tient la table des délégations `NS`. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#qui-fait-quoi-dans-la-configuration-dns) |
| Registrar | Bureau d'enregistrement agréé chez lequel on loue un nom de domaine et déclare les serveurs DNS qui font autorité pour ce nom. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#qui-fait-quoi-dans-la-configuration-dns) |
| Serveur DNS faisant autorité | Serveur qui héberge la zone officielle d'un nom de domaine et détient les réponses de référence pour ses enregistrements. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#qui-fait-quoi-dans-la-configuration-dns) |
| Zone DNS, zone | Fichier de configuration hébergé sur un serveur DNS faisant autorité qui regroupe tous les enregistrements officiels d'un nom de domaine. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#qui-fait-quoi-dans-la-configuration-dns) |
| Enregistrement A, enregistrement AAAA, A, AAAA | Ligne de zone DNS qui associe un nom de domaine à une adresse IPv4 (`A`) ou à une adresse IPv6 (`AAAA`). | [Du nom de domaine à l'adresse IP](/internet/02-dns/#les-enregistrements-dune-zone) |
| CNAME | Enregistrement DNS (*Canonical Name*) qui fait d'un nom un alias vers un autre nom de domaine, interdit à la racine de la zone. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#les-enregistrements-dune-zone) |
| Enregistrement MX, MX | Enregistrement DNS (*Mail Exchange*) qui désigne par ordre de priorité les serveurs chargés de recevoir le courrier électronique d'un domaine. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#les-enregistrements-dune-zone) |
| Enregistrement TXT, TXT | Enregistrement DNS contenant du texte libre, utilisé pour prouver le contrôle d'un domaine ou publier les règles antispam SPF, DKIM et DMARC. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#les-enregistrements-dune-zone) |
| Enregistrement NS, NS | Enregistrement DNS (*Name Server*) qui délègue un domaine aux serveurs DNS faisant autorité pour sa zone. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#les-enregistrements-dune-zone) |
| SOA, enregistrement SOA | Enregistrement DNS (*Start of Authority*) qui porte les métadonnées d'une zone, dont son numéro de série et la durée de mise en cache des réponses négatives (`NXDOMAIN`). | [Du nom de domaine à l'adresse IP](/internet/02-dns/#les-enregistrements-dune-zone) |
| Résolveur récursif | Serveur DNS (box, fournisseur d'accès ou résolveur public) qui interroge l'arbre DNS à la place du navigateur et met les réponses en cache. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#la-resolution-recursive-et-le-cache) |
| TTL | En IP, compteur de sauts maximal avant destruction du paquet. En DNS, durée en secondes pendant laquelle un résolveur peut garder une réponse en cache (*Time To Live*). | [Du nom de domaine à l'adresse IP](/internet/02-dns/#la-resolution-recursive-et-le-cache) |
| Anycast | Technique de routage où une même adresse IP est annoncée depuis plusieurs centres de données afin que chaque client joigne automatiquement l'instance la plus proche. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#la-resolution-recursive-et-le-cache) |
| NXDOMAIN | Réponse DNS négative (*Non-Existent Domain*) indiquant qu'un nom de domaine n'existe pas, mise en cache par les résolveurs selon les délais du `SOA`. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#la-resolution-recursive-et-le-cache) |
| Enregistrement générique, wildcard | Enregistrement DNS écrit `*.exemple.fr` qui répond pour tout sous-domaine dépourvu d'enregistrement explicite dans la zone. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#sous-domaines-et-enregistrement-generique) |
| DoH, DoT | Variantes chiffrées du DNS (*DNS over HTTPS* et *DNS over TLS*) qui protègent les requêtes entre l'appareil et son résolveur récursif contre l'écoute locale. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#confidentialite-et-integrite-du-dns) |
| DNSSEC | Extension du DNS qui ajoute des signatures cryptographiques aux enregistrements pour vérifier qu'une réponse n'a pas été falsifiée en transit. | [Du nom de domaine à l'adresse IP](/internet/02-dns/#confidentialite-et-integrite-du-dns) |

## HTTP, TLS et reverse proxy

| Terme | Sens | Chapitre |
| --- | --- | --- |
| HTTP, HTTPS | Protocole applicatif du web (*Hypertext Transfer Protocol*), dont la variante HTTPS transporte les échanges dans un canal chiffré et authentifié par TLS. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#anatomie-dun-echange-http) |
| TLS | Protocole cryptographique (*Transport Layer Security*) qui garantit la confidentialité, l'intégrité et l'authentification des connexions HTTPS. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#https-tls-et-les-certificats) |
| SNI | Extension TLS (*Server Name Indication*) par laquelle le navigateur annonce le nom de domaine demandé dès le début du chiffrement afin que le serveur choisisse le bon certificat. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#le-trajet-complet-dune-requete) |
| Certificat TLS | Document numérique contenant la clé publique d'un serveur et les noms de domaine couverts, signé par une autorité de certification pour authentifier le serveur. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#https-tls-et-les-certificats) |
| Autorité de certification | Organisation de confiance reconnue par les navigateurs qui vérifie le contrôle d'un domaine et signe les certificats TLS. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#https-tls-et-les-certificats) |
| ACME | Protocole automatisé utilisé notamment par Let's Encrypt pour vérifier le contrôle d'un domaine (HTTP-01 ou DNS-01) et renouveler les certificats TLS sans intervention manuelle. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#https-tls-et-les-certificats) |
| HSTS | En-tête HTTP (*Strict-Transport-Security*) qui impose au navigateur de ne contacter un domaine qu'en HTTPS pendant une durée donnée. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#https-tls-et-les-certificats) |
| Reverse proxy, proxy inverse | Serveur web placé en façade devant une ou plusieurs applications pour terminer TLS, aiguiller chaque sous-domaine vers son port interne et protéger les services derrière lui. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#le-reverse-proxy) |
| Terminaison TLS | Déchiffrement de la connexion HTTPS par le reverse proxy, qui relaie ensuite la requête en HTTP simple aux applications locales sur un réseau privé. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#le-reverse-proxy) |
| X-Forwarded-For | En-tête HTTP ajouté par un reverse proxy pour transmettre à l'application l'adresse IP réelle du visiteur à la place de `127.0.0.1`. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#le-reverse-proxy) |
| X-Forwarded-Proto | En-tête HTTP ajouté par un reverse proxy pour indiquer à l'application si la requête d'origine est arrivée en `https` ou en `http`. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#le-reverse-proxy) |
| NAT | Traduction d'adresses réseau (*Network Address Translation*) qui permet à une box ou à un hôte Docker de partager une seule adresse IP publique entre plusieurs machines privées. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#heberger-derriere-une-box) |
| Redirection de port, port forwarding | Règle d'une box ou d'un routeur NAT qui achemine les connexions entrantes d'un port public donné vers l'adresse privée et le port d'une machine du réseau local. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#heberger-derriere-une-box) |
| CGNAT | Traduction d'adresses opérée par un fournisseur d'accès (*Carrier-Grade NAT*) pour partager une adresse IPv4 publique entre plusieurs abonnés, bloquant la redirection de port IPv4. | [Serveur web et reverse proxy](/internet/03-serveur-web-et-reverse-proxy/#heberger-derriere-une-box) |

## VPS, conteneurs et déploiement

| Terme | Sens | Chapitre |
| --- | --- | --- |
| VPS | Machine virtuelle louée chez un hébergeur (*Virtual Private Server*) disposant de ses propres ressources, d'un système Linux complet et d'une adresse IP publique fixe. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#le-vps-un-serveur-loue) |
| SSH | Protocole de connexion distante chiffré (*Secure Shell*, port TCP 22) qui ouvre un terminal sur un serveur et permet de créer des tunnels chiffrés vers des ports internes. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#le-vps-un-serveur-loue) |
| Pare-feu | Logiciel réseau (comme `ufw` ou `nftables` sous Linux) qui filtre les connexions entrantes et sortantes selon les adresses IP, les protocoles et les ports autorisés. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#le-vps-un-serveur-loue) |
| systemd | Gestionnaire de services de Linux qui démarre les applications au lancement du serveur, les relance après un plantage et enregistre leurs journaux dans `journalctl`. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#une-application-dynamique-derriere-un-reverse-proxy) |
| Conteneur, conteneurs | Instance isolée d'une image logicielle qui possède son propre système de fichiers et son interface réseau tout en partageant le noyau Linux de la machine hôte. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#passer-aux-conteneurs-avec-docker-compose) |
| Volume, volumes | Espace de stockage persistant sur la machine hôte monté dans un conteneur afin de conserver les données et certificats lors des mises à jour d'image. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#passer-aux-conteneurs-avec-docker-compose) |
| Tunnel SSH | Redirection chiffrée d'un port local de ton poste vers un port interne du serveur distant (`ssh -L`), permettant d'accéder à une base de données sans jamais l'ouvrir sur Internet. | [Déployer sur un VPS avec des sous-domaines](/internet/04-deployer-sur-un-vps/#le-piege-des-ports-publies-par-docker) |
