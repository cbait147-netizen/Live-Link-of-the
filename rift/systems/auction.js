/* M36 - systems/auction.js
 *
 * The auction house: five listings at a time, no starting price, a bid that
 * must beat the last one, and a clock that hands the goods over.
 *
 * Owns:  SLOTS, DURATION, BOT_BID_MS, listings, active, list, bid, settle,
 *        botBid, and the "auctionList" and "auctionBid" actions.
 * Needs: RC.util, RC.items, RC.clock, RC.events.
 * Exposes: RC.auction.
 *
 * Torn numbers: none. Torn's auction page prints its own rules and no figure
 * this build can copy, so every figure below is ours and is marked here.
 *
 * Ours, not Torn's:
 *   - A listing runs 24 hours, a seller may hold five listings, and a bid has
 *     no starting price: the first bid may be any amount from $1.
 *   - A rival may bid on a listing every so often, so the board is never a
 *     shelf with one buyer. The rival is a row on this save, not a person.
 *   - When a listing closes, the seller is paid and the winner takes the
 *     goods. A rival winner takes the goods off the save; the seller is still
 *     paid, and the screen says the buyer was a rival.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var SLOTS = 5;
  var DURATION = 24 * 60 * 60 * 1000;
  var BOT_BID_MS = 20 * 60 * 1000;

  function house(s) {
    if (!s.auction || typeof s.auction !== "object") s.auction = { listings: [], seq: 0, lastBot: 0 };
    if (!Array.isArray(s.auction.listings)) s.auction.listings = [];
    if (typeof s.auction.seq !== "number") s.auction.seq = s.auction.listings.length;
    if (typeof s.auction.lastBot !== "number") s.auction.lastBot = 0;
    return s.auction;
  }

  function nameOf(id) {
    var own = (RC.items && RC.items.ITEMS) || {};
    var city = (RC.shops && RC.shops.source) || {};
    var it = own[id] || city[id];
    return (it && it.name) || String(id);
  }

  function active(s, at) {
    at = at == null ? RC.env.now() : at;
    return house(s).listings.filter(function (l) { return l.until > at; });
  }

  function find(s, id) {
    var list = house(s).listings, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* Listing takes the goods out of the bag at once and starts the clock. */
  function list(s, item, qty) {
    var h = house(s);
    if (active(s).length >= SLOTS) throw new util.Fail("The auction holds " + SLOTS + " listings.");
    var id = String(item || "").trim();
    if (!id) throw new util.Fail("Pick an item to list.");
    var n = Math.floor(Number(qty) || 0);
    if (!(n >= 1)) throw new util.Fail("List at least one item.");
    if (RC.items.invCount(s, id) < n) throw new util.Fail("The bag does not hold " + n + " of that.");
    RC.items.invTake(s, id, n);
    h.seq += 1;
    var now = RC.env.now();
    var row = { id: "auc" + h.seq, item: id, name: nameOf(id), qty: n, topBid: null,
      topBidder: null, seller: (s.player && s.player.name) || "You", at: now, until: now + DURATION };
    h.listings.push(row);
    return { id: row.id, item: id, qty: n, until: row.until };
  }

  function bid(s, id, amount) {
    var row = find(s, id);
    if (!row) throw new util.Fail("There is no such listing.");
    if (row.until <= RC.env.now()) throw new util.Fail("That listing has closed.");
    var n = Math.round(Number(amount) || 0);
    if (!(n >= 1)) throw new util.Fail("A bid is at least $1.");
    if (row.topBid != null && n <= row.topBid) throw new util.Fail("A bid must beat " + util.money(row.topBid) + ".");
    if ((s.player.cash || 0) < n) throw new util.Fail("You do not have " + util.money(n) + ".");
    /* The last bidder is paid back when the player was the one outbid. */
    if (row.topBidder === (s.player && s.player.name) && row.topBid != null) {
      s.player.cash += row.topBid;
    }
    s.player.cash -= n;
    row.topBid = n;
    row.topBidder = (s.player && s.player.name) || "You";
    row.bids = (row.bids || 0) + 1;
    return { id: row.id, topBid: n, topBidder: row.topBidder };
  }

  /* A rival bids on one listing every so often. The dice come from RC.env. */
  function botBid(s) {
    var now = RC.env.now(), h = house(s);
    if (now - h.lastBot < BOT_BID_MS) return null;
    var live = active(s, now).filter(function (l) { return l.topBidder !== (s.player && s.player.name); });
    if (!live.length) return null;
    h.lastBot = now;
    var row = live[Math.floor(RC.env.rnd() * live.length) % live.length];
    var rivals = (s.rivals || []).filter(function (r) { return r && r.status === "ok"; });
    if (!rivals.length) return null;
    var who = rivals[Math.floor(RC.env.rnd() * rivals.length) % rivals.length];
    var base = row.topBid == null ? 50 : row.topBid;
    row.topBid = Math.round(base * (1.05 + RC.env.rnd() * 0.15));
    row.topBidder = who.name;
    row.bids = (row.bids || 0) + 1;
    return { id: row.id, topBid: row.topBid, topBidder: row.topBidder };
  }

  /* Close every listing whose clock ran out: the seller is paid, the winner
     takes the goods, and the row leaves the board. */
  function settle(s) {
    var now = RC.env.now(), h = house(s), done = [], keep = [], i, row;
    for (i = 0; i < h.listings.length; i++) {
      row = h.listings[i];
      if (row.until > now) { keep.push(row); continue; }
      var mine = row.seller === ((s.player && s.player.name) || "You");
      if (row.topBid != null) {
        if (mine) s.player.cash = (s.player.cash || 0) + row.topBid;
        if (row.topBidder === ((s.player && s.player.name) || "You")) RC.items.invAdd(s, row.item, row.qty);
        if (RC.events && RC.events.append) {
          RC.events.append(s, "note", "Auction closed: " + row.qty + " × " + row.name + " to " +
            row.topBidder + " for " + util.money(row.topBid) + ".");
        }
      } else if (mine) {
        RC.items.invAdd(s, row.item, row.qty);
        if (RC.events && RC.events.append) {
          RC.events.append(s, "note", "Auction closed with no bid: " + row.qty + " × " + row.name + " came back.");
        }
      }
      done.push(row.id);
    }
    h.listings = keep;
    return done;
  }

  RC.clock.onTick(function (s) { settle(s); botBid(s); });

  RC.actions.register("auctionList", function (s, body) { return list(s, body.item, body.qty); });
  RC.actions.register("auctionBid", function (s, body) { return bid(s, body.id, body.amount); });

  /* Issue #97: the auction book exists in every fresh save before a page reads it. */
  RC.save.onInit(function (s) {
    if (s) house(s);
  });

  RC.auction = {
    SLOTS: SLOTS,
    DURATION: DURATION,
    BOT_BID_MS: BOT_BID_MS,
    house: house,
    active: active,
    find: find,
    list: list,
    bid: bid,
    botBid: botBid,
    settle: settle
  };
})(typeof window !== "undefined" ? window : globalThis);
