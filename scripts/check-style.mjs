// Exécute le scanner éditorial (ponctuation, tics de style, accessibilité Mermaid)
// sur tous les cours listés dans modularCourses (src/lib/writing-rules.mjs).
import { spawnSync } from "node:child_process";
import { modularCourses } from "../src/lib/writing-rules.mjs";

const root = new URL("../", import.meta.url);
const script = new URL(".agents/skills/redaction-cours-carnet/scripts/scan-cours.py", root).pathname;
const dirs = modularCourses.map((c) => new URL(`src/cours/${c}/`, root).pathname);

const res = spawnSync("python3", [script, ...dirs], { stdio: "inherit" });
process.exit(res.status ?? 1);
