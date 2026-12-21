"""HTML building blocks for the ORRERY site: keypad diagram, calculator-OS LCD, real-frame figures, schematics."""
from html import escape as esc

# ---------------------------------------------------------------- keypad -------------------------------------------
# A simplified TI-84 Plus CE key layout (drawn for this site, not copied from anyone). Row, column, label.
ROWS = [
    ["y=", "wind", "zoom", "trace", "graph"],
    ["2nd", "mode", "del", None, None],
    ["alpha", "x,t", "stat", None, None],
    ["math", "apps", "prgm", "vars", "clear"],
    ["x-1", "sin", "cos", "tan", "^"],
    ["x2", ",", "(", ")", "/"],
    ["log", "7", "8", "9", "x"],
    ["ln", "4", "5", "6", "-"],
    ["sto>", "1", "2", "3", "+"],
    ["on", "0", ".", "(-)", "enter"],
]
KEY_ID = {"y=": "y=", "2nd": "2nd", "mode": "mode", "del": "del", "alpha": "alpha", "apps": "apps", "prgm": "prgm", "clear": "clear",
          "+": "+", "enter": "enter", "on": "on", "up": "up", "down": "down", "left": "left", "right": "right"}
for d in "0123456789":
    KEY_ID[d] = d


def keypad(seq, label=None):
    """seq: list of key ids to press, in order (a key may appear twice). Highlights them and numbers the order."""
    W, H = 340, 410
    kw, kh, gx, gy, x0, y0 = 62, 26, 6, 6, 3, 68
    out = [f'<svg class="keypad" viewBox="0 0 {W} {H}" role="img" aria-label="{esc(label or "Keypad: press " + ", then ".join(seq))}">']
    out.append(f'<rect class="scr" x="43" y="4" width="254" height="56"/>')
    pos = {}
    for r, row in enumerate(ROWS):
        for c, k in enumerate(row):
            if k is None:
                continue
            x = x0 + c * (kw + gx); y = y0 + r * (kh + gy)
            pos[k] = (x, y)
    # arrow pad (right side of rows 1-2)
    px, py = x0 + 3 * (kw + gx), y0 + 1 * (kh + gy)
    pw, ph = 2 * kw + gx, 2 * kh + gy
    cx, cy = px + pw / 2, py + ph / 2
    arrows = {"up": (cx, py + 3, "M{0} {1}l-9 12h18z"), "down": (cx, py + ph - 15, "M{0} {1}l-9 -12h18z".replace("-12", "12")),
              "left": (px + 3, cy, ""), "right": (px + pw - 3, cy, "")}
    hl = {}
    for i, k in enumerate(seq):
        hl.setdefault(k, []).append(i + 1)
    badges = []   # drawn last so no later key can cover them

    def badge(bx, by, n):
        # a square pixel tag (matches the step nodes), centred on bx, by and kept inside the drawing
        bx, by = min(max(bx, 11), W - 11), min(max(by, 11), H - 11)
        badges.append(f'<g class="badge"><rect x="{bx - 10}" y="{by - 10}" width="20" height="20"/><text x="{bx}" y="{by + 6}">{n}</text></g>')
    for r, row in enumerate(ROWS):
        for c, k in enumerate(row):
            if k is None:
                continue
            x, y = pos[k]
            on = KEY_ID.get(k, k) in hl
            out.append(f'<g class="{"hl" if on else ""}"><rect class="k" x="{x}" y="{y}" width="{kw}" height="{kh}"/>'
                       f'<text x="{x + kw / 2}" y="{y + kh / 2 + 7}">{esc(k)}</text></g>')
            if on:
                # top-right corner; repeated presses of the same key extend the row to the left,
                # numbered left to right so they read in press order (2 3, not 3 2)
                presses = hl[KEY_ID.get(k, k)]
                for j, n in enumerate(presses):
                    badge(x + kw - 4 - (len(presses) - 1 - j) * 22, y - 3, n)
    out.append(f'<rect class="pad" x="{px}" y="{py}" width="{pw}" height="{ph}"/>')
    tri = {"up": f"M{cx} {py + 5}l-8 11h16z", "down": f"M{cx} {py + ph - 5}l-8 -11h16z",
           "left": f"M{px + 6} {cy}l11 -8v16z", "right": f"M{px + pw - 6} {cy}l-11 -8v16z"}
    for k, d in tri.items():
        on = k in hl
        out.append(f'<path d="{d}" fill="{"#facc15" if on else "#626b86"}"/>')
        if on:
            # badges sit in the empty middle of the pad (room for four between the side arrows), reading left to right:
            # centred under the up/down arrow, or beside the left/right arrow on its inner side
            m = len(hl[k])
            first = {"up": cx - (m - 1) * 11, "down": cx - (m - 1) * 11, "left": px + 30, "right": px + pw - 30 - (m - 1) * 22}[k]
            by = {"up": cy, "down": cy, "left": cy, "right": cy}[k]
            for j, n in enumerate(hl[k]):
                badge(first + j * 22, by, n)
    out.extend(badges)
    out.append("</svg>")
    return "".join(out)


