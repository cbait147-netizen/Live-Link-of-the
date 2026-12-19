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
 *   - Energy refill and nerve refill are 30 points each, once per day,
 *     resetting at the new day, which is 00:00.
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

  /* Torn, https://wiki.torn.com/wiki/Point §Points Building: every row of the
     table, plus the honor bars the same page lists by price and level. */
  var BUILDING = [
    { key: "refillEnergy", name: "Refill Energy Bar", cost: 30, note: "Once a day, reset at 00:00" },
    { key: "refillNerve", name: "Refill Nerve Bar", cost: 30, note: "Once a day" },
    { key: "stockTicker", name: "Stock Ticker", cost: 50, note: "One time" },
    { key: "friendCap", name: "Friend Capacity", cost: 50, note: "Up to 500" },
    { key: "enemyCap", name: "Enemy Capacity", cost: 50, note: "Up to 500" },
    { key: "targetCap", name: "Target Capacity", cost: 50, note: "Up to 500" },
    { key: "loadoutCap", name: "Loadout Capacity", cost: 50, note: "Up to 6/6" },
    { key: "racingLicense", name: "Racing License", cost: 50, note: "One time" },
    { key: "displayCase", name: "Display Cabinet", cost: 100, note: "One time" },
    { key: "bazaar", name: "Bazaar", cost: 250, note: "One time (sales with no tax)" },
    { key: "merit", name: "One Merit", cost: 300, note: "Up to half your level" },
    { key: "meritReset", name: "Reset Merits", cost: 500, note: "500 to 5,000: +250 up to 1,000, then +500 to a cap of 5,000" },
    { key: "bunker", name: "Big Al's Bunker", cost: 2500, note: "Trade old weapons and armour for bunker bucks" }
  ];

  var HONOR_BARS = [
    { name: "Globule", cost: 500, level: 5 }, { name: "Acute", cost: 500, level: 10 },
    { name: "Retro", cost: 500, level: 15 }, { name: "The Socialist", cost: 600, level: 20 },
    { name: "Jack Of All Trades", cost: 600, level: 25 }, { name: "Serenity", cost: 600, level: 30 },
    { name: "Futurity", cost: 700, level: 35 }, { name: "Constellations", cost: 700, level: 40 },
    { name: "Parallel", cost: 700, level: 45 }, { name: "Labyrinth", cost: 700, level: 50 },
    { name: "Proven Capacity", cost: 800, level: 55 }, { name: "Master Of One", cost: 800, level: 60 },
    { name: "Globally Effective", cost: 800, level: 65 }, { name: "Glimmer", cost: 800, level: 70 },
    { name: "Supernova", cost: 900, level: 75 }, { name: "Pepperoni", cost: 900, level: 80 },
    { name: "Resistance", cost: 1000, level: 85 }, { name: "Electric Dream", cost: 1000, level: 90 },
    { name: "Brainz", cost: 1300, level: 95 }, { name: "Survivor", cost: 1500, level: 100 }
  ];
  var OTHER_STYLES = [{ name: "Hairstyles", cost: 50 }, { name: "Backdrops", cost: 100 }];

  /* Torn, §How To Earn Points: every way the page lists. */
  var EARN = [
    "Buy from the Points Market (the main source).",
    "Donate to the game, or subscribe: 90 points a month or 1,080 a year, with a daily withdrawal of 10,000 / 5,000 / 2,500 / 1,000.",
    "Pawn Shop crime (Crimes 1.0, 13 nerve, Side Door): 3 to 7 points.",
    "Newspaper writing (level 10): 250 per article or comic.",
    "Museum (after Bachelor of History): 10 for a full flower or plushie set, up to 10,000 for the Egyptian charm.",
    "Referrals: 250 points.",
    "Spin The Wheel: 1 / 5 / 25 / 100.",
    "PTS stock block: 100 points every 7 days per increment."
  ];

  /* Torn, §Points Market: a point is capped at $100,000. */
  var MARKET_CAP = 100000;
  var NOTES = ["A free refill must be used before the daily one.", "A free merit reset does not raise the price of the next one."];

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
    if (RC.awards) RC.awards.bump(s, which === "nerve" ? "nerve.refills" : "energy.refills", 1);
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

  function resetMerits(s, free) {
    var resets = s.player.meritResets || 0;
    var cost = meritResetCost(resets);
    /* M42: a free reset does not charge points and does not raise the price
       of the next paid one. */
    if (!free) {
      pointsSpend(s, cost, "merit reset " + (resets + 1), "meritReset:" + (resets + 1));
      s.player.meritResets = resets + 1;
    }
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
    return { ok: true, cost: free ? 0 : cost, free: !!free,
      nextCost: meritResetCost((s.player.meritResets || 0) + 1), merits: s.player.merits };
  }

  RC.actions.register("refill", function (s, body) { return refill(s, body.which || "energy"); });
  RC.actions.register("buyMerit", function (s) { return buyMerit(s); });
  RC.actions.register("resetMerits", function (s) { return resetMerits(s); });

  RC.points = {
    POINT_COST: POINT_COST,
    BUILDING: BUILDING,
    HONOR_BARS: HONOR_BARS,
    OTHER_STYLES: OTHER_STYLES,
    EARN: EARN,
    MARKET_CAP: MARKET_CAP,
    NOTES: NOTES,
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
