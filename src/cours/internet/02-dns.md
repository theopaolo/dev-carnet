---
title: "Du nom de domaine à l'adresse IP"
order: 2
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
---

# Du nom de domaine à l'adresse IP

**Question du chapitre : comment un nom de domaine mène-t-il à la bonne machine sur Internet ?**

Les humains retiennent facilement un nom comme `blog.exemple.fr`, alors que les routeurs d'Internet ne savent acheminer des paquets que vers une adresse IP comme `203.0.113.10`. Aux tout débuts du réseau ARPANET dans les années 1970, un simple fichier texte nommé `HOSTS.TXT`, copié manuellement sur chaque machine, suffisait à tenir la liste de tous les ordinateurs connectés. Avec des centaines de millions de noms de domaine aujourd'hui, un fichier unique est impensable : le **DNS** (*Domain Name System*) remplace cette liste par un annuaire hiérarchique, réparti sur la planète et largement mis en cache.

## Le DNS, un annuaire hiérarchique et réparti

Le DNS organise tous les noms de domaine sous forme d'arbre inversé dont chaque branche est déléguée à des serveurs distincts. Aucune machine au monde ne connaît la totalité de l'annuaire, mais chaque nœud sait vers quel serveur descendre pour obtenir la suite de la réponse.

```mermaid
flowchart TB
    accTitle: Arbre hiérarchique des noms de domaine
    accDescr: La racine, notée par un point final, délègue les extensions comme .fr et .com. Sous .fr se trouve exemple.fr, qui porte à son tour les sous-domaines blog.exemple.fr et cloud.exemple.fr.
    racine["Racine (.)"] --> fr[".fr"]
    racine --> com[".com"]
    racine --> org[".org"]
    fr --> exemple["exemple.fr"]
    exemple --> blog["blog.exemple.fr"]
    exemple --> cloud["cloud.exemple.fr"]
```

Au sommet de l'arbre se trouve la **racine**, notée par un simple point (`.`) que les navigateurs masquent par confort, même si le nom complet et absolu (**FQDN**, pour *Fully Qualified Domain Name*) de notre blog est en réalité `blog.exemple.fr.`. Juste en dessous viennent les extensions de premier niveau (**TLD**, *Top-Level Domain*), nationales comme `.fr` ou `.de`, ou génériques comme `.com` et `.dev`. Chaque extension est administrée par un registre officiel : pour `.fr`, cette mission est assurée par l'AFNIC (Association française pour le nommage Internet en coopération). Sous l'extension prennent place les noms loués par des organisations ou des particuliers, comme `exemple.fr`, puis tous les sous-domaines qu'ils choisissent de créer.

## Qui fait quoi dans la configuration DNS

Mettre un nom de domaine en service fait intervenir trois acteurs distincts aux côtés de la développeuse qui publie `exemple.fr`, même lorsque l'interface d'un fournisseur donne l'illusion d'un guichet unique.

Le **registre** administre toute une extension (l'AFNIC pour `.fr`, Verisign pour `.com`). Il maintient la base de référence qui indique quels serveurs DNS répondent pour chaque domaine de son extension, mais il ne vend pas directement au public. Le **registrar** (ou bureau d'enregistrement), comme OVH, Gandi, Infomaniak ou Porkbun, joue le rôle d'intermédiaire agréé : la développeuse loue `exemple.fr` chez lui et lui indique quels serveurs DNS doivent répondre pour ce nom, information que le registrar transmet au registre. Enfin, le **serveur DNS faisant autorité** héberge la **zone** du domaine, c'est-à-dire le fichier qui liste tous les enregistrements officiels de `exemple.fr`.

```mermaid
flowchart LR
    accTitle: Rôles du registrar et du serveur DNS faisant autorité
    accDescr: La développeuse loue exemple.fr chez le registrar, qui déclare au registre la délégation NS vers le serveur DNS faisant autorité. Elle édite aussi la zone sur ce serveur, où l'enregistrement A associe blog.exemple.fr à l'adresse IP 203.0.113.10 du serveur VPS.
    dev["Développeuse"]
    registrar["Registrar<br/>OVH, Gandi, Infomaniak"]
    registre["Registre du TLD<br/>AFNIC pour .fr"]
    autorite["Serveur DNS faisant autorité<br/>Zone exemple.fr (A, MX, TXT)"]
    vps["Serveur VPS<br/>203.0.113.10"]
    dev -- "1. loue le domaine" --> registrar
    registrar -- "2. déclare les NS" --> registre
    registre -- "délégation NS" --> autorite
    dev -- "3. édite la zone" --> autorite
    autorite -- "A : blog.exemple.fr" --> vps
```

