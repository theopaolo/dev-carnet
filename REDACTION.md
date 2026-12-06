# Règles de rédaction des cours modulaires

Un cours modulaire sert à plusieurs écoles, sur des durées différentes, et pourra alimenter un RAG. Le formateur choisit les chapitres qu'il garde, et un RAG découpe le texte par section. Chaque chapitre et chaque section doivent donc se comprendre seuls.

Les cours modulaires sont listés dans `src/lib/writing-rules.mjs`. Le script `scripts/check-writing.mjs` vérifie automatiquement les règles marquées **[vérifié]** quand on lance `npm run check`. Les autres règles relèvent de la relecture. Tous les cours publiés y figurent. Un nouveau cours y entre une fois relu avec ces règles.

## Structure d'un chapitre

- **[vérifié]** Le frontmatter porte un `niveau` : `fondamental`, `approfondissement` ou `avancé`. C'est le niveau de base du chapitre. L'accueil du cours (`index.md`) n'en porte pas.
- **[vérifié]** Le titre est suivi de la ligne `**Question du chapitre : …?**`. Le chapitre répond à cette question.
- **[vérifié]** La dernière section s'intitule `## À retenir` et contient exactement trois phrases numérotées. Ce sont des phrases complètes, qui se comprennent sans le reste du chapitre.
- **[vérifié]** Une section plus exigeante que le chapitre porte un marqueur seul sur la ligne qui suit son titre : `*Approfondissement*` ou `*Avancé*`. Une section sans marqueur a le niveau du chapitre.
- **[vérifié]** Une section d'exercice s'intitule exactement `## Exercice`. Ce nom fixe permet d'exclure les exercices quand on alimente un RAG.

## Annexes

- **[vérifié]** Une page de référence ou de pratique porte `annexe: true` dans son frontmatter. Ce sont les lexiques, glossaires, aide-mémoire, cheat-sheets, ressources, crédits, pages d'exercices, de quiz, d'atelier et d'exemples corrigés. Une annexe n'enseigne pas une notion : elle n'a ni `niveau`, ni question de chapitre, ni section « À retenir ». Les règles sur les renvois, les liens et les séances s'appliquent à elle comme à un chapitre.
- Une annexe peut être exclue d'un RAG, comme une section d'exercice.

## Chaque section se lit seule

- **[vérifié]** Une section ne commence pas par un pronom comme « Cette », « Ces », « Il » ou « Cela ». Sa première phrase nomme son sujet.
- **[vérifié]** On ne renvoie pas à un passage précédent avec « plus haut », « précédemment » ou « la section précédente ». On rappelle ce que dit ce passage.
- **[vérifié]** On ne renvoie pas à un élément numéroté d'une autre section, comme « la question 2 ». On reformule l'élément.
- Une section reformule l'exemple dont elle a besoin. Elle peut citer le fil rouge du cours par son nom, comme l'Atelier, sans supposer que le lecteur a lu sa présentation.

## Renvois entre chapitres

- **[vérifié]** On renvoie à un chapitre par son sujet, jamais par son numéro. On écrit « le chapitre sur les migrations », et non « le chapitre 6 ». L'ordre des chapitres peut changer, et un parcours court peut en retirer.
- Un renvoi vers un chapitre déjà publié porte un lien. Un renvoi vers un chapitre à écrire reste en texte simple, et reçoit son lien quand le chapitre existe.
- **[vérifié]** Chaque lien interne mène à une page construite, et son ancre existe dans cette page.
- Un renvoi vers la suite est une ouverture facultative, placée en fin de paragraphe. Le paragraphe reste complet sans le suivre.

## Rien qui dépende d'une séance

- **[vérifié]** Le cours ne contient ni durée de séance, ni déroulé, ni référence au « cas » d'une session. Ces éléments vont dans le kit pratique, qui vit dans un dépôt séparé.
- **[vérifié]** Aucun chapitre ne suppose un devoir ou un travail préparé à l'avance. Un exercice porte sur « une application que tu utilises ou que tu aimerais construire ».
- L'accueil du cours ne répète pas la liste des chapitres, que la navigation affiche déjà. Il présente l'objectif, la façon de lire un chapitre, les niveaux et le fil rouge.
