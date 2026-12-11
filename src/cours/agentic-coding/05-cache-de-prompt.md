---
title: "Cache de prompt et économie des tokens"
order: 8.5
niveau: approfondissement
publishedAt: "2026-12-11"
updatedAt: "2026-12-11"
---

# Cache de prompt et économie des tokens

**Question du chapitre : pourquoi un agent qui renvoie tout son contexte à chaque tour ne paie-t-il qu'une fraction de ce contexte, et quelles habitudes de construction du prompt préservent cette remise ?**

Un harness renvoie l'intégralité de `messages[]` à chaque appel au modèle, car le modèle ne garde rien d'un appel à l'autre. Sur une session de 12 tours, le [chapitre sur le context engineering](/agentic-coding/05-context-engineering/#un-cout-qui-grandit-plus-vite-que-la-session) arrive à 624 000 tokens d'entrée facturés pour un contexte qui ne dépasse jamais 66 000 tokens. Près de 90 % de ces tokens ont déjà été envoyés au moins une fois, à l'identique. Les fournisseurs de modèles exploitent cette répétition : ils gardent le résultat du calcul de la partie commune et facturent sa relecture une fraction du prix normal. Ce mécanisme s'appelle le **cache de prompt** (*prompt caching*). Il ne change rien à ce que voit le modèle, mais il change la facture, la latence et la façon dont un harness doit construire ses requêtes.

## Ce que le fournisseur met en cache

Quand un modèle reçoit une requête, il traite d'abord tous les tokens d'entrée en une passe appelée *prefill*, puis génère la réponse token par token. Pendant le prefill, chaque couche du transformer calcule pour chaque token deux vecteurs, une clé (*key*) et une valeur (*value*), que le mécanisme d'attention consulte ensuite pour produire chaque nouveau token. L'ensemble de ces vecteurs forme le **cache KV** (*key-value cache*). Le fonctionnement interne du modèle est détaillé dans la page [sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/).

Le point qui rend le cache de prompt possible tient à l'attention causale : la clé et la valeur du token numéro 500 ne dépendent que des tokens 1 à 500. Si deux requêtes commencent par les mêmes 30 000 tokens, exactement dans le même ordre, leurs 30 000 premières paires clé-valeur sont identiques. Le fournisseur peut donc conserver ce cache KV après la première requête et le réutiliser pour la seconde. Seuls les tokens qui suivent la partie commune passent par le prefill.

Cette mécanique impose une règle simple et stricte : le cache fonctionne par **préfixe exact**. La documentation d'Anthropic exige des segments "100 % identiques" jusqu'au point de cache. Un seul token différent en position 200 invalide tout ce qui suit la position 200, même si les 60 000 tokens suivants n'ont pas bougé. Il n'existe pas de cache par fichier ou par bloc indépendant. Un résultat d'outil identique, placé après un changement, est recalculé.

```mermaid
flowchart TB
    accTitle: Le préfixe réutilisé d'un appel à l'autre
    accDescr: Trois appels successifs d'une session d'agent. Chaque appel reprend à l'identique tout le contenu de l'appel précédent et ajoute un résultat d'outil à la fin. Le fournisseur lit en cache la partie commune et ne calcule que le dernier bloc, qu'il écrit en cache pour l'appel suivant.
    subgraph A1["Appel 1"]
        direction LR
        p1["Prompt système, outils, AGENTS.md<br/>30 000 tokens<br/>écrits en cache"]
    end
    subgraph A2["Appel 2"]
        direction LR
        p2["Préfixe fixe<br/>30 000 tokens<br/>lus en cache"] --> r21["Résultat d'outil 1<br/>3 000 tokens<br/>écrits en cache"]
    end
    subgraph A3["Appel 3"]
        direction LR
        p3["Préfixe fixe<br/>lu en cache"] --> r31["Résultat 1<br/>lu en cache"] --> r32["Résultat d'outil 2<br/>3 000 tokens<br/>écrits en cache"]
    end
    A1 --> A2 --> A3
    classDef lu fill:#def2df,stroke:#376c3b,color:#202020
    classDef ecrit fill:#fff2b3,stroke:#6b5b24,color:#202020
    class p2,p3,r31 lu
    class p1,r21,r32 ecrit
```

