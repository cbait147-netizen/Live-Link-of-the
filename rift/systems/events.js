/* M23 - systems/events.js
 *
 * The city's event calendar, and the multiplier every paying system reads.
 *
 * Owns:  EVENTS, eventMult, onEvent, activeEvents, addEvent, endEvent.
 * Needs: RC.util, RC.clock.
 * Exposes: RC.events.
 *
 * Torn numbers: none. Torn runs seasonal events on its own calendar and
 * publishes what each one does when it runs; it publishes no standing table of
 * them. Our table is empty on purpose and stays empty until an event is written
 * down here with its own numbers, so no system ever reads a multiplier that
 * nobody decided.
 *
 * Ours, not Torn's: the shape of an event (id, name, from, until, mult, note)
 * and the rule that a multiplier is a plain number the event carries.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Nothing is running. An entry looks like:
     { id: "xmas", name: "Christmas", from: "12-20", until: "12-27", mult: 2,
       applies: ["candy"], note: "candy pays double" }
     The dates are month-day in the player's own clock, so the city celebrates
     when the player does. */
  var EVENTS = [];

  var hooks = [];

  function onEvent(fn) { hooks.push(fn); return fn; }

  function activeEvents(s, now) {
    var d = new Date(now == null ? RC.env.now() : now);
    var md = ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var out = [], i, e;
    for (i = 0; i < EVENTS.length; i++) {
      e = EVENTS[i];
      if (e.from <= md && md <= e.until) out.push(e);
    }
    return out;
  }

  /* The multiplier a system asks for by key, defaulting to 1 when nothing runs.
     Nothing here can make a system pay less than its own number. */
  function eventMult(s, key, now) {
    var live = activeEvents(s, now), total = 1, i, e, j;
    for (i = 0; i < live.length; i++) {
      e = live[i];
      if (!e.mult || e.mult <= 1) continue;
      if (e.applies && e.applies.indexOf(key) < 0) continue;
      total *= e.mult;
    }
    for (j = 0; j < hooks.length; j++) {
      var extra = hooks[j](s, key, now);
      if (typeof extra === "number" && isFinite(extra) && extra > 0) total *= extra;
    }
    return total;
  }

  function addEvent(e) {
    if (!e || !e.id) throw new util.Fail("An event needs an id.");
    for (var i = 0; i < EVENTS.length; i++) if (EVENTS[i].id === e.id) EVENTS[i] = e;
    if (EVENTS.indexOf(e) < 0) EVENTS.push(e);
    return e;
  }

  function endEvent(id) {
    for (var i = 0; i < EVENTS.length; i++) {
      if (EVENTS[i].id === id) { EVENTS.splice(i, 1); return true; }
    }
    return false;
  }

  RC.events = {
    EVENTS: EVENTS,
    onEvent: onEvent,
    activeEvents: activeEvents,
    eventMult: eventMult,
    addEvent: addEvent,
    endEvent: endEvent
  };
})(typeof window !== "undefined" ? window : globalThis);
