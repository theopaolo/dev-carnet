---
title: "Index vectoriels et recherche à grande échelle"
order: 4.6
niveau: avancé
publishedAt: "2026-12-10"
updatedAt: "2026-12-10"
---

# Index vectoriels et recherche à grande échelle

**Question du chapitre : comment une base vectorielle reste-t-elle rapide, précise et économe en mémoire lorsque le catalogue passe de quelques milliers à plusieurs millions de vecteurs ?**

Sur une base de quelques milliers de fiches ou de photos, comparer une requête à tous les vecteurs un par un prend quelques millisecondes et ne demande aucun index spécialisé. Dès que le catalogue atteint plusieurs centaines de milliers ou plusieurs millions d'entrées, ce parcours complet s'effondre et la mémoire vive explose. Pour tenir la charge sans perdre en pertinence, les moteurs vectoriels combinent quatre leviers : les index approchés (HNSW et IVF), la compression des coordonnées par quantification, la recherche hybride avec BM25 et le reranking en seconde passe.

## Pourquoi le parcours exact (k-NN) cède au million

Sur un petit volume, la stratégie la plus simple reste la **recherche exacte**, appelée **k-NN** (*k-Nearest Neighbors*, pour *k plus proches voisins*). À chaque requête, le moteur calcule la distance entre le vecteur cherché et absolument tous les vecteurs de la table, puis renvoie le **top k** (les `k` résultats les plus proches, par exemple les 5 ou 10 meilleurs). Un processeur moderne balaie 10 000 vecteurs de 1 536 nombres décimaux (**flottants** 32 bits, ou `float32`, qui occupent 4 octets chacun) en quelques dizaines de millisecondes.

Ce parcours complet devient trop lent au million de vecteurs, parce qu'un [arbre B](/bdd/02-ce-que-fait-un-moteur/#un-index-est-un-arbre-trie) ne sait trier que sur un seul ordre linéaire (une date, un entier, une chaîne alphabétique), et non dans un espace à 768 ou 1 536 dimensions.

Les bases vectorielles remplacent alors le scan exact par des index de **recherche approchée des plus proches voisins** (**ANN**, pour *Approximate Nearest Neighbor*). On accepte un compromis mesurable : retrouver par exemple 98 % des vrais meilleurs voisins en quelques millisecondes au lieu de 100 % en plusieurs secondes. Cette proportion de vrais voisins effectivement retrouvés s'appelle le **rappel** (*recall*).

## HNSW et IVF : deux familles d'index approchés

Deux structures d'index dominent en production, que l'on utilise une extension comme `pgvector` ou une base dédiée comme Qdrant ou Milvus. Chacune repose sur une organisation géométrique différente et impose son propre arbitrage entre mémoire vive et vitesse.

L'index **HNSW** (*Hierarchical Navigable Small World*) relie les vecteurs dans un graphe superposé sur plusieurs étages, inspiré des réseaux de "petits mondes". Les étages supérieurs ne gardent que quelques points très espacés reliés par de longues arêtes, comme des autoroutes pour traverser vite la carte. Lors d'une requête, le moteur entre en haut, avance vers le voisin qui réduit le plus la distance, descend d'un étage dès qu'il atteint un **minimum local** (un nœud dont aucun voisin direct sur cet étage ne rapproche davantage de la cible), puis affine rue par rue sur la couche `0` qui contient tous les vecteurs. HNSW offre une latence très faible et un rappel élevé sans phase d'entraînement lourde, mais consomme beaucoup de mémoire vive : un million de vecteurs de 1 536 flottants occupent déjà 6 gigaoctets bruts, et souvent entre 8 et 10 gigaoctets une fois les arêtes du graphe ajoutées.

L'index **IVF** (*Inverted File*) découpe plutôt l'espace en quartiers. Pendant une phase d'entraînement par **k-means**, le moteur regroupe les vecteurs autour de `k` centres appelés **centroïdes** (`nlist`). Chaque centroïde définit une **cellule de Voronoï** (la zone qui rassemble tous les points plus proches de ce centre que de n'importe quel autre), et le moteur range chaque vecteur dans la liste de sa cellule. À la requête, le moteur compare d'abord la demande aux seuls centroïdes, choisit les `nprobe` cellules les plus proches et ne parcourt que les vecteurs qu'elles contiennent. IVF consomme moins de mémoire qu'HNSW et se construit plus vite sur de très grands volumes, au prix d'une phase d'entraînement initiale et d'un risque de rater un voisin placé juste de l'autre côté d'une frontière si `nprobe` est trop bas.

