/* M13 - systems/crimes.js
 *
 * Crimes 2.0: the thirteen crimes, their approaches, per-crime skill, odds,
 * rewards, counters, jobs, territory, audiences, live pickpocket targets,
 * scamming, card skimming, cracking, forgery and the Criminal Record data.
 *
 * Owns:  CATEGORIES, CRIMES, CRIT_FAIL, CHAIN_STEP, crimeById, subcrimeFor,
 *        approachOdds, successChance, critFailChance, progressionBonus,
 *        chainMultiplier, jailMinutes, rollsChance, requirementMet,
 *        crimeGate, gateText, attempt, nerveCost, pageNerveCost,
 *        attemptPhrase, crimeStatsOf, crimeSkillOf, crimeTotals, hubProgress,
 *        livePickpockets, crimeBadges, syncJobs, the "crime" and
 *        "crimeInquire" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.items, RC.crimeData, RC.events,
 *        RC.save, RC.education.
 * Exposes: RC.crimes.
 *
 * Issue #130 numbers:
 *   - Per-approach base odds, cash ranges, item tables, jail ranges and gates
 *     live in systems/crime_data.js beside the wiki tables. Where a capture or
 *     the wiki gives a seed, the table says so; the rest is ours.
 *   - Torn's wiki: https://wiki.torn.com/wiki/Crimes
 *   - Critical fail jail ranges from issue #130 section 2.5 (wiki where
 *     published). Forgery and Scamming never jail; a Forgery critical fail
 *     loses a project step.
 *   - Torn publishes no formula for its live odds, so the drift below is ours:
 *     up to four points either way, seeded from the save's clock.
 *   - XP is kept on the save for the existing screens but no crime screen
 *     prints it.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;
  var M = RC.crimeMechanics;
  if (!M) throw new Error("crime_mechanics.js must load before crimes.js");
  var MIN = 60 * 1000;

  var BASE_SUCCESS = 0.55;
  var CRIT_FAIL = 0.06;
  var CHAIN_STEP = 0.02;
  var CHAIN_MAX = 0.50;
  var DEMORALISED = 0.35;
  var DEMORALISE_DECAY = 0.10;

  var CATEGORIES = ["Vandalism", "Theft", "Counterfeiting", "Fraud", "Illicit Services", "Cybercrime",
    "Extortion", "Illegal Production"];

  /* Issue #148: the one catalogue (13 crimes, 356 sub-crimes, all nerve,
     money, jail, requirement, difficulty and base-odds figures) lives in
     systems/crime_mechanics.js. Nothing here duplicates it. */
  var CRIMES = M.CRIMES;

  /* Issue #141: exact slugs used by the routes, and the six banner stage
     bands. The band rule is stage = clamp(1,6,1+floor((level-1)/17)). */
  var CRIME_SLUGS = { search_for_cash: "searchforcash", bootlegging: "bootlegging", graffiti: "graffiti",
    shoplifting: "shoplifting", pickpocketing: "pickpocketing", card_skimming: "cardskimming",
    burglary: "burglary", hustling: "hustling", disposal: "disposal", cracking: "cracking",
    forgery: "forgery", scamming: "scamming", arson: "arson" };
  var STAGE_BANDS = [{ stage: 1, min: 1, max: 17 }, { stage: 2, min: 18, max: 34 },
    { stage: 3, min: 35, max: 51 }, { stage: 4, min: 52, max: 68 },
    { stage: 5, min: 69, max: 85 }, { stage: 6, min: 86, max: 100 }];
  function stageFor(level) {
    level = Math.max(1, Math.min(100, Number(level) || 1));
    return Math.max(1, Math.min(6, 1 + Math.floor((level - 1) / 17)));
  }

  /* Issue #142 item 4 / #143 item 1: one dense weekday for every Search for
     Cash location. The six locations in the crime's own order each take the
     next weekday from Monday (Trash Monday, Subway Tuesday, Junkyard
     Wednesday, Beach Thursday, Cemetery Friday, Fountain Saturday). The
     strip reads this function; it never computes its own days. */
  var SEARCH_DENSE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function searchDenseDay(s, crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime || crime.id !== "search_for_cash") return null;
    var idx = subIndexFor(crime, sub);
    var day = SEARCH_DENSE_DAYS[idx] || null;
    return day ? { day: day, index: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].indexOf(day) } : null;
  }

  var BY_ID = {};
  (function () { for (var i = 0; i < CRIMES.length; i++) BY_ID[CRIMES[i].id] = CRIMES[i]; })();

  /* Issue #136: pickpocketing target vocabulary. UNVERIFIED: Torn's server
     picks the names, build words, activity words and height and weight pools;
     no client table exists. The 22 names are the wiki's target types (the same
     order as the pickpocketing approaches); the rest are the words seen on
     Torn's page and the wiki. */
  var TARGET_TYPES = (function () {
    var c = crimeById("pickpocketing");
    if (!c) return [];
    return c.subcrimes.map(function (x) {
      return String(x.name || "").replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
    });
  })();
  var TARGET_BUILDS = ["Skinny", "Average", "Muscular"];
  var TARGET_ACTIVITIES = ["Walking", "On Phone", "Loitering", "Soliciting", "Stumbling", "Jogging", "Listening to music"];
  var TARGET_POS = ["18% 22%", "45% 30%", "70% 25%", "30% 55%", "58% 50%", "82% 45%", "12% 70%", "48% 72%", "74% 66%"];
  var TARGET_LOST_HOLD = 2000;

  function data() { return RC.crimeData || {}; }
  function nowMs() { return RC.env.now(); }

  /* Clock text for the Shoplifting banner, from the same pinned clock. */
  function formatClock(at) {
    var d = new Date(at == null ? RC.env.now() : at);
    function p2(x) { return (x < 10 ? "0" : "") + x; }
    return p2(d.getDate()) + "/" + p2(d.getMonth() + 1) + "/" + d.getFullYear() + ", " +
      p2(d.getHours()) + ":" + p2(d.getMinutes()) + ":" + p2(d.getSeconds());
  }
  function formatJailDay(ts) {
    if (!(Number(ts) > 0)) return "N/A";
    var d = new Date(Number(ts));
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(-2);
  }

  function crimeById(id) { return BY_ID[id] || null; }

  function emptyStats() { return { s: 0, f: 0, c: 0, attempts: 0 }; }

  /* Issue #130 section 3: one place that shapes every crime slice a save can
     hold. It is idempotent and runs on new games and on every load. */
  function ensureCrimes(s) {
    if (!s || !s.player) return s;
    var p = s.player;
    p.crimeSkillBy = p.crimeSkillBy && typeof p.crimeSkillBy === "object" ? p.crimeSkillBy : {};
    var oldSkill = Number(p.crimeSkill) || 0;
    var haveAny = Object.keys(p.crimeSkillBy).length > 0;
    p.crimeXpBy = p.crimeXpBy && typeof p.crimeXpBy === "object" ? p.crimeXpBy : {};
    for (var i = 0; i < CRIMES.length; i++) {
      var id = CRIMES[i].id;
      if (typeof p.crimeSkillBy[id] !== "number") p.crimeSkillBy[id] = haveAny ? 0 : oldSkill;
      if (typeof p.crimeXpBy[id] !== "number") p.crimeXpBy[id] = M.xpForLevel(Math.floor(Number(p.crimeSkillBy[id]) || 0));
    }
    var sum = 0;
    for (i = 0; i < CRIMES.length; i++) sum += Number(p.crimeSkillBy[CRIMES[i].id]) || 0;
    p.crimeSkill = Math.round((sum / CRIMES.length) * 100) / 100;

    p.crimeStats = p.crimeStats && typeof p.crimeStats === "object" ? p.crimeStats : {};
    p.crimeUniques = p.crimeUniques && typeof p.crimeUniques === "object" ? p.crimeUniques : {};
    p.crimeApproach = p.crimeApproach && typeof p.crimeApproach === "object" ? p.crimeApproach : {};
    p.crimeLedger = p.crimeLedger && typeof p.crimeLedger === "object" ? p.crimeLedger : {};
    for (i = 0; i < CRIMES.length; i++) {
      id = CRIMES[i].id;
      if (!p.crimeStats[id]) p.crimeStats[id] = emptyStats();
      else {
        var st = p.crimeStats[id];
        st.s = Number(st.s) || 0; st.f = Number(st.f) || 0; st.c = Number(st.c) || 0; st.attempts = Number(st.attempts) || 0;
      }
      if (!p.crimeUniques[id]) p.crimeUniques[id] = {};
      if (!p.crimeApproach[id]) p.crimeApproach[id] = {};
      if (!p.crimeLedger[id]) p.crimeLedger[id] = { cash: 0, items: 0 };
    }
    p.crimeJobs = Array.isArray(p.crimeJobs) ? p.crimeJobs : [];
    p.crimeTargets = Array.isArray(p.crimeTargets) ? p.crimeTargets : [];
    p.crimeTargetSeq = Number(p.crimeTargetSeq) || 0;
    p.crimeStock = p.crimeStock && typeof p.crimeStock === "object" ? p.crimeStock : {};
    p.crimeStore = p.crimeStore && typeof p.crimeStore === "object" ? p.crimeStore : { open: false, takings: 0 };
    p.crimeSites = Array.isArray(p.crimeSites) ? p.crimeSites : [];
    p.crimeAddresses = Number(p.crimeAddresses) || 0;
    if (!Array.isArray(p.crimeWaste)) p.crimeWaste = [2, 2, 3, 1, 0];
    if (!p.graffiti || typeof p.graffiti !== "object") p.graffiti = {};
    var graff = crimeById("graffiti");
    for (i = 0; graff && i < graff.subcrimes.length; i++) {
      var dn = graff.subcrimes[i].name;
      if (!p.graffiti[dn]) p.graffiti[dn] = { tags: 0, rep: 0 };
    }
    if (!p.hustle || typeof p.hustle !== "object") p.hustle = { audience: 0, until: 0 };
    p.hustle.audience = Number(p.hustle.audience) || 0;
    p.hustle.until = Number(p.hustle.until) || 0;
    if (!p.forgery || typeof p.forgery !== "object") p.forgery = { project: null, step: 0, steps: 3 };
    p.forgery.step = Number(p.forgery.step) || 0;
    p.forgery.steps = Number(p.forgery.steps) || 3;
    if (!p.jailRecord || typeof p.jailRecord !== "object") p.jailRecord = { last: 0, count: 0, prints: 0 };
    p.jailRecord.last = Number(p.jailRecord.last) || 0;
    p.jailRecord.count = Number(p.jailRecord.count) || 0;
    p.jailRecord.prints = Math.min(10, Number(p.jailRecord.prints) || 0);
    /* Sticky Fingers reads the awards counter crimeWins; keep it in step with
       the legacy stats.crimeWins figure on old saves. */
    if (!p.counters || typeof p.counters !== "object") p.counters = {};
    var legacyWins = Number(p.stats && p.stats.crimeWins) || 0;
    if (!(Number(p.counters.crimeWins) >= legacyWins)) p.counters.crimeWins = legacyWins;
    return s;
  }

  if (RC.save && RC.save.onInit) RC.save.onInit(ensureCrimes);
  if (RC.save && RC.save.onMigrate) RC.save.onMigrate(ensureCrimes);

  function canonicalCrime(crime) {
    if (typeof crime === "string") return crimeById(crime);
    if (!crime) return null;
    if (!crime.subcrimes && crime.id && BY_ID[crime.id]) return BY_ID[crime.id];
    return crime;
  }

  function subIndexFor(crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime) return 0;
    if (typeof sub === "number" && isFinite(sub)) return Math.max(0, Math.min(crime.subcrimes.length - 1, Math.floor(sub)));
    if (sub && typeof sub === "object") {
      for (var i = 0; i < crime.subcrimes.length; i++) if (crime.subcrimes[i] === sub || crime.subcrimes[i].name === sub.name) return i;
      if (typeof sub.index === "number") return sub.index;
    }
    if (sub === "" || sub == null) return 0;
    return 0;
  }

  function subcrimeFor(crime, index) {
    if (!crime) return null;
    var subs = crime.subcrimes || [];
    if (index == null) return subs[0] || null;
    return subs[index] || null;
  }

  function crimeSkillOf(s, crimeId) {
    if (!s || !s.player) return 0;
    ensureCrimes(s);
    return Number(s.player.crimeSkillBy[crimeId]) || 0;
  }

  function setCrimeSkill(s, crimeId, value) {
    ensureCrimes(s);
    s.player.crimeSkillBy[crimeId] = Math.round(Math.max(0, Math.min(100, value)) * 100) / 100;
    var sum = 0;
    for (var i = 0; i < CRIMES.length; i++) sum += Number(s.player.crimeSkillBy[CRIMES[i].id]) || 0;
    s.player.crimeSkill = Math.round((sum / CRIMES.length) * 100) / 100;
  }

  function branchCut(s, key) {
    var api = RC.faction;
    var mods = api && typeof api.branchMods === "function" ? api.branchMods(s) : {};
    return mods[key] || 0;
  }

  /* Crime Progression: every source adds, never multiplies. The crime's own
     enhancer is the one listed in crime_data.ENHANCERS. */
  function progressionBonus(s, crime) {
    var total = util.bonus(s, "crime");
    if (crime) {
      var enh = (data().ENHANCERS && data().ENHANCERS[crime.id]) || String(crime.enhancer || "").replace(/^'|'$/g, "");
      if (enh && s.player.enhancers && s.player.enhancers[enh]) total += 0.05;
    }
    return total;
  }

  function chainMultiplier(s) {
    return Math.min(CHAIN_MAX, CHAIN_STEP * (s.player.crimeChain || 0));
  }

  function hashText(str) {
    var h = 2166136261;
    str = String(str == null ? "" : str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  /* Ours: up to 4 points either way, seeded from the save's clock so the
     figure can move between visits as Torn's does. */
  function driftFor(s, crime, idx) {
    var now = nowMs();
    var seed = Math.floor(now / (5 * MIN)) + ":" + (s.player && s.player.id || "p") + ":" + crime.id + ":" + idx;
    var unit = (hashText(seed) % 10001) / 10000;
    return (unit - 0.5) * 0.08;
  }

  function subFor(crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime) return null;
    if (sub && typeof sub === "object" && sub.name) return sub;
    return subcrimeFor(crime, subIndexFor(crime, sub));
  }

  /* Issue #148: every success figure is read through the one OURS block. */
  function approachOdds(s, crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime) throw new util.Fail("There is no such crime.");
    ensureCrimes(s);
    var chosen = subFor(crime, sub);
    if (!chosen) throw new util.Fail("That subcrime does not exist.");
    return M.successChance(crime, chosen, crimeSkillOf(s, crime.id), chosen.baseOdds);
  }

  function successChance(s, crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime) return 0;
    return approachOdds(s, crime, sub);
  }

  function critFailChance(s) {
    var p = CRIT_FAIL - (Number(s.player.crimeSkill) || 0) / 5000;
    return util.clamp(p, 0.01, CRIT_FAIL);
  }

  function slugify(name) {
    return String(name || "").toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  function normName(v) { return String(v == null ? "" : v).trim().toLowerCase(); }

  function invCount(s, id) {
    try { return RC.items && RC.items.invCount ? RC.items.invCount(s, id) : 0; } catch (e) { return 0; }
  }

  function hasComputer(s) {
    var ids = ["personal_computer", "laptop", "gold_laptop"];
    for (var i = 0; i < ids.length; i++) if (invCount(s, ids[i]) > 0) return true;
    return false;
  }

  function hasItem(s, name) {
    var raw = String(name == null ? "" : name), n = normName(raw);
    if (!n) return true;
    if (n === "computer" || n === "personal computer" || n === "laptop" || n === "gold laptop" ||
        n === "personal computer or laptop") return hasComputer(s);
    if (n === "blank dvds") return invCount(s, "blank_dvds") > 0;
    if (n === "card skimmer") return invCount(s, "card_skimmer") > 0;
    if (n === "spy camera") return invCount(s, "spy_camera") > 0;
    if (n === "card details") {
      var details = 0, sites = (s.player && s.player.crimeSites) || [];
      for (var di = 0; di < sites.length; di++) details += Number(sites[di].details) || 0;
      return details > 0;
    }
    if (invCount(s, slugify(raw)) > 0) return true;
    var enh = s.player && s.player.enhancers;
    if (enh) {
      if (enh[raw]) return true;
      for (var k in enh) if (Object.prototype.hasOwnProperty.call(enh, k) && normName(k) === n && enh[k]) return true;
    }
    return false;
  }

  function hasCourse(s, name) {
    var want = normName(name);
    if (!want) return true;
    var list = ((s.player && s.player.courses) || []).map(normName);
    var code = (want.match(/^[a-z]{2,4}\d{3,4}/) || [])[0] || "";
    if (want.indexOf("introduction to computing") >= 0) code = "cmt1520";
    for (var i = 0; i < list.length; i++) {
      if (list[i] === want || (code && list[i].indexOf(code) >= 0)) return true;
    }
    return false;
  }

  function hasCrew(s) {
    var p = s && s.player || {};
    return !!(p.crew || p.crewId || p.factionId || p.faction);
  }

  function itemListText(items) {
    if (!items || !items.length) return "";
    if (items.length === 1) return items[0];
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  /* Requirements come from the per-subcrime `requirement` field in
     crime_mechanics.js (item / crimeLevel / all / state / none / null). */
  function requirementIssue(s, crime, sub) {
    var req = sub && sub.requirement;
    if (!req) return "";
    if (req.type === "none" || req.type === "state") return "";
    if (req.type === "item") {
      var miss = [];
      for (var i = 0; i < (req.items || []).length; i++) if (!hasItem(s, req.items[i])) miss.push(req.items[i]);
      if (!miss.length) return "";
      return "You don't have the required item" + (miss.length > 1 ? "s" : "") + ": " + itemListText(miss);
    }
    if (req.type === "crimeLevel") {
      if (crimeSkillOf(s, crime.id) < Number(req.value)) return "Requires crime level " + req.value;
      return "";
    }
    if (req.type === "all") {
      if (req.level != null && crimeSkillOf(s, crime.id) < Number(req.level)) return "Requires crime level " + req.level;
      var missing = [];
      for (var j = 0; j < (req.items || []).length; j++) if (!hasItem(s, req.items[j])) missing.push(req.items[j]);
      if (missing.length) return "You don't have the required item" + (missing.length > 1 ? "s" : "") + ": " + itemListText(missing);
      for (var e = 0; e < (req.education || []).length; e++) {
        if (!hasCourse(s, req.education[e])) return "Requires completion of " + req.education[e];
      }
      if (req.crew && !hasCrew(s)) return "Requires a crew";
      return "";
    }
    return "";
  }

  function gateFor(crime, idx) { return null; }
  function gateText(g) {
    if (!g) return "";
    if (g.type === "item") return requirementIssue({ player: {} }, { id: "" }, { requirement: g });
    if (g.type === "crimeLevel") return "Requires crime level " + g.value;
    return "";
  }
  function dayName(ts) {
    var d = new Date(ts);
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getUTCDay()];
  }

  function gateMet(s, crime, sub) {
    if (!crime) return true;
    ensureCrimes(s);
    var chosen = subFor(crime, sub);
    if (!chosen) return true;
    return !requirementIssue(s, crime, chosen);
  }

  function crimeGate(s, crime, sub, ws) {
    crime = canonicalCrime(crime);
    if (!crime) return "";
    ensureCrimes(s);
    var chosen = subFor(crime, sub);
    if (!chosen) return "";
    var issue = requirementIssue(s, crime, chosen);
    if (issue) return issue;
    if (crime.id === "shoplifting") {
      var closed = (data().CRIME_UI && data().CRIME_UI.closedShops) || [];
      if (closed.indexOf(chosen.name) >= 0) return "This shop is closed today";
    }
    if (crime.id === "bootlegging") {
      if (chosen.name === "Online Store" && !(s.player.crimeStore && s.player.crimeStore.open)) return "You do not have an online store yet";
      if (chosen.name === "Sell Counterfeit DVDs") {
        var stockN = 0, stMap = (s.player && s.player.crimeStock) || {};
        for (var sk in stMap) if (Object.prototype.hasOwnProperty.call(stMap, sk)) stockN += Number(stMap[sk]) || 0;
        if (stockN <= 0) return "You have no counterfeit DVDs to sell";
      }
    }
    if (crime.id === "card_skimming" && chosen.name === "Sell Card Details") {
      var details = 0, sites = (s.player && s.player.crimeSites) || [];
      for (var di = 0; di < sites.length; di++) details += Number(sites[di].details) || 0;
      if (details <= 0) return "You haven't collected any card details to sell";
    }
    if (crime.id === "hustling" && chosen.game) {
      if ((s.player.hustle.audience || 0) <= 0 || (s.player.hustle.until || 0) <= nowMs()) return "No audience";
    }
    return "";
  }

  function requirementMet(s, sub, crime) {
    if (crime) return gateMet(s, crime, sub);
    if (!sub) return true;
    var c = crimeById(sub.crime || "");
    if (c) return !requirementIssue(s, c, sub);
    if (!sub.requirement) return true;
    return !requirementIssue(s, c || { id: sub.crime || "" }, sub);
  }

  function nerveCost(crime, sub) {
    crime = canonicalCrime(crime);
    var chosen = subFor(crime, sub);
    if (chosen && typeof chosen.nerve === "number") return chosen.nerve;
    return 0;
  }

  function pageNerveCost(crime) {
    if (!crime) return 0;
    return nerveCost(crime, subcrimeFor(crime, null));
  }

  function attemptPhrase(crime, sub) {
    var name = sub && sub.name ? sub.name : "";
    if (crime.id === "search_for_cash") {
      var the = /^search\s+the/i.test(name);
      var place = name.replace(/^search\s+(the\s+)?/i, "").toLowerCase();
      return "searching " + (the ? "the " : "") + place;
    }
    if (crime.id === "shoplifting") return "shoplifting from " + name;
    if (crime.id === "pickpocketing") return "pickpocketing " + name;
    if (crime.id === "graffiti") return "graffiti on " + name;
    if (crime.id === "scamming" && sub && sub.name === "Email Farming") return "farming email addresses";
    if (crime.id === "scamming" && sub && name.indexOf("Spam : ") === 0) return "launching a spam wave";
    return crime.name.toLowerCase() + (name ? " at " + name : "");
  }

  function logger(s, crime) { return crime.category === "Theft" ? "theft" : "crime"; }

  function crimeStatsOf(s, id) {
    ensureCrimes(s);
    return s.player.crimeStats[id] || (s.player.crimeStats[id] = emptyStats());
  }

  function approachStatsOf(s, id, idx) {
    ensureCrimes(s);
    var map = s.player.crimeApproach[id] || (s.player.crimeApproach[id] = {});
    if (!map[idx]) map[idx] = { attempts: 0, won: 0, lost: 0 };
    return map[idx];
  }

  function crimeTotals(s, id) {
    ensureCrimes(s);
    return s.player.crimeLedger[id] || (s.player.crimeLedger[id] = { cash: 0, items: 0 });
  }

  function uniqueSeen(s, id) {
    ensureCrimes(s);
    return Object.keys(s.player.crimeUniques[id] || {}).length;
  }

  function hubProgress(s, crime) {
    if (!crime) return 0;
    var total = crime.uniqueOutcomes || (crime.subcrimes || []).length || 1;
    return Math.max(0, Math.min(1, uniqueSeen(s, crime.id) / total));
  }

  function rollsChance(crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime) return false;
    var id = crime.id;
    return id === "search_for_cash" || id === "graffiti" || id === "shoplifting" ||
      id === "pickpocketing" || id === "arson";
  }

  function jailMinutes(crime, sub, rnd) {
    crime = canonicalCrime(crime);
    if (!crime) return 0;
    var chosen = subFor(crime, sub);
    if (!chosen) return 0;
    var lo = chosen.jailMin, hi = chosen.jailMax;
    if (lo == null && hi == null) return 0;
    if (lo == null) lo = 0;
    if (hi == null) hi = lo;
    if (!(hi > 0)) return 0;
    var dice = rnd || RC.env.rnd;
    if (hi <= lo) return lo;
    return lo + Math.floor(dice() * (hi - lo + 1));
  }

  function completeJob(s, job, now) {
    ensureCrimes(s);
    s.player.crimeStock[job.genre] = (Number(s.player.crimeStock[job.genre]) || 0) + (job.count || 0);
    if (RC.events && RC.events.append) {
      RC.events.append(s, "crime", "Your " + job.count + " " + job.genre + " DVDs finished copying.", { at: now, data: { crime: "bootlegging" } });
    }
    return s.player.crimeStock[job.genre];
  }

  function syncJobs(s, at) {
    if (!s || !s.player) return 0;
    ensureCrimes(s);
    var now = typeof at === "number" ? at : nowMs();
    var jobs = s.player.crimeJobs, done = 0;
    for (var i = 0; i < jobs.length; i++) {
      var job = jobs[i];
      if (!job || job.finishes == null) continue;
      if (job.finishes <= now) {
        completeJob(s, job, now);
        jobs.splice(i, 1);
        i--; done++;
      }
    }
    return done;
  }
  if (RC.clock && RC.clock.onTick) RC.clock.onTick(function (s, dt, now) { syncJobs(s, typeof now === "number" ? now : nowMs()); });

  function stashItem(s, row, qty, ledger) {
    var id = slugify(row.name);
    try { if (RC.items && RC.items.invAdd) RC.items.invAdd(s, id, qty); else throw 0; }
    catch (e) {
      s.player.inventory = s.player.inventory || [];
      s.player.inventory.push({ id: id, qty: qty, at: nowMs(), rowId: (RC.env.newId ? RC.env.newId("row") : "row" + Math.round(nowMs())) });
    }
    ledger.items += qty;
    return id;
  }

  function addCash(s, amount, crime) {
    if (!(amount > 0)) return 0;
    s.player.cash = (Number(s.player.cash) || 0) + amount;
    s.places = s.places || {};
    s.places.crimeEarnings = (Number(s.places.crimeEarnings) || 0) + amount;
    var ledger = crimeTotals(s, crime.id);
    ledger.cash += amount;
    if (RC.awards) RC.awards.bump(s, "money.earned", amount);
    return amount;
  }

  function logLine(s, crime, text, extra) {
    if (RC.events && RC.events.append) {
      RC.events.append(s, logger(s, crime), text, Object.assign({ data: { crime: crime.id } }, extra || {}));
    }
  }

  function pickItemReward(s, crime, idx, ledger, dice) {
    var table = data().APPROACH_ITEMS || {};
    var row = table[crime.id];
    var items = row && row[idx];
    if (!items || !items.length) return null;
    if (dice() >= 0.35) return null;
    var pick = items[Math.floor(dice() * items.length) % items.length];
    if (!pick || !pick.name) return null;
    var qty = Math.max(1, Number(pick.qty) || 1);
    stashItem(s, pick, qty, ledger);
    return { name: pick.name, qty: qty };
  }

  function randomCash(range, dice) {
    if (!range) return 0;
    var min = Number(range[0]) || 0, max = Number(range[1]) || 0;
    if (max <= 0) return 0;
    if (max <= min) return min;
    return min + Math.floor(dice() * (max - min + 1));
  }

  function recordJail(s, at) {
    ensureCrimes(s);
    s.player.jailSince = at;
    s.player.jailRecord.last = at;
    s.player.jailRecord.count = (s.player.jailRecord.count || 0) + 1;
    if (s.player.jailRecord.prints < 10) s.player.jailRecord.prints++;
    s.player.stats = s.player.stats || {};
    s.player.stats.jailed = (s.player.stats.jailed || 0) + 1;
  }

  /* One attempt. Success pays the approach's own range and item table, Fail
     costs only the nerve, Critical Fail applies the crime's own result. */
  function attempt(s, crimeId, subIndex, rnd) {
    var body = null;
    if (crimeId && typeof crimeId === "object") {
      body = crimeId;
      rnd = subIndex;
      subIndex = body.sub;
      crimeId = body.crime || body.id || body.crimeId;
    }
    if (subIndex === "") subIndex = undefined;
    var dice = rnd && typeof rnd === "function" ? rnd : RC.env.rnd;
    var crime = crimeById(crimeId);
    if (!crime) throw new util.Fail("There is no such crime.");
    ensureCrimes(s);
    var pl = s.player;
    var extra = body || {};
    var idx = subIndexFor(crime, subIndex);
    var sub = subcrimeFor(crime, idx);
    if (typeof subIndex === "string" && subIndex) {
      for (var sni = 0; sni < crime.subcrimes.length; sni++) {
        if (normName(crime.subcrimes[sni].name) === normName(subIndex)) { idx = sni; sub = crime.subcrimes[sni]; break; }
      }
    }
    if (crime.id === "scamming" && extra.template) {
      var wave = null, waveIdx = -1;
      for (var si0 = 0; si0 < crime.subcrimes.length; si0++) {
        var cand = crime.subcrimes[si0];
        if (cand.name.indexOf("Spam : ") === 0 && normName(cand.scamType) === normName(extra.template)) { wave = cand; waveIdx = si0; break; }
      }
      if (wave) { sub = wave; idx = waveIdx; }
    }
    if (crime.id === "disposal" && extra.wasteName) {
      var mNames = ["Abandon", "Bury", "Burn", "Sink", "Dissolve"];
      var wantMethod = extra.methodName || mNames[Number(extra.method) || 0];
      for (var di0 = 0; di0 < crime.subcrimes.length; di0++) {
        var dsub = crime.subcrimes[di0];
        if (dsub.job === extra.wasteName && normName(dsub.method) === normName(wantMethod)) { sub = dsub; idx = di0; break; }
      }
    }
    if (!sub) throw new util.Fail("That subcrime does not exist.");

    /* Forgery: choosing a new project costs no nerve (BEGIN PROJECT 0); the
       first DRAFT step costs 5. */
    if (crime.id === "forgery" && extra.begin) {
      var beginName = String(extra.project || sub.name);
      var projs = crime.projects || [];
      var steps = pl.forgery.steps || 3;
      for (var pi = 0; pi < projs.length; pi++) {
        if (projs[pi] && projs[pi].name === beginName) { steps = Number(projs[pi].steps) || steps; break; }
      }
      pl.forgery.project = beginName;
      pl.forgery.step = 0;
      pl.forgery.steps = steps;
      var beginLine = "You began a new project: " + beginName + ".";
      logLine(s, crime, beginLine);
      return { ok: true, outcome: "success", crime: "forgery", sub: idx, cash: 0, nerveSpent: 0, lines: [beginLine] };
    }
    var blocked = crimeGate(s, crime, sub, extra);
    if (blocked) throw new util.Fail(blocked);

    var cost = nerveCost(crime, sub);
    if (cost > 0 && (pl.nerve || 0) < cost) {
      throw new util.Fail("That crime costs " + cost + " nerve and you have " + Math.floor(pl.nerve || 0) + ".");
    }
    if (cost > 0) pl.nerve -= cost;

    pl.stats = pl.stats || {};
    pl.stats.crimes = (pl.stats.crimes || 0) + 1;
    var catKey = "crimes." + String(crime.category || "").toLowerCase().replace(/\s+/g, "_");
    if (RC.awards) RC.awards.bump(s, "crimes.attempts", 1);

    var stat = crimeStatsOf(s, crime.id);
    var ap = approachStatsOf(s, crime.id, idx);
    stat.attempts++;
    ap.attempts++;

    var chance = successChance(s, crime, sub);
    var gain = 1 + progressionBonus(s, crime) + chainMultiplier(s);
    if (pl.demoralised > 0) gain *= (1 - DEMORALISED * pl.demoralised);
    var roll = dice();
    var at = nowMs();

    if (roll < critFailChance(s)) {
      stat.c++;
      ap.lost++;
      pl.crimeChain = 0;
      pl.demoralised = 1;
      var lostXp = Math.round((pl.crimeXp || 0) * 0.10);
      pl.crimeXp = Math.max(0, (pl.crimeXp || 0) - lostXp);
      if (RC.awards) { RC.awards.bump(s, "crimes.failed", 1); RC.awards.bump(s, catKey, 1); }
      var extraLines = [];
      var jail = 0;
      if (crime.id === "forgery") {
        var hadStep = pl.forgery.step > 0;
        pl.forgery.step = Math.max(0, pl.forgery.step - 1);
        extraLines.push(hadStep ? "Your forgery project lost a step." : "You had no project progress to lose.");
      } else if (crime.id === "scamming") {
        var lostAddrs = Math.min(pl.crimeAddresses, 1 + Math.floor(dice() * 4));
        pl.crimeAddresses -= lostAddrs;
        extraLines.push("You lost " + lostAddrs + " email address" + (lostAddrs === 1 ? "" : "es") + ".");
      } else {
        jail = jailMinutes(crime, sub, dice);
        if (jail > 0) {
          /* Issue #148: arrest risk comes from the one OURS block. */
          var arrest = M.arrestChance(crime, sub, crimeSkillOf(s, crime.id));
          if (dice() >= arrest) jail = 0;
        }
        if (jail > 0) {
          jail = Math.max(1, Math.round(jail * (1 - branchCut(s, "jail"))));
          jail = Math.max(1, Math.round(jail * Math.max(0, 1 + util.bonus(s, "jail"))));
          pl.jailUntil = at + jail * MIN;
          recordJail(s, at);
        }
      }
      var critLine = "You used " + cost + " nerve and critically failed " + attemptPhrase(crime, sub) + ".";
      logLine(s, crime, critLine);
      for (var ci = 0; ci < extraLines.length; ci++) logLine(s, crime, extraLines[ci]);
      return { ok: true, outcome: "criticalFail", crime: crime.id, sub: idx, jailMinutes: jail,
        xpLost: lostXp, nerveSpent: cost, lines: [critLine].concat(extraLines) };
    }

    if (roll < chance) {
      stat.s++;
      ap.won++;
      pl.crimeChain = (pl.crimeChain || 0) + 1;
      if (pl.demoralised > 0) pl.demoralised = Math.max(0, pl.demoralised - DEMORALISE_DECAY);
      var ledger = crimeTotals(s, crime.id);
      var cash = 0, gainedItem = null, traitLines = [], baseLine = null;
      var range = (sub.moneyMin != null && sub.moneyMax != null) ? [sub.moneyMin, sub.moneyMax] : null;
      var ceGain = M.ceForNerve(cost) * gain;
      var ce = Math.round(ceGain);
      var cs = Math.round(3 * gain);

      if (crime.id === "bootlegging") {
        if (sub.name === "Copy DVDs") {
          if (RC.items && RC.items.invTake) RC.items.invTake(s, "blank_dvds", 1);
          var genre = String(extra.genre || "Action");
          var count = 1 + Math.floor(dice() * 3);
          var queueEnd = at;
          for (var qj = 0; qj < pl.crimeJobs.length; qj++) {
            if (pl.crimeJobs[qj] && pl.crimeJobs[qj].finishes > queueEnd) queueEnd = pl.crimeJobs[qj].finishes;
          }
          var jobMs = count * 11 * MIN;
          pl.crimeJobs.push({ crime: "bootlegging", genre: genre, count: count, started: at, finishes: queueEnd + jobMs });
          traitLines.push("You started copying " + count + " " + genre + " DVDs.");
          baseLine = "You used " + cost + " nerve successfully " + attemptPhrase(crime, sub) + ".";
        } else if (sub.name === "Sell Counterfeit DVDs") {
          var total = 0;
          for (var g in pl.crimeStock) if (Object.prototype.hasOwnProperty.call(pl.crimeStock, g)) total += Number(pl.crimeStock[g]) || 0;
          cash = addCash(s, total * (240 + Math.floor(dice() * 61)), crime);
          for (g in pl.crimeStock) if (Object.prototype.hasOwnProperty.call(pl.crimeStock, g)) pl.crimeStock[g] = 0;
          traitLines.push("You sold " + total + " counterfeit DVDs for $" + cash + ".");
          baseLine = "You used " + cost + " nerve successfully " + attemptPhrase(crime, sub) + " gaining $" + cash;
        } else if (sub.name === "Set Up Online Store") {
          pl.crimeStore.open = true;
          pl.crimeStore.openedAt = at;
          traitLines.push("Your online store is open for business.");
          baseLine = "You used " + cost + " nerve successfully " + attemptPhrase(crime, sub) + ".";
        } else {
          cash = addCash(s, Number(pl.crimeStore.takings) || 0, crime);
          pl.crimeStore.takings = 0;
          traitLines.push("You collected $" + cash + " from your online store.");
          baseLine = "You used " + cost + " nerve successfully " + attemptPhrase(crime, sub) + " gaining $" + cash;
        }
      } else if (crime.id === "graffiti") {
        var gd = pl.graffiti[sub.name] || (pl.graffiti[sub.name] = { tags: 0, rep: 0 });
        gd.tags++;
        gd.rep += 1 + Math.floor(dice() * 4);
        cash = addCash(s, randomCash(range, dice), crime);
        traitLines.push("You left " + gd.tags + " tag" + (gd.tags === 1 ? "" : "s") + " on " + sub.name + ".");
      } else if (crime.id === "hustling") {
        if (sub.name === "Audience") {
          pl.hustle.audience = 5 + Math.floor(dice() * 9);
          pl.hustle.until = at + 2 * 60 * MIN;
          traitLines.push("You gathered an audience of " + pl.hustle.audience + ".");
        } else if (sub.game) {
          var fromAud = Math.min(pl.hustle.audience, 1 + Math.floor(dice() * 3));
          pl.hustle.audience = Math.max(0, pl.hustle.audience - fromAud);
          cash = addCash(s, randomCash(range, dice) * Math.max(1, fromAud), crime);
          traitLines.push("You ran the " + sub.game + " for an audience of " + fromAud + ".");
          if (pl.hustle.audience === 0) pl.hustle.until = 0;
        } else {
          traitLines.push("You worked on " + sub.name + ".");
        }
      } else if (crime.id === "scamming") {
        if (sub.name === "Email Farming") {
          var addrs = 3 + Math.floor(dice() * 6);
          pl.crimeAddresses += addrs;
          traitLines.push("You farmed " + addrs + " email addresses.");
        } else {
          cash = addCash(s, randomCash(range, dice), crime);
          if (pl.crimeAddresses > 0) pl.crimeAddresses--;
          traitLines.push("Your " + (sub.scamType || "Email") + " scam brought in $" + cash + ".");
        }
      } else if (crime.id === "card_skimming") {
        if (sub.name.indexOf("Install ") === 0) {
          if (RC.items && RC.items.invTake) { RC.items.invTake(s, "spy_camera", 1); RC.items.invTake(s, "card_skimmer", 1); }
          var loc = String(extra.location || sub.location || "Bus Station");
          var details = 1 + Math.floor(dice() * 8);
          pl.crimeSites.push({ location: loc, details: details, at: at });
          traitLines.push("You installed a skimmer at " + loc + " holding " + details + " card details.");
        } else if (sub.name === "Sell Card Details") {
          var dt = 0;
          for (var si = 0; si < pl.crimeSites.length; si++) {
            dt += Number(pl.crimeSites[si].details) || 0;
            pl.crimeSites[si].details = 0;
          }
          pl.crimeSites = [];
          cash = addCash(s, dt * randomCash(range, dice), crime);
          traitLines.push("You sold " + dt + " card details for $" + cash + ".");
        } else {
          var recLoc = extra.location || sub.location;
          if (recLoc) {
            for (var ri = pl.crimeSites.length - 1; ri >= 0; ri--) {
              if (pl.crimeSites[ri] && pl.crimeSites[ri].location === recLoc) {
                var got = Number(pl.crimeSites[ri].details) || 0;
                pl.crimeSites.splice(ri, 1);
                traitLines.push("You recovered the skimmer at " + recLoc + " holding " + got + " card details.");
                break;
              }
            }
          } else traitLines.push("You recovered the skimming equipment.");
        }
      } else if (crime.id === "forgery") {
        if (!pl.forgery.project) {
          pl.forgery.project = String(extra.project || sub.project || "");
          pl.forgery.step = 0;
          var projRec = null, projList = crime.projects || [];
          for (var pr = 0; pr < projList.length; pr++) if (projList[pr].name === pl.forgery.project) projRec = projList[pr];
          pl.forgery.steps = projRec ? Number(projRec.steps) || 3 : (pl.forgery.steps || 3);
        }
        pl.forgery.step++;
        if (pl.forgery.step >= pl.forgery.steps) {
          var paySub = sub;
          if (!(paySub.moneyMin != null && paySub.moneyMax != null)) {
            var bestStep = -1;
            for (var fs = 0; fs < crime.subcrimes.length; fs++) {
              var fsub = crime.subcrimes[fs];
              if (fsub.project === pl.forgery.project && fsub.moneyMin != null && (fsub.projectStep || 0) > bestStep) { bestStep = fsub.projectStep || 0; paySub = fsub; }
            }
          }
          var payRange = (paySub.moneyMin != null && paySub.moneyMax != null) ? [paySub.moneyMin, paySub.moneyMax] : null;
          cash = addCash(s, randomCash(payRange, dice), crime);
          traitLines.push("You finished the " + pl.forgery.project + " forgery and sold it for $" + cash + ".");
          pl.forgery.project = null;
          pl.forgery.step = 0;
        } else {
          traitLines.push("Your " + pl.forgery.project + " project advanced to step " + pl.forgery.step + " of " + pl.forgery.steps + ".");
        }
      } else if (crime.id === "disposal") {
        var wi = extra.waste != null ? Number(extra.waste) : idx;
        var wkey = Math.max(0, Math.min(pl.crimeWaste.length - 1, wi));
        if ((pl.crimeWaste[wkey] || 0) > 0) pl.crimeWaste[wkey]--;
        cash = addCash(s, randomCash(range, dice), crime);
      } else {
        cash = addCash(s, randomCash(range, dice), crime);
      }

      if (!baseLine) {
        baseLine = "You used " + cost + " nerve successfully " + attemptPhrase(crime, sub) +
          (cash > 0 ? " gaining $" + cash : "");
      }
      var beforeSkill = crimeSkillOf(s, crime.id);
      pl.crimeXpBy[crime.id] = (Number(pl.crimeXpBy[crime.id]) || 0) + ceGain;
      var newSkill = M.skillProgressForXp(pl.crimeXpBy[crime.id]);
      setCrimeSkill(s, crime.id, newSkill);
      var csGain = Math.max(0, Math.round((newSkill - beforeSkill) * 100) / 100);
      pl.crimeXp = (pl.crimeXp || 0) + ce;
      pl.stats.crimeWins = (pl.stats.crimeWins || 0) + 1;
      if (RC.awards) {
        RC.awards.bump(s, "crimes.won", 1);
        RC.awards.bump(s, "crimeWins", 1);
        RC.awards.bump(s, catKey, 1);
      }
      var totalUnique = crime.uniqueOutcomes || 0;
      if (totalUnique > 0) {
        /* Issue #136: a pickpocketing target's own unique result is keyed by
           its target index; every other crime draws a random outcome. */
        var uId = crime.id === "pickpocketing" ? ("t" + idx) : ("u" + (Math.floor(dice() * totalUnique) % totalUnique));
        pl.crimeUniques[crime.id][uId] = true;
      }
      if (!traitLines.length) gainedItem = pickItemReward(s, crime, idx, ledger, dice);
      else pickItemReward(s, crime, idx, ledger, dice);
      var okLine = baseLine;
      var upLine = csGain > 0 ? "Crime skill up: " + crime.name + " +" + (Math.round(csGain * 100) / 100) + "." : null;
      var okLines = [okLine].concat(traitLines);
      if (upLine) okLines.push(upLine);
      for (var li = 0; li < okLines.length; li++) {
        if (upLine && okLines[li] === upLine) {
          if (RC.events && RC.events.append) RC.events.append(s, "crime", upLine, { data: { crime: crime.id, skill: csGain } });
        } else logLine(s, crime, okLines[li]);
      }
      if (gainedItem) {
        var itemLine = "You gained " + gainedItem.qty + "x " + gainedItem.name + ".";
        logLine(s, crime, itemLine);
        okLines.push(itemLine);
      }
      return { ok: true, outcome: "success", crime: crime.id, sub: idx, cash: cash, ce: ce, cs: cs,
        chain: pl.crimeChain, gain: Math.round(gain * 100) / 100, nerveSpent: cost,
        unique: totalUnique > 0, item: gainedItem ? gainedItem.name : null, lines: okLines };
    }

    stat.f++;
    ap.lost++;
    pl.crimeChain = Math.floor((pl.crimeChain || 0) / 2);
    if (RC.awards) RC.awards.bump(s, "crimes.failed", 1);
    if (crime.id === "hustling" && sub.name === "Audience") {
      pl.hustle.audience = 0;
      pl.hustle.until = 0;
    }
    if (crime.id === "scamming" && sub.name.indexOf("Spam : ") === 0) {
      pl.crimeAddresses = Math.max(0, pl.crimeAddresses - 1);
    }
    var failLine = "You used " + cost + " nerve and failed " + attemptPhrase(crime, sub) + ".";
    logLine(s, crime, failLine);
    return { ok: true, outcome: "fail", crime: crime.id, sub: idx, chain: pl.crimeChain, nerveSpent: cost, lines: [failLine] };
  }

  function inquire(s, body) {
    var crime = crimeById((body && body.crime) || "arson");
    if (!crime) throw new util.Fail("There is no such crime.");
    var target = (body && body.target) || (data().CRIME_UI && data().CRIME_UI.arsonTargets && data().CRIME_UI.arsonTargets[0].name) || "Bazaar (Anon Starter)";
    var line = "You inquired about the " + target + " Arson job";
    logLine(s, crime, line);
    return { ok: true, inquired: target, lines: [line] };
  }

  RC.actions.register("crime", function (s, body) {
    if (body && body.inquire) return inquire(s, body);
    var o = {};
    if (body && typeof body === "object") for (var k in body) if (Object.prototype.hasOwnProperty.call(body, k)) o[k] = body[k];
    o.crime = body && (body.crime || body.id || body.crimeId);
    return attempt(s, o);
  });

  /* Issue #136: pickpocketing targets are a list keyed by instance id, fed by
     a status poll. The list has no fixed count, no floor and no cap: the shell
     draws whatever the poll returns. Each target computes expires = started +
     totalTime - 2s, its countdown is expires - now, and its ring is elapsed
     over total life. At expires it turns into the lost state, greys, then
     leaves; the payload's spawnedInExistingSlot puts a new target in that
     same slot when the server says so. */
  function pickRand(s, salt) {
    var id = String((s.player && s.player.id) || "p");
    return (hashText(id + ":" + salt) % 100000) / 100000;
  }
  function pickNewTarget(s, seq, startedAt) {
    var r = function (k) { return pickRand(s, "t:" + seq + ":" + k); };
    var idx = Math.floor(r("idx") * TARGET_TYPES.length) % TARGET_TYPES.length;
    var totalTime = 3000 + Math.floor(r("life") * 117000);
    var cm = 150 + Math.floor(r("h") * 46);
    var kg = 50 + Math.floor(r("w") * 65);
    return {
      id: "pp" + seq, index: idx, name: TARGET_TYPES[idx],
      build: TARGET_BUILDS[Math.floor(r("b") * TARGET_BUILDS.length)],
      height: Math.floor(cm / 100) + "." + (cm % 100 < 10 ? "0" : "") + (cm % 100) + " m",
      weight: kg + " kg",
      activity: TARGET_ACTIVITIES[Math.floor(r("a") * TARGET_ACTIVITIES.length)],
      pos: TARGET_POS[Math.floor(r("pos") * TARGET_POS.length)],
      started: startedAt, totalTime: totalTime,
      spawnedInExistingSlot: false
    };
  }
  function pollPickpocketTargets(s, at) {
    ensureCrimes(s);
    var now = typeof at === "number" ? at : nowMs();
    var p = s.player;
    var list = p.crimeTargets;
    var vacated = [];
    var kept = [];
    var i, t;
    for (i = 0; i < list.length; i++) {
      t = list[i];
      if (!t || !t.id) continue;
      var exp0 = t.started + t.totalTime - 2000;
      if (t.lost) {
        if (now >= exp0 + TARGET_LOST_HOLD) { vacated.push(i); continue; }
        kept.push(t);
        continue;
      }
      if (now >= exp0) { t.lost = true; kept.push(t); continue; }
      kept.push(t);
    }
    /* The poll payload the page receives is decided on the clock. The page
       never adds or removes a row on a timer of its own. */
    var bucket = Math.floor(now / 8000);
    var want = 3 + Math.floor(pickRand(s, "want:" + bucket) * 12);
    var toAdd = Math.max(0, want - kept.length);
    for (var n = 0; n < toAdd; n++) {
      p.crimeTargetSeq = (Number(p.crimeTargetSeq) || 0) + 1;
      var fresh = pickNewTarget(s, p.crimeTargetSeq, now);
      if (vacated.length) {
        fresh.spawnedInExistingSlot = true;
        kept.splice(Math.min(vacated.shift(), kept.length), 0, fresh);
      } else kept.push(fresh);
    }
    p.crimeTargets = kept;
    var out = [];
    for (i = 0; i < kept.length; i++) {
      t = kept[i];
      var expires = t.started + t.totalTime - 2000;
      var elapsed = Math.max(0, now - t.started);
      out.push({
        id: t.id, slot: i, index: t.index, name: t.name, build: t.build,
        height: t.height, weight: t.weight, activity: t.activity, pos: t.pos,
        started: t.started, totalTime: t.totalTime, expires: expires,
        spawnedInExistingSlot: !!t.spawnedInExistingSlot,
        lost: !!t.lost || now >= expires,
        leftMs: Math.max(0, expires - now),
        ring: Math.max(0, Math.min(1, elapsed / Math.max(1, t.totalTime)))
      });
    }
    return out;
  }
  function targetTick(s, at) { return pollPickpocketTargets(s, at); }
  function livePickpockets(s, at) { return pollPickpocketTargets(s, at); }

  /* Issue #136: the item a row's gate names, whether or not the player has it,
     so a row that needs an item always shows its chip. */
  /* Issue #148: the requirement chip reads the sub-crime's requirement field. */
  function requiredItemsFor(crime, sub) {
    crime = canonicalCrime(crime);
    var chosen = subFor(crime, sub);
    var req = chosen && chosen.requirement;
    if (!req) return [];
    if (req.type === "item" || req.type === "all") return (req.items || []).slice();
    return [];
  }
  function requiredItemFor(s, crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime) return "";
    var items = requiredItemsFor(crime, sub);
    if (!items.length) return "";
    for (var i = 0; i < items.length; i++) if (!hasItem(s, items[i])) return items[i];
    return items[0];
  }

  /* Issue #147 item 6: the per-sub-crime status the hub circles render.
     One place computes the ring fraction, count and state from the engine. */
  function subStatus(s, crime, sub) {
    crime = canonicalCrime(crime);
    if (!crime || !sub) return null;
    ensureCrimes(s);
    var idx = subIndexFor(crime, sub);
    var a = approachStatsOf(s, crime.id, idx);
    var won = Number(a.won) || 0, attempts = Number(a.attempts) || 0;
    var issue = requirementIssue(s, crime, sub);
    var state = issue ? "gray" : (won > 0 ? "green" : (attempts > 0 ? "red" : "plain"));
    if (!issue && crime.id === "shoplifting") {
      var closed = (data().CRIME_UI && data().CRIME_UI.closedShops) || [];
      if (closed.indexOf(sub.name) >= 0) state = "gray";
    }
    return {
      id: sub.id, name: sub.name, index: idx,
      progress: attempts > 0 ? Math.max(0, Math.min(1, won / attempts)) : 0,
      count: null, state: state, label: sub.name + " (" + Math.round((attempts > 0 ? won / attempts : 0) * 100) + "%)"
    };
  }
  function hubStatuses(s, crime) {
    crime = canonicalCrime(crime);
    if (!crime) return [];
    ensureCrimes(s);
    var p = s.player, subs = crime.subcrimes || [], list = [];
    function add(sub, count, label) {
      if (!sub) return;
      var st = subStatus(s, crime, sub);
      if (!st) return;
      st.count = count == null ? null : Number(count) || 0;
      if (label) { st.label = label; st.name = label; }
      list.push(st);
    }
    if (crime.id === "search_for_cash") {
      for (var i = 0; i < Math.min(5, subs.length); i++) add(subs[i], null);
    } else if (crime.id === "bootlegging") {
      var stock = 0, stockMap = p.crimeStock || {};
      for (var k in stockMap) if (Object.prototype.hasOwnProperty.call(stockMap, k)) stock += Number(stockMap[k]) || 0;
      add(subs[0], stock, "Copy DVDs");
      add(subs[1], stock, "Sell Counterfeit DVDs");
    } else if (crime.id === "graffiti") {
      for (var g = 0; g < Math.min(3, subs.length); g++) {
        var gd = (p.graffiti && p.graffiti[subs[g].name]) || {};
        add(subs[g], Number(gd.tags) || 0);
      }
    } else if (crime.id === "shoplifting") {
      add(subs[0], null);
    } else if (crime.id === "pickpocketing") {
      add(subs[0], livePickpockets(s).length, "Available targets");
    } else if (crime.id === "disposal") {
      var methods = ["Abandon", "Bury", "Burn", "Sink", "Dissolve"];
      for (var d = 0; d < methods.length; d++) {
        var dsub = null;
        for (var ds = 0; ds < subs.length; ds++) if (subs[ds].method === methods[d] && subs[ds].job === "General Waste") { dsub = subs[ds]; break; }
        if (!dsub) for (ds = 0; ds < subs.length; ds++) if (subs[ds].method === methods[d]) { dsub = subs[ds]; break; }
        add(dsub, Number((p.crimeWaste || [])[d]) || 0, "General Waste: " + (Number((p.crimeWaste || [])[d]) || 0));
      }
    } else if (crime.id === "forgery") {
      var fg = p.forgery || {};
      var fsub = subs[0];
      if (fg.project) for (var f = 0; f < subs.length; f++) if (subs[f].project === fg.project) { fsub = subs[f]; break; }
      add(fsub, fg.project ? Number(fg.step) || 0 : null, fg.project || "Forgery project");
    } else if (crime.id === "arson") {
      var asub = subs[0];
      for (var a = 0; a < subs.length; a++) if (subs[a].name === "Collect") asub = subs[a];
      add(asub, null);
    }
    return list;
  }

  function crimeBadges(s) {
    ensureCrimes(s);
    var p = s.player;
    var stock = 0;
    for (var k in p.crimeStock) if (Object.prototype.hasOwnProperty.call(p.crimeStock, k)) stock += Number(p.crimeStock[k]) || 0;
    return {
      bootlegging: stock,
      pickpocketing: livePickpockets(s).length,
      disposal: p.crimeWaste && p.crimeWaste.join ? p.crimeWaste.slice(0, 4).join(" ") : "",
      arson: data().CRIME_UI && data().CRIME_UI.arsonTargets ? data().CRIME_UI.arsonTargets.length : 0
    };
  }

  RC.crimes = {
    CRIME_SLUGS: CRIME_SLUGS,
    STAGE_BANDS: STAGE_BANDS,
    stageFor: stageFor,
    data: function () { return data(); },
    CATEGORIES: CATEGORIES,
    CRIMES: CRIMES,
    BASE_SUCCESS: BASE_SUCCESS,
    CRIT_FAIL: CRIT_FAIL,
    CHAIN_STEP: CHAIN_STEP,
    CHAIN_MAX: CHAIN_MAX,
    DEMORALISED: DEMORALISED,
    crimeById: crimeById,
    searchDenseDay: searchDenseDay,
    formatJailDay: formatJailDay,
    formatClock: formatClock,
    subcrimeFor: subcrimeFor,
    progressionBonus: progressionBonus,
    chainMultiplier: chainMultiplier,
    approachOdds: approachOdds,
    successChance: successChance,
    critFailChance: critFailChance,
    jailMinutes: jailMinutes,
    rollsChance: rollsChance,
    requirementMet: requirementMet,
    gateMet: gateMet,
    gateText: gateText,
    crimeGate: crimeGate,
    crimeSkillOf: crimeSkillOf,
    crimeStatsOf: crimeStatsOf,
    approachStatsOf: approachStatsOf,
    crimeTotals: crimeTotals,
    hubProgress: hubProgress,
    livePickpockets: livePickpockets,
    pollPickpocketTargets: pollPickpocketTargets,
    targetTick: targetTick,
    TARGET_TYPES: TARGET_TYPES,
    requiredItemFor: requiredItemFor,
    requiredItemsFor: requiredItemsFor,
    subStatus: subStatus,
    hubStatuses: hubStatuses,
    crimeBadges: crimeBadges,
    syncJobs: syncJobs,
    attempt: attempt,
    nerveCost: nerveCost,
    pageNerveCost: pageNerveCost,
    attemptPhrase: attemptPhrase,
    ensureCrimes: ensureCrimes
  };
})(typeof window !== "undefined" ? window : globalThis);
