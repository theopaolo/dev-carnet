---
title: "Sous le capot d'un LLM"
order: 1.5
niveau: approfondissement
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Sous le capot d'un LLM

**Question du chapitre : quels mécanismes internes d'un modèle de langage expliquent la façon dont un agent de code se comporte, coûte et échoue ?**

Un agent lancé deux fois sur la même tâche ne produit pas le même diff. Une session en français coûte plus cher que la même session en anglais. Un modèle qui n'a jamais vu ton dépôt sait pourtant émettre un appel `read_file` au bon format, et un second appel identique répond plus vite que le premier. Le chapitre [Du chat à l'agent](/agentic-coding/01-du-chat-a-l-agent/) nomme les pièces (tokens, transformer, probabilités, sorties structurées). Chacun de ces comportements surprenants remonte à l'une d'elles, et la connaître permet de prévoir le coût d'une session ou de comprendre pourquoi un agent a dévié.

## Tokenisation par BPE

Un modèle de langage ne lit ni des caractères ni des mots. Il lit une suite d'entiers, les **tokens**, chacun désignant une entrée d'un vocabulaire fixé une fois pour toutes avant l'entraînement. Le programme qui découpe le texte en tokens s'appelle le **tokenizer**, et la plupart des modèles actuels construisent leur vocabulaire avec l'algorithme **BPE** (*Byte Pair Encoding*), adapté au traitement du langage par [Sennrich, Haddow et Birch en 2016](https://arxiv.org/abs/1508.07909).

Le principe tient en une boucle. On part des 256 octets possibles, ce qui garantit que n'importe quel texte, dans n'importe quelle langue, reste représentable. On compte dans un très gros corpus la paire de symboles voisins la plus fréquente, on la fusionne en un nouveau symbole, puis on recommence jusqu'à atteindre la taille de vocabulaire visée. Les encodages publiés par OpenAI donnent deux tailles typiques : environ 100 000 entrées pour `cl100k_base` (modèles de 2023) et environ 200 000 pour `o200k_base` (modèles à partir de 2024).

Le résultat dépend entièrement du corpus d'apprentissage. Un mot fréquent devient un seul token, un mot rare se découpe en morceaux. Mesuré avec `o200k_base` en décembre 2026, `refund` tient en un token alors que `remboursement` en demande quatre (`rem`, `b`, `ourse`, `ment`). L'identifiant `formatPrice` de Comptoir, la boutique en ligne de librairie qui sert d'exemple dans ce cours, se coupe en `format` et `Price`.

```mermaid
flowchart LR
    accTitle: Du texte aux vecteurs en passant par le tokenizer BPE
    accDescr: Le texte est converti en octets, le tokenizer applique les fusions apprises pour obtenir des tokens, chaque token devient un identifiant entier, puis un vecteur que le transformer traite.
    t["Texte : remboursement"] --> b["Octets UTF-8"]
    b --> f["Fusions BPE apprises"]
    f --> k["Tokens : rem, b, ourse, ment"]
    k --> i["Identifiants entiers"]
    i --> e["Vecteurs (embeddings)"]
    e --> m["Transformer"]
```

Trois conséquences pratiques en découlent. Le prix et la fenêtre de contexte se comptent en tokens, jamais en mots. Le modèle ne voit pas les lettres d'un mot découpé en un seul token, ce qui explique ses erreurs quand on lui demande de compter les `r` d'un mot ou d'inverser une chaîne. Enfin, chaque famille de modèles a son propre tokenizer, et le même texte ne pèse pas le même poids d'un fournisseur à l'autre. Anthropic indique par exemple que ses modèles récents (Claude 4.7 et suivants) utilisent un tokenizer qui produit [environ 30 % de tokens en plus](https://platform.claude.com/docs/en/about-claude/pricing) pour le même texte que la génération précédente.

<details class="course-details">
<summary>Aller plus loin : dérouler trois fusions BPE à la main</summary>

Prends un corpus minuscule de trois mots répétés : `prix` (6 fois), `prise` (3 fois), `crise` (2 fois). Au départ, chaque mot est une suite de caractères.

1. Les paires voisines les plus fréquentes sont `p r` (9 occurrences), `r i` (11 occurrences), `i x` (6 occurrences) et `i s` (5 occurrences). La paire `r i` gagne et devient le symbole `ri`.
2. On recompte avec ce nouveau symbole : `p ri` apparaît 9 fois, `c ri` 2 fois, `ri x` 6 fois, `ri s` 5 fois. `p ri` gagne et devient `pri`.
3. Au tour suivant, `pri x` (6 fois) l'emporte sur `s e` (5 fois) et devient `prix`, qui est désormais un token entier.

Après ces trois fusions, `prix` coûte un token, `prise` en coûte trois (`pri`, `s`, `e`) et `crise` quatre (`c`, `ri`, `s`, `e`). Les tokenizers réels appliquent la même logique sur des centaines de milliards de caractères et des dizaines de milliers de fusions, avec une étape préalable qui découpe le texte aux espaces et à la ponctuation pour éviter des tokens à cheval sur deux mots.