Pour construire ces cellules, l'algorithme **k-means** répète trois étapes simples jusqu'à ce que les centres ne bougent presque plus : il place `k` centres de départ dans le nuage de points, rattache chaque point au centre le plus proche, puis déplace chaque centre au milieu moyen de son groupe.

<figure class="croquis croquis-large">
<svg viewBox="0 0 680 236" role="img" aria-labelledby="vec-kmeans-titre vec-kmeans-desc">
<title id="vec-kmeans-titre">Fonctionnement de l'algorithme k-means en trois étapes</title>
<desc id="vec-kmeans-desc">Trois panneaux de gauche à droite : d'abord deux centres sont posés dans un nuage de points, puis chaque point est rattaché au centre le plus proche, enfin chaque centre se déplace au milieu de son groupe et trace la frontière stable de deux cellules de Voronoï.</desc>
<defs>
<filter id="vec-kmeans-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="680" height="236">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="43"/>
<feDisplacementMap in="SourceGraphic" scale="1.4"/>
</filter>
<marker id="vec-kmeans-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
</defs>
<g filter="url(#vec-kmeans-crayon)">
<rect class="sk-box" x="14" y="34" width="200" height="148" rx="4"/>
<rect class="sk-box" x="240" y="34" width="200" height="148" rx="4"/>
<rect class="sk-box" x="466" y="34" width="200" height="148" rx="4"/>
<path class="sk-muted sk-dash" d="M342 38 L342 178"/>
<path class="sk-pen sk-dash" d="M562 38 L576 178"/>
<path class="sk-pen" d="M518 68 L528 96" marker-end="url(#vec-kmeans-stylo)"/>
<path class="sk-pen" d="M618 148 L606 122" marker-end="url(#vec-kmeans-stylo)"/>
</g>
<circle class="sk-dot-muted" cx="48" cy="82" r="3.5"/>
<circle class="sk-dot-muted" cx="68" cy="68" r="3.5"/>
<circle class="sk-dot-muted" cx="62" cy="108" r="3.5"/>
<circle class="sk-dot-muted" cx="88" cy="96" r="3.5"/>
<circle class="sk-dot-muted" cx="80" cy="126" r="3.5"/>
<circle class="sk-dot-muted" cx="144" cy="108" r="3.5"/>
<circle class="sk-dot-muted" cx="164" cy="94" r="3.5"/>
<circle class="sk-dot-muted" cx="176" cy="122" r="3.5"/>
<circle class="sk-dot-muted" cx="152" cy="138" r="3.5"/>
<circle class="sk-dot-muted" cx="184" cy="144" r="3.5"/>
<circle class="sk-dot-red" cx="66" cy="66" r="5"/>
<circle class="sk-dot-pen" cx="166" cy="148" r="5"/>
<circle class="sk-dot-red" cx="274" cy="82" r="3.5"/>
<circle class="sk-dot-red" cx="294" cy="68" r="3.5"/>
<circle class="sk-dot-red" cx="288" cy="108" r="3.5"/>
<circle class="sk-dot-red" cx="314" cy="96" r="3.5"/>
<circle class="sk-dot-red" cx="306" cy="126" r="3.5"/>
<circle class="sk-dot-pen" cx="370" cy="108" r="3.5"/>
<circle class="sk-dot-pen" cx="390" cy="94" r="3.5"/>
<circle class="sk-dot-pen" cx="402" cy="122" r="3.5"/>
<circle class="sk-dot-pen" cx="378" cy="138" r="3.5"/>
<circle class="sk-dot-pen" cx="410" cy="144" r="3.5"/>
<circle class="sk-dot-red" cx="292" cy="66" r="5.5"/>
<circle class="sk-dot-pen" cx="392" cy="148" r="5.5"/>
<circle class="sk-dot-red" cx="500" cy="82" r="3.5"/>
<circle class="sk-dot-red" cx="520" cy="68" r="3.5"/>
<circle class="sk-dot-red" cx="514" cy="108" r="3.5"/>
<circle class="sk-dot-red" cx="540" cy="96" r="3.5"/>
<circle class="sk-dot-red" cx="532" cy="126" r="3.5"/>
<circle class="sk-dot-pen" cx="596" cy="108" r="3.5"/>
<circle class="sk-dot-pen" cx="616" cy="94" r="3.5"/>
<circle class="sk-dot-pen" cx="628" cy="122" r="3.5"/>
<circle class="sk-dot-pen" cx="604" cy="138" r="3.5"/>
<circle class="sk-dot-pen" cx="636" cy="144" r="3.5"/>
<circle class="sk-dot-red" cx="528" cy="98" r="5.5"/>
<circle class="sk-dot-pen" cx="606" cy="120" r="5.5"/>
<text class="t-sub" x="114" y="22" text-anchor="middle">1. Placer k centres</text>
<text class="t-sub" x="340" y="22" text-anchor="middle">2. Rattacher chaque point</text>
<text class="t-sub" x="566" y="22" text-anchor="middle">3. Recentrer et répéter</text>
<text class="t-hand" x="114" y="204" text-anchor="middle">Départ avec 2 centroïdes</text>
<text class="t-hand" x="340" y="204" text-anchor="middle">Chaque point choisit le plus proche</text>
<text class="t-hand" x="566" y="204" text-anchor="middle">Les centres glissent au milieu</text>
<text class="t-hand" x="566" y="222" text-anchor="middle">et figent les cellules de Voronoï.</text>
</svg>
<figcaption>L'algorithme k-means ajuste progressivement la position des centroïdes jusqu'à obtenir des groupes stables, qui deviennent les cellules parcourues par un index IVF.</figcaption>
</figure>

