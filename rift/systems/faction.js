/* M19 - systems/faction.js
 *
 * Respect, the chain, the four upgrade ladders and the territory blocks.
 *
 * Owns:  UPGRADES, CHAIN_WINDOW_MS, RESPECT_*, respectOf, addRespect,
 *        chainHit, chainRespect, buyUpgrade, holdTerritory, and the "factionHit"
 *        and "factionUpgrade" actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.faction.
 *
 * Torn numbers, with the page they came from:
 *   - The armory ladder and its respect costs, from Weapon Armory at 1,000 up.
 *   - The chaining ladder: Chaining I to V, max chain size 10, 25, 50, 100 and
 *     250, each with its respect cost and the challenge that unlocks it.
 *   - The member capacity ladder: 10, 15, 20, 25, 30.
 *   - The territory capacity ladder: 1 to 5 blocks, each with its respect cost
 *     and the challenge.
 *   Source: https://wiki.torn.com/wiki/Faction
 *
 * Ours, not Torn's: the respect a single hit pays, the five-minute window a
 * chain counts inside, the respect a held block pays per hour, and what a
 * challenge is worth in the model. Torn publishes the ladders and their costs,
 * not the rate a hit pays.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: a hit pays this, a chain counts hits inside this window, and a held
     block pays this per hour. */
  var RESPECT_HIT = 2;
  var RESPECT_WIN = 6;
  var CHAIN_WINDOW_MS = 5 * util.MIN;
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

  function respectOf(s) { return (s.faction && s.faction.respect) || 0; }

  function addRespect(s, n) {
    s.faction = s.faction || { respect: 0, chain: 0, chainAt: 0, upgrades: {}, blocks: 0 };
    s.faction.respect = Math.max(0, (s.faction.respect || 0) + n);
    return s.faction.respect;
  }

  /* A hit inside the window grows the chain; a hit after it starts a new one. */
  function chainHit(s, won, now) {
    s.faction = s.faction || { respect: 0, chain: 0, chainAt: 0, upgrades: {}, blocks: 0 };
    var stamp = now || RC.env.now();
    if (stamp - (s.faction.chainAt || 0) > CHAIN_WINDOW_MS) s.faction.chain = 0;
    s.faction.chainAt = stamp;
    if (!won) return { ok: true, chain: s.faction.chain, respect: 0 };
    s.faction.chain = (s.faction.chain || 0) + 1;
    var pay = RESPECT_HIT + Math.floor((s.faction.chain - 1) / 5);
    addRespect(s, pay);
    return { ok: true, chain: s.faction.chain, respect: pay, total: respectOf(s) };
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

  RC.actions.register("factionHit", function (s, body) { return chainHit(s, !!body.won); });
  RC.actions.register("factionUpgrade", function (s, body) { return buyUpgrade(s, body.group, body.upgrade); });

  RC.faction = {
    UPGRADES: UPGRADES,
    RESPECT_HIT: RESPECT_HIT,
    CHAIN_WINDOW_MS: CHAIN_WINDOW_MS,
    RESPECT_PER_BLOCK_HOUR: RESPECT_PER_BLOCK_HOUR,
    respectOf: respectOf,
    addRespect: addRespect,
    chainHit: chainHit,
    maxChain: maxChain,
    buyUpgrade: buyUpgrade,
    holdTerritory: holdTerritory
  };
})(typeof window !== "undefined" ? window : globalThis);
