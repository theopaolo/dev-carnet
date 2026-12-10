---
title: "Les bases vectorielles en profondeur"
order: 4.5
niveau: approfondissement
publishedAt: "2026-12-09"
updatedAt: "2026-12-10"
---

# Les bases vectorielles en profondeur

**Question du chapitre : comment une base vectorielle représente-t-elle des données non structurées par des tableaux de nombres pour retrouver ce qui se ressemble, et quand a-t-elle sa place dans une architecture ?**

Quand une application doit suggérer un morceau proche de tes écoutes, retrouver un vêtement à partir d'une photo ou détecter deux tickets de support qui décrivent le même bug avec des mots différents, une recherche par correspondance exacte ne suffit plus. Une base classique filtre sur une clé, une date ou un mot-clé précis, alors qu'une **base vectorielle** stocke, indexe et interroge des données non structurées (texte, image, audio, vidéo, code) sous forme de tableaux de nombres afin de retrouver ce qui se ressemble par le sens ou par l'apparence. Ce principe ne date pas des assistants d'IA : il alimente aussi bien la recherche visuelle et la recommandation que le **RAG**, qui n'est qu'un montage parmi d'autres et peut fonctionner sans base vectorielle.

## Un vecteur est un tableau de nombres

En mathématiques et en physique, un vecteur représente une direction et une longueur. On le dessine comme une flèche partant de l'origine, dans un plan en deux ou trois dimensions. Dans une base de données, la définition est plus concrète : **un vecteur est un tableau de nombres de taille fixe**, comme `[0.92, 0.08, 0.05]`. Chaque position du tableau mesure une caractéristique précise de la donnée.

Prenons l'exemple d'une photothèque personnelle. On peut résumer chaque image par trois critères gradués de `0` à `1`, dans l'ordre `[nature, urbain, nuit]` :

- Une photo de forêt au soleil donne `[0.92, 0.08, 0.05]`.
- Un sentier de montagne le matin donne `[0.88, 0.12, 0.10]`.
- Une rue éclairée sous la pluie donne `[0.06, 0.91, 0.86]`.
- Une terrasse de café en plein jour donne `[0.11, 0.85, 0.14]`.

Sans analyser les pixels, un programme calcule que les deux premiers vecteurs ont des coordonnées proches, alors que la rue de nuit se situe loin de la forêt. En pratique, ces valeurs ne sont jamais saisies à la main. Un modèle spécialisé appelé modèle d'**embedding** (ou encodeur) prend en entrée un texte, une image, un extrait audio ou un morceau de code et génère un vecteur de plusieurs centaines ou milliers de dimensions (souvent 384, 768 ou 1 536 nombres décimaux). Chaque dimension encode un trait appris pendant l'entraînement, ce qui regroupe les contenus proches dans la même zone de l'espace.

<figure class="croquis croquis-large">
<svg viewBox="0 0 680 336" role="img" aria-labelledby="vec-intro-titre vec-intro-desc">
<title id="vec-intro-titre">Des données non structurées aux vecteurs dans un espace géométrique</title>
<desc id="vec-intro-desc">À gauche, des fichiers texte, image, audio et vidéo passent dans un modèle d'embedding qui les transforme en tableaux de nombres décimaux. À droite, ces vecteurs deviennent des points sur un plan où forêt et sentier sont voisins, loin de rue et café.</desc>
<defs>
<filter id="vec-intro-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="680" height="336">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11"/>
<feDisplacementMap in="SourceGraphic" scale="1.6"/>
</filter>
<marker id="vec-intro-trait" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-trait" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
<marker id="vec-intro-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
</defs>
<g filter="url(#vec-intro-crayon)">
<rect class="sk-box sk-dash" x="10" y="42" width="124" height="178" rx="4"/>
<rect class="sk-tint-blue" x="20" y="56" width="46" height="66" rx="2"/>
<path class="sk-line" d="M28 86 L58 86 M28 96 L56 96 M28 106 L48 106"/>
<rect class="sk-tint-amber" x="78" y="56" width="46" height="66" rx="2"/>
<path class="sk-line" d="M84 110 L97 92 L106 103 L113 95 L120 110"/>
<circle class="sk-line" cx="112" cy="84" r="4"/>
<rect class="sk-tint-green" x="20" y="138" width="46" height="66" rx="2"/>
<path class="sk-line" d="M29 180 L29 170 M35 184 L35 164 M41 188 L41 160 M47 183 L47 166 M53 179 L53 171"/>
<rect class="sk-tint-purple" x="78" y="138" width="46" height="66" rx="2"/>
<polygon class="sk-tri" points="95,166 95,186 112,176"/>
<path class="sk-line" d="M142 132 L192 132" marker-end="url(#vec-intro-trait)"/>
<rect class="sk-box" x="200" y="56" width="150" height="32" rx="2"/>
<rect class="sk-box" x="200" y="96" width="150" height="32" rx="2"/>
<rect class="sk-box" x="200" y="136" width="150" height="32" rx="2"/>
<rect class="sk-box" x="200" y="176" width="150" height="32" rx="2"/>
<path class="sk-muted" d="M250 56 L250 88 M300 56 L300 88 M250 96 L250 128 M300 96 L300 128 M250 136 L250 168 M300 136 L300 168 M250 176 L250 208 M300 176 L300 208"/>
<path class="sk-muted sk-dash" d="M372 28 L372 316"/>
<path class="sk-line" d="M414 236 L654 236" marker-end="url(#vec-intro-trait)"/>
<path class="sk-line" d="M414 236 L414 40" marker-end="url(#vec-intro-trait)"/>
<path class="sk-muted" d="M414 236 L444 76" marker-end="url(#vec-intro-trait)"/>
<path class="sk-muted" d="M414 236 L464 98" marker-end="url(#vec-intro-trait)"/>
<path class="sk-muted" d="M414 236 L584 166" marker-end="url(#vec-intro-trait)"/>
<path class="sk-muted" d="M414 236 L608 206" marker-end="url(#vec-intro-trait)"/>
<ellipse class="sk-ghost" cx="456" cy="88" rx="34" ry="28"/>
<path class="sk-pen" d="M530 74 Q510 72 494 82" marker-end="url(#vec-intro-stylo)"/>
</g>
<circle class="sk-dot-pen" cx="444" cy="76" r="4"/>
<circle class="sk-dot-pen" cx="464" cy="98" r="4"/>
<circle class="sk-dot" cx="584" cy="166" r="4"/>
<circle class="sk-dot" cx="608" cy="206" r="4"/>
<text class="t-sub" x="72" y="28" text-anchor="middle">Données sources</text>
<text class="t-code" x="43" y="72" text-anchor="middle">TXT</text>
<text class="t-code" x="101" y="72" text-anchor="middle">JPG</text>
<text class="t-code" x="43" y="154" text-anchor="middle">MP3</text>
<text class="t-code" x="101" y="154" text-anchor="middle">MP4</text>
<text class="t-stereo" x="167" y="114" text-anchor="middle">Modèle</text>
<text class="t-stereo" x="167" y="152" text-anchor="middle">embedding</text>
<text class="t-sub" x="275" y="28" text-anchor="middle">Vecteurs (tableaux)</text>
<text class="t-stereo" x="225" y="49" text-anchor="middle">nat.</text>
<text class="t-stereo" x="275" y="49" text-anchor="middle">urb.</text>
<text class="t-stereo" x="325" y="49" text-anchor="middle">nuit</text>
<text class="t-code" x="225" y="76" text-anchor="middle">0.92</text>
<text class="t-code" x="275" y="76" text-anchor="middle">0.08</text>
<text class="t-code" x="325" y="76" text-anchor="middle">0.05</text>
<text class="t-code" x="225" y="116" text-anchor="middle">0.88</text>
<text class="t-code" x="275" y="116" text-anchor="middle">0.12</text>
<text class="t-code" x="325" y="116" text-anchor="middle">0.10</text>
<text class="t-code" x="225" y="156" text-anchor="middle">0.06</text>
<text class="t-code" x="275" y="156" text-anchor="middle">0.91</text>
<text class="t-code" x="325" y="156" text-anchor="middle">0.86</text>
<text class="t-code" x="225" y="196" text-anchor="middle">0.11</text>
<text class="t-code" x="275" y="196" text-anchor="middle">0.85</text>
<text class="t-code" x="325" y="196" text-anchor="middle">0.14</text>
<text class="t-hand"><tspan class="b" x="24" y="252">Un vecteur = une liste de nombres.</tspan><tspan x="24" y="272">En pratique, 384 à 1 536 valeurs</tspan><tspan x="24" y="292">par contenu au lieu de 3 ici.</tspan></text>
<text class="t-sub" x="534" y="28" text-anchor="middle">Carte des vecteurs (2 axes)</text>
<text class="t-stereo" x="424" y="50">nature</text>
<text class="t-stereo" x="652" y="252" text-anchor="end">urbain</text>
<text class="t-code" x="454" y="72">Forêt</text>
<text class="t-code" x="472" y="102">Sentier</text>
<text class="t-code" x="594" y="164">Café</text>
<text class="t-code" x="616" y="210">Rue</text>
<text class="t-hand"><tspan class="b" x="536" y="72">Voisins !</tspan><tspan x="536" y="92">Coordonnées</tspan><tspan x="536" y="112">très proches</tspan></text>
<text class="t-hand"><tspan x="404" y="278">Une base classique teste l'égalité.</tspan><tspan x="404" y="298">Une base vectorielle cherche la proximité.</tspan></text>
</svg>
<figcaption>Un modèle d'embedding convertit des fichiers non structurés en tableaux de nombres de longueur fixe. Les contenus au sens ou à l'apparence proche se regroupent dans le même quartier de l'espace.</figcaption>
</figure>

