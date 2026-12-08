/* Herschel's Camera: the teaser animation under the TL;DR. One inline SVG, drawn by render(t); no dependencies.
   Act I (1800): sunlight through a prism; the thermometer beyond the red heats up the most: infrared.
   Act II (today): the visible band zooms out into a 0.4-2.5 um axis. A lamp lights the hidden-formula painting;
   the silicon camera sees the light reflected in VIS and NIR, the thermal camera the light absorbed at every
   wavelength; the energy balance leaves the light reflected in SWIR, and the SWIR image reveals the formula.
   Thermal frames: static/anim/heat_<i>.webp (webpage/_src/build_assets.py, anim()). */
(function () {
  "use strict";
  var fig = document.getElementById("herschel");
  if (!fig) return;
  var svg = fig.querySelector(".hz-svg"), cap = fig.querySelector(".hz-cap"), bar = fig.querySelector(".hz-bar");
  var playBtn = fig.querySelector(".hz-play");
  var NS = "http://www.w3.org/2000/svg", XL = "http://www.w3.org/1999/xlink";
  var SCENE = "static/scenes/formula/", ANIM = "static/anim/";
  var HEAT_T = [0, 0.5, 1, 2, 3, 4.5, 6.5, 10];          // seconds after the lamp turns on, one per heat_<i>.webp

  /* ---------- timeline (seconds) ----------
     The drawing runs on the original 19.8 s timeline (t). With the narration (static/anim/narration.js, written by
     webpage/_src/narrate.py) the page clock T is warped onto it, so that each event lands on the word that names it. */
  var NAR = window.HZ_NARRATION || null;
  var TODAY = NAR ? NAR.today : 6.3, END = NAR ? NAR.end : 19.8;
  var ACTS = [{ t0: 0, t1: TODAY, name: "1800", more: " · Herschel" }, { t0: TODAY, t1: END, name: "Today", more: " · Herschel’s Camera" }];
  var CAPS = NAR ? NAR.caps : [                              // (without narration.js: the same script, original timing)
    [0, "In 1800, William Herschel split sunlight with a prism and placed thermometers in its colors."],
    [2.4, "Beyond the red, where no light was visible, a thermometer still warmed up: he had discovered infrared."],
    [TODAY, "The silicon sensor behind most cameras today sees up to the near infrared, but not the shortwave infrared (SWIR) beyond, a band that reveals rich material properties."],
    [7.9, "Our idea: rather than capture that light with an exotic sensor, infer it by balancing energy."],
    [8.45, "A lamp of known spectrum lights a painting."],
    [9.8, "The camera sees the light it reflects in the visible and near infrared."],
    [11.4, "And a thermal camera records the light-to-heat transient, from which we estimate the light absorbed at all wavelengths."],
    [14.1, "What is neither seen nor absorbed is the light reflected beyond the camera:"],
    [15.6, "a shortwave infrared image, made without a shortwave infrared sensor, revealing a formula hidden under the paint."]
  ];
  function warp(T) {                                         // page time -> the drawing's time (piecewise linear)
    if (!NAR) return T;
    var w = NAR.warp;
    for (var k = 1; k < w.length; k++) if (T <= w[k][0]) return w[k - 1][1] + (w[k][1] - w[k - 1][1]) * (T - w[k - 1][0]) / (w[k][0] - w[k - 1][0]);
    return w[w.length - 1][1];
  }

  /* ---------- helpers ---------- */
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lin(t, a, b) { return clamp((t - a) / (b - a)); }
  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function ramp(t, a, b) { return ease(lin(t, a, b)); }
  function lerp(a, b, s) { return a + (b - a) * s; }
  function f1(v) { return (Math.round(v * 10) / 10).toString(); }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  function txt(s, attrs, parent) { var e = el("text", attrs, parent); e.textContent = s; return e; }
  function img(src, attrs, parent) {
    var e = el("image", attrs, parent);
    e.setAttribute("href", src); e.setAttributeNS(XL, "xlink:href", src);
    e.setAttribute("preserveAspectRatio", "none");
    return e;
  }
  function op(e, v) { e.setAttribute("opacity", v < 0.001 ? 0 : v > 0.999 ? 1 : v.toFixed(3)); }
  function seg(x1, y1, x2, y2) { return Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)); }

  /* visible wavelength (um) -> colour, a smooth approximation of the spectrum */
  function wl(l) {
    var n = l * 1000, r = 0, g = 0, b = 0;
    if (n < 440) { r = (440 - n) / 60; b = 1; }
    else if (n < 490) { g = (n - 440) / 50; b = 1; }
    else if (n < 510) { g = 1; b = (510 - n) / 20; }
    else if (n < 580) { r = (n - 510) / 70; g = 1; }
    else if (n < 645) { r = 1; g = (645 - n) / 65; }
    else r = 1;
    var f = n < 420 ? 0.45 + 0.55 * (n - 380) / 40 : n > 680 ? 0.45 + 0.55 * (720 - n) / 40 : 1;
    function c(v) { return Math.round(255 * Math.pow(Math.max(0, v * f), 0.8)); }
    return "rgb(" + c(r) + "," + c(g) + "," + c(b) + ")";
  }
  function planck(l) { return Math.pow(l, -5) / (Math.exp(14388 / (l * 2800)) - 1); }   // a 2800 K halogen lamp

  /* ---------- geometry ---------- */
  var X0 = 330, X1 = 862, BASE = 330, HT = 178;            // Act II chart: 0.4-2.5 um on [X0, X1]
  function xa(l, s) {                                       // s = 0: Herschel's table (visible zoomed in); s = 1: the axis
    return lerp(420 + (l - 0.4) * 1067, X0 + (l - 0.4) * (X1 - X0) / 2.1, s);
  }
  function yv(v) { return BASE - v * HT; }
  var PX = 78, PY = 116, PW = 176, PH = 201;               // the painting (592 x 677 images)

  /* illustrative spectra at a point of the painting (reflectance high enough in VIS to show the seen part) */
  var L = [], I = [], R = [], pk = 0;
  for (var i = 0; i <= 210; i++) { L.push(0.4 + i * 0.01); I.push(planck(L[i])); pk = Math.max(pk, I[i]); }
  I = I.map(function (v) { return v / pk; });
  var RP = [[0.40, 0.45], [0.45, 0.58], [0.52, 0.62], [0.60, 0.66], [0.68, 0.68], [0.76, 0.66], [0.86, 0.58], [1.00, 0.46],
            [1.10, 0.45], [1.30, 0.58], [1.60, 0.62], [2.00, 0.60], [2.50, 0.57]];
  R = L.map(function (l) {
    for (var j = 1; j < RP.length; j++) if (l <= RP[j][0] + 1e-9) return lerp(RP[j - 1][1], RP[j][1], (l - RP[j - 1][0]) / (RP[j][0] - RP[j - 1][0]));
    return RP[RP.length - 1][1];
  });
  for (var pass = 0; pass < 3; pass++) R = R.map(function (_, j, a) {
    var s = 0, n = 0;
    for (var k = j - 4; k <= j + 4; k++) if (k >= 0 && k < a.length) { s += a[k]; n++; }
    return s / n;
  });
  var N = L.length - 1, CUT = 50;                           // index of 0.9 um: VIS 0.4-0.7, NIR 0.7-0.9, SWIR 0.9-2.5 (the paper's teaser)
  function fI(j) { return I[j]; }
  function fA(j) { return I[j] * (1 - R[j]); }
  function f0() { return 0; }
  function curve(i0, i1, f) {
    var s = "";
    for (var j = i0; j <= i1; j++) s += (s ? "L" : "M") + f1(xa(L[j], 1)) + " " + f1(yv(f(j)));
    return s;
  }
  function area(i0, i1, top, bot) {
    var s = curve(i0, i1, top);
    for (var j = i1; j >= i0; j--) s += "L" + f1(xa(L[j], 1)) + " " + f1(yv(bot(j)));
    return s + "Z";
  }
  var incLen = 0;
  for (var j = 1; j <= N; j++) incLen += seg(xa(L[j - 1], 1), yv(I[j - 1]), xa(L[j], 1), yv(I[j]));

  /* ---------- defs ---------- */
  var defs = el("defs", {});
  function grad(id, kind, attrs, stops) {
    var g = el(kind, Object.assign({ id: id }, attrs), defs);
    stops.forEach(function (s) { el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] == null ? 1 : s[2] }, g); });
    return g;
  }
  var vis = [];
  for (var l = 0.4; l <= 0.7001; l += 0.02) vis.push([((l - 0.4) / 0.3).toFixed(3), wl(l)]);
  grad("hz-vis", "linearGradient", { x1: 0, x2: 1, y1: 0, y2: 0 }, vis);
  var sx0 = xa(0.4, 1), sx1 = xa(0.9, 1), seenStops = [];
  for (l = 0.4; l <= 0.7001; l += 0.02) seenStops.push([((xa(l, 1) - sx0) / (sx1 - sx0)).toFixed(3), wl(l)]);
  seenStops.push([((xa(0.73, 1) - sx0) / (sx1 - sx0)).toFixed(3), "#7a5bb8"], [1, "#7a5bb8"]);
  grad("hz-seen", "linearGradient", { gradientUnits: "userSpaceOnUse", x1: sx0, x2: sx1, y1: 0, y2: 0 }, seenStops);
  grad("hz-abs", "linearGradient", { gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: BASE - HT, y2: BASE },
       [[0, "#f08a4b"], [1, "#b3441f"]]);
  grad("hz-sunglow", "radialGradient", {}, [[0, "#ffe9a8", 0.55], [0.45, "#ffd36b", 0.16], [1, "#ffd36b", 0]]);
  grad("hz-redglow", "radialGradient", {}, [[0, "#ff5a36", 0.7], [1, "#ff5a36", 0]]);
  grad("hz-irglow", "linearGradient", { x1: 0, x2: 1, y1: 0, y2: 0 }, [[0, "#c8321e", 0.85], [1, "#c8321e", 0]]);
  grad("hz-cone", "linearGradient", { x1: 0, x2: 0, y1: 0, y2: 1 }, [[0, "#ffd36b", 0.45], [1, "#ffd36b", 0.16]]);
  var hatch = el("pattern", { id: "hz-hatch", width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
  el("line", { x1: 0, y1: 0, x2: 0, y2: 7, stroke: "#6f95d6", "stroke-width": 2, "stroke-opacity": 0.55 }, hatch);
  var pclip = el("clipPath", { id: "hz-pclip" }, defs);
  el("rect", { x: PX, y: PY, width: PW, height: PH, rx: 4 }, pclip);
  var wclip = el("clipPath", { id: "hz-wclip" }, defs);
  var wipeRect = el("rect", { x: PX, y: PY, width: 0, height: PH }, wclip);
  var sclip = el("clipPath", { id: "hz-sclip" }, defs);
  var seenRect = el("rect", { x: X0 - 2, y: 0, width: 0, height: 420 }, sclip);

  /* icon + label, centred on (0, 0); laid out again once the web font is in */
  var labels = [];
  function iconLabel(parent, icon, text, color, size) {
    var g = el("g", {}, parent), ic = el("g", {}, g);
    icon(ic, color);
    var tx = txt(text, { y: size * 0.36, fill: color, "font-size": size, "font-weight": 500, class: "lb" }, g);
    labels.push({ ic: ic, tx: tx, w: 26 });
    return g;
  }
  function layoutLabels() {
    labels.forEach(function (o) {
      var tw = 0;
      try { tw = o.tx.getComputedTextLength(); } catch (e) { tw = o.tx.textContent.length * 9; }
      var x0 = -(o.w + 8 + tw) / 2;
      o.ic.setAttribute("transform", "translate(" + f1(x0 + o.w / 2) + ",0)");
      o.tx.setAttribute("x", f1(x0 + o.w + 8));
    });
  }
  function eye(g, c) {
    el("path", { d: "M-13 0Q0-10.5 13 0Q0 10.5-13 0Z", fill: "none", stroke: c, "stroke-width": 1.7, "stroke-linejoin": "round" }, g);
    el("circle", { r: 4.3, fill: "none", stroke: c, "stroke-width": 1.7 }, g);
    el("circle", { r: 1.8, fill: c }, g);
  }
  function camera(lens) {
    return function (g, c) {
      el("rect", { x: -6, y: -11.5, width: 9, height: 4, rx: 1, fill: c }, g);
      el("rect", { x: -12, y: -8, width: 24, height: 16, rx: 3, fill: "none", stroke: c, "stroke-width": 1.7 }, g);
      el("circle", { r: 4.6, fill: lens || "none", stroke: c, "stroke-width": 1.7 }, g);
    };
  }

  /* ---------- Act I: Herschel's experiment ---------- */
  var g1 = el("g", {});
  txt("1800", { x: 26, y: 50, class: "hz-year" }, g1);
  var SUN = [84, 120], ENTRY = [242, 212], EXIT = [282, 212], TABLE = 300;
  el("circle", { cx: SUN[0], cy: SUN[1], r: 78, fill: "url(#hz-sunglow)" }, g1);
  el("circle", { cx: SUN[0], cy: SUN[1], r: 19, fill: "#ffe7a3" }, g1);
  var bl = seg(SUN[0], SUN[1], ENTRY[0], ENTRY[1]), b0 = [SUN[0] + (ENTRY[0] - SUN[0]) * 24 / bl, SUN[1] + (ENTRY[1] - SUN[1]) * 24 / bl];
  var beamLen = seg(b0[0], b0[1], ENTRY[0], ENTRY[1]);
  var beam = el("line", { x1: f1(b0[0]), y1: f1(b0[1]), x2: ENTRY[0], y2: ENTRY[1], stroke: "#fff3d2", "stroke-width": 6,
    "stroke-linecap": "round", "stroke-dasharray": f1(beamLen) + " " + f1(beamLen + 2) }, g1);
  var inner = el("line", { x1: ENTRY[0], y1: ENTRY[1], x2: EXIT[0], y2: EXIT[1], stroke: "#fff3d2", "stroke-width": 4, "stroke-opacity": 0.55 }, g1);
  var fan = el("g", {}, g1), irFan = el("g", {}, g1);
  for (l = 0.4; l < 0.6999; l += 0.0125) {
    el("polygon", { points: EXIT.join(",") + " " + f1(xa(l, 0)) + "," + TABLE + " " + f1(xa(l + 0.0125, 0) + 0.6) + "," + TABLE,
      fill: wl(l + 0.00625), "fill-opacity": 0.3 }, fan);
  }
  el("polygon", { points: EXIT.join(",") + " " + f1(xa(0.7, 0)) + "," + TABLE + " " + f1(xa(0.85, 0)) + "," + TABLE,
    fill: "#d2462c", "fill-opacity": 0.1, stroke: "#e8684a", "stroke-opacity": 0.6, "stroke-width": 1.2, "stroke-dasharray": "4 5" }, irFan);
  el("polygon", { points: "222,252 262,172 302,252", fill: "#cfe0ff", "fill-opacity": 0.1, stroke: "#c9d3e0", "stroke-width": 1.6, "stroke-linejoin": "round" }, g1);
  el("rect", { x: 350, y: 304, width: 550, height: 9, fill: "#2a2a2b" }, g1);
  el("line", { x1: 350, x2: 900, y1: 304.5, y2: 304.5, stroke: "#4b4c4f", "stroke-width": 1 }, g1);
  var irBulbGlow = el("circle", { cx: f1(xa(0.78, 0)), cy: 298, r: 26, fill: "url(#hz-redglow)" }, g1);
  var TH = [{ l: 0.47, rise: 14, d: 0 }, { l: 0.655, rise: 36, d: 0.05 }, { l: 0.78, rise: 64, d: 0.15 }];
  TH.forEach(function (th) {
    var x = xa(th.l, 0), g = el("g", {}, g1);
    el("rect", { x: f1(x - 5.5), y: 164, width: 11, height: 132, rx: 5.5, fill: "#222223", stroke: "#8d8f93", "stroke-width": 1.3 }, g);
    for (var y = 184; y <= 264; y += 16) el("line", { x1: f1(x + 5.5), x2: f1(x + 9.5), y1: y, y2: y, stroke: "#5d5f63", "stroke-width": 1.2 }, g);
    th.liquid = el("rect", { x: f1(x - 2.2), width: 4.4, rx: 2.2, fill: "#ec5a3c" }, g);
    el("circle", { cx: f1(x), cy: 298, r: 7.5, fill: "#0e0e0f", stroke: "#8d8f93", "stroke-width": 1.3 }, g);
    th.g = g;
  });
  var qIR = txt("?", { x: f1(xa(0.78, 0)), y: 150, "text-anchor": "middle", fill: "#a4a5a8", "font-size": 24, "font-weight": 500, class: "lb" }, g1);
  var irLbl = txt("infrared", { x: f1(xa(0.78, 0)), y: 150, "text-anchor": "middle", fill: "#ff7a59", "font-size": 21, "font-weight": 500, class: "lb" }, g1);

  /* ---------- shared: the spectrum band, which becomes the wavelength axis, and the bracket above it ---------- */
  var gS = el("g", {});
  var visR = el("rect", { fill: "url(#hz-vis)" }, gS);
  var irR = el("rect", { fill: "url(#hz-irglow)" }, gS);
  var nirR = el("rect", { fill: "#7a5bb8" }, gS);
  var swirR = el("rect", { fill: "#4a74b5" }, gS);
  var gTicks = el("g", {}, gS);
  [["VIS", 0.55], ["NIR", 0.8], ["SWIR", 1.7]].forEach(function (b) {
    txt(b[0], { x: f1(xa(b[1], 1)), y: 352, "text-anchor": "middle", fill: "#fff", "font-size": 14, "font-weight": 700, "letter-spacing": "0.06em", class: "lb-band",
      stroke: "#1c1c1c", "stroke-opacity": 0.45, "stroke-width": 3, "paint-order": "stroke" }, gTicks);
  });
  [[0.4, "0.4"], [0.7, "0.7"], [0.9, "0.9"], [2.5, "2.5 µm"]].forEach(function (k) {
    var x = xa(k[0], 1);
    el("line", { x1: f1(x), x2: f1(x), y1: 358, y2: 364, stroke: "#6b6d71", "stroke-width": 1.2 }, gTicks);
    txt(k[1], { x: f1(x), y: 381, "text-anchor": "middle", fill: "#a4a5a8", "font-size": 15, class: "lb-tick" }, gTicks);
  });
  var brk = el("path", { fill: "none", stroke: "#cfd0d3", "stroke-width": 1.5, "stroke-linejoin": "round" }, gS);
  var eyeLbl = iconLabel(gS, eye, "our eyes", "#e9e9ea", 19);
  var camLbl = iconLabel(gS, camera(), "silicon camera", "#e9e9ea", 19);
  var gBeyond = el("g", {}, gS);
  el("path", { d: "M" + f1(xa(0.9, 1) + 6) + " 112V104H" + f1(xa(2.5, 1)) + "V112", fill: "none", stroke: "#7d7f84", "stroke-width": 1.5, "stroke-dasharray": "5 5" }, gBeyond);
  txt("beyond the camera", { x: f1((xa(0.9, 1) + xa(2.5, 1)) / 2), y: 94, "text-anchor": "middle", fill: "#a4a5a8", "font-size": 19, class: "lb" }, gBeyond);

  /* ---------- Act II: the energy balance ---------- */
  var g2 = el("g", {});
  txt("Today", { x: 26, y: 50, class: "hz-year" }, g2);
  var cone = el("polygon", { points: "145,57 187,57 " + (PX + PW) + "," + (PY + 4) + " " + PX + "," + (PY + 4),
    fill: "url(#hz-cone)" }, g2);                           // lamp -> top edge of the painting (drawn behind it)
  el("line", { x1: 166, y1: 0, x2: 166, y2: 27, stroke: "#6b6d71", "stroke-width": 2.5 }, g2);
  el("path", { d: "M151 26H181L189 54H143Z", fill: "#3b3c3f", stroke: "#7d7f84", "stroke-width": 1.2, "stroke-linejoin": "round" }, g2);
  var mouth = el("ellipse", { cx: 166, cy: 55, rx: 23, ry: 3.6, fill: "#ffd77a" }, g2);
  var gP = el("g", { "clip-path": "url(#hz-pclip)" }, g2);
  var box = { x: PX, y: PY, width: PW, height: PH };
  img(SCENE + "rgb.webp", box, gP);
  var nirI = img(SCENE + "nir.webp", box, gP);
  var gHeat = el("g", {}, gP);
  var heat = HEAT_T.map(function (_, k) { return img(ANIM + "heat_" + k + ".webp", box, gHeat); });
  var rgb2 = img(SCENE + "rgb.webp", box, gP);
  var oursI = img(SCENE + "ours.webp", Object.assign({ "clip-path": "url(#hz-wclip)" }, box), gP);
  var dim = el("rect", Object.assign({ fill: "#000" }, box), gP);
  el("rect", { x: PX, y: PY, width: PW, height: PH, rx: 4, fill: "none", stroke: "#fff", "stroke-opacity": 0.12 }, g2);
  var halo = el("rect", { x: PX - 3, y: PY - 3, width: PW + 6, height: PH + 6, rx: 6, fill: "none", stroke: "#6f95d6", "stroke-width": 2.5 }, g2);
  var wipeLine = el("line", { y1: PY - 5, y2: PY + PH + 5, stroke: "#fff", "stroke-width": 2 }, g2);
  var pLbl = txt("", { x: PX + PW / 2, y: PY + PH + 31, "text-anchor": "middle", "font-size": 17, "font-weight": 500, class: "lb" }, g2);

  el("line", { x1: X0, x2: X1, y1: BASE + 0.5, y2: BASE + 0.5, stroke: "#4a4a4c", "stroke-width": 1 }, g2);
  var incA = el("path", { d: area(0, N, fI, f0), fill: "#e3a21a", "fill-opacity": 0.1 }, g2);
  var absA = el("path", { d: area(0, N, fA, f0), fill: "url(#hz-abs)" }, g2);
  var seenA = el("path", { d: area(0, CUT, fI, fA), fill: "url(#hz-seen)", "clip-path": "url(#hz-sclip)" }, g2);
  var unseenD = area(CUT, N, fI, fA);
  var hatchA = el("path", { d: unseenD, fill: "url(#hz-hatch)", stroke: "#6f95d6", "stroke-width": 1.3, "stroke-dasharray": "4 4" }, g2);
  var unseenA = el("path", { d: unseenD, fill: "#4a74b5" }, g2);
  var incL = el("path", { d: curve(0, N, fI), fill: "none", stroke: "#e3a21a", "stroke-width": 2.6, "stroke-linejoin": "round",
    "stroke-dasharray": f1(incLen) + " " + f1(incLen + 2) }, g2);
  function mid(j, f, g) { return (yv(f(j)) + yv(g(j))) / 2; }
  var jInc = 135, jSeen = 40, jAbs = 85, jUn = 115;            // 1.75, 0.8, 1.25, 1.55 um
  var incLbl = txt("incident", { x: f1(xa(L[jInc], 1) + 6), y: f1(yv(I[jInc]) - 12), fill: "#f0b43a", "font-size": 19, "font-weight": 500, class: "lb" }, g2);
  /* "seen" sits inside its band (under the incident curve, above the absorbed one), like "unseen": the box of the word
     (SW x SH, baseline at its bottom) nearest the VIS / NIR boundary that fits between the two curves */
  var SW = 48, SH = 16, sx = xa(0.7, 1), sy = 0, best = 1e9;      // (sized for the phone font too)
  function band(x) {                                         // the band's top and bottom (y) at x
    var j = Math.max(0, Math.min(N, Math.round((x - X0) / ((X1 - X0) / 2.1) / 0.01)));
    return [yv(I[j]), yv(fA(j))];
  }
  for (var cx = xa(0.6, 1); cx <= xa(0.88, 1); cx += 1) {
    var top = -1e9, bot = 1e9;
    for (var x = cx - SW / 2; x <= cx + SW / 2; x += 1) { var b = band(x); top = Math.max(top, b[0]); bot = Math.min(bot, b[1]); }
    if (bot - top < SH + 8) continue;
    var cost = Math.abs(cx - xa(0.74, 1));                  // just right of the VIS / NIR boundary (user)
    if (cost < best) { best = cost; sx = cx; sy = top + SH + 0.3 * (bot - top - SH); }   // in the upper part of the band
  }
  var VNIR_TXT = [[0, "#6fb0ff"], [0.18, "#5fd38a"], [0.33, "#ffd84d"], [0.47, "#ff7a5a"], [0.6, "#b39cf0"], [1, "#b39cf0"]];
  var seenLbl = txt("seen", { x: f1(sx), y: f1(sy - 1.5), "text-anchor": "middle", fill: "#fff", "font-size": 17, "font-weight": 700,
    class: "lb-seen" }, g2);                                 // plain white, like "unseen" (user)
  jAbs = Math.round(((sx + xa(L[jUn], 1)) / 2 - X0) / ((X1 - X0) / 2.1) / 0.01);   // midway between "seen" and "unseen" (user)
  var absLbl = txt("absorbed", { x: f1(xa(L[jAbs], 1)), y: f1(mid(jAbs, fA, f0) + 6), "text-anchor": "middle", fill: "#fff", "font-size": 17, "font-weight": 700, class: "lb" }, g2);
  var qLbl = txt("?", { x: f1(xa(L[jUn], 1)), y: f1(mid(jUn, fI, fA) + 9), "text-anchor": "middle", fill: "#8fb0e6", "font-size": 26, "font-weight": 500, class: "lb" }, g2);
  var unLbl = txt("unseen", { x: f1(xa(L[jUn], 1)), y: f1(mid(jUn, fI, fA) + 6), "text-anchor": "middle", fill: "#fff", "font-size": 17, "font-weight": 700, class: "lb" }, g2);
  var eq = txt("", { x: f1((X0 + X1) / 2), y: 46, "text-anchor": "middle", "font-size": 22, "font-weight": 500, class: "lb" }, g2);
  [["unseen", "#8fb0e6"], [" = ", "#e9e9ea"], ["incident", "#f0b43a"], [" − ", "#e9e9ea"], ["seen", "url(#hz-eq-seen)"],
   [" − ", "#e9e9ea"], ["absorbed", "#f08a5b"]].forEach(function (p) {
    var s = el("tspan", { fill: p[1] }, eq); s.textContent = p[0];
  });

  var eqSeen = grad("hz-eq-seen", "linearGradient", { gradientUnits: "userSpaceOnUse", x1: 0, x2: 1, y1: 0, y2: 0 }, VNIR_TXT);
  function layoutEq() {                                      // the equation's "seen": the same VIS-to-NIR lettering
    var i0 = eq.textContent.indexOf("seen", eq.textContent.indexOf("\u2212"));
    try {
      eqSeen.setAttribute("x1", f1(eq.getStartPositionOfChar(i0).x));
      eqSeen.setAttribute("x2", f1(eq.getEndPositionOfChar(i0 + 3).x));
    } catch (e) { /* not laid out yet */ }
  }
  function layoutAll() { layoutLabels(); layoutEq(); }
  layoutAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutAll);
  if (window.matchMedia) {                                  // the labels grow on phones (style.css)
    var mq = window.matchMedia("(max-width: 560px)");
    if (mq.addEventListener) mq.addEventListener("change", layoutAll); else if (mq.addListener) mq.addListener(layoutAll);
  }

  /* ---------- render(t) ---------- */
  function heatFrame(tau) {                                  // tau (s) -> fractional frame index
    for (var k = 1; k < HEAT_T.length; k++) if (tau <= HEAT_T[k]) return k - 1 + (tau - HEAT_T[k - 1]) / (HEAT_T[k] - HEAT_T[k - 1]);
    return HEAT_T.length - 1;
  }
  var capIdx = -1, lblState = "";
  function render(T) {                                       // T: page time; t: the drawing's time
    var t = warp(T);
    var out = 1 - ramp(t, 19.2, 19.8);                       // the loop's fade-out

    /* Act I */
    op(g1, ramp(t, 0, 0.5) * (1 - ramp(t, 6.3, 6.9)));
    beam.setAttribute("stroke-dashoffset", f1(beamLen * (1 - lin(t, 0.4, 1.1))));
    op(inner, ramp(t, 1.0, 1.2));
    var fs = ramp(t, 1.1, 1.8);
    fan.setAttribute("transform", "translate(" + EXIT[0] + "," + EXIT[1] + ") scale(" + Math.max(fs, 0.001).toFixed(3) + ") translate(" + -EXIT[0] + "," + -EXIT[1] + ")");
    op(fan, fs);
    var ir = ramp(t, 4.4, 5.0);
    op(irFan, ir); op(irBulbGlow, ir);
    TH.forEach(function (th, k) {
      var a = ramp(t, 1.8 + 0.1 * k, 2.2 + 0.1 * k);
      op(th.g, a);
      th.g.setAttribute("transform", "translate(0," + f1(-10 * (1 - a)) + ")");
      var h = 18 + th.rise * ease(lin(t, 2.5 + th.d, 4.6 + 2 * th.d));
      th.liquid.setAttribute("y", f1(296 - h)); th.liquid.setAttribute("height", f1(h));
    });
    op(qIR, ramp(t, 2.2, 2.6) * (1 - ramp(t, 4.35, 4.6)));
    op(irLbl, ir);

    /* the band: Herschel's spectrum on the table -> the 0.4-2.5 um axis */
    var s = ramp(t, 6.6, 7.9);
    op(gS, ramp(t, 1.5, 1.9) * out);
    var by = lerp(296, 336, s), bh = lerp(8, 22, s);
    function rect(e, l0, l1) {
      var x0 = xa(l0, s), x1 = xa(l1, s);
      e.setAttribute("x", f1(x0)); e.setAttribute("width", f1(Math.max(0, x1 - x0)));
      e.setAttribute("y", f1(by)); e.setAttribute("height", f1(bh));
    }
    rect(visR, 0.4, 0.7); rect(irR, 0.7, 0.85); rect(nirR, 0.7, 0.9); rect(swirR, 0.9, 2.5);
    op(irR, ir * (1 - ramp(t, 6.4, 6.9)));
    op(nirR, ramp(t, 7.0, 7.9)); op(swirR, ramp(t, 7.0, 7.9));
    op(gTicks, ramp(t, 7.5, 8.0));
    var lEnd = lerp(0.7, 0.9, s), by2 = lerp(138, 104, s), bx0 = xa(0.4, s), bx1 = xa(lEnd, s);
    brk.setAttribute("d", "M" + f1(bx0) + " " + f1(by2 + 8) + "V" + f1(by2) + "H" + f1(bx1) + "V" + f1(by2 + 8));
    op(brk, ramp(t, 1.8, 2.3));
    var lc = "translate(" + f1((bx0 + bx1) / 2) + "," + f1(by2 - 17) + ")";
    eyeLbl.setAttribute("transform", lc); camLbl.setAttribute("transform", lc);
    op(eyeLbl, ramp(t, 1.8, 2.3) * (1 - ramp(t, 6.6, 7.1)));
    op(camLbl, ramp(t, 7.3, 7.9));
    op(gBeyond, ramp(t, 7.5, 8.1));

    /* Act II */
    op(g2, ramp(t, 7.9, 8.5) * out);
    var on = ramp(t, 8.6, 9.0);
    op(cone, on); op(mouth, 0.25 + 0.75 * on);
    op(dim, 0.8 * (1 - ramp(t, 8.6, 9.2)));
    incL.setAttribute("stroke-dashoffset", f1(incLen * (1 - lin(t, 8.7, 9.7))));
    op(incA, ramp(t, 9.2, 9.8)); op(incLbl, ramp(t, 9.3, 9.7));
    seenRect.setAttribute("width", f1((xa(0.9, 1) - X0 + 4) * ramp(t, 9.9, 11.0)));
    op(seenLbl, ramp(t, 10.6, 11.0));
    op(nirI, ramp(t, 10.4, 10.8));
    op(gHeat, ramp(t, 11.3, 11.6));
    var tau = 10 * lin(t, 11.5, 13.9), fr = heatFrame(tau), k0 = Math.floor(fr);
    heat.forEach(function (h, k) { op(h, k <= k0 ? 1 : k === k0 + 1 ? fr - k0 : 0); });
    var ka = ramp(t, 11.6, 13.8);
    absA.setAttribute("transform", "translate(0," + BASE + ") scale(1," + Math.max(ka, 0.001).toFixed(3) + ") translate(0," + -BASE + ")");
    op(absA, ka > 0.001 ? 1 : 0);
    op(absLbl, ramp(t, 12.9, 13.4));
    op(rgb2, ramp(t, 14.2, 14.6));
    op(eq, ramp(t, 14.2, 14.7));
    op(hatchA, ramp(t, 14.0, 14.4) * (1 - ramp(t, 14.9, 15.4)));
    op(qLbl, ramp(t, 14.0, 14.4) * (1 - ramp(t, 14.8, 15.1)));
    op(unseenA, ramp(t, 14.7, 15.4)); op(unLbl, ramp(t, 15.0, 15.4));
    var w = ramp(t, 15.6, 16.8);
    wipeRect.setAttribute("width", f1(PW * w));
    wipeLine.setAttribute("x1", f1(PX + PW * w)); wipeLine.setAttribute("x2", f1(PX + PW * w));
    op(wipeLine, ramp(t, 15.55, 15.7) * (1 - ramp(t, 16.65, 16.85)));
    op(halo, ramp(t, 16.6, 17.1));

    /* the painting's label: which camera, which band */
    var st = t < 8.6 ? "" : t < 10.6 ? "vis" : t < 11.5 ? "nir" : t < 14.3 ? "th" : t < 15.9 ? "vis" : "swir";
    var lbl = st === "th" ? "th" + f1(tau) : st;
    if (lbl !== lblState) {
      lblState = lbl;
      pLbl.textContent = st === "vis" ? "silicon camera · VIS" : st === "nir" ? "silicon camera · NIR"
        : st === "th" ? "thermal camera · " + tau.toFixed(1) + " s" : st === "swir" ? "our SWIR" : "";
      pLbl.setAttribute("fill", st === "th" ? "#f59a68" : st === "swir" ? "#8fb0e6" : "#e9e9ea");
    }

    /* caption and progress */
    var c = 0;
    for (var q = 0; q < CAPS.length; q++) if (T >= CAPS[q][0]) c = q;
    if (c !== capIdx) {
      capIdx = c;
      setCap(CAPS[c][1]);
      cap.classList.remove("hz-in"); void cap.offsetWidth; cap.classList.add("hz-in");
    }
    segs.forEach(function (b, k) {
      var a = ACTS[k], p = clamp((T - a.t0) / (a.t1 - a.t0));
      b.fill.style.transform = "scaleX(" + p.toFixed(4) + ")";
      if ((T >= a.t0 && T < a.t1) !== b.cur) { b.cur = !b.cur; b.el.setAttribute("aria-current", b.cur ? "step" : "false"); }
      if (b.cur) b.knob.style.left = (100 * p).toFixed(2) + "%";
    });
    var left = Math.max(0, Math.ceil((END - T) / rate - 1e-6));   // the time left at this speed, m:ss
    var txt = Math.floor(left / 60) + ":" + ("0" + left % 60).slice(-2);
    if (txt !== clockTxt) { clockTxt = txt; clock.textContent = txt; }
    var sec = Math.floor(T);
    if (sec !== scrubSec) {                                  // the slider's value, once a second
      scrubSec = sec;
      var act = T < TODAY ? ACTS[0] : ACTS[1];
      scrub.setAttribute("aria-valuenow", sec);
      scrub.setAttribute("aria-valuetext", act.name + act.more + ", " + sec + " of " + Math.round(END) + " s");
    }
  }

  /* ---------- controls: play / pause, narration on / off, the two acts as a timeline to scrub ----------
     Narration is on by default (user, 11-28) and loops with the animation; while it plays, the audio is the clock.
     Browsers refuse sound before the visitor's first click, tap or key press on the page: the animation then plays
     muted, the button reads "Tap for sound", and that first gesture (anywhere) starts the voice at the current line. */
  var T = 0, wanted = true, visible = false, playing = false, last = 0, raf = 0, scrubbing = false, resume = false, scrubSec = -1;
  var RATES = [1, 1.25, 1.5, 2], rate = 1, spdBtn = fig.querySelector(".hz-speed");   // playback speed (user, 11-28)
  var sndBtn = fig.querySelector(".hz-sound"), sndLbl = sndBtn && sndBtn.querySelector("span");
  var audio = null, soundOn = false, blocked = false;
  if (NAR && sndBtn) {
    audio = new Audio();
    audio.preload = "none"; audio.src = NAR.audio; audio.loop = true;
    soundOn = true;
  } else if (sndBtn) sndBtn.hidden = true;
  function mark() {
    if (!sndBtn) return;
    sndBtn.classList.toggle("on", soundOn && !blocked);
    sndBtn.classList.toggle("blocked", soundOn && blocked);
    sndBtn.setAttribute("aria-pressed", soundOn && !blocked ? "true" : "false");
    sndLbl.textContent = soundOn && blocked ? "Tap for sound" : "Narration";
  }
  function lineStart(x) { var c = 0; for (var q = 0; q < CAPS.length; q++) if (x >= CAPS[q][0]) c = CAPS[q][0]; return c; }
  var unlockedAt = 0;
  function unlock(e) {                                       // the visitor's first gesture lets the voice start
    if (sndBtn && sndBtn.contains(e.target)) return;         // (the button handles its own click)
    document.removeEventListener("pointerdown", unlock, true);
    document.removeEventListener("keydown", unlock, true);
    if (soundOn && blocked) {
      blocked = false; mark(); unlockedAt = Date.now(); showFlash(true);
      if (playing) { T = lineStart(T); playAudio(); }
    }
  }
  /* tapping the animation itself mutes / unmutes the narration (user, 11-28), with a brief speaker icon over it */
  var SPK = '<path class="spk" d="M3.5 9.5h3.8L12 5.5v13l-4.7-4H3.5z"/>';
  var flash = document.createElement("div");
  flash.className = "hz-flash"; flash.setAttribute("aria-hidden", "true"); flash.appendChild(document.createElement("span"));
  fig.appendChild(flash);
  function showFlash(on) {
    flash.firstChild.innerHTML = '<svg viewBox="0 0 24 24">' + SPK + (on ? '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>'
                                                                    : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>') + '</svg>';
    flash.classList.remove("show"); void flash.offsetWidth; flash.classList.add("show");
  }
  function playAudio() {
    audio.currentTime = T;
    audio.playbackRate = rate;
    var q = audio.play();
    if (q) q.then(function () { if (blocked) { blocked = false; mark(); } }).catch(function () {
      if (!soundOn) return;
      blocked = true; mark();
      document.addEventListener("pointerdown", unlock, true);
      document.addEventListener("keydown", unlock, true);
    });
  }
  function setSound(on) { soundOn = on; blocked = false; if (!on && audio) audio.pause(); mark(); }
  function voiced() { return soundOn && !blocked; }
  function seek(x) { T = x; if (voiced() && !audio.paused) audio.currentTime = x; render(T); }
  /* the timeline: both acts side by side (widths by duration); click or drag anywhere to pick that moment */
  var scrub = document.createElement("div");
  scrub.className = "hz-scrub"; scrub.tabIndex = 0;
  scrub.setAttribute("role", "slider"); scrub.setAttribute("aria-label", "Animation timeline");
  scrub.setAttribute("aria-valuemin", "0"); scrub.setAttribute("aria-valuemax", String(Math.round(END)));
  bar.appendChild(scrub);
  var segs = ACTS.map(function (a) {
    var b = document.createElement("span");
    b.className = "hz-seg"; b.style.flexGrow = (a.t1 - a.t0).toFixed(2);
    b.innerHTML = '<span class="hz-seg-name"></span><span class="hz-track"><span class="hz-fill"></span><span class="hz-knob"></span></span>';
    var nm = b.querySelector(".hz-seg-name"), more = document.createElement("span");
    nm.textContent = a.name; more.className = "hz-more"; more.textContent = a.more; nm.appendChild(more);
    scrub.appendChild(b);
    return { el: b, fill: b.querySelector(".hz-fill"), knob: b.querySelector(".hz-knob"), cur: null };
  });
  function timeAt(x) {                                       // client x -> page time, across both segments
    for (var k = 0; k < segs.length; k++) {
      var r = segs[k].el.getBoundingClientRect(), a = ACTS[k];
      if (x < r.right || k === segs.length - 1) {
        if (x < r.left) x = r.left;                          // the gap between the two: the start of the next act
        return Math.min(END - 0.02, a.t0 + (a.t1 - a.t0) * clamp((x - r.left) / r.width));
      }
    }
    return 0;
  }
  // next to the timeline: the time left (user, 12-07), "1:00" at the start; the slider itself tells screen readers
  var clock = document.createElement("span"), clockTxt = "";
  clock.className = "hz-time"; clock.setAttribute("aria-hidden", "true");
  bar.appendChild(clock);
  // at the right end: replay from 1800, and skip to the finished frame (paused; the play button goes on from there)
  if (window.ctlButtons) bar.appendChild(ctlButtons(function () {
    wanted = true; T = 0;
    if (voiced() && !audio.paused) audio.currentTime = 0;
    render(T); update();
  }, function () {
    wanted = false; update();
    T = END - 2.5; render(T);
  }));
  scrub.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    scrubbing = true; scrub.classList.add("drag");
    try { scrub.setPointerCapture(e.pointerId); } catch (err) {}
    resume = !!(audio && !audio.paused);
    if (resume) audio.pause();                               // the voice waits until the pick is made
    T = timeAt(e.clientX); render(T);
  });
  scrub.addEventListener("pointermove", function (e) { if (scrubbing) { T = timeAt(e.clientX); render(T); } });
  function endScrub() {
    if (!scrubbing) return;
    scrubbing = false; scrub.classList.remove("drag");
    if (resume && voiced() && playing) { audio.currentTime = T; var q = audio.play(); if (q) q.catch(function () {}); }
  }
  scrub.addEventListener("pointerup", endScrub);
  scrub.addEventListener("pointercancel", endScrub);
  scrub.addEventListener("keydown", function (e) {           // arrows: 1 s (Shift: 5 s); Home / End; PageUp / Down: the acts
    var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], x = null;
    if (d) x = T + d * (e.shiftKey ? 5 : 1);
    else if (e.key === "Home" || e.key === "PageUp") x = e.key === "Home" || T < TODAY + 0.5 ? 0 : TODAY;
    else if (e.key === "End" || e.key === "PageDown") x = e.key === "End" ? END - 0.02 : (T < TODAY ? TODAY : END - 0.02);
    if (x == null) return;
    e.preventDefault();
    seek(Math.max(0, Math.min(END - 0.02, x)));
  });
  function frame(now) {
    raf = 0;
    if (!playing) return;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (scrubbing) { /* the pointer sets T */ }
    else if (voiced() && !audio.paused) T = audio.currentTime;   // the voice is the clock (it holds while the audio loads)
    else T += dt * rate;
    if (T >= END) T -= END;
    render(T);
    raf = requestAnimationFrame(frame);
  }
  function update() {
    var p = wanted && visible && !document.hidden;           // also silent while the tab is hidden
    playBtn.classList.toggle("paused", !wanted);
    playBtn.setAttribute("aria-label", wanted ? "Pause the animation" : "Play the animation");
    if (voiced()) { if (p) { if (audio.paused) playAudio(); } else audio.pause(); }
    if (p === playing) return;
    playing = p; last = 0;
    if (p && !raf) raf = requestAnimationFrame(frame);
  }
  playBtn.addEventListener("click", function () { wanted = !wanted; update(); });
  if (sndBtn) sndBtn.addEventListener("click", function () {
    if (voiced()) { setSound(false); return; }              // on -> off
    var fresh = !soundOn;                                    // off -> on: from the start; "Tap for sound": this line
    setSound(true); wanted = true;
    T = fresh ? 0 : lineStart(T); render(T);
    playAudio(); update();
  });
  document.addEventListener("visibilitychange", update);
  if (spdBtn) spdBtn.addEventListener("click", function () {   // 1x -> 1.25x -> 1.5x -> 2x -> 1x: animation and voice together
    rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    spdBtn.textContent = rate + "\u00d7";
    spdBtn.setAttribute("aria-label", "Playback speed " + rate + "x");
    spdBtn.classList.toggle("fast", rate !== 1);
    if (audio) { audio.preservesPitch = true; audio.defaultPlaybackRate = rate; audio.playbackRate = rate; }   // the voice keeps its pitch
  });
  if (audio) {
    svg.classList.add("tappable");
    svg.addEventListener("click", function () {
      if (Date.now() - unlockedAt < 800) return;            // that tap was the one that let the voice start
      if (voiced()) { setSound(false); showFlash(false); return; }
      setSound(true); wanted = true;                         // on again, from the start of the current line
      T = lineStart(T); render(T); playAudio(); update(); showFlash(true);
    });
  }

  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { wanted = false; T = END - 2.5; }
  mark();
  render(T);
  if (window.onFullView) {                                  // starts only once the whole animation is on screen
    onFullView(svg, function (on) { visible = on; update(); },
               function () { if (audio && audio.preload === "none") audio.preload = "auto"; });   // fetch the voice early
  } else { visible = true; }
  update();

  /* a caption as clauses: on wide screens it breaks only between them (style.css .cl), so each line reads on its own;
     typeset.js keeps short words with the next one (user, 11-28: breaks at the best place) */
  function setCap(s) {
    cap.textContent = "";
    var cl = s.match(/[^,:;]+(?:[,:;]\s*|$)/g) || [s];
    cl.forEach(function (c, i) {
      var sp = document.createElement("span"); sp.textContent = c.trim(); cap.appendChild(sp);
      sp.className = sp.textContent.length <= 40 ? "nw" : "cl";   // a short clause stays on one line on phones too
      if (i < cl.length - 1) cap.appendChild(document.createTextNode(" "));
    });
    if (window.typeset) window.typeset(cap);
  }

  /* for screenshots: herschelSeek(T) draws the frame at T seconds (page time) and pauses */
  window.herschelSeek = function (x) { setSound(false); wanted = false; update(); T = x; render(T); };
})();
