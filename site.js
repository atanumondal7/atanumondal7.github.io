/* =====================================================================
   Shared behaviour for every page.

   SITE SWITCH
   Change SITE_STATUS below to "offline" and commit to turn every page into a
   503 error page. Set it back to "online" to restore the site.
   To preview the error page without changing anything, add ?offline to any
   address, for example https://atanumondal.me/?offline
   ===================================================================== */

(function () {
  "use strict";

  var SITE_STATUS = "online"; // "online" or "offline"

  var root = document.documentElement;
  root.classList.add("js");

  var offline = SITE_STATUS === "offline" || /[?&]offline(&|=|$)/.test(location.search);
  if (offline) {
    root.setAttribute("data-site", "offline");
    document.title = "Site offline | Atanu Mondal";
  }

  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    if (offline && !document.querySelector(".fault")) injectFault();
    initViewer();
    initSkills();
    initReveals();
    initLightbox();
    initCounters();
    initWave();
    initSpot();
  });

  /* ---------- error screen ---------- */

  function injectFault() {
    var el = document.createElement("div");
    el.className = "fault";
    el.setAttribute("role", "status");
    el.innerHTML =
      '<div class="wrap"><div class="panel fault-panel">' +
      '<div class="panel-bar"><span>atanu.wdb</span><span>t = unknown</span></div>' +
      '<div class="fault-body">' +
      '<div class="frow"><span class="fsig">clk</span><span class="fwave" aria-hidden="true"></span></div>' +
      '<div class="frow"><span class="fsig">status</span>' +
      '<div class="hexbus is-x fbus"><div class="in"><h1>503 Site offline</h1></div></div></div>' +
      '<p class="fmsg">This portfolio is temporarily unavailable. Please check back soon.</p>' +
      '<p class="flinks"><a href="mailto:2007atanu.mondal@gmail.com">Email me</a>' +
      '<a href="https://github.com/atanumondal7">GitHub</a></p>' +
      "</div></div></div>";
    document.body.appendChild(el);
  }

  /* ---------- landing page: the waveform viewer ---------- */

  function initViewer() {
    var v = document.querySelector("[data-viewer]");
    if (!v) return;

    var body = v.querySelector(".vbody");
    var track = v.querySelector(".cursor-track");
    var cursor = v.querySelector(".cursor");
    var readout = v.querySelector("[data-readout]");
    var replay = v.querySelector("[data-replay]");
    var traces = [].slice.call(v.querySelectorAll(".vtrace"));
    var vals = {
      clk: v.querySelector('[data-val="clk"]'),
      rst: v.querySelector('[data-val="rst"]'),
      name: v.querySelector('[data-val="name"]'),
      focus: v.querySelector('[data-val="focus"]')
    };

    var RESET_AT = 280; // ns: reset releases and the signals resolve from X

    function valuesAt(t) {
      var live = t >= RESET_AT;
      return {
        clk: Math.floor(t / 25) % 2 ? "1" : "0",
        rst: live ? "1" : "0",
        name: live ? "Atanu Mondal" : "X",
        focus: !live ? "X" : t < 520 ? "VLSI design" : t < 760 ? "SystemVerilog" : "UVM"
      };
    }

    var current = 1;

    function paint(f) {
      current = f;
      cursor.style.left = f * 100 + "%";
      var t = Math.min(999, Math.round(f * 1000));
      if (readout) readout.textContent = "t = " + t + " ns";
      var s = valuesAt(t);
      for (var k in vals) if (vals[k]) vals[k].textContent = s[k];
    }

    function reveal(p) {
      var hidden = (100 - p * 100).toFixed(2) + "%";
      traces.forEach(function (w) { w.style.clipPath = "inset(0 " + hidden + " 0 0)"; });
    }

    var raf = 0;
    var running = false;

    function done() {
      running = false;
      cancelAnimationFrame(raf);
      traces.forEach(function (w) { w.style.clipPath = "none"; });
      paint(1);
    }

    function run() {
      cancelAnimationFrame(raf);
      running = true;
      reveal(0);
      paint(0);
      var DELAY = 350, DURATION = 2800, start = null;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.max(0, Math.min(1, (ts - start - DELAY) / DURATION));
        reveal(p);
        paint(p);
        if (p < 1) raf = requestAnimationFrame(step);
        else done();
      }
      raf = requestAnimationFrame(step);
    }

    function scrubTo(clientX) {
      var r = track.getBoundingClientRect();
      var f = (clientX - r.left) / r.width;
      paint(Math.max(0, Math.min(1, f)));
    }

    body.addEventListener("pointermove", function (e) {
      if (running) done();
      scrubTo(e.clientX);
    });

    body.addEventListener("keydown", function (e) {
      var step = e.shiftKey ? 0.1 : 0.02;
      var f = current;
      if (e.key === "ArrowRight") f += step;
      else if (e.key === "ArrowLeft") f -= step;
      else if (e.key === "Home") f = 0;
      else if (e.key === "End") f = 1;
      else return;
      e.preventDefault();
      if (running) done();
      paint(Math.max(0, Math.min(1, f)));
    });

    if (replay) {
      if (reduceMotion) replay.hidden = true;
      replay.addEventListener("click", run);
    }

    if (reduceMotion) done();
    else run();
  }

  /* ---------- landing page: skills as a testbench ---------- */

  function initSkills() {
    var box = document.querySelector("[data-skills]");
    if (!box) return;

    var items = [].slice.call(box.querySelectorAll(".skill-item"));
    var nodes = [].slice.call(box.querySelectorAll(".node"));

    function select(id) {
      var activeNode = null;
      items.forEach(function (it) {
        var on = it.getAttribute("data-skill") === id;
        it.classList.toggle("is-active", on);
        it.querySelector(".skill-btn").setAttribute("aria-expanded", on ? "true" : "false");
        if (on) activeNode = it.getAttribute("data-node");
      });
      nodes.forEach(function (n) {
        n.classList.toggle("is-active", n.getAttribute("data-node") === activeNode);
      });
    }

    function nodeFor(el) {
      while (el && el !== box) {
        if (el.classList && el.classList.contains("node")) return el;
        el = el.parentNode;
      }
      return null;
    }

    function chooseNode(n) {
      var id = n.getAttribute("data-node");
      for (var i = 0; i < items.length; i++) {
        if (items[i].getAttribute("data-node") === id) { select(items[i].getAttribute("data-skill")); return; }
      }
    }

    items.forEach(function (it) {
      var btn = it.querySelector(".skill-btn");
      var id = it.getAttribute("data-skill");
      btn.addEventListener("click", function () {
        select(it.classList.contains("is-active") ? null : id);
      });
      var nid = it.getAttribute("data-node");
      function hover(on) {
        nodes.forEach(function (n) {
          if (n.getAttribute("data-node") === nid) n.classList.toggle("is-hover", on);
        });
      }
      it.addEventListener("mouseenter", function () { hover(true); });
      it.addEventListener("mouseleave", function () { hover(false); });
    });

    box.addEventListener("click", function (e) {
      var n = nodeFor(e.target);
      if (n) chooseNode(n);
    });

    box.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var n = nodeFor(e.target);
      if (!n || e.target !== n) return;
      e.preventDefault();
      chooseNode(n);
    });

    var first = box.querySelector(".skill-item.is-active");
    select(first ? first.getAttribute("data-skill") : null);
  }

  /* ---------- pointer light on the landing hero ---------- */

  function initSpot() {
    var hero = document.querySelector("[data-spot]");
    if (!hero || reduceMotion || !window.matchMedia("(hover: hover)").matches) return;
    var raf = 0, x = 0, y = 0;
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      x = e.clientX - r.left; y = e.clientY - r.top + 40;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        hero.style.setProperty("--mx", x + "px");
        hero.style.setProperty("--my", y + "px");
      });
    });
  }

  /* ---------- waveform viewer (uart.html) ----------
     Draws a real VCD capture on a canvas. Data is the JSON in #wave-data. */

  function initWave() {
    var root = document.getElementById("wave");
    var dataEl = document.getElementById("wave-data");
    if (!root || !dataEl) return;
    var D;
    try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }

    var cv = root.querySelector("canvas");
    var ctx = cv.getContext("2d");
    var names = root.querySelector(".wv-names");
    var timeEl = root.querySelector("[data-wave-t]");
    var ROW = 46, AXIS = 30;
    var rows = D.sig.map(function (s) { return { n: s.n, k: s.k, c: s.c }; });
    rows.splice(3, 0, { n: "frame", k: "frame", c: D.frames });
    var H = AXIS + rows.length * ROW;
    var view = { a: 0, b: D.end };
    var cursor = D.mark;
    var W = 0, dpr = 1, col = {};

    names.style.paddingTop = AXIS + "px";
    rows.forEach(function (r) {
      var li = document.createElement("li");
      li.style.height = ROW + "px";
      li.innerHTML = '<span class="n"></span><span class="v"></span>';
      li.firstChild.textContent = r.n;
      names.appendChild(li);
      r.vEl = li.lastChild;
    });

    function colors() {
      var cs = getComputedStyle(document.documentElement);
      ["--line", "--line-2", "--text", "--muted", "--signal", "--amber", "--x", "--pass", "--surface-2", "--bg"].forEach(function (k) {
        col[k] = cs.getPropertyValue(k).trim() || "#888";
      });
    }

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.parentNode.clientWidth;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      cv.style.width = W + "px";
      cv.style.height = H + "px";
      draw();
    }

    function X(t) { return (t - view.a) / (view.b - view.a) * W; }
    function T(x) { return view.a + x / W * (view.b - view.a); }

    function valueAt(r, t) {
      var v = null, i;
      if (r.k === "frame") {
        for (i = 0; i < r.c.length; i++) if (t >= r.c[i][0] && t <= r.c[i][1]) return r.c[i][3] ? "0x" + r.c[i][2] + "  stop=0" : "0x" + r.c[i][2];
        return "idle";
      }
      for (i = 0; i < r.c.length; i++) { if (r.c[i][0] <= t) v = r.c[i][1]; else break; }
      if (v === null) return "x";
      return r.k === "bus" ? (v === "x" ? "x" : "0x" + v) : v;
    }

    function pulses(r) {
      var out = [];
      for (var i = 0; i < r.c.length; i++) if (r.c[i][1] === "1" && (i === 0 || r.c[i - 1][1] !== "1")) out.push(r.c[i][0]);
      return out;
    }

    function hatch(x, y, w, h, color) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      ctx.strokeStyle = color; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
      for (var k = -h; k < w; k += 7) { ctx.beginPath(); ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); ctx.stroke(); }
      ctx.restore();
    }

    function hexSeg(x0, x1, y, h, fill, stroke, label, labelColor, err) {
      var cut = Math.min(6, (x1 - x0) / 2);
      ctx.beginPath();
      ctx.moveTo(x0 + cut, y); ctx.lineTo(x1 - cut, y); ctx.lineTo(x1, y + h / 2);
      ctx.lineTo(x1 - cut, y + h); ctx.lineTo(x0 + cut, y + h); ctx.lineTo(x0, y + h / 2); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
      if (err) hatch(x0, y, x1 - x0, h, col["--x"]);
      if (label && x1 - x0 > ctx.measureText(label).width + 14) {
        ctx.fillStyle = labelColor; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(label, (x0 + x1) / 2, y + h / 2 + 1);
      }
    }

    function draw() {
      if (!W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = "500 11px 'Geist Mono', ui-monospace, monospace";
      var span = view.b - view.a, i, r, y;

      // time axis and grid
      var raw = span / Math.max(3, Math.floor(W / 120)), mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), step = mag;
      [1, 2, 5, 10].some(function (m) { step = m * mag; return step >= raw; });
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      for (var t = Math.ceil(view.a / step) * step; t <= view.b; t += step) {
        var x = Math.round(X(t)) + 0.5;
        ctx.strokeStyle = col["--line"]; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, AXIS - 6); ctx.lineTo(x, H); ctx.stroke();
        ctx.fillStyle = col["--muted"];
        var us = t / 1000;
        ctx.fillText((us >= 1000 ? (us / 1000) + " ms" : (Math.round(us * 100) / 100) + " µs"), x + 5, 12);
      }

      for (i = 0; i < rows.length; i++) {
        r = rows[i]; y = AXIS + i * ROW;
        ctx.strokeStyle = col["--line"]; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, y + ROW - 0.5); ctx.lineTo(W, y + ROW - 0.5); ctx.stroke();
        var top = y + 10, bot = y + ROW - 10, mid = y + ROW / 2;

        if (r.k === "bit") {
          var color = r.n === "rx_error" ? col["--x"] : (r.n === "rx_ready" ? col["--pass"] : col["--signal"]);
          ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.lineJoin = "miter";
          ctx.beginPath();
          var prevY = null;
          for (var k = 0; k < r.c.length; k++) {
            var t0 = r.c[k][0], t1 = r.c[k + 1] ? r.c[k + 1][0] : D.end;
            if (t1 < view.a || t0 > view.b) continue;
            var lv = r.c[k][1], yy = lv === "1" ? top : bot;
            var xa = Math.max(X(t0), -2), xb = Math.min(X(t1), W + 2);
            // a pulse narrower than 3px is widened so it stays visible
            if (lv === "1" && xb - xa < 3) { var cx0 = (xa + xb) / 2; xa = cx0 - 1.5; xb = cx0 + 1.5; }
            if (prevY === null) ctx.moveTo(xa, yy); else { ctx.lineTo(xa, prevY); ctx.lineTo(xa, yy); }
            ctx.lineTo(xb, yy);
            prevY = yy;
          }
          ctx.stroke();
          if (r.n === "rx_error") {
            pulses(r).forEach(function (pt) {
              if (pt < view.a || pt > view.b) return;
              var px2 = X(pt);
              ctx.fillStyle = col["--x"]; ctx.textAlign = px2 > W - 80 ? "right" : "left";
              ctx.fillText("rx_error", px2 + (px2 > W - 80 ? -8 : 8), top + 3);
            });
          }
        } else if (r.k === "bus") {
          for (var j = 0; j < r.c.length; j++) {
            var a = r.c[j][0], b = r.c[j + 1] ? r.c[j + 1][0] : D.end;
            if (b < view.a || a > view.b) continue;
            var x0 = Math.max(X(a), -2), x1 = Math.min(X(b), W + 2);
            var isx = r.c[j][1] === "x";
            hexSeg(x0, x1, top, bot - top, col["--surface-2"], isx ? col["--x"] : col["--signal"], isx ? "x" : r.c[j][1], col["--text"], isx);
          }
        } else if (r.k === "frame") {
          r.c.forEach(function (f) {
            if (f[1] < view.a || f[0] > view.b) return;
            var bad = f[3];
            var x0 = X(f[0]), x1 = X(f[1]);
            hexSeg(x0, x1, top, bot - top, bad ? "rgba(255,122,122,0.12)" : col["--surface-2"], bad ? col["--x"] : col["--amber"], "0x" + f[2], col["--text"], bad);
          });
        }
      }

      // cursor
      if (cursor !== null && cursor >= view.a && cursor <= view.b) {
        var cx = Math.round(X(cursor)) + 0.5;
        ctx.strokeStyle = col["--amber"]; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, AXIS - 6); ctx.lineTo(cx, H); ctx.stroke();
        ctx.fillStyle = col["--amber"];
        ctx.beginPath(); ctx.moveTo(cx - 5, AXIS - 8); ctx.lineTo(cx + 5, AXIS - 8); ctx.lineTo(cx, AXIS - 1); ctx.closePath(); ctx.fill();
      }
      readout();
    }

    function readout() {
      if (cursor === null) return;
      timeEl.textContent = "t = " + (Math.round(cursor / 10) / 100) + " µs";
      rows.forEach(function (r) {
        var v = valueAt(r, cursor);
        r.vEl.textContent = v;
        r.vEl.className = "v" + (r.n === "rx_error" && v === "1" ? " is-x" : "");
      });
    }

    function clamp(a, b) {
      var minSpan = 1500, span = Math.max(minSpan, Math.min(b - a, D.end));
      var mid = (a + b) / 2;
      a = mid - span / 2; b = mid + span / 2;
      if (a < 0) { b -= a; a = 0; }
      if (b > D.end) { a -= b - D.end; b = D.end; }
      return { a: Math.max(0, a), b: b };
    }

    var raf = 0;
    function go(a, b, instant) {
      var to = clamp(a, b);
      cancelAnimationFrame(raf);
      if (instant || reduceMotion) { view = to; draw(); return; }
      var from = { a: view.a, b: view.b }, t0 = null, dur = 750;
      // interpolate in log-space for the span so zooming feels even
      function step(now) {
        if (t0 === null) t0 = now;
        var p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        var s0 = from.b - from.a, s1 = to.b - to.a;
        var span = s0 * Math.pow(s1 / s0, e);
        var m0 = (from.a + from.b) / 2, m1 = (to.a + to.b) / 2, mid = m0 + (m1 - m0) * e;
        view = { a: mid - span / 2, b: mid + span / 2 };
        draw();
        if (p < 1) raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
    }

    function zoom(f, at) {
      var c = at === undefined ? (view.a + view.b) / 2 : at;
      var k = f > 0 ? 0.5 : 2;
      go(c - (c - view.a) * k, c + (view.b - c) * k, true);
    }

    root.querySelectorAll("[data-wave-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("data-wave-go") === "fit") go(0, D.end); else { cursor = D.mark; go(D.focus[0], D.focus[1]); }
      });
    });
    root.querySelectorAll("[data-wave-zoom]").forEach(function (b) {
      b.addEventListener("click", function () { zoom(parseInt(b.getAttribute("data-wave-zoom"), 10)); });
    });

    var drag = null;
    cv.addEventListener("pointerdown", function (e) {
      cv.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, a: view.a, b: view.b, moved: false };
      cancelAnimationFrame(raf);
    });
    cv.addEventListener("pointermove", function (e) {
      var rect = cv.getBoundingClientRect(), x = e.clientX - rect.left;
      if (drag) {
        var dt = (drag.x - e.clientX) / W * (drag.b - drag.a);
        if (Math.abs(drag.x - e.clientX) > 3) drag.moved = true;
        view = clamp(drag.a + dt, drag.b + dt);
      }
      cursor = T(x);
      draw();
    });
    function up(e) {
      if (drag && !drag.moved) { var rect = cv.getBoundingClientRect(); cursor = T(e.clientX - rect.left); draw(); }
      drag = null;
    }
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", function () { drag = null; });
    cv.addEventListener("wheel", function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      var rect = cv.getBoundingClientRect();
      zoom(e.deltaY < 0 ? 1 : -1, T(e.clientX - rect.left));
    }, { passive: false });
    cv.addEventListener("keydown", function (e) {
      var span = view.b - view.a;
      if (e.key === "ArrowLeft") { go(view.a - span * 0.2, view.b - span * 0.2, true); e.preventDefault(); }
      else if (e.key === "ArrowRight") { go(view.a + span * 0.2, view.b + span * 0.2, true); e.preventDefault(); }
      else if (e.key === "+" || e.key === "=") zoom(1);
      else if (e.key === "-") zoom(-1);
    });

    colors();
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(cv.parentNode);
    else window.addEventListener("resize", size);

    // first view: the whole run, then a slow zoom onto the injected error
    view = { a: 0, b: D.end };
    draw();
    function start() { go(D.focus[0], D.focus[1], reduceMotion); }
    if (reduceMotion || !("IntersectionObserver" in window)) { start(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); setTimeout(start, 500); }
    }, { threshold: 0.5 });
    io.observe(root);
  }

  /* ---------- count-up numbers ----------
     Elements with data-count run from 0 to that number the first time they
     scroll into view. Without script, or with reduced motion, the final
     number is already in the markup. */

  function initCounters() {
    var els = [].slice.call(document.querySelectorAll("[data-count]"));
    if (!els.length || reduceMotion || !("IntersectionObserver" in window)) return;

    function run(el) {
      var to = parseInt(el.getAttribute("data-count"), 10);
      var start = null, dur = 1400;
      el.textContent = "0";
      function step(t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / dur, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        run(en.target);
      });
    }, { threshold: 0.6 });

    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- credential image viewer ----------
     Every [data-view] button opens a dialog showing the image for that
     badge or certificate. The image is looked up as <data-image>.png, .jpg,
     .jpeg or .webp, so upload it under assets/badges/ or assets/certificates/
     with the file name shown in data-image. */

  function initLightbox() {
    var allTriggers = [].slice.call(document.querySelectorAll("[data-view]"));
    // a second trigger for the same image (data-dup) opens it without being counted twice
    var triggers = allTriggers.filter(function (t) { return !t.hasAttribute("data-dup"); });
    if (!triggers.length || !window.HTMLDialogElement) return;

    var EXT = ["png", "jpg", "jpeg", "webp"];
    var dlg = document.createElement("dialog");
    dlg.className = "lb";
    dlg.setAttribute("aria-labelledby", "lb-title");
    dlg.innerHTML =
      '<div class="panel-bar lb-bar"><span id="lb-title"></span>' +
      '<span class="bar-right"><span class="lb-count" aria-hidden="true"></span>' +
      '<button type="button" class="replay lb-close">Close</button></span></div>' +
      '<div class="lb-stage"></div>' +
      '<div class="lb-foot"><span class="lb-nav">' +
      '<button type="button" class="btn sm" data-prev>Previous</button>' +
      '<button type="button" class="btn sm" data-next>Next</button></span>' +
      '<a class="btn sm primary lb-verify" target="_blank" rel="noopener" hidden></a></div>';
    document.body.appendChild(dlg);

    var title = dlg.querySelector("#lb-title");
    var count = dlg.querySelector(".lb-count");
    var stage = dlg.querySelector(".lb-stage");
    var verify = dlg.querySelector(".lb-verify");
    var prev = dlg.querySelector("[data-prev]");
    var next = dlg.querySelector("[data-next]");
    var index = 0, token = 0, opener = null;

    if (triggers.length < 2) { prev.hidden = true; next.hidden = true; }

    function missing(t, base) {
      var kind = t.getAttribute("data-kind") || "badge";
      var box = document.createElement("div");
      box.className = "lb-missing";
      box.innerHTML =
        '<div class="hexseal" aria-hidden="true"><span>X</span></div>' +
        "<p></p><p class=\"hint\"></p>";
      box.querySelectorAll("p")[0].textContent =
        "The image of this " + kind + " hasn't been added yet." +
        (t.getAttribute("data-verify") ? " You can still verify it with the button below." : "");
      box.querySelectorAll("p")[1].textContent = "Expected file: " + base + ".png";
      stage.innerHTML = "";
      stage.appendChild(box);
    }

    function show(i) {
      var n = triggers.length;
      index = (i + n) % n;
      var t = triggers[index];
      var base = t.getAttribute("data-image");
      var kind = t.getAttribute("data-kind") || "badge";
      title.textContent = t.getAttribute("data-title");
      count.textContent = index + 1 + " of " + n;

      var vurl = t.getAttribute("data-verify");
      if (vurl) {
        verify.href = vurl;
        verify.textContent = t.getAttribute("data-verify-label") || "Verify";
        verify.hidden = false;
      } else {
        verify.hidden = true;
      }

      stage.innerHTML = '<span class="lb-loading">Loading</span>';
      var mine = ++token, tried = 0, img = new Image();
      function tryNext() {
        if (mine !== token) return;
        if (tried >= EXT.length) { missing(t, base); return; }
        img.src = base + "." + EXT[tried++];
      }
      img.onload = function () {
        if (mine !== token) return;
        img.alt = t.getAttribute("data-title") + " " + kind;
        // Siemens badges are transparent with black text: put every image on a light mat.
        img.style.cssText = "box-sizing:border-box;padding:20px;border-radius:12px;background:#eef2f8";
        stage.innerHTML = "";
        stage.appendChild(img);
      };
      img.onerror = tryNext;
      tryNext();
    }

    allTriggers.forEach(function (t) {
      t.addEventListener("click", function () {
        opener = t;
        var at = triggers.indexOf(t);
        if (at < 0) {
          triggers.forEach(function (o, k) { if (o.getAttribute("data-image") === t.getAttribute("data-image")) at = k; });
        }
        show(Math.max(at, 0));
        dlg.showModal();
      });
    });

    prev.addEventListener("click", function () { show(index - 1); });
    next.addEventListener("click", function () { show(index + 1); });
    dlg.querySelector(".lb-close").addEventListener("click", function () { dlg.close(); });

    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

    dlg.addEventListener("keydown", function (e) {
      if (triggers.length < 2) return;
      if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    });

    dlg.addEventListener("close", function () {
      token++;
      if (opener) opener.focus();
    });
  }

  /* ---------- reveal on scroll (results log, meters, journey stages) ---------- */

  function initReveals() {
    var els = [].slice.call(document.querySelectorAll("[data-reveal], .stage"));
    if (!els.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.35 });

    els.forEach(function (el) { io.observe(el); });
  }
})();
