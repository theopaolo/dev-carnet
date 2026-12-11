---
title: "Architecture logicielle"
order: 3
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
theme: concevoir
summary: "Les décisions qui pèsent sur tout un projet : répartition entre client et serveur, découpage du code, critères de choix et ADR pour les consigner."
---

# Architecture logicielle

Construire une application qui tourne sur sa machine ne suffit pas à la faire tenir dans la durée. Très tôt, quelques décisions pèsent sur tout le reste du projet : la répartition du travail entre le navigateur et le serveur, le découpage du code en modules ou en services, le choix des contrats d'échange et le niveau de complexité que l'équipe accepte d'exploiter au quotidien. Contrairement à un nom de variable ou à un style CSS, ces décisions se défont rarement en une après-midi. Ce cours te donne les repères techniques et la méthode pour comprendre une stack, comparer des stratégies de rendu et d'organisation, évaluer des critères mesurables et consigner tes choix par écrit.

Ce cours complète plusieurs autres parcours de Carnet sans les répéter. Si tu veux creuser les moteurs de stockage, les familles de bases et la synchronisation, poursuis avec [Bases de données](/bdd/). Pour la pratique du SQL, des jointures et des migrations, regarde [SQL et ORM](/sql-orm/). Enfin, pour explorer vingt-quatre architectures logicielles rangées par échelle avec leurs croquis, leurs règles et leurs compatibilités, tu peux ouvrir à tout moment la [carte des architectures](/architecture-logicielle/carte/).

## Projet exemple : La Nef

Pour ancrer les compromis dans un terrain concret, la plupart des chapitres s'appuient sur un même exemple : **La Nef**, une salle de concerts associative de 450 places. L'association exploite un système web composé de trois usages aux contraintes très différentes : un site public présentant le lieu et la programmation, une billetterie en ligne qui encaisse des pics de visites à l'ouverture des ventes, et un outil interne de production réservé aux six permanents. Les soirs de concert, une application mobile scanne les billets à l'entrée en interrogeant le même serveur.

```mermaid
flowchart LR
    accTitle: Vue de contexte du système de La Nef
    accDescr: Le public consulte le site et la billetterie, l'équipe de production gère les concerts dans l'outil interne, les agents de contrôle scannent les billets sur mobile, et le système La Nef dialogue avec un prestataire de paiement et un service d'envoi d'e-mails.
    public["Public<br/>programme et billetterie"]
    equipe["Équipe de production<br/>6 permanents"]
    controle["Agents à l'entrée<br/>scan mobile des billets"]
    nef["Système La Nef<br/>site, API et données"]
    paiement["Prestataire de paiement<br/>encaissement carte"]
    mail["Service d'e-mails<br/>billets et confirmations"]
    public --> nef
    equipe --> nef
    controle --> nef
    nef --> paiement
    nef --> mail
```

Chaque chapitre rappelle en quelques mots les éléments utiles de La Nef afin de pouvoir se lire indépendamment des autres. Lorsque la salle de concerts ne suffit pas à éclairer un cas précis, par exemple une rédaction de journal, une librairie indépendante ou une association gérant des salles sur un seul poste, le chapitre introduit un exemple dédié.

## Pour aller plus loin

Une fois les principes du cours maîtrisés, les ouvrages, articles fondateurs et spécifications ci-dessous permettent d'approfondir la conception d'architectures, le rendu web et la documentation des décisions.

### Ouvrages de référence

- ***Fundamentals of Software Architecture* (2020)**, de Mark Richards et Neal Ford (O'Reilly). L'ouvrage pose les deux lois qui traversent ce cours (tout est affaire de compromis, et le pourquoi compte plus que le comment), détaille les caractéristiques d'architecture mesurables et compare les grands styles du monolithe modulaire aux microservices.
- ***Software Architecture: The Hard Parts* (2021)**, de Neal Ford, Mark Richards, Pramod Sadalage et Zhamak Dehghani (O'Reilly). Le livre suit un cas de projet réaliste à travers des ADR successifs pour montrer comment arbitrer le couplage, la granularité des services et le partage des données.
- ***Documenting Software Architectures* (2e édition, 2010)**, de Paul Clements et al. (Addison-Wesley / Software Engineering Institute), pour formaliser des vues d'architecture et des scénarios de qualité.

### Décisions d'architecture et critères de qualité

- **Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (2011)** : le billet court qui a introduit le format ADR et expliqué pourquoi la documentation vit au plus près du code.
- **Martin Fowler, [Architecture Decision Record](https://martinfowler.com/bliki/ArchitectureDecisionRecord.html)** et le dépôt collectif des [modèles d'ADR en français](https://github.com/architecture-decision-record/architecture-decision-record/tree/main/locales/fr/mod%C3%A8les).
- **Software Engineering Institute (SEI)**, [Deriving Architectural Tactics: A Step Toward Methodical Architectural Design](https://www.sei.cmu.edu/documents/704/2003_005_001_14213.pdf), qui formalise les scénarios de qualité en six composantes.
- **ISO/IEC 25010:2023**, [modèle de qualité des produits logiciels](https://www.iso.org/standard/78176.html), et les fiches pratiques [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) (notamment la fiche sur le stockage des mots de passe).

### Rendu web et stacks applicatives

- **web.dev, [Rendering on the Web](https://web.dev/articles/rendering-on-the-web)** : la synthèse technique de référence sur le spectre complet entre CSR, SSR, SSG, hydratation et rendu hybride.
- **MDN Web Docs** : les fiches [Server-side rendering (SSR)](https://developer.mozilla.org/en-US/docs/Glossary/SSR) et [Single-page application (SPA)](https://developer.mozilla.org/en-US/docs/Glossary/SPA).
- **Documentations officielles des frameworks** : [Next.js (Static and Dynamic Rendering)](https://nextjs.org/learn/dashboard-app/static-and-dynamic-rendering), [Nuxt (Rendering Modes)](https://nuxt.com/docs/3.x/guide/concepts/rendering), [SvelteKit (Page options)](https://svelte.dev/docs/kit/page-options), [Angular (Server-side and hybrid rendering)](https://angular.dev/guide/ssr), [Laravel Livewire](https://livewire.laravel.com/docs/4.x/quickstart) et [Appropriate Uses For SQLite](https://www.sqlite.org/whentouse.html).