Le registrar et le serveur DNS faisant autorité remplissent deux responsabilités séparables. Par commodité, OVH ou Infomaniak fournissent des serveurs DNS par défaut dans le même panneau d'administration que la location du nom. Il reste pourtant tout à fait courant de louer `exemple.fr` chez un registrar et de déléguer sa zone DNS à un autre opérateur, par exemple Cloudflare ou Hetzner DNS, en remplaçant simplement les enregistrements `NS` déclarés chez le registrar.

Un serveur DNS faisant autorité est par nature public : n'importe quelle machine sur Internet peut l'interroger directement pour lire la zone de `exemple.fr`, et il ne faut donc jamais placer un secret dans un enregistrement DNS.

<details class="course-details">
<summary>Aller plus loin : changer de registrar ou de serveur DNS sans couper le site</summary>

Changer de prestataire DNS sans provoquer de coupure suit un ordre précis qui évite toute fenêtre sans réponse :

1. Recopier à l'identique toute la zone existante (enregistrements `A`, `AAAA`, `MX`, `TXT`, `CNAME`) sur les nouveaux serveurs DNS faisant autorité, puis vérifier leurs réponses en les interrogeant directement avec `dig @ns1.nouveau-fournisseur.net blog.exemple.fr`.
2. Modifier les serveurs `NS` chez le registrar pour pointer vers les nouveaux serveurs. Pendant 24 à 48 heures (la durée du TTL des enregistrements `NS` côté registre), certains résolveurs interrogeront encore les anciens serveurs et d'autres déjà les nouveaux : comme les deux zones sont identiques, la bascule reste invisible pour les visiteurs.
3. Attendre l'expiration complète de l'ancien TTL avant de résilier l'ancien service DNS.

</details>

## Les enregistrements d'une zone

Une zone DNS rassemble des lignes appelées **enregistrements de ressource** (*resource records*). Chaque ligne précise un nom, une durée de mise en cache (TTL), la classe `IN` (pour *Internet*), un type et une valeur. Plutôt que de retenir une liste brute, il est plus simple de regrouper les types selon le besoin auquel ils répondent.

Pour traduire un nom en adresse de machine, on utilise **`A`** vers une adresse IPv4 (`203.0.113.10`) et **`AAAA`** vers une adresse IPv6 (`2001:db8::10`). Un même nom peut porter simultanément un `A` et un `AAAA` (configuration double pile), et même plusieurs enregistrements `A` pour répartir grossièrement le trafic sur plusieurs serveurs.

Pour créer un alias sans recopier d'adresse IP, on utilise **`CNAME`** (*Canonical Name*), qui fait pointer un nom vers un autre nom : si `www.exemple.fr` est un `CNAME` vers `blog.exemple.fr`, modifier l'adresse IP de `blog.exemple.fr` met automatiquement à jour `www.exemple.fr`. Le prix de cette souplesse est une résolution en deux étapes et une règle stricte de la RFC 1034 : un nom portant un `CNAME` ne peut coexister avec aucun autre enregistrement, ce qui interdit un `CNAME` à la racine `exemple.fr` où vivent déjà les enregistrements `NS` et `SOA`.

