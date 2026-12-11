// Schémas des fiches de la carte des architectures.
// mermaid : un flowchart rendu comme ceux des chapitres (play : lu flèche par flèche).
// Les autres sont des croquis dessinés par src/lib/croquis.mjs, gardés quand le schéma a besoin
// d'une forme (hexagone, cercles, maillage) ou du stylo rouge qui montre l'interdit.
// Coordonnées dans un dessin large de 360.
// noeuds : genre "boite" (défaut), "cle" (pièce centrale, teintée), "groupe" (cadre pointillé), "nu" (texte seul).
// liens : flèche de bord à bord. interdits : trait rouge barré d'une croix.
export const croquis = {
  "mvp": {
    hauteur: 176,
    legende: "La vue ne parle qu'au présentateur. Elle ne voit jamais le modèle.",
    noeuds: [
      { id: "v", x: 12, y: 84, l: 77, h: 38, texte: "Vue" },
      { id: "p", x: 120, y: 84, l: 125, h: 38, texte: "Présentateur", genre: "cle" },
      { id: "m", x: 274, y: 84, l: 79, h: 38, texte: "Modèle" },
    ],
    liens: [
      { de: "v", vers: "p", texte: "action", decalage: -10, tx: 104, ty: 72 },
      { de: "p", vers: "v", texte: "affiche", decalage: -10, tx: 104, ty: 150 },
      { de: "p", vers: "m", texte: "appelle", tx: 259, ty: 150 },
    ],
    interdits: [
      { trace: "M50 80 C90 18 270 18 313 80", x: 181, y: 33, texte: "jamais en direct", tx: 181, ty: 18 },
    ],
  },
  "couches": {
    hauteur: 211,
    legende: "Chaque couche n'appelle que celle du dessous.",
    noeuds: [
      { id: "c", x: 40, y: 10, l: 196, h: 36, texte: "Contrôleur" },
      { id: "s", x: 40, y: 62, l: 196, h: 36, texte: "Service", genre: "cle" },
      { id: "r", x: 40, y: 115, l: 196, h: 36, texte: "Repository" },
      { id: "b", x: 40, y: 168, l: 196, h: 36, texte: "Base de données" },
    ],
    liens: [
      { de: "c", vers: "s" },
      { de: "s", vers: "r" },
      { de: "r", vers: "b" },
    ],
    interdits: [
      { trace: "M240 30 C300 45 300 170 242 186", x: 285, y: 107, fleche: true, lignes: ["pas de","saut"], tx: 300, ty: 100, ancre: "start" },
    ],
  },
  "hexagonale": {
    hauteur: 196,
    legende: "Le domaine au centre ne connaît aucun adaptateur. Chacun se branche sur un port.",
    noeuds: [
      { id: "d", x: 120, y: 54, l: 120, h: 84, texte: "Domaine", genre: "nu" },
      { id: "a1", x: 5, y: 41, l: 89, h: 36, texte: "API REST" },
      { id: "a2", x: 5, y: 115, l: 89, h: 36, texte: "Terminal" },
      { id: "a3", x: 266, y: 41, l: 89, h: 36, texte: "Base SQL" },
      { id: "a4", x: 266, y: 115, l: 89, h: 36, texte: "Courriel" },
    ],
    liens: [
      { de: "a1", vers: "d" },
      { de: "a2", vers: "d" },
      { de: "d", vers: "a3" },
      { de: "d", vers: "a4" },
    ],
    formes: "<polygon class=\"CLE\" points=\"250,96 215,157 145,157 110,96 145,35 215,35\"/>",
    notes: [
      { x: 49, y: 184, texte: "entrée" },
      { x: 311, y: 184, texte: "sortie" },
    ],
  },
  "oignon": {
    hauteur: 260,
    legende: "Les dépendances pointent toujours vers le centre.",
    noeuds: [
      { id: "i", x: 100, y: 16, l: 160, h: 26, texte: "Infrastructure", genre: "nu" },
      { id: "a", x: 100, y: 45, l: 160, h: 26, texte: "Adaptateurs", genre: "nu" },
      { id: "c", x: 100, y: 74, l: 160, h: 26, texte: "Cas d'usage", genre: "nu" },
      { id: "e", x: 140, y: 117, l: 80, h: 26, texte: "Entités", genre: "nu-cle" },
    ],
    liens: [

    ],
    formes: "<circle class=\"sk-box\" cx=\"180\" cy=\"130\" r=\"120\"/><circle class=\"sk-box\" cx=\"180\" cy=\"130\" r=\"91\"/><circle class=\"sk-box\" cx=\"180\" cy=\"130\" r=\"62\"/><circle class=\"CLE\" cx=\"180\" cy=\"130\" r=\"32\"/>",
    notes: [
      { x: 300, y: 236, texte: "vers le centre" },
    ],
    stylo: [
      "M300 220 C296 190 270 160 232 146",
    ],
  },
  "tableau-noir": {
    hauteur: 192,
    legende: "Les experts lisent et écrivent sur le tableau, jamais entre eux. Le contrôleur choisit qui agit.",
    noeuds: [
      { id: "t", x: 102, y: 72, l: 156, h: 48, texte: "Tableau partagé", genre: "cle" },
      { id: "e1", x: 7, y: 10, l: 96, h: 36, texte: "Expert A" },
      { id: "e2", x: 257, y: 10, l: 96, h: 36, texte: "Expert B" },
      { id: "e3", x: 7, y: 146, l: 96, h: 36, texte: "Expert C" },
      { id: "c", x: 245, y: 146, l: 108, h: 36, texte: "Contrôleur" },
    ],
    liens: [
      { de: "e1", vers: "t", double: true },
      { de: "e2", vers: "t", double: true },
      { de: "e3", vers: "t", double: true },
      { de: "c", vers: "t", pointille: true },
    ],
    interdits: [
      { trace: "M108 28 L252 28", x: 180, y: 28 },
    ],
  },
  "monolithe": {
    hauteur: 194,
    legende: "Sans frontières, chaque partie peut dépendre de toutes les autres.",
    noeuds: [
      { id: "p", x: 5, y: 5, l: 350, h: 120, texte: "Un seul programme", genre: "groupe" },
      { id: "c", x: 17, y: 48, l: 92, h: 36, texte: "catalogue" },
      { id: "m", x: 134, y: 48, l: 92, h: 36, texte: "membres" },
      { id: "e", x: 251, y: 48, l: 92, h: 36, texte: "emprunts" },
      { id: "db", x: 120, y: 151, l: 120, h: 36, texte: "Une base" },
    ],
    liens: [
      { de: "c", vers: "m", double: true },
      { de: "m", vers: "e", double: true },
      { de: "c", vers: "db" },
      { de: "m", vers: "db" },
      { de: "e", vers: "db" },
    ],
  },
  "monolithe-modulaire": {
    hauteur: 194,
    legende: "Les modules ne passent que par l'interface publique des autres, et chacun garde ses propres tables.",
    noeuds: [
      { id: "p", x: 5, y: 5, l: 350, h: 120, texte: "Un seul déploiement", genre: "groupe" },
      { id: "c", x: 17, y: 48, l: 92, h: 36, texte: "catalogue", genre: "cle" },
      { id: "m", x: 134, y: 48, l: 92, h: 36, texte: "membres", genre: "cle" },
      { id: "e", x: 251, y: 48, l: 92, h: 36, texte: "emprunts", genre: "cle" },
      { id: "t1", x: 24, y: 154, l: 79, h: 34, texte: "tables" },
      { id: "t2", x: 141, y: 154, l: 79, h: 34, texte: "tables" },
      { id: "t3", x: 258, y: 154, l: 79, h: 34, texte: "tables" },
    ],
    liens: [
      { de: "e", vers: "m" },
      { de: "m", vers: "c" },
      { de: "c", vers: "t1" },
      { de: "m", vers: "t2" },
      { de: "e", vers: "t3" },
    ],
    interdits: [
      { trace: "M266 88 L212 150", x: 239, y: 119 },
    ],
  },
  "pair-a-pair": {
    hauteur: 192,
    legende: "Chaque pair parle directement aux autres, sans centre.",
    noeuds: [
      { id: "p1", x: 146, y: 5, l: 67, h: 34, texte: "Pair" },
      { id: "p2", x: 217, y: 56, l: 67, h: 34, texte: "Pair" },
      { id: "p3", x: 190, y: 139, l: 67, h: 34, texte: "Pair" },
      { id: "p4", x: 103, y: 139, l: 67, h: 34, texte: "Pair" },
      { id: "p5", x: 76, y: 56, l: 67, h: 34, texte: "Pair" },
    ],
    liens: [
      { de: "p1", vers: "p2", sansFleche: true },
      { de: "p1", vers: "p3", sansFleche: true },
      { de: "p1", vers: "p4", sansFleche: true },
      { de: "p1", vers: "p5", sansFleche: true },
      { de: "p2", vers: "p3", sansFleche: true },
      { de: "p2", vers: "p4", sansFleche: true },
      { de: "p2", vers: "p5", sansFleche: true },
      { de: "p3", vers: "p4", sansFleche: true },
      { de: "p3", vers: "p5", sansFleche: true },
      { de: "p4", vers: "p5", sansFleche: true },
    ],
  },
  "microservices": {
    hauteur: 178,
    legende: "Chaque service a sa propre base et ne lit jamais celle des autres.",
    noeuds: [
      { id: "g", x: 102, y: 4, l: 156, h: 36, texte: "Passerelle d'API" },
      { id: "a", x: 12, y: 62, l: 96, h: 36, texte: "Service A" },
      { id: "b", x: 132, y: 62, l: 96, h: 36, texte: "Service B" },
      { id: "c", x: 252, y: 62, l: 96, h: 36, texte: "Service C" },
      { id: "da", x: 24, y: 134, l: 72, h: 34, texte: "base" },
      { id: "db", x: 144, y: 134, l: 72, h: 34, texte: "base" },
      { id: "dc", x: 264, y: 134, l: 72, h: 34, texte: "base" },
    ],
    liens: [
      { de: "g", vers: "a" },
      { de: "g", vers: "b" },
      { de: "g", vers: "c" },
      { de: "a", vers: "da" },
      { de: "b", vers: "db" },
      { de: "c", vers: "dc" },
    ],
    interdits: [
      { trace: "M84 102 L148 132", x: 116, y: 117 },
    ],
  },
  "mvc": {
    legende: "Le modèle prévient la vue quand il change. Le pointillé marque cette notification.",
    play: true,
    mermaid: `flowchart LR
    U["Utilisateur"] -- "agit" --> C["Contrôleur"]
    C -- "modifie" --> M["Modèle"]:::accent
    M -. "prévient" .-> V["Vue"]
    V -- "affiche" --> U`,
  },
  "mvvm": {
    legende: "La liaison synchronise la vue et la vue-modèle dans les deux sens.",
    mermaid: `flowchart LR
    V["Vue"] <-- "liaison" --> VM["Vue-modèle"]:::accent
    VM -- "appelle" --> M["Modèle"]`,
  },
  "flux": {
    legende: "Les données tournent toujours dans le même sens.",
    play: true,
    mermaid: `flowchart LR
    S["État"]:::accent -- "view(état)" --> V["Vue"]
    V -- "clic" --> G["Message"]
    G --> U["update"]
    U -- "nouvel état" --> S`,
  },
  "tranches": {
    legende: "Chaque fonctionnalité contient sa route, sa logique et son accès aux données.",
    mermaid: `flowchart TD
    subgraph K1["emprunter"]
        R1["route"] --> L1["logique"] --> D1["données"]
    end
    subgraph K2["rendre"]
        R2["route"] --> L2["logique"] --> D2["données"]
    end
    subgraph K3["prolonger"]
        R3["route"] --> L3["logique"] --> D3["données"]
    end`,
  },
  "pipes": {
    legende: "Comme dans un terminal : cat livres.txt | nettoyer | compter | trier.",
    mermaid: `flowchart LR
    A["données"] --> B["nettoyer"] --> C["compter"] --> D["trier"]`,
  },
  "plugins": {
    legende: "Le noyau appelle chaque extension à des points prévus à l'avance.",
    mermaid: `flowchart TD
    K["Noyau"]:::accent --> P1["Majuscules"]
    K --> P2["Compter"]
    K --> P3["Exporter"]
    K --> P4["Thème"]`,
  },
  "cqrs": {
    legende: "On écrit d'un côté et on lit de l'autre.",
    mermaid: `flowchart LR
    CM["Commande"] --> W["Écriture"]:::accent
    RQ["Requête"] --> R["Lecture"]:::store
    W -. "met à jour" .-> R`,
  },
  "event-sourcing": {
    legende: "L'état n'est pas stocké : on le recalcule en rejouant les événements (50 − 20 + 30 = 60).",
    mermaid: `flowchart LR
    subgraph J["Le journal : on ne fait qu'ajouter"]
        E1["dépôt<br/>+50"] --> E2["retrait<br/>−20"] --> E3["dépôt<br/>+30"]
    end
    E3 -- "rejouer" --> S["solde<br/>60"]:::accent`,
  },
  "contextes": {
    legende: "Le même mot change de sens d'un contexte à l'autre. On traduit à la frontière.",
    mermaid: `flowchart LR
    subgraph F["Facturation"]
        C1["Client<br/>qui paie"]
    end
    subgraph L["Livraison"]
        C2["Client<br/>qui reçoit"]
    end
    C1 <-. "traduction" .-> C2`,
  },
  "acteurs": {
    legende: "Chaque acteur a sa boîte aux lettres et traite un message à la fois.",
    mermaid: `flowchart LR
    A["Acteur A"] -- "message" --> B["Acteur B"]
    B -- "message" --> C["Acteur C"]
    C -- "message" --> A`,
  },
  "client-serveur": {
    legende: "Le client envoie une requête et le serveur répond.",
    mermaid: `flowchart LR
    C1["Client"] <--> S["Serveur"]:::accent
    C2["Client"] <--> S
    C3["Client"] <--> S`,
  },
  "soa": {
    legende: "Tous les services passent par le bus central.",
    mermaid: `flowchart TD
    S1["Stock"] <--> BUS["Bus de services (ESB)"]:::accent
    S2["Facturation"] <--> BUS
    S3["Clients"] <--> BUS
    BUS <--> S4["Ancien système"]
    BUS <--> S5["Site web"]`,
  },
  "evenements": {
    legende: "Le producteur publie sans savoir qui écoute.",
    mermaid: `flowchart LR
    P["Producteur"] --> K["Courtier"]:::accent
    K --> C1["Rappel"]
    K --> C2["Statistiques"]
    K --> C3["Recherche"]`,
  },
  "serverless": {
    legende: "Un événement déclenche la fonction, qui s'arrête juste après.",
    mermaid: `flowchart LR
    T1["Requête HTTP"] --> F["Fonction"]:::accent
    T2["Fichier déposé"] --> F
    T3["Minuterie"] --> F
    F --> S["Stockage"]:::store`,
  },
  "rest": {
    legende: "Chaque requête contient tout ce qu'il faut pour être comprise. Le serveur ne garde pas de session.",
    mermaid: `flowchart LR
    C["Client"] -- "GET" --> R
    subgraph SRV["Serveur"]
        R["/livres/42"]:::accent
    end
    R -- "JSON et liens" --> C`,
  },
};
