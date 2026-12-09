#!/usr/bin/env python3
"""Contrôle éditorial des cours Carnet (ponctuation, tics de style, Mermaid)."""

from __future__ import annotations

import pathlib
import re
import sys

FORBIDDEN_PUNCT = [
    ("—", "tiret cadratin interdit en prose"),
    (";", "point-virgule interdit en prose"),
    ("·", "point médian interdit comme séparateur"),
    ("«", "guillemet français (utiliser des guillemets droits)"),
    ("»", "guillemet français (utiliser des guillemets droits)"),
]

BANNED_PHRASES = [
    (r"\bsi bien que\b", "tournure raide : remplacer par 'ce qui' ou 'donc'"),
    (r"\bmettre à plat\b", "tournure à éviter : préférer 'poser' ou 'clarifier'"),
    (r"\bpénibles?\b", "terme scolaire : préférer 'complexe' ou 'coûteux'"),
    (r"\bqui fait foi\b", "préférer 'version de référence' ou 'source de vérité'"),
    (r"\bécrivain unique\b", "calque : utiliser 'une seule écriture à la fois'"),
    (r"\bdernier écrivain gagne\b", "calque : utiliser 'la dernière écriture l'emporte'"),
    (r"\bfaire du sens\b", "anglicisme : préférer 'être pertinent'"),
    (r"\badresser\b", "anglicisme possible : vérifier le sens (préférer 'traiter')"),
    (r"\bimpacter?\b", "anglicisme : préférer 'affecter' ou 'peser sur'"),
]

TEMPLATE_PATTERNS = [
    (r"^\*\*Question facile\.\*\*", "gabarit répétitif détecté (**Question facile.**)"),
    (r"^\*\*Ce qu'(il|elle) apporte\.\*\*", "gabarit répétitif détecté (**Ce qu'elle apporte.**)"),
]


def scan_file(path: pathlib.Path) -> list[str]:
    text = path.read_text(encoding="utf-8")
    lines = text.splitlines()
    findings: list[str] = []

    in_frontmatter = False
    in_code = False
    in_mermaid = False
    mermaid_start = 0
    mermaid_buf: list[str] = []

    for idx, raw in enumerate(lines, 1):
        stripped = raw.strip()

        if idx == 1 and stripped == "---":
            in_frontmatter = True
            continue
        if in_frontmatter:
            if stripped == "---":
                in_frontmatter = False
            continue

        if stripped.startswith("```"):
            if not in_code:
                in_code = True
                if stripped.startswith("```mermaid"):
                    in_mermaid = True
                    mermaid_start = idx
                    mermaid_buf = []
            else:
                if in_mermaid:
                    joined = "\n".join(mermaid_buf)
                    if "accTitle:" not in joined:
                        findings.append(f"{path}:{mermaid_start} diagramme Mermaid sans accTitle")
                    if "accDescr:" not in joined:
                        findings.append(f"{path}:{mermaid_start} diagramme Mermaid sans accDescr")
                in_code = False
                in_mermaid = False
            continue

        if in_code:
            if in_mermaid:
                mermaid_buf.append(raw)
            continue

        # Nettoie le code inline, les URLs et les balises HTML pour inspecter la prose
        plain = re.sub(r"`[^`]*`", "", raw)
        plain = re.sub(r"https?://\S+", "", plain)
        plain = re.sub(r"\]\([^)]*\)", "]", plain)
        plain = re.sub(r"<[^>]+>", "", plain)

        for sym, msg in FORBIDDEN_PUNCT:
            if sym in plain:
                findings.append(f"{path}:{idx} {msg}")

        for m in re.finditer(r"([A-Za-zÀ-ÿ0-9\"\)])([?!%])", plain):
            findings.append(f"{path}:{idx} espace manquante avant '{m.group(2)}' ({m.group(0)})")

        for pattern, msg in BANNED_PHRASES:
            if re.search(pattern, plain, re.IGNORECASE):
                findings.append(f"{path}:{idx} {msg}")

        for pattern, msg in TEMPLATE_PATTERNS:
            if re.search(pattern, stripped):
                findings.append(f"{path}:{idx} {msg}")

    return findings


def collect_files(targets: list[str]) -> list[pathlib.Path]:
    files: list[pathlib.Path] = []
    for target in targets:
        p = pathlib.Path(target)
        if p.is_dir():
            files.extend(sorted(f for f in p.rglob("*.md") if not f.name.startswith("_")))
        elif p.is_file():
            files.append(p)
    return files


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print("Usage : python3 scan-cours.py <fichier_ou_dossier> [...]")
        return 2

    files = collect_files(argv[1:])
    if not files:
        print("Aucun fichier Markdown trouvé.")
        return 2

    all_findings: list[str] = []
    for f in files:
        all_findings.extend(scan_file(f))

    print(f"Fichiers analysés : {len(files)} | Signalements : {len(all_findings)}")
    for item in all_findings:
        print(f"  - {item}")
    return 1 if all_findings else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
