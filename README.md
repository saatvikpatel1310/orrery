# ORRERY — the website

The site for **ORRERY**, a six-game arcade for the TI-84 Plus CE Python (ECHO, SNAKE, 2048, BRICKS, FOUR, XO, plus a tiny AI called Sark).
It has a landing page, a step-by-step install guide (three paths by OS version), a downloads page with every file and checksum, and a brand kit.

Plain static HTML/CSS/JS. No framework, no build step on Vercel, no runtime dependencies. `public/` is the finished site and is committed.

## Put it online (GitHub + Vercel)

1. Create an empty repo on GitHub, then from this folder:
   ```
   git init && git add . && git commit -m "ORRERY site"
   git branch -M main
   git remote add origin https://github.com/<you>/orrery-site.git
   git push -u origin main
   ```
2. On vercel.com choose **Add New → Project**, import the repo.
3. Leave **Framework Preset** as *Other*. Vercel reads `vercel.json` (output directory `public`, no build command). Click **Deploy**.
4. Set the real address (see below) and push again.

## Set your real URL

`src/site.config.json` holds `site_url`, currently the stand-in `https://orrery.vercel.app`. It feeds canonical links, share images, the sitemap and structured data. Change it to your real address, then:

```
python3 tools/build.py
git commit -am "Set site URL" && git push
```

## Let players reach you

`feedback_url` in `src/site.config.json` is empty, so the site shows no "Report a problem" links yet. Set it to a public GitHub issues page, a Google Form or a `mailto:` link and rebuild: it appears in the footer, under Troubleshooting, and in the Path B note asking 5.8.5 users how it went.

## Rebuild

Needs Python 3.9+ and `fonttools` + `brotli` (fonts) and `Pillow` (images): `pip install fonttools brotli pillow`.

| Command | What it does |
|---|---|
| `python3 tools/make_font.py` | Rebuilds the "Orrery 5x7" web font |
| `python3 tools/make_shots.py` | Turns captured game frames into `public/img/shots/` |
| `python3 tools/make_files.py` | Refreshes `public/files/`, checksums and the install-pack ZIP |
| `python3 tools/make_brand.py` | Logos, icons, share image, press kit |
| `python3 tools/build.py` | Builds all pages, sitemap, CSS and JS into `public/` |

## Test locally

```
python3 tools/serve.py          # http://127.0.0.1:8765, with clean URLs like Vercel
npm i puppeteer-core            # once; uses your installed Chrome
NODE_PATH=node_modules node tools/verify.js
node tools/test_splash.js       # the hero canvas against real calculator frames (needs the game repo next to this one)
```

On Windows, or anywhere Chrome is not at `/usr/bin/google-chrome`, set `CHROME` to its path; set `PYTHON=py` if `python3` is not on your PATH. `tools/build.py` reads the font from the game repo when it sits next to this one, and otherwise from the copy already inside `public/js/hero.js`.

`verify.js` checks structure, every link and anchor, file sizes and SHA-256 against the manifest, text contrast, keyboard access, the path picker, step tracking, Sark's dialog box, the pinned header, copy buttons, reduced motion and narrow layouts.

## Swap in real screenshots

Dark screens are real ORRERY frames. The light calculator-OS screens, keypads and computer diagrams are **drawn illustrations**. To replace one with a real photo or screenshot, drop a PNG in `public/img/` and point the matching `shot()` / `lcd_os()` call in `tools/build.py` at it.

## Refresh the upstream files

Files in `public/files/` are unmodified releases. Sources and licences are in `public/files/licenses/SOURCES.txt`. Replace the file in `/home/claude/dl`-style staging, then run `tools/make_files.py` and `tools/build.py`. Never hand-edit a bundled binary.

## Licensing

No licence is set for the site's own code and design yet; pick one before you invite contributions. Third-party files keep their own licences. See `NOTICE`.
