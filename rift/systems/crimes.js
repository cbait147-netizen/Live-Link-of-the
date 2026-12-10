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

  var CRIMES = [
    { id: 'search_for_cash', name: 'Search For Cash', category: 'Theft', enhancer: "'Glasses'", uniqueOutcomes: 34,
      subcrimes: [{ name: 'Search the Trash', req: null }, { name: 'Search the Subway', req: null }, { name: 'Search the Junkyard', req: null }, { name: 'Search the Beach', req: 'a Metal Detector' }, { name: 'Search the Cemetery', req: 'a Cemetery Key' }, { name: 'Search the Fountain', req: 'level 75 crime skill' }] },
    { id: 'bootlegging', name: 'Bootlegging', category: 'Counterfeiting', enhancer: "'High-Speed Drive'", uniqueOutcomes: 4,
      subcrimes: [{ name: 'Copy DVDs', req: 'a Personal Computer, Laptop or Gold Laptop' }, { name: 'Sell counterfeit DVDs', req: 'in stock DVDs' }, { name: 'Set up online store', req: 'level 50, completion of the "CMT2230 Web Design and Development" Education course and a computer' }] },
    { id: 'graffiti', name: 'Graffiti', category: 'Vandalism', enhancer: "'Paint Mask'", uniqueOutcomes: 41,
      subcrimes: [{ name: 'East Side', req: null }, { name: 'West Side', req: null }, { name: 'North Side', req: null }, { name: 'Residental District', req: null }, { name: 'Red-Light District', req: null }, { name: 'Financial District', req: null }, { name: 'City Centre', req: null }] },
    { id: 'shoplifting', name: 'Shoplifting', category: 'Theft', enhancer: "'Mountain Bike'", uniqueOutcomes: 58,
      subcrimes: [{ name: "Sally's Sweet Shop", req: null }, { name: "Bits 'n' Bobs", req: null }, { name: 'TC Clothing', req: null }, { name: 'Super Store', req: null }, { name: 'Pharmacy', req: null }, { name: 'Cyber Force', req: null }, { name: 'Jewelry Store', req: null }, { name: "Big Al's Gun Shop", req: null }] },
    { id: 'pickpocketing', name: 'Pickpocketing', category: 'Theft', enhancer: "'Cut-Throat Razor'", uniqueOutcomes: 22,
      subcrimes: [] },
    { id: 'card_skimming', name: 'Card Skimming', category: 'Fraud', enhancer: "'Duct Tape'", uniqueOutcomes: 0,
      subcrimes: [] },
    { id: 'burglary', name: 'Burglary', category: 'Theft', enhancer: "'Flashlight'", uniqueOutcomes: 34,
      subcrimes: [] },
    { id: 'hustling', name: 'Hustling', category: 'Fraud', enhancer: "'Megaphone'", uniqueOutcomes: 0,
      subcrimes: [] },
    { id: 'disposal', name: 'Disposal', category: 'Illicit Services', enhancer: "'Latex Gloves'", uniqueOutcomes: 0,
      subcrimes: [] },
    { id: 'cracking', name: 'Cracking', category: 'Cybercrime', enhancer: "'Office Chair'", uniqueOutcomes: 0,
      subcrimes: [] },
    { id: 'forgery', name: 'Forgery', category: 'Counterfeiting', enhancer: "'Magnifying Glass'", uniqueOutcomes: 0,
      subcrimes: [{ name: "Driver's License", req: null }, { name: 'Parking Permit', req: null }, { name: 'Concert Ticket', req: null }, { name: 'Collection Bucket', req: null }, { name: 'Diploma', req: null }, { name: 'Birth Certificate', req: null }, { name: 'License Plate', req: null }, { name: 'Ordination Certificate', req: null }, { name: 'Court Order', req: null }, { name: 'Skeleton Key', req: null }, { name: 'Prescription', req: null }, { name: 'Travel Visa', req: null }, { name: 'ID Badge', req: null }, { name: 'Medical License', req: null }, { name: 'Bank Check', req: null }, { name: 'Police Badge', req: null }, { name: 'ATM Key', req: null }, { name: 'Passport', req: null }, { name: 'Government Contract', req: null }] },
    { id: 'scamming', name: 'Scamming', category: 'Fraud', enhancer: "'Ergonomic Keyboard'", uniqueOutcomes: 0,
      subcrimes: [] },
    { id: 'arson', name: 'Arson', category: 'Vandalism', enhancer: "'Windproof Lighter'", uniqueOutcomes: 16,
      subcrimes: [] },
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < CRIMES.length; i++) BY_ID[CRIMES[i].id] = CRIMES[i]; })();

  function crimeById(id) { return BY_ID[id] || null; }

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

  /* One attempt. Success pays, Fail costs nothing, Critical Fail takes crime
     experience and can cost time. */
  function attempt(s, crimeId, subIndex) {
    var crime = crimeById(crimeId);
    if (!crime) throw new util.Fail("There is no such crime.");
    var sub = subcrimeFor(crime, subIndex);
    if (!sub) throw new util.Fail("That subcrime does not exist.");
    if (!requirementMet(s, sub)) throw new util.Fail("You do not have what that one needs.");

    var pl = s.player;
    var chance = successChance(s, crime, sub);
    var gain = 1 + progressionBonus(s, crime) + chainMultiplier(s);
    if (pl.demoralised > 0) gain *= (1 - DEMORALISED * pl.demoralised);

    var roll = Math.random();
    if (roll < critFailChance(s)) {
      pl.crimeChain = 0;
      pl.demoralised = 1;
      var lostXp = Math.round((pl.crimeXp || 0) * 0.10);
      pl.crimeXp = Math.max(0, (pl.crimeXp || 0) - lostXp);
      var jail = util.irnd(JAIL_MIN, JAIL_MAX);
      pl.jailUntil = Date.now() + jail * util.MIN;
      return { ok: true, outcome: "criticalFail", crime: crimeId, jailMinutes: jail, xpLost: lostXp };
    }
    if (roll < chance) {
      pl.crimeChain = (pl.crimeChain || 0) + 1;
      if (pl.demoralised > 0) pl.demoralised = Math.max(0, pl.demoralised - DEMORALISE_DECAY);
      var cash = Math.round(REWARD_BASE * (1 + (pl.level || 1) * 0.15) * gain);
      pl.cash += cash;
      var ce = Math.round(6 * gain);
      var cs = Math.round(3 * gain);
      pl.crimeXp = (pl.crimeXp || 0) + ce;
      pl.crimeSkill = Math.min(100, (pl.crimeSkill || 0) + cs / 10);
      return { ok: true, outcome: "success", crime: crimeId, cash: cash, ce: ce, cs: cs,
        chain: pl.crimeChain, gain: Math.round(gain * 100) / 100 };
    }
    pl.crimeChain = Math.floor((pl.crimeChain || 0) / 2);
    return { ok: true, outcome: "fail", crime: crimeId, chain: pl.crimeChain };
  }

  /* The page sends the crime as id; older callers send crime or crimeId. Take
     any of the three, in that order. */
  RC.actions.register("crime", function (s, body) {
    var id = body.crime || body.id || body.crimeId;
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
    attempt: attempt
  };
})(typeof window !== "undefined" ? window : globalThis);
