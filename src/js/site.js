/* ORRERY site: hero splash, install-path picker, copy buttons. Everything works without JS (all paths show). */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var canvas = document.getElementById("splash");
  if (canvas && window.OrrerySplash) {
    var h = window.OrrerySplash.mount(canvas), btn = document.getElementById("replay");
    if (btn) btn.addEventListener("click", h.replay);
  }

  var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="path"]'));
  if (radios.length) {
    var panels = {};
    Array.prototype.forEach.call(document.querySelectorAll(".path[data-path]"), function (p) { panels[p.getAttribute("data-path")] = p; });
    var hint = document.getElementById("pickhint");
    var show = function (key, scroll) {
      Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== key; });
      radios.forEach(function (r) { r.checked = r.value === key; });
      if (hint) hint.hidden = !!key;
      if (key) {
        try { history.replaceState(null, "", "#path-" + key); } catch (e) { /* file:// or sandbox */ }
        if (scroll) panels[key].scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      }
    };
    radios.forEach(function (r) { r.addEventListener("change", function () { show(r.value, true); }); });
    var m = /^#path-([abc])$/.exec(location.hash);
    show(m ? m[1] : "", false);
    window.addEventListener("hashchange", function () { var n = /^#path-([abc])$/.exec(location.hash); if (n) show(n[1], false); });
  }

  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var store = {
    get: function (k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } },
    set: function (k, v) { try { if (v.length) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) { /* private mode: progress just is not kept */ } }
  };

  /* Sark's lines: without JS they are a plain list; with JS they become his dialog box, one line at a time, typed out */
  var lines = document.getElementById("sark-lines");
  if (lines) {
    var said = Array.prototype.map.call(lines.querySelectorAll(".quote span"), function (s) { return s.textContent; });
    if (said.length) {
      lines.classList.add("talkbox");
      lines.innerHTML = '<p class="quote mb0"><b>SARK</b><span class="typed" aria-hidden="true"></span><span class="caret" aria-hidden="true"></span><span class="sr-only"></span></p>' +
        '<div class="row"><button class="btn btn--sm btn--ghost" type="button">Poke Sark</button><span class="count" aria-hidden="true"></span></div>';
      var typed = lines.querySelector(".typed"), sr = lines.querySelector(".sr-only"), count = lines.querySelector(".count"), poke = lines.querySelector("button");
      var at = 0, timer = 0, io = null;
      var say = function (i) {
        clearInterval(timer);
        var text = said[i], n = 0;
        sr.textContent = text; count.textContent = (i + 1) + " / " + said.length;
        if (reduceMotion) { typed.textContent = text; return; }
        typed.textContent = "";
        timer = setInterval(function () { n++; typed.textContent = text.slice(0, n); if (n >= text.length) clearInterval(timer); }, 38);
      };
      poke.addEventListener("click", function () {
        if (io) { io.disconnect(); io = null; }   // a poke wins over the "typed on arrival" intro
        sr.setAttribute("aria-live", "polite"); at = (at + 1) % said.length; say(at);
      });
      if ("IntersectionObserver" in window && !reduceMotion) {
        typed.textContent = said[0]; count.textContent = "1 / " + said.length; sr.textContent = said[0];   // never blank, even if it is never scrolled to
        io = new IntersectionObserver(function (e) { if (io && e[0].isIntersecting) { io.disconnect(); io = null; say(0); } }, { threshold: 0.6 });
        io.observe(lines);
      } else say(0);
    }
  }

  /* feature tour: on wide screens, WAI-ARIA tabs (arrow keys / Home / End, one panel at a time).
     On phones, and without JS, the five features simply stack, which reads better than a wall of tab buttons. */
  var tour = document.getElementById("tour");
  if (tour) {
    var list = tour.querySelector(".spot-tabs"), tabs = Array.prototype.slice.call(tour.querySelectorAll(".spot-tab")), current = 0;
    var panelOf = function (tab) { return document.getElementById(tab.getAttribute("data-for")); };
    var pick = function (i, focus) {
      current = i;
      tabs.forEach(function (tab, j) {
        var on = i === j;
        tab.setAttribute("aria-selected", on ? "true" : "false"); tab.tabIndex = on ? 0 : -1;
        panelOf(tab).hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { pick(i, false); });
      tab.addEventListener("keydown", function (e) {
        var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault(); pick((n + tabs.length) % tabs.length, true);
      });
    });
    var wide = window.matchMedia("(min-width: 720px)");
    var mode = function () {
      tour.classList.toggle("tabbed", wide.matches);
      if (wide.matches) list.setAttribute("role", "tablist"); else list.removeAttribute("role");
      tabs.forEach(function (tab) {
        var panel = panelOf(tab);
        if (wide.matches) {
          tab.id = "tab-" + panel.id; tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", panel.id);
          panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", tab.id); panel.tabIndex = 0;
        } else {
          ["role", "aria-labelledby", "tabindex"].forEach(function (a) { panel.removeAttribute(a); });
          ["role", "aria-controls", "aria-selected"].forEach(function (a) { tab.removeAttribute(a); });
          panel.hidden = false;
        }
      });
      if (wide.matches) pick(current, false);
    };
    mode();
    if (wide.addEventListener) wide.addEventListener("change", mode); else if (wide.addListener) wide.addListener(mode);
  }

  /* install steps: tick them off as you go. A finished step folds to its title; progress is kept in this browser only */
  Array.prototype.forEach.call(document.querySelectorAll(".path[data-path]"), function (p) {
    var key = "orrery-done-" + p.getAttribute("data-path"), steps = p.querySelectorAll(".orbit > li.st"), prog = p.querySelector("[data-prog]");
    if (!steps.length) return;
    var done = store.get(key), paints = [];
    var paintProg = function () {
      if (!prog) return;
      var n = done.length, pct = Math.round(100 * n / steps.length);
      prog.hidden = n === 0;
      prog.innerHTML = '<span>' + (n === steps.length ? "All " + n + " steps done" : n + " of " + steps.length + " done") + '</span><i style="--p:' + pct + '%" aria-hidden="true"></i><button class="link-btn" type="button">Start over</button>';
      prog.querySelector("button").addEventListener("click", function () {
        done = []; store.set(key, done); paints.forEach(function (f) { f(); }); paintProg();
        p.querySelector(".orbit").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        var first = p.querySelector(".done-row button"); if (first) first.focus({ preventScroll: true });
      });
    };
    Array.prototype.forEach.call(steps, function (li, i) {
      var title = li.querySelector("h3").textContent.trim();
      var row = document.createElement("div"), b = document.createElement("button");
      row.className = "done-row"; b.type = "button"; b.className = "btn btn--sm btn--ghost";
      row.appendChild(b); li.appendChild(row);
      var paint = function () {
        var on = done.indexOf(i) >= 0;
        li.classList.toggle("is-done", on);
        b.textContent = on ? "Show this step again" : "Mark step " + (i + 1) + " done";
        b.setAttribute("aria-label", (on ? "Show again: step " : "Mark done: step ") + (i + 1) + ", " + title);
      };
      paints.push(paint);
      b.addEventListener("click", function () {
        var k = done.indexOf(i);
        if (k >= 0) done.splice(k, 1); else done.push(i);
        store.set(key, done); paint(); paintProg();
      });
      paint();
    });
    paintProg();
  });

  var live = document.getElementById("copied");
  Array.prototype.forEach.call(document.querySelectorAll("button[data-copy]"), function (b) {
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy"), done = function (ok) {
        var old = b.getAttribute("data-label") || b.textContent;
        b.setAttribute("data-label", old); b.textContent = ok ? "Copied" : "Press Ctrl+C";
        if (live) live.textContent = ok ? "Checksum copied to clipboard" : "Could not copy automatically";
        setTimeout(function () { b.textContent = old; }, 1600);
      };
      var legacy = function () {
        var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        document.body.removeChild(ta); done(ok);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
      else legacy();
    });
  });
})();
