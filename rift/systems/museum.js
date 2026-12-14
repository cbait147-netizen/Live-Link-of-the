/* M31 - systems/museum.js
 *
 * The museum: three display tables, the set they pay for, and the day the
 * History degree opens the door.
 *
 * Owns:  TABLES, SET_SIZE, SET_POINTS, SET_LIMIT, locked, historyDone, pieces,
 *        setsReady, exchange, and the "museumExchange" action.
 * Needs: RC.util, RC.items, RC.travel, RC.education, RC.points, RC.events.
 * Exposes: RC.museum.
 *
 * Torn numbers, with the page each came from:
 *   - A completed set is worth 10 points.
 *     https://wiki.torn.com/wiki/Museum
 *   - Museum Day pays 10% more for a set; the multiplier is already in
 *     events.js under the key "museum".
 *
 * Ours, not Torn's:
 *   - A set is five different pieces from one table. Torn prints the collections
 *     and no set size for this build, and five is the rule the city's own
 *     museum action has always used.
 *   - One exchange hands over at most 1,000 sets, which is our guard against a
 *     single tap emptying a table.
 *   - The museum is shut until a History course is finished. Torn attaches no
 *     course to its museum; this is our gate and the plan's.
 *   - The pieces themselves are the city's own: the flowers and plushies the
 *     travel shops already sell, and the collectibles the item table already
 *     carries. No fourth table is invented.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var SET_SIZE = 5;
  var SET_POINTS = 10;
  var SET_LIMIT = 1000;

  /* Ours: the three tables the museum shows and the good type each one takes. */
  var TABLES = [
    { id: "plushies", name: "Plushies", good: "Plushie" },
    { id: "flowers", name: "Flowers", good: "Flower" },
    { id: "antiques", name: "Antiques", good: null }
  ];

  function tableById(id) {
    for (var i = 0; i < TABLES.length; i++) if (TABLES[i].id === id) return TABLES[i];
    return null;
  }

  /* The History degree is the key. A finished course with that degree opens
     the door, and the door stays open once it is open. */
  function historyDone(s) {
    var done = (s && s.player && s.player.courses) || [], i, c;
    if (!RC.education || !RC.education.courseById) return false;
    for (i = 0; i < done.length; i++) {
      c = RC.education.courseById(done[i]);
      if (c && c.degree === "History") return true;
    }
    return false;
  }

  function locked(s) { return !historyDone(s); }

  /* Every good the travel shops sell, folded to one row a name. A plushie or a
     flower is a travel good; an antique is a collectible in the item table. */
  function goodsOf(type) {
    var out = [], seen = {}, goods = (RC.travel && RC.travel.GOODS) || {}, dest, shop, i, row, id;
    for (dest in goods) {
      if (!Object.prototype.hasOwnProperty.call(goods, dest)) continue;
      for (shop in goods[dest]) {
        if (!Object.prototype.hasOwnProperty.call(goods[dest], shop)) continue;
        var list = goods[dest][shop] || [];
        for (i = 0; i < list.length; i++) {
          row = list[i];
          if (!row || row[1] !== type) continue;
          id = RC.travel.slug ? RC.travel.slug(row[0]) : String(row[0]).toLowerCase().replace(/[^a-z0-9]+/g, "_");
          if (seen[id]) continue;
          seen[id] = true;
          out.push({ id: id, name: row[0], table: type === "Plushie" ? "plushies" : "flowers", from: dest });
        }
      }
    }
    return out;
  }

  /* The city's item table is the one the shops read, and the shim hands it to
     shops.js as RC.shops.source. The module's own ITEMS table is the fallback,
     so a bare page with no shim still shows a table instead of nothing. */
  function antiques() {
    var tables = [(RC.shops && RC.shops.source) || null, (RC.items && RC.items.ITEMS) || {}];
    var out = [], seen = {}, t, id, row;
    for (t = 0; t < tables.length; t++) {
      if (!tables[t]) continue;
      for (id in tables[t]) {
        if (!Object.prototype.hasOwnProperty.call(tables[t], id)) continue;
        row = tables[t][id];
        if (!row || row.cat !== "collectible" || seen[id]) continue;
        seen[id] = true;
        out.push({ id: id, name: row.name || id, table: "antiques", from: null });
      }
    }
    return out;
  }

  /* One row per piece, with the count the bag holds. */
  function pieces(s, tableId) {
    var table = tableById(tableId) || TABLES[0];
    var list = table.good ? goodsOf(table.good) : antiques();
    return list.map(function (p) {
      return { id: p.id, name: p.name, from: p.from,
        have: RC.items.invCount ? RC.items.invCount(s, p.id) : 0 };
    });
  }

  function setValue(s, sets) {
    var mult = RC.events && RC.events.eventMult ? RC.events.eventMult(s, "museum") : 1;
    return Math.round(sets * SET_POINTS * mult);
  }

  /* How many sets the bag can fill: five different pieces, so the fifth
     largest count is the answer. */
  function setsReady(s, tableId) {
    var counts = pieces(s, tableId).map(function (p) { return p.have; })
      .filter(function (n) { return n > 0; }).sort(function (a, b) { return b - a; });
    if (counts.length < SET_SIZE) return 0;
    return counts[SET_SIZE - 1];
  }

  function exchange(s, tableId, sets) {
    if (locked(s)) throw new util.Fail("The museum opens once a History course is finished.");
    var table = tableById(tableId);
    if (!table) throw new util.Fail("There is no table called " + tableId + ".");
    var want = Math.floor(Number(sets) || 0);
    if (!(want >= 1)) throw new util.Fail("One set at a time.");
    if (want > SET_LIMIT) throw new util.Fail("One exchange hands over at most " + SET_LIMIT + " sets.");
    var ready = setsReady(s, table.id);
    if (ready < want) throw new util.Fail("The bag fills " + ready + " set" + (ready === 1 ? "" : "s") + ", not " + want + ".");
    var list = pieces(s, table.id).filter(function (p) { return p.have > 0; })
      .sort(function (a, b) { return b.have - a.have; }).slice(0, SET_SIZE);
    var i;
    for (i = 0; i < list.length; i++) RC.items.invTake(s, list[i].id, want);
    var pts = setValue(s, want);
    RC.points.pointsAdd(s, pts, "museum " + table.id);
    var line = "The museum bought " + want + " " + table.name.toLowerCase() + " set" +
      (want === 1 ? "" : "s") + " for " + pts + " points.";
    if (RC.events && RC.events.append) RC.events.append(s, "note", line);
    return { ok: true, table: table.id, sets: want, points: pts, left: setsReady(s, table.id) };
  }

  RC.actions.register("museumExchange", function (s, body) {
    return exchange(s, body.table, body.sets);
  });

  RC.museum = {
    TABLES: TABLES,
    SET_SIZE: SET_SIZE,
    SET_POINTS: SET_POINTS,
    SET_LIMIT: SET_LIMIT,
    tableById: tableById,
    historyDone: historyDone,
    locked: locked,
    pieces: pieces,
    setsReady: setsReady,
    setValue: setValue,
    exchange: exchange
  };
})(typeof window !== "undefined" ? window : globalThis);