Quatre choix relatifs au modèle d'embedding influencent directement l'architecture d'un projet.

**La modalité et la langue** viennent en premier. Certains modèles n'encodent que du texte, tandis que d'autres traitent des images ou de l'audio. Des modèles multimodaux comme CLIP ou SigLIP projettent même images et texte dans le même espace. Pour un corpus en français, un petit modèle entraîné uniquement sur l'anglais (`all-MiniLM-L6-v2`) saisit mal les nuances : mieux vaut choisir un modèle multilingue (`multilingual-e5-small`, `bge-m3`, `mistral-embed` ou `text-embedding-3-small`).

**La dimension du vecteur** et **la fenêtre de contexte** fixent ensuite les limites matérielles. Un vecteur de 384 flottants (1,5 ko) occupe quatre fois moins de mémoire qu'un vecteur de 1 536 flottants (6 ko). Plus de dimensions captent des nuances plus fines, mais alourdissent l'index en mémoire vive. Pour le texte, chaque encodeur limite aussi la longueur acceptée en entrée, souvent à 512 *tokens* (environ 380 mots) pour un modèle local léger et jusqu'à 8 192 *tokens* pour une API. Tout ce qui dépasse cette fenêtre est coupé sans avertissement.

Enfin, **les vecteurs ne sont pas interchangeables d'un modèle à l'autre**. Un vecteur reste une donnée dérivée, attachée à un modèle et à une version précise. Comparer un vecteur du modèle A avec celui du modèle B ne donne aucun résultat exploitable. Changer de modèle oblige donc à recalculer tous les vecteurs depuis les données sources, qu'il faut toujours conserver ([données sources et données dérivées](/bdd/01-decider-avant-de-coder/#donnees-sources-et-donnees-derivees)).

## Mesurer la proximité entre deux vecteurs

Disposer de vecteurs ne suffit pas. Il faut aussi une règle mathématique pour classer les résultats du plus proche au plus éloigné d'une requête. Les bases vectorielles proposent presque toutes trois mesures, choisies selon le modèle d'embedding employé.

La **similarité cosinus** mesure l'angle entre deux vecteurs partant de l'origine, sans tenir compte de leur longueur. Un score proche de `1` indique deux contenus orientés dans la même direction, `0` signale des sujets sans lien et `-1` des directions opposées. Un titre court et un paragraphe détaillé sur le même thème obtiennent ainsi un score élevé.

La **distance euclidienne (L2)** calcule au contraire la distance en ligne droite entre les extrémités des deux vecteurs. Comme elle tient compte à la fois de la direction et de l'amplitude des coordonnées, elle convient lorsque la norme du vecteur porte une information, par exemple sur certaines représentations visuelles ou physiques.

Le **produit scalaire** (*dot product*) multiplie les coordonnées deux à deux puis additionne les résultats. Lorsque le modèle renvoie des vecteurs déjà normalisés à une longueur de `1`, ce qui est le cas de la majorité des modèles récents, le produit scalaire donne le même classement que la similarité cosinus avec moins d'opérations pour le processeur.

