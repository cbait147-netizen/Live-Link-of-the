/* M9 - systems/shops.js
 *
 * The fourteen counters, what each one sells, the shelf that refills, the
 * market fee, the pawn price, and the bazaar.
 *
 * Owns:  SHOPS, SHOP_STOCK, MARKET_FEE, PAWN_FLOOR, BAZAAR_COST, BAZAAR_LIMIT,
 *        catalogFor, priceOf, sellPrice, shelfFor, restock, buy, sellToPawn,
 *        listOnMarket, processListings, and the buy/sell/pawn/list actions.
 * Needs: RC.util, RC.items, RC.gear, RC.actions, RC.clock.
 * Exposes: RC.shops.
 *
 * Torn numbers, with the page each came from:
 *   - The item market charges a 5 percent sales fee.
 *     https://wiki.torn.com/wiki/Item_Market
 *   - The bazaar costs 250 points, charges no sales fee (since 22 June 2025),
 *     and caps a single purchase at 10,000 items.
 *     https://wiki.torn.com/wiki/Bazaar
 *
 * Ours, not Torn's: the fourteen shop names and the district each one stands in
 * (this city's places), which shop carries which family, the shelf caps and
 * refill times, the pawn floor of half the day's price, and the weapon price
 * curve. Torn publishes none of those numbers for a shop shelf.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: the market's cut, and the bazaar's price and per-purchase limit. */
  var MARKET_FEE = 0.05;
  var BAZAAR_COST = 250;
  var BAZAAR_LIMIT = 10000;

  /* Ours: the pawn pays half, and a weapon is priced off the middle of its
     damage range. */
  var PAWN_FLOOR = 0.5;
  var WEAPON_PRICE_BASE = 120;

  /* Ours: a shelf holds a rate, not a wall. Every family has a cap and a refill
     time per unit, and stock builds up while the clock runs. This city's item
     table names the families weapon, armor, medical, drug, booster and
     collectible, so those are the six rows. */
  var SHOP_STOCK = {
    weapon:      { cap: 3,  ms: 45 * util.MIN },
    armor:       { cap: 3,  ms: 30 * util.MIN },
    medical:     { cap: 15, ms: 5 * util.MIN },
    drug:        { cap: 10, ms: 10 * util.MIN },
    booster:     { cap: 8,  ms: 8 * util.MIN },
    collectible: { cap: 4,  ms: 20 * util.MIN }
  };

  /* Ours: the fourteen counters of this city, the district each one stands in,
     and the items each one carries by this city's own ids. Torn publishes no
     shop shelf, so the list is ours; the item figures stay in the catalogs. */
  var SHOPS = [
    { id: "ironoak",     name: "Iron & Oak",         district: "Downtown",    level: 1,
      items: ["knife", "bat", "jacket", "vest"] },
    { id: "blackline",   name: "Blackline Arms",     district: "Downtown",    level: 5,
      items: ["pistol", "smg", "rifle", "chainsaw", "riot", "exo"] },
    { id: "nightpharm",  name: "Night Pharmacy",     district: "Riverside",   level: 1,
      items: ["speed", "fhc", "edrink", "smoke"] },
    { id: "medical",     name: "Medical",            district: "Riverside",   level: 1,
      items: ["sfak", "fak", "morphine", "blood"] },
    { id: "drugs",       name: "Drugs",              district: "The Docks",   level: 3,
      items: ["beer", "weed", "lsd", "speed"] },
    { id: "riversidehw", name: "Riverside Hardware", district: "Riverside",   level: 1,
      items: ["knife", "bat"] },
    { id: "docksupply",  name: "Dock Supply",        district: "The Docks",   level: 2,
      items: ["jacket", "vest"] },
    { id: "southammo",   name: "Southside Ammo",     district: "Southside",   level: 4,
      items: ["pistol"] },
    { id: "hilltop",     name: "Hilltop Outfitters", district: "Hilltop",     level: 3,
      items: ["jacket", "vest", "exo"] },
    { id: "corner",      name: "Corner Store",       district: "Southside",   level: 1,
      items: ["beer", "edrink"] },
    { id: "clinicrow",   name: "Clinic Row",         district: "Hilltop",     level: 1,
      items: ["sfak", "fak"] },
    { id: "harbour",     name: "Harbour Chemist",    district: "The Docks",   level: 2,
      items: ["morphine", "blood"] },
    { id: "backstreet",  name: "Backstreet Dealer",  district: "Backstreets", level: 3,
      items: ["weed", "lsd"] },
    { id: "airport",     name: "Airport Kiosk",      district: "Airport",     level: 1,
      items: ["smoke", "fhc"] }
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < SHOPS.length; i++) BY_ID[SHOPS[i].id] = SHOPS[i]; })();

  function shopById(id) { return BY_ID[id] || null; }

  /* Ours: what a counter charges, worked out from what the item does to you.
     Torn's own figures on the wiki are player-market prices in a mature
     economy (a can of energy drink trades at six figures there); a fresh city
     cannot open with those, so the shop price is this city's own curve and the
     wiki figure stays in the catalog as the market value it is. */
  var PRICE = {
    energy: function (it) { return 250 * (it.energy || 1); },
    alcohol: function (it) { return 300 * (it.nerve || 1); },
    candy: function (it) { return 40 * (it.happy || 1); },
    medical: function (it) { return 40 * (it.minutes || 1); },
    drug: function (it) { return 2000 + 200 * (it.addiction || 0); }
  };

  /* Ours: a weapon's price, from the middle of its damage range. */
  function weaponPrice(w) {
    var mid = ((w.damage[0] + w.damage[1]) / 2) || 1;
    return Math.max(50, Math.round(WEAPON_PRICE_BASE * Math.pow(mid, 1.5)));
  }

  function armourPrice(a) {
    var mid = ((a.rating[0] + a.rating[1]) / 2) || 1;
    return Math.max(50, Math.round(60 * Math.pow(mid, 1.6)));
  }

  /* What a counter carries, read out of its own item list. `source` is the item
     table to take names, families and prices from: the shim hands over this
     city's table, so the shelf the player reads and the price the buy action
     charges can never come from two different places. */
  function catalogFor(shop, source) {
    var out = [], i, it;
    if (!shop) return out;
    source = source || {};
    for (i = 0; i < shop.items.length; i++) {
      it = source[shop.items[i]];
      if (!it) continue;
      out.push({ id: shop.items[i], name: it.name, type: it.cat || it.type, price: it.price });
    }
    return out;
  }

  function shopByName(name) {
    for (var i = 0; i < SHOPS.length; i++) if (SHOPS[i].name === name) return SHOPS[i];
    return null;
  }

  function shopOf(itemId) {
    for (var i = 0; i < SHOPS.length; i++) if (SHOPS[i].items.indexOf(itemId) >= 0) return SHOPS[i];
    return null;
  }

  function stockFor(family) { return SHOP_STOCK[family] || SHOP_STOCK.drug; }

  function sellPrice(itemId) {
    return Math.max(1, Math.round(priceOf(itemId) * PAWN_FLOOR));
  }

  function priceOf(itemId) {
    var it = RC.items.itemById(itemId);
    if (it) {
      var curve = PRICE[it.type];
      return curve ? Math.max(10, Math.round(curve(it))) : 100;
    }
    var w = RC.gear.weaponById(itemId);
    if (w) return weaponPrice(w);
    var a = RC.gear.armorById(itemId);
    if (a) return armourPrice(a);
    return 100;
  }

  function typeOf(itemId) {
    var it = RC.items.itemById(itemId);
    if (it) return it.type;
    var w = RC.gear.weaponById(itemId);
    if (w) return "weapon";
    return "armor";
  }

  /* --------------------------------------------------------------- shelves */
  function shelfFor(s, shopId, itemId, now) {
    s.shelves = s.shelves || {};
    var shop = s.shelves[shopId] || (s.shelves[shopId] = {});
    var t = typeOf(itemId);
    var rule = SHOP_STOCK[t] || SHOP_STOCK.weapon;
    var row = shop[itemId];
    if (!row) {
      row = shop[itemId] = { n: rule.cap, at: now || Date.now() };
      return row;
    }
    /* Stock builds up continuously, one unit per refill time, up to the cap. */
    var stamp = now || Date.now();
    if (row.n < rule.cap) {
      var made = Math.floor((stamp - (row.at || stamp)) / rule.ms);
      if (made > 0) {
        row.n = Math.min(rule.cap, row.n + made);
        row.at = stamp;
      }
    } else {
      row.at = stamp;
    }
    return row;
  }

  function restock(s, now) {
    var stamp = now || Date.now(), shop, key, id;
    for (key in SHOPS) {
      if (!Object.prototype.hasOwnProperty.call(SHOPS, key)) continue;
      shop = SHOPS[key];
      var cat = catalogFor(shop, RC.shops.source), i;
      for (i = 0; i < cat.length; i++) {
        id = cat[i].id;
        if (s.shelves && s.shelves[shop.id] && s.shelves[shop.id][id]) {
          shelfFor(s, shop.id, id, stamp);
        }
      }
    }
  }

  /* ------------------------------------------------------------------- buy */
  function buy(s, shopId, itemId, qty) {
    qty = Math.max(1, Math.floor(qty || 1));
    var shop = shopById(shopId);
    if (!shop) throw new util.Fail("There is no shop by that name.");
    if ((s.player.level || 1) < shop.level) throw new util.Fail("You are not known here yet.");
    var cat = catalogFor(shop, RC.shops.source), found = null, i;
    for (i = 0; i < cat.length; i++) if (cat[i].id === itemId) found = cat[i];
    if (!found) throw new util.Fail("That shop does not carry that.");
    var row = shelfFor(s, shopId, itemId);
    if (row.n < qty) throw new util.Fail("The shelf has " + row.n + " of those.");
    var total = found.price * qty;
    if (s.player.cash < total) throw new util.Fail("Not enough cash.");
    s.player.cash -= total;
    row.n -= qty;
    RC.items.invAdd(s, itemId, qty);
    return { ok: true, item: itemId, qty: qty, total: total, left: row.n };
  }

  /* ------------------------------------------------------------------ pawn
     Torn's pawn shop buys at a floor of the day's price. Ours: half. */
  function sellToPawn(s, itemId, qty) {
    qty = Math.max(1, Math.floor(qty || 1));
    if (RC.items.invCount(s, itemId) < qty) throw new util.Fail("You do not have that many.");
    var unit = Math.max(1, Math.round(priceOf(itemId) * PAWN_FLOOR));
    var gross = unit * qty;
    RC.items.invTake(s, itemId, qty);
    s.player.cash += gross;
    return { ok: true, item: itemId, qty: qty, unit: unit, gross: gross };
  }

  /* ----------------------------------------------------------------- market */
  function listOnMarket(s, itemId, qty, unitPrice) {
    qty = Math.max(1, Math.floor(qty || 1));
    unitPrice = Math.max(1, Math.floor(unitPrice || priceOf(itemId)));
    if (RC.items.invCount(s, itemId) < qty) throw new util.Fail("You do not have that many.");
    RC.items.invTake(s, itemId, qty);
    s.listings = s.listings || [];
    s.listings.push({
      itemId: itemId, qty: qty, unitPrice: unitPrice,
      createdAt: Date.now(), sellsAt: 0
    });
    return { ok: true, item: itemId, qty: qty, unitPrice: unitPrice };
  }

  /* Ours: a listing fills sooner when it is priced under the day's price, and
     the market takes its 5 percent when it does. */
  function fillDelay(listing) {
    var base = priceOf(listing.itemId);
    var ratio = base > 0 ? listing.unitPrice / base : 1;
    var ms = util.clamp(Math.round(20 * util.MIN * ratio), 2 * util.MIN, 6 * util.HOUR);
    return ms;
  }

  function processListings(s) {
    s.listings = s.listings || [];
    var now = Date.now(), sold = 0, i, l, due;
    for (i = 0; i < s.listings.length; i++) {
      if (!(s.listings[i].sellsAt > 0)) s.listings[i].sellsAt = now + fillDelay(s.listings[i]);
    }
    due = s.listings.filter(function (x) { return now >= x.sellsAt; });
    due.sort(function (a, b) { return a.unitPrice - b.unitPrice; });
    for (i = 0; i < due.length && sold < 25; i++) {
      l = due[i];
      var idx = s.listings.indexOf(l);
      if (idx < 0) continue;
      var gross = l.unitPrice * l.qty;
      var fee = Math.round(gross * MARKET_FEE);
      s.player.cash += gross - fee;
      s.listings.splice(idx, 1);
      sold++;
    }
    return sold;
  }

  RC.clock.onTick(processListings);
  RC.clock.onTick(restock);

  RC.actions.register("buy", function (s, body) {
    return buy(s, body.shop, body.item, body.qty);
  });
  RC.actions.register("pawn", function (s, body) {
    return sellToPawn(s, body.item, body.qty);
  });
  RC.actions.register("list", function (s, body) {
    return listOnMarket(s, body.item, body.qty, body.price);
  });

  RC.shops = {
    SHOPS: SHOPS,
    SHOP_STOCK: SHOP_STOCK,
    /* Set by the shim to this city's item table ({ id: {name, cat, price} }). */
    source: null,
    MARKET_FEE: MARKET_FEE,
    PAWN_FLOOR: PAWN_FLOOR,
    BAZAAR_COST: BAZAAR_COST,
    BAZAAR_LIMIT: BAZAAR_LIMIT,
    shopById: shopById,
    shopByName: shopByName,
    shopOf: shopOf,
    stockFor: stockFor,
    sellPrice: sellPrice,
    catalogFor: catalogFor,
    priceOf: priceOf,
    typeOf: typeOf,
    shelfFor: shelfFor,
    restock: restock,
    buy: buy,
    sellToPawn: sellToPawn,
    listOnMarket: listOnMarket,
    processListings: processListings
  };
})(typeof window !== "undefined" ? window : globalThis);