# ---------------------------------------------------------------- LCD (calculator OS illustration) ------------------
STATUS = "NORMAL FLOAT AUTO REAL RADIAN MP"


def lcd_os(lines, alt, status=True, caption=None):
    """lines: list of str or (str, cls). cls in {'sel','dim','hd'}; use ('tabs', [...]) for a tab row."""
    body = []
    if status:
        body.append(f'<div class="bar">{esc(STATUS)}</div>')
    for ln in lines:
        if isinstance(ln, tuple) and ln[0] == "tabs":
            body.append('<div class="ln tabs">' + "".join(f'<span class="{"on" if t.startswith("*") else ""}">{esc(t.lstrip("*"))}</span>' for t in ln[1]) + "</div>")
        elif isinstance(ln, tuple):
            body.append(f'<div class="ln {ln[1]}">{esc(ln[0])}</div>')
        else:
            body.append(f'<div class="ln">{esc(ln)}</div>')
    fig = (f'<figure class="fig"><div class="lcd" role="img" aria-label="{esc(alt)}">{"".join(body)}</div>'
           f'<figcaption><span class="chip chip--ill">Illustration</span><span>{esc(caption or "What your screen should look like")}</span></figcaption></figure>')
    return fig


def shot(name, alt, caption=None, big=False, lazy=True):
    cap = caption or "A real frame from ORRERY"
    return (f'<figure class="fig"><span class="bezel"><img src="/img/shots/{name}.png" width="320" height="240" alt="{esc(alt)}" decoding="async"'
            f'{" loading=lazy" if lazy else ""}'
            f'{" class=big" if big else ""}></span>'
            f'<figcaption><span class="chip chip--real">Real screen</span><span>{esc(cap)}</span></figcaption></figure>')


# ---------------------------------------------------------------- computer-side schematics -------------------------
def _calc(x, y, w=64, h=112, hi=False):
    return (f'<rect class="box{" hi" if hi else ""}" x="{x}" y="{y}" width="{w}" height="{h}" rx="6"/>'
            f'<rect x="{x + 8}" y="{y + 8}" width="{w - 16}" height="{(h - 16) * .42:.0f}" fill="#05060a" stroke="#3b4560" stroke-width="2"/>'
            + "".join(f'<rect x="{x + 9 + cx * 9}" y="{y + 8 + (h - 16) * .42 + 10 + cy * 9}" width="7" height="5" fill="#3b4560"/>'
                      for cx in range(5) for cy in range(6)))


