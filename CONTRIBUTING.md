# Contributing

ORRERY is a personal project and its code is not open source (see
[LICENSE](LICENSE)), but bug reports and ideas are very welcome. Open an
[issue](https://github.com/saatvikpatel1310/orrery/issues).

## Reporting a problem

Most problems are either with the website or with an install, and they need
different details.

**Something wrong on the website:** the page address (for example
`/install#path-b`), your browser and device, the screen width if it is a
layout problem, and a screenshot.

**Stuck installing ORRERY:** say

- your calculator model and OS version (press **2nd**, **+**, **1** for About;
  the first three numbers are enough, like 5.8.2),
- which path and which step of the [install guide](https://orrery-game.vercel.app/install)
  you were on,
- exactly what the calculator shows (for example `ERR:INVALID`), and
- your computer's operating system and whether you use TI Connect CE or TILP.

A photo of the calculator screen helps. Please leave out anything personal,
such as your name or other files on the calculator.

## Working on the site

Requires Python 3.9 or newer. `public/` is already built, so you can preview it
straight away:

```bash
python3 tools/serve.py     # http://127.0.0.1:8765, with clean URLs like Vercel
```

After editing anything in `src/` or `tools/`, rebuild the pages:

```bash
python3 tools/build.py
```

On Windows, use `py` instead of `python3`.

Before a pull request, run the test suite against the local server. It needs
Node and an installed Chrome:

```bash
npm i puppeteer-core
CHROME="/path/to/chrome" PYTHON=python3 NODE_PATH=node_modules node tools/verify.js
```

Ground rules:

- Edit `src/` and `tools/`, never `public/` by hand. Commit the rebuilt
  `public/` with your change.
- Third-party files in `public/files/` stay unmodified upstream releases.
  Only `tools/make_files.py` changes them, so their checksums stay true.
- The site stays static and self-contained: no framework, no tracking and no
  requests to other sites. Every page must still work with JavaScript off.
- Dark calculator screens are real frames from ORRERY. Anything drawn for the
  guide is labelled as an illustration.
- `tools/verify.js` passes with no failures.