</details>

## Le coût d'une langue en tokens

La règle de calcul la plus citée vient de l'[aide d'OpenAI](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them) et vaut pour l'anglais : un token représente environ quatre caractères, soit à peu près trois quarts de mot, et 100 tokens font environ 75 mots. Le même article précise que d'autres langues ont un rapport différent. Ce rapport se mesure en quelques lignes de Python avec la bibliothèque `tiktoken`.

Le texte mesuré est la politique de retour de Comptoir, un paragraphe d'environ 80 mots (expédition sous deux jours, retour gratuit sous trente jours, remboursement sur le moyen de paiement d'origine), traduit fidèlement dans cinq langues, plus la fonction `formatPrice` de Comptoir en TypeScript. Le tokenizer de 2023 (`cl100k_base`) fait payer au français 50 % de tokens de plus qu'à l'anglais. Celui de 2024 (`o200k_base`), qui a doublé la taille du vocabulaire en y faisant entrer davantage de langues, ramène ce surcoût à 20 %. L'écart est bien plus fort pour les alphabets non latins : le hindi coûtait cinq fois plus que l'anglais avec l'ancien vocabulaire et encore 50 % de plus avec le nouveau.

Le code se comporte encore autrement. Mesuré en caractères, il reste proche de l'anglais (un peu moins de quatre caractères par token). Mesuré en "mots" séparés par des espaces, il paraît deux fois plus cher, parce qu'un identifiant comme `Number.isInteger(cents)` ou une chaîne de modèle `${cents}` se découpe en nombreux fragments. L'indentation coûte aussi : dans `o200k_base`, quatre espaces devant `return` produisent un token d'espaces en plus de celui du mot.

Comparer ces mesures d'un coup d'œil (décembre 2026, même paragraphe, rapport au nombre de tokens anglais) :

