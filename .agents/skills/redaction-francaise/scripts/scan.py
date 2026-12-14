#!/usr/bin/env python3
"""Repère les défauts mécaniques d'un texte français (HTML, Markdown ou texte).

Usage : python3 -I scan.py fichier [fichier ...]

Chaque signalement est une question à examiner, pas une faute certaine.
Le code (balises script, style, pre, code et blocs ``` ) est ignoré.
"""
import html
import itertools
import re
import sys
from pathlib import Path

REF = Path(__file__).resolve().parent.parent / "references" / "anglicismes.txt"
CONNECTEURS = re.compile(
    r"\b(mais|donc|car|parce que|puisque|alors|ainsi|pourtant|cependant|en revanche|"
    r"par exemple|si|quand|lorsque|dès que|pour|afin de|c'est pourquoi|ensuite|puis|"
    r"d'abord|enfin|comme|sinon|autrement dit|c'est-à-dire|même si|tandis que|"
    r"au lieu de|grâce à|à cause de|de sorte que|si bien que|or)\b",
    re.IGNORECASE,
)
# Coupe après . ! ? … sauf après une initiale (« Robert C. Martin »).
PHRASE = re.compile(r"(?<![\s(][A-Z]\.)(?<=[.!?…])\s+(?=[«\"A-ZÀ-ÖØ-Þ0-9`])")
# Étiquette en tête de paragraphe : « Définition. », « En clair. »
ETIQUETTE = re.compile(r"^[A-ZÀ-Ý][\w'’ -]{0,30}\.\s+")


def prose(source: str, suffix: str) -> str:
    if suffix in {".html", ".htm", ".astro", ".vue", ".svelte"}:
        s = re.sub(r"(?is)<(script|style|pre)\b.*?</\1>", "\n\n", source)
        s = re.sub(r"(?is)<code\b.*?</code>", "X", s)
        s = re.sub(r"(?i)<br\s*/?>", " ", s)
        s = re.sub(r"(?i)</(p|li|h[1-6]|td|th|div|tr|summary|figcaption|legend|label)>", "\n\n", s)
        s = re.sub(r"<[^>]+>", " ", s)
        return html.unescape(s)
    s = re.sub(r"(?s)```.*?```", "\n\n", source)
    s = re.sub(r"`[^`\n]*`", "X", s)
    s = re.sub(r"^\s*([#>|-]|\d+\.)\s*", "", s, flags=re.MULTILINE)
    return s


def anglicismes():
    if not REF.exists():
        return []
    paires = []
    for ligne in REF.read_text(encoding="utf-8").splitlines():
        if ligne.strip() and not ligne.startswith("#") and "|" in ligne:
            expr, rempl = ligne.split("|", 1)
            paires.append((re.compile(r"\b" + re.escape(expr.strip()) + r"\b", re.IGNORECASE), expr.strip(), rempl.strip()))
    return paires


def extrait(texte: str, n: int = 90) -> str:
    t = " ".join(texte.split())
    return t if len(t) <= n else t[: n - 1] + "…"


def scanner(chemin: Path) -> int:
    texte = prose(chemin.read_text(encoding="utf-8"), chemin.suffix.lower())
    calques = anglicismes()
    alertes = []
    for para in re.split(r"\n\s*\n", texte):
        para = " ".join(para.split())
        if len(para) < 25:
            continue
        etiquette = ETIQUETTE.match(para)
        corps = para[etiquette.end():] if etiquette and len(etiquette.group(0).split()) <= 4 else para
        phrases = [p for p in PHRASE.split(corps) if p.strip()]
        longueurs = [len(p.split()) for p in phrases]
        if len(phrases) >= 3:
            moyenne = sum(longueurs) / len(longueurs)
            courtes = max((len(list(g)) for k, g in itertools.groupby(l < 8 for l in longueurs) if k), default=0)
            if moyenne < 9 or courtes >= 3:
                alertes.append(("télégraphique", f"{len(phrases)} phrases, {moyenne:.0f} mots en moyenne", para))
            if len(phrases) >= 4 and not CONNECTEURS.search(para):
                alertes.append(("sans lien", "aucun connecteur logique", para))
        for m in re.finditer(r"[^;\n]{0,40};[^;\n]{0,40}", para):
            alertes.append(("point-virgule", "règle de la skill : pas de point-virgule", m.group(0)))
        for car, nom in (("—", "tiret cadratin"), ("·", "point médian")):
            if car in para:
                alertes.append((nom, "règle de la skill", para[max(0, para.index(car) - 40): para.index(car) + 40]))
        for m in re.finditer(r"[A-Za-zÀ-ÿ)»][:?!](?=\s|$)", para):
            debut = max(0, m.start() - 35)
            alertes.append(("espace", "espace attendue avant : ? !", para[debut: m.end() + 15]))
        for m in re.finditer(r"«[^»]{0,80}»", para):
            alertes.append(("guillemets", 'guillemets droits "..." ou italique pour un terme', m.group(0)))
        for motif, expr, rempl in calques:
            for m in motif.finditer(para):
                debut = max(0, m.start() - 30)
                alertes.append(("calque", f'"{expr}" : {rempl}', para[debut: m.end() + 30]))
    print(f"== {chemin} : {len(alertes)} signalement(s)")
    for genre, note, contexte in alertes:
        print(f"[{genre}] {note}\n    {extrait(contexte)}")
    return len(alertes)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    total = sum(scanner(Path(f)) for f in sys.argv[1:])
    print(f"\nTotal : {total} signalement(s) à examiner.")
