/* M43 - systems/targets.js
 *
 * The Targets List: up to ten saved targets, their live state, the search
 * filter and the two verbs. Issue #75 part 2.
 *
 * Owns:  MAX, FILTERS, book, rows, add, remove, addedMe, filtered, statusOf.
 * Needs: RC.util, RC.actions.
 * Exposes: RC.targets.
 *
 * Ours: the list lives on the save as s.targets (an array of names, like the
 * friends book). Level, description and status read the rival row the save
 * already carries, because there are no human players yet. Nobody has added
 * the player to a target list yet, so the second counter reads 0.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MAX = 10;
  var FILTERS = [
    { id: "all", label: "All" },
    { id: "okay", label: "Okay" },
    { id: "traveling", label: "Traveling" },
    { id: "jail", label: "Jail" },
    { id: "hospital", label: "Hospital" },
    { id: "federal", label: "Federal" }
  ];

  function book(s) {
    if (!s.targets || !Array.isArray(s.targets)) s.targets = [];
    return s.targets;
  }
  function rivalNamed(s, name) {
    var key = String(name || "").trim().toLowerCase(), rows = s.rivals || [], i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i] && String(rows[i].name || "").toLowerCase() === key) return rows[i];
    }
    return null;
  }
  function statusOf(row) {
    if (!row) return "Okay";
    var st = String(row.status || "").toLowerCase();
    if (st === "hospital") return "Hospital";
    if (st === "travel" || st === "traveling" || st === "abroad") return "Traveling";
    if (st === "federal") return "Federal";
    if (st === "prison" || st === "jail") return row.federal ? "Federal" : "Jail";
    return "Okay";
  }
  function rows(s) {
    return book(s).map(function (name) {
      var rival = rivalNamed(s, name);
      return {
        name: name,
        level: rival && rival.level != null ? rival.level : null,
        description: rival && rival.desc ? rival.desc : "No description",
        status: statusOf(rival),
        rivalId: rival ? rival.id : null
      };
    });
  }
  function filtered(s, opts) {
    opts = opts || {};
    var q = String(opts.q || "").trim().toLowerCase();
    var filter = String(opts.filter || "all").toLowerCase();
    return rows(s).filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) === -1) return false;
      if (filter !== "all" && r.status.toLowerCase() !== filter) return false;
      return true;
    });
  }
  function add(s, name) {
    var who = String(name || "").trim();
    if (!who) throw new util.Fail("Name a player.");
    if (!rivalNamed(s, who)) throw new util.Fail("There is no player called " + who + ".");
    var list = book(s), i;
    for (i = 0; i < list.length; i++) if (String(list[i]).toLowerCase() === who.toLowerCase()) {
      throw new util.Fail(who + " is already on your target list.");
    }
    if (list.length >= MAX) throw new util.Fail("Your target list is full. You can have " + MAX + " targets.");
    list.push(who);
    return { ok: true, lines: [who + " added to your target list."] };
  }
  function remove(s, name) {
    var who = String(name || "").trim();
    var list = book(s), i, found = null;
    for (i = 0; i < list.length; i++) if (String(list[i]).toLowerCase() === who.toLowerCase()) { found = list[i]; break; }
    if (!found) throw new util.Fail("There is no player called " + who + " on your target list.");
    list.splice(list.indexOf(found), 1);
    return { ok: true, lines: [found + " removed from your target list."] };
  }
  /* How many players have added this player. Nobody has yet. */
  function addedMe() { return 0; }
  function candidates(s) {
    var taken = {};
    book(s).forEach(function (n) { taken[String(n).toLowerCase()] = true; });
    var mine = String((s.player && s.player.name) || "").toLowerCase();
    return (s.rivals || []).filter(function (r) {
      return r && r.name && !taken[String(r.name).toLowerCase()] && String(r.name).toLowerCase() !== mine;
    }).map(function (r) { return r.name; });
  }

  if (RC.actions) {
    RC.actions.register("targetAdd", function (s, body) { return add(s, body && body.name); });
    RC.actions.register("targetRemove", function (s, body) { return remove(s, body && body.name); });
  }

  RC.targets = {
    MAX: MAX, FILTERS: FILTERS, book: book, rows: rows, filtered: filtered,
    add: add, remove: remove, addedMe: addedMe, statusOf: statusOf, candidates: candidates
  };
})(typeof window !== "undefined" ? window : globalThis);
