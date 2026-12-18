/* M40 - systems/friends.js
 *
 * The friends and enemies book: two lists, the add and the remove, and the
 * level and the street state of every name on them.
 *
 * Owns:  LISTS, book, lists, rows, statusOf, add, remove, candidates, seed,
 *        and the "friendAdd", "friendRemove", "enemyAdd" and "enemyRemove"
 *        actions.
 * Needs: RC.util.
 * Exposes: RC.friends.
 *
 * Torn numbers: none. Torn publishes no friends list this build can copy, so
 * the shape of the two lists is ours.
 *
 * Ours, not Torn's:
 *   - Two lists on the save: friends and enemies. A name sits on one list at a
 *     time, so an enemy cannot also be a friend.
 *   - Every row reads the player's live level and state from the rival row the
 *     save already carries. The three states are Free, Hospital and Jail; a
 *     row the save does not know reads Free.
 *   - The lists are filled from the rivals on the save, because there are no
 *     human players yet. A rival is a row, not a person, and the screen says so.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var LISTS = ["friends", "enemies"];

  function book(s) {
    if (!s.friendsBook || typeof s.friendsBook !== "object") {
      s.friendsBook = { friends: [], enemies: [], seeded: false };
    }
    LISTS.forEach(function (k) { if (!Array.isArray(s.friendsBook[k])) s.friendsBook[k] = []; });
    return s.friendsBook;
  }

  function rivalNamed(s, name) {
    var key = String(name || "").trim().toLowerCase(), rows = s.rivals || [], i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i] && String(rows[i].name || "").toLowerCase() === key) return rows[i];
    }
    return null;
  }

  function statusOf(row) {
    if (!row) return "Free";
    if (row.status === "hospital") return "Hospital";
    if (row.status === "jail" || row.status === "prison") return "Jail";
    return "Free";
  }

  function rows(s, list) {
    if (LISTS.indexOf(list) < 0) throw new util.Fail("There is no such list.");
    return book(s)[list].map(function (name) {
      var rival = rivalNamed(s, name);
      return { name: name, level: rival ? rival.level : null, status: statusOf(rival) };
    });
  }

  function lists(s) {
    return { friends: rows(s, "friends"), enemies: rows(s, "enemies") };
  }

  function find(s, list, name) {
    var key = String(name || "").trim().toLowerCase();
    return book(s)[list].filter(function (n) { return n.toLowerCase() === key; })[0] || null;
  }

  function add(s, list, name) {
    if (LISTS.indexOf(list) < 0) throw new util.Fail("There is no such list.");
    var who = String(name || "").trim();
    if (!who) throw new util.Fail("Name a player.");
    if (!rivalNamed(s, who)) throw new util.Fail("There is no player called " + who + ".");
    var other = list === "friends" ? "enemies" : "friends";
    if (find(s, list, who)) throw new util.Fail(who + " is already on your " + list + " list.");
    if (find(s, other, who)) throw new util.Fail(who + " is on your " + other + " list.");
    book(s)[list].push(who);
    return { name: who, list: list };
  }

  function remove(s, list, name) {
    if (LISTS.indexOf(list) < 0) throw new util.Fail("There is no such list.");
    var key = String(name == null ? "" : name).trim();
    if (!key) throw new util.Fail("Pick a player first.");
    var who = find(s, list, key);
    if (!who) throw new util.Fail("There is no player called " + key + " on that list.");
    var at = book(s)[list].indexOf(who);
    book(s)[list].splice(at, 1);
    return { name: who, list: list };
  }

  /* The names a list can take: every rival that is not on either list yet. */
  function candidates(s, list) {
    var b = book(s), taken = {};
    b.friends.concat(b.enemies).forEach(function (n) { taken[n.toLowerCase()] = true; });
    return (s.rivals || []).filter(function (r) {
      return r && r.name && !taken[String(r.name).toLowerCase()] &&
        String(r.name).toLowerCase() !== String((s.player && s.player.name) || "").toLowerCase();
    }).map(function (r) { return r.name; });
  }

  /* Ours: the two lists the city opens with, read from the rivals on the save,
     so neither list starts empty. It runs once. */
  function seed(s) {
    var b = book(s);
    if (b.seeded) return b;
    b.seeded = true;
    var names = (s.rivals || []).filter(function (r) { return r && r.name; }).map(function (r) { return r.name; });
    for (var i = 0; i < names.length && i < 3; i++) b.friends.push(names[i]);
    for (var j = 3; j < names.length && j < 5; j++) b.enemies.push(names[j]);
    if (!names.length) b.friends.push("A neighbour");
    return b;
  }

  RC.actions.register("friendAdd", function (s, body) { return add(s, "friends", body.name); });
  RC.actions.register("friendRemove", function (s, body) { return remove(s, "friends", body.name); });
  RC.actions.register("enemyAdd", function (s, body) { return add(s, "enemies", body.name); });
  RC.actions.register("enemyRemove", function (s, body) { return remove(s, "enemies", body.name); });

  /* Issue #97: the two lists exist in every fresh save before a page reads them. */
  RC.save.onInit(function (s) {
    if (s) book(s);
  });

  RC.friends = {
    LISTS: LISTS,
    book: book,
    rows: rows,
    lists: lists,
    statusOf: statusOf,
    add: add,
    remove: remove,
    candidates: candidates,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
