"""Shared helpers: the calculator's glyph table and tiny vector/pixel drawing for the brand kit."""
import pathlib, math, json, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
GEN = ROOT.parent / "vertex/tools/genfont.py"
if GEN.exists():
    # the game repo sits next to this one: read the glyphs straight from its font generator
    ns = {}; exec(GEN.read_text().split("data = [[0]")[0], ns)
    G = ns["G"]
else:
    # standalone checkout: fall back to the same table already embedded in the built splash script
    _m = re.search(r"var GLYPHS = (\{.*?\});", (ROOT / "public/js/hero.js").read_text(encoding="utf-8"))
    G = json.loads(_m.group(1))
# the six game accents, in letter order O R R E R Y (the splash gives each letter one game's colour)
GAMES = [("ECHO", "#A78BFA", "#33275E"), ("SNAKE", "#4ADE80", "#144A30"), ("2048", "#FACC15", "#55450C"),
         ("BRICKS", "#FB923C", "#5A3012"), ("FOUR", "#38BDF8", "#0E405A"), ("XO", "#F472B6", "#5A2040")]
BG, PANEL, LINE, MUTE, DIM, TEXT = "#0A0C12", "#161A25", "#2C3346", "#626B86", "#A2A9BE", "#EAEDF4"
CORE, HALO = "#6FA8FF", "#2A4A9A"

def glyph_rows(ch):
    return G.get(ch.upper(), G[" "] if " " in G else ["."] * 7)

def text_w(s, gap=1):
    return sum(len(glyph_rows(c)[0]) + gap for c in s) - gap if s else 0

def text_rects(s, x, y, scale, color, gap=1):
    """SVG <rect> elements for a string in the 5x7 font. One run per row keeps files small."""
    out = []
    for c in s:
        if c == " ":
            x += 3 * scale; continue
        rows = glyph_rows(c)
        for r, row in enumerate(rows):
            i = 0
            while i < len(row):
                if row[i] == "#":
                    j = i
                    while j < len(row) and row[j] == "#": j += 1
                    col = color(c) if callable(color) else color
                    out.append(f'<rect x="{x + i * scale}" y="{y + r * scale}" width="{(j - i) * scale}" height="{scale}" fill="{col}"/>')
                    i = j
                else:
                    i += 1
        x += (len(rows[0]) + gap) * scale
    return "".join(out)

def orbit_mark(cx, cy, k=1.0, tilt_deg=-18, flat=0.42, planet=5.5, stroke=2.0, ring_cols=("#2C3C78", "#3A4C94", "#4A5FB0"), core=True):
    """The ORRERY mark: three tilted orbits, six planets (one per game) and Sark's core."""
    t = math.radians(tilt_deg); out = []
    A = [24 * k, 42 * k, 60 * k]
    for o, a in enumerate(A):
        out.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{a:.2f}" ry="{a * flat:.2f}" transform="rotate({tilt_deg} {cx} {cy})" fill="none" stroke="{ring_cols[o]}" stroke-width="{stroke}"/>')
    order = []
    for g, (_, acc, dark) in enumerate(GAMES):
        o = g // 2
        th = ((g % 2) * 128 + g * 37) / 256 * 2 * math.pi
        a, b = A[o], A[o] * flat
        ex, ey = a * math.cos(th), b * math.sin(th)
        x = cx + ex * math.cos(t) - ey * math.sin(t); y = cy + ex * math.sin(t) + ey * math.cos(t)
        order.append((math.sin(th), x, y, acc))
    for _, x, y, acc in sorted(order):          # back planets first
        out.append(f'<rect x="{x - planet:.2f}" y="{y - planet:.2f}" width="{2 * planet:.2f}" height="{2 * planet:.2f}" transform="rotate(45 {x:.2f} {y:.2f})" fill="{acc}"/>')
    if core:
        r = 9 * k + 2
        out.append(f'<rect x="{cx - r:.2f}" y="{cy - r:.2f}" width="{2 * r:.2f}" height="{2 * r:.2f}" transform="rotate(45 {cx} {cy})" fill="{HALO}"/>')
        r = 6.5 * k + 1
        out.append(f'<rect x="{cx - r:.2f}" y="{cy - r:.2f}" width="{2 * r:.2f}" height="{2 * r:.2f}" transform="rotate(45 {cx} {cy})" fill="{CORE}"/>')
        out.append(f'<rect x="{cx - 2:.2f}" y="{cy - 2:.2f}" width="4" height="4" fill="#fff"/>')
    return "".join(out)

def wordmark_rects(x, y, scale, gap=2):
    """ORRERY with each letter in one game's colour."""
    return text_rects("ORRERY", x, y, scale, lambda c, _i=iter(range(99)): None) if False else _wm(x, y, scale, gap)

def _wm(x, y, scale, gap):
    out = []
    for i, c in enumerate("ORRERY"):
        out.append(text_rects(c, x, y, scale, GAMES[i][1]))
        x += (len(glyph_rows(c)[0]) + gap) * scale
    return "".join(out)

def wordmark_w(scale, gap=2):
    return sum((len(glyph_rows(c)[0]) + gap) for c in "ORRERY") * scale - gap * scale
