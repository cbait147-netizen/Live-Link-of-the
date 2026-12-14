/* M10 - systems/points.js
 *
 * Points: where they come from, what they buy, and the one key that stops a
 * double tap from buying twice.
 *
 * Owns:  POINT_COST, refillCost, meritResetCost, pointsAdd, pointsSpend,
 *        deliveryKey, refill, buyMerit, resetMerits, and the actions
 *        "refill", "buyMerit", "resetMerits".
 * Needs: RC.util, RC.clock, RC.actions, RC.save.
 * Exposes: RC.points.
 *
 * Torn numbers, with the page each came from:
 *   - Energy refill, nerve refill and casino token refill are 30 points each,
 *     once per day, resetting at the new day, which is 00:00.
 *   - Stock Ticker 50 (once), Racing License 50 (once), Friend, Enemy, Target
 *     and Loadout capacity 50 each, Display Cabinet 100 (once), Bazaar 250
 *     (once), Big Al's Bunker 2,500.
 *   - One merit is 300 points, and only one can be bought per two levels.
 *   - A merit reset is 500 points, and each reset after it costs 250 more up to
 *     1,000, then 500 more up to a cap of 5,000 per reset.
 *   Source: https://wiki.torn.com/wiki/Points
 *
 * Ours, not Torn's: the delivery key (Torn simply does not double-deliver, and
 * this is the mechanism that makes that true here), and the points ledger.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var POINT_COST = {
    refillEnergy: 30,
    refillNerve: 30,
    refillCasino: 30,
    stockTicker: 50,
    racingLicense: 50,
    friendCap: 50,
    enemyCap: 50,
    targetCap: 50,
    loadoutCap: 50,
    displayCase: 100,
    bazaar: 250,
    merit: 300,
    meritReset: 500,
    bunker: 2500
  };

  /* The one-time purchases, so a second buy is refused instead of silently
     charging again. */
  var ONCE = {
    stockTicker: "stockTicker",
    racingLicense: "racingLicense",
    displayCase: "displayCase",
    bazaar: "bazaar",
    bunker: "bunker"
  };

  function refillCost() { return POINT_COST.refillEnergy; }

  /* 500, then 250 more each time up to 1,000, then 500 more each time up to
     5,000. `resets` is how many resets have already been bought. */
  function meritResetCost(resets) {
    var n = Math.max(0, resets || 0);
    var cost = POINT_COST.meritReset + 250 * n;
    if (cost > 1000) cost = 1000 + 500 * (n - 2);
    return Math.min(5000, cost);
  }

  /* Ours: the ledger is the screen's history, so it keeps the direction of
     every row and the last 500 of them. */
  var POINTS_LOG_MAX = 500;
  function logRow(s, n, dir, why) {
    s.pointsLog = s.pointsLog || [];
    s.pointsLog.push({ at: RC.env.now(), n: n, dir: dir, why: why || "" });
    if (s.pointsLog.length > POINTS_LOG_MAX) s.pointsLog.splice(0, s.pointsLog.length - POINTS_LOG_MAX);
  }

  function pointsAdd(s, n, why) {
    s.player.points = (s.player.points || 0) + n;
    logRow(s, n, "in", why);
    return s.player.points;
  }

  /* One key per delivery. The key is written before the goods are handed over,
     so a second call with the same key finds it and refuses instead of paying
     twice for one purchase. */
  function deliveryKey(s, key) {
    s.deliveries = s.deliveries || {};
    if (s.deliveries[key]) return false;
    s.deliveries[key] = RC.env.now();
    return true;
  }

  /* The balance is read before anything is written. A failed purchase must
     never leave its delivery key behind: the key is written only after the
     money is there, so the same purchase can be tried again once it is. */
  function pointsSpend(s, cost, why, key) {
    if ((s.player.points || 0) < cost) throw new util.Fail("You do not have enough points.");
    if (key && !deliveryKey(s, key)) throw new util.Fail("That has already been delivered.");
    s.player.points -= cost;
    logRow(s, -cost, "out", why);
    return s.player.points;
  }

  /* ---------------------------------------------------------------- refills
     One of each per day, and the day turns over at 00:00 local. */
  function refill(s, which) {
    var now = RC.env.now();
    var day = RC.clock.dayKey(now);
    s.refillDay = s.refillDay || {};
    var key = which || "energy";
    if (s.refillDay[key] === day) throw new util.Fail("You have already refilled that today.");
    pointsSpend(s, POINT_COST["refill" + key.charAt(0).toUpperCase() + key.slice(1)], "refill " + key,
      "refill:" + key + ":" + day);
    s.refillDay[key] = day;

    if (key === "energy") s.player.energy = RC.clock.maxEnergy(s);
    else if (key === "nerve") s.player.nerve = RC.clock.maxNerve(s);
    else if (key === "casino") s.player.tokens = RC.clock.maxEnergy(s);

    return { ok: true, which: key, points: s.player.points };
  }

  /* ---------------------------------------------------------------- merits */
  function buyMerit(s) {
    var level = s.player.level || 1;
    var cap = Math.floor(level / 2);
    s.player.meritsBought = s.player.meritsBought || 0;
    if (s.player.meritsBought >= cap) {
      throw new util.Fail("You can only buy " + cap + " merits at level " + level + ".");
    }
    pointsSpend(s, POINT_COST.merit, "one merit", "merit:" + (s.player.meritsBought + 1));
    s.player.meritsBought++;
    s.player.merits = (s.player.merits || 0) + 1;
    return { ok: true, merits: s.player.merits, bought: s.player.meritsBought, cap: cap };
  }

  function resetMerits(s) {
    var resets = s.player.meritResets || 0;
    var cost = meritResetCost(resets);
    pointsSpend(s, cost, "merit reset " + (resets + 1), "meritReset:" + (resets + 1));
    s.player.meritResets = resets + 1;
    /* Every spent merit comes back as an unspent one to place again. The sum is
       taken here because util.meritSpent() answers for one upgrade at a time. */
    var spent = 0, k, table = s.player.meritSpent || {};
    for (k in table) {
      if (!Object.prototype.hasOwnProperty.call(table, k)) continue;
      var lvl = table[k] || 0;
      spent += (lvl * (lvl + 1)) / 2;
    }
    s.player.merits = (s.player.merits || 0) + spent;
    s.player.meritSpent = {};
    return { ok: true, cost: cost, nextCost: meritResetCost(resets + 1), merits: s.player.merits };
  }

  RC.actions.register("refill", function (s, body) { return refill(s, body.which || "energy"); });
  RC.actions.register("buyMerit", function (s) { return buyMerit(s); });
  RC.actions.register("resetMerits", function (s) { return resetMerits(s); });

  RC.points = {
    POINT_COST: POINT_COST,
    ONCE: ONCE,
    refillCost: refillCost,
    meritResetCost: meritResetCost,
    pointsAdd: pointsAdd,
    pointsSpend: pointsSpend,
    deliveryKey: deliveryKey,
    refill: refill,
    buyMerit: buyMerit,
    resetMerits: resetMerits
  };
})(typeof window !== "undefined" ? window : globalThis);
