/* M20 - systems/travel.js
 *
 * The eleven destinations, the four flight speeds, the travel bag and the trip.
 *
 * Owns:  DESTS, SUITCASES, capacity, bagOf, takeItem, flightMinutes,
 *        flightCost, fly, travelReturn, land, canBeAttacked, travelVisible,
 *        readTravelBook, and the "fly" and "travelReturn" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.items, RC.property, RC.faction,
 *        RC.companies (all optional at call time; each read is guarded).
 * Exposes: RC.travel.
 *
 * Torn numbers, with the page they came from.
 * Source: https://wiki.torn.com/wiki/Travel
 *   - Every destination with its standard time, its airstrip time, its WLT
 *     time, its business class time, its with-book time and its standard cost.
 *   - A flyer must be level 15.
 *   - "Flights using the WLT benefit are always free. WLT flights show as
 *     'Private' on the Travel Agent page."
 *   - "Flights in Business Class always use 1x Business Class Ticket." The
 *     page adds that a 10* Lingerie Store flies free; that free seat is not
 *     granted here (see Ours).
 *   - An airstrip flight is 70% of the standard time (the table's own column).
 *   - "There is a variance of 3% on flight times."
 *   - Carrying items: base 10; 15 with an Airstrip, the WLT benefit or a
 *     Business Class Ticket; suitcases add 1, 2 or 3 and only the biggest
 *     counts; Lingerie Store 3* adds 2; Cruise Line 3* adds 2 and 10* adds 3
 *     and they stack; the Excursion faction special adds 1 per upgrade to a
 *     maximum of 10; the book Smuggling For Beginners adds 10 for 31 days;
 *     Flower Shop 7* carries 5 more flowers and Toy Shop 7* 5 more plushies;
 *     Tourism Day on 27 September doubles capacity; the maximum is 43, or 86
 *     on Tourism Day with a 10* Cruise Line and the book.
 *   - The flower and plushie slots are not doubled by Tourism Day.
 *   - Capacity is dynamic: a perk that ends while the player is away takes
 *     only the empty slots, filled slots keep their items.
 *   - The clothing worn takes no slot; weapons and armour are allowed and do
 *     take a slot.
 *   - A 15 second grace period on arrival, and a 10* Theater hides the travel
 *     status and the destination.
 *   - A player working at 5* or above in Logistics Management can fly home
 *     while in hospital.
 *
 * Ours, not Torn's, and marked as ours wherever it shows:
 *   - The id of a destination, of a suitcase and of the ticket.
 *   - Business Class never comes free, even in a 10* Lingerie Store. The shop
 *     lets the player buy a ticket with job points instead: one job point per
 *     ticket, from `player.job.points`. A flight still uses the ticket, and no
 *     seat is ever booked without one.
 *   - The Excursion branch is read per upgrade owned, one slot each, and the
 *     row's maximum of 10 caps it. The count is the running branch row's
 *     `upgrades` (a number or a list) or `faction.branchUpgrades.travel_capacity`.
 *     No system in the city awards a branch upgrade yet, so a running Excursion
 *     reads 0 until one does.
 *   - The return leg. The wiki says the flight time is per direction but
 *     prints no return fare, so a return leg costs half the standard fare,
 *     rounded, and is read from the same speed column of the destination the
 *     player is returning from.
 *   - The item ids this city has no shop for: no car, no Halloween basket, no
 *     parcel, no present and no suitcase can be carried on a flight. The city
 *     has no such items yet; the ban is a name rule so any row added later is
 *     caught by it.
 *   - The state keys the perks are read from: the airstrip is an entry in the
 *     residence's `upgrades` list, the WLT benefit is `player.wlt`, the travel
 *     book is `player.travelBook = {id, until}`, and a company perk is the
 *     player's own company (`player.company.type` and its stars). No other
 *     system in the city writes those keys yet, so the perks are read, not
 *     granted.
 *   - The 15 second grace and the hidden travel status are exposed as
 *     canBeAttacked and travelVisible. The city has no attack path that
 *     refuses a target for travelling and no profile page that prints it, so
 *     nothing reads them yet.
 *   - `from` on the trip is read when the player lands: the leg goes into
 *     player.travelLog, the last 20 legs.
 *   - The city has no worn clothing item, so there is nothing to exempt from a
 *     slot. Weapons and armour are ordinary inventory rows and take a slot.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: the four ways to fly, as a share of the standard time. The page's own
     table gives the exact minutes for each destination, so this map only picks
     which column to read. */
  var SPEEDS = {
    standard: "minutes",
    airstrip: "airstrip",
    wlt: "wlt",
    business: "business"
  };

  /* Torn: level 15 to fly. */
  var MIN_LEVEL = 15;
  /* Torn: 3% either way on the clock. */
  var VARIANCE = 0.03;
  /* Torn: 15 seconds after landing in which no one can hit the arrival. */
  var GRACE_MS = 15000;

  /* Torn: the carrying rules. */
  var BASE_CAPACITY = 10;
  var PERK_CAPACITY = 15;
  var CAPACITY_CAP = 43;
  var TOURISM_CAPACITY = 86;
  var FLOWER_SLOTS = 5;
  var PLUSHIE_SLOTS = 5;
  var BOOK_ITEMS = 10;
  var BOOK_DAYS = 31;
  var EXCURSION_MAX = 10;

  /* Ours: the item ids the perks are read from. */
  var TICKET_ID = "business_class_ticket";
  var BOOK_ID = "smuggling_for_beginners";
  var AIRSTRIP_ID = "airstrip";

  /* Ours: a return leg costs half the standard fare. */
  var RETURN_SHARE = 0.5;

  /* Ours: one job point buys one Business Class Ticket in a 10* Lingerie Store. */
  var TICKET_JOB_POINTS = 1;

  var SUITCASES = [
    { id: "small_suitcase", name: "Small Suitcase", items: 1, cost: 2000000 },
    { id: "medium_suitcase", name: "Medium Suitcase", items: 2, cost: 4000000 },
    { id: "large_suitcase", name: "Large Suitcase", items: 3, cost: 10000000 }
  ];

  /* Ours: the goods Torn will not let a player carry on a plane. */
  var BANNED_IDS = ["car", "halloween_basket"];
  var BANNED_PREFIX = ["parcel", "present", "suitcase"];
  var BANNED_NAMES = [/\bcars?\b/i, /halloween basket/i, /\bparcels?\b/i, /\bpresents?\b/i, /\bsuitcases?\b/i];

  var DESTS = [
    { id: 'mexico_ciudad_juarez', name: 'Mexico: Ciudad Juárez', minutes: 24, airstrip: 17, wlt: 12, business: 7, book: 18, cost: 6500 },
    { id: 'cayman_islands_george_town', name: 'Cayman Islands: George Town', minutes: 33, airstrip: 23, wlt: 17, business: 10, book: 25, cost: 10000 },
    { id: 'canada_toronto', name: 'Canada: Toronto', minutes: 39, airstrip: 27, wlt: 19, business: 12, book: 29, cost: 9000 },
    { id: 'hawaii_honolulu', name: 'Hawaii: Honolulu', minutes: 127, airstrip: 89, wlt: 63, business: 38, book: 95, cost: 11000 },
    { id: 'united_kingdom_london', name: 'United Kingdom: London', minutes: 151, airstrip: 106, wlt: 75, business: 45, book: 113, cost: 18000 },
    { id: 'argentina_buenos_aires', name: 'Argentina: Buenos Aires', minutes: 158, airstrip: 111, wlt: 79, business: 47, book: 119, cost: 21000 },
    { id: 'switzerland_zurich', name: 'Switzerland: Zurich', minutes: 166, airstrip: 116, wlt: 83, business: 50, book: 125, cost: 27000 },
    { id: 'japan_tokyo', name: 'Japan: Tokyo', minutes: 213, airstrip: 149, wlt: 107, business: 64, book: 160, cost: 32000 },
    { id: 'china_beijing', name: 'China: Beijing', minutes: 229, airstrip: 160, wlt: 114, business: 69, book: 172, cost: 35000 },
    { id: 'united_arab_emirates_dubai', name: 'United Arab Emirates: Dubai', minutes: 257, airstrip: 180, wlt: 128, business: 77, book: 193, cost: 32000 },
    { id: 'south_africa_johannesburg', name: 'South Africa: Johannesburg', minutes: 282, airstrip: 197, wlt: 141, business: 85, book: 212, cost: 40000 },
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < DESTS.length; i++) BY_ID[DESTS[i].id] = DESTS[i]; })();

  function destById(id) { return BY_ID[id] || null; }

  function nowOf(now) { return now == null ? RC.env.now() : now; }
  function rnd() { return RC.env.rnd(); }

  /* ------------------------------------------------------------- the perks */

  function ownedRows(s) {
    var p = s.player, rows = p.owned;
    if (Array.isArray(rows)) return rows;
    if (RC.property && typeof RC.property.ownedRows === "function") {
      try { return RC.property.ownedRows(s); } catch (e) { return []; }
    }
    return [];
  }

  function upgradeNames(row) {
    var list = (row && row.upgrades) || [], out = [], i, item;
    for (i = 0; i < list.length; i++) {
      item = list[i];
      out.push(String(item && item.id != null ? item.id : item).toLowerCase());
    }
    return out;
  }

  /* Ours: the airstrip is an upgrade on the house the player lives in. */
  function hasAirstrip(s) {
    var rows = ownedRows(s), home = s.player.residence, i, j, names;
    for (i = 0; i < rows.length; i++) {
      if (home != null && rows[i] && rows[i].propertyId !== home) continue;
      names = upgradeNames(rows[i]);
      for (j = 0; j < names.length; j++) if (names[j] === AIRSTRIP_ID) return true;
    }
    return s.player.airstrip === true;
  }

  /* Ours: the WLT benefit is a stock market block, and the city's exchange does
     not sell one yet, so only the flag is read. */
  function hasWlt(s) {
    return s.player.wlt === true || !!(s.player.benefits && s.player.benefits.wlt);
  }

  /* Ours: a company perk belongs to the company the player runs. */
  function companyStars(s, type) {
    var c = s.player.company;
    if (!c || c.type !== type) return 0;
    var n = c.stars;
    if (typeof n === "number") return n;
    if (typeof n === "string") return parseInt(n, 10) || 0;
    return 0;
  }

  /* Ours: the 10* Lingerie Store buys the ticket with job points. */
  function canBuyTicket(s) { return companyStars(s, "lingerie_store") >= 10; }

  function jobPoints(s) {
    var j = s.player.job;
    var n = j && typeof j.points === "number" ? j.points : s.player.jobPoints;
    return typeof n === "number" ? n : 0;
  }

  /* Ours: one slot per upgrade owned in the running Excursion branch, up to the
     row's maximum of 10. No system awards a branch upgrade yet, so a running
     branch with no upgrades reads zero. */
  function excursionSlots(s) {
    var f = s.faction, list = (f && f.branches) || [], i, row = null, n = 0;
    for (i = 0; i < list.length; i++) if (list[i] && list[i].id === "excursion") row = list[i];
    if (!row) return 0;
    if (Array.isArray(row.upgrades)) n = row.upgrades.length;
    else if (typeof row.upgrades === "number") n = row.upgrades;
    else {
      var map = (f && f.branchUpgrades) || {};
      var have = map.travel_capacity;
      n = typeof have === "number" ? have : (have ? 1 : 0);
    }
    n = Math.floor(n);
    if (!(n > 0)) return 0;
    return Math.min(n, EXCURSION_MAX);
  }

  /* Ours: the travel book is a dated flag. No shop in the city sells it yet. */
  function bookUntil(s) {
    var b = s.player.travelBook;
    return b && typeof b.until === "number" ? b.until : 0;
  }

  function bookActive(s, now) {
    return bookUntil(s) > nowOf(now);
  }

  function readTravelBook(s, now) {
    var at = nowOf(now);
    s.player.travelBook = { id: BOOK_ID, until: at + BOOK_DAYS * util.DAY };
    return { ok: true, book: BOOK_ID, until: s.player.travelBook.until };
  }

  /* Torn: only the biggest suitcase counts. */
  function suitcaseSlots(s) {
    var best = 0, i;
    if (!RC.items || typeof RC.items.invCount !== "function") return 0;
    for (i = 0; i < SUITCASES.length; i++) {
      if (RC.items.invCount(s, SUITCASES[i].id) > 0) best = Math.max(best, SUITCASES[i].items);
    }
    return best;
  }

  function isTourismDay(now) {
    var d = new Date(nowOf(now));
    return d.getUTCMonth() === 8 && d.getUTCDate() === 27;
  }

  /* Torn's whole carrying rule in one place. `speed` is the flight the player
     is taking, because a Business Class seat lifts the base to 15. */
  function capacity(s, now, speed) {
    var at = nowOf(now), base = BASE_CAPACITY;
    if (hasAirstrip(s) || hasWlt(s) || speed === "business") base = PERK_CAPACITY;
    var lingerie = companyStars(s, "lingerie_store") >= 3 ? 2 : 0;
    var cruise = companyStars(s, "cruise_line");
    var cruiseSlots = (cruise >= 3 ? 2 : 0) + (cruise >= 10 ? 3 : 0);
    var flowers = companyStars(s, "flower_shop") >= 7 ? FLOWER_SLOTS : 0;
    var plushies = companyStars(s, "toy_shop") >= 7 ? PLUSHIE_SLOTS : 0;
    var book = bookActive(s, at) ? BOOK_ITEMS : 0;
    var plain = base + suitcaseSlots(s) + lingerie + cruiseSlots + excursionSlots(s) + book;
    var tourism = isTourismDay(at);
    var total = (tourism ? plain * 2 : plain) + flowers + plushies;
    return Math.min(total, tourism ? TOURISM_CAPACITY : CAPACITY_CAP);
  }

  /* ------------------------------------------------------------- the items */

  function bagOf(s) {
    var t = s.player.travel;
    if (!t) return [];
    if (!Array.isArray(t.bag)) t.bag = [];
    return t.bag;
  }

  function bagCount(s) {
    var bag = bagOf(s), n = 0, i;
    for (i = 0; i < bag.length; i++) n += Math.max(0, bag[i].qty || 0);
    return n;
  }

  function itemName(id) {
    if (RC.items && typeof RC.items.itemById === "function") {
      var row = RC.items.itemById(id);
      if (row && row.name) return row.name;
    }
    return String(id == null ? "" : id);
  }

  /* Torn: a car, a Halloween basket, a parcel, a present and a suitcase stay
     behind. Ours: the city has none of these rows, so the rule is by name. */
  function bannedItem(id) {
    var key = String(id == null ? "" : id).toLowerCase(), name = itemName(id), i;
    if (BANNED_IDS.indexOf(key) !== -1) return true;
    /* Ours: the id is read by its parts, so a large_suitcase is a suitcase. */
    var parts = key.split(/[^a-z0-9]+/);
    for (i = 0; i < parts.length; i++) {
      if (BANNED_IDS.indexOf(parts[i]) !== -1) return true;
      if (parts[i] === "cars") return true;
      if (BANNED_PREFIX.indexOf(parts[i]) !== -1) return true;
    }
    for (i = 0; i < BANNED_NAMES.length; i++) if (BANNED_NAMES[i].test(name)) return true;
    return false;
  }

  /* Adding to the bag is the only way an item gets on the plane. A banned item
     is refused, and so is one more item than the open slots allow. */
  function takeItem(s, id, qty, now, speed) {
    var n = Math.max(1, Math.round(qty || 1));
    if (!s.player.travel) throw new util.Fail("You are not at the airport.");
    if (bannedItem(id)) throw new util.Fail("You cannot take that on a flight.");
    var room = capacity(s, now, speed) - bagCount(s);
    if (room <= 0) throw new util.Fail("Your travel inventory is full.");
    if (n > room) n = room;
    if (RC.items && typeof RC.items.invTake === "function") RC.items.invTake(s, id, n);
    var bag = bagOf(s), i;
    for (i = 0; i < bag.length; i++) {
      if (bag[i].id === id) { bag[i].qty += n; return { ok: true, item: id, qty: n, slots: bagCount(s) }; }
    }
    bag.push({ id: id, qty: n });
    return { ok: true, item: id, qty: n, slots: bagCount(s) };
  }

  /* ----------------------------------------------------------------- flying */

  function flightMinutes(dest, speed) {
    if (!dest) return 0;
    var key = SPEEDS[speed || "standard"] || "minutes";
    return dest[key] || dest.minutes;
  }

  function flightCost(dest) { return dest ? dest.cost : 0; }

  /* Torn: 3% either way. The flight is booked to the minute, so the roll is
     rounded after it is applied. */
  function timedMinutes(dest, speed) {
    var base = flightMinutes(dest, speed);
    var factor = 1 + (rnd() * 2 - 1) * VARIANCE;
    return Math.max(1, Math.round(base * factor));
  }

  function countryOf(s) { return s.player.country || "Torn"; }

  /* WLT flights are free and private. A Business Class seat always needs one
     ticket, bought or otherwise: no company makes the seat free. */
  function priceOf(s, dest, speed) {
    if (speed === "wlt") return { cost: 0, ticket: false, label: "Private" };
    var ticket = false;
    if (speed === "business") {
      if (!RC.items || typeof RC.items.invCount !== "function" || RC.items.invCount(s, TICKET_ID) < 1) {
        throw new util.Fail("Business Class needs a Business Class Ticket.");
      }
      ticket = true;
    }
    return { cost: flightCost(dest), ticket: ticket, label: speed === "business" ? "Business Class" : "Standard" };
  }

  /* Ours: the 10* Lingerie Store turns job points into a ticket. The ticket is
     an ordinary item, so the flight uses it like any other. */
  function buyBusinessTicket(s) {
    if (!canBuyTicket(s)) {
      throw new util.Fail("Only a 10* Lingerie Store buys a ticket with job points.");
    }
    var points = jobPoints(s);
    if (points < TICKET_JOB_POINTS) {
      throw new util.Fail("You do not have enough job points for a ticket.");
    }
    if (s.player.job && typeof s.player.job.points === "number") {
      s.player.job.points = points - TICKET_JOB_POINTS;
    } else {
      s.player.jobPoints = points - TICKET_JOB_POINTS;
    }
    if (RC.items && typeof RC.items.invAdd === "function") RC.items.invAdd(s, TICKET_ID, 1);
    return { ok: true, ticket: TICKET_ID, cost: TICKET_JOB_POINTS, points: jobPoints(s) };
  }

  function fly(s, id, speed, now) {
    var at = nowOf(now);
    var dest = destById(id);
    if (!dest) throw new util.Fail("There is no such destination.");
    if (s.player.travel) throw new util.Fail("You are already in the air.");
    if ((s.player.level || 1) < MIN_LEVEL) throw new util.Fail("You are too new to fly.");
    speed = SPEEDS[speed] ? speed : "standard";
    if (speed === "airstrip" && !hasAirstrip(s)) {
      throw new util.Fail("That flight needs an airstrip on your property.");
    }
    var deal = priceOf(s, dest, speed);
    if ((s.player.cash || 0) < deal.cost) throw new util.Fail("Not enough cash for that flight.");
    if (deal.ticket) RC.items.invTake(s, TICKET_ID, 1);
    s.player.cash -= deal.cost;
    var mins = timedMinutes(dest, speed);
    s.player.travel = {
      to: id,
      speed: speed,
      direction: "out",
      label: deal.label,
      ticket: deal.ticket,
      landsAt: at + mins * util.MIN,
      from: countryOf(s),
      bag: []
    };
    return { ok: true, to: id, minutes: mins, cost: deal.cost, ticket: deal.ticket,
      label: deal.label, landsAt: s.player.travel.landsAt, capacity: capacity(s, at, speed) };
  }

  /* Ours: the return leg keeps the destination's own clock, at half the fare.
     A player in hospital cannot board, unless they work at 5* or better in
     Logistics Management. */
  function travelReturn(s, now) {
    var at = nowOf(now);
    var t = s.player.travel;
    if (!t) throw new util.Fail("You are not abroad.");
    if (t.direction === "back") throw new util.Fail("You are already on the way home.");
    if ((s.player.hospitalUntil || 0) > at && companyStars(s, "logistics_management") < 5) {
      throw new util.Fail("You cannot fly home: you are in hospital.");
    }
    var dest = destById(t.to);
    if (!dest) throw new util.Fail("There is no such destination.");
    var speed = SPEEDS[t.speed] ? t.speed : "standard";
    var cost = Math.round(flightCost(dest) * RETURN_SHARE);
    if ((s.player.cash || 0) < cost) throw new util.Fail("Not enough cash for that flight.");
    s.player.cash -= cost;
    var mins = timedMinutes(dest, speed);
    s.player.travel = {
      to: s.player.travel.home || "Torn",
      speed: speed,
      direction: "back",
      label: speed === "wlt" ? "Private" : "Standard",
      ticket: false,
      landsAt: at + mins * util.MIN,
      from: countryOf(s),
      dest: dest.id,
      bag: t.bag || [],
      home: s.player.travel.home || "Torn"
    };
    return { ok: true, minutes: mins, cost: cost, landsAt: s.player.travel.landsAt, from: dest.id };
  }

  /* Landing is the clock's job, not the player's, so a closed tab still lands.
     `from` is read here: the leg goes into the player's travel log. */
  function land(s, now) {
    var t = s.player.travel;
    if (!t) return null;
    if (t.landsAt == null) return null;
    var at = nowOf(now);
    if (at < t.landsAt) return null;
    var from = t.from == null ? null : t.from;
    var arrived = t.direction === "back" ? (t.home || "Torn") : t.to;
    if (t.direction === "back") {
      s.player.country = arrived;
    } else {
      s.player.country = t.to;
    }
    s.player.graceUntil = at + GRACE_MS;
    s.player.travel = null;
    s.player.stats = s.player.stats || {};
    s.player.stats.travelled = (s.player.stats.travelled || 0) + 1;
    s.player.travelLog = Array.isArray(s.player.travelLog) ? s.player.travelLog : [];
    s.player.travelLog.unshift({ from: from, to: arrived, at: at, direction: t.direction || "out" });
    if (s.player.travelLog.length > 20) s.player.travelLog.length = 20;
    return { ok: true, landed: arrived, from: from, graceUntil: s.player.graceUntil };
  }

  /* Torn: no one can hit a player who just landed for 15 seconds, and no one
     can hit a player in the air. */
  function canBeAttacked(s, now) {
    var at = nowOf(now);
    if (s.player.travel) return false;
    if ((s.player.graceUntil || 0) > at) return false;
    if ((s.player.hospitalUntil || 0) > at) return false;
    if ((s.player.jailUntil || 0) > at) return false;
    return true;
  }

  /* Torn: a 10* Theater hides the travel status and the destination. */
  function travelVisible(s) {
    return companyStars(s, "theater") < 10;
  }

  RC.clock.onTick(function (s, dt, now) { land(s, now); });

  RC.actions.register("fly", function (s, body) { return fly(s, body.to, body.speed); });
  RC.actions.register("travelReturn", function (s) { return travelReturn(s); });
  RC.actions.register("buyBusinessTicket", function (s) { return buyBusinessTicket(s); });

  RC.travel = {
    DESTS: DESTS,
    SPEEDS: SPEEDS,
    SUITCASES: SUITCASES,
    MIN_LEVEL: MIN_LEVEL,
    VARIANCE: VARIANCE,
    GRACE_MS: GRACE_MS,
    BASE_CAPACITY: BASE_CAPACITY,
    PERK_CAPACITY: PERK_CAPACITY,
    CAPACITY_CAP: CAPACITY_CAP,
    TOURISM_CAPACITY: TOURISM_CAPACITY,
    RETURN_SHARE: RETURN_SHARE,
    TICKET_ID: TICKET_ID,
    TICKET_JOB_POINTS: TICKET_JOB_POINTS,
    jobPoints: jobPoints,
    canBuyTicket: canBuyTicket,
    buyBusinessTicket: buyBusinessTicket,
    BOOK_ID: BOOK_ID,
    destById: destById,
    hasAirstrip: hasAirstrip,
    hasWlt: hasWlt,
    companyStars: companyStars,
    excursionSlots: excursionSlots,
    bookActive: bookActive,
    readTravelBook: readTravelBook,
    isTourismDay: isTourismDay,
    capacity: capacity,
    bagOf: bagOf,
    bagCount: bagCount,
    bannedItem: bannedItem,
    takeItem: takeItem,
    flightMinutes: flightMinutes,
    timedMinutes: timedMinutes,
    flightCost: flightCost,
    priceOf: priceOf,
    fly: fly,
    travelReturn: travelReturn,
    land: land,
    canBeAttacked: canBeAttacked,
    travelVisible: travelVisible
  };
})(typeof window !== "undefined" ? window : globalThis);