Pour le courrier électronique et l'authentification du domaine, **`MX`** (*Mail Exchange*) indique quels serveurs reçoivent les e-mails envoyés à `@exemple.fr`, avec un nombre de priorité (le plus petit chiffre est essayé en premier) et toujours un nom d'hôte, jamais une adresse IP directe. **`TXT`** stocke une chaîne de texte libre, utilisée aujourd'hui pour prouver la propriété d'un domaine (Let's Encrypt, Google Search Console) et publier les politiques antispam du courrier (**SPF**, **DKIM**, **DMARC**).

Enfin, deux types structurent la zone elle-même : **`NS`** (*Name Server*) désigne les serveurs faisant autorité pour la zone (on en déclare toujours au moins deux, redondants), et **`SOA`** (*Start of Authority*) décrit les métadonnées de la zone, notamment son numéro de série et la durée de cache des réponses négatives.

| Type | Rôle dans la zone | Exemple pour `exemple.fr` |
| --- | --- | --- |
| `A` | Associe un nom à une adresse IPv4 | `blog.exemple.fr. 3600 IN A 203.0.113.10` |
| `AAAA` | Associe un nom à une adresse IPv6 | `blog.exemple.fr. 3600 IN AAAA 2001:db8::10` |
| `CNAME` | Définit un alias pointant vers un autre nom | `www.exemple.fr. 3600 IN CNAME blog.exemple.fr.` |
| `MX` | Désigne le serveur de courrier entrant et sa priorité | `exemple.fr. 3600 IN MX 10 mail.exemple.fr.` |
| `TXT` | Associe un texte libre (preuve de contrôle, SPF, DKIM) | `exemple.fr. 3600 IN TXT "v=spf1 mx -all"` |
| `NS` | Indique les serveurs DNS faisant autorité | `exemple.fr. 86400 IN NS ns1.hebergeur.net.` |
| `SOA` | Porte les métadonnées de la zone (numéro de série, délais) | `exemple.fr. 3600 IN SOA ns1.hebergeur.net. hostmaster.exemple.fr. ...` |

<details class="course-details">
<summary>Aller plus loin : pourquoi un CNAME est-il interdit à la racine exemple.fr ?</summary>

Les plateformes d'hébergement statique ou cloud (Netlify, Vercel, Cloudflare Pages, Fly.io) fournissent souvent un nom de cible comme `mon-site.hebergeur.app` plutôt qu'une adresse IP fixe. Sur un sous-domaine comme `www.exemple.fr`, un simple `CNAME` fonctionne parfaitement. À l'apex du domaine (`exemple.fr` nu), un `CNAME` entrerait en conflit avec les enregistrements `NS`, `SOA` et `MX` obligatoires à cette racine : les résolveurs pourraient alors ne plus trouver les serveurs de courrier du domaine.

Pour contourner cette contrainte, de nombreux fournisseurs DNS proposent un enregistrement synthétique nommé **`ALIAS`**, **`ANAME`** ou **`CNAME flattening`** (aplatissement de CNAME). Le serveur DNS faisant autorité résout lui-même la cible en arrière-plan et renvoie au client un véritable enregistrement `A` ou `AAAA`, respectant ainsi le protocole DNS tout en suivant les changements d'IP de l'hébergeur.

</details>

## La résolution récursive et le cache

La **résolution** est le parcours qui transforme un nom en adresse IP. Le navigateur ne parcourt pas l'arbre DNS lui-même : il interroge d'abord le cache local du système d'exploitation (et le fichier `/etc/hosts`), puis délègue le travail à un **résolveur récursif** (celui de la box, du fournisseur d'accès, ou un résolveur public comme `9.9.9.9`, `1.1.1.1` ou `8.8.8.8`).

Si la réponse manque dans son cache, le résolveur effectue des requêtes **itératives** en descendant l'arbre depuis le sommet. Il interroge un serveur racine, qui ne connaît pas l'IP de `blog.exemple.fr` mais répond "demande aux serveurs de `.fr`". Il interroge ensuite un serveur de `.fr`, qui lui renvoie les enregistrements `NS` déclarés par le registrar. Il finit par joindre le serveur DNS faisant autorité pour `exemple.fr`, qui renvoie l'enregistrement `A` accompagné de son **TTL** (*Time To Live*).

```mermaid
sequenceDiagram
    accTitle: Résolution DNS complète de blog.exemple.fr
    accDescr: Le navigateur demande l'adresse IP de blog.exemple.fr au résolveur récursif. Absent du cache, le résolveur interroge la racine, puis les serveurs du TLD .fr, puis le serveur faisant autorité pour exemple.fr qui renvoie 203.0.113.10 avec un TTL de 3600 secondes. Le résolveur met la réponse en cache et répond au navigateur.
    participant N as Navigateur
    participant R as Résolveur récursif
    participant Ra as Serveur racine (.)
    participant F as Serveurs de .fr
    participant A as DNS faisant autorité (exemple.fr)
    N->>R: Quelle est l'IP de blog.exemple.fr ?
    Note over R: Absent du cache
    R->>Ra: blog.exemple.fr ?
    Ra-->>R: Va voir les NS de .fr
    R->>F: blog.exemple.fr ?
    F-->>R: Va voir les NS de exemple.fr
    R->>A: blog.exemple.fr ?
    A-->>R: A 203.0.113.10 (TTL 3600 s)
    Note over R: Enregistre la réponse pour 3 600 s
    R-->>N: 203.0.113.10
```

