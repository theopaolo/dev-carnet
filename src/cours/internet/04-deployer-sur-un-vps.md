---
title: "Déployer sur un VPS avec des sous-domaines"
order: 4
niveau: approfondissement
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
---

# Déployer sur un VPS avec des sous-domaines

**Question du chapitre : comment brancher plusieurs applications à leurs sous-domaines sur une seule machine ?**

Mettre une application en ligne revient à relier quatre pièces concrètes : un enregistrement dans le DNS, une adresse IP publique, un programme en écoute sur un port interne et un reverse proxy qui raccorde les trois sans exposer le reste de la machine. En partant d'un serveur loué vierge, on peut construire cette chaîne progressivement : d'abord un simple dossier statique, puis une application dynamique gérée par `systemd`, puis plusieurs sous-domaines sur la même machine, et enfin des services isolés dans des conteneurs Docker. À chaque palier, une seule responsabilité change, ce qui permet d'isoler facilement l'origine d'un problème en production.

## Le VPS, un serveur loué

Un **VPS** (*Virtual Private Server*) est une machine virtuelle louée au mois chez un hébergeur comme Hetzner, Netcup, OVH ou Scaleway (souvent entre 4 € et 15 € par mois pour une machine capable de faire tourner plusieurs projets). L'hébergeur exploite de puissants serveurs physiques qu'un logiciel nommé **hyperviseur** (comme KVM) découpe en machines virtuelles indépendantes, dotées chacune de leur part de processeur, de mémoire vive et de disque. Pour toi, c'est un serveur Linux nu auquel tu te connectes à distance en **SSH** (*Secure Shell*), un protocole chiffré sur TCP port 22 qui ouvre un terminal sur la machine.

