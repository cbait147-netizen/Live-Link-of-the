/* M35 - systems/bounty.js
 *
 * The bounty board: the open list, the fee to post one, and the claim that
 * pays when the target is in a hospital bed.
 *
 * Owns:  FEE, SLOTS, TTL, board, open, post, claim, autoClaim, and the
 *        "bountyPost" and "bountyClaim" actions.
 * Needs: RC.util, RC.events, RC.clock.
 * Exposes: RC.bounty.
 *
 * Torn numbers, with the page each came from:
 *   - A bounty carries a 50% fee on top of the amount.
 *   - The board holds ten bounties at a time.
 *   - A bounty stands for seven days.
 *     https://wiki.torn.com/wiki/Bounty
 *
 * Ours, not Torn's:
 *   - The board is one list on the save. A target is a rival row, so a claim
 *     is local and no claim is made that a human paid it.
 *   - A claim is allowed only while the target's own row says hospital, which
 *     is the state the city's fight already writes. The tick also claims any
 *     of your bounties whose target is in a bed, so a fight that lands the
 *     target there pays without a second tap.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var FEE = 0.5;
  var SLOTS = 10;
  var TTL = 7 * 24 * 60 * 60 * 1000;

  function board(s) {
    if (!Array.isArray(s.bountyBoard)) s.bountyBoard = [];
    return s.bountyBoard;
  }

  function open(s, at) {
    at = at == null ? RC.env.now() : at;
    return board(s).filter(function (b) { return !b.claimed && b.until > at; });
  }

  function find(s, id) {
    var list = board(s), i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function targetRow(s, name) {
    var key = String(name || "").trim().toLowerCase(), rows = s.rivals || [], i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i] && String(rows[i].name || "").toLowerCase() === key) return rows[i];
    }
    return null;
  }

  /* Posting takes the amount and the fee at once, and refuses an eleventh
     bounty or a target the city does not know. */
  function post(s, target, amount) {
    var who = String(target || "").trim();
    if (!who) throw new util.Fail("Name a target.");
    if (!targetRow(s, who)) throw new util.Fail("There is no player called " + who + ".");
    var n = Math.round(Number(amount) || 0);
    if (!(n >= 1)) throw new util.Fail("A bounty is at least $1.");
    var list = open(s);
    if (list.length >= SLOTS) throw new util.Fail("The board holds " + SLOTS + " bounties.");
    var fee = Math.round(n * FEE);
    var cost = n + fee;
    if ((s.player.cash || 0) < cost) throw new util.Fail("You need " + util.money(cost) + " for the bounty and its fee.");
    s.player.cash -= cost;
    var now = RC.env.now();
    var row = { id: RC.env.newId("bounty"), target: who, amount: n, fee: fee,
      from: (s.player && s.player.name) || "You", at: now, until: now + TTL, claimed: false };
    board(s).push(row);
    if (RC.events && RC.events.append) {
      RC.events.append(s, "bounty", "You posted a " + util.money(n) + " bounty on " + who + " (fee " + util.money(fee) + ").",
        { data: { target: who, amount: n } });
    }
    return { id: row.id, amount: n, fee: fee, until: row.until };
  }

  /* A claim pays only while the target is in a bed. */
  function claim(s, id) {
    var row = find(s, id);
    if (!row) throw new util.Fail("There is no such bounty.");
    if (row.claimed) throw new util.Fail("That bounty is already claimed.");
    if (row.until <= RC.env.now()) throw new util.Fail("That bounty has run out.");
    var target = targetRow(s, row.target);
    if (!target) throw new util.Fail("That target is not on the street.");
    if (target.status !== "hospital") throw new util.Fail(row.target + " is not in hospital.");
    row.claimed = true;
    row.claimedAt = RC.env.now();
    s.player.cash = (s.player.cash || 0) + row.amount;
    if (RC.events && RC.events.append) {
      RC.events.append(s, "bounty", "You claimed the " + util.money(row.amount) + " bounty on " + row.target + ".",
        { data: { target: row.target, amount: row.amount } });
    }
    return { id: row.id, amount: row.amount, target: row.target };
  }

  /* Ours: the board the city opens with, posted by the rivals this save
     carries, so the page is never empty. A real player is a rival row too, so
     the same list takes player bounties as soon as there are players. It runs
     once, and a board that already holds a bounty is left alone. */
  function seed(s) {
    if (s.bountySeeded) return board(s);
    s.bountySeeded = true;
    var rivals = (s.rivals || []).filter(function (r) { return r && r.name && r.status !== "hospital"; });
    if (!rivals.length) return board(s);
    var now = RC.env.now();
    for (var i = 0; i < rivals.length && i < 2; i++) {
      var from = "The city";
      for (var j = 0; j < rivals.length; j++) {
        if (rivals[j].name !== rivals[i].name) { from = rivals[j].name; break; }
      }
      board(s).push({ id: "bounty-seed-" + (i + 1), target: rivals[i].name,
        amount: 1500 + i * 1000, fee: 0, from: from, at: now,
        until: now + TTL, claimed: false, bot: true });
    }
    return board(s);
  }

  /* Any of your bounties whose target is in a bed is claimed on the tick. */
  function autoClaim(s) {
    var list = open(s), paid = 0, i;
    for (i = 0; i < list.length; i++) {
      var target = targetRow(s, list[i].target);
      if (!target || target.status !== "hospital") continue;
      try { claim(s, list[i].id); paid += list[i].amount; } catch (e) { /* not claimable */ }
    }
    return paid;
  }

  RC.clock.onTick(function (s) { autoClaim(s); });

  RC.actions.register("bountyPost", function (s, body) { return post(s, body.target, body.amount); });
  RC.actions.register("bountyClaim", function (s, body) { return claim(s, body.id); });

  /* Issue #97: the board exists in every fresh save before a page reads it. */
  RC.save.onInit(function (s) {
    if (s) board(s);
  });

  RC.bounty = {
    FEE: FEE,
    SLOTS: SLOTS,
    TTL: TTL,
    board: board,
    open: open,
    seed: seed,
    find: find,
    post: post,
    claim: claim,
    autoClaim: autoClaim
  };
})(typeof window !== "undefined" ? window : globalThis);
