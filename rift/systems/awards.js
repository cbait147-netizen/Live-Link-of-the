/* Issue #128 - systems/awards.js
 *
 * One award engine for every honour and medal in data/awards.json.
 *
 * Owns: HONOURS, MEDALS, ALL, byKey, keyOf, isEarned, bump, raise, check,
 *       checkDates, legacyCheck, legacyCheckDates, legacyFor, conditionText.
 * Needs: RC.util, RC.save, RC.env, window.RC_AWARDS_DATA (awards_data.js).
 * Exposes: RC.awards.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var RAW = Array.isArray(global.RC_AWARDS_DATA) ? global.RC_AWARDS_DATA : [];
  var HONOURS = [], MEDALS = [], ALL = [];
  var BY_KEY = {}, BY_KIND_ID = {};
  var COUNTER_INDEX = {}, FLAG_INDEX = {}, DATE_AWARDS = [];

  function keyOf(a) { return (a.kind === "medal" ? "m" : "h") + a.id; }

  (function index() {
    for (var i = 0; i < RAW.length; i++) {
      var a = RAW[i];
      if (!a || !a.kind || a.id == null) continue;
      var row = {
        kind: a.kind, id: a.id, name: a.name, description: a.description || "",
        category: a.category || "misc", rarity: a.rarity || "", condition: a.condition || null,
        merit: a.merit == null ? null : a.merit, note: a.note || "", key: keyOf(a)
      };
      ALL.push(row);
      if (row.kind === "honour") HONOURS.push(row); else MEDALS.push(row);
      BY_KEY[row.key] = row;
      BY_KIND_ID[row.kind + ":" + row.id] = row;
      var c = row.condition;
      if (!c) continue;
      if (c.type === "counter" || c.type === "set") {
        if (!COUNTER_INDEX[c.counter]) COUNTER_INDEX[c.counter] = [];
        COUNTER_INDEX[c.counter].push(row.key);
      } else if (c.type === "flag") {
        if (!FLAG_INDEX[c.flag]) FLAG_INDEX[c.flag] = [];
        FLAG_INDEX[c.flag].push(row.key);
      } else if (c.type === "date") {
        DATE_AWARDS.push(row);
      }
    }
  })();

  /* Old award ids this build already stored, and the new table row each one
     maps to where a matching row exists. The old id stays in p.awards. */
  var LEGACY_TO_KEY = {
    moneybags: "h3", dividend: "h546", monopoly: "h869", city_slicker: "h544",
    tendies: "h548", stonks: "h1007", bullish: "h1005", bearish: "h1006",
    diamond_hands: "h545",
    driving_elite: "h21", redline: "h274", motorhead: "h572", wrecked: "h734",
    checkered_past: "h571", on_track: "h581",
    mile_high_club: "h11", cascado: "h131", tourist: "h549", mule: "h541",
    souvenir: "h853", international: "h846",
    resolution: "h375", tornication: "h731", trick_or_treat: "h443",
    torniversary: "h459", christmas_in_torn: "h309"
  };

  /* Every award the old build could grant, kept in this one engine. The test
     reads the save so an old save keeps what it earned and grants nothing
     twice. */
  function stocksOf(s) {
    var x = s && s.stocks;
    if (!x) return {};
    if (!x.stats || typeof x.stats !== "object") x.stats = {};
    return x.stats;
  }
  function racingOf(s) { return (s && s.racing) || {}; }
  function travelOf(s) {
    var p = s && s.player;
    if (!p.travelStats || typeof p.travelStats !== "object") p.travelStats = {};
    var st = p.travelStats;
    var keys = ["flights", "mexico", "airMs", "imported", "souvenirs", "abroadAttacks"];
    for (var i = 0; i < keys.length; i++) if (typeof st[keys[i]] !== "number") st[keys[i]] = 0;
    return st;
  }
  function classAtLeastA(s) {
    var r = racingOf(s);
    return (Number(r.points) || 0) >= 1000;
  }
  function bestCarWins(s) {
    var r = racingOf(s), best = 0;
    for (var k in (r.winsByCar || {})) if ((r.winsByCar[k] || 0) > best) best = r.winsByCar[k];
    return best;
  }
  function pStats(s) { return (s && s.player && s.player.stats) || {}; }

  var LEGACY = [
    /* shim.js: sixteen starter awards. */
    { group: "shim", id: "blooded", name: "First Blood", test: function (s) { return (pStats(s).won || 0) >= 1; } },
    { group: "shim", id: "thief", name: "Sticky Fingers", test: function (s) { return (pStats(s).crimeWins || 0) >= 10; } },
    { group: "shim", id: "iron", name: "Iron Addict", test: function (s) { return (pStats(s).trains || 0) >= 50; } },
    { group: "shim", id: "earner", name: "Working Class", test: function (s) { return (pStats(s).work || 0) >= 25; } },
    { group: "shim", id: "jailbird", name: "Jailbird", test: function (s) { return (pStats(s).jailed || 0) >= 1; } },
    { group: "shim", id: "medic", name: "Field Medic", test: function (s) { return (pStats(s).meds || 0) >= 20; } },
    { group: "shim", id: "bust", name: "Bail Bondsman", test: function (s) { return (pStats(s).busts || 0) >= 10; } },
    { group: "shim", id: "mugger", name: "Street Tax", test: function (s) { return (pStats(s).mugs || 0) >= 15; } },
    { group: "shim", id: "traveller", name: "Frequent Flyer", test: function (s) { return (pStats(s).travelled || 0) >= 10; } },
    { group: "shim", id: "trader", name: "Market Maker", test: function (s) { return (pStats(s).sold || 0) >= 100; } },
    { group: "shim", id: "student", name: "Perpetual Student", test: function (s) { return ((s.player.courses || []).length) >= 5; } },
    { group: "shim", id: "rich", name: "Seven Figures", test: function (s) { return (s.player.cash || 0) >= 1000000; } },
    { group: "shim", id: "tough", name: "Hard Target", test: function (s) { return (pStats(s).won || 0) >= 100; } },
    { group: "shim", id: "level", name: "Climbing", test: function (s) { return (s.player.level || 1) >= 10; } },
    { group: "shim", id: "veteran", name: "City Veteran", test: function (s) { return (s.player.level || 1) >= 20; } },
    { group: "shim", id: "bare", name: "Bare", test: function (s) { return (pStats(s).bare || 0) >= 250; } },

    /* exchange.js: ten stock awards. */
    { group: "exchange", id: "moneybags", name: "Moneybags", test: function (s) { return (stocksOf(s).invested || 0) >= 100000000; } },
    { group: "exchange", id: "dividend", name: "Dividend", test: function (s) { return (stocksOf(s).collected || 0) >= 100; } },
    { group: "exchange", id: "monopoly", name: "Monopoly", test: function (s) {
      var x = s.stocks || {}, held = x.held || {}, ids = [];
      if (global.RC && RC.exchange && RC.exchange.STOCKS) ids = RC.exchange.STOCKS;
      if (!ids.length) for (var k in held) ids.push(k);
      if (!ids.length) return false;
      for (var i = 0; i < ids.length; i++) {
        var id = typeof ids[i] === "string" ? ids[i] : ids[i].id;
        if (!held[id] || !held[id].qty) return false;
      }
      return true;
    } },
    { group: "exchange", id: "city_slicker", name: "City Slicker", test: function (s) { return (stocksOf(s).bestSale || 0) >= 10000000; } },
    { group: "exchange", id: "tendies", name: "Tendies", test: function (s) { return (stocksOf(s).bestSale || 0) >= 100000000; } },
    { group: "exchange", id: "stonks", name: "Stonks", test: function (s) { return (stocksOf(s).worstSale || 0) >= 100000000; } },
    { group: "exchange", id: "bullish", name: "Bullish", test: function (s) { return (stocksOf(s).profit || 0) >= 1000000000; } },
    { group: "exchange", id: "bearish", name: "Bearish", test: function (s) { return (stocksOf(s).loss || 0) >= 1000000000; } },
    { group: "exchange", id: "diamond_hands", name: "Diamond Hands", test: function (s) { return (stocksOf(s).bestSale || 0) >= 1000000000; } },
    { group: "exchange", id: "stock_analyst", name: "Stock Analyst", test: function (s) { return (stocksOf(s).sales || 0) >= 50; } },

    /* racing.js: six race awards. */
    { group: "racing", id: "driving_elite", name: "Driving Elite", test: function (s) { return classAtLeastA(s); } },
    { group: "racing", id: "redline", name: "Redline", test: function (s) { return bestCarWins(s) >= 250; } },
    { group: "racing", id: "motorhead", name: "Motorhead", test: function (s) { return (racingOf(s).skill || 0) >= 10; } },
    { group: "racing", id: "wrecked", name: "Wrecked", test: function (s) { return (racingOf(s).crashes || 0) >= 1; } },
    { group: "racing", id: "checkered_past", name: "Checkered Past", test: function (s) { return (racingOf(s).wins || 0) >= 100; } },
    { group: "racing", id: "on_track", name: "On Track", test: function (s) { return (racingOf(s).points || 0) >= 2500; } },

    /* travel.js: six travel awards. */
    { group: "travel", id: "mile_high_club", name: "Mile High Club", test: function (s) { return travelOf(s).flights >= 100; } },
    { group: "travel", id: "cascado", name: "Cascado", test: function (s) { return travelOf(s).mexico >= 50; } },
    { group: "travel", id: "tourist", name: "Tourist", test: function (s) { return travelOf(s).airMs >= 7 * util.DAY; } },
    { group: "travel", id: "mule", name: "Mule", test: function (s) { return travelOf(s).imported >= 100; } },
    { group: "travel", id: "souvenir", name: "Souvenir", test: function (s) { return travelOf(s).souvenirs >= 1; } },
    { group: "travel", id: "international", name: "International", test: function (s) { return travelOf(s).abroadAttacks >= 100; } },

    /* events.js: five login-day awards. */
    { group: "events", id: "resolution", name: "Resolution", month: 1, day: 1 },
    { group: "events", id: "tornication", name: "Tornication", month: 2, day: 14 },
    { group: "events", id: "trick_or_treat", name: "Trick or Treat", month: 10, day: 31 },
    { group: "events", id: "torniversary", name: "Torniversary", month: 11, day: 15 },
    { group: "events", id: "christmas_in_torn", name: "Christmas in Torn", month: 12, day: 25 }
  ];

  var LEGACY_BY_ID = {}, LEGACY_GROUP = {};
  (function () {
    for (var i = 0; i < LEGACY.length; i++) {
      LEGACY_BY_ID[LEGACY[i].id] = LEGACY[i];
      if (!LEGACY_GROUP[LEGACY[i].group]) LEGACY_GROUP[LEGACY[i].group] = [];
      LEGACY_GROUP[LEGACY[i].group].push(LEGACY[i]);
    }
  })();

  function legacyFor(group) {
    return (LEGACY_GROUP[group] || []).map(function (a) {
      return { id: a.id, name: a.name, of: a.of, need: a.need, month: a.month, day: a.day };
    });
  }

  function resolve(args) {
    var s, rest;
    if (args[0] && typeof args[0] === "object" && args[0].player) {
      s = args[0];
      rest = Array.prototype.slice.call(args, 1);
    } else {
      s = RC.save && RC.save.state ? RC.save.state() : null;
      rest = Array.prototype.slice.call(args);
    }
    return { s: s, rest: rest };
  }

  function norm(s) {
    if (!s || !s.player) return null;
    var p = s.player;
    if (!p.counters || typeof p.counters !== "object" || Array.isArray(p.counters)) p.counters = {};
    if (!p.flags || typeof p.flags !== "object") {
      if (Array.isArray(p.flags)) {
        var m = {}, i;
        for (i = 0; i < p.flags.length; i++) m[p.flags[i]] = true;
        p.flags = m;
      } else p.flags = {};
    }
    if (!Array.isArray(p.awards)) p.awards = [];
    if (!p.awardDates || typeof p.awardDates !== "object" || Array.isArray(p.awardDates)) p.awardDates = {};
    if (!p.honourBar) p.honourBar = null;
    /* Keep every old id and add the matching table key once, so an old save
       never loses an award and never earns it a second time. */
    for (var old in LEGACY_TO_KEY) {
      if (p.awards.indexOf(old) !== -1) {
        var k = LEGACY_TO_KEY[old];
        if (BY_KEY[k] && p.awards.indexOf(k) === -1) p.awards.push(k);
      }
    }
    return p;
  }

  function hasRaw(p, key) { return p.awards.indexOf(key) !== -1; }

  function isEarned(s, id) {
    var p = norm(s);
    if (!p) return false;
    var key = String(id);
    if (BY_KEY[key]) {
      if (hasRaw(p, key)) return true;
      for (var old in LEGACY_TO_KEY) if (LEGACY_TO_KEY[old] === key && hasRaw(p, old)) return true;
      return false;
    }
    return hasRaw(p, key);
  }

  function findAward(id) {
    var key = String(id);
    if (BY_KEY[key]) return BY_KEY[key];
    if (/^\d+$/.test(key)) return BY_KEY["h" + key] || BY_KEY["m" + key] || null;
    if (/^h\d+$/.test(key)) return BY_KEY[key] || null;
    if (/^m\d+$/.test(key)) return BY_KEY[key] || null;
    return null;
  }

  function stampMedalDate(p, key, at) {
    if (!p || !key) return;
    var a = BY_KEY[key];
    if (!a || a.kind !== "medal") return;
    if (!p.awardDates || typeof p.awardDates !== "object" || Array.isArray(p.awardDates)) p.awardDates = {};
    if (Number(p.awardDates[key]) > 0) return;
    var when = Number(at);
    if (!(when > 0)) when = Number(RC.env.now()) || 0;
    if (when > 0) p.awardDates[key] = when;
  }

  function grant(s, award, sourceId, at) {
    var p = norm(s);
    if (!p || !award) return false;
    var key = award.key || sourceId;
    if (!key || hasRaw(p, key)) return false;
    p.awards.push(key);
    if (award.kind === "medal") {
      p.merits = (Number(p.merits) || 0) + 1;
      stampMedalDate(p, key, at);
    }
    /* awards.total is a data counter too: count each new key once. */
    var totalKey = "awards.total";
    if (key !== totalKey) {
      p.counters[totalKey] = (Number(p.counters[totalKey]) || 0) + 1;
      checkIndexed(s, counterIds(totalKey));
    }
    return true;
  }

  function counterIds(key) { return COUNTER_INDEX[key] || []; }
  function flagIds(key) { return FLAG_INDEX[key] || []; }

  function conditionMet(s, a, at) {
    var p = norm(s), c = a && a.condition;
    if (!p || !c) return false;
    if (c.type === "counter" || c.type === "set") {
      return (Number(p.counters[c.counter]) || 0) >= (Number(c.need) || 0);
    }
    if (c.type === "flag") return !!p.flags[c.flag];
    if (c.type === "date") {
      var when = at == null ? RC.env.now() : at;
      var d = new Date(when);
      return d.getUTCMonth() + 1 === Number(c.month) && d.getUTCDate() === Number(c.day);
    }
    return false;
  }

  function checkAwardKey(s, key, at, out) {
    var a = BY_KEY[key];
    if (!a || !a.condition) return false;
    var p = norm(s);
    if (isEarned(s, key)) return false;
    if (!conditionMet(s, a, at)) return false;
    if (!grant(s, a, key, at)) return false;
    if (out) out.push(key);
    return true;
  }

  function checkIndexed(s, keys) {
    var out = [], i;
    for (i = 0; i < keys.length; i++) checkAwardKey(s, keys[i], null, out);
    return out;
  }

  function bump() {
    var r = resolve(arguments), s = r.s, key = r.rest[0], n = r.rest[1];
    var p = norm(s);
    if (!p || key == null) return [];
    n = n == null ? 1 : Number(n);
    if (!isFinite(n)) n = 1;
    p.counters[key] = (Number(p.counters[key]) || 0) + n;
    return checkIndexed(s, counterIds(key));
  }

  function raise() {
    var r = resolve(arguments), s = r.s, key = r.rest[0];
    var p = norm(s);
    if (!p || key == null) return [];
    p.flags[key] = true;
    return checkIndexed(s, flagIds(key));
  }

  function check() {
    var r = resolve(arguments), s = r.s, id = r.rest[0];
    var p = norm(s);
    if (!p) return false;
    var key = String(id);
    if (!BY_KEY[key] && /^\d+$/.test(key)) {
      var k = BY_KIND_ID["honour:" + key] ? "h" + key : (BY_KIND_ID["medal:" + key] ? "m" + key : null);
      if (k) key = k;
    }
    var out = [];
    if (BY_KEY[key]) return checkAwardKey(s, key, null, out);
    /* A legacy old id checks its own condition through the same engine. */
    var leg = LEGACY_BY_ID[key];
    if (leg && !hasRaw(p, key) && leg.test && leg.test(s)) {
      p.awards.push(key);
      if (LEGACY_TO_KEY[key] && BY_KEY[LEGACY_TO_KEY[key]] && !hasRaw(p, LEGACY_TO_KEY[key])) {
        p.awards.push(LEGACY_TO_KEY[key]);
      }
      return true;
    }
    return false;
  }

  function dayKey(at) {
    var d = new Date(at);
    return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1) + "-" + d.getUTCDate();
  }

  function checkDates() {
    var r = resolve(arguments), s = r.s, at = r.rest[0];
    var p = norm(s);
    if (!p) return [];
    at = at == null ? RC.env.now() : at;
    var day = dayKey(at);
    if (p.dateAwardDay === day) return [];
    p.dateAwardDay = day;
    var out = [], i;
    for (i = 0; i < DATE_AWARDS.length; i++) {
      var a = DATE_AWARDS[i];
      if (conditionMet(s, a, at) && !isEarned(s, a.key)) {
        if (grant(s, a, a.key, at)) out.push(a.key);
      }
    }
    /* The five old login awards ride the same daily check. */
    for (i = 0; i < LEGACY_GROUP.events.length; i++) {
      var L = LEGACY_GROUP.events[i];
      var d = new Date(at);
      if (d.getUTCMonth() + 1 === L.month && d.getUTCDate() === L.day && !hasRaw(p, L.id)) {
        p.awards.push(L.id);
        if (LEGACY_TO_KEY[L.id] && BY_KEY[LEGACY_TO_KEY[L.id]] && !hasRaw(p, LEGACY_TO_KEY[L.id])) {
          p.awards.push(LEGACY_TO_KEY[L.id]);
        }
        out.push(L.id);
      }
    }
    return out;
  }

  /* legacyCheck(s, group): grant any old award in that group whose old
     condition is met. Returns the old ids, as the old modules did. */
  function legacyCheck() {
    var r = resolve(arguments), s = r.s, group = r.rest[0];
    var p = norm(s);
    if (!p) return [];
    var list = group ? (LEGACY_GROUP[group] || []) : LEGACY.filter(function (a) { return !a.month; });
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (a.month || hasRaw(p, a.id)) continue;
      if (a.test && a.test(s)) {
        p.awards.push(a.id);
        if (LEGACY_TO_KEY[a.id] && BY_KEY[LEGACY_TO_KEY[a.id]] && !hasRaw(p, LEGACY_TO_KEY[a.id])) {
          p.awards.push(LEGACY_TO_KEY[a.id]);
        }
        out.push(a.id);
      }
    }
    return out;
  }

  function legacyCheckDates() {
    var r = resolve(arguments), s = r.s, at = r.rest[0];
    var p = norm(s);
    if (!p) return [];
    at = at == null ? RC.env.now() : at;
    var d = new Date(at), out = [];
    for (var i = 0; i < LEGACY_GROUP.events.length; i++) {
      var a = LEGACY_GROUP.events[i];
      if (d.getUTCMonth() + 1 !== a.month || d.getUTCDate() !== a.day) continue;
      if (hasRaw(p, a.id)) continue;
      p.awards.push(a.id);
      if (LEGACY_TO_KEY[a.id] && BY_KEY[LEGACY_TO_KEY[a.id]] && !hasRaw(p, LEGACY_TO_KEY[a.id])) {
        p.awards.push(LEGACY_TO_KEY[a.id]);
      }
      out.push(a.id);
    }
    return out;
  }

  function conditionText(a) {
    if (!a) return "";
    if (a.description) return a.description;
    var c = a.condition;
    if (!c) return "Not earnable";
    if (c.type === "date") return "Login on " + c.month + "/" + c.day;
    return c.type + " " + (c.counter || c.flag || "") + " " + (c.need != null ? c.need : "");
  }

  function migrateAwards(s) {
    var p = norm(s);
    if (!p) return s;
    /* Keep every old id; add the new table key it maps to so nothing is
       granted a second time. */
    for (var old in LEGACY_TO_KEY) {
      if (hasRaw(p, old)) {
        var k = LEGACY_TO_KEY[old];
        if (BY_KEY[k] && !hasRaw(p, k)) p.awards.push(k);
      }
    }
    if (p.honourBar == null) p.honourBar = null;
    /* An earned medal with no stored date is stamped once on load with the
       load time, so the profile never writes a date and never leaves it blank. */
    var at = Number(RC.env.now()) || Number(s.lastTick) || 0;
    for (var i = 0; i < MEDALS.length; i++) {
      var mk = MEDALS[i].key;
      if (hasRaw(p, mk)) stampMedalDate(p, mk, at);
    }
    checkDates(s);
    return s;
  }

  RC.save.onInit(function (s) { migrateAwards(s); });
  RC.save.onMigrate(function (s) { migrateAwards(s); });

  RC.awards = {
    HONOURS: HONOURS,
    MEDALS: MEDALS,
    ALL: ALL,
    COUNTER_INDEX: COUNTER_INDEX,
    FLAG_INDEX: FLAG_INDEX,
    LEGACY: LEGACY,
    LEGACY_TO_KEY: LEGACY_TO_KEY,
    keyOf: keyOf,
    byKey: function (key) { return BY_KEY[String(key)] || findAward(key); },
    byId: function (kind, id) { return BY_KIND_ID[kind + ":" + id] || null; },
    isEarned: isEarned,
    has: isEarned,
    bump: bump,
    raise: raise,
    check: check,
    checkDates: checkDates,
    legacyCheck: legacyCheck,
    legacyCheckDates: legacyCheckDates,
    legacyFor: legacyFor,
    conditionText: conditionText,
    migrate: migrateAwards
  };
})(typeof window !== "undefined" ? window : globalThis);
