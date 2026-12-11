---
title: "Aide-mémoire Internet et déploiement"
order: 6
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
annexe: true
---

# Aide-mémoire Internet et déploiement

**Question du chapitre : comment retrouver rapidement les ports, enregistrements DNS, commandes de diagnostic et configurations de déploiement ?**

Cette fiche de référence rassemble les repères concrets du cours pour diagnostiquer une requête, vérifier une zone DNS ou préparer une mise en ligne sur un VPS. Pour la définition précise d'un terme, consulte le [lexique](/internet/05-lexique/). La page imprimable du cours permet d'enregistrer l'ensemble de cet aide-mémoire en PDF pour le garder hors ligne.

## Ports réseau et protocoles usuels

Un serveur Linux exposé sur Internet limite par défaut les ports ouverts au strict nécessaire : SSH pour l'administration, HTTP pour la redirection et le challenge ACME, et HTTPS pour le trafic applicatif. Tout autre service reste lié à la boucle locale `127.0.0.1` ou au réseau interne Docker.

| Port | Transport | Protocole ou usage | Exposition recommandée sur un VPS |
| --- | --- | --- | --- |
| `22` | TCP | SSH (administration distante, tunnel chiffré) | Ouvert, authentification par clé uniquement |
| `25` | TCP | SMTP (relais de courrier entre serveurs) | Fermé sauf serveur mail dédié |
| `53` | UDP et TCP | DNS (requêtes et transferts de zone) | Fermé sauf serveur DNS faisant autorité |
| `80` | TCP | HTTP (redirection vers HTTPS, challenge HTTP-01) | Ouvert vers le reverse proxy |
| `443` | TCP et UDP | HTTPS (HTTP/1.1, HTTP/2 sur TCP et HTTP/3 sur QUIC/UDP) | Ouvert vers le reverse proxy |
| `853` | TCP | DoT (*DNS over TLS*) | Fermé sur un serveur applicatif |
| `3000`, `4000`, `8080` | TCP | Applications web internes (Node, Go, Python) | Jamais ouverts sur Internet (`127.0.0.1` ou réseau Docker) |
| `5432`, `3306`, `6379` | TCP | Bases de données et cache (PostgreSQL, MySQL, Redis) | Jamais ouverts sur Internet (réseau interne ou tunnel SSH) |

## Enregistrements DNS à retenir

Une zone DNS associe chaque nom à son rôle : adresses de machine (`A`/`AAAA`), alias (`CNAME`), courrier (`MX`), preuves et antispam (`TXT`), délégation (`NS`) et métadonnées (`SOA`). Avant de déplacer un site vers une nouvelle adresse IP, abaisse le TTL à 60 ou 300 secondes au moins une durée de l'ancien TTL à l'avance.

| Type | Cible attendue | Point de vigilance |
| --- | --- | --- |
| `A` | Adresse IPv4 (`203.0.113.10`) | Plusieurs lignes possibles sur un même nom |
| `AAAA` | Adresse IPv6 (`2001:db8::10`) | Vérifier que le serveur répond bien en IPv6 avant publication |
| `CNAME` | Autre nom de domaine (`blog.exemple.fr.`) | Interdit à la racine `exemple.fr` (conflit avec `NS`, `SOA` et `MX`) |
| `MX` | Priorité + nom d'hôte (`10 mail.exemple.fr.`) | Ne pointe jamais directement vers une adresse IP |
| `TXT` | Chaîne libre (`"v=spf1 mx -all"`) | Sert au challenge DNS-01 (`_acme-challenge`) et à SPF/DKIM/DMARC |
| `NS` | Serveurs DNS faisant autorité | Déclarés au registre par le registrar, toujours au moins deux |
| `SOA` | Métadonnées et délai de cache négatif | Contrôle la durée pendant laquelle un `NXDOMAIN` reste en cache |

## Codes HTTP et erreurs de reverse proxy

Lire le code de statut renvoyé par le serveur indique immédiatement quelle couche du trajet pose problème : navigateur ou requête (`4xx`), code applicatif (`500`) ou liaison entre le reverse proxy et le backend (`502` et `504`).

