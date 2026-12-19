/* M13 - systems/crimes.js
 *
 * Crimes 2.0: the categories, the twelve crimes released so far, the subcrimes
 * under each one, the three outcomes, the chain and the demoralised state.
 *
 * Owns:  CATEGORIES, CRIMES, CRIT_FAIL, CHAIN_STEP, crimeById, subcrimeFor,
 *        successChance, critFailChance, progressionBonus, chainMultiplier,
 *        attempt, and the "crime" action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.crimes.
 *
 * Torn numbers, with the page they came from:
 *   - Twelve crimes in six released categories: Theft (Search For Cash,
 *     Shoplifting, Pickpocketing, Burglary), Counterfeiting (Bootlegging,
 *     Forgery), Vandalism (Graffiti, Arson), Fraud (Card Skimming, Hustling,
 *     Scamming), Illicit Services (Disposal), Cybercrime (Cracking). Extortion
 *     and Illegal production have no crimes released yet.
 *   - Three outcomes: Success pays cash, items or both plus crime experience and
 *     crime skill; Fail pays nothing and costs nothing; Critical Fail takes a
 *     significant amount of both and may add jail time, hospital time, loss of
 *     life, loss of items or money.
 *   - Crime Progression stacks additively: 10 percent from the faction, 10 from
 *     the merit, 10 from education, 5 from the crime's enhancer, 5 from the Law
 *     starter job, up to 15 from company specials.
 *   - A chain grows with successes. A Fail halves the chain bonus, and a
 *     Critical Fail zeroes it and demoralises the player, which cuts the gains
 *     from later crimes until successes wear it off.
 *   - The subcrimes and the enhancer of each crime are the ones listed on the
 *     page. https://wiki.torn.com/wiki/Crimes
 *
 * Ours, not Torn's: the success rate of a subcrime, the critical fail rate, the
 * cash and item a success pays, and the jail and hospital minutes a critical
 * fail can add. Torn publishes none of those figures; the page says success
 * rates depend on time-dependent factors it does not list. Those four numbers
 * are this city's model and are marked as such where they are used.
 * The tables each crime's own article publishes are in systems/crime_data.js
 * (RC.crimeData), loaded before this file: the 22 pickpocket targets with their
 * 256 item rows, the 11 burglary targets with their 434, Arson's starters,
 * accelerants, dampeners and unlock ladder, Scamming's scam types with their
 * skill requirement and min and max profit, Cracking's rig parts and encrypted
 * tier, and Disposal's methods with their nerve cost. Card Skimming's article is
 * a stub with no table, and Hustling's four games (Cornhole, Snail Racing, Find
 * the Lady, Shell Game) are prose only.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: the three numbers Torn does not publish. */
  var BASE_SUCCESS = 0.55;      /* before the player's own crime skill */
  var CRIT_FAIL = 0.06;         /* of all attempts */
  var CHAIN_STEP = 0.02;        /* each success in a row is worth 2 percent */
  var CHAIN_MAX = 0.50;         /* a chain stops paying past half again */
  var DEMORALISED = 0.35;       /* a critical fail costs this much of the gain */
  var DEMORALISE_DECAY = 0.10;  /* each later success wears a tenth of it off */
  var JAIL_MIN = 15;            /* ours: the floor a critical fail can cost */
  var JAIL_MAX = 90;
  var REWARD_BASE = 120;        /* ours: a success pays around this */

  var CATEGORIES = ["Theft", "Counterfeiting", "Vandalism", "Fraud", "Illicit Services", "Cybercrime",
    "Extortion", "Illegal production"];

  /* The ids the old crime page sends, mapped to the crime each one means. */
  var PAGE_IDS = {searchcash: "search_for_cash", copymedia: "bootlegging", shoplift: "shoplifting",
    pickpocket: "pickpocketing", arson: "arson"};

  var CRIMES = [
    { id: 'search_for_cash', name: 'Search For Cash', category: 'Theft', enhancer: "'Glasses'", uniqueOutcomes: 34,
      subcrimes: [{ name: 'Search the Trash', req: null, nerve: 2 }, { name: 'Search the Subway', req: null, nerve: 2 }, { name: 'Search the Junkyard', req: null, nerve: 2 }, { name: 'Search the Beach', req: 'a Metal Detector', nerve: 2 }, { name: 'Search the Cemetery', req: 'a Cemetery Key', nerve: 2 }, { name: 'Search the Fountain', req: 'level 75 crime skill', nerve: 2 }] },
    { id: 'bootlegging', name: 'Bootlegging', category: 'Counterfeiting', enhancer: "'High-Speed Drive'", uniqueOutcomes: 4,
      subcrimes: [{ name: 'Copy DVDs', req: 'a Personal Computer, Laptop or Gold Laptop', nerve: 2 }, { name: 'Sell counterfeit DVDs', req: 'in stock DVDs', nerve: 5 }, { name: 'Set up online store', req: 'level 50, completion of the "CMT2230 Web Design and Development" Education course and a computer', nerve: 10 }, { name: 'Collect funds', nerve: 1 }] },
    { id: 'graffiti', name: 'Graffiti', category: 'Vandalism', enhancer: "'Paint Mask'", uniqueOutcomes: 41,
      subcrimes: [{ name: 'East Side', req: null, nerve: 3 }, { name: 'West Side', req: null, nerve: 3 }, { name: 'North Side', req: null, nerve: 3 }, { name: 'Residental District', req: null, nerve: 3 }, { name: 'Red-Light District', req: null, nerve: 3 }, { name: 'Financial District', req: null, nerve: 3 }, { name: 'City Centre', req: null, nerve: 3 }] },
    { id: 'shoplifting', name: 'Shoplifting', category: 'Theft', enhancer: "'Mountain Bike'", uniqueOutcomes: 58,
      subcrimes: [{ name: "Sally's Sweet Shop", req: null, nerve: 4 }, { name: "Bits 'n' Bobs", req: null, nerve: 4 }, { name: 'TC Clothing', req: null, nerve: 4 }, { name: 'Super Store', req: null, nerve: 4 }, { name: 'Pharmacy', req: null, nerve: 4 }, { name: 'Cyber Force', req: null, nerve: 4 }, { name: 'Jewelry Store', req: null, nerve: 4 }, { name: "Big Al's Gun Shop", req: null, nerve: 4 }] },
    /* Pickpocketing has no subcrimes on its page: it has 22 target types and
       every attempt costs the five nerve the page prints. The targets stand in
       for the subcrimes here so a click has one to run.
       https://wiki.torn.com/wiki/Pickpocketing */
    { id: 'pickpocketing', name: 'Pickpocketing', category: 'Theft', enhancer: "'Cut-Throat Razor'", uniqueOutcomes: 22, nerve: 5,
      subcrimes: [{ name: 'Businessman', nerve: 5 }, { name: 'Businesswoman', nerve: 5 }, { name: 'Classy Lady', nerve: 5 },
        { name: 'Cyclist', nerve: 5 }, { name: 'Drunk Man', nerve: 5 }, { name: 'Drunk Woman', nerve: 5 },
        { name: 'Elderly Man', nerve: 5 }, { name: 'Elderly Woman', nerve: 5 }, { name: 'Gang Member', nerve: 5 },
        { name: 'Homeless Person', nerve: 5 }, { name: 'Jogger', nerve: 5 }, { name: 'Junkie', nerve: 5 },
        { name: 'Laborer', nerve: 5 }, { name: 'Mobster', nerve: 5 }, { name: 'Police Officer', nerve: 5 },
        { name: 'Postal Worker', nerve: 5 }, { name: 'Rich Kid', nerve: 5 }, { name: 'Sex Worker', nerve: 5 },
        { name: 'Student', nerve: 5 }, { name: 'Thug', nerve: 5 }, { name: 'Young Man', nerve: 5 },
        { name: 'Young Woman', nerve: 5 }] },
    /* https://wiki.torn.com/wiki/Card_Skimming */
    { id: 'card_skimming', name: 'Card Skimming', category: 'Fraud', enhancer: "'Duct Tape'", uniqueOutcomes: 0, nerve: 6,
      subcrimes: [{ name: 'Install', nerve: 6 }, { name: 'Sell details', nerve: 6 }, { name: 'Recover', nerve: 4 }] },
    /* https://wiki.torn.com/wiki/Burglary */
    { id: 'burglary', name: 'Burglary', category: 'Theft', enhancer: "'Flashlight'", uniqueOutcomes: 34, nerve: 6,
      subcrimes: [{ name: 'Scouting', nerve: 3 }, { name: 'Focused Scouting', nerve: 9 },
        { name: 'Casing', nerve: 2 }, { name: 'Burglarize', nerve: 6 }] },
    /* https://wiki.torn.com/wiki/Hustling */
    { id: 'hustling', name: 'Hustling', category: 'Fraud', enhancer: "'Megaphone'", uniqueOutcomes: 0, nerve: 4,
      subcrimes: [{ name: 'Gather', nerve: 4 }, { name: 'Games', nerve: 2 }] },
    /* https://wiki.torn.com/wiki/Disposal */
    { id: 'disposal', name: 'Disposal', category: 'Illicit Services', enhancer: "'Latex Gloves'", uniqueOutcomes: 0, nerve: 6,
      subcrimes: [{ name: 'Abandoning', nerve: 6 }, { name: 'Burying', nerve: 8 }, { name: 'Burning', nerve: 10 },
        { name: 'Sinking', nerve: 12 }, { name: 'Dissolving', nerve: 14 }] },
    /* https://wiki.torn.com/wiki/Cracking */
    { id: 'cracking', name: 'Cracking', category: 'Cybercrime', enhancer: "'Office Chair'", uniqueOutcomes: 0, nerve: 7,
      subcrimes: [{ name: 'Brute-Forcing', nerve: 7 }, { name: 'Cracking', nerve: 5 }] },
    { id: 'forgery', name: 'Forgery', category: 'Counterfeiting', enhancer: "'Magnifying Glass'", uniqueOutcomes: 0,
      subcrimes: [{ name: "Driver's License", req: null, nerve: 5 }, { name: 'Parking Permit', req: null, nerve: 5 }, { name: 'Concert Ticket', req: null, nerve: 5 }, { name: 'Collection Bucket', req: null, nerve: 5 }, { name: 'Diploma', req: null, nerve: 5 }, { name: 'Birth Certificate', req: null, nerve: 5 }, { name: 'License Plate', req: null, nerve: 5 }, { name: 'Ordination Certificate', req: null, nerve: 5 }, { name: 'Court Order', req: null, nerve: 5 }, { name: 'Skeleton Key', req: null, nerve: 5 }, { name: 'Prescription', req: null, nerve: 5 }, { name: 'Travel Visa', req: null, nerve: 5 }, { name: 'ID Badge', req: null, nerve: 5 }, { name: 'Medical License', req: null, nerve: 5 }, { name: 'Bank Check', req: null, nerve: 5 }, { name: 'Police Badge', req: null, nerve: 5 }, { name: 'ATM Key', req: null, nerve: 5 }, { name: 'Passport', req: null, nerve: 5 }, { name: 'Government Contract', req: null, nerve: 5 }] },
    /* https://wiki.torn.com/wiki/Scamming */
    { id: 'scamming', name: 'Scamming', category: 'Fraud', enhancer: "'Ergonomic Keyboard'", uniqueOutcomes: 0, nerve: 8,
      subcrimes: [{ name: 'Farm emails', nerve: 8 }, { name: 'Concern', nerve: 3 }] },
    /* https://wiki.torn.com/wiki/Arson */
    { id: 'arson', name: 'Arson', category: 'Vandalism', enhancer: "'Windproof Lighter'", uniqueOutcomes: 16, nerve: 3,
      subcrimes: [{ name: 'Breach', nerve: 3 }, { name: 'Place', nerve: 5 }, { name: 'Ignite', nerve: 5 },
        { name: 'Stoke', nerve: 5 }, { name: 'Dampen', nerve: 5 }, { name: 'Collect', nerve: 2 }] },
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < CRIMES.length; i++) BY_ID[CRIMES[i].id] = CRIMES[i]; })();

  function crimeById(id) { return BY_ID[id] || null; }

  /* M19: a running faction branch can cut a number here, as a fraction. */
  function branchCut(s, key) {
    var api = RC.faction;
    var mods = api && typeof api.branchMods === "function" ? api.branchMods(s) : {};
    return mods[key] || 0;
  }

  function subcrimeFor(crime, index) {
    if (!crime) return null;
    var subs = crime.subcrimes || [];
    if (index == null) return subs[0] || null;
    return subs[index] || null;
  }

  /* Crime Progression: every source adds, never multiplies. */
  function progressionBonus(s, crime) {
    var total = util.bonus(s, "crime");
    if (crime && crime.enhancer && s.player.enhancers && s.player.enhancers[crime.enhancer]) total += 0.05;
    return total;
  }

  function chainMultiplier(s) {
    return Math.min(CHAIN_MAX, CHAIN_STEP * (s.player.crimeChain || 0));
  }

  /* Ours: skill raises the odds, the enhancer adds a little, and nothing ever
     becomes certain or hopeless. */
  function successChance(s, crime, sub) {
    var skill = (s.player.crimeSkill || 0) / 100;
    var p = BASE_SUCCESS + skill * 0.35 + progressionBonus(s, crime) * 0.25;
    if (sub && sub.req && !requirementMet(s, sub)) p -= 0.15;
    return util.clamp(p, 0.10, 0.90);
  }

  function critFailChance(s) {
    var p = CRIT_FAIL - (s.player.crimeSkill || 0) / 5000;
    return util.clamp(p, 0.01, CRIT_FAIL);
  }

  function requirementMet(s, sub) {
    if (!sub || !sub.req) return true;
    var req = String(sub.req).toLowerCase();
    if (req.indexOf("metal detector") >= 0) return !!(s.player.enhancers && s.player.enhancers["Metal Detector"]);
    if (req.indexOf("key") >= 0) return !!(s.player.enhancers && s.player.enhancers["Cemetery Key"]);
    var m = req.match(/(\d+)\s+crime skill/);
    if (m) return (s.player.crimeSkill || 0) >= parseInt(m[1], 10);
    return true;
  }

  /* The old crime page's rows send {id} and no sub. Its Bootlegging row prints
     three nerve, so a sub-less Bootlegging attempt pays the three it printed
     instead of the two its first subcrime costs: the row and the charge agree.
     The other old rows print the same number their first subcrime lists. */
  var PAGE_NERVE = { bootlegging: 3 };

  /* Every attempt costs nerve, whatever it rolls: the cost is on the subcrime,
     or on the crime when it has no subcrimes here. The page prints these
     numbers, and a player without enough nerve cannot start. */
  function nerveCost(crime, sub) {
    if (sub && sub.nerve != null) return sub.nerve;
    return crime && crime.nerve ? crime.nerve : 0;
  }

  /* What a click that sends no subcrime pays, and so the number the page prints
     on the row: the row's own cost where one is listed, the first subcrime's
     otherwise. The printed number and the charge come from this one function. */
  function pageNerveCost(crime) {
    if (!crime) return 0;
    if (PAGE_NERVE[crime.id] != null) return PAGE_NERVE[crime.id];
    return nerveCost(crime, subcrimeFor(crime, null));
  }

  /* Issue #69 part 6: Torn's two log shapes. "searching the subway",
     "shoplifting from Bits 'n' Bobs", and a plain phrase for the rest. */
  function attemptPhrase(crime, sub) {
    var name = sub && sub.name ? sub.name : "";
    if (crime.id === "search_for_cash") {
      var the = /^search\s+the/i.test(name);
      var place = name.replace(/^search\s+(the\s+)?/i, "").toLowerCase();
      return "searching " + (the ? "the " : "") + place;
    }
    if (crime.id === "shoplifting") return "shoplifting from " + name;
    if (crime.id === "pickpocketing") return "pickpocketing " + name;
    if (crime.id === "graffiti") return "graffiti " + name;
    return crime.name.toLowerCase() + (name ? " at " + name : "");
  }
  function logger(s, crime) { return crime.category === "Theft" ? "theft" : "crime"; }

  /* One attempt. Success pays, Fail costs nothing, Critical Fail takes crime
     experience and can cost time. */
  function attempt(s, crimeId, subIndex, rnd) {
    // A screen sends the whole body; a caller may still send an id and a
    // subcrime. Both forms land on the same fields, and the dice are the
    // caller's when it has them.
    if (crimeId && typeof crimeId === "object") {
      var body = crimeId;
      rnd = subIndex;
      subIndex = body.sub;
      crimeId = body.crime || body.id || body.crimeId;
    }
    /* An empty approach box is no approach, not a bad index (issue #58). */
    if (subIndex === "") subIndex = undefined;
    var dice = rnd || RC.env.rnd;
    var crime = crimeById(crimeId);
    if (!crime) throw new util.Fail("There is no such crime.");
    var sub = subcrimeFor(crime, subIndex);
    if (!sub) throw new util.Fail("That subcrime does not exist.");
    if (!requirementMet(s, sub)) throw new util.Fail("You do not have what that one needs.");

    var pl = s.player;
    pl.stats = pl.stats || {};
    pl.stats.crimes = (pl.stats.crimes || 0) + 1;
    var catKey = "crimes." + String(crime.category || "").toLowerCase().replace(/\s+/g, "_");
    if (RC.awards) RC.awards.bump(s, "crimes.attempts", 1);
    var cost = subIndex == null ? pageNerveCost(crime) : nerveCost(crime, sub);
    if (cost > 0 && (pl.nerve || 0) < cost) {
      throw new util.Fail("That crime costs " + cost + " nerve and you have " + Math.floor(pl.nerve || 0) + ".");
    }
    if (cost > 0) pl.nerve -= cost;
    var chance = successChance(s, crime, sub);
    var gain = 1 + progressionBonus(s, crime) + chainMultiplier(s);
    if (pl.demoralised > 0) gain *= (1 - DEMORALISED * pl.demoralised);

    var roll = dice();
    if (roll < critFailChance(s)) {
      pl.crimeChain = 0;
      pl.demoralised = 1;
      var lostXp = Math.round((pl.crimeXp || 0) * 0.10);
      pl.crimeXp = Math.max(0, (pl.crimeXp || 0) - lostXp);
      if (RC.awards) { RC.awards.bump(s, "crimes.failed", 1); RC.awards.bump(s, catKey, 1); }
      /* M19: the faction Criminality branch cuts jail time. */
      var jail = util.irnd(JAIL_MIN, JAIL_MAX);
      jail = Math.max(1, Math.round(jail * (1 - branchCut(s, "jail"))));
      /* M42: No More Soap On A Rope halves a crime's sentence. */
      jail = Math.max(1, Math.round(jail * Math.max(0, 1 + util.bonus(s, "jail"))));
      pl.jailUntil = RC.env.now() + jail * util.MIN;
      var critLine = "You used " + cost + " nerve and critically failed " + attemptPhrase(crime, sub) + ".";
      if (RC.events) {
        RC.events.append(s, logger(s, crime), critLine,
          { data: { crime: crimeId } });
      }
      return { ok: true, outcome: "criticalFail", crime: crimeId, jailMinutes: jail, xpLost: lostXp,
        lines: [critLine] };
    }
    if (roll < chance) {
      pl.crimeChain = (pl.crimeChain || 0) + 1;
      if (pl.demoralised > 0) pl.demoralised = Math.max(0, pl.demoralised - DEMORALISE_DECAY);
      var cash = Math.round(REWARD_BASE * (1 + (pl.level || 1) * 0.15) * gain);
      pl.cash += cash;
      /* Issue #60: the Loan Shark cap is 20% of crime earnings, so every
         landed crime adds its cash to the one running total on the save. */
      s.places = s.places || {};
      s.places.crimeEarnings = (s.places.crimeEarnings || 0) + cash;
      var ce = Math.round(6 * gain);
      var cs = Math.round(3 * gain);
      pl.crimeXp = (pl.crimeXp || 0) + ce;
      pl.crimeSkill = Math.min(100, (pl.crimeSkill || 0) + cs / 10);
      pl.stats.crimeWins = (pl.stats.crimeWins || 0) + 1;
      if (RC.awards) {
        RC.awards.bump(s, "crimes.won", 1);
        RC.awards.bump(s, catKey, 1);
        RC.awards.bump(s, "money.earned", cash);
      }
      /* M23 and issue #69 part 6: the landed line takes Torn's shape, and a
         skill-up gets its own line. */
      var okLine = "You used " + cost + " nerve successfully " + attemptPhrase(crime, sub) + " gaining $" + cash;
      var upLine = cs > 0 ? "Crime skill up: " + crime.name + " +" + (Math.round(cs / 10 * 10) / 10) + "." : null;
      var okLines = [okLine];
      if (upLine) okLines.push(upLine);
      if (RC.events) {
        RC.events.append(s, logger(s, crime), okLine,
          { data: { crime: crimeId, cash: cash } });
        if (upLine) {
          RC.events.append(s, "crime", upLine,
            { data: { crime: crimeId, skill: cs / 10 } });
        }
      }
      return { ok: true, outcome: "success", crime: crimeId, cash: cash, ce: ce, cs: cs,
        chain: pl.crimeChain, gain: Math.round(gain * 100) / 100, lines: okLines };
    }
    pl.crimeChain = Math.floor((pl.crimeChain || 0) / 2);
    if (RC.awards) RC.awards.bump(s, "crimes.failed", 1);
    var failLine = "You used " + cost + " nerve and failed " + attemptPhrase(crime, sub) + ".";
    if (RC.events) {
      RC.events.append(s, logger(s, crime), failLine,
        { data: { crime: crimeId } });
    }
    return { ok: true, outcome: "fail", crime: crimeId, chain: pl.crimeChain, lines: [failLine] };
  }

  /* The page sends the crime as id; older pages send one of their own ids, and
     older callers send crime or crimeId. Take any of them, in that order. */
  RC.actions.register("crime", function (s, body) {
    var id = PAGE_IDS[body.id] || body.crime || body.id || body.crimeId;
    return attempt(s, id, body.sub);
  });

  RC.crimes = {
    data: function () { return RC.crimeData; },
    CATEGORIES: CATEGORIES,
    CRIMES: CRIMES,
    BASE_SUCCESS: BASE_SUCCESS,
    CRIT_FAIL: CRIT_FAIL,
    CHAIN_STEP: CHAIN_STEP,
    CHAIN_MAX: CHAIN_MAX,
    DEMORALISED: DEMORALISED,
    crimeById: crimeById,
    subcrimeFor: subcrimeFor,
    progressionBonus: progressionBonus,
    chainMultiplier: chainMultiplier,
    successChance: successChance,
    critFailChance: critFailChance,
    requirementMet: requirementMet,
    attempt: attempt,
    nerveCost: nerveCost,
    pageNerveCost: pageNerveCost,
    attemptPhrase: attemptPhrase,
    PAGE_IDS: PAGE_IDS
  };
})(typeof window !== "undefined" ? window : globalThis);
