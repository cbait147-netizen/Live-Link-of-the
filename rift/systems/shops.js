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

  /* Torn: the market's cut, and the bazaar's price and per-purchase limit.
     https://wiki.torn.com/wiki/Item_Market: a sale is taxed 5 percent from
     22 June 2025, an anonymous listing takes another 10 percent, and a 5-star
     Car Dealership or Property Broker brings the anonymous fee to 0. */
  var MARKET_FEE = 0.05;
  var ANON_FEE = 0.10;
  var ANON_FREE_STARS = 5;
  /* Torn: 24 categories, plus one called Popular (the most bought and sold). */
  var MARKET_CATEGORIES = 24;
  var MARKET_POPULAR = "Popular";
  /* Not published: the button names and the shape of the buy screen. */
  var MARKET_NOTES = ["Button names and labels", "The shape of the buy screen",
    "No cap on the number of listings (it was 250).",
    "Filters on Equipment (not Temporary): weapon, bonus or colour, log price bands, accuracy and damage ranges.",
    "Enemies cannot buy from the market or the bazaar; this can be switched off."];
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
      /* Issue #59: a city row carries its own price, and pawn and the market
         both read it from the same catalogue the bag shows. */
      if (typeof it.price === "number" && it.price > 0) return it.price;
      var curve = PRICE[it.type];
      return curve ? Math.max(10, Math.round(curve(it))) : 100;
    }
    var w = RC.gear.weaponById(itemId);
    if (w) return weaponPrice(w);
    var a = RC.gear.armorById(itemId);
    if (a) return armourPrice(a);
    return 100;
  }

  /* The family an item belongs to. This city's table comes first, because the
     shim's ids are the ones a save holds; the Torn catalogs are the fallback. */
  function typeOf(itemId) {
    var own = RC.shops.source && RC.shops.source[itemId];
    if (own) return own.cat || own.type;
    var it = RC.items.itemById(itemId);
    if (it) return it.type;
    var w = RC.gear.weaponById(itemId);
    if (w) return "weapon";
    return "armor";
  }

  /* --------------------------------------------------------------- shelves */
  /* A shelf is a rate, not a wall: it holds a fraction of a unit between
     refills, and the save keeps that fraction as a number. One map per save,
     keyed by the counter's display name, so a counter that shares an item with
     another keeps its own count. */
  function shelf(s, shop, itemId) {
    if (!s.shopStock) s.shopStock = {};
    if (!s.shopStock[shop]) s.shopStock[shop] = {};
    var row = s.shopStock[shop];
    if (typeof row[itemId] !== "number") row[itemId] = stockFor(typeOf(itemId)).cap;
    return row;
  }

  function have(s, shop, itemId) {
    return Math.floor(shelf(s, shop, itemId)[itemId] + 1e-9);
  }

  function nextMs(s, shop, itemId) {
    var cfg = stockFor(typeOf(itemId)), cur = shelf(s, shop, itemId)[itemId];
    var whole = Math.floor(cur + 1e-9);
    if (whole >= cfg.cap) return 0;
    return Math.max(0, Math.round((1 - (cur - whole)) * cfg.ms));
  }

  function take(s, shop, itemId, qty) {
    var row = shelf(s, shop, itemId);
    row[itemId] = Math.max(0, row[itemId] - qty);
    return row[itemId];
  }

  /* Stock builds up continuously while the clock runs, so a shop is a rate
     limit on buying rather than a wall you bounce off. */
  function restock(s, now) {
    now = now || RC.env.now();
    if (!s.shopAt) s.shopAt = now;
    var dt = util.clamp(now - s.shopAt, 0, 12 * util.HOUR);
    s.shopAt = now;
    if (!(dt > 0)) return;
    for (var i = 0; i < SHOPS.length; i++) {
      var shop = SHOPS[i];
      for (var j = 0; j < shop.items.length; j++) {
        var id = shop.items[j], cfg = stockFor(typeOf(id)), row = shelf(s, shop.name, id);
        if (row[id] < cfg.cap) row[id] = Math.min(cfg.cap, row[id] + dt / cfg.ms);
      }
    }
  }

  /* The view the screen paints: whole units and the wait for the next one. */
  function view(s) {
    var out = {}, i, j, shop, row, id, cfg;
    for (i = 0; i < SHOPS.length; i++) {
      shop = SHOPS[i];
      row = out[shop.name] = {};
      for (j = 0; j < shop.items.length; j++) {
        id = shop.items[j];
        cfg = stockFor(typeOf(id));
        row[id] = { have: have(s, shop.name, id), cap: cfg.cap, nextMs: nextMs(s, shop.name, id) };
      }
    }
    s.shopView = out;
    return out;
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
    var stocked = have(s, shop.name, itemId);
    if (stocked < qty) throw new util.Fail("The shelf has " + stocked + " of those.");
    var total = found.price * qty;
    if (s.player.cash < total) throw new util.Fail("Not enough cash.");
    s.player.cash -= total;
    var left = take(s, shop.name, itemId, qty);
    RC.items.invAdd(s, itemId, qty);
    return { ok: true, item: itemId, qty: qty, total: total, left: left };
  }

  /* ------------------------------------------------------------------ pawn
     Torn's pawn shop buys at a floor of the day's price. Ours: half. */
  function sellToPawn(s, itemId, qty) {
    /* M42: a book cannot be traded, sold or dumped. */
    if (RC.books && RC.books.isBook(itemId)) throw new util.Fail("A book cannot be traded, sold or dumped.");
    qty = Math.max(1, Math.floor(qty || 1));
    if (RC.items.invCount(s, itemId) < qty) throw new util.Fail("You do not have that many.");
    var unit = Math.max(1, Math.round(priceOf(itemId) * PAWN_FLOOR));
    var gross = unit * qty;
    RC.items.invTake(s, itemId, qty);
    s.player.cash += gross;
    return { ok: true, item: itemId, qty: qty, unit: unit, gross: gross };
  }

  /* ----------------------------------------------------------------- market */
  function anonFeeFor(s) {
    var c = ["car_dealership", "property_broker"].some(function (t) {
      return typeof RC.companies === "object" && RC.companies && typeof RC.companies.starsOf === "function" && RC.companies.starsOf(s, t) >= ANON_FREE_STARS;
    });
    return c ? 0 : ANON_FEE;
  }

  function listingsOf(s) { return (s.listings || []).filter(function (l) { return l && l.mine !== false; }); }

  function listOnMarket(s, itemId, qty, unitPrice) {
    if (RC.books && RC.books.isBook(itemId)) throw new util.Fail("A book cannot be traded, sold or dumped.");
    qty = Math.max(1, Math.floor(qty || 1));
    unitPrice = Math.max(1, Math.floor(unitPrice || priceOf(itemId)));
    if (RC.items.invCount(s, itemId) < qty) throw new util.Fail("You do not have that many.");
    RC.items.invTake(s, itemId, qty);
    s.listings = s.listings || [];
    var row = {
      listingId: RC.env.newId("l"),
      sellerId: s.player.id,
      itemId: itemId, qty: qty, unitPrice: unitPrice,
      at: RC.env.now(), createdAt: RC.env.now(), sellsAt: 0, mine: true
    };
    s.listings.push(row);
    return { ok: true, listingId: row.listingId, item: itemId, qty: qty, unitPrice: unitPrice };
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
    var now = RC.env.now(), sold = 0, i, l, due;
    for (i = 0; i < s.listings.length; i++) {
      if (!(s.listings[i].sellsAt > 0)) s.listings[i].sellsAt = now + fillDelay(s.listings[i]);
    }
    due = s.listings.filter(function (x) { return now >= x.sellsAt; });
    due.sort(function (a, b) { return a.unitPrice - b.unitPrice || (a.at || 0) - (b.at || 0); });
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
  /* A clock phase is handed (s, dt, now), so restock's own (s, now) is built
     here rather than letting dt land in the now slot. */
  RC.clock.onTick(function (s, dt, now) { restock(s, now); });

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
    shelf: shelf,
    have: have,
    nextMs: nextMs,
    take: take,
    restock: restock,
    view: view,
    buy: buy,
    sellToPawn: sellToPawn,
    listOnMarket: listOnMarket,
    processListings: processListings,
    ANON_FEE: ANON_FEE,
    ANON_FREE_STARS: ANON_FREE_STARS,
    MARKET_CATEGORIES: MARKET_CATEGORIES,
    MARKET_POPULAR: MARKET_POPULAR,
    MARKET_NOTES: MARKET_NOTES,
    anonFeeFor: anonFeeFor,
    listingsOf: listingsOf
  };
})(typeof window !== "undefined" ? window : globalThis);