Grâce au cache, la grande majorité des requêtes s'arrêtent au résolveur récursif en 1 à 15 ms, sans remonter jusqu'à la racine. Ce TTL explique aussi un malentendu fréquent : lorsqu'on dit qu'une modification DNS "se propage", personne ne pousse réellement la nouvelle adresse sur Internet. En réalité, chaque résolveur qui détenait l'ancienne réponse continue de la servir jusqu'à ce que son compteur TTL tombe à zéro, puis interroge à nouveau le serveur faisant autorité.

Cette mécanique impose une discipline simple lors d'une migration de serveur. Si `blog.exemple.fr` porte un TTL de 86 400 secondes (24 heures) et que tu changes son adresse IP sans préparation, une partie des visiteurs atteindra l'ancien serveur pendant toute une journée. Pour migrer proprement, on abaisse le TTL à 60 ou 300 secondes au moins 24 heures avant l'opération, on bascule l'enregistrement `A` le jour venu (l'ancienne IP disparaît alors des caches en quelques minutes), puis on remonte le TTL à 3 600 secondes une fois la migration vérifiée.

<details class="course-details">
<summary>Aller plus loin : les 13 serveurs racines, l'anycast et le cache négatif NXDOMAIN</summary>

La zone racine ne liste que **13 noms de serveurs racines**, de `a.root-servers.net` à `m.root-servers.net`, une limite héritée de la taille maximale d'un paquet DNS UDP historique (512 octets). Ce chiffre ne signifie pas que toute la planète dépend de 13 machines fragiles : chacune de ces 13 adresses IP est annoncée depuis des dizaines de centres de données sur tous les continents grâce au routage **anycast** (annoncé en BGP). Au total, plus de 1 800 instances physiques répondent derrière ces 13 noms, et chaque résolveur atteint automatiquement la copie la plus proche en quelques millisecondes.

Par ailleurs, un résolveur ne met pas seulement en cache les réponses trouvées : il mémorise aussi les absences (**`NXDOMAIN`**, *Non-Existent Domain*). Si tu testes `api.exemple.fr` dans ton navigateur deux minutes avant d'avoir créé son enregistrement `A`, ton résolveur peut garder en mémoire le fait que ce nom n'existe pas pendant la durée indiquée dans le dernier champ du `SOA` de la zone (souvent 5 à 60 minutes). Vider le cache local ou interroger un autre résolveur permet de confirmer que la zone est bien publiée.

</details>

## Sous-domaines et enregistrement générique

Créer un sous-domaine ne coûte rien et ne passe pas par le registrar. Une fois `exemple.fr` loué, la développeuse qui gère le domaine ajoute autant de noms qu'elle le souhaite dans sa zone : `blog.exemple.fr`, `cloud.exemple.fr`, `api.exemple.fr` ou `statut.exemple.fr`. Chacun n'est qu'une ligne supplémentaire dans la zone du serveur DNS faisant autorité.

Plusieurs sous-domaines peuvent pointer vers des machines distinctes ou vers la même adresse IP. Si `blog.exemple.fr` et `cloud.exemple.fr` pointent tous les deux vers `203.0.113.10`, le DNS s'arrête là : il ne connaît ni les numéros de ports, ni les chemins d'URL comme `/articles`, ni le protocole HTTP. Une fois le paquet arrivé sur la machine `203.0.113.10`, un programme en écoute sur le port 443, le reverse proxy, lira le nom demandé pour aiguiller chaque requête vers la bonne application.

Un **enregistrement générique** (*wildcard*), écrit `*.exemple.fr`, répond pour tout sous-domaine qui ne possède pas déjà d'enregistrement explicite dans la zone. Il est pratique pour une plateforme qui attribue dynamiquement un sous-domaine par client (comme `client1.exemple.fr`, `client2.exemple.fr`), mais il ne réalise aucune redirection web : il renvoie simplement l'adresse IP configurée, et laisse le reverse proxy décider s'il accepte ou rejette le nom reçu.

## Confidentialité et intégrité du DNS

*Approfondissement*

Le DNS conçu en 1983 circule en clair sur le port UDP 53 et ne vérifie pas l'identité cryptographique de la réponse reçue. Deux risques concrets en découlent. D'une part, sur un Wi-Fi public ou le réseau d'un fournisseur d'accès, tout intermédiaire placé sur le chemin lit chaque nom de domaine demandé, même si la connexion web qui suit passe en HTTPS. D'autre part, un attaquant capable d'injecter de faux paquets DNS sur le réseau local peut renvoyer sa propre adresse IP à la place de celle d'une banque ou d'un outil interne (*DNS spoofing* ou empoisonnement de cache).

Deux familles de protocoles répondent séparément à ces deux problèmes. **DoT** (*DNS over TLS*, port TCP 853) et **DoH** (*DNS over HTTPS*, port TCP 443) chiffrent le tronçon entre ton appareil (ou ton navigateur) et ton résolveur récursif, empêchant le réseau local d'observer ou de modifier les requêtes. **DNSSEC** (*DNS Security Extensions*) traite un autre problème : il ajoute des signatures cryptographiques aux enregistrements de la zone, vérifiées par chaîne de confiance depuis la racine jusqu'au domaine final, afin de prouver qu'aucune réponse n'a été altérée entre le serveur faisant autorité et le résolveur.

<details class="course-details">
<summary>Aller plus loin : ce que DoH protège vraiment et ce qu'il laisse visible</summary>

Activer DoH dans un navigateur masque les requêtes DNS au réseau Wi-Fi local, mais ne rend pas la navigation anonyme pour autant. Deux fuites subsistent :

1. **L'opérateur du résolveur DoH** voit toujours l'ensemble des noms demandés. Choisir un résolveur DoH déplace donc la confiance du fournisseur d'accès vers l'opérateur de ce résolveur.
2. **Le champ SNI en clair de TLS 1.3** : une milliseconde après la résolution DNS, lorsque le navigateur ouvre la connexion HTTPS vers l'adresse IP obtenue, il annonce le nom de domaine demandé dans l'extension TLS SNI pour que le serveur choisisse le bon certificat. Sans l'extension **ECH** (*Encrypted Client Hello*), encore en cours d'adoption, le réseau local continue donc de voir le nom du site visité au moment de la poignée de main TLS.

</details>

## Exercice

Choisis le nom de domaine d'une application web que tu utilises ou que tu aimerais construire.

1. Lance `dig` suivi du nom de domaine, puis `dig` suivi du **domaine principal** (sans `www.`) et du type `MX`, puis du type `TXT`. Relève l'adresse IP, le TTL restant dans le cache, les serveurs de courrier et les enregistrements `SPF` ou de vérification présents.
2. Lance `dig NS` suivi du domaine principal pour repérer ses serveurs DNS faisant autorité, puis interroge `whois` sur ce même domaine pour identifier le registrar. Vérifie si le registrar et l'hébergeur DNS sont la même entreprise ou deux acteurs séparés.
3. Lance `dig +trace` suivi du nom de domaine et repère dans la sortie les trois étapes de la délégation : serveurs racines, serveurs de l'extension (TLD) et serveur faisant autorité.

**Éléments de réponse (format attendu)** : sur un domaine principal actif, `dig` renvoie un ou plusieurs enregistrements `A` (et souvent `AAAA`) assortis d'un TTL décroissant en secondes, `dig MX` liste au moins un serveur précédé d'un chiffre de priorité (`10 ...`), et `dig +trace` affiche d'abord les serveurs `.` (`root-servers.net`), puis les `NS` du TLD, puis les `NS` propres au domaine avant la réponse finale.

## À retenir

1. Le registrar loue le nom de domaine et déclare ses serveurs `NS` au registre de l'extension, tandis que le serveur DNS faisant autorité héberge la zone qui contient les enregistrements (`A`, `AAAA`, `CNAME`, `MX`, `TXT`).
2. Un résolveur récursif trouve une adresse IP en suivant les délégations `NS` depuis les serveurs racines, puis conserve chaque réponse en cache pendant la durée de son TTL, ce qui explique le délai apparent après une modification DNS.
3. Le DNS relie uniquement un nom à des enregistrements sans connaître ni les ports ni les chemins HTTP, donc plusieurs sous-domaines pointant vers une même adresse IP doivent être distingués ensuite par un reverse proxy sur la machine serveur.
