/* RiftFigure, the fighter's body (issue #21).

   The body is a redraw of the CC0 Blender Studio human base mesh
   (https://commons.wikimedia.org/wiki/File:Body_male_realistic_by_Dan_Ulrich_(CC0).stl),
   licence CC0 1.0 public domain, credit line "Human body mesh: Blender Studio,
   Human Base Meshes (CC0 1.0 public domain)". This file is a redraw, not the
   mesh itself, and carries the same CC0. The record is in docs/theme.md,
   section NOTICE.

   One front-on body: the approved prototype's body render, drawn in this
   file's own 200x400 space, with the seven zones a swing can find anchored to
   the anatomy rather than to a box: head, chest, stomach, left and right arm,
   left and right leg. The page inlines this file so the fight screen and the
   group room draw the same body instead of two copies of it.

   The glow that marks a hit is clipped and masked to the same render, so it
   never spills out as a rectangle over the paper around the fighter.

   API: create, flash, mark, zoneAt, anchor, resize, destroy.

   Left and right are the page's: "armL" is the arm on the left of the screen,
   which is the fighter's own right. */
(function (root) {
  "use strict";

  var W = 200;
  var H = 400;

  // The body itself: the prototype's own render, carried into this file's
  // 200x400 space. The prototype draws it in a 0.38 4 119.24 200 viewBox at
  // x 7.38, y 4, w 105.24, h 200, so the figure is 88% of the box's width and
  // the box's full height; these are those numbers, scaled up to 200x400.
  var BODY = '<image class="rff-figure" href="/assets/precinct/body.webp" ' +
    'x="11.7" y="0" width="176.5" height="400" preserveAspectRatio="none"/>';

  // Where a hit lands inside each zone, and how hard it reads on the body.
  var ZONES = {
    head: { cx: 100, cy: 44, rx: 26, ry: 30 },
    chest: { cx: 100, cy: 112, rx: 33, ry: 30 },
    stomach: { cx: 100, cy: 170, rx: 28, ry: 24 },
    armL: { cx: 50, cy: 150, rx: 13, ry: 46 },
    armR: { cx: 150, cy: 150, rx: 13, ry: 46 },
    legL: { cx: 86, cy: 280, rx: 13, ry: 72 },
    legR: { cx: 114, cy: 280, rx: 13, ry: 72 }
  };

  var ORDER = ["head", "chest", "stomach", "armL", "armR", "legL", "legR"];
  var seq = 0;

  function create(host, opts) {
    if (!host) return null;
    opts = opts || {};
    destroy(host);
    var id = "rff" + ++seq;
    var svg =
      '<svg class="rff" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" ' +
      'role="img" aria-label="' + (opts.label || "Fighter") + '">' +
      "<defs>" +
      // Browsers do not accept an <image> inside a <clipPath>, so the glow is
      // bounded by the render's own box and then masked by the render's alpha,
      // which is the shape that matters: the wash lands on the flesh and nowhere
      // else, never as a rectangle over the paper beside the fighter.
      '<clipPath id="' + id + '-clip" clipPathUnits="userSpaceOnUse">' +
      '<rect x="11.7" y="0" width="176.5" height="400"/></clipPath>' +
      '<mask id="' + id + '-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="400" ' +
      'style="mask-type:alpha">' + BODY + "</mask>" +
      '<radialGradient id="' + id + '-glow">' +
      '<stop offset="0" stop-color="currentColor" stop-opacity="0.95"/>' +
      '<stop offset="55%" stop-color="currentColor" stop-opacity="0.45"/>' +
      '<stop offset="100%" stop-color="currentColor" stop-opacity="0"/>' +
      "</radialGradient>" +
      "</defs>" +
      '<g class="rff-body">' + BODY + "</g>" +
      // The wash that marks a hit, clipped to the flesh.
      '<g class="rff-glow" clip-path="url(#' + id + '-clip)" mask="url(#' + id + '-mask)"></g>' +
      '<g class="rff-marks"></g>' +
      "</svg>";
    host.innerHTML = svg;
    var node = host.querySelector("svg");
    var glow = node.querySelector(".rff-glow");
    var marks = node.querySelector(".rff-marks");
    var stamp = null;

    function unit() {
      var box = node.getBoundingClientRect();
      return { w: box.width || W, h: box.height || H, box: box };
    }

    function toSvg(clientX, clientY) {
      var u = unit();
      return {
        x: ((clientX - u.box.left) / u.w) * W,
        y: ((clientY - u.box.top) / u.h) * H
      };
    }

    /* The point a marker hangs off, in the page's pixels, so a cross and a
       number can be laid over the body without the SVG owning the type. */
    function anchor(zone) {
      var z = ZONES[zone] || ZONES.chest;
      var u = unit();
      return { x: (z.cx / W) * u.w, y: (z.cy / H) * u.h, w: u.w, h: u.h };
    }

    /* Which zone a press landed on, read from the flesh it actually covers: the
       zones are ellipses over the body, tested in the body's own coordinates. */
    function zoneAt(x, y) {
      var p = toSvg(x, y), best = null, bestD = 1, i, zone, z, d;
      for (i = 0; i < ORDER.length; i++) {
        zone = ORDER[i];
        z = ZONES[zone];
        d = Math.pow((p.x - z.cx) / z.rx, 2) + Math.pow((p.y - z.cy) / z.ry, 2);
        if (d <= 1 && d < bestD) { bestD = d; best = zone; }
      }
      return best;
    }

    function fade(el, ms) {
      setTimeout(function () {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      }, ms);
    }

    /* A hit: a soft glow at the point, clipped to the body, plus a cross and the
       damage. A crit gets the ring and the big number. */
    function flash(zone, o) {
      o = o || {};
      var z = ZONES[zone] || ZONES.chest;
      var crit = !!o.crit;
      var dmg = o.dmg == null ? null : String(o.dmg);
      var ms = crit ? 260 : 200;
      var g = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
      g.setAttribute("cx", z.cx);
      g.setAttribute("cy", z.cy);
      g.setAttribute("rx", z.rx * (crit ? 2.5 : 2));
      g.setAttribute("ry", z.ry * (crit ? 2.5 : 2));
      g.setAttribute("fill", "url(#" + id + "-glow)");
      g.setAttribute("class", "rff-hit" + (crit ? " is-crit" : ""));
      glow.appendChild(g);
      fade(g, ms);

      var mark = document.createElementNS("http://www.w3.org/2000/svg", "g");
      mark.setAttribute("class", "rff-mark" + (crit ? " is-crit" : ""));
      mark.innerHTML =
        '<line x1="' + (z.cx - 7) + '" y1="' + z.cy + '" x2="' + (z.cx + 7) + '" y2="' + z.cy + '"/>' +
        '<line x1="' + z.cx + '" y1="' + (z.cy - 7) + '" x2="' + z.cx + '" y2="' + (z.cy + 7) + '"/>' +
        (crit
          ? '<circle cx="' + z.cx + '" cy="' + z.cy + '" r="' + (Math.max(z.rx, z.ry) + 9) + '" class="rff-ring"/>' +
            '<circle cx="' + (z.cx + 9) + '" cy="' + (z.cy + 7) + '" r="1.7" class="rff-dot"/>' +
            '<circle cx="' + (z.cx - 12) + '" cy="' + (z.cy + 12) + '" r="1.2" class="rff-dot"/>' +
            '<circle cx="' + (z.cx + 4) + '" cy="' + (z.cy - 14) + '" r="2.1" class="rff-dot"/>'
          : "") +
        (dmg ? '<text x="' + z.cx + '" y="' + (z.cy - Math.max(z.ry, 18) - 6) + '" class="rff-dmg">' + dmg + "</text>" : "");
      marks.appendChild(mark);
      fade(mark, ms + 120);
      if (stamp && crit) stamp(zone);
    }

    /* The word over your own head when a critical lands. It is page type, not SVG
       type: drawn inside the viewBox it scaled with the 84-96px figure and came
       out 6px tall, which is not a stamp. It is pinned across the top of the
       figure's own box, inside the box's overflow, so it cannot reach the weapon
       rows beside it, the caption under it, the panel heading above it, the
       opponent name in the bar or the health track. */
    function critical(zone) {
      var box = host.closest ? host.closest(".rf-figbox") : null;
      var wrap = box || host;
      var old = wrap.querySelector(".rff-stamp");
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var stampEl = document.createElement("span");
      stampEl.className = "rff-stamp";
      stampEl.setAttribute("aria-hidden", "true");
      stampEl.setAttribute("data-zone", zone || "chest");
      stampEl.textContent = "CRITICAL";
      wrap.appendChild(stampEl);
      fade(stampEl, 620);
    }
    stamp = critical;

    // A plain mark on a zone: the zone lights and goes, no number.
    function mark(zone) {
      var z = ZONES[zone] || ZONES.chest;
      var g = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
      g.setAttribute("cx", z.cx);
      g.setAttribute("cy", z.cy);
      g.setAttribute("rx", z.rx);
      g.setAttribute("ry", z.ry);
      g.setAttribute("class", "rff-ring is-plain");
      marks.appendChild(g);
      fade(g, 420);
    }

    // The boxes behind the body can be laid out after it, so the anchors are read
    // off the live box every time. resize keeps the contract for callers that
    // cache an anchor across a breakpoint.
    function resize() {
      return { w: unit().w, h: unit().h };
    }

    function destroy() {
      if (host) {
        host.removeAttribute("data-figure");
        host.innerHTML = "";
      }
    }
    host.setAttribute("data-figure", id);

    return {
      node: node,
      zones: ORDER.slice(),
      flash: flash,
      mark: mark,
      zoneAt: zoneAt,
      anchor: anchor,
      resize: resize,
      destroy: destroy
    };
  }

  function destroy(host) {
    if (!host) return;
    var old = host.querySelector("svg.rff");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    host.removeAttribute("data-figure");
  }

  var api = { create: create, destroy: destroy, zones: ORDER.slice(), size: { w: W, h: H } };
  root.RiftFigure = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
