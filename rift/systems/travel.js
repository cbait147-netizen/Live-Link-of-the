/* M20 - systems/travel.js
 *
 * The eleven destinations, the four flight speeds, and the trip itself.
 *
 * Owns:  DESTS, destById, flightMinutes, flightCost, fly, land, and the "fly"
 *        action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.travel.
 *
 * Torn numbers, with the page they came from: every destination with its
 * standard travel time, the airstrip time, the WLT benefit time, the business
 * class time and the standard cost.
 * Source: https://wiki.torn.com/wiki/Travel
 *
 * Ours, not Torn's: the id of a destination, what a country's shelf carries and
 * how fast it refills (that is the shop shelf model from M8, applied abroad),
 * and the rule that a trip holds the player until the flight lands.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: the four ways to fly, as a share of the standard time. The page's own
     table gives the exact minutes for each destination, so this map only picks
     which column to read. */
  var SPEEDS = {
    standard: "minutes",
    airstrip: "airstrip",
    wlt: "wlt",
    business: "business"
  };

  var DESTS = [
    { id: 'mexico_ciudad_juarez', name: 'Mexico: Ciudad Juárez', minutes: 24, airstrip: 17, wlt: 12, business: 7, book: 18, cost: 6500 },
    { id: 'cayman_islands_george_town', name: 'Cayman Islands: George Town', minutes: 33, airstrip: 23, wlt: 17, business: 10, book: 25, cost: 10000 },
    { id: 'canada_toronto', name: 'Canada: Toronto', minutes: 39, airstrip: 27, wlt: 19, business: 12, book: 29, cost: 9000 },
    { id: 'hawaii_honolulu', name: 'Hawaii: Honolulu', minutes: 127, airstrip: 89, wlt: 63, business: 38, book: 95, cost: 11000 },
    { id: 'united_kingdom_london', name: 'United Kingdom: London', minutes: 151, airstrip: 106, wlt: 75, business: 45, book: 113, cost: 18000 },
    { id: 'argentina_buenos_aires', name: 'Argentina: Buenos Aires', minutes: 158, airstrip: 111, wlt: 79, business: 47, book: 119, cost: 21000 },
    { id: 'switzerland_zurich', name: 'Switzerland: Zurich', minutes: 166, airstrip: 116, wlt: 83, business: 50, book: 125, cost: 27000 },
    { id: 'japan_tokyo', name: 'Japan: Tokyo', minutes: 213, airstrip: 149, wlt: 107, business: 64, book: 160, cost: 32000 },
    { id: 'china_beijing', name: 'China: Beijing', minutes: 229, airstrip: 160, wlt: 114, business: 69, book: 172, cost: 35000 },
    { id: 'united_arab_emirates_dubai', name: 'United Arab Emirates: Dubai', minutes: 257, airstrip: 180, wlt: 128, business: 77, book: 193, cost: 32000 },
    { id: 'south_africa_johannesburg', name: 'South Africa: Johannesburg', minutes: 282, airstrip: 197, wlt: 141, business: 85, book: 212, cost: 40000 },
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < DESTS.length; i++) BY_ID[DESTS[i].id] = DESTS[i]; })();

  function destById(id) { return BY_ID[id] || null; }

  function flightMinutes(dest, speed) {
    if (!dest) return 0;
    var key = SPEEDS[speed || "standard"] || "minutes";
    return dest[key] || dest.minutes;
  }

  function flightCost(dest) { return dest ? dest.cost : 0; }

  /* A flight takes the cash, puts the player in the air, and holds them until
     the clock reaches the landing time. */
  function fly(s, id, speed) {
    var dest = destById(id);
    if (!dest) throw new util.Fail("There is no such destination.");
    if (s.player.travel) throw new util.Fail("You are already in the air.");
    if ((s.player.level || 1) < 1) throw new util.Fail("You are too new to fly.");
    var cost = flightCost(dest);
    if ((s.player.cash || 0) < cost) throw new util.Fail("Not enough cash for that flight.");
    var mins = flightMinutes(dest, speed);
    s.player.cash -= cost;
    s.player.travel = { to: id, speed: speed || "standard", landsAt: RC.env.now() + mins * util.MIN, from: s.player.country || "city" };
    return { ok: true, to: id, minutes: mins, cost: cost, landsAt: s.player.travel.landsAt };
  }

  /* Landing is the clock's job, not the player's, so a closed tab still lands. */
  function land(s, now) {
    var t = s.player.travel;
    if (!t) return null;
    /* A trip the old shim began has no landsAt. It keeps its own clock and
       lands on the shim's tick, so this phase leaves it alone. */
    if (t.landsAt == null) return null;
    if ((now || RC.env.now()) < t.landsAt) return null;
    s.player.country = t.to;
    s.player.travel = null;
    s.player.stats = s.player.stats || {};
    s.player.stats.travelled = (s.player.stats.travelled || 0) + 1;
    return { ok: true, landed: t.to };
  }

  RC.clock.onTick(function (s, dt, now) { land(s, now); });

  RC.actions.register("fly", function (s, body) { return fly(s, body.to, body.speed); });

  RC.travel = {
    DESTS: DESTS,
    SPEEDS: SPEEDS,
    destById: destById,
    flightMinutes: flightMinutes,
    flightCost: flightCost,
    fly: fly,
    land: land
  };
})(typeof window !== "undefined" ? window : globalThis);
