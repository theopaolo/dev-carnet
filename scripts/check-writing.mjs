// Vérifie les règles de REDACTION.md sur les cours modulaires, après le build.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { checkPage, internalLinks, modularCourses } from "../src/lib/writing-rules.mjs";

const cours = new URL("../src/cours/", import.meta.url);
const dist = new URL("../dist/client/", import.meta.url);
const errors = [];
let pages = 0;

const builtPage = (path) => {
  const file = new URL(`.${path.replace(/\/?$/, "/")}index.html`, dist);
  if (existsSync(file)) return readFileSync(file, "utf8");
  const asset = new URL(`.${path}`, dist);
  return existsSync(asset) ? "" : null;
};

for (const course of modularCourses) {
  for (const name of readdirSync(new URL(`${course}/`, cours))) {
    if (!name.endsWith(".md") || name.startsWith("_")) continue;
    const file = `${course}/${name}`;
    const md = readFileSync(new URL(file, cours), "utf8");
    if (/^hidden: true$/m.test(md.split("---")[1])) continue;
    for (const { line, message } of checkPage(md, {
      index: name === "index.md",
      lexique: name.endsWith("-lexique.md"),
      course,
    })) {
      errors.push(`src/cours/${file}:${line} ${message}`);
    }
    for (const { line, path, hash } of internalLinks(md)) {
      const html = builtPage(path);
      if (html === null)
        errors.push(`src/cours/${file}:${line} lien vers une page absente : ${path}`);
      else if (hash && !html.includes(`id="${hash}"`)) {
        errors.push(`src/cours/${file}:${line} ancre absente : ${path}#${hash}`);
      }
    }
    pages++;
  }
}

assert(errors.length === 0, `Règles de rédaction :\n${errors.join("\n")}`);
console.log(`Rédaction : ${pages} pages de cours modulaires conformes.`);
