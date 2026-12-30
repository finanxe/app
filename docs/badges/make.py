# Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
"""Writes the README badges as SVG files in this folder: hosted in the repo, so showing them calls no outside
service, and docs/ is never published with the site (.assetsignore). They use the app's look (black label, a colour
from the app's palette, square corners).
Run it after changing the list:  python3 docs/badges/make.py
Spanish badges go in this folder (README.md), English ones in en/ (README.en.md)."""
from pathlib import Path
from xml.sax.saxutils import escape

BADGES = [  # file, (label, message) in Spanish, the same in English, colour (app.css: --c-in, --c-save, --yellow, --page, --c-out)
    ("app", ("app", "go.finanxe.app"), ("app", "go.finanxe.app"), "#9bd3ff"),
    ("offline", ("sin internet", "tras abrirla una vez"), ("offline", "once opened"), "#7df9c7"),
    ("privacy", ("tus datos", "solo en tu equipo"), ("your data", "only on your device"), "#ffd23f"),
    ("dependencies", ("dependencias", "ninguna"), ("dependencies", "none"), "#fff4d6"),
    ("languages", ("idiomas", "español · inglés · portugués"), ("languages", "Spanish · English · Portuguese"), "#9bd3ff"),
    ("version", ("versión", "CalVer"), ("version", "CalVer"), "#fff4d6"),
    ("license", ("licencia", "AGPL-3.0-or-later"), ("license", "AGPL-3.0-or-later"), "#ffa898"),
]

NARROW, WIDE = set("ijlt.,:;'!|·() frI1"), set("mwMW")


def width(text, bold=False):
    """Approximate width at 11px Verdana; textLength makes the font fit it exactly."""
    w = sum(3.6 if c in NARROW else 9.6 if c in WIDE else 7.4 if c.isupper() else 6.6 for c in text)
    return round(w * (1.06 if bold else 1))


def badge(label, message, colour):
    lw, mw = width(label) + 14, width(message, True) + 14
    w, h = lw + mw, 20
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" role="img" aria-label="{escape(label)}: {escape(message)}">
<title>{escape(label)}: {escape(message)}</title>
<rect width="{w}" height="{h}" fill="#000"/>
<rect x="{lw}" y="2" width="{mw - 2}" height="{h - 4}" fill="{colour}"/>
<g font-family="Verdana,DejaVu Sans,Geneva,sans-serif" font-size="11" text-anchor="middle">
<text x="{lw / 2}" y="14" fill="#fff" textLength="{lw - 14}" lengthAdjust="spacingAndGlyphs">{escape(label)}</text>
<text x="{lw + (mw - 2) / 2}" y="14" fill="#000" font-weight="bold" textLength="{mw - 14}" lengthAdjust="spacingAndGlyphs">{escape(message)}</text>
</g>
</svg>
"""


if __name__ == "__main__":
    # Spanish in this folder (README.md), English in en/ (README.en.md)
    here = Path(__file__).parent
    (here / "en").mkdir(exist_ok=True)
    for name, es, en, colour in BADGES:
        (here / f"{name}.svg").write_text(badge(*es, colour), encoding="utf-8")
        (here / "en" / f"{name}.svg").write_text(badge(*en, colour), encoding="utf-8")
    for folder, i in (("docs/badges", 1), ("docs/badges/en", 2)):
        print("\n".join(f'  <img src="{folder}/{b[0]}.svg" alt="{b[i][0]}: {b[i][1]}">' for b in BADGES))
