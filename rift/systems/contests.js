/* M32 - systems/contests.js
 *
 * The competitions on the calendar and the prizes this city pays for them.
 *
 * Owns:  PRIZES, contestRows, running, upcoming, multRows.
 * Needs: RC.util, RC.events.
 * Exposes: RC.contests.
 *
 * Torn numbers, with the page each came from:
 *   - The calendar and the date of every competition are events.js's own rows,
 *     taken from https://wiki.torn.com/wiki/Calendar. This file reads them and
 *     never writes a date of its own.
 *   - The running multipliers are events.js's, read through activeEvents, so a
 *     contest never carries a multiplier the event does not carry.
 *
 * Ours, not Torn's:
 *   - Every prize row below. Torn publishes no prize table for a competition,
 *     so this city's prizes are ours and are marked here. A competition with no
 *     row here prints "prize not published" instead of a made-up figure.
 *   - The entry rule: a contest is open to anybody on the save. There is no
 *     entry fee, because Torn publishes none.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: the prize each competition pays, first to third. */
  var PRIZES = {
    easter: "1st $1,000,000 · 2nd $500,000 · 3rd $250,000",
    christmas: "1st $2,000,000 · 2nd $1,000,000 · 3rd $500,000",
    trick_or_treat: "1st $750,000 · 2nd $375,000 · 3rd $150,000"
  };

  var HOUR = 60 * 60 * 1000;

  function calendar() { return (RC.events && RC.events.CALENDAR) || []; }

  function contestById(id) {
    var list = calendar(), i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function dayOf(ms) {
    if (!ms) return "";
    var d = new Date(ms);
    if (isNaN(d.getTime())) return "";
    return d.getUTCDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()] + " " + d.getUTCFullYear() +
      " " + String(d.getUTCHours()).padStart(2, "0") + ":00 UTC";
  }

  /* Every competition on the calendar, with its next window when it is not
     running now. */
  function contestRows(s, at) {
    at = at == null ? RC.env.now() : at;
    var live = RC.events.activeEvents(s, at), out = [], i, e, w, seen = {};
    for (i = 0; i < live.length; i++) {
      if (!live[i].competition) continue;
      seen[live[i].id] = true;
      out.push({ id: live[i].id, name: live[i].name, state: "running",
        from: live[i].from, until: live[i].until,
        fromText: dayOf(live[i].from), untilText: dayOf(live[i].until),
        prize: PRIZES[live[i].id] || "prize not published" });
    }
    var list = calendar();
    for (i = 0; i < list.length; i++) {
      e = list[i];
      if (!e.competition || seen[e.id]) continue;
      w = RC.events.nextWindow ? RC.events.nextWindow(e, s, at) : null;
      if (!w) continue;
      out.push({ id: e.id, name: e.name, state: "soon", from: w.start, until: w.end,
        fromText: dayOf(w.start), untilText: dayOf(w.end),
        prize: PRIZES[e.id] || "prize not published" });
    }
    out.sort(function (a, b) {
      if (a.state !== b.state) return a.state === "running" ? -1 : 1;
      return a.from - b.from;
    });
    return out;
  }

  function running(s, at) {
    return contestRows(s, at).filter(function (r) { return r.state === "running"; });
  }

  function upcoming(s, at) {
    return contestRows(s, at).filter(function (r) { return r.state !== "running"; });
  }

  /* The live event multipliers, one row a key, so the screen prints the same
     numbers events.js hands the systems. */
  function multRows(s, at) {
    at = at == null ? RC.env.now() : at;
    var live = RC.events.activeEvents(s, at), out = [], i, key, m;
    for (i = 0; i < live.length; i++) {
      m = live[i].mult || {};
      for (key in m) {
        if (!Object.prototype.hasOwnProperty.call(m, key)) continue;
        if (typeof m[key] !== "number") continue;
        out.push({ event: live[i].name, key: key, mult: m[key] });
      }
    }
    return out;
  }

  RC.contests = {
    PRIZES: PRIZES,
    contestById: contestById,
    dayOf: dayOf,
    contestRows: contestRows,
    running: running,
    upcoming: upcoming,
    multRows: multRows
  };
})(typeof window !== "undefined" ? window : globalThis);
