/* M37 - systems/pointsmarket.js
 *
 * The points market: a buy order and a sell order between players, one price
 * for one point, paid in cash.
 *
 * Owns:  PRICE_MIN, orders, open, post, fill, cancel, seed, and the
 *        "pointsPost", "pointsFill" and "pointsCancel" actions.
 * Needs: RC.util, RC.clock, RC.events.
 * Exposes: RC.pointsMarket.
 *
 * Torn numbers: none. Torn's points market prints its own price history and no
 * fee this build can copy, so every figure here is ours.
 *
 * Ours, not Torn's:
 *   - A point is priced in whole dollars and the price is the seller's own.
 *   - The market charges no fee. Torn publishes no fee for it, and this build
 *     does not invent one.
 *   - A sell order holds its points and a buy order holds its cash, so an
 *     order can always be filled. Cancelling hands the escrow back.
 *   - The other orders belong to the rivals this save already carries. A
 *     rival is a row, not a person: filling one moves cash and points on this
 *     save and no claim is made that a human traded.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var PRICE_MIN = 1;

  function market(s) {
    if (!s.pointsMarket || typeof s.pointsMarket !== "object") s.pointsMarket = { orders: [], seq: 0, seeded: false };
    if (!Array.isArray(s.pointsMarket.orders)) s.pointsMarket.orders = [];
    if (typeof s.pointsMarket.seq !== "number") s.pointsMarket.seq = s.pointsMarket.orders.length;
    return s.pointsMarket;
  }

  function open(s) { return market(s).orders.slice(); }

  function find(s, id) {
    var list = market(s).orders, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* side "sell" holds points, side "buy" holds cash. */
  function post(s, side, price, qty) {
    var m = market(s);
    if (side !== "sell" && side !== "buy") throw new util.Fail("An order is a buy or a sell.");
    var unit = Math.round(Number(price) || 0);
    if (!(unit >= PRICE_MIN)) throw new util.Fail("A price is at least $" + PRICE_MIN + " a point.");
    var n = Math.floor(Number(qty) || 0);
    if (!(n >= 1)) throw new util.Fail("An order is at least one point.");
    if (side === "sell") {
      if ((s.player.points || 0) < n) throw new util.Fail("You do not have " + n + " points.");
      s.player.points -= n;
    } else {
      var cost = unit * n;
      if ((s.player.cash || 0) < cost) throw new util.Fail("You need " + util.money(cost) + " for that order.");
      s.player.cash -= cost;
    }
    m.seq += 1;
    var row = { id: "pm" + m.seq, side: side, price: unit, qty: n, from: (s.player && s.player.name) || "You",
      mine: true, at: RC.env.now() };
    m.orders.push(row);
    return { id: row.id, side: side, price: unit, qty: n };
  }

  /* Filling a sell order buys points with cash; filling a buy order sells
     points for cash. */
  function fill(s, id, qty) {
    var row = find(s, id);
    if (!row) throw new util.Fail("There is no such order.");
    if (row.mine) throw new util.Fail("That is your own order.");
    var n = Math.floor(Number(qty) || 0);
    if (!(n >= 1)) throw new util.Fail("Fill at least one point.");
    if (n > row.qty) throw new util.Fail("That order holds " + row.qty + " points, not " + n + ".");
    var cost = row.price * n;
    if (row.side === "sell") {
      if ((s.player.cash || 0) < cost) throw new util.Fail("You do not have " + util.money(cost) + ".");
      s.player.cash -= cost;
      s.player.points = (s.player.points || 0) + n;
    } else {
      if ((s.player.points || 0) < n) throw new util.Fail("You do not have " + n + " points.");
      s.player.points -= n;
      s.player.cash = (s.player.cash || 0) + cost;
    }
    row.qty -= n;
    if (row.qty <= 0) {
      var list = market(s).orders, at = list.indexOf(row);
      if (at > -1) list.splice(at, 1);
    }
    if (RC.events && RC.events.append) {
      RC.events.append(s, "note", "Points market: " + n + " points at " + util.money(row.price) + " each.");
    }
    return { id: row.id, qty: n, price: row.price, cost: cost };
  }

  function cancel(s, id) {
    var row = find(s, id);
    if (!row) throw new util.Fail("There is no such order.");
    if (!row.mine) throw new util.Fail("That order is not yours.");
    if (row.side === "sell") s.player.points = (s.player.points || 0) + row.qty;
    else s.player.cash = (s.player.cash || 0) + row.price * row.qty;
    var list = market(s).orders, at = list.indexOf(row);
    if (at > -1) list.splice(at, 1);
    return { id: row.id, qty: row.qty };
  }

  /* Ours: a few rival orders, posted once, so the book has two sides. */
  function seed(s) {
    var m = market(s);
    if (m.seeded) return m.orders;
    m.seeded = true;
    var rivals = (s.rivals || []).filter(function (r) { return r && r.name; });
    var prices = [42000, 44500, 47000];
    for (var i = 0; i < rivals.length && i < 3; i++) {
      m.seq += 1;
      m.orders.push({ id: "pm" + m.seq, side: i % 2 ? "buy" : "sell", price: prices[i],
        qty: 5 + i * 5, from: rivals[i].name, mine: false, at: RC.env.now() });
    }
    return m.orders;
  }

  RC.actions.register("pointsPost", function (s, body) { return post(s, body.side, body.price, body.qty); });
  RC.actions.register("pointsFill", function (s, body) { return fill(s, body.id, body.qty); });
  RC.actions.register("pointsCancel", function (s, body) { return cancel(s, body.id); });

  RC.pointsMarket = {
    PRICE_MIN: PRICE_MIN,
    market: market,
    orders: open,
    find: find,
    post: post,
    fill: fill,
    cancel: cancel,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