<figure class="croquis croquis-large">
<svg viewBox="0 0 680 350" role="img" aria-labelledby="vec-ann-titre vec-ann-desc">
<title id="vec-ann-titre">Comparaison des index vectoriels HNSW et IVF</title>
<desc id="vec-ann-desc">À gauche, HNSW superpose trois étages de graphes où la recherche effectue de grands sauts en haut puis descend vers la couche 0 jusqu'à la cible. À droite, IVF découpe l'espace en cinq cellules de Voronoï autour de centroïdes et ne fouille que les deux cellules les plus proches de la requête Q.</desc>
<defs>
<filter id="vec-ann-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="680" height="350">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="29"/>
<feDisplacementMap in="SourceGraphic" scale="1.5"/>
</filter>
<marker id="vec-ann-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
</defs>
<g filter="url(#vec-ann-crayon)">
<polygon class="sk-box" points="58,56 286,56 320,96 92,96"/>
<polygon class="sk-box" points="58,132 286,132 320,178 92,178"/>
<polygon class="sk-box" points="58,214 286,214 320,266 92,266"/>
<path class="sk-pen" d="M116 76 L250 74" marker-end="url(#vec-ann-stylo)"/>
<path class="sk-pen sk-dash" d="M254 80 L254 148" marker-end="url(#vec-ann-stylo)"/>
<path class="sk-muted" d="M116 154 L182 146 L254 154 L222 168 L182 162 L116 154"/>
<path class="sk-pen" d="M250 155 L190 161" marker-end="url(#vec-ann-stylo)"/>
<path class="sk-pen sk-dash" d="M182 166 L182 234" marker-end="url(#vec-ann-stylo)"/>
<path class="sk-muted" d="M108 238 L146 228 L182 240 L226 230 L274 242 M146 228 L148 254 L182 240 L214 256 L274 242 M108 238 L148 254"/>
<path class="sk-pen" d="M178 242 L156 251" marker-end="url(#vec-ann-stylo)"/>
<path class="sk-muted sk-dash" d="M342 24 L342 332"/>
<polygon class="sk-box" points="370,56 502,56 482,148 370,136"/>
<polygon class="sk-tint-blue" points="502,56 658,56 658,144 574,162 482,148"/>
<polygon class="sk-box" points="370,136 482,148 456,256 370,256"/>
<polygon class="sk-tint-blue" points="482,148 574,162 560,256 456,256"/>
<polygon class="sk-box" points="574,162 658,144 658,256 560,256"/>
<path class="sk-pen" d="M590 274 Q572 270 554 246" marker-end="url(#vec-ann-stylo)"/>
</g>
<circle class="sk-dot-pen" cx="116" cy="76" r="4.5"/>
<circle class="sk-dot-pen" cx="254" cy="74" r="4.5"/>
<circle class="sk-dot-muted" cx="116" cy="154" r="3.5"/>
<circle class="sk-dot-muted" cx="182" cy="146" r="3.5"/>
<circle class="sk-dot-pen" cx="254" cy="154" r="4"/>
<circle class="sk-dot-pen" cx="182" cy="162" r="4"/>
<circle class="sk-dot-muted" cx="222" cy="168" r="3.5"/>
<circle class="sk-dot-muted" cx="108" cy="238" r="3"/>
<circle class="sk-dot-muted" cx="146" cy="228" r="3"/>
<circle class="sk-dot-pen" cx="182" cy="240" r="3.5"/>
<circle class="sk-dot-muted" cx="226" cy="230" r="3"/>
<circle class="sk-dot-muted" cx="274" cy="242" r="3"/>
<circle class="sk-dot-muted" cx="214" cy="256" r="3"/>
<circle class="sk-dot-red" cx="148" cy="254" r="5"/>
<circle class="sk-dot" cx="430" cy="96" r="4.5"/>
<circle class="sk-dot-muted" cx="404" cy="82" r="2.5"/>
<circle class="sk-dot-muted" cx="452" cy="84" r="2.5"/>
<circle class="sk-dot-muted" cx="416" cy="116" r="2.5"/>
<circle class="sk-dot-muted" cx="458" cy="114" r="2.5"/>
<circle class="sk-dot-pen" cx="574" cy="104" r="4.5"/>
<circle class="sk-dot-pen" cx="542" cy="84" r="2.5"/>
<circle class="sk-dot-pen" cx="604" cy="88" r="2.5"/>
<circle class="sk-dot-pen" cx="556" cy="126" r="2.5"/>
<circle class="sk-dot-pen" cx="618" cy="120" r="2.5"/>
<circle class="sk-dot" cx="418" cy="198" r="4.5"/>
<circle class="sk-dot-muted" cx="394" cy="182" r="2.5"/>
<circle class="sk-dot-muted" cx="442" cy="186" r="2.5"/>
<circle class="sk-dot-muted" cx="406" cy="224" r="2.5"/>
<circle class="sk-dot-muted" cx="442" cy="226" r="2.5"/>
<circle class="sk-dot-pen" cx="518" cy="204" r="4.5"/>
<circle class="sk-dot-pen" cx="496" cy="186" r="2.5"/>
<circle class="sk-dot-pen" cx="542" cy="190" r="2.5"/>
<circle class="sk-dot-pen" cx="502" cy="228" r="2.5"/>
<circle class="sk-dot-pen" cx="538" cy="232" r="2.5"/>
<circle class="sk-dot" cx="614" cy="212" r="4.5"/>
<circle class="sk-dot-muted" cx="592" cy="194" r="2.5"/>
<circle class="sk-dot-muted" cx="638" cy="188" r="2.5"/>
<circle class="sk-dot-muted" cx="596" cy="234" r="2.5"/>
<circle class="sk-dot-muted" cx="634" cy="234" r="2.5"/>
<circle class="sk-dot-red" cx="532" cy="155" r="5"/>
<text class="t-sub" x="176" y="28" text-anchor="middle">HNSW : graphe en étages</text>
<text class="t-stereo" x="14" y="80">Étage 2</text>
<text class="t-stereo" x="14" y="158">Étage 1</text>
<text class="t-stereo" x="14" y="242">Étage 0</text>
<text class="t-hand" x="184" y="50" text-anchor="middle">grands sauts</text>
<text class="t-red" x="142" y="280" text-anchor="middle">cible</text>
<text class="t-hand"><tspan x="34" y="308">On entre en haut, on descend</tspan><tspan x="34" y="328">jusqu'au voisinage exact.</tspan></text>
<text class="t-sub" x="514" y="28" text-anchor="middle">IVF : cellules de Voronoï</text>
<text class="t-red" x="532" y="144" text-anchor="middle">Q</text>
<text class="t-hand" x="658" y="279" text-anchor="end"><tspan class="b">nprobe = 2</tspan></text>
<text class="t-hand"><tspan x="370" y="308">On compare Q aux centroïdes, puis</tspan><tspan x="370" y="328">on ne fouille que 2 cellules.</tspan></text>
</svg>
<figcaption>HNSW privilégie la vitesse de traversée grâce à un graphe multi-couches en mémoire. IVF partitionne l'espace en cellules autour de centroïdes pour limiter le nombre de vecteurs à comparer.</figcaption>
</figure>

