// Règles de rédaction des cours modulaires, décrites dans REDACTION.md.
// Un cours modulaire se découpe par parcours et alimente un RAG : chaque chapitre et chaque
// section doivent se lire seuls. Les autres cours entrent dans la liste une fois relus.
export const modularCourses = ["bdd", "agentic-coding", "architecture-logicielle", "internet"];

export const levels = ["fondamental", "approfondissement", "avancé"];

// Marqueur de niveau d'une section, seul sur la ligne qui suit son titre
const sectionMarker = /^\*(Approfondissement|Avancé)\*$/;

// Expressions qui supposent un ordre, un autre passage ou une séance précise
const forbidden = [
  [/\b[Cc]hapitres? \d/, "renvoi par numéro de chapitre : nomme le sujet du chapitre"],
  [/\b(la|les) questions? \d/i, "renvoi par numéro de question : reformule la question"],
  [/\bplus haut\b|\bprécédemment\b/i, "renvoi à un passage précédent : rappelle ce qu'il dit"],
  [/\b(chapitre|section) (précédente?|suivante?)\b/i, "renvoi par position : nomme le sujet"],
  [/Durée indicative/i, "durée de séance : à placer dans le kit pratique"],
  [/\bton cas\b|\bmini-cas\b/i, "référence à une séance : vise une application au choix"],
  [/\bdevoirs?\b/i, "travail préalable : le chapitre doit se lire sans"],
];

// Une section commence par son sujet, pas par un pronom qui renvoie au passage d'avant
const pronounStart = /^(Il|Elle|Ils|Elles|Cela|Ça|Cette|Ces|Celle|Celui|Ceux)\b/;

function frontmatter(md) {
  const match = md.match(/^---\n([\s\S]*?)\n---\n/);
  const fields = {};
  for (const line of (match?.[1] ?? "").split("\n")) {
    const field = line.match(/^(\w+):\s*"?(.*?)"?\s*$/);
    if (field) fields[field[1]] = field[2];
  }
  return { fields, offset: match ? match[0].split("\n").length - 1 : 0 };
}

// Lignes du corps avec leur numéro, les blocs de code marqués comme tels
function bodyLines(md) {
  const { offset } = frontmatter(md);
  let code = false;
  return md
    .split("\n")
    .slice(offset)
    .map((text, i) => {
      const fence = /^```/.test(text);
      const line = { number: offset + i + 1, text, code: code || fence };
      if (fence) code = !code;
      return line;
    });
}

// Retourne la liste des écarts : { line, message }
export function checkPage(md, { index = false, lexique = false, course = "" } = {}) {
  const errors = [];
  const report = (line, message) => errors.push({ line, message });
  const { fields } = frontmatter(md);
  const lines = bodyLines(md);
  const prose = lines.filter((l) => !l.code);

  for (const { number, text } of prose) {
    const plain = text.replace(/`[^`]*`/g, "").replace(/\]\([^)]*\)/g, "]");
    for (const [pattern, message] of forbidden) {
      if (pattern.test(plain)) report(number, message);
    }
  }
  if (lexique) return errors;
  if (index) {
    // Un accueil (index.md) ne doit pas répéter la liste des chapitres déjà affichée dans la sidebar
    const chapterLink = course
      ? new RegExp(`^\\s*(?:[-*]|\\d+\\.)\\s+\\[[^\\]]+\\]\\(\\/${course}\\/\\d{2}-[^)]+\\)`)
      : /^\s*(?:[-*]|\d+\.)\s+\[[^\]]+\]\(\/[a-z0-9-]+\/\d{2}-[^)]+\)/;
    const listedChapters = prose.filter((l) => chapterLink.test(l.text));
    if (listedChapters.length >= 3) {
      report(
        listedChapters[0].number,
        "l'accueil ne doit pas répéter la liste des chapitres déjà affichée dans la navigation",
      );
    }
    return errors;
  }

  if (!levels.includes(fields.niveau)) {
    report(1, `frontmatter niveau manquant ou invalide (${levels.join(", ")})`);
  }

  const content = prose.filter((l) => l.text.trim() !== "");
  const h1 = content.findIndex((l) => /^# /.test(l.text));
  const question = content[h1 + 1];
  if (!question || !/^\*\*Question du chapitre : .+\?\*\*$/.test(question.text)) {
    report(question?.number ?? 1, "le titre doit être suivi de **Question du chapitre : …?**");
  }

  const sections = [];
  for (const [i, line] of content.entries()) {
    if (/^## /.test(line.text)) sections.push({ title: line.text.slice(3), start: i });
  }
  for (const [s, section] of sections.entries()) {
    const end = sections[s + 1]?.start ?? content.length;
    const body = content.slice(section.start + 1, end);
    const heading = content[section.start];

    if (/mini-cas|^exercice\b/i.test(section.title) && section.title !== "Exercice") {
      report(heading.number, "une section d'exercice s'intitule exactement « Exercice »");
    }
    for (const [i, line] of body.entries()) {
      if (sectionMarker.test(line.text) && i !== 0) {
        report(line.number, "le marqueur de niveau suit directement le titre de section");
      }
    }
    const first = body.find((l) => !sectionMarker.test(l.text) && !/^```/.test(l.text));
    if (first && pronounStart.test(first.text)) {
      report(first.number, "la section commence par un pronom : nomme son sujet");
    }
  }

  const last = sections.at(-1);
  if (last?.title !== "À retenir") {
    report(content.at(-1)?.number ?? 1, "le chapitre se termine par la section « À retenir »");
  } else {
    const items = content.slice(last.start + 1).filter((l) => /^\d+\. /.test(l.text));
    if (items.length !== 3) {
      report(
        content[last.start].number,
        "« À retenir » contient exactement trois phrases numérotées",
      );
    }
  }
  return errors;
}

// Liens internes du Markdown : [{ line, path, hash }]
export function internalLinks(md) {
  const links = [];
  for (const { number, text, code } of bodyLines(md)) {
    if (code) continue;
    for (const [, target] of text.matchAll(/\]\((\/[^)\s]*)\)/g)) {
      const [path, hash = ""] = target.split("#");
      links.push({ line: number, path, hash });
    }
  }
  return links;
}
