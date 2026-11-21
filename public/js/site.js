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
