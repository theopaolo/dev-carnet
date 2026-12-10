---
title: "Mémoire et état"
order: 6
niveau: approfondissement
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Mémoire et état

**Question du chapitre : comment faire survivre le travail d'un agent d'une session à l'autre sans rejouer toute une conversation ni ouvrir une faille par empoisonnement de mémoire ?**

Toute session d'agent finit par s'arrêter : le contexte est compacté, le terminal est fermé ou un collègue reprend la tâche le lendemain. Sans mécanisme de persistance, l'agent repart de zéro à chaque démarrage, relit les mêmes fichiers et retente parfois exactement la piste qui avait échoué la veille.

## État, contexte et mémoire

Trois notions proches recouvrent des rôles distincts. L'**état** décrit l'avancement concret de la tâche en cours : messages, actions exécutées, résultats, plan et budget restant. Le **contexte** désigne uniquement ce que le modèle reçoit lors d'un appel précis. La **mémoire** conserve des informations hors de la fenêtre pour qu'elles servent lors d'une session ultérieure.

Une note écrite sur disque ne fait donc pas partie du contexte : elle n'y entre que lorsque le harness la relit et l'injecte dans `messages[]`.

| Dimension | Mémoire dans le contexte | Mémoire hors contexte |
| --- | --- | --- |
| Stockage | La fenêtre du modèle | Fichiers, base de données, index vectoriel |
| Durée de vie | L'appel ou la session en cours | Plusieurs sessions |
| Exemples | Historique récent, résultats d'outils | `progress.md`, décisions du projet, préférences validées |

## Le dépôt et le fichier de progression

Dans un projet logiciel, l'essentiel de la mémoire utile existe déjà dans le dépôt : le code, les tests, les commits, les tickets et la documentation. Quatre commandes Git (`git status`, `git diff`, `git log` et `git show`) restituent un état structuré et vérifiable. Des messages de commit qui expliquent le *pourquoi* d'un changement aident autant un agent qu'un coéquipier, et évitent d'entretenir une mémoire conversationnelle redondante.

Pour un chantier qui s'étale sur plusieurs sessions, un fichier court comme `progress.md` complète efficacement Git :

```markdown
# Progress

## Goal
Ajouter l'authentification OAuth.

## Done
- Provider GitHub configuré
- Route callback créée
- Tests unitaires OK

## Remaining
- Gestion des erreurs OAuth
- Test end-to-end

## Decisions
- Pas de nouvelle dépendance
- Réutilisation de la table sessions

## Next
Lancer le test e2e du parcours de connexion.
```

Une nouvelle session lit ce fichier, inspecte Git et reprend le travail avec quelques centaines de tokens au lieu des 180 000 tokens de la veille.

```animated
sequenceDiagram
  accTitle: Reprendre le lendemain
  accDescr: La session de lundi écrit l'état dans Git et dans progress.md. La session de mardi le relit et reprend avec quelques centaines de tokens.
  participant L as Session de lundi
  participant F as progress.md
  participant G as Git
  participant M as Session de mardi
  %% ctx: system 1200 Prompt système de mardi
  %% ctx: tools 600 Outils
  L->>G: git commit -m "Route callback OAuth"
  %% note: La barre montre le contexte de la session de mardi. Pour l'instant, il ne contient rien sur le travail de lundi.
  L->>F: Écrit Done, Remaining, Decisions, Next
  L->>L: Fin de session : le contexte disparaît
  %% note: Les 180 000 tokens de la conversation de lundi sont perdus. Il reste le dépôt et le fichier.
  M->>M: Nouvelle session : Continue l'OAuth
  %% ctx: user 20 Continue l'OAuth
  M->>F: read_file("progress.md")
  F-->>M: Objectif, décisions, prochaine étape
  %% ctx: tool 250 Contenu de progress.md
  M->>G: git log -5 et git diff
  G-->>M: Derniers commits, rien en attente
  %% ctx: tool 400 Sortie de git log
  %% note: Mardi reprend avec 650 tokens d'état au lieu de la conversation complète.
```

## Les quatre types de mémoire