Cette géométrie permet aussi aux **encodeurs multimodaux** de comparer des formats différents. Un modèle comme CLIP entraîne ensemble un encodeur d'images et un encodeur de texte pour qu'une photographie et sa description produisent deux vecteurs orientés dans la même direction. Dans une collection de photos personnelles, lorsque l'utilisateur saisit `"vélo au bord d'un lac"`, l'application calcule le vecteur de cette phrase, mesure sa similarité cosinus avec celui de chaque photo et fait remonter les images correspondantes sans qu'aucune étiquette n'ait été saisie à la main.

<figure class="croquis croquis-large">
<svg viewBox="0 0 680 302" role="img" aria-labelledby="vec-dist-titre vec-dist-desc">
<title id="vec-dist-titre">Similarité cosinus, distance euclidienne et comparaison multimodale</title>
<desc id="vec-dist-desc">À gauche, deux vecteurs A et B forment un petit angle mesuré par la similarité cosinus alors que la distance euclidienne relie leurs pointes, et un vecteur C forme un grand angle. À droite, une photo et une phrase passent par deux encodeurs vers le même espace vectoriel pour obtenir un score cosinus de 0,92.</desc>
<defs>
<filter id="vec-dist-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="680" height="302">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="19"/>
<feDisplacementMap in="SourceGraphic" scale="1.5"/>
</filter>
<marker id="vec-dist-trait" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-trait" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
<marker id="vec-dist-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
</defs>
<g filter="url(#vec-dist-crayon)">
<path class="sk-muted" d="M44 218 L292 218" marker-end="url(#vec-dist-trait)"/>
<path class="sk-muted" d="M44 218 L44 48" marker-end="url(#vec-dist-trait)"/>
<path class="sk-line" d="M44 218 L152 130" marker-end="url(#vec-dist-trait)"/>
<path class="sk-line" d="M44 218 L244 82" marker-end="url(#vec-dist-trait)"/>
<path class="sk-line" d="M44 218 L254 202" marker-end="url(#vec-dist-trait)"/>
<path class="sk-pen" d="M98 174 A 72 72 0 0 1 106 178"/>
<path class="sk-red sk-dash" d="M154 128 L242 84"/>
<path class="sk-muted sk-dash" d="M332 24 L332 284"/>
<rect class="sk-tint-amber" x="354" y="64" width="54" height="44" rx="3"/>
<path class="sk-line" d="M360 102 L374 82 L385 95 L393 86 L402 102"/>
<circle class="sk-line" cx="394" cy="76" r="4"/>
<path class="sk-line" d="M412 86 L432 86" marker-end="url(#vec-dist-trait)"/>
<rect class="sk-tint-blue" x="436" y="64" width="90" height="44" rx="4"/>
<path class="sk-line" d="M530 86 L548 86" marker-end="url(#vec-dist-trait)"/>
<rect class="sk-box" x="552" y="76" width="52" height="20" rx="2"/>
<path class="sk-muted" d="M569 76 L569 96 M586 76 L586 96"/>
<rect class="sk-box" x="354" y="156" width="54" height="44" rx="3"/>
<path class="sk-line" d="M362 170 L398 170 M362 180 L394 180 M362 190 L386 190"/>
<path class="sk-line" d="M412 178 L432 178" marker-end="url(#vec-dist-trait)"/>
<rect class="sk-tint-green" x="436" y="156" width="90" height="44" rx="4"/>
<path class="sk-line" d="M530 178 L548 178" marker-end="url(#vec-dist-trait)"/>
<rect class="sk-box" x="552" y="168" width="52" height="20" rx="2"/>
<path class="sk-muted" d="M569 168 L569 188 M586 168 L586 188"/>
<path class="sk-pen" d="M608 88 L634 116" marker-end="url(#vec-dist-stylo)"/>
<path class="sk-pen" d="M608 176 L634 148" marker-end="url(#vec-dist-stylo)"/>
<circle class="sk-tint-amber" cx="644" cy="132" r="24"/>
</g>
<text class="t-sub" x="168" y="28" text-anchor="middle">Angle (cosinus) vs ligne droite (L2)</text>
<text class="t-code" x="144" y="122">A</text>
<text class="t-code" x="252" y="84">B</text>
<text class="t-code" x="262" y="206">C</text>
<text class="t-red" x="188" y="88" text-anchor="middle">L2</text>
<text class="t-red" x="148" y="64">Sensible à la longueur</text>
<text class="t-hand"><tspan class="b" x="116" y="182">angle faible</tspan><tspan x="116" y="198">cosinus ≈ 0,99</tspan></text>
<text class="t-hand"><tspan x="34" y="248">C pointe ailleurs : grand angle,</tspan><tspan x="34" y="268">similarité cosinus proche de 0.</tspan></text>
<text class="t-sub" x="508" y="28" text-anchor="middle">Espace multimodal (image + texte)</text>
<text class="t-stereo" x="381" y="124" text-anchor="middle">Photo</text>
<text class="t-stereo" x="381" y="216" text-anchor="middle">"vélo au lac"</text>
<text class="t-code" x="481" y="83" text-anchor="middle">Encodeur</text>
<text class="t-code" x="481" y="98" text-anchor="middle">image</text>
<text class="t-code" x="481" y="175" text-anchor="middle">Encodeur</text>
<text class="t-code" x="481" y="190" text-anchor="middle">texte</text>
<text class="t-code" x="644" y="137" text-anchor="middle">0,92</text>
<text class="t-stereo" x="644" y="170" text-anchor="middle">cosinus</text>
<text class="t-hand"><tspan class="b" x="356" y="248">Deux formats, un seul espace.</tspan><tspan x="356" y="268">La photo et sa description se rejoignent.</tspan></text>
</svg>
<figcaption>La similarité cosinus compare l'angle entre deux vecteurs, ce qui évite de pénaliser un contenu plus court ou plus long. Avec un modèle multimodal, une image et sa requête texte sont comparées directement dans le même espace.</figcaption>
</figure>

<details class="course-details">
<summary>Aller plus loin : un calcul pas à pas de la similarité cosinus</summary>

La formule de la similarité cosinus divise le produit scalaire de deux vecteurs `A` et `B` par le produit de leurs longueurs (normes) :

```text
cosinus(A, B) = (A . B) / (||A|| * ||B||)
```

Prenons un espace miniature à trois dimensions représentant `["vélo", "freinage", "cuisine"]` :

