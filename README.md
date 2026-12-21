<div align="center">

<a href="https://orrery-game.vercel.app"><img src="public/og.png" alt="ORRERY: your calculator has a secret arcade. Six games for the TI-84 Plus CE, run by Sark." width="100%"></a>

# ORRERY · the website

**The official site for ORRERY, a six-game pocket arcade for the TI-84 Plus CE, hosted by a tiny AI called Sark.**
<br>A landing page, a pictured step-by-step install guide, a verified downloads page and a press kit, all typeset in the calculator's own 5x7 pixel font.

[![Live site](https://img.shields.io/badge/live-orrery--game.vercel.app-6FA8FF?style=flat-square&labelColor=161A25)](https://orrery-game.vercel.app)
[![Hosted on Vercel](https://img.shields.io/badge/hosted_on-Vercel-EAEDF4?style=flat-square&logo=vercel&logoColor=EAEDF4&labelColor=161A25)](https://vercel.com)
![No framework](https://img.shields.io/badge/framework-none-4ADE80?style=flat-square&labelColor=161A25)
![Runtime dependencies](https://img.shields.io/badge/runtime_deps-0-FACC15?style=flat-square&labelColor=161A25)
![Checks](https://img.shields.io/badge/automated_checks-433-FB923C?style=flat-square&labelColor=161A25)
![WCAG contrast](https://img.shields.io/badge/WCAG_AA-every_text_node-38BDF8?style=flat-square&labelColor=161A25)
![Works without JS](https://img.shields.io/badge/works_without-JavaScript-F472B6?style=flat-square&labelColor=161A25)

**[Visit the site](https://orrery-game.vercel.app)** · [Install guide](https://orrery-game.vercel.app/install) · [Downloads](https://orrery-game.vercel.app/downloads) · [Press kit](https://orrery-game.vercel.app/brand)

<br>

<img src="docs/readme/splash.gif" alt="ORRERY's start-up animation: a core ignites, three orbits draw in, six coloured planets appear and the name ORRERY scans in letter by letter" width="640">

<sub>The hero of the home page runs this animation live on a <code>&lt;canvas&gt;</code>. It is a 1:1 port of the calculator program's C code, not a video.</sub>

</div>

---

## Contents

- [What this is](#what-this-is)
- [Highlights](#highlights)
- [A tour of the site](#a-tour-of-the-site)
- [How it is built](#how-it-is-built)
- [Design system](#design-system)
- [Engineering notes](#engineering-notes)
- [Project structure](#project-structure)
- [Run it locally](#run-it-locally)
- [Testing](#testing)
- [Deploying](#deploying)
- [Configuration](#configuration)
- [Credits and licences](#credits-and-licences)

---

## What this is

**ORRERY** is a 30 KB C program for the TI-84 Plus CE graphing calculator. It holds six games (**ECHO**, **SNAKE**, **2048**, **BRICKS**, **FOUR** and **XO**) arranged on an orbit around **Sark**, a small AI host who greets you, remembers what you played and has opinions about how it went.

Getting a program like that onto a modern TI-84 is the hard part. Since OS 5.5, Texas Instruments blocks assembly and C programs, so a student needs a community jailbreak, the right libraries, a launcher and a precise sequence of key presses, all of which depend on the OS version.

**This repository is the website that solves that.** It is built for a specific person: a student who has never used calculator tooling, often reading on a phone propped against a laptop, calculator in one hand. Every design decision follows from that:

- **One primary action per page.** The home page pushes one button (*Get ORRERY*); the guide shows one step at a time.
- **Show, don't describe.** Every instruction comes with the exact key presses, drawn on a keypad, and the screen you should be looking at.
- **Honest about what is real.** Dark screens are real frames captured from the program; light calculator screens are drawn illustrations, and the page labels each one.
- **Nothing to break.** Plain static HTML, CSS and JS. No framework, no client-side routing, no third-party requests, and every page works with JavaScript turned off.

## Highlights

| | |
|---|---|
| 🕹️ **Live splash animation** | The hero canvas runs the calculator's start-up animation, ported line by line from C with integer maths, C-style truncating division and colours quantised to the LCD's 5-bit channels. A test compares it pixel-for-pixel with frames captured from the real build. |
| 🔤 **The calculator's own font** | `Orrery 5x7` is generated as a 1.9 KB WOFF2 from the glyph table the calculator uses, so the website and the device share exactly the same letterforms. |
| 🧭 **Three install paths, one at a time** | A path picker (OS 5.4 and older / 5.5 to 5.8.4 / 5.8.5) shows only your steps, deep-links as `#path-a`, `#path-b` or `#path-c`, and falls back to showing all three paths without JavaScript. |
| ✅ **Tick-off steps that survive a phone lock** | Each step can be marked done; it folds to its title so the next step is always on screen. Progress is kept in `localStorage`, with a progress bar and *Start over*. |
| ⌨️ **Generated keypad diagrams** | An SVG TI-84 keypad is drawn from a layout table, with numbered press-order badges, for every key sequence in the guide. |
| 🔐 **Verified downloads** | Every file is listed with its size, SHA-256, licence and upstream source. The manifest is checked against the served bytes, the ZIP's integrity is tested and every TI file's signature and checksum is validated at build time. |
| ♿ **Accessibility first** | Skip link, landmarks, one `h1` per page, WAI-ARIA tabs with arrow-key navigation, live regions, visible focus rings, `prefers-reduced-motion` support, and an automated WCAG contrast check on every visible text node. |
| 🛡️ **Locked-down headers** | A strict Content-Security-Policy (`script-src 'self'`, no inline scripts), `nosniff`, frame protection and a minimal permissions policy, set in `vercel.json`. |
| ⚡ **Small** | The home page needs about 60 KB (gzipped) of HTML, CSS, JS and fonts before images, and the 21 real game frames are lossless palette PNGs, 88 KB in total. |

## A tour of the site

### Home

<img src="docs/readme/hero.png" alt="The home page hero: the six-colour ORRERY wordmark, the tagline Your calculator has a secret arcade, two buttons, a status-bar strip reading Games 6, Host Sark, Size 30 KB, Price Free, and the live splash animation in a bezel on the right" width="100%">

The hero ends in a status-bar strip styled like the bar across the top of every ORRERY game. Next to it, the real start-up screen plays live, with a *Replay* button.

<table>
<tr>
<td width="50%"><img src="docs/readme/games.png" alt="Six game cards, each with a real screenshot: ECHO, SNAKE, 2048, BRICKS, FOUR and XO"></td>
<td width="50%"><img src="docs/readme/sark.png" alt="Sark's section: a dialog box with a typed line and a Poke Sark button, beside the ORRERY hub screenshot"></td>
</tr>
<tr>
<td><b>Six games, one orbit.</b> Every card shows a real frame from the program, in that game's colour. ECHO, the one original game, carries an <i>Original</i> tag.</td>
<td><b>Sark's dialog box.</b> Lines Sark really says in the program are typed out like the hub's speech bar, one per <i>Poke Sark</i>. Without JavaScript they render as a plain list.</td>
</tr>
</table>

<img src="docs/readme/features.png" alt="The feature tour: five tabs (Hide key, Scores that stick, Daily Snake, Sark's verdict, High contrast) above a panel that shows the hide key's plain sine-graph screen" width="100%">

**The feature tour.** On wide screens it is a WAI-ARIA tablist (arrow keys, Home and End, wrap-around); on phones, and without JavaScript, the five features simply stack. Each feature is shown on its real screen instead of being described.

### Install guide

<table>
<tr>
<td width="50%"><img src="docs/readme/install-picker.png" alt="The OS picker with three cards: Path A for 5.5 to 5.8.4 marked Tested, Path B for 5.8.5 marked Official steps, Path C for 5.4 or older marked Shortest, each listing what it sends and how many steps it takes"></td>
<td width="50%"><img src="docs/readme/install-step.png" alt="A generated keypad with 2nd, plus and 1 highlighted and numbered 1, 2, 3, beside an illustration of the About screen showing OS version 5.8.2"></td>
</tr>
<tr>
<td><b>Pick your OS, get only your steps.</b> Each card says what that path sends and how many steps it has, counted from the real step lists at build time.</td>
<td><b>Every key press is drawn.</b> Keypads are SVGs generated from a layout table, with press-order badges, next to an illustration of the screen you should see.</td>
</tr>
</table>

The guide is organised as a three-stage map (*What you need → Find your OS → Follow your steps*), followed by a "first five minutes" section with real screens, eight troubleshooting entries (including the real *CLOCK NOT SET* card) and uninstall instructions.

### Downloads and press kit

<table>
<tr>
<td width="50%"><img src="docs/readme/downloads.png" alt="The downloads page: Every file you need, with a large card offering the whole pack in one ZIP and its SHA-256 with a Copy button"></td>
<td width="50%"><img src="docs/readme/palette.png" alt="The press kit colour section: twelve swatches from Night #0A0C12 to XO pink #F472B6"></td>
</tr>
<tr>
<td><b>Downloads.</b> One recommended ZIP, sorted into numbered folders that match the guide, plus every file on its own card with size, SHA-256 (one-click copy), licence and official source. The page also shows how to verify a checksum on Windows, macOS and Linux.</td>
<td><b>Press kit.</b> Logo SVGs, the palette, ready-to-use copy, the voice guidelines and a gallery of 12 real frames, each a PNG download.</td>
</tr>
</table>

### Phones, and the 404

<img src="docs/readme/mobile.png" alt="Three phone screenshots side by side: the home page, the install guide's stage map, and the downloads page" width="100%">

On phones the header keeps the brand and the button on one row with the links underneath, the guide's figures stack, and the hero strip tightens. The 404 page is ORRERY's own pause screen, with a line from Sark:

<p align="center"><img src="docs/readme/404.png" alt="The 404 page: Lost in orbit, with Sark saying That was not your orbit, above the ORRERY pause screen and buttons back home" width="70%"></p>

## How it is built

There is no framework and no build step on Vercel. A small Python generator writes the finished site into `public/`, which is committed and served as-is.

```mermaid
flowchart LR
    subgraph inputs["Inputs"]
        CFG["src/site.config.json<br/>site URL, feedback link"]
        MAN["src/files.json<br/>file manifest: sizes, SHA-256,<br/>licences, sources"]
        CSS["src/css/site.css"]
        JS["src/js/site.js"]
        HERO["src/js/hero.src.js<br/>splash, ported from C"]
    end
    subgraph tools["tools/ (Python 3)"]
        BUILD["build.py<br/>pages, sitemap, robots,<br/>manifest, JSON-LD"]
        COMP["components.py<br/>keypad SVG, LCD, schematics,<br/>real-frame figures"]
        BH["build_hero.py<br/>injects the glyph table"]
        ASSETS["make_font · make_shots<br/>make_files · make_brand"]
    end
    OUT[("public/<br/>static site")]
    V["Vercel<br/>cleanUrls + security headers"]
    CFG --> BUILD
    MAN --> BUILD
    COMP --> BUILD
    CSS --> BUILD
    JS --> BUILD
    HERO --> BH --> OUT
    BUILD --> OUT
    ASSETS --> OUT
    OUT --> V
```

- **`tools/build.py`** writes every page from Python f-strings: a shared `page()` shell (meta tags, Open Graph, header, footer), then one function per page. It also writes the sitemap, `robots.txt`, the web manifest and the JSON-LD (`SoftwareApplication` and `FAQPage`).
- **`tools/components.py`** holds the building blocks: the keypad diagram, the calculator-OS "LCD" illustration, real-frame figures, and the computer-side schematics (USB connection, dragging files, the unzipped pack).
- **Asset tools** run once, when the game changes: `make_font.py` (the pixel web font), `make_shots.py` (real frames to lossless PNGs), `make_files.py` (downloads, checksums, the install-pack ZIP) and `make_brand.py` (logos, icons, share image, press-kit ZIP).

## Design system

The site borrows its identity from the calculator program itself.

| Role | Colour | | Role | Colour |
|---|---|---|---|---|
| Night (background) | `#0A0C12` | | ECHO violet | `#A78BFA` |
| Panel | `#161A25` | | SNAKE green | `#4ADE80` |
| Line | `#2C3346` | | 2048 yellow | `#FACC15` |
| Muted text | `#A2A9BE` | | BRICKS orange | `#FB923C` |
| Text | `#EAEDF4` | | FOUR sky | `#38BDF8` |
| Core (Sark) | `#6FA8FF` | | XO pink | `#F472B6` |

- **Palette:** taken straight from the program's `pal.h`. Each game owns one colour, and each letter of the ORRERY wordmark wears one, in game order, exactly like the splash screen.
- **Type:** `Orrery 5x7` for display text, labels and key caps, always at multiples of 8 px so every pixel stays sharp; **Atkinson Hyperlegible** for body text, because instructions must be easy to read.
- **A visual convention:** a *light* LCD panel is the calculator's operating system; a *dark* panel is ORRERY. The legend at the top of the guide explains it, and each figure carries a *Real screen* or *Illustration* tag.
- **Shape and motion:** hard 4 px offset shadows, square "pixel" step nodes on a dotted orbit track, and stepped `steps(3)` transitions instead of smooth easing.

The full design record (brief, audience, direction and review notes) is in [`DESIGN.md`](DESIGN.md).

## Engineering notes

<details>
<summary><b>The splash is a port, not a video</b></summary>

`src/js/hero.src.js` reimplements the calculator's `splash_frame()` and orbit maths with the same 256-entry sine table, integer arithmetic and C truncating division (`Math.trunc`), and quantises every colour to the LCD's 5-bit channels. `tools/build_hero.py` injects the calculator's glyph table, and `tools/test_splash.js` renders frames in Node and compares them byte-for-byte with frames captured from the real build. In the browser the animation runs at the calculator's 30 fps, pauses when off-screen or in a background tab, and draws one finished still frame under `prefers-reduced-motion`.
</details>

<details>
<summary><b>Progressive enhancement</b></summary>

`site.js` adds behaviour to HTML that is already complete:

| Without JavaScript | With JavaScript |
|---|---|
| All three install paths are visible | The picker shows one path, updates the URL hash and scrolls to it |
| Five feature panels stacked | A WAI-ARIA tablist on wide screens (stacked again on phones) |
| Sark's lines as a list | A typed-out dialog box with *Poke Sark* |
| Steps are plain instructions | *Mark done* toggles, saved progress, *Start over* |
| Checksums are selectable text | One-click *Copy SHA-256*, announced to screen readers |

Every enhancement degrades quietly: `localStorage` failures (private mode) just mean progress is not kept, and clipboard access falls back to `execCommand`.
</details>

<details>
<summary><b>Accessibility</b></summary>

- Skip link, `header`/`nav`/`main`/`footer` landmarks, exactly one `h1` per page and no skipped heading levels (all checked automatically).
- Every image has meaningful alt text describing what the frame shows; every figure says whether it is a real screen or an illustration.
- Keypad SVGs carry an `aria-label` that spells out the whole key sequence ("Keypad: press 2nd, then +, then 1").
- Tabs follow the WAI-ARIA tabs pattern; the step toggles have explicit labels ("Mark done: step 5, Switch assembly on: run program A").
- Copy actions and Sark's lines use polite live regions.
- A contrast checker walks every visible text node on every page, composites semi-transparent backgrounds, and fails the build below WCAG AA.
- `prefers-reduced-motion` turns off smooth scrolling, transitions, the caret blink, the typing effect and the splash animation.
</details>

<details>
<summary><b>Security and privacy</b></summary>

Set in `vercel.json` for every response:

```
Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline';
                         script-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'self';
                         form-action 'none'; frame-ancestors 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

Everything, fonts included, is self-hosted: the site makes no third-party requests, sets no cookies and has no analytics. Files under `/files/` are served with `Content-Disposition: attachment`.
</details>

<details>
<summary><b>Download integrity</b></summary>

`src/files.json` is the single source of truth for every download: file name, size, SHA-256, licence, author and upstream release. `tools/make_files.py` validates each TI file (`**TI83F*` signature, declared length and checksum, and the on-calculator name) before anything is published. The test suite then fetches every served file and checks its size and hash against the manifest and `SHA256SUMS.txt`, tests the install-pack ZIP's integrity and checks that the pack contains every file the guide refers to.
</details>

<details>
<summary><b>SEO and sharing</b></summary>

Unique titles and descriptions, canonical URLs, Open Graph and Twitter card tags with a 1200x630 share image, a sitemap with `lastmod`, `robots.txt`, a web manifest, and JSON-LD for `SoftwareApplication` (free offer, version, file size) and `FAQPage` (generated from the FAQ markup, so it can never drift from the page).
</details>

## Project structure

```
orrery/
├── public/                  # the finished site; Vercel serves this folder as-is
│   ├── index.html           #   home
│   ├── install.html         #   install guide (three paths)
│   ├── downloads.html       #   every file, checksum and licence
│   ├── brand.html           #   press kit
│   ├── 404.html
│   ├── css/ js/ fonts/      #   built CSS and JS, self-hosted fonts
│   ├── img/shots/           #   21 real ORRERY frames (320x240, lossless)
│   ├── files/               #   downloads, SHA256SUMS.txt, licence texts
│   └── kit/                 #   logos, icons, press-kit ZIP
├── src/
│   ├── css/site.css         # all styles, token-first
│   ├── js/site.js           # picker, tabs, step tracking, Sark, copy buttons
│   ├── js/hero.src.js       # the splash animation (glyphs injected at build)
│   ├── files.json           # download manifest
│   └── site.config.json     # site URL and feedback link
├── tools/
│   ├── build.py             # builds every page, sitemap, robots, manifest
│   ├── components.py        # keypad, LCD, figures, schematics
│   ├── build_hero.py        # hero.src.js + glyph table -> public/js/hero.js
│   ├── pixfont.py           # the calculator's glyph table and pixel drawing helpers
│   ├── make_font.py         # Orrery 5x7 web font
│   ├── make_shots.py        # captured frames -> public/img/shots
│   ├── make_files.py        # downloads, checksums, install pack
│   ├── make_brand.py        # logos, icons, share image, press kit
│   ├── serve.py             # local server with Vercel-style clean URLs
│   ├── verify.js            # the full test suite (headless Chrome)
│   ├── shoot.js             # screenshots of every page at five widths
│   └── test_splash.js       # pixel-exact splash test against real frames
├── docs/readme/             # images used in this README (not deployed)
├── DESIGN.md                # design record
├── NOTICE                   # third-party material
└── vercel.json              # output dir, clean URLs, headers, caching
```

## Run it locally

You only need Python to preview the site, because `public/` is already built.

```bash
git clone https://github.com/saatvikpatel1310/orrery.git
cd orrery
python3 tools/serve.py            # http://127.0.0.1:8765
```

`serve.py` behaves like Vercel with `cleanUrls` (`/install` serves `install.html`) and returns the custom 404 page. On Windows use `py` instead of `python3`.

### Rebuild after editing

Edit files in `src/` or `tools/`, never in `public/` directly, then:

```bash
python3 tools/build.py            # pages, CSS, JS, sitemap, robots.txt, manifest
```

The asset tools only need to run when the game itself changes. They need Python 3.9+ with `pip install fonttools brotli pillow`, and some read from the game's source repository when it sits next to this one:

| Command | What it does |
|---|---|
| `python3 tools/make_font.py` | Rebuilds the `Orrery 5x7` web font from the glyph table |
| `python3 tools/make_shots.py` | Turns captured game frames into `public/img/shots/` |
| `python3 tools/make_files.py` | Refreshes `public/files/`, the checksums and the install-pack ZIP |
| `python3 tools/make_brand.py` | Logos, icons, share image, press kit |
| `python3 tools/build.py` | Builds every page into `public/` |

`build.py` works without the game repository: it reads the glyph table from the copy already embedded in `public/js/hero.js`.

## Testing

`tools/verify.js` drives headless Chrome through the running site and runs **433 checks**:

| Area | What is checked |
|---|---|
| Structure | One `h1`, no skipped heading levels, unique titles and ids, `lang`, landmarks, meta description, canonical and `og:image` on every page |
| Images and controls | Every image has alt text and dimensions; no empty links, unnamed buttons or unlabelled inputs |
| Links | All 205 internal links, resources and `#anchors` resolve |
| Downloads | Every file's size and SHA-256 match the manifest and `SHA256SUMS.txt`; the pack passes a ZIP integrity test and contains every file the guide names |
| Contrast | Every visible text node on every page meets WCAG AA, including all three install paths |
| Keyboard | Every focusable element is reachable with Tab and shows a visible focus ring |
| Behaviour | Path picker, deep links, the no-JavaScript fallback, accordions, copy to clipboard, the splash (animates, replays, still under reduced motion), step tracking across a reload, Sark's dialog box, tab keyboard navigation, phone stacking, keypad badges inside the drawing and in press order, the pinned header, and no console errors |
| Canonical URLs | Every page's canonical link and share image use the `site_url` from the config |
| Narrow and tablet screens | At 320, 768 and 900 px: the header wordmark clears the button, calculator-screen illustrations are not cut off, long file names never spill out of their box, and wrapped button labels keep their line spacing; triple-length headings at 320 px and 200% zoom cause no horizontal scrolling |

```bash
python3 tools/serve.py &                       # terminal 1
npm i puppeteer-core                           # once; uses your installed Chrome
CHROME="/path/to/chrome" NODE_PATH=node_modules node tools/verify.js
```

Set `CHROME` to your Chrome or Chromium binary (it defaults to `/usr/bin/google-chrome`), and `PYTHON=py` on Windows. `tools/shoot.js` saves screenshots of every page at five widths for a visual check.

## Deploying

The site deploys to [Vercel](https://vercel.com) with no build step:

1. Import the repository in Vercel (**Add New → Project**).
2. Leave **Framework Preset** as *Other*. Vercel reads `vercel.json`: output directory `public`, no build or install command, clean URLs, no trailing slashes, security headers and cache rules.
3. Deploy. Every push to `main` redeploys; other branches get preview URLs.

Any static host works too: serve `public/` with `.html` extensions resolved and `404.html` as the not-found page.

## Configuration

`src/site.config.json` holds the two values that change between deployments. Edit them, then run `python3 tools/build.py`.

| Key | Purpose |
|---|---|
| `site_url` | The public address. Feeds canonical links, Open Graph URLs and the share image, the sitemap, `robots.txt` and the structured data. |
| `feedback_url` | Optional. A GitHub issues page, a form or a `mailto:` link. When set, *Report a problem* links appear in the footer, under Troubleshooting and in the Path B note. When empty, the site promises no reply channel. |

To refresh a third-party file, replace it in your staging folder, then run `tools/make_files.py` and `tools/build.py`. Never hand-edit a bundled binary; the checksums will catch it.

## Credits and licences

The downloads are unmodified upstream releases, each redistributed under its own licence, with the licence texts in `public/files/licenses/` and inside the install pack:

| Project | Author | Licence |
|---|---|---|
| [arTIfiCE](https://yvantt.github.io/arTIfiCE) v2.1 and v3 | YvanTT | GPL-3.0 |
| [Cesium](https://github.com/MateoConLechuga/Cesium) v3.8.0 | Matt Waltz | BSD-3-Clause |
| [CE C/C++ libraries](https://github.com/CE-Programming/libraries) v15.0 | Matt Waltz and contributors | BSD-2-Clause |
| [Atkinson Hyperlegible](https://brailleinstitute.org/freefont) | Braille Institute of America | SIL OFL 1.1 |

[AsmHook2](https://github.com/RoccoLoxPrograms/AsmHook2), TI Connect CE, TILP and Inequalz are linked, not bundled. See [`NOTICE`](NOTICE) for details.

No licence has been chosen yet for the site's own code and design, so all rights are reserved for now.

> [!NOTE]
> ORRERY is an independent student project and is not affiliated with or endorsed by Texas Instruments. "TI-84 Plus CE" is a trademark of Texas Instruments. Use it at your own risk, and never in exams.

<div align="center">
<br>
<sub>Built by <a href="https://github.com/saatvikpatel1310">Saatvik Patel</a> · Typeset in a 5x7 pixel font, one game colour per letter.</sub>
</div>
