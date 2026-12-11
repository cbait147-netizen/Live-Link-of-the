/* M28 - systems/rentals.js
 *
 * Not one of the plan's 25 steps (M1-M25): this module was added after that
 * table, so it takes the next free number and no plan step changes.
 *
 * The lease: a landlord and a tenant who are both players, a price paid once
 * at the start, a term of at most 100 days, and an end at 03:30.
 *
 * Owns:  MAX_DAYS, END_HOUR, END_MIN, BOT_LANDLORD, BOT_TENANT, offer, accept,
 *        rentFromBot, rentToBot, cancel, amend, end, chargeUpkeep, happyOf,
 *        canUseVault, vaultLocked, contractOf, and the "rent*" actions.
 * Needs: RC.util, RC.save, RC.clock, RC.property, RC.actions.
 * Exposes: RC.rentals.
 *
 * Torn numbers, from the wiki:
 *   - the landlord sets the price and the term; the rent is paid in full when
 *     the tenant accepts, and neither side can change or end the lease after
 *     that;
 *   - a lease runs for at most 100 days;
 *   - the tenant does not get the vault.
 * Source: https://wiki.torn.com/wiki/Property
 *
 * Not Torn: the exact hour a lease ends. Our clock ends every lease at 03:30,
 * so a landlord and a tenant read the same deadline, and the end never lands
 * in the middle of a play day. There is no deposit, no commission, no daily
 * rent and no eviction from the city's side.
 *
 * One city, one player: the other side of a lease is a bot with an id of its
 * own, the same shape as a player's. The engine reads both sides only as ids,
 * so nothing here assumes a bot: two player ids make a valid lease too.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MAX_DAYS = 100;
  var END_HOUR = 3;
  var END_MIN = 30;
  var BOT_LANDLORD = "bot_landlord";
  var BOT_TENANT = "bot_tenant";

  function newId() { return RC.save.newId(); }

  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }

  function note(s, text) {
    if (!s.events) s.events = [];
    s.events.unshift({
      id: RC.env.newId("rn"),
      kind: "info", text: text, at: RC.env.now()
    });
    if (s.events.length > 120) s.events.length = 120;
  }

  /* One key on the save, and it holds only what this module owns. No deed name
     is read or written here. A landlord may let several houses at once, and a
     tenant holds one lease, so contracts is a list. */
  function bag(s) {
    if (!s.rental || typeof s.rental !== "object") {
      s.rental = { offers: [], contracts: [], arrears: {}, debts: [], chargedDay: 0 };
    }
    if (!Array.isArray(s.rental.offers)) s.rental.offers = [];
    if (!Array.isArray(s.rental.debts)) s.rental.debts = [];
    if (!Array.isArray(s.rental.contracts)) {
      // A save from the single-lease shape keeps its one contract.
      var old = s.rental.contract;
      s.rental.contracts = old ? [old] : [];
    }
    if (typeof s.rental.arrears === "number") {
      var n = s.rental.arrears, first = s.rental.contracts[0];
      s.rental.arrears = {};
      if (first && n) s.rental.arrears[first.id] = n;
    }
    if (!s.rental.arrears || typeof s.rental.arrears !== "object") s.rental.arrears = {};
    delete s.rental.contract;
    return s.rental;
  }

  function contractsOf(s) { return bag(s).contracts; }

  /* The lease a person holds as tenant, if any: one is all a person can live
     under. */
  function tenantContract(s, id) {
    var who = id == null ? s.player.id : id, list = contractsOf(s);
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].tenantId === who) return list[i];
    return null;
  }

  function letContract(s, propertyId) {
    var list = contractsOf(s);
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].propertyId === propertyId) return list[i];
    return null;
  }

  RC.save.onInit(bag);

  /* ---------------------------------------------------------------- the term
     A term is a whole number of days, one to a hundred. The end is the 03:30
     after startAt plus the term, so the lease never ends before the days the
     tenant paid for.
  */
  function daysOf(days) {
    var n = Math.floor(Number(days));
    if (!(n >= 1)) throw new util.Fail("A lease runs for at least one day.");
    if (n > MAX_DAYS) throw new util.Fail("A lease cannot run past " + MAX_DAYS + " days.");
    return n;
  }

  function endsAt(startAt, days) {
    var t = (startAt || RC.env.now()) + days * util.DAY;
    var d = new Date(t);
    // 03:30 on the game clock, which is UTC, not the machine's own zone.
    d.setUTCHours(END_HOUR, END_MIN, 0, 0);
    if (d.getTime() < t) d.setUTCDate(d.getUTCDate() + 1);
    return d.getTime();
  }

  function priceOf(v) {
    var n = Math.floor(Number(v));
    if (!(n > 0)) throw new util.Fail("A rent has a price above zero.");
    return n;
  }

  function upgradesOf(list) {
    if (list == null) return [];
    if (!Array.isArray(list)) throw new util.Fail("A lease's upgrades are a list of ids.");
    var out = [], i, u;
    for (i = 0; i < list.length; i++) {
      u = list[i];
      if (typeof u !== "string" || !u) throw new util.Fail("An upgrade id is a name.");
      if (out.indexOf(u) < 0) out.push(u);
    }
    return out;
  }

  /* ---------------------------------------------------------------- the offer
     The landlord names the house, the price, the term and the upgrades. The
     offer is just a record: nothing moves until a tenant accepts.
  */
  function offer(s, body) {
    var r = bag(s);
    body = body || {};
    var propertyId = RC.property.resolveId(body.propertyId != null ? body.propertyId : body.property);
    if (!propertyId) throw new util.Fail("There is no such property.");
    var landlordId = body.landlordId || s.player.id;
    if (!landlordId) throw new util.Fail("An offer needs a landlord.");
    // A house may only be let by the person who owns it, and never the house
    // they live in.
    if (landlordId === s.player.id) {
      if (!RC.property.ownedRow(s, propertyId)) throw new util.Fail("You do not own that house.");
      if (RC.property.isResidence(s, propertyId)) throw new util.Fail("You cannot rent the house you live in.");
    }
    if (letContract(s, propertyId)) throw new util.Fail("That house is already let.");
    var text = body.text != null ? String(body.text) : "";
    var o = {
      id: newId(),
      propertyId: propertyId,
      landlordId: landlordId,
      tenantId: body.tenantId || null,
      price: priceOf(body.price),
      days: daysOf(body.days),
      upgrades: upgradesOf(body.upgrades),
      text: text,
      createdAt: RC.env.now()
    };
    r.offers.push(o);
    return o;
  }

  /* ----------------------------------------------------------------- the deal
     Accepting is the only moment money moves, and it moves once: the tenant
     pays the whole price, the landlord receives it. The contract is frozen, so
     no later step can edit it.
  */
  function accept(s, offerId, tenantId) {
    var r = bag(s);
    var o = null, i;
    for (i = 0; i < r.offers.length; i++) if (r.offers[i] && r.offers[i].id === offerId) o = r.offers[i];
    if (!o) throw new util.Fail("That offer is gone.");
    var tenant = tenantId || o.tenantId || s.player.id;
    if (tenant === o.landlordId) throw new util.Fail("You cannot rent your own house.");
    if (tenant === s.player.id && RC.property.ownedRow(s, o.propertyId)) {
      throw new util.Fail("You already own that house.");
    }
    if (tenantContract(s, tenant)) throw new util.Fail("You already hold a lease.");
    if (letContract(s, o.propertyId)) throw new util.Fail("That house is already let.");
    var now = RC.env.now();
    if (tenant === s.player.id && (s.player.cash || 0) < o.price) {
      throw new util.Fail("Not enough cash for the whole rent.");
    }
    if (tenant === s.player.id) s.player.cash -= o.price;
    if (o.landlordId === s.player.id) s.player.cash += o.price;
    var contract = Object.freeze({
      id: newId(),
      propertyId: o.propertyId,
      landlordId: o.landlordId,
      tenantId: tenant,
      price: o.price,
      startAt: now,
      endsAt: endsAt(now, o.days),
      upgrades: Object.freeze(o.upgrades.slice())
    });
    r.offers = r.offers.filter(function (x) { return !x || x.id !== o.id; });
    r.contracts.push(contract);
    r.arrears[contract.id] = 0;
    r.chargedDay = RC.clock.dayKey(now);
    var row = RC.property.propertyById(contract.propertyId);
    note(s, (tenant === s.player.id ? "You leased the " : "You let the ") +
      (row ? row.name : "property") + " for " + money(contract.price) + ", paid in full up front. " +
      "The lease cannot be changed or ended by either side.");
    return contract;
  }

  /* The player as tenant, with a bot landlord. */
  function rentFromBot(s, body) {
    body = body || {};
    var o = offer(s, {
      propertyId: body.propertyId != null ? body.propertyId : body.property,
      price: body.price,
      days: body.days,
      upgrades: body.upgrades,
      text: body.text,
      landlordId: body.landlordId || BOT_LANDLORD
    });
    return accept(s, o.id, s.player.id);
  }

  /* The player as landlord, letting a house they own and do not live in. */
  function rentToBot(s, body) {
    body = body || {};
    var want = RC.property.resolveId(body.propertyId != null ? body.propertyId : body.property);
    if (!want || !RC.property.ownedRow(s, want)) throw new util.Fail("You do not own that house.");
    if (RC.property.isResidence(s, want)) throw new util.Fail("You cannot rent the house you live in.");
    var o = offer(s, {
      propertyId: want,
      price: body.price,
      days: body.days,
      upgrades: body.upgrades,
      text: body.text,
      landlordId: s.player.id,
      tenantId: body.tenantId || BOT_TENANT
    });
    return accept(s, o.id, o.tenantId);
  }

  /* Torn: once the tenant accepts, neither side can change the lease or walk
     away from it. There is no early exit, so these two only ever refuse. */
  function cancel() {
    throw new util.Fail("A lease cannot be changed or cancelled after it is accepted.");
  }

  function amend() {
    throw new util.Fail("A lease cannot be changed or cancelled after it is accepted.");
  }

  function contractOf(s) { return tenantContract(s, s.player.id); }

  /* ------------------------------------------------------------- the charges
     The rent is paid up front, so a day costs the tenant no rent. The house's
     own daily upkeep still falls on the tenant while they live there; what
     cannot be paid is arrears, and arrears at the end of the term become a
     debt on the tenant.
  */
  function chargeUpkeep(s, dt, now) {
    if (now == null) now = RC.env.now();
    var r = bag(s), list = r.contracts, i, c;
    for (i = 0; i < list.length; i++) {
      c = list[i];
      if (c && now >= c.endsAt) { settle(s, c, now); i--; }
    }
    c = tenantContract(s, s.player.id);
    if (!c) return 0;
    var row = RC.property.propertyById(c.propertyId);
    if (!row || !row.upkeep) return 0;
    var day = RC.clock.dayKey(now);
    if (r.chargedDay === day) return 0;
    r.chargedDay = day;
    if ((s.player.cash || 0) >= row.upkeep) {
      s.player.cash -= row.upkeep;
      return row.upkeep;
    }
    r.arrears[c.id] = (r.arrears[c.id] || 0) + row.upkeep;
    return 0;
  }

  RC.clock.onTick(chargeUpkeep);

  /* One lease's end: what is still owed becomes a debt on the tenant, and the
     house goes back to its landlord. */
  function settle(s, c, now) {
    var r = bag(s);
    var idx = r.contracts.indexOf(c);
    if (idx < 0) return 0;
    var owed = Math.round(r.arrears[c.id] || 0);
    if (owed > 0) {
      r.debts.push({ id: newId(), tenantId: c.tenantId, amount: owed, at: now });
      note(s, "The lease ended. " + money(owed) + " of unpaid upkeep is now a debt on the tenant.");
    } else {
      note(s, "The lease ended at 03:30 and nothing is owed.");
    }
    delete r.arrears[c.id];
    r.contracts.splice(idx, 1);
    return owed;
  }

  function end(s, now) {
    if (now == null) now = RC.env.now();
    var r = bag(s), ended = [], debt = 0, list = r.contracts.slice(), i, c;
    for (i = 0; i < list.length; i++) {
      c = list[i];
      if (!c) continue;
      if (now < c.endsAt) throw new util.Fail("A lease cannot be changed or cancelled after it is accepted.");
      debt += settle(s, c, now);
      ended.push(c.id);
    }
    if (!ended.length) return null;
    return { ok: true, ended: ended, debt: debt };
  }

  /* ------------------------------------------------------------- the tenant
     The house the tenant lives in gives its happy, cut by Torn's property
     formula once the arrears pass a tenth of the house's cost. The figure is
     what is owed, the same one property.comfortOf reads for an owner.
  */
  function happyOf(s, id) {
    var r = bag(s);
    var c = tenantContract(s, id == null ? s.player.id : id);
    if (!c) return 0;
    var row = RC.property.propertyById(c.propertyId);
    if (!row) return 0;
    var owed = Math.max(0, r.arrears[c.id] || 0);
    if (!row.cost || owed <= 0.1 * row.cost) return row.happy;
    var reduction = (owed - 0.1 * row.cost) / row.cost * 2.5;
    var share = Math.min(1, Math.max(0, reduction));
    return Math.round(row.happy * (1 - share));
  }

  /* Torn locks the vault for the tenant for the length of the lease. This is
     the one check a storage door asks before it opens: the tenant is refused,
     everyone else is let through. `propertyId` is optional, and when it is
     given only a lease on that house closes the door. */
  function canUseVault(s, playerId, propertyId) {
    var c = tenantContract(s, playerId == null ? s.player.id : playerId);
    if (!c) return true;
    if (propertyId != null && c.propertyId !== RC.property.resolveId(propertyId)) return true;
    return !(RC.env.now() < c.endsAt);
  }

  function vaultLocked(s, id) {
    return !canUseVault(s, id);
  }

  RC.actions.register("rentOffer", function (s, body) {
    return { ok: true, offer: offer(s, body) };
  });
  RC.actions.register("rentAccept", function (s, body) {
    return { ok: true, contract: accept(s, body.offerId || body.offer || body.id, body.tenantId) };
  });
  RC.actions.register("rentFromBot", function (s, body) {
    return { ok: true, contract: rentFromBot(s, body) };
  });
  RC.actions.register("rentToBot", function (s, body) {
    return { ok: true, contract: rentToBot(s, body) };
  });
  RC.actions.register("rentCancel", function () { return cancel(); });

  RC.rentals = {
    MAX_DAYS: MAX_DAYS,
    END_HOUR: END_HOUR,
    END_MIN: END_MIN,
    BOT_LANDLORD: BOT_LANDLORD,
    BOT_TENANT: BOT_TENANT,
    endsAt: endsAt,
    offer: offer,
    accept: accept,
    rentFromBot: rentFromBot,
    rentToBot: rentToBot,
    cancel: cancel,
    amend: amend,
    end: end,
    contractsOf: contractsOf,
    tenantContract: tenantContract,
    letContract: letContract,
    chargeUpkeep: chargeUpkeep,
    happyOf: happyOf,
    canUseVault: canUseVault,
    vaultLocked: vaultLocked,
    contractOf: contractOf
  };
})(typeof window !== "undefined" ? window : globalThis);
