---
name: redaction-francaise
description: Écrire et relire des textes en français clairs et fluides, pour de la documentation et des articles. À utiliser dès qu'un livrable texte est rédigé en français, quand une explication en français doit être comprise, ou quand on demande de rendre un texte français plus lisible, moins télégraphique ou moins traduit de l'anglais.
metadata:
  version: "1.0.0"
---

# Rédaction française

Un texte français se lit bien quand chaque phrase s'accroche à la précédente
et quand le lecteur comprend le pourquoi, pas seulement le quoi. Les textes
rédigés par une IA en français pèchent rarement par la grammaire. Ils pèchent
par un style télégraphique, par des mots techniques jamais définis et par des
tournures calquées sur l'anglais. Cette skill corrige ces défauts.

Elle fixe aussi trois règles de ponctuation. Le français autorise ces signes,
mais la skill les exclut parce qu'ils trahissent souvent un texte généré :

- pas de tiret cadratin (—) dans la prose : une virgule, des parenthèses ou
  une nouvelle phrase le remplacent
- pas de point-virgule : un point ou un connecteur le remplace
- pas de point médian (·) comme séparateur

Pour chasser les tics d'écriture IA qui ne sont pas propres au français, elle
se combine bien avec une skill comme unsloppify.

## Les défauts à corriger

### 1. Le style télégraphique

Des phrases courtes posées l'une après l'autre, sans lien logique. Chacune est juste, mais le lecteur doit deviner pourquoi la deuxième suit la première.

- Avant : "Le service marche. Son contrat diffère. Adapter traduit."
- Après : "L'API marche, mais elle ne parle pas la même langue que ton code. Adapter se place entre les deux et traduit dans les deux sens."

Remède : dire la relation avec un connecteur. Cause : _parce que, car, puisque_.
Conséquence : _donc, alors, c'est pourquoi_. Opposition : _mais, pourtant, en revanche_.
Condition : _si, quand, dès que_. But : _pour, afin de_.
Illustration : _par exemple_. "Une idée par phrase" ne veut pas dire "des phrases sans lien" : la phrase porte une idée et dit comment elle se rattache à la précédente.

Vise des phrases de 12 à 25 mots en moyenne, avec des variations. Trois phrases de suite sous 8 mots signalent presque toujours ce défaut.

### 2. Les phrases sans verbe et les noms empilés

"Validation des entrées : prix entier positif ou nul." est une étiquette, pas une explication. Le français explique avec un sujet et un verbe conjugué.

- Avant : "Lecture des lignes par copie ou type readonly."
- Après : "Le getter renvoie une copie des lignes, si bien que le code extérieur ne peut pas modifier le tableau interne."

Remède : remplacer chaque nom d'action (_validation, gestion, mise en place, prise en compte_) par le verbe correspondant, avec son sujet.

### 3. Le jargon qui n'est pas défini

"Le métier et l'infrastructure dépendent d'une abstraction définie selon les besoins du métier" enchaîne trois mots que le lecteur ne connaît pas.

Remède : définir chaque mot technique à sa première apparition, avec un exemple tiré du fil rouge du cours. Quand un objet concret existe, le nommer au lieu de l'abstraction : "le code des règles" plutôt que "le métier",
"la classe Postgres" plutôt que "l'infrastructure", tant que le mot n'a pas été introduit.

### 4. Le tableau qui remplace l'explication

Un tableau de trois colonnes remplies de fragments oblige le lecteur à reconstruire les phrases. Il convient pour comparer des faits courts (un nom, une date, un chiffre) ou pour récapituler après une explication. Il ne convient pas pour expliquer.

Remède : expliquer en paragraphes, puis, si c'est utile, résumer dans un tableau placé après.

### 5. Les calques de l'anglais

Des mots et des tournures traduits mot à mot. `references/anglicismes.txt` liste les plus courants avec leur remplacement. Les signes les plus fréquents :

- le vocabulaire : _impacter, adresser un problème, supporter_ au sens de prendre en charge, _définitivement_ au sens de certainement, _faire du sens_
- la tournure "X : Y" utilisée pour créer un effet ("Le problème : …"), à remplacer par une phrase complète
- les majuscules à chaque mot dans les titres : en français, seule la première lettre et les noms propres prennent une majuscule
- le passif sans agent ("les données sont validées") quand on sait qui agit

Les termes techniques admis restent en anglais quand le métier les emploie ainsi : _design pattern, framework, callback, middleware_. Le nom d'un pattern reste en anglais (Strategy, Observer).

### 6. Parler d'une notation sans la montrer

"Le losange plein côté Commande" écrit `Commande *-- LigneDeCommande` : le lecteur ne voit aucun losange. Quand un texte parle d'un symbole, d'un schéma ou d'un écran, il le montre. La syntaxe Mermaid vient ensuite, comme outil pour écrire le schéma.

## Construire un texte d'explication

Présente chaque notion en quatre temps :

1. **La définition d'origine**, avec son auteur et sa date quand elle existe.
2. **En clair** : la même idée en phrases simples, avec la forme d'adresse du texte ("tu" ou "vous", sans mélange) ou "on".
3. **Comment la repérer** : les signes visibles dans le code ou dans une situation, formulés comme des questions à se poser.
4. **Un exemple avant et après** sur le fil rouge du cours. Le texte explique ce qui pose problème dans le "avant", puis pourquoi le "après" le règle.

Termine par une nuance : la limite de la notion, le cas où elle ne s'applique pas, l'excès à éviter.

Un paragraphe développe une idée : il l'affirme, l'explique, l'illustre puis en tire la conséquence. Un paragraphe d'une seule phrase est une exception.

## Typographie française

- Une espace avant `:`, `?`, `!` et `%`. En HTML, l'espace insécable évite les retours à la ligne malvenus.
- Des guillemets droits "ainsi" pour citer une phrase, un libellé d'interface ou un titre, sans espace à l'intérieur. Un mot employé comme terme ou un mot étranger passe en italique, sans guillemets : _maquette_, _above the fold_. Ce choix s'écarte de la typographie française classique, qui emploie les guillemets « ». Pour revenir aux guillemets français, modifie ce point et retire la vérification des guillemets dans `scripts/scan.py`.
- Les majuscules gardent leurs accents : État, À, Écrire.
- Les milliers se séparent par une espace (2 000), les décimales par une virgule (0,7).
- Pas de point final dans un titre, pas de majuscule après un deux-points sauf nom propre ou citation.

## Relecture finale

Avant de livrer, relis chaque paragraphe avec ces questions :

1. Un lecteur qui découvre le sujet comprend-il chaque mot ? Sinon, définis le mot ou remplace-le.
2. Chaque phrase a-t-elle un sujet et un verbe conjugué ?
3. La relation entre deux phrases consécutives est-elle dite, ou faut-il la deviner ?
4. Chaque affirmation abstraite a-t-elle un exemple concret ?
5. Le texte montre-t-il ce dont il parle ?
6. Reste-t-il un calque de l'anglais ou une faute de typographie ?

Lance ensuite le script, qui repère les défauts mécaniques sans juger le fond :

```sh
python3 -I <dossier de la skill>/scripts/scan.py fichier.html
```

Il signale les paragraphes télégraphiques, les points-virgules, tirets cadratins et points médians dans la prose, les espaces manquantes avant la ponctuation double, les guillemets français et les calques de la liste. Chaque signalement est une question à examiner, pas une faute certaine.

`references/exemples.md` rassemble des réécritures complètes, avant et après, tirées des remarques d'un relecteur sur un vrai support de formation. Lis-le avant une réécriture importante.
