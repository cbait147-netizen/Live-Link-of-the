/* M26 - core/env.js
 *
 * Not one of the plan's 25 steps (M1-M25): this module was added after that
 * table, so it takes the next free number and no plan step changes.
 *
 * The two things a game engine must never reach for on its own: the clock and
 * the dice. Both come from the host, so one run can be repeated exactly.
 *
 * Owns:  now, rnd, newId, provide, RC.online.
 * Needs: nothing. This is the first module in the load order.
 * Exposes: RC.env.
 *
 * A browser host calls RC.env.provide(nowFn, rndFn) once, with the machine's
 * own clock and dice. A server or a test calls it with its own pair: a fixed
 * stamp and a seeded generator make every engine call repeatable. Until a host
 * provides them, now() is 0 and rnd() is 0.5, so nothing is drawn from the
 * machine behind the engine's back.
 *
 * RC.online is the one switch between this city and a shared one. It is false
 * here: the city still makes its own NPCs. A host that turns it true stops
 * every NPC from being made, and the rest of the engine is unchanged.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};

  var clock = null;
  var dice = null;
  var seq = 0;

  function now() { return clock ? clock() : 0; }
  function rnd() { return dice ? dice() : 0.5; }

  function provide(nowFn, rndFn) {
    if (typeof nowFn === "function") clock = nowFn;
    if (typeof rndFn === "function") dice = rndFn;
    return { now: now, rnd: rnd };
  }

  /* A fresh id for a piece, a row or a contract. The counter makes two calls
     in one run different even when the dice are pinned; the stamp keeps two
     runs apart. Given the same host and the same call order, it repeats. */
  function newId(prefix) {
    seq += 1;
    return (prefix || "id") + "_" + now().toString(36) + "_" + seq.toString(36) + "_" +
      Math.floor(rnd() * 0x7fffffff).toString(36);
  }

  RC.env = { now: now, rnd: rnd, newId: newId, provide: provide };
  RC.online = false;
})(typeof window !== "undefined" ? window : globalThis);
