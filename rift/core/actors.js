/* M27 - core/actors.js
 *
 * Not one of the plan's 25 steps (M1-M25): this module was added after that
 * table, so it takes the next free number and no plan step changes.
 *
 * One door to a person. A system asks for an id and gets the row, whether that
 * id belongs to the player or to an NPC, so no system has to know which kind it
 * is holding.
 *
 * Owns:  get, isPlayer, isNpc.
 * Needs: RC.save (for the state holder only).
 * Exposes: RC.actor (the function) and RC.actors.
 *
 * An id is an id. The player's comes from save.js; an NPC's from the city that
 * made it. Both are strings with the same shape, and a lease, a fight or a
 * marketplace listing names either one the same way.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};

  var LISTS = ["rivals", "prisoners", "mercs", "hof"];

  function get(id) {
    if (id == null) return null;
    var s = RC.save.state();
    if (!s) return null;
    var p = s.player;
    if (p && p.id === id) {
      return { id: id, kind: "player", name: p.name || "", level: p.level || 1, row: p };
    }
    for (var i = 0; i < LISTS.length; i++) {
      var list = s[LISTS[i]] || [];
      for (var j = 0; j < list.length; j++) {
        if (list[j] && list[j].id === id) {
          return { id: id, kind: "npc", name: list[j].name || "", level: list[j].level || 1, row: list[j] };
        }
      }
    }
    return null;
  }

  function isPlayer(id) {
    var a = get(id);
    return !!a && a.kind === "player";
  }

  function isNpc(id) {
    var a = get(id);
    return !!a && a.kind === "npc";
  }

  RC.actor = get;
  RC.actors = { get: get, isPlayer: isPlayer, isNpc: isNpc, LISTS: LISTS };
})(typeof window !== "undefined" ? window : globalThis);
