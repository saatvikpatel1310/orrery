#!/usr/bin/env python3
"""Injects the calculator's glyph table into the splash source -> public/js/hero.js"""
import json, pathlib
from pixfont import G, ROOT
src = (ROOT / "src/js/hero.src.js").read_text()
glyphs = {c: rows for c, rows in G.items() if 0x20 <= ord(c) < 0x7F}
out = src.replace("/*GLYPHS*/{}", json.dumps(glyphs, separators=(",", ":")))
assert out != src
(ROOT / "public/js").mkdir(parents=True, exist_ok=True)
(ROOT / "public/js/hero.js").write_text(out)
print("hero.js", len(out), "bytes")
