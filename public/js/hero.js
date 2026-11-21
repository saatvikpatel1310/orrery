/* ORRERY splash, ported 1:1 from src/main.c (splash_frame) and src/orbit.h.
   Integer maths only, C truncating division, same palette, same 5x7 glyphs.
   tools/test_splash.js compares this code with real frames captured from the calculator build. */
(function (root) {
  "use strict";
  var GLYPHS = {"A":[".###.","#...#","#...#","#####","#...#","#...#","#...#"],"B":["####.","#...#","#...#","####.","#...#","#...#","####."],"C":[".###.","#...#","#....","#....","#....","#...#",".###."],"D":["####.","#...#","#...#","#...#","#...#","#...#","####."],"E":["#####","#....","#....","####.","#....","#....","#####"],"F":["#####","#....","#....","####.","#....","#....","#...."],"G":[".###.","#...#","#....","#.###","#...#","#...#",".####"],"H":["#...#","#...#","#...#","#####","#...#","#...#","#...#"],"I":["###",".#.",".#.",".#.",".#.",".#.","###"],"J":["..###","...#.","...#.","...#.","#..#.","#..#.",".##.."],"K":["#...#","#..#.","#.#..","##...","#.#..","#..#.","#...#"],"L":["#....","#....","#....","#....","#....","#....","#####"],"M":["#...#","##.##","#.#.#","#.#.#","#...#","#...#","#...#"],"N":["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],"O":[".###.","#...#","#...#","#...#","#...#","#...#",".###."],"P":["####.","#...#","#...#","####.","#....","#....","#...."],"Q":[".###.","#...#","#...#","#...#","#.#.#","#..#.",".##.#"],"R":["####.","#...#","#...#","####.","#.#..","#..#.","#...#"],"S":[".####","#....","#....",".###.","....#","....#","####."],"T":["#####","..#..","..#..","..#..","..#..","..#..","..#.."],"U":["#...#","#...#","#...#","#...#","#...#","#...#",".###."],"V":["#...#","#...#","#...#","#...#","#...#",".#.#.","..#.."],"W":["#...#","#...#","#...#","#.#.#","#.#.#","##.##","#...#"],"X":["#...#","#...#",".#.#.","..#..",".#.#.","#...#","#...#"],"Y":["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],"Z":["#####","....#","...#.","..#..",".#...","#....","#####"],"0":[".###.","#...#","#..##","#.#.#","##..#","#...#",".###."],"1":["..#..",".##..","..#..","..#..","..#..","..#..",".###."],"2":[".###.","#...#","....#","...#.","..#..",".#...","#####"],"3":["#####","...#.","..#..","...#.","....#","#...#",".###."],"4":["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],"5":["#####","#....","####.","....#","....#","#...#",".###."],"6":["..##.",".#...","#....","####.","#...#","#...#",".###."],"7":["#####","....#","...#.","..#..",".#...",".#...",".#..."],"8":[".###.","#...#","#...#",".###.","#...#","#...#",".###."],"9":[".###.","#...#","#...#",".####","....#","...#.",".##.."],".":[".",".",".",".",".",".","#"],",":["..","..","..","..","..",".#","#."],":":[".","#",".",".",".","#","."],"!":["#","#","#","#","#",".","#"],"?":[".###.","#...#","....#","...#.","..#..",".....","..#.."],"-":["....","....","....","####","....","....","...."],"+":[".....","..#..","..#..","#####","..#..","..#..","....."],"=":["....","....","####","....","####","....","...."],"/":["....#","...#.","...#.","..#..",".#...",".#...","#...."],"'":["#","#",".",".",".",".","."],"(":[".#","#.","#.","#.","#.","#.",".#"],")":["#.",".#",".#",".#",".#",".#","#."],"%":["##..#","##.#.","...#.","..#..",".#...",".#.##","#..##"],"<":["...#","..#.",".#..","#...",".#..","..#.","...#"],">":["#...",".#..","..#.","...#","..#.",".#..","#..."],"^":["..#..",".#.#.","#...#",".....",".....",".....","....."],"_":[".....",".....",".....",".....",".....",".....","#####"],"#":[".#.#.",".#.#.","#####",".#.#.","#####",".#.#.",".#.#."],"\"":["#.#","#.#","...","...","...","...","..."]};
  var W = 320, H = 240, CX = 160, CY = 76, TC = 122, TS = -35, TITLE_Y = 150;
  var C = { BG: "#0A0C12", LINE: "#2C3346", MUTE: "#626B86", DIM: "#A2A9BE", TEXT: "#EAEDF4", WHITE: "#FFFFFF",
            BLUE: "#1E4FD8", ORB1: "#1B2440", ORB2: "#232D52", ORB3: "#2C3866", CORE: "#6FA8FF", HALO: "#2A4A9A" };
  var GAMES = [["#A78BFA", "#33275E"], ["#4ADE80", "#144A30"], ["#FACC15", "#55450C"],
               ["#FB923C", "#5A3012"], ["#38BDF8", "#0E405A"], ["#F472B6", "#5A2040"]];
  var SIN = []; for (var a0 = 0; a0 < 256; a0++) SIN.push(Math.round(127 * Math.sin(2 * Math.PI * a0 / 256)));
  var t = Math.trunc;
  /* the calculator LCD shows 5 bits per channel; quantise exactly like the real frames */
  var qcache = {};
  function quant(hex) {
    var q = qcache[hex]; if (q) return q;
    var v = [1, 3, 5].map(function (i) { return t(((parseInt(hex.slice(i, i + 2), 16) >> 3) * 255) / 31); });
    return (qcache[hex] = "#" + v.map(function (n) { return (n < 16 ? "0" : "") + n.toString(16); }).join(""));
  }
  function sn(a) { return SIN[a & 255]; }
  function cs(a) { return SIN[(a + 64) & 255]; }

  function pt(cx, cy, a, b, tc, ts, th) {
    var ex = t(a * cs(th) / 127), ey = t(b * sn(th) / 127);
    return [cx + t((ex * tc - ey * ts) / 127), cy + t((ex * ts + ey * tc) / 127)];
  }
  function ring(P, cx, cy, a, b, tc, ts, col, stride, start, count) {
    for (var k = 0; k < count; k++) { var p = pt(cx, cy, a, b, tc, ts, start + k * stride); P.px(p[0], p[1], col); }
  }
  function circle(P, x, y, r, c) {
    var n = r * 7; if (n < 12) n = 12;
    for (var i = 0; i < n; i++) { var ang = t(i * 256 / n); P.px(x + t(r * cs(ang) / 127), y + t(r * sn(ang) / 127), c); }
  }
  function diamond(P, x, y, r, c) {
    for (var dy = -r; dy <= r; dy++) { var w = r - Math.abs(dy); P.rect(x - w, y + dy, 2 * w + 1, 1, c); }
  }
  function core(P, cx, cy, f, blink, ox, oy) {
    diamond(P, cx, cy, 4 + ((f >> 4) & 1), C.HALO);
    diamond(P, cx, cy, 3, C.CORE);
    if (blink) { P.rect(cx - 4, cy, 9, 1, C.CORE); P.rect(cx - 2, cy, 5, 1, C.WHITE); return; }
    P.px(cx + ox, cy + oy, C.WHITE); P.px(cx + ox - 1, cy + oy, C.WHITE); P.px(cx + ox + 1, cy + oy, C.WHITE);
    P.px(cx + ox, cy + oy - 1, C.WHITE); P.px(cx + ox, cy + oy + 1, C.WHITE);
  }

  var stars = (function () {
    var s = 0xC0FFEE, out = [];
    for (var i = 0; i < 46; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var x = (s >>> 8) % W;
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0; var y = 0 + ((s >>> 8) % 138);
      out.push([x, y, (s >>> 4) & 1]);
    }
    return out;
  })();
  function starsDraw(P, f, count) {
    if (count > 46) count = 46;
    for (var i = 0; i < count; i++) {
      var tw = ((f + i * 11) % 64) < 4, s = stars[i];
      P.px(s[0], s[1], s[2] ? (tw ? C.DIM : C.MUTE) : (tw ? C.MUTE : C.LINE));
    }
  }

  function spacing(ch) { if (ch === " ") return 4; var g = GLYPHS[ch.toUpperCase()]; return g ? g[0].length + 1 : 0; }
  function textw(s, scale) { var w = 0; for (var i = 0; i < s.length; i++) w += spacing(s[i]); if (w) w -= 1; return w * scale; }
  function text(P, s, x, y, c, scale) {
    for (var i = 0; i < s.length; i++) {
      var g = GLYPHS[s[i].toUpperCase()];
      if (g) for (var r = 0; r < g.length; r++) for (var b = 0; b < g[r].length; b++)
        if (g[r][b] === "#") P.rect(x + b * scale, y + r * scale, scale, scale, c);
      x += spacing(s[i]) * scale;
    }
  }
  function trackedW(s, scale, track) {
    var w = 0; for (var i = 0; i < s.length; i++) w += textw(s[i], scale) + scale + track;
    return w - scale - track;
  }

  var A = [38, 68, 98], ORBC = [C.ORB1, C.ORB2, C.ORB3], STRIDE = [2, 1, 1], SPD = [33, 21, 13], TRAIL = [6, 4, 3];
  var FLASHC = [C.WHITE, C.CORE, C.BLUE, C.HALO], POPC = [C.WHITE, C.TEXT, C.DIM, C.MUTE];
  var TITLE = "ORRERY", TAG = "RUN BY SARK";

  function frame(P, f) {
    var o, g, i, k, p, ww = trackedW(TITLE, 4, 6);
    P.clear(C.BG);
    if (f > 5) starsDraw(P, f, (f - 5) * 2);
    if (f >= 12 && f < 40) {
      var q = f - 12;
      circle(P, CX, CY, t(q * 34 / 27), FLASHC[t(q * 4 / 28)]);
      if (q > 5) circle(P, CX, CY, t(q * 22 / 27), FLASHC[t(q * 4 / 28)]);
    }
    for (o = 0; o < 3; o++) {
      var t0 = 30 + o * 10, total = t(256 / STRIDE[o]);
      if (f <= t0) continue;
      var n = t((f - t0) * total / 30); if (n > total) n = total;
      ring(P, CX, CY, A[o], t(A[o] * 36 / 100), TC, TS, ORBC[o], STRIDE[o], -64, n);
    }
    if (f >= 14) {
      var blink = f >= 138 && ((f - 138) % 102) < 5;
      core(P, CX, CY, f, blink, t(cs(f * 2) / 64), t(sn(f * 2) / 100));
    }
    for (g = 0; g < 6; g++) {
      var tp = 66 + g * 5; if (f < tp) continue;
      o = t(g / 2);
      var th = (((g % 2) * 128 + g * 37 + ((f * SPD[o]) >> 4)) & 255);
      for (k = 3; k >= 1; k--) {
        p = pt(CX, CY, A[o], t(A[o] * 36 / 100), TC, TS, th - k * TRAIL[o]);
        P.px(p[0], p[1], k === 3 ? C.LINE : GAMES[g][1]);
      }
      p = pt(CX, CY, A[o], t(A[o] * 36 / 100), TC, TS, th);
      var front = sn(th) > 0, age = f - tp;
      if (age < 9) circle(P, p[0], p[1], 3 + age, POPC[t(age * 4 / 9)]);
      if (front) { diamond(P, p[0], p[1], 2, GAMES[g][0]); P.px(p[0], p[1], C.WHITE); }
      else diamond(P, p[0], p[1], 1, GAMES[g][0]);
    }
    if (f >= 96) {
      var tx = 160 - t(ww / 2);
      for (i = 0; i < TITLE.length; i++) {
        var ch = TITLE[i], st = 96 + i * 4, rows = (f - st) * 4, adv = textw(ch, 4) + 4 + 6, c = C.WHITE;
        if (rows >= 0) {
          if (rows >= 32) { var d = f - (st + 8); c = d < 3 ? C.WHITE : d < 6 ? C.TEXT : GAMES[i][0]; }
          text(P, ch, tx, TITLE_Y, c, 4);
          if (rows < 32) P.rect(tx, TITLE_Y + rows, adv, 32 - rows, C.BG);
        }
        tx += adv;
      }
    }
    if (f >= 129) {
      var cnt = t((f - 129) / 2) + 1, x2 = 160 - t(trackedW(TAG, 2, 2) / 2);
      for (i = 0; i < TAG.length && i < cnt; i++) {
        text(P, TAG[i], x2, 194, i >= 7 ? C.CORE : C.DIM, 2);
        x2 += textw(TAG[i], 2) + 2 + 2;
      }
    }
    if (f >= 162 && (t(f / 15) & 1)) { var s1 = "PRESS ANY KEY"; text(P, s1, 160 - t(textw(s1, 1) / 2), 224, C.MUTE, 1); }
    if (f >= 162) text(P, "V1.0", 314 - textw("V1.0", 1), 230, C.LINE, 1);
  }

  /* ---- browser controller: 30 fps, pauses off-screen and in background tabs, respects reduced motion ---- */
  function mount(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d", { alpha: false });
    var P = {
      clear: function (c) { ctx.fillStyle = quant(c); ctx.fillRect(0, 0, W, H); },
      px: function (x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) { ctx.fillStyle = quant(c); ctx.fillRect(x, y, 1, 1); } },
      rect: function (x, y, w, h, c) { ctx.fillStyle = quant(c); ctx.fillRect(x, y, w, h); }
    };
    var START = 8, f = START, last = 0, acc = 0, raf = 0, visible = true, reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    function tick(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      if (!last) last = now;
      acc += now - last; last = now;
      var steps = Math.min(4, Math.floor(acc / (1000 / 30)));
      if (steps) { acc -= steps * (1000 / 30); f += steps; frame(P, f); }
      raf = requestAnimationFrame(tick);
    }
    function play() { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(tick); } }
    function still() { frame(P, 200); }
    frame(P, START);
    if (reduce) still(); else play();
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) play(); }).observe(canvas);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) play(); });
    return {
      replay: function () { f = START; reduce = false; frame(P, START); play(); },
      reduced: reduce
    };
  }

  var api = { frame: frame, mount: mount, quant: quant, W: W, H: H };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.OrrerySplash = api;
})(typeof window !== "undefined" ? window : globalThis);
