/* M27 - systems/armor.js
 *
 * The five armour slots, what each of the 67 pieces covers, the rating a piece
 * rolls, the company buffs, the nine set bonuses and the temporary items a
 * helmet stops.
 *
 * Owns:  SLOTS, PARTS, COVERAGE, SETS, TEMP_BLOCKS, ROLL_TOP, TEMP_NAMES,
 *        coverage, rating, pieceCoverage, worn, pieceAt, bestFor, fullSet,
 *        companyMult, cutFor, setValue, setApplies, mitigation, canBlockTemp,
 *        hasArmour, wear, takeOff, bare.
 * Needs: RC.util, RC.gear, RC.env.
 * Exposes: RC.armor.
 *
 * Torn numbers, with the page they came from:
 *   - Armour rating is a straight percentage off the incoming damage:
 *     final = original * (1 - rating / 100), so a 40.00 piece turns 1,000 into
 *     600. https://wiki.torn.com/wiki/Armor
 *   - Every piece is worn in one of five slots: helmet, body, pants, gloves,
 *     boots. One piece a slot. https://wiki.torn.com/wiki/Armor
 *   - The coverage tables below are copied whole from the Armor page: Helmets
 *     (Head, Throat), Body Armors (Throat, Heart, Chest, Stomach, Arms, Hands,
 *     Groin, Legs), Pants (Stomach, Groin, Legs, Feet), Gloves (Arms, Hands)
 *     and Boots (Legs, Feet). The Hazmat Suit covers 70% of the head and 100%
 *     of the rest of the body. A part that is not covered takes no protection
 *     at all, and two pieces over the same part use the higher rating, never
 *     the sum. https://wiki.torn.com/wiki/Armor
 *   - Clothing Store at 10 stars gives +20% armour, always. Private Security
 *     Firm at 7 stars gives +25% while a full five-piece set is worn.
 *     https://wiki.torn.com/wiki/Clothing_Store
 *     https://wiki.torn.com/wiki/Private_Security_Firm
 *   - Set effects and their per-piece ranges: Riot and Assault 20-29%, Dune
 *     30-39% under a quarter life, EOD 20-28% to block a hit whole; Delta
 *     12-15 / 8-11 / 7-9 / 4-7 / 4-7%, Marauder 5-7 / 7-10 / 4-6 / 2-3 / 2-3%,
 *     Sentinel 30-41 / 40-50 / 25-31 / 15-18 / 15-19%, Vanguard 30-39 /
 *     40-52 / 25-33 / 15-19 / 15-19%. Set bonus: Riot +10, Assault +10,
 *     Dune +15, Delta +15, Marauder +5, Sentinel +25, Vanguard +25, EOD +10.
 *     https://wiki.torn.com/wiki/Armor
 *   - Riot, Assault, Dune and EOD pay only when the hit lands on an area the
 *     set covers. Spectre, Delta, Marauder, Sentinel and Vanguard always pay.
 *     https://wiki.torn.com/wiki/Armor
 *   - Helmets that stop temporary items: Motorcycle, Welding, Hazmat, Riot,
 *     Delta, Marauder, Vanguard and EOD stop Pepper Spray; Welding stops Flash
 *     Grenade; Hazmat, Delta and Vanguard stop Tear Gas and Nerve Gas; EOD
 *     stops Concussion Grenade; no helmet stops Smoke Grenade.
 *     https://wiki.torn.com/wiki/Armor
 *
 * Ours, not Torn's: the item ids (shared with M7 gear.js), the roll that lifts
 * a piece from its published minimum to +5.00 above it, the reading of a
 * piece's roll as the same 0-5 figure inside its bonus range, and the storage
 * of the worn set on the five player equip slots. The wiki prints no per-piece
 * stealth figure for the Spectre set and the 67-piece table has no Spectre
 * piece, so its bonus is stored but cannot be worn from this table.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: one piece can roll up to five points above its minimum. */
  var ROLL_TOP = 5.00;

  var SLOTS = ["helmet", "chest", "legs", "hands", "feet"];

  var PARTS = ["head", "throat", "heart", "chest", "stomach", "arms", "hands", "groin", "legs", "feet"];

  function row(head, throat, heart, chest, stomach, arms, hands, groin, legs, feet) {
    return {
      head: head, throat: throat, heart: heart, chest: chest, stomach: stomach,
      arms: arms, hands: hands, groin: groin, legs: legs, feet: feet
    };
  }

  /* The Armor page's coverage tables, copied piece by piece. */
  var COVERAGE = {
    /* Helmets: Head, Throat. */
    assault_helmet: row(66.53, 3.99, 0, 0, 0, 0, 0, 0, 0, 0),
    combat_helmet: row(67.49, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    construction_helmet: row(39.68, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    delta_gas_mask: row(27.13, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    dune_helmet: row(64.83, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    eod_helmet: row(100, 42.9, 0, 0, 0, 0, 0, 0, 0, 0),
    leather_helmet: row(35.12, 8.84, 0, 0, 0, 0, 0, 0, 0, 0),
    marauder_face_mask: row(100, 60.57, 0, 0, 0, 0, 0, 0, 0, 0),
    medieval_helmet: row(93.54, 42.24, 0, 0, 0, 0, 0, 0, 0, 0),
    motorcycle_helmet: row(85.35, 23.19, 0, 0, 0, 0, 0, 0, 0, 0),
    riot_helmet: row(99.61, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    sentinel_helmet: row(74.24, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    vanguard_respirator: row(39.6, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    welding_helmet: row(100, 49.53, 0, 0, 0, 0, 0, 0, 0, 0),
    wwii_helmet: row(64.85, 0, 0, 0, 0, 0, 0, 0, 0, 0),

    /* Body armours: Throat, Heart, Chest, Stomach, Arms, Hands, Groin, Legs. */
    flexible_body_armor: row(0, 0, 100, 95.73, 96.57, 36.16, 0, 11.88, 0.51, 0),
    combat_vest: row(0, 0, 100, 100, 100, 23.18, 0, 36.04, 0.98, 0),
    liquid_body_armor: row(0, 0, 100, 98.48, 99.59, 19.85, 0, 0, 0, 0),
    outer_tactical_vest: row(0, 0, 100, 100, 100, 23.91, 0, 35.95, 0.93, 0),
    full_body_armor: row(0, 90.68, 100, 100, 100, 100, 13.40, 60.48, 0.28, 0),
    bulletproof_vest: row(0, 0, 100, 95.45, 100, 35.87, 0, 89.16, 0.78, 0),
    police_vest: row(0, 0, 100, 95.44, 100, 35.34, 0, 7.45, 0.77, 0),
    flak_jacket: row(0, 0, 100, 96.42, 99.99, 35.79, 0, 3.12, 0.14, 0),
    chain_mail: row(0, 0, 100, 100, 100, 99.90, 0, 48.46, 1.93, 0),
    leather_vest: row(0, 0, 97.27, 90.22, 95.09, 6.50, 0, 0, 0, 0),
    riot_body: row(0, 79.06, 100, 100, 100, 100, 21.60, 99.90, 3.01, 0),
    assault_body: row(0, 81.16, 100, 100, 100, 100, 20.73, 14.15, 0.56, 0),
    dune_vest: row(0, 83.93, 100, 100, 100, 100, 21.6, 9.05, 0.46, 0),
    delta_body: row(0, 88.81, 100, 100, 100, 100, 13.40, 30.70, 0.64, 0),
    marauder_body: row(0, 84.72, 100, 100, 100, 100, 5.05, 0, 0, 0),
    sentinel_apron: row(0, 95.91, 100, 100, 100, 100, 0, 0, 2.24, 0),
    vanguard_body: row(0, 83.53, 100, 100, 100, 100, 0.13, 35.39, 0.28, 0),
    eod_apron: row(0, 100, 100, 100, 100, 100, 16.88, 100, 17.58, 0),
    /* The wiki's own note under the helmet table. */
    hazmat_suit: row(70, 100, 100, 100, 100, 100, 100, 100, 100, 100),

    /* Pants: Stomach, Groin, Legs, Feet. */
    combat_pants: row(0, 0, 0, 0, 7.62, 0, 0, 100, 100, 16.28),
    leather_pants: row(0, 0, 0, 0, 7.50, 0, 0, 100, 100, 15.49),
    riot_pants: row(0, 0, 0, 0, 2.12, 0, 0, 100, 100, 39.96),
    assault_pants: row(0, 0, 0, 0, 3.84, 0, 0, 100, 100, 33.25),
    dune_pants: row(0, 0, 0, 0, 12.28, 0, 0, 100, 100, 12.10),
    delta_pants: row(0, 0, 0, 0, 8.59, 0, 0, 100, 100, 29.06),
    marauder_pants: row(0, 0, 0, 0, 0.52, 0, 0, 100, 96.69, 20.99),
    sentinel_pants: row(0, 0, 0, 0, 4.71, 0, 0, 100, 100, 20.84),
    vanguard_pants: row(0, 0, 0, 0, 0, 0, 0, 99.07, 100, 25.20),
    eod_pants: row(0, 0, 0, 0, 23.94, 0, 0, 100, 100, 20.13),

    /* Gloves: Arms, Hands. */
    assault_gloves: row(0, 0, 0, 0, 0, 0.50, 100, 0, 0, 0),
    combat_gloves: row(0, 0, 0, 0, 0, 0.32, 100, 0, 0, 0),
    delta_gloves: row(0, 0, 0, 0, 0, 0.50, 100, 0, 0, 0),
    dune_gloves: row(0, 0, 0, 0, 0, 0.42, 100, 0, 0, 0),
    eod_gloves: row(0, 0, 0, 0, 0, 0.50, 100, 0, 0, 0),
    kevlar_gloves: row(0, 0, 0, 0, 0, 0.32, 100, 0, 0, 0),
    leather_gloves: row(0, 0, 0, 0, 0, 0, 100, 0, 0, 0),
    marauder_gloves: row(0, 0, 0, 0, 0, 0.50, 100, 0, 0, 0),
    riot_gloves: row(0, 0, 0, 0, 0, 0.78, 100, 0, 0, 0),
    sentinel_gloves: row(0, 0, 0, 0, 0, 0.55, 100, 0, 0, 0),
    vanguard_gloves: row(0, 0, 0, 0, 0, 0.73, 100, 0, 0, 0),

    /* Boots: Legs, Feet. */
    assault_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 9.07, 100),
    combat_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 7.92, 100),
    delta_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 10.25, 100),
    dune_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 10.47, 100),
    eod_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 6.19, 100),
    hiking_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 5.22, 100),
    leather_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 8.77, 100),
    marauder_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 9.53, 100),
    riot_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 11.62, 100),
    safety_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 4.74, 100),
    sentinel_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 5.63, 100),
    vanguard_boots: row(0, 0, 0, 0, 0, 0, 0, 0, 5.83, 100)
  };

  /* The nine sets, the slot each piece fills, its bonus range and the set's
     own addition. A null range is a figure the Armor page does not print. */
  var SETS = {
    riot: {
      name: "Riot", effect: "melee", range: [20, 29], setBonus: 10, area: true,
      pieces: { helmet: "riot_helmet", chest: "riot_body", legs: "riot_pants", hands: "riot_gloves", feet: "riot_boots" }
    },
    assault: {
      name: "Assault", effect: "bullet", range: [20, 29], setBonus: 10, area: true,
      pieces: { helmet: "assault_helmet", chest: "assault_body", legs: "assault_pants", hands: "assault_gloves", feet: "assault_boots" }
    },
    dune: {
      name: "Dune", effect: "lowLife", range: [30, 39], setBonus: 15, area: true,
      pieces: { helmet: "dune_helmet", chest: "dune_vest", legs: "dune_pants", hands: "dune_gloves", feet: "dune_boots" }
    },
    spectre: {
      name: "Spectre", effect: "stealth", range: null, setBonus: 0.5, area: false,
      pieces: { helmet: "spectre_helmet", chest: "spectre_body", legs: "spectre_pants", hands: "spectre_gloves", feet: "spectre_boots" }
    },
    delta: {
      name: "Delta", effect: "status", range: null, setBonus: 15, area: false,
      pieces: { helmet: "delta_gas_mask", chest: "delta_body", legs: "delta_pants", hands: "delta_gloves", feet: "delta_boots" },
      ranges: {
        helmet: [12, 15], chest: [8, 11], legs: [7, 9], hands: [4, 7], feet: [4, 7]
      }
    },
    marauder: {
      name: "Marauder", effect: "life", range: null, setBonus: 5, area: false,
      pieces: { helmet: "marauder_face_mask", chest: "marauder_body", legs: "marauder_pants", hands: "marauder_gloves", feet: "marauder_boots" },
      ranges: {
        helmet: [5, 7], chest: [7, 10], legs: [4, 6], hands: [2, 3], feet: [2, 3]
      }
    },
    sentinel: {
      name: "Sentinel", effect: "defense", range: null, setBonus: 25, area: false,
      pieces: { helmet: "sentinel_helmet", chest: "sentinel_apron", legs: "sentinel_pants", hands: "sentinel_gloves", feet: "sentinel_boots" },
      ranges: {
        helmet: [30, 41], chest: [40, 50], legs: [25, 31], hands: [15, 18], feet: [15, 19]
      }
    },
    vanguard: {
      name: "Vanguard", effect: "dexterity", range: null, setBonus: 25, area: false,
      pieces: { helmet: "vanguard_respirator", chest: "vanguard_body", legs: "vanguard_pants", hands: "vanguard_gloves", feet: "vanguard_boots" },
      ranges: {
        helmet: [30, 39], chest: [40, 52], legs: [25, 33], hands: [15, 19], feet: [15, 19]
      }
    },
    eod: {
      name: "EOD", effect: "block", range: [20, 28], setBonus: 10, area: true,
      pieces: { helmet: "eod_helmet", chest: "eod_apron", legs: "eod_pants", hands: "eod_gloves", feet: "eod_boots" }
    }
  };

  var SET_BY_ITEM = {};
  (function () {
    for (var id in SETS) {
      if (!Object.prototype.hasOwnProperty.call(SETS, id)) continue;
      for (var slot in SETS[id].pieces) {
        if (!Object.prototype.hasOwnProperty.call(SETS[id].pieces, slot)) continue;
        SET_BY_ITEM[SETS[id].pieces[slot]] = id;
      }
    }
  })();

  /* Torn: which helmet stops which temporary item. Only the "yes" cells are
     stored; a temp that is not in the list is stopped by no helmet. */
  var TEMP_NAMES = {
    pepperSpray: "Pepper Spray",
    flashGrenade: "Flash Grenade",
    tearGas: "Tear Gas",
    concussionGrenade: "Concussion Grenade",
    nerveGas: "Nerve Gas",
    smokeGrenade: "Smoke Grenade"
  };

  var TEMP_BLOCKS = {
    pepperSpray: ["motorcycle_helmet", "welding_helmet", "hazmat_suit", "riot_helmet", "delta_gas_mask", "marauder_face_mask", "vanguard_respirator", "eod_helmet"],
    flashGrenade: ["welding_helmet"],
    tearGas: ["hazmat_suit", "delta_gas_mask", "vanguard_respirator"],
    concussionGrenade: ["eod_helmet"],
    nerveGas: ["hazmat_suit", "delta_gas_mask", "vanguard_respirator"],
    smokeGrenade: []
  };

  function coverage(itemId) { return COVERAGE[itemId] || null; }

  /* The rating a piece carries: its published minimum, lifted by the piece's
     own roll, never above the published maximum. */
  function rating(piece) {
    if (!piece) return 0;
    var item = RC.gear.armorById(piece.id);
    if (!item || !item.rating) return 0;
    var lo = item.rating[0], hi = item.rating[1];
    var roll = typeof piece.roll === "number" ? piece.roll : 0;
    return Math.round(util.clamp(lo + roll, lo, hi) * 100) / 100;
  }

  function pieceAt(s, slot) {
    var slots = s && s.player && s.player.equipSlots;
    var serial = slots && slots[slot];
    if (!serial) return null;
    return RC.gear.pieceOf(s, serial);
  }

  function worn(s) {
    var out = [], i, piece, item;
    for (i = 0; i < SLOTS.length; i++) {
      piece = pieceAt(s, SLOTS[i]);
      if (!piece) continue;
      item = RC.gear.armorById(piece.id);
      if (!item) continue;
      out.push({ slot: SLOTS[i], piece: piece, item: item });
    }
    return out;
  }

  function pieceCoverage(piece, part) {
    var table = piece && coverage(piece.id);
    return table ? (table[part] || 0) : 0;
  }

  /* Two pieces over the same part: the higher rating, not the sum. A part no
     piece covers takes nothing, so this returns null. */
  function bestFor(s, part) {
    var list = worn(s), best = null, i, n, r;
    for (i = 0; i < list.length; i++) {
      n = pieceCoverage(list[i].piece, part);
      if (!n) continue;
      r = rating(list[i].piece);
      if (!best || r > best.rating) best = { slot: list[i].slot, piece: list[i].piece, item: list[i].item, rating: r, coverage: n };
    }
    return best;
  }

  /* Five pieces, one in every slot, whatever the set. */
  function allSlotsWorn(s) {
    return worn(s).length === SLOTS.length;
  }

  /* The full five-piece set the player is wearing, or null. */
  function fullSet(s) {
    var list = worn(s), i, id = null;
    if (list.length !== SLOTS.length) return null;
    for (i = 0; i < list.length; i++) {
      var here = SET_BY_ITEM[list[i].piece.id];
      if (!here) return null;
      if (id === null) id = here;
      else if (id !== here) return null;
    }
    return id;
  }

  /* The stars of the player's company of a type, or 0. A company is read from
     the player's own record; nothing here invents one. */
  function companyStars(s, type) {
    var co = s && s.player && s.player.company;
    if (!co) return 0;
    var id = co.type || co.id || co.companyType;
    if (id !== type) return 0;
    return co.stars || 0;
  }

  /* Clothing Store +20% always, Private Security Firm +25% on a full set. */
  function companyMult(s, opts) {
    var mult = 1;
    var clothing = opts && opts.clothingStars != null ? opts.clothingStars : companyStars(s, "clothing_store");
    var security = opts && opts.securityStars != null ? opts.securityStars : companyStars(s, "private_security_firm");
    if (clothing >= 10) mult *= 1.20;
    if (security >= 7 && allSlotsWorn(s)) mult *= 1.25;
    return mult;
  }

  /* The share a hit to `part` loses: the best piece's rating, buffed by the two
     company perks, read as a percentage. No coverage means no cut. */
  function cutFor(s, part, opts) {
    var best = bestFor(s, part);
    if (!best) return 0;
    var pct = best.rating * companyMult(s, opts);
    return Math.min(1, pct / 100);
  }

  /* A set piece's own bonus figure, rolled inside its published range. */
  function pieceValue(piece, set, slot) {
    var def = SETS[set];
    if (!def) return 0;
    var range = def.ranges && def.ranges[slot] ? def.ranges[slot] : def.range;
    if (!range) return 0;
    var roll = piece && typeof piece.roll === "number" ? util.clamp(piece.roll, 0, ROLL_TOP) : 0;
    return range[0] + (roll / ROLL_TOP) * (range[1] - range[0]);
  }

  /* The best figure the worn pieces of one set give, plus the set bonus when
     all five are on. `part` scopes the area-gated sets. */
  function setValue(s, set, part) {
    var def = SETS[set];
    if (!def) return 0;
    var list = worn(s), i, here, best = 0, value, covered = false;
    for (i = 0; i < list.length; i++) {
      here = SET_BY_ITEM[list[i].piece.id];
      if (here !== set) continue;
      if (part && pieceCoverage(list[i].piece, part) > 0) covered = true;
      value = pieceValue(list[i].piece, set, list[i].slot);
      if (value > best) best = value;
    }
    if (!best) return 0;
    if (part && def.area && !covered) return 0;
    if (fullSet(s) === set) best += def.setBonus;
    return Math.round(best * 100) / 100;
  }

  /* Whether an always-on set is worn complete enough to count: any piece for
     the sets that pay always. */
  function setApplies(s, set) {
    var list = worn(s), i;
    for (i = 0; i < list.length; i++) if (SET_BY_ITEM[list[i].piece.id] === set) return true;
    return false;
  }

  /* The final damage after the rating and the set effects.
     opts: { kind: "melee" | "bullet" | "other", life, maxLife, rnd } */
  function mitigation(s, part, damage, opts) {
    opts = opts || {};
    var dmg = damage * (1 - cutFor(s, part, opts));
    var kind = opts.kind || "other";
    var life = opts.life != null && opts.maxLife ? opts.life / opts.maxLife : 1;

    if (kind === "melee") dmg *= 1 - setValue(s, "riot", part) / 100;
    if (kind === "bullet") dmg *= 1 - setValue(s, "assault", part) / 100;
    if (life < 0.25) dmg *= 1 - setValue(s, "dune", part) / 100;

    var block = setValue(s, "eod", part);
    if (block > 0) {
      var r = opts.rnd || (RC.env && RC.env.rnd) || Math.random;
      if (r() * 100 < block) return { dmg: 0, blocked: true, cut: Math.round(cutFor(s, part, opts) * 100) };
    }
    return { dmg: Math.max(0, Math.round(dmg)), blocked: false, cut: Math.round(cutFor(s, part, opts) * 100) };
  }

  function canBlockTemp(helmetId, tempId) {
    if (!helmetId || !tempId) return false;
    var list = TEMP_BLOCKS[tempId];
    return !!list && list.indexOf(helmetId) !== -1;
  }

  function hasArmour(s) {
    return worn(s).length > 0;
  }

  /* One piece a slot: wearing a second piece in the same slot puts the first
     one away, never beside it. */
  function wear(s, serial) {
    var piece = RC.gear.pieceOf(s, serial);
    if (!piece) throw new util.Fail("There is no such piece.");
    var item = RC.gear.armorById(piece.id);
    if (!item) throw new util.Fail("That is not a piece of armour.");
    var slot = item.slot;
    if (SLOTS.indexOf(slot) === -1) throw new util.Fail("That piece has no armour slot.");
    s.player.equipSlots = s.player.equipSlots || {};
    s.player.equipSlots[slot] = serial;
    return { ok: true, slot: slot, serial: serial };
  }

  function takeOff(s, slot) {
    if (SLOTS.indexOf(slot) === -1) throw new util.Fail("There is no such armour slot.");
    s.player.equipSlots = s.player.equipSlots || {};
    var had = s.player.equipSlots[slot] || null;
    s.player.equipSlots[slot] = null;
    return { ok: true, slot: slot, serial: had };
  }

  /* The Bare award: 250 hits landed or taken with no armour on. The count lives
     on the player's stats and the award is handed out once. */
  function bare(s, hits) {
    var p = s && s.player;
    if (!p || hasArmour(s)) return { count: p && p.stats ? (p.stats.bare || 0) : 0, earned: false };
    p.stats = p.stats || {};
    p.stats.bare = (p.stats.bare || 0) + (hits == null ? 1 : hits);
    return { count: p.stats.bare, earned: p.stats.bare >= 250 };
  }

  RC.armor = {
    SLOTS: SLOTS,
    PARTS: PARTS,
    COVERAGE: COVERAGE,
    SETS: SETS,
    TEMP_BLOCKS: TEMP_BLOCKS,
    TEMP_NAMES: TEMP_NAMES,
    ROLL_TOP: ROLL_TOP,
    coverage: coverage,
    rating: rating,
    pieceAt: pieceAt,
    worn: worn,
    pieceCoverage: pieceCoverage,
    bestFor: bestFor,
    allSlotsWorn: allSlotsWorn,
    fullSet: fullSet,
    companyStars: companyStars,
    companyMult: companyMult,
    cutFor: cutFor,
    pieceValue: pieceValue,
    setValue: setValue,
    setApplies: setApplies,
    mitigation: mitigation,
    canBlockTemp: canBlockTemp,
    hasArmour: hasArmour,
    wear: wear,
    takeOff: takeOff,
    bare: bare
  };
})(typeof window !== "undefined" ? window : globalThis);