Le gain se mesure de deux façons. Le prix d'abord : un token lu en cache coûte en général un dixième d'un token d'entrée normal. La latence ensuite : le fournisseur saute le calcul du préfixe, donc le premier token de la réponse arrive plus tôt, et l'écart grandit avec la taille du contexte. Le cache a aussi ses limites. Il est propre à une organisation (deux clients ne partagent jamais leurs caches) et propre à un modèle : changer de modèle en cours de session repart de zéro, même si le contenu envoyé est identique.

<details class="course-details">
<summary>Aller plus loin : pourquoi le cache expire au bout de quelques minutes</summary>

Le cache KV occupe beaucoup de mémoire. La page [sous le capot d'un LLM](/agentic-coding/01-sous-le-capot-llm/#cache-kv) détaille le calcul pour un modèle ouvert de 70 milliards de paramètres : environ 320 Kio par token. Les 63 000 tokens de préfixe d'un appel en fin de session représentent donc près de 20 Gio de cache KV, pour un seul utilisateur.

Cette mémoire se trouve d'abord sur les GPU qui servent le modèle, la ressource la plus chère du centre de données. Un fournisseur ne peut pas la garder indéfiniment pour chaque conversation en attente. Il évince les entrées inactives, ou les déplace vers une mémoire plus lente et moins chère. La durée de vie affichée (5 minutes, 30 minutes, 1 heure, 24 heures selon les offres) est le contrat qui encadre cette éviction. Le supplément facturé à l'écriture chez certains fournisseurs se comprend dans cette logique : il paie le stockage d'un état qui n'existait pas avant la requête.

Les modèles fermés ne publient pas leur architecture, mais l'ordre de grandeur reste le même : des centaines de kilo-octets par token, des gigaoctets par conversation longue.

</details>

## Trois fournisseurs, trois contrats

Tous les grands fournisseurs proposent un cache de prompt, mais ils ne l'exposent pas de la même façon. Les règles et les prix décrits ici sont ceux des documentations d'Anthropic, d'OpenAI et de Google en décembre 2026. Ils changent souvent, et les noms de modèles encore plus vite : vérifie la page de tarifs du fournisseur avant de fonder un budget sur ces chiffres.

### Anthropic : points de cache explicites et durée de vie choisie

L'API d'Anthropic ne met en cache que ce que la requête lui demande de mettre en cache. Le harness place un marqueur `cache_control` sur un bloc du prompt : c'est un **point de cache** (*cache breakpoint*). Tout ce qui précède ce point, dans l'ordre `tools`, puis `system`, puis `messages`, forme le préfixe mis en cache. Une requête peut porter jusqu'à quatre points de cache. Un mode automatique existe aussi : un seul `cache_control` au niveau de la requête, et l'API place le point sur le dernier bloc puis le déplace à mesure que la conversation grandit.

```json
{
  "model": "<identifiant du modèle>",
  "max_tokens": 4096,
  "cache_control": { "type": "ephemeral" },
  "system": "Tu travailles sur Comptoir, la boutique en ligne d'une librairie...",
  "messages": [{ "role": "user", "content": "Le test de formatPrice échoue, corrige-le." }]
}
```

Pour retrouver une entrée existante, l'API remonte au plus 20 blocs en arrière depuis chaque point de cache. Une entrée n'existe que si une requête précédente l'a écrite à son propre point de cache. Le marqueur se place donc sur le dernier bloc qui reste identique d'une requête à l'autre, jamais sur un bloc qui contient un horodatage.

La durée de vie (**TTL**, *time to live*) par défaut est de 5 minutes, et chaque lecture la remet à zéro sans frais. Une option `"ttl": "1h"` porte cette durée à une heure. Les prix s'expriment en multiples du prix d'entrée normal : l'écriture coûte 1,25 fois ce prix pour 5 minutes et 2 fois pour une heure, la lecture 0,1 fois sur la plupart des modèles, et jusqu'à 0,05 ou 0,025 fois sur les modèles les plus récents. L'écriture à 5 minutes est donc rentable dès la première relecture, l'écriture à une heure dès la deuxième. Un prompt trop court n'est pas mis en cache, sans erreur : le seuil va de 512 à 4 096 tokens selon le modèle.

### OpenAI : cache automatique

OpenAI active le cache par défaut, sans marqueur à poser. Toute requête dont le préfixe dépasse 1 024 tokens est éligible. Les tokens lus en cache sont facturés 0,1 fois le prix d'entrée, 0,05 fois sur certains modèles récents. Sur les modèles antérieurs à la génération la plus récente, l'écriture ne coûte rien de plus, et l'entrée reste en mémoire 5 à 10 minutes d'inactivité, jusqu'à une heure, ou jusqu'à 24 heures avec l'option de rétention étendue. Les modèles les plus récents introduisent une écriture facturée 1,25 fois le prix d'entrée pour une durée de 30 minutes, et 2,5 fois pour 12 heures sur l'API Responses.

Comme rien n'est déclaré, la réussite du cache dépend du routage. OpenAI envoie la requête vers une machine choisie à partir d'un hachage du début du prompt (définitions d'outils comprises) et d'un paramètre facultatif `prompt_cache_key`. Une même clé aide les requêtes d'une même conversation à retomber sur la même machine, dans la limite d'environ 15 requêtes par minute et par clé, au-delà desquelles une partie du trafic part ailleurs et rate le cache.

### Google : cache implicite et caches explicites

L'API Gemini combine deux mécanismes. Le cache **implicite** est actif par défaut depuis Gemini 2.5. Il s'applique à partir de 2 048 à 4 096 tokens selon le modèle, avec une remise de 90 % à 95 % sur les tokens relus. Google le présente comme opportuniste : aucune durée de rétention ni aucune économie n'est garantie. Le cache **explicite** crée un objet de cache par l'API, avec une durée de vie choisie (une heure par défaut), et facture son stockage à l'heure en plus des tokens. Il convient à un gros document de référence relu par de nombreuses requêtes, moins à une conversation d'agent qui change à chaque tour.

### Comparer les trois contrats d'un coup d'œil

| | Anthropic | OpenAI | Google (Gemini) |
| --- | --- | --- | --- |
| Activation | Marqueur `cache_control` (explicite ou automatique) | Automatique | Implicite automatique, explicite par objet de cache |
| Taille minimale | 512 à 4 096 tokens selon le modèle | 1 024 tokens | 2 048 à 4 096 tokens selon le modèle |
| Prix de lecture | 0,1 × l'entrée (0,05 × ou 0,025 × sur certains modèles) | 0,1 × l'entrée (0,05 × sur certains modèles) | 0,1 × à 0,05 × l'entrée |
| Prix d'écriture | 1,25 × (5 min) ou 2 × (1 h) | Gratuit sur les anciens modèles, 1,25 × (30 min) ou 2,5 × (12 h) sur les plus récents | Gratuit en implicite, stockage horaire en explicite |
| Durée de vie | 5 min ou 1 h, prolongée à chaque lecture | 5 à 10 min, jusqu'à 24 h selon l'option | Sans garantie en implicite, 1 h par défaut en explicite |

## Le contexte en ajout seul

Un préfixe exact se casse facilement. Yichao Ji, de l'équipe de l'agent Manus, en tire la règle centrale de son article ["Context Engineering for AI Agents: Lessons from Building Manus"](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) (juillet 2025) : le taux de succès du cache KV est selon lui "la métrique la plus importante pour un agent en production". Son argument repose sur deux chiffres. Dans Manus, le rapport entre tokens d'entrée et tokens de sortie est d'environ 100 pour 1, car un agent relit un long contexte pour produire un court appel d'outil. Et avec le modèle d'Anthropic utilisé à l'époque, un million de tokens d'entrée coûtait 3 dollars hors cache contre 0,30 dollar en cache. Sur une facture dominée par l'entrée, un facteur 10 sur l'entrée est presque un facteur 10 sur le total.

La conséquence pratique s'appelle le **contexte en ajout seul** (*append-only context*) : le harness ajoute des messages à la fin de `messages[]` et ne modifie jamais ce qui est déjà envoyé. L'article de Manus en déduit quatre habitudes.

- Garder un début de prompt stable. Un horodatage à la seconde en tête du prompt système change à chaque appel et invalide tout ce qui suit. Une date du jour, si elle est utile, se place à la fin, ou dans un message.
- Ne pas réécrire les actions et observations passées. Raccourcir après coup un vieux résultat d'outil pour gagner de la place casse le préfixe à cet endroit, et tout ce qui le suit est recalculé.
- Sérialiser de façon déterministe. Un objet JSON dont l'ordre des clés varie d'un appel à l'autre produit un texte différent pour un contenu identique, et le cache saute sans que rien de visible n'ait changé.
- Ne pas retirer ni ajouter d'outils en cours de tâche. Les définitions d'outils se trouvent tout au début de la requête. Les modifier invalide l'intégralité du cache. Manus garde la liste complète et contraint plutôt le décodage pour interdire certains outils à certaines étapes (*mask, don't remove*).

L'équipe de Claude Code décrit les mêmes contraintes dans ["Prompt caching is everything"](https://claude.com/blog/lessons-from-building-claude-code-prompt-caching-is-everything) (Thariq Shihipar, avril 2026). Quand une information change en cours de session, Claude Code l'ajoute dans un bloc `<system-reminder>` du message suivant au lieu de modifier le prompt système. Le mode plan, qui limite l'agent à la lecture, ne retire pas les outils d'écriture : il prend la forme de deux outils, `EnterPlanMode` et `ExitPlanMode`, et la liste des définitions ne change jamais. Les nombreux outils MCP sont envoyés sous forme de souches légères, chargées à la demande par une recherche d'outils. L'équipe surveille son taux de succès du cache avec des alertes et traite une chute comme un incident.

```mermaid
flowchart LR
    accTitle: Ce qu'invalide une modification selon sa position
    accDescr: La requête est ordonnée en trois couches, outils, prompt système, puis messages. Modifier les outils invalide les trois couches. Modifier le prompt système invalide le système et les messages. Ajouter un message à la fin laisse toutes les couches existantes en cache.
    tools["Définitions des outils"] --> system["Prompt système<br/>et AGENTS.md"] --> msgs["Historique des messages"] --> fin["Nouveau message<br/>ajouté à la fin"]
    c1(["Outil ajouté ou retiré"]) -.->|"invalide outils, système et messages"| tools
    c2(["Horodatage ou règle modifiée"]) -.->|"invalide système et messages"| system
    c3(["Vieux résultat raccourci"]) -.->|"invalide la suite de l'historique"| msgs
    c4(["Ajout seul"]) -.->|"tout le reste est lu en cache"| fin
```

Sur Comptoir, la boutique en ligne d'une librairie indépendante, la tentation se présente vite. Un harness maison pourrait n'exposer l'outil `refund_order` que lorsque l'agent travaille dans `src/orders/`, pour réduire le risque d'un remboursement accidentel. Chaque entrée ou sortie de ce dossier changerait la liste des outils et ferait payer au prix fort tout le contexte accumulé. La version compatible avec le cache garde `refund_order` dans la liste en permanence et confie le contrôle à une règle de permission du harness, qui refuse l'appel hors du bon contexte (voir [permissions et prompt injection](/agentic-coding/10-securite/#permissions-graduees-et-isolation)). La sécurité repose alors sur ce que le harness accepte d'exécuter, et la liste des outils ne bouge plus.

`mini-harness`, l'outil du cours, respecte ces règles par construction : son prompt système est une constante, sa liste d'outils ne change pas, et la boucle ne fait que `messages.push(...)`. Il passe par OpenRouter et l'API Chat Completions, où le cache des modèles d'OpenAI est automatique et celui des modèles d'Anthropic demande un `cache_control` que le code actuel n'envoie pas.

## Calcul complet : la session de 12 tours

Prenons une session réaliste sur Comptoir. Un agent corrige un test de `formatPrice` qui échoue dans `src/price.ts`. Le préfixe fixe (prompt système, outils, skills, `AGENTS.md`) pèse 30 000 tokens, l'ordre de grandeur mesuré avec la commande `/context` de Claude Code. La mission prend 12 tours d'outils, et chaque tour ajoute 3 000 tokens de résultats. Le premier appel envoie le préfixe seul, puis chaque appel suivant ajoute un résultat : la session compte 13 appels, et l'appel numéro `n` envoie `30 000 + 3 000 × (n − 1)` tokens. On néglige les quelques dizaines de tokens de la demande et des appels d'outils.

Sans cache, chaque appel paie tout ce qu'il envoie :

```text
Préfixe  : 13 × 30 000                        = 390 000 tokens
Outils   : 3 000 × (0 + 1 + 2 + … + 12)       = 234 000 tokens
Total facturé au prix d'entrée normal          = 624 000 tokens
```

Avec un cache qui fonctionne, chaque appel relit tout ce que l'appel précédent a envoyé et n'écrit que le nouveau résultat d'outil. Le premier appel écrit les 30 000 tokens du préfixe. L'appel 2 lit 30 000 tokens et écrit 3 000 tokens. L'appel 13 lit 63 000 tokens et écrit les 3 000 derniers.

```text
Écritures : 30 000 + 12 × 3 000                           =  66 000 tokens
Lectures  : 12 × 30 000 + 3 000 × (0 + 1 + … + 11)        = 558 000 tokens
Contrôle  : 66 000 + 558 000                              = 624 000 tokens
```

Le volume reste identique, seul le tarif change. Pour passer en dollars, l'unité des grilles tarifaires, prenons un prix d'entrée **hypothétique** de 3 $ par million de tokens, et les multiplicateurs d'Anthropic sur un TTL de 5 minutes (écriture à 1,25 fois, lecture à 0,1 fois). Ce prix sert à raisonner. Il ne correspond à aucun modèle précis.

| Scénario | Calcul | Coût de l'entrée |
| --- | --- | --- |
| Sans cache | 624 000 × 3 $ / 1 000 000 | 1,87 $ |
| Avec cache, écritures | 66 000 × 3,75 $ / 1 000 000 | 0,25 $ |
| Avec cache, lectures | 558 000 × 0,30 $ / 1 000 000 | 0,17 $ |
| Avec cache, total | | 0,41 $ |

Le cache divise la facture d'entrée par 4,5, soit une économie de 78 %. L'écart grandit avec la longueur de la session : sur 40 tours, la part lue en cache dépasserait 95 % du volume.

Le calcul suppose que le cache reste chaud. Si le développeur s'absente six minutes avant le dernier appel, le TTL de 5 minutes expire, et l'appel 13 doit réécrire ses 66 000 tokens au tarif d'écriture : `66 000 × 3,75 $ / 1 000 000 = 0,25 $`, autant que toutes les écritures de la session réunies. Le TTL d'une heure évite cette perte mais coûte plus cher à chaque écriture : les 66 000 tokens écrits passent de 0,25 $ à 0,40 $. Il se justifie pour un travail entrecoupé de pauses, pas pour une rafale d'appels rapprochés. Claude Code fait ce choix pour toi : avec un abonnement, dans la limite du forfait, il demande une heure pour la conversation principale et cinq minutes pour le reste.

<details class="course-details">
<summary>Aller plus loin : le détail appel par appel</summary>

| Appel | Tokens envoyés | Lus en cache | Écrits en cache | Coût sans cache | Coût avec cache |
| --- | --- | --- | --- | --- | --- |
| 1 | 30 000 | 0 | 30 000 | 0,090 $ | 0,113 $ |
| 2 | 33 000 | 30 000 | 3 000 | 0,099 $ | 0,020 $ |
| 3 | 36 000 | 33 000 | 3 000 | 0,108 $ | 0,021 $ |
| 7 | 48 000 | 45 000 | 3 000 | 0,144 $ | 0,025 $ |
| 13 | 66 000 | 63 000 | 3 000 | 0,198 $ | 0,030 $ |
| Total des 13 appels | 624 000 | 558 000 | 66 000 | 1,87 $ | 0,41 $ |

Le premier appel coûte plus cher avec cache que sans : 25 % de plus, le prix de l'écriture. Tous les suivants coûtent entre cinq et sept fois moins. Un harness qui n'appelle le modèle qu'une fois par tâche, avec un prompt toujours différent, paierait donc plus cher en activant le cache.

</details>

## Pourquoi la compaction casse le cache

La [compaction](/agentic-coding/05-context-engineering/#compaction) remplace l'historique par un résumé quand le contexte approche de son budget. Pour le cache, c'est une rupture : la nouvelle requête commence par le même prompt système et les mêmes outils, mais la suite est un résumé que le fournisseur n'a jamais vu. La couche des messages repart de zéro et doit être réécrite.

Le coût de la compaction dépend surtout de la façon dont le harness produit le résumé. La version naïve envoie l'historique à un appel séparé, avec un prompt système dédié au résumé et sans outils. Le préfixe diffère dès le premier token, et tout l'historique est facturé au prix normal. À la fin de la session de 12 tours, cela représente 66 000 tokens, soit `66 000 × 3 $ / 1 000 000 = 0,20 $` au prix hypothétique de 3 $ par million, la moitié de la session entière avec cache.

Claude Code procède autrement. La requête de résumé reprend exactement le prompt système, les outils et l'historique de la conversation, puis ajoute la consigne de résumé comme un nouveau message à la fin. Pour l'API, cette requête ressemble à l'appel suivant de la conversation : les 66 000 tokens sont lus en cache pour 0,02 $. Le coût réel se déplace vers la sortie (le résumé lui-même, quelques milliers de tokens au tarif de sortie) et vers l'écriture du nouvel historique, court.

Deux conséquences pratiques en découlent. Une compaction à une pause naturelle, entre deux tâches, coûte moins qu'une compaction automatique déclenchée au milieu d'un travail, car elle n'interrompt pas une série d'appels qui profitaient du cache. Et une compaction lancée au retour d'une longue pause, cache expiré, paie l'historique entier au prix normal. Revenir en arrière dans la conversation (la commande `/rewind` de Claude Code) se comporte mieux : la conversation retombe sur un préfixe déjà en cache au lieu d'en construire un nouveau.

## Tokens de sortie et de raisonnement

Le cache ne réduit que le prix de l'entrée. Les tokens générés par le modèle coûtent plus cher, et le cache n'y change rien. Chez Anthropic, en décembre 2026, un token de sortie coûte cinq fois un token d'entrée sur toute la gamme. L'écart vient du calcul : le prefill traite tous les tokens d'entrée en parallèle, alors que la génération produit un token à la fois, chacun demandant une passe complète du modèle.

Les modèles qui raisonnent ajoutent une deuxième catégorie de sortie. Avant de répondre, ils produisent des **tokens de raisonnement**, invisibles ou résumés selon le fournisseur. La [documentation d'OpenAI](https://developers.openai.com/api/docs/guides/reasoning) précise qu'ils ne sont pas visibles dans l'API, qu'ils occupent la fenêtre de contexte et qu'ils sont facturés comme des tokens de sortie. Le champ `output_tokens_details.reasoning_tokens` en donne le nombre.

Reprenons la session de 12 tours avec un tarif de sortie hypothétique de 15 $ par million, cinq fois l'entrée. Chaque appel produit 300 tokens visibles (un appel d'outil, une explication courte) et 1 500 tokens de raisonnement :

```text
Sortie : 13 × (300 + 1 500) = 23 400 tokens
Coût   : 23 400 × 15 $ / 1 000 000 = 0,35 $
```

Sans cache, la sortie pèse 0,35 $ sur 2,22 $, soit 16 % de la facture. Avec cache, elle pèse 0,35 $ sur 0,76 $, soit 46 %. Une fois le cache en place, le levier suivant n'est plus la taille du contexte mais la quantité de raisonnement. Un niveau d'effort plus bas pour les tâches mécaniques (renommer, formater, relancer un test) réduit la facture davantage que n'importe quel tri du contexte. Changer ce niveau en cours de session a toutefois son propre coût : sur beaucoup de modèles, chaque niveau d'effort a son cache, et le changement fait relire tout l'historique sans remise.

## Abonnement ou facturation à l'API

Un harness de code se paie de deux façons, et le cache n'y joue pas le même rôle.

Avec une clé d'API, chaque token est facturé au tarif public, et tous les calculs de cette page s'appliquent directement. C'est le mode des intégrations continues, des agents déployés pour une équipe et des outils comme `mini-harness`. La facture suit l'usage, le cache se voit dans chaque réponse, et d'autres remises s'ajoutent, comme le traitement par lots d'Anthropic, à moitié prix pour les requêtes qui peuvent attendre.

Avec un abonnement, le développeur paie un forfait mensuel et consomme une allocation d'usage. En décembre 2026, les forfaits Pro et Max d'Anthropic imposent [une limite par session de cinq heures et une limite hebdomadaire](https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan), partagées entre Claude et Claude Code. Si une variable `ANTHROPIC_API_KEY` est définie, Claude Code facture la clé au lieu de l'abonnement, un piège courant. Côté OpenAI, [la page de tarifs de Codex](https://learn.chatgpt.com/docs/pricing) indique que les tâches locales et les tâches dans le cloud puisent dans la même allocation, que le forfait Plus compte par périodes de cinq heures et que des limites hebdomadaires peuvent s'ajouter. Une session ouverte avec une clé d'API y suit le tarif de l'API et ne touche pas à l'allocation.

Le cache compte aussi avec un abonnement, même si aucune facture n'affiche les tokens. Les limites d'usage reflètent ce que la session coûte au fournisseur, et OpenAI cite explicitement le cache parmi les facteurs qui font varier la consommation de deux tâches semblables. Une session qui casse son cache à chaque tour atteint sa limite plus tôt. Pour un développeur seul qui travaille plusieurs heures par jour, l'abonnement reste en général plus prévisible. Pour une équipe qui veut mesurer, plafonner et attribuer les coûts par projet, l'API donne la visibilité que le forfait cache.

## Mesurer le cache avec les champs d'usage

Chaque réponse d'API contient un objet `usage` qui dit combien de tokens ont été lus et écrits en cache. Ces champs sont le seul moyen de savoir si les règles de cette page sont respectées : un cache cassé ne produit aucune erreur, seulement une facture plus lourde.

Chez Anthropic, trois champs se complètent. `cache_read_input_tokens` compte les tokens lus en cache, `cache_creation_input_tokens` ceux qui ont été écrits, et `input_tokens` ne compte que les tokens situés après le dernier point de cache, facturés au prix normal. L'entrée totale est la somme des trois. Le sous-objet `cache_creation` distingue les écritures à 5 minutes (`ephemeral_5m_input_tokens`) et à une heure (`ephemeral_1h_input_tokens`). Si lecture et écriture valent zéro, le prompt n'a pas été mis en cache, souvent parce qu'il est sous la taille minimale.

Chez OpenAI, l'API Responses donne `usage.input_tokens_details.cached_tokens` et, sur les modèles qui facturent l'écriture, `cache_write_tokens`. Chez Google, le champ s'appelle `usage_metadata.cached_content_token_count`. OpenRouter, qu'utilise `mini-harness`, normalise ces informations dans `usage.prompt_tokens_details`, avec `cached_tokens` et `cache_write_tokens`.

Le **taux de succès du cache** se calcule à partir de ces champs : tokens lus en cache divisés par l'entrée totale. Sur la session de 12 tours, il vaut `558 000 / 624 000`, soit 89 %. Sur une conversation d'agent, un taux qui reste sous 50 % après quelques tours signale en général un préfixe instable. Quelques lignes suffisent pour suivre ce taux dans la boucle d'un harness qui passe par OpenRouter :

```ts
// Après chaque appel au modèle, dans la boucle du harness
const u = response.usage;
const lus = u.prompt_tokens_details?.cached_tokens ?? 0;
const ecrits = u.prompt_tokens_details?.cache_write_tokens ?? 0;
console.error(
  `entrée ${u.prompt_tokens} (cache lu ${lus}, écrit ${ecrits}), sortie ${u.completion_tokens}`,
);
```

Si les écritures restent élevées tour après tour, quelque chose change dans le préfixe. Il suffit alors de comparer deux requêtes successives octet par octet pour trouver le premier caractère différent. Dans Claude Code, la commande `/usage` affiche une ligne `Prompt cache (main)` avec le taux de succès de la session, le nombre d'échecs et, quand l'outil l'identifie, la cause probable du dernier échec, par exemple un changement dans les définitions d'outils. Le chapitre sur l'[anatomie d'un harness](/agentic-coding/04-anatomie-harness/#observabilite) montre où brancher ces mesures dans un système d'observabilité.

## Exercice

Une équipe fait tourner un agent maison sur Comptoir, la boutique en ligne d'une librairie indépendante. Les journaux d'usage d'une session de 20 tours montrent que `cache_creation_input_tokens` reste au-dessus de 40 000 à chaque appel. En lisant le code du harness, tu relèves trois choix :

1. Le prompt système commence par `Nous sommes le 2026-12-11 à 14:32:07.`, mis à jour à chaque appel.
2. L'outil `refund_order` n'est ajouté à la liste des outils que lorsque l'agent lit un fichier de `src/orders/`.
3. Pour économiser de la place, le harness remplace tous les résultats d'outils de plus de cinq tours par la mention `[résultat tronqué]`.

Pour chaque choix, explique quelle partie du cache il invalide et à quelle fréquence, puis propose une correction qui garde l'intention de départ. Estime enfin le taux de succès du cache attendu après correction pour une session de 20 tours avec un préfixe de 30 000 tokens et 3 000 tokens par tour. Tu peux aussi faire l'exercice sur une application que tu utilises ou que tu aimerais créer, à partir d'un agent qui l'aiderait au quotidien.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

L'horodatage à la seconde en tête du prompt système change à chaque appel. Comme le système précède tous les messages, il invalide le système et tout l'historique à chaque tour : le cache ne sert plus à rien, sauf pour les définitions d'outils. La correction garde la date du jour sans l'heure, ou l'ajoute dans le dernier message utilisateur, à la fin du préfixe.

L'ajout conditionnel de `refund_order` modifie les définitions d'outils, la toute première couche de la requête. Chaque entrée ou sortie de `src/orders/` invalide l'intégralité du cache, outils, système et historique compris. La correction garde l'outil dans la liste en permanence et confie la restriction au harness, qui refuse l'appel hors de `src/orders/` ou demande une confirmation humaine.

La troncature des vieux résultats réécrit l'historique au niveau du premier résultat remplacé. À chaque tour, un nouveau résultat franchit la limite des cinq tours, donc tout l'historique qui suit ce point est recalculé à chaque appel. La correction tronque les résultats au moment où ils entrent dans le contexte, avec une mention explicite de la coupe, et laisse la compaction gérer l'historique ancien à une pause naturelle.

Après correction, la session envoie 21 appels. Les écritures valent `30 000 + 20 × 3 000 = 90 000` tokens. Les lectures valent `20 × 30 000 + 3 000 × (0 + 1 + … + 19) = 600 000 + 570 000 = 1 170 000` tokens. Le taux de succès attendu est `1 170 000 / 1 260 000`, soit environ 93 %.

</details>

## À retenir

1. Le cache de prompt réutilise le cache KV calculé pour un préfixe exact déjà envoyé, ce qui facture la relecture environ un dixième du prix d'entrée et réduit la latence, mais un seul token modifié invalide tout ce qui le suit.
2. Un harness préserve le cache en construisant un contexte en ajout seul : prompt système et liste d'outils stables pendant toute la session, aucun horodatage en tête, aucune réécriture des messages passés, et une compaction qui reprend le même préfixe que la conversation.
3. Sur une session de 12 tours avec 30 000 tokens de préfixe, le cache divise la facture d'entrée par plus de quatre, après quoi les tokens de sortie et de raisonnement, facturés au tarif plein lors de leur génération, deviennent la principale dépense, que les champs `usage` de chaque réponse permettent de mesurer.
