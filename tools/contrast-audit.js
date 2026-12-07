/* Contrast audit for issue #14. Injected into the page; measures every visible
   text run on the current screen against the background it actually sits on,
   compositing the whole ancestor stack (solid colours and gradient stops). */
(function () {
  if (window.__riftAudit) return;

  function parseColor(c) {
    if (!c || c === "transparent" || c === "none") return null;
    var m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    var p = m[1].split(",").map(parseFloat);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }

  function over(fg, bg) {
    var a = fg.a;
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1
    };
  }

  function lum(c) {
    function f(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }

  function ratio(fg, bg) {
    var a = lum(fg), b = lum(bg);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  // The layer an element paints, as one colour: a solid background, or the mean
  // of the gradient stops when the paint is a gradient.
  function layer(cs) {
    var img = cs.backgroundImage;
    if (img && img !== "none" && /gradient/.test(img)) {
      var stops = (img.match(/rgba?\([^)]+\)/g) || []).map(parseColor).filter(Boolean).filter(function (c) { return c.a > 0.02; });
      if (stops.length) {
        // A gradient over paper is a tint, not a solid: keep the mean alpha and
        // premultiply, so a 7% stamp wash does not read as a red background.
        var w = stops.reduce(function (a, c) { return a + c.a; }, 0);
        var sum = stops.reduce(function (a, c) { return { r: a.r + c.r * c.a, g: a.g + c.g * c.a, b: a.b + c.b * c.a }; }, { r: 0, g: 0, b: 0 });
        return { r: sum.r / w, g: sum.g / w, b: sum.b / w, a: w / stops.length };
      }
    }
    return parseColor(cs.backgroundColor);
  }

  function backgroundOf(el) {
    var acc = { r: 255, g: 255, b: 255, a: 1 }, layers = [], n = el;
    for (; n && n.nodeType === 1; n = n.parentElement) {
      var l = layer(getComputedStyle(n));
      if (l && l.a > 0) { layers.push(l); if (l.a >= 0.999) break; }
    }
    for (var i = layers.length - 1; i >= 0; i--) acc = over(layers[i], acc);
    return acc;
  }

  function visible(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    var cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    if (parseFloat(cs.opacity) < 0.1) return false;
    if (r.bottom < 0 || r.top > innerHeight * 3) return false;
    return true;
  }

  function describe(el) {
    var cls = (el.className && String(el.className).trim()) || "";
    var id = el.id ? "#" + el.id : "";
    return el.tagName.toLowerCase() + id + (cls ? "." + cls.split(/\s+/).slice(0, 2).join(".") : "");
  }

  function audit(label) {
    var seen = {}, runs = [], nodes = document.querySelectorAll("body *"), i;
    for (i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (/^(SCRIPT|STYLE|SVG|PATH|IMG|CANVAS|INPUT|TEXTAREA)$/.test(el.tagName)) continue;
      var own = "";
      for (var k = 0; k < el.childNodes.length; k++) {
        var c = el.childNodes[k];
        if (c.nodeType === 3) own += c.nodeValue;
      }
      own = own.replace(/\s+/g, " ").trim();
      if (!own || own.length < 2) continue;
      if (!visible(el)) continue;
      var cs = getComputedStyle(el);
      var fg = parseColor(cs.color);
      if (!fg) continue;
      var bg = backgroundOf(el);
      var ink = fg.a >= 1 ? fg : over(fg, bg);
      var px = parseFloat(cs.fontSize);
      var bold = parseInt(cs.fontWeight, 10) >= 700;
      var large = px >= 24 || (bold && px >= 18.66);
      var need = large ? 3 : 4.5;
      var got = ratio(ink, bg);
      var key = [cs.color, cs.backgroundColor, px, describe(el)].join("|");
      if (seen[key]) continue;
      seen[key] = 1;
      runs.push({
        sel: describe(el),
        text: own.slice(0, 42),
        color: cs.color,
        bg: "rgb(" + Math.round(bg.r) + "," + Math.round(bg.g) + "," + Math.round(bg.b) + ")",
        px: px,
        own: cs.backgroundColor,
        ratio: Math.round(got * 100) / 100,
        need: need,
        fail: got < need
      });
    }
    var fails = runs.filter(function (r) { return r.fail; });
    return { screen: label, total: runs.length, fails: fails.length, runs: runs, failRuns: fails };
  }

  window.__riftAudit = audit;
  window.__riftNavNames = ["Home", "Items", "Awards & Merits", "Events", "Crimes", "Gym", "Fight Club", "Targets", "Industry", "Properties", "Deed Market", "Drawer"];
})();
