/* M15 - systems/property.js
 *
 * The houses, what each one is worth in happiness, and the upkeep that comes
 * with it.
 *
 * Owns:  PROPERTIES, propertyById, ownedProperty, buyProperty, sellProperty,
 *        chargeUpkeep, and the "buyProperty" and "sellProperty" actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.property, and registers the table so clock.property() reads it.
 *
 * Torn numbers, with the page they came from: every property's cost at the
 * estate agency, its base happiness, its daily upkeep and its value at the
 * agency, in the three groups the page prints (standard houses, fully upgraded
 * without staff, fully upgraded with staff).
 * Source: https://wiki.torn.com/wiki/Property
 *
 * Ours, not Torn's: the id of a property, and what happens when the upkeep is
 * not paid (the wiki says upkeep exists and what it costs, not what a missed
 * payment does in detail).
 *
 * One mechanic from our old build is removed here and needs to be named in the
 * plan before it goes: our properties used to raise the energy ceiling (a
 * semi-detached house was +5). Torn's properties raise happiness and nothing
 * else, so every property below carries energy: 0 and the ceiling comes from
 * the donator state alone.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var PROPERTIES = [
    { id: 'shack_standard', name: 'Shack', tier: 'Standard Houses', cost: 0, happy: 100, upkeep: 0, value: 0 },
    { id: 'trailer_standard', name: 'Trailer', tier: 'Standard Houses', cost: 5000, happy: 110, upkeep: 10, value: 3750 },
    { id: 'apartment_standard', name: 'Apartment', tier: 'Standard Houses', cost: 25000, happy: 125, upkeep: 25, value: 18750 },
    { id: 'semi_detached_house_standard', name: 'Semi-Detached House', tier: 'Standard Houses', cost: 75000, happy: 150, upkeep: 70, value: 56250 },
    { id: 'detached_house_standard', name: 'Detached House', tier: 'Standard Houses', cost: 300000, happy: 200, upkeep: 150, value: 225000 },
    { id: 'beach_house_standard', name: 'Beach House', tier: 'Standard Houses', cost: 500000, happy: 300, upkeep: 200, value: 375000 },
    { id: 'chalet_standard', name: 'Chalet', tier: 'Standard Houses', cost: 750000, happy: 350, upkeep: 300, value: 562500 },
    { id: 'villa_standard', name: 'Villa', tier: 'Standard Houses', cost: 1250000, happy: 400, upkeep: 350, value: 937500 },
    { id: 'penthouse_standard', name: 'Penthouse', tier: 'Standard Houses', cost: 2000000, happy: 450, upkeep: 450, value: 1500000 },
    { id: 'mansion_standard', name: 'Mansion', tier: 'Standard Houses', cost: 3000000, happy: 500, upkeep: 500, value: 2250000 },
    { id: 'ranch_standard', name: 'Ranch', tier: 'Standard Houses', cost: 15000000, happy: 600, upkeep: 1000, value: 11250000 },
    { id: 'palace_standard', name: 'Palace', tier: 'Standard Houses', cost: 65000000, happy: 1000, upkeep: 3000, value: 48750000 },
    { id: 'castle_standard', name: 'Castle', tier: 'Standard Houses', cost: 200000000, happy: 1500, upkeep: 10000, value: 150000000 },
    { id: 'private_island_standard', name: 'Private Island', tier: 'Standard Houses', cost: 500000000, happy: 2000, upkeep: 100000, value: 375000000 },
    { id: 'shack_fully', name: 'Shack', tier: 'Fully Upgraded Houses (Without staff)', cost: 0, happy: 100, upkeep: 0, value: 0 },
    { id: 'trailer_fully', name: 'Trailer', tier: 'Fully Upgraded Houses (Without staff)', cost: 7500, happy: 165, upkeep: 10, value: 5625 },
    { id: 'apartment_fully', name: 'Apartment', tier: 'Fully Upgraded Houses (Without staff)', cost: 37500, happy: 188, upkeep: 25, value: 28125 },
    { id: 'semi_detached_house_fully', name: 'Semi-Detached House', tier: 'Fully Upgraded Houses (Without staff)', cost: 141500, happy: 275, upkeep: 70, value: 106125 },
    { id: 'detached_house_fully', name: 'Detached House', tier: 'Fully Upgraded Houses (Without staff)', cost: 979000, happy: 500, upkeep: 150, value: 734250 },
    { id: 'beach_house_fully', name: 'Beach House', tier: 'Fully Upgraded Houses (Without staff)', cost: 1279000, happy: 650, upkeep: 200, value: 959250 },
    { id: 'chalet_fully', name: 'Chalet', tier: 'Fully Upgraded Houses (Without staff)', cost: 1654000, happy: 725, upkeep: 300, value: 1240500 },
    { id: 'villa_fully', name: 'Villa', tier: 'Fully Upgraded Houses (Without staff)', cost: 2404000, happy: 800, upkeep: 350, value: 1803000 },
    { id: 'penthouse_fully', name: 'Penthouse', tier: 'Fully Upgraded Houses (Without staff)', cost: 3538000, happy: 925, upkeep: 450, value: 2653500 },
    { id: 'mansion_fully', name: 'Mansion', tier: 'Fully Upgraded Houses (Without staff)', cost: 5038000, happy: 1000, upkeep: 500, value: 3778500 },
    { id: 'ranch_fully', name: 'Ranch', tier: 'Fully Upgraded Houses (Without staff)', cost: 23288000, happy: 1200, upkeep: 1000, value: 17466000 },
    { id: 'palace_fully', name: 'Palace', tier: 'Fully Upgraded Houses (Without staff)', cost: 196038000, happy: 1875, upkeep: 3000, value: 147028500 },
    { id: 'castle_fully', name: 'Castle', tier: 'Fully Upgraded Houses (Without staff)', cost: 415788000, happy: 2725, upkeep: 10000, value: 311841000 },
    { id: 'private_island_fully', name: 'Private Island', tier: 'Fully Upgraded Houses (Without staff)', cost: 1952788000, happy: 4225, upkeep: 100000, value: 1464591000 },
    { id: 'shack_fully', name: 'Shack', tier: 'Fully Upgraded Houses (With staff)', cost: 0, happy: 100, upkeep: 0, value: 0 },
    { id: 'trailer_fully', name: 'Trailer', tier: 'Fully Upgraded Houses (With staff)', cost: 7500, happy: 165, upkeep: 10, value: 5625 },
    { id: 'apartment_fully', name: 'Apartment', tier: 'Fully Upgraded Houses (With staff)', cost: 37500, happy: 188, upkeep: 25, value: 28125 },
    { id: 'semi_detached_house_fully', name: 'Semi-Detached House', tier: 'Fully Upgraded Houses (With staff)', cost: 141500, happy: 275, upkeep: 70, value: 106125 },
    { id: 'detached_house_fully', name: 'Detached House', tier: 'Fully Upgraded Houses (With staff)', cost: 979000, happy: 500, upkeep: 150, value: 734250 },
    { id: 'beach_house_fully', name: 'Beach House', tier: 'Fully Upgraded Houses (With staff)', cost: 1279000, happy: 650, upkeep: 200, value: 959250 },
    { id: 'chalet_fully', name: 'Chalet', tier: 'Fully Upgraded Houses (With staff)', cost: 1654000, happy: 725, upkeep: 300, value: 1240500 },
    { id: 'villa_fully', name: 'Villa', tier: 'Fully Upgraded Houses (With staff)', cost: 2404000, happy: 800, upkeep: 350, value: 1803000 },
    { id: 'penthouse_fully', name: 'Penthouse', tier: 'Fully Upgraded Houses (With staff)', cost: 3538000, happy: 1150, upkeep: 47950, value: 2653500 },
    { id: 'mansion_fully', name: 'Mansion', tier: 'Fully Upgraded Houses (With staff)', cost: 5038000, happy: 1725, upkeep: 198000, value: 3778500 },
    { id: 'ranch_fully', name: 'Ranch', tier: 'Fully Upgraded Houses (With staff)', cost: 23288000, happy: 1925, upkeep: 198500, value: 17466000 },
    { id: 'palace_fully', name: 'Palace', tier: 'Fully Upgraded Houses (With staff)', cost: 313038000, happy: 2550, upkeep: 200500, value: 234778500 },
    { id: 'castle_fully', name: 'Castle', tier: 'Fully Upgraded Houses (With staff)', cost: 532788000, happy: 3475, upkeep: 232500, value: 399591000 },
    { id: 'private_island_fully', name: 'Private Island (*)', tier: 'Fully Upgraded Houses (With staff)', cost: 940788000, happy: 4500, upkeep: 352500, value: 705591000 },
    { id: 'private_island_fully', name: 'Private Island', tier: 'Fully Upgraded Houses (With staff)', cost: 1835788000, happy: 5000, upkeep: 352500, value: 1376841000 },
    { id: 'private_island_fully', name: 'Private Island (**)', tier: 'Fully Upgraded Houses (With staff)', cost: 1952788000, happy: 5025, upkeep: 352500, value: 1464591000 },
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < PROPERTIES.length; i++) BY_ID[PROPERTIES[i].id] = PROPERTIES[i]; })();

  function propertyById(id) { return BY_ID[id] || null; }

  function ownedProperty(s) { return propertyById(s.player.ownedProperty) || null; }

  function buyProperty(s, id) {
    var p = propertyById(id);
    if (!p) throw new util.Fail("There is no such property.");
    if (s.player.ownedProperty === id) throw new util.Fail("You already live there.");
    if ((s.player.cash || 0) < p.cost) throw new util.Fail("Not enough cash for that house.");
    s.player.cash -= p.cost;
    var old = ownedProperty(s);
    if (old) s.player.cash += old.value;
    s.player.ownedProperty = id;
    s.player.property = id;
    return { ok: true, property: id, cost: p.cost, sold: old ? old.value : 0 };
  }

  function sellProperty(s) {
    var p = ownedProperty(s);
    if (!p) throw new util.Fail("You do not own a property.");
    s.player.cash += p.value;
    s.player.ownedProperty = null;
    s.player.property = "street";
    return { ok: true, sold: p.id, value: p.value };
  }

  /* Ours: upkeep is charged once per day, and a player who cannot pay loses the
     house's comfort until it is paid. */
  function chargeUpkeep(s, now) {
    var p = ownedProperty(s);
    if (!p || !p.upkeep) return 0;
    var day = RC.clock.dayKey(now);
    if (s.player.upkeepDay === day) return 0;
    s.player.upkeepDay = day;
    if ((s.player.cash || 0) >= p.upkeep) {
      s.player.cash -= p.upkeep;
      s.player.upkeepMissed = 0;
      return p.upkeep;
    }
    s.player.upkeepMissed = (s.player.upkeepMissed || 0) + 1;
    return 0;
  }

  RC.clock.onTick(chargeUpkeep);

  /* clock.property() asks the registry for this table, so the ceiling and the
     screen read the same numbers. */
  RC.registry.provide("properties", PROPERTIES.map(function (p) {
    return { id: p.id, happy: p.happy, energy: 0 };
  }));

  RC.actions.register("buyProperty", function (s, body) { return buyProperty(s, body.property); });
  RC.actions.register("sellProperty", function (s) { return sellProperty(s); });

  RC.property = {
    PROPERTIES: PROPERTIES,
    propertyById: propertyById,
    ownedProperty: ownedProperty,
    buyProperty: buyProperty,
    sellProperty: sellProperty,
    chargeUpkeep: chargeUpkeep
  };
})(typeof window !== "undefined" ? window : globalThis);
