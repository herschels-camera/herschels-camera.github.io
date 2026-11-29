/* Herschel's Camera project page: the method figure (paper Fig. 2) on the dark stage of the story clips (user, 11-29:
   "a similar dark background ... more consistent with other animation slides"; "feel free to make it fancier").
   Drawn here as an SVG from static/js/pipeline-data.js and static/img/pipeline/ (webpage/_src/build_pipeline.py), with
   the layout of the paper's figure: the VNIR images and shading on top, the thermal video and the initial heating rate
   under them, the guided deconvolution between, and the energy balance on the right.
   When the figure is entirely on screen it builds up in the order of the method (the thermal video, the transient and its
   initial rate, the map, the guided deconvolution sharpening it into the absorbed light, incident minus absorbed minus
   reflected in VNIR, the SWIR image developing, the bars); then pulses of light run along the arrows, colored by what
   flows (VNIR gold, heat orange, the incident light white, the SWIR blue), while it stays on screen.  The step numbers
   are the method boxes' above.  Reduced motion: the finished figure, still. */
(function () {
  var fig = document.getElementById("pipeline"), D = window.PIPELINE_DATA;
  if (!fig || !D) return;
  var svg = fig.querySelector(".pp-svg"), NS = "http://www.w3.org/2000/svg", IMG = "static/img/pipeline/";
  var INK = "#ECECEE", INK2 = "#B9BBC0", MUTED = "#8E9095", EDGE = "#38383C";
  var GOLD = "#F4CB71", HEAT = "#F28B4B", SWIR = "#90AFD5", LIGHT = "#D9DADD", BADGE = "#CF3F57";
  var GLOW = {}; GLOW[GOLD] = "#FFEAB4"; GLOW[HEAT] = "#FFC09A"; GLOW[LIGHT] = "#FFFFFF"; GLOW[SWIR] = "#D6E6FF";
  var PIX = ["#F0475C", "#F2A541"];          // the paper's two pixels, the red a little lighter on the dark stage
  // step k turns on at T[k] ms after the start; the flow of pulses starts at DONE
  var T = [0, 250, 750, 1500, 1800, 2900, 3200, 3800, 4400, 5000, 5600, 6300, 7000, 7700, 8200];
  var DONE = 9300, V = 0.2;                  // pulse speed, units / ms
  var steps = [], flows = {}, uid = 0;

  function el(tag, a, p) {
    var e = document.createElementNS(NS, tag);
    for (var k in a) if (a[k] != null) e.setAttribute(k, a[k]);
    (p || svg).appendChild(e);
    return e;
  }
  // register e to turn on at step s (class "on"), after d ms more; cls: its entrance (pp-s = fade in)
  function at(s, e, d, cls) {
    (steps[s] = steps[s] || []).push(e);
    (cls === undefined ? "pp-s" : cls).split(" ").forEach(function (c) { if (c) e.classList.add(c); });
    if (d) e.style.setProperty("--d", d + "ms");
    return e;
  }
  function grp(s, d, cls, p) { return at(s, el("g", {}, p), d, cls); }
  function text(p, x, y, s, o) {
    o = o || {};
    var size = o.size || 12.5, t = el("text", { x: x, y: y, "font-size": size, "font-weight": o.weight || 400,
      fill: o.fill || INK, "text-anchor": o.anchor || "middle", "class": o.cls, transform: o.transform }, p);
    String(s).split("\n").forEach(function (ln, i) {
      if (!i) { t.textContent = ln; return; }
      var sp = el("tspan", { x: x, dy: size * 1.25 }, t); sp.textContent = ln;
    });
    return t;
  }
  function badge(p, x, y, n) {
    var g = el("g", { "class": "pp-badge" }, p);
    el("circle", { cx: x, cy: y, r: 9, fill: BADGE }, g);
    text(g, x, y + 3.9, n, { size: 11, weight: 700, fill: "#fff" });
    return g;
  }
  function card(s, x, y, w, h, title, n, d) {
    var g = grp(s, d);
    el("rect", { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: 12, fill: "url(#pp-card)", stroke: EDGE }, g);
    if (title) {
      var tx = x + 16;
      if (n) { badge(g, x + 24, y + 21, n); tx = x + 40; }
      text(g, tx, y + 25.5, title, { size: 14, weight: 500, anchor: "start" });
    }
    return g;
  }
  function tile(p, x, y, w, h, src) {
    var id = "pp-c" + (uid++), cp = el("clipPath", { id: id }, defs);
    el("rect", { x: x, y: y, width: w, height: h, rx: 5 }, cp);
    var g = el("g", { "clip-path": "url(#" + id + ")" }, p);
    el("image", { href: IMG + src + ".webp", x: x, y: y, width: w, height: h, preserveAspectRatio: "xMidYMid slice" }, g);
    el("rect", { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: 4.5, fill: "none",
                 stroke: "rgba(255,255,255,.13)" }, p);
    return g;
  }
  function dots(p, x, y, w, h, r, s, d) {
    D.pix.forEach(function (q, k) {
      var c = el("circle", { cx: x + q[0] * w, cy: y + q[1] * h, r: r, fill: PIX[k], stroke: "#fff", "stroke-width": 1.1 }, p);
      if (s != null) at(s, c, (d || 0) + 120 * k, "pp-s pp-pop");
    });
  }
  // an arrow through pts, drawn on at step s; flow: [name, [[upstream, at units along it (null = its end)], ...], pause ms]
  function arrow(s, pts, col, o) {
    o = o || {};
    var g = grp(s, o.d, "pp-s pp-arrow"), n = pts.length, a = pts[n - 2], b = pts[n - 1];
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    var end = o.head === false ? b : [b[0] - 4 * ux, b[1] - 4 * uy];
    var d = "M" + pts.slice(0, n - 1).concat([end]).map(function (q) { return q[0] + " " + q[1]; }).join(" L");
    el("path", { d: d, stroke: col, fill: "none", "class": "pp-line" + (o.slow ? " pp-slow" : ""), pathLength: 1 }, g);
    if (o.head !== false) {
      el("path", { d: "M0 0 L-8.5 -4.4 L-6.6 0 L-8.5 4.4 Z", fill: col, "class": "pp-head",
                   transform: "translate(" + b[0] + " " + b[1] + ") rotate(" + Math.atan2(uy, ux) * 180 / Math.PI + ")" }, g);
    }
    (o.joints || []).forEach(function (q) { el("circle", { cx: q[0], cy: q[1], r: 3, fill: col, "class": "pp-joint" }, g); });
    if (o.flow) {
      flows[o.flow[0]] = { f: el("path", { d: d, stroke: GLOW[col] || "#fff", fill: "none", opacity: 0, "class": "pp-pulse" }, svg),
                           deps: o.flow[1] || [], pause: o.flow[2] || 0 };
    }
    return g;
  }
  function minus(s, x, y, d) {
    var g = grp(s, d, "pp-s pp-pop");
    el("circle", { cx: x, cy: y, r: 13, fill: "#2B2B2F", stroke: LIGHT, "stroke-width": 1.4 }, g);
    el("path", { d: "M" + (x - 5.5) + " " + y + " H" + (x + 5.5), stroke: LIGHT, "stroke-width": 1.8, "stroke-linecap": "round" }, g);
    return g;
  }

  // ------------------------------------------------------------------ defs: card fill, glow, the SWIR bars' hatching
  var defs = el("defs", {});
  var lg = el("linearGradient", { id: "pp-card", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: 456 }, defs);
  el("stop", { offset: 0, "stop-color": "#28282B" }, lg);
  el("stop", { offset: 1, "stop-color": "#212123" }, lg);
  var fl = el("filter", { id: "pp-glow", filterUnits: "userSpaceOnUse", x: 0, y: 0, width: 1200, height: 456 }, defs);
  el("feGaussianBlur", { stdDeviation: 2.4, result: "b" }, fl);
  var fm = el("feMerge", {}, fl);
  el("feMergeNode", { "in": "b" }, fm); el("feMergeNode", { "in": "b" }, fm); el("feMergeNode", { "in": "SourceGraphic" }, fm);
  var pt = el("pattern", { id: "pp-hatch", width: 5, height: 5, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
  el("rect", { width: 5, height: 5, fill: SWIR }, pt);
  el("rect", { width: 1.8, height: 5, fill: "#5F7FA8" }, pt);

  var yT = 77, yM = 236, yS = 375;           // the lanes: VNIR (top), energy balance (middle), heat (bottom)
  var tw = 110, th = tw / D.aspect;          // panel size; the SWIR images larger
  var sw = 126, sh = sw / D.aspect;

  // ------------------------------------------------------------------ cards
  var cA = card(0, 0, 0, 470, 160, "VNIR Images and Shading", "3");
  var cB = card(0, 0, 176, 120, 274, null, null, 80);
  text(cB, 60, 199.5, "Thermal Video", { size: 13.5, weight: 500 });
  var cC = card(0, 136, 176, 334, 274, "Initial Heating Rate", "4", 160);
  var cE = card(0, 606, 0, 594, 450, "Energy Balance", "7", 240);

  // ------------------------------------------------------------------ 3: the VNIR images and the shading
  [["visible", "Visible"], ["nir", "NIR"], ["shading", "Shading"]].forEach(function (v, k) {
    var x = 16 + k * 164, g = grp(1, 130 * k, "pp-s pp-rise", cA);
    tile(g, x, yT - th / 2, tw, th, v[0]);
    text(g, x + tw / 2, yT + th / 2 + 18, v[1], { fill: INK2 });
  });

  // ------------------------------------------------------------------ 3: the thermal video, as a film strip
  var strip = grp(2, 0, "pp-s", cB);
  el("rect", { x: 8, y: 210, width: 104, height: 232, rx: 4, fill: "#121214" }, strip);
  for (var yy = 214; yy < 438; yy += 9) {
    el("rect", { x: 11, y: yy, width: 4, height: 5, rx: 1, fill: "#2F2F33" }, strip);
    el("rect", { x: 105, y: yy, width: 4, height: 5, rx: 1, fill: "#2F2F33" }, strip);
  }
  var fw = 84, fh = fw / D.aspect;
  D.frameT.forEach(function (t, k) {
    var y = 217 + k * (fh + 12), g = grp(2, 150 + 280 * k, "pp-s", cB);
    tile(g, 18, y, fw, fh, "frame_" + t + "s");
    text(g, 23, y + 12, t + " s", { size: 9.5, weight: 500, anchor: "start", cls: "pp-halo" });
    if (k === D.frameT.length - 1) dots(cB, 18, y, fw, fh, 3.4, 3, 0);
  });
  var yV = 217 + 2 * (fh + 12) + fh / 2;     // the last frame's middle: the video leaves for the plot here
  arrow(3, [[114, yV], [149, yV]], HEAT, { d: 250, flow: ["video"] });

  // ------------------------------------------------------------------ 4: the initial heating rate
  var ox = 184, oy = 414, pw = 122, ph = 180;
  var X = function (t) { return ox + t / D.tEnd * pw; }, Y = function (v) { return oy - v / D.yMax * ph; };
  var ax = grp(4, 0, "pp-s", cC);
  el("path", { d: "M" + ox + " " + (oy - ph - 4) + " V" + oy + " H" + (ox + pw + 4), fill: "none", stroke: MUTED, "stroke-width": 1.1 }, ax);
  el("path", { d: "M" + (ox - 3.5) + " " + (oy - ph + 2) + " L" + ox + " " + (oy - ph - 5) + " L" + (ox + 3.5) + " " + (oy - ph + 2),
               fill: "none", stroke: MUTED, "stroke-width": 1.1, "stroke-linejoin": "round" }, ax);
  el("path", { d: "M" + (ox + pw - 2) + " " + (oy - 3.5) + " L" + (ox + pw + 5) + " " + oy + " L" + (ox + pw - 2) + " " + (oy + 3.5),
               fill: "none", stroke: MUTED, "stroke-width": 1.1, "stroke-linejoin": "round" }, ax);
  text(ax, ox, oy + 15, "0", { size: 10.5, fill: MUTED });
  text(ax, ox + pw, oy + 15, "10 s", { size: 10.5, fill: MUTED });
  text(ax, ox + pw / 2, oy + 15, "Time", { size: 11, fill: INK2 });
  text(ax, 0, 0, "Thermal Intensity", { size: 11, fill: INK2, transform: "translate(" + (ox - 11) + " " + (oy - ph / 2) + ") rotate(-90)" });
  D.raw.forEach(function (pts, k) {
    pts.forEach(function (q) {
      at(4, el("circle", { cx: X(q[0]), cy: Y(q[1]), r: 1.9, fill: PIX[k], "fill-opacity": 0.75 }, cC), 150 + 70 * q[0] + 60 * k);
    });
    var a = D.rate[k], tau = D.tau[k], d = "";
    for (var i = 0; i <= 60; i++) {
      var t = D.tEnd * i / 60;
      d += (i ? " L" : "M") + X(t).toFixed(1) + " " + Y(a * tau * (1 - Math.exp(-t / tau))).toFixed(1);
    }
    var g = grp(4, 250 + 120 * k, "pp-s pp-arrow", cC);
    el("path", { d: d, stroke: PIX[k], fill: "none", "stroke-width": 2, "class": "pp-line pp-slow", pathLength: 1 }, g);
    var t1 = 0.42 * D.tEnd;
    at(4, el("path", { d: "M" + X(0) + " " + Y(0) + " L" + X(t1).toFixed(1) + " " + Y(a * t1).toFixed(1),
                       stroke: "#fff", "stroke-width": 1.3, "stroke-dasharray": "3 3", fill: "none" }, cC), 900 + 150 * k);
  });
  [["Graphite Under Paint", PIX[0]], ["Paint Only", PIX[1]], ["Initial Rate", "#fff"]].forEach(function (v, k) {
    var y = 236 + 18 * k, g = grp(5, 110 * k, "pp-s", cC);
    el("path", { d: "M322 " + y + " H340", stroke: v[1], "stroke-width": k < 2 ? 2.2 : 1.3, "stroke-linecap": k < 2 ? "round" : "butt",
                 "stroke-dasharray": k < 2 ? null : "3 3" }, g);
    text(g, 346, y + 3.8, v[0], { size: 11, anchor: "start", fill: INK2 });
  });
  arrow(6, [[312, yS], [345, yS]], HEAT, { flow: ["plot", [["video", null]], 500] });
  var gm = grp(6, 200, "pp-s pp-rise", cC);
  tile(gm, 348, yS - th / 2, tw, th, "rate_map");
  text(gm, 348 + tw / 2, yS + th / 2 + 19, "Initial-Rate Map", { weight: 500 });

  // ------------------------------------------------------------------ 5: guided deconvolution, guided by the VNIR images
  var xc = 539;
  arrow(7, [[472, yT], [xc, yT], [xc, yS - 29]], GOLD, { flow: ["laneA"], slow: true });
  arrow(7, [[461, yS], [483, yS]], HEAT, { d: 250, flow: ["map", [["plot", null]], 300] });
  var chip = grp(7, 450, "pp-s pp-pop");
  el("rect", { x: xc - 53, y: yS - 26, width: 106, height: 52, rx: 10, fill: "#2D2D31", stroke: "#56565C", "stroke-width": 1.2, "class": "pp-chip" }, chip);
  text(chip, xc, yS - 3, "Guided\nDeconvolution", { size: 12.5, weight: 500 });
  badge(chip, xc - 53, yS - 26, "5");
  arrow(8, [[595, yS], [720, yS]], HEAT, { flow: ["deconv", [["map", null], ["laneA", null]], 350] });
  // the absorbed light: the blurred map first, sharpening as the deconvolution runs
  var gA = grp(8, 350, "pp-s pp-rise", cE), xA = 778;
  tile(gA, xA - tw / 2, yS - th / 2, tw, th, "absorbed");
  at(9, tile(gA, xA - tw / 2, yS - th / 2, tw, th, "rate_map"), 0, "pp-fade-out");
  text(gA, xA, yS + th / 2 + 19, "Absorbed Light", { weight: 500 });

  // ------------------------------------------------------------------ 6, 7: incident light, reflected in VNIR
  var xI = 622;
  arrow(9, [[xc, yT], [677, yT], [677, yM - th / 2 - 3]], GOLD, { joints: [[xc, yT]], flow: ["laneB", [["laneA", xc - 472]]] });
  arrow(9, [[677, yT], [808, yT]], GOLD, { d: 250, joints: [[677, yT]], flow: ["laneC", [["laneB", 677 - xc]]] });
  var gI = grp(9, 300, "pp-s pp-rise", cE);
  tile(gI, xI, yM - th / 2, tw, th, "incident");
  text(gI, xI + tw / 2, yM + th / 2 + 19, "Incident Light", { weight: 500 });
  badge(gI, xI, yM - th / 2, "6");
  var gR = grp(9, 550, "pp-s pp-rise", cE), xR = 811;
  tile(gR, xR, yT - th / 2, tw, th, "reflected_vnir");
  text(gR, xR + tw + 10, yT - 4, "Reflected\nin VNIR", { weight: 500, anchor: "start" });

  var n1 = 778, n2 = 866;
  arrow(10, [[xI + tw + 3, yM], [n1 - 16, yM]], LIGHT, { flow: ["inc", [["laneB", null]], 250] });
  arrow(10, [[n1, yS - th / 2 - 3], [n1, yM + 16]], HEAT, { flow: ["abs", [["deconv", null]], 250] });
  minus(10, n1, yM, 350);
  arrow(10, [[n1 + 16, yM], [n2 - 16, yM]], LIGHT, { d: 550, flow: ["n1", [["inc", null], ["abs", null]], 120] });
  arrow(10, [[n2, yT + th / 2 + 3], [n2, yM - 16]], GOLD, { d: 550, flow: ["vnir", [["laneC", null]], 200] });
  minus(10, n2, yM, 900);

  // ------------------------------------------------------------------ the SWIR image, beside the reference
  var xO = 906, xRf = 1046;
  arrow(11, [[n2 + 16, yM], [xO - 3, yM]], SWIR, { flow: ["out", [["n1", null], ["vnir", null]], 120] });
  var gO = grp(11, 150, "pp-s", cE);
  tile(gO, xO, yM - sh / 2, sw, sh, "swir_inferred");
  var wipe = el("rect", { x: xO - 1, y: yM - sh / 2 - 1, width: sw + 2, height: sh + 2, fill: "url(#pp-card)" }, gO);
  at(11, wipe, 350, "pp-wipe");
  var scan = el("rect", { x: xO - 1, y: yM - sh / 2, width: 2.5, height: sh, fill: "#D6E6FF", filter: "url(#pp-glow)" }, gO);
  scan.style.setProperty("--tx", sw + "px");
  at(11, scan, 350, "pp-scan");
  var fx = xO - 2.5, fy = yM - sh / 2 - 2.5, fW = sw + 5, fH = sh + 5, r = 7;   // a path: pathLength is ignored on a rect
  var frame = el("path", { d: "M" + (fx + r) + " " + fy + " H" + (fx + fW - r) + " A" + r + " " + r + " 0 0 1 " + (fx + fW) + " " + (fy + r) +
    " V" + (fy + fH - r) + " A" + r + " " + r + " 0 0 1 " + (fx + fW - r) + " " + (fy + fH) + " H" + (fx + r) + " A" + r + " " + r + " 0 0 1 " +
    fx + " " + (fy + fH - r) + " V" + (fy + r) + " A" + r + " " + r + " 0 0 1 " + (fx + r) + " " + fy,
    fill: "none", stroke: GOLD, "stroke-width": 2, "class": "pp-line pp-slow", pathLength: 1 }, grp(12, 0, "pp-s pp-arrow", cE));
  dots(cE, xO, yM - sh / 2, sw, sh, 4, 12, 300);
  text(at(12, el("g", {}, cE), 0), xO + sw / 2, yM + sh / 2 + 20, "Inferred SWIR", { size: 13.5, weight: 700 });
  var gRf = grp(12, 400, "pp-s pp-rise", cE);
  tile(gRf, xRf, yM - sh / 2, sw, sh, "swir_reference");
  text(gRf, xRf + sw / 2, yM + sh / 2 + 20, "Reference SWIR", { size: 13.5, weight: 500, fill: INK2 });

  // ------------------------------------------------------------------ the energy balance at the two pixels
  var gb = grp(13, 0, "pp-s", cE), bx = 934, bw = 116, bh = 14, y0 = 372;
  el("rect", { x: 906.5, y: 324.5, width: 265, height: 117, rx: 9, fill: "#1D1D1F", stroke: EDGE }, gb);
  text(gb, bx + bw / 2, y0 - 15, "Incident Light", { size: 11, weight: 500 });
  el("path", { d: "M" + bx + " " + (y0 - 4) + " V" + (y0 - 9) + " H" + (bx + bw) + " V" + (y0 - 4), fill: "none", stroke: MUTED, "stroke-width": 1 }, gb);
  var cols = [GOLD, HEAT, "url(#pp-hatch)"];
  D.bars.forEach(function (row, k) {
    var y = y0 + k * (bh + 10), x = bx;
    el("circle", { cx: 920, cy: y + bh / 2, r: 4, fill: PIX[k], stroke: "#fff", "stroke-width": 1.1 }, gb);
    row.forEach(function (v, j) {
      at(13, el("rect", { x: x, y: y, width: Math.max(v * bw - 1, 0.5), height: bh, rx: 2, fill: cols[j] }, gb),
         300 + 450 * j + 120 * k, "pp-bar");
      x += v * bw;
    });
  });
  [["Reflected in VNIR", GOLD], ["Absorbed", HEAT], ["Reflected in SWIR", "url(#pp-hatch)"]].forEach(function (v, j) {
    var y = y0 - 8 + 20 * j, g = grp(13, 300 + 450 * j, "pp-s", cE);
    el("rect", { x: 1062, y: y, width: 12, height: 9, rx: 2, fill: v[1] }, g);
    text(g, 1079, y + 8, v[0], { size: 10.5, anchor: "start", fill: INK2 });
  });

  // ------------------------------------------------------------------ playback
  var timers = [], flowing = false, visible = false, flowTimer = null, started = false, held = false;   // held: skipped to the end
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function all(on) {
    steps.forEach(function (es) { (es || []).forEach(function (e) { e.classList.toggle("on", on); }); });
  }
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function build() {
    clear(); stopFlow(); flowing = false;
    svg.classList.add("pp-static"); all(false);
    void svg.getBoundingClientRect();         // reset without transitions, then play
    svg.classList.remove("pp-static");
    steps.forEach(function (es, k) {
      timers.push(setTimeout(function () { (es || []).forEach(function (e) { e.classList.add("on"); }); }, T[k] || 0));
    });
    timers.push(setTimeout(function () { flowing = true; if (visible) flow(); }, DONE));
  }
  function finished() { clear(); svg.classList.add("pp-static"); all(true); flowing = true; }

  // the pulses: each arrow's pulse leaves when its upstream pulses have reached it (or, on a lane, passed a branch)
  function flow() {
    if (!flowing || still || held || flowTimer) return;
    var start = {}, last = 0;
    function t0(name) {
      if (name in start) return start[name];
      var F = flows[name], s = 0;
      F.L = F.L || F.f.getTotalLength();
      F.deps.forEach(function (dp) {
        var U = flows[dp[0]], u = t0(dp[0]);
        s = Math.max(s, u + (dp[1] == null ? U.L : dp[1]) / V + (dp[1] == null ? F.pause : 0));
      });
      return (start[name] = s);
    }
    Object.keys(flows).forEach(function (name) {
      var F = flows[name], s = t0(name), n = 24;
      F.f.style.strokeDasharray = n + " " + (F.L + n);
      if (F.f.animate) F.f.animate([{ strokeDashoffset: n, opacity: 1 }, { strokeDashoffset: -F.L, opacity: 1 }],
                                   { duration: F.L / V, delay: s, easing: "linear" });
      last = Math.max(last, s + F.L / V);
    });
    flowTimer = setTimeout(function () { flowTimer = null; if (visible) flow(); }, last + 1600);
  }
  function stopFlow() {
    if (flowTimer) { clearTimeout(flowTimer); flowTimer = null; }
    Object.keys(flows).forEach(function (n) { if (flows[n].f.getAnimations) flows[n].f.getAnimations().forEach(function (a) { a.cancel(); }); });
  }

  if (still) finished();
  else {
    svg.classList.add("pp-static");             // hidden until it is on screen
    var onView = window.onFullView || function (e, cb) { cb(true); };
    onView(fig, function (on) {
      visible = on;
      if (on && !started) { started = true; build(); }
      else if (on) flow();
      else stopFlow();
    });
  }
  // replay from the start; skip to the finished figure, still (no pulses until a replay)
  var row = fig.querySelector(".pp-foot");
  if (row && window.ctlButtons) row.appendChild(ctlButtons(function () {
    held = false; started = true; visible = true;
    if (still) finished(); else build();
  }, function () { held = true; started = true; stopFlow(); finished(); }));
})();
