import { getCollection, type CollectionEntry } from "astro:content";

export interface CourseGroup {
  course: CollectionEntry<"cours">;
  chapters: CollectionEntry<"cours">[];
}

// Pages annexes d'un cours : construites hors de la collection (src/pages/<cours>/…), affichées
// avec la barre latérale du cours et listées après ses chapitres
export const coursePages: Record<string, { id: string; title: string }[]> = {
  "architecture-logicielle": [
    { id: "architecture-logicielle/carte", title: "Carte des architectures" },
  ],
};

// Un cours = son index.md (id sans "/") et ses chapitres, triés par `order`.
// Un cours sans chapitre est une fiche d'une page.
// Un brouillon (status: draft sur l'index.md) est construit mais absent des listes :
// `all` et `groups` le contiennent, `listed`, `courses` et `sheets` non.
export async function getCourses() {
  const all = (await getCollection("cours", (c) => !c.data.hidden)).sort(
    (a, b) => a.data.order - b.data.order,
  );
  const groups = all
    .filter((c) => !c.id.includes("/"))
    .map((course) => ({ course, chapters: all.filter((x) => x.id.startsWith(course.id + "/")) }));
  const drafts = new Set(
    groups.filter((g) => g.course.data.status === "draft").map((g) => g.course.id),
  );
  const visible = groups.filter((g) => !drafts.has(g.course.id));
  return {
    all,
    groups,
    listed: all.filter((c) => !drafts.has(c.id.split("/")[0])),
    courses: visible.filter((g) => g.chapters.length > 0),
    sheets: visible.filter((g) => g.chapters.length === 0),
  };
}

// Présentation d'une page : premier paragraphe de texte, sans balisage Markdown. Sert à l'accueil
// et aux aperçus de lien (meta description). Un paragraphe qui finit par ":" annonce une liste
// et ne se lit pas seul, un paragraphe en italique est une citation ou une source
export const intro = (body = "") => {
  const para = body
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#|>|-|\*|_|\d+\.|```|\||!\[|<)/.test(b) && !b.endsWith(":"));
  return (para ?? "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*`]|\b_|_\b/g, "")
    .replace(/\s+/g, " ");
};
