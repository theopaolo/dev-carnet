---
title: "Les outils d'édition de fichiers"
order: 3.5
niveau: approfondissement
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Les outils d'édition de fichiers

**Question du chapitre : comment un agent de code modifie-t-il réellement un fichier, et que doit répondre le harness quand la modification échoue ?**

Un modèle de langage ne touche jamais le disque. Quand un agent "corrige" un fichier, le modèle produit un appel d'outil dont les arguments décrivent la modification, puis le harness lit le fichier, applique le changement, l'écrit et renvoie un résultat. Tout se joue dans le contrat de cet outil : quelle forme prennent les arguments, ce que le harness vérifie avant d'écrire, et ce qu'il répond quand le changement ne s'applique pas. Ce contrat fixe le coût en tokens d'une correction, la fréquence des échecs et la capacité du modèle à se rattraper seul.

`mini-harness`, le harness minimal du cours, n'a d'ailleurs aucun outil d'édition. Son outil `write_document` écrit seulement des livrables Markdown neufs dans `documents/`, avec un horodatage dans le nom pour ne jamais écraser un fichier. La boucle décrite dans le chapitre sur [la boucle agentique](/agentic-coding/03-boucle-agentique/) mentionne un `edit_file` sans dire ce qu'il fait. Cette page ouvre la boîte.

## Ce que le modèle envoie réellement

Prenons **Comptoir**, la boutique en ligne d'une librairie indépendante écrite en TypeScript. Les prix y sont stockés en centimes entiers et affichés par la fonction `formatPrice` de `src/price.ts`. Un client signale qu'un remboursement de 1,50 € s'affiche "-2,-50 €" sur sa facture d'avoir. Voici le code fautif :

```ts
export function formatPrice(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  return `${euros},${String(rest).padStart(2, "0")} €`;
}
```

Pour `-150`, `Math.floor(-1.5)` vaut `-2` et `-150 % 100` vaut `-50`. La correction tient en trois lignes : isoler le signe, travailler sur la valeur absolue, recoller le signe à l'affichage. Le modèle sait écrire ces trois lignes. La question est de savoir sous quelle forme il les transmet au harness.

Quatre familles de contrats existent dans les harnesses de code actuels. La **réécriture complète** envoie le fichier entier dans son nouvel état. Le **chercher-remplacer exact** envoie un bloc à trouver et le bloc qui le remplace. Le **patch** envoie une description des différences, au format `apply_patch` de Codex ou dans une variante du diff unifié. L'**insertion par numéro de ligne** envoie un texte et une position. Quel que soit le format, le parcours côté harness reste le même.

```mermaid
flowchart LR
    accTitle: Parcours d'une modification de fichier dans un harness
    accDescr: Le modèle produit un appel d'outil dont les arguments décrivent la modification. Le harness valide le chemin, lit le fichier actuel, applique le changement en mémoire, vérifie qu'il s'applique sans ambiguïté, écrit le fichier puis renvoie un résultat court ou une erreur explicite au modèle.
    m["Modèle<br/>tool_call edit_file"]
    v["Valider le chemin<br/>(cwd, fichiers cachés)"]
    r["Lire le fichier actuel"]
    a{"Le changement<br/>s'applique-t-il<br/>sans ambiguïté ?"}
    w["Écrire le fichier"]
    ok["Résultat court<br/>(lignes modifiées)"]
    err["Erreur explicite<br/>(cause et marche à suivre)"]
    m --> v --> r --> a
    a -->|"Oui"| w --> ok
    a -->|"Non"| err
    ok --> m
    err --> m
```

Le harness porte donc deux responsabilités que le modèle n'a pas : garantir qu'un changement ambigu ou périmé n'atteint jamais le disque, et formuler l'échec de façon à ce que le tour suivant le corrige.

## Réécrire le fichier entier

La forme la plus simple demande au modèle le contenu complet du fichier après modification. L'outil `Write` de Claude Code, la commande `create` de l'outil d'édition de texte d'Anthropic et le format `whole` d'Aider fonctionnent ainsi. Le harness n'a rien à interpréter : il écrit la chaîne reçue à la place de l'ancienne. Aucune ambiguïté n'est possible, puisque rien n'est cherché dans le fichier.

Le prix se paie à la génération. Une ligne de TypeScript pèse environ 8 à 12 tokens. Pour changer trois lignes dans un fichier de 400 lignes, le modèle doit réémettre quelque 4 000 tokens dont 3 990 recopient l'existant. Chaque token recopié est une occasion de dériver : une chaîne de caractères retouchée, un commentaire qui disparaît, une fonction voisine "améliorée" au passage. La paresse est le défaut le plus connu de ce format. Sur un long fichier, le modèle écrit `// ... reste du code inchangé` au lieu de recopier, et le harness écrit fidèlement ce commentaire à la place de 300 lignes de code. Aider a mesuré ce phénomène sur GPT-4 Turbo en décembre 2023 et l'a nommé *lazy coding*.

