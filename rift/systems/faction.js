/* M19 - systems/faction.js
 *
 * Respect, the chain, the four upgrade ladders and the territory blocks.
 *
 * Owns:  UPGRADES, BONUS_HITS, CHAIN_WINDOW_MS, CHAIN_COOLDOWN_PER_HIT_MS,
 *        MUG, RETALIATION, WAR, OVERSEAS, FAIR_FIGHT_MIN, FAIR_FIGHT_MAX,
 *        respectOf, addRespect, baseRespect, chainScale, groupMultiplier,
 *        hitRespect, bonusAt, chainCooldownMs, chainHit, loseRespect, maxChain,
 *        buyUpgrade, holdTerritory, and the "factionHit" and "factionUpgrade"
 *        actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.faction.
 *
 * Torn numbers, with the page they came from:
 *   - The armory ladder and its respect costs, from Weapon Armory at 1,000 up.
 *   - The chaining ladder: Chaining I to XIII, max chain size 10, 25, 50, 100,
 *     250, 500, 1,000, 2,500, 5,000, 10,000, 25,000, 50,000 and 100,000, each
 *     with its respect cost and the challenge that unlocks it.
 *   - The member capacity ladder: 10, 15, 20, 25, 30.
 *   - The territory capacity ladder: 1 to 5 blocks, each with its respect cost
 *     and the challenge.
 *   - The first 10 hits must land inside five minutes, and every hit after that
 *     must land inside five minutes of the one before it.
 *   - Base respect is (1/198) x + (197/198), where x is the target's level,
 *     rounded to two decimal places.
 *   - The chain scale is 0.25 x Log10(hit) + 0.75. It applies from hit 11 and
 *     not to a bonus hit.
 *   - The attacking multipliers: mug 0.75, retaliation 1.5, war 2, overseas
 *     1.25, a group attack 1.5 - 0.25 x 0.5^(n-1) for n extra attackers, and a
 *     fair fight from 1 to 3.
 *   - The 13 bonus hits pay 10, 20, 40, 80, 160, 320, 640, 1280, 2560, 5120,
 *     10240, 20480 and 40960 respect, at hits 10, 25, 50, 100, 250, 500,
 *     1,000, 2,500, 5,000, 10,000, 25,000, 50,000 and 100,000. A bonus hit
 *     takes no chain scale and no weapon bonus.
 *   - A broken chain cools down at 6 seconds for every hit in it, and a hit
 *     during the cooldown does not shorten it or touch the cooling chain.
 *   - A faction loses 25% of the respect an attacker gained when the attacker
 *     hits one of its members.
 *   Source: https://wiki.torn.com/wiki/Chain and
 *           https://wiki.torn.com/wiki/Faction
 *
 * Ours, not Torn's:
 *   - The order the multipliers are applied in: base respect, chain scale,
 *     mug, war, group, retaliation, fair fight, overseas. The page does not
 *     publish the order. The result is rounded to two decimal places at the
 *     end, and a respect total is kept to two decimal places.
 *   - The fair fight value is an input. The page prints its formula as an
 *     image, so hitRespect takes 1 to 3 from the caller and clamps it.
 *   - A hit made while the chain cools pays as a single hit at chain scale 1
 *     and does not start a new chain. The page does not say.
 *   - A hit over the chain cap keeps the chain at the cap, pays the hit
 *     respect at the cap's scale, and does not pay a bonus a second time. The
 *     page does not say what happens over the cap.
 *   - The respect a faction loses is rounded down to a whole point.
 *   - The chain cooldown sits in s.faction.cooldownUntil as a timestamp.
 *   - A held block pays 3 respect an hour, and what a challenge is worth is
 *     not modeled. Torn publishes the ladders and their costs.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var CHAIN_WINDOW_MS = 5 * util.MIN;
  var CHAIN_COOLDOWN_PER_HIT_MS = 6 * 1000;
  var CHAIN_SCALE_FROM = 11;

  /* Torn: the attacking multipliers, and the fair fight range. */
  var MUG = 0.75;
  var RETALIATION = 1.5;
  var WAR = 2;
  var OVERSEAS = 1.25;
  var FAIR_FIGHT_MIN = 1;
  var FAIR_FIGHT_MAX = 3;

  /* Torn: the 13 bonus hits. The cooldown is the 6 seconds a hit of that chain
     takes to cool once the chain breaks. */
  var BONUS_HITS = [
    { hit: 10, respect: 10, cooldownMs: 60 * 1000 },
    { hit: 25, respect: 20, cooldownMs: 150 * 1000 },
    { hit: 50, respect: 40, cooldownMs: 5 * util.MIN },
    { hit: 100, respect: 80, cooldownMs: 10 * util.MIN },
    { hit: 250, respect: 160, cooldownMs: 25 * util.MIN },
    { hit: 500, respect: 320, cooldownMs: 50 * util.MIN },
    { hit: 1000, respect: 640, cooldownMs: 100 * util.MIN },
    { hit: 2500, respect: 1280, cooldownMs: 250 * util.MIN },
    { hit: 5000, respect: 2560, cooldownMs: 500 * util.MIN },
    { hit: 10000, respect: 5120, cooldownMs: 1000 * util.MIN },
    { hit: 25000, respect: 10240, cooldownMs: 2500 * util.MIN },
    { hit: 50000, respect: 20480, cooldownMs: 5000 * util.MIN },
    { hit: 100000, respect: 40960, cooldownMs: 10000 * util.MIN }
  ];

  /* Ours: a held block pays this per hour. */
  var RESPECT_PER_BLOCK_HOUR = 3;

  var UPGRADES = {
    armory: [
      { id: 'weapon_armory', name: 'Weapon Armory', value: 1000, respect: 1000, challenge: 'N/A' },
      { id: 'armor_armory', name: 'Armor Armory', value: 1412, respect: 1412, challenge: 'N/A' },
      { id: 'temporary_armory', name: 'Temporary Armory', value: 2173, respect: 2173, challenge: 'N/A' },
      { id: 'medical_armory', name: 'Medical Armory', value: 3067, respect: 3067, challenge: 'N/A' },
      { id: 'drug_armory', name: 'Drug Armory', value: 6662, respect: 6662, challenge: 'N/A' },
      { id: 'booster_armory', name: 'Booster Armory', value: 10251, respect: 10251, challenge: 'N/A' },
      { id: 'point_storage', name: 'Point Storage', value: 22265, respect: 22265, challenge: 'N/A' },
      { id: 'utility_armory', name: 'Utility Armory', value: 15773, respect: 15773, challenge: 'N/A' },
      { id: 'consumable_armory', name: 'Consumable Armory', value: 4719, respect: 4719, challenge: 'N/A' },
      { id: 'laboratory', name: 'Laboratory', value: 105027, respect: 105027, challenge: 'Acquire 25 faction members' }
    ],
    chaining: [
      { id: 'chaining_i', name: 'Chaining I', value: 10, respect: 1412, challenge: 'N/A' },
      { id: 'chaining_ii', name: 'Chaining II', value: 25, respect: 2173, challenge: 'Achieve a chain of 10' },
      { id: 'chaining_iii', name: 'Chaining III', value: 50, respect: 3067, challenge: 'Achieve a chain of 25' },
      { id: 'chaining_iv', name: 'Chaining IV', value: 100, respect: 4719, challenge: 'Achieve a chain of 50' },
      { id: 'chaining_v', name: 'Chaining V', value: 250, respect: 6662, challenge: 'Achieve a chain of 100' },
      { id: 'chaining_vi', name: 'Chaining VI', value: 500, respect: 10251, challenge: 'Achieve a chain of 250' },
      { id: 'chaining_vii', name: 'Chaining VII', value: 1000, respect: 15773, challenge: 'Achieve a chain of 500' },
      { id: 'chaining_viii', name: 'Chaining VIII', value: 2500, respect: 22265, challenge: 'Achieve a chain of 1,000' },
      { id: 'chaining_ix', name: 'Chaining IX', value: 5000, respect: 34258, challenge: 'Achieve a chain of 2,500' },
      { id: 'chaining_x', name: 'Chaining X', value: 10000, respect: 48358, challenge: 'Achieve a chain of 5,000' },
      { id: 'chaining_xi', name: 'Chaining XI', value: 25000, respect: 74404, challenge: 'Achieve a chain of 10,000' },
      { id: 'chaining_xii', name: 'Chaining XII', value: 50000, respect: 105027, challenge: 'Achieve a chain of 25,000' },
      { id: 'chaining_xiii', name: 'Chaining XIII', value: 100000, respect: 161596, challenge: 'Achieve a chain of 50,000' }
    ],
    capacity: [
      { id: 'i', name: 'I', value: 10, respect: 1000, challenge: 'N/A' },
      { id: 'ii', name: 'II', value: 15, respect: 1412, challenge: 'N/A' },
      { id: 'iii', name: 'III', value: 20, respect: 2173, challenge: 'Achieve a faction age of 10 days' },
      { id: 'iv', name: 'IV', value: 25, respect: 3067, challenge: 'Achieve a faction age of 20 days' },
      { id: 'v', name: 'V', value: 30, respect: 4719, challenge: 'Achieve a faction age of 30 days' },
      { id: 'vi', name: 'VI', value: 40, respect: 6662, challenge: 'Achieve a faction age of 40 days' },
      { id: 'vii', name: 'VII', value: 50, respect: 10251, challenge: 'Achieve a faction age of 50 days' },
      { id: 'viii', name: 'VIII', value: 65, respect: 15773, challenge: 'Achieve a faction age of 75 days' },
      { id: 'ix', name: 'IX', value: 80, respect: 22265, challenge: 'Achieve a faction age of 100 days' },
      { id: 'x', name: 'X', value: 100, respect: 34258, challenge: 'Achieve a faction age of 150 days' }
    ],
    territory: [
      { id: 'territory_i', name: 'Territory I', value: 1, respect: 1295, challenge: 'N/A' },
      { id: 'territory_ii', name: 'Territory II', value: 2, respect: 1678, challenge: 'Hold 1 territory for 3 days' },
      { id: 'territory_iii', name: 'Territory III', value: 3, respect: 2173, challenge: 'Hold 2 territories for 3 days' },
      { id: 'territory_iv', name: 'Territory IV', value: 4, respect: 3067, challenge: 'Hold 3 territories for 3 days' },
      { id: 'territory_v', name: 'Territory V', value: 5, respect: 3972, challenge: 'Hold 4 territories for 3 days' },
      { id: 'territory_vi', name: 'Territory VI', value: 6, respect: 5144, challenge: 'Hold 5 territories for 3 days' },
      { id: 'territory_vii', name: 'Territory VII', value: 7, respect: 6662, challenge: 'Hold 6 territories for 3 days' },
      { id: 'territory_viii', name: 'Territory VIII', value: 8, respect: 8628, challenge: 'Hold 7 territories for 3 days' },
      { id: 'territory_ix', name: 'Territory IX', value: 9, respect: 12180, challenge: 'Hold 8 territories for 3 days' },
      { id: 'territory_x', name: 'Territory X', value: 10, respect: 15773, challenge: 'Hold 9 territories for 3 days' },
      { id: 'territory_xi', name: 'Territory XI', value: 11, respect: 20427, challenge: 'Hold 10 territories for 3 days' },
      { id: 'territory_xii', name: 'Territory XII', value: 12, respect: 26453, challenge: 'Hold 11 territories for 3 days' },
      { id: 'territory_xiii', name: 'Territory XIII', value: 13, respect: 37341, challenge: 'Hold 12 territories for 3 days' },
      { id: 'territory_xiv', name: 'Territory XIV', value: 14, respect: 48358, challenge: 'Hold 13 territories for 3 days' },
      { id: 'territory_xv', name: 'Territory XV', value: 15, respect: 62625, challenge: 'Hold 14 territories for 3 days' },
      { id: 'territory_xvi', name: 'Territory XVI', value: 16, respect: 81100, challenge: 'Hold 15 territories for 3 days' },
      { id: 'territory_xvii', name: 'Territory XVII', value: 17, respect: 105027, challenge: 'Hold 16 territories for 3 days' }
    ]
  };

  function round2(n) { return Math.round(n * 100) / 100; }

  function respectOf(s) { return round2((s.faction && s.faction.respect) || 0); }

  function addRespect(s, n) {
    s.faction = s.faction || { respect: 0, chain: 0, chainAt: 0, cooldownUntil: 0, upgrades: {}, blocks: 0 };
    s.faction.respect = Math.max(0, round2((s.faction.respect || 0) + n));
    return s.faction.respect;
  }

  /* Torn: base respect for a target's level, to two decimal places. */
  function baseRespect(level) {
    var x = level == null ? 1 : level;
    return round2((1 / 198) * x + (197 / 198));
  }

  /* Torn: the chain scale, from hit 11 on. Bonus hits take none. */
  function chainScale(hit) {
    if (!hit || hit < CHAIN_SCALE_FROM) return 1;
    return 0.25 * Math.log(hit) / Math.LN10 + 0.75;
  }

  /* Torn: 1.5 - 0.25 x 0.5^(n-1) for n extra friendly attackers. */
  function groupMultiplier(extra) {
    var n = extra || 0;
    if (n <= 0) return 1;
    return 1.5 - 0.25 * Math.pow(0.5, n - 1);
  }

  function bonusAt(hit) {
    var i;
    for (i = 0; i < BONUS_HITS.length; i++) if (BONUS_HITS[i].hit === hit) return BONUS_HITS[i];
    return null;
  }

  function chainCooldownMs(chain) {
    return Math.max(0, Math.round((chain || 0) * CHAIN_COOLDOWN_PER_HIT_MS));
  }

  /* Ours: the multipliers are applied in one fixed order, base respect first
     and overseas last, and the value is rounded once, at the end. */
  function hitRespect(opts) {
    opts = opts || {};
    var ff = opts.fairFight == null ? FAIR_FIGHT_MIN : opts.fairFight;
    var parts = {
      base: baseRespect(opts.level),
      chainScale: chainScale(opts.chain),
      mug: opts.mug ? MUG : 1,
      war: opts.war ? WAR : 1,
      group: groupMultiplier(opts.group),
      retaliation: opts.retaliation ? RETALIATION : 1,
      fairFight: Math.min(FAIR_FIGHT_MAX, Math.max(FAIR_FIGHT_MIN, ff)),
      overseas: opts.overseas ? OVERSEAS : 1
    };
    parts.respect = round2(parts.base * parts.chainScale * parts.mug * parts.war *
      parts.group * parts.retaliation * parts.fairFight * parts.overseas);
    return parts;
  }

  /* Torn: a faction loses 25% of the respect an attacker gained. Ours: the
     loss is rounded down to a whole point. */
  function loseRespect(s, gained) {
    var loss = Math.floor((gained || 0) * 0.25);
    addRespect(s, -loss);
    return loss;
  }

  /* A hit inside the window grows the chain, up to the cap the chaining ladder
     allows. A hit after the window breaks the chain into its cooldown. */
  function chainHit(s, hit, now) {
    var body = (hit && typeof hit === "object") ? hit : { won: hit !== false };
    s.faction = s.faction || { respect: 0, chain: 0, chainAt: 0, cooldownUntil: 0, upgrades: {}, blocks: 0 };
    var f = s.faction;
    f.chain = f.chain || 0;
    f.chainAt = f.chainAt || 0;
    f.cooldownUntil = f.cooldownUntil || 0;
    var stamp = now || RC.env.now();

    /* The five-minute timer ran out: the chain is broken and starts cooling. */
    if (f.chain > 0 && stamp - f.chainAt > CHAIN_WINDOW_MS) {
      f.cooldownUntil = stamp + chainCooldownMs(f.chain);
      f.chain = 0;
    }

    /* Ours: a hit while the chain cools pays on its own and leaves the chain
       and the cooldown alone. */
    if (stamp < f.cooldownUntil) {
      if (!body.won) {
        return { ok: true, chain: 0, respect: 0, cooling: true, cooldownUntil: f.cooldownUntil, total: respectOf(s) };
      }
      var single = hitRespect(body);
      addRespect(s, single.respect);
      return { ok: true, chain: 0, respect: single.respect, cooling: true,
        cooldownUntil: f.cooldownUntil, total: respectOf(s), detail: single };
    }

    if (!body.won) {
      return { ok: true, chain: f.chain, respect: 0, cooling: false, cooldownUntil: 0, total: respectOf(s) };
    }

    var cap = maxChain(s);
    var next = Math.min(f.chain + 1, cap);
    var grew = next > f.chain;
    f.chain = next;
    f.chainAt = stamp;

    var bonus = grew ? bonusAt(next) : null;
    if (bonus) {
      addRespect(s, bonus.respect);
      return { ok: true, chain: next, respect: bonus.respect, bonus: bonus.hit,
        cooling: false, cooldownUntil: 0, total: respectOf(s) };
    }

    var detail = hitRespect({
      level: body.level, chain: next, mug: body.mug, war: body.war,
      group: body.group, retaliation: body.retaliation,
      fairFight: body.fairFight, overseas: body.overseas
    });
    addRespect(s, detail.respect);
    return { ok: true, chain: next, respect: detail.respect, cooling: false,
      cooldownUntil: 0, total: respectOf(s), detail: detail };
  }

  function maxChain(s) {
    var list = UPGRADES.chaining, best = 10, i;
    var owned = (s.faction && s.faction.upgrades) || {};
    for (i = 0; i < list.length; i++) {
      if (owned[list[i].id]) best = list[i].value;
    }
    return best;
  }

  function buyUpgrade(s, group, id) {
    var list = UPGRADES[group];
    if (!list) throw new util.Fail("There is no such upgrade group.");
    var up = null, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) up = list[i];
    if (!up) throw new util.Fail("There is no such upgrade.");
    s.faction = s.faction || { respect: 0, upgrades: {}, blocks: 0 };
    s.faction.upgrades = s.faction.upgrades || {};
    if (s.faction.upgrades[id]) throw new util.Fail("You already have that one.");
    if (respectOf(s) < up.respect) throw new util.Fail("You need " + up.respect + " respect for that.");
    s.faction.respect -= up.respect;
    s.faction.upgrades[id] = true;
    if (group === "territory") s.faction.blocks = Math.max(s.faction.blocks || 0, up.value);
    return { ok: true, upgrade: id, respect: s.faction.respect, value: up.value };
  }

  /* Ours: a held block pays its respect per hour, on the clock. */
  function holdTerritory(s, dt) {
    s.faction = s.faction || {};
    var blocks = s.faction.blocks || 0;
    if (!blocks) return 0;
    var pay = (blocks * RESPECT_PER_BLOCK_HOUR * (dt || 0)) / util.HOUR;
    s.faction.respectFloat = (s.faction.respectFloat || 0) + pay;
    var whole = Math.floor(s.faction.respectFloat);
    if (whole > 0) {
      s.faction.respectFloat -= whole;
      addRespect(s, whole);
    }
    return whole;
  }

  RC.clock.onTick(function (s, dt) { holdTerritory(s, dt); });

  RC.actions.register("factionHit", function (s, body) { return chainHit(s, body); });
  RC.actions.register("factionUpgrade", function (s, body) { return buyUpgrade(s, body.group, body.upgrade); });

  RC.faction = {
    UPGRADES: UPGRADES,
    BONUS_HITS: BONUS_HITS,
    CHAIN_WINDOW_MS: CHAIN_WINDOW_MS,
    CHAIN_COOLDOWN_PER_HIT_MS: CHAIN_COOLDOWN_PER_HIT_MS,
    MUG: MUG,
    RETALIATION: RETALIATION,
    WAR: WAR,
    OVERSEAS: OVERSEAS,
    FAIR_FIGHT_MIN: FAIR_FIGHT_MIN,
    FAIR_FIGHT_MAX: FAIR_FIGHT_MAX,
    RESPECT_PER_BLOCK_HOUR: RESPECT_PER_BLOCK_HOUR,
    respectOf: respectOf,
    addRespect: addRespect,
    baseRespect: baseRespect,
    chainScale: chainScale,
    groupMultiplier: groupMultiplier,
    hitRespect: hitRespect,
    bonusAt: bonusAt,
    chainCooldownMs: chainCooldownMs,
    chainHit: chainHit,
    loseRespect: loseRespect,
    maxChain: maxChain,
    buyUpgrade: buyUpgrade,
    holdTerritory: holdTerritory
  };
})(typeof window !== "undefined" ? window : globalThis);
