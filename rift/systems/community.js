/* M46 - systems/community.js
 *
 * The Community Center: six lists behind six tabs. Competitions are read from
 * the event calendar; the other five live on s.community and are empty until
 * the city has a real row for them.
 *
 * Owns:  LISTS, EMPTY, competitions, seed, sites, extras, knots, spawn, fallen.
 * Needs: RC.util, RC.events, RC.env.
 * Exposes: RC.community.
 *
 * Torn publishes the page and gives each of its lists a hidden empty row.
 * Every list here is this city's own, and nothing is invented to fill one.
 *
 * Ours:
 *   - s.community holds five arrays (sites, extras, knots, spawn, fallen).
 *     A missing field is a fresh city, so no save-version bump is needed.
 *   - competitions are computed from the calendar rows carrying
 *     competition: true, one row per window that has already opened.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var EMPTY = "List is empty.";

  var LISTS = [
    { key: "competitions", label: "Competitions", glyph: "trophy", rowGlyph: "trophy" },
    { key: "sites", label: "Fan Sites", glyph: "globe", rowGlyph: "site" },
    { key: "extras", label: "Extras", glyph: "dice", rowGlyph: "extra" },
    { key: "knots", label: "Knots Tied", glyph: "rings", rowGlyph: "rings" },
    { key: "spawn", label: "Spawn of Rift City", glyph: "bear", rowGlyph: "bear" },
    { key: "fallen", label: "Fallen Players", glyph: "rose", rowGlyph: "rose" }
  ];

  function seed(s) {
    if (!s.community || typeof s.community !== "object") s.community = {};
    var c = s.community, keys = ["sites", "extras", "knots", "spawn", "fallen"], i;
    for (i = 0; i < keys.length; i++) if (!Array.isArray(c[keys[i]])) c[keys[i]] = [];
    return c;
  }

  function sites(s) { return seed(s).sites; }
  function extras(s) { return seed(s).extras; }
  function knots(s) { return seed(s).knots; }
  function spawn(s) { return seed(s).spawn; }
  function fallen(s) { return seed(s).fallen; }

  function yearOf(ms) { return new Date(ms).getUTCFullYear(); }

  function competitions(s, at) {
    at = at == null ? RC.env.now() : at;
    var E = RC.events, out = [], rows = (E && E.CALENDAR) || [], i, j;
    for (i = 0; i < rows.length; i++) {
      var e = rows[i];
      if (!e || !e.competition) continue;
      var wins = E.windowsOf ? E.windowsOf(e, s || {}, at) : [];
      for (j = 0; j < wins.length; j++) {
        var w = wins[j];
        if (!w || w.start > at) continue;
        var year = yearOf(w.start);
        out.push({
          id: String(e.id) + "-" + year,
          name: year + " " + e.name + " competition",
          year: year,
          start: w.start,
          end: w.end
        });
      }
    }
    out.sort(function (a, b) { return b.start - a.start; });
    return out;
  }

  RC.community = {
    LISTS: LISTS,
    EMPTY: EMPTY,
    competitions: competitions,
    seed: seed,
    sites: sites,
    extras: extras,
    knots: knots,
    spawn: spawn,
    fallen: fallen
  };
})(typeof window !== "undefined" ? window : globalThis);
