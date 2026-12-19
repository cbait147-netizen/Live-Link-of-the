/* M5 - systems/gym.js
 *
 * The gyms, the training run, and the gain a run pays.
 *
 * Owns:  GYMS, GYM_*, gymFor, gymGainAt, gymGain, gymHappyBand, gymHappyCost,
 *        gymList, gateOpen, gateMissing, unlocked, buy, the "train" action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.gym.
 *
 * Source: /v2/torn/gyms, the 33-row snapshot supplied for this issue, kept
 * in the same order and with the same values. A null dot is the API's zero:
 * the gym does not train that stat, and the screen prints it as 0.
 *   - 24 standard gyms across Lightweight, Middleweight and Heavyweight.
 *   - 8 Specialist gyms, each carrying Torn's own unlock requirement
 *     (issue #127) on its row. Requirement text is printed verbatim in the
 *     membership panel and returned when buying or training is refused.
 *   - The Yard (id "jail"), reachable only from jail, 5 energy and $0.
 *   - The Unknown gym costs 2147483647 and is invite only: it stays in GYMS
 *     but is never offered for sale and never trainable.
 *
 * Torn's happiness rule (wiki /wiki/Gym "Happy Loss", /wiki/Happy "Losing
 * Happy"): a train costs 40-60% of the energy used for that train, whatever
 * the source of the energy. At 5 energy that is 2 to 3 happy; at 10 energy
 * 4 to 6; at 25 energy 10 to 15; at 50 energy 20 to 30. Every session draws
 * its own value inside the band, and a batched train draws once per session.
 *
 * A standard gym opens on gym EXP: the next gym unlocks once you have trained
 * enough energy to reach its absolute threshold, then you pay the fee to join.
 * After George's no gym EXP is gained. The screen prints the percentage.
 *
 * A specialist door opens only while both its named earlier gym is unlocked
 * and its stat / lifetime drug condition holds. When the condition stops
 * holding the player loses access to training there, but the paid membership
 * stays in player.gyms so it is never charged again.
 *
 * The gain formula is the wiki's community estimate, unchanged:
 *
 *   (Modifiers) * (Gym Dots) * (Energy Per Train) *
 *     [ (a*ln(Happy+b) + c) * (Stat Total) + d*(Happy+b) + e ]
 *
 *   a = 3.480061091e-7   b = 250   c = 3.091619094e-6
 *   d = 6.82775184551527e-5   e = -0.0301431777
 *
 * Source: https://wiki.torn.com/wiki/Gym#Gym_Gains_Formula
 *
 * Torn's jail rule: while a sentence runs, the jail gym is the only door the
 * train action opens, and dexterity is refused by name.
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

  /* Torn's rule: 40-60% of the energy used, per session. */
  var GYM_HAPPY_RATE_MIN = 0.4;
  var GYM_HAPPY_RATE_MAX = 0.6;
  /* The 5-energy band, kept as named figures for callers that read them. */
  var GYM_HAPPY_MIN = 2;
  var GYM_HAPPY_MAX = 3;

  /* Absolute gym EXP thresholds for the standard ladder. The screen turns
     these into the percentage shown in a locked cell. */
  var GYM_EXP = {
    premier: 0, averagejoes: 200, woodys: 500, beachbods: 1000,
    silver: 2000, pourfemme: 2750, daviesden: 3000, global: 3500,
    knuckleheads: 4000, pioneer: 6000, anabolic: 7000, core: 8000,
    racing: 11000, cardio: 12420, legsbums: 18000, deepburn: 18100,
    apollo: 24140, gunshop: 31260, force: 36610, chachas: 46640,
    atlas: 56520, lastround: 67775, theedge: 84535, georges: 106305
  };

  /* Torn's unlock condition for each specialist row (issue #127). The text
     is the sentence the membership panel and a refusal print, word for word. */
  var SPECIALIST_REQ = {
    balboas: {
      kind: "ratio", needsGym: "chachas", high: ["defense", "dexterity"],
      low: ["strength", "speed"], margin: 1.25,
      text: "Cha Cha's unlocked; (Defense + Dexterity) at least 1.25 x (Strength + Speed)"
    },
    frontline: {
      kind: "ratio", needsGym: "chachas", high: ["strength", "speed"],
      low: ["defense", "dexterity"], margin: 1.25,
      text: "Cha Cha's unlocked; (Strength + Speed) at least 1.25 x (Defense + Dexterity)"
    },
    gym3000: {
      kind: "dominant", needsGym: "georges", stat: "strength", margin: 1.25,
      text: "George's unlocked; Strength at least 1.25 x the second highest stat"
    },
    isoyamas: {
      kind: "dominant", needsGym: "georges", stat: "defense", margin: 1.25,
      text: "George's unlocked; Defense at least 1.25 x the second highest stat"
    },
    rebound: {
      kind: "dominant", needsGym: "georges", stat: "speed", margin: 1.25,
      text: "George's unlocked; Speed at least 1.25 x the second highest stat"
    },
    elites: {
      kind: "dominant", needsGym: "georges", stat: "dexterity", margin: 1.25,
      text: "George's unlocked; Dexterity at least 1.25 x the second highest stat"
    },
    sportslab: {
      kind: "drugs", needsGym: "lastround", max: 150,
      text: "Last Rounds unlocked; lifetime Xanax plus Ecstasy taken no more than 150"
    },
    unknown: {
      kind: "invite", never: true,
      text: "Invite only, never purchasable and never trainable"
    }
  };

  /* row: id, name, cost, energy, dots [str, spd, def, dex], tier, req
     The table is /v2/torn/gyms order and values, all 33 rows. A null dot is
     the API's zero (no training in that stat). */
  var RAW = [
    ["premier",     "Premier Fitness",      10,          5,  [2.0, 2.0, 2.0, 2.0],  "Lightweight"],
    ["averagejoes", "Average Joes",         100,         5,  [2.4, 2.4, 2.8, 2.4],  "Lightweight"],
    ["woodys",      "Woody's Workout Club", 250,         5,  [2.8, 3.2, 3.0, 2.8],  "Lightweight"],
    ["beachbods",   "Beach Bods",           500,         5,  [3.2, 3.2, 3.2, null], "Lightweight"],
    ["silver",      "Silver Gym",           1000,        5,  [3.4, 3.6, 3.4, 3.2],  "Lightweight"],
    ["pourfemme",   "Pour Femme",           2500,        5,  [3.4, 3.6, 3.6, 3.8],  "Lightweight"],
    ["daviesden",   "Davies Den",           5000,        5,  [3.7, null, 3.7, 3.7], "Lightweight"],
    ["global",      "Global Gym",           10000,       5,  [4.0, 4.0, 4.0, 4.0],  "Lightweight"],

    ["knuckleheads","Knuckle Heads",        50000,       10, [4.8, 4.4, 4.0, 4.2],  "Middleweight"],
    ["pioneer",     "Pioneer Fitness",      100000,      10, [4.4, 4.6, 4.8, 4.4],  "Middleweight"],
    ["anabolic",    "Anabolic Anomalies",   250000,      10, [5.0, 4.6, 5.2, 4.6],  "Middleweight"],
    ["core",        "Core",                 500000,      10, [5.0, 5.2, 5.0, 5.0],  "Middleweight"],
    ["racing",      "Racing Fitness",       1000000,     10, [5.0, 5.4, 4.8, 5.2],  "Middleweight"],
    ["cardio",      "Complete Cardio",      2000000,     10, [5.5, 5.8, 5.5, 5.2],  "Middleweight"],
    ["legsbums",    "Legs, Bums and Tums",  3000000,     10, [null, 5.6, 5.6, 5.8], "Middleweight"],
    ["deepburn",    "Deep Burn",            5000000,     10, [6.0, 6.0, 6.0, 6.0],  "Middleweight"],

    ["apollo",      "Apollo Gym",           7500000,     10, [6.0, 6.2, 6.4, 6.2],  "Heavyweight"],
    ["gunshop",     "Gun Shop",             10000000,    10, [6.6, 6.4, 6.2, 6.2],  "Heavyweight"],
    ["force",       "Force Training",       15000000,    10, [6.4, 6.6, 6.4, 6.8],  "Heavyweight"],
    ["chachas",     "Cha Cha's",            20000000,    10, [6.4, 6.4, 6.8, 7.0],  "Heavyweight"],
    ["atlas",       "Atlas",                30000000,    10, [7.0, 6.4, 6.4, 6.6],  "Heavyweight"],
    ["lastround",   "Last Round",           50000000,    10, [6.8, 6.6, 7.0, 6.6],  "Heavyweight"],
    ["theedge",     "The Edge",             75000000,    10, [6.8, 7.0, 7.0, 6.8],  "Heavyweight"],
    ["georges",     "George's",             100000000,   10, [7.3, 7.3, 7.3, 7.3],  "Heavyweight"],

    /* Specialist rows: Torn's gates from issue #127. */
    ["balboas",     "Balboas Gym",          50000000,    25, [null, null, 7.5, 7.5], "Specialist", SPECIALIST_REQ.balboas],
    ["frontline",   "Frontline Fitness",    50000000,    25, [7.5, 7.5, null, null], "Specialist", SPECIALIST_REQ.frontline],
    ["gym3000",     "Gym 3000",             100000000,   50, [8.0, null, null, null], "Specialist", SPECIALIST_REQ.gym3000],
    ["isoyamas",    "Mr. Isoyamas",         100000000,   50, [null, null, 8.0, null], "Specialist", SPECIALIST_REQ.isoyamas],
    ["rebound",     "Total Rebound",        100000000,   50, [null, 8.0, null, null], "Specialist", SPECIALIST_REQ.rebound],
    ["elites",      "Elites",               100000000,   50, [null, null, null, 8.0], "Specialist", SPECIALIST_REQ.elites],
    ["sportslab",   "The Sports Science Lab", 500000000, 25, [9.0, 9.0, 9.0, 9.0],   "Specialist", SPECIALIST_REQ.sportslab],
    ["unknown",     "Unknown",              2147483647,  10, [10.0, 10.0, 10.0, 10.0], "Specialist", SPECIALIST_REQ.unknown],

    ["jail",        "The Yard",             0,           5,  [3.4, 3.4, 4.6, null],  "Basic"]
  ];

  var STAT_KEYS = ["strength", "speed", "defense", "dexterity"];
  var NOT_FOR_SALE = 2147483647;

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

  function jailedNow(s) {
    return RC.jail ? RC.jail.inJail(s) : (s.player.jailUntil || 0) > RC.env.now();
  }

  function earlierGymOpen(s, id) {
    var gate = byId(id);
    return !!(gate && owned(s, gate) && gateOpen(s, gate));
  }

  /* Returns the exact requirement sentence while a specialist row's gate is
     unmet, otherwise null. "Second highest stat" is the highest of the other
     three battle stats when the named stat is the one being tested. */
  function gateMissing(s, g) {
    if (!g) return null;
    var q = g.req;
    if (!q) return null;
    if (q.never) return q.text;
    if (q.needsGym && !earlierGymOpen(s, q.needsGym)) return q.text;
    var b = battle(s), i;
    if (q.kind === "ratio") {
      var hi = 0, lo = 0;
      for (i = 0; i < q.high.length; i++) hi += b[q.high[i]] || 0;
      for (i = 0; i < q.low.length; i++) lo += b[q.low[i]] || 0;
      var okRatio = lo <= 0 ? hi > 0 : hi >= lo * q.margin;
      return okRatio ? null : q.text;
    }
    if (q.kind === "dominant") {
      var mine = b[q.stat] || 0, other = 0, k;
      for (k in b) if (k !== q.stat && (b[k] || 0) > other) other = b[k];
      var okDom = mine > 0 && mine >= other * q.margin;
      return okDom ? null : q.text;
    }
    if (q.kind === "drugs") {
      var p = s.player;
      var taken = typeof p.xanaxEcstasyTaken === "number" ? p.xanaxEcstasyTaken : (p.drugsTaken || 0);
      return taken <= q.max ? null : q.text;
    }
    if (q.kind === "invite") return q.never ? q.text : null;
    return null;
  }

  /* gateOpen is whether the door will open at all: gym EXP for a standard gym,
     Torn's requirement for a specialist one. owned is whether the membership
     has been paid for. A specialist gym can be lost again when the condition
     stops holding, but the membership stays. */
  function gateOpen(s, g) {
    if (g.jail) return jailedNow(s);
    if (g.req) return gateMissing(s, g) === null;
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
    return true;
  }

  /* The best gym for a stat the player can actually enter: highest dots in
     that stat, and a gym that does not train it is never the answer. While
     jailed the only gym is The Yard. With no stat, pick the unlocked gym with
     the highest dot across the four stats. */
  function gymFor(s, stat) {
    if (jailedNow(s)) return byId("jail");
    var best = null, i, g, d;
    if (stat) {
      for (i = 0; i < GYMS.length; i++) {
        g = GYMS[i];
        if (g.jail || g.cost === NOT_FOR_SALE) continue;
        d = g.dots[stat];
        if (!d) continue;
        if (!unlocked(s, g)) continue;
        if (!best || d > best.dots[stat] || (d === best.dots[stat] && g.energy > best.energy)) best = g;
      }
      return best || byId("premier");
    }
    for (i = 0; i < GYMS.length; i++) {
      g = GYMS[i];
      if (g.jail || g.cost === NOT_FOR_SALE) continue;
      if (!unlocked(s, g)) continue;
      d = Math.max(g.dots.strength || 0, g.dots.speed || 0, g.dots.defense || 0, g.dots.dexterity || 0);
      if (!best || d > best.mult) best = { gym: g, mult: d };
    }
    return best ? best.gym : byId("premier");
  }

  function gymGainAt(s, happiness, stat, gym) {
    var g = gym || gymFor(s, stat || "strength");
    if (!g || !g.dots[stat]) return 0;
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

  /* Torn's happiness band: 40-60% of the energy used, whole numbers. 5 energy
     gives 2 to 3, 10 gives 4 to 6, 25 gives 10 to 15, 50 gives 20 to 30. */
  function gymHappyBand(energy) {
    var e = Number(energy) || 0;
    var min = Math.ceil(e * GYM_HAPPY_RATE_MIN - 1e-9);
    var max = Math.floor(e * GYM_HAPPY_RATE_MAX + 1e-9);
    if (max < min) max = min;
    return { min: min, max: max };
  }

  /* One session's draw inside the gym's own band. The random draw comes from
     the caller, so a test can pin it. */
  function gymHappyCost(energy, rnd) {
    var r = rnd || RC.env.rnd;
    var band = gymHappyBand(energy);
    var cost = band.min + Math.floor(r() * (band.max - band.min + 1));
    return Math.max(band.min, Math.min(band.max, cost));
  }

  function isPurchasable(g) {
    return !!g && !g.jail && g.cost !== NOT_FOR_SALE && g.cost > 0 && !(g.req && g.req.never);
  }

  /* The multiplier shown on the screen: the gym's highest published dot. */
  function gymMult(g) {
    if (!g) return 0;
    return Math.max(g.dots.strength || 0, g.dots.speed || 0, g.dots.defense || 0, g.dots.dexterity || 0);
  }

  /* Every row the gym screen prints, from the same source the header reads.
     The Yard is only listed while the player is in jail. */
  function gymList(s) {
    var out = [], i, g, row, jailed = jailedNow(s);
    for (i = 0; i < GYMS.length; i++) {
      g = GYMS[i];
      /* The Yard appears only while inside; street gyms are gone there. */
      if (jailed ? !g.jail : g.jail) continue;
      row = {
        id: g.id, name: g.name, cost: g.cost, energy: g.energy, tier: g.tier,
        dots: g.dots,
        expNeeded: g.exp || 0,
        gateOpen: gateOpen(s, g),
        gateMissing: gateMissing(s, g),
        owned: owned(s, g),
        unlocked: unlocked(s, g),
        purchasable: isPurchasable(g),
        req: g.req,
        reqText: g.req ? g.req.text : "",
        gain: g.dots.strength ? gymGainAt(s, s.player.happiness, "strength", g) : 0
      };
      out.push(row);
    }
    return out;
  }

  /* The refusal line for buying or training when a specialist requirement is
     unmet. Names the requirement exactly as the table does. */
  function gateMessage(s, g, verb) {
    var missing = gateMissing(s, g);
    if (!missing) return null;
    if (verb === "join") return "You cannot join " + g.name + ". You need: " + missing + ".";
    return "You cannot " + (verb || "train") + " at " + g.name + ". You need: " + missing + ".";
  }

  /* Buy a membership. Cash leaves, the id lands in player.gyms. */
  function buy(s, id) {
    var g = byId(id);
    if (!g) throw new util.Fail("There is no gym by that name.");
    if (g.jail) throw new util.Fail("You cannot buy your way into the jail gym.");
    if (!isPurchasable(g)) throw new util.Fail("That gym is not for sale.");
    if ((s.player.gyms || []).indexOf(id) >= 0) throw new util.Fail("You already hold that membership.");
    if (!gateOpen(s, g)) {
      if (g.req) throw new util.Fail(gateMessage(s, g, "join"));
      throw new util.Fail("You need " + g.exp + " gym EXP to join " + g.name + ", and you have " +
        Math.floor(s.player.gymExp || 0) + ".");
    }
    if (s.player.cash < g.cost) throw new util.Fail("Not enough cash for that membership.");
    s.player.cash -= g.cost;
    (s.player.gyms || (s.player.gyms = [])).push(id);
    if (RC.awards) {
      RC.awards.bump(s, "money.spent", g.cost);
      var tierKey = String(g.tier || "").toLowerCase();
      if (tierKey === "lightweight" || tierKey === "middleweight" || tierKey === "heavyweight") {
        RC.awards.bump(s, "gym.memberships[" + tierKey + "]", 1);
      }
    }
    return { ok: true, gym: id, cost: g.cost };
  }

  /* The training lock shared by the registry action and the live action. */
  function trainRefusal(s, g, stat) {
    var jailed = jailedNow(s);
    if (jailed && g && !g.jail) return "A prisoner trains at the jail gym.";
    if (!jailed && g && g.jail) return "You cannot train at the jail gym while on the street.";
    if (gateMissing(s, g)) return gateMessage(s, g, "train");
    if (!owned(s, g)) return "You need a membership at " + g.name + ".";
    if (!unlocked(s, g)) return "You cannot train there yet.";
    if (!g.dots[stat]) return "That gym does not train " + stat + ".";
    return null;
  }

  function doTrain(s, body) {
    var stat = body.stat || "strength";
    if (STAT_KEYS.indexOf(stat) < 0) throw new util.Fail("That is not a stat you can train.");
    var jailed = jailedNow(s);
    if (jailed && stat === "dexterity") {
      throw new util.Fail("You cannot train dexterity in a cell.");
    }
    var g = body.gym ? byId(body.gym) : (jailed ? byId("jail") : gymFor(s, stat));
    if (body.gym && !g) throw new util.Fail("That gym does not exist.");
    if (!g) throw new util.Fail("That gym does not exist.");
    var why = trainRefusal(s, g, stat);
    if (why) throw new util.Fail(why);
    var count = Math.floor(Number(body.count) || 1);
    if (!(count >= 1)) throw new util.Fail("Pick at least one session.");
    var need = g.energy * count;
    if (s.player.energy < need) {
      throw new util.Fail(count === 1 ? "Not enough energy for a session there."
        : "Not enough energy for " + count + " sessions there.");
    }

    var totalGain = 0, totalHappy = 0, i;
    var firstGain = 0;
    for (i = 0; i < count; i++) {
      var gain = gymGainAt(s, s.player.happiness, stat, g);
      var happy = gymHappyCost(g.energy);
      s.player.energy -= g.energy;
      s.player.happiness = Math.max(0, s.player.happiness - happy);
      battle(s)[stat] = (battle(s)[stat] || 0) + gain;
      if (i === 0) firstGain = gain;
      totalGain += gain;
      totalHappy += happy;
    }
    /* Gym EXP is the energy trained, and it stops once George's is unlocked:
       the wiki says no gym exp is gained after that. */
    if ((s.player.gyms || []).indexOf("georges") < 0 && !g.jail) {
      s.player.gymExp = (s.player.gymExp || 0) + g.energy * count;
    }
    if (RC.awards) {
      RC.awards.bump(s, "gym.trains", count);
      var priorMax = Number((s.player.counters && s.player.counters["gym.maxTrains"]) || 0);
      if (count > priorMax) RC.awards.bump(s, "gym.maxTrains", count - priorMax);
      RC.awards.bump(s, "gym.gainedStats[" + stat + "]", totalGain);
      RC.awards.bump(s, "gym.totalStats", totalGain);
    }
    var band = gymHappyBand(g.energy);
    return { ok: true, stat: stat, gym: g.id, gymName: g.name,
      gain: totalGain, sessions: count, perSession: firstGain,
      energy: g.energy, happy: totalHappy, happinessSpent: totalHappy,
      happyMin: band.min, happyMax: band.max,
      gymExp: Math.floor(s.player.gymExp || 0) };
  }

  RC.actions.register("train", function (s, body) { return doTrain(s, body); });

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
    GYM_HAPPY_RATE_MIN: GYM_HAPPY_RATE_MIN, GYM_HAPPY_RATE_MAX: GYM_HAPPY_RATE_MAX,
    GYM_EXP: GYM_EXP,
    SPECIALIST_REQ: SPECIALIST_REQ,
    byId: byId,
    gateOpen: gateOpen,
    gateMissing: gateMissing,
    gateMessage: gateMessage,
    owned: owned,
    unlocked: unlocked,
    trainRefusal: trainRefusal,
    gymFor: gymFor,
    gymGainAt: gymGainAt,
    gymGain: gymGain,
    gymHappyBand: gymHappyBand,
    gymHappyCost: gymHappyCost,
    gymList: gymList,
    isPurchasable: isPurchasable,
    purchasableList: function (s) { return gymList(s).filter(function (g) { return g.purchasable; }); },
    gymMult: gymMult,
    buy: buy
  };
})(typeof window !== "undefined" ? window : globalThis);
