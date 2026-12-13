// Hook Stop (Antigravity et Claude Code) : bloque la fin du tour si des fichiers édités dans src/cours/
// présentent des écarts de rédaction (REDACTION.md) ou de style/ponctuation (scan-cours.py).
// Antigravity le déclare dans .agents/hooks.json, Claude Code dans .claude/settings.json.
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkPage, modularCourses } from "../../src/lib/writing-rules.mjs";

const hookDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(hookDir, "../..");
const scanScript = path.join(
  repoRoot,
  ".agents/skills/redaction-cours-carnet/scripts/scan-cours.py",
);

function readStdin() {
  try {
    const raw = readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function toCourseEntry(rel) {
  const clean = rel.replace(/^"|"$/g, "").replace(/^\.\//, "");
  if (!clean.startsWith("src/cours/") || !clean.endsWith(".md")) return null;
  const parts = clean.split("/");
  const course = parts[2];
  const name = parts.at(-1);
  if (!course || !name || name.startsWith("_") || name === "AGENTS.md" || name === "CLAUDE.md")
    return null;
  if (course === "documentation") return null;
  const abs = path.join(repoRoot, clean);
  if (!existsSync(abs)) return null;
  return { rel: clean, abs, course, name };
}

// Outils d'écriture : write_file et edit_file (Antigravity), Write, Edit et MultiEdit (Claude Code)
const editTool = /write_file|edit_file|"name":"(Write|Edit|MultiEdit)"/;

function getTranscriptEditedFiles(transcriptPath) {
  if (!transcriptPath || !existsSync(transcriptPath)) return null;
  try {
    const raw = readFileSync(transcriptPath, "utf8");
    const found = new Set();
    for (const line of raw.split("\n")) {
      if (!editTool.test(line)) continue;
      for (const m of line.matchAll(/src\/cours\/[a-z0-9-]+\/[a-zA-Z0-9._-]+\.md/g)) {
        found.add(m[0]);
      }
    }
    return [...found].map(toCourseEntry).filter(Boolean);
  } catch {
    return null;
  }
}

function getGitModifiedFiles() {
  const res = spawnSync("git", ["status", "--porcelain", "--", "src/cours"], {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
  });
  if (res.status !== 0 || !res.stdout) return [];
  const files = [];
  for (const line of res.stdout.split("\n")) {
    if (!line.trim()) continue;
    const status = line.slice(0, 2);
    if (status.includes("D")) continue;
    let rel = line.slice(3).trim();
    if (rel.includes(" -> ")) rel = rel.split(" -> ").at(-1).trim();
    const entry = toCourseEntry(rel);
    if (entry) files.push(entry);
  }
  return files;
}

const input = readStdin();
const claudeCode = input.hook_event_name === "Stop";

// Ne relance jamais en boucle ni sur une terminaison anormale
if (
  input.continuationActive ||
  input.stop_hook_active ||
  (input.terminationReason && input.terminationReason !== "NO_TOOL_CALL")
) {
  process.stdout.write("{}\n");
  process.exit(0);
}

// Priorise les fichiers réellement édités dans la session courante pour éviter les faux positifs
// sur d'autres cours en cours de travail en parallèle ; repli sur git status hors session.
const fromTranscript = getTranscriptEditedFiles(input.transcriptPath ?? input.transcript_path);
const modified = fromTranscript ?? getGitModifiedFiles();

if (modified.length === 0) {
  process.stdout.write("{}\n");
  process.exit(0);
}

const issues = [];

for (const { rel, abs, course, name } of modified) {
  const md = readFileSync(abs, "utf8");
  const fm = md.split("---")[1] ?? "";
  if (/^hidden: true$/m.test(fm)) continue;

  const isIndex = name === "index.md";
  const isLexique = name.endsWith("-lexique.md");

  if (modularCourses.includes(course) || isIndex) {
    for (const { line, message } of checkPage(md, { index: isIndex, lexique: isLexique, course })) {
      issues.push(`${rel}:${line} ${message}`);
    }
  }
}

const scanRes = spawnSync(
  "python3",
  [scanScript, ...modified.map((f) => f.abs)],
  { cwd: repoRoot, encoding: "utf8" },
);
if (scanRes.status !== 0 && scanRes.stdout) {
  for (const line of scanRes.stdout.split("\n")) {
    if (line.trim().startsWith("- ")) {
      issues.push(line.trim().slice(2).replace(`${repoRoot}/`, ""));
    }
  }
}

if (issues.length > 0) {
  const preview = issues.slice(0, 15).join("\n");
  const extra = issues.length > 15 ? `\n... et ${issues.length - 15} autre(s) signalement(s).` : "";
  const payload = {
    // Claude Code attend "block" pour reprendre le tour avec la raison, Antigravity "continue"
    decision: claudeCode ? "block" : "continue",
    reason:
      `Des écarts éditoriaux ou structurels subsistent dans src/cours/ (${issues.length}) :\n` +
      `${preview}${extra}\n` +
      `Corrige ces points puis relance les vérifications avant de conclure.`,
  };
  process.stdout.write(`${JSON.stringify(payload)}\n`);
} else {
  process.stdout.write("{}\n");
}
