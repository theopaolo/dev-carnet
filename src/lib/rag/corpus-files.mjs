// Lecture des pages Markdown de Carnet pour l'indexation RAG et les résumés.
// Reproduit les règles de `src/content.config.ts` et `src/lib/courses.ts` :
// - exclut les cours privés (`privateCourses`), les pages `hidden: true`, les fichiers `_*.md`
//   et les `.md` à la racine de `src/cours/` ;
// - résout `<!-- include ... -->` ;
// - marque les cours `status: draft` avec `isDraft: true`.
// Avec `annexes: true`, ajoute les pages construites hors de `src/cours/` (la carte des architectures).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { architectures, lignes } from "../../data/architectures.mjs";
import { privateCourses } from "../private-courses.mjs";
import { parseFrontMatter } from "./markdown.mjs";

// Depuis la racine du projet, comme `src/content.config.ts` : ce module tourne aussi
// dans le build Astro, où `import.meta.url` pointe vers un chunk de `dist/`.
const COURS_ROOT = join(process.cwd(), "src/cours");
const PRIVATES = new Set(privateCourses);

function expandIncludes(md, root = COURS_ROOT) {
  return md.replace(/^<!-- include (\S+) -->$/gm, (_, file) => {
    const target = join(root, file);
    return existsSync(target) ? readFileSync(target, "utf8").trim() : "";
  });
}

// La carte des architectures (src/pages/architecture-logicielle/carte.astro) en Markdown :
// une section par fiche, avec pour ancre l'id de la fiche, celui que la page affiche.
function carteMarkdown() {
  const fiches = architectures.map((a) => {
    const ligne = lignes.find((l) => l.id === a.ligne);
    return [
      `## ${a.nom} {#${a.id}}`,
      a.idee,
      `Échelle : ${ligne.nom}. ${ligne.question}`,
      `Origine : ${a.origine}.`,
      `Les pièces : ${a.pieces}`,
      `Comment elles se parlent : ${a.echanges}`,
      `Ce qui est interdit : ${a.interdit}`,
      `Utile quand : ${a.utile}`,
      `Le piège : ${a.piege}`,
      `Avec quoi la combiner : ${a.accords}`,
      `À tester : ${a.exercice}`,
      `Pour lire : ${a.lecture}`,
    ].join("\n\n");
  });
  return `---\ntitle: "Carte des architectures"\n---\n\n${fiches.join("\n\n")}\n`;
}

const annexPages = [
  {
    id: "architecture-logicielle/carte",
    course: "architecture-logicielle",
    title: "Carte des architectures",
    markdown: carteMarkdown,
  },
];

/**
 * Retourne toutes les pages publiques + brouillons (hors cours privés et pages `hidden: true`),
 * triées par cours puis par `order`.
 */
export function loadCoursePages({ root = COURS_ROOT, courseFilter, annexes = false } = {}) {
  const entries = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((rel) => {
      if (!rel.endsWith(".md")) return false;
      const parts = rel.split(/[\\/]/);
      if (parts.length < 2) return false;
      if (PRIVATES.has(parts[0])) return false;
      if (courseFilter && parts[0] !== courseFilter) return false;
      if (basename(rel).startsWith("_")) return false;
      return true;
    })
    .sort();

  const rawPages = [];
  const courseMeta = new Map();

  for (const rel of entries) {
    const normalized = rel.replaceAll("\\", "/");
    const id = normalized.replace(/\.md$/, "").replace(/\/index$/, "");
    const course = normalized.split("/")[0];
    const fullPath = join(root, rel);
    const md = expandIncludes(readFileSync(fullPath, "utf8"), root);
    const fm = parseFrontMatter(md);
    if (fm.hidden) continue;

    const isIndex = id === course;
    if (isIndex) {
      courseMeta.set(course, {
        title: fm.title || course,
        isDraft: fm.status === "draft",
      });
    }
    rawPages.push({
      id,
      course,
      isIndex,
      title: fm.title || id,
      order: fm.order ?? 999,
      url: `/${id}/`,
      md,
    });
  }

  if (annexes) {
    for (const { id, course, title, markdown } of annexPages) {
      // Une annexe suit son cours : absente s'il est filtré, privé ou masqué
      if (!courseMeta.has(course)) continue;
      rawPages.push({
        id,
        course,
        isIndex: false,
        title,
        order: 999,
        url: `/${id}/`,
        md: markdown(),
      });
    }
  }

  return rawPages
    .map((p) => {
      const meta = courseMeta.get(p.course) ?? { title: p.course, isDraft: false };
      return {
        ...p,
        courseTitle: meta.title,
        isDraft: meta.isDraft,
      };
    })
    .sort(
      (a, b) => a.course.localeCompare(b.course) || a.order - b.order || a.id.localeCompare(b.id),
    );
}
