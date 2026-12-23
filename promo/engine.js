/* ORRERY films: shared drawing engine. Everything is a pure function of time, so any frame can be rendered on its own.
   Canvas is 1080x1920 (Instagram Reels). Pixel art is drawn as rectangles so it stays crisp at any scale. */
(function () {
  "use strict";
  var W = 1080, H = 1920;
  var C = { BG: "#0A0C12", PANEL: "#161A25", LINE: "#2C3346", MUTE: "#626B86", DIM: "#A2A9BE", TEXT: "#EAEDF4", WHITE: "#FFFFFF",
            BLUE: "#1E4FD8", CORE: "#6FA8FF", HALO: "#2A4A9A", ORB1: "#1B2440", ORB2: "#232D52", ORB3: "#2C3866", BAR: "#10131B",
            VIOLET: "#A78BFA", GREEN: "#4ADE80", YELLOW: "#FACC15", ORANGE: "#FB923C", SKY: "#38BDF8", PINK: "#F472B6" };
  var GAMES = [
    { id: "echo", name: "ECHO", col: C.VIOLET, dark: "#33275E", tag: "OUTRUN YOUR OWN PAST" },
    { id: "snake", name: "SNAKE", col: C.GREEN, dark: "#144A30", tag: "EAT. GROW. DON'T BITE." },
    { id: "2048", name: "2048", col: C.YELLOW, dark: "#55450C", tag: "SLIDE. MERGE. REPEAT." },
    { id: "bricks", name: "BRICKS", col: C.ORANGE, dark: "#5A3012", tag: "BREAK EVERY LAST ONE" },
    { id: "four", name: "FOUR", col: C.SKY, dark: "#0E405A", tag: "CONNECT FOUR VS SARK" },
    { id: "xo", name: "XO", col: C.PINK, dark: "#5A2040", tag: "TIC-TAC-TOE VS SARK" }
  ];
  var LETTER = [C.VIOLET, C.GREEN, C.YELLOW, C.ORANGE, C.SKY, C.PINK];

  /* ------------------------------------------------------------------ maths ------------------------------------- */
  var clamp = function (x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return x < a ? a : x > b ? b : x; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var seg = function (t, a, b) { return clamp((t - a) / (b - a)); };
  var E = {
    lin: function (t) { return t; },
    in: function (t) { return t * t * t; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    inOut: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    outExpo: function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    inExpo: function (t) { return t <= 0 ? 0 : Math.pow(2, 10 * t - 10); },
    outBack: function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outElastic: function (t) { if (t <= 0 || t >= 1) return t; return Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1; }
  };
  function hash(n) { n = n | 0; n = (n ^ 61) ^ (n >>> 16); n = Math.imul(n, 9); n ^= n >>> 4; n = Math.imul(n, 0x27d4eb2d); n ^= n >>> 15; return (n >>> 0) / 4294967296; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { var x = hex(a), y = hex(b); t = clamp(t); return "rgb(" + Math.round(lerp(x[0], y[0], t)) + "," + Math.round(lerp(x[1], y[1], t)) + "," + Math.round(lerp(x[2], y[2], t)) + ")"; }
  function rgba(c, a) { var x = hex(c); return "rgba(" + x[0] + "," + x[1] + "," + x[2] + "," + a + ")"; }
  function mixHex(a, b, t) { var x = hex(a), y = hex(b); t = clamp(t); return "#" + [0, 1, 2].map(function (i) { var v = Math.round(lerp(x[i], y[i], t)); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function grey(c, t) { var x = hex(c), l = Math.round(x[0] * .3 + x[1] * .55 + x[2] * .15); var g = "#" + [l, l, Math.min(255, l + 8)].map(function (v) { return (v < 16 ? "0" : "") + v.toString(16); }).join(""); return mixHex(c, g, t); }

  /* ------------------------------------------------------------------ pixel font (5x7, from the program) -------- */
  var GL = window.GLYPHS || {};
  function cw(ch) { if (ch === " ") return 4; var g = GL[ch]; return g ? g[0].length + 1 : 0; }
  function textW(s, track) { track = track || 0; var w = 0; for (var i = 0; i < s.length; i++) w += cw(s[i].toUpperCase()) + track; return w ? w - 1 - track : 0; }
  /* draws text with each glyph's pixels as merged horizontal runs. o: align, track (font px), n (chars shown), col may be fn(i, ch) */
  function text(ctx, s, x, y, sc, col, o) {
    o = o || {}; s = String(s).toUpperCase();
    var track = o.track || 0, n = o.n === undefined ? s.length : Math.max(0, Math.floor(o.n)), w = textW(s, track) * sc;
    var cx = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x, ov = o.ov === undefined ? 0.35 : o.ov;
    if (o.align === "center" && o.optical !== false && /[.,]$/.test(s) && s.length > 2) cx += (cw(".") + track) * sc / 2;
    for (var i = 0; i < s.length && i < n; i++) {
      var ch = s[i], g = GL[ch];
      if (g) {
        ctx.fillStyle = typeof col === "function" ? col(i, ch) : col;
        for (var r = 0; r < g.length; r++) {
          var row = g[r], b = 0;
          while (b < row.length) {
            if (row[b] === "#") { var e = b; while (e < row.length && row[e] === "#") e++; ctx.fillRect(cx + b * sc, y + r * sc, (e - b) * sc + ov, sc + ov); b = e; } else b++;
          }
        }
      }
      cx += (cw(ch) + track) * sc;
    }
    return w;
  }
  function typedN(t, t0, cps) { return t < t0 ? 0 : Math.floor((t - t0) * cps) + 1; }
  /* one "blip" cue per printed character: Sark's voice / the typewriter */
  function typeCues(cues, s, t0, cps, kind, pitch) {
    for (var i = 0; i < s.length; i++) if (s[i] !== " ") cues.push([t0 + i / cps, kind || "blip", { p: pitch || 0, i: i, ch: s[i] }]);
  }
  function wrap(s, max) {
    var words = s.split(" "), lines = [], cur = "";
    words.forEach(function (w) { if ((cur + " " + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); });
    if (cur) lines.push(cur); return lines;
  }

  /* ------------------------------------------------------------------ pixel shapes ------------------------------ */
  function diamond(ctx, x, y, r, s, col) {   // centred on cell (x, y) in units of s, |dx|+|dy|<=r
    ctx.fillStyle = col;
    for (var dy = -r; dy <= r; dy++) { var w = r - Math.abs(dy); ctx.fillRect(x + (-w - .5) * s, y + (dy - .5) * s, (2 * w + 1) * s + .4, s + .4); }
  }
  function disc(ctx, x, y, r, s, col) {      // filled pixel circle, radius r cells
    ctx.fillStyle = col;
    for (var dy = -r; dy <= r; dy++) { var w = Math.floor(Math.sqrt(r * r - dy * dy + r * .6)); ctx.fillRect(x - (w + .5) * s, y + (dy - .5) * s, (2 * w + 1) * s + .4, s + .4); }
  }
  function ringPx(ctx, x, y, r, s, col) {    // pixel circle outline (like the splash flash)
    var n = Math.max(12, Math.round(r * 7)); ctx.fillStyle = col;
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; ctx.fillRect(Math.round(x / s + r * Math.cos(a)) * s, Math.round(y / s + r * Math.sin(a)) * s, s, s); }
  }
  /* sprite from rows of characters; pal maps a char to a colour ('.' = clear) */
  function sprite(ctx, rows, pal, x, y, s, flip) {
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r], L = row.length;
      for (var c = 0; c < L; c++) { var ch = row[c], col = pal[ch]; if (!col) continue; var cc = flip ? L - 1 - c : c; ctx.fillStyle = col; ctx.fillRect(x + cc * s, y + r * s, s + .4, s + .4); }
    }
  }
  /* shape from a cell function: fn(i, j) -> colour or null */
  function cells(ctx, gw, gh, s, x, y, fn) {
    for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) { var c = fn(i, j); if (c) { ctx.fillStyle = c; ctx.fillRect(x + i * s, y + j * s, s + .4, s + .4); } }
  }

  /* ------------------------------------------------------------------ 320x240 game screens ---------------------- */
  function makeScreen(w, h) {
    w = w || 320; h = h || 240;
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    var x = cv.getContext("2d");
    var P = {
      cv: cv, x: x, w: w, h: h,
      clear: function (c) { x.globalAlpha = 1; x.fillStyle = c; x.fillRect(0, 0, w, h); },
      rect: function (a, b, c, d, col) { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(c), Math.round(d)); },
      px: function (a, b, col) { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), 1, 1); },
      text: function (s, a, b, col, sc, o) { o = o || {}; o.ov = 0; return text(x, s, Math.round(a), Math.round(b), sc || 1, col, o); },
      frame: function (a, b, c, d, col) { P.rect(a, b, c, 1, col); P.rect(a, b + d - 1, c, 1, col); P.rect(a, b, 1, d, col); P.rect(a + c - 1, b, 1, d, col); }
    };
    return P;
  }
  function blit(ctx, cv, cx, cy, sc, alpha) {
    var w = cv.width * sc, h = cv.height * sc;
    ctx.save(); ctx.imageSmoothingEnabled = false; if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.drawImage(cv, cx - w / 2, cy - h / 2, w, h); ctx.restore();
    return [cx - w / 2, cy - h / 2, w, h];
  }
  /* the dark device bezel the site puts around every real frame */
  function bezel(ctx, x, y, w, h, k, glow) {
    var p = 10 * k;
    if (glow) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 80 * k; ctx.fillStyle = "#05060A"; ctx.fillRect(x - p, y - p, w + 2 * p, h + 2 * p); ctx.restore(); }
    ctx.fillStyle = "#05060A"; ctx.fillRect(x - p, y - p, w + 2 * p, h + 2 * p);
    ctx.strokeStyle = C.LINE; ctx.lineWidth = 3 * k; ctx.strokeRect(x - p + 1.5 * k, y - p + 1.5 * k, w + 2 * p - 3 * k, h + 2 * p - 3 * k);
  }
  /* status bar + key hints, as along the top and bottom of every ORRERY game */
  function statusBar(P, name, col, right) {
    P.rect(0, 0, 320, 13, C.BAR); P.rect(4, 3, 2, 7, col); P.text(name, 10, 3, C.TEXT);
    var x = 316;
    for (var i = right.length - 1; i >= 0; i--) {
      var it = right[i], v = String(it[1]);
      x -= textW(v); P.text(v, x, 3, it[2] || C.TEXT); x -= 6; x -= textW(it[0]); P.text(it[0], x, 3, C.MUTE); x -= 14;
    }
  }
  function keyBar(P, left, right) {
    var y = 230, x = 4;
    (left || []).forEach(function (it) { P.text(it[0], x, y, C.TEXT); x += textW(it[0]) + 4; P.text(it[1], x, y, C.MUTE); x += textW(it[1]) + 10; });
    var r = right || [["Y=", "HIDE"], ["CLEAR", "PAUSE"]], xr = 316;
    for (var i = r.length - 1; i >= 0; i--) { xr -= textW(r[i][1]); P.text(r[i][1], xr, y, C.MUTE); xr -= 4 + textW(r[i][0]); P.text(r[i][0], xr, y, C.TEXT); xr -= 10; }
  }
  function pdiamond(P, x, y, r, col) { for (var dy = -r; dy <= r; dy++) { var w = r - Math.abs(dy); P.rect(x - w, y + dy, 2 * w + 1, 1, col); } }
  function pdisc(P, x, y, r, col) { for (var dy = -r; dy <= r; dy++) { var w = Math.floor(Math.sqrt(r * r - dy * dy + r * .5)); P.rect(x - w, y + dy, 2 * w + 1, 1, col); } }

  /* ---------------------------------------------------------------- game simulations (deterministic in tau) ----- */
  /* ===============================================================================================================
     The six game screens. Each one starts from the REAL frame captured from the program (status bar, key hints,
     borders, labels, arrows, hearts), blanks only what moves, and redraws the moving pieces with geometry and
     colours measured from those same frames. Colours are the program's 5-bit LCD colours.
     =============================================================================================================== */
  var Q = { BG: "#080810", BAR: "#101820", LINE: "#293141", MUTE: "#626A83", DIM: "#A4ACBD", TEXT: "#EEEEF6", WHITE: "#FFFFFF", BOARD: "#182029",
            PINK: "#F673B4", PINKD: "#5A2041", ORANGE: "#FF9439", ORANGED: "#5A3110", YELLOW: "#FFCD10", YELLOWD: "#524108",
            GREEN: "#4ADE83", GREEND: "#104A31", SKY: "#39BDFF", SKYD: "#08415A", VIOLET: "#A48BFF", VIOLETD: "#31205A" };
  function base(P, name) { P.x.globalAlpha = 1; P.x.globalCompositeOperation = "source-over"; if (images[name]) P.x.drawImage(images[name], 0, 0); else P.clear(Q.BG); }
  /* a "LABEL value" pair right-aligned to x = 312 on the status bar, exactly as the program lays it out */
  function statusRight(P, label, value, lc, vc, clearFrom) {
    P.rect(clearFrom, 4, 316 - clearFrom, 11, Q.BAR);
    var v = String(value), vw = textW(v), vx = 312 - vw;
    P.text(v, vx, 6, vc); P.text(label, vx - 6 - textW(label), 6, lc);
  }
  function statusAt(P, x, label, value, lc, vc, clearTo) {
    P.rect(x, 4, (clearTo || x + 60) - x, 11, Q.BAR);
    P.text(label, x, 6, lc); P.text(String(value), x + textW(label) + 6, 6, vc);
  }
  /* sprites cut straight out of the real frames (pixels of colour `key` become transparent) */
  var spr = {};
  function cut(name, x, y, w, h, keys) {
    var id = name + x + "," + y + keys; if (spr[id]) return spr[id];
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h; var c = cv.getContext("2d");
    if (images[name]) c.drawImage(images[name], x, y, w, h, 0, 0, w, h);
    if (keys) {
      var d = c.getImageData(0, 0, w, h), k = keys.split(",").map(hex);
      for (var i = 0; i < d.data.length; i += 4) for (var j = 0; j < k.length; j++) if (d.data[i] === k[j][0] && d.data[i + 1] === k[j][1] && d.data[i + 2] === k[j][2]) d.data[i + 3] = 0;
      c.putImageData(d, 0, 0);
    }
    return (spr[id] = cv);
  }
  function sparkle(P, x, y, age, col) {   // pickup burst (pixels only, in the game's colours)
    if (age < 0 || age > .4) return;
    var d = Math.round(3 + age * 26), c = age < .12 ? Q.WHITE : col;
    P.rect(x - d, y, 2, 2, c); P.rect(x + d - 1, y, 2, 2, c); P.rect(x, y - d, 2, 2, c); P.rect(x, y + d - 1, 2, 2, c);
  }

  /* ---------------------------------------------------------------- SNAKE: 31 x 20 cells of 10 px */
  function simSnake(P, tau, o) {
    o = o || {};
    var COLS = 31, ROWS = 20, X0 = 5, Y0 = 27, sps = o.sps || 13;
    var R = rng(o.seed || 7), body = [[10, 10], [9, 10], [8, 10]], dir = [1, 0], grow = 0, score = o.score || 0;
    var apple = o.apple ? o.apple.slice() : [20, 8], eats = [], steps = Math.floor(tau * sps);
    var free = function (x, y) { if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false; for (var i = 0; i < body.length - 1; i++) if (body[i][0] === x && body[i][1] === y) return false; return true; };
    for (var s = 0; s < steps; s++) {
      var h = body[0], tgt = apple, opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (d) { return !(d[0] === -dir[0] && d[1] === -dir[1]) && free(h[0] + d[0], h[1] + d[1]); });
      opts.sort(function (a, b) { var da = Math.abs(h[0] + a[0] - tgt[0]) + Math.abs(h[1] + a[1] - tgt[1]), db = Math.abs(h[0] + b[0] - tgt[0]) + Math.abs(h[1] + b[1] - tgt[1]); return da - db || ((a[0] === dir[0] && a[1] === dir[1]) ? -1 : 1); });
      if (opts.length) dir = opts[0];
      var nh = [h[0] + dir[0], h[1] + dir[1]]; body.unshift(nh);
      if (grow > 0) grow--; else body.pop();
      if (nh[0] === apple[0] && nh[1] === apple[1]) {
        grow += 1; score += 1; eats.push([(s + 1) / sps, apple]);
        do { apple = [2 + Math.floor(R() * (COLS - 4)), 2 + Math.floor(R() * (ROWS - 4))]; } while (!free(apple[0], apple[1]));
      }
    }
    base(P, "snake");
    P.rect(4, 26, 312, 201, Q.BG);
    for (var gy = 0; gy < ROWS; gy++) for (var gx = 0; gx < COLS; gx++) P.px(X0 + gx * 10 + 4, Y0 + gy * 10 + 4, Q.BAR);
    var ax = X0 + apple[0] * 10, ay = Y0 + apple[1] * 10;           // apple: 7x7, rounded, white shine
    P.rect(ax + 2, ay + 1, 5, 7, Q.PINK); P.rect(ax + 1, ay + 2, 7, 5, Q.PINK); P.rect(ax + 3, ay + 2, 2, 2, Q.WHITE);
    for (var i = 0; i < body.length; i++) {
      var b = body[i], x = X0 + b[0] * 10, y = Y0 + b[1] * 10;
      P.rect(x, y, 9, 9, Q.GREEN);
      if (i > 0) { var p = body[i - 1]; if (p[0] !== b[0]) P.rect(Math.min(p[0], b[0]) * 10 + X0 + 9, y + 1, 1, 7, Q.GREEN); else P.rect(x + 1, Math.min(p[1], b[1]) * 10 + Y0 + 9, 7, 1, Q.GREEN); }
    }
    var hd = body[0], hx0 = X0 + hd[0] * 10, hy0 = Y0 + hd[1] * 10;      // eyes on the leading edge
    if (dir[1] > 0) { P.rect(hx0 + 2, hy0 + 5, 2, 2, Q.BG); P.rect(hx0 + 5, hy0 + 5, 2, 2, Q.BG); }
    else if (dir[1] < 0) { P.rect(hx0 + 2, hy0 + 2, 2, 2, Q.BG); P.rect(hx0 + 5, hy0 + 2, 2, 2, Q.BG); }
    else if (dir[0] > 0) { P.rect(hx0 + 5, hy0 + 2, 2, 2, Q.BG); P.rect(hx0 + 5, hy0 + 5, 2, 2, Q.BG); }
    else { P.rect(hx0 + 2, hy0 + 2, 2, 2, Q.BG); P.rect(hx0 + 2, hy0 + 5, 2, 2, Q.BG); }
    eats.forEach(function (e2) { sparkle(P, X0 + e2[1][0] * 10 + 4, Y0 + e2[1][1] * 10 + 4, tau - e2[0], Q.PINK); });
    statusAt(P, 100, "LENGTH", body.length, Q.MUTE, Q.TEXT, 200);
    statusRight(P, "SCORE", score, Q.DIM, Q.GREEN, 230);
    return { eats: eats, len: body.length };
  }
  function snakeEatTimes(dur, o) { var P = makeScreen(); var r = simSnake(P, dur, o); return r.eats.map(function (e2) { return e2[0]; }); }

  /* ---------------------------------------------------------------- 2048: 44 px tiles on a 49 px grid */
  var T48 = { 2: ["#202939", Q.DIM], 4: ["#29314A", Q.DIM], 8: ["#413183", Q.WHITE], 32: ["#7B5AF6", Q.WHITE], 64: ["#9C7BFF", Q.WHITE], 128: [Q.YELLOW, Q.BG] };
  function plan2048(start, moves, seed) {
    var R = rng(seed || 3), id = 0, tiles = [], states = [];
    start.forEach(function (row, r) { row.forEach(function (v, c) { if (v) tiles.push({ id: id++, v: v, r: r, c: c }); }); });
    var snapshot = function () { return tiles.map(function (t) { return { id: t.id, v: t.v, r: t.r, c: t.c, fr: t.fr, fc: t.fc, pop: t.pop, born: t.born }; }); };
    states.push(snapshot());
    moves.forEach(function (m) {
      var vec = { L: [0, -1], R: [0, 1], U: [-1, 0], D: [1, 0] }[m], score = 0, moved = false;
      tiles.forEach(function (t) { t.fr = t.r; t.fc = t.c; t.pop = false; t.born = false; });
      var order = tiles.slice().sort(function (a, b) { return m === "L" ? a.c - b.c : m === "R" ? b.c - a.c : m === "U" ? a.r - b.r : b.r - a.r; });
      var grid = {}, merged = {}, dead = [];
      order.forEach(function (t) {
        var r = t.r, c = t.c;
        while (true) {
          var nr = r + vec[0], nc = c + vec[1];
          if (nr < 0 || nr > 3 || nc < 0 || nc > 3) break;
          var o = grid[nr + "," + nc];
          if (!o) { r = nr; c = nc; continue; }
          if (o.v === t.v && !merged[o.id]) { merged[o.id] = true; o.v *= 2; o.pop = true; score += o.v; t.r = nr; t.c = nc; dead.push(t); t.dead = true; }
          break;
        }
        if (!t.dead) { if (r !== t.r || c !== t.c) moved = true; t.r = r; t.c = c; grid[r + "," + c] = t; } else moved = true;
      });
      tiles = tiles.filter(function (t) { return !t.dead; });
      var empty = []; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (!grid[r + "," + c]) empty.push([r, c]);
      if (empty.length && moved) { var e2 = empty[Math.floor(R() * empty.length)]; tiles.push({ id: id++, v: R() < .85 ? 2 : 4, r: e2[0], c: e2[1], born: true }); }
      var snap = snapshot(); dead.forEach(function (d) { snap.push({ id: d.id, v: d.v, r: d.r, c: d.c, fr: d.fr, fc: d.fc, ghost: true }); });
      snap.score = score; snap.moved = moved; states.push(snap);
    });
    return states;
  }
  function tile48(P, x, y, v, grow) {
    var col = T48[v] || T48[128], g = grow || 0;
    P.rect(x - g, y - g, 44 + 2 * g, 44 + 2 * g, col[0]);
    if (!g) { P.px(x, y, Q.BAR); P.px(x + 43, y, Q.BAR); P.px(x, y + 43, Q.BAR); P.px(x + 43, y + 43, Q.BAR); }
    var s = String(v); P.text(s, x + Math.round((44 - textW(s) * 2) / 2), y + 15, col[1], 2);
  }
  function sim2048(P, tau, st, times, o) {
    o = o || {};
    var k = 0; while (k < times.length && tau >= times[k]) k++;
    var S = st[k], a = k ? clamp((tau - times[k - 1]) / .1) : 1, score = o.score || 1212, since = k ? tau - times[k - 1] : 9;
    for (var j = 1; j <= k; j++) score += st[j].score || 0;
    base(P, "2048");
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) { var ex = 14 + c * 49, ey = 30 + r * 49; P.rect(ex, ey, 44, 44, Q.BOARD); P.px(ex, ey, Q.BAR); P.px(ex + 43, ey, Q.BAR); P.px(ex, ey + 43, Q.BAR); P.px(ex + 43, ey + 43, Q.BAR); }
    var draw = function (t) {
      if (t.born && since < .1) return;
      var rr = t.fr !== undefined && a < 1 ? lerp(t.fr, t.r, E.out(a)) : t.r, cc = t.fc !== undefined && a < 1 ? lerp(t.fc, t.c, E.out(a)) : t.c;
      var v = t.ghost ? t.v : (t.pop && a < 1 ? t.v / 2 : t.v), x = Math.round(14 + cc * 49), y = Math.round(30 + rr * 49);
      var g = t.pop && since > .1 && since < .22 ? 2 : 0;
      if (t.born && since < .22) { var q = clamp((since - .1) / .12), sz = Math.max(8, Math.round(44 * q / 2) * 2); P.rect(x + (44 - sz) / 2, y + (44 - sz) / 2, sz, sz, (T48[v] || T48[2])[0]); return; }
      tile48(P, x, y, v, g);
    };
    S.filter(function (t) { return t.ghost; }).forEach(function (t) { if (a < 1) draw(t); });
    S.filter(function (t) { return !t.ghost; }).forEach(draw);
    var best = Math.max(score, o.best || 1212), top = 0; S.forEach(function (t) { if (!t.ghost) top = Math.max(top, t.v); });
    P.rect(232, 48, 70, 11, Q.BAR); P.text(String(best), 234, 50, Q.TEXT);
    P.rect(232, 94, 70, 11, Q.BAR); P.text(String(top), 234, 96, Q.YELLOW);
    statusRight(P, "SCORE", score, Q.DIM, Q.YELLOW, 200);
  }

  /* ---------------------------------------------------------------- BRICKS: 29x9 bricks on a 31 x 11 grid */
  var BRK = [[Q.PINK, Q.PINKD], [Q.ORANGE, Q.ORANGED], [Q.YELLOW, Q.YELLOWD], [Q.GREEN, Q.GREEND], [Q.SKY, Q.SKYD], [Q.VIOLET, Q.VIOLETD]];
  function brick(P, x, y, c) { P.rect(x, y, 29, 7, c[0]); P.rect(x + 2, y + 1, 25, 1, Q.WHITE); P.rect(x, y + 7, 29, 2, c[1]); }
  function simBricks(P, tau, o) {
    o = o || {};
    var gone = {}; (o.holes || ["4,1", "4,2", "3,5", "5,7", "5,9"]).forEach(function (k) { gone[k] = -1; });
    var bx = o.bx || 150, by = o.by || 150, vx = o.vx || 120, vy = o.vy || -200, px = 150, dt = 1 / 240, n = Math.floor(tau / dt), hits = [], score = o.score || 90;
    for (var s = 0; s < n; s++) {
      bx += vx * dt; by += vy * dt;
      if (bx < 6) { bx = 6; vx = -vx; } if (bx > 314) { bx = 314; vx = -vx; } if (by < 26) { by = 26; vy = -vy; }
      if (by > 220 && vy > 0) { vy = -vy; vx += (bx - px) * 2; vx = clamp(vx, -200, 200); }
      var col = Math.floor((bx - 6) / 31), row = Math.floor((by - 40) / 11);
      if (row >= 0 && row < 6 && col >= 0 && col < 10 && (bx - 6) % 31 < 30 && (by - 40) % 11 < 10 && !(row + "," + col in gone)) {
        gone[row + "," + col] = s * dt; vy = -vy; score += 10; hits.push([s * dt, 6 + col * 31 + 14, 40 + row * 11 + 4, BRK[row][0]]);
      }
      px = lerp(px, bx, .05);
    }
    base(P, "bricks");
    P.rect(0, 21, 320, 209, Q.BG);
    for (var r = 0; r < 6; r++) for (var c = 0; c < 10; c++) if (!(r + "," + c in gone)) brick(P, 6 + c * 31, 40 + r * 11, BRK[r]);
    hits.forEach(function (h) {
      var age = tau - h[0]; if (age > .6) return;
      for (var i = 0; i < 8; i++) { var a = hash(i * 31 + h[1] * 7) * 6.28, sp = 30 + hash(i * 17 + h[2]) * 60; P.rect(h[1] + Math.cos(a) * sp * age, h[2] + Math.sin(a) * sp * age + 80 * age * age, 2, 2, age < .1 ? Q.WHITE : h[3]); }
    });
    var pxl = Math.round(clamp(px - 22, 4, 272));                  // paddle: 44x5, rounded, white shine
    P.rect(pxl + 1, 224, 42, 5, Q.ORANGE); P.rect(pxl, 225, 44, 3, Q.ORANGE); P.rect(pxl + 2, 225, 40, 1, Q.WHITE);
    var bxr = Math.round(bx - 2), byr = Math.round(by - 2);         // ball: 4x4 with cut corners
    P.rect(bxr + 1, byr, 2, 4, Q.WHITE); P.rect(bxr, byr + 1, 4, 2, Q.WHITE);
    statusRight(P, "SCORE", score, Q.DIM, Q.ORANGE, 230);
    return hits;
  }

  /* ---------------------------------------------------------------- FOUR: 23 px discs, columns 27 px apart */
  var F_CX = [78, 105, 132, 159, 186, 213, 240], F_CY = [59, 86, 113, 140, 167, 194], holeMask = null;
  function simFour(P, tau, moves, times) {
    base(P, "four");
    var hole = cut("four", 67, 48, 23, 23, ""), disc = { p: cut("four", 121, 156, 23, 23, Q.BOARD), y: cut("four", 121, 183, 23, 23, Q.BOARD) };
    P.rect(60, 21, 200, 21, Q.BG); P.rect(60, 20, 200, 1, Q.LINE);    // the cursor row above the board
    for (var r = 0; r < 6; r++) for (var c = 0; c < 7; c++) P.x.drawImage(hole, F_CX[c] - 11, F_CY[r] - 11);
    if (!holeMask) {   // where a falling disc can be seen: the holes, and above the board
      holeMask = document.createElement("canvas"); holeMask.width = 320; holeMask.height = 240; var m = holeMask.getContext("2d");
      m.fillStyle = "#000"; m.fillRect(0, 0, 320, 42);
      var hd = hole.getContext("2d").getImageData(0, 0, 23, 23).data, hm = m.createImageData(23, 23);
      for (var i = 0; i < hd.length; i += 4) { var on = hd[i] === 8 && hd[i + 1] === 8 && hd[i + 2] === 16; hm.data[i + 3] = on ? 255 : 0; }
      var hc = document.createElement("canvas"); hc.width = 23; hc.height = 23; hc.getContext("2d").putImageData(hm, 0, 0);
      for (r = 0; r < 6; r++) for (c = 0; c < 7; c++) m.drawImage(hc, F_CX[c] - 11, F_CY[r] - 11);
    }
    var h = [0, 0, 0, 0, 0, 0, 0], next = null, tmp = scratch();
    moves.forEach(function (mv, i) {
      var c = mv[0], who = mv[1], row = 5 - h[c]++, t0 = times[i];
      if (tau < t0) { if (!next) next = mv; return; }
      var a = tau - t0, endY = F_CY[row], startY = 31, d = 1200 * a * a, y = Math.min(endY, startY + d);
      if (y >= endY) { P.x.drawImage(disc[who], F_CX[c] - 11, endY - 11); return; }
      tmp.c.clearRect(0, 0, 320, 240); tmp.c.globalCompositeOperation = "source-over"; tmp.c.drawImage(disc[who], F_CX[c] - 11, Math.round(y) - 11);
      tmp.c.globalCompositeOperation = "destination-in"; tmp.c.drawImage(holeMask, 0, 0); tmp.c.globalCompositeOperation = "source-over";
      P.x.drawImage(tmp.cv, 0, 0);
    });
    if (next && next[1] === "y") P.x.drawImage(cut("four", 175, 20, 23, 22, Q.BG + "," + Q.LINE), F_CX[next[0]] - 11, 20);
  }
  var scr0 = null;
  function scratch() { if (!scr0) { var cv = document.createElement("canvas"); cv.width = 320; cv.height = 240; scr0 = { cv: cv, c: cv.getContext("2d") }; } return scr0; }

  /* ---------------------------------------------------------------- XO: 52 px cells, 56 px apart */
  function simXO(P, tau, moves, times, win) {
    if (win && tau >= win.t) { base(P, "xo-end"); return; }      // the real end screen: SARK WINS, his verdict
    base(P, "xo");
    var cell = function (r, c, sx, sy) { P.x.drawImage(images.xo, sx, sy, 52, 52, 78 + c * 56, 34 + r * 56, 52, 52); };
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) cell(r, c, 78, 34);              // empty
    var next = null;
    moves.forEach(function (m, i) {
      if (tau < times[i]) { if (!next) next = m; return; }
      if (m[2] === "x") cell(m[0], m[1], 134, 90); else cell(m[0], m[1], 190, 34);
    });
    if (next && next[2] === "x") cell(next[0], next[1], 190, 90);                           // the cursor and its ghost X
  }

  /* ---------------------------------------------------------------- ECHO: your last run comes back */
  function echoPath(t, k) { return [160 + 118 * Math.sin(t * 1.9 + k) + 16 * Math.sin(t * 5.1 + k * 2), 126 + 76 * Math.sin(t * 2.7 + k * 1.7) + 10 * Math.cos(t * 4.3)]; }
  var SHARDS = [[70, 70], [250, 160], [200, 60], [110, 180], [282, 92], [150, 126]];
  function shardHit(i, tau) { var s = SHARDS[i]; for (var tt = 0; tt <= tau; tt += 1 / 60) { var m = echoPath(tt, 0); if (Math.abs(m[0] - s[0]) < 9 && Math.abs(m[1] - s[1]) < 9) return tt; } return -1; }
  function shard(P, x, y) { for (var dy = -4; dy <= 4; dy++) { var w = 4 - Math.abs(dy); P.rect(x - w, y + dy, 2 * w + 1, 1, Q.YELLOW); } P.px(x, y, Q.WHITE); }
  function simEcho(P, tau, o) {
    o = o || {};
    base(P, "echo");
    var banner = o.banner !== false && tau < (o.bannerT || .9);
    P.rect(4, 26, 312, 200, Q.BG);
    var got = 0;
    SHARDS.forEach(function (s, i) { var th = shardHit(i, tau); if (th < 0) shard(P, s[0], s[1]); else { got++; sparkle(P, s[0], s[1], tau - th, Q.YELLOW); } });
    // the echo: your previous run, replayed (dim trail, violet core)
    var k = 1.3;
    for (var j = 6; j >= 1; j--) { var q = echoPath(tau + 3 - j * .05, k), sz = j > 3 ? 2 : 4; P.rect(Math.round(q[0]) - sz / 2, Math.round(q[1]) - sz / 2, sz, sz, Q.VIOLETD); }
    var g = echoPath(tau + 3, k), gx = Math.round(g[0]) - 4, gy = Math.round(g[1]) - 4;
    P.rect(gx, gy, 8, 8, Q.VIOLETD); P.rect(gx + 2, gy + 2, 4, 4, Q.VIOLET);
    // you: white 8x8 with a violet core, a short dark trail
    for (j = 6; j >= 1; j--) { var p = echoPath(tau - j * .05, 0), s2 = j > 3 ? 2 : 4; P.rect(Math.round(p[0]) - s2 / 2, Math.round(p[1]) - s2 / 2, s2, s2, Q.VIOLETD); }
    var me = echoPath(tau, 0), mx = Math.round(me[0]) - 4, my = Math.round(me[1]) - 4;
    P.rect(mx, my, 8, 8, Q.WHITE); P.rect(mx + 2, my + 2, 4, 4, Q.VIOLET);
    if (banner) P.x.drawImage(images.echo, 100, 100, 121, 40, 100, 100, 121, 40);               // the real ROUND 2 banner
    statusRight(P, "SHARDS", got, Q.DIM, Q.VIOLET, 240);
  }
  function echoShardTimes(dur) { var out = []; SHARDS.forEach(function (s, i) { var th = shardHit(i, dur); if (th >= 0) out.push(th); }); return out; }

  /* --------------------------------------------------------------- the splash (ported from the program) -------- */
  function splash(P, f) {
    var S = window.OrrerySplash, q = S.quant;
    var PP = { clear: function (c) { P.x.fillStyle = q(c); P.x.fillRect(0, 0, 320, 240); }, px: function (x, y, c) { if (x >= 0 && y >= 0 && x < 320 && y < 240) { P.x.fillStyle = q(c); P.x.fillRect(x, y, 1, 1); } }, rect: function (x, y, w, h, c) { P.x.fillStyle = q(c); P.x.fillRect(x, y, w, h); } };
    S.frame(PP, Math.floor(f));
  }

  /* --------------------------------------------------------------- Sark ----------------------------------------- */
  /* Sark's face, as in the program: a halo diamond, a core diamond, and a bright "pupil" that looks around. s = cell size */
  function sarkEye(ctx, cx, cy, s, o) {
    o = o || {};
    var look = o.look || [0, 0], blink = o.blink || 0, pulse = o.pulse || 0, a = o.alpha === undefined ? 1 : o.alpha;
    ctx.save(); ctx.globalAlpha = a;
    if (o.glow) { ctx.save(); ctx.globalAlpha = a * o.glow; diamond(ctx, cx, cy, 8, s, rgba(C.HALO, .35)); diamond(ctx, cx, cy, 6.5, s, rgba(C.HALO, .5)); ctx.restore(); }
    diamond(ctx, cx, cy, 4 + pulse, s, C.HALO);
    diamond(ctx, cx, cy, 3, s, C.CORE);
    if (blink > .5) { ctx.fillStyle = C.CORE; ctx.fillRect(cx - 4.5 * s, cy - .5 * s, 9 * s, s); ctx.fillStyle = C.WHITE; ctx.fillRect(cx - 2.5 * s, cy - .5 * s, 5 * s, s); }
    else {
      var ox = cx + Math.round(look[0] * 1.4) * s, oy = cy + Math.round(look[1] * 1.2) * s;
      ctx.fillStyle = C.WHITE;
      ctx.fillRect(ox - 1.5 * s, oy - .5 * s, 3 * s + .4, s + .4); ctx.fillRect(ox - .5 * s, oy - 1.5 * s, s + .4, 3 * s + .4);
    }
    ctx.restore();
  }
  /* the hub's speech bar, grown up: dark panel, blue edge, SARK label, typed text with a caret */
  function dialog(ctx, cx, y, w, s, who, line, n, t, o) {
    o = o || {};
    var max = Math.floor((w - 10 * s) / (6 * s)), lines = wrap(line, max), h = (lines.length * 10 + 16) * s, x = cx - w / 2;
    var pop = o.pop === undefined ? 1 : o.pop;
    ctx.save(); ctx.globalAlpha = pop;
    ctx.fillStyle = rgba(C.BG, .88); ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.PANEL; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.LINE; ctx.fillRect(x, y, w, s); ctx.fillRect(x, y + h - s, w, s);
    ctx.fillStyle = o.col || C.CORE; ctx.fillRect(x, y, 2 * s, h);
    text(ctx, who, x + 6 * s, y + 4 * s, s, o.col || C.CORE);
    var left = n, ly = y + 14 * s, endX = x + 6 * s, endY = ly;
    lines.forEach(function (ln, i) {
      var k = Math.max(0, Math.min(ln.length, left)); text(ctx, ln, x + 6 * s, ly + i * 10 * s, s, C.TEXT, { n: k });
      if (k > 0 || i === 0) { endX = x + 6 * s + textW(ln.slice(0, k)) * s + (k ? 2 * s : 0); endY = ly + i * 10 * s; }
      left -= ln.length + 1;
    });
    if (Math.floor(t * 3) % 2 === 0 || n < line.length) { ctx.fillStyle = C.TEXT; ctx.fillRect(endX, endY, 4 * s, 7 * s); }
    ctx.restore();
    return h;
  }

  /* the orrery itself at any size: three tilted rings, six planets, Sark at the centre. f is splash frames (30 per second) */
  var A = [38, 68, 98], ORBC = [C.ORB1, C.ORB2, C.ORB3], SPD = [33, 21, 13], TRAIL = [6, 4, 3];
  var TC = 122 / 127, TS = -35 / 127;
  function orbPt(cx, cy, k, a, th) { var b = a * .36, ex = a * Math.cos(th * Math.PI / 128), ey = b * Math.sin(th * Math.PI / 128); return [cx + (ex * TC - ey * TS) * k, cy + (ex * TS + ey * TC) * k]; }
  function orrery(ctx, cx, cy, k, f, o) {
    o = o || {};
    var rings = o.rings || [1, 1, 1], planets = o.planets === undefined ? 6 : o.planets, ps = o.ps || k, bright = o.bright || 0;
    for (var r = 0; r < 3; r++) {
      var stride = r === 0 ? 2 : 1, total = 256 / stride, n = Math.floor(total * clamp(rings[r]));
      ctx.fillStyle = bright ? mixHex(ORBC[r], C.CORE, bright * (.4 + r * .15)) : ORBC[r];
      for (var i = 0; i < n; i++) { var p = orbPt(cx, cy, k, A[r], -64 + i * stride); ctx.fillRect(p[0] - ps / 2, p[1] - ps / 2, ps, ps); }
    }
    var back = [], front = [];
    for (var g = 0; g < 6; g++) {
      if (g >= planets) continue;
      var ring = Math.floor(g / 2), th = (g % 2) * 128 + g * 37 + f * SPD[ring] / 16;
      var age = o.ages ? o.ages[g] : 9;
      (Math.sin(th * Math.PI / 128) > 0 ? front : back).push([g, ring, th, age]);
    }
    var drawPlanet = function (it, isFront) {
      var g = it[0], ring = it[1], th = it[2], age = it[3];
      for (var tk = 3; tk >= 1; tk--) { var q = orbPt(cx, cy, k, A[ring], th - tk * TRAIL[ring]); ctx.fillStyle = tk === 3 ? C.LINE : GAMES[g].dark; ctx.fillRect(q[0] - ps / 2, q[1] - ps / 2, ps, ps); }
      var p = orbPt(cx, cy, k, A[ring], th);
      if (age < .3) ringPx(ctx, p[0], p[1], 3 + age * 30, ps, [C.WHITE, C.TEXT, C.DIM, C.MUTE][Math.min(3, Math.floor(age / .3 * 4))]);
      var sc = o.big ? o.big : 1;
      if (isFront) { diamond(ctx, p[0], p[1], 2 * sc, ps, GAMES[g].col); ctx.fillStyle = C.WHITE; ctx.fillRect(p[0] - ps / 2, p[1] - ps / 2, ps, ps); }
      else diamond(ctx, p[0], p[1], 1 * sc, ps, GAMES[g].col);
    };
    back.forEach(function (it) { drawPlanet(it, false); });
    if (o.core !== false) sarkEye(ctx, cx, cy, o.coreS || ps, { look: o.look || [Math.cos(f / 20) * .7, Math.sin(f / 20) * .6], blink: o.blink, pulse: (Math.floor(f / 16) & 1), glow: o.coreGlow });
    front.forEach(function (it) { drawPlanet(it, true); });
  }

  /* ---------------------------------------------------------------- backgrounds & light ------------------------- */
  var STARS = (function () { var R = rng(0xC0FFEE), out = []; for (var i = 0; i < 260; i++) out.push([R() * W, R() * H, R(), R()]); return out; })();
  function stars(ctx, t, o) {
    o = o || {}; var n = o.n || 260, a = o.alpha === undefined ? 1 : o.alpha, s = o.s || 6, drift = o.drift || 0;
    ctx.save(); ctx.globalAlpha = a;
    for (var i = 0; i < n && i < STARS.length; i++) {
      var st = STARS[i], tw = ((t * 30 + i * 11) % 64) < 4, big = st[2] > .82;
      ctx.fillStyle = big ? (tw ? C.TEXT : C.DIM) : (tw ? C.DIM : st[3] > .5 ? C.MUTE : C.LINE);
      var y = (st[1] + drift * (0.3 + st[2]) ) % H; if (y < 0) y += H;
      ctx.fillRect(Math.round(st[0] / s) * s, Math.round(y / s) * s, big ? s : s * .8, big ? s : s * .8);
    }
    ctx.restore();
  }
  /* hyperspace: pixel streaks flying out from a vanishing point */
  function warp(ctx, t, speed, cx, cy, o) {
    o = o || {}; var n = o.n || 220, cols = o.cols || [C.TEXT, C.CORE, C.DIM, C.VIOLET, C.SKY];
    ctx.save();
    for (var i = 0; i < n; i++) {
      var a = hash(i * 13 + 1) * Math.PI * 2, z0 = hash(i * 7 + 3), z = (z0 + t * speed) % 1, z2 = Math.max(0, z - .02 - speed * .04);
      var r1 = Math.pow(z, 2.6) * 1700, r2 = Math.pow(z2, 2.6) * 1700, s = 3 + z * 9;
      ctx.strokeStyle = cols[i % cols.length]; ctx.globalAlpha = clamp(z * 2); ctx.lineWidth = s; ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
    }
    ctx.restore();
  }
  /* diamond transition: a grid of growing pixel diamonds. p 0..1 covers the frame; from: "center" | "top" | "bottom" */
  function diamondWipe(ctx, p, col, o) {
    o = o || {}; if (p <= 0) return; var cell = o.cell || 120, st = o.step || 12, from = o.from || "center";
    ctx.fillStyle = col;
    var cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      var cx = i * cell, cy = j * cell, d;
      if (from === "top") d = cy / H; else if (from === "bottom") d = 1 - cy / H; else d = Math.hypot((cx - W / 2) / W, (cy - H / 2) / H) / .56;
      var loc = clamp(p * 1.7 - d * .7), r = loc * cell * 1.02;
      if (r <= 0) continue;
      for (var y = -r; y < r; y += st) { var w = r - Math.abs(y + st / 2); if (w > 0) ctx.fillRect(Math.round((cx - w) / st) * st, cy + y, Math.round(2 * w / st) * st + st, st); }
    }
  }
  var vig = null;
  function vignette(ctx, amt) {
    if (!vig) { vig = document.createElement("canvas"); vig.width = W; vig.height = H; var v = vig.getContext("2d"); var g = v.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .72); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)"); v.fillStyle = g; v.fillRect(0, 0, W, H); }
    ctx.save(); ctx.globalAlpha = amt; ctx.drawImage(vig, 0, 0); ctx.restore();
  }
  var bl1 = null, bl2 = null;
  /* bloom: pixels glow like a backlit LCD. Darks are crushed first so only bright colours bleed */
  function bloom(ctx, amt, o) {
    o = o || {};
    if (!bl1) { bl1 = document.createElement("canvas"); bl1.width = 270; bl1.height = 480; bl2 = document.createElement("canvas"); bl2.width = 270; bl2.height = 480; }
    var a = bl1.getContext("2d"), b = bl2.getContext("2d");
    a.globalCompositeOperation = "copy"; a.filter = "brightness(" + (o.th || .75) + ") contrast(2.2) saturate(1.3)"; a.drawImage(ctx.canvas, 0, 0, 270, 480); a.filter = "none";
    b.globalCompositeOperation = "copy"; b.filter = "blur(" + (o.r || 7) + "px)"; b.drawImage(bl1, 0, 0); b.filter = "none";
    ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = amt; ctx.imageSmoothingEnabled = true; ctx.drawImage(bl2, 0, 0, W, H);
    b.filter = "blur(" + (o.r2 || 22) + "px)"; b.drawImage(bl1, 0, 0); b.filter = "none"; ctx.globalAlpha = amt * .7; ctx.drawImage(bl2, 0, 0, W, H);
    ctx.restore();
  }
  var tmp = null;
  function tmpCanvas() { if (!tmp) { tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H; } return tmp; }
  /* glitch: shifted horizontal bands plus a colour split */
  function glitch(ctx, amt, seed) {
    if (amt <= 0) return;
    var T = tmpCanvas(), tx = T.getContext("2d"); tx.globalCompositeOperation = "copy"; tx.drawImage(ctx.canvas, 0, 0);
    var R = rng(seed * 977 + 1);
    for (var i = 0; i < 14; i++) { var y = Math.floor(R() * H), h = 8 + Math.floor(R() * 120), dx = (R() - .5) * 220 * amt; ctx.drawImage(T, 0, y, W, h, dx, y, W, h); }
    ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = .55 * amt;
    ctx.drawImage(T, 18 * amt, 0); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = "#ff3060"; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = .4 * amt; ctx.drawImage(T, -14 * amt, 0); ctx.restore();
  }
  function scanlines(ctx, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "#000"; for (var y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2); ctx.restore(); }
  function flash(ctx, a, col) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.fillStyle = col || "#FFFFFF"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  function shake(t, t0, amt, dur) { var a = seg(t, t0, t0 + (dur || .4)); if (a <= 0 || a >= 1) return [0, 0]; var k = (1 - a) * (1 - a) * amt; return [Math.sin(t * 91.7) * k, Math.cos(t * 77.3) * k]; }
  /* big slammed word: overshoots in from large, lands with a shake */
  function slam(ctx, s, x, y, sc, col, t, t0, o) {
    o = o || {}; if (t < t0) return 0;
    var a = clamp((t - t0) / (o.dur || .14)), k = lerp(o.from || 2.2, 1, E.outExpo(a)), base = ctx.globalAlpha;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = base * (o.alpha === undefined ? 1 : o.alpha) * clamp(a * 3);
    var h = 7 * sc, w = text(ctx, s, 0, -h / 2, sc, col, { align: "center", track: o.track || 0 });
    ctx.restore(); return w;
  }

  var images = {};
  function load(names, base) {
    return Promise.all(names.map(function (n) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { images[n] = im; ok(); }; im.onerror = function () { ok(); }; im.src = base + n + ".png"; }); }));
  }
  function shotCanvas(name) { var P = makeScreen(); if (images[name]) P.x.drawImage(images[name], 0, 0); return P; }

  window.ENG = {
    W: W, H: H, C: C, GAMES: GAMES, LETTER: LETTER, clamp: clamp, lerp: lerp, seg: seg, E: E, hash: hash, rng: rng, mix: mix, mixHex: mixHex, rgba: rgba, grey: grey,
    text: text, textW: textW, typedN: typedN, typeCues: typeCues, wrap: wrap, diamond: diamond, disc: disc, ringPx: ringPx, sprite: sprite, cells: cells,
    makeScreen: makeScreen, blit: blit, bezel: bezel, statusBar: statusBar, keyBar: keyBar, sparkle: sparkle, pdiamond: pdiamond, pdisc: pdisc,
    simSnake: simSnake, snakeEatTimes: snakeEatTimes, echoShardTimes: echoShardTimes, Q: Q, plan2048: plan2048, sim2048: sim2048, simBricks: simBricks, simFour: simFour, simXO: simXO, simEcho: simEcho,
    splash: splash, sarkEye: sarkEye, dialog: dialog, orrery: orrery, orbPt: orbPt, stars: stars, warp: warp, diamondWipe: diamondWipe, vignette: vignette, bloom: bloom,
    glitch: glitch, scanlines: scanlines, flash: flash, shake: shake, slam: slam, images: images, load: load, shotCanvas: shotCanvas
  };
})();
