// Screenshots + health check of every page at five widths.
// usage: NODE_PATH=path/to/node_modules node tools/shoot.js [outdir] [baseurl]   (CHROME=path to Chrome)
const puppeteer = require("puppeteer-core");
const fs = require("fs"), path = require("path");
const OUT = process.argv[2] || "/tmp/shots", BASE = process.argv[3] || "http://127.0.0.1:8765";
const PAGES = ["/", "/install", "/downloads", "/brand", "/nope"];
const WIDTHS = [320, 360, 768, 1024, 1280];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: "new" });
  let faults = 0;
  for (const p of PAGES) for (const w of WIDTHS) {
    const pg = await b.newPage(); const errs = [], failed = [];
    pg.on("console", m => { if (["error", "warning"].includes(m.type())) errs.push(m.text()); });
    pg.on("pageerror", e => errs.push("pageerror: " + e.message));
    pg.on("requestfailed", r => failed.push(r.url()));
    pg.on("response", r => { if (r.status() >= 400 && !(p === "/nope" && r.url().endsWith("/nope"))) failed.push(r.status() + " " + r.url()); });
    await pg.setViewport({ width: w, height: 900, deviceScaleFactor: 1 });
    await pg.goto(BASE + p, { waitUntil: "networkidle0" });
    await new Promise(r => setTimeout(r, 400));
    const info = await pg.evaluate(() => {
      const de = document.documentElement, bad = [];
      document.querySelectorAll("body *").forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > de.clientWidth + 1 && getComputedStyle(el).position !== "fixed" && !el.closest(".tablewrap") && !el.closest("svg")) bad.push(el.tagName + "." + (el.className && el.className.baseVal === undefined ? el.className : "")); });
      const fonts = [...document.fonts].filter(f => f.status === "loaded").map(f => f.family);
      return { sw: de.scrollWidth, cw: de.clientWidth, h: de.scrollHeight, overflowers: bad.slice(0, 6), fonts: [...new Set(fonts)] };
    });
    const name = (p === "/" ? "home" : p.slice(1)) + "-" + w;
    await pg.screenshot({ path: path.join(OUT, name + ".png"), fullPage: true });
    const flag = (info.sw > info.cw + 1 ? " OVERFLOW(" + info.sw + ">" + info.cw + ")" : "") + (errs.length ? " ERRORS" : "") + (failed.length ? " FAILED" : "") + (info.overflowers.length ? " WIDE:" + info.overflowers.join(",") : "");
    if (flag) faults++;
    console.log(name.padEnd(16), "h=" + info.h, "fonts=" + info.fonts.join("|"), flag, errs.join(" ; "), failed.join(" ; "));
    await pg.close();
  }
  await b.close();
  console.log(faults ? faults + " page/width combinations with faults" : "no faults at any width");
})();
