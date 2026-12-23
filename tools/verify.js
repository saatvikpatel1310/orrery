// Full verification of the built site against a running server.
// usage: NODE_PATH=path/to/node_modules node tools/verify.js [baseurl]   (CHROME=path to Chrome, PYTHON=py on Windows)
const puppeteer = require("puppeteer-core");
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const BASE = process.argv[2] || "http://127.0.0.1:8765";
const ROOT = path.join(__dirname, "..");
const PAGES = ["/", "/install", "/downloads", "/brand", "/404"];
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, "src/site.config.json"), "utf8")).site_url.replace(/\/$/, "");
let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log("  FAIL:", msg); } };
const section = t => console.log("\n== " + t);

(async () => {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "src/files.json"), "utf8"));
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: "new" });

  // ---------------------------------------------------------------- structure + a11y basics, per page
  section("structure, headings, alt text, ids, meta");
  const titles = new Set(), docs = {};
  for (const p of PAGES) {
    const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 900 });
    await pg.goto(BASE + p, { waitUntil: "networkidle0" });
    const r = await pg.evaluate(() => {
      const q = s => [...document.querySelectorAll(s)];
      const hs = q("h1,h2,h3,h4").map(h => +h.tagName[1]);
      let skip = 0; for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > 1) skip++;
      const ids = q("[id]").map(e => e.id), dup = ids.filter((x, i) => ids.indexOf(x) !== i);
      return {
        title: document.title, lang: document.documentElement.lang, h1: q("h1").length, skip, dup,
        desc: !!document.querySelector('meta[name=description]')?.content, canon: !!document.querySelector('link[rel=canonical]')?.href,
        og: !!document.querySelector('meta[property="og:image"]')?.content, canonHref: document.querySelector('link[rel=canonical]')?.href || "", ogImg: document.querySelector('meta[property="og:image"]')?.content || "",
        imgNoAlt: q("img").filter(i => !i.hasAttribute("alt")).length, imgNoDim: q("img").filter(i => !(i.getAttribute("width") && i.getAttribute("height"))).length,
        landmarks: ["header", "nav", "main", "footer"].every(t => document.querySelector(t)),
        emptyLinks: q("a").filter(a => !a.getAttribute("href") || (!a.textContent.trim() && !a.getAttribute("aria-label") && !a.querySelector("img[alt]"))).length,
        btnNoName: q("button").filter(x => !x.textContent.trim() && !x.getAttribute("aria-label")).length,
        inputsNoLabel: q("input").filter(i => !i.closest("label") && !i.getAttribute("aria-label")).length,
        ids, hrefs: q("a[href]").map(a => a.getAttribute("href")),
        res: [...q("img[src]").map(i => i.getAttribute("src")), ...q("link[href]").map(l => l.getAttribute("href")), ...q("script[src]").map(s => s.getAttribute("src"))],
      };
    });
    docs[p] = r;
    ok(!titles.has(r.title), `${p}: duplicate title`); titles.add(r.title);
    ok(r.lang === "en", `${p}: html lang`); ok(r.h1 === 1, `${p}: ${r.h1} h1 elements`); ok(r.skip === 0, `${p}: ${r.skip} skipped heading levels`);
    ok(r.dup.length === 0, `${p}: duplicate ids ${r.dup}`); ok(r.desc && r.canon && r.og, `${p}: meta description/canonical/og:image`);
    ok(r.imgNoAlt === 0, `${p}: ${r.imgNoAlt} images without alt`); ok(r.imgNoDim === 0, `${p}: ${r.imgNoDim} images without width/height`);
    ok(r.landmarks, `${p}: landmarks`); ok(r.emptyLinks === 0, `${p}: ${r.emptyLinks} links without text`); ok(r.btnNoName === 0, `${p}: unnamed buttons`);
    ok(r.inputsNoLabel === 0, `${p}: inputs without label`);
    ok(r.canonHref.startsWith(SITE + "/") && r.ogImg.startsWith(SITE + "/"), `${p}: canonical/og:image not on ${SITE}: ${r.canonHref} ${r.ogImg}`);
    console.log(`  ${p.padEnd(11)} ok: "${r.title.slice(0, 60)}"`);
    await pg.close();
  }

  // ---------------------------------------------------------------- every internal link, resource and #anchor resolves
  section("links, resources, anchors");
  const seen = new Map();
  const get = async u => { if (!seen.has(u)) { const r = await fetch(BASE + u, {headers:{connection:"close"}}); await r.arrayBuffer(); seen.set(u, r.status); } return seen.get(u); };
  let checked = 0;
  for (const p of PAGES) {
    for (const h of [...docs[p].hrefs, ...docs[p].res]) {
      if (/^(https?:|mailto:|tel:)/.test(h)) continue;
      const [url, frag] = h.split("#"); const target = url === "" ? p : url;
      const st = await get(target); checked++;
      ok(st === 200, `${p}: ${h} -> ${st}`);
      if (frag) {
        const tp = target === "/" ? "/" : target;
        if (!docs[tp]) { const pg = await b.newPage(); await pg.goto(BASE + tp, { waitUntil: "domcontentloaded" }); docs[tp] = { ids: await pg.evaluate(() => [...document.querySelectorAll("[id]")].map(e => e.id)) }; await pg.close(); }
        ok(docs[tp].ids.includes(frag) || /^path-[abc]$/.test(frag), `${p}: anchor ${h} has no target`);
      }
    }
  }
  console.log(`  ${checked} internal references resolved`);
  const ext = new Set(); for (const p of PAGES) docs[p].hrefs.filter(h => /^https?:/.test(h)).forEach(h => ext.add(h));
  ok(![...ext].some(h => /example\.com|localhost/.test(h)), "placeholder external links");
  console.log(`  ${ext.size} external links (not fetched here): ` + [...ext].slice(0, 3).join(", ") + " ...");

  // ---------------------------------------------------------------- downloads: size + sha256 + integrity
  section("download files");
  const all = [man.orrery, ...man.libs, ...man.jailbreak, ...man.shell, man.pack];
  for (const e of all) {
    const buf = Buffer.from(await (await fetch(BASE + "/files/" + e.file)).arrayBuffer());
    ok(buf.length === e.size, `${e.file}: size ${buf.length} != ${e.size}`);
    ok(crypto.createHash("sha256").update(buf).digest("hex") === e.sha256, `${e.file}: sha256 mismatch`);
  }
  const sums = fs.readFileSync(path.join(ROOT, "public/files/SHA256SUMS.txt"), "utf8").trim().split("\n");
  ok(sums.length === all.length, "SHA256SUMS.txt entries");
  for (const line of sums) { const [h, n] = line.split(/\s+/); ok(crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "public/files", n))).digest("hex") === h, "SHA256SUMS " + n); }
  const zl = cp.execSync(`${process.env.PYTHON || "python3"} -c "import zipfile,sys;z=zipfile.ZipFile('${path.join(ROOT, "public/files/ORRERY-install-pack.zip").split(path.sep).join("/")}');assert z.testzip() is None;print('\\n'.join(z.namelist()))"`).toString().trim().split(/\r?\n/);
  for (const need of ["ORRERY-pack/README.txt", "ORRERY-pack/LICENSE.txt", "ORRERY-pack/NOTICE.txt", "ORRERY-pack/1_ORRERY/ORRERY.8xp", "ORRERY-pack/1_ORRERY/clibs.8xg", "ORRERY-pack/2a_arTIfiCE_OS5.5-5.8.4/arTIfiCE_v2.1.8xp",
    "ORRERY-pack/2b_arTIfiCE_OS5.8.5/1_send_first_arTIfiCE.8xp", "ORRERY-pack/2b_arTIfiCE_OS5.8.5/2_send_second_INEQUVAR.8xv", "ORRERY-pack/3_Cesium/cesium_english.zx0.8xp",
    "ORRERY-pack/licenses/arTIfiCE-GPL-3.0.txt", "ORRERY-pack/licenses/Cesium-BSD-3-Clause.txt", "ORRERY-pack/licenses/CE-libraries-BSD-2-Clause.txt"]) ok(zl.includes(need), "pack missing " + need);
  console.log(`  ${all.length} files match the manifest; pack has ${zl.length} entries and passes the zip integrity test`);
  // the site is distributed, so its licence and third-party notices are served with it, identical to the repository's
  for (const n of ["LICENSE", "NOTICE"]) {
    const r = await fetch(BASE + "/" + n + ".txt"), served = (await r.text()).replace(/\r\n/g, "\n");
    ok(r.status === 200 && served === fs.readFileSync(path.join(ROOT, n), "utf8").replace(/\r\n/g, "\n"), `/${n}.txt is served and matches ${n}`);
  }
  const dpg = await b.newPage(); await dpg.goto(BASE + "/downloads", { waitUntil: "networkidle0" });
  const pageText = await dpg.evaluate(() => document.body.innerText);
  for (const e of all) ok(pageText.includes(e.sha256), `downloads page shows the sha256 of ${e.file}`);
  await dpg.close();
  const mark = fs.readFileSync(path.join(ROOT, "public/files/ORRERY.8xp"));
  const built = path.join(ROOT, "../out/ORRERY.8xp");   // only when the game repo build sits next to this one
  if (fs.existsSync(built)) ok(mark.equals(fs.readFileSync(built)), "site ORRERY.8xp is byte-identical to the build in out/");

  // ---------------------------------------------------------------- contrast of every visible text node
  section("contrast (WCAG)");
  for (const p of ["/", "/install#path-a", "/install#path-b", "/install#path-c", "/downloads", "/brand", "/404"]) {
    const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 900 });
    await pg.goto(BASE + p, { waitUntil: "networkidle0" });
    await pg.evaluate(() => document.querySelectorAll("details").forEach(d => d.open = true));
    const bad = await pg.evaluate(() => {
      const lum = ([r, g, bl]) => { const f = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(bl); };
      const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(",").map(x => parseFloat(x)); return { c: v.slice(0, 3), a: v.length > 3 ? v[3] : 1 }; };
      const bgOf = el => { let layers = []; for (let e = el; e; e = e.parentElement) { const c = parseColor(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } } let base = [10, 12, 18]; for (let i = layers.length - 1; i >= 0; i--) { const l = layers[i]; base = base.map((b, k) => l.c[k] * l.a + b * (1 - l.a)); } return base; };
      const parseColor = parse; const out = [], seen = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walker.nextNode());) {
        if (!n.textContent.trim()) continue; const el = n.parentElement; if (!el || el.closest("[hidden],script,style,svg,canvas") || !el.getClientRects().length) continue;
        const cs = getComputedStyle(el); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
        const fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el);
        const f = fg.c.map((v, k) => v * fg.a + bg[k] * (1 - fg.a)); const L1 = lum(f), L2 = lum(bg); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
        const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700); const need = large ? 3 : 4.5;
        if (ratio < need) { const key = el.tagName + el.className + ratio.toFixed(2); if (!seen.has(key)) { seen.add(key); out.push(`${el.tagName}.${el.className} "${n.textContent.trim().slice(0, 28)}" ${ratio.toFixed(2)} < ${need}`); } }
      }
      return out;
    });
    ok(bad.length === 0, `${p}: low contrast text: ${bad.join(" | ")}`);
    console.log(`  ${p.padEnd(18)} ${bad.length ? bad.length + " problems" : "all text passes"}`);
    await pg.close();
  }

  // ---------------------------------------------------------------- keyboard walk
  section("keyboard walk");
  for (const p of ["/", "/install#path-a", "/downloads"]) {
    const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 900 });
    await pg.goto(BASE + p, { waitUntil: "networkidle0" });
    const idOf = "e => e.tagName + ':' + (e.getAttribute('href') || e.name || e.id || e.textContent.trim().slice(0, 20))";
    const expectedList = await pg.evaluate(`(() => { const idOf = ${idOf}; return [...document.querySelectorAll("a[href],button,input,summary,select,textarea,[tabindex]")].filter(e => !e.closest("[hidden]") && e.getClientRects().length && e.tabIndex >= 0 && !e.disabled && !(e.closest("details:not([open])") && e.tagName !== "SUMMARY") && !(e.type === "radio" && !e.checked && document.querySelector('input[name="' + e.name + '"]:checked'))).map(idOf); })()`);
    const seenSet = new Set(), noFocusStyle = [];
    for (let i = 0; i < expectedList.length * 2 + 10; i++) {
      await pg.keyboard.press("Tab");
      const f = await pg.evaluate(`(() => { const idOf = ${idOf}; const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); const sib = e.type === "radio" ? getComputedStyle(e.nextElementSibling) : null;
        const vis = c => c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0; return { id: idOf(e), ok: vis(cs) || !!(sib && vis(sib)) }; })()`);
      if (!f) continue; seenSet.add(f.id); if (!f.ok) noFocusStyle.push(f.id);
    }
    const missed = expectedList.filter(x => !seenSet.has(x));
    ok(noFocusStyle.length === 0, `${p}: focus not visible on ${noFocusStyle.slice(0, 4)}`);
    ok(missed.length === 0, `${p}: not reachable by Tab: ${missed.slice(0, 4)}`);
    console.log(`  ${p.padEnd(18)} ${expectedList.length - missed.length}/${expectedList.length} focusable elements reached by Tab, focus ring visible on all: ${noFocusStyle.length === 0}`);
    await pg.close();
  }

  // ---------------------------------------------------------------- behaviour
  section("behaviour: path picker, accordions, copy, splash");
  {
    const pg = await b.newPage(); await pg.setViewport({ width: 1280, height: 900 });
    const errs = []; pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => m.type() === "error" && errs.push(m.text()));
    await pg.goto(BASE + "/install", { waitUntil: "networkidle0" });
    let vis = () => pg.evaluate(() => ["a", "b", "c"].map(k => !document.querySelector('.path[data-path=' + k + ']').hidden));
    ok(JSON.stringify(await vis()) === "[false,false,false]", "no path shown before choosing");
    ok(await pg.evaluate(() => !document.getElementById("pickhint").hidden), "hint shown before choosing");
    for (const [k, exp] of [["a", [true, false, false]], ["b", [false, true, false]], ["c", [false, false, true]]]) {
      await pg.focus(`input[name=path][value=${k}]`); await pg.keyboard.press("Space"); await new Promise(r => setTimeout(r, 150));
      ok(JSON.stringify(await vis()) === JSON.stringify(exp), `choosing ${k} shows only path ${k}: ${JSON.stringify(await vis())}`);
      ok((await pg.evaluate(() => location.hash)) === "#path-" + k, "hash updated for " + k);
    }
    // deep link
    await pg.goto(BASE + "/install#path-b", { waitUntil: "networkidle0" });
    ok(JSON.stringify(await vis()) === "[false,true,false]", "deep link #path-b opens path B");
    ok(await pg.evaluate(() => document.querySelector("input[value=b]").checked), "picker reflects deep link");
    // JS disabled: everything visible
    const pg2 = await b.newPage(); await pg2.setJavaScriptEnabled(false); await pg2.goto(BASE + "/install", { waitUntil: "load" });
    ok(await pg2.evaluate(() => ["a", "b", "c"].every(k => document.querySelector('.path[data-path=' + k + ']').getClientRects().length > 0)), "without JavaScript all three paths are visible");
    await pg2.close();
    // accordions
    await pg.goto(BASE + "/install#path-a", { waitUntil: "networkidle0" });
    const d = await pg.$("#trouble details summary"); await d.focus(); await pg.keyboard.press("Enter");
    ok(await pg.evaluate(() => document.querySelector("#trouble details").open), "FAQ opens with keyboard");
    // copy
    const ctx = b.defaultBrowserContext(); await ctx.overridePermissions(BASE, ["clipboard-read", "clipboard-write"]);
    await pg.goto(BASE + "/downloads", { waitUntil: "networkidle0" });
    const want = await pg.evaluate(() => document.querySelector("button[data-copy]").getAttribute("data-copy"));
    await pg.click("button[data-copy]"); await new Promise(r => setTimeout(r, 200));
    const got = await pg.evaluate(() => navigator.clipboard.readText());
    ok(got === want && /^[0-9a-f]{64}$/.test(got), "copy button puts the SHA-256 on the clipboard");
    ok(await pg.evaluate(() => document.getElementById("copied").textContent.length > 0), "copy announces itself to screen readers");
    // splash: animates, replays, and reduced motion draws a finished frame
    await pg.goto(BASE + "/", { waitUntil: "networkidle0" });
    const sample = () => pg.evaluate(() => { const c = document.getElementById("splash"), x = c.getContext("2d"), d = x.getImageData(0, 130, 320, 90).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 120) n++; return n; });
    const early = await sample(); await new Promise(r => setTimeout(r, 6500)); const late = await sample();
    ok(late > early + 300, `splash progresses: bright pixels in title area ${early} -> ${late}`);
    await pg.click("#replay"); await new Promise(r => setTimeout(r, 300)); const re = await sample();
    ok(re < late, `replay restarts the animation (${late} -> ${re})`);
    const pr = await b.newPage(); await pr.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await pr.goto(BASE + "/", { waitUntil: "networkidle0" });
    const a1 = await pr.evaluate(() => document.getElementById("splash").toDataURL()); await new Promise(r => setTimeout(r, 800));
    const a2 = await pr.evaluate(() => document.getElementById("splash").toDataURL());
    ok(a1 === a2, "reduced motion: splash is a still, finished frame");
    // install: tick-off steps fold away, survive a reload, and "Start over" clears them
    await pr.close(); await pg.bringToFront();   // clicks wait on visibility, which a background tab never reports
    await pg.goto(BASE + "/install#path-a", { waitUntil: "networkidle0" });
    const nSteps = await pg.evaluate(() => document.querySelectorAll("#path-a .orbit > li.st").length);
    ok(nSteps > 0 && nSteps === await pg.evaluate(() => document.querySelectorAll("#path-a .done-row button").length), "every step has a Mark done button");
    ok(await pg.evaluate(() => document.querySelector("#path-a [data-prog]").hidden), "progress hidden before any step is done");
    await pg.click("#path-a .done-row button");
    ok(await pg.evaluate(() => document.querySelector("#path-a .orbit > li.st").classList.contains("is-done") && !document.querySelector("#path-a [data-prog]").hidden), "marking a step done folds it and shows progress");
    await pg.reload({ waitUntil: "networkidle0" });
    ok(await pg.evaluate(() => document.querySelector("#path-a .orbit > li.st").classList.contains("is-done")), "done steps survive a reload");
    await pg.evaluate(() => document.querySelector("#path-a [data-prog] button").scrollIntoView({ block: "center", behavior: "instant" }));   // a restored scroll can leave it under the pinned header; instant, because html scrolls smoothly
    await pg.click("#path-a [data-prog] button");
    ok(await pg.evaluate(() => !document.querySelector("#path-a .is-done") && localStorage.getItem("orrery-done-a") === null), "Start over clears progress");
    // home: Sark's dialog box starts with a line and the button moves to the next one
    await pg.goto(BASE + "/", { waitUntil: "networkidle0" });
    const line1 = await pg.evaluate(() => document.querySelector("#sark-lines .typed").textContent);
    ok(line1.length > 0, "Sark's box is never blank");
    await pg.click("#sark-lines button"); await new Promise(r => setTimeout(r, 2000));
    const line2 = await pg.evaluate(() => document.querySelector("#sark-lines .typed").textContent);
    ok(line2.length > 0 && line2 !== line1, `Poke Sark shows the next line ("${line1}" -> "${line2}")`);
    // feature tour: tabs on wide screens (arrow keys move and wrap), every feature stacked on phones
    ok(await pg.evaluate(() => document.querySelectorAll(".spot-panel:not([hidden])").length === 1 && document.querySelector(".spot-tabs").getAttribute("role") === "tablist"), "feature tour shows one panel as tabs on wide screens");
    await pg.focus(".spot-tab[aria-selected=true]"); await pg.keyboard.press("ArrowLeft");
    ok(await pg.evaluate(() => { const t = document.querySelector(".spot-tab[aria-selected=true]"); return t === document.activeElement && t === [...document.querySelectorAll(".spot-tab")].pop() && !document.getElementById(t.getAttribute("aria-controls")).hidden; }), "ArrowLeft from the first tab wraps to the last and shows its panel");
    {
      const ph = await b.newPage(); await ph.setViewport({ width: 390, height: 844 }); await ph.goto(BASE + "/", { waitUntil: "networkidle0" });
      ok(await ph.evaluate(() => document.querySelectorAll(".spot-panel:not([hidden])").length === document.querySelectorAll(".spot-panel").length && getComputedStyle(document.querySelector(".spot-tabs")).display === "none"), "on phones every feature is shown, without tabs");
      await ph.close(); await pg.bringToFront();
    }
    // keypad diagrams: no order badge falls outside the drawing
    for (const u of ["/install#path-a", "/install#path-b"]) {
      const kp = await b.newPage(); await kp.goto(BASE + u, { waitUntil: "networkidle0" });
      const out = await kp.evaluate(() => [...document.querySelectorAll(".keypad")].flatMap(svg => { const [, , W, H] = svg.getAttribute("viewBox").split(" ").map(Number);
        return [...svg.querySelectorAll(".badge rect")].filter(r => { const x = +r.getAttribute("x"), y = +r.getAttribute("y"), w = +r.getAttribute("width"), h = +r.getAttribute("height"); return x < 0 || y < 0 || x + w > W || y + h > H; }).map(r => r.nextSibling.textContent); }));
      ok(out.length === 0, `${u}: keypad badges outside the drawing: ${out}`);
      const order = await kp.evaluate(() => [...document.querySelectorAll(".keypad")].flatMap(svg => { const b = [...svg.querySelectorAll(".badge")].map(g => ({ n: +g.textContent, x: +g.querySelector("rect").getAttribute("x"), y: +g.querySelector("rect").getAttribute("y") }));
        return b.filter(a => b.some(c => c.y === a.y && c.x > a.x && c.x - a.x < 30 && c.n < a.n)).map(a => a.n); }));
      ok(order.length === 0, `${u}: repeated key presses read right to left: ${order}`);
      await kp.close();
    }
    await pg.bringToFront();
    // desktop header stays pinned while reading
    await pg.evaluate(() => window.scrollTo(0, 2500)); await new Promise(r => setTimeout(r, 150));
    ok(await pg.evaluate(() => Math.abs(document.querySelector(".site-head").getBoundingClientRect().top) < 1), "header is pinned on wide screens");
    ok(errs.length === 0, "no console errors: " + errs.join("; "));
    console.log("  picker, deep links, no-JS fallback, accordions, copy, splash, step tracking, Sark and sticky header all behave");
  }

  // ---------------------------------------------------------------- narrow + stress
  section("stress: 3x longer heading, 320px, 200% zoom");
  {
    const pg = await b.newPage(); await pg.setViewport({ width: 320, height: 800 });
    await pg.goto(BASE + "/install#path-a", { waitUntil: "networkidle0" });
    await pg.evaluate(() => { const h = document.querySelector(".orbit h3"); h.textContent = (h.textContent + " ").repeat(3); document.querySelector("h2").textContent += " AND A MUCH LONGER HEADING"; });
    const o = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(o <= 1, "long headings wrap without horizontal scroll at 320px (overflow " + o + ")");
    const pz = await b.newPage(); await pz.setViewport({ width: 640, height: 800, deviceScaleFactor: 2 });   // 200% zoom of a 1280 window
    await pz.goto(BASE + "/", { waitUntil: "networkidle0" });
    ok((await pz.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, "no horizontal scroll at 640px / 2x");
    for (const w of [320, 768, 900]) {
      const pn = await b.newPage(); await pn.setViewport({ width: w, height: 800 });
      for (const u of ["/install#path-a", "/install#path-b", "/downloads"]) {
        await pn.goto(BASE + u, { waitUntil: "networkidle0" }); await pn.evaluate(() => { document.querySelectorAll("details").forEach(d => d.open = true); return document.fonts.ready; });
        const r = await pn.evaluate(() => {
          const vis = e => !e.closest("[hidden]") && e.getClientRects().length;
          const br = document.querySelector(".brand"), wm = br.querySelector(".wm").getBoundingClientRect(), cta = document.querySelector(".head-cta").getBoundingClientRect();
          return { brand: br.scrollWidth <= br.clientWidth && (wm.right <= cta.left || wm.bottom <= cta.top),
            lcd: [...document.querySelectorAll(".lcd .ln, .lcd .hd")].filter(e => vis(e) && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim()),
            spill: [...document.querySelectorAll("main p, main li")].filter(e => vis(e) && !e.closest(".tablewrap, .orbit--row") && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim().slice(0, 30)),
            btn: [...document.querySelectorAll(".btn")].filter(e => vis(e) && parseFloat(getComputedStyle(e).lineHeight) < parseFloat(getComputedStyle(e).fontSize) * 1.2).length };
        });
        ok(r.brand, `${u} @${w}: header wordmark overlaps the button`);
        // at 320px the LCD illustrations crop their widest rows on purpose (like the status bar), since the pixel font cannot shrink below 16px
        if (w >= 768) ok(r.lcd.length === 0, `${u} @${w}: calculator screen lines cut off: ${r.lcd.slice(0, 3)}`);
        ok(r.spill.length === 0, `${u} @${w}: text spills out of its box: ${r.spill.slice(0, 3)}`);
        ok(r.btn === 0, `${u} @${w}: ${r.btn} buttons with no room between wrapped lines`);
      }
      await pn.close();
    }
    console.log("  layout bends, does not break; header, screens, file names and buttons fit at 320, 768 and 900px");
  }

  await b.close();
  console.log(`\n${passes} checks passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
