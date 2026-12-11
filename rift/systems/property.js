/* M15 - systems/property.js
 *
 * The houses, what each one is worth in happiness, the upkeep that comes with
 * it, and the price the estate agent pays for it.
 *
 * Owns:  PROPERTIES, OLD_IDS, propertyById, fromLegacyId, ownedProperty, home,
 *        comfortOf, buyProperty, sellProperty, chargeUpkeep, migrate,
 *        netWorthValue, and the "buyProperty" and "sellProperty" actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.property, and registers the table so clock.property() reads it.
 *
 * Torn numbers, with the page they came from:
 * Source: https://wiki.torn.com/wiki/Property
 *   - "Standard Houses": cost at the estate agency, base happy, daily upkeep
 *     and value at the estate agency.
 *   - "Fully Upgraded Houses (Without staff)": cost, base happy, daily upkeep.
 *   - "Fully Upgraded Houses (With staff)": cost, base happy, daily upkeep,
 *     including the three private island rows the page prints.
 *   The wiki prints no value column for the two upgraded tables. Torn's patch
 *   list #157 (1/09/20) says net worth counts the estate agency sale value
 *   instead of the default cost, at 25% below it, so a row's value is 75% of
 *   its cost. That is the rule used here, and it is Torn's, not ours.
 * Source: https://wiki.torn.com/wiki/Property/Patch_History
 *
 * Torn mechanics kept:
 *   - buying at the estate agency pays the fixed cost on the row;
 *   - selling back to the estate agency pays the row's value, and any unpaid
 *     upkeep is deducted from it ("When selling the property back to the
 *     estate agents, then remaining unpaid upkeep and staff fees are deducted
 *     from sale value");
 *   - upkeep is daily. Fees that cannot be paid build up. Once the debt passes
 *     10% of the property's original cost, the happy it gives falls by the
 *     page's formula:
 *       happy_reduction = (upkeep - 0.1 * cost) / cost * 2.5
 *     and the reduction is capped so happy never goes below zero.
 *   - a property raises happiness and nothing else, so every row carries no
 *     energy and no travel discount.
 *   - the Shack is the free default home and cannot be bought or sold.
 * Source: https://wiki.torn.com/wiki/Property
 *
 * Not Torn: the id of a property (ours), and the rule that a player owns one
 * home at a time. Torn now lets a player own several; this city keeps the one
 * home it has always had, so buying a new home sells the old one back to the
 * agent at its value in the same action.
 *
 * Torn's lease is between two players, paid up front, with no daily fee to
 * the landlord. The city has no player-to-player lease action any more: the
 * twelve deed-market actions are gone, so rent is not part of this module.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var STANDARD = "Standard Houses";
  var UPGRADED = "Fully Upgraded Houses (Without staff)";
  var STAFFED = "Fully Upgraded Houses (With staff)";

  /* 44 rows, 44 ids. The wiki repeats the same house name in two or three
     tables; each table is a different home (plain, upgraded, upgraded with
     staff), so each row keeps an id of its own. */
  var PROPERTIES = [
    { id: 'shack', name: 'Shack', tier: STANDARD, staff: false, cost: 0, happy: 100, upkeep: 0, value: 0 },
    { id: 'trailer', name: 'Trailer', tier: STANDARD, staff: false, cost: 5000, happy: 110, upkeep: 10, value: 3750 },
    { id: 'apartment', name: 'Apartment', tier: STANDARD, staff: false, cost: 25000, happy: 125, upkeep: 25, value: 18750 },
    { id: 'semi_detached_house', name: 'Semi-Detached House', tier: STANDARD, staff: false, cost: 75000, happy: 150, upkeep: 70, value: 56250 },
    { id: 'detached_house', name: 'Detached House', tier: STANDARD, staff: false, cost: 300000, happy: 200, upkeep: 150, value: 225000 },
    { id: 'beach_house', name: 'Beach House', tier: STANDARD, staff: false, cost: 500000, happy: 300, upkeep: 200, value: 375000 },
    { id: 'chalet', name: 'Chalet', tier: STANDARD, staff: false, cost: 750000, happy: 350, upkeep: 300, value: 562500 },
    { id: 'villa', name: 'Villa', tier: STANDARD, staff: false, cost: 1250000, happy: 400, upkeep: 350, value: 937500 },
    { id: 'penthouse', name: 'Penthouse', tier: STANDARD, staff: false, cost: 2000000, happy: 450, upkeep: 450, value: 1500000 },
    { id: 'mansion', name: 'Mansion', tier: STANDARD, staff: false, cost: 3000000, happy: 500, upkeep: 500, value: 2250000 },
    { id: 'ranch', name: 'Ranch', tier: STANDARD, staff: false, cost: 15000000, happy: 600, upkeep: 1000, value: 11250000 },
    { id: 'palace', name: 'Palace', tier: STANDARD, staff: false, cost: 65000000, happy: 1000, upkeep: 3000, value: 48750000 },
    { id: 'castle', name: 'Castle', tier: STANDARD, staff: false, cost: 200000000, happy: 1500, upkeep: 10000, value: 150000000 },
    { id: 'private_island', name: 'Private Island', tier: STANDARD, staff: false, cost: 500000000, happy: 2000, upkeep: 100000, value: 375000000 },

    { id: 'shack_fully', name: 'Shack', tier: UPGRADED, staff: false, cost: 0, happy: 100, upkeep: 0, value: 0 },
    { id: 'trailer_fully', name: 'Trailer', tier: UPGRADED, staff: false, cost: 7500, happy: 165, upkeep: 10, value: 5625 },
    { id: 'apartment_fully', name: 'Apartment', tier: UPGRADED, staff: false, cost: 37500, happy: 188, upkeep: 25, value: 28125 },
    { id: 'semi_detached_house_fully', name: 'Semi-Detached House', tier: UPGRADED, staff: false, cost: 141500, happy: 275, upkeep: 70, value: 106125 },
    { id: 'detached_house_fully', name: 'Detached House', tier: UPGRADED, staff: false, cost: 979000, happy: 500, upkeep: 150, value: 734250 },
    { id: 'beach_house_fully', name: 'Beach House', tier: UPGRADED, staff: false, cost: 1279000, happy: 650, upkeep: 200, value: 959250 },
    { id: 'chalet_fully', name: 'Chalet', tier: UPGRADED, staff: false, cost: 1654000, happy: 725, upkeep: 300, value: 1240500 },
    { id: 'villa_fully', name: 'Villa', tier: UPGRADED, staff: false, cost: 2404000, happy: 800, upkeep: 350, value: 1803000 },
    { id: 'penthouse_fully', name: 'Penthouse', tier: UPGRADED, staff: false, cost: 3538000, happy: 925, upkeep: 450, value: 2653500 },
    { id: 'mansion_fully', name: 'Mansion', tier: UPGRADED, staff: false, cost: 5038000, happy: 1000, upkeep: 500, value: 3778500 },
    { id: 'ranch_fully', name: 'Ranch', tier: UPGRADED, staff: false, cost: 23288000, happy: 1200, upkeep: 1000, value: 17466000 },
    { id: 'palace_fully', name: 'Palace', tier: UPGRADED, staff: false, cost: 196038000, happy: 1875, upkeep: 3000, value: 147028500 },
    { id: 'castle_fully', name: 'Castle', tier: UPGRADED, staff: false, cost: 415788000, happy: 2725, upkeep: 10000, value: 311841000 },
    { id: 'private_island_fully', name: 'Private Island', tier: UPGRADED, staff: false, cost: 1952788000, happy: 4225, upkeep: 100000, value: 1464591000 },

    { id: 'shack_staff', name: 'Shack', tier: STAFFED, staff: true, cost: 0, happy: 100, upkeep: 0, value: 0 },
    { id: 'trailer_staff', name: 'Trailer', tier: STAFFED, staff: true, cost: 7500, happy: 165, upkeep: 10, value: 5625 },
    { id: 'apartment_staff', name: 'Apartment', tier: STAFFED, staff: true, cost: 37500, happy: 188, upkeep: 25, value: 28125 },
    { id: 'semi_detached_house_staff', name: 'Semi-Detached House', tier: STAFFED, staff: true, cost: 141500, happy: 275, upkeep: 70, value: 106125 },
    { id: 'detached_house_staff', name: 'Detached House', tier: STAFFED, staff: true, cost: 979000, happy: 500, upkeep: 150, value: 734250 },
    { id: 'beach_house_staff', name: 'Beach House', tier: STAFFED, staff: true, cost: 1279000, happy: 650, upkeep: 200, value: 959250 },
    { id: 'chalet_staff', name: 'Chalet', tier: STAFFED, staff: true, cost: 1654000, happy: 725, upkeep: 300, value: 1240500 },
    { id: 'villa_staff', name: 'Villa', tier: STAFFED, staff: true, cost: 2404000, happy: 800, upkeep: 350, value: 1803000 },
    { id: 'penthouse_staff', name: 'Penthouse', tier: STAFFED, staff: true, cost: 3538000, happy: 1150, upkeep: 47950, value: 2653500 },
    { id: 'mansion_staff', name: 'Mansion', tier: STAFFED, staff: true, cost: 5038000, happy: 1725, upkeep: 198000, value: 3778500 },
    { id: 'ranch_staff', name: 'Ranch', tier: STAFFED, staff: true, cost: 23288000, happy: 1925, upkeep: 198500, value: 17466000 },
    { id: 'palace_staff', name: 'Palace', tier: STAFFED, staff: true, cost: 313038000, happy: 2550, upkeep: 200500, value: 234778500 },
    { id: 'castle_staff', name: 'Castle', tier: STAFFED, staff: true, cost: 532788000, happy: 3475, upkeep: 232500, value: 399591000 },
    { id: 'private_island_staff', name: 'Private Island (*)', tier: STAFFED, staff: true, cost: 940788000, happy: 4500, upkeep: 352500, value: 705591000 },
    { id: 'private_island_staff_yacht', name: 'Private Island', tier: STAFFED, staff: true, cost: 1835788000, happy: 5000, upkeep: 352500, value: 1376841000 },
    { id: 'private_island_staff_vault', name: 'Private Island (**)', tier: STAFFED, staff: true, cost: 1952788000, happy: 5025, upkeep: 352500, value: 1464591000 }
  ];

  /* The fourteen ids the city used before the table was Torn's. A screen or a
     save that still sends one of these buys, shows or migrates the Torn row of
     the same name. */
  var OLD_IDS = {
    street: 'shack',
    trailer: 'trailer',
    apartment: 'apartment',
    semi: 'semi_detached_house',
    detached: 'detached_house',
    beach: 'beach_house',
    chalet: 'chalet',
    villa: 'villa',
    penthouse: 'penthouse',
    mansion: 'mansion',
    ranch: 'ranch',
    palace: 'palace',
    castle: 'castle',
    island: 'private_island'
  };

  var BY_ID = {};
  (function () {
    for (var i = 0; i < PROPERTIES.length; i++) BY_ID[PROPERTIES[i].id] = PROPERTIES[i];
  })();

  function propertyById(id) { return BY_ID[id] || null; }

  function fromLegacyId(id) {
    if (id == null) return null;
    return propertyById(id) ? id : (OLD_IDS[id] || null);
  }

  function ownedProperty(s) {
    var row = propertyById(s.player.ownedProperty);
    return row || PROPERTIES[0];
  }

  function home(s) { return ownedProperty(s); }

  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }

  function note(s, text) {
    if (!s.events) s.events = [];
    s.events.unshift({
      id: "pr_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      kind: "info", text: text, at: Date.now()
    });
    if (s.events.length > 120) s.events.length = 120;
  }

  /* Torn: unpaid fees cut the happy once they pass a tenth of the house's
     original cost, by 2.5% of the cost for every further 1% owed. */
  function comfortOf(s) {
    var p = ownedProperty(s);
    var owed = Math.max(0, s.player.upkeepOwed || 0);
    if (!p.cost || owed <= 0.1 * p.cost) return p.happy;
    var reduction = (owed - 0.1 * p.cost) / p.cost * 2.5;
    var share = Math.min(1, Math.max(0, reduction));
    return Math.round(p.happy * (1 - share));
  }

  function buyProperty(s, id) {
    var row = propertyById(fromLegacyId(id));
    if (!row) throw new util.Fail("There is no such property.");
    if (!row.cost) throw new util.Fail("The Shack is the city's free bed. There is nothing to buy.");
    if (s.player.ownedProperty === row.id) throw new util.Fail("You already live there.");
    if ((s.player.cash || 0) < row.cost) throw new util.Fail("Not enough cash for that house.");
    s.player.cash -= row.cost;
    var old = propertyById(s.player.ownedProperty);
    var sold = 0;
    if (old && old.value) { sold = Math.max(0, old.value - (s.player.upkeepOwed || 0)); s.player.cash += sold; }
    s.player.upkeepOwed = 0;
    s.player.ownedProperty = row.id;
    s.player.property = row.id;
    note(s, "You bought the " + row.name + " for " + money(row.cost) + ". The agent's price never moves." +
      (sold ? " Your old place sold back for " + money(sold) + "." : ""));
    return { ok: true, property: row.id, cost: row.cost, sold: sold };
  }

  function sellProperty(s) {
    var row = propertyById(s.player.ownedProperty);
    if (!row) throw new util.Fail("You do not own a property.");
    if (!row.value) throw new util.Fail("The estate agent will not buy the Shack.");
    var owed = Math.max(0, s.player.upkeepOwed || 0);
    var paid = Math.max(0, row.value - owed);
    s.player.cash += paid;
    s.player.upkeepOwed = 0;
    s.player.ownedProperty = PROPERTIES[0].id;
    s.player.property = PROPERTIES[0].id;
    note(s, "Sold the " + row.name + " back to the estate agent for " + money(paid) +
      (owed ? ", after " + money(owed) + " of unpaid upkeep was deducted" : "") + ".");
    return { ok: true, sold: row.id, value: paid, deducted: owed };
  }

  /* Torn charges upkeep once a day. Money in the pocket pays it; what is left
     over stays as a debt until it is paid or the house is sold. */
  function chargeUpkeep(s, dt, now) {
    if (now == null) now = Date.now();
    var row = propertyById(s.player.ownedProperty);
    if (!row || !row.upkeep) return 0;
    var day = RC.clock.dayKey(now);
    if (s.player.upkeepDay === day) return 0;
    s.player.upkeepDay = day;
    var paid = 0;
    if ((s.player.cash || 0) >= row.upkeep) {
      s.player.cash -= row.upkeep;
      paid = row.upkeep;
    } else {
      s.player.upkeepOwed = (s.player.upkeepOwed || 0) + row.upkeep;
      return 0;
    }
    var owed = s.player.upkeepOwed || 0;
    if (owed > 0) {
      var pay = Math.min(owed, s.player.cash || 0);
      s.player.cash -= pay;
      s.player.upkeepOwed = owed - pay;
      paid += pay;
    }
    return paid;
  }

  /* The shim's tick runs the rest phases through RC.clock.regen, so upkeep is a
     rest phase: it waits for the bars to settle, then bills the day once. */
  RC.clock.onTickRest(chargeUpkeep);

  /* A save from the deed market keeps the home it lived in and loses the rest.
     Nothing is paid for the lost deeds: each one is written to the log with
     the value it had at the agency. */
  function migrate(s) {
    if (!s || !s.player) return s;
    // The hook runs on every load. One lift is enough: the flag says the deed
    // era is already gone, so a second load touches nothing.
    if (s.deedEraCleared) return s;
    var p = s.player;
    var deeds = Array.isArray(s.deeds) ? s.deeds : [];
    var homeDeed = null, i;
    for (i = 0; i < deeds.length; i++) {
      if (deeds[i] && deeds[i].id != null && deeds[i].id === p.homeDeed) homeDeed = deeds[i];
    }
    var owned = fromLegacyId(p.ownedProperty);
    if (!owned && homeDeed) owned = fromLegacyId(homeDeed.propId);
    if (!owned) owned = fromLegacyId(p.property) || PROPERTIES[0].id;
    if (p.rentedDeed) {
      var rented = propertyById(fromLegacyId(p.rentedDeed.propId));
      note(s, "The lease on the " + (rented ? rented.name : "property") + " ended when the deed market closed.");
    }
    for (i = 0; i < deeds.length; i++) {
      var d = deeds[i];
      if (!d || d === homeDeed) continue;
      var row = propertyById(fromLegacyId(d.propId));
      note(s, (row ? row.name : "A property") + " deed removed from your records. It was worth " +
        money(row ? row.value : 0) + " at the agency. No compensation was paid.");
    }
    p.ownedProperty = owned;
    p.property = owned;
    delete s.deeds;
    delete s.deedSales;
    delete s.deedRents;
    delete s.propertyMarket;
    delete s.propertyCatalog;
    delete p.homeDeed;
    delete p.rentedDeed;
    delete p.rentAcc;
    s.deedEraCleared = true;
    return s;
  }

  /* save.js loads before this module, so the hook is registered here, on the
     save ladder's own list, and not inside save.js. */
  RC.save.onMigrate(migrate);

  function netWorthValue(s) {
    var row = propertyById(s.player.ownedProperty);
    return row ? row.value : 0;
  }

  /* clock.property() asks the registry for this table, so the ceiling and the
     screen read the same numbers. Torn's properties add happy, not energy. */
  RC.registry.provide("properties", PROPERTIES.map(function (p) {
    return { id: p.id, happy: p.happy, energy: 0 };
  }));

  RC.actions.register("buyProperty", function (s, body) {
    return buyProperty(s, body.property != null ? body.property : body.id);
  });
  RC.actions.register("sellProperty", function (s) { return sellProperty(s); });

  RC.property = {
    PROPERTIES: PROPERTIES,
    OLD_IDS: OLD_IDS,
    propertyById: propertyById,
    fromLegacyId: fromLegacyId,
    ownedProperty: ownedProperty,
    home: home,
    comfortOf: comfortOf,
    buyProperty: buyProperty,
    sellProperty: sellProperty,
    chargeUpkeep: chargeUpkeep,
    migrate: migrate,
    netWorthValue: netWorthValue
  };
})(typeof window !== "undefined" ? window : globalThis);