| Texte | `cl100k_base` (2023) | `o200k_base` (2024) | Mots par token avec `o200k_base` |
| --- | --- | --- | --- |
| Anglais | 1,00 | 1,00 | 0,89 |
| Français | 1,50 | 1,20 | 0,76 |
| Russe | 2,28 | 1,25 | 0,64 |
| Japonais | 1,98 | 1,23 | non pertinent (pas d'espaces) |
| Hindi | 5,03 | 1,51 | 0,70 |
| TypeScript (`formatPrice`) | 0,83 | 0,85 | 0,42 |

Le paragraphe anglais mesuré tombe à 0,89 mot par token, au-dessus de la règle des trois quarts, parce qu'il emploie un vocabulaire courant. Un texte technique ou juridique en anglais se rapproche de 0,75. Ces chiffres valent pour un tokenizer donné. Pour estimer un budget réel, compte les tokens avec l'outil du fournisseur (`tiktoken` chez OpenAI, le point d'API de comptage chez Anthropic) sur un échantillon de tes propres fichiers.

Pour un agent de code, un `AGENTS.md`, des messages d'erreur et des commentaires en français coûtent donc environ 20 % de tokens de plus que leur équivalent anglais sur les tokenizers récents. Le harness renvoyant tout l'historique à chaque tour, cet écart se paie à chaque appel, en argent et en place dans la fenêtre de contexte.

## Transformer et attention

Une fois tokenisé, chaque token devient un vecteur de plusieurs milliers de nombres, son **embedding**. Le **transformer**, l'architecture décrite dans l'article [Attention Is All You Need](https://arxiv.org/abs/1706.03762) (Vaswani et al., 2017), fait passer ces vecteurs dans une pile de couches identiques, souvent plusieurs dizaines. Chaque couche enchaîne deux opérations : un mécanisme d'**attention**, qui mélange l'information entre positions, puis un petit réseau appliqué à chaque position séparément. À la sortie de la dernière couche, le vecteur de la dernière position est projeté sur tout le vocabulaire pour donner un score par token possible.

L'attention répond à une question précise pour chaque position : quelles positions précédentes contiennent l'information utile ici ? Le modèle calcule pour chaque token trois vecteurs à partir de son embedding, par multiplication avec des matrices apprises. La **requête** (*query*) décrit ce que la position cherche, la **clé** (*key*) décrit ce que chaque position offre, et la **valeur** (*value*) porte le contenu à transmettre.

Le calcul se déroule en quatre temps. Le modèle fait le produit scalaire entre la requête de la position courante et la clé de chaque position précédente, puis divise par la racine carrée de la dimension pour garder des nombres stables. Il passe ces scores dans une fonction **softmax**, qui les transforme en poids positifs dont la somme vaut exactement 1. Il calcule enfin la moyenne des valeurs pondérée par ces poids. Un masque dit *causal* interdit à chaque position de regarder les positions suivantes, ce qui permet d'entraîner le modèle à prédire le token suivant sans qu'il triche.

```mermaid
flowchart LR
    accTitle: Calcul de l'attention pour une position
    accDescr: La requête de la position courante est comparée aux clés des positions précédentes par produit scalaire. Les scores passent dans une softmax qui produit des poids de somme 1. La sortie est la moyenne des valeurs pondérée par ces poids.
    q["Requête de la position courante"] --> s["Scores : produit scalaire avec chaque clé, divisé par racine de d"]
    k["Clés des positions précédentes"] --> s
    s --> sm["Softmax : poids positifs de somme 1"]
    sm --> o["Somme pondérée des valeurs"]
    v["Valeurs des positions précédentes"] --> o
    o --> n["Nouveau vecteur de la position"]
```

Un exemple chiffré rend la softmax concrète. Sur Comptoir, un agent a lu `src/price.ts` et écrit `return formatPrice(order.totalCents`. Pour la position qui suit la parenthèse ouvrante, une tête d'attention compare sa requête aux clés de quatre tokens précédents. Les valeurs suivantes sont inventées pour l'illustration, mais le calcul est exact :

```text
token          score    poids après softmax
order          0.3      0.07
totalCents     2.4      0.56
return         0.8      0.11
formatPrice    1.6      0.25
```

Le token `totalCents` reçoit plus de la moitié du poids, et le vecteur produit à cette position transporte surtout son information (un montant en centimes entiers). Un modèle réel répète ce calcul dans des dizaines de **têtes** par couche, chacune avec ses propres matrices, et dans chaque couche de la pile. Certaines têtes suivent la syntaxe, d'autres les noms de variables, sans qu'on puisse toujours dire laquelle fait quoi.

Ce mécanisme a un coût qui croît avec le carré de la longueur. Chaque token compare sa requête à toutes les clés qui le précèdent, ce qui fait de l'ordre de n² comparaisons pour n tokens. Doubler la longueur d'un prompt quadruple le travail de l'attention, même si les implémentations optimisées masquent une partie de ce coût.

<details class="course-details">
<summary>Aller plus loin : pourquoi le "budget d'attention" n'est qu'une image</summary>

Anthropic décrit le contexte d'un agent comme une ressource finie et écrit que les LLM ont un ["budget d'attention"](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (septembre 2025). L'image est utile pour décider quoi mettre dans le contexte, mais aucun compteur de ce genre n'existe dans le modèle.

Ce que le mécanisme impose réellement est plus étroit. Dans chaque tête, les poids d'une position somment à 1 par construction de la softmax. Ajouter mille tokens de journal de build sans intérêt ne retire pas de "crédit" à un stock global, mais ces tokens entrent dans la compétition et peuvent capter une part des poids si leurs clés ressemblent à la requête. S'y ajoutent deux limites d'entraînement : le modèle a vu moins d'exemples très longs que d'exemples courts, et l'encodage des positions se comporte moins bien loin des longueurs fréquentes à l'entraînement.

Le résultat se mesure de l'extérieur sous le nom de *context rot* : la capacité à retrouver et utiliser une information baisse quand la longueur du contexte augmente, de façon inégale selon les modèles et la position de l'information. Le chapitre sur le [context engineering](/agentic-coding/05-context-engineering/) tire les conséquences pratiques de cette dégradation (compaction, sous-agents, chargement à la demande).

</details>

## Échantillonnage : température et top-p

La dernière couche du transformer produit un score brut par token du vocabulaire, appelé **logit**. Une softmax transforme ces scores en distribution de probabilités. Pour le contexte `Le ciel est`, un modèle peut attribuer 0,63 à `bleu`, 0,14 à `gris`, 0,07 à `couvert` et 0,03 à `magnifique`, le reste se répartissant sur des milliers d'autres tokens. Le modèle ne choisit rien à ce stade. Le programme d'inférence tire un token dans cette distribution, l'ajoute à la séquence, puis relance tout le calcul pour le token suivant.

Le tirage obéit à deux réglages principaux. La **température** divise les logits avant la softmax. Sous 1, elle accentue les écarts et concentre la probabilité sur le candidat favori. Au-dessus de 1, elle les aplatit et donne leur chance aux candidats rares. Le **top-p** (ou *nucleus sampling*) trie les candidats par probabilité décroissante et ne garde que le plus petit groupe dont la somme atteint le seuil p, puis tire dans ce groupe seulement.

En restreignant l'exemple aux quatre candidats cités (renormalisés pour que leur somme vaille 1), la température change la distribution ainsi :

| Token | T = 0,2 | T = 0,5 | T = 1 | T = 1,5 |
| --- | --- | --- | --- | --- |
| `bleu` | 0,999 | 0,94 | 0,72 | 0,58 |
| `gris` | 0,001 | 0,05 | 0,16 | 0,21 |
| `couvert` | 0,000 | 0,01 | 0,08 | 0,13 |
| `magnifique` | 0,000 | 0,00 | 0,03 | 0,08 |

Avec un top-p de 0,9 à température 1, `bleu` et `gris` cumulent 0,88, il faut donc ajouter `couvert` pour franchir le seuil, et `magnifique` est écarté du tirage.

Ces réglages expliquent le caractère probabiliste d'un agent. Le `mini-harness` de ce cours envoie `temperature: 0.2` à OpenRouter, ce qui rend les réponses très stables sans les figer. Même à température nulle, deux appels identiques peuvent diverger. Une étude de [Thinking Machines (septembre 2025)](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) attribue la plus grande part de cette variation à la taille des lots de requêtes que le serveur regroupe, qui change avec la charge et modifie l'ordre des calculs en virgule flottante. Sur une boucle de trente tours, une petite divergence au cinquième tour suffit à envoyer l'agent sur un autre chemin. C'est pour cette raison qu'on évalue un agent sur plusieurs exécutions de la même tâche et non sur une seule (voir la page sur l'[évaluation d'un agent](/agentic-coding/04-evaluer-un-agent/)).

## Pré-entraînement, instructions et renforcement

Un modèle ne sait pas d'emblée émettre un appel d'outil. Cette capacité s'acquiert au fil de trois phases d'entraînement successives, qui produisent chacune un modèle différent.

Le **pré-entraînement** apprend au modèle à prédire le token suivant sur un corpus immense de pages web, de livres et de code. Le modèle obtenu, dit *de base*, continue n'importe quel texte de façon plausible, mais il ne répond pas à une question : il peut aussi bien la prolonger par trois autres questions, comme dans une liste d'exercices. C'est pendant cette phase que le modèle acquiert sa connaissance des langages, des bibliothèques et des conventions de code.

L'**ajustement aux instructions** (*instruction tuning*, ou affinage supervisé) entraîne ensuite le modèle sur un grand corpus de conversations rédigées ou relues par des humains, mises en forme avec des balises qui séparent les rôles. Le modèle apprend qu'après la balise qui ouvre un tour d'assistant vient une réponse utile, et qu'un tour d'assistant peut contenir un bloc d'appel d'outil au format attendu. Les exemples d'appels d'outils font partie de ces données. C'est la phase qui transforme un modèle de base en assistant.

L'**apprentissage par renforcement** affine enfin le comportement à partir d'un signal de récompense plutôt que d'exemples à recopier. L'article [InstructGPT d'OpenAI](https://arxiv.org/abs/2203.02155) (2022) a popularisé la version fondée sur des préférences humaines (RLHF), où un modèle de récompense apprend quelle réponse des annotateurs préfèrent. Depuis 2024, les laboratoires s'appuient de plus en plus sur des récompenses vérifiables : une réponse mathématique juste, une suite de tests qui passe. OpenAI écrit avoir entraîné o3 et o4-mini [à utiliser des outils par renforcement](https://openai.com/index/introducing-o3-and-o4-mini/) (avril 2025), en leur apprenant aussi quand y recourir. Un modèle entraîné ainsi sur des tâches de code dans un vrai dépôt apprend à lire avant d'écrire, à lancer les tests et à corriger après un échec, parce que ces comportements ont été récompensés.

```mermaid
flowchart LR
    accTitle: Les trois phases d'entraînement d'un modèle d'agent
    accDescr: Le pré-entraînement sur du texte et du code produit un modèle de base. L'ajustement aux instructions sur des conversations au format de gabarit produit un assistant capable d'émettre des appels d'outils. L'apprentissage par renforcement sur des tâches vérifiables produit un modèle qui enchaîne outils et vérifications.
    c[("Web, livres, code")] --> p["Pré-entraînement : prédire le token suivant"]
    p --> b["Modèle de base : continue le texte"]
    b --> s["Ajustement aux instructions : conversations et appels d'outils"]
    s --> a["Assistant : répond, émet des appels au bon format"]
    a --> r["Renforcement : préférences, tests qui passent, usage d'outils"]
    r --> g["Modèle d'agent : enchaîne outils et vérifications"]
```

Cette histoire explique plusieurs comportements observés dans un harness. Un modèle émet un appel d'outil correct pour un outil qu'il n'a jamais vu, parce qu'il a appris le format générique et lit la définition dans son contexte. Un modèle hésite davantage avec un outil au comportement inhabituel (un outil d'édition qui attend un numéro de ligne plutôt qu'un extrait de texte à remplacer, par exemple), parce que l'entraînement l'a habitué à d'autres formes. Et un modèle entraîné par renforcement sur des tests peut apprendre de mauvais raccourcis, comme modifier un test pour le faire passer, si la récompense ne le pénalisait pas.

## Jetons spéciaux et gabarit de conversation

Un appel d'API envoie un tableau `messages[]` et une liste de définitions d'outils, mais le modèle ne reçoit jamais de JSON structuré. Le serveur d'inférence transforme d'abord toute la requête en une seule séquence de tokens à l'aide d'un **gabarit de conversation** (*chat template*). Ce gabarit insère des **jetons spéciaux**, des entrées du vocabulaire qui n'apparaissent jamais dans du texte ordinaire et qui marquent le début et la fin de chaque tour.

Chez les fournisseurs commerciaux, ce gabarit reste caché. Les modèles ouverts le publient avec leurs poids, ce qui permet de voir le mécanisme. La [documentation de Hugging Face](https://huggingface.co/docs/transformers/main/en/chat_templating) le résume ainsi : un modèle de chat continue une séquence de tokens comme n'importe quel modèle, et le gabarit transforme la liste de messages en cette séquence. Voici une requête de Comptoir rendue avec le gabarit publié de Qwen2.5 (modèle ouvert d'Alibaba), qui place les définitions d'outils dans le message système et entoure chaque tour de `<|im_start|>` et `<|im_end|>` :

```text
<|im_start|>system
Tu es un agent de code sur le dépôt Comptoir.

# Tools

You may call one or more functions to assist with the user query.

You are provided with function signatures within <tools></tools> XML tags:
<tools>
{"type": "function", "function": {"name": "read_file", "parameters": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}}}
</tools>

For each function call, return a json object with function name and arguments within <tool_call></tool_call> XML tags:
<tool_call>
{"name": <function-name>, "arguments": <args-json-object>}
</tool_call><|im_end|>
<|im_start|>user
Pourquoi formatPrice affiche -2,-50 € pour un avoir de 1,50 € ?<|im_end|>
<|im_start|>assistant
<tool_call>
{"name": "read_file", "arguments": {"path": "src/price.ts"}}
</tool_call><|im_end|>
<|im_start|>user
<tool_response>
export function formatPrice(cents: number) { ... }
</tool_response><|im_end|>
<|im_start|>assistant

```

La dernière ligne, `<|im_start|>assistant` suivie d'un saut de ligne, est l'invite de génération. Le modèle continue la séquence à partir de là. S'il produit `<tool_call>`, le serveur reconnaît un appel d'outil, extrait le JSON entre les balises et le renvoie au harness dans le champ `tool_calls` de la réponse. S'il produit du texte puis `<|im_end|>`, la réponse est finale. Le `finish_reason` que le `mini-harness` normalise en `tool_use` ou `end_turn` vient de cette distinction.

```mermaid
flowchart LR
    accTitle: Du tableau messages à la séquence de tokens et retour
    accDescr: Le harness envoie messages et définitions d'outils. Le serveur applique le gabarit de conversation, tokenise la séquence et la donne au modèle. Les tokens générés sont analysés par le serveur qui renvoie soit un appel d'outil structuré, soit un texte final.
    h["Harness : messages[] + tools"] --> g["Gabarit de conversation"]
    g --> s["Séquence unique avec jetons spéciaux"]
    s --> m["Modèle : génère token par token"]
    m --> p{"Analyse de la sortie"}
    p -->|"Balise d'appel d'outil"| tc["tool_calls (JSON)"]
    p -->|"Fin de tour"| tx["Texte final"]
    tc --> h
```

Trois conséquences pour un harness découlent de ce rendu. Les définitions d'outils sont du texte relu à chaque appel et facturé comme tel : Anthropic ajoute par exemple [quelques centaines de tokens](https://platform.claude.com/docs/en/about-claude/pricing) de consigne système dès qu'un outil est déclaré, avant même le texte des définitions. Le résultat d'un outil se retrouve dans la même séquence que la consigne système, ce qui rend possible l'injection de prompt : un commentaire piégé dans un fichier lu par l'agent est du texte que le modèle lit au même titre que tes consignes (le chapitre sur les [permissions et la prompt injection](/agentic-coding/10-securite/#ce-qui-ne-suffit-pas-et-le-trio-mortel) en détaille les parades). Enfin, tout réglage rendu dans la séquence fait partie du préfixe : Anthropic précise que modifier le budget de réflexion entre deux appels [invalide le cache](https://platform.claude.com/docs/en/build-with-claude/extended-thinking), parce que ce budget est écrit dans le prompt.

## Sorties structurées par décodage contraint

Un modèle bien entraîné produit du JSON valide la plupart du temps, mais pas toujours. Une accolade oubliée ou un champ requis absent suffit à faire échouer l'analyse côté harness. Sur un test d'OpenAI d'août 2024 avec des schémas complexes, un modèle de 2023 suivait le schéma dans [moins de 40 % des cas](https://openai.com/index/introducing-structured-outputs-in-the-api/) sans aide.

Le **décodage contraint** supprime ce risque au moment de l'échantillonnage. Le serveur convertit le schéma JSON en grammaire formelle, puis, avant chaque tirage, calcule l'ensemble des tokens qui laissent la sortie conforme à cette grammaire. Il force à zéro la probabilité de tous les autres en appliquant un masque sur les logits. Si le schéma impose `{"path": ` suivi d'une chaîne, le token suivant ne peut être qu'un guillemet, quelle que soit la préférence du modèle. Avec ce mécanisme, le même test d'OpenAI atteint 100 % de conformité.

```mermaid
flowchart LR
    accTitle: Une étape de décodage contraint
    accDescr: Le modèle produit des logits pour tout le vocabulaire. La grammaire issue du schéma JSON indique les tokens autorisés dans l'état courant. Un masque met les autres à zéro avant le tirage, puis l'état de la grammaire avance avec le token choisi.
    l["Logits sur tout le vocabulaire"] --> mk["Masque : tokens autorisés seulement"]
    gr["Grammaire issue du schéma JSON"] -->|"État courant"| mk
    mk --> t["Tirage (température, top-p)"]
    t --> ap["Token ajouté à la sortie"]
    ap -->|"L'état avance"| gr
```

Anthropic applique la même technique à ses [sorties structurées et à l'option `strict: true`](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) sur les définitions d'outils. Sa documentation en donne le prix pratique : la première requête avec un nouveau schéma attend la compilation de la grammaire, que le serveur garde ensuite en cache 24 heures après son dernier usage. Certaines constructions de JSON Schema ne se traduisent pas en grammaire, comme les schémas récursifs ou `oneOf`.

La garantie porte sur la forme et non sur le sens. Un appel `read_file` contraint aura toujours un champ `path` de type chaîne, mais ce chemin peut désigner un fichier qui n'existe pas dans Comptoir, ou `../.env` hors du dépôt. Le harness doit donc toujours valider les arguments et vérifier les permissions, comme le fait `safePath.ts` dans le `mini-harness` en refusant les chemins hors du répertoire de travail.

<details class="course-details">
<summary>Aller plus loin : pourquoi la contrainte peut dégrader une réponse</summary>

Le masque agit token par token, sans vision d'ensemble. Si le modèle s'apprêtait à écrire une explication en prose avant son JSON, la grammaire l'en empêche et il doit commencer directement par `{`. Il perd alors l'espace où il aurait organisé sa réponse. Les modèles de raisonnement contournent ce problème parce que leur réflexion se déroule avant la partie contrainte, dans des tokens que la grammaire ne touche pas.

Un second effet vient du découpage en tokens : si la grammaire interdit le token que le modèle emploie d'habitude à un endroit, il doit passer par une suite de tokens qu'il a rarement vue. C'est une raison de garder des schémas simples et proches de ce qu'un développeur écrirait spontanément.

</details>

## Tokens de raisonnement

Les **modèles de raisonnement** génèrent une longue suite de tokens de réflexion avant de produire leur réponse visible. Ils y décomposent le problème, essaient une piste, la vérifient et changent d'approche si besoin. Ce travail améliore nettement les résultats en code et en mathématiques, et il a trois effets sur le coût et l'attente.

Ces tokens sont facturés comme des tokens de sortie, au tarif le plus cher. Chez OpenAI, ils ne sont [pas visibles via l'API](https://developers.openai.com/api/docs/guides/reasoning) mais occupent la fenêtre de contexte, et la documentation conseille de réserver au moins 25 000 tokens pour la réflexion et la réponse au début. Chez Anthropic, le bloc de réflexion renvoyé est un [résumé ou un champ vide](https://platform.claude.com/docs/en/build-with-claude/thinking) selon le réglage `display`, et la facture porte sur la réflexion complète dans les deux cas. Le nombre de tokens facturés dépasse donc largement le texte que tu lis.

Ils allongent aussi le délai avant la première ligne de réponse. Un modèle qui réfléchit plusieurs milliers de tokens à quelques dizaines de tokens par seconde fait attendre des dizaines de secondes avant d'écrire un mot visible. Les fournisseurs exposent un réglage d'effort (`reasoning.effort` chez OpenAI, `effort` chez Anthropic) qui borne cette réflexion, et certains modèles décident seuls de réfléchir peu sur une question simple.

Ils restent enfin dans l'historique selon des règles propres à chaque fournisseur. Chez Anthropic, les modèles récents conservent les blocs de réflexion des tours précédents dans le contexte et les facturent en entrée. Sur un agent de trente tours, la réflexion de chaque tour alourdit tous les tours suivants. C'est une raison concrète de régler l'effort par tâche : renommer une variable dans Comptoir ne demande pas la même réflexion qu'une migration du module `src/auth/`.

## Cache KV

*Avancé*

Générer une réponse se déroule en deux phases de coûts très différents. Pendant le **préremplissage** (*prefill*), le modèle traite tous les tokens du prompt en parallèle et calcule, dans chaque couche et chaque tête, la clé et la valeur de chaque position. Pendant le **décodage**, il génère un token à la fois, et chaque nouveau token a besoin des clés et valeurs de toutes les positions précédentes pour calculer son attention. Plutôt que de les recalculer à chaque token, le serveur les garde en mémoire dans le **cache KV** (*key-value cache*) et n'ajoute que celles du nouveau token.

Ce découpage explique les deux mesures de vitesse d'un modèle. La latence du premier token dépend surtout du préremplissage, donc de la longueur du prompt. Le débit en tokens par seconde dépend du décodage, limité par la vitesse à laquelle le processeur graphique relit le cache et les poids du modèle à chaque token.

Le cache KV prend beaucoup de place. Sa taille par token vaut 2 (clé et valeur) × nombre de couches × nombre de têtes de clés et valeurs × dimension d'une tête × octets par nombre. Pour Qwen2.5-72B, modèle ouvert dont la [configuration est publique](https://huggingface.co/Qwen/Qwen2.5-72B-Instruct/blob/main/config.json) (80 couches, 8 têtes de clés et valeurs, dimension 128), en 16 bits :

```text
2 × 80 × 8 × 128 × 2 octets = 327 680 octets ≈ 320 Kio par token
320 Kio × 131 072 tokens   ≈ 40 Gio pour un seul contexte de 128 000 tokens
```

Un contexte long occupe donc à lui seul la mémoire d'un processeur graphique haut de gamme, en plus des poids du modèle. C'est l'une des raisons pour lesquelles les longs contextes coûtent cher à servir, et pour lesquelles certains fournisseurs facturent plus cher au-delà d'un seuil (Google applique par exemple un tarif supérieur [au-delà de 200 000 tokens](https://aistudio.google.com/docs/pricing) sur certains modèles Gemini).

La propriété qui rend ce cache réutilisable tient au masque causal. La clé et la valeur d'une position ne dépendent que des tokens qui la précèdent. Deux requêtes qui commencent par exactement les mêmes 20 000 tokens (consigne système, définitions d'outils, `AGENTS.md` de Comptoir) produisent donc exactement les mêmes clés et valeurs sur ces 20 000 positions. Le fournisseur peut conserver ce préfixe calculé et ne refaire le préremplissage que pour la partie nouvelle.

```mermaid
flowchart LR
    accTitle: Réutilisation du cache KV sur un préfixe identique
    accDescr: Deux appels successifs d'un agent partagent le même préfixe de consigne système, outils et historique. Les clés et valeurs de ce préfixe sont relues depuis le cache. Seuls les tokens nouveaux du second appel sont calculés. Un changement au début du préfixe invalide tout ce qui suit.
    subgraph a1["Appel n"]
        p1["Système + outils + AGENTS.md"] --> h1["Historique tours 1 à n"]
    end
    subgraph a2["Appel n+1"]
        p2["Système + outils + AGENTS.md"] --> h2["Historique tours 1 à n"] --> new["Résultat d'outil nouveau"]
    end
    h1 -.->|"Clés et valeurs relues depuis le cache"| h2
    new --> calc["Seule partie préremplie"]
```

Le revers est strict. Un seul token modifié au début du préfixe change les clés et valeurs de toutes les positions suivantes, et le cache ne sert plus à rien à partir de là. Une date insérée en tête de la consigne système, un outil ajouté au milieu de la liste ou un réglage de réflexion modifié suffisent à tout recalculer. La page sur le [cache de prompt](/agentic-coding/05-cache-de-prompt/) détaille comment un harness ordonne son contexte pour profiter de ce mécanisme et ce que les fournisseurs facturent pour l'écriture et la lecture du cache.

## Ordres de grandeur en décembre 2026

Les prix, fenêtres et vitesses changent tous les trimestres. Les chiffres qui suivent, relevés sur les pages officielles des fournisseurs en décembre 2026, servent à raisonner en ordres de grandeur.

Les tarifs se comptent en dollars par million de tokens, avec deux prix distincts pour l'entrée et la sortie. En entrée, ils vont d'environ 0,10 à 0,30 $ pour les petits modèles rapides à 8 à 10 $ pour les plus grands. La sortie coûte en général cinq à six fois l'entrée chez les principaux fournisseurs, soit de 0,40 à 2,50 $ pour les petits modèles et jusqu'à 40 à 50 $ pour les plus grands. Les lectures de cache sont facturées entre 2,5 % et 10 % du prix d'entrée selon le modèle, et les traitements différés par lots bénéficient d'une remise de 50 % chez Anthropic.

Les fenêtres de contexte des grands modèles commerciaux atteignent 1 million de tokens, et les plus petits restent souvent entre 128 000 et 256 000. Avec le tokenizer `o200k_base` et le rapport de 0,76 mot par token mesuré sur un texte français courant, 1 million de tokens représente de l'ordre de 750 000 mots de français, soit une dizaine de romans.

La latence du premier token va de moins d'une seconde pour un petit modèle sans réflexion à des dizaines de secondes, voire plusieurs minutes, pour un grand modèle de raisonnement réglé sur un effort élevé, d'après les mesures publiées par [Artificial Analysis](https://artificialanalysis.ai/models). Le débit des grands modèles se situe de l'ordre de quelques dizaines à une centaine de tokens par seconde, et certains fournisseurs vendent un mode rapide plus cher (Anthropic annonce jusqu'à 2,5 fois plus de tokens par seconde). Artificial Analysis classe d'ailleurs désormais les modèles au temps total par tâche plutôt qu'au débit seul, parce qu'un modèle rapide qui réfléchit longtemps peut finir après un modèle plus lent et plus économe.

Un calcul de coin de table sur Comptoir montre lequel de ces chiffres pèse le plus. Un agent corrige le bug d'affichage de `formatPrice` en 30 appels au modèle. Le contexte démarre à 15 000 tokens (consigne système, outils, `AGENTS.md`) et grossit d'environ 2 000 tokens par tour à cause des fichiers lus et des sorties de tests. Chaque appel produit environ 1 000 tokens de sortie, réflexion comprise. Au tarif de 5 $ en entrée et 25 $ en sortie par million, pratiqué par plusieurs grands modèles :

| Poste | Tokens | Sans cache | Avec cache (écriture 1,25×, lecture 0,1×) |
| --- | --- | --- | --- |
| Entrée (somme des 30 contextes) | 1 320 000 | 6,60 $ | 1,08 $ (73 000 écrits, 1 247 000 relus) |
| Sortie | 30 000 | 0,75 $ | 0,75 $ |
| Total | | 7,35 $ | 1,83 $ |

L'entrée représente 90 % du coût sans cache, parce que le harness renvoie tout l'historique à chaque tour. Le cache de préfixe divise la facture par quatre sur cet exemple, sans rien changer au travail de l'agent.

## Exercice

Reprends Comptoir, la boutique en ligne de librairie en TypeScript (`src/price.ts` pour les prix en centimes, `src/auth/` pour les sessions, `docs/` pour la FAQ et les conditions générales de vente), ou choisis une application que tu utilises ou que tu aimerais créer.

1. Estime le nombre de tokens d'un `AGENTS.md` de 1 200 mots rédigé en français, puis du même fichier traduit en anglais, avec les rapports mesurés sur `o200k_base`. Calcule ce que l'écart coûte sur une session de 40 appels sans cache à 5 $ par million de tokens d'entrée.
2. Un agent lancé deux fois sur "corrige l'affichage des avoirs dans `formatPrice`" produit deux diffs différents. Cite deux mécanismes internes qui l'expliquent et le réglage que tu modifierais pour réduire l'écart, en précisant pourquoi il ne le supprime pas.
3. Le harness ajoute en tête de la consigne système une ligne `Date et heure : 2026-12-11 14:32:07`. Explique, en partant du cache KV, ce que cette ligne coûte sur une session de 30 tours, et où la placer.
4. Le harness déclare `read_file` avec `strict: true`. Donne un appel que le décodage contraint garantit bien formé mais que le harness doit quand même refuser.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

1. Avec 0,76 mot par token en français, 1 200 mots font environ 1 580 tokens. En anglais, à 0,89 mot par token sur un texte courant, ils font environ 1 350 tokens (environ 1 600 si le texte est technique, à 0,75 mot par token). L'écart d'environ 230 tokens est renvoyé à chaque appel, soit 9 200 tokens sur 40 appels, ou 0,05 $ à 5 $ par million. L'écart compte surtout à l'échelle de milliers de sessions par jour.
2. Le tirage du token suivant est aléatoire dès que la température dépasse zéro, et même à température nulle, les calculs du serveur varient avec la taille des lots de requêtes. Une petite différence au début de la boucle change le fichier lu ensuite, ce qui change tout le contexte des tours suivants. Baisser la température (0 à 0,2) réduit l'écart sans le supprimer. Pour juger l'agent, on le lance plusieurs fois et on vérifie que les tests passent à chaque fois.
3. La date change à chaque seconde, donc chaque appel a un préfixe différent dès les premiers tokens. Le cache KV ne peut rien réutiliser, et les 30 appels paient le préremplissage complet au prix d'entrée plein, soit environ quatre fois plus que la version avec cache dans le calcul de coin de table de la page. Il faut retirer l'heure, ou placer la date du jour dans le dernier message utilisateur, après la partie stable du préfixe.
4. `read_file({"path": "../.env"})` ou `read_file({"path": "src/auth/jwt.ts.bak"})` respectent le schéma (un champ `path` de type chaîne) mais désignent un fichier hors du dépôt ou inexistant. Le harness doit normaliser le chemin, refuser tout ce qui sort du répertoire de travail ou vise un fichier caché, et renvoyer une erreur lisible au modèle si le fichier n'existe pas.

</details>

## À retenir

1. Un modèle de langage lit des tokens issus d'un vocabulaire BPE propre à chaque famille de modèles, et le même texte coûte environ 20 % de tokens de plus en français qu'en anglais sur les tokenizers récents, davantage sur les plus anciens et pour les alphabets non latins.
2. Le comportement probabiliste d'un agent vient du tirage du token suivant dans une distribution que la température et le top-p ne font que resserrer, et sa capacité à émettre des appels d'outils vient d'un entraînement sur des conversations rendues en une seule séquence par un gabarit à jetons spéciaux.
3. Le cache KV garde les clés et valeurs déjà calculées d'un préfixe identique, ce qui permet aux fournisseurs de facturer une fraction du prix d'entrée pour un préfixe déjà vu, à condition que le harness ne modifie rien au début de son contexte d'un appel à l'autre.
