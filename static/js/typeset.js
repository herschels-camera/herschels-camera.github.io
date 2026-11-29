/* Herschel's Camera project page: line breaks that read well (user, 11-28: "the last row is not too short and the
   semantic is best separated").
   typeset(el) rewrites el's text so that the browser can only break where a reader would pause:
     - an article, a short preposition or only / not (a, the, of, to, in, at, by) never ends a line: it goes down with the next
       word (only these few, so a paragraph takes no more lines than before);
     - a number never parts from its unit (0.9 µm, 10 s); an operator stays on the line of the term before it
       (light ≈ / lamp), and E = hc/λ stays whole;
     - a hyphenated word (light-to-heat) is never broken at its hyphens, nor a term of the page (TERMS);
     - the last two words of a block stay together when short (no single short word on the last line).
   style.css then sets text-wrap: balance (titles, captions, short texts) or pretty (paragraphs), so the browser picks
   the most even of the breaks that are left. Runs once on the page; herschel.js and main.js call it again on the
   text they swap in (captions, step texts, scene descriptions). */
(function () {
  var NB = "\u00a0";
  var SHORT = new RegExp("(^|[\\s\\u00a0(\\u201c\"])(a|an|the|of|to|in|at|by|only|not|e\\.g\\.,) +(?=\\S|$)", "gi");   // (few: no extra lines)
  var UNIT = /(\d) (\u00b5m|nm|s|K|px|%|fps|FPS|bit)(?![\w])/g;
  var OPER = / ([\u2248\u00d7\u2212+]) /g, EQ = / = /g;
  var HYPH = /[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g;
  var SKIP = "script, style, pre, code, svg, textarea, .nw, .no-typeset";
  var BLOCKS = "p, h1, h2, h3, figcaption, li, summary, .seq-step strong, .t-sub, .t-name";
  // terms of the page that are never split across lines
  var TERMS = ["light-to-heat transient", "near infrared", "shortwave infrared", "thermal camera", "thermal video",
               "silicon sensor", "halogen lamp", "VNIR camera", "VNIR images", "SWIR image",
               "initial heating rates?", "blue paint", "spectral response", "material properties",
               "lamp spectrum", "absorbed light", "incident light", "reflected light", "photometric stereo", "intrinsic images", "closed form", "energy balancing", "William Herschel", "warmed up"]
    .map(function (t) { return new RegExp("\\b" + t.replace(/ /g, "[ \\u00a0]+") + "\\b", "gi"); });

  function glue(s) {
    var prev;
    do { prev = s; s = s.replace(SHORT, "$1$2" + NB); } while (s !== prev);   // repeat: "to the light" glues twice
    TERMS.forEach(function (re) { s = s.replace(re, function (m) { return m.replace(/ +/g, NB); }); });
    s = s.replace(/ (\([A-Z]{2,6}\))/g, NB + "$1");                    // near infrared (VNIR)
    return s.replace(UNIT, "$1" + NB + "$2").replace(OPER, NB + "$1 ").replace(EQ, NB + "=" + NB);
  }

  function textNodes(root) {
    var out = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = tw.nextNode())) if (!(n.parentElement && n.parentElement.closest(SKIP))) out.push(n);
    return out;
  }

  // the last space of a block -> a no-break space, when the last two words are short enough to never overflow
  function noWidow(block) {
    var ns = textNodes(block);
    for (var i = ns.length - 1; i >= 0; i--) {
      var s = ns[i].data.replace(/\s+$/, ""), k = s.search(/ \S*$/);
      if (!s) continue;
      if (k < 0) return;                                              // one word only: leave it
      var tail = s.slice(k + 1), before = s.slice(0, k), w = before.slice(before.search(/\S*$/));
      if ((w + tail).length <= 14) ns[i].data = before + NB + ns[i].data.slice(k + 1);
      return;
    }
  }

  window.typeset = function (root) {
    if (!root) return;
    textNodes(root).forEach(function (n) {
      var s = glue(n.data);
      if (!HYPH.test(s)) { if (s !== n.data) n.data = s; return; }
      HYPH.lastIndex = 0;                                             // hyphenated words: wrap in a no-break span
      var frag = document.createDocumentFragment(), last = 0, m;
      while ((m = HYPH.exec(s))) {
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var sp = document.createElement("span"); sp.className = "nw"; sp.textContent = m[0]; frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
    var bs = root.matches && root.matches(BLOCKS) ? [root] : [];
    bs.concat([].slice.call(root.querySelectorAll(BLOCKS))).forEach(function (b) {
      if (!b.closest(SKIP) && !b.querySelector(BLOCKS)) noWidow(b);   // innermost blocks only
    });
  };

  window.typeset(document.body);
})();
