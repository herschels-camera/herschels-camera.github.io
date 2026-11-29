/* Herschel's Camera project page: animations start only once the reader can see all of them (user, 11-28).
   onFullView(el, cb, near): cb(true) when el is entirely on screen (below the sticky nav, if shown), or fills >= 85 % of the
   screen's height when it is taller than that; cb(false) once it is mostly off screen (< 30 % visible). In between,
   nothing changes, so a clip does not flicker between playing and paused near the edge. near() is called once, when
   el first comes into view at all (to start loading before it plays). */
window.onFullView = function (el, cb, near) {
  if (!("IntersectionObserver" in window)) { if (near) near(); cb(true); return; }
  var shown = false, neared = false, th = [], nav = document.querySelector(".nav");
  var top = nav && nav.offsetHeight ? nav.offsetHeight + 3 : 0;   // the sticky nav covers the top (hidden beside the contents panel)
  for (var k = 0; k <= 20; k++) th.push(k / 20);
  new IntersectionObserver(function (es) {
    var e = es[es.length - 1], r = e.intersectionRatio;
    var vh = e.rootBounds ? e.rootBounds.height : window.innerHeight, h = e.intersectionRect.height;
    if (!neared && r > 0) { neared = true; if (near) near(); }
    if (!shown && (r >= 0.98 || h >= 0.85 * vh)) { shown = true; cb(true); }
    else if (shown && r < 0.3 && h < 0.3 * vh) { shown = false; cb(false); }
  }, { threshold: th, rootMargin: "-" + top + "px 0px 0px 0px" }).observe(el);
};

/* Every animation box ends in the same two buttons (user, 11-29): replay from the start, and skip to the finished frame.
   ctlButtons(onReplay, onSkip) -> a span.ctl-group holding both; the clicks do not reach the box (no lightbox). */
window.ctlButtons = function (onReplay, onSkip) {
  var g = document.createElement("span");
  g.className = "ctl-group";
  g.innerHTML =
    '<button type="button" class="ctl-btn ctl-replay" aria-label="Replay the animation" title="Replay">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 3.5v5h5"/></svg></button>' +
    '<button type="button" class="ctl-btn ctl-skip" aria-label="Skip to the end of the animation" title="Skip to the end">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M5 5.2l10 6.8-10 6.8z"/><path d="M18.5 5.5v13"/></svg></button>';
  function on(sel, f) {
    g.querySelector(sel).addEventListener("click", function (e) { e.stopPropagation(); e.preventDefault(); f(); });
  }
  on(".ctl-replay", onReplay);
  on(".ctl-skip", onSkip);
  return g;
};

/* a clip's finished frame: the story clips fade out to the stage over their last 0.6 s (build_story_clips.py), so the
   figure as it ends is 0.7 s before the end.  holdEnd(v): pause v there (loading it first if needed) */
window.holdEnd = function (v, done) {
  v.pause();
  function go() {
    if (done) v.addEventListener("seeked", function () { done(); }, { once: true });
    try { v.currentTime = Math.max(0, v.duration - 0.7); } catch (e) { if (done) done(); }
  }
  if (v.readyState >= 1 && isFinite(v.duration)) go();
  else {
    v.addEventListener("loadedmetadata", go, { once: true });
    v.preload = "auto";
    if (v.readyState === 0 && v.networkState !== 2) v.load();
  }
};
