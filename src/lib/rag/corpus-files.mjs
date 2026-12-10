// Lecture des pages Markdown de Carnet pour l'indexation RAG et les résumés.
// Reproduit les règles de `src/content.config.ts` et `src/lib/courses.ts` :
// - exclut les cours privés (`privateCourses`), les pages `hidden: true`, les fichiers `_*.md`
//   et les `.md` à la racine de `src/cours/` ;
// - résout `<!-- include ... -->` ;
// - marque les cours `status: draft` avec `isDraft: true`.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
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

/**
 * Retourne toutes les pages publiques + brouillons (hors cours privés et pages `hidden: true`),
 * triées par cours puis par `order`.
 */
export function loadCoursePages({ root = COURS_ROOT, courseFilter } = {}) {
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
