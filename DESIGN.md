# ORRERY website: design record

## Brief
- **Subject:** ORRERY, a six-game pocket arcade for the TI-84 Plus CE, plus everything a student needs to get it onto a calculator that TI has locked down (OS 5.5 and later).
- **Audience:** students with a TI-84 CE who have never used calculator tooling. They are mid-install, calculator in one hand, often reading on a phone propped against a laptop.
- **Primary action:** get the pack and follow the install guide. The home page pushes one button (GET ORRERY); the guide pushes one thing at a time.
- **Tone:** nerdy, warm, exact.

## Direction
- **Concept:** the site is typeset in ORRERY's own 5x7 calculator font, on the same night-sky palette, and every instruction shows the exact calculator screen you should be looking at. Light "LCD" panels are the calculator's operating system; dark panels are ORRERY itself.
- **Signature:** the hero runs the real splash animation (geometry ported from `main.c`) on a canvas, and the six games take the six letters of ORRERY as their colours, exactly like the splash.
- **Type:** `Orrery 5x7` (generated from `src/font.h` by `tools/make_font.py`) for display, labels and key caps. Atkinson Hyperlegible (OFL) for body text, because instructions must be easy to read.
- **Palette (from `pal.h`):** bg `#0A0C12`, panel `#161A25`, line `#2C3346`, muted `#A2A9BE`, text `#EAEDF4`; game accents violet `#A78BFA`, green `#4ADE80`, yellow `#FACC15`, orange `#FB923C`, sky `#38BDF8`, pink `#F472B6`.
- **Layout:** one column of content (max 72rem), generous gaps, sections separated by thin orbit lines. Install steps hang off a vertical orbit track with a planet node per step.
- **Swap test:** the font, the splash canvas, the colour-per-letter wordmark and the "light LCD = OS, dark LCD = ORRERY" convention only make sense for this product.

## Honesty about images
- Dark 320x240 screens are **real frames** from ORRERY's desktop test build (`tools/make_shots.py`).
- Light calculator-OS screens, keypads and the computer-side diagrams are **drawn illustrations**; they are labelled as such on the page. Replace them with real photos or screenshots by dropping files into `src/img/` (see README).

## Launch review (Nov 2026)
- **Home:** the hero ends in a status-bar strip (games, host, size, price) styled like the bar across the top of every ORRERY game, plus one risk-reducer line (no account, no ads, a guide for every OS). Sark's lines play in a dialog box like the hub's speech bar, typed out, one per "Poke Sark", never auto-advancing. ECHO wears an "Original" tag because it is the one game nobody has seen before.
- **Install:** a three-stage map (what you need, find your OS, follow your steps) replaces six blocks of preamble; the picker cards carry what each path sends and how many steps it takes. Every step can be ticked off: it folds to its title so the next step is always on screen, and progress is kept in the browser (people lose their place when a phone locks mid-install).
- **Header:** pinned on wide screens while reading the guide; on phones the brand and button share a row and the three links sit under them.
- **Feedback:** `feedback_url` in the config switches on "Report a problem" links. Nothing on the site promises a reply channel while it is empty.
- **Show, don't tell (round 2):** ten real frames were unused. The features section is now a tour (tabs on wide screens, stacked cards on phones) where each feature is its real screen: the hide key's plain graph, Stats, Daily Snake, Sark's XO verdict, high contrast. Troubleshooting shows the real CLOCK NOT SET card beside its fix; the first-launch section shows menu, how-to card and pause; the press kit has a 12-frame gallery; the 404 is ORRERY's own pause screen with Sark's line.
- **Keypad diagrams:** press-order badges are square pixel tags, always inside the drawing; repeated arrow presses sit in a row under the arrow.
