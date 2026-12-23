#!/usr/bin/env python3
"""Builds the ORRERY website into public/ (static files; no framework, no runtime dependencies).

    python3 tools/make_font.py && python3 tools/make_shots.py && python3 tools/make_files.py && python3 tools/make_brand.py   # assets (once)
    python3 tools/build.py                                                                                                  # pages
"""
import json, pathlib, shutil, datetime, subprocess, sys
from html import escape as esc
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from components import *

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
CFG = json.loads((ROOT / "src/site.config.json").read_text())
SITE = CFG["site_url"].rstrip("/")
MAN = json.loads((ROOT / "src/files.json").read_text())
YEAR = datetime.date.today().year
COPYRIGHT = "2026" if YEAR <= 2026 else f"2026&ndash;{YEAR}"   # the year ORRERY started, through this year
TI_CONNECT = "https://education.ti.com/en/products/computer-software/ti-connect-ce-sw"
TILP = "https://web.tilp.info"
INEQUALZ = "https://education.ti.com/en/software/details/en/8C7FB96338F9469BB9D970AFC034EC39/inequality-graphing-app"
ARTIFICE = "https://yvantt.github.io/arTIfiCE"

FEEDBACK = CFG.get("feedback_url", "").strip()
VERSION = MAN["orrery"]["title"].split()[-1]   # "v1.0"
TODAY = datetime.date.today().isoformat()

# the brand links home, so the nav carries only places you go to do something
NAV = [("/#games", "Games", None), ("/install", "Install", "install"), ("/downloads", "Downloads", "downloads")]
WM = '<span class="wm" aria-label="ORRERY">' + "".join(f"<b aria-hidden=\"true\">{c}</b>" for c in "ORRERY") + "</span>"


def page(path, page_id, title, desc, body, extra_head="", scripts=("/js/site.js",), og_image="/og.png"):
    url = SITE + ("/" if path == "index" else "/" + path)
    nav = "".join(f'<a href="{h}"{" aria-current=\"page\"" if pid == page_id else ""}>{esc(t)}</a>' for h, t, pid in NAV)
    head = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0a0c12"><meta name="color-scheme" content="dark">