- Requête `"vélo qui ne s'arrête plus"` : `Q = [0.8, 0.6, 0.0]`, norme `sqrt(0.64 + 0.36) = 1.00`.
- Fiche `"régler un câble de frein"` : `F1 = [0.7, 0.7, 0.0]`, norme `sqrt(0.49 + 0.49) ≈ 0.99`.
- Fiche `"tarte aux pommes"` : `F2 = [0.0, 0.0, 1.0]`, norme `1.00`.

En calculant le produit scalaire entre `Q` et chaque fiche :

- Entre `Q` et `F1` : `0.8 * 0.7 + 0.6 * 0.7 + 0.0 * 0.0 = 0.98`, puis `0.98 / (1.00 * 0.99) ≈ 0.99`. Les deux vecteurs pointent dans la même direction.
- Entre `Q` et `F2` : `0.8 * 0.0 + 0.6 * 0.0 + 0.0 * 1.0 = 0.00`, donc similarité `0.00`. Les deux sujets sont orthogonaux.

</details>

## Les usages concrets d'une base vectorielle

Associer les bases vectorielles aux seuls chatbots documentaires masque une grande partie de leurs usages réels. Dès qu'une application manipule des contenus riches dont la ressemblance ne se résume pas à une colonne `categorie` ou à un mot exact, l'indexation vectorielle devient un moteur de recherche ou de recommandation à part entière, souvent sans aucun modèle génératif derrière.

Sur un site de **commerce en ligne** ou un catalogue visuel, les vecteurs répondent aussi bien à une demande descriptive (`"chaussures légères pour courir sous la pluie"`) qu'à l'envoi de la photo d'un meuble ou d'une veste pour trouver des articles proches. Une photothèque personnelle ou un carnet d'inspirations visuelles suit la même logique : une image de référence ou une phrase libre suffit pour rassembler des photos d'ambiance voisine.

Les **systèmes de recommandation** s'appuient sur un mécanisme comparable. Les plateformes musicales, les sites de presse et les catalogues vidéo représentent chaque contenu et l'historique d'un utilisateur par des vecteurs. Proposer les prochains titres ou articles revient alors à chercher les voisins les plus proches du profil courant, puis à écarter ceux qui ont déjà été consultés.

Pour la **déduplication et la détection de fraude**, la comparaison vectorielle repère des doublons reformulés qu'une égalité exacte laisserait passer. Elle rapproche par exemple deux tickets de support qui décrivent le même bug avec des mots différents, une image réimportée après recadrage, un texte plagié ou une séquence d'opérations bancaires proche d'un scénario de fraude déjà recensé.

En **chimie, en biologie et en imagerie médicale**, des encodeurs spécialisés représentent des structures moléculaires, des séquences de protéines ou des radiographies pour retrouver rapidement des composés ou des cas cliniques voisins. Enfin, dans le **support client, le juridique et les architectures RAG**, les vecteurs servent à extraire les clauses de contrat, les précédents d'incident ou les passages de documentation qui répondent à une question posée en langage courant.

| Domaine d'application | Donnée vectorisée | Question posée à la base |
| --- | --- | --- |
| Recherche visuelle et e-commerce | Photos produit, descriptions | Quels articles ressemblent à cette image ou à cette description ? |
| Recommandation | Titres, articles, profils d'écoute | Quels contenus sont proches de l'historique de cet utilisateur ? |
| Déduplication et fraude | Tickets, documents, séquences d'événements | Ce signalement ou ce comportement ressemble-t-il à un cas connu ? |
| Sciences et santé | Molécules, protéines, imagerie médicale | Quels dossiers ou composés présentent une structure voisine ? |
| Documentation, juridique et RAG | Passages de manuels, contrats, tickets | Quels extraits répondent au sens de cette question métier ? |

## Préparer, stocker et interroger des vecteurs

Une base vectorielle fonctionne autour de deux flux symétriques qui passent par le **même modèle d'embedding** : un flux d'**ingestion** qui prépare et enregistre les vecteurs, et un flux de **requête** qui convertit la demande de l'utilisateur en vecteur pour chercher ses voisins.

```mermaid
flowchart LR
    accTitle: Flux d'ingestion et de requête dans une base vectorielle
    accDescr: En ingestion, les données sources sont préparées, converties en vecteurs par le modèle d'embedding puis insérées avec leurs métadonnées dans la base. À la requête, la demande passe par le même modèle d'embedding pour rechercher les voisins les plus proches.
    subgraph ing["1. Ingestion (préparation et écriture)"]
        src["Données sources<br/>(textes, images, audio)"]
        prep["Préparation + métadonnées<br/>(chunking si texte long)"]
        v1["Vecteurs + payload"]
    end
    emb["Même modèle<br/>d'embedding"]
    db[("Base vectorielle<br/>index + métadonnées")]
    subgraph qry["2. Requête (recherche)"]
        q["Requête utilisateur<br/>(phrase ou image)"]
        v2["Vecteur requête"]
        res["Top k voisins<br/>filtrés et classés"]
    end
    src --> prep --> emb --> v1 -->|"Insertion"| db
    q --> emb --> v2 -->|"Recherche + filtres"| db --> res
```

La phase de préparation dépend du format de la donnée. Une photographie, une courte fiche produit ou un extrait sonore de quelques secondes correspond souvent à un seul vecteur. En revanche, vectoriser d'un seul bloc un manuel de vingt pages ou un contrat complet pose deux problèmes. Un unique vecteur doit alors résumer des sujets sans lien (tarifs, pannes, conditions de retour) et devient une moyenne floue, tandis que le modèle coupe tout ce qui dépasse sa fenêtre de contexte.

Pour les textes longs, on découpe donc chaque document en passages cohérents appelés **chunks**, souvent de 300 à 800 caractères ou calés sur une section logique. Plutôt que de trancher mécaniquement tous les 500 caractères au risque de couper une phrase ou un tableau en deux, on suit les titres et les paragraphes du document pour garder une idée complète dans chaque chunk. On ajoute ensuite un léger chevauchement (*overlap*) de 10 % à 15 % entre deux passages consécutifs, afin qu'un fait placé juste sur une frontière de coupe ne soit pas perdu.

Chaque vecteur enregistré est enfin accompagné de **métadonnées** (*payload*) : son identifiant, le texte du passage ou un lien vers le fichier source, et des champs structurés comme `categorie`, `date`, `auteur`, `langue` ou `droits_acces`. Ces champs permettent de filtrer la recherche avant ou pendant le parcours de l'index, par exemple pour écarter des documents archivés ou cloisonner les résultats par organisation.

## Indexer à grande échelle : HNSW, IVF et quantification

*Approfondissement*

