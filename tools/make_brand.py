#!/usr/bin/env python3
"""Brand kit: logo SVGs, favicons, app icons, social share image, press-kit zip."""
import pathlib, subprocess, shutil, zipfile, tempfile, json
from pixfont import *
OUT = ROOT / "public"; B = OUT / "kit"; B.mkdir(parents=True, exist_ok=True)
CHROME = shutil.which("google-chrome") or shutil.which("chromium")

def svg(w, h, body, bg=None, title="ORRERY"):
    r = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{title}" '
            f'shape-rendering="crispEdges"><title>{title}</title>{r}{body}</svg>')

# mark (transparent, for dark backgrounds)
(B / "orrery-mark.svg").write_text(svg(128, 128, orbit_mark(64, 64, 1.0), title="ORRERY mark"))
# mark on a rounded tile (app icon / favicon)
tile = f'<rect width="128" height="128" rx="26" fill="{BG}"/>' + orbit_mark(64, 64, 0.95)
(B / "orrery-icon.svg").write_text(svg(128, 128, tile, title="ORRERY icon"))
(OUT / "favicon.svg").write_text(svg(128, 128, tile, title="ORRERY"))
# wordmark
s = 6; ww = wordmark_w(s); w, h = ww + 16, 7 * s + 16
(B / "orrery-wordmark.svg").write_text(svg(w, h, wordmark_rects(8, 8, s), title="ORRERY"))
# lockup: mark + wordmark + RUN BY SARK
body = orbit_mark(80, 80, 1.2, planet=6.5) + wordmark_rects(176, 52, 6) + text_rects("RUN BY SARK", 178, 108, 3, DIM, 1)
(B / "orrery-lockup.svg").write_text(svg(176 + ww + 16, 160, body, title="ORRERY, run by Sark"))
(B / "orrery-lockup-on-dark.svg").write_text(svg(176 + ww + 16, 160, body, bg=BG, title="ORRERY, run by Sark"))

def shot(html, png, w, h):
    subprocess.run([CHROME, "--headless=new", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1", "--default-background-color=00000000",
                    f"--window-size={w},{h}", f"--screenshot={png}", "--virtual-time-budget=2000", "file://" + str(html)],
                   check=True, capture_output=True)

def svg_png(svgfile, png, size):
    tmp = pathlib.Path(tempfile.mkdtemp()) / "x.html"
    tmp.write_text(f'<!doctype html><body style="margin:0;background:transparent"><img src="file://{svgfile}" width="{size}" height="{size}" style="image-rendering:pixelated;display:block">')
    shot(tmp, png, size, size)

square = B / "_square.svg"
square.write_text(svg(128, 128, f'<rect width="128" height="128" fill="{BG}"/>' + orbit_mark(64, 64, 0.95), title="ORRERY"))
for size, name in ((32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")):
    svg_png(square, OUT / name, size)
square.unlink()
svg_png(B / "orrery-mark.svg", B / "orrery-mark-512.png", 512)
svg_png(B / "orrery-icon.svg", B / "orrery-icon-512.png", 512)

# social share image 1200x630 (also used by Twitter/Discord/iMessage previews)
stars = []
import random
rnd = random.Random(7)
while len(stars) < 90:                          # keep stars out of the type block so no glyph ever looks wrong
    x, y = rnd.randrange(0, 1200), rnd.randrange(0, 630)
    if 50 <= x <= 800 and 90 <= y <= 600:
        continue
    stars.append(f'<rect x="{x}" y="{y}" width="3" height="3" fill="{rnd.choice([LINE, MUTE, LINE, DIM])}"/>')
chips, x = [], 72
for name, acc, dark in GAMES:
    tw = text_w(name) * 3 + 36
    chips.append(f'<rect x="{x}" y="470" width="{tw}" height="48" fill="{PANEL}" stroke="{acc}" stroke-width="3"/>' + text_rects(name, x + 18, 484, 3, acc))
    x += tw + 14
og = (f'<rect width="1200" height="630" fill="{BG}"/>' + "".join(stars)
      + orbit_mark(968, 300, 2.5, planet=13, stroke=4, flat=0.4, tilt_deg=-16)
      + wordmark_rects(72, 110, 18) + text_rects("YOUR CALCULATOR HAS", 74, 290, 6, TEXT) + text_rects("A SECRET ARCADE.", 74, 346, 6, TEXT)
      + text_rects("SIX GAMES FOR THE TI-84 PLUS CE", 74, 410, 3, DIM) + "".join(chips)
      + text_rects("RUN BY SARK", 74, 560, 3, CORE))
tmp = pathlib.Path(tempfile.mkdtemp())
(tmp / "og.svg").write_text(svg(1200, 630, og, title="ORRERY: your calculator has a secret arcade"))
(tmp / "og.html").write_text(f'<!doctype html><body style="margin:0;background:#0A0C12"><img src="og.svg" width="1200" height="630" style="display:block">')
shot(tmp / "og.html", OUT / "og.png", 1200, 630)
shutil.copy(tmp / "og.svg", B / "orrery-social.svg")

# press kit
colors = {"Night": BG, "Panel": PANEL, "Line": LINE, "Muted": MUTE, "Dim": DIM, "Text": TEXT, "Core": CORE,
          **{n: a for n, a, _ in GAMES}}
(B / "COLORS.txt").write_text("ORRERY palette (from the calculator source)\n" + "".join(f"  {k:8s} {v}\n" for k, v in colors.items()))
kit = B / "orrery-press-kit.zip"
with zipfile.ZipFile(kit, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(B.glob("*.svg")) + sorted(B.glob("*.png")) + [B / "COLORS.txt"]:
        z.write(p, "orrery-press-kit/logos/" + p.name)
    z.write(OUT / "og.png", "orrery-press-kit/social/orrery-share-1200x630.png")
    for p in sorted((OUT / "img/shots").glob("*.png")):
        z.write(p, "orrery-press-kit/screens-320x240/" + p.name)
    z.writestr("orrery-press-kit/ABOUT.txt",
"""ORRERY: your calculator has a secret arcade.

One-liner: ORRERY is a free pocket arcade for the TI-84 Plus CE: six games in one 30 KB program, hosted by a tiny AI called Sark.
Games: ECHO, SNAKE, 2048, BRICKS, FOUR (Connect Four) and XO (tic-tac-toe). Sark is the only bot.
Works on: the TI-84 Plus CE family. On OS 5.5 and newer it needs the community arTIfiCE jailbreak (the website walks through it).
Not affiliated with Texas Instruments. TI-84 Plus CE is a trademark of Texas Instruments.
Screens in screens-320x240 are real frames of the program. Scale them by whole numbers (x2, x3) with nearest-neighbour scaling.
""")
print("brand kit:", sorted(p.name for p in B.iterdir()), (OUT / "og.png").stat().st_size)