def sch_connect():
    return ('<svg class="sch" viewBox="0 0 280 150" role="img" aria-label="Diagram: a laptop with TI Connect CE open, connected by a USB cable to the calculator">'
            '<rect class="box" x="18" y="22" width="126" height="82" rx="4"/><rect class="box" x="6" y="104" width="150" height="10" rx="3"/>'
            '<text class="t" x="81" y="50" text-anchor="middle">TI CONNECT CE</text>'
            '<rect x="34" y="62" width="94" height="28" fill="#0f121a" stroke="#3b4560" stroke-width="2"/><text x="81" y="80" text-anchor="middle">YOUR CALCULATOR</text>'
            '<path class="ln" d="M156 108h40c12 0 12-24 24-24" stroke="#facc15" stroke-width="3"/>'
            '<text class="acc" x="170" y="128" text-anchor="middle">USB CABLE</text>' + _calc(214, 24, 56, 100, hi=True) + '</svg>')


def sch_drag(files, dest="YOUR CALCULATOR", note=None, box=132):
    # box: width of the file boxes. Long names (the pack's 1_send_first_... files) need more; the arrow,
    # the calculator box and the drawing itself move right by the same amount.
    dx = box - 132
    rows = "".join(f'<g><rect class="box" x="16" y="{44 + i * 26}" width="{box}" height="22"/><text class="t" x="24" y="{59 + i * 26}">{esc(f)}</text></g>' for i, f in enumerate(files))
    h = max(132, 52 + 26 * len(files) + 12)
    mid = 44 + 26 * len(files) / 2 - 4
    return (f'<svg class="sch" viewBox="0 0 {320 + dx} {h}" role="img" aria-label="Diagram: drag {esc(", ".join(files))} onto {esc(dest)} in TI Connect CE">'
            f'<text x="16" y="30">FILES ON YOUR COMPUTER</text>{rows}'
            f'<path class="arrow" d="M{154 + dx} {mid:.0f}h40"/><path d="M{194 + dx} {mid - 7:.0f}l10 7l-10 7z" fill="#facc15"/>'
            f'<text class="acc" x="{176 + dx}" y="{mid - 12:.0f}" text-anchor="middle">DRAG</text>'
            f'<rect class="box hi" x="{208 + dx}" y="44" width="96" height="{max(60, 26 * len(files) - 4)}"/><text class="t" x="{256 + dx}" y="{44 + max(60, 26 * len(files) - 4) / 2:.0f}" text-anchor="middle">{esc(dest)}</text>'
            f'<text x="{256 + dx}" y="{44 + max(60, 26 * len(files) - 4) / 2 + 14:.0f}" text-anchor="middle">IN TI CONNECT CE</text></svg>')


def sch_folder(entries):
    rows = "".join(f'<g><rect class="box{" hi" if hot else ""}" x="16" y="{42 + i * 26}" width="248" height="22"/><text class="{"acc" if hot else "t"}" x="24" y="{57 + i * 26}">{esc(n)}</text></g>' for i, (n, hot) in enumerate(entries))
    return (f'<svg class="sch" viewBox="0 0 280 {60 + 26 * len(entries)}" role="img" aria-label="Diagram: the unzipped ORRERY-pack folder with its sub-folders">'
            f'<text x="16" y="28">ORRERY-PACK/ (UNZIPPED)</text>{rows}</svg>')


# ---------------------------------------------------------------- layout helpers -----------------------------------
def k(*names):
    return " ".join(f'<kbd class="key">{esc(n)}</kbd>' for n in names)


def note(kind, label, html):
    cls = {"info": "", "warn": " note--warn", "tip": " note--tip", "ill": " note--ill"}[kind]
    return f'<div class="note{cls}"><span class="label">{esc(label)}</span>{html}</div>'


def step(title, body, n=None):
    # site.js adds a "Mark done" toggle to each step (progress is kept in the browser)
    return f'<li class="st"><h3>{title}</h3>{body}</li>'


def faq(q, a):
    return f'<details><summary>{q}</summary><div class="body">{a}</div></details>'
