/* M23 - systems/events.js
 *
 * The player's event log and the city's seasonal calendar.
 *
 * Owns:  TYPES, CALENDAR, RULES, append, entries, copyEntry, shareEntry,
 *        unreadCount, markRead, eventById, slotOf, assignSlot, ruleStart,
 *        windowsOf, activeEvents, eventMult, bazaarPrice, attackEnergyCut,
 *        bloodCut, hospitalScale, anniversaryLetter.
 * Needs: RC.util, RC.clock, RC.save.
 * Exposes: RC.events.
 *
 * Torn numbers, with the page each came from:
 *   - The event time slot is assigned when the account is made: a random time
 *     between 10:00 and 16:00 TCT in 15 minute steps, and a slot event still
 *     runs 48 hours from that start.
 *     https://wiki.torn.com/wiki/Calendar
 *   - The events that do not use the slot are Awareness Week, Weekend Road
 *     Trip, Employee Appreciation Day, Torn Anniversary and Black Friday.
 *     https://wiki.torn.com/wiki/Calendar
 *   - Each event's own effect and its date rule are printed on its page; the
 *     calendar page lists the date of each one for the running year.
 *   - Christmas Town runs 19 to 31 December. Easter is not on the calendar:
 *     its date comes from its own page, which is the first Sunday after the
 *     first full moon on or after 21 March.
 *   - The five login awards: Christmas in Torn (25 December), Trick or Treat
 *     (31 October), Torniversary (15 November), Tornication (14 February),
 *     Resolution (1 January). https://wiki.torn.com/wiki/Awards
 *
 * Ours, not Torn's, and marked as ours:
 *   - Awareness Week's figure. Torn prints "a temporary increase in awareness"
 *     and no number, so this city uses +10% and records it here. Nothing in
 *     this build reads it yet, because the crimes module has no awareness
 *     factor: it is a stand-in value, not a served effect.
 *   - The log's shape (id, type, at, text, link, seen, from), its paging, its
 *     full-word search and its share text. Torn's event log prints a feed and
 *     nothing is published about how it stores one.
 *   - Each event's window is computed from a rule, not a fixed date. The rules
 *     below are the wiki's wording: "first Friday of March" is the first Friday
 *     in March; the Friday events start the Thursday before at 12:00 and run 48
 *     hours, which is the three-day window the wiki describes.
 *   - Awareness Week's +10% figure is ours (above); its length is Torn's, the
 *     week of 15-21 January. Black Friday keeps its own 24 hours, and Torn
 *     Anniversary its own day, as their pages print.
 *   - Torn Anniversary's letter cooldown is 15 minutes, at most 10 presses of
 *     each letter, and each letter's own effect. The "N" press heals 25% and
 *     takes 100 minutes off a hospital stay.
 *   - An event's multiplier is a plain number in its row and multiplies the
 *     figure the serving module already pays. No event makes a module pay less.
 *   - 420 Day's overdose multiplier ignores every faction bonus that lowers the
 *     overdose chance, as the wiki states. No overdose roll exists in this
 *     build, so the multiplier is carried and not read.
 *
 * Who writes the log: items (a drug taken), crimes (a landed theft or any other
 * crime), travel (a booked flight), jail (a Special Fruitcake sent into a cell,
 * whether it frees the prisoner or not), racing (a finished race), faction (an
 * Organized Crime), company (a person hired or a person who quits),
 * and the shim's own fight (an attack, a break away, a rival who slips away), a
 * bought listing (a market trade, or a bazaar purchase), a posted bounty, the
 * museum's set points and the hospital's Slash Wednesday.
 *
 * Ours: one log. The bundled client kept its own `s.events` feed, so a save
 * could show two histories. logOf folds that feed into this log once (an old
 * line keeps its text and time and counts as read), and the shim's logEvent
 * writes every new line here. The shell's Events screen is the only screen.
 *
 * Ours, not Torn's: three of the six orders below have no entry screen of their
 * own, so the source is a small function in the module that owns the system.
 *   - A trade is accepted when a player buys a market listing; the shim writes
 *     the line, and a bazaar listing keeps the "bazaar" type.
 *   - A jail line is written by RC.jail.sendFruitcake: a Special Fruitcake is
 *     sent into a cell and the prisoner does not receive it. The escape roll is
 *     the jail module's, and both the success and the failure write a "smuggle"
 *     line with the sender's name in `from`.
 *   - There is no bounty board. RC.events.postBounty records the bounty on the
 *     player, and the shim's fight settle calls it when the target's crew is
 *     five levels above the player. Nothing claims a bounty yet.
 *   - Sending a line to another player writes it into that player's own log. A
 *     player is a rival row on this save, so the line lands on the row and the
 *     same entries() and unread count read it. This is local, on one save: true
 *     delivery between two human players waits for the online work, and nothing
 *     here is claimed to be a real player-to-player handover.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MIN = 60 * 1000;
  var HOUR = 60 * MIN;
  var DAY = 24 * HOUR;

  /* ------------------------------------------------------------- the log
     One list on the player. Every module appends to it and there is no delete
     and no cap anywhere in this file: the list only grows. `type` is one of the
     keys below, `at` is the moment, `text` is the printed line and `link` is the
     screen the line opens, when the type has one. */
  var TYPES = {
    fight: { label: "Attack", link: "fight" },
    escape: { label: "Escape", link: "fight" },
    bazaar: { label: "Bazaar purchase", link: "market" },
    theft: { label: "Theft", link: "crimes" },
    trade: { label: "Trade accepted", link: "market" },
    smuggle: { label: "Jail smuggling", link: "jail" },
    bounty: { label: "Bounty on you", link: "newspaper" },
    oc: { label: "Organized Crime", link: "faction" },
    drug: { label: "Drug taken", link: "items" },
    book: { label: "Book", link: "items" },
    race: { label: "Race", link: "travel" },
    travel: { label: "Travel", link: "travel" },
    company: { label: "Company", link: "jobs" },
    crime: { label: "Crime", link: "crimes" },
    note: { label: "Note", link: null }
  };

  var migrating = false;
  function logOf(s) {
    if (!Array.isArray(s.eventLog)) s.eventLog = [];
    if (!migrating && Array.isArray(s.events) && s.events.length) migrate(s);
    return s.eventLog;
  }

  /* The bundled client's feed, folded into this log once. A line already here
     (same time, same text) is skipped, so a read can never double a row and a
     save that writes to both stores keeps one history. */
  function migrate(s) {
    var have = {}, i, ev, row;
    for (i = 0; i < s.eventLog.length; i++) have[s.eventLog[i].at + "|" + s.eventLog[i].text] = true;
    migrating = true;
    try {
      for (i = s.events.length - 1; i >= 0; i--) {
        ev = s.events[i];
        if (!ev || typeof ev.text !== "string") continue;
        var key = ev.at + "|" + ev.text;
        if (have[key]) continue;
        have[key] = true;
        row = append(s, ev.kind || "note", ev.text, { at: typeof ev.at === "number" ? ev.at : RC.env.now() });
        row.seen = true;
      }
    } finally { migrating = false; }
  }

  function seenOf(s) {
    if (!s.eventSeen || typeof s.eventSeen !== "object") s.eventSeen = { at: 0, id: null };
    return s.eventSeen;
  }

  /* Append one line. There is no limit and no way to remove one. */
  function append(s, type, text, opts) {
    opts = opts || {};
    var def = TYPES[type] || TYPES.note;
    var at = typeof opts.at === "number" ? opts.at : RC.env.now();
    /* Ours: the log's own counter, so writing a line never takes a roll away
       from a game action. */
    s.eventSeq = (typeof s.eventSeq === "number" ? s.eventSeq : 0) + 1;
    var entry = {
      id: "ev" + s.eventSeq,
      type: TYPES[type] ? type : "note",
      at: at,
      text: String(text == null ? "" : text),
      link: opts.link || def.link || null,
      seen: false,
      from: opts.from || null
    };
    if (opts.data && typeof opts.data === "object") entry.data = opts.data;
    logOf(s).push(entry);
    return entry;
  }

  /* Whole-word search: every word in the query must stand alone in the text.
     "mug" does not match "mugged"; "mugged" does. */
  function wholeWords(text, q) {
    var hay = String(text || "").toLowerCase();
    var words = String(q || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    for (var i = 0; i < words.length; i++) {
      var w = words[i], from = 0, hit = false;
      while (true) {
        var at = hay.indexOf(w, from);
        if (at < 0) break;
        var before = at === 0 ? "" : hay.charAt(at - 1);
        var after = at + w.length >= hay.length ? "" : hay.charAt(at + w.length);
        if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) { hit = true; break; }
        from = at + 1;
      }
      if (!hit) return false;
    }
    return true;
  }

  function ordered(s) {
    var rows = logOf(s).slice();
    /* Chronological, newest first. The id breaks a tie inside one millisecond,
       so paging never loses or repeats a row. */
    rows.sort(function (a, b) {
      if (a.at !== b.at) return b.at - a.at;
      return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
    });
    return rows;
  }

  /* Paging, a date range and a word search. `offset` is the row to start at in
     the filtered list, so a screen can load the next page as it scrolls. */
  function entries(s, opts) {
    opts = opts || {};
    var from = typeof opts.from === "number" ? opts.from : null;
    var to = typeof opts.to === "number" ? opts.to : null;
    var q = opts.q || "";
    var limit = Math.max(1, Math.min(200, opts.limit || 40));
    var offset = Math.max(0, opts.offset || 0);
    var all = ordered(s), kept = [], i, e;
    for (i = 0; i < all.length; i++) {
      e = all[i];
      if (opts.type && e.type !== opts.type) continue;
      if (from != null && e.at < from) continue;
      if (to != null && e.at > to) continue;
      if (!wholeWords(e.text, q)) continue;
      kept.push(e);
    }
    var rows = kept.slice(offset, offset + limit);
    return {
      rows: rows,
      total: kept.length,
      offset: offset,
      hasMore: offset + rows.length < kept.length,
      unread: unreadCount(s)
    };
  }

  /* A copy carries the line, its type and its time: the same text every time. */
  function copyEntry(s, id) {
    var e = findEntry(s, id);
    if (!e) throw new util.Fail("There is no such event.");
    return "[" + stamp(e.at) + "] " + (TYPES[e.type] || TYPES.note).label + ": " + e.text;
  }

  /* The player a name or an id belongs to. This city keeps one save, and the
     other people in it are rival rows, so a rival row is a player here. */
  function resolvePlayer(s, who) {
    if (who && typeof who === "object") return who;
    var key = String(who || "").trim().toLowerCase(), i;
    if (!key) return null;
    if (s.player && String(s.player.name || "").toLowerCase() === key) return s.player;
    if (s.player && String(s.player.id || "").toLowerCase() === key) return s.player;
    var rows = Array.isArray(s.rivals) ? s.rivals : [];
    for (i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r) continue;
      if (String(r.name || "").toLowerCase() === key) return r;
      if (String(r.id || "").toLowerCase() === key) return r;
    }
    return null;
  }

  /* Send one line to another player. The line is written into the other
     player's own log, under their own counter, and carries the sender's name,
     so it arrives instead of being handed back as text only. */
  function shareEntry(s, id, to) {
    var e = findEntry(s, id);
    if (!e) throw new util.Fail("There is no such event.");
    var who = String(to || "").trim();
    if (!who) throw new util.Fail("Say who to send it to.");
    var target = resolvePlayer(s, who);
    if (!target) throw new util.Fail("There is no player called " + who + ".");
    if (target === s.player) throw new util.Fail("You cannot send an event to yourself.");
    var from = (s.player && s.player.name) || "A player";
    var text = from + " sent you an event: [" + stamp(e.at) + "] " +
      (TYPES[e.type] || TYPES.note).label + ": " + e.text;
    var delivered = append(target, "note", text,
      { from: from, data: { sharedBy: from, eventId: e.id, eventType: e.type } });
    return { ok: true, to: target.name || who, toId: target.id || null,
      text: text, id: delivered.id };
  }

  /* A bounty on the player. There is no board to claim one from, so the line
     and the row are the whole of it. */
  function postBounty(s, from, amount, at) {
    amount = Math.max(1, Math.round(amount || 0));
    at = at == null ? RC.env.now() : at;
    var name = String(from || "Someone").trim() || "Someone";
    if (!Array.isArray(s.bounties)) s.bounties = [];
    var row = { at: at, from: name, amount: amount, claimed: false };
    s.bounties.unshift(row);
    append(s, "bounty", name + " posted a " + util.money(amount) + " bounty on you.",
      { at: at, data: { from: name, amount: amount } });
    return row;
  }

  function findEntry(s, id) {
    var rows = logOf(s), i;
    for (i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
    return null;
  }

  function unreadCount(s) {
    var rows = logOf(s), n = 0, i;
    for (i = 0; i < rows.length; i++) if (!rows[i].seen) n++;
    return n;
  }

  function markRead(s) {
    var rows = logOf(s), i;
    for (i = 0; i < rows.length; i++) rows[i].seen = true;
    var seen = seenOf(s);
    seen.at = RC.env.now();
    seen.id = rows.length ? rows[rows.length - 1].id : null;
    return 0;
  }

  function stamp(at) {
    var d = new Date(at);
    function two(n) { return ("0" + n).slice(-2); }
    return d.getUTCFullYear() + "-" + two(d.getUTCMonth() + 1) + "-" + two(d.getUTCDate()) +
      " " + two(d.getUTCHours()) + ":" + two(d.getUTCMinutes());
  }

  /* ------------------------------------------------------------- the rules
     A rule is one of:
       { kind: "fixed", month, day, hour }         a printed day
       { kind: "nth", month, weekday, nth, hour, back }
                                                   the nth weekday, less `back`
                                                   hours (a Thursday start for
                                                   a Friday event)
       { kind: "range", month, day, untilMonth, untilDay, hour }
                                                   a printed span
       { kind: "easter" }                          from Easter's own page
     Weekday 0 is Sunday: 5 is Friday.
     Ours: "first Friday after the 19th" is supported too, as
       { kind: "after", month, day, weekday, hour }
     because it is the wording the plan uses for a date rule. */
  function ruleStart(rule, year, slotMin) {
    var d, wd, add, start;
    slotMin = slotMin || 0;
    if (rule.kind === "fixed" || rule.kind === "range") {
      start = Date.UTC(year, rule.month - 1, rule.day, rule.hour || 0, 0, 0);
    } else if (rule.kind === "nth") {
      d = new Date(Date.UTC(year, rule.month - 1, 1, rule.hour || 0, 0, 0));
      wd = d.getUTCDay();
      add = (rule.weekday - wd + 7) % 7;
      start = d.getTime() + add * DAY + ((rule.nth || 1) - 1) * 7 * DAY - (rule.back || 0) * HOUR;
    } else if (rule.kind === "after") {
      d = new Date(Date.UTC(year, rule.month - 1, rule.day, rule.hour || 0, 0, 0));
      wd = d.getUTCDay();
      add = (rule.weekday - wd + 7) % 7;
      if (add === 0) add = 7;
      start = d.getTime() + add * DAY;
    } else if (rule.kind === "easter") {
      d = easterOf(year);
      start = Date.UTC(year, d.month - 1, d.day, rule.hour || 0, 0, 0);
    } else {
      return null;
    }
    return start + slotMin * MIN;
  }

  /* Easter's own rule: the first Sunday after the first full moon on or after
     21 March. Anonymous Gregorian computus. */
  function easterOf(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return { month: month, day: day };
  }

  /* The account's time slot: a random point from 10:00 to 16:00 TCT in 15
     minute steps, fixed when the account is made. Ours: it is drawn from the
     account's own creation stamp and name, so it never moves between loads. */
  function slotOf(s) {
    var p = s.player || {};
    if (typeof s.eventSlot === "number") return s.eventSlot;
    var seed = String(p.name || "player") + "|" + String(p.createdAt || p.created || s.createdAt || 0);
    var h = 0, i;
    for (i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    s.eventSlot = h % 25;
    return s.eventSlot;
  }

  function assignSlot(s) { return slotOf(s) * 15 * MIN + 10 * HOUR; }

  /* Issue #86: the player's own choice of slot, 0 = 10:00 through 24 = 16:00
     in 15 minute steps. While the city is local every slot is selectable. */
  function setSlot(s, slot) {
    slot = Number(slot);
    if (!isFinite(slot) || Math.floor(slot) !== slot || slot < 0 || slot > 24) {
      throw new util.Fail("The event start time must be one of the 25 slots from 10:00 to 16:00.");
    }
    s.eventSlot = slot;
    return slot;
  }

  /* --------------------------------------------------------- the calendar
     Twenty-one entries. Christmas Town, Trick or Treat and Easter are on the
     calendar as competitions: their date is here, their effects are not, and
     they wait for the order that serves them. `desc` is Torn's own sentence
     from the Calendar page; Easter Egg Hunt is not on Torn's events table, so
     its description is left empty and the page prints what the module holds.
     Issue #88: the four competition rows carry their month-heading `icon`,
     and Christmas Town alone carries a `band` colour (absent means grey). */
  var CALENDAR = [
    { id: "awareness", name: "Awareness Week", rule: { kind: "range", month: 1, day: 15, hour: 0 },
      hours: 168, slot: false, mult: { awareness: 1.10 },
      desc: "Temporary increase in Torn's citizens' Awareness." },
    { id: "road_trip", name: "Weekend Road Trip", rule: { kind: "fixed", month: 1, day: 31, hour: 12 },
      hours: 48, slot: false, mult: { racingPoints: 2, racingSkill: 2 },
      desc: "Double racing points & racing skill." },
    { id: "valentine", name: "Valentine's Day", rule: { kind: "fixed", month: 2, day: 13, hour: 0 },
      hours: 48, slot: true, mult: {}, note: "Love Juice takes 15 energy off attacks and revives",
      desc: "Love Juice reduces attacking and reviving by 15 energy and is usable during this event only." },
    { id: "employee", name: "Employee Appreciation Day",
      rule: { kind: "nth", month: 3, weekday: 5, nth: 1, hour: 12, back: 24 },
      hours: 48, slot: false, mult: { workStats: 3, jobPoints: 3 },
      desc: "Three times as much work stats from getting trained in a company, and three times as many job points." },
    { id: "st_patrick", name: "St Patrick's Day", rule: { kind: "fixed", month: 3, day: 16, hour: 0 },
      hours: 48, slot: true, mult: { alcohol: 2 },
      desc: "Double the effects of Alcohol, introduced the Bottle of Green Stout item." },
    { id: "easter", name: "Easter Egg Hunt", rule: { kind: "easter", hour: 0 },
      hours: 48, slot: true, competition: true, icon: "egg", mult: {} },
    { id: "420", name: "420 Day", rule: { kind: "fixed", month: 4, day: 19, hour: 0 },
      hours: 48, slot: true, mult: { cannabisNerve: 3, overdose: 5 },
      desc: "Three times as much nerve from Cannabis, and quintuple the OD chance." },
    { id: "museum", name: "Museum Day", rule: { kind: "fixed", month: 5, day: 17, hour: 0 },
      hours: 48, slot: true, mult: { museum: 1.10 },
      desc: "10% more points from flower sets, plushie sets and all other things exchangeable at the Museum." },
    { id: "blood", name: "World Blood Donor Day", rule: { kind: "fixed", month: 6, day: 13, hour: 0 },
      hours: 48, slot: true, mult: {},
      desc: "Medical Cooldown and Life loss reduced by 50%, from Blood bags." },
    { id: "population", name: "World Population Day", rule: { kind: "fixed", month: 7, day: 10, hour: 0 },
      hours: 48, slot: true, mult: { levelXp: 2, weaponXp: 2 },
      desc: "2x level and weapon experience from attacking regardless hospitalization/mugging/leaving on the street." },
    { id: "tiger", name: "World Tiger Day", rule: { kind: "fixed", month: 7, day: 28, hour: 0 },
      hours: 48, slot: true, mult: { hunting: 5 },
      desc: "5x hunting experience." },
    { id: "beer", name: "International Beer Day",
      rule: { kind: "nth", month: 8, weekday: 5, nth: 1, hour: 12, back: 24 },
      hours: 48, slot: true, mult: { beerNerve: 5 },
      desc: "5x nerve gain from drinking beer." },
    { id: "elimination", name: "Elimination", rule: { kind: "fixed", month: 9, day: 5, hour: 12 },
      hours: 13 * 24, slot: false, competition: true, icon: "skull", mult: {},
      note: "From 2026 onward, Elimination runs from September 5-18, starts 12:00 TCT on September 5, ends September 18.",
      desc: "12 teams enter. One team survives." },
    { id: "tourism", name: "Tourism Day", rule: { kind: "fixed", month: 9, day: 26, hour: 0 },
      hours: 48, slot: true, mult: { travelCapacity: 2 },
      desc: "Travel item capacity doubled for flights leaving on this day." },
    { id: "caffeine", name: "CaffeineCon", rule: { kind: "fixed", month: 10, day: 14, hour: 0 },
      hours: 48, slot: true, mult: { energyDrink: 2 },
      desc: "Energy Drink effects are doubled." },
    { id: "diabetes", name: "World Diabetes Day", rule: { kind: "fixed", month: 11, day: 13, hour: 0 },
      hours: 48, slot: true, mult: { candyHappy: 3 },
      desc: "3x happy gain from eating candy." },
    { id: "anniversary", name: "Torn Anniversary", rule: { kind: "fixed", month: 11, day: 15, hour: 0 },
      hours: 24, slot: false, mult: {},
      desc: "Torn began on November 15th, 2004!" },
    { id: "black_friday", name: "Black Friday",
      rule: { kind: "nth", month: 11, weekday: 5, nth: 4, hour: 0 },
      hours: 24, slot: false, mult: {},
      desc: "Torn's yearly dollar sale sees many bazaars listing goods for $1." },
    { id: "slash", name: "Slash Wednesday", rule: { kind: "fixed", month: 12, day: 10, hour: 0 },
      hours: 48, slot: true, mult: { hospital: 0.25 },
      desc: "Hospital times reduced by 75%." },
    { id: "christmas", name: "Christmas Town",
      rule: { kind: "range", month: 12, day: 19, hour: 0 },
      hours: 13 * 24, slot: false, competition: true, icon: "snowflake", band: "lavender", mult: {},
      desc: "Torn's very own festive theme park opens its doors to the public, with citizens able to scour both official and player-created maps to search for treasure and avoid traps!" },
    { id: "trick_or_treat", name: "Trick or Treat",
      rule: { kind: "range", month: 10, day: 25, hour: 0 },
      hours: 8 * 24, slot: false, competition: true, icon: "pumpkin", mult: {},
      desc: "When purchasing a Halloween Basket from Sally's sweet shop you can obtain treats by defeating other players. Treats can be exchanged for basket upgrades and prizes." }
  ];

  var BY_ID = {};
  (function () {
    for (var i = 0; i < CALENDAR.length; i++) BY_ID[CALENDAR[i].id] = CALENDAR[i];
  })();

  function eventById(id) { return BY_ID[id] || null; }

  /* Every window this event has in the year before, the year, and the year
     after `at`, so a range that starts in December is found in January. */
  function windowsOf(e, s, at) {
    at = at == null ? RC.env.now() : at;
    var year = new Date(at).getUTCFullYear(), out = [], y, start, slot;
    slot = e.slot ? slotOf(s) * 15 * MIN : 0;
    for (y = year - 1; y <= year + 1; y++) {
      start = ruleStart(e.rule, y, 0);
      if (start == null) continue;
      /* A slot is added to the day's own start; it never moves the day. */
      start += slot;
      out.push({ start: start, end: start + e.hours * HOUR });
    }
    return out;
  }

  function windowAt(e, s, at) {
    var all = windowsOf(e, s, at), i;
    for (i = 0; i < all.length; i++) {
      if (at >= all[i].start && at < all[i].end) return all[i];
    }
    return null;
  }

  function nextWindow(e, s, at) {
    at = at == null ? RC.env.now() : at;
    var all = windowsOf(e, s, at), best = null, i;
    for (i = 0; i < all.length; i++) {
      if (all[i].start <= at) continue;
      if (!best || all[i].start < best.start) best = all[i];
    }
    return best;
  }

  function activeEvents(s, at) {
    at = at == null ? RC.env.now() : at;
    var out = [], i, w;
    for (i = 0; i < CALENDAR.length; i++) {
      w = windowAt(CALENDAR[i], s, at);
      if (w) out.push({ id: CALENDAR[i].id, name: CALENDAR[i].name, from: w.start, until: w.end,
        competition: !!CALENDAR[i].competition, mult: CALENDAR[i].mult });
    }
    return out;
  }

  /* The multiplier for a key, defaulting to 1. Events multiply each other and
     nothing here can make a module pay less than its own figure. */
  function eventMult(s, key, at) {
    var live = activeEvents(s, at), total = 1, i, m;
    for (i = 0; i < live.length; i++) {
      m = live[i].mult && live[i].mult[key];
      if (typeof m === "number" && isFinite(m) && m > 0) total *= m;
    }
    return total;
  }

  /* ---------------------------------------------------------- the effects
     Each one is a multiplier or a figure a serving module reads. They do
     nothing on their own; the module keeps its own rule and this only scales
     it. */
  function bazaarPrice(s, price, at) {
    return isBlackFriday(s, at) ? 1 : price;
  }

  function isBlackFriday(s, at) {
    var e = eventById("black_friday");
    return !!windowAt(e, s, at == null ? RC.env.now() : at);
  }

  function attackEnergyCut(s, at) {
    var e = eventById("valentine");
    return windowAt(e, s, at == null ? RC.env.now() : at) ? 15 : 0;
  }

  /* Blood Donor Day: 15% life and a 30 minute cooldown, or 30% and 60. */
  function bloodCut(s, at) {
    var e = eventById("blood");
    var on = !!windowAt(e, s, at == null ? RC.env.now() : at);
    return { lifePct: on ? 15 : 30, cooldownMin: on ? 30 : 60 };
  }

  /* Slash Wednesday takes three quarters off a hospital stay. The module that
     sets the stay multiplies by this, and its own Fortitude and book cuts
     multiply on top. */
  function hospitalScale(s, at) {
    return eventMult(s, "hospital", at);
  }

  /* Torn Anniversary: the four letters. Each press is 15 minutes after the one
     before it and ten presses per letter. Returns the gain, or a reason. */
  var LETTERS = {
    T: { energy: 50 }, O: { nerve: 10 }, R: { happy: 500 },
    N: { healPct: 25, hospitalMin: 100 }
  };
  function anniversaryLetter(s, letter, at) {
    letter = String(letter || "").toUpperCase();
    var give = LETTERS[letter];
    if (!give) throw new util.Fail("There is no such letter.");
    at = at == null ? RC.env.now() : at;
    var e = eventById("anniversary");
    if (!windowAt(e, s, at)) throw new util.Fail("The anniversary is not running.");
    var st = s.anniversary;
    if (!st || typeof st !== "object") st = s.anniversary = {};
    if (!st.letters || typeof st.letters !== "object") st.letters = {};
    var row = st.letters[letter] || (st.letters[letter] = { count: 0, nextAt: 0 });
    if (row.count >= 10) throw new util.Fail("That letter has been pressed ten times.");
    if (at < row.nextAt) throw new util.Fail("That letter is still cooling down.");
    row.count += 1;
    row.nextAt = at + 15 * MIN;
    var p = s.player;
    if (give.energy) p.energy = Math.min(1000, (p.energy || 0) + give.energy);
    if (give.nerve) p.nerve = Math.min(100, (p.nerve || 0) + give.nerve);
    if (give.happy) p.happiness = Math.min(1000, (p.happiness || 0) + give.happy);
    if (give.healPct) {
      var cap = util.maxLife(s);
      p.life = Math.min(cap, (p.life || 0) + Math.round(cap * give.healPct / 100));
      if (p.hospitalUntil > at) p.hospitalUntil = Math.max(at, p.hospitalUntil - give.hospitalMin * MIN);
    }
    return { ok: true, letter: letter, count: row.count, nextAt: row.nextAt };
  }

  /* The five login awards. One lands when a player logs in on the printed day,
     once, and never again. https://wiki.torn.com/wiki/Awards */
  var AWARDS = [
    { id: "resolution", name: "Resolution", month: 1, day: 1 },
    { id: "tornication", name: "Tornication", month: 2, day: 14 },
    { id: "trick_or_treat", name: "Trick or Treat", month: 10, day: 31 },
    { id: "torniversary", name: "Torniversary", month: 11, day: 15 },
    { id: "christmas_in_torn", name: "Christmas in Torn", month: 12, day: 25 }
  ];

  function checkLoginAwards(s, at) {
    at = at == null ? RC.env.now() : at;
    var d = new Date(at), p = s.player, earned = [], i, a;
    p.awards = Array.isArray(p.awards) ? p.awards : [];
    for (i = 0; i < AWARDS.length; i++) {
      a = AWARDS[i];
      if (d.getUTCMonth() + 1 !== a.month || d.getUTCDate() !== a.day) continue;
      if (p.awards.indexOf(a.id) >= 0) continue;
      p.awards.push(a.id);
      earned.push(a.id);
    }
    return earned;
  }

  RC.save.onInit(function (s) {
    logOf(s); seenOf(s); slotOf(s);
    try { checkLoginAwards(s); } catch (e) { /* a read never breaks on a badge */ }
  });

  RC.events = {
    TYPES: TYPES,
    CALENDAR: CALENDAR,
    LETTERS: LETTERS,
    AWARDS: AWARDS,
    checkLoginAwards: checkLoginAwards,
    append: append,
    entries: entries,
    copyEntry: copyEntry,
    shareEntry: shareEntry,
    postBounty: postBounty,
    resolvePlayer: resolvePlayer,
    unreadCount: unreadCount,
    markRead: markRead,
    eventById: eventById,
    slotOf: slotOf,
    assignSlot: assignSlot,
    setSlot: setSlot,
    ruleStart: ruleStart,
    windowsOf: windowsOf,
    windowAt: windowAt,
    nextWindow: nextWindow,
    activeEvents: activeEvents,
    eventMult: eventMult,
    bazaarPrice: bazaarPrice,
    attackEnergyCut: attackEnergyCut,
    bloodCut: bloodCut,
    hospitalScale: hospitalScale,
    anniversaryLetter: anniversaryLetter,
    wholeWords: wholeWords,
    stamp: stamp
  };
})(typeof window !== "undefined" ? window : globalThis);