<details class="course-details">
<summary>Aller plus loin : créer un index HNSW en SQL, régler les paramètres et éviter le piège du post-filtrage</summary>

Dans PostgreSQL avec `pgvector`, on ajoute un index HNSW pour la distance cosinus en une seule requête SQL :

```sql
CREATE INDEX fiches_chunks_embedding_hnsw
ON fiches_chunks
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);
```

Les index HNSW et IVF exposent des réglages concrets qui arbitrent entre mémoire, temps de construction, latence et rappel :

- **Sur HNSW** : `M` fixe le nombre maximal de connexions par nœud (plus `M` est grand, meilleur est le rappel mais plus le graphe consomme de RAM), `efConstruction` règle l'effort de recherche lors de l'insertion, et `efSearch` ajuste la largeur explorée au moment de la requête sans avoir à reconstruire l'index.
- **Sur IVF** : `nlist` fixe le nombre de cellules (trop bas, les cellules sont trop vastes et lentes à parcourir, tandis que trop haut, l'entraînement s'allonge et des voisins sont séparés par des frontières), et `nprobe` règle combien de cellules sont visitées à chaque requête.

Un second piège classique concerne le **filtrage par métadonnées**, par exemple `WHERE organisation_id = 42 AND statut = 'publie'` :

- **En post-filtrage**, le moteur cherche d'abord les 10 meilleurs voisins dans toute la base, puis retire ceux qui n'appartiennent pas à l'organisation `42`. Si cette organisation ne représente que 1 % des données, la réponse finale risque d'être vide.
- **En pré-filtrage**, on écarte d'abord les lignes non autorisées avant la recherche vectorielle. Si la sélection reste large, un scan brut devient lent et court-circuite l'index global.