Contrairement à une machine branchée derrière une box domestique, un VPS reçoit directement une **adresse IP publique fixe** (et généralement un préfixe IPv6). Aucune traduction d'adresses ni aucune redirection de port ne s'interposent entre Internet et le serveur. Ce confort a une contrepartie immédiate en sécurité : tout programme qui écoute sur toutes les interfaces réseau (`0.0.0.0`) devient joignable par le monde entier dans la seconde. Configurer un **pare-feu** Linux (`ufw` ou `nftables`) fait donc partie de la mise en service initiale, avec une politique stricte par défaut qui bloque tout trafic entrant excepté les ports **22** (SSH), **80** (HTTP et challenge Let's Encrypt) et **443** (HTTPS en TCP et UDP pour HTTP/3).

Dans notre cas `exemple.fr`, la développeuse loue un VPS à l'adresse publique `203.0.113.10` et déclare dans sa zone DNS un enregistrement `A` par sous-domaine pointant vers cette adresse.

<details class="course-details">
<summary>Aller plus loin : sécuriser l'accès SSH dès la première connexion</summary>

Dès qu'une adresse IP publique répond sur le port 22, des scripts automatisés testent des milliers de mots de passe par heure sur le compte `root`. Quatre réglages simples ferment la quasi-totalité de cette surface d'attaque dès l'installation du VPS :

1. **Authentification par clé SSH** : génère une paire de clés sur ton poste (`ssh-keygen -t ed25519`) et copie ta clé publique dans `~/.ssh/authorized_keys` sur le VPS.
2. **Compte administrateur dédié** : crée un utilisateur non privilégié appartenant au groupe `sudo`, puis interdis la connexion SSH directe en `root` (`PermitRootLogin no` dans `/etc/ssh/sshd_config`).
3. **Désactivation des mots de passe** : passe `PasswordAuthentication no` dans `/etc/ssh/sshd_config`, teste une nouvelle connexion SSH dans un second terminal avant de fermer le premier, puis recharge le démon `sshd`.
4. **Pare-feu et mises à jour de sécurité** : active `ufw` (`ufw allow 22/tcp`, `ufw allow 80/tcp`, `ufw allow 443`, `ufw enable`) et active les mises à jour automatiques de sécurité (`unattended-upgrades` sous Debian et Ubuntu).

</details>

## Un site statique servi par le serveur web

Un site statique est composé de fichiers déjà construits sur le disque (HTML, CSS, JavaScript compilé, images). Aucune base de données ni aucun moteur applicatif n'a besoin de tourner : le serveur web lit les fichiers et les sert directement en HTTPS.

```mermaid
flowchart LR
    accTitle: Déploiement d'un site statique sur un VPS
    accDescr: Le navigateur obtient l'adresse 203.0.113.10 par le DNS puis ouvre une connexion HTTPS vers le port 443 du VPS. Caddy termine TLS et sert directement les fichiers du dossier /var/www/site.
    nav["Navigateur"] -- "1. IP de exemple.fr ?" --> dns["DNS<br/>exemple.fr A 203.0.113.10"]
    subgraph vps["VPS 203.0.113.10"]
        caddy["Caddy<br/>serveur web, ports 80 et 443"] -- "file_server" --> dossier["Dossier<br/>/var/www/site"]
    end
    nav -- "2. HTTPS, port 443" --> caddy
```

La configuration de Caddy indique seulement le nom de domaine, le dossier racine, la compression et la directive qui sert les fichiers. Aucun reverse proxy n'intervient ici :

```text
exemple.fr {
    root * /var/www/site
    encode zstd gzip
    file_server
}
```

## Une application dynamique derrière un reverse proxy

Dès que le site exécute du code à la volée (une API Node.js, un backend Python FastAPI, une application Go ou Laravel), ce programme écoute sur un port interne de la machine et Caddy passe en mode reverse proxy devant lui.

```mermaid
flowchart LR
    accTitle: Déploiement d'une application dynamique derrière Caddy
    accDescr: Le navigateur résout exemple.fr vers 203.0.113.10 et envoie sa requête HTTPS sur le port 443. Caddy déchiffre TLS et relaie la requête en HTTP vers l'application qui écoute uniquement sur la boucle locale 127.0.0.1 port 3000.
    nav["Navigateur"] -- "1. IP de exemple.fr ?" --> dns["DNS<br/>exemple.fr A 203.0.113.10"]
    subgraph vps["VPS 203.0.113.10"]
        caddy["Caddy<br/>reverse proxy, port 443"] -- "reverse_proxy" --> app["Application<br/>127.0.0.1:3000"]
    end
    nav -- "2. HTTPS, port 443" --> caddy
```

Un réglage réseau mérite une vigilance particulière : l'application doit écouter sur **`127.0.0.1:3000`** (la boucle locale), jamais sur `0.0.0.0:3000`. En se liant à `127.0.0.1`, le noyau Linux garantit que seul un programme tournant sur le même VPS (donc Caddy) peut atteindre le port 3000, même si une erreur de configuration ouvrait un jour le pare-feu.

Pour éviter que l'application ne s'arrête dès que tu fermes ton terminal SSH ou ne reste morte après un redémarrage du serveur, on la déclare comme un service géré par **`systemd`**, le gestionnaire de processus de Linux. Il démarre l'application au lancement de la machine, la relance automatiquement en cas de crash et centralise ses sorties dans `journalctl`.

<details class="course-details">
<summary>Aller plus loin : un fichier de service systemd minimal</summary>

Sur Debian ou Ubuntu, déclarer une application Node.js dans `/etc/systemd/system/blog.service` tient en une quinzaine de lignes :

```ini
[Unit]
Description=Application blog exemple.fr
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/srv/blog
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=3000
ExecStart=/usr/bin/node /srv/blog/dist/server.js
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Après `sudo systemctl daemon-reload` et `sudo systemctl enable --now blog`, le service démarre immédiatement, repart tout seul après un plantage grâce à `Restart=on-failure`, et ses journaux se lisent en direct avec `journalctl -u blog -f`.

</details>

## Plusieurs sous-domaines sur la même machine

Pour publier à la fois `blog.exemple.fr` et `cloud.exemple.fr` sur notre VPS `203.0.113.10`, on ajoute simplement un enregistrement `A` par sous-domaine dans la zone DNS. Les deux noms mènent au même serveur, et Caddy trie chaque requête entrante selon le nom annoncé dans TLS (SNI) puis dans l'en-tête HTTP `Host`.

```mermaid
flowchart LR
    accTitle: Deux sous-domaines hébergés sur un seul VPS
    accDescr: Les enregistrements A de blog.exemple.fr et cloud.exemple.fr pointent tous les deux vers 203.0.113.10. Caddy écoute seul sur le port 443, gère un certificat par nom et relaie blog.exemple.fr vers 127.0.0.1:3000 et cloud.exemple.fr vers 127.0.0.1:4000.
    nav["Navigateur"] -- "1. IP ?" --> dns["DNS<br/>blog.exemple.fr A 203.0.113.10<br/>cloud.exemple.fr A 203.0.113.10"]
    subgraph vps["VPS 203.0.113.10"]
        caddy["Caddy<br/>reverse proxy, port 443"]
        blog["Application du blog<br/>127.0.0.1:3000"]
        cloud["Application des fichiers<br/>127.0.0.1:4000"]
        caddy -- "blog.exemple.fr" --> blog
        caddy -- "cloud.exemple.fr" --> cloud
    end
    nav -- "2. HTTPS, port 443" --> caddy
```

La configuration Caddy ajoute un bloc par sous-domaine. Dès le rechargement, Caddy réalise automatiquement un challenge Let's Encrypt HTTP-01 distinct pour chaque nom afin d'obtenir son certificat :

```text
blog.exemple.fr {
    reverse_proxy 127.0.0.1:3000
}

cloud.exemple.fr {
    reverse_proxy 127.0.0.1:4000
}
```

## Passer aux conteneurs avec Docker Compose

Un **conteneur** exécute un programme dans un environnement isolé (son propre système de fichiers, ses propres dépendances système et sa propre interface réseau), tout en partageant le noyau Linux du VPS hôte. Une **image** (comme `caddy:2` ou `postgres:16-alpine`) est le modèle figé en lecture seule, et un conteneur est une instance en cours d'exécution de cette image. Le cours [Docker](/docker/) détaille l'écriture des images et des fichiers Compose : regardons ici uniquement ce que les conteneurs modifient sur le plan réseau.

Docker reproduit à l'intérieur du VPS l'architecture d'un réseau domestique derrière une box. Par défaut, Docker Compose crée un **réseau virtuel de type bridge** muni d'une plage d'adresses privées (par exemple `172.18.0.0/16`) où chaque conteneur reçoit sa propre adresse IP. Le VPS hôte joue alors le rôle de la box : écrire `ports: - "443:443"` revient à poser une règle de redirection de port qui achemine le trafic du port 443 de l'hôte vers le port 443 du conteneur. Docker intègre en plus un **serveur DNS interne** (joignable sur `127.0.0.11` depuis chaque conteneur), donc les conteneurs d'un même réseau s'appellent directement par leur nom de service (`blog`, `cloud`, `db`) sans jamais coder d'adresse IP interne en dur.

```mermaid
flowchart TB
    accTitle: Architecture réseau de plusieurs conteneurs avec Docker Compose
    accDescr: Le navigateur envoie une requête HTTPS vers le port 443 du VPS, publié vers le conteneur caddy. Dans le réseau Docker interne, caddy relaie en HTTP vers le conteneur blog sur le port 2368 ou vers cloud sur le port 80, et cloud communique avec la base db sur le port 5432. Aucun port des applications ni de la base n'est publié sur l'hôte. Les volumes caddy_data, blog_data, cloud_data et db_data conservent les données durables sur le disque du VPS.
    nav["Navigateur"]
    subgraph vps["VPS 203.0.113.10"]
        subgraph reseau["Réseau Docker interne (bridge)"]
            proxy["Conteneur caddy<br/>publie 80 et 443"]
            blog["Conteneur blog<br/>port 2368, non publié"]
            cloud["Conteneur cloud<br/>port 80, non publié"]
            db[("Conteneur db<br/>port 5432, non publié")]
        end
        subgraph volumes["Volumes sur le disque du VPS"]
            vcaddy[("caddy_data")]
            vblog[("blog_data")]
            vcloud[("cloud_data")]
            vdb[("db_data")]
        end
    end
    nav -- "HTTPS (443:443)" --> proxy
    proxy -- "HTTP → blog:2368" --> blog
    proxy -- "HTTP → cloud:80" --> cloud
    cloud -- "TCP → db:5432" --> db
    proxy -.- vcaddy
    blog -.- vblog
    cloud -.- vcloud
    db -.- vdb
```

Dans le fichier `compose.yaml` suivant, seul le reverse proxy publie les ports 80 et 443 (y compris `443/udp` pour HTTP/3), la base PostgreSQL lit son mot de passe depuis un fichier `.env` non versionné (`POSTGRES_PASSWORD`) et chaque service porte `restart: unless-stopped` pour repartir après un redémarrage du VPS :

```yaml
services:
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config

  blog:
    image: ghost:5
    restart: unless-stopped
    volumes:
      - blog_data:/var/lib/ghost/content

  cloud:
    image: nextcloud:29
    restart: unless-stopped
    volumes:
      - cloud_data:/var/www/html

  db:
    image: postgres:16-alpine
    restart: unless-stopped
    env_file:
      - .env
    volumes:
      - db_data:/var/lib/postgresql/data

volumes:
  caddy_data:
  caddy_config:
  blog_data:
  cloud_data:
  db_data:
```

Dans le `Caddyfile`, les destinations ne sont plus `127.0.0.1`, mais les noms de services résolus par le DNS interne de Docker, accompagnés de leur port interne :

```text
blog.exemple.fr {
    reverse_proxy blog:2368
}

cloud.exemple.fr {
    reverse_proxy cloud:80
}
```

Un conteneur est conçu pour être jetable : lors d'une mise à jour d'image, Docker détruit l'ancien conteneur et en crée un neuf, effaçant tout ce qui avait été écrit dans sa couche interne. Tout état durable doit donc vivre dans un **volume** monté sur le disque du VPS. Le volume `caddy_data` mérite une mention particulière : il conserve les certificats TLS déjà obtenus. Sans ce volume, chaque redéploiement forcerait Caddy à redemander des certificats neufs et finirait par déclencher les quotas hebdomadaires de Let's Encrypt (5 certificats identiques par semaine pour un même jeu de noms, et 50 certificats par domaine enregistré), bloquant le renouvellement en production.

<details class="course-details">
<summary>Aller plus loin : isoler la base de données sur un second réseau Docker</summary>

Lorsque tous les services partagent le réseau Docker par défaut, le conteneur `blog` peut techniquement ouvrir une connexion TCP vers `db:5432` même s'il n'utilise pas cette base de données. Sur un serveur qui héberge plusieurs projets indépendants, il est préférable de déclarer des réseaux séparés dans `compose.yaml` : un réseau `public` (partagé entre `caddy`, `blog` et `cloud`) et un réseau `cloud_internal` marqué `internal: true` (partagé uniquement entre `cloud` et `db`). Ainsi, même si le blog était compromis, il n'aurait aucune visibilité réseau sur la base de données de l'espace de fichiers, et la base `db` n'aurait même pas d'accès sortant vers Internet.

</details>

## Le piège des ports publiés par Docker

*Avancé*

Sur un serveur Linux protégé par `ufw`, une règle de pare-feu comme `ufw default deny incoming` donne un faux sentiment de sécurité dès que Docker entre en jeu. Par défaut, lorsqu'on publie un port dans `compose.yaml`, Docker insère ses propres règles NAT et de transfert directement dans les chaînes système `iptables` ou `nftables`, **avant** les règles d'`ufw`. Un port publié par Docker est donc exposé sur Internet même si `ufw status` affirme qu'il est fermé.

Ce piège frappe souvent lors du premier déploiement d'un fichier Compose repris depuis l'environnement de développement local, où la base de données exposait son port pour ouvrir un client graphique :

```yaml
  db:
    image: postgres:16-alpine
    ports:
      - "${DB_PORT:-5432}:5432"
```

Lancé tel quel sur un VPS, ce bloc expose PostgreSQL au monde entier sur le port 5432. Des scanners automatisés parcourent l'ensemble de l'espace IPv4 plusieurs fois par jour à la recherche de bases de données, de Redis ou de panneaux d'administration ouverts.

```mermaid
flowchart TB
    accTitle: Effet des trois façons de déclarer les ports d'un conteneur de base de données
    accDescr: Avec ports 5432:5432, le trafic externe contourne ufw et atteint directement la base. Avec 127.0.0.1:5432:5432, seul le VPS local et un tunnel SSH atteignent la base. Sans section ports, seuls les conteneurs du même réseau Docker peuvent joindre db:5432.
    ext["Internet"]
    ssh["Administrateur via tunnel SSH"]
    app["Conteneur applicatif (réseau Docker)"]
    p1["5432:5432<br/>Exposé sur Internet (contourne ufw)"]
    p2["127.0.0.1:5432:5432<br/>Accessible uniquement depuis le VPS"]
    p3["Aucune section ports<br/>Accessible uniquement dans le réseau Docker"]
    ext -- "atteint la base" --> p1
    ssh -- "ssh -L 5432:127.0.0.1:5432" --> p2
    app -- "db:5432" --> p3
```

Deux corrections ferment proprement cette brèche. Dans la majorité des cas, la meilleure décision consiste à **supprimer complètement la section `ports`** du service `db` : les autres conteneurs du même réseau continuent de la joindre sur `db:5432`, tandis qu'aucune interface de l'hôte n'est exposée. Si tu as besoin d'interroger temporairement la base depuis un outil graphique sur ton ordinateur, publie le port uniquement sur la boucle locale du VPS avec `"127.0.0.1:5432:5432"`, puis ouvre un **tunnel SSH** chiffré depuis ton poste :

```sh
ssh -N -L 5432:127.0.0.1:5432 utilisateur@203.0.113.10
```

Ton client graphique se connecte alors à `localhost:5432` sur ton propre ordinateur, SSH transporte les paquets chiffrés sur le port 22 jusqu'au VPS, et la base reste totalement invisible depuis Internet.

<details class="course-details">
<summary>Aller plus loin : vérifier les ports réellement ouverts sur un VPS</summary>

Ne te fie jamais uniquement à `ufw status` pour vérifier ce qui écoute sur un serveur qui exécute Docker. Deux vérifications rapides donnent la réalité exacte :

1. **Depuis le VPS**, lance `sudo ss -tulpn` : la colonne `Local Address:Port` affiche toutes les sockets TCP et UDP ouvertes. Une ligne sur `0.0.0.0:5432` ou `*:5432` signale une exposition publique, alors que `127.0.0.1:5432` reste confinée à la machine.
2. **Depuis une machine extérieure** (ton ordinateur), lance `nmap -Pn 203.0.113.10` (ou `nc -vz 203.0.113.10 5432`) pour constater ce qu'un visiteur externe voit réellement à travers le pare-feu de l'hébergeur et les règles Docker.

</details>

## Choisir le niveau de déploiement adapté

Introduire Docker par automatisme sur un petit projet ajoute une couche d'adresses, de volumes et de règles pare-feu qu'il faudra maintenir et déboguer en cas d'incident. Chaque niveau de déploiement répond à un besoin précis, et le bon choix est souvent le plus simple qui couvre tes contraintes.

Pour un site vitrine, une documentation ou un blog généré à l'avance, servir des fichiers statiques directement depuis Caddy (ou un hébergement statique) reste imbattable : aucune base à sauvegarder, aucune mémoire applicative à surveiller et une surface d'attaque minimale. Pour une seule application web accompagnée d'une base SQLite ou d'un PostgreSQL installé sur le serveur, associer Caddy et un service `systemd` sur `127.0.0.1` se comprend et se dépanne très vite, car il n'existe qu'un seul niveau d'adresses et de journaux.

Docker Compose devient réellement rentable dès que le VPS héberge plusieurs applications aux dépendances incompatibles (par exemple une vieille application en PHP 7 à côté d'une application récente en PHP 8), ou quand tu veux décrire l'ensemble des services, réseaux et volumes dans un fichier versionné pour reconstruire un serveur identique en quelques minutes après une panne. Des plateformes auto-hébergées comme **Coolify** ou **Dokku** automatisent précisément ce déploiement par conteneurs avec une interface graphique et des mises à jour déclenchées par `git push`, mais elles reposent en dessous exactement sur les mêmes pièces : DNS, reverse proxy, certificats Let's Encrypt, réseaux Docker et volumes.

| Approche | Pièces à exploiter | Quand la choisir | Contrepartie principale |
| --- | --- | --- | --- |
| Site statique (Caddy) | DNS, Caddy, dossier de fichiers | Documentation, vitrine, blog précalculé | Aucun traitement dynamique côté serveur |
| Caddy + `systemd` | DNS, Caddy, service Linux sur `127.0.0.1` | Une ou deux applications simples aux dépendances compatibles | Dépendances partagées sur le système hôte |
| Docker Compose | DNS, conteneur proxy, réseau interne, volumes | Plusieurs applications isolées, reproductibilité du serveur | Double niveau réseau et vigilance sur les ports publiés |
| Plateforme auto-hébergée (Coolify, Dokku) | Même pile automatisée par une interface | Déploiements fréquents par `git push` sans scripts manuels | Une couche d'abstraction de plus à comprendre en cas de panne |

## Exercice

Choisis une application web que tu aimerais mettre en ligne, comportant au moins une application backend et une base de données.

1. Rédige les enregistrements DNS nécessaires pour l'exposer sur un sous-domaine de `exemple.fr`, en supposant un VPS joignable à l'adresse `203.0.113.10`.
2. Dessine deux architectures de déploiement pour cette application : d'abord avec Caddy et `systemd` sans conteneurs, puis avec Docker Compose. Sur chaque flèche des deux schémas, indique le protocole, l'adresse cible et le numéro de port.
3. Dresse la liste exacte des ports joignables depuis Internet dans chacune des deux versions, puis vérifie comment la base de données reste inaccessible de l'extérieur tout en restant joignable depuis ton poste par tunnel SSH.

**Éléments de réponse (format attendu)** : l'enregistrement DNS est `mon-app.exemple.fr A 203.0.113.10`, les seuls ports ouverts sur Internet restent `22/tcp`, `80/tcp` et `443` (TCP et UDP), la base répond sur `127.0.0.1:5432` (version `systemd`) ou uniquement sur `db:5432` dans le réseau Docker interne, et le tunnel SSH utilise `ssh -N -L 5432:127.0.0.1:5432 utilisateur@203.0.113.10`.

## À retenir

1. Un VPS dispose directement d'une adresse IP publique fixe sans box ni NAT, donc la configuration du pare-feu (seuls les ports 22, 80 et 443 ouverts) et la sécurisation de SSH par clé relèvent entièrement de ta responsabilité.
2. Faire écouter chaque application dynamique sur la boucle locale `127.0.0.1` ou sur un réseau Docker interne permet au reverse proxy, seul en écoute sur les ports 80 et 443, d'aiguiller plusieurs sous-domaines en HTTPS sur la même machine.
3. Dans Docker Compose, tout port publié sur l'hôte contourne `ufw` : seul le conteneur du reverse proxy devrait publier les ports 80 et 443, tandis que les bases de données restent sur le réseau interne (ou sur `127.0.0.1` avec un tunnel SSH) et conservent leur état dans des volumes.
