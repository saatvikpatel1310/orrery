/* FILM 1: LOCKED. The story of why ORRERY exists, told by Sark. Ends on COMING SOON.
   Every scene is a pure function of time t (seconds). Times live in T so the score (audio.py) can follow them through the cue list. */
(function () {
  "use strict";
  var e = window.ENG, W = e.W, H = e.H, C = e.C, clamp = e.clamp, lerp = e.lerp, seg = e.seg, E = e.E, text = e.text, textW = e.textW;
  var BEAT2 = 60 / 140;
  var T = {};
  T.s2 = 6.6;                          // BEFORE: memory of games (140 BPM, 24 beats)
  T.s3 = T.s2 + 24 * BEAT2;            // THE LOCK (tape stop)
  T.slam = T.s3 + 1.75; T.drain = T.s3 + 2.4;
  T.s4 = T.s3 + 7.4;                   // SILENCE
  T.dive = T.s4 + 6.9;
  T.s5 = T.s4 + 8.0;                   // THE SPARK
  T.ignite = T.s5 + 4.0;
  T.l1 = T.ignite + 1.1; T.l2 = T.ignite + 3.4; T.l3 = T.ignite + 6.2;
  T.pull = T.ignite + 8.6; T.pop0 = T.pull + .75; T.popStep = 60 / 140;
  T.s6 = T.pull + 3.9;                 // the lock cracks
  T.boom = T.s6 + 2.2;                 // flash -> title
  T.title = T.boom + .4; T.soon = T.title + 2.4; T.sark = T.title + 3.8; T.off = T.title + 8.6; T.end = T.title + 9.2;

  /* ---------------------------------------------------------------- reusable screens ---------------------------- */
  var homeP = e.makeScreen(), lcdP = e.makeScreen(), gameP = e.makeScreen(), frozen = e.makeScreen();
  function home(P, t, o) {          // the calculator's own home screen (light LCD)
    o = o || {};
    P.clear("#E2E5EB");
    P.rect(0, 0, 320, 12, "#CDD1DA"); P.text("NORMAL FLOAT AUTO REAL RADIAN MP", 4, 3, "#2E3445");
    var lines = o.lines || [];
    lines.forEach(function (ln, i) { P.text(ln[0], ln[1] ? 316 : 4, 18 + i * 12, "#1D2230", 1, ln[1] ? { align: "right" } : {}); });
    var cy = 18 + lines.length * 12;
    if (Math.floor(t * 2) % 2 === 0) P.rect(4, cy - 1, 6, 9, "#1D2230");
    return [4, cy - 1];
  }
  var HOME_LINES = [["2+2"], ["4", 1], ["SIN(30)"], [".5", 1]];
  /* old monochrome LCD look for the memory sequence */
  function lcdify(src, dst, warmth) {
    var x = dst.x;
    x.globalCompositeOperation = "source-over"; x.fillStyle = "#AEB79A"; x.fillRect(0, 0, 320, 240);
    x.globalCompositeOperation = "multiply"; x.filter = "grayscale(1) invert(1) contrast(1.7) brightness(1.05)"; x.drawImage(src.cv, 0, 0); x.filter = "none";
    x.globalCompositeOperation = "source-over";
    x.fillStyle = "rgba(40,50,30,.10)"; for (var y = 0; y < 240; y += 2) x.fillRect(0, y, 320, 1);
  }

  /* 2048 plan for the memory montage */
  var st48 = e.plan2048([[0, 0, 0, 0], [0, 2, 2, 4], [0, 4, 32, 8], [8, 128, 64, 2]], ["L", "L", "D", "L"], 9);
  var t48 = [.25, .8, 1.35, 1.9];

  /* ---------------------------------------------------------------- the classroom -------------------------------- */
  var SKY = ["#2B2350", "#46306A", "#7A3A70", "#B84F6E", "#E8775D", "#FFAF6A", "#FFD08A"];
  var NIGHT = ["#0A0C18", "#0D1020", "#111528", "#141A30", "#182038", "#1C2440", "#202848"];
  var CITY = (function () { var R = e.rng(11), out = [], x = 70; while (x < 420) { var w = 24 + Math.floor(R() * 40); out.push([x, w, 60 + Math.floor(R() * 150), R()]); x += w + 4; } return out; })();
  function pxLine(ctx, x0, y0, x1, y1, s, col) {
    var n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (s * .7)); ctx.fillStyle = col;
    for (var i = 0; i <= n; i++) { var q = i / n; ctx.fillRect(Math.round(lerp(x0, x1, q) / s) * s, Math.round(lerp(y0, y1, q) / s) * s, s, s); }
  }
  function student(ctx, x, y, k, droop, col, rim, rimA) {
    var hy = y + droop * 34 * k;
    ctx.fillStyle = col;
    ctx.fillRect(x - 64 * k, y + 22 * k, 128 * k, 90 * k);                 // shoulders
    ctx.fillRect(x - 54 * k, y + 12 * k, 108 * k, 14 * k);
    e.disc(ctx, x, hy - 8 * k, 5, 7 * k, col);                             // head
    if (rim) { ctx.save(); ctx.globalAlpha = rimA; ctx.fillStyle = rim; ctx.fillRect(x - 64 * k, y + 22 * k, 7 * k, 90 * k); ctx.fillRect(x - 35 * k, hy - 40 * k, 7 * k, 50 * k); ctx.restore(); }
  }
  function calcBody(ctx, x, y, w, screenCv, light) {
    var h = w * 2.1, r = 28;
    ctx.fillStyle = "#121521"; ctx.beginPath(); ctx.roundRect(x - 6, y - 6, w + 12, h + 12, r + 4); ctx.fill();
    ctx.fillStyle = "#1E2333"; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
    ctx.fillStyle = "#283048"; ctx.fillRect(x + 18, y + 6, w - 36, 6);
    var sx = x + w * .1, sy = y + w * .09, sw = w * .8, sh = sw * .75;
    ctx.fillStyle = "#07080C"; ctx.fillRect(sx - 12, sy - 12, sw + 24, sh + 24);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(screenCv, sx, sy, sw, sh); ctx.restore();
    // keys
    var ky = sy + sh + 46, kw = (w - 70) / 5, kh = 30;
    for (var r2 = 0; r2 < 10; r2++) for (var c = 0; c < 5; c++) {
      if ((r2 === 1 || r2 === 2) && c >= 3) continue;
      var col = r2 === 0 ? "#39415A" : r2 >= 5 && c >= 1 && c <= 3 ? "#C9CDD8" : "#2C3348";
      if (r2 === 1 && c === 0) col = "#3D6FD8"; if (r2 === 2 && c === 0) col = "#3FAE6A";
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 35 + c * kw + 5, ky + r2 * (kh + 16), kw - 10, kh, 9); ctx.fill();
    }
    ctx.fillStyle = "#2C3348"; ctx.beginPath(); ctx.arc(x + 35 + 3.5 * kw + 6, ky + 1.5 * (kh + 16) + 15, kw * .9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3A4360"; ctx.beginPath(); ctx.arc(x + 35 + 3.5 * kw + 6, ky + 1.5 * (kh + 16) + 15, kw * .35, 0, Math.PI * 2); ctx.fill();
    if (light) { var g = ctx.createRadialGradient(sx + sw / 2, sy + sh / 2, 20, sx + sw / 2, sy + sh / 2, 700); g.addColorStop(0, e.rgba(light, .16)); g.addColorStop(1, e.rgba(light, 0)); ctx.fillStyle = g; ctx.fillRect(sx - 700, sy - 700, 1400 + sw, 1400 + sh); }
    return [sx, sy, sw, sh];
  }
  var CALC = { x: 560, y: 1150, w: 400 };   // screen = 600,1186 320x240
  var SCR = { x: 600, y: 1186, w: 320, h: 240, cx: 760, cy: 1306 };

  function classroom(ctx, t, o) {
    var m = o.mood || 0, g = function (c) { return e.grey(c, m * .85); };
    var cz = o.cam || [1, 540, 960], L = function (d) { var zz = 1 + (cz[0] - 1) * (0.62 + 0.38 * d); cam(ctx, zz, cz[1], cz[2]); };
    L(0);
    ctx.fillStyle = g("#1B1D33"); ctx.fillRect(-400, -400, W + 800, H + 800);
    ctx.fillStyle = g("#171930"); for (var y = 0; y < 1000; y += 48) ctx.fillRect(0, y, W, 3);   // wall panel lines
    // window + sky (day/night strobe when time-lapsing)
    var night = o.night || 0;
    for (var b = 0; b < 7; b++) { ctx.fillStyle = g(e.mixHex(SKY[b], NIGHT[b], night)); ctx.fillRect(70, 180 + b * 86, 350, 86); }
    ctx.fillStyle = g(e.mixHex("#FFE3A0", "#E8ECF8", night)); e.disc(ctx, 300, 700 - night * 380, 6, 9, g(e.mixHex("#FFD58A", "#DCE4FF", night)));
    CITY.forEach(function (c, i) { ctx.fillStyle = g("#141726"); ctx.fillRect(c[0], 780 - c[2], c[1], c[2]);
      if (night > .4) { ctx.fillStyle = g("#FACC15"); for (var wy = 780 - c[2] + 12; wy < 770; wy += 18) for (var wx = c[0] + 6; wx < c[0] + c[1] - 6; wx += 12) if (e.hash(wx * 7 + wy * 13 + i) > .7) ctx.fillRect(wx, wy, 5, 6); } });
    ctx.fillStyle = g("#0E1020"); ctx.fillRect(56, 166, 378, 14); ctx.fillRect(56, 780, 378, 18); ctx.fillRect(56, 166, 14, 630); ctx.fillRect(420, 166, 14, 630); ctx.fillRect(238, 166, 12, 630); ctx.fillRect(56, 470, 378, 12);
    // warm light patch from the window
    if (m < 1) { ctx.save(); ctx.globalAlpha = .10 * (1 - m) * (1 - night); ctx.fillStyle = "#FFB56B"; ctx.beginPath(); ctx.moveTo(434, 200); ctx.lineTo(1080, 900); ctx.lineTo(1080, 1500); ctx.lineTo(434, 798); ctx.fill(); ctx.restore(); }
    // whiteboard
    ctx.fillStyle = g("#5E6578"); ctx.fillRect(462, 492, 588, 396); ctx.fillStyle = g("#DCE1E9"); ctx.fillRect(474, 504, 564, 372);
    text(ctx, "Y = SIN(X)", 506, 536, 7, g("#2B59C3"));
    text(ctx, "HW: P.214  1-40", 506, 820, 4, g("#3A3F4E"));
    for (var sx = 500; sx < 1010; sx += 6) { var sy = 700 + Math.sin((sx - 500) / 80) * 70; ctx.fillStyle = g("#C8414B"); ctx.fillRect(sx, Math.round(sy / 6) * 6, 6, 6); }
    ctx.fillStyle = g("#8A90A0"); ctx.fillRect(500, 700, 510, 3); ctx.fillRect(754, 610, 3, 180);
    // clock
    var ccx = 770, ccy = 300, R = 120;
    e.disc(ctx, ccx, ccy, 21, 6, g("#101320")); e.disc(ctx, ccx, ccy, 18, 6, g("#ECE8DC"));
    for (var k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2; ctx.fillStyle = g("#2A2E3C"); ctx.fillRect(Math.round((ccx + Math.sin(a) * 92) / 6) * 6 - 3, Math.round((ccy - Math.cos(a) * 92) / 6) * 6 - 3, 6, 6); }
    var secs = o.clock;   // seconds since midnight
    var hA = (secs / 43200) * Math.PI * 2, mA = (secs / 3600) * Math.PI * 2, sA = Math.floor(secs) / 60 * Math.PI * 2;
    pxLine(ctx, ccx, ccy, ccx + Math.sin(hA) * 52, ccy - Math.cos(hA) * 52, 6, g("#1A1D28"));
    pxLine(ctx, ccx + 6, ccy, ccx + 6 + Math.sin(hA) * 52, ccy - Math.cos(hA) * 52, 6, g("#1A1D28"));
    pxLine(ctx, ccx, ccy, ccx + Math.sin(mA) * 84, ccy - Math.cos(mA) * 84, 6, g("#1A1D28"));
    if (o.seconds !== false) pxLine(ctx, ccx, ccy, ccx + Math.sin(sA) * 90, ccy - Math.cos(sA) * 90, 6, g("#C8414B"));
    ctx.fillStyle = g("#1A1D28"); ctx.fillRect(ccx - 6, ccy - 6, 12, 12);
    // dust drifting in the window light
    if (m < 1) { for (var di = 0; di < 34; di++) { var dx0 = 440 + e.hash(di * 3) * 600, dy0 = 260 + e.hash(di * 5) * 900, ph = e.hash(di * 7) * 6.28;
      var ddx = dx0 + Math.sin(t * .4 + ph) * 30 + t * 8, ddy = dy0 + Math.cos(t * .3 + ph) * 24 - t * 5 + (ddx - 440) * .6;
      ctx.fillStyle = e.rgba("#FFD8A0", (1 - m) * (1 - night) * (.25 + .35 * Math.sin(t * 1.3 + ph * 2) ** 2)); ctx.fillRect(Math.round(ddx / 6) * 6, Math.round(ddy / 6) * 6, 6, 6); } }
    // floor
    L(.3);
    ctx.fillStyle = g("#221F30"); ctx.fillRect(-300, 900, W + 600, 1300);
    // back rows
    var droop = o.droop || [0, 0, 0, 0, 0, 0, 0];
    [[160, 0], [420, 1], [680, 2], [920, 3]].forEach(function (d) { ctx.fillStyle = g("#3A3040"); ctx.fillRect(d[0] - 100, 1000, 200, 30); student(ctx, d[0], 912, .78, droop[d[1]], g("#0E0F18"), g("#E8775D"), .5 * (1 - m)); });
    L(.55);
    [[110, 4], [520, 5], [930, 6]].forEach(function (d) { ctx.fillStyle = g("#43374B"); ctx.fillRect(d[0] - 150, 1196, 300, 40); student(ctx, d[0], 1060, 1.12, droop[d[1]], g("#0C0D15"), g("#E8775D"), .55 * (1 - m)); });
    // foreground desk
    L(1);
    ctx.fillStyle = g("#3B3045"); ctx.fillRect(-100, 1380, W + 200, 700); ctx.fillStyle = g("#54456A"); ctx.fillRect(-100, 1380, W + 200, 8);
    // the calculator
    var light = o.light || "#DDE6FF";
    calcBody(ctx, CALC.x, CALC.y, CALC.w, o.screen, light);
    // main student (back of head, lit by the screen on the right)
    L(1.35);
    var md = (droop[7] || 0) + Math.sin(t * 1.6) * .06;
    ctx.fillStyle = g("#151826"); ctx.beginPath(); ctx.roundRect(-120, 1640 + md * 30, 640, 400, 120); ctx.fill();
    ctx.fillStyle = g("#1C2134"); ctx.beginPath(); ctx.roundRect(20, 1560 + md * 40, 470, 220, 90); ctx.fill();      // hood
    e.disc(ctx, 250, 1500 + md * 50, 26, 8, g("#0B0C13"));
    e.disc(ctx, 250 + 25 * 8, 1530 + md * 50, 4, 8, g("#4A3436"));                                              // ear, lit by the screen
    ctx.fillStyle = g("#221E30"); [[150, 1330], [190, 1316], [230, 1310], [120, 1350], [270, 1314]].forEach(function (h) { ctx.fillRect(h[0], h[1] + md * 50, 8, 24); });
    ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = light; ctx.fillRect(250 + 26 * 8 - 16, 1430 + md * 50, 8, 110); ctx.fillRect(250 + 22 * 8 - 8, 1360 + md * 50, 8, 60); ctx.restore();
  }
  function cam(ctx, z, fx, fy) { ctx.setTransform(z, 0, 0, z, W / 2 - fx * z, H / 2 - fy * z); }

  /* big caption: auto-fits the width, typed or shown */
  function cap(ctx, s, y, sc, col, n, o) {
    o = o || {}; var max = o.max || 940; var k = Math.min(sc, Math.floor(max / Math.max(1, textW(s, 1))));
    text(ctx, s, W / 2, y, k, col, { align: "center", track: 1, n: n === undefined ? s.length : n });
    return k;
  }
  function capBox(ctx, y, h, a) {
    if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; var g = ctx.createLinearGradient(0, 0, 0, y + h + 160);
    g.addColorStop(0, "rgba(5,6,10,.92)"); g.addColorStop(clamp((y + h) / (y + h + 160)), "rgba(5,6,10,.8)"); g.addColorStop(1, "rgba(5,6,10,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, y + h + 160); ctx.restore(); }

  /* ---------------------------------------------------------------- the padlock ---------------------------------- */
  function padlock(ctx, cx, cy, s, o) {
    o = o || {};
    var bw = 26, bh = 20, x0 = cx - bw * s / 2, y0 = cy - bh * s / 2 + 4 * s, rO = 9, rI = 5.5;
    // shackle
    for (var j = 0; j < 14; j++) for (var i = 0; i < 20; i++) {
      var dx = i - 9.5, dy = j - 9.5, d = Math.hypot(dx, dy), on = false;
      if (dy <= 0 && d >= rI && d <= rO) on = true;
      if (dy > 0 && Math.abs(dx) >= rI && Math.abs(dx) <= rO) on = true;
      if (!on) continue;
      ctx.fillStyle = dx < -7 ? "#E3E7EF" : dx > 7 ? "#6C7488" : "#AEB5C6";
      ctx.fillRect(cx + (i - 10) * s, y0 + (j - 14) * s, s + .4, s + .4);
    }
    ctx.fillStyle = "#14161F"; ctx.fillRect(x0 - s, y0 - s, (bw + 2) * s, (bh + 2) * s);
    ctx.fillStyle = "#8B93A7"; ctx.fillRect(x0, y0, bw * s, bh * s);
    ctx.fillStyle = "#B8BFCF"; ctx.fillRect(x0, y0, bw * s, 2 * s); ctx.fillRect(x0, y0, 2 * s, bh * s);
    ctx.fillStyle = "#5D6478"; ctx.fillRect(x0, y0 + (bh - 2) * s, bw * s, 2 * s); ctx.fillRect(x0 + (bw - 2) * s, y0, 2 * s, bh * s);
    // keyhole (o.hole: colour of what is behind / light)
    var kx = cx, ky = y0 + 7 * s;
    e.disc(ctx, kx, ky, 2, s, o.hole || "#0B0C12"); ctx.fillStyle = o.hole || "#0B0C12"; ctx.fillRect(kx - s, ky, 2 * s, 5 * s);
    text(ctx, "OS 5.5+", cx, y0 + 14 * s, Math.max(1, Math.round(s * .55)), "#2E3343", { align: "center", ov: .3 });
    return { x: x0, y: y0, w: bw * s, h: bh * s, kx: kx, ky: ky };
  }
  var CRACKS = (function () {
    var R = e.rng(99), out = [];
    for (var c = 0; c < 9; c++) {
      var a = c / 9 * Math.PI * 2 + R() * .5, pts = [[0, 0]], x = 0, y = 0;
      for (var k = 0; k < 9; k++) { a += (R() - .5) * .9; var l = 26 + R() * 34; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
      out.push(pts);
    }
    return out;
  })();

  /* ---------------------------------------------------------------- archive backdrop ------------------------------- */
  function archive(ctx, t, a) {
    ctx.save(); ctx.globalAlpha = a;
    var R = e.rng(5);
    for (var c = 0; c < 9; c++) {
      var x = 40 + c * 124, sp = 14 + R() * 20, off = R() * 2000;
      for (var r = 0; r < 26; r++) {
        var y = ((r * 84 - (t * sp + off)) % 2184 + 2184) % 2184 - 120, hv = Math.floor(e.hash(c * 97 + r * 13) * 65536);
        var s = ("000" + hv.toString(16).toUpperCase()).slice(-4);
        text(ctx, s, x, y, 5, e.hash(c * 7 + r) > .93 ? "#18223C" : "#0E121D");
      }
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- cues (for the score and sound effects) ------- */
  var cues = [], FLICK = [-1.3, -.95, -.8, -.4, -.25];
  cues.push([0, "sec", { name: "class" }], [T.s2, "sec", { name: "before", bpm: 140 }], [T.s3, "sec", { name: "tape" }], [T.slam, "sec", { name: "lock" }],
            [T.s4, "sec", { name: "silence" }], [T.s5, "sec", { name: "archive" }], [T.ignite, "sec", { name: "spark", bpm: 140 }],
            [T.s6, "sec", { name: "crack" }], [T.boom, "sec", { name: "title" }], [T.off, "sec", { name: "off" }], [T.end, "sec", { name: "end" }]);
  for (var s = 0; s < 6; s++) cues.push([s + .2, "tick", {}]);
  // captions typed
  var CAP = [
    [.6, "PERIOD 4.", 0], [1.5, "MATH.", 1],
    [T.s2 + .25, "THEY USED TO HAVE", 0], [T.s2 + 1.1, "A SECRET.", 1],
    [T.s3 + .5, "THEN ONE UPDATE", 0], [T.drain + .1, "LOCKED THEM OUT.", 1],
    [T.s4 + 4.4, "NOTHING LEFT", 0], [T.s4 + 5.0, "BUT HOMEWORK.", 1],
    [T.s5 + .05, "MEANWHILE, DEEP IN", 0], [T.s5 + .75, "THE ARCHIVE...", 1]
  ];
  var CPS = 22;
  CAP.forEach(function (c) { e.typeCues(cues, c[1], c[0], CPS, "type"); });
  cues.push([T.s2 + 3.43, "hit", { k: "games" }]);
  cues.push([T.s3, "tape", {}], [T.slam - .32, "fall", {}], [T.slam, "slam", {}], [T.drain, "crumble", {}]);
  for (var d = 0; d < 30; d++) cues.push([T.s4 + .6 + 3.4 * Math.pow(d / 30, .7), "tick", { fast: 1 }]);
  cues.push([T.dive, "whoosh", { dur: 1.1 }]);
  FLICK.forEach(function (x) { cues.push([T.ignite + x, "flick", {}]); });
  cues.push([T.ignite, "ignite", {}]);
  var LINES = [[T.l1, "...HELLO?"], [T.l2, "WHERE DID ALL THE GAMES GO?"], [T.l3, "FINE. I'LL BUILD MY OWN."]];
  LINES.forEach(function (l) { e.typeCues(cues, l[1], l[0], 16, "blip", 1); });
  for (var p = 0; p < 6; p++) cues.push([T.pop0 + p * T.popStep, "pop", { i: p }]);
  cues.push([T.s6 + .1, "rumble", { dur: T.boom - T.s6 }]);
  [T.s6 + .5, T.s6 + 1.0, T.s6 + 1.35, T.s6 + 1.65, T.s6 + 1.85].forEach(function (x, i) { cues.push([x, "crack", { i: i }]); });
  cues.push([T.boom, "boom", {}]);
  for (var L = 0; L < 6; L++) cues.push([T.title + L * .14, "letter", { i: L }]);
  e.typeCues(cues, "RUN BY SARK", T.title + 1.1, 20, "type");
  e.typeCues(cues, "STAY CHARGED.", T.sark + .3, 14, "blip", 1);
  cues.push([T.off, "off", {}]);

  /* ---------------------------------------------------------------- scenes --------------------------------------- */
  function sceneClass(ctx, t) {
    var sc = home(homeP, t, { lines: HOME_LINES });
    var p = E.inOut(seg(t, 2.8, T.s2 - .25)), z = lerp(1.02, 3, p), fx = lerp(540, SCR.cx, p), fy = lerp(960, SCR.cy, p);
    // memory begins: the screen bleeds into the old LCD look in the last 0.5 s
    var screen = homeP.cv;
    if (t > T.s2 - 1.7) { e.simSnake(gameP, 0, { seed: 4 }); lcdify(gameP, lcdP); var mixP = frozen; mixP.x.globalAlpha = 1; mixP.x.drawImage(homeP.cv, 0, 0); mixP.x.globalAlpha = seg(t, T.s2 - 1.7, T.s2 - .5); mixP.x.drawImage(lcdP.cv, 0, 0); mixP.x.globalAlpha = 1; screen = mixP.cv; }
    classroom(ctx, t, { cam: [z, fx, fy], clock: 11 * 3600 + 47 * 60 + 12 + t, screen: screen });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var a = 1 - seg(t, 3.9, 4.4);
    ctx.save(); ctx.globalAlpha = a;
    capBox(ctx, 200, 300, seg(t, .4, .9));
    cap(ctx, "PERIOD 4.", 280, 12, C.TEXT, e.typedN(t, CAP[0][0], CPS));
    cap(ctx, "MATH.", 400, 12, C.DIM, e.typedN(t, CAP[1][0], CPS));
    ctx.restore();
    e.vignette(ctx, .55);
  }

  /* the memory montage: four old-LCD clips, cut on the music */
  function montageScreen(t) {
    var u = t - T.s2, beat = BEAT2, cut = Math.floor(u / (6 * beat)), lt = u - cut * 6 * beat;
    if (cut <= 0) e.simSnake(gameP, lt, { seed: 4, sps: 14 });
    else if (cut === 1) e.simBricks(gameP, lt + .2, { by: 120, vy: -280 });
    else if (cut === 2) e.sim2048(gameP, lt, st48, t48, { score: 1212, best: 1212 });
    else e.simFour(gameP, lt, [[3, "y"], [3, "p"], [4, "y"], [2, "p"], [5, "y"], [6, "y"]], [.0, .38, .76, 1.14, 1.52, 1.9], { t: 2.1, who: "y", cells: [[5, 3], [5, 4], [5, 5], [5, 6]], label: "YOU WIN" });
    lcdify(gameP, lcdP);
    return lcdP;
  }
  function sceneBefore(ctx, t) {
    var P = montageScreen(t), u = t - T.s2, beat = BEAT2;
    classroom(ctx, t, { cam: [3, SCR.cx, SCR.cy], clock: 11 * 3600 + 47 * 60 + 17 + t, screen: P.cv, light: "#C9D4A8" });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // dim around the screen so captions read
    ctx.fillStyle = "rgba(6,7,11,.78)"; ctx.fillRect(0, 0, W, 576); ctx.fillRect(0, 1344, W, H - 1344);
    var typed1 = e.typedN(t, CAP[2][0], CPS), typed2 = e.typedN(t, CAP[3][0], CPS);
    var swap = t > T.s2 + 3.43;
    if (!swap) { cap(ctx, "THEY USED TO HAVE", 300, 10, C.TEXT, typed1); cap(ctx, "A SECRET.", 410, 10, "#C9D4A8", typed2); }
    else {
      e.slam(ctx, "GAMES.", W / 2, 380, 22, "#DDE6C0", t, T.s2 + 3.43, { from: 2.6 });
      cap(ctx, "UNDER EVERY DESK.", 1480, 7, C.DIM, e.typedN(t, T.s2 + 6.0, CPS));
    }
    if (swap) { var fl = 1 - seg(t, T.s2 + 3.43, T.s2 + 3.8); e.flash(ctx, fl * .35, "#DDE6C0"); }
    e.vignette(ctx, .5);
  }
  e.typeCues(cues, "UNDER EVERY DESK.", T.s2 + 6.0, CPS, "type");

  /* the lock falls; the games drain away like sand */
  var inkBlocks = null;
  function sceneLock(ctx, t) {
    var tape = seg(t, T.s3, T.s3 + .55);
    if (t < T.drain) {
      // freeze the last memory frame, slowing like a tape stopping
      var ft = T.s3 - .001 + .3 * (1 - Math.pow(1 - tape, 2)) * .3;
      montageScreen(Math.min(ft, T.s3 - .001));
      frozen.x.globalAlpha = 1; frozen.x.drawImage(lcdP.cv, 0, 0);
      inkBlocks = null;
    }
    var P = e.makeScreen ? lcdP : lcdP;
    var drainP = homeP;
    var dp = seg(t, T.drain, T.drain + 2.0);
    if (t >= T.drain) {
      if (!inkBlocks) { inkBlocks = []; var d = frozen.x.getImageData(0, 0, 320, 240).data; for (var by = 14; by < 228; by += 4) for (var bx = 0; bx < 320; bx += 4) { var i = (by * 320 + bx) * 4; if (d[i] < 120) inkBlocks.push([bx, by, e.hash(bx * 3 + by * 7)]); } }
      var x = lcdP.x; x.fillStyle = "#AEB79A"; x.fillRect(0, 0, 320, 240);
      x.drawImage(frozen.cv, 0, 0, 320, 14, 0, 0, 320, 14); x.drawImage(frozen.cv, 0, 228, 320, 12, 0, 228, 320, 12);
      inkBlocks.forEach(function (b) {
        var start = (1 - b[1] / 240) * .9 + b[2] * .4, a = Math.max(0, dp * 2.2 - start);
        var y = b[1] + 300 * a * a, xx = b[0] + (b[2] - .5) * 30 * a;
        if (y < 240) x.drawImage(frozen.cv, b[0], b[1], 4, 4, xx, y, 4, 4);
      });
      if (t > T.drain + 1.7) { home(homeP, t, { lines: [] }); x.globalAlpha = seg(t, T.drain + 1.7, T.drain + 2.3); x.drawImage(homeP.cv, 0, 0); x.globalAlpha = 1; }
    } else { lcdP.x.drawImage(frozen.cv, 0, 0); if (tape > 0) { lcdP.x.fillStyle = "rgba(20,24,16," + (tape * .35) + ")"; lcdP.x.fillRect(0, 0, 320, 240); } }
    if (t >= T.slam) padlock(lcdP.x, 160, 123, 6);
    // camera: holds on the screen, then pulls back into the (now grey) classroom
    var pb = E.inOut(seg(t, T.s4 - 1.6, T.s4 + .2)), z = lerp(3, 1.08, pb);
    var sh = e.shake(t, T.slam, 46, .6);
    classroom(ctx, t, { cam: [z, lerp(SCR.cx, 540, pb) - sh[0] / z, lerp(SCR.cy, 960, pb) - sh[1] / z], mood: seg(t, T.slam, T.slam + 1.5), clock: 11 * 3600 + 47 * 60 + 25 + t, screen: lcdP.cv, light: "#C9D4A8" });
    ctx.setTransform(1, 0, 0, 1, sh[0], sh[1]);
    var dim = .78 * (1 - pb);
    ctx.fillStyle = "rgba(6,7,11," + dim + ")"; ctx.fillRect(-60, -60, W + 120, 636); ctx.fillRect(-60, 1344, W + 120, H);
    // the padlock: falls in screen space at exactly the size it will have on the LCD, then lives on the LCD itself
    if (t > T.slam - .32 && t < T.slam) {
      var fall = seg(t, T.slam - .32, T.slam);
      padlock(ctx, 540, lerp(-700, 960 + 3 * 3, E.in(fall)), 6 * 3);
    }
    if (t > T.slam && t < T.slam + .9) {      // dust
      for (var k = 0; k < 40; k++) { var a = e.hash(k * 5) * Math.PI, sp = 200 + e.hash(k * 9) * 700, age = t - T.slam;
        var px = 540 + Math.cos(a) * sp * age * (k % 2 ? 1 : -1), py = 1250 - Math.sin(a) * sp * age * .6 + 900 * age * age;
        ctx.fillStyle = e.rgba("#C9CFDB", clamp(1 - age / .9)); ctx.fillRect(Math.round(px / 8) * 8, Math.round(py / 8) * 8, 12, 12); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    e.flash(ctx, (1 - seg(t, T.slam, T.slam + .25)) * (t >= T.slam ? .6 : 0));
    var ca = 1 - seg(t, T.s4 - .9, T.s4 - .4);
    ctx.save(); ctx.globalAlpha = ca; capBox(ctx, 200, 300, pb);
    cap(ctx, "THEN ONE UPDATE", 300, 10, C.TEXT, e.typedN(t, CAP[4][0], CPS));
    cap(ctx, "LOCKED THEM OUT.", 410, 10, C.PINK, e.typedN(t, CAP[5][0], CPS));
    ctx.restore();
    e.vignette(ctx, .55);
  }

  function sceneSilence(ctx, t) {
    var u = t - T.s4, lapse = clamp((u - .6) / 3.4), sp = Math.pow(lapse, 1.5);
    var clockSecs = 11 * 3600 + 47 * 60 + 30 + sp * 86400 * 3 + u;
    var sc = home(homeP, t, { lines: [] });
    var droop = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return E.out(seg(u, .9 + i * .38, 1.7 + i * .38)); });
    // dive: into the blinking cursor
    var dv = seg(t, T.dive, T.s5), z = 1.08, fx = 540, fy = 960;
    if (dv > 0) { var q = E.in(dv); z = 1.08 * Math.pow(260 / 1.08, q); fx = lerp(540, SCR.x + sc[0] + 3, E.out(dv)); fy = lerp(960, SCR.y + sc[1] + 4.5, E.out(dv)); homeP.rect(sc[0], sc[1], 6, 9, "#1D2230"); }
    classroom(ctx, t, { cam: [z, fx, fy], mood: 1, night: lapse > 0 && lapse < 1 ? .5 + .5 * Math.sin(u * 14) : 0, clock: clockSecs, seconds: lapse < .05 || lapse >= 1, droop: droop, screen: homeP.cv, light: "#E3E6EE" });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (dv > 0) e.flash(ctx, seg(t, T.s5 - .25, T.s5), "#05060A");
    var ca = 1 - seg(t, T.dive - .1, T.dive + .3);
    ctx.save(); ctx.globalAlpha = ca;
    if (u > .5 && u < 4.2) {
      var day = Math.max(1, Math.round(Math.pow(clamp((u - .6) / 3.0), 2.2) * 2000));
      var gb = ctx.createLinearGradient(0, 1260, 0, 1560); gb.addColorStop(0, "rgba(5,6,10,0)"); gb.addColorStop(.35, "rgba(5,6,10,.85)"); gb.addColorStop(1, "rgba(5,6,10,.85)");
      ctx.fillStyle = gb; ctx.fillRect(0, 1260, W, 300);
      cap(ctx, "DAY " + day, 1380, 14, C.TEXT);
    }
    if (u >= 4.3) {
      capBox(ctx, 200, 300, 1);
      cap(ctx, "NOTHING LEFT", 280, 11, C.TEXT, e.typedN(t, CAP[6][0], CPS));
      cap(ctx, "BUT HOMEWORK.", 400, 11, C.DIM, e.typedN(t, CAP[7][0], CPS));
    }
    ctx.restore();
    e.vignette(ctx, .6);
  }

  var CX = 540, CY = 880;
  function sceneSpark(ctx, t) {
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    var u = t - T.s5;
    archive(ctx, t, .9 * seg(u, 0, 1.2) * (1 - .6 * seg(t, T.pull, T.pull + 1)));
    e.stars(ctx, t, { alpha: seg(u, .3, 1.5), drift: -t * 12 });
    var ca = 1 - seg(t, T.ignite - .4, T.ignite);
    ctx.save(); ctx.globalAlpha = ca; capBox(ctx, 200, 260, 1);
    cap(ctx, "MEANWHILE, DEEP IN", 300, 8, C.MUTE, e.typedN(t, CAP[8][0], CPS));
    cap(ctx, "THE ARCHIVE...", 390, 8, C.MUTE, e.typedN(t, CAP[9][0], CPS));
    ctx.restore();
    // flicker
    if (t < T.ignite) {
      var on = FLICK.some(function (x) { return t >= T.ignite + x && t < T.ignite + x + .07; }) || (t > T.ignite - .2);
      if (on) { ctx.fillStyle = t > T.ignite - .2 ? C.CORE : C.WHITE; var s0 = t > T.ignite - .2 ? lerp(6, 18, seg(t, T.ignite - .2, T.ignite)) : 6; ctx.fillRect(CX - s0 / 2, CY - s0 / 2, s0, s0); }
      return;
    }
    var a = t - T.ignite;
    // ignition rings (as the splash), then the eye
    [0, .08, .16].forEach(function (d, i) {
      var q = a - d; if (q < 0 || q > 1) return;
      e.ringPx(ctx, CX, CY, q * 90 + 4, 6, [C.WHITE, C.CORE, C.BLUE, C.HALO][Math.min(3, Math.floor(q * 4))]);
    });
    var pull = E.inOut(seg(t, T.pull, T.pull + 1.6));
    var s = lerp(36, 9, pull) * E.outBack(seg(a, .05, .55));
    var look = [0, 0], blink = 0;
    if (a > .9 && a < 1.5) look = [-1, 0]; else if (a > 1.5 && a < 2.1) look = [1, -.3]; else if (a > 2.6 && a < 3.6) look = [0, .7];
    if ((a > 2.15 && a < 2.27) || (a > 4.9 && a < 5.02) || (a > 7.6 && a < 7.72)) blink = 1;
    if (t > T.l3 - .3 && t < T.pull) look = [.5, -.6];
    // orbits + planets
    if (t > T.pull + .2) {
      var rp = function (i) { return E.out(seg(t, T.pull + .25 + i * .2, T.pull + .95 + i * .2)); };
      var ages = [0, 1, 2, 3, 4, 5].map(function (i) { return t - (T.pop0 + i * T.popStep); });
      var planets = ages.filter(function (x) { return x >= 0; }).length;
      e.orrery(ctx, CX, CY, 4.9, (t - T.pull) * 30, { rings: [rp(0), rp(1), rp(2)], planets: planets, ages: ages, ps: 8, coreS: s, big: 2.2, look: look, blink: blink, coreGlow: 1, bright: .2 });
    } else e.sarkEye(ctx, CX, CY, s, { look: look, blink: blink, pulse: Math.floor(a * 2) % 2, glow: 1 });
    // dialog
    var da = 1 - seg(t, T.pull + .9, T.pull + 1.3);
    var cur = null; LINES.forEach(function (l) { if (t >= l[0] - .05) cur = l; });
    if (cur && da > 0) e.dialog(ctx, W / 2, 1270, 960, 7, "SARK", cur[1], e.typedN(t, cur[0], 16), t, { pop: da });
    e.flash(ctx, (1 - seg(a, 0, .3)) * .7, "#CFE0FF");
    e.vignette(ctx, .5);
  }

  function sceneCrack(ctx, t) {
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    var u = t - T.s6, cp = seg(t, T.s6 + .4, T.boom);
    e.stars(ctx, t, { drift: -t * 12 });
    var sh = e.shake(t, T.s6, 8 + 30 * cp, 99);
    var jx = Math.sin(t * 83) * (4 + 26 * cp * cp), jy = Math.cos(t * 71) * (4 + 26 * cp * cp);
    // the orrery keeps turning behind the lock; brightening
    e.orrery(ctx, CX, CY, 4.9, (t - T.pull) * 30, { ps: 8, coreS: 9, big: 2.2, coreGlow: 1, bright: .2 + cp * .8 });
    // lock descends in front, then strains
    var d = E.out(seg(t, T.s6, T.s6 + .55)), ly = lerp(-420, CY + 60, d);
    ctx.save(); ctx.translate(jx, jy);
    var L = padlock(ctx, CX, ly, 22, { hole: e.mixHex(C.CORE, "#FFFFFF", cp) });
    // light leaking through the keyhole
    var g = ctx.createRadialGradient(L.kx, L.ky, 10, L.kx, L.ky, 260 + cp * 500); g.addColorStop(0, e.rgba("#DCE8FF", .5 + .5 * cp)); g.addColorStop(1, "rgba(111,168,255,0)");
    ctx.globalCompositeOperation = "screen"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over";
    // cracks
    ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 8; ctx.lineCap = "square"; ctx.shadowColor = "#9EC2FF"; ctx.shadowBlur = 30;
    CRACKS.forEach(function (pts, i) {
      var p = clamp(cp * 1.6 - i * .07) * (pts.length - 1); if (p <= 0) return;
      ctx.beginPath(); ctx.moveTo(L.kx + pts[0][0], L.ky + pts[0][1]);
      for (var k = 1; k <= Math.floor(p); k++) ctx.lineTo(L.kx + pts[k][0] * 1.4, L.ky + pts[k][1] * 1.4);
      var f = p - Math.floor(p), k0 = Math.floor(p); if (k0 < pts.length - 1) ctx.lineTo(L.kx + lerp(pts[k0][0], pts[k0 + 1][0], f) * 1.4, L.ky + lerp(pts[k0][1], pts[k0 + 1][1], f) * 1.4);
      ctx.stroke();
    });
    ctx.restore();
    e.flash(ctx, Math.pow(seg(t, T.boom - .5, T.boom), 3));
    e.vignette(ctx, .5);
  }

  var TITLE = "ORRERY";
  function sceneTitle(ctx, t) {
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    e.stars(ctx, t, { drift: -t * 12, alpha: .9 });
    var u = t - T.title;
    // a small orrery above the name, as on the splash
    var oa = seg(t, T.boom, T.title + .6);
    ctx.save(); ctx.globalAlpha = oa; e.orrery(ctx, 540, 590, 3.9, (t - T.pull) * 30, { ps: 6, coreS: 6, big: 1.6 }); ctx.restore();
    // ORRERY scans in letter by letter, white -> its game colour
    var sc = 22, w = 0; for (var q = 0; q < 6; q++) w += (textW(TITLE[q]) + 2) * sc; w -= 2 * sc;
    var x = 540 - w / 2, y = 870;
    for (var i = 0; i < 6; i++) {
      var st = T.title + i * .14, rows = (t - st) * 110;
      if (rows < 0) { x += (textW(TITLE[i]) + 2) * sc; continue; }
      var d = t - st - .14, col = d < .06 ? C.WHITE : d < .14 ? C.TEXT : e.LETTER[i];
      ctx.save(); ctx.beginPath(); ctx.rect(x - 4, y - 4, (textW(TITLE[i]) + 1) * sc + 8, Math.min(7, rows) * sc + 4); ctx.clip();
      text(ctx, TITLE[i], x, y, sc, col); ctx.restore();
      x += (textW(TITLE[i]) + 2) * sc;
    }
    text(ctx, "RUN BY ", 540 - textW("RUN BY SARK", 1) * 3, 1090, 6, C.DIM, { track: 1, n: e.typedN(t, T.title + 1.1, 20) });
    if (e.typedN(t, T.title + 1.1, 20) > 7) text(ctx, "SARK", 540 - textW("RUN BY SARK", 1) * 3 + (textW("RUN BY ", 1) + 2) * 6, 1090, 6, C.CORE, { track: 1, n: e.typedN(t, T.title + 1.1, 20) - 7 });
    if (t > T.soon) {
      var blink = Math.floor((t - T.soon) / .5) % 2 === 0;
      e.slam(ctx, "COMING SOON", 540, 1255, 11, blink ? C.WHITE : C.MUTE, t, T.soon, { from: 1.6, track: 1 });
      ctx.save(); ctx.globalAlpha = seg(t, T.soon + .5, T.soon + .9); cap(ctx, "FOR THE TI-84 PLUS CE", 1350, 5, C.MUTE); ctx.restore();
    }
    if (t > T.sark) e.dialog(ctx, 540, 1430, 620, 5, "SARK", "STAY CHARGED.", e.typedN(t, T.sark + .3, 14), t, { pop: seg(t, T.sark, T.sark + .2) });
    e.flash(ctx, 1 - seg(t, T.boom, T.boom + .7));
    e.vignette(ctx, .45);
  }

  /* CRT power-off at the very end */
  function powerOff(ctx, t) {
    var p = seg(t, T.off, T.off + .35);
    if (p <= 0) return;
    var Tc = document.createElement("canvas"); Tc.width = W; Tc.height = H; Tc.getContext("2d").drawImage(ctx.canvas, 0, 0);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    var h = Math.max(6, H * (1 - E.in(clamp(p * 1.6)))), w = p < .62 ? W : Math.max(6, W * (1 - E.in(seg(p, .62, 1))));
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.filter = "brightness(" + (1 + p * 2) + ")"; ctx.drawImage(Tc, (W - w) / 2, (H - h) / 2, w, h); ctx.restore();
    if (p >= 1) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); }
  }

  function render(ctx, t) {
    if (t < T.s2) sceneClass(ctx, t);
    else if (t < T.s3) sceneBefore(ctx, t);
    else if (t < T.s4) sceneLock(ctx, t);
    else if (t < T.s5) sceneSilence(ctx, t);
    else if (t < T.s6) sceneSpark(ctx, t);
    else if (t < T.boom) sceneCrack(ctx, t);
    else sceneTitle(ctx, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    e.bloom(ctx, t >= T.s5 ? .75 : .45);
    powerOff(ctx, t);
  }

  cues.sort(function (a, b) { return a[0] - b[0]; });
  window.FILM = { name: "teaser", fps: 60, duration: T.end, cues: cues, render: render, T: T };
})();