Les moteurs modernes (comme Qdrant avec ses index de payload ou les versions récentes de `pgvector` avec parcours itératif) pratiquent un **filtrage intégré** : ils vérifient les métadonnées pendant la traversée même du graphe HNSW et poursuivent l'exploration jusqu'à réunir le nombre demandé de résultats valides.

</details>

## Réduire la facture mémoire par la quantification

La mémoire vive constitue souvent le premier goulot d'étranglement d'une base vectorielle. Un flottant 32 bits (`float32`) occupe 4 octets par dimension. Pour 10 millions de vecteurs de 1 536 dimensions, les vecteurs bruts demandent déjà environ 61 gigaoctets de RAM avant même d'ajouter les arêtes d'un graphe HNSW. La **quantification** réduit cette empreinte en compressant chaque coordonnée, au prix d'une perte de précision plus ou moins marquée.

La **quantification scalaire (SQ)** convertit chaque flottant 32 bits en entier sur 8 bits (`int8`), ce qui divise la mémoire par quatre avec une perte de rappel souvent minime. La **quantification produit (PQ)** découpe chaque vecteur en sous-blocs, puis remplace chacun d'eux par l'identifiant du centroïde le plus proche dans un petit dictionnaire, atteignant un facteur de compression de 16 à 64 au prix d'une approximation plus forte. Enfin, la **quantification binaire (BQ)** réduit chaque dimension à un seul bit (`0` ou `1` selon son signe ou un seuil), ce qui divise la mémoire par 32 et autorise des comparaisons très rapides par **distance de Hamming** (un simple comptage des bits différents entre deux séquences binaires).

En production, on compense cette approximation par le motif d'**oversampling et rescoring** (sur-échantillonnage puis recalcul du score). Le moteur récupère très vite les 100 ou 200 meilleurs candidats sur les vecteurs compressés en mémoire, puis recalcule la distance exacte sur ce petit sous-ensemble à partir des vecteurs complets (souvent conservés sur disque) afin de renvoyer un top 10 fiable.

| Technique | Principe de compression | Gain mémoire | Compromis principal |
| --- | --- | --- | --- |
| SQ (Scalaire `int8`) | Arrondit chaque `float32` sur 1 octet | Environ ÷ 4 | Très faible perte de rappel, bon réglage par défaut |
| PQ (Produit) | Remplace des sous-blocs par des identifiants de centroïdes | Environ ÷ 16 à ÷ 64 | Approximation plus marquée si utilisée sans rescoring |
| BQ (Binaire 1 bit) | Projette chaque coordonnée sur `0` ou `1` | Environ ÷ 32 | Vitesse très élevée, exige un rescoring sur vecteurs complets |

## Recherche hybride, fusion RRF et reranking

