---
title: 'Préparer et recevoir une review'
order: 4
publishedAt: "2026-09-23"
updatedAt: "2026-12-10"
---

# Préparer et recevoir une review

> La qualité d'une review dépend aussi de la façon dont le changement est présenté. Ce travail revient à la personne qui propose la modification, avant l'étape de relecture.

## Rendre sa PR relisible

### Une PR = une intention

Si tu ne peux pas résumer ta PR en une phrase, elle fait plusieurs choses : découpe-la. C'est le même test de la phrase que pour une fonction.

Une PR qui mélange une correction de bug, trois renommages de variables et l'ajout d'une fonctionnalité ne se relit pas proprement, car la personne qui relit ne distingue plus le cœur du changement du bruit. Un diff qu'on peut garder en tête d'un coup se vérifie bien, alors qu'un diff de 800 lignes se relit mal ou pas du tout. Si ta PR dépasse ce que tu peux relire toi-même en une passe, elle est trop grosse.

### Se relire avant de faire relire

Avant de demander une review, lis ton propre diff comme si c'était celui de quelqu'un d'autre. Tu attraperas la moitié des `nitpick` toi-même : le `console.log` oublié, la variable `tmp` jamais renommée, le commentaire mort. C'est l'exercice de "relire son vieux code", mais à chaud.

Tu respectes ainsi le temps de l'autre, et la review ne porte pas sur un travail que tu pouvais faire toi-même.

### Décrire la PR

Donne un titre clair et rédige une description qui répond à trois questions : ce que change la PR (en une phrase), pourquoi ce changement existe (le contexte, le ticket et la décision, car le pourquoi ne se lit pas dans le diff), et comment la tester sur un cas d'usage concret.

Voici un modèle minimal :

```markdown
## Quoi
Extrait la logique de formatage de prix dans `formatPrice()`.

## Pourquoi
Le bloc était dupliqué 3 fois (panier, facture, email). Ticket #142.

## Comment tester
Ajouter un article au panier, vérifier que le prix s'affiche formaté
à l'identique dans les trois écrans.
```

### Baliser son propre code

Tu peux utiliser les conventional comments sur ta propre PR pour guider la relecture. C'est un usage du format qu'on oublie souvent :

- `thought: pas sûr de ce choix d'implémentation, un avis est bienvenu`
- `note: le TODO ici part dans un ticket séparé, pas dans cette PR`
- `question: est-ce que ce nom colle au vocabulaire métier ?`

Tu orientes ainsi l'attention là où elle sert et tu réduis les allers-retours, puisque la personne qui relit n'a pas à deviner tes doutes.

### Checklist avant d'ouvrir la PR

- \[ \] Je peux résumer cette PR en une phrase.
- \[ \] Je l'ai relue moi-même en entier.
- \[ \] La description dit quoi / pourquoi / comment tester.
- \[ \] J'ai balisé mes propres zones de doute.
- \[ \] Pas de code mort, pas de `console.log`, pas de secret en clair.

## Recevoir une review

### Le code n'est pas toi

C'est le pendant de "on parle du code, pas de la personne", dans l'autre sens : une remarque sur ton code n'est pas une remarque sur toi. La review sert à rendre le code plus clair et plus sûr, pas à établir qui a raison.

Si une remarque te pique, il y a souvent quelque chose à regarder, parfois dans le code, parfois dans sa formulation. Relis-la à froid avant de répondre.

### Répondre selon le label

Le format conventional comments te dit quoi faire de chaque remarque :

| Label reçu | Ce que tu en fais |
| --- | --- |
| `issue (blocking)` | À traiter avant merge, ou à argumenter explicitement si tu n'es pas d'accord. |
| `issue (non-blocking)` / `suggestion` | Tu es libre de décliner, à condition de dire pourquoi. |
| `nitpick` | Tu peux prendre ou laisser. Si tu laisses, un mot suffit. |
| `question` | Tu réponds. La réponse mérite souvent d'être ajoutée au code ou à la documentation, plutôt que de rester dans le fil de discussion. |
| `praise` | Tu accuses réception, car cette information t'indique ce qui a bien fonctionné. |

### Clore les fils de discussion

Une remarque traitée se clôt par un commit ou par une réponse argumentée si tu déclines. Ne laisse pas un fil ouvert sans réponse, car c'est ce qui fait traîner une review pendant des jours.

Décliner une suggestion est légitime : "je garde comme ça parce que X" est une réponse valable.
