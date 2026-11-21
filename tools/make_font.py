#!/usr/bin/env python3
"""Builds public/fonts/orrery5x7.woff2 from the glyph table in the calculator source.

The glyph rows come from ../vertex/tools/genfont.py (the file that generates src/font.h for the
calculator build), so the website and the calculator share exactly the same letterforms.
"""
import sys, pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
GEN = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent / "vertex/tools/genfont.py")
OUT = ROOT / "public/fonts/orrery5x7.woff2"

# Pull only the glyph definitions out of genfont.py (everything before the table builder).
src = GEN.read_text().split("data = [[0]")[0]
ns = {}
exec(src, ns)
G = ns["G"]                      # char -> 7 row strings

U = 125                          # one font pixel = 125 units, em = 8 pixels = 1000 units
BLEED = 2                        # tiny overlap so touching pixel squares never show hairline seams

def glyph(rows):
    pen = TTGlyphPen(None)
    for r, row in enumerate(rows):
        c = 0
        while c < len(row):
            if row[c] != "#":
                c += 1
                continue
            s = c
            while c < len(row) and row[c] == "#":
                c += 1
            x0, x1 = s * U - BLEED, c * U + BLEED
            y1 = (7 - r) * U + BLEED
            y0 = (6 - r) * U - BLEED
            pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
    return pen.glyph()

cmap, names, glyphs, adv = {}, [".notdef"], {}, {}
glyphs[".notdef"] = glyph(["#####", "#...#", "#...#", "#...#", "#...#", "#...#", "#####"]); adv[".notdef"] = 6 * U

def add(cp, rows, width_px):
    name = "uni%04X" % cp
    if name in glyphs:
        return
    names.append(name); cmap[cp] = name
    glyphs[name] = glyph(rows); adv[name] = width_px * U

for ch, rows in G.items():
    cp = ord(ch)
    if not 0x21 <= cp <= 0x7E:
        continue                # space and the custom glyphs 1-7 are handled separately below
    w = len(rows[0]) + 1
    add(cp, rows, w)
    if "A" <= ch <= "Z":        # the calculator font is caps-only: lowercase shows the same letters
        add(cp + 32, rows, w)

# the calculator's custom glyphs, on the Unicode characters that mean the same thing
for cp, code in {0x2022: "\x01", 0x00B7: "\x01", 0x2190: "\x02", 0x2192: "\x03", 0x2191: "\x04",
                 0x2193: "\x05", 0x2665: "\x06", 0x265B: "\x07"}.items():
    rows = G[code]
    add(cp, rows, len(rows[0]) + 1)

add(0x20, ["....."] * 7, 4)
add(0xA0, ["....."] * 7, 4)
# typographic punctuation maps onto the plain glyphs
for cp, plain in {0x2019: "'", 0x2018: "'", 0x201C: '"', 0x201D: '"', 0x2013: "-", 0x2212: "-", 0x00D7: "+"}.items():
    add(cp, G[plain], len(G[plain][0]) + 1)
add(0x2014, ["....."] * 3 + ["#####"] + ["....."] * 3, 6)

order = [".notdef"] + [n for n in names if n != ".notdef"]
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(cmap)
fb.setupGlyf({n: glyphs[n] for n in order})
fb.setupHorizontalMetrics({n: (adv[n], 0) for n in order})
fb.setupHorizontalHeader(ascent=875, descent=-125)
fb.setupNameTable({"familyName": "Orrery 5x7", "styleName": "Regular", "uniqueFontIdentifier": "Orrery5x7-1.0",
                   "fullName": "Orrery 5x7", "psName": "Orrery5x7", "version": "Version 1.0",
                   "copyright": "ORRERY 5x7 pixel font, from the ORRERY calculator source."})
fb.setupOS2(sTypoAscender=875, sTypoDescender=-125, usWinAscent=875, usWinDescent=125, sxHeight=875, sCapHeight=875)
fb.setupPost(isFixedPitch=0)
fb.font.flavor = "woff2"
OUT.parent.mkdir(parents=True, exist_ok=True)
fb.save(str(OUT))
print("wrote", OUT, OUT.stat().st_size, "bytes,", len(cmap), "characters")