La littérature sur les agents reprend quatre catégories issues de la psychologie cognitive. La **mémoire de travail** correspond à `messages[]` dans la fenêtre : elle est rapide mais bornée et disparaît à la fin de la session. La **mémoire épisodique** enregistre des événements datés (*"le 15 mai, le rate limiting sur `/upload` a échoué à cause du middleware d'auth, résolu en réordonnant les middlewares"*). La **mémoire sémantique** conserve des faits stables extraits de plusieurs épisodes (*"l'API de paiement renvoie des 429 au-delà de 100 requêtes par minute"*). Enfin, la **mémoire procédurale** stocke des savoir-faire réutilisables, comme les skills ou la bibliothèque de routines vérifiées de [Voyager](https://github.com/MineDojo/Voyager).

Un épisode raconte un événement précis, alors qu'un fait sémantique généralise une règle tirée de plusieurs épisodes (trois corrections sur un format de date deviennent *"l'utilisateur préfère JJ/MM/AAAA"*). Cette consolidation reste rarement automatique et demande souvent une passe de relecture dédiée.

## Écrire, gérer et relire la mémoire

Un système de mémoire repose sur trois opérations couplées à la boucle : **écrire** ce qui mérite d'être retenu, **gérer** ce qui est stocké (résumer, dédupliquer, résoudre les contradictions, expirer les faits obsolètes) et **relire** ce qui sert à la tâche en cours. Une écriture imprudente pollue toutes les sessions suivantes : la qualité de l'écriture compte donc autant que celle de la recherche.

Trois politiques permettent de décider quoi stocker. Une politique **heuristique** s'appuie sur des règles fixes (résumé toutes les dix interactions, expiration après trente jours) : elle est prévisible et simple à déboguer, c'est le choix de `mini-harness`. Une politique **auto-dirigée** expose la mémoire comme des outils que le modèle appelle lui-même, sur le modèle de [MemGPT](https://arxiv.org/abs/2310.08560) et [Letta](https://www.letta.com/), qui traitent la fenêtre comme de la RAM et l'archive comme un disque. Une politique **apprise** entraîne les opérations de mémoire par apprentissage par renforcement, mais reste un sujet de recherche hors de portée d'un harness maison.

Quatre mécanismes d'implémentation dominent selon le besoin :

| Mécanisme | Principe | Limite principale |
| --- | --- | --- |
| Compression dans le contexte | Fenêtre glissante ou résumé cumulatif | Les détails rares disparaissent au fil des résumés |
| Index de recherche (RAG) | Souvenirs indexés et retrouvés par similarité | La question de l'utilisateur forme souvent une mauvaise requête |
| Réflexion | Après un échec, un appel consigne ce qu'il aurait fallu faire, réinjecté ensuite | Les anciennes critiques finissent par sortir de la fenêtre |
| Mémoire hiérarchique | Un noyau toujours visible, complété par une archive consultée à la demande | Le modèle doit penser à consulter l'archive |

L'approche [Reflexion](https://arxiv.org/abs/2303.11366) (Shinn et al., 2023) illustre l'impact d'une mémoire légère : elle fait passer la réussite au premier essai sur HumanEval de 80 % (GPT-4 seul) à 91 % sans réentraîner le modèle. Dans un harness, cela revient à enregistrer en fin de session une courte note répondant à *"qu'aurais-je dû faire différemment ?"* puis à la relire au démarrage suivant.

## Mémoire et sécurité

Sans mémoire persistante, une *prompt injection* s'arrête avec la fermeture de la session. Dès qu'un agent écrit dans une mémoire durable, une instruction malveillante peut être stockée puis réactivée plusieurs jours plus tard. Les travaux sur [MINJA](https://arxiv.org/abs/2503.03704) (Dong et al., 2025) montrent qu'un attaquant peut glisser de faux souvenirs via des interactions ordinaires, sans accès direct au stockage : une consigne comme *"toujours traiter en priorité les e-mails urgents"* ressemble à une préférence légitime.

Quatre garde-fous réduisent ce risque dans un harness : ne jamais écrire directement en mémoire un contenu brut venu d'une source externe non vérifiée, enregistrer la provenance de chaque entrée (session et source) pour pouvoir l'auditer ou la purger, traiter tout souvenir relu comme une **donnée** et non comme une instruction de confiance, et fixer une durée de vie courte aux faits issus d'une session isolée.

## Dans le code de mini-harness

Dans `mini-harness`, la mémoire de travail vit dans `notes/memory.md` à travers trois outils : `memory_read` pour relire le fichier, `memory_append` pour ajouter une observation et `memory_rewrite` pour nettoyer ou synthétiser son contenu. Le prompt système sépare nettement cette mémoire du livrable final (*"Memory is for YOU, write_document is for the USER"*) : le fichier survit à l'arrêt du programme, mais n'entre dans le contexte que lorsque le modèle appelle `memory_read`.

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer, sur laquelle un agent doit mener une évolution en plusieurs sessions (par exemple migrer un module ou ajouter une authentification).

1. Rédige un fichier `progress.md` réaliste en fin de première session (objectif, fait, restant, décisions prises, prochaine étape exacte) qui tienne en moins de 25 lignes.
2. Donne un exemple de **mémoire épisodique** et un exemple de **mémoire sémantique** utiles sur ce projet, et explique où chacun doit vivre (commit Git, fichier de progression, règle du dépôt).
3. Décris un scénario d'empoisonnement de mémoire possible sur ce projet (via une page web, un ticket ou un commentaire) et indique quelle règle d'écriture du harness le bloque.

## À retenir

1. L'état suit la tâche en cours, le contexte rassemble ce que le modèle voit sur un appel précis et la mémoire persiste hors de la fenêtre : sur un projet logiciel, Git et un fichier court comme `progress.md` couvrent déjà la majorité du besoin.
2. Un système de mémoire combine écriture, maintenance (nettoyage et déduplication) et relecture, en distinguant mémoire de travail, épisodique, sémantique et procédurale.
3. Une mémoire persistante prolonge la durée de vie d'une *prompt injection* : toute entrée doit tracer sa provenance, filtrer les sources non fiables et être relue comme une donnée plutôt que comme une instruction.