| Code | Signification | Première piste de diagnostic |
| --- | --- | --- |
| `200 OK` | Requête traitée avec succès | Réponse normale |
| `301` / `308` | Redirection permanente | Redirection `http://` vers `https://` ou changement d'URL canonique |
| `304 Not Modified` | Contenu inchangé | Le navigateur réutilise sa copie en cache |
| `400 Bad Request` | Requête mal formée | En-tête `Host` invalide, JSON cassé ou paramètres manquants |
| `401` / `403` | Non authentifié / accès refusé | Jeton absent ou expiré (`401`), droits insuffisants ou blocage proxy (`403`) |
| `404 Not Found` | Ressource introuvable | Route absente du framework ou mauvais dossier `root` statique |
| `500 Internal Server Error` | Erreur dans le code applicatif | Exception non gérée ou échec de connexion à la base dans les logs applicatifs |
| `502 Bad Gateway` | Backend injoignable ou réponse invalide | Processus applicatif arrêté, mauvais port cible ou conteneur non démarré |
| `504 Gateway Timeout` | Délai d'attente dépassé côté backend | Requête SQL bloquée, API externe figée ou traitement trop long en synchrone |

## Commandes de diagnostic depuis le terminal

Les commandes suivantes couvrent les vérifications courantes depuis ton poste ou directement sur le VPS. Elles ne modifient rien sur le système et permettent de remonter la chaîne couche par couche.

```sh
# 1. Vérifier la résolution DNS, les serveurs faisant autorité et la délégation
dig blog.exemple.fr A +short
dig exemple.fr NS +short
dig +trace blog.exemple.fr

# 2. Suivre les routeurs traversés et la latence (en ms)
traceroute blog.exemple.fr

# 3. Tester l'ouverture d'un port TCP sans envoyer de données HTTP
nc -vz 203.0.113.10 443
nc -vz 203.0.113.10 5432

# 4. Inspecter IP jointe, négociation TLS, certificat et en-têtes HTTP
curl -v https://blog.exemple.fr/articles

# 5. Sur le VPS : lister les sockets réellement en écoute et suivre les logs
sudo ss -tulpn
journalctl -u caddy -n 50 --no-pager

# 6. Ouvrir un tunnel SSH chiffré vers une base liée à 127.0.0.1 sur le VPS
ssh -N -L 5432:127.0.0.1:5432 utilisateur@203.0.113.10
```

## Modèles de configuration prêts à vérifier

Un déploiement Caddy multi-domaines sur le même VPS (sans conteneurs) associe chaque sous-domaine à son port sur la boucle locale `127.0.0.1` :

```text
exemple.fr {
    root * /var/www/site
    encode zstd gzip
    file_server
}

blog.exemple.fr {
    reverse_proxy 127.0.0.1:3000
}

cloud.exemple.fr {
    reverse_proxy 127.0.0.1:4000
}
```

Avec Docker Compose, seul le conteneur reverse proxy publie les ports 80 et 443, les autres services se joignent par leur nom sur le réseau interne (par exemple `reverse_proxy blog:2368` et `reverse_proxy cloud:80` dans le `Caddyfile`), la base lit `POSTGRES_PASSWORD` depuis `.env` et les certificats vivent dans un volume persistant :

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

## Liste de contrôle avant mise en ligne sur un VPS

Avant d'ouvrir un nouveau serveur au public, passe systématiquement en revue ces six points dans l'ordre :

1. **Accès SSH durci** : connexion par clé Ed25519 fonctionnelle, `PermitRootLogin no` et `PasswordAuthentication no` vérifiés sur une seconde session.
2. **Pare-feu actif** : politique entrante bloquée par défaut avec seuls `22/tcp`, `80/tcp` et `443` (TCP et UDP) autorisés.
3. **Zone DNS alignée** : enregistrements `A` (et `AAAA` si le serveur a une IPv6 configurée) vérifiés par `dig`, sans `CNAME` à la racine.
4. **Services internes confinés** : applications liées à `127.0.0.1` ou dépourvues de section `ports` dans Docker Compose, et `trust proxy` activé côté backend pour lire `X-Forwarded-For` et `X-Forwarded-Proto`.
5. **Persistance vérifiée** : volumes dédiés montés pour les données applicatives, la base de données et `caddy_data` (pour préserver les certificats Let's Encrypt).
6. **Contrôle externe final** : `sudo ss -tulpn` sur le VPS puis `nc -vz` et `curl -v` depuis une machine extérieure pour confirmer qu'aucune base ni aucun port interne ne répond sur Internet.

## À retenir

1. Un diagnostic réseau remonte toujours la pile dans l'ordre : résolution DNS (`dig`), connectivité TCP (`nc -vz`), chiffrement et en-têtes HTTP (`curl -v`), puis journaux du reverse proxy et de l'application (`journalctl`).
2. Sur un VPS, seuls les ports 22, 80 et 443 doivent répondre sur l'adresse IP publique, tandis que les applications internes et les bases de données restent confinées à `127.0.0.1`, à un réseau Docker interne ou à un tunnel SSH.
3. Un code `502 Bad Gateway` ou `504 Gateway Timeout` provient de la liaison entre le reverse proxy et le backend, alors qu'un `404` ou un `500` indique que l'application a bien reçu la requête.
