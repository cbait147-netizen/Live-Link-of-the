/* M5 - systems/gym.js
 *
 * The gyms, the training run, and the gain a run pays.
 *
 * Owns:  GYMS, GYM_*, gymFor, gymGainAt, gymGain, gymHappyCost, gymList,
 *        the "train" action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.gym.
 *
 * Torn numbers, all from the wiki table, imported whole and not sampled:
 *   - 24 standard gyms in three weight classes, each with its own cash unlock
 *     price, 5 or 10 energy per train, and a separate dot rating for strength,
 *     speed, defense and dexterity. A dash in the table means that stat gains
 *     nothing there, which is why Beach Bods has no dexterity.
 *   - 8 specialist gyms: 25 or 50 energy, 7.5 to 10.0 dots, gated on a stat
 *     ratio, on George's, on a Xanax plus Ecstasy count, or on an invite.
 *   - Crim's Gym, reachable only from jail, 5 energy, the best defense of the
 *     light gyms.
 *   - A train costs 40 to 60 percent of the energy it used in happiness,
 *     whatever the energy came from. A 50-energy run is 20 to 30 happy.
 *   Source: https://wiki.torn.com/wiki/Gym
 *
 *   - A gym opens on gym EXP, not on cash alone: the next gym unlocks once
 *     you have trained enough energy to reach its estimate, and then you pay
 *     the membership fee to join. After George's no gym EXP is gained at all.
 *     Source: https://wiki.torn.com/wiki/Gym (About, and the "Estimate E for
 *     next gym" column of each table).
 *
 * The gain formula is also the wiki's, not ours. It is published on the Gym
 * page under Training Formulas > Gym Gains Formula as "currently the most
 * accurate formula to predict your gym gains", with a, b, c, d and e listed as
 * estimated constants. Torn has never published an official formula, so the
 * wiki's community estimate is what this file implements, unchanged:
 *
 *   (Modifiers) * (Gym Dots) * (Energy Per Train) *
 *     [ (a*ln(Happy+b) + c) * (Stat Total) + d*(Happy+b) + e ]
 *
 *   a = 3.480061091e-7   b = 250   c = 3.091619094e-6
 *   d = 6.82775184551527e-5   e = -0.0301431777
 *
 * Source: https://wiki.torn.com/wiki/Gym#Gym_Gains_Formula
 * The happy loss above is the same page, section Happy Loss.
 *
 * Numbers in this file that are not from that page: none. If a constant here
 * ever stops matching the wiki, the wiki wins.
 *
 * Torn's jail rule, from https://wiki.torn.com/wiki/Jail : "You can do your gym
 * training at Crims. You cannot train dexterity, but you can train the other
 * three stats." Ours, and marked here: while a sentence runs, the jail gym is
 * the only door the train action opens, and dexterity is refused by name.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Our model, not Torn's published formula. */
  var GYM_A = 3.480061091e-7;
  var GYM_B = 250;
  var GYM_C = 3.091619094e-6;
  var GYM_D = 6.82775184551527e-5;
  var GYM_E = -0.0301431777;

  var GYM_HAPPY_MIN = 0.40;
  var GYM_HAPPY_MAX = 0.60;

  /* The gym EXP each gym needs before it can be joined. The wiki prints this
     as "Estimate E for next gym" on the row of the gym before it: Premier's
     row says 200, so Average Joes needs 200, and so on down the ladder.
     Source: https://wiki.torn.com/wiki/Gym */
  var GYM_EXP = {
    premier: 0, averagejoes: 200, woodys: 500, beachbods: 1000,
    silver: 2000, pourfemme: 2750, daviesden: 3000, global: 3500,
    knuckleheads: 4000, pioneer: 6000, anabolic: 7000, core: 8000,
    racing: 11000, cardio: 12420, legsbums: 18000, deepburn: 18100,
    apollo: 24140, gunshop: 31260, force: 36610, chachas: 46640,
    atlas: 56520, lastround: 67775, theedge: 84535, georges: 106305
  };

  /* row: id, name, cost, energy, dots [str, spd, def, dex], tier, req
     A null dot means the table shows a dash: no gain in that stat there. */
  var RAW = [
    ["premier",     "Premier Fitness",      10,          5,  [2.0, 2.0, 2.0, 2.0],  "light"],
    ["averagejoes", "Average Joes",         100,         5,  [2.4, 2.4, 2.8, 2.4],  "light"],
    ["woodys",      "Woody's Workout",      250,         5,  [2.8, 3.2, 3.0, 2.8],  "light"],
    ["beachbods",   "Beach Bods",           500,         5,  [3.2, 3.2, 3.2, null], "light"],
    ["silver",      "Silver Gym",           1000,        5,  [3.4, 3.6, 3.4, 3.2],  "light"],
    ["pourfemme",   "Pour Femme",           2500,        5,  [3.4, 3.6, 3.6, 3.8],  "light"],
    ["daviesden",   "Davies Den",           5000,        5,  [3.7, null, 3.7, 3.7], "light"],
    ["global",      "Global Gym",           10000,       5,  [4.0, 4.0, 4.0, 4.0],  "light"],

    ["knuckleheads","Knuckle Heads",        50000,       10, [4.8, 4.4, 4.0, 4.2],  "middle"],
    ["pioneer",     "Pioneer Fitness",      100000,      10, [4.4, 4.5, 4.8, 4.4],  "middle"],
    ["anabolic",    "Anabolic Anomalies",   250000,      10, [5.0, 4.5, 5.2, 4.5],  "middle"],
    ["core",        "Core",                 500000,      10, [5.0, 5.2, 5.0, 5.0],  "middle"],
    ["racing",      "Racing Fitness",       1000000,     10, [5.0, 5.4, 4.8, 5.2],  "middle"],
    ["cardio",      "Complete Cardio",      2000000,     10, [5.5, 5.8, 5.5, 5.2],  "middle"],
    ["legsbums",    "Legs, Bums and Tums",  3000000,     10, [null, 5.6, 5.6, 5.8], "middle"],
    ["deepburn",    "Deep Burn",            5000000,     10, [6.0, 6.0, 6.0, 6.0],  "middle"],

    ["apollo",      "Apollo Gym",           7500000,     10, [6.0, 6.2, 6.4, 6.2],  "heavy"],
    ["gunshop",     "Gun Shop",             10000000,    10, [6.6, 6.4, 6.2, 6.2],  "heavy"],
    ["force",       "Force Training",       15000000,    10, [6.4, 6.6, 6.4, 6.8],  "heavy"],
    ["chachas",     "Cha Cha's",            20000000,    10, [6.4, 6.4, 6.8, 7.0],  "heavy"],
    ["atlas",       "Atlas",                30000000,    10, [7.0, 6.4, 6.4, 6.6],  "heavy"],
    ["lastround",   "Last Round",           50000000,    10, [6.8, 6.6, 7.0, 6.6],  "heavy"],
    ["theedge",     "The Edge",             75000000,    10, [6.8, 7.0, 7.0, 6.8],  "heavy"],
    ["georges",     "George's",             100000000,   10, [7.3, 7.3, 7.3, 7.3],  "heavy"],

    ["balboas",     "Balboas Gym",          50000000,    25, [null, null, 7.5, 7.5], "specialist",
      { kind: "ratio", high: ["defense", "dexterity"], low: ["strength", "speed"], margin: 1.25, needsGym: "chachas" }],
    ["frontline",   "Frontline Fitness",    50000000,    25, [7.5, 7.5, null, null], "specialist",
      { kind: "ratio", high: ["strength", "speed"], low: ["dexterity", "defense"], margin: 1.25, needsGym: "chachas" }],
    ["gym3000",     "Gym 3000",             100000000,   50, [8.0, null, null, null], "specialist",
      { kind: "dominant", stat: "strength", margin: 1.25, needsGym: "georges" }],
    ["isoyamas",    "Mr. Isoyamas",         100000000,   50, [null, null, 8.0, null], "specialist",
      { kind: "dominant", stat: "defense", margin: 1.25, needsGym: "georges" }],
    ["rebound",     "Total Rebound",        100000000,   50, [null, 8.0, null, null], "specialist",
      { kind: "dominant", stat: "speed", margin: 1.25, needsGym: "georges" }],
    ["elites",      "Elites",               100000000,   50, [null, null, null, 8.0], "specialist",
      { kind: "dominant", stat: "dexterity", margin: 1.25, needsGym: "georges" }],
    ["sportslab",   "The Sports Science Lab", 500000000, 25, [9.0, 9.0, 9.0, 9.0],   "specialist",
      { kind: "drugs", max: 150, needsGym: "lastround" }],
    ["fightclub",   "Fight Club",           2147483647,  10, [10.0, 10.0, 10.0, 10.0], "specialist",
      { kind: "invite" }],

    ["jail",        "Jail Gym",             0,           5,  [3.4, 3.4, 4.5, null], "jail",
      { kind: "jail" }]
  ];

  var STAT_KEYS = ["strength", "speed", "defense", "dexterity"];

  var GYMS = (function () {
    var out = [], i, r;
    for (i = 0; i < RAW.length; i++) {
      r = RAW[i];
      out.push({
        id: r[0], name: r[1], cost: r[2], energy: r[3], tier: r[5],
        dots: { strength: r[4][0], speed: r[4][1], defense: r[4][2], dexterity: r[4][3] },
        req: r[6] || null,
        exp: GYM_EXP[r[0]] || 0,
        jail: r[0] === "jail"
      });
    }
    return out;
  })();

  function byId(id) {
    for (var i = 0; i < GYMS.length; i++) if (GYMS[i].id === id) return GYMS[i];
    return null;
  }

  /* The four battle stats live on player.battle, the shape save.js creates and
     util.battleTotal reads. player.stats is the counters block, not this. */
  function battle(s) {
    return s.player.battle || (s.player.battle = { strength: 0, speed: 0, defense: 0, dexterity: 0 });
  }

  /* Two different questions, kept apart because Torn answers them differently:
     gateOpen is whether the door will open at all (gym EXP for a standard gym,
     the listed condition for a specialist one), and owned is whether the
     membership has been paid for. A specialist gym can be lost again when the
     condition stops holding, but the membership stays. */
  function gateOpen(s, g) {
    if (g.jail) return (s.player.jailUntil || 0) > RC.env.now();
    if (g.tier === "specialist" || g.req) {
      var q0 = g.req;
      if (!q0) return true;
      if (q0.kind === "invite") return !!s.player.fightClubInvite;
      if (q0.needsGym && (s.player.gyms || []).indexOf(q0.needsGym) < 0) return false;
      var b0 = battle(s);
      if (q0.kind === "ratio") {
        var hi0 = 0, lo0 = 0, j;
        for (j = 0; j < q0.high.length; j++) hi0 += b0[q0.high[j]] || 0;
        for (j = 0; j < q0.low.length; j++) lo0 += b0[q0.low[j]] || 0;
        return lo0 <= 0 ? hi0 > 0 : hi0 >= lo0 * q0.margin;
      }
      if (q0.kind === "dominant") {
        var mine0 = b0[q0.stat] || 0, other0 = 0, k0;
        for (k0 in b0) if (k0 !== q0.stat && (b0[k0] || 0) > other0) other0 = b0[k0];
        return other0 <= 0 ? mine0 > 0 : mine0 >= other0 * q0.margin;
      }
      if (q0.kind === "drugs") return (s.player.drugsTaken || 0) <= q0.max;
      return true;
    }
    return (s.player.gymExp || 0) >= (g.exp || 0);
  }

  function owned(s, g) {
    if (g.jail) return gateOpen(s, g);
    return (s.player.gyms || []).indexOf(g.id) >= 0;
  }

  /* Can the player train here right now: door open and membership in hand. */
  function unlocked(s, g) {
    if (!gateOpen(s, g)) return false;
    if (!owned(s, g)) return false;
    var q = g.req;
    if (!q) return true;
    if (q.needsGym && (s.player.gyms || []).indexOf(q.needsGym) < 0) return false;
    var b = battle(s);
    if (q.kind === "ratio") {
      var hi = 0, lo = 0, i;
      for (i = 0; i < q.high.length; i++) hi += b[q.high[i]] || 0;
      for (i = 0; i < q.low.length; i++) lo += b[q.low[i]] || 0;
      return lo <= 0 ? hi > 0 : hi >= lo * q.margin;
    }
    if (q.kind === "dominant") {
      var mine = b[q.stat] || 0, other = 0, k;
      for (k in b) if (k !== q.stat && (b[k] || 0) > other) other = b[k];
      return other <= 0 ? mine > 0 : mine >= other * q.margin;
    }
    if (q.kind === "drugs") return (s.player.drugsTaken || 0) <= q.max;
    if (q.kind === "invite") return !!s.player.fightClubInvite;
    return true;
  }

  /* The best gym for a stat the player can actually enter: highest dots in
     that stat, and a gym that does not train it is never the answer. */
  function gymFor(s, stat) {
    var best = null, i, g, d;
    for (i = 0; i < GYMS.length; i++) {
      g = GYMS[i];
      d = g.dots[stat];
      if (!d) continue;
      if (!unlocked(s, g)) continue;
      if (!best || d > best.dots[stat] || (d === best.dots[stat] && g.energy > best.energy)) best = g;
    }
    return best || byId("premier");
  }

  function gymGainAt(s, happiness, stat, gym) {
    var g = gym || gymFor(s, stat || "strength");
    var total = util.battleTotal(s);
    var h = Math.max(0, happiness || 0);
    var core = (GYM_A * Math.log(h + GYM_B) + GYM_C) * total + GYM_D * (h + GYM_B) + GYM_E;
    /* Ours: the faction Steadfast branch trains one stat at a time, so its key
       carries the stat name. */
    var raw = (1 + util.bonus(s, "gym") + util.bonus(s, "gym_" + stat)) *
      (g.dots[stat] || 0) * g.energy * core;
    return Math.max(1, Math.round(raw));
  }

  function gymGain(s, stat) { return gymGainAt(s, s.player.happiness, stat); }

  /* The happy a training session costs is 40 to 60 percent of the energy it
     used (Torn's "2 to 3 happiness a train"); the dice come in from the caller,
     so a test can pin them. */
  function gymHappyCost(energy, rnd) {
    var r = rnd || RC.env.rnd;
    return Math.max(1, Math.round(energy * (GYM_HAPPY_MIN + r() * (GYM_HAPPY_MAX - GYM_HAPPY_MIN))));
  }

  /* Every row the gym screen prints, from the same source the header reads. */
  function gymList(s) {
    var out = [], i, g, row;
    for (i = 0; i < GYMS.length; i++) {
      g = GYMS[i];
      row = {
        id: g.id, name: g.name, cost: g.cost, energy: g.energy, tier: g.tier,
        dots: g.dots,
        expNeeded: g.exp || 0,
        gateOpen: gateOpen(s, g),
        owned: owned(s, g),
        unlocked: unlocked(s, g),
        gain: g.dots.strength ? gymGainAt(s, s.player.happiness, "strength", g) : 0
      };
      out.push(row);
    }
    return out;
  }

  /* Buy a membership. Cash leaves, the id lands in player.gyms. */
  function buy(s, id) {
    var g = byId(id);
    if (!g) throw new util.Fail("There is no gym by that name.");
    if (g.jail) throw new util.Fail("You cannot buy your way into the jail gym.");
    if ((s.player.gyms || []).indexOf(id) >= 0) throw new util.Fail("You already hold that membership.");
    if (!gateOpen(s, g)) {
      throw new util.Fail("You need " + g.exp + " gym EXP to join " + g.name + ", and you have " +
        Math.floor(s.player.gymExp || 0) + ".");
    }
    if (s.player.cash < g.cost) throw new util.Fail("Not enough cash for that membership.");
    s.player.cash -= g.cost;
    (s.player.gyms || (s.player.gyms = [])).push(id);
    return { ok: true, gym: id, cost: g.cost };
  }

  /* Torn: a prisoner trains at Crim's Gym, and dexterity does not train in a
     cell. Ours: the cell's gym is the only door open while the sentence runs. */
  function jailedNow(s) {
    return RC.jail ? RC.jail.inJail(s) : (s.player.jailUntil || 0) > RC.env.now();
  }

  RC.actions.register("train", function (s, body) {
    var stat = body.stat || "strength";
    if (STAT_KEYS.indexOf(stat) < 0) throw new util.Fail("That is not a stat you can train.");
    var jailed = jailedNow(s);
    if (jailed && stat === "dexterity") {
      throw new util.Fail("You cannot train dexterity in a cell.");
    }
    var g = body.gym ? byId(body.gym) : (jailed ? byId("jail") : gymFor(s, stat));
    if (jailed && g && !g.jail) {
      throw new util.Fail("A prisoner trains at the jail gym.");
    }
    if (!g) throw new util.Fail("That gym does not exist.");
    if (!unlocked(s, g)) throw new util.Fail("You cannot train there yet.");
    if (!g.dots[stat]) throw new util.Fail("That gym does not train " + stat + ".");
    if (s.player.energy < g.energy) throw new util.Fail("Not enough energy for a session there.");

    var gain = gymGainAt(s, s.player.happiness, stat, g);
    var happy = gymHappyCost(g.energy);
    s.player.energy -= g.energy;
    s.player.happiness = Math.max(0, s.player.happiness - happy);
    battle(s)[stat] = (battle(s)[stat] || 0) + gain;
    /* Gym EXP is the energy trained, and it stops once George's is unlocked:
       the wiki says no gym exp is gained after that. */
    if ((s.player.gyms || []).indexOf("georges") < 0 && !g.jail) {
      s.player.gymExp = (s.player.gymExp || 0) + g.energy;
    }
    return { ok: true, stat: stat, gym: g.id, gain: gain, energy: g.energy, happy: happy,
      gymExp: Math.floor(s.player.gymExp || 0) };
  });

  RC.actions.register("buyGym", function (s, body) { return buy(s, body.gym); });

  /* Issue #71: the gym EXP figures the screen reads, exposed so a caller can
     read the same percentage before and after a session. */
  function exp(s) {
    var cur = Math.floor((s && s.player && s.player.gymExp) || 0);
    var list = gymList(s);
    var next = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].expNeeded > cur && (!next || list[i].expNeeded < next.expNeeded)) next = list[i];
    }
    var pct = next ? Math.min(100, Math.floor(cur / next.expNeeded * 100)) : 100;
    return { gymExp: cur, nextGym: next ? next.id : null,
      expNeeded: next ? next.expNeeded : 0, pct: pct };
  }

  RC.gym = {
    GYMS: GYMS,
    exp: exp,
    STAT_KEYS: STAT_KEYS,
    GYM_A: GYM_A, GYM_B: GYM_B, GYM_C: GYM_C, GYM_D: GYM_D, GYM_E: GYM_E,
    GYM_HAPPY_MIN: GYM_HAPPY_MIN, GYM_HAPPY_MAX: GYM_HAPPY_MAX,
    GYM_EXP: GYM_EXP,
    byId: byId,
    gateOpen: gateOpen,
    owned: owned,
    unlocked: unlocked,
    gymFor: gymFor,
    gymGainAt: gymGainAt,
    gymGain: gymGain,
    gymHappyCost: gymHappyCost,
    gymList: gymList
  };
})(typeof window !== "undefined" ? window : globalThis);
