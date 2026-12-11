---
title: "Lexique de l'architecture logicielle"
order: 8
niveau: fondamental
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
annexe: true
---

# Lexique de l'architecture logicielle

Ce lexique regroupe les notions clés du cours. Sur les autres pages, survoler ou cliquer sur un terme mis en valeur affiche sa définition sans quitter ta lecture, et les liens te mènent vers la section dédiée pour creuser le sujet.

## Stack, couches et rendu web

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Stack technique | Ensemble des technologies qui structurent le développement, l'exécution et le déploiement d'une application. | [Comprendre une stack technique](/architecture-logicielle/01-stack-technique/#decrire-le-perimetre-dune-stack) |
| Proxy inverse, reverse proxy | Serveur placé devant le backend (comme Nginx ou Caddy) pour gérer le chiffrement TLS, les fichiers statiques, la compression et la répartition de charge. | [Comprendre une stack technique](/architecture-logicielle/01-stack-technique/#le-trajet-dune-requete-a-travers-les-couches) |
| Environnement d'exécution, runtime | Programme qui exécute le code applicatif sur le serveur, comme Node.js, PHP, Python ou la JVM. | [Comprendre une stack technique](/architecture-logicielle/01-stack-technique/#decrire-le-perimetre-dune-stack) |
| Full stack | Application qui couvre au moins l'interface, le backend et les données, ou développeur intervenant sur plusieurs de ces couches. | [Comprendre une stack technique](/architecture-logicielle/01-stack-technique/#decrire-le-perimetre-dune-stack) |
| Frontend | Partie du système exécutée dans le navigateur de l'utilisateur pour afficher l'interface, gérer les gestes locaux et appeler le backend. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#separer-les-responsabilites-entre-frontend-et-backend) |
| Backend | Code exécuté dans un environnement contrôlé par l'équipe pour vérifier les droits, appliquer les règles métier, gérer les secrets et interroger les données. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#separer-les-responsabilites-entre-frontend-et-backend) |
| CSR, rendu côté client | Stratégie de rendu où le navigateur reçoit un HTML minimal puis télécharge et exécute du JavaScript qui appelle une API et construit l'interface. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#le-rendu-cote-client-csr) |
| SSR, rendu côté serveur | Stratégie de rendu où le serveur calcule le HTML complet d'une page à la réception de chaque requête hors cache. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#le-rendu-cote-serveur-ssr) |
| TTFB, time to first byte | Temps écoulé entre l'envoi d'une requête par le navigateur et la réception du premier octet de réponse du serveur. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#le-rendu-cote-serveur-ssr) |
| SSG, génération statique | Stratégie de rendu qui précalcule tous les fichiers HTML pendant le build afin de les servir directement depuis un hébergement statique ou un CDN. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#la-generation-statique-ssg) |
| Hydratation | Étape où le navigateur rattache le code JavaScript interactif et les gestionnaires d'événements à un HTML déjà produit par SSR ou SSG. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#hydratation-spa-et-mpa) |
| SPA, single-page application | Mode de navigation où un routeur JavaScript met à jour l'URL et remplace la vue dans le navigateur sans recharger un document HTML complet. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#hydratation-spa-et-mpa) |
| MPA, multi-page application | Mode de navigation où chaque changement de page charge un nouveau document HTML complet depuis le serveur ou le CDN. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#hydratation-spa-et-mpa) |
| Architecture en îlots, islands architecture | Approche qui laisse l'essentiel d'une page en HTML statique sans JavaScript et n'hydrate que les composants interactifs isolés. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#hydratation-spa-et-mpa) |
| Rendu hybride | Combinaison de plusieurs modes de rendu (SSG, SSR, CSR) au sein d'une même application, configurés par route ou par fragment. | [Frontend, backend et rendu](/architecture-logicielle/02-rendu-web/#combiner-les-modes-avec-le-rendu-hybride) |

## Patterns, styles et organisation

| Terme | Sens | Chapitre |
| --- | --- | --- |
| CORS | Mécanisme de sécurité des navigateurs (*Cross-Origin Resource Sharing*) qui contrôle si un frontend hébergé sur une origine peut appeler une API sur une autre origine. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#client-serveur-et-separation-frontend-et-backend) |
| Monolithe | Application construite et déployée comme une seule unité exécutable, quelle que soit la qualité de son découpage interne. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#le-monolithe-modulaire) |
| Monolithe modulaire | Monolithe découpé en modules métier cloisonnés exposant chacun une interface publique et protégés par des règles de dépendance vérifiées. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#le-monolithe-modulaire) |
| Microservices | Style de déploiement où chaque capacité métier tourne dans un service autonome avec son propre cycle de livraison et ses propres données. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#le-monolithe-modulaire) |
| Architecture en couches | Organisation interne qui sépare le code en strates de responsabilités (présentation, cas d'usage, domaine, infrastructure) avec une direction de dépendance fixe. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#architecture-en-couches-et-pattern-mvc) |
| MVC | Pattern d'organisation (*Modèle, Vue, Contrôleur*) qui sépare les données et règles métier, l'affichage et le traitement des requêtes entrantes. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#architecture-en-couches-et-pattern-mvc) |
| Architecture hexagonale, ports et adaptateurs | Organisation qui isole le cœur métier derrière des interfaces (ports) sur lesquelles se branchent les détails techniques externes (adaptateurs). | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#architecture-en-couches-et-pattern-mvc) |
| REST | Style d'interface HTTP organisé autour de ressources identifiées par URL, de verbes standards, de codes de statut et de requêtes sans état. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#le-style-dinterface-rest) |
| Idempotence | Propriété d'une opération qui produit le même état final sur le serveur qu'elle soit exécutée une fois ou rejouée plusieurs fois. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#le-style-dinterface-rest) |
| ORM | Bibliothèque (*Object-Relational Mapping*) qui traduit entre les objets du langage applicatif et les tables relationnelles d'une base SQL. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#lacces-aux-donnees-et-les-orm) |
| Problème N+1 | Défaut de performance où le code charge une liste de N éléments en une requête puis exécute une requête supplémentaire par élément dans une boucle. | [Patterns, styles et abstractions](/architecture-logicielle/03-patterns-et-styles/#lacces-aux-donnees-et-les-orm) |

## Critères, décisions et documentation

| Terme | Sens | Chapitre |
| --- | --- | --- |
| Contrainte | Exigence non négociable (juridique, budgétaire ou technique) qui élimine immédiatement toute option qui ne la respecte pas. | [Critères d'un choix technique](/architecture-logicielle/04-criteres/#contraintes-eliminatoires-et-criteres-de-comparaison) |
| Critère | Qualité pondérée utilisée pour comparer les options techniques qui ont déjà passé le filtre des contraintes. | [Critères d'un choix technique](/architecture-logicielle/04-criteres/#contraintes-eliminatoires-et-criteres-de-comparaison) |
| Réversibilité | Effort nécessaire (migration des données, adaptation du code, formation, coupure) pour revenir sur une décision technique. | [Critères d'un choix technique](/architecture-logicielle/04-criteres/#cout-total-delai-et-reversibilite) |
| Observabilité | Capacité d'expliquer le comportement interne d'un système en production grâce à ses journaux structurés, ses métriques et ses traces. | [Critères d'un choix technique](/architecture-logicielle/04-criteres/#evolutivite-performance-et-observabilite) |
| Souveraineté | Maîtrise du lieu d'hébergement des données, de la juridiction applicable, de la capacité d'export et de la dépendance à un fournisseur. | [Critères d'un choix technique](/architecture-logicielle/04-criteres/#criteres-de-contexte-et-de-valeurs) |
| Test de sensibilité | Vérification qui modifie un poids à la fois dans une grille de décision pour voir si le résultat reste stable ou bascule sur un seul jugement. | [Critères d'un choix technique](/architecture-logicielle/04-criteres/#eliminer-puis-ponderer-sans-se-tromper) |
| Décision d'architecture | Choix technique aux effets étendus, durables ou coûteux à inverser, qui touche la structure, une qualité, une dépendance, une interface ou le déploiement. | [Faire des choix techniques](/architecture-logicielle/05-choix/#trier-une-decision-darchitecture-dun-detail-local) |
| Détail de conception | Choix localisé, facile à modifier sans migration ni changement de contrat partagé, qui se tranche directement dans le code. | [Faire des choix techniques](/architecture-logicielle/05-choix/#trier-une-decision-darchitecture-dun-detail-local) |
| Hypothèse | Information utile à une décision mais encore non vérifiée, qui doit être marquée comme telle et associée à un moyen de vérification. | [Faire des choix techniques](/architecture-logicielle/05-choix/#separer-contraintes-criteres-hypotheses-et-preuves) |
| Spike | Expérience technique courte et jetable destinée à mesurer un fait précis pour transformer une hypothèse risquée en preuve. | [Faire des choix techniques](/architecture-logicielle/05-choix/#separer-contraintes-criteres-hypotheses-et-preuves) |
| ADR | Document court (*Architecture Decision Record*), versionné avec le code, qui enregistre le contexte, les options écartées, les conséquences et le seuil de réexamen d'une décision. | [ADR](/architecture-logicielle/06-adr/#anatomie-dun-adr-complet) |
| Vue de contexte | Schéma de haut niveau qui représente le système comme une boîte noire entourée de ses utilisateurs et des systèmes externes, sans nommer de technologie. | [Auditer et justifier une architecture](/architecture-logicielle/07-atelier/#delimiter-le-systeme-avec-une-vue-de-contexte) |
| Scénario de qualité | Formulation testable d'une qualité d'architecture en six composantes (source, stimulus, environnement, partie du système, réponse attendue et mesure). | [Auditer et justifier une architecture](/architecture-logicielle/07-atelier/#formuler-un-scenario-de-qualite-mesurable) |
