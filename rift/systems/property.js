/* M15 - systems/property.js
 *
 * The houses, what each one is worth in happiness, the upkeep that comes with
 * it, and the price the estate agent pays for it.
 *
 * Owns:  PROPERTIES, OLD_IDS, propertyById, fromLegacyId, ownedRows, ownedRow,
 *        residenceId, residenceRow, ownedProperty, home, moveIn, buyProperty,
 *        sellProperty, comfortOf, chargeUpkeep, migrate, netWorthValue, and
 *        the "buyProperty", "sellProperty" and "moveIn" actions.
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
 * Not Torn: the id of a property (ours), and the residence. Torn lets a player
 * own several houses; this city does too, and names one of them the residence:
 * the house the player sleeps in, whose happy sets the bar. The rest can be
 * let to a tenant, and one house is never both the home and the let.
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
     save that still sends one of these buys, shows or migrates the fully
     upgraded row of the same name: the old game gave a deed the numbers of the
     upgraded house, so the lift does not drop anyone to the Standard row. */
  var OLD_IDS = {
    street: 'shack',
    trailer: 'trailer_fully',
    apartment: 'apartment_fully',
    semi: 'semi_detached_house_fully',
    detached: 'detached_house_fully',
    beach: 'beach_house_fully',
    chalet: 'chalet_fully',
    villa: 'villa_fully',
    penthouse: 'penthouse_fully',
    mansion: 'mansion_fully',
    ranch: 'ranch_fully',
    palace: 'palace_fully',
    castle: 'castle_fully',
    island: 'private_island_fully'
  };

  /* The old table printed the upgraded house and the upgraded house with staff
     under the same *_fully id, and the later row won: a player who held one saw
     the staffed happy. The lift keeps that exact number on the row it makes, so
     no one's bar drops when the save moves to Torn's table. */
  var LEGACY_HAPPY = {
    trailer_fully: 165,
    apartment_fully: 188,
    semi_detached_house_fully: 275,
    detached_house_fully: 500,
    beach_house_fully: 650,
    chalet_fully: 725,
    villa_fully: 800,
    penthouse_fully: 1150,
    mansion_fully: 1725,
    ranch_fully: 1925,
    palace_fully: 2550,
    castle_fully: 3475,
    private_island_fully: 5025
  };

  function legacyHappy(id) {
    return Object.prototype.hasOwnProperty.call(LEGACY_HAPPY, id) ? LEGACY_HAPPY[id] : null;
  }

  /* A house lifts with the happy it had. A row made by the lift can carry that
     number; a row bought in the city reads its table row. */
  function happyOf(entry, row) {
    return entry && typeof entry.happy === "number" ? entry.happy : row.happy;
  }

  var BY_ID = {};
  (function () {
    for (var i = 0; i < PROPERTIES.length; i++) BY_ID[PROPERTIES[i].id] = PROPERTIES[i];
  })();

  function propertyById(id) { return BY_ID[id] || null; }

  /* A save from the deed market names a house by an old id, and the old game
     gave that name the upgraded house's numbers. Only the lift reads a name
     this way.

     The short old ids win over the Standard rows that share their name: the
     city's "trailer" was the upgraded trailer. */
  function fromLegacyId(id) {
    if (id == null) return null;
    if (Object.prototype.hasOwnProperty.call(OLD_IDS, id)) return OLD_IDS[id];
    return propertyById(id) ? id : null;
  }

  /* The estate agent's rows carry their own id, and so does every row bought
     from them. A live action reads a row that exists as itself, so the price
     the page prints is the price the action charges; only a name the table no
     longer has is read as an old one. */
  function resolveId(id) {
    if (id == null) return null;
    if (propertyById(id)) return id;
    return OLD_IDS[id] || null;
  }

  var SHACK = PROPERTIES[0].id;

  /* A player owns a list of houses: {propertyId, upgrades, upkeepOwed, since}.
     One of them is the residence, the house they sleep in. The rest can be let
     or left empty, and none of them is lost when another is bought. */
  function ownedRows(s) {
    var p = s.player;
    if (!Array.isArray(p.owned)) p.owned = [];
    return p.owned;
  }

  function ownedRow(s, id) {
    var want = resolveId(id), rows = ownedRows(s), i;
    if (!want) return null;
    for (i = 0; i < rows.length; i++) if (rows[i] && rows[i].propertyId === want) return rows[i];
    return null;
  }

  /* The house a tenant lives in under a lease that is still running. The lease
     is read from RC.rentals at call time, so this file loads before that one
     and still sees it. */
  function leasedHome(s) {
    var rent = RC.rentals;
    if (!rent || typeof rent.tenantContract !== "function") return null;
    if (!s || !s.player) return null;
    var c = rent.tenantContract(s, s.player.id);
    if (!c) return null;
    if (typeof c.endsAt === "number" && RC.env.now() >= c.endsAt) return null;
    return propertyById(c.propertyId) ? c : null;
  }

  /* While a lease runs, the rented house is the residence: the bar is its
     happy, not the happy of a house the player owns but does not sleep in. */
  function residenceId(s) {
    var leased = leasedHome(s);
    if (leased) return leased.propertyId;
    var row = ownedRow(s, s.player.residence);
    if (row) return row.propertyId;
    var rows = ownedRows(s);
    return rows.length && rows[0] ? rows[0].propertyId : SHACK;
  }

  function residenceRow(s) { return propertyById(residenceId(s)) || PROPERTIES[0]; }

  /* Older screens read the home as a row and as an id. Both mean the residence
     now, and both are kept in step with it. */
  function ownedProperty(s) { return residenceRow(s); }
  function home(s) { return residenceRow(s); }

  function addOwned(s, id, now) {
    var row = { propertyId: id, upgrades: [], upkeepOwed: 0, since: now == null ? RC.env.now() : now };
    ownedRows(s).push(row);
    if (RC.awards) RC.awards.raise(s, "properties.owned[" + resolveId(id) + "]");
    return row;
  }

  function syncHome(s) {
    var id = residenceId(s);
    s.player.property = id;
    s.player.ownedProperty = id;
    return id;
  }

  function isResidence(s, id) { return residenceId(s) === resolveId(id); }

  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }

  function note(s, text, now) {
    if (!s.events) s.events = [];
    var at = now == null ? RC.env.now() : now;
    s.events.unshift({
      id: RC.env.newId("pr"),
      kind: "info", text: text, at: at
    });
    if (s.events.length > 120) s.events.length = 120;
  }

  /* Torn: unpaid fees cut the happy once they pass a tenth of the house's
     original cost, by 2.5% of the cost for every further 1% owed. */
  function comfortOf(s) {
    // A tenant's bar is the leased house's happy, cut by the lease's own
    // arrears. rentals.happyOf owns that figure; this is the one reader.
    if (leasedHome(s) && RC.rentals && typeof RC.rentals.happyOf === "function") {
      return Math.max(0, RC.rentals.happyOf(s));
    }
    var p = residenceRow(s);
    var entry = ownedRow(s, p.id);
    var happy = happyOf(entry, p);
    var owed = Math.max(0, (entry && entry.upkeepOwed) || 0);
    if (!p.cost || owed <= 0.1 * p.cost) return happy;
    var reduction = (owed - 0.1 * p.cost) / p.cost * 2.5;
    var share = Math.min(1, Math.max(0, reduction));
    return Math.round(happy * (1 - share));
  }

  /* Buying adds a row. It never sells or replaces another house, and it does
     not move the player in: the residence changes only by asking. */
  function buyProperty(s, id) {
    var row = propertyById(resolveId(id));
    if (!row) throw new util.Fail("There is no such property.");
    if (!row.cost) throw new util.Fail("The Shack is the city's free bed. There is nothing to buy.");
    if (ownedRow(s, row.id)) throw new util.Fail("You already own that house.");
    /* M22: the ELT stock benefit takes 10% off the price. */
    var off = RC.exchange && RC.exchange.bonus(s, "ELT") > 0 ? 0.10 : 0;
    var price = Math.round(row.cost * (1 - off));
    if ((s.player.cash || 0) < price) throw new util.Fail("Not enough cash for that house.");
    s.player.cash -= price;
    if (RC.awards) RC.awards.bump(s, "money.spent", price);
    addOwned(s, row.id, RC.env.now());
    if (ownedRows(s).length === 1) s.player.residence = row.id;
    syncHome(s);
    note(s, "You bought the " + row.name + " for " + money(price) + ". The agent's price never moves.");
    return { ok: true, property: row.id, cost: price, list: row.cost, owned: ownedRows(s).length };
  }

  /* Selling removes one row. The house the player lives in cannot go: they
     have to move first. */
  function sellProperty(s, id) {
    var want = id != null ? resolveId(id) : residenceId(s);
    var row = propertyById(want);
    if (!row) throw new util.Fail("There is no such property.");
    if (!row.value) throw new util.Fail("The estate agent will not buy the Shack.");
    var entry = ownedRow(s, want);
    if (!entry) throw new util.Fail("You do not own that house.");
    if (entry.propertyId === residenceId(s)) {
      throw new util.Fail("Move into another house before selling the one you live in.");
    }
    // A house with a tenant in it stays: the lease has to end first, the same
    // rule that stops the owner moving into a house they have let.
    if (RC.rentals && typeof RC.rentals.letContract === "function" && RC.rentals.letContract(s, entry.propertyId)) {
      throw new util.Fail("A tenant is living there. The lease has to run out before you sell it.");
    }
    var owed = Math.max(0, entry.upkeepOwed || 0);
    var paid = Math.max(0, row.value - owed);
    s.player.cash += paid;
    var rows = ownedRows(s), i;
    for (i = 0; i < rows.length; i++) if (rows[i] === entry) { rows.splice(i, 1); break; }
    syncHome(s);
    note(s, "Sold the " + row.name + " back to the estate agent for " + money(paid) +
      (owed ? ", after " + money(owed) + " of unpaid upkeep was deducted" : "") + ".");
    return { ok: true, sold: row.id, value: paid, deducted: owed };
  }

  /* The one way the residence moves. */
  function moveIn(s, id) {
    var entry = ownedRow(s, id);
    if (!entry) throw new util.Fail("You do not own that house.");
    var lets = s.rental && Array.isArray(s.rental.contracts) ? s.rental.contracts : [];
    for (var i = 0; i < lets.length; i++) {
      if (lets[i] && lets[i].propertyId === entry.propertyId && lets[i].landlordId === s.player.id) {
        throw new util.Fail("A tenant is living there. The lease has to run out first.");
      }
    }
    if (residenceId(s) === entry.propertyId) return { ok: true, residence: entry.propertyId, moved: false };
    s.player.residence = entry.propertyId;
    syncHome(s);
    var row = propertyById(entry.propertyId);
    note(s, "You moved into the " + (row ? row.name : "house") + ".");
    return { ok: true, residence: entry.propertyId, moved: true };
  }

  /* Torn charges upkeep once a day. Every owned house is billed, not only the
     one the player sleeps in: money in the pocket pays it, and what is left
     over stays as that house's own debt until it is paid or the house is sold.
     A tenant's bill for the house they rent is the lease's own charge. */
  function chargeUpkeep(s, dt, now) {
    if (now == null) now = RC.env.now();
    var day = RC.clock.dayKey(now);
    if (s.player.upkeepDay === day) return 0;
    s.player.upkeepDay = day;
    var rows = ownedRows(s), paid = 0, i, entry, row, owed, pay;
    for (i = 0; i < rows.length; i++) {
      entry = rows[i];
      row = propertyById(entry && entry.propertyId);
      if (!row || !row.upkeep) continue;
      if ((s.player.cash || 0) >= row.upkeep) {
        s.player.cash -= row.upkeep;
        paid += row.upkeep;
      } else {
        entry.upkeepOwed = (entry.upkeepOwed || 0) + row.upkeep;
      }
      owed = entry.upkeepOwed || 0;
      if (owed > 0 && (s.player.cash || 0) > 0) {
        pay = Math.min(owed, s.player.cash);
        s.player.cash -= pay;
        entry.upkeepOwed = owed - pay;
        paid += pay;
      }
    }
    return paid;
  }

  /* The shim's tick runs the rest phases through RC.clock.regen, so upkeep is a
     rest phase: it waits for the bars to settle, then bills the day once. */
  RC.clock.onTickRest(chargeUpkeep);

  /* Every deed becomes a row in owned. The deed the player lived in becomes
     the residence. No house is removed, nothing is sold and nothing is paid
     for: a deed was a house before this lift and is the same house after it.
     The deed-market keys themselves are dropped once. */
  function migrate(s) {
    if (!s || !s.player) return s;
    var p = s.player, i, id, deed;
    var deeds = Array.isArray(s.deeds) ? s.deeds : [];
    var homeId = null;
    for (i = 0; i < deeds.length; i++) {
      deed = deeds[i];
      if (deed && deed.id != null && deed.id === p.homeDeed) homeId = fromLegacyId(deed.propId);
    }
    if (!homeId) homeId = fromLegacyId(p.ownedProperty) || fromLegacyId(p.property);

    if (!Array.isArray(p.owned)) {
      var seen = {}, rows = [], when = typeof s.migratedAt === "number" ? s.migratedAt : RC.env.now();
      var liftRow = function (want) {
        var entry = { propertyId: want, upgrades: [], upkeepOwed: 0, since: when };
        var had = legacyHappy(want);
        if (had != null) entry.happy = had;
        return entry;
      };
      for (i = 0; i < deeds.length; i++) {
        id = deeds[i] && fromLegacyId(deeds[i].propId);
        if (!id || seen[id]) continue;
        seen[id] = true;
        rows.push(liftRow(id));
      }
      if (!homeId) homeId = rows.length ? rows[0].propertyId : SHACK;
      if (!seen[homeId]) {
        seen[homeId] = true;
        rows.push(liftRow(homeId));
      }
      // The old single-home debt passes to the house the player lived in.
      var owed = Math.max(0, p.upkeepOwed || 0);
      if (owed > 0) {
        for (i = 0; i < rows.length; i++) if (rows[i].propertyId === homeId) rows[i].upkeepOwed = owed;
      }
      p.owned = rows;
    }

    if (!s.deedEraCleared) {
      if (p.rentedDeed) {
        var rented = propertyById(fromLegacyId(p.rentedDeed.propId));
        note(s, "The lease on the " + (rented ? rented.name : "property") + " ended when the deed market closed.");
      }
      if (deeds.length) note(s, "Every deed you held is now a house you own. Nothing was sold and nothing was lost.");
      delete s.deeds;
      delete s.deedSales;
      delete s.deedRents;
      delete s.deedBuyers;
      delete s.propertyMarket;
      delete s.propertyCatalog;
      delete p.homeDeed;
      delete p.rentedDeed;
      delete p.rentAcc;
      s.deedEraCleared = true;
    }

    // A list that lost a row to a bad edit gets the free bed back, never an
    // empty city. Every row is checked against the table.
    if (!Array.isArray(p.owned) || !p.owned.length) {
      p.owned = [{ propertyId: SHACK, upgrades: [], upkeepOwed: 0, since: RC.env.now() }];
    }
    for (i = 0; i < p.owned.length; i++) {
      var entry = p.owned[i];
      if (!entry || !propertyById(entry.propertyId)) { p.owned.splice(i, 1); i--; continue; }
      if (!Array.isArray(entry.upgrades)) entry.upgrades = [];
      if (typeof entry.upkeepOwed !== "number") entry.upkeepOwed = 0;
      if (typeof entry.since !== "number") entry.since = RC.env.now();
      if (entry.happy !== undefined && typeof entry.happy !== "number") delete entry.happy;
    }
    if (!ownedRow(s, p.residence)) p.residence = homeId && ownedRow(s, homeId) ? homeId : p.owned[0].propertyId;
    syncHome(s);
    return s;
  }

  /* save.js loads before this module, so the hook is registered here, on the
     save ladder's own list, and not inside save.js. */
  RC.save.onMigrate(migrate);

  function netWorthValue(s) {
    var rows = ownedRows(s), total = 0, row;
    for (var i = 0; i < rows.length; i++) {
      row = propertyById(rows[i] && rows[i].propertyId);
      if (row && row.value) total += row.value;
    }
    return total;
  }

  /* clock.property() asks the registry for this table, so the ceiling and the
     screen read the same numbers. Torn's properties add happy, not energy. */
  RC.registry.provide("properties", PROPERTIES.map(function (p) {
    return { id: p.id, happy: p.happy, energy: 0 };
  }));

  RC.actions.register("buyProperty", function (s, body) {
    return buyProperty(s, body.property != null ? body.property : body.id);
  });
  RC.actions.register("sellProperty", function (s, body) {
    return sellProperty(s, body && body.property != null ? body.property : (body && body.id));
  });
  RC.actions.register("moveIn", function (s, body) {
    return moveIn(s, body && (body.property != null ? body.property : body.id));
  });

  RC.property = {
    PROPERTIES: PROPERTIES,
    OLD_IDS: OLD_IDS,
    propertyById: propertyById,
    fromLegacyId: fromLegacyId,
    resolveId: resolveId,
    ownedRows: ownedRows,
    ownedRow: ownedRow,
    leasedHome: leasedHome,
    residenceId: residenceId,
    residenceRow: residenceRow,
    ownedProperty: ownedProperty,
    home: home,
    isResidence: isResidence,
    addOwned: addOwned,
    moveIn: moveIn,
    LEGACY_HAPPY: LEGACY_HAPPY,
    legacyHappy: legacyHappy,
    comfortOf: comfortOf,
    buyProperty: buyProperty,
    /* M22: the HRG stock benefit hands over a house nobody is living in. */
    grantProperty: function (s, id) {
      var row = propertyById(resolveId(id));
      if (!row || !row.cost || ownedRow(s, row.id)) return null;
      addOwned(s, row.id, RC.env.now());
      if (ownedRows(s).length === 1) s.player.residence = row.id;
      syncHome(s);
      return row.id;
    },
    sellProperty: sellProperty,
    chargeUpkeep: chargeUpkeep,
    migrate: migrate,
    netWorthValue: netWorthValue
  };
})(typeof window !== "undefined" ? window : globalThis);
