/* Renders an ORRERY film frame by frame in headless Chrome, encodes it with ffmpeg and adds the synthesised score.
   node promo/render.js <teaser|launch> [--stills 1,2.5,9] [--from 0 --to 10] [--fps 60] [--sheet] [--noaudio]
   Needs: puppeteer-core (NODE_PATH), Chrome (CHROME), Python with numpy + imageio-ffmpeg (PYTHON, default "py"). */
const http = require("http"), fs = require("fs"), path = require("path"), { spawn, execFileSync } = require("child_process");
const puppeteer = require("puppeteer-core");
const ROOT = path.resolve(__dirname, ".."), OUT = path.join(__dirname, "out");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", PY = process.env.PYTHON || "py";
const args = process.argv.slice(2), film = args[0] || "teaser";
const opt = (k, d) => { const i = args.indexOf("--" + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : true); };

const glyphs = (() => { const s = fs.readFileSync(path.join(ROOT, "public/js/hero.js"), "utf8"); return s.match(/var GLYPHS = (\{.*?\});/s)[1]; })();
const MIME = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".json": "application/json", ".css": "text/css" };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(res);
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(ok => server.listen(0, "127.0.0.1", ok));
  const port = server.address().port;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--disable-gpu-vsync", "--force-color-profile=srgb"] });
  const page = await browser.newPage();
  page.on("pageerror", e => console.error("PAGE ERROR:", e.message));
  page.on("console", m => { if (m.type() === "error") console.error("console:", m.text()); });
  await page.setViewport({ width: 540, height: 960 });
  await page.evaluateOnNewDocument(`window.GLYPHS = ${glyphs};`);
  await page.goto(`http://127.0.0.1:${port}/promo/stage.html?film=${film}`, { waitUntil: "networkidle0" });
  const info = await page.evaluate(() => window.ready);
  const fps = +opt("fps", info.fps), dur = info.duration;
  fs.writeFileSync(path.join(OUT, `${film}.cues.json`), JSON.stringify({ duration: dur, cues: info.cues }));

  const stills = opt("stills", null);
  if (stills) {
    const dir = path.join(OUT, `${film}-stills`); fs.mkdirSync(dir, { recursive: true });
    for (const s of String(stills).split(",")) {
      const t = parseFloat(s), url = await page.evaluate((i) => window.frameAt(i, "image/png"), Math.round(t * info.fps));
      fs.writeFileSync(path.join(dir, `t${t.toFixed(2).padStart(6, "0")}.png`), Buffer.from(url.split(",")[1], "base64"));
    }
    console.log(`stills -> ${dir}`); await browser.close(); server.close(); return;
  }

  const ff = execFileSync(PY, ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"]).toString().trim();
  const from = +opt("from", 0), to = Math.min(+opt("to", dur), dur), n0 = Math.round(from * fps), n1 = Math.round(to * fps);
  const silent = path.join(OUT, `${film}.video.mp4`);
  const enc = spawn(ff, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-",
    "-vf", "scale=out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-tune", "animation", "-profile:v", "high", "-x264-params", "colorprim=bt709:transfer=bt709:colormatrix=bt709",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-r", String(fps), silent], { stdio: ["pipe", "inherit", "inherit"] });
  const t0 = Date.now();
  for (let i = n0; i < n1; i++) {
    const url = await page.evaluate((i, f, F) => window.frameAt(Math.round(i * F / f), "image/png"), i, fps, info.fps);
    const buf = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
    if (!enc.stdin.write(buf)) await new Promise(ok => enc.stdin.once("drain", ok));
    if ((i - n0) % 60 === 0) process.stdout.write(`\r${film}: frame ${i - n0}/${n1 - n0}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  enc.stdin.end(); await new Promise(ok => enc.on("close", ok));
  console.log(`\nvideo encoded in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  await browser.close(); server.close();

  const final = path.join(OUT, `orrery-${film}.mp4`);
  if (opt("noaudio", false)) { fs.renameSync(silent, final); console.log("->", final); return; }
  const wav = path.join(OUT, `${film}.wav`);
  execFileSync(PY, [path.join(__dirname, "audio.py"), film, path.join(OUT, `${film}.cues.json`), wav, String(from), String(to)], { stdio: "inherit" });
  execFileSync(ff, ["-y", "-loglevel", "error", "-i", silent, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", final], { stdio: "inherit" });
  fs.unlinkSync(silent);
  console.log("->", final);
})().catch(e => { console.error(e); process.exit(1); });
