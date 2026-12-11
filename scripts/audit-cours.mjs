// Audit comparatif des cours dans src/cours/ face au standard modulaire (REDACTION.md / bdd).
// Usage :
//   node scripts/audit-cours.mjs                 → vue d'ensemble de tous les cours
//   node scripts/audit-cours.mjs <nom-du-cours>  → diagnostic détaillé chapitre par chapitre
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { checkPage, modularCourses } from "../src/lib/writing-rules.mjs";

const root = new URL("../", import.meta.url);
const coursDir = new URL("src/cours/", root);
const scanScript = new URL(".agents/skills/redaction-cours-carnet/scripts/scan-cours.py", root);

function scanStyle(targetPath) {
  const res = spawnSync("python3", [scanScript.pathname, targetPath], { encoding: "utf8" });
  const lines = (res.stdout ?? "")
    .split("\n")
    .filter((l) => l.trim().startsWith("- "))
    .map((l) => l.trim().slice(2));
  return lines;
}

function analyzeChapter(filePath, name, course) {
  const md = readFileSync(filePath, "utf8");
  const bytes = statSync(filePath).size;
  const isIndex = name === "index.md";
  const isLexique = name.endsWith("-lexique.md");
  const hidden = /^hidden: true$/m.test(md.split("---")[1] ?? "");

  const writingErrors = checkPage(md, { index: isIndex, lexique: isLexique, course });
  const styleFindings = scanStyle(filePath.pathname);

  const withoutCode = md.replace(/```[\s\S]*?```/g, "");
  const h2Count = (withoutCode.match(/^## /gm) ?? []).length;
  const mermaidBlocks = md.match(/```mermaid[^\n]*\n[\s\S]*?```/g) ?? [];
  const mermaidMissingA11y = mermaidBlocks.filter(
    (b) => !b.includes("accTitle:") || !b.includes("accDescr:"),
  ).length;
  const detailsCount = (md.match(/<details class="course-details">/g) ?? []).length;
  const hasExercise = /^## Exercice$/m.test(withoutCode);
  const hasFurtherReading = /^## Pour aller plus loin$/m.test(withoutCode);
  const lexiqueRows = isLexique
    ? (md.match(/^\| [^|\n]+ \| [^|\n]+ \|/gm) ?? []).filter(
        (r) => !r.startsWith("| Terme ") && !r.startsWith("| ---"),
      ).length
    : 0;

  return {
    name,
    bytes,
    isIndex,
    isLexique,
    hidden,
    writingErrors,
    styleFindings,
    h2Count,
    mermaidCount: mermaidBlocks.length,
    mermaidMissingA11y,
    detailsCount,
    hasExercise,
    hasFurtherReading,
    lexiqueRows,
  };
}

function auditCourse(course) {
  const dir = new URL(`${course}/`, coursDir);
  if (!existsSync(dir)) {
    console.error(`Cours introuvable : src/cours/${course}/`);
    process.exit(1);
  }
  const files = readdirSync(dir)
    .filter((n) => n.endsWith(".md") && !n.startsWith("_"))
    .sort();
  const pages = files
    .map((name) => analyzeChapter(new URL(name, dir), name, course))
    .filter((p) => !p.hidden);

  const indexPage = pages.find((p) => p.isIndex);
  const lexiquePage = pages.find((p) => p.isLexique);
  const chapters = pages.filter((p) => !p.isIndex && !p.isLexique);

  const totalWritingErrors = pages.reduce((acc, p) => acc + p.writingErrors.length, 0);
  const totalStyleFindings = pages.reduce((acc, p) => acc + p.styleFindings.length, 0);
  const totalMermaid = pages.reduce((acc, p) => acc + p.mermaidCount, 0);
  const totalDetails = pages.reduce((acc, p) => acc + p.detailsCount, 0);
  const avgKb = chapters.length
    ? chapters.reduce((acc, p) => acc + p.bytes, 0) / chapters.length / 1024
    : 0;
  const exercisesCount = chapters.filter((p) => p.hasExercise).length;

  return {
    course,
    modular: modularCourses.includes(course),
    pages,
    indexPage,
    lexiquePage,
    chapters,
    totalWritingErrors,
    totalStyleFindings,
    totalMermaid,
    totalDetails,
    avgKb,
    exercisesCount,
  };
}

const target = process.argv[2];

if (!target) {
  const courses = readdirSync(coursDir)
    .filter((name) => statSync(new URL(name, coursDir)).isDirectory())
    .sort();
  const rows = courses.map(auditCourse).filter((r) => r.chapters.length > 0);
  console.log(
    "Cours".padEnd(26) +
      "Mod".padEnd(5) +
      "Chap".padEnd(6) +
      "Moy Ko".padEnd(8) +
      "Lex".padEnd(6) +
      "Merm".padEnd(6) +
      "Det".padEnd(5) +
      "Ex".padEnd(7) +
      "REDAC".padEnd(7) +
      "Style",
  );
  console.log("-".repeat(86));
  for (const r of rows) {
    console.log(
      r.course.padEnd(26) +
        (r.modular ? "oui" : "non").padEnd(5) +
        String(r.chapters.length).padEnd(6) +
        r.avgKb.toFixed(1).padEnd(8) +
        (r.lexiquePage ? String(r.lexiquePage.lexiqueRows) : "-").padEnd(6) +
        String(r.totalMermaid).padEnd(6) +
        String(r.totalDetails).padEnd(5) +
        `${r.exercisesCount}/${r.chapters.length}`.padEnd(7) +
        String(r.totalWritingErrors).padEnd(7) +
        String(r.totalStyleFindings),
    );
  }
} else {
  const r = auditCourse(target.replace(/^src\/cours\//, "").replace(/\/$/, ""));
  console.log(`=== Audit du cours : ${r.course} ===`);
  console.log(
    `Modulaire : ${r.modular ? "oui" : "non"} | Chapitres : ${r.chapters.length} | Moyenne : ${r.avgKb.toFixed(1)} Ko | Lexique : ${r.lexiquePage ? `${r.lexiquePage.lexiqueRows} termes` : "absent"}`,
  );
  console.log(
    `Diagrammes Mermaid : ${r.totalMermaid} | Volets <details> : ${r.totalDetails} | Exercices : ${r.exercisesCount}/${r.chapters.length}`,
  );
  console.log(
    `Écarts REDACTION.md : ${r.totalWritingErrors} | Signalements style/ponctuation : ${r.totalStyleFindings}`,
  );
  if (r.indexPage) {
    console.log(
      `Accueil (index.md) : ${(r.indexPage.bytes / 1024).toFixed(1)} Ko | Pour aller plus loin : ${r.indexPage.hasFurtherReading ? "oui" : "non"} | Écarts : ${r.indexPage.writingErrors.length}`,
    );
  }
  console.log("");
  console.log(
    "Fichier".padEnd(36) +
      "Ko".padEnd(7) +
      "H2".padEnd(5) +
      "Merm".padEnd(6) +
      "Det".padEnd(5) +
      "Ex".padEnd(5) +
      "REDAC".padEnd(7) +
      "Style",
  );
  console.log("-".repeat(78));
  for (const p of r.pages) {
    console.log(
      p.name.padEnd(36) +
        (p.bytes / 1024).toFixed(1).padEnd(7) +
        String(p.h2Count).padEnd(5) +
        String(p.mermaidCount).padEnd(6) +
        String(p.detailsCount).padEnd(5) +
        (p.isIndex || p.isLexique ? "-" : p.hasExercise ? "oui" : "non").padEnd(5) +
        String(p.writingErrors.length).padEnd(7) +
        String(p.styleFindings.length),
    );
  }
  const allWriting = r.pages.flatMap((p) =>
    p.writingErrors.map((e) => `  - src/cours/${r.course}/${p.name}:${e.line} ${e.message}`),
  );
  const allStyle = r.pages.flatMap((p) => p.styleFindings.map((s) => `  - ${s}`));
  if (allWriting.length) {
    console.log("\nÉcarts REDACTION.md :");
    console.log(allWriting.join("\n"));
  }
  if (allStyle.length) {
    console.log("\nSignalements style/ponctuation :");
    console.log(allStyle.join("\n"));
  }
}
