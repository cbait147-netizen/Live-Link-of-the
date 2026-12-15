/* M30 - systems/bazaar.js
 *
 * The player's bazaar: your own stall, its rows, the door that opens and shuts
 * it, and the directory of every player stall in the city.
 *
 * Owns:  LISTING_CAP, stallOf, owned, open, listings, openStall, close, reopen,
 *        add, remove, directory, buy, and the six "bazaar*" actions.
 * Needs: RC.util, RC.points, RC.items, RC.shops, RC.events.
 * Exposes: RC.bazaar.
 *
 * Torn numbers, with the page each came from:
 *   - A bazaar costs 250 points.
 *   - A bazaar charges no sales fee (since 22 June 2025).
 *   - One purchase is capped at 10,000 items.
 *     https://wiki.torn.com/wiki/Bazaar
 *   These three figures already live in shops.js and points.js, and this file
 *   reads them there instead of copying them.
 *
 * Ours, not Torn's:
 *   - A stall holds at most 40 rows. Torn prints no row cap; forty is ours.
 *   - A row's price is the seller's own and is never nudged by the city.
 *   - The other stalls in the directory belong to the rivals this save already
 *     carries. A rival is a row, not a live player, so a sale there pays the
 *     city and not a person: it takes an item out of the city and adds cash to
 *     the reader, and no claim is made that a human seller was paid.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var LISTING_CAP = 40;

  function stallOf(s) {
    if (!s.bazaar || typeof s.bazaar !== "object") s.bazaar = { open: true, listings: [], seq: 0 };
    if (!Array.isArray(s.bazaar.listings)) s.bazaar.listings = [];
    if (typeof s.bazaar.open !== "boolean") s.bazaar.open = true;
    if (typeof s.bazaar.seq !== "number") s.bazaar.seq = s.bazaar.listings.length;
    return s.bazaar;
  }

  function owned(s) { return !!(s.player && s.player.bazaar); }

  function open(s) {
    if (!owned(s)) return false;
    return stallOf(s).open;
  }

  /* The city's item table is the shim's, handed to shops.js as `source`. The
     module's own table is the fallback. A row never prints a bare id when the
     city knows the name. */
  function nameOf(id) {
    var own = (RC.items && RC.items.ITEMS) || {};
    var city = (RC.shops && RC.shops.source) || {};
    var it = own[id] || city[id];
    return (it && it.name) || String(id);
  }

  function listings(s) {
    return stallOf(s).listings.map(function (row) {
      return { id: row.id, item: row.item, name: nameOf(row.item), qty: row.qty,
        price: row.price, total: row.price * row.qty, at: row.at };
    });
  }

  /* The key names the stall, not a fixed word, and it is written only after the
     balance is checked. A failed attempt leaves no key, so topping up and
     trying again buys the stall. */
  function stallKey(s) {
    var who = (s.player && (s.player.id || s.player.name)) || "you";
    return "bazaar:stall:" + who;
  }

  function openStall(s) {
    if (owned(s)) throw new util.Fail("You already own a bazaar.");
    var cost = (RC.points && RC.points.POINT_COST && RC.points.POINT_COST.bazaar) || 250;
    if ((s.player.points || 0) < cost) throw new util.Fail("You do not have enough points.");
    RC.points.pointsSpend(s, cost, "bazaar", stallKey(s));
    s.player.bazaar = true;
    stallOf(s).open = true;
    if (RC.events && RC.events.append) RC.events.append(s, "note", "Bazaar opened for " + cost + " points.");
    return { cost: cost, open: true };
  }

  function close(s) {
    if (!owned(s)) throw new util.Fail("You do not own a bazaar.");
    stallOf(s).open = false;
    return { open: false };
  }

  function reopen(s) {
    if (!owned(s)) throw new util.Fail("You do not own a bazaar.");
    stallOf(s).open = true;
    return { open: true };
  }

  /* One row: this many of this item at this price each. The bag loses them at
     once, so the same item can never be listed twice and sold twice. */
  function add(s, item, qty, price) {
    if (!owned(s)) throw new util.Fail("Buy a bazaar before you list anything.");
    var stall = stallOf(s);
    if (!stall.open) throw new util.Fail("Your bazaar is shut. Open it before you list.");
    var id = String(item || "").trim();
    if (!id) throw new util.Fail("Pick an item to list.");
    /* M42: a book cannot be traded, sold or dumped. */
    if (RC.books && RC.books.isBook(id)) throw new util.Fail("A book cannot be traded, sold or dumped.");
    var n = Math.floor(Number(qty) || 0);
    if (!(n >= 1)) throw new util.Fail("List at least one item.");
    if (stall.listings.length >= LISTING_CAP) throw new util.Fail("A stall holds at most " + LISTING_CAP + " rows.");
    var unit = Math.round(Number(price) || 0);
    if (!(unit >= 1)) throw new util.Fail("Set a price of at least $1.");
    var have = RC.items.invCount(s, id);
    if (have < n) throw new util.Fail("The bag holds " + have + " of that, not " + n + ".");
    RC.items.invTake(s, id, n);
    stall.seq += 1;
    var row = { id: "bz" + stall.seq, item: id, qty: n, price: unit, at: RC.env.now() };
    stall.listings.push(row);
    return { id: row.id, item: id, qty: n, price: unit };
  }

  /* Taking a row down hands the goods back to the bag. */
  function remove(s, id) {
    var stall = stallOf(s), i;
    for (i = 0; i < stall.listings.length; i++) {
      if (stall.listings[i].id !== id) continue;
      var row = stall.listings.splice(i, 1)[0];
      RC.items.invAdd(s, row.item, row.qty);
      return { id: id, item: row.item, qty: row.qty };
    }
    throw new util.Fail("There is no such row on your stall.");
  }

  /* Ours: a rival stall, built once and kept on the rival's row. The shelf is
     drawn from the item table, and the price is the shop's own price plus the
     seller's markup. */
  var BOT_GOODS = ["knife", "bat", "sfak", "pistol"];
  function stallOfRival(s, r, index) {
    if (Array.isArray(r.bazaar)) return r.bazaar;
    var level = Math.max(1, r.level || 1);
    var list = [];
    for (var i = 0; i < 3; i++) {
      var item = BOT_GOODS[(index + i) % BOT_GOODS.length];
      var base = RC.shops && RC.shops.priceOf ? RC.shops.priceOf(item) : 100;
      var price = Math.max(1, Math.round(base * (1 + 0.15 * (i + 1)) + level * 5));
      list.push({ id: "sb" + index + "_" + i, item: item, qty: 1 + (i % 3), price: price, bot: true });
    }
    r.bazaar = list;
    return list;
  }

  /* Every stall a reader may buy from: the city's rival stalls and, when it is
     open, the reader's own in a separate row. */
  function directory(s) {
    var out = [], rivals = (s && s.rivals) || [], i, rows;
    for (i = 0; i < rivals.length; i++) {
      var r = rivals[i];
      if (!r || r.status === "jail" || r.status === "hospital") continue;
      rows = stallOfRival(s, r, i);
      out.push({ id: r.id || r.name, name: r.name || "A player", open: true, mine: false,
        rows: rows.map(function (x) {
          return { id: x.id, item: x.item, name: nameOf(x.item), qty: x.qty, price: x.price };
        }) });
    }
    if (owned(s)) {
      out.unshift({ id: "you", name: (s.player && s.player.name) || "Your stall", open: open(s), mine: true,
        rows: listings(s) });
    }
    return out;
  }

  /* A purchase from a stall. No fee: the bazaar's whole point. */
  function buy(s, stallId, rowId, qty) {
    var dir = directory(s), stall = null, i, j, row = null;
    for (i = 0; i < dir.length; i++) if (String(dir[i].id) === String(stallId)) stall = dir[i];
    if (!stall) throw new util.Fail("There is no such bazaar.");
    if (stall.mine) throw new util.Fail("You cannot buy from your own stall.");
    if (!stall.open) throw new util.Fail("That bazaar is shut.");
    for (j = 0; j < stall.rows.length; j++) if (String(stall.rows[j].id) === String(rowId)) row = stall.rows[j];
    if (!row) throw new util.Fail("There is no such row in that bazaar.");
    var n = Math.floor(Number(qty) || 0);
    if (!(n >= 1)) throw new util.Fail("Buy at least one item.");
    var limit = (RC.shops && RC.shops.BAZAAR_LIMIT) || 10000;
    if (n > limit) throw new util.Fail("One purchase is capped at " + limit + " items.");
    if (n > row.qty) throw new util.Fail("That stall holds " + row.qty + ", not " + n + ".");
    var cost = row.price * n;
    if ((s.player.cash || 0) < cost) throw new util.Fail("You do not have " + util.money(cost) + ".");
    s.player.cash -= cost;
    RC.items.invAdd(s, row.item, n);
    row.qty -= n;
    var rivals = s.rivals || [];
    for (i = 0; i < rivals.length; i++) {
      if (String(rivals[i].id || rivals[i].name) !== String(stall.id)) continue;
      var live = rivals[i].bazaar || [];
      for (j = 0; j < live.length; j++) {
        if (live[j].id !== row.id) continue;
        live[j].qty -= n;
        if (live[j].qty <= 0) live.splice(j, 1);
      }
    }
    if (RC.events && RC.events.append) {
      RC.events.append(s, "bazaar", "Bought " + n + " × " + nameOf(row.item) + " from " + stall.name +
        " for " + util.money(cost) + ".");
    }
    return { ok: true, item: row.item, qty: n, cost: cost };
  }

  RC.actions.register("bazaarOpenStall", function (s) { return openStall(s); });
  RC.actions.register("bazaarClose", function (s) { return close(s); });
  RC.actions.register("bazaarReopen", function (s) { return reopen(s); });
  RC.actions.register("bazaarList", function (s, body) { return add(s, body.item, body.qty, body.price); });
  RC.actions.register("bazaarRemove", function (s, body) { return remove(s, body.id); });
  RC.actions.register("bazaarBuy", function (s, body) {
    return buy(s, body.stall, body.row, body.qty);
  });

  RC.bazaar = {
    LISTING_CAP: LISTING_CAP,
    stallKey: stallKey,
    stallOf: stallOf,
    owned: owned,
    open: open,
    listings: listings,
    openStall: openStall,
    close: close,
    reopen: reopen,
    add: add,
    remove: remove,
    directory: directory,
    buy: buy
  };
})(typeof window !== "undefined" ? window : globalThis);