La réécriture complète reste le bon choix pour créer un fichier, pour un fichier de quelques dizaines de lignes, ou pour un fichier transformé de bout en bout. Cursor a même fait le pari inverse pour son application de modifications : un modèle spécialisé réécrit tout le fichier à environ 1 000 tokens par seconde grâce à une variante du décodage spéculatif, une technique où le modèle valide en une passe plusieurs tokens proposés à l'avance, ici tirés du fichier d'origine ([Cursor, "Editing Files at 1000 Tokens per Second", mai 2024](https://cursor.com/blog/instant-apply)). Le modèle principal décrit le changement, un second modèle rapide le recopie dans le fichier. Cette architecture déplace le coût sans le supprimer.

## Chercher et remplacer un bloc exact

Le chercher-remplacer exact est devenu le format dominant des agents de code. Le modèle envoie un fragment du fichier tel qu'il existe et le fragment qui doit le remplacer. L'outil `Edit` de Claude Code prend `old_string`, `new_string` et une option `replace_all`. La commande `str_replace` de l'[outil d'édition de texte d'Anthropic](https://platform.claude.com/docs/en/agents-and-tools/tool-use/text-editor-tool) prend `old_str` et `new_str`. Le format `diff` d'Aider exprime la même idée sous forme de blocs `SEARCH` et `REPLACE` dans la réponse texte du modèle.

Pour `formatPrice`, l'appel ressemble à ceci :

```json
{
  "name": "edit_file",
  "arguments": {
    "path": "src/price.ts",
    "old_string": "export function formatPrice(cents: number): string {\n  const euros = Math.floor(cents / 100);\n  const rest = cents % 100;\n  return `${euros},${String(rest).padStart(2, \"0\")} €`;",
    "new_string": "export function formatPrice(cents: number): string {\n  const sign = cents < 0 ? \"-\" : \"\";\n  const abs = Math.abs(cents);\n  const euros = Math.floor(abs / 100);\n  const rest = abs % 100;\n  return `${sign}${euros},${String(rest).padStart(2, \"0\")} €`;"
  }
}
```

Le contrat tient en deux règles. Le bloc `old_string` doit apparaître dans le fichier caractère pour caractère, espaces et indentation compris : la documentation de Claude Code précise qu'un seul caractère d'espace ou d'indentation différent suffit à manquer la cible. Le bloc doit aussi apparaître une seule fois. S'il apparaît plusieurs fois, le harness refuse d'écrire, et le modèle doit soit allonger le bloc avec des lignes de contexte jusqu'à le rendre unique, soit demander explicitement `replace_all` pour renommer une variable partout.

L'exigence d'unicité paraît rigide, et c'est voulu. Un remplacement de la première occurrence serait plus permissif, mais il appliquerait en silence une correction au mauvais endroit dès que deux fonctions partagent une ligne. Le refus coûte un tour de boucle. L'erreur silencieuse coûte un bug en production que personne n'a demandé.

Ce format a trois qualités qui expliquent son succès. Le modèle n'émet que les lignes touchées et quelques lignes d'ancrage. Le bloc cherché sert de preuve que le modèle connaît l'état actuel du fichier : s'il se trompe sur le contenu, l'application échoue au lieu d'écraser. Enfin, l'erreur est simple à expliquer au modèle, puisqu'elle se résume à "introuvable" ou "présent N fois".

## Patchs : apply_patch et diff unifié

Les patchs décrivent les différences entre deux versions, à la manière de `git diff`. Le diff unifié classique repère chaque bloc modifié par un en-tête de position comme `@@ -12,4 +12,6 @@`, puis liste les lignes de contexte (préfixe espace), les lignes retirées (`-`) et les lignes ajoutées (`+`). Pour un outil comme `patch`, ces numéros sont fiables parce qu'une machine les a calculés. Pour un modèle, ils sont une source d'erreur : il doit compter les lignes d'un fichier qu'il voit comme une suite de tokens, et le moindre décalage rend l'en-tête faux.

Aider a donc simplifié le diff unifié pour son format `udiff`. Les numéros de ligne disparaissent, et le harness retrouve chaque bloc par son contenu. Le billet d'Aider sur les diffs unifiés résume le constat ainsi : "GPT is terrible at working with source code line numbers". Sur son banc d'essai de paresse, ce format a fait passer GPT-4 Turbo de 20 % à 61 % de tâches réussies en décembre 2023 ([Aider, "Unified diffs make GPT-4 Turbo 3X less lazy"](https://aider.chat/docs/unified-diffs.html)).

OpenAI a suivi la même logique avec le format `apply_patch` de Codex, documenté dans le [guide de prompting de GPT-4.1](https://developers.openai.com/cookbook/examples/gpt4-1_prompting_guide) puis exposé comme outil natif `apply_patch` de la Responses API à la sortie de GPT-5.1 en novembre 2025. Un patch encadre ses changements par `*** Begin Patch` et `*** End Patch`, annonce chaque fichier par `*** Update File:`, `*** Add File:` ou `*** Delete File:`, accepte un renommage avec `*** Move to:`, et repère les blocs par une ligne `@@` qui peut nommer la fonction ou la classe concernée. Le guide recommande trois lignes de contexte au-dessus et au-dessous de chaque changement, sans aucun numéro de ligne :

```text
*** Begin Patch
*** Update File: src/price.ts
@@ export function formatPrice(cents: number): string {
-  const euros = Math.floor(cents / 100);
-  const rest = cents % 100;
-  return `${euros},${String(rest).padStart(2, "0")} €`;
+  const sign = cents < 0 ? "-" : "";
+  const abs = Math.abs(cents);
+  const euros = Math.floor(abs / 100);
+  const rest = abs % 100;
+  return `${sign}${euros},${String(rest).padStart(2, "0")} €`;
 }
*** End Patch
```

Face au chercher-remplacer, le patch a un avantage net : un seul appel peut modifier trois fichiers, en créer un quatrième et en supprimer un cinquième. Il a aussi un coût caché. Le harness doit embarquer un analyseur tolérant, capable d'accepter un espace manquant en début de ligne de contexte ou un en-tête légèrement faux, et le code de l'analyseur de Codex reconnaît explicitement cette tolérance. Plus le format est riche, plus le harness accumule de cas limites à interpréter.

Aider propose d'ailleurs plusieurs formats d'édition et associe à chaque modèle un format par défaut. Le [catalogue des formats d'Aider](https://aider.chat/docs/more/edit-formats.html) permet de les comparer :

| Format Aider | Ce que le modèle écrit | Point fort | Point faible |
| --- | --- | --- | --- |
| `whole` | Le fichier complet mis à jour | Aucune ambiguïté, simple à appliquer | Coûteux en tokens, paresse sur les longs fichiers |
| `diff` | Des blocs `SEARCH` et `REPLACE` | Compact, échec explicite si le bloc manque | Exige une copie exacte des lignes existantes |
| `diff-fenced` | Les mêmes blocs, chemin du fichier dans la clôture de code | Convient aux modèles qui perdent le chemin hors du bloc | Même exigence de copie exacte |
| `udiff` | Un diff unifié simplifié, sans numéros de ligne | Réduit la paresse, familier aux modèles | Analyseur plus complexe côté harness |
| `editor-diff`, `editor-whole` | Versions allégées pour le mode architecte | Un modèle décrit, un autre applique | Deux appels de modèle par modification |

## Les modes d'échec et les messages qui les réparent

Une modification de fichier échoue de cinq façons récurrentes, et chacune appelle une réponse différente du harness. Le principe commun vient de [la boucle agentique](/agentic-coding/03-boucle-agentique/) : une erreur d'outil est une observation comme une autre. Le harness ne plante pas et n'écrit rien de partiel. Il renvoie un message qui dit ce qui a échoué, donne le fait mesurable (nombre d'occurrences, lignes concernées) et indique l'action suivante.

Le **bloc introuvable** est le cas le plus fréquent. Le modèle cite une ligne de mémoire, la reformule légèrement ou la recopie d'une version plus ancienne du fichier. Un message comme `Erreur: échec` le laisse deviner. Aider fait beaucoup mieux : il renvoie `SearchReplaceNoExactMatch`, rappelle que le bloc doit correspondre exactement, espaces, commentaires et indentation compris, puis propose les lignes réelles les plus proches sous la forme "Did you mean to match some of these actual lines". Le modèle n'a plus qu'à recopier.

Le **bloc ambigu** survient quand le fragment cité existe à plusieurs endroits. Dans Comptoir, `src/price.ts` contient aussi `formatUnitPrice`, qui affiche le prix unitaire d'un lot de livres d'occasion vendus ensemble et commence par la même ligne `const euros = Math.floor(cents / 100);`. L'outil d'édition d'Anthropic recommande un message de la forme `Found 3 matches for replacement text. Please provide more context to make a unique match.` Donner le nombre d'occurrences et leurs numéros de ligne permet au modèle de choisir le bon ancrage, ici la signature de la fonction.

Les **espaces et l'indentation** produisent des échecs invisibles à l'œil : tabulations contre espaces, fin de ligne Windows `\r\n` contre `\n`, espace en fin de ligne supprimée par l'éditeur. Certains harnesses normalisent les fins de ligne avant de chercher, d'autres tentent une correspondance qui ignore les espaces en fin de ligne quand la correspondance exacte échoue. Chaque tolérance ajoutée augmente le risque de remplacer un bloc que le modèle n'a pas vraiment vu, et doit rester unique pour être appliquée.

Le **fichier modifié entre la lecture et l'écriture** arrive plus souvent qu'on ne le croit. La personne enregistre le fichier dans son éditeur pendant que l'agent travaille, un formateur comme Prettier reformate au moment de l'enregistrement, un autre outil ou un sous-agent touche le même fichier. Le bloc cherché peut alors manquer, ou pire, réussir sur une version que le modèle n'a jamais lue. La parade s'inspire du contrôle de concurrence optimiste des bases de données : le harness mémorise une empreinte du fichier à la lecture (date de modification ou hachage) et la compare juste avant d'écrire.

Les **numéros de ligne périmés** touchent les outils qui insèrent à une position, comme la commande `insert` de l'outil d'Anthropic, et les diffs à en-têtes numérotés. Après une première modification qui ajoute deux lignes en haut du fichier, la ligne 42 de la lecture initiale est devenue la ligne 44. Le harness ne peut pas détecter l'erreur, puisque la ligne 42 existe toujours. Seule une relecture après chaque écriture, ou un format ancré sur le contenu, l'évite.

```animated
sequenceDiagram
  accTitle: Un remplacement ambigu puis réussi
  accDescr: Le modèle demande un remplacement dont le bloc apparaît deux fois dans src/price.ts. Le harness refuse d'écrire et renvoie le nombre d'occurrences et leurs lignes. Le modèle ajoute la signature de la fonction au bloc cherché, qui devient unique, et le remplacement réussit.
  participant M as Modèle
  participant H as Harness
  participant F as src/price.ts
  %% ctx: system 1200 Prompt système
  %% ctx: tools 450 read_file, edit_file, bash
  %% ctx: user 40 Corrige formatPrice pour les montants négatifs
  %% ctx: assistant 25 read_file("src/price.ts")
  %% ctx: tool 600 Contenu de src/price.ts (48 lignes)
  M-->>H: edit_file old_string = "const euros = Math.floor(cents / 100);"
  %% ctx: assistant 90 edit_file avec un bloc d'une seule ligne
  %% note: Le modèle a lu le fichier, mais il cite une ligne trop courte pour être unique.
  H->>F: Chercher le bloc
  F-->>H: 2 occurrences, lignes 2 et 19
  %% note: formatPrice et formatUnitPrice commencent par la même ligne. Le harness n'écrit rien.
  H->>M: Erreur : bloc trouvé 2 fois (lignes 2 et 19), ajoute du contexte
  %% ctx: tool 40 Erreur : old_string apparaît 2 fois (lignes 2 et 19)
  %% note: Le message donne le fait mesurable et l'action suivante. Le modèle n'a pas besoin de relire le fichier.
  M-->>H: edit_file old_string = signature de formatPrice + 3 lignes
  %% ctx: assistant 130 edit_file ancré sur la signature
  %% note: La signature de la fonction rend le bloc unique.
  H->>F: Chercher, remplacer, écrire
  F-->>H: 1 occurrence, fichier écrit
  H->>M: src/price.ts modifié, lignes 1 à 4 remplacées par 6 lignes
  %% ctx: tool 30 Fichier modifié, lignes 1 à 6
  %% note: Un résultat court suffit. Renvoyer le fichier entier gonflerait le contexte à chaque tour suivant.
```

Le message d'erreur est une interface au même titre que le schéma de l'outil. Un bon message tient en une ou deux lignes, nomme le fichier, donne le fait vérifiable et propose une action que le modèle peut exécuter au tour suivant. Un message vague transforme une correction d'un tour en trois tours d'essais au hasard, et chaque tour renvoie tout `messages[]` au modèle.

<details class="course-details">
<summary>Aller plus loin : écrire le fichier sans jamais le laisser à moitié modifié</summary>

Un harness qui écrit directement par-dessus le fichier d'origine laisse un fichier tronqué si le processus est interrompu en pleine écriture (timeout, Ctrl+C, machine qui s'éteint). La technique classique écrit d'abord le nouveau contenu dans un fichier temporaire du même répertoire, puis le renomme à la place de l'original. Sur un système de fichiers POSIX, un `rename` dans le même système de fichiers est atomique : un lecteur voit soit l'ancien fichier, soit le nouveau, jamais un mélange.

La même rigueur vaut pour un patch qui touche plusieurs fichiers. Si le troisième bloc d'un patch échoue, le harness doit soit n'appliquer aucun bloc, soit dire précisément lesquels ont été appliqués. Aider choisit la seconde voie : quand une partie des blocs a réussi, son message demande au modèle de ne pas les renvoyer et de corriger seulement ceux qui ont échoué. Laisser le modèle supposer que rien n'a été écrit alors que deux fichiers sur trois ont changé produit des doubles modifications difficiles à démêler.

</details>

## Lire avant d'écrire

La plupart des harnesses exigent que le modèle lise un fichier avant de le modifier. La règle paraît bureaucratique, puisque le modèle peut souvent deviner le contenu d'un fichier à partir de son nom et du reste du projet. C'est justement le problème : un bloc `old_string` deviné ressemble au vrai sans lui être identique, et une réécriture complète fondée sur une supposition efface ce que le modèle ne connaissait pas.

La lecture préalable apporte trois garanties. Le texte exact du fichier entre dans le contexte, et le modèle peut copier son bloc au lieu de le reconstruire. Le harness peut enregistrer l'empreinte du fichier au moment de cette lecture et refuser une écriture si le fichier a changé depuis. Enfin, la trace de session montre ce que l'agent savait au moment d'écrire, ce qui simplifie le diagnostic après coup.

Claude Code applique cette règle avec des nuances, documentées dans sa [référence des outils](https://code.claude.com/docs/en/tools-reference) (état décembre 2026). Les modèles plus anciens doivent toujours lire un fichier existant avant `Edit` ou `Write`, et un `Write` sur un fichier existant non lu échoue avec une erreur. Les modèles récents peuvent modifier un fichier non lu quand sa lecture n'aurait demandé aucune permission. Une lecture tronquée, signalée comme vue partielle, ne compte pas. Quand le fichier a changé depuis la lecture, la modification passe si `old_string` correspond toujours exactement et sans ambiguïté au contenu actuel, et le résultat signale au modèle que le fichier contient d'autres changements. Dans les autres cas, le modèle relit le fichier avant de recommencer. La création d'un fichier neuf n'exige aucune lecture.

La contrepartie se compte en tokens. Lire un fichier de 400 lignes coûte environ 4 000 tokens d'entrée qui resteront dans `messages[]` jusqu'à la fin de la session ou jusqu'à la [compaction](/agentic-coding/05-context-engineering/#compaction). Les harnesses proposent donc des lectures partielles, comme le paramètre `view_range` de l'outil d'Anthropic, qui ne renvoient que les lignes utiles.

## Le coût en tokens de chaque format

Le choix du format change la facture d'un facteur 10 à 40 sur une petite correction. Supposons un `src/price.ts` qui aurait grossi jusqu'à 400 lignes, et la même correction de trois lignes dans `formatPrice`, avec 10 tokens par ligne comme ordre de grandeur.

En réécriture complète, le modèle émet environ 4 000 tokens de sortie. En chercher-remplacer, il émet le bloc cherché (4 lignes, environ 40 tokens), le bloc de remplacement (6 lignes, environ 60 tokens) et l'enveloppe JSON de l'appel, soit une centaine de tokens. Un patch `apply_patch` avec trois lignes de contexte se situe entre les deux, autour de 150 tokens. Les tokens de sortie coûtent plusieurs fois plus cher que les tokens d'entrée chez les principaux fournisseurs, et ils se génèrent à quelques dizaines ou centaines par seconde selon le modèle. À 80 tokens par seconde, 4 000 tokens prennent 50 secondes, contre un peu plus d'une seconde pour 100 tokens.

Le coût ne s'arrête pas à l'appel. L'appel d'outil reste dans l'historique et le harness le renvoie au modèle à chaque tour suivant. Une réécriture complète au tour 5 d'une session de 25 tours est relue 20 fois, soit 80 000 tokens d'entrée pour une correction de trois lignes, avant toute mise en cache. Le chapitre sur le [context engineering](/agentic-coding/05-context-engineering/#un-cout-qui-grandit-plus-vite-que-la-session) détaille cette croissance.

| Format | Sortie pour 3 lignes changées sur 400 | Échec typique | Quand le choisir |
| --- | --- | --- | --- |
| Réécriture complète | environ 4 000 tokens | Code effacé par paresse | Fichier neuf ou court |
| Chercher-remplacer exact | environ 100 tokens | Bloc introuvable ou ambigu | Petites corrections ciblées |
| Patch `apply_patch` | environ 150 tokens | Contexte qui ne correspond plus | Changements sur plusieurs fichiers |
| Insertion par numéro de ligne | environ 60 tokens | Numéro périmé, erreur silencieuse | Ajout en fin de fichier, rarement ailleurs |

<details class="course-details">
<summary>Aller plus loin : le calcul complet sur une session de 25 tours</summary>

Hypothèses : la correction arrive au tour 5, la session dure 25 tours, aucun cache de prompt n'est actif, un token de sortie coûte 5 fois un token d'entrée (rapport courant dans les grilles publiques, à vérifier pour ton modèle).

Réécriture complète : 4 000 tokens de sortie au tour 5, soit l'équivalent de 20 000 tokens d'entrée. Puis 20 relectures de ces 4 000 tokens, soit 80 000 tokens d'entrée. Total : environ 100 000 unités d'entrée.

Chercher-remplacer : 100 tokens de sortie (500 unités d'entrée), puis 20 relectures de 100 tokens (2 000). Total : environ 2 500 unités, soit 40 fois moins.

Le [cache de prompt](/agentic-coding/05-cache-de-prompt/) réduit fortement le prix des relectures, mais il ne réduit ni la place occupée dans la fenêtre ni le temps de génération du tour 5.

</details>

## Le shell persistant

Un agent de code ne se contente pas de modifier des fichiers. Il lance les tests, installe une dépendance, cherche avec `grep`, consulte `git log`. L'outil `bash` est la façon la plus générale de lui donner ces capacités, et sa conception pose trois questions : l'état du shell survit-il d'un appel à l'autre, combien de temps une commande peut-elle tourner, et que fait-on d'une sortie de 5 000 lignes ?

L'[outil bash d'Anthropic](https://platform.claude.com/docs/en/agents-and-tools/tool-use/bash-tool) (version `bash_20250124`) décrit une session persistante : l'application garde un processus bash vivant entre les appels, et le répertoire courant, les variables d'environnement et les fichiers créés sont encore là à la commande suivante. Un paramètre `restart` relance une session propre. La persistance est confortable pour le modèle, qui peut écrire `cd src` puis `ls` en deux appels. Elle a un coût : un `export NODE_ENV=production` oublié trois tours plus tôt change silencieusement le comportement de `npm test`, et rien dans le dernier appel ne le montre.

Claude Code a fait un autre choix. Chaque commande `Bash` tourne dans un processus séparé. Dans la session principale, un `cd` est reporté sur les commandes suivantes seulement si la commande a réussi et finit dans le répertoire du projet, et les variables d'environnement ne persistent pas : un `export` dans une commande n'existe plus dans la suivante. L'état visible du shell se réduit au répertoire courant, ce qui rend chaque commande plus lisible dans la trace.

Le délai d'exécution protège la boucle d'une commande qui ne rend jamais la main : un serveur de développement lancé au premier plan, un `git rebase -i` qui attend un éditeur, un `npm init` qui pose une question. La documentation d'Anthropic recommande de donner une échéance à chaque commande, puis d'arrêter le shell et tous les processus lancés par la commande et de relancer la session. Claude Code applique par défaut deux minutes, et dix minutes au maximum, réglables par `BASH_DEFAULT_TIMEOUT_MS` et `BASH_MAX_TIMEOUT_MS`. Dans `mini-harness`, chaque outil dispose de 60 secondes.

La sortie tronquée protège le contexte. L'API d'Anthropic ne tronque rien elle-même : une requête trop grosse est rejetée, et c'est à l'application de couper. Claude Code garde jusqu'à 30 000 caractères par défaut (`BASH_MAX_OUTPUT_LENGTH`). Au-delà, le modèle reçoit le chemin d'un fichier qui contient la sortie complète et un aperçu. Pour une commande en échec, il reçoit un extrait du début et de la fin. Ce dernier détail compte sur Comptoir : quand `npm test` produit 2 000 lignes, le résumé des tests en échec se trouve à la fin, et une troncature qui ne garde que le début cache exactement l'information utile.

<details class="course-details">
<summary>Aller plus loin : savoir quand une commande est finie dans une session persistante</summary>

Un processus bash persistant lit ses commandes sur son entrée standard et écrit sur sa sortie, sans signaler la fin d'une commande. Une technique répandue consiste à faire suivre chaque commande d'un marqueur unique : le harness envoie `npm test; echo "__FIN_7f3a__ $?"` et lit la sortie jusqu'à voir le marqueur, qui porte aussi le code de retour. Si le marqueur n'arrive pas avant l'échéance, la commande est considérée comme bloquée.

Tuer seulement le shell ne suffit pas : `npm test` lance des processus enfants qui continueraient de tourner. Le harness place donc la commande dans son propre groupe de processus et envoie le signal à tout le groupe. C'est aussi la raison pour laquelle une session bash persistante reste à isoler dans un conteneur, comme le détaille le chapitre sur les [permissions et l'isolation](/agentic-coding/10-securite/#permissions-graduees-et-isolation).

</details>

## Les appels d'outils parallèles

Un modèle peut demander plusieurs outils dans un même tour. Pour comprendre le bug de Comptoir, il veut lire `src/price.ts`, lire `src/orders/refund.ts` qui appelle `formatPrice` et chercher les autres appelants avec `grep`. Plutôt que trois tours de boucle, il émet un seul message assistant qui contient trois `tool_calls`, chacun avec son identifiant.

La règle de la boucle ne change pas : chaque appel reçoit exactement un résultat portant le même identifiant, comme le rappelle la section sur [les deux règles de la boucle](/agentic-coding/03-boucle-agentique/#les-deux-regles-de-la-boucle). Dans l'API Chat Completions, le harness ajoute trois messages `role: "tool"`, un par `tool_call_id`. L'[API d'Anthropic](https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use) exige que tous les blocs `tool_result` arrivent ensemble dans le message utilisateur suivant, avant tout texte. Les deux fournisseurs permettent d'interdire ce comportement : `parallel_tool_calls: false` chez OpenAI, `disable_parallel_tool_use: true` dans `tool_choice` chez Anthropic.

```mermaid
sequenceDiagram
    accTitle: Trois appels d'outils dans un même tour
    accDescr: Le modèle demande trois outils en un seul message. Le harness exécute les deux lectures et la recherche en parallèle, puis renvoie trois résultats, chacun relié à son identifiant d'appel, dans le même message avant de rappeler le modèle.
    participant M as Modèle
    participant H as Harness
    participant T as Outils
    M-->>H: tool_calls call_1, call_2, call_3
    par Lectures sans effet de bord
        H->>T: call_1 read_file("src/price.ts")
        H->>T: call_2 read_file("src/orders/refund.ts")
        H->>T: call_3 grep("formatPrice")
    end
    T-->>H: trois résultats
    H->>M: tool call_1, tool call_2, tool call_3
```

Le protocole autorise le parallélisme, il ne l'impose pas. La documentation d'Anthropic laisse l'ordre d'exécution au harness et note que les opérations indépendantes en lecture seule se prêtent bien au parallèle, alors que les outils à effet de bord gagnent à s'exécuter dans l'ordre. Le [SDK Claude Agent](https://code.claude.com/docs/en/agent-sdk/agent-loop#parallel-tool-execution) applique cette règle : `Read`, `Glob`, `Grep` et les outils MCP marqués en lecture seule tournent en même temps, tandis que `Edit`, `Write` et `Bash` s'exécutent l'un après l'autre. Un outil personnalisé est séquentiel par défaut, sauf s'il déclare `readOnlyHint`.

Trois cas imposent l'ordre. Deux éditions du même fichier se marchent dessus : la seconde cherche un bloc que la première a peut-être déjà changé. Une édition suivie de `npm test` n'a de sens que si les tests voient le fichier modifié. Deux commandes `bash` qui écrivent dans `node_modules` ou dans le même fichier de base de données de test se corrompent mutuellement. `mini-harness`, lui, exécute toujours les appels d'un tour un par un dans une boucle `for`, ce qui est plus lent mais sans surprise.

## Esquisser edit_file pour mini-harness

*Avancé*

Ajouter un outil `edit_file(path, old_string, new_string)` à `mini-harness` demande peu de code, parce que la partie délicate existe déjà. Le fichier `src/tools/safePath.ts` exporte `resolveSafePath`, qui refuse un chemin vide, un chemin qui sort du répertoire courant et tout fichier caché comme `.env`. `readFile.ts` ajoute une seconde vérification après `realpath` pour qu'un lien symbolique ne mène pas hors du projet. L'outil d'édition réutilise les deux.

Le reste du travail tient au contrat. L'outil compte les occurrences de `old_string` et refuse d'écrire si le compte n'est pas exactement 1. Ses messages d'erreur donnent les numéros de ligne. Il évite `String.prototype.replace`, qui interprète `$&`, `$1` ou `$$` dans la chaîne de remplacement : un `new_string` contenant un gabarit de prix en dollars serait altéré sans bruit. Il accepte un `new_string` vide pour supprimer un bloc, alors que la fonction `readString` de `src/tools/index.ts` rejette les chaînes vides et doit donc être contournée pour cet argument.

<details class="course-details">
<summary>Aller plus loin : le code de l'outil edit_file</summary>

```ts
// src/tools/editFile.ts (esquisse, non intégrée à mini-harness)
import { realpath } from "node:fs/promises";
import { assertSafeRelativePath, resolveSafePath } from "./safePath";

export const editFileDefinition = {
  type: "function",
  function: {
    name: "edit_file",
    description:
      "Remplace un bloc exact d'un fichier existant sous le cwd. old_string doit apparaître exactement une fois, espaces et indentation compris : lis d'abord le fichier avec read_file et copie le bloc. Ajoute des lignes de contexte si le bloc n'est pas unique.",
    parameters: {
      type: "object",
      properties: {
        path: { type: "string", description: "Chemin relatif au cwd, ex: 'src/price.ts'." },
        old_string: { type: "string", description: "Bloc exact à remplacer, copié du fichier." },
        new_string: { type: "string", description: "Bloc de remplacement. Chaîne vide pour supprimer." },
      },
      required: ["path", "old_string", "new_string"],
      additionalProperties: false,
    },
  },
} as const;

export async function editFile(path: string, oldString: string, newString: string): Promise<string> {
  const safePath = resolveSafePath(path);
  const file = Bun.file(safePath);
  if (!(await file.exists())) {
    return `Erreur: fichier introuvable (${path}). Vérifie le chemin avec list_files.`;
  }
  assertSafeRelativePath(await realpath(process.cwd()), await realpath(safePath), path);

  if (oldString === newString) {
    return "Erreur: old_string et new_string sont identiques, rien à modifier.";
  }

  const content = await file.text();
  const lines = occurrenceLines(content, oldString);

  if (lines.length === 0) {
    return `Erreur: old_string introuvable dans ${path}. Relis le fichier avec read_file et copie le bloc exact, espaces et indentation compris.`;
  }
  if (lines.length > 1) {
    return `Erreur: old_string apparaît ${lines.length} fois dans ${path} (lignes ${lines.join(", ")}). Ajoute des lignes de contexte pour le rendre unique.`;
  }

  // slice plutôt que replace : replace interpréterait $& et $1 dans newString
  const index = content.indexOf(oldString);
  const next = content.slice(0, index) + newString + content.slice(index + oldString.length);
  await Bun.write(safePath, next);

  const removed = oldString.split("\n").length;
  const added = newString === "" ? 0 : newString.split("\n").length;
  return `Fichier modifié: ${path}, ligne ${lines[0]}, ${removed} ligne(s) remplacée(s) par ${added}.`;
}

function occurrenceLines(content: string, needle: string): number[] {
  const lines: number[] = [];
  let from = 0;
  for (let i = content.indexOf(needle, from); i !== -1; i = content.indexOf(needle, from)) {
    lines.push(content.slice(0, i).split("\n").length);
    from = i + 1;
  }
  return lines;
}
```

Dans `src/tools/index.ts`, il reste à ajouter `editFileDefinition` à `toolDefinitions` et une branche au `switch` de `executeTool`. Le chemin et `old_string` passent par `readString`, mais `new_string` demande une lecture qui accepte la chaîne vide :

```ts
case "edit_file": {
  const newString = call.input.new_string;
  if (typeof newString !== "string") throw new Error('argument "new_string" manquant ou invalide');
  return await editFile(readString(call.input, "path"), readString(call.input, "old_string"), newString);
}
```

Deux extensions restent volontairement hors de l'esquisse. La première mémorise dans une `Map` l'empreinte de chaque fichier lu par `read_file` et refuse d'éditer un fichier jamais lu ou modifié depuis. La seconde écrit dans un fichier temporaire puis le renomme, pour qu'une interruption ne laisse jamais `src/price.ts` à moitié écrit. Un test court suffit à verrouiller le contrat : un fichier avec deux occurrences doit produire l'erreur "apparaît 2 fois" et rester inchangé sur disque.

</details>

Un outil d'édition change aussi le modèle de menace de `mini-harness`. Tant que l'agent ne pouvait écrire que dans `documents/`, une prompt injection cachée dans un fichier lu ne pouvait pas modifier le code. Avec `edit_file`, elle peut réécrire n'importe quel fichier non caché du projet, y compris les tests censés vérifier le travail. Le chapitre sur [la prompt injection et le trio mortel](/agentic-coding/10-securite/#ce-qui-ne-suffit-pas-et-le-trio-mortel) explique pourquoi une telle capacité appelle une validation humaine ou une isolation.

## Exercice

Dans **Comptoir**, la boutique en ligne d'une librairie indépendante, `src/price.ts` contient `formatPrice` (montants en centimes, bug sur les remboursements négatifs) et `formatUnitPrice`, dont la première ligne est identique. Tu peux aussi transposer l'exercice à une application que tu utilises ou que tu aimerais créer, sur une fonction de calcul qui y existe.

1. Écris l'appel `edit_file` qui corrige `formatPrice`, en choisissant un `old_string` qui ne peut correspondre qu'à un seul endroit du fichier.
2. Le modèle envoie un `old_string` réduit à `const euros = Math.floor(cents / 100);`. Rédige le message exact que le harness renvoie.
3. Entre la lecture du fichier et l'édition, Prettier, configuré avec `singleQuote`, a remplacé les guillemets doubles par des guillemets simples dans tout le fichier. Que se passe-t-il pour ton appel de correction dans un harness qui exige une correspondance exacte, et que doit faire le modèle ?
4. Dans un même tour, le modèle demande `read_file("src/orders/refund.ts")`, `edit_file("src/price.ts", …)`, `grep("formatUnitPrice")` et `bash("npm test")`. Lesquels peux-tu exécuter en parallèle, et dans quel ordre exécutes-tu les autres ?

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Pour la correction, le `old_string` inclut la signature `export function formatPrice(cents: number): string {` suivie des trois lignes du corps. La signature est unique dans le fichier, ce qui rend tout le bloc unique. Le `new_string` reprend la signature puis introduit `sign` et `abs`.

Le message pour le bloc ambigu ressemble à `Erreur: old_string apparaît 2 fois dans src/price.ts (lignes 2 et 19). Ajoute des lignes de contexte pour le rendre unique.` Il nomme le fichier, donne le compte et les lignes, et propose l'action.

Après le passage de Prettier, la ligne `padStart(2, "0")` est devenue `padStart(2, '0')`. Le bloc cité ne correspond plus caractère pour caractère, donc le harness renvoie "introuvable" et n'écrit rien. Le modèle doit relire le fichier, puis recopier le bloc avec les guillemets simples. Un harness qui mémorise l'empreinte à la lecture peut signaler directement que le fichier a changé depuis la dernière lecture.

Pour les appels parallèles, la lecture de `refund.ts` et la recherche `grep` sont sans effet de bord et peuvent tourner ensemble. L'édition de `src/price.ts` vient ensuite, puis `npm test`, qui doit voir le fichier modifié. Les quatre résultats repartent au modèle dans le même message, chacun avec son `tool_call_id`.

</details>

## À retenir

1. Un agent de code ne modifie jamais un fichier lui-même : il envoie un appel d'outil dont le format (réécriture complète, chercher-remplacer exact, patch ou insertion par ligne) fixe le coût en tokens, les erreurs possibles et la façon dont le harness applique le changement.
2. Le chercher-remplacer exact domine parce qu'il n'émet que les lignes touchées et refuse d'écrire quand le bloc cité est introuvable ou présent plusieurs fois, à condition que le harness renvoie un message qui nomme le fichier, donne le nombre d'occurrences et indique l'action suivante.
3. La lecture avant écriture, la vérification que le fichier n'a pas changé depuis, les délais et la troncature du shell, et l'exécution séquentielle des outils à effet de bord protègent le dépôt contre des modifications que le modèle n'a pas réellement vues.
