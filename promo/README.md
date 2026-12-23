# ORRERY launch films

Two vertical films for Instagram Reels (1080x1920, 60 fps, H.264 + AAC), made entirely in code from ORRERY's own pixel font,
palette, splash animation and screens. The score and every sound effect are synthesised too. See [PLAN.md](PLAN.md) for the creative plan.

| File | What it is |
|---|---|
| `out/orrery-teaser.mp4` | **LOCKED** (45 s): the story of the lock and Sark's origin. Ends on COMING SOON. |
| `out/orrery-launch.mp4` | **PRESS ANY KEY** (46 s): the launch trailer. Ends on ORRERY IS LIVE. |

## Rendering

Needs Node with `puppeteer-core`, Google Chrome, and Python 3 with `numpy` and `imageio-ffmpeg` (`py -m pip install numpy imageio-ffmpeg`).

```sh
node promo/render.js teaser            # full film -> promo/out/orrery-teaser.mp4
node promo/render.js launch
node promo/render.js launch --stills 1,12.5,41.5    # PNG stills to check a moment
node promo/render.js launch --from 20 --to 30       # render part of a film
```

Environment: `CHROME` (path to Chrome), `PYTHON` (default `py`), `NODE_PATH` (where `puppeteer-core` is installed).
To look at a single frame in a browser, serve the repo root and open `promo/stage.html?film=launch&t=12.5`
(the page needs `window.GLYPHS`, which `render.js` injects; it reads them from `public/js/hero.js`).

## How it works
- `engine.js`: the pixel font, shapes, the six game simulations (real layouts: status bar, key hints), Sark, the orrery, light (bloom, glitch, wipes).
- `teaser.js`, `launch.js`: each film is a pure function of time, plus a cue list (scene markers, every typed letter, key press, planet, slam).
- `audio.py`: reads the cue list and writes the score and sound effects to the frame. The six-note ORRERY motif (C E G A G C) plays whenever the six planets or the six letters appear.
- `render.js`: drives headless Chrome frame by frame, pipes JPEG frames into ffmpeg, then muxes the audio.

## Before posting
- The launch film ends on **LINK IN BIO**: put the site link in the Instagram bio first.
- Instagram covers the bottom fifth of a Reel with the caption; nothing important sits there.
- Suggested cover frames: teaser at 41 s (title), launch at 44 s (IS LIVE).