<meta property="og:type" content="website"><meta property="og:site_name" content="ORRERY">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}{og_image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ORRERY in six colours beside a ring of orbiting game icons. Your calculator has a secret arcade.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/orrery5x7.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/atkinson-hyperlegible-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
{extra_head}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap">
<a class="brand" href="/" aria-label="ORRERY home"{" aria-current=\"page\"" if page_id == "home" else ""}><img src="/favicon-32.png" width="32" height="32" alt="">{WM}</a>
<nav class="nav" aria-label="Main">{nav}</nav>
<a class="btn btn--sm head-cta" href="/install">Get ORRERY</a>
</div></header>
<main id="main">
"""
    foot = f"""
</main>
<footer class="site-foot"><div class="wrap">
<div class="cols">
<div><p class="foot-h">{WM}</p><p>Your calculator has a secret arcade. A student project for the TI-84 Plus CE, run by a tiny AI called Sark.</p>
<p>Not affiliated with or endorsed by Texas Instruments. TI-84 Plus CE is a trademark of Texas Instruments.</p></div>
<div><p class="foot-h">Explore</p><ul><li><a href="/">Home</a></li><li><a href="/#games">The six games</a></li><li><a href="/install">Install guide</a></li><li><a href="/install#trouble">Troubleshooting</a></li><li><a href="/downloads">Downloads</a></li><li><a href="/brand">Press kit</a></li>{f'<li><a href="{esc(FEEDBACK)}">Report a problem</a></li>' if FEEDBACK else ""}</ul></div>
<div><p class="foot-h">Built on</p><ul>
<li><a href="{ARTIFICE}">arTIfiCE</a> by YvanTT (GPL-3.0)</li>
<li><a href="https://github.com/MateoConLechuga/Cesium">Cesium</a> by Matt Waltz (BSD-3)</li>
<li><a href="https://github.com/CE-Programming/libraries">CE C libraries</a> (BSD-2)</li>
<li><a href="https://github.com/RoccoLoxPrograms/AsmHook2">AsmHook2</a> by RoccoLoxPrograms</li>
<li>Type: Atkinson Hyperlegible (OFL)</li></ul>
<p class="small"><a href="/downloads#credits">Full credits and licences</a> &middot; <a href="/LICENSE.txt">Licence</a> &middot; <a href="/NOTICE.txt">Third-party notices</a></p></div>
</div>
<p class="small foot-base"><span>&copy; {COPYRIGHT} Saatvik Patel. All rights reserved. &middot; ORRERY {VERSION}</span><span>Use at your own risk, and never in exams.</span></p>
</div></footer>
{"".join(f'<script src="{s}" defer></script>' for s in scripts)}
</body>
</html>
"""
    out = PUB / (path + ".html")
    out.write_text(head + body + foot)
    return out


def sec(id_, inner, cls=""):
    return f'<section id="{id_}"{(" class=" + chr(34) + cls + chr(34)) if cls else ""}><div class="wrap">{inner}</div></section>'


def sch_fig(svg, caption):
    return f'<figure class="fig">{svg}<figcaption><span class="chip chip--ill">Schematic</span><span>{esc(caption)}</span></figcaption></figure>'


def kp_fig(seq, caption):
    return f'<figure class="fig">{keypad(seq)}<figcaption><span class="chip chip--ill">Keypad</span><span>{esc(caption)}</span></figcaption></figure>'


def kb(n):
    return f"{n / 1024:.1f} KB"


# =============================================================================================== HOME
GAMES = [
    ("echo", "ECHO", "Outrun your own past", "Every 8-second round, your last run comes back as a ghost. Grab shards, dodge your past selves.", "11_echo_banner"),
    ("snake", "SNAKE", "Eat. Grow. Don't bite.", "The classic, faster as you grow. Gold bonus apples are worth 5. Plus a daily challenge.", "21_snake_play"),
    ("2048", "2048", "Slide. Merge. Repeat.", "DEL undoes a move. Quit any time and your board is kept right where you left it.", "30_2048_mid"),
    ("bricks", "BRICKS", "Break every last one", "Breakout with endless levels and patterns.", "41_bricks_play"),
    ("four", "FOUR", "Connect Four vs Sark", "Take on Sark at CHILL, SHARP or RUTHLESS, or pass the calculator to a friend.", "54_four_mid"),
    ("xo", "XO", "Tic-tac-toe vs Sark", "CHILL or PERFECT, where Sark cannot lose. Or two players.", "62_xo_cursor"),
]
GAME_ALT = {
    "echo": "ECHO: a dark play field with a small cursor square, a gold shard and a banner reading Round 2, New Echo",
    "snake": "SNAKE: a short green snake heading for a pink apple on a dark field",
    "2048": "2048: a four by four board with tiles 2, 4, 8, 32, 64 and 128 in violet and gold",
    "bricks": "BRICKS: six rows of coloured bricks above a small orange paddle",
    "four": "FOUR: a Connect Four board with pink and yellow discs and a yellow disc about to drop",
    "xo": "XO: a tic-tac-toe board with a blue O, a pink X and the cursor on a ghost X",
}
# the feature tour: each one shown on a real frame instead of described (id, tab, headline, copy, shot, alt, colour)
SPOTLIGHT = [
    ("hide", "Hide key", "One key. Instant graph.",
     "Press Y= in any game and the screen becomes a plain sine graph under the normal status bar. Press any key and the game comes back.",
     "hide", "ORRERY's hide screen: the calculator status bar above a blue sine wave on plain axes, with Any key in the corner", "--violet"),
    ("stats", "Scores that stick", "Every best, kept.",
     "Best score and plays for every game, your favourite, and today's Daily Snake. They live in the archive, so a RAM reset leaves them alone.",
     "stats", "The Stats screen: best score and plays for ECHO, SNAKE, 2048, BRICKS, FOUR and XO, then games played 25 and favourite SNAKE", "--green"),
    ("daily", "Daily Snake", "Same start for everyone.",
     "One shared starting position each day. Play as often as you like; your best today is the one that counts. Compare with your friends.",
     "daily", "The Daily Snake card with today's date, the rules, and Today's best: 0", "--yellow"),
    ("verdict", "Sark's verdict", "He saw that.",
     "Finish a game and Sark tells you what he thought of it. Lose to him at XO and he will say so.",
     "xo-end", "An XO board Sark has won with a line of O's, captioned Sark wins. Bold strategy. Zero results.", "--pink"),
    ("contrast", "High contrast", "For bright rooms.",
     "Pure black, brighter greys and a bold highlight, for sunny classrooms and old screens. Saved between sessions.",
     "contrast", "The ORRERY hub in high contrast mode: a pure black background with the 2048 tile outlined in yellow", "--sky"),
]
FEATURES = [
    ("2048 remembers", "Quit mid-game and the board is waiting for you next time.", "--c:var(--orange)"),
    ("Controls on screen", "Every game shows its keys in a bar along the bottom. CLEAR always gets you back.", "--c:var(--sky)"),
    ("How-to cards", "The first time you open a game, a short card explains it. Reopen any time from the menu.", "--c:var(--pink)"),
    ("Kind to the battery", "After a minute with no key presses, ORRERY dims the backlight and slows the processor.", "--c:var(--green)"),
]


def home():
    games = "".join(
        f'<article class="game g-{g}"><img src="/img/shots/{g}.png" width="320" height="240" alt="{esc(GAME_ALT[g])}" decoding="async" loading="lazy">'
        f'<h3>{esc(n)}{" <span class=" + chr(34) + "chip chip--acc" + chr(34) + ">Original</span>" if g == "echo" else ""}</h3><p class="tl">{esc(tl)}</p><p>{esc(d)}</p></article>' for g, n, tl, d, _ in GAMES)
    feats = "".join(f'<li style="{c}"><h3>{esc(t)}</h3><p>{esc(d)}</p></li>' for t, d, c in FEATURES)
    # every line is one Sark really says in the program
    quotes = ["HI. I'M SARK. I RUN THIS PLACE.", "BACK ALREADY? 25 GAMES IN.", "ONE MORE? I KNOW YOU WANT TO.", "I'VE SEEN BETTER FROM A TI-83.",
              "EVEN THE ROUNDING ERRORS WON.", "BOLD STRATEGY. ZERO RESULTS."]
    q = "".join(f'<p class="quote mb0"><b>SARK</b><span>{esc(x)}</span></p>' for x in quotes)
    hero = f"""
<section class="hero"><div class="wrap">
<div>
<span class="eyebrow">For the TI-84 Plus CE &middot; {VERSION}</span>
<h1><span class="wm" aria-label="ORRERY">{"".join(f'<b aria-hidden="true">{c}</b>' for c in "ORRERY")}</span></h1>
<p class="tag">Your calculator has a secret arcade.</p>
<p class="lede">Six games, one tiny AI called Sark, and a 30 KB program that lives in your calculator's archive. Scores survive resets. No phone, no wifi, no app store.</p>
<div class="row"><a class="btn" href="/install">Get ORRERY free</a><a class="btn btn--ghost" href="#games">See the games</a></div>
<p class="assure">No account. No ads. A pictured guide for every OS up to 5.8.5.</p>
<dl class="hud" aria-label="At a glance">
<div><dt>Games</dt><dd>6</dd></div><div><dt>Host</dt><dd>Sark</dd></div><div><dt>Size</dt><dd>30 KB</dd></div><div><dt>Price</dt><dd>Free</dd></div>
</dl>
</div>
<div class="stage">
<span class="bezel"><canvas id="splash" width="320" height="240" role="img" aria-label="ORRERY's start-up screen playing live: Sark ignites, three orbits draw, six planets in the game colours appear, and the name ORRERY scans in."></canvas></span>
<div class="cap"><span>The real start-up screen, running live.</span><button class="link-btn" id="replay" type="button">Replay</button></div>
</div>
</div></section>
<hr class="rule">"""
    games_sec = sec("games", f"""
<span class="eyebrow">The line-up</span><h2>Six games. One orbit.</h2>
<p class="lede">ECHO is an original. The other five are classics rebuilt for the calculator's colour screen. Every screen below is a real frame from the program.</p>
<div class="games" style="margin-top:32px">{games}</div>""")
    sark = sec("sark", f"""
<div class="split">
<div><span class="eyebrow">Your host</span><h2>The only bot in the building.</h2>
<p class="lede">Sark sits at the centre of the hub. The six games orbit him. He greets you, remembers what you played, and comments on how it went.</p>
<div class="quotes" id="sark-lines">{q}</div></div>
{shot("hub", "The ORRERY hub: Sark at the centre, six game tiles on an orbit around him, and the line: Hi. I'm Sark. I run this place.", "Sark at the centre, the six games on his orbit", big=True)}
</div>""", cls="")
    # without JS: every panel shows, stacked. With JS: site.js turns the tab buttons into a tablist and shows one panel at a time.
    tabs = "".join(f'<button class="spot-tab" type="button" data-for="spot-{i}" style="--c:var({c})">{esc(t)}</button>' for i, t, _, _, _, _, c in SPOTLIGHT)
    panels = "".join(f'<div class="spot-panel" id="spot-{i}" style="--c:var({c})"><div class="spot-copy"><h3>{esc(h)}</h3><p>{esc(d)}</p></div>'
                     f'{shot(s, alt, t + ": a real frame from ORRERY")}</div>' for i, t, h, d, s, alt, c in SPOTLIGHT)
    feat = sec("features", f"""<span class="eyebrow">Details</span><h2>Small things, done properly.</h2>
<p class="lede">Pick one to see it on a real ORRERY screen.</p>
<div class="spot" id="tour"><div class="spot-tabs" aria-label="ORRERY features">{tabs}</div>{panels}</div>
<h3 class="more-h">And the rest</h3><ul class="features">{feats}</ul>""")
    how = sec("how", f"""
<span class="eyebrow">Getting it on your calculator</span><h2>Three steps. Everything is here.</h2>
<p class="lede">If your calculator is on OS 5.5 or newer, TI has blocked programs like ORRERY. The community project arTIfiCE switches them back on. It only restores that one ability, and you can remove it again. The guide walks you through every key press.</p>
<ol class="orbit orbit--row" style="margin-top:32px">
<li><h3>Check your OS</h3><p>Press {k("2nd", "+")} then {k("1")}. Read the first three numbers of the version.</p></li>
<li><h3>Grab the pack</h3><p>One ZIP with ORRERY, the libraries it needs, the jailbreak and a launcher. <a href="/downloads">See what is inside</a>.</p></li>
<li><h3>Follow your path</h3><p>Pick the path that matches your OS and follow it step by step, with a picture of what to expect at each one.</p><p><a class="btn btn--sm" href="/install">Open the install guide</a></p></li>
</ol>""")
    faqs = "".join([
        faq("Is this safe for my calculator?", "<p>ORRERY and the tools around it only add programs and apps, and all of it can be deleted again (see Uninstall in the guide). arTIfiCE's author says it probably does not affect your warranty but promises nothing either way. Use it at your own risk. We are not affiliated with Texas Instruments.</p>"),
        faq("Which calculators work?", "<p>ORRERY is built for the TI-84 Plus CE family. It was developed and tested on a TI-84 Plus CE Python running OS 5.8.2. arTIfiCE also lists the TI-83 Premium CE and the CE-T, but we have not tested ORRERY on those.</p>"),
        faq("Does it work on OS 5.8.5?", "<p>arTIfiCE v3 supports 5.8.5 and the guide includes that path (Path B). ORRERY was tested on 5.8.2, so Path B follows arTIfiCE's official steps and has not yet been run end to end with ORRERY.</p>"),
        faq("Will my scores survive a reset?", "<p>Yes. Scores live in an archived variable, so a RAM reset leaves them alone. Resetting everything, archive included, erases them along with the game.</p>"),
        faq("Can I use it in an exam?", "<p>No. ORRERY is for free time. Exam mode (Press-to-Test) removes the jailbreak files anyway, and games in an exam will almost certainly break your exam rules.</p>"),
        faq("What does it cost?", "<p>Nothing. The bundled tools keep their own open licences; see the <a href=\"/downloads#credits\">credits</a>.</p>"),
    ])
    faq_sec = sec("faq", f'<span class="eyebrow">Before you start</span><h2>Quick answers</h2><div class="faq" style="margin-top:24px">{faqs}</div>')
    cta = f'''<section class="cta-band"><div class="wrap"><span class="eyebrow">Free, start to finish</span><h2>Ready to launch?</h2>
<p class="lede">The guide takes you from "I have a calculator" to the ORRERY hub, one step at a time, with a picture of what you should see at every step.</p>
<div class="row"><a class="btn" href="/install">Open the install guide</a><a class="btn btn--ghost" href="/downloads">Browse the files</a></div></div></section>'''
    ld = json.dumps({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "ORRERY", "applicationCategory": "GameApplication",
                     "operatingSystem": "TI-84 Plus CE", "softwareVersion": VERSION.lstrip("v"), "fileSize": f'{MAN["orrery"]["size"] // 1024} KB',
                     "description": "A free pocket arcade for the TI-84 Plus CE: six games and one tiny AI called Sark in a 30 KB program.",
                     "image": SITE + "/og.png", "downloadUrl": SITE + "/downloads",
                     "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "url": SITE + "/"})
    import re
    faq_ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": m.group(1), "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", m.group(2)).strip()}}
        for m in re.finditer(r"<summary>(.*?)</summary><div class=\"body\">(.*?)</div></details>", faqs, re.S)]})
    body = hero + games_sec + '<hr class="rule">' + sark + '<hr class="rule">' + feat + '<hr class="rule">' + how + '<hr class="rule">' + faq_sec + cta
    return page("index", "home", "ORRERY: your calculator has a secret arcade",
                "ORRERY is a free pocket arcade for the TI-84 Plus CE: ECHO, SNAKE, 2048, BRICKS, FOUR and XO in one 30 KB program, hosted by a tiny AI called Sark. Every file and every step included.",
                body, extra_head=f'<script type="application/ld+json">{ld}</script><script type="application/ld+json">{faq_ld}</script>', scripts=("/js/hero.js", "/js/site.js"))


# =============================================================================================== INSTALL
def install():
    pack = MAN["pack"]
    pack_btn = f'<a class="btn" href="/files/{pack["file"]}" download>Download the pack ({kb(pack["size"])})</a>'
    def opt(v, os_, tag, cls, what, uses, n):
        return (f'<label class="opt"><input type="radio" name="path" value="{v}"><span class="face">'
                f'<em class="ptag {cls}">Path {v.upper()} &middot; {tag}</em><b>{os_}</b><span>{what}</span>'
                f'<span class="uses">{uses} &middot; {n} steps</span></span></label>')
    picker = f"""
<fieldset class="picker"><legend>Which OS is your calculator on?</legend>
<div class="opts">
{opt("a", "5.5 to 5.8.4", "Tested", "ptag--ok", "arTIfiCE v2.1 switches assembly back on, Cesium launches ORRERY. The path ORRERY was built and tested on.", "ORRERY, libraries, arTIfiCE v2.1, Cesium", "%A%")}
{opt("b", "5.8.5", "Official steps", "", "arTIfiCE v3 works through TI's Inequalz app and installs AsmHook2 for you.", "ORRERY, libraries, arTIfiCE v3 (two files), Inequalz", "%B%")}
{opt("c", "5.4 or older", "Shortest", "ptag--ok", "TI had not blocked assembly yet, so there is no jailbreak at all.", "ORRERY and the libraries", "%C%")}
</div></fieldset>
<p id="pickhint" class="pickhint">Pick your OS above and your steps appear below. Not sure which one you have? Check it just above.</p>"""

    about = lcd_os([("ABOUT", "sel"), "TI-84 PLUS CE", "", "OS VERSION:", "  5.8.2.XXXX", "", "READ THE FIRST THREE", "NUMBERS: 5.8.2"],
                   "Calculator screen titled About showing the model name and an OS version that begins 5.8.2", status=False,
                   caption="Your screen shows a few more digits after the version. Ignore them.")
    check = f"""
<span class="eyebrow">Step 2</span><h2>Find your OS version</h2>
<div class="pair">{kp_fig(["2nd", "+", "1"], "Press 2nd, then +, then 1")}{about}</div>
<p>Press {k("2nd")} {k("+")} to open the Memory menu, then {k("1")} for About. Note the first three numbers (for example <strong>5.8.2</strong>).</p>
{note("warn", "Do not update your OS to try to fix things", "<p>TI does not allow going back to an older OS once you update. Leave the calculator on the version it has now.</p>")}"""

    need = f"""
<ul class="checks">
<li><span>A <strong>TI-84 Plus CE</strong>, CE Python or CE-T (or a TI-83 Premium CE). ORRERY was tested on a TI-84 Plus CE Python.</span></li>
<li><span>The <strong>USB cable</strong> that came with it, and a computer. Charge the calculator first so it does not die mid-transfer.</span></li>
<li><span><strong>TI Connect CE</strong> on the computer (<a href="{TI_CONNECT}">free from TI</a>; Windows, macOS and a ChromeOS version). On Linux use <a href="{TILP}">TILP</a>.</span></li>
<li><span>The <strong>ORRERY install pack</strong>: one ZIP with every file this guide uses. {pack_btn.replace('class="btn"', 'class="btn btn--sm"')}</span></li>
</ul>
{note("warn", "Read this once", "<p>This is a community workaround, not an official TI feature. Use it at your own risk; we are not affiliated with TI. Back up anything you care about before you start. Never use games in an exam; Press-to-Test mode removes the jailbreak files anyway.</p>")}"""

    folder_fig = lambda hot: sch_fig(sch_folder([("1_ORRERY", "1" in hot), ("2a_arTIfiCE_OS5.5-5.8.4", "2a" in hot), ("2b_arTIfiCE_OS5.8.5", "2b" in hot), ("3_Cesium", "3" in hot), ("licenses", False)]),
                                     "Unzip the pack. The folders you need for this path are highlighted.")
    connect_step = step("Connect the calculator", f"""
<p>Plug the USB cable into the calculator and the computer, then open TI Connect CE. When it finds the calculator, it appears in the app.</p>
{sch_fig(sch_connect(), "Your TI Connect CE window will look a little different; the idea is the same")}
<p class="small">Chromebook? Use <a href="{TI_CONNECT}">TI Connect CE for ChromeOS</a>. Linux? Use <a href="{TILP}">TILP</a>.</p>""")

    first_launch_keys = f"""<p>Arrow keys walk around the orbit, {k("2nd")} plays, {k("mode")} opens the menu, {k("clear")} quits. Every game shows its own controls along the bottom.</p>"""

    # site.js fills the progress slot once a step is ticked off
    PATH_TOOLS = '<p class="path-tools"><a class="btn btn--sm btn--ghost" href="#paths">Change OS</a><span class="prog" data-prog hidden></span></p>'

    # ---------------- Path A
    a_steps = "".join([
        step("Download and unzip the pack", f"<p>{pack_btn}</p><p>Unzip it. You will use folders <strong>1</strong>, <strong>2a</strong> and <strong>3</strong>.</p>{folder_fig(['1', '2a', '3'])}"),
        connect_step,
        step("Send ORRERY and the libraries", f"""<p>Drag <code>clibs.8xg</code> and <code>ORRERY.8xp</code> (both in folder 1) onto your calculator in TI Connect CE. If it asks where to put them, choose <strong>Archive</strong>.</p>
{sch_fig(sch_drag(["clibs.8xg", "ORRERY.8xp"]), "Drag the files onto the calculator")}
<p class="small">The libraries are the standard CE graphics and keyboard code that ORRERY borrows. If your calculator already has them you can skip that file.</p>"""),
        step("Send Cesium and arTIfiCE", f"""<p>Now send <code>cesium_english.zx0.8xp</code> (folder 3) and <code>arTIfiCE_v2.1.8xp</code> (folder 2a) the same way. On the calculator they show up as <strong>CESIUM</strong> and <strong>A</strong>.</p>
{sch_fig(sch_drag(["cesium_english.zx0.8xp", "arTIfiCE_v2.1.8xp"]), "Same again: drag both onto the calculator")}"""),
        step("Switch assembly on: run program A", f"""<p>On the calculator press {k("prgm")}. If it asks, choose the TI-Basic list. The first program is <strong>A</strong>. Press {k("enter")} to paste it, then {k("enter")} again to run it.</p>
<div class="pair">{kp_fig(["prgm", "enter", "enter"], "prgm, then enter twice")}{lcd_os([("tabs", ["*EXEC", "EDIT", "NEW"]), ("1:A", "sel")], "Calculator Program menu with the EXEC tab open and program A highlighted as the first item", caption="The Program menu. A is first in the list.")}</div>
<p>arTIfiCE shows a list of your assembly programs. <strong>First time only:</strong> move to <strong>CESIUM</strong> with the arrow keys and run it with {k("enter")}. It installs the Cesium app. Then press {k("mode")} to leave arTIfiCE.</p>
{note("tip", "Seeing ERR:INVALID later?", "<p>That means arTIfiCE is not active. Run <strong>A</strong> again, leave with " + k("mode") + ", then launch.</p>")}"""),
        step("Open Cesium and launch ORRERY", f"""<p>Press {k("apps")}, pick <strong>Cesium</strong> and press {k("enter")}. You will see your programs. Press {k("log")} (the green <strong>O</strong> above it) to jump to ORRERY, then press {k("2nd")} or {k("enter")} to run it.</p>
<div class="pair">{kp_fig(["apps", "enter"], "apps, pick Cesium, enter")}{lcd_os([("CESIUM", "hd"), "  APPS", "  USB FLASH DRIVE", ("  ORRERY", "sel"), "  CESIUM"], "Illustration of a Cesium program list with ORRERY highlighted", status=False, caption="Cesium's list. Yours will show your own programs.")}</div>
<p class="small">Shortcut: {k("on")} + {k("prgm")} opens Cesium from anywhere.</p>"""),
        step("Play", f"""<p>The ORRERY splash plays, then the hub appears. Press any key to skip the splash.</p>
<div class="pair">{shot("splash", "The ORRERY start-up screen: three orbits around a glowing core, the six-colour name ORRERY and the line Run by Sark", "The splash")}{shot("hub-sark", "The ORRERY hub with the line: Sark, back already? 25 games in.", "The hub")}</div>{first_launch_keys}
<p><a href="#first-launch">More about the controls</a></p>"""),
        step("Next time", f"""<p>After the calculator resets or reboots: run <strong>A</strong> again ({k("prgm")}, {k("enter")}, {k("enter")}), leave with {k("mode")}, then {k("apps")} &rarr; Cesium &rarr; ORRERY.</p>
<p>If <strong>A</strong> is gone after a RAM reset, send <code>arTIfiCE_v2.1.8xp</code> again. ORRERY and Cesium live in the archive and stay put.</p>"""),
    ])
    path_a = f"""<section class="path" id="path-a" data-path="a"><div class="wrap"><header><span class="eyebrow">Path A</span><h2>OS 5.5 to 5.8.4</h2>
<p>You will use <strong>arTIfiCE v2.1</strong> to switch assembly programs back on, and <strong>Cesium</strong> to launch ORRERY. This is the path ORRERY was built and tested on (OS 5.8.2).</p>{PATH_TOOLS}</header>
<ol class="orbit">{a_steps}</ol></div></section>"""

    # ---------------- Path B
    tell = f' <a href="{esc(FEEDBACK)}">Tell us how it went</a>; it helps the next person.' if FEEDBACK else ""
    inequalz_apps = lcd_os([("APPLICATIONS", "sel"), "1:FINANCE...", "  ...", ("7:INEQUALZ", "sel"), "  ..."], "Illustration of the Applications list with Inequalz highlighted", status=True,
                           caption="Inequalz is in the Apps list on most calculators.")
    y_screen = lcd_os(["X=  PLOT1 PLOT2 PLOT3", "\\Y1=", "\\Y2=", "\\Y3=", "\\Y4=", "\\Y5="], "Illustration of the Inequalz Y equals screen with empty equations Y1 to Y5", status=True,
                      caption="After the splash, stay on this equation screen.")
    b_steps = "".join([
        step("Download and unzip the pack", f"<p>{pack_btn}</p><p>Unzip it. You will use folders <strong>1</strong> and <strong>2b</strong> (and <strong>3</strong> if you want Cesium).</p>{folder_fig(['1', '2b', '3'])}"),
        step("Check that Inequalz is installed", f"""<p>arTIfiCE v3 works through TI's Inequalz app. Press {k("apps")} and look for <strong>Inequalz</strong> in the list. If it is missing, <a href="{INEQUALZ}">download it from TI</a> and send it to the calculator.</p>
<div class="pair">{kp_fig(["apps"], "Press apps")}{inequalz_apps}</div>"""),
        step("Reset the RAM", f"""{note("warn", "This erases everything in RAM", "<p>Programs and variables in RAM are deleted. The archive is not touched. Back up first with TI Connect CE.</p>")}
<p>Press {k("2nd")} {k("+")}, then {k("7")} (Reset), then {k("1")} (All RAM), then {k("2")} to confirm. You can also hold the small <strong>RESET</strong> button on the back for 3 to 4 seconds.</p>
{kp_fig(["2nd", "+", "7", "1", "2"], "2nd, +, 7, 1, 2")}"""),
        connect_step,
        step("Send arTIfiCE.8xp (only this one)", f"""<p>Send <code>1_send_first_arTIfiCE.8xp</code> from folder 2b. <strong>Do not send the second file yet.</strong> On the calculator it shows up as <strong>PPPP</strong>. arTIfiCE's official steps never ask you to run it.</p>
{sch_fig(sch_drag(["1_send_first_arTIfiCE.8xp"], box=172), "Just this one file, for now")}"""),
        step("Open Inequalz and stay on the equation screen", f"""<p>Press {k("apps")}, choose <strong>Inequalz</strong>, press any key past the TI splash and <strong>stay on the Y= screen</strong>.</p>{y_screen}"""),
        step("Send INEQUVAR.8xv", f"""<p>With Inequalz still open on that screen, send <code>2_send_second_INEQUVAR.8xv</code> from folder 2b. The calculator installs <strong>AsmHook2</strong> into your Apps list and restarts by itself.</p>
{sch_fig(sch_drag(["2_send_second_INEQUVAR.8xv"], box=172), "The second file, while Inequalz is open")}"""),
        step("Turn it on once", f"""<p>Press {k("apps")}, open <strong>AsmHook2</strong> once. After that, assembly programs can be launched from the normal Program menu.</p>
{note("info", "If Inequalz says CONFLICTING APPS", "<p>Choose option 2. Inequalz still works; just open AsmHook2 again after leaving it.</p>")}"""),
        step("Send ORRERY and the libraries", f"""<p>Send <code>clibs.8xg</code> and <code>ORRERY.8xp</code> (folder 1), choosing <strong>Archive</strong> if asked.</p>{sch_fig(sch_drag(["clibs.8xg", "ORRERY.8xp"]), "Same as Path A")}"""),
        step("Launch ORRERY", f"""<p>Press {k("prgm")}, pick <strong>ORRERY</strong>, then {k("enter")} twice.</p>
{note("ill", "Not yet tested with ORRERY", "<p>We built and tested ORRERY on OS 5.8.2. If ORRERY does not show up or will not start on 5.8.5, send the Cesium installer (folder 3), run it from the Program menu, then use Cesium: " + k("apps") + " &rarr; Cesium &rarr; ORRERY." + tell + "</p>")}
<div class="pair">{shot("splash", "The ORRERY start-up screen", "What you should see")}{shot("hub-sark", "The ORRERY hub", "Then the hub")}</div>"""),
        step("Next time", f"""<p>After a RAM reset, open <strong>AsmHook2</strong> again from the Apps list. No computer needed.</p>"""),
    ])
    path_b = f"""<section class="path" id="path-b" data-path="b"><div class="wrap"><header><span class="eyebrow">Path B</span><h2>OS 5.8.5</h2>
<p>arTIfiCE v2 does not work on 5.8.5, so this path uses <strong>arTIfiCE v3</strong>, which relies on TI's Inequalz app and installs a small helper called <strong>AsmHook2</strong>. These steps follow arTIfiCE's official instructions.</p>{PATH_TOOLS}</header>
<ol class="orbit">{b_steps}</ol></div></section>"""

    # ---------------- Path C
    c_steps = "".join([
        step("Download and unzip the pack", f"<p>{pack_btn}</p><p>Unzip it. You only need folder <strong>1</strong>.</p>{folder_fig(['1'])}"),
        connect_step,
        step("Send ORRERY and the libraries", f"""<p>Drag <code>clibs.8xg</code> and <code>ORRERY.8xp</code> onto your calculator, choosing <strong>Archive</strong> if asked.</p>{sch_fig(sch_drag(["clibs.8xg", "ORRERY.8xp"]), "Drag the files onto the calculator")}"""),
        step("Launch ORRERY", f"""<p>Press {k("prgm")}, pick <strong>ORRERY</strong>, then press {k("enter")} twice. That is it.</p>
<div class="pair">{shot("splash", "The ORRERY start-up screen", "What you should see")}{shot("hub-sark", "The ORRERY hub", "Then the hub")}</div>
{note("warn", "Keep it that way", "<p>Do not update your calculator's OS. TI does not allow going back, and OS 5.5 and newer needs the jailbreak (Paths A and B).</p>")}"""),
    ])
    path_c = f"""<section class="path" id="path-c" data-path="c"><div class="wrap"><header><span class="eyebrow">Path C</span><h2>OS 5.4 or older</h2>
<p>On these versions TI had not blocked assembly programs yet, so you do not need arTIfiCE or Cesium.</p>{PATH_TOOLS}</header>
<ol class="orbit">{c_steps}</ol></div></section>"""

    # ---------------- Shared
    first = sec("first-launch", f"""
<span class="eyebrow">After it starts</span><h2>Your first five minutes</h2>
<p class="lede">The hub is a ring of six games around Sark. Walk the ring with the arrow keys and press {k("2nd")} to play.</p>
<ul class="keylist"><li>{k("2nd")} plays the highlighted game. {k("mode")} opens the menu: stats, how-to cards, Daily Snake, contrast, reset, about.</li>
<li>{k("clear")} pauses in a game and goes back in menus. In the hub it quits ORRERY.</li>
<li>{k("y=")} hides the screen behind a plain graph. Any key brings it back.</li>
<li>The first time you open a game, a how-to card appears. Find them all again under <strong>How to play</strong> in the menu.</li></ul>
<div class="trio">{shot("menu", "The ORRERY menu with Stats highlighted, then How to play, Daily Snake, Contrast, Reset scores and About", "The menu (MODE in the hub)")}{shot("howto", "A how-to card for 2048 explaining the controls", "A how-to card")}{shot("pause", "The Paused box over a Snake game: Resume, Restart and Quit to hub", "CLEAR in a game pauses it")}</div>""")

    faqs = "".join([
        faq("ERR:INVALID when I start ORRERY", f"""<div class="pair">{lcd_os([("ERR:INVALID", "hd"), ("1:QUIT", "sel")], "Illustration of the calculator error screen showing ERR:INVALID with Quit highlighted", status=False)}<div>
<p>On OS 5.5 and newer this almost always means assembly is not switched on. Path A: run program <strong>A</strong> ({k("prgm")}, {k("enter")}, {k("enter")}), leave with {k("mode")}, then open Cesium. Path B: open <strong>AsmHook2</strong> from the Apps list.</p>
<p>Press {k("1")} to quit the error first.</p></div></div>"""),
        faq("Not enough memory (ERR:MEMORY)", "<p>ORRERY unpacks itself into RAM and needs about 55 KB free to start. Press " + k("2nd") + " " + k("+") + " " + k("2") + " to open Memory Management and archive or delete things sitting in RAM, then try again.</p>"),
        faq("It asks for missing libraries", "<p>Send <code>clibs.8xg</code> from folder 1. Using a Chromebook and TI Connect CE does not send everything inside the group file? Unzip <code>clibs_separately_in_zip.zip</code> (also in folder 1) and send each file separately.</p>"),
        faq("Calculator is busy / nothing happens when I send a file", "<p>Quit any running program, press " + k("on") + ", wait for the home screen, and send again. Closing and reopening TI Connect CE also helps.</p>"),
        faq("Everything vanished after a reset", "<p>RAM resets clear RAM only. ORRERY, Cesium and your scores are in the archive and stay. What is lost is the jailbreak switch: Path A, run <strong>A</strong> again (resend the file if it is gone). Path B, open <strong>AsmHook2</strong> again.</p>"),
        faq("Daily Snake says CLOCK NOT SET", f"""<p>ORRERY uses the calculator's own clock. Quit to the home screen and press {k("mode")}, then press {k("up")} until <strong>SET CLOCK</strong> is highlighted (from the top, up wraps to the bottom) and press {k("enter")}. Fill in the date and choose Save. If you see TURN CLOCK ON instead, choose that first.</p>
<div class="pair">{shot("clock", "ORRERY's Clock not set card: Daily Snake needs today's date, with instructions to set the clock from the Mode screen", "The message you are seeing")}{kp_fig(["mode", "up", "up", "up", "enter"], "mode, then up a few times, then enter")}</div>"""),
        faq("I am taking an exam", "<p>Do not use ORRERY in exams. Press-to-Test mode removes the jailbreak files; after the exam you will need to send them and switch assembly on again.</p>"),
        faq("I cannot find Cesium in the Apps list", "<p>Run the Cesium installer again: " + k("prgm") + " &rarr; <strong>A</strong> (arTIfiCE), pick <strong>CESIUM</strong> and run it. If CESIUM is missing from the list, resend <code>cesium_english.zx0.8xp</code>.</p>"),
    ])
    stuck = f'<p class="small" style="margin-top:24px">Still stuck? <a href="{esc(FEEDBACK)}">Report a problem</a> and say which path, which step, and what the screen shows.</p>' if FEEDBACK else ""
    trouble = sec("trouble", f'<span class="eyebrow">If something goes wrong</span><h2>Troubleshooting</h2><div class="faq" style="margin-top:24px">{faqs}</div>{stuck}')

    unin = sec("uninstall", f"""
<span class="eyebrow">Changing your mind</span><h2>Uninstall</h2>
<div class="faq">{faq("Remove ORRERY and its scores", f'<p>Press {k("2nd")} {k("+")} {k("2")} for Memory Management. Open <strong>Prgm</strong>, highlight <strong>ORRERY</strong> and press {k("del")}. Then open <strong>AppVars</strong> and delete <strong>OrreryS</strong>, which holds your scores. Back up first if you want to keep them.</p>')}
{faq("Remove arTIfiCE, Cesium and AsmHook2", '<p>arTIfiCE\'s author suggests deleting the arTIfiCE variables from the Memory menu, deleting Cesium or AsmHook2 if you installed them, and then doing a RAM reset. Archive or back up anything you want to keep first. Cesium\'s own readme describes removing the Cesium app and its AppVar from the same menu.</p>')}</div>""")

    n_steps = {key: s.count('<li class="st">') for key, s in (("A", a_steps), ("B", b_steps), ("C", c_steps))}
    for key, n in n_steps.items():
        picker = picker.replace(f"%{key}%", str(n))
    head = f"""
<section class="ihead"><div class="wrap">
<span class="eyebrow">Install guide</span><h1>Get ORRERY on your calculator</h1>
<p class="lede">Three stages, one at a time. Every step shows exactly what to press and what you should see.</p>
<ol class="map" aria-label="Stages of this guide">
<li><a href="#need"><b>1</b><span>What you need</span></a></li>
<li><a href="#check"><b>2</b><span>Find your OS</span></a></li>
<li><a href="#paths"><b>3</b><span>Follow your steps</span></a></li>
</ol>
</div></section>
<section id="need" class="tight"><div class="wrap"><span class="eyebrow">Step 1</span><h2>What you need</h2>{need}
<p class="legend"><span class="chip chip--real">Real screen</span> a frame captured from ORRERY. <span class="chip chip--ill">Illustration</span> drawn for this guide; your screen will look a little different.</p></div></section>
<hr class="rule">
<section id="check" class="tight"><div class="wrap">{check}</div></section>
<hr class="rule">
<section id="paths" class="tight"><div class="wrap"><span class="eyebrow">Step 3</span>{picker}</div></section>"""
    body = head + path_a + path_b + path_c + '<hr class="rule">' + first + '<hr class="rule">' + trouble + unin
    return page("install", "install", "Install ORRERY on your TI-84 Plus CE: step-by-step guide",
                "A pictured, step-by-step guide to putting ORRERY on a TI-84 Plus CE, including the arTIfiCE jailbreak for OS 5.5 to 5.8.5. Every file included.", body)


# =============================================================================================== DOWNLOADS
def downloads():
    pack = MAN["pack"]

    def card(e, acc):
        shows = f'<span class="chip">Shows up as: {esc(e["on_calc"])}</span>' if e.get("on_calc") else ""
        lic = f'<span class="chip">{esc(e["licence"])}</span>' if e.get("licence") else ""
        src = f'<a class="btn btn--sm btn--ghost" href="{e["upstream"]}">Official source</a>' if e.get("upstream") else ""
        by = f'<p class="small">By {esc(e["author"])}</p>' if e.get("author") else ""
        return (f'<article class="file" style="--acc:var({acc})"><h3>{esc(e["title"])}</h3><p>{esc(e["what"])}</p>{by}'
                f'<div class="meta">{shows}<span class="chip">{kb(e["size"])}</span>{lic}</div>'
                f'<div class="hash"><b>File</b><span class="fn">{esc(e["file"])}</span></div><div class="hash"><b>SHA-256</b>{e["sha256"]}</div>'
                f'<div class="row"><a class="btn btn--sm" href="/files/{e["file"]}" download aria-label="Download {esc(e["file"])}">Download</a>'
                f'<button class="btn btn--sm btn--ghost" type="button" data-copy="{e["sha256"]}" aria-label="Copy the SHA-256 of {esc(e["file"])}">Copy SHA-256</button>{src}</div></article>')
    o = card(MAN["orrery"], "--core")
    libs = "".join(card(e, "--sky") for e in MAN["libs"])
    jb = "".join(card(e, "--violet") for e in MAN["jailbreak"])
    sh = "".join(card(e, "--orange") for e in MAN["shell"])
    big = f"""<div class="bigdl"><div><span class="eyebrow">Easiest &middot; recommended</span><h2>The whole pack in one ZIP</h2>
<p class="mb0">ORRERY, the libraries, both arTIfiCE versions and Cesium, sorted into numbered folders that match the install guide, with the licences and a short README.</p></div>
<div><a class="btn" href="/files/{pack["file"]}" download>Download the pack ({kb(pack["size"])})</a>
<p class="mb0 sha-line"><span class="eyebrow">SHA-256</span> <code class="sha">{pack["sha256"]}</code> <button class="btn btn--sm btn--ghost" type="button" data-copy="{pack["sha256"]}">Copy</button></p></div></div>"""
    when = f"""
<div class="tablewrap"><table><thead><tr><th>Your OS</th><th>Send these</th></tr></thead><tbody>
<tr><td>5.4 or older</td><td>ORRERY, libraries</td></tr>
<tr><td>5.5 to 5.8.4</td><td>ORRERY, libraries, arTIfiCE v2.1, Cesium</td></tr>
<tr><td>5.8.5</td><td>ORRERY, libraries, arTIfiCE v3 (two files), Inequalz from TI. Cesium optional.</td></tr>
</tbody></table></div><p style="margin-top:16px"><a href="/install">Open the install guide</a> for the order and the key presses.</p>"""
    official = f"""
<ul>
<li><a href="{ARTIFICE}">arTIfiCE</a>: the jailbreak, by YvanTT. <a href="https://github.com/YvanTT/arTIfiCE/releases">Releases</a>.</li>
<li><a href="https://github.com/MateoConLechuga/Cesium/releases">Cesium releases</a>: the launcher, by Matt Waltz.</li>
<li><a href="https://github.com/CE-Programming/libraries/releases">CE C libraries releases</a>: the libraries ORRERY needs.</li>
<li><a href="https://github.com/RoccoLoxPrograms/AsmHook2">AsmHook2</a>: installed on the calculator by the arTIfiCE v3 steps.</li>
<li><a href="{TI_CONNECT}">TI Connect CE</a> and <a href="{INEQUALZ}">Inequalz</a>: from Texas Instruments. We do not redistribute these. <a href="{TILP}">TILP</a> is a free alternative for Linux.</li></ul>
<p>The files above are the unmodified upstream releases, fetched {MAN["retrieved"]}. Newer versions may exist; if you would rather download from the source, the links are here.</p>"""
    verify = f"""
<p>Every file has a SHA-256 checksum. To check one, run this and compare the result with the checksum above (or with <a href="/files/SHA256SUMS.txt">SHA256SUMS.txt</a>):</p>
<p><strong>Windows:</strong> <code>certutil -hashfile ORRERY.8xp SHA256</code></p>
<p><strong>macOS / Linux:</strong> <code>shasum -a 256 ORRERY.8xp</code></p>"""
    credits = f"""
<div class="tablewrap"><table><thead><tr><th>Project</th><th>Author</th><th>Licence</th><th>Source</th></tr></thead><tbody>
<tr><td>arTIfiCE v2.1 and v3</td><td>YvanTT</td><td><a href="/files/licenses/arTIfiCE-GPL-3.0.txt">GPL-3.0</a></td><td><a href="https://github.com/YvanTT/arTIfiCE">github.com/YvanTT/arTIfiCE</a> (corresponding source)</td></tr>
<tr><td>Cesium v3.8.0</td><td>Matt Waltz</td><td><a href="/files/licenses/Cesium-BSD-3-Clause.txt">BSD 3-Clause</a></td><td><a href="https://github.com/MateoConLechuga/Cesium">github.com/MateoConLechuga/Cesium</a></td></tr>
<tr><td>CE C/C++ libraries v15.0</td><td>Matt Waltz and contributors</td><td><a href="/files/licenses/CE-libraries-BSD-2-Clause.txt">BSD 2-Clause</a></td><td><a href="https://github.com/CE-Programming/libraries">github.com/CE-Programming/libraries</a></td></tr>
<tr><td>AsmHook2 (not bundled)</td><td>RoccoLoxPrograms, from jacobly0's asmhook</td><td>see its repository</td><td><a href="https://github.com/RoccoLoxPrograms/AsmHook2">github.com/RoccoLoxPrograms/AsmHook2</a></td></tr>
<tr><td>Atkinson Hyperlegible (website text)</td><td>Braille Institute of America</td><td><a href="/files/licenses/Atkinson-Hyperlegible-OFL.txt">SIL OFL 1.1</a></td><td><a href="https://brailleinstitute.org/freefont">brailleinstitute.org</a></td></tr>
</tbody></table></div>
<p style="margin-top:16px">These files are shared under their own licences, unmodified, with their licence texts in the pack and in full in the <a href="/NOTICE.txt">third-party notices</a>. ORRERY itself is not open source; see its <a href="/LICENSE.txt">licence</a>. ORRERY is not affiliated with Texas Instruments. See also <a href="/files/licenses/SOURCES.txt">where each file came from</a>.</p>"""
    body = (sec("top", f'<span class="eyebrow">Downloads</span><h1>Every file you need</h1><p class="lede">Grab the one ZIP, or pick files one by one. Where each file comes from, and its licence, is listed right on its card.</p><p id="copied" class="sr-only" aria-live="polite"></p>{big}')
            + sec("which", f'<h2>Which files do I send?</h2>{when}', cls="tight")
            + '<hr class="rule">'
            + sec("orrery", f'<span class="eyebrow">Everyone</span><h2>ORRERY and its libraries</h2><p class="groupnote">ORRERY is written in C and borrows graphics, keyboard and save code from the standard CE libraries. Send both.</p><div class="files" id="libs">{o}{libs}</div>', cls="tight")
            + sec("jailbreak", f'<span class="eyebrow">OS 5.5 and newer</span><h2>Jailbreak: arTIfiCE</h2><p class="groupnote">Pick <strong>one</strong>. v2.1 for OS 5.5 to 5.8.4, v3 (two files, in order) for OS 5.8.5 only. Using v3 on other versions is not supported by its author.</p><div class="files">{jb}</div>', cls="tight")
            + sec("launcher", f'<span class="eyebrow">Path A, optional on Path B</span><h2>Launcher: Cesium</h2><p class="groupnote">A program launcher. Run it once and it installs the Cesium app, which lists your programs and starts them.</p><div class="files">{sh}</div>', cls="tight")
            + '<hr class="rule">'
            + sec("official", f'<h2>From the official sources</h2>{official}', cls="tight")
            + sec("verify", f'<h2>Check your downloads</h2>{verify}', cls="tight")
            + sec("credits", f'<h2>Credits and licences</h2>{credits}', cls="tight"))
    return page("downloads", "downloads", "Download ORRERY and everything it needs",
                "Download ORRERY for the TI-84 Plus CE together with the CE libraries, the arTIfiCE jailbreak and the Cesium launcher. Checksums, sources and licences for every file.", body)


# =============================================================================================== BRAND
def brand():
    sw = [("Night", "#0A0C12"), ("Panel", "#161A25"), ("Line", "#2C3346"), ("Muted", "#A2A9BE"), ("Text", "#EAEDF4"), ("Core", "#6FA8FF"),
          ("Echo violet", "#A78BFA"), ("Snake green", "#4ADE80"), ("2048 yellow", "#FACC15"), ("Bricks orange", "#FB923C"), ("Four sky", "#38BDF8"), ("XO pink", "#F472B6")]
    swatches = "".join(f'<div class="sw" style="--c:{h}"><i></i><span>{esc(n)}<br><code>{h}</code></span></div>' for n, h in sw)
    import re
    logos = [("orrery-lockup.svg", "Lockup"), ("orrery-wordmark.svg", "Wordmark"), ("orrery-mark.svg", "Mark"), ("orrery-icon.svg", "App icon")]

    def dims(f):
        m = re.search(r'viewBox="0 0 (\d+) (\d+)"', (PUB / "kit" / f).read_text())
        return int(m.group(1)), int(m.group(2))
    tiles = "".join(f'<div><div class="logo-tile"><img src="/kit/{f}" alt="ORRERY {n.lower()}" width="{dims(f)[0]}" height="{dims(f)[1]}"></div>'
                    f'<p class="small" style="margin-top:8px">{n} &middot; <a href="/kit/{f}" download>SVG</a></p></div>' for f, n in logos)
    frames = [("splash", "Splash"), ("hub", "Hub"), ("echo", "ECHO"), ("snake", "SNAKE"), ("2048", "2048"), ("bricks", "BRICKS"),
              ("four", "FOUR"), ("xo", "XO"), ("stats", "Stats"), ("daily", "Daily Snake"), ("result-echo", "ECHO result"), ("xo-end", "Sark wins")]
    gallery = "".join(f'<figure><a href="/img/shots/{f}.png" download="orrery-{f}.png"><img src="/img/shots/{f}.png" width="320" height="240" alt="ORRERY {esc(n)} screen" loading="lazy" decoding="async"></a>'
                      f'<figcaption>{esc(n)} <span>PNG</span></figcaption></figure>' for f, n in frames)
    body = (sec("top", f"""<span class="eyebrow">Brand kit</span><h1>Press kit</h1>
<p class="lede">Everything you need to write about ORRERY: logos, colours, screens, and a few lines of copy.</p>
<div class="row"><a class="btn" href="/kit/orrery-press-kit.zip" download>Download the press kit</a><a class="btn btn--ghost" href="/og.png">Share image (1200x630)</a></div>""")
            + sec("copy", f"""<h2>The words</h2>
<div class="note"><span class="label">One line</span><p>ORRERY is a free pocket arcade for the TI-84 Plus CE: six games in one 30 KB program, hosted by a tiny AI called Sark.</p></div>
<div class="note"><span class="label">Tagline</span><p>Your calculator has a secret arcade.</p></div>
<div class="note"><span class="label">Short</span><p>ORRERY puts ECHO, SNAKE, 2048, BRICKS, FOUR and XO on your TI-84 Plus CE, hosted by Sark, the only bot in the building. Scores survive resets, 2048 remembers your board, and there is a new Daily Snake every day. Free, with every file and step on the website.</p></div>
<h3>Voice</h3><ul><li>Short, warm, exact. Say what to press.</li><li>Sark talks in capitals and has opinions. The website does not shout.</li><li>Be straight about what is tested and what is not.</li></ul>""")
            + sec("logos", f'<h2>Logos</h2><p>Vector files, drawn from the same pixel grid as the calculator font. Keep clear space equal to the height of one letter and do not recolour the six letters.</p><div class="logos">{tiles}</div>')
            + sec("colour", f'<h2>Colour</h2><p>The palette comes straight from the calculator program. Each game owns one colour, and each letter of ORRERY wears one.</p><div class="swatches">{swatches}</div>')
            + sec("type", f"""<h2>Type</h2><p>Display text uses <strong>Orrery 5x7</strong>, the calculator's own pixel font, at sizes that are multiples of 8 pixels so every dot stays sharp. Body text uses <strong>Atkinson Hyperlegible</strong>, chosen because instructions have to be easy to read.</p>
<p class="wm-xl">{WM}</p><p class="mono" style="display:inline-block">Orrery 5x7: ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789</p>""")
            + sec("screens", f'<h2>Screens</h2><p>Real frames, 320 by 240. Scale by whole numbers (2x, 3x) with nearest-neighbour scaling so the pixels stay square. Click any one for the full-size PNG.</p><div class="gallery">{gallery}</div>')
            + sec("trademark", '<h2>A note on names</h2><p>TI-84 Plus CE is a trademark of Texas Instruments. ORRERY is an independent student project and is not affiliated with or endorsed by Texas Instruments.</p>'))
    return page("brand", "brand", "ORRERY press kit: logos, colours, screens and copy",
                "Logos, colours, real screens and ready-to-use copy for writing about ORRERY, the pocket arcade for the TI-84 Plus CE.", body)


def notfound():
    body = sec("lost", f"""<div class="center" style="padding-block:48px"><span class="eyebrow">Error 404</span><h1>Lost in orbit</h1>
<p class="lede" style="margin-inline:auto">That page is not here. It may have moved, or the link has a typo.</p>
<p class="quote lost-quote"><b>SARK</b>THAT WAS NOT YOUR ORBIT.</p>
<div class="lost-shot">{shot("pause", "ORRERY's Paused box: Resume, Restart and Quit to hub", "Game paused. Pick an option below.", lazy=False)}</div>
<div class="row" style="justify-content:center"><a class="btn" href="/">Resume: back home</a><a class="btn btn--ghost" href="/install">Install guide</a><a class="btn btn--ghost" href="/downloads">Downloads</a></div></div>""")
    return page("404", "404", "Lost in orbit: ORRERY", "This page does not exist.", body, extra_head='<meta name="robots" content="noindex">')


# =============================================================================================== static files
def static_files():
    shutil.copy(ROOT / "src/css/site.css", PUB / "css/site.css")
    shutil.copy(ROOT / "src/js/site.js", PUB / "js/site.js")
    subprocess.run([sys.executable, str(ROOT / "tools/build_hero.py")], check=True)
    (PUB / "site.webmanifest").write_text(json.dumps({"name": "ORRERY", "short_name": "ORRERY", "start_url": "/", "display": "browser",
                                                       "background_color": "#0a0c12", "theme_color": "#0a0c12",
                                                       "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=1))
    pages = ["", "install", "downloads", "brand"]
    (PUB / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                     + "".join(f"<url><loc>{SITE}/{p}</loc><lastmod>{TODAY}</lastmod></url>\n" for p in pages) + "</urlset>\n")
    (PUB / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n")
    for name in ("LICENSE", "NOTICE"):   # the site is distributed, so its licence and third-party notices go with it
        (PUB / (name + ".txt")).write_bytes((ROOT / name).read_bytes())


if __name__ == "__main__":
    (PUB / "css").mkdir(exist_ok=True); (PUB / "js").mkdir(exist_ok=True)
    for fn in (home, install, downloads, brand, notfound):
        print("built", fn().name)
    static_files()
    print("done")