La recherche lexicale ([index inversé](/bdd/04-familles-de-bases/#la-recherche-plein-texte) et BM25) et la recherche vectorielle **dense** répondent à des besoins complémentaires. On parle de vecteur *dense* parce que presque toutes ses coordonnées sont non nulles, à l'inverse d'un index lexical où chaque document n'emploie qu'une petite fraction du vocabulaire total.

La recherche vectorielle reconnaît le sens, les reformulations et les synonymes (`"voiture électrique"` retrouve `"véhicule zéro émission"`), mais confond facilement des identifiants exacts (`"HTTP 429"`, `"/v2/embeddings"`, `"SKU-8842"`) ou des noms propres rares. À l'inverse, la recherche lexicale BM25 retrouve une référence exacte en quelques millisecondes sans modèle d'IA, mais ne renvoie rien dès que l'utilisateur change de vocabulaire.

La **recherche hybride** lance les deux recherches en parallèle puis fusionne leurs résultats. Comme un score BM25 (par exemple de `0` à `40`) et une similarité cosinus (comprise entre `0` et `1`) n'ont pas la même échelle, on combine généralement les deux listes par **RRF** (*Reciprocal Rank Fusion*). RRF ignore les scores bruts et n'utilise que le **rang** de chaque document dans chaque classement. Un passage bien placé à la fois par mots-clés et par proximité de sens remonte en tête sans réglage fragile entre deux échelles.

Lorsque la précision des tout premiers résultats compte particulièrement, une seconde passe appelée **reranking** trie finement les 15 à 30 meilleurs candidats. Un modèle d'embedding classique est un **bi-encoder** : il encode le document d'un côté et la requête de l'autre sans jamais les lire ensemble, ce qui permet une recherche rapide sur des millions d'entrées mais laisse passer des faux positifs. Un **reranker** repose sur un **cross-encoder** : il lit conjointement chaque paire `(requête, candidat)` pour attribuer un score précis. Trop lent pour balayer toute la base, il ne prend que quelques dizaines de millisecondes sur vingt candidats et nettoie le haut du classement.

```mermaid
flowchart LR
    accTitle: Pipeline de recherche hybride avec fusion RRF et reranker
    accDescr: La requête interroge en parallèle un index plein texte BM25 et un index vectoriel. Les deux classements sont fusionnés par RRF pour obtenir 20 candidats, triés ensuite par un reranker cross-encoder afin de retenir les meilleurs résultats finaux.
    q["Requête"]
    bm["Branche lexicale (BM25)<br/>codes et termes exacts"]
    vec["Branche dense (HNSW / IVF)<br/>sens et reformulations"]
    rrf["Fusion RRF<br/>top 20 candidats"]
    rerank["Reranker (Cross-Encoder)<br/>optionnel"]
    top["Résultats finaux"]
    q --> bm --> rrf
    q --> vec --> rrf
    rrf --> rerank --> top
```

Le choix entre recherche lexicale, dense ou hybride suit la nature des requêtes. Garde du **100 % lexical** lorsque les recherches portent sur des références exactes ou un vocabulaire figé, choisis du **100 % dense** pour des médias non textuels (images, audio) ou des requêtes purement conceptuelles, et adopte la **recherche hybride** dès que des humains mêlent intention libre et codes précis dans du texte.

| Approche | Cas d'usage adapté | Limites principales |
| --- | --- | --- |
| Lexicale (BM25) | Références exactes (SKU, codes erreur, articles de loi), besoin léger et déterministe | Échoue sur les synonymes et les reformulations libres |
| Dense (vectorielle) | Requêtes naturelles reformulées, corpus multilingue, données multimodales (images, audio) | Peut confondre des codes exacts ou des noms propres rares |
| Hybride (Dense + BM25) | Bases de connaissances, e-commerce, support client et systèmes RAG | Deux index à maintenir, léger surcoût de latence et de réglage |

<details class="course-details">
<summary>Aller plus loin : un exemple chiffré de fusion RRF</summary>

La formule de **Reciprocal Rank Fusion** additionne, pour chaque document `d`, l'inverse de son rang dans chaque liste augmenté d'une constante d'amortissement `k` (souvent `60`) :

```text
score_RRF(d) = somme sur chaque liste r de 1 / (60 + rang_r(d))
```

Prenons la requête `"erreur HTTP 429 rate limit sur /v2/embeddings"` dans une documentation d'API, avec le top 4 de chaque branche :

| Document | Contenu résumé | Rang BM25 | Rang vectoriel | Score RRF (`k = 60`) |
| --- | --- | --- | --- | --- |
| Doc A | Code 429 : trop de requêtes sur `/v2/embeddings` | 1 | 3 | `1/61 + 1/63 = 0,0323` |
| Doc E | Paramètre `retry-after` et backoff exponentiel | 3 | 4 | `1/63 + 1/64 = 0,0315` |
| Doc B | Gérer les quotas d'API et les pics de trafic | Hors top 4 | 1 | `1/61 = 0,0164` |
| Doc C | Référence des codes HTTP : 401, 403, 429, 500 | 2 | Hors top 4 | `1/62 = 0,0161` |
| Doc D | Limiter la cadence d'appels vers l'endpoint d'embeddings | Hors top 4 | 2 | `1/62 = 0,0161` |
| Doc F | Journal des erreurs HTTP 429 dans la console | 4 | Hors top 4 | `1/64 = 0,0156` |

Les deux documents reconnus à la fois par les mots-clés et par le sens (`Doc A` et `Doc E`) passent nettement en tête, devant les documents trouvés par une seule branche (`Doc B`, `Doc C`, `Doc D`, `Doc F`), sans calibrer de facteur entre BM25 et cosinus.

</details>

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer qui atteint au moins 5 millions d'entrées (par exemple un catalogue e-commerce, une plateforme de support technique ou un moteur de recherche d'articles).

1. Estime la taille brute en mémoire vive de 5 millions de vecteurs de 1 536 flottants (`float32`, 4 octets par coordonnée), puis compare ce chiffre après une quantification scalaire (`int8`).
2. Indique si tu retiens HNSW ou IVF, précise un filtre sur métadonnée qui risquerait de souffrir d'un post-filtrage, et explique comment le filtrage intégré corrige ce risque.
3. Donne une requête concrète où la recherche hybride (BM25 + vectoriel par RRF) bat à la fois le 100 % lexical et le 100 % dense, puis précise si un reranker cross-encoder se justifie sur le top 20.

<details class="course-details">
<summary>Exemple de réponse attendue (auto-vérification)</summary>

Sur une plateforme de support technique de 5 millions de tickets :

1. **Mémoire brute** : `5 000 000 × 1 536 × 4 octets ≈ 30,7 Go` rien que pour les vecteurs (et autour de 40 à 45 Go avec les arêtes d'un graphe HNSW). En **quantification scalaire (`int8`)**, chaque coordonnée passe à 1 octet, ce qui ramène les vecteurs à environ `7,7 Go` en mémoire, complétés par un rescoring sur les vecteurs complets stockés sur disque pour le top 100.
2. **Index et filtrage** : HNSW avec quantification `int8` convient bien pour garder une latence basse en lecture temps réel. Un filtre `WHERE client_id = 812` qui ne représente que 0,2 % des tickets renverrait souvent zéro résultat en post-filtrage : le filtrage intégré vérifie `client_id = 812` pendant la traversée du graphe jusqu'à rassembler les 10 résultats demandés.
3. **Hybride et reranker** : sur `"Code ERR-504 quand j'exporte une facture en PDF"`, BM25 trouve exactement `ERR-504` et le vectoriel capte le contexte d'export PDF, puis la fusion RRF place en tête la fiche qui réunit les deux. Un reranker cross-encoder sur le top 20 se justifie si ces passages alimentent ensuite un assistant RAG ou un premier écran de support où la précision du top 3 est prioritaire.

</details>

## À retenir

1. Lorsque le volume dépasse quelques dizaines de milliers de vecteurs, un scan exact (*k-NN*) devient trop lent et cède la place aux index approchés (**ANN**), comme **HNSW** (rapide mais gourmand en RAM) ou **IVF** (cellules de Voronoï construites par *k-means*).
2. La **quantification** (scalaire `int8`, produit ou binaire 1 bit) divise la facture mémoire par 4 à 64, à condition de compenser l'approximation par un sur-échantillonnage suivi d'un recalcul exact (*oversampling + rescoring*) sur les vecteurs complets.
3. Sur des corpus textuels qui mêlent codes exacts et langage naturel, la **recherche hybride** (BM25 + dense fusionnés par **RRF**), affinée au besoin par un **reranker cross-encoder** sur le top 20, offre une précision nettement supérieure à chaque branche prise seule.
