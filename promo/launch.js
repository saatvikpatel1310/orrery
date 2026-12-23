/* FILM 2: PRESS ANY KEY. The launch trailer, cut to a 128 BPM chiptune. A bar is 1.875 s and every cut lands on a beat. */
(function () {
  "use strict";
  var e = window.ENG, W = e.W, H = e.H, C = e.C, G = e.GAMES, clamp = e.clamp, lerp = e.lerp, seg = e.seg, E = e.E, text = e.text, textW = e.textW;
  var B = 60 / 128, BAR = 4 * B;
  var bar = function (n) { return n * BAR; }, GL = 2 * BAR;   // each game gets two bars
  var T = {
    drop: bar(2), words: bar(3), splash: bar(6), games: bar(8), sark: bar(20), hide: bar(24), hideY: bar(25), back: bar(26),
    rapid: bar(27), finale: bar(30), title: bar(31), live: bar(32), end: bar(34) + .9
  };
  var cues = [];
  [["hook", 0], ["drop", T.drop], ["words", T.words], ["splash", T.splash], ["games", T.games], ["sark", T.sark], ["hide", T.hide], ["hideY", T.hideY],
   ["back", T.back], ["rapid", T.rapid], ["finale", T.finale], ["title", T.title], ["live", T.live], ["end", T.end]].forEach(function (s) { cues.push([s[1], "sec", { name: s[0], bpm: 128 }]); });

  var scr = e.makeScreen(), scr2 = e.makeScreen();
  function cap(ctx, s, y, sc, col, n, o) {
    o = o || {}; var k = Math.min(sc, Math.floor((o.max || 960) / Math.max(1, textW(s, 1))));
    text(ctx, s, W / 2, y, k, col, { align: "center", track: 1, n: n === undefined ? s.length : n }); return k;
  }
  function band(ctx, y, h, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = "rgba(5,6,10,.82)"; ctx.fillRect(0, y, W, h); ctx.restore(); }
  function topShade(ctx, h, a) { var g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "rgba(5,6,10," + .95 * a + ")"); g.addColorStop(.7, "rgba(5,6,10," + .75 * a + ")"); g.addColorStop(1, "rgba(5,6,10,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, h); }
  function rainbow(i) { return e.LETTER[i % 6]; }
  function beatPulse(t, t0) { var u = ((t - t0) % B + B) % B; return Math.max(0, 1 - u / (B * .35)); }
  function keycap(ctx, label, x, y, w, h, k, pressed, hot) {
    var dy = pressed ? 3 * k : 0;
    ctx.fillStyle = "#07080C"; ctx.fillRect(x - k, y + 4 * k - k, w + 2 * k, h + 2 * k);
    ctx.fillStyle = hot ? "#A88A0E" : "#1C2130"; ctx.fillRect(x, y + 4 * k, w, h);
    ctx.fillStyle = pressed ? (hot ? "#D9AE12" : "#2A3046") : (hot ? C.YELLOW : "#39415A"); ctx.fillRect(x, y + dy, w, h);
    ctx.fillStyle = pressed ? "rgba(0,0,0,0)" : (hot ? "#FFE58A" : "#4A5470"); ctx.fillRect(x, y + dy, w, k);
    text(ctx, label, x + w / 2, y + dy + h / 2 - 3.5 * k * 1.4, k * 1.4, hot ? C.BG : C.TEXT, { align: "center" });
  }
  /* teacher's shadow sweeping across */
  var tcv = null;
  function teacher(ctx, x, a) {
    if (a <= 0) return;
    if (!tcv) { tcv = document.createElement("canvas"); tcv.width = 540; tcv.height = 960; }
    var c = tcv.getContext("2d"); c.clearRect(0, 0, 540, 960); c.fillStyle = "#000";
    e.disc(c, x / 2, 350, 26, 7, "#000"); c.fillRect(x / 2 - 210, 510, 420, 500); c.beginPath(); c.ellipse(x / 2, 530, 210, 80, 0, Math.PI, 0); c.fill();
    ctx.save(); ctx.globalAlpha = a; ctx.filter = "blur(14px)"; ctx.imageSmoothingEnabled = true; ctx.drawImage(tcv, 0, 0, W, H); ctx.restore();
  }

  /* --------------------------------------------------------------- per-game choreography (1 bar each) ---------- */
  var st48 = e.plan2048([[0, 0, 0, 0], [0, 2, 2, 4], [0, 4, 32, 8], [8, 128, 64, 2]], ["L", "L", "D", "L", "L"], 9);   // starts on the real screenshot; only tiles the real frame shows
  var t48 = [.35, 1.05, 1.75, 2.45, 3.15];
  var fourMoves = [[3, "y"], [3, "p"], [4, "y"], [2, "p"], [5, "y"], [1, "p"], [6, "y"]], fourT = [.15, .6, 1.05, 1.5, 1.95, 2.4, 2.85];
  var fourWin = { t: 3.1, who: "y", cells: [[5, 3], [5, 4], [5, 5], [5, 6]], label: "YOU WIN" };
  var xoMoves = [[1, 0, "x"], [1, 1, "o"], [2, 0, "x"], [0, 0, "o"], [2, 1, "x"], [2, 2, "o"]], xoT = [.15, .55, .95, 1.35, 1.75, 2.15];
  var xoWin = { t: 2.3, cells: [[0, 0], [1, 1], [2, 2]] };
  var SIMS = [
    function (P, u) { e.simEcho(P, u * .8 + .3, { banner: true, bannerT: 1.1, ghosts: 2 }); },
    function (P, u) { e.simSnake(P, u, { sps: 13, seed: 21, apple: [17, 12], score: 12 }); },
    function (P, u) { e.sim2048(P, u, st48, t48, { score: 1212, best: 1212 }); },
    function (P, u) { e.simBricks(P, u, { BY: 44, holes: ["0,4", "1,4", "2,4", "3,4", "4,4", "5,4", "5,7", "4,8"], bx: 143, by: 150, vx: 38, vy: -300, score: 240 }); },
    function (P, u) { e.simFour(P, u, fourMoves, fourT, fourWin); },
    function (P, u) { e.simXO(P, u, xoMoves, xoT, xoWin); }
  ];
  // game sound cues, measured from the simulations themselves
  (function () {
    var P = e.makeScreen();
    var echoT = e.echoShardTimes(GL * .8 + .3).map(function (x) { return (x - .3) / .8; }).filter(function (x) { return x > 0 && x < GL; });
    echoT.forEach(function (x) { cues.push([T.games + x, "shard", {}]); });
    e.snakeEatTimes(GL, { sps: 13, seed: 21, apple: [17, 12] }).forEach(function (x) { cues.push([T.games + GL + x, "eat", {}]); });
    t48.forEach(function (x, i) { cues.push([T.games + 2 * GL + x, "merge", { n: ["G5", "A5", "C6", "E6", "G6"][i] }]); });
    var hits = e.simBricks(P, GL, { BY: 44, holes: ["0,4", "1,4", "2,4", "3,4", "4,4", "5,4", "5,7", "4,8"], bx: 143, by: 150, vx: 38, vy: -300 });
    hits.forEach(function (h, i) { cues.push([T.games + 3 * GL + h[0], "brick", { n: ["E6", "G6", "A6", "C7", "D7"][i % 5] }]); });
    var fh = [0, 0, 0, 0, 0, 0, 0]; fourMoves.forEach(function (m, i) { var row = 5 - fh[m[0]]++, land = Math.sqrt((59 + 27 * row - 31) / 1200); cues.push([T.games + 4 * GL + fourT[i] + land, "drop", {}]); });
    xoT.forEach(function (x, i) { cues.push([T.games + 5 * GL + x, "mark", { n: i % 2 ? "E6" : "A5" }]); });
  })();
  for (var g = 0; g < 6; g++) { cues.push([T.games + g * GL - .14, "swoosh", { dur: .3 }]); e.typeCues(cues, G[g].tag, T.games + g * GL + .3, 26, "type"); }

  /* --------------------------------------------------------------- cues: words, keys, Sark, facts ------------- */
  e.typeCues(cues, "THIS IS A GRAPH.", .25, 22, "type");
  cues.push([T.drop - B + .02, "key", { g: 1 }], [T.drop, "glitch", { dur: .3 }]);
  var WORDS = [[T.words, "YOUR", 0], [T.words + 2 * B, "CALCULATOR", 1], [T.words + 4 * B, "HAS A", 0], [T.words + 6 * B, "SECRET", 1], [T.words + 8 * B, "ARCADE.", 2]];
  var SPL0 = 26, SPLR = 40, splT = function (f) { return T.splash + (f - SPL0) / SPLR; };
  for (var p = 0; p < 6; p++) cues.push([splT(66 + p * 5), "pop", { i: p }]);
  for (var L = 0; L < 6; L++) cues.push([splT(96 + L * 4), "letter", { i: L, soft: 1 }]);
  e.typeCues(cues, "RUN BY SARK", splT(129), 21, "type");
  var SARK = [[T.sark + 2 * B, "HI. I'M SARK. I RUN THIS PLACE.", null], [T.sark + 6.5 * B, "I'VE SEEN BETTER FROM A TI-83.", "result-snake"],
              [T.sark + 11 * B, "BOLD STRATEGY. ZERO RESULTS.", "xo-end"]];
  SARK.forEach(function (s) { e.typeCues(cues, s[1], s[0], 28, "blip", 1); });
  e.typeCues(cues, "TEACHER INCOMING.", T.hide + .1, 30, "type");
  for (var st = 0; st < 9; st++) cues.push([T.hide + .05 + st * B * .9, "step", { i: st, g: .4 + .6 * Math.sin(Math.PI * st / 8) }]);
  cues.push([T.hideY, "key", { g: 1.2 }], [T.back - .03, "key", { g: 1 }]);
  var FACTS = [["6 GAMES", "hub"], ["30 KB", "splash"], ["SCORES SURVIVE RESETS", "stats"], ["DAILY SNAKE", "daily"], ["NO WIFI. NO ADS.", "2048"], ["FREE.", null]];
  FACTS.forEach(function (f, i) { cues.push([T.rapid + i * 2 * B, "hitfx", { i: i }]); });
  for (var Lt = 0; Lt < 6; Lt++) cues.push([T.title + Lt * B / 2, "letter", { i: Lt }]);
  cues.push([T.live, "boom", {}]);
  e.typeCues(cues, "WELL? PRESS ANY KEY.", T.live + 2.35, 22, "blip", 1);

  /* --------------------------------------------------------------- scenes -------------------------------------- */
  function sceneHook(ctx, t) {
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    var tp = T.drop - B, press = t > tp, z = 1 + (press ? .04 * (1 - E.out(seg(t, tp + .1, tp + .3))) * E.out(seg(t, tp, tp + .1)) : 0);
    var sh = press ? e.shake(t, tp + .02, 14, .3) : [0, 0];
    e.blit(ctx, e.shotCanvas("hide").cv, 540 + Math.round(sh[0]), 860 + Math.round(sh[1]), 3 * z);
    topShade(ctx, 560, 1);
    cap(ctx, "THIS IS A GRAPH.", 300, 11, C.TEXT, e.typedN(t, .25, 22));
    // the Y= key rises in, waits, and gets pressed
    var kin = E.outBack(seg(t, 1.6, 2.0)), ky = lerp(1900, 1380, kin);
    ctx.save(); ctx.globalAlpha = seg(t, 1.6, 1.75);
    keycap(ctx, "Y=", 540 - 150, ky, 300, 150, 10, press && t < tp + .25, true);
    ctx.restore();
    if (press) e.flash(ctx, (1 - seg(t, tp + .02, tp + .2)) * .25);
    // a breath of silence before the drop
    if (t > T.drop - .16) { ctx.fillStyle = "rgba(0,0,0," + seg(t, T.drop - .16, T.drop - .04) * .6 + ")"; ctx.fillRect(0, 0, W, H); }
    e.vignette(ctx, .5);
  }

  var hideImg = null;
  function sceneDrop(ctx, t) {
    var u = t - T.drop;
    ctx.fillStyle = C.BG; ctx.fillRect(0, 0, W, H);
    e.stars(ctx, t, { drift: -t * 40 });
    var z = 3 * (1.1 - .1 * E.out(seg(u, 0, .6)));
    e.blit(ctx, e.shotCanvas("hub-sark").cv, 540, 860, z);
    // the graph shatters outward in 16px tiles
    if (u < .9) {
      var im = e.images.hide, sc = 3, x0 = 540 - 160 * sc, y0 = 860 - 120 * sc;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      for (var by = 0; by < 15; by++) for (var bx = 0; bx < 20; bx++) {
        var cx = bx - 9.5, cy = by - 7, d = Math.hypot(cx, cy) + .5, h = e.hash(bx * 31 + by * 17), q = Math.max(0, u - d * .012);
        var vx = cx / d * (900 + h * 900), vy = cy / d * (900 + h * 900) - 300, px = x0 + bx * 16 * sc + vx * q, py = y0 + by * 16 * sc + vy * q + 1600 * q * q;
        var r = (h - .5) * 8 * q, s = 1 - q * .6;
        if (s <= 0) continue;
        ctx.save(); ctx.translate(px + 8 * sc, py + 8 * sc); ctx.rotate(r); ctx.scale(s, s); ctx.globalAlpha = clamp(1 - q * 1.2);
        ctx.drawImage(im, bx * 16, by * 16, 16, 16, -8 * sc, -8 * sc, 16 * sc, 16 * sc); ctx.restore();
      }
      ctx.restore();
    }
    topShade(ctx, 560, 1);
    e.slam(ctx, "THIS ISN'T.", 540, 330, 16, C.YELLOW, t, T.drop, { from: 2.4, track: 1 });
    e.glitch(ctx, (1 - seg(u, 0, .25)) * .6, Math.floor(t * 60));
    e.flash(ctx, (1 - seg(u, 0, .3)) * .85);
    e.vignette(ctx, .45);
  }

  var ORDER = ["echo", "snake", "2048", "bricks", "four", "xo"];
  function sceneWords(ctx, t) {
    var u = t - T.words;
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    var wsp = seg(t, T.words + 9 * B, T.splash);
    e.warp(ctx, t, .25 + 1.6 * E.in(wsp), 540, 900, { n: 160 + Math.floor(200 * wsp) });
    // a different real screen behind every eighth note
    var k = Math.floor(u / (2 * B)), name = ORDER[k % 6];
    if (wsp < .6) { ctx.save(); ctx.globalAlpha = .17 * (1 - wsp / .6); e.blit(ctx, e.shotCanvas(name).cv, 540, 900, 3); ctx.fillStyle = e.rgba(G[k % 6].col, .25); ctx.globalCompositeOperation = "multiply"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    var page = u < 4 * B ? 0 : u < 8 * B ? 1 : 2;
    var sh = e.shake(t, T.words + page * 4 * B, page === 2 ? 30 : 12, .3);
    ctx.save(); ctx.translate(sh[0], sh[1]);
    if (page === 0) { e.slam(ctx, "YOUR", 540, 780, 20, C.TEXT, t, WORDS[0][0]); e.slam(ctx, "CALCULATOR", 540, 960, 15, C.TEXT, t, WORDS[1][0], { from: 1.25 }); }
    else if (page === 1) { e.slam(ctx, "HAS A", 540, 780, 20, C.TEXT, t, WORDS[2][0]); slamRainbow(ctx, "SECRET", 540, 980, 22, t, WORDS[3][0]); }
    else {
      var gone = seg(t, T.splash - .35, T.splash);
      ctx.globalAlpha = 1 - gone;
      slamRainbow(ctx, "ARCADE.", 540, 900, 22, t, WORDS[4][0], 2.8);
    }
    ctx.restore();
    if (page === 2) e.flash(ctx, (1 - seg(t, WORDS[4][0], WORDS[4][0] + .3)) * .7);
    e.flash(ctx, Math.pow(seg(t, T.splash - .2, T.splash), 2) * .9);
    e.vignette(ctx, .5);
  }
  function slamRainbow(ctx, s, x, y, sc, t, t0, from) {
    if (t < t0) return;
    var a = clamp((t - t0) / .14), k = lerp(from || 2.2, 1, E.outExpo(a));
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha *= clamp(a * 3);
    text(ctx, s, 0, -3.5 * sc, sc, function (i) { return rainbow(i); }, { align: "center", track: 1 });
    ctx.restore();
  }

  function sceneSplash(ctx, t) {
    var u = t - T.splash, f = SPL0 + u * SPLR;
    ctx.fillStyle = C.BG; ctx.fillRect(0, 0, W, H);
    e.splash(scr, f);
    var zp = E.inOut(seg(u, 0, 1.6)), z = lerp(7, 5.0, zp);
    // the core (160, 76 on the 320x240 screen) starts at the centre of the frame
    var cy = lerp(900 + (120 - 76) * 7, 980, zp);
    e.blit(ctx, scr.cv, 540, cy, z);
    e.flash(ctx, (1 - seg(u, 0, .3)) * .8);
    e.vignette(ctx, .4);
  }

  function gameCard(ctx, t, gi) {
    var gm = G[gi], u = t - (T.games + gi * GL);
    ctx.fillStyle = "#06070B"; ctx.fillRect(0, 0, W, H);
    // moving diagonal bands in the game's colour
    ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = gm.dark;
    for (var i = -6; i < 16; i++) { var off = ((t * 160) % 240); ctx.beginPath(); var x = i * 240 + off; ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 90 - 700, H); ctx.lineTo(x - 700, H); ctx.fill(); }
    ctx.restore();
    var gr = ctx.createRadialGradient(540, 1000, 100, 540, 1000, 1100); gr.addColorStop(0, "rgba(6,7,11,0)"); gr.addColorStop(1, "rgba(6,7,11,.92)"); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // rising pixels
    for (var k = 0; k < 40; k++) { var px = e.hash(k * 7 + gi) * W, sp = 120 + e.hash(k * 3) * 300, py = H - ((t * sp + e.hash(k * 11) * H) % (H + 100)); ctx.fillStyle = e.rgba(gm.col, .25 + .5 * e.hash(k)); var s = 6 + Math.floor(e.hash(k * 5) * 3) * 6; ctx.fillRect(Math.round(px / 6) * 6, Math.round(py / 6) * 6, s, s); }
    // the live game
    SIMS[gi](scr, Math.max(0, u));
    var z = 3;
    var w = 320 * z, h = 240 * z;
    e.bezel(ctx, 540 - w / 2, 1010 - h / 2, w, h, 2.4, gm.col);
    e.blit(ctx, scr.cv, 540, 1010, z);
    // name + tagline
    topShade(ctx, 600, .7);
    var nameSc = gm.name.length > 4 ? 22 : 26;
    var nw = textW(gm.name, 1) * nameSc, gap = 48, dw = 7 * 12, gx = 540 - (dw + gap + nw) / 2;
    e.diamond(ctx, gx + dw / 2, 330, 3, 12, gm.col);
    e.slam(ctx, gm.name, gx + dw + gap + nw / 2, 330, nameSc, gm.col, t, T.games + gi * GL, { from: 1.9, track: 1 });
    cap(ctx, gm.tag, 470, 6, C.TEXT, e.typedN(t, T.games + gi * GL + .3, 26));
    if (gi === 0 && u > .3) { var cw = textW("AN ORRERY ORIGINAL", 1) * 4 + 40; ctx.fillStyle = gm.col; ctx.fillRect(540 - cw / 2, 1460, cw, 56); text(ctx, "AN ORRERY ORIGINAL", 540, 1474, 4, C.BG, { align: "center", track: 1 }); }
    text(ctx, (gi + 1) + "/6", 540, 1545, 4, C.MUTE, { align: "center", track: 1 });
    e.vignette(ctx, .35);
  }
  function sceneGames(ctx, t) {
    var gi = Math.min(5, Math.floor((t - T.games) / GL));
    gameCard(ctx, t, gi);
    // diamond wipes at every change of game
    var next = T.games + (gi + 1) * GL;
    if (gi < 5 && t > next - .16) e.diamondWipe(ctx, seg(t, next - .16, next), G[gi + 1].col, { from: gi % 2 ? "top" : "bottom" });
    var since = t - (T.games + gi * GL);
    if (since < .16) e.diamondWipe(ctx, 1 - seg(since, 0, .16), G[gi].col, { from: gi % 2 ? "bottom" : "top" });
    if (gi === 0 && since < .2) e.flash(ctx, 1 - since / .2);
  }

  function sceneSark(ctx, t) {
    var u = t - T.sark;
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    e.stars(ctx, t, { drift: -t * 20 });
    var cur = null, ci = -1; SARK.forEach(function (s, i) { if (t >= s[0] - .05) { cur = s; ci = i; } });
    // receipts: the real result screens, flying in beside him
    if (cur && cur[2]) {
      var a = E.outBack(seg(t, cur[0], cur[0] + .3)), side = ci % 2 ? 1 : -1, x = Math.round(lerp(540 + side * 1100, 540 + side * 30, a)), rs = 2;
      e.bezel(ctx, x - 160 * rs, 470 - 120 * rs, 320 * rs, 240 * rs, 1.6, C.CORE);
      e.blit(ctx, e.shotCanvas(cur[2]).cv, x, 470, rs);
    }
    var look = ci <= 0 ? [Math.sin(t * 2) * .6, .2] : [ci % 2 ? 1 : -1, -.6];
    var blink = SARK.some(function (s) { return t > s[0] - .12 && t < s[0] - .02; }) ? 1 : 0;
    var grow = E.outBack(seg(u, 0, .35));
    e.orrery(ctx, 540, 1020, 5.2 * lerp(.6, 1, grow), u * 30 + 200, { ps: 8, coreS: 30 * grow, big: 2.2, look: look, blink: blink, coreGlow: 1, bright: .3 });
    topShade(ctx, 420, 1 - seg(t, T.sark + 2 * B, T.sark + 3 * B));
    ctx.save(); ctx.globalAlpha = 1 - seg(t, T.sark + 2 * B, T.sark + 2.5 * B);
    e.slam(ctx, "MEET YOUR HOST", 540, 300, 10, C.CORE, t, T.sark, { from: 1.6, track: 1 });
    ctx.restore();
    if (cur) e.dialog(ctx, 540, 1300, 980, 8, "SARK", cur[1], e.typedN(t, cur[0], 28), t, { pop: seg(t, SARK[0][0], SARK[0][0] + .1) });
    e.flash(ctx, (1 - seg(u, 0, .25)) * .5, C.CORE);
    e.vignette(ctx, .45);
  }

  function sceneHide(ctx, t) {
    var u = t - T.hide, hidden = t >= T.hideY && t < T.back;
    var tau = t < T.hideY ? u + 1.2 : t < T.back ? T.hideY - T.hide + 1.2 : T.hideY - T.hide + 1.2 + (t - T.back);
    ctx.fillStyle = "#06070B"; ctx.fillRect(0, 0, W, H);
    // the calculator, close up: screen and the top row of keys
    ctx.fillStyle = "#1E2333"; ctx.beginPath(); ctx.roundRect(20, 470, 1040, 1300, 50); ctx.fill();
    ctx.fillStyle = "#07080C"; ctx.fillRect(48, 528, 984, 738);
    if (hidden) e.blit(ctx, e.shotCanvas("hide").cv, 540, 897, 3.0);
    else { e.simSnake(scr, tau, { sps: 13, seed: 21, apple: [17, 12], score: 31 }); e.blit(ctx, scr.cv, 540, 897, 3.0); }
    var keys = ["Y=", "WIN", "ZOOM", "TRACE", "GRAPH"], kw = 180, gap = 18, x0 = 540 - (5 * kw + 4 * gap) / 2;
    keys.forEach(function (k, i) {
      var pressed = (i === 0 && t > T.hideY - .02 && t < T.hideY + .2) || (i === 3 && t > T.back - .05 && t < T.back + .17);
      keycap(ctx, k, x0 + i * (kw + gap), 1330, kw, 90, k.length > 3 ? 3.4 : k.length > 2 ? 4.4 : 6, pressed, i === 0 && t > T.hide + B && t < T.hideY + .3 && Math.floor(t * 8) % 2 === 0);
    });
    // the teacher's shadow: approaches, looms, walks on
    var sx = lerp(1700, -700, E.inOut(seg(t, T.hide + .3, T.back - .25)));
    teacher(ctx, sx, .8 * Math.sin(Math.PI * seg(t, T.hide + .2, T.back - .1)));
    topShade(ctx, 470, 1);
    if (t < T.hideY) {
      cap(ctx, "TEACHER INCOMING.", 290, 10, C.YELLOW, e.typedN(t, T.hide + .1, 30));
      text(ctx, "PRESS Y=", 540, 1460, 6, C.TEXT, { align: "center", track: 1, n: t > T.hide + 2 * B && Math.floor(t * 4) % 2 === 0 ? 99 : 0 });
    } else if (hidden) {
      e.slam(ctx, "ONE KEY.", 540, 300, 15, C.TEXT, t, T.hideY, { from: 1.8, track: 1 });
      ctx.save(); ctx.globalAlpha = seg(t, T.hideY + 1.2, T.hideY + 1.4); cap(ctx, "NOTHING TO SEE HERE.", 1460, 6, C.DIM); ctx.restore();
    } else {
      e.slam(ctx, "INSTANT GRAPH.", 540, 250, Math.floor(960 / textW("INSTANT GRAPH.", 1)), C.TEXT, t, T.back, { from: 1.6, track: 1 });
      cap(ctx, "ANY KEY, AND YOU'RE BACK.", 360, 6, C.YELLOW, e.typedN(t, T.back + .3, 30));
    }
    if (t >= T.hideY && t < T.hideY + .1) e.flash(ctx, .5);
    e.vignette(ctx, .45);
  }
  e.typeCues(cues, "ANY KEY, AND YOU'RE BACK.", T.back + .3, 30, "type");

  function sceneRapid(ctx, t) {
    var k = Math.min(5, Math.floor((t - T.rapid) / (2 * B))), u = t - T.rapid - k * 2 * B, f = FACTS[k], kt = T.rapid + k * 2 * B;
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    if (f[1]) {
      var z = 4 * (1.04 - .04 * E.outExpo(clamp(u / .3)));
      e.blit(ctx, e.shotCanvas(f[1]).cv, 540, 960, z);
      ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = e.mixHex(G[k % 6].col, "#FFFFFF", .35); ctx.fillRect(0, 0, W, H); ctx.restore();
      ctx.fillStyle = "rgba(5,6,10,.45)"; ctx.fillRect(0, 0, W, H);
      band(ctx, 760, 400, .94);
      e.slam(ctx, f[0], 540, 960, Math.min(22, Math.floor(960 / textW(f[0], 1))), G[k % 6].col, t, kt, { from: 1.4, track: 1 });
    } else {
      e.warp(ctx, t, 1.6, 540, 960, { n: 300, cols: e.LETTER });
      var sh = e.shake(t, kt, 36, .45);
      ctx.save(); ctx.translate(sh[0], sh[1]); slamRainbow(ctx, "FREE.", 540, 960, 34, t, kt, 3); ctx.restore();
      e.flash(ctx, (1 - seg(u, 0, .3)) * .8);
      if (t > T.finale - .12) { ctx.fillStyle = "rgba(0,0,0," + seg(t, T.finale - .12, T.finale - .02) + ")"; ctx.fillRect(0, 0, W, H); }
    }
    e.flash(ctx, (1 - seg(u, 0, .08)) * .35);
    e.vignette(ctx, .4);
  }

  var CONF = (function () { var R = e.rng(77), out = []; for (var i = 0; i < 140; i++) out.push([R() * Math.PI * 2, 500 + R() * 1400, R(), Math.floor(R() * 6), 8 + Math.floor(R() * 3) * 6]); return out; })();
  function sceneFinale(ctx, t) {
    var u = t - T.finale;
    ctx.fillStyle = "#05060A"; ctx.fillRect(0, 0, W, H);
    e.stars(ctx, t, { drift: -t * 30 });
    // the orrery: big, then lifted above the name
    var up = E.inOut(seg(t, T.title - .2, T.title + .6));
    var oy = lerp(960, 520, up), ok = lerp(5.6, 3.7, up) * (1 + .02 * beatPulse(t, T.finale));
    // pixels streaming into Sark
    if (u < BAR) for (var i = 0; i < 90; i++) { var a = e.hash(i * 3) * 6.28, r = ((1 - ((t * .9 + e.hash(i)) % 1)) * 1100), s = 6 + 6 * Math.floor(e.hash(i * 5) * 2);
      ctx.fillStyle = e.rgba(e.LETTER[i % 6], .8 * (1 - up)); ctx.fillRect(540 + Math.cos(a) * r, oy + Math.sin(a) * r * 1.2, s, s); }
    e.orrery(ctx, 540, oy, ok, u * 34 + 300, { ps: 8, coreS: lerp(14, 7, up), big: 2.2, coreGlow: 1, bright: .5 });
    // ORRERY, one letter per eighth note
    var sc = 22, w = 0; for (var q = 0; q < 6; q++) w += (textW("ORRERY"[q]) + 2) * sc; w -= 2 * sc;
    var x = 540 - w / 2, y = 800;
    for (var L = 0; L < 6; L++) {
      var tl = T.title + L * B / 2;
      if (t >= tl) {
        var q = clamp((t - tl) / .12), k = lerp(1.8, 1, E.outExpo(q)), cw = textW("ORRERY"[L]) * sc;
        ctx.save(); ctx.translate(x + cw / 2, y + 3.5 * sc); ctx.scale(k, k); ctx.globalAlpha = clamp(q * 3);
        text(ctx, "ORRERY"[L], -cw / 2, -3.5 * sc, sc, q < .5 ? C.WHITE : e.LETTER[L]); ctx.restore();
      }
      x += (textW("ORRERY"[L]) + 2) * sc;
    }
    // IS LIVE.
    if (t >= T.live) {
      var lu = t - T.live, sh = e.shake(t, T.live, 40, .6);
      for (var r2 = 0; r2 < 3; r2++) { var q2 = lu - r2 * .09; if (q2 > 0 && q2 < 1.1) e.ringPx(ctx, 540, 1080, q2 * 160 + 10, 8, [C.WHITE, C.CORE, C.BLUE, C.HALO][Math.min(3, Math.floor(q2 * 4))]); }
      CONF.forEach(function (c) { var d = c[1] * (1 - Math.exp(-lu * 2.5)) * .6, px = 540 + Math.cos(c[0]) * d, py = 1080 + Math.sin(c[0]) * d * .8 + 260 * lu * lu; if (lu < 3) { ctx.fillStyle = e.rgba(e.LETTER[c[3]], clamp(1.4 - lu / 2.2)); ctx.fillRect(Math.round(px / 6) * 6, Math.round(py / 6) * 6, c[4], c[4]); } });
      ctx.save(); ctx.translate(sh[0], sh[1]); e.slam(ctx, "IS LIVE.", 540, 1080, 21, C.WHITE, t, T.live, { from: 3, track: 1, dur: .12 }); ctx.restore();
      ctx.save(); ctx.globalAlpha = seg(t, T.live + .7, T.live + 1); cap(ctx, "FREE FOR THE TI-84 PLUS CE", 1205, 5, C.DIM); ctx.restore();
      if (t > T.live + 1.2) {
        var pop = E.outBack(seg(t, T.live + 1.2, T.live + 1.45)), bw = 560 * pop, bh = 110 * pop, pulse = 1 + .03 * Math.sin((t - T.live) * 7);
        ctx.save(); ctx.translate(540, 1320); ctx.scale(pulse, pulse);
        ctx.fillStyle = "#7A630A"; ctx.fillRect(-bw / 2, -bh / 2 + 10, bw, bh); ctx.fillStyle = C.YELLOW; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
        if (pop > .9) text(ctx, "LINK IN BIO", 0, -21, 6, C.BG, { align: "center", track: 1 });
        ctx.restore();
      }
      if (t > T.live + 2.2) e.dialog(ctx, 540, 1420, 720, 5, "SARK", "WELL? PRESS ANY KEY.", e.typedN(t, T.live + 2.35, 22), t, { pop: seg(t, T.live + 2.2, T.live + 2.35) });
      e.flash(ctx, 1 - seg(lu, 0, .45));
    }
    e.flash(ctx, (1 - seg(u, 0, .3)) * .6, C.CORE);
    e.vignette(ctx, .42);
  }

  function render(ctx, t) {
    if (t < T.drop) sceneHook(ctx, t);
    else if (t < T.words) sceneDrop(ctx, t);
    else if (t < T.splash) sceneWords(ctx, t);
    else if (t < T.games) sceneSplash(ctx, t);
    else if (t < T.sark) sceneGames(ctx, t);
    else if (t < T.hide) sceneSark(ctx, t);
    else if (t < T.rapid) sceneHide(ctx, t);
    else if (t < T.finale) sceneRapid(ctx, t);
    else sceneFinale(ctx, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // wipe from the splash into the first game, and from the games into Sark
    if (t > T.games - .16 && t < T.games) e.diamondWipe(ctx, seg(t, T.games - .16, T.games), G[0].col);
    if (t > T.sark - .16 && t < T.sark) e.diamondWipe(ctx, seg(t, T.sark - .16, T.sark), C.CORE);
    if (t > T.hide - .16 && t < T.hide) e.diamondWipe(ctx, seg(t, T.hide - .16, T.hide), "#06070B", { from: "top" });
    e.bloom(ctx, t < T.drop ? .3 : (t >= T.games && t < T.sark) || (t >= T.hide && t < T.finale) ? .42 : .65);
    if (t > T.end - .5) e.flash(ctx, seg(t, T.end - .5, T.end), "#000");
  }

  cues.sort(function (a, b) { return a[0] - b[0]; });
  window.FILM = { name: "launch", fps: 60, duration: T.end, cues: cues, render: render, T: T };
})();
