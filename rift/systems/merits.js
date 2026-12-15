/* M11 - systems/merits.js
 *
 * The twenty-seven merit upgrades, what each one pays per level, and the price
 * ladder they all share.
 *
 * Owns:  MERITS, MAX_LEVEL, TOTAL_COST, meritById, levelOf, costOf, buy,
 *        bonusSource, and the "buyMeritUpgrade" action.
 * Needs: RC.util, RC.actions.
 * Exposes: RC.merits.
 *
 * Torn numbers, with the page they came from:
 *   - Every upgrade is incremental: it costs one more merit than the one before
 *     it, it can be taken to 10, and the whole ladder is 55 merits.
 *   - Fighting stats give 3 percent per upgrade, so 30 percent at 10.
 *     Sharpness is speed, Brawn is strength, Protection is defense, Evasion is
 *     dexterity.
 *   - Each weapon mastery gives 1 percent damage and 0.2 accuracy per upgrade,
 *     so 10 percent and 2.0 at 10.
 *   - Nerve Bar adds 1 nerve per upgrade, Critical Hit Rate 0.5 percent, Life
 *     Points 5 percent, Crime Progression 1 percent, Education Length 2 percent
 *     off, Awareness 20 percent, Bank Interest 5 percent, Masterful Looting 5
 *     percent, Stealth 0.2, Hospitalizing 5 percent, Addiction Mitigation 2
 *     percent, Employee Effectiveness 1.
 *   Source: https://wiki.torn.com/wiki/Merits
 *
 * Ours, not Torn's: the ids, and the fact that a reset returns every spent
 * merit as an unspent one (see points.js), which is what a reset means.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MAX_LEVEL = 10;
  var TOTAL_COST = 55; /* 1+2+...+10 */

  /* group: fight | weapon | misc. per: what one level is worth. key: the bonus
     key util.bonus() answers for, when the upgrade feeds a percentage. */
  var MERITS = [
    { id: "brawn",      name: "Brawn",      group: "fight", per: 0.03, unit: "% strength", key: "strength" },
    { id: "sharpness",  name: "Sharpness",  group: "fight", per: 0.03, unit: "% speed", key: "speed" },
    { id: "protection", name: "Protection", group: "fight", per: 0.03, unit: "% defense", key: "defense" },
    { id: "evasion",    name: "Evasion",    group: "fight", per: 0.03, unit: "% dexterity", key: "dexterity" },

    { id: "heavyArtillery", name: "Heavy Artillery Mastery", group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Heavy Artillery" },
    { id: "machineGun", name: "Machine Gun Mastery", group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Machine Gun" },
    { id: "rifle",      name: "Rifle Mastery",      group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Rifle" },
    { id: "smg",        name: "SMG Mastery",        group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "SMG" },
    { id: "shotgun",    name: "Shotgun Mastery",    group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Shotgun" },
    { id: "pistol",     name: "Pistol Mastery",     group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Pistol" },
    { id: "club",       name: "Club Mastery",       group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Club" },
    { id: "piercing",   name: "Piercing Mastery",   group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Piercing" },
    { id: "slashing",   name: "Slashing Mastery",   group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Slashing" },
    { id: "mechanical", name: "Mechanical Mastery", group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Mechanical" },
    { id: "temporary",  name: "Temporary Mastery",  group: "weapon", per: 0.01, unit: "% damage, 0.2 accuracy", weapon: "Temporary" },

    { id: "nerveBar",     name: "Nerve Bar",            group: "misc", per: 1,     unit: "nerve" },
    { id: "critRate",     name: "Critical Hit Rate",    group: "misc", per: 0.005, unit: "% critical", key: "crit" },
    { id: "lifePoints",   name: "Life Points",          group: "misc", per: 0.05,  unit: "% life", key: "life" },
    { id: "crimeProgression", name: "Crime Progression", group: "misc", per: 0.01, unit: "% crime", key: "crime" },
    { id: "eduLength",    name: "Education Length",     group: "misc", per: 0.02,  unit: "% off course time", key: "edu" },
    { id: "awareness",    name: "Awareness",            group: "misc", per: 0.20,  unit: "% city finds", key: "find" },
    { id: "bankInterest", name: "Bank Interest",        group: "misc", per: 0.05,  unit: "% interest", key: "bank" },
    { id: "looting",      name: "Masterful Looting",    group: "misc", per: 0.05,  unit: "% mugging cash", key: "mug" },
    { id: "stealth",      name: "Stealth",              group: "misc", per: 0.2,   unit: "stealth", key: "stealth" },
    { id: "hospitalizing", name: "Hospitalizing",       group: "misc", per: 0.05,  unit: "% hospital time", key: "hospitalize" },
    { id: "addictionMitigation", name: "Addiction Mitigation", group: "misc", per: 0.02, unit: "% less addiction", key: "addiction" },
    { id: "employeeEffectiveness", name: "Employee Effectiveness", group: "misc", per: 1, unit: "effectiveness", key: "employee" }
  ];

  /* Torn, https://wiki.torn.com/wiki/Award §Honors: 21 sections and 358 table
     rows. Issue #65 removes the 12 Casino rows, so this city holds 20 sections
     and 346 rows. The section names and row counts are published; the
     row-by-row table of names and conditions is not transcribed yet. */
  var HONOR_SECTIONS = [
    { name: "Defaults", rows: 8 }, { name: "Attacking", rows: 87 }, { name: "Camo", rows: 14 },
    { name: "Crimes", rows: 51 }, { name: "Dirty Bombs", rows: 3 },
    { name: "Drugs", rows: 11 }, { name: "Education", rows: 20 }, { name: "Gyms & Stats", rows: 29 },
    { name: "Money & Trading", rows: 19 }, { name: "Jail & Hospital", rows: 16 }, { name: "Level", rows: 5 },
    { name: "Commitment", rows: 6 }, { name: "Items", rows: 16 }, { name: "Miscellaneous", rows: 28 },
    { name: "Newspaper", rows: 2 }, { name: "Properties", rows: 3 }, { name: "Missions", rows: 3 },
    { name: "Racing", rows: 6 }, { name: "Recruit Citizens", rows: 4 },
    { name: "Competitions, Shop and Points Building", rows: 15 }
  ];
  var HONORS_TOTAL = 346;
  /* Not published on the award page: the medals and their conditions. */
  var NOT_PUBLISHED = ["Medal count and their conditions (medals are a separate system)",
    "Button names and labels", "Whether a full honour-row table is in this city yet: no, only the section counts are"];
  /* Torn, https://wiki.torn.com/wiki/Merit: first reset 500 points, then +250
     each time (750, 1000...) up to a cap of 5,000; a reset needs two confirms. */
  var RESET_FIRST = 500;
  var RESET_STEP = 250;
  var RESET_CAP = 5000;

  function honorTotal() {
    var t = 0;
    for (var i = 0; i < HONOR_SECTIONS.length; i++) t += HONOR_SECTIONS[i].rows;
    return t;
  }

  var BY_ID = {};
  (function () { for (var i = 0; i < MERITS.length; i++) BY_ID[MERITS[i].id] = MERITS[i]; })();

  function meritById(id) { return BY_ID[id] || null; }

  function levelOf(s, id) { return Math.min(MAX_LEVEL, util.meritSpent(s, id)); }

  /* The price of the next level: one more merit than the level just bought. */
  function costOf(s, id) { return levelOf(s, id) + 1; }

  function buy(s, id) {
    var m = meritById(id);
    if (!m) throw new util.Fail("There is no such upgrade.");
    var lvl = levelOf(s, id);
    if (lvl >= MAX_LEVEL) throw new util.Fail("That one is already at " + MAX_LEVEL + ".");
    var cost = costOf(s, id);
    if ((s.player.merits || 0) < cost) throw new util.Fail("You need " + cost + " merits for the next level.");
    s.player.merits -= cost;
    s.player.meritSpent = s.player.meritSpent || {};
    s.player.meritSpent[id] = lvl + 1;
    return { ok: true, merit: id, level: lvl + 1, cost: cost, merits: s.player.merits };
  }

  /* One source for every merit that feeds a percentage. It is registered once,
     and util.bonus() adds it to whatever else contributes. */
  RC.registry.addBonusSource(function (s, key) {
    var total = 0, i, m, lvl;
    for (i = 0; i < MERITS.length; i++) {
      m = MERITS[i];
      if (!m.key || m.key !== key) continue;
      lvl = levelOf(s, m.id);
      if (lvl) total += m.per * lvl;
    }
    return total;
  });

  /* Weapon masteries are asked for by weapon type, not by bonus key. */
  function weaponBonus(s, type, which) {
    var i, m, lvl, total = 0;
    for (i = 0; i < MERITS.length; i++) {
      m = MERITS[i];
      if (m.weapon !== type) continue;
      lvl = levelOf(s, m.id);
      total += which === "accuracy" ? 0.2 * lvl : m.per * lvl;
    }
    return total;
  }

  /* A reset takes two confirmations (Patch #60). The first call arms it for a
     minute; the second call, with confirm set, hands the reset to points.js. */
  var RESET_ARM_MS = 60000;
  function resetStep(s, confirm) {
    var now = RC.env.now();
    var armed = s.player.meritResetArm || 0;
    if (!confirm || confirm === "no" || now - armed > RESET_ARM_MS) {
      s.player.meritResetArm = now;
      return { ok: true, armed: true, confirmAgain: true };
    }
    s.player.meritResetArm = 0;
    /* M42: a free reset from High School For Adults is spent before points. */
    var bk = RC.books && RC.books.state(s);
    if (bk && bk.freeResets > 0) {
      bk.freeResets -= 1;
      return RC.points.resetMerits(s, true);
    }
    return RC.points.resetMerits(s);
  }

  RC.actions.register("meritResetStep", function (s, body) { return resetStep(s, body && body.confirm); });

  /* The app bundle's merit screen still posts "spendMerit" with the id it
     shows. The alias reaches the same table, so one name is not a second
     rule. */
  RC.actions.register("spendMerit", function (s, body) { return buy(s, body.id); });

  RC.actions.register("buyMeritUpgrade", function (s, body) { return buy(s, body.merit); });

  RC.merits = {
    MERITS: MERITS,
    HONOR_SECTIONS: HONOR_SECTIONS,
    HONORS_TOTAL: HONORS_TOTAL,
    NOT_PUBLISHED: NOT_PUBLISHED,
    RESET_FIRST: RESET_FIRST,
    RESET_STEP: RESET_STEP,
    RESET_CAP: RESET_CAP,
    honorTotal: honorTotal,
    MAX_LEVEL: MAX_LEVEL,
    TOTAL_COST: TOTAL_COST,
    meritById: meritById,
    levelOf: levelOf,
    costOf: costOf,
    buy: buy,
    resetStep: resetStep,
    weaponBonus: weaponBonus
  };
})(typeof window !== "undefined" ? window : globalThis);
