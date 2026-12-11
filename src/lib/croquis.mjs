// Dessine un croquis de la carte des architectures (src/data/architectures-croquis.mjs)
// avec les classes .sk-* et .t-* des croquis de patterns (src/styles/diagrams.css) :
// boîtes à l'encre, pièce centrale teintée, annotations au stylo bleu, interdits au stylo rouge.
import { escapeHtml } from "./html.mjs";

const LARGEUR = 360;
// Teinte de la pièce centrale, une par ligne de la carte
const teintes = { 1: "sk-tint-purple", 2: "sk-tint-blue", 3: "sk-tint-amber", 4: "sk-tint-green" };

// Largeur approximative d'un texte en Inclusive Sans, pour choisir la taille qui tient dans la boîte
const largeurTexte = (texte, parCaractere) => texte.length * parCaractere;

function noeud(n, teinte) {
  const genre = n.genre ?? "boite";
  const cx = n.x + n.l / 2;
  const cy = n.y + n.h / 2;
  const lignes = n.texte.split("\n");
  const forme = {
    boite: `<rect class="sk-box" x="${n.x}" y="${n.y}" width="${n.l}" height="${n.h}"/>`,
    cle: `<rect class="${teinte}" x="${n.x}" y="${n.y}" width="${n.l}" height="${n.h}"/>`,
    groupe: `<rect class="sk-muted sk-dash" x="${n.x}" y="${n.y}" width="${n.l}" height="${n.h}"/>`,
  }[genre];
  // Un groupe porte son nom en haut du cadre, les autres au centre
  const petit =
    lignes.length > 1 || largeurTexte(n.texte, 8) > n.l - 8 || (genre === "boite" && n.h < 34);
  const classes = [petit ? "t-sub" : "t-name", /cle$/.test(genre) && "in-box"]
    .filter(Boolean)
    .join(" ");
  const y = genre === "groupe" ? n.y + 21 : cy - (lignes.length - 1) * 8 + (petit ? 4.5 : 5);
  const texte = `<text class="${classes}" text-anchor="middle">${lignes
    .map((ligne, i) => `<tspan x="${cx}" y="${y + i * 16}">${escapeHtml(ligne)}</tspan>`)
    .join("")}</text>`;
  return { forme: forme ?? "", texte, groupe: genre === "groupe" };
}

// Flèche du bord d'une boîte au bord de l'autre, sur la droite qui relie leurs centres
function lien(lien, noeuds, id) {
  const a = noeuds[lien.de];
  const b = noeuds[lien.vers];
  const ax = a.x + a.l / 2;
  const ay = a.y + a.h / 2;
  const bx = b.x + b.l / 2;
  const by = b.y + b.h / 2;
  const longueur = Math.hypot(bx - ax, by - ay) || 1;
  const dx = (bx - ax) / longueur;
  const dy = (by - ay) / longueur;
  const decalage = lien.decalage ?? 0;
  const nx = -dy * decalage;
  const ny = dx * decalage;
  const bord = (n) =>
    Math.min(n.l / 2 / (Math.abs(dx) || 1e-9), n.h / 2 / (Math.abs(dy) || 1e-9)) + 4;
  const x1 = ax + nx + dx * bord(a);
  const y1 = ay + ny + dy * bord(a);
  const x2 = bx + nx - dx * bord(b);
  const y2 = by + ny - dy * bord(b);
  const tete = lien.sansFleche ? "" : ` marker-end="url(#${id}-fleche)"`;
  const retour = lien.double ? ` marker-start="url(#${id}-fleche)"` : "";
  const trait = `<path class="sk-line${lien.pointille ? " sk-dash" : ""}" d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}"${tete}${retour}/>`;
  const texte = lien.texte
    ? `<text class="t-hand" text-anchor="middle" x="${lien.tx ?? ((x1 + x2) / 2).toFixed(1)}" y="${lien.ty ?? ((y1 + y2) / 2 - 7).toFixed(1)}">${escapeHtml(lien.texte)}</text>`
    : "";
  return { trait, texte };
}

function interdit(marque, id) {
  const tete = marque.fleche ? ` marker-end="url(#${id}-fleche-rouge)"` : "";
  const { x, y } = marque;
  const lignes = marque.lignes ?? (marque.texte ? [marque.texte] : []);
  return {
    trait:
      `<path class="sk-red sk-dash" d="${marque.trace}"${tete}/>` +
      `<path class="sk-red" d="M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}"/>`,
    texte: lignes.length
      ? `<text class="t-red" text-anchor="${marque.ancre ?? "middle"}">${lignes
          .map(
            (ligne, i) =>
              `<tspan x="${marque.tx}" y="${marque.ty + i * 18}">${escapeHtml(ligne)}</tspan>`,
          )
          .join("")}</text>`
      : "",
  };
}

/** SVG d'un croquis. `id` préfixe les identifiants, `ligne` choisit la teinte, `titre` nomme le schéma. */
export function dessinerCroquis(id, croquis, ligne, titre) {
  const teinte = teintes[ligne] ?? teintes[2];
  const h = croquis.hauteur;
  const noeuds = Object.fromEntries(croquis.noeuds.map((n) => [n.id, n]));
  const dessines = croquis.noeuds.map((n) => noeud(n, teinte));
  const liens = (croquis.liens ?? []).map((l) => lien(l, noeuds, id));
  const interdits = (croquis.interdits ?? []).map((m) => interdit(m, id));
  const stylo = (croquis.stylo ?? [])
    .map((d) => `<path class="sk-pen" d="${d}" marker-end="url(#${id}-fleche-stylo)"/>`)
    .join("");
  const notes = (croquis.notes ?? [])
    .map(
      (n) =>
        `<text class="t-hand" text-anchor="middle" x="${n.x}" y="${n.y}">${escapeHtml(n.texte)}</text>`,
    )
    .join("");
  return (
    `<svg viewBox="0 0 ${LARGEUR} ${h}" role="img" aria-labelledby="${id}-titre ${id}-desc">` +
    `<title id="${id}-titre">${escapeHtml(titre)}</title>` +
    `<desc id="${id}-desc">${escapeHtml(croquis.legende)}</desc>` +
    `<defs>` +
    `<filter id="${id}-crayon" filterUnits="userSpaceOnUse" x="0" y="0" width="${LARGEUR}" height="${h}">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="7"/>` +
    `<feDisplacementMap in="SourceGraphic" scale="2"/></filter>` +
    `<marker id="${id}-fleche" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path class="tete-trait" d="M1 1 L8 5 L1 9"/></marker>` +
    `<marker id="${id}-fleche-stylo" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path class="tete-stylo" d="M1.5 1.5 L8 5 L1.5 8.5"/></marker>` +
    `<marker id="${id}-fleche-rouge" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path class="tete-rouge" d="M1.5 1.5 L8 5 L1.5 8.5"/></marker>` +
    `</defs>` +
    `<g filter="url(#${id}-crayon)">` +
    dessines
      .filter((n) => n.groupe)
      .map((n) => n.forme)
      .join("") +
    (croquis.formes ?? "").replaceAll("CLE", teinte) +
    dessines
      .filter((n) => !n.groupe)
      .map((n) => n.forme)
      .join("") +
    liens.map((l) => l.trait).join("") +
    interdits.map((m) => m.trait).join("") +
    stylo +
    `</g>` +
    dessines.map((n) => n.texte).join("") +
    liens.map((l) => l.texte).join("") +
    interdits.map((m) => m.texte).join("") +
    notes +
    `</svg>`
  );
}
