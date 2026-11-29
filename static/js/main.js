/* Spectral Extrapolation — project page behaviour: link placeholders, nav state, autoplay on view,
   the results explorer (scene tabs + before/after divider), BibTeX copy. No dependencies. */
(function () {
  "use strict";

  /* ---------- link buttons with an empty href = "coming soon" ---------- */
  document.querySelectorAll(".btn").forEach(function (a) {
    if (!a.getAttribute("href")) {
      a.classList.add("soon");
      a.setAttribute("aria-disabled", "true");
      a.setAttribute("tabindex", "-1");
      a.removeAttribute("href");
    } else if (/^https?:/.test(a.getAttribute("href"))) {
      a.target = "_blank";
      a.rel = "noopener";
    }
  });

  /* ---------- nav: brand after the hero, active section ---------- */
  var nav = document.querySelector(".nav");
  var hero = document.querySelector(".hero");
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > hero.offsetHeight - 40);
    var y = window.scrollY + 90, cur = null;
    links.forEach(function (a) {
      var s = document.querySelector(a.getAttribute("href"));
      if (s && s.offsetTop <= y) cur = a;
    });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) cur = links[links.length - 1];
    links.forEach(function (a) { a.classList.toggle("active", a === cur); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- muted loops play only once all of the clip is on screen (onview.js), and pause when it leaves ---------- */
  document.querySelectorAll("video.autoplay").forEach(function (v) {
    onFullView(v, function (on) {
      if (on && !v.dataset.held) { var p = v.play(); if (p) p.catch(function () {}); } else if (!on) v.pause();   // (held: skipped to its end)
    }, function () { if (v.preload === "none") v.preload = "auto"; });
  });

  /* ---------- story clips: click (or the corner button) to see one large; Esc, a click or the x closes it ---------- */
  var EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
  function openClip(v) {
    var box = document.createElement("div"), big = document.createElement("video"), x = document.createElement("button");
    box.className = "lightbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", v.getAttribute("aria-label") || "Enlarged clip");
    big.muted = true; big.loop = true; big.playsInline = true; big.autoplay = true;
    big.src = v.currentSrc || v.querySelector("source").src; big.poster = v.poster;
    big.width = v.width; big.height = v.height;
    big.addEventListener("loadedmetadata", function () { try { big.currentTime = v.currentTime; } catch (e) {} }, { once: true });
    x.type = "button"; x.className = "lightbox-close"; x.setAttribute("aria-label", "Close"); x.innerHTML = "&times;";
    box.appendChild(big); box.appendChild(x); document.body.appendChild(box);
    var prev = document.activeElement, done = false;
    function close() {
      if (done) return;
      done = true;
      document.removeEventListener("keydown", key); document.removeEventListener("fullscreenchange", fsc);
      if (document.fullscreenElement === box && document.exitFullscreen) document.exitFullscreen().catch(function () {});
      box.remove(); if (prev && prev.focus) prev.focus();
    }
    function key(e) { if (e.key === "Escape") close(); }
    function fsc() { if (!document.fullscreenElement) close(); }      // leaving full screen (back gesture) closes it too
    box.addEventListener("click", close);
    document.addEventListener("keydown", key);
    x.focus();
    // phones: full screen, turned to landscape where the browser allows it (Android); elsewhere a CSS hint says to turn
    if (window.matchMedia && window.matchMedia("(hover: none) and (max-width: 760px)").matches && box.requestFullscreen) {
      box.requestFullscreen().then(function () {
        document.addEventListener("fullscreenchange", fsc);
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {});
      }).catch(function () {});
    }
  }
  document.querySelectorAll(".chapter-media").forEach(function (fig) {
    var v = fig.querySelector("video");
    if (!v) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "enlarge"; b.innerHTML = EXPAND; b.setAttribute("aria-label", "Enlarge the clip");
    b.title = "Enlarge";
    fig.appendChild(b);
    fig.addEventListener("click", function (e) {
      if (e.target.closest(".clip-bar")) return;              // the buttons' row under the clip
      openClip(fig.querySelector("video.front") || v);        // (box 2: the clip on view)
    });
    // under the clip: replay and skip to the finished frame (box 2's own, in the teaser sequence below); touch: the hint
    var row = document.createElement("div");
    row.className = "clip-bar";
    row.innerHTML = '<span class="clip-hint">Tap to enlarge</span>';
    if (!fig.classList.contains("seq-stage")) row.appendChild(ctlButtons(function () {
      delete v.dataset.held;
      try { v.currentTime = 0; } catch (e) {}
      var p = v.play(); if (p) p.catch(function () {});
    }, function () { v.dataset.held = "1"; holdEnd(v); }));
    fig.appendChild(row);
  });

  /* ---------- teaser sequence: the teaser figure's four clips play in turn in one stage; any step can be picked.
     Two stacked videos: the next step loads in the hidden one, and the two cross-fade (no blank frame between clips) ---------- */
  (function () {
    var card = document.getElementById("teaser-seq");
    if (!card) return;
    var vids = [].slice.call(card.querySelectorAll(".seq-video")), steps = [].slice.call(card.querySelectorAll(".seq-step"));
    var text = card.querySelector(".seq-text");
    var cur = 0, front = 0, inView = false, token = 0, held = false;   // held: skipped to the end of the last step
    function src(i) { return "static/story/" + steps[i].dataset.clip + ".mp4"; }
    function bar(i, f) { steps[i].querySelector(".seq-bar i").style.transform = "scaleX(" + f.toFixed(3) + ")"; }
    function play(v) { if (inView && !held) { var q = v.play(); if (q) q.catch(function () {}); } }
    function load(v, i) {                                     // put step i's clip in v (once)
      if (v.dataset.i === String(i)) return;
      v.dataset.i = String(i); v.preload = "auto"; v.src = src(i);
    }
    function show(i, hold) {                                  // hold: show step i's finished frame, paused
      var t = ++token, b = steps[i], next = vids[1 - front], old = vids[front];
      cur = i;
      steps.forEach(function (s, k) { s.classList.toggle("active", k === i); s.setAttribute("aria-selected", k === i ? "true" : "false"); bar(k, 0); });
      text.innerHTML = b.querySelector(".seq-desc").innerHTML;   // (with its no-break spans)
      if (window.typeset) window.typeset(text);                // line breaks (typeset.js)
      load(next, i);
      next.setAttribute("aria-label", b.dataset.label);
      function swap() {
        next.classList.add("front"); old.classList.remove("front");
        next.removeAttribute("aria-hidden"); old.setAttribute("aria-hidden", "true");
        front = 1 - front;
        setTimeout(function () { if (t === token) { old.pause(); load(old, (i + 1) % steps.length); } }, 500);  // preload the next step
      }
      function go() {
        if (t !== token) return;                              // a later pick won
        if (hold) { holdEnd(next, function () { if (t === token) { swap(); bar(i, 1); } }); return; }
        try { next.currentTime = 0; } catch (e) {}
        play(next);
        swap();
      }
      if (next.readyState >= 2) go(); else next.addEventListener("loadeddata", go, { once: true });
    }
    vids.forEach(function (v) {
      v.loop = false;
      v.addEventListener("ended", function () { if (v === vids[front]) show((cur + 1) % steps.length); });   // round and round
      v.addEventListener("timeupdate", function () { if (v === vids[front] && v.duration) bar(cur, v.currentTime / v.duration); });
    });
    steps.forEach(function (b, k) {
      b.addEventListener("click", function () {
        held = false;
        if (k !== cur) show(k);
        else { var v = vids[front]; try { v.currentTime = 0; } catch (e) {} play(v); }
      });
    });
    var row = card.querySelector(".clip-bar");                // replay from 2a; skip to the end of 2d
    if (row) row.appendChild(ctlButtons(function () {
      held = false;
      if (cur === 0) { var v = vids[front]; try { v.currentTime = 0; } catch (e) {} play(v); } else show(0);
    }, function () {
      var last = steps.length - 1;
      held = true; vids[front].pause();
      if (cur === last) { holdEnd(vids[front]); bar(last, 1); } else show(last, true);
    }));
    onFullView(card.querySelector(".seq-stage"), function (on) {      // plays only once the whole stage is on screen
      inView = on;
      if (on) play(vids[front]); else vids[front].pause();
    }, function () { vids[front].preload = "auto"; load(vids[1 - front], (cur + 1) % steps.length); });
  })();

  /* ---------- contents on the left (built from the page; CSS shows it on wide landscape screens only) ---------- */
  (function () {
    var SECTIONS = [["top", "Title"], ["overview", "Overview"], ["idea", "Idea", true], ["method", "Method", true],
                    ["results", "Results"], ["citation", "Citation"], ["ack", "Acknowledgements"]];
    var toc = document.createElement("nav"), ul = document.createElement("ul"), items = [];
    toc.className = "toc"; toc.setAttribute("aria-label", "Contents");
    SECTIONS.forEach(function (sd) {
      var sec = document.getElementById(sd[0]);
      if (!sec) return;
      var li = document.createElement("li"), a = document.createElement("a");
      a.href = "#" + sd[0]; a.textContent = sd[1];
      li.appendChild(a); items.push({ a: a, el: sec });
      if (sd[2]) {                                            // the numbered boxes of the story
        var sub = document.createElement("ul"), parent = a;
        sec.querySelectorAll(".chapter[data-toc]").forEach(function (box) {
          var sl = document.createElement("li"), sa = document.createElement("a"), n = document.createElement("span");
          var num = box.querySelector(".step-n");
          sa.href = "#" + box.id; n.className = "toc-n"; n.textContent = num ? num.textContent : "";
          var t = document.createElement("span"); t.textContent = box.getAttribute("data-toc");
          sa.appendChild(n); sa.appendChild(t);
          sl.appendChild(sa); sub.appendChild(sl); items.push({ a: sa, el: box, parent: parent });
        });
        li.appendChild(sub);
      }
      ul.appendChild(li);
    });
    toc.appendChild(ul);
    document.body.appendChild(toc);
    function mark() {                                         // the last item whose top has passed the bar under the nav
      var cur = items[0];
      var line = nav && nav.offsetHeight ? 140 : 90;            // (no top bar beside the panel)
      items.forEach(function (o) { if (o.el.getBoundingClientRect().top <= line) cur = o; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = items[items.length - 1];
      items.forEach(function (o) {
        o.a.classList.toggle("active", o === cur);
        o.a.classList.toggle("open", !!cur.parent && cur.parent === o.a);
      });
    }
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("resize", mark);
    mark();
  })();

  /* ---------- story chapters rise in as they scroll into view ---------- */
  var rv = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    rv.forEach(function (el) { ro.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("in"); });

  /* ---------- results explorer: scene tabs, a row of panels, a four-way split, zoom-in patches ---------- */
  var SCENES = [
    { id: "formula", name: "Hidden formula", w: 592, h: 677, focus: [0.62, 0.17],
      desc: "A Mondrian-style painting with the formula E = hc/λ hidden under its blue block. The paint hides it in VIS and NIR; our extrapolated SWIR reveals it while keeping the painting's structure." },
    { id: "painting", name: "Painting, before", w: 329, h: 456, focus: [0.36, 0.45],
      desc: "A painting of jack-o'-lanterns, before it is painted over. Here the baseline and ours both match the reference." },
    { id: "overpainted", name: "Painting, overpainted", w: 329, h: 456, focus: [0.36, 0.45],
      desc: "The same painting after it is painted over with a pigment that is transparent only in SWIR. Only ours uncovers the painting underneath, as in artwork reflectography." },
    { id: "logo", name: "Printed logo", w: 235, h: 184, focus: [0.3, 0.32],
      desc: "A printed CVPR logo whose cyan ink is transparent in SWIR. The baseline keeps the Seattle skyline; ours, like the reference, blends it into the background." },
    { id: "graphite", name: "Graphite under paint", w: 111, h: 111, focus: [0.45, 0.5],
      desc: "A graphite square partly covered by blue paint, which darkens the NIR but is nearly transparent in SWIR. The baseline keeps the paint dark; ours, like the reference, shows it bright, with the graphite dark beneath it." },
    { id: "tree", name: "Coated tree", w: 512, h: 872, focus: [0.5, 0.36],
      desc: "A plaster tree statue with mixed paints looks uniform in VIS and NIR. The teal coating becomes transparent in SWIR, and our estimate reveals the snow pattern underneath." }
  ];
  var QUAD = ["rgb", "nir", "ref", "ours"];                    // top-left, top-right, bottom-left, bottom-right
  var ZOOM = [{ id: "rgb", label: "RGB" }, { id: "nir", label: "NIR" }, { id: "base", label: "Baseline" },
              { id: "ref", label: "Reference" }, { id: "ours", label: "Ours" }];

  var ex = document.getElementById("explorer");
  if (ex) (function () {
    var src = function (sc, m) { return "static/scenes/" + sc.id + "/" + m + ".webp"; };
    var cur = SCENES[0], zoomSel = ZOOM.length - 1, frac = 0.22, focus = [0.5, 0.5], P = 88;

    /* scene tabs */
    var tabs = ex.querySelector(".scene-tabs");
    SCENES.forEach(function (sc) {
      var b = document.createElement("button");
      b.className = "scene-tab"; b.type = "button"; b.setAttribute("role", "tab");
      b.innerHTML = '<img src="static/scenes/' + sc.id + '/thumb.webp" alt=""><span>' + sc.name + "</span>";
      b.addEventListener("click", function () { setScene(sc); });
      tabs.appendChild(b); sc.tab = b;
    });

    /* the row: thermal clip with a timeline under its title (clips run from -1 to 10 s at 2x; the lamp turns on at 0 s) */
    var heat = ex.querySelector(".panel-heat"), hb = ex.querySelector(".heat-bar"), raf = 0;
    var hbFill = hb.querySelector(".hb-fill"), hbHead = hb.querySelector(".hb-head"), hbNow = hb.querySelector(".hb-now");
    function draw() {
      var t = Math.max(-1, Math.min(10, 2 * heat.currentTime - 1)), f = (t + 1) / 11;
      hbHead.style.left = (100 * f).toFixed(2) + "%";
      hbFill.style.width = (100 * Math.max(0, f - 1 / 11)).toFixed(2) + "%";
      hb.classList.toggle("off", t < 0);
      hbNow.textContent = t < 0 ? (hb.clientWidth < 150 ? "off" : "lamp off") : t.toFixed(1) + " s";   // narrow panels: "off"
      var v = t.toFixed(1);
      if (hb.getAttribute("aria-valuenow") !== v) {
        hb.setAttribute("aria-valuenow", v); hb.setAttribute("aria-valuetext", t < 0 ? "lamp off" : v + " s");
      }
    }
    function tick() { draw(); raf = heat.paused ? 0 : requestAnimationFrame(tick); }
    heat.addEventListener("play", function () { if (!raf) raf = requestAnimationFrame(tick); });
    heat.addEventListener("timeupdate", draw);
    heat.addEventListener("seeked", draw);
    var visible = false;
    onFullView(heat, function (on) {                         // the thermal clip plays once it is all on screen
      visible = on;
      if (on) { var q = heat.play(); if (q) q.catch(function () {}); } else heat.pause();
    }, function () { heat.preload = "auto"; });
    /* the timeline: click or drag to pick a moment (the clip holds on that frame while dragging), then it loops on from there */
    var hbTrack = hb.querySelector(".hb-track"), heatDrag = false;
    function heatSeek(t) {                                   // t: seconds after the lamp switches on, -1 ... 10
      var d = heat.duration || 5.5;
      heat.currentTime = Math.max(0, Math.min(d - 0.02, (Math.max(-1, Math.min(10, t)) + 1) / 2));
      draw();
    }
    function heatAt(x) { var r = hbTrack.getBoundingClientRect(); return -1 + 11 * Math.max(0, Math.min(1, (x - r.left) / r.width)); }
    function heatGo() { if (visible) { var q = heat.play(); if (q) q.catch(function () {}); } }
    hb.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      heatDrag = true; hb.classList.add("drag");
      try { hb.setPointerCapture(e.pointerId); } catch (err) {}
      if (heat.preload === "none") heat.preload = "auto";
      heat.pause(); heatSeek(heatAt(e.clientX));
    });
    hb.addEventListener("pointermove", function (e) { if (heatDrag) heatSeek(heatAt(e.clientX)); });
    function heatEnd() { if (!heatDrag) return; heatDrag = false; hb.classList.remove("drag"); heatGo(); }
    hb.addEventListener("pointerup", heatEnd);
    hb.addEventListener("pointercancel", heatEnd);
    hb.addEventListener("keydown", function (e) {           // arrows: 0.5 s (Shift: 2 s); Home: lamp off; End: 10 s
      var t = 2 * heat.currentTime - 1, d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) t += d * (e.shiftKey ? 2 : 0.5);
      else if (e.key === "Home") t = -1;
      else if (e.key === "End") t = 10;
      else return;
      e.preventDefault(); heatSeek(t); heatGo();
    });

    /* four-way split */
    var quad = document.getElementById("quad"), qi = quad.querySelectorAll(".q"), ql = quad.querySelectorAll(".q-label");
    var cx = 50, cy = 50;
    function setSplit(x, y) {
      cx = Math.max(0, Math.min(100, x)); cy = Math.max(0, Math.min(100, y));
      var r = 100 - cx, b = 100 - cy;
      quad.style.setProperty("--cx", cx + "%"); quad.style.setProperty("--cy", cy + "%");
      qi[0].style.clipPath = "inset(0% " + r + "% " + b + "% 0%)";
      qi[1].style.clipPath = "inset(0% 0% " + b + "% " + cx + "%)";
      qi[2].style.clipPath = "inset(" + cy + "% " + r + "% 0% 0%)";
      qi[3].style.clipPath = "inset(" + cy + "% 0% 0% " + cx + "%)";
      var R = "calc(" + r + "% + 20px)", L = "calc(" + cx + "% + 20px)", B = "calc(" + b + "% + 4px)", T = "calc(" + cy + "% + 4px)";
      ql[0].style.cssText = "right:" + R + ";bottom:" + B; ql[1].style.cssText = "left:" + L + ";bottom:" + B;
      ql[2].style.cssText = "right:" + R + ";top:" + T; ql[3].style.cssText = "left:" + L + ";top:" + T;
    }
    track(quad, function (fx, fy) { setSplit(fx * 100, fy * 100); });
    quad.addEventListener("keydown", function (e) {
      var d = e.shiftKey ? 10 : 2, k = e.key;
      if (k === "ArrowLeft") setSplit(cx - d, cy); else if (k === "ArrowRight") setSplit(cx + d, cy);
      else if (k === "ArrowUp") setSplit(cx, cy - d); else if (k === "ArrowDown") setSplit(cx, cy + d);
      else return;
      e.preventDefault();
    });

    /* zoom-in patches */
    var zoom = document.getElementById("zoom"), zimg = zoom.querySelector("img"), marker = zoom.querySelector(".zoom-marker");
    var ztabs = ex.querySelector(".zoom-tabs"), pbox = ex.querySelector(".patches"), patches = [];
    ZOOM.forEach(function (m, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pill" + (m.id === "ours" ? " ours" : ""); b.textContent = m.label;
      b.addEventListener("mouseenter", function () { selectZoom(i); });
      b.addEventListener("click", function () { selectZoom(i); });
      ztabs.appendChild(b); m.btn = b;
      var d = document.createElement("div");
      d.className = "patch" + (m.id === "ours" ? " ours" : "");
      d.innerHTML = '<div class="patch-img"></div>' + m.label;
      pbox.appendChild(d); patches.push(d.firstChild);
    });
    function selectZoom(i) {
      zoomSel = i;
      ZOOM.forEach(function (m, j) { m.btn.setAttribute("aria-pressed", i === j ? "true" : "false"); });
      zimg.src = src(cur, ZOOM[i].id); zimg.alt = cur.name + ": " + ZOOM[i].label;
    }
    function setFocus(fx, fy) {                     // fx, fy: fractions of the image; the window stays inside it
      var hw = frac / 2, hh = frac * cur.w / cur.h / 2;
      focus = [Math.max(hw, Math.min(1 - hw, fx)), Math.max(hh, Math.min(1 - hh, fy))];
      var W = zoom.clientWidth, H = zoom.clientHeight, m = frac * W;
      marker.style.width = marker.style.height = m + "px";
      marker.style.left = (focus[0] * W - m / 2) + "px"; marker.style.top = (focus[1] * H - m / 2) + "px";
      var z = P / (frac * cur.w);                  // patch px per image px
      patches.forEach(function (d) {
        d.style.backgroundSize = cur.w * z + "px " + cur.h * z + "px";
        d.style.backgroundPosition = (P / 2 - focus[0] * cur.w * z) + "px " + (P / 2 - focus[1] * cur.h * z) + "px";
        d.style.imageRendering = z >= 2 ? "pixelated" : "auto";
      });
    }
    track(zoom, setFocus);
    function zoomBy(dir) { frac = Math.max(0.06, Math.min(0.6, frac * (dir > 0 ? 1 / 1.4 : 1.4))); setFocus(focus[0], focus[1]); }
    ex.querySelectorAll(".zbtn").forEach(function (b) { b.addEventListener("click", function () { zoomBy(+b.dataset.z); }); });
    var zoomIv = zoom.closest(".iv"), overZoom = false;
    zoomIv.addEventListener("pointerenter", function () { overZoom = true; });
    zoomIv.addEventListener("pointerleave", function () { overZoom = false; });
    document.addEventListener("keydown", function (e) {
      if (!overZoom || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "+" || e.key === "=") zoomBy(1);
      else if (e.key === "-" || e.key === "_") zoomBy(-1);
      else { var i = parseInt(e.key, 10) - 1; if (i >= 0 && i < ZOOM.length) selectZoom(i); else return; }
      e.preventDefault();
    });

    /* pointer tracking: a mouse tracks on hover, touch and pen while pressed */
    function track(el, fn) {
      var down = false;
      function at(e) { var r = el.getBoundingClientRect(); fn((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }
      el.addEventListener("pointerdown", function (e) { down = true; if (el.setPointerCapture) el.setPointerCapture(e.pointerId); at(e); });
      el.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || down) at(e); });
      el.addEventListener("pointerup", function () { down = false; });
      el.addEventListener("pointercancel", function () { down = false; });
    }

    /* sizes: low-resolution images stay modest (at most 2.5x their pixels) */
    function box(el, maxH, maxW) {
      var H = Math.min(maxH, cur.h * 2.5), w = H * cur.w / cur.h;
      if (w > maxW) { w = maxW; H = w * cur.h / cur.w; }
      el.style.width = Math.round(w) + "px"; el.style.height = Math.round(H) + "px";
    }
    function layout() {
      var small = window.innerWidth < 560, iv = quad.parentNode, cs = getComputedStyle(iv);
      var inner = iv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      box(quad, small ? 340 : 400, inner);
      box(zoom, small ? 240 : 250, inner);
      P = Math.max(52, Math.min(96, Math.floor((inner - 4 * (small ? 5 : 8)) / 5)));
      ex.style.setProperty("--P", P + "px");
      setFocus(focus[0], focus[1]);
    }

    function setScene(sc) {
      cur = sc;
      SCENES.forEach(function (s) { s.tab.setAttribute("aria-selected", s === sc ? "true" : "false"); });
      ex.querySelector(".scene-title").textContent = sc.name + ".";
      var st = ex.querySelector(".scene-text"), sn = sc.desc.replace(/\.\s+(?=[A-Z])/g, ".\u0001").split("\u0001");
      st.textContent = sn[0];                                  // later sentences on lines of their own on wide screens
      sn.slice(1).forEach(function (t) {                       // (style.css .sn): breaks between sentences (user, 11-28)
        st.appendChild(document.createTextNode(" "));
        var e = document.createElement("span"); e.className = "sn"; e.textContent = t; st.appendChild(e);
      });
      if (window.typeset) window.typeset(ex.querySelector(".scene-desc"));
      ex.style.setProperty("--ar", sc.w + " / " + sc.h);
      ex.querySelectorAll(".panel-media img").forEach(function (im) {
        im.src = src(sc, im.dataset.mod); im.alt = sc.name + ": " + im.parentNode.nextElementSibling.textContent;
        im.width = sc.w; im.height = sc.h;
      });
      heat.poster = "static/scenes/" + sc.id + "/heat.webp";
      heat.src = "static/scenes/" + sc.id + "/heat.mp4";
      if (visible) { var q = heat.play(); if (q) q.catch(function () {}); }
      QUAD.forEach(function (m, i) { qi[i].src = src(sc, m); qi[i].alt = sc.name + ": " + ql[i].textContent; });
      patches.forEach(function (d, i) { d.style.backgroundImage = "url('" + src(sc, ZOOM[i].id) + "')"; });
      selectZoom(zoomSel);
      focus = sc.focus.slice();
      layout(); setSplit(50, 50);
    }
    window.addEventListener("resize", layout);
    setScene(SCENES[0]);
  })();

  /* ---------- BibTeX copy ---------- */
  var copy = document.querySelector(".copy");
  if (copy) copy.addEventListener("click", function () {
    var t = document.getElementById("bibtex").textContent;
    var done = function () { copy.textContent = "Copied"; copy.classList.add("done"); setTimeout(function () { copy.textContent = "Copy"; copy.classList.remove("done"); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () {});
    else { var r = document.createRange(); r.selectNodeContents(document.getElementById("bibtex")); var s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand("copy"); done(); }
  });
})();
