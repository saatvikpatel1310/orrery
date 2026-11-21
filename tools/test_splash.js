// Pixel-exact check: the JS splash must reproduce frames captured from the real calculator build.
const fs = require("fs"), path = require("path");
const S = require("../public/js/hero.js");
const SHOTS = process.argv[2] || path.join(__dirname, "../../vertex/shots");
function ppm(file) {
  const b = fs.readFileSync(file); let p = 0; const tok = [];
  while (tok.length < 4) { while (/\s/.test(String.fromCharCode(b[p]))) p++; let s = ""; while (!/\s/.test(String.fromCharCode(b[p]))) s += String.fromCharCode(b[p++]); tok.push(s); }
  p++; return { w: +tok[1], h: +tok[2], d: b.subarray(p) };
}
const hex = h => hexq(S.quant(h)); const hexq = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function render(f) {
  const buf = new Uint8Array(320 * 240 * 3);
  const P = { clear(c) { const [r, g, b] = hex(c); for (let i = 0; i < 320 * 240; i++) { buf[i * 3] = r; buf[i * 3 + 1] = g; buf[i * 3 + 2] = b; } },
    px(x, y, c) { if (x < 0 || y < 0 || x >= 320 || y >= 240) return; const [r, g, b] = hex(c), i = (y * 320 + x) * 3; buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; },
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, c); } };
  S.frame(P, f); return buf;
}
let bad = 0;
for (const [at, name] of [[20, "01a_splash_ignite"], [45, "01b_splash_orbits"], [80, "01c_splash_planets"], [108, "01d_splash_title"], [140, "01e_splash_tag"], [190, "01f_splash_final"]]) {
  const ref = ppm(path.join(SHOTS, name + ".ppm"));
  let best = null;
  for (const f of [at - 1, at]) {            // which loop index the harness' "after N presents" corresponds to
    const buf = render(f); let diff = 0;
    for (let i = 0; i < buf.length; i++) if (buf[i] !== ref.d[i]) diff++;
    if (!best || diff < best.diff) best = { f, diff };
  }
  console.log(`${name}: best match at f=${best.f}, differing channel values = ${best.diff}`);
  if (best.diff) bad++;
}
if (bad) { console.error("MISMATCH"); process.exit(1); }
console.log("splash port is pixel-identical to the calculator frames");