Sur une collection de quelques milliers d'images ou de chunks, la stratégie la plus simple suffit : parcourir tous les vecteurs un par un et calculer leur similarité exacte avec la requête (**recherche exacte** ou *k-NN*). Un processeur moderne compare 10 000 vecteurs de 1 536 dimensions en quelques dizaines de millisecondes.

Ce parcours complet devient trop lent lorsque le catalogue atteint plusieurs centaines de milliers ou millions d'entrées, parce qu'un [arbre B](/bdd/02-ce-que-fait-un-moteur/#un-index-est-un-arbre-trie) ne sait trier que sur un ordre linéaire en une dimension, pas dans un espace à 1 536 axes. Les bases vectorielles recourent alors à des index de **recherche approchée des plus proches voisins** (**ANN**, pour *Approximate Nearest Neighbor*). On accepte un compromis mesurable : retrouver par exemple 98 % des vrais meilleurs voisins (**rappel**, ou *recall*) en quelques millisecondes au lieu de 100 % en plusieurs secondes. Deux grandes familles d'index dominent en production.

L'index **HNSW** (*Hierarchical Navigable Small World*) organise les vecteurs en un graphe superposé sur plusieurs étages, inspiré des réseaux de "petits mondes". Les étages supérieurs ne retiennent que quelques nœuds très espacés reliés par de longues arêtes, comme des autoroutes pour traverser vite la carte. Lors d'une requête, le moteur démarre en haut, avance vers le voisin qui réduit le plus la distance, descend d'un étage dès qu'il atteint un minimum local, puis affine rue par rue sur la couche `0` qui contient tous les vecteurs. HNSW offre une latence faible et un rappel élevé sans phase d'entraînement lourde, mais consomme beaucoup de **mémoire vive** pour garder le graphe accessible rapidement. Un million de vecteurs de 1 536 flottants occupent déjà 6 gigaoctets bruts, et souvent entre 8 et 10 gigaoctets avec les arêtes du graphe.

L'index **IVF** (*Inverted File*) repose sur un découpage géométrique différent. Pendant une phase d'entraînement (souvent par *k-means*), le moteur divise l'espace en cellules de Voronoï autour de `k` centres appelés **centroïdes** (`nlist`), puis range chaque vecteur dans la liste du centroïde le plus proche.

À la requête, le moteur compare d'abord la demande aux seuls centroïdes, choisit les `nprobe` cellules les plus proches et ne scanne que les vecteurs qu'elles contiennent. IVF consomme moins de mémoire qu'HNSW et construit son index rapidement sur de très grands volumes, au prix d'une phase d'entraînement initiale et d'un risque aux frontières des cellules si `nprobe` est trop bas.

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

Une troisième technique réduit directement la taille des vecteurs en mémoire : la **quantification**. Un flottant 32 bits (`float32`) occupe 4 octets par dimension. Pour 10 millions de vecteurs de 1 536 dimensions, cela représente déjà environ 61 gigaoctets de mémoire vive avant même d'ajouter l'index. Compresser chaque coordonnée abaisse nettement cette facture, au prix d'une perte de précision plus ou moins marquée selon la méthode retenue.

La **quantification scalaire (SQ)** convertit chaque flottant 32 bits en entier sur 8 bits (`int8`), ce qui divise l'empreinte mémoire par quatre avec une perte de rappel souvent minime. La **quantification produit (PQ)** va plus loin en découpant chaque vecteur en sous-blocs, puis en remplaçant chacun d'eux par l'identifiant du centroïde le plus proche dans un petit dictionnaire. La compression atteint un facteur 16 à 64, mais l'approximation devient plus sensible. Enfin, la **quantification binaire (BQ)** réduit chaque dimension à un seul bit (`0` ou `1` selon son signe ou un seuil), ce qui divise la mémoire par 32 et autorise des comparaisons très rapides par distance de Hamming.

En production, on compense cette perte de précision par un motif d'**oversampling et rescoring** (sur-échantillonnage puis recalcul du score). Le moteur récupère vite les 100 ou 200 meilleurs candidats sur les vecteurs compressés en mémoire, puis recalcule la distance exacte sur ce petit sous-ensemble à partir des vecteurs complets (souvent sur disque) afin de renvoyer un top 10 fiable.

| Technique | Principe de compression | Gain mémoire | Compromis principal |
| --- | --- | --- | --- |
| SQ (Scalaire `int8`) | Arrondit chaque `float32` sur 1 octet | Environ ÷ 4 | Très faible perte de rappel, bon réglage par défaut |
| PQ (Produit) | Remplace des sous-blocs par des identifiants de centroïdes | Environ ÷ 16 à ÷ 64 | Approximation plus marquée si utilisée sans rescoring |
| BQ (Binaire 1 bit) | Projette chaque coordonnée sur `0` ou `1` | Environ ÷ 32 | Vitesse très élevée, exige un rescoring sur vecteurs complets |

<details class="course-details">
<summary>Aller plus loin : régler les paramètres d'index et gérer les filtres sur métadonnées</summary>

Les index HNSW et IVF exposent des réglages concrets qui arbitrent entre mémoire, temps de construction, latence et rappel :

- **Sur HNSW** : `M` fixe le nombre maximal de connexions par nœud (plus `M` est grand, meilleur est le rappel mais plus le graphe consomme de RAM), `efConstruction` règle l'effort de recherche lors de l'insertion, et `efSearch` ajuste la largeur explorée au moment de la requête sans avoir à reconstruire l'index.
- **Sur IVF** : `nlist` fixe le nombre de cellules (trop bas, les cellules sont trop vastes et lentes à parcourir, tandis que trop haut, l'entraînement s'allonge et des voisins sont séparés par des frontières), et `nprobe` règle combien de cellules sont visitées à chaque requête.

Un second piège classique concerne le **filtrage par métadonnées**, par exemple `WHERE organisation_id = 42 AND statut = 'publie'` :

- **En post-filtrage**, le moteur cherche d'abord les 10 meilleurs voisins dans toute la base, puis retire ceux qui n'appartiennent pas à l'organisation `42`. Si cette organisation ne représente que 1 % des données, la réponse finale risque d'être vide.
- **En pré-filtrage**, on écarte d'abord les lignes non autorisées avant la recherche vectorielle. Si la sélection reste large, un scan brut devient lent et court-circuite l'index global.

Les moteurs modernes (comme Qdrant ou les versions récentes de `pgvector` avec parcours itératif) pratiquent un **filtrage intégré** : ils vérifient les métadonnées pendant la traversée même du graphe HNSW et poursuivent l'exploration jusqu'à réunir le nombre demandé de résultats valides.

</details>

## Recherche hybride, fusion RRF et reranking

*Approfondissement*

La recherche lexicale ([index inversé](/bdd/04-familles-de-bases/#la-recherche-plein-texte) et BM25) et la recherche vectorielle **dense** répondent à des besoins complémentaires. Chacune présente un angle mort que l'autre compense. On parle de vecteur *dense* parce que presque toutes ses coordonnées sont non nulles, à l'inverse d'un index lexical où chaque document n'utilise qu'une petite fraction du vocabulaire.

La recherche vectorielle capte le sens, les reformulations et les synonymes (`"voiture électrique"` retrouve `"véhicule zéro émission"`), mais elle confond facilement des identifiants techniques (`"HTTP 429"`, `"/v2/embeddings"`, `"SKU-8842"`) ou des noms propres rares qui portent peu de sens linguistique. À l'inverse, la recherche lexicale BM25 retrouve une référence exacte en quelques millisecondes sans modèle d'IA, mais ne renvoie aucun résultat dès que l'utilisateur change de vocabulaire.

La **recherche hybride** exécute les deux branches en parallèle puis combine leurs résultats. Comme un score BM25 (qui varie par exemple de `0` à `40`) et une similarité cosinus (comprise entre `0` et `1`) n'ont pas la même échelle, on fusionne généralement les deux listes par **RRF** (*Reciprocal Rank Fusion*). RRF ignore les scores bruts et ne regarde que le **rang** de chaque document dans chaque classement. Un contenu bien placé à la fois par mots-clés et par proximité de sens remonte ainsi en tête, sans calibration fragile entre les deux échelles.

Lorsque la précision des premiers résultats compte particulièrement, une seconde passe de tri appelée **reranking** affine ensuite les 15 à 30 meilleurs candidats. Un modèle d'embedding fonctionne en **bi-encoder** : il encode séparément le document et la requête, sans jamais les comparer directement, ce qui autorise une recherche rapide sur des millions d'entrées mais laisse passer des faux positifs. Un **reranker** utilise un **cross-encoder** : il analyse conjointement chaque paire `(requête, candidat)` pour attribuer un score précis. Trop lent pour parcourir toute la base, il ne prend que quelques dizaines de millisecondes sur une vingtaine de candidats et élimine les faux positifs en haut du classement.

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

Le choix entre recherche lexicale, dense ou hybride dépend surtout de la nature des requêtes. Garde du **100 % lexical** lorsque les recherches portent presque uniquement sur des références exactes ou un vocabulaire figé, choisis du **100 % dense** pour des contenus non textuels (images, audio) ou des requêtes purement conceptuelles, et adopte la **recherche hybride** dès que des humains mélangent intention générale et termes précis dans un corpus textuel.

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

Les deux documents reconnus à la fois par les mots-clés et par le sens (`Doc A` et `Doc E`) passent nettement en tête, devant les documents trouvés par une seule branche (`Doc B`, `Doc C`, `Doc D`, `Doc F`), sans avoir à calibrer un facteur de conversion entre BM25 et cosinus.

</details>

## Un usage majeur parmi d'autres : l'architecture RAG

On confond souvent base vectorielle et **RAG** (*Retrieval-Augmented Generation*), alors que les deux notions sont indépendantes. Une base vectorielle sert à la recherche visuelle, à la recommandation ou à la déduplication sans aucun modèle de langage, et **une architecture RAG peut fonctionner sans base vectorielle**.

Un grand modèle de langage ne connaît ni tes documents internes, ni les fiches mises à jour la veille. S'il répond de mémoire sur un sujet qu'il ignore, il invente des réponses plausibles mais fausses : c'est une **hallucination**. Réentraîner le modèle à chaque changement de document serait lent et coûteux. Le RAG sépare donc la recherche d'information de la rédaction : avant d'appeler le modèle de langage, l'application va chercher les bons passages dans un système de récupération, puis les injecte dans le prompt.

Ce système de récupération peut être une recherche plein texte BM25, une requête SQL sur des fiches structurées, une exploration de fichiers par un agent, une base vectorielle ou une recherche hybride. Quand la documentation est rédigée en langage naturel et que les utilisateurs posent des questions variées, la combinaison plein texte + vectoriel est devenue le montage le plus courant :

1. **Récupération (*retrieval*).** L'application interroge son index (plein texte, vectoriel ou hybride) en filtrant selon les droits de l'utilisateur, puis récupère les quelques passages les plus pertinents (souvent 3 à 6 extraits).
2. **Assemblage du prompt augmenté.** Le code injecte ces extraits et leurs références dans une consigne stricte : répondre uniquement à partir des sources fournies, citer la source utilisée et reconnaître son ignorance si aucun passage ne contient la réponse.
3. **Génération.** Le modèle de langage synthétise une réponse claire à partir de ce contexte vérifié.

```mermaid
flowchart LR
    accTitle: Flux d'une question dans une architecture RAG
    accDescr: La question de l'utilisateur interroge un moteur de récupération qui peut être plein texte, vectoriel ou hybride. Les meilleurs passages sont assemblés avec la question dans un prompt transmis au modèle de langage, qui produit une réponse sourcée ou s'abstient.
    u["Question utilisateur"]
    ret[("Moteur de récupération<br/>(plein texte, vectoriel ou hybride)")]
    prompt["Prompt augmenté<br/>consigne + top k extraits + question"]
    llm["Modèle de langage<br/>(LLM)"]
    ans["Réponse sourcée<br/>(ou abstention)"]
    u --> ret
    ret -->|"Top k extraits"| prompt
    u --> prompt
    prompt --> llm --> ans
```

Dans un système RAG, **la qualité de la réponse repose avant tout sur celle de la récupération**. Si le découpage est mauvais ou si les extraits remontés sont hors sujet, même le meilleur modèle produira une réponse bancale. Avec quatre passages précis et une règle d'abstention claire, un modèle léger donne déjà des résultats fiables.

## Quand éviter une base vectorielle : l'escalier de décision

Ajouter une base vectorielle dédiée dès le début d'un projet est rarement la bonne réponse. Comme pour toute [famille spécialisée](/bdd/04-familles-de-bases/#les-frontieres-se-brouillent--sobriete-et-scalabilite), il faut séparer deux questions distinctes : **a-t-on vraiment besoin de recherche vectorielle**, et si oui, **a-t-on besoin d'une base vectorielle dédiée** ?

On peut gravir quatre étages par ordre de complexité croissante, en ne montant au suivant que lorsque le précédent atteint une limite concrète :

1. **Pas de récupération (fenêtre de contexte longue).** Les modèles de langage récents acceptent des centaines de milliers de tokens en entrée. Si ton corpus tient dans quelques documents (un contrat, un cahier des charges, un petit dossier métier), envoyer directement les textes dans le prompt évite tout index, tout embedding et tout pipeline de synchronisation. La limite s'appelle la **dégradation du contexte** (*context rot*) : plus on noie le prompt sous une masse de texte hors sujet, plus la précision du modèle baisse, tandis que la latence et le coût de chaque appel grimpent.
2. **Mots-clés, `grep` et recherche agentique.** Quand le corpus dépasse un contexte confortable, une recherche lexicale (BM25, `tsvector`, `FTS5`) ou une **recherche agentique** (`grep`, exploration de dossiers, lecture ciblée de fichiers par un agent de code) fonctionne très bien, sans coût de calcul d'embeddings et sans index dérivé qui se périme. Certaines équipes poussent cette approche jusqu'au patron **LLM-Wiki** ou au format ouvert **OKF** (*Open Knowledge Format*), où un agent maintient une [base en fichiers plats](/bdd/04-familles-de-bases/#les-bases-en-fichiers-plats) faite de fiches Markdown synthétisées, dotées d'en-têtes YAML et reliées entre elles autour d'un `index.md`, plutôt que de découper des documents bruts en vecteurs à chaque question. Sa limite est l'**écart sémantique** (*semantic gap*) : si un utilisateur demande `"comment réinitialiser mon mot de passe ?"` alors que la fiche d'incident s'intitule `"boucle d'authentification après mise à jour"`, `grep` et les mots-clés ne trouvent rien, ou forcent un agent à multiplier les essais lents.
3. **Index vectoriel intégré à ta base existante.** Pour franchir l'écart sémantique ou comparer des images et de l'audio, la recherche vectorielle devient utile, mais elle n'exige pas encore un second serveur. Les bases les plus répandues embarquent aujourd'hui des colonnes et des index vectoriels : **pgvector** dans PostgreSQL, **sqlite-vec** dans SQLite, ou les index intégrés de MongoDB et d'Elasticsearch. Les données sources, les métadonnées, les permissions, les transactions ACID et les vecteurs vivent au même endroit. Deux coûts apparaissent dès cet étage : il faut **calculer et maintenir les embeddings** à chaque ajout ou modification, et l'index vectoriel partage la mémoire vive et le processeur avec la base métier.
4. **Base vectorielle dédiée.** Lorsque le catalogue atteint plusieurs millions ou dizaines de millions de vecteurs, un index intégré dans une base généraliste finit par saturer la mémoire ou freiner les écritures transactionnelles. Un moteur spécialisé comme **Qdrant**, **Weaviate** ou **Milvus** (ou un service managé comme **Pinecone**) devient alors justifié pour isoler la charge vectorielle, distribuer les partitions et activer des optimisations avancées comme la quantification et le filtrage intégré à haut débit.

<figure class="croquis croquis-large">
<svg viewBox="0 0 680 342" role="img" aria-labelledby="vec-pyr-titre vec-pyr-desc">
<title id="vec-pyr-titre">Escalier de sobriété : du contexte long à la base vectorielle dédiée</title>
<desc id="vec-pyr-desc">Pyramide à quatre étages de bas en haut : pas de récupération avec contexte long limité par le context rot, mots-clés et recherche agentique limités par l'écart sémantique, index vectoriel intégré limité par le coût des embeddings et la mémoire partagée, puis base vectorielle dédiée à partir de millions de vecteurs.</desc>
<defs>
<filter id="vec-pyr-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="680" height="342">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="37"/>
<feDisplacementMap in="SourceGraphic" scale="1.5"/>
</filter>
<marker id="vec-pyr-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
<marker id="vec-pyr-rouge" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse">
<path class="tete-rouge" d="M1.5 1.5 L8 5 L1.5 8.5"/>
</marker>
</defs>
<g filter="url(#vec-pyr-crayon)">
<rect class="sk-tint-purple" x="428" y="40" width="168" height="54" rx="4"/>
<rect class="sk-tint-blue" x="406" y="102" width="212" height="56" rx="4"/>
<rect class="sk-tint-green" x="382" y="166" width="260" height="58" rx="4"/>
<rect class="sk-box" x="358" y="232" width="308" height="60" rx="4"/>
<path class="sk-pen" d="M424 67 L328 67" marker-end="url(#vec-pyr-stylo)"/>
<path class="sk-red" d="M402 130 L328 130" marker-end="url(#vec-pyr-rouge)"/>
<path class="sk-pen" d="M378 195 L328 195" marker-end="url(#vec-pyr-stylo)"/>
<path class="sk-pen" d="M354 262 L328 262" marker-end="url(#vec-pyr-stylo)"/>
</g>
<text class="t-sub" x="166" y="24" text-anchor="middle">Ce qui fait monter d'un étage</text>
<text class="t-sub" x="512" y="24" text-anchor="middle">Escalier de sobriété</text>
<text class="t-sub" x="512" y="64" text-anchor="middle">Base vectorielle dédiée</text>
<text class="t-stereo" x="512" y="82" text-anchor="middle">Qdrant, Weaviate, Milvus</text>
<text class="t-sub" x="512" y="126" text-anchor="middle">Index vectoriel intégré</text>
<text class="t-stereo" x="512" y="144" text-anchor="middle">pgvector, sqlite-vec, MongoDB</text>
<text class="t-sub" x="512" y="191" text-anchor="middle">Mots-clés et recherche agentique</text>
<text class="t-stereo" x="512" y="209" text-anchor="middle">BM25, grep, exploration de fichiers</text>
<text class="t-sub" x="512" y="258" text-anchor="middle">Pas de récupération</text>
<text class="t-stereo" x="512" y="276" text-anchor="middle">tout dans la fenêtre de contexte</text>
<text class="t-sub" x="16" y="54">Très grand volume (millions+)</text>
<text class="t-hand"><tspan x="16" y="72">Charge dédiée, quantification</tspan><tspan x="16" y="89">et filtrage rapide isolés du SQL.</tspan></text>
<text class="t-sub" x="16" y="118">Coût des embeddings et RAM</text>
<text class="t-red"><tspan x="16" y="136">Calculer et réindexer chaque ajout.</tspan><tspan x="16" y="153">Index limité à très grande échelle.</tspan></text>
<text class="t-sub" x="16" y="182">Limite : écart sémantique</text>
<text class="t-hand"><tspan x="16" y="200">grep rate les reformulations</tspan><tspan x="16" y="217">sans mots-clés en commun.</tspan></text>
<text class="t-sub" x="16" y="248">Limite : dégradation du contexte</text>
<text class="t-hand"><tspan x="16" y="266">Le context rot dilue la précision</tspan><tspan x="16" y="283">et alourdit chaque requête.</tspan></text>
<text class="t-hand" x="340" y="324" text-anchor="middle"><tspan class="b">Commence en bas :</tspan> n'ajoute embeddings puis serveur dédié que quand l'étage inférieur cède.</text>
</svg>
<figcaption>Avant d'introduire des vecteurs ou un serveur dédié, vérifie si une fenêtre de contexte directe, une recherche lexicale ou un index intégré dans ta base existante ne répondent pas déjà au besoin.</figcaption>
</figure>

Pour prototyper en local ou explorer une collection personnelle de quelques milliers de photos ou de notes, un fichier JSON chargé en mémoire ou un moteur embarqué comme **sqlite-vec**, **Chroma** ou **LanceDB** suffit largement et se débogue sans serveur externe. En production, comparer les quatre niveaux d'un coup d'œil évite autant la sous-architecture que le sur-dimensionnement :

| Étage | Ordre de grandeur adapté | Points forts | Limites principales |
| --- | --- | --- | --- |
| Contexte long direct | Quelques documents (quelques dizaines de pages) | Zéro index, zéro embedding, zéro synchronisation | Dégradation du contexte (*context rot*), coût et latence répétés |
| Mots-clés / `grep` / recherche agentique | Dépôts de code, corpus structurés ou vocabulaire exact | Zéro coût d'embedding, données toujours fraîches, exactitude | Écart sémantique sur les reformulations et médias non textuels |
| Embarqué ou intégré (`sqlite-vec`, `Chroma`, `pgvector`) | Quelques milliers à quelques millions de vecteurs | Même base ou local, transactions ACID, filtres SQL et hybride | Coût de calcul des embeddings, RAM et CPU partagés à grand volume |
| Base dédiée (`Qdrant`, `Weaviate`, `Milvus`) | Millions à milliards de vecteurs | Charge isolée, quantification, filtrage intégré distribué | Second serveur à exploiter, sauvegarder et synchroniser |

<details class="course-details">
<summary>Aller plus loin : créer une collection et interroger des vecteurs avec Qdrant</summary>

Mettre en route un moteur vectoriel local tient en quelques lignes. Avec Docker, on lance d'abord une instance Qdrant sur le port `6333` :

```sh
docker run -p 6333:6333 -p 6334:6334 qdrant/qdrant
```

En Python, on crée une collection en déclarant la dimension de son modèle d'embedding et la métrique choisie, on insère des points composés d'un identifiant, d'un vecteur et de métadonnées (`payload`), puis on interroge les voisins les plus proches :

```python
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams

client = QdrantClient(url="http://localhost:6333")

# 1. Créer une collection (3 dimensions pour l'exemple, 512 ou 1 536 en production)
client.create_collection(
    collection_name="photos",
    vectors_config=VectorParams(size=3, distance=Distance.COSINE),
)

# 2. Insérer des vecteurs accompagnés de leurs métadonnées
client.upsert(
    collection_name="photos",
    points=[
        PointStruct(
            id=1,
            vector=[0.92, 0.08, 0.05],
            payload={"fichier": "foret-matin.jpg", "lieu": "Vercors"},
        ),
        PointStruct(
            id=2,
            vector=[0.06, 0.91, 0.86],
            payload={"fichier": "rue-pluie.jpg", "lieu": "Lyon"},
        ),
    ],
)

# 3. Rechercher les vecteurs les plus proches d'une requête vectorisée
resultats = client.query_points(
    collection_name="photos",
    query=[0.88, 0.12, 0.10],
    limit=2,
)
for point in resultats.points:
    print(point.score, point.payload)
```

Avant de passer en production, évalue la pertinence sur un jeu de requêtes réelles, mesure la latence et la mémoire consommée, puis ajuste le modèle d'embedding, le découpage, les filtres ou la recherche hybride selon les résultats.

</details>

## Exercice

Choisis une application que tu utilises ou que tu aimerais créer : par exemple une photothèque personnelle ou un carnet d'inspirations visuelles, un catalogue de boutique, une médiathèque musicale ou une base documentaire technique.

1. Décris l'**unité de donnée** que tu vectorises (une image entière, une fiche courte ou un chunk de texte avec sa taille et son chevauchement), indique **trois métadonnées** utiles pour filtrer les résultats et précise quelle donnée reste la **source de vérité** si tu changes un jour de modèle d'embedding.
2. Écris **deux requêtes concrètes** : une requête où l'écart sémantique ou la ressemblance visuelle rend les vecteurs utiles, et une requête où un filtre exact, `grep` ou BM25 suffit. Indique si ton application a besoin de 100 % dense, 100 % lexical ou d'une recherche hybride.
3. Situe ton projet sur l'**escalier de sobriété** (contexte long direct, mots-clés / recherche agentique, index intégré comme `pgvector` ou `sqlite-vec`, ou base dédiée comme `Qdrant`) à partir de son volume réel, et précise si une couche RAG apporte quelque chose ou si afficher directement les résultats les plus proches répond mieux au besoin.

## À retenir

1. Un vecteur est un tableau fixe de nombres produit par un modèle d'embedding pour représenter des données non structurées (texte, image, audio, vidéo) et comparer leur proximité par angle (cosinus), distance euclidienne ou produit scalaire, tout en restant une donnée dérivée liée à un modèle précis.
2. À grande échelle, les moteurs vectoriels remplacent le scan exact par des index approchés comme HNSW (graphe multi-étages rapide mais gourmand en RAM) ou IVF (cellules autour de centroïdes), souvent combinés à la quantification mémoire, au filtrage intégré et à la recherche hybride (BM25 + vectoriel fusionnés par RRF).
3. Une base vectorielle sert autant la recherche visuelle, la recommandation ou la déduplication que le RAG, mais elle ne s'impose pas par défaut : on ne passe du contexte long aux mots-clés, puis à un index intégré (`pgvector`) et enfin à une base dédiée que lorsque la dégradation du contexte, l'écart sémantique ou le volume de vecteurs le justifient.
