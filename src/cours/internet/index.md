---
title: "Internet et protocoles web"
order: 2.8
publishedAt: "2026-11-12"
updatedAt: "2026-12-10"
theme: construire
summary: "Le trajet d'une requête du navigateur au serveur : adresse IP, DNS, TLS, reverse proxy et pare-feu, jusqu'à la mise en ligne sur un VPS."
---

# Internet et protocoles web

Mettre une application en ligne demande de relier des mécanismes qui portent chacun un vocabulaire propre : une adresse IP, un port, un nom de domaine, un enregistrement DNS, un certificat TLS, un reverse proxy, un pare-feu ou un conteneur. Prises isolément, ces pièces ressemblent à une liste de sigles abstraits. Mises bout à bout, elles décrivent le trajet concret d'une requête, depuis le navigateur d'un visiteur jusqu'au programme qui fabrique la réponse. Ce cours suit ce trajet couche par couche, puis montre comment l'exploiter pour déployer plusieurs applications sur un serveur loué sans exposer ses services internes.

Ce cours traite le réseau, la résolution de noms, le chiffrement et la mise en ligne. Pour écrire les fichiers Docker et Docker Compose en détail, consulte le cours [Docker](/docker/). Pour situer le serveur web et le reverse proxy dans l'ensemble d'une architecture logicielle, le chapitre [Comprendre une stack technique](/architecture-logicielle/01-stack-technique/#le-trajet-dune-requete-a-travers-les-couches) complète cette vue. Un [lexique](/internet/05-lexique/) regroupe les définitions affichées au survol sur chaque page, et un [aide-mémoire](/internet/06-aide-memoire/) rassemble les ports, enregistrements, commandes de diagnostic et configurations prêtes à vérifier.

## Exemple suivi : exemple.fr

Pour rendre chaque étape tangible, les chapitres s'appuient sur une même situation. Une développeuse loue le nom de domaine `exemple.fr` afin de publier un blog à l'adresse `blog.exemple.fr` et un espace de fichiers partagés à l'adresse `cloud.exemple.fr`. Les deux applications tournent sur un même serveur virtuel loué (VPS), joignable à l'adresse IP publique `203.0.113.10`.

```mermaid
flowchart LR
    accTitle: Vue d'ensemble du déploiement de exemple.fr
    accDescr: Un navigateur demande au DNS l'adresse IP de blog.exemple.fr, obtient 203.0.113.10, puis envoie sa requête HTTPS au serveur. Sur le serveur, un reverse proxy sur le port 443 transmet la requête vers l'application du blog ou vers celle des fichiers partagés.
    nav["Navigateur"]
    dns["DNS<br/>blog.exemple.fr → 203.0.113.10"]
    subgraph vps["Serveur 203.0.113.10"]
        proxy["Reverse proxy<br/>port 443"]
        blog["Application du blog"]
        cloud["Application des fichiers"]
    end
    nav -- "1. adresse IP ?" --> dns
    nav -- "2. HTTPS" --> proxy
    proxy -- "blog.exemple.fr" --> blog
    proxy -- "cloud.exemple.fr" --> cloud
```

Le domaine `exemple.fr` et l'adresse `203.0.113.10` servent uniquement d'illustration. La plage `203.0.113.0/24` est réservée à la documentation par la RFC 5737 et n'appartient à aucune machine réelle. Quand une notion sort naturellement de ce cas, par exemple pour un appel vidéo en direct, un hébergement derrière une box ou un pic de charge sur une billetterie, le chapitre prend un exemple dédié.

## Pour aller plus loin

Une fois les mécanismes du cours acquis, les ouvrages, spécifications et outils ci-dessous permettent d'observer le trafic réel et d'approfondir les couches basses.

### Ouvrages de référence

- ***Computer Networking: A Top-Down Approach***, de James Kurose et Keith Ross (Pearson). Le livre part de la couche application et descend vers le support physique, dans le même ordre que ce cours. Son premier chapitre pose les couches, l'encapsulation, les délais et le rôle des routeurs.
- ***Réseaux***, d'Andrew Tanenbaum, Nick Feamster et David Wetherall (Pearson). L'ouvrage couvre les mêmes protocoles en descendant davantage dans le routage, le contrôle de congestion et les couches basses.
- ***High Performance Browser Networking***, d'Ilya Grigorik (O'Reilly, disponible librement sur [hpbn.co](https://hpbn.co/)). Une référence pratique sur le coût réel de TCP, de TLS et des versions successives de HTTP dans un navigateur.

### Spécifications (RFC)

- **[RFC 9293](https://www.rfc-editor.org/rfc/rfc9293)** : spécification actuelle de TCP, qui formalise la poignée de main, la fenêtre glissante et la retransmission.
- **[RFC 1034](https://www.rfc-editor.org/rfc/rfc1034)** et **[RFC 1035](https://www.rfc-editor.org/rfc/rfc1035)** : textes fondateurs du DNS, qui définissent les zones, la délégation et les types d'enregistrements.
- **[RFC 8446](https://www.rfc-editor.org/rfc/rfc8446)** : spécification de TLS 1.3, qui réduit l'ouverture chiffrée à un seul aller-retour.
- **[RFC 9110](https://www.rfc-editor.org/rfc/rfc9110)** : sémantique de HTTP (méthodes, en-têtes, codes de statut), commune à HTTP/1.1, HTTP/2 et HTTP/3.
- **[RFC 9000](https://www.rfc-editor.org/rfc/rfc9000)** : QUIC, le protocole de transport construit sur UDP qui porte HTTP/3.

### Documentation des outils

- **[Let's Encrypt, types de challenges](https://letsencrypt.org/fr/docs/challenge-types/)** : fonctionnement détaillé de HTTP-01 et DNS-01 pour obtenir un certificat automatique.
- **[Caddy, directive reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)** et **[Nginx, module proxy](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)** : transmission des en-têtes, délais d'attente et gestion des WebSockets.
- **[Docker, packet filtering and firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/)** : interaction entre les ports publiés par Docker et les règles de pare-feu Linux (`iptables` et `nftables`).

### Outils pour observer

- **`dig`** interroge directement les serveurs DNS, et **`dig +trace`** déroule toute la chaîne de délégation depuis la racine.
- **`traceroute`** ou **`mtr`** mesurent la latence et listent les routeurs traversés vers une adresse IP.
- **`curl -v`** affiche dans le terminal l'adresse IP jointe, le certificat TLS négocié et tous les en-têtes HTTP échangés.
- **[Wireshark](https://www.wireshark.org/)** capture les paquets sur ta carte réseau et laisse déplier les en-têtes couche par couche.
