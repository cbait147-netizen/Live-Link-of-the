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
  /* Issue #112: the 14 real Torn city shops and their 110 stocked rows,
     sourced from /v2/torn/cityshops in torn-data.js. */
  var TORN_SHOPS = (RC.tornData && RC.tornData.SHOPS) || [];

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
  var SHOP_PRICE = {};
  var SHOPS = TORN_SHOPS.map(function (sh) {
    return {
      id: sh.id, name: sh.name, district: sh.district, level: sh.level || 1,
      items: (sh.items || []).slice(), stock: (sh.stock || []).slice()
    };
  });

  /* The fourteen original city counters stay available to older saves and
     the legacy buy path; only the Torn city shops are in SHOPS and counted. */
  var LEGACY_SHOPS = [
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
  (function () {
    var i, list;
    for (i = 0; i < SHOPS.length; i++) BY_ID[SHOPS[i].id] = SHOPS[i];
    for (i = 0; i < LEGACY_SHOPS.length; i++) BY_ID[LEGACY_SHOPS[i].id] = LEGACY_SHOPS[i];
    for (i = 0; i < SHOPS.length; i++) {
      list = SHOPS[i].stock || [];
      for (var j = 0; j < list.length; j++) {
        var r = list[j];
        SHOP_PRICE[String(r.id)] = { buy: r.buy, sell: r.sell, shop: SHOPS[i].id, name: SHOPS[i].name };
      }
    }
  })();
  function shopListAll() { return SHOPS.concat(LEGACY_SHOPS); }
  function normId(v) { return v == null ? "" : String(v); }
  function itemInShop(shop, itemId) {
    var want = normId(itemId), list = (shop && shop.items) || [];
    for (var i = 0; i < list.length; i++) if (normId(list[i]) === want) return true;
    return false;
  }

  function shopById(id) {
    if (id && typeof id === "object") return id;
    if (BY_ID[id]) return BY_ID[id];
    var sh = shopByName(id);
    return sh || null;
  }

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
    var out = [], i, it, id, name, type;
    if (!shop) return out;
    source = source || {};
    for (i = 0; i < shop.items.length; i++) {
      id = shop.items[i];
      it = source[id] || (RC.items && RC.items.itemById ? RC.items.itemById(id) : null);
      if (!it) continue;
      name = it.name || (shop.stock && shop.stock[i] && shop.stock[i].name) || normId(id);
      type = it.cat || it.type || (shop.stock && shop.stock[i] && shop.stock[i].type) || "misc";
      out.push({ id: id, name: name, type: type, price: priceOf(id), sell: sellPrice(id) });
    }
    return out;
  }

  function shopByName(name) {
    var all = shopListAll(), key = normId(name).toLowerCase();
    for (var i = 0; i < all.length; i++) {
      if (all[i].name === name || all[i].id === name || all[i].name.toLowerCase() === key || all[i].id.toLowerCase() === key) return all[i];
    }
    return null;
  }

  function shopOf(itemId) {
    var all = shopListAll(), want = normId(itemId);
    for (var i = 0; i < all.length; i++) if (itemInShop(all[i], want)) return all[i];
    var it = RC.items && RC.items.itemById ? RC.items.itemById(itemId) : null;
    if (it) {
      for (i = 0; i < all.length; i++) if (itemInShop(all[i], it.slug)) return all[i];
    }
    return null;
  }

  function stockFor(family) { return SHOP_STOCK[family] || SHOP_STOCK.drug; }

  function sellPrice(itemId) {
    var k = normId(itemId);
    if (SHOP_PRICE[k]) return SHOP_PRICE[k].sell;
    var it = RC.items && RC.items.itemById ? RC.items.itemById(itemId) : null;
    if (it && typeof it.sellPrice === "number" && it.sellPrice > 0) return Math.max(1, it.sellPrice);
    if (it && typeof it.sell === "number" && it.sell > 0) return Math.max(1, it.sell);
    return Math.max(1, Math.round(priceOf(itemId) * PAWN_FLOOR));
  }

  function priceOf(itemId) {
    var k = normId(itemId);
    /* Issue #112: the city shop row is the authority for its 110 items. */
    if (SHOP_PRICE[k]) return SHOP_PRICE[k].buy;
    var it = RC.items && RC.items.itemById ? RC.items.itemById(itemId) : null;
    if (it) {
      if (typeof it.buyPrice === "number" && it.buyPrice > 0) return it.buyPrice;
      if (typeof it.price === "number" && it.price > 0) return it.price;
      var curve = PRICE[it.type];
      if (curve) return Math.max(10, Math.round(curve(it)));
      if (it.id != null || it.slug) return 100;
    }
    var w = RC.gear && RC.gear.weaponById ? RC.gear.weaponById(itemId) : null;
    if (w) return weaponPrice(w);
    var a = RC.gear && RC.gear.armorById ? RC.gear.armorById(itemId) : null;
    if (a) return armourPrice(a);
    return 100;
  }

  /* The family an item belongs to. This city's table comes first, because the
     shim's ids are the ones a save holds; the Torn catalogs are the fallback. */
  function typeOf(itemId) {
    var own = RC.shops.source && RC.shops.source[itemId];
    if (own) return own.cat || own.type;
    var it = RC.items && RC.items.itemById ? RC.items.itemById(itemId) : null;
    if (it) return it.type;
    var w = RC.gear && RC.gear.weaponById ? RC.gear.weaponById(itemId) : null;
    if (w) return "weapon";
    return "armor";
  }
  function stockFamily(family) {
    if (SHOP_STOCK[family]) return family;
    if (family === "armor") return "armor";
    if (family === "weapon") return "weapon";
    if (family === "medical") return "medical";
    if (family === "drug" || family === "alcohol" || family === "energy" || family === "candy" || family === "booster") return "drug";
    return "collectible";
  }

  /* --------------------------------------------------------------- shelves */
  /* A shelf is a rate, not a wall: it holds a fraction of a unit between
     refills, and the save keeps that fraction as a number. One map per save,
     keyed by the counter's display name, so a counter that shares an item with
     another keeps its own count. */
  function shopKey(shop) {
    var sh = shop && typeof shop === "object" ? shop : shopByName(shop);
    return sh ? sh.name : normId(shop);
  }
  function shelf(s, shop, itemId) {
    if (!s.shopStock) s.shopStock = {};
    var key = shopKey(shop);
    if (!s.shopStock[key]) s.shopStock[key] = {};
    var row = s.shopStock[key];
    var k = normId(itemId);
    if (typeof row[k] !== "number") row[k] = stockFor(stockFamily(typeOf(itemId))).cap;
    return row;
  }

  function have(s, shop, itemId) {
    return Math.floor(shelf(s, shop, itemId)[normId(itemId)] + 1e-9);
  }

  function nextMs(s, shop, itemId) {
    var cfg = stockFor(stockFamily(typeOf(itemId))), cur = shelf(s, shop, itemId)[normId(itemId)];
    var whole = Math.floor(cur + 1e-9);
    if (whole >= cfg.cap) return 0;
    return Math.max(0, Math.round((1 - (cur - whole)) * cfg.ms));
  }

  function take(s, shop, itemId, qty) {
    var row = shelf(s, shop, itemId), k = normId(itemId);
    row[k] = Math.max(0, row[k] - qty);
    return row[k];
  }

  /* Stock builds up continuously while the clock runs, so a shop is a rate
     limit on buying rather than a wall you bounce off. */
  function restock(s, now) {
    now = now || RC.env.now();
    if (!s.shopAt) s.shopAt = now;
    var dt = util.clamp(now - s.shopAt, 0, 12 * util.HOUR);
    s.shopAt = now;
    if (!(dt > 0)) return;
    var all = shopListAll();
    for (var i = 0; i < all.length; i++) {
      var shop = all[i];
      for (var j = 0; j < shop.items.length; j++) {
        var id = normId(shop.items[j]), cfg = stockFor(stockFamily(typeOf(id))), row = shelf(s, shop.name, id);
        if (row[id] < cfg.cap) row[id] = Math.min(cfg.cap, row[id] + dt / cfg.ms);
      }
    }
  }

  /* The view the screen paints: whole units and the wait for the next one. */
  function view(s) {
    var out = {}, all = shopListAll(), i, j, shop, row, id, cfg;
    for (i = 0; i < all.length; i++) {
      shop = all[i];
      row = out[shop.name] = {};
      for (j = 0; j < shop.items.length; j++) {
        id = normId(shop.items[j]);
        cfg = stockFor(stockFamily(typeOf(id)));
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
    if ((s.player.level || 1) < (shop.level || 1)) throw new util.Fail("You are not known here yet.");
    var cat = catalogFor(shop, RC.shops.source), found = null, i;
    for (i = 0; i < cat.length; i++) if (normId(cat[i].id) === normId(itemId)) { found = cat[i]; break; }
    if (!found) throw new util.Fail("That shop does not carry that.");
    var stocked = have(s, shop.name, found.id);
    if (stocked < qty) throw new util.Fail("The shelf has " + stocked + " of those.");
    var total = found.price * qty;
    if (s.player.cash < total) throw new util.Fail("Not enough cash.");
    s.player.cash -= total;
    var left = take(s, shop.name, found.id, qty);
    RC.items.invAdd(s, normId(found.id), qty);
    if (RC.awards) { RC.awards.bump(s, "items.bought", qty); RC.awards.bump(s, "money.spent", total); }
    if (RC.events && RC.events.append) RC.events.append(s, "money", "Bought " + qty + "x " + found.name + " at " + shop.name + " for $" + total.toLocaleString("en-US") + ".");
    return { ok: true, item: found.id, name: found.name, qty: qty, total: total, unit: found.price, left: left };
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
    if (RC.awards) { RC.awards.bump(s, "items.sold", qty); RC.awards.bump(s, "money.earned", gross); }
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

  /* Issue #97: every shelf and the painted view are part of a fresh save, so
     no page has to open them first. */
  RC.save.onInit(function (s) {
    if (!s) return;
    var now = RC.env.now(), all = shopListAll(), i, j, shop;
    for (i = 0; i < all.length; i++) {
      shop = all[i];
      for (j = 0; j < shop.items.length; j++) shelf(s, shop.name, shop.items[j]);
    }
    s.shopAt = now;
    view(s);
  });

  RC.actions.register("buy", function (s, body) {
    var itemId = body.item != null ? body.item : body.id;
    var legacyId = itemId != null && RC.items && RC.items.CITY && RC.items.CITY[String(itemId)] &&
      !/^\d+$/.test(String(itemId));
    if (body.source === "abroad") {
      /* Issue #96: buying abroad goes through travel.js's buyAbroad, the one
         owner of foreign shelves, prices and the flight bag. Legacy city
         destinations in old saves fall back to the shim's foreign shelves. */
      var dest = s.player && s.player.travel && s.player.travel.dest;
      if (!dest) throw new util.Fail("You are not abroad.");
      var knownDest = RC.travel && RC.travel.destById && RC.travel.destById(dest);
      if (!knownDest && RC.legacyBuy) return RC.legacyBuy(s, { id: itemId, qty: body.qty || 1, source: "abroad" });
      var slug = String(itemId == null ? "" : itemId);
      var it = RC.items && RC.items.itemById ? RC.items.itemById(itemId) : null;
      var names = [slug];
      if (it && it.slug && names.indexOf(it.slug) < 0) names.push(it.slug);
      if (it && it.name) names.push(String(it.name).toLowerCase().replace(/['\u2019.]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""));
      var shops = ["general", "arms", "black"], lastErr = null;
      for (var i = 0; i < shops.length; i++) {
        for (var n = 0; n < names.length; n++) {
          try { return RC.travel.buyAbroad(s, dest, shops[i], names[n], body.qty || 1); }
          catch (e) { lastErr = e; if (!/does not sell/i.test(e.message || "")) throw e; }
        }
      }
      throw lastErr || new util.Fail("That shop does not sell that.");
    }
    /* Legacy city ids (beer, sfak, morphine, ...) keep their old supply and
       demand pricing path; numeric Torn ids and slugs use the Torn counters. */
    if (legacyId && RC.legacyBuy) {
      return RC.legacyBuy(s, { id: itemId, qty: body.qty || 1, source: body.source || "shop", shop: body.shop || body.shopId });
    }
    var shopRef = body.shop || (body.shopId != null ? body.shopId : null);
    if (!shopRef && itemId != null) {
      var owner = shopOf(itemId);
      if (!owner) throw new util.Fail("No shop carries that item.");
      shopRef = owner;
    }
    var shop = shopById(shopRef);
    if (!shop) throw new util.Fail("There is no shop by that name.");
    return buy(s, shop.id, itemId, body.qty || 1);
  });
  RC.actions.register("pawn", function (s, body) {
    return sellToPawn(s, body.item, body.qty);
  });
  RC.actions.register("list", function (s, body) {
    return listOnMarket(s, body.item, body.qty, body.price);
  });

  RC.shops = {
    SHOPS: SHOPS,
    LEGACY_SHOPS: LEGACY_SHOPS,
    SHOP_PRICE: SHOP_PRICE,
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
    anonFeeFor: anonFeeFor,
    listingsOf: listingsOf
  };
})(typeof window !== "undefined" ? window : globalThis);
