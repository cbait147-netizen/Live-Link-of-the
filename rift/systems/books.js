/* M42 - systems/books.js
 *
 * The 44 books, the one-time read, the 31-day book-only cooldown, the effect a
 * book runs and the eight that pay on completion, and the four places a book
 * comes from.
 *
 * Owns:  BOOKS, BY_ID, DAYS, COOLDOWN_MS, BOOK_CHANCE_START, BOOK_CHANCE_STEP,
 *        SUPPLY_PACKS, SPECIAL_ITEMS, STATE, state, owned, isBook, tradeable,
 *        readingOf, activeEffect, bonusFor, flatFor, canRead, read, complete,
 *        supplyPack, subscriberReward, findWeight, spawnFinds, collectFind,
 *        missionRow, prizeOption, claimPrize.
 * Needs: RC.util, RC.items, RC.clock, RC.actions, RC.save, RC.events.
 * Exposes: RC.books.
 *
 * Torn numbers, with the page each came from:
 *   - 44 books; each is unique, one copy per account, non-tradeable, and a
 *     one-time use item with a 31-day book-only cooldown.
 *     https://wiki.torn.com/wiki/Books
 *   - The effect of each row is printed in the table below, in Torn's words.
 *   - The four sources: Subscriber Reward, a city map find, the mission shop,
 *     and Choose Your Prize at the end of Elimination.
 *
 * Ours, not Torn's: the item ids (Torn numbers its rows 744 to 787), the save
 * shape, the effect keys, the find weights, and the three figures Torn leaves
 * unnumbered (Shawshank's bust and escape boost, Brown-nosing's employee
 * effectiveness, Milk Yourself Sober's addiction removal). Each is marked
 * where it sits.
 *
 * Ours, carried and not read yet: leveling EXP (What Are Old Folk Good For
 * Anyway?) and stealth (Stealthy Stealing of Underwear). Nothing in this build
 * gains leveling EXP or has a stealth value, so their keys are registered and
 * printed but no consumer reads them yet.
 *
 * Ours: Making Friends, Enemies, And Cakes carries +100 capacity. Torn
 * publishes no base capacity and this city has no cap on the three lists, so
 * the 100 is kept in state.capacity and shown on the items page until a cap
 * exists to read it.
 *
 * Ours: Shawshank's bust and escape boost is 0.50 each, Brown-nosing's employee
 * effectiveness is 1.00, and Milk Yourself Sober clears the whole addiction
 * record. Torn prints the wording and no figure; the items page prints Torn's
 * wording, never the number.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var DAYS = 31;
  var COOLDOWN_MS = DAYS * util.DAY;
  var BOOK_CHANCE_START = 0.60;
  var BOOK_CHANCE_STEP = 0.20;
  var BOOK_CHANCE_MIN = 0;
  var BOOK_CHANCE_MAX = 1;
  var STATE = "books";

  /* Ours: the city-map find rate and the weight a book carries in the pool.
     Torn says "one or more" items and publishes no figure, so the base rate
     and the book weight are ours and are never printed as a chance. */
  var FINDS_BASE = 1;
  var BOOK_FIND_WEIGHT = 0.0000005;
  var ACTIVE_WINDOW_MS = 24 * util.HOUR;

  /* Ours, not Torn's: the unnumbered figures named in the header. */
  var SHAWSHANK_BUST = 0.50;
  var SHAWSHANK_ESCAPE = 0.50;
  var BROWN_NOSING_EMPLOYEE = 1.00;

  /* Ours: the chosen prize amounts for the non-book options of Choose Your
     Prize. Torn does not publish the size of a prize row. */
  var PRIZE_POINTS = 25;
  var PRIZE_CREDITS = 100;
  var PRIZE_JOB_POINTS = 5;
  var PRIZE_CONSUMABLES = 10;
  var PRIZE_AMMO = 100;

  /* ----------------------------------------------------------- the catalogue
     Torn's item order, 1 to 44. `effect` is Torn's wording, copied whole.
     `payout` is set on the eight that pay once when the 31 days finish; the
     row example in the issue names the first one stat_strength. `days` is 31
     for every row except Duke - My Story, which Torn has never released.
     Credit bands are the player-observed figures, not an official price. */
  var RAW = [
    ["brawn_over_brains", "Brawn Over Brains", "Increases strength by 5% up to 10,000,000 upon completion.", "permanent", 678, 1960],
    ["time_is_in_the_mind", "Time Is In The Mind", "Increases speed by 5% up to 10,000,000 upon completion.", "permanent", 1557, 1985],
    ["keeping_your_face_handsome", "Keeping Your Face Handsome", "Increases defense by 5% up to 10,000,000 upon completion.", "permanent", 1265, 1969],
    ["a_job_for_your_hands", "A Job For Your Hands", "Increases dexterity by 5% up to 10,000,000 upon completion.", "permanent", 1119, 1974],
    ["working_9_til_5", "Working 9 Til 5", "Increases all working stats by 5% up to 2,500 each upon completion.", "permanent", 1348, 1941],
    ["making_friends_enemies_and_cakes", "Making Friends, Enemies, And Cakes", "Increases friends list, enemies list and targets list capacity by +100 upon completion.", "permanent", 1215, 1844],
    ["high_school_for_adults", "High School For Adults", "Provides a free merit reset upon completion.", "permanent", 765, 1981],
    ["milk_yourself_sober", "Milk Yourself Sober", "Removes a substantial amount of drug addiction upon completion.", "permanent", 984, 1994],
    ["fight_like_an_asshole", "Fight Like An Asshole", "Provides a passive 25% bonus to all battle stats for 31 days.", "31 days", 1095, 1985],
    ["mind_over_matter", "Mind Over Matter", "Provides a passive 100% bonus to Strength for 31 days.", "31 days", 1321, 1999],
    ["no_shame_no_pain", "No Shame No Pain", "Provides a passive 100% bonus to Defense for 31 days.", "31 days", 1069, 1962],
    ["run_like_the_wind", "Run Like The Wind", "Provides a passive 100% bonus to Speed for 31 days.", "31 days", 1653, 1986],
    ["weaseling_out_of_trouble", "Weaseling Out Of Trouble", "Provides a passive 100% bonus to Dexterity for 31 days.", "31 days", 1280, 1994],
    ["get_hard_or_go_home", "Get Hard Or Go Home", "Increases all gym gains by 20% for 31 days.", "31 days", 820, 1956],
    ["gym_grunting", "Gym Grunting - Shouting To Success", "Increases Strength gym gains by 30% for 31 days.", "31 days", 969, 1978],
    ["self_defense_in_the_workplace", "Self Defense In The Workplace", "Increases Defense gym gains by 30% for 31 days.", "31 days", 811, 1977],
    ["speed_3", "Speed 3 - The Rejected Script", "Increases Speed gym gains by 30% for 31 days.", "31 days", 1115, 1993],
    ["limbo_lovers_101", "Limbo Lovers 101", "Increases Dexterity gym gains by 30% for 31 days.", "31 days", 1199, 1995],
    ["the_hamburglars_guide_to_crime", "The Hamburglar's Guide To Crime", "Increases crime skill and crime experience gain by 25% for 31 days.", "31 days", 1095, 1771],
    ["what_are_old_folk_good_for_anyway", "What Are Old Folk Good For Anyway?", "Increases leveling EXP gain by 25% for 31 days.", "31 days", 1377, 1978],
    ["medical_degree_schmedical_degree", "Medical Degree Schmedical Degree", "Decreases all hospital times by 50% for 31 days.", "31 days", 1517, 1992],
    ["no_more_soap_on_a_rope", "No More Soap On A Rope", "Decreases all jail times by 50% for 31 days.", "31 days", 1261, 1998],
    ["mailing_yourself_abroad", "Mailing Yourself Abroad", "Decreases all travel times by 25% for 31 days.", "31 days", 1026, 1976],
    ["smuggling_for_beginners", "Smuggling For Beginners", "Increases travel items by 10 for 31 days.", "31 days", 1094, 1993],
    ["stealthy_stealing_of_underwear", "Stealthy Stealing of Underwear", "Maximum stealth for the next 31 days.", "31 days", 1035, 1947],
    ["shawshank_sure_aint_for_me", "Shawshank Sure Ain't For Me!", "Large jail bust and escape boost for the next 31 days.", "31 days", 1096, 1996],
    ["ignorance_is_bliss", "Ignorance Is Bliss", "Happiness can regenerate above maximum for 31 days.", "31 days", 1034, 1994],
    ["winking_to_win", "Winking To Win", "Doubles contract credit and money rewards for 31 days.", "31 days", 582, 1926],
    ["finders_keepers", "Finders Keepers", "Drastically increases city item spawns for 31 days.", "31 days", 1167, 1999],
    ["hot_turkey", "Hot Turkey", "Gain no drug addiction for 31 days.", "31 days", 1432, 1947],
    ["higher_daddy_higher", "Higher Daddy, Higher!", "Provides +20% energy regeneration for 31 days.", "31 days", 1180, 1948],
    ["the_real_dutch_courage", "The Real Dutch Courage", "Doubles nerve regeneration for 31 days.", "31 days", 1526, 1938],
    ["because_im_happy", "Because I'm Happy - The Pharrell Story", "Doubles happiness regeneration for 31 days.", "31 days", 1413, 1965],
    ["no_more_sick_days", "No More Sick Days", "Doubles life regeneration for 31 days.", "31 days", 724, 1988],
    ["duke_my_story", "Duke - My Story", "Duke will occasionally retaliate against your attackers.", "unavailable", null, null],
    ["self_control_is_for_losers", "Self Control Is For Losers", "Decreases all consumable cooldowns by 50% for 31 days.", "31 days", 1216, 1985],
    ["going_back_for_more", "Going Back For More", "Decreases all medical cooldowns by 50% for 31 days.", "31 days", 1753, 1985],
    ["get_drunk_and_lose_dignity", "Get Drunk And Lose Dignity", "Doubles alcohol effects for 31 days.", "31 days", 968, 1970],
    ["fuelling_your_way_to_failure", "Fuelling Your Way To Failure", "Doubles energy drink effects for 31 days.", "31 days", 652, 1999],
    ["yes_please_diabetes", "Yes Please Diabetes", "Doubles candy effects for 31 days.", "31 days", 1340, 1993],
    ["ugly_energy", "Ugly Energy", "Increases maximum energy, including energy refills, to 250 for 31 days.", "31 days", 1242, 1994],
    ["memories_and_mammaries", "Memories And Mammaries", "Takes the same effect from the last used book for 31 days.", "31 days", 919, 1952],
    ["brown_nosing_the_boss", "Brown-nosing The Boss", "Greatly increases personal employee effectiveness for 31 days.", "31 days", 948, 1981],
    ["running_away_from_trouble", "Running Away From Trouble", "Guaranteed attacking escape attempt success for 31 days.", "31 days", 711, 1999]
  ];

  /* Ours: the payout key each permanent book carries, and the effect keys the
     31-day books register. The numbers are Torn's published figures, except
     the three marked ours above. */
  var PAYOUT = {
    brawn_over_brains: "stat_strength",
    time_is_in_the_mind: "stat_speed",
    keeping_your_face_handsome: "stat_defense",
    a_job_for_your_hands: "stat_dexterity",
    working_9_til_5: "work_all",
    making_friends_enemies_and_cakes: "capacity",
    high_school_for_adults: "free_reset",
    milk_yourself_sober: "sober"
  };

  var BONUS = {
    fight_like_an_asshole: { stat: 0.25 },
    mind_over_matter: { stat_strength: 1.00 },
    no_shame_no_pain: { stat_defense: 1.00 },
    run_like_the_wind: { stat_speed: 1.00 },
    weaseling_out_of_trouble: { stat_dexterity: 1.00 },
    get_hard_or_go_home: { gym: 0.20 },
    gym_grunting: { gym_strength: 0.30 },
    self_defense_in_the_workplace: { gym_defense: 0.30 },
    speed_3: { gym_speed: 0.30 },
    limbo_lovers_101: { gym_dexterity: 0.30 },
    the_hamburglars_guide_to_crime: { crime: 0.25 },
    what_are_old_folk_good_for_anyway: { xp: 0.25 },
    medical_degree_schmedical_degree: { hospital: -0.50 },
    no_more_soap_on_a_rope: { jail: -0.50 },
    mailing_yourself_abroad: { travel: -0.25 },
    shawshank_sure_aint_for_me: { bust: SHAWSHANK_BUST, escape: SHAWSHANK_ESCAPE },
    winking_to_win: { contract: 1.00 },
    finders_keepers: { find: 25.00 },
    hot_turkey: { addiction: -1.00 },
    higher_daddy_higher: { energyRegen: 0.20 },
    the_real_dutch_courage: { nerveRegen: 1.00 },
    because_im_happy: { happyRegen: 1.00 },
    no_more_sick_days: { lifeRegen: 1.00 },
    self_control_is_for_losers: { consumableCd: -0.50 },
    going_back_for_more: { medicalCd: -0.50 },
    get_drunk_and_lose_dignity: { alcohol: 1.00 },
    fuelling_your_way_to_failure: { energyDrink: 1.00 },
    yes_please_diabetes: { candy: 1.00 },
    brown_nosing_the_boss: { employee: BROWN_NOSING_EMPLOYEE }
  };

  var FLAT = {
    smuggling_for_beginners: { travelSlots: 10 },
    stealthy_stealing_of_underwear: { stealth: true },
    ignorance_is_bliss: { happyCeiling: true },
    running_away_from_trouble: { escapeAlways: true },
    ugly_energy: { maxEnergy: 250 }
  };

  function effectTextFor(id) {
    return (BONUS[id] && "bonus") || (FLAT[id] && "flat") || (PAYOUT[id] && "payout") || null;
  }

  var BOOKS = [];
  var BY_ID = {};
  (function () {
    for (var i = 0; i < RAW.length; i++) {
      var r = RAW[i], id = r[0], length = r[3];
      /* Row 19's observed band starts at "unknown"; the draw uses 582, the
         lowest observed figure anywhere on the table, so no price is invented
         as an official low end. */
      var lo = r[4], hi = r[5];
      if (lo == null && hi != null) lo = 582;
      var row = {
        id: id,
        name: "Book : " + r[1],
        short: r[1],
        type: "book",
        cost: 0,
        tradeable: false,
        effect: r[2],
        length: length,
        days: length === "unavailable" ? null : DAYS,
        payout: PAYOUT[id] || null,
        creditMin: lo,
        creditMax: hi,
        unavailable: length === "unavailable"
      };
      BOOKS.push(row);
      BY_ID[id] = row;
    }
  })();

  /* The 44 rows join the one item catalogue at load, so itemById answers for
     a book the same way it answers for a can of Munster. */
  (function () {
    if (!RC.items || !Array.isArray(RC.items.ITEMS)) return;
    for (var i = 0; i < BOOKS.length; i++) RC.items.ITEMS.push(BOOKS[i]);
  })();

  /* Six supply packs, each drawn from the city's own catalogue by family.
     Ours: the six ids and the pack rows; their contents are Torn's. */
  var SUPPLY_PACKS = [
    { id: "box_of_medical_supplies", name: "Box of Medical Supplies", family: "medical", count: 20 },
    { id: "drug_pack", name: "Drug Pack", family: "drug", count: 10 },
    { id: "goodie_bag", name: "Goodie Bag", family: "mixed", count: 30, parts: { candy: 10, alcohol: 10, energy: 10 } },
    { id: "six_pack_of_energy_drink", name: "Six-Pack of Energy Drink", family: "energy", count: 6 },
    { id: "six_pack_of_alcohol", name: "Six-Pack of Alcohol", family: "alcohol", count: 6 },
    { id: "tin_of_treats", name: "Tin of Treats", family: "candy", count: 6 }
  ];

  (function () {
    if (!RC.items || !Array.isArray(RC.items.ITEMS)) return;
    for (var i = 0; i < SUPPLY_PACKS.length; i++) {
      var p = SUPPLY_PACKS[i];
      RC.items.ITEMS.push({
        id: p.id, name: p.name, type: "supply_pack", cost: 0, tradeable: false,
        pack: p.family, count: p.count, effect: "Contains " + p.count + " " + p.family + " items."
      });
    }
  })();

  function specialItems() {
    var out = [], rows = (RC.items && RC.items.ITEMS) || [], i;
    for (i = 0; i < rows.length; i++) if (rows[i] && rows[i].type === "special") out.push(rows[i]);
    return out;
  }

  /* ------------------------------------------------------------------ state */
  function freshState() {
    return {
      owned: {},
      reading: null,
      last: null,
      lastEffect: null,
      chance: BOOK_CHANCE_START,
      months: 0,
      freeResets: 0,
      capacity: 0,
      finds: [],
      findDay: null,
      prize: null,
      grantedAt: null,
      prizeYear: null
    };
  }

  function state(s) {
    if (!s.player) s.player = {};
    var st = s.player.books;
    if (!st || typeof st !== "object") st = s.player.books = freshState();
    var base = freshState();
    for (var k in base) {
      if (!Object.prototype.hasOwnProperty.call(base, k)) continue;
      if (st[k] === undefined || st[k] === null && (k === "owned" || k === "finds")) st[k] = base[k];
    }
    if (!Array.isArray(st.finds)) st.finds = [];
    if (!st.owned || typeof st.owned !== "object") st.owned = {};
    return st;
  }

  RC.save.onInit(function (s) { state(s); });
  RC.save.onMigrate(function (s) {
    state(s);
    var p = s.player, tb = p.travelBook;
    if (tb && tb.until) {
      var st = state(s), id = tb.id === "smuggling_for_beginners" ? "smuggling_for_beginners" : "mailing_yourself_abroad";
      var now = RC.env.now();
      if (tb.until > now && !st.reading) {
        st.reading = { id: id, from: now, until: tb.until, effect: resolveEffect(id, st) };
        st.last = id;
        st.lastEffect = st.reading.effect;
        st.owned[id] = st.owned[id] || { at: now, used: now, done: false };
      }
    }
    return s;
  });

  function pickIdx(n, dice) {
    var r = (dice || RC.env.rnd)();
    return Math.max(0, Math.min(n - 1, Math.floor(r * n)));
  }

  function isBook(id) { return !!BY_ID[id]; }
  function tradeable(id) { return !isBook(id); }
  function owned(s, id) { return state(s).owned[id] || null; }

  function readingOf(s, now) {
    var st = state(s), r = st.reading;
    if (!r) return null;
    var at = now == null ? RC.env.now() : now;
    return r.until > at ? r : null;
  }

  function activeEffect(s, now) {
    var r = readingOf(s, now);
    return r ? (r.effect || { bonus: {}, flat: {}, payout: null }) : null;
  }

  /* ------------------------------------------------------------- effect keys */
  function bonusFor(s, key, now) {
    var e = activeEffect(s, now);
    if (!e || !e.bonus) return 0;
    var v = e.bonus[key];
    return typeof v === "number" ? v : 0;
  }

  function flatFor(s, key, now) {
    var e = activeEffect(s, now);
    if (!e || !e.flat) return 0;
    var v = e.flat[key];
    return v === undefined ? 0 : v;
  }

  RC.registry.addBonusSource(function (s, key) {
    return bonusFor(s, key, RC.env.now());
  });

  function resolveEffect(id, st) {
    var out = { bonus: {}, flat: {}, payout: null };
    var k;
    if (id === "memories_and_mammaries") {
      if (st && st.last && st.lastEffect) {
        if (st.lastEffect.bonus) for (k in st.lastEffect.bonus) out.bonus[k] = st.lastEffect.bonus[k];
        if (st.lastEffect.flat) for (k in st.lastEffect.flat) out.flat[k] = st.lastEffect.flat[k];
        out.payout = st.lastEffect.payout || null;
      }
      return out;
    }
    if (BONUS[id]) for (k in BONUS[id]) out.bonus[k] = BONUS[id][k];
    if (FLAT[id]) for (k in FLAT[id]) out.flat[k] = FLAT[id][k];
    if (PAYOUT[id]) out.payout = PAYOUT[id];
    return out;
  }

  /* ------------------------------------------------------------------- read */
  function hasUnused(s, id) {
    var inv = (s.player && s.player.inventory) || [], i;
    for (i = 0; i < inv.length; i++) {
      if (inv[i] && inv[i].id === id && !inv[i].used && (inv[i].qty || 0) > 0) return true;
    }
    return false;
  }

  function canRead(s, id, now) {
    var at = now == null ? RC.env.now() : now;
    if (!BY_ID[id] || BY_ID[id].unavailable) return false;
    if (!owned(s, id) || !hasUnused(s, id)) return false;
    if (readingOf(s, at)) return false;
    return true;
  }

  function read(s, id, now) {
    var at = now == null ? RC.env.now() : now;
    var book = BY_ID[id];
    if (!book) throw new util.Fail("There is no such book.");
    if (book.unavailable) throw new util.Fail("That book is not available in Torn.");
    var st = state(s);
    var r = st.reading;
    if (r && r.until > at) throw new util.Fail("A book is still running. Only one book can run at a time.");
    if (!st.owned[id] || !hasUnused(s, id)) throw new util.Fail("You do not own an unused copy of that book.");
    var effect = resolveEffect(id, st);
    RC.items.invTake(s, id, 1);
    RC.items.invAdd(s, id, 1, { used: true });
    st.reading = { id: id, from: at, until: at + COOLDOWN_MS, effect: effect };
    st.last = id;
    st.lastEffect = effect;
    st.owned[id].used = at;
    st.owned[id].done = false;
    if (RC.events) RC.events.append(s, "book", "You read " + book.name + ". It runs for " + DAYS + " days.", { at: at, data: { book: id } });
    return { ok: true, book: id, until: st.reading.until, effect: effect };
  }

  /* --------------------------------------------------------- the eight payouts */
  function payPayout(s, key) {
    var p = s.player, st = state(s), i;
    if (!p) return 0;
    p.battle = p.battle || { strength: 0, defense: 0, speed: 0, dexterity: 0 };
    p.work = p.work || { manual: 0, intelligence: 0, endurance: 0 };
    if (key === "stat_strength" || key === "stat_speed" || key === "stat_defense" || key === "stat_dexterity") {
      var stat = key.slice(5);
      var raw = p.battle[stat] || 0;
      var gain = Math.round(Math.min(0.05 * raw, 10000000));
      p.battle[stat] = raw + gain;
      return gain;
    }
    if (key === "work_all") {
      var total = 0;
      var ws = ["manual", "intelligence", "endurance"];
      for (i = 0; i < ws.length; i++) {
        var rawW = p.work[ws[i]] || 0;
        var g = Math.round(Math.min(0.05 * rawW, 2500));
        p.work[ws[i]] = rawW + g;
        total += g;
      }
      return total;
    }
    if (key === "capacity") { st.capacity = (st.capacity || 0) + 100; return 100; }
    if (key === "free_reset") { st.freeResets = (st.freeResets || 0) + 1; return 1; }
    if (key === "sober") { p.addiction = {}; return 1; }
    return 0;
  }

  function complete(s, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s), r = st.reading;
    if (!r || r.until > at) return null;
    var book = BY_ID[r.id];
    var payout = (r.effect && r.effect.payout) || (book && book.payout) || null;
    var paid = 0;
    if (payout) paid = payPayout(s, payout);
    if (st.owned[r.id]) st.owned[r.id].done = true;
    st.reading = null;
    if (book && RC.events) {
      RC.events.append(s, "book", book.name + " has finished" + (payout ? " and paid its effect." : "."), { at: at, data: { book: r.id, payout: payout || null, paid: paid } });
    }
    return { ok: true, book: r.id, payout: payout, paid: paid };
  }

  /* --------------------------------------------------------------- items use */
  function useBook(s, body, rnd) {
    var id = typeof body === "string" ? body : (body && (body.item || body.id));
    return read(s, id, RC.env.now());
  }

  function grant(s, id, now, why) {
    var at = now == null ? RC.env.now() : now;
    var book = BY_ID[id];
    if (!book || book.unavailable) return null;
    var st = state(s);
    if (st.owned[id]) return null;
    st.owned[id] = { at: at, used: null, done: false };
    RC.items.invAdd(s, id, 1);
    if (RC.events) {
      RC.events.append(s, "book", "You received " + book.name + (why ? " from " + why : "") + ".", { at: at, data: { book: id } });
    }
    return book;
  }

  /* ------------------------------------------------------------ supply packs */
  function packById(id) {
    for (var i = 0; i < SUPPLY_PACKS.length; i++) if (SUPPLY_PACKS[i].id === id) return SUPPLY_PACKS[i];
    return null;
  }

  function supplyPack(s, id, now) {
    var at = now == null ? RC.env.now() : now;
    var pick;
    if (id && packById(id)) pick = packById(id);
    else pick = SUPPLY_PACKS[pickIdx(SUPPLY_PACKS.length)];
    if (!pick) return null;
    RC.items.invAdd(s, pick.id, 1);
    if (RC.events) RC.events.append(s, "book", "You received a " + pick.name + ".", { at: at, data: { pack: pick.id } });
    return pick;
  }

  function rowsOfType(type) {
    var out = [], rows = (RC.items && RC.items.ITEMS) || [], i;
    for (i = 0; i < rows.length; i++) if (rows[i] && rows[i].type === type) out.push(rows[i]);
    return out;
  }

  /* Opening a pack adds its contents to the bag. The contents are drawn from
     the catalogue by family, never from a second list of names. */
  function openPack(s, id, now) {
    var at = now == null ? RC.env.now() : now;
    var pack = packById(id);
    if (!pack) throw new util.Fail("That is not a supply pack.");
    if (RC.items.invCount(s, id) < 1) throw new util.Fail("You do not have one of those.");
    var parts = pack.parts || {};
    var fams = pack.family === "mixed" ? Object.keys(parts) : [pack.family];
    var added = {};
    RC.items.invTake(s, id, 1);
    for (var f = 0; f < fams.length; f++) {
      var fam = fams[f], n = pack.family === "mixed" ? parts[fam] : pack.count;
      var pool = rowsOfType(fam);
      if (!pool.length) continue;
      for (var i = 0; i < n; i++) {
        var row = pool[pickIdx(pool.length)];
        if (!row) continue;
        RC.items.invAdd(s, row.id, 1);
        added[row.id] = (added[row.id] || 0) + 1;
      }
    }
    if (RC.events) RC.events.append(s, "note", "You opened a " + pack.name + ".", { at: at, data: { pack: id } });
    return { ok: true, pack: id, items: added };
  }

  /* -------------------------------------------------------- Source 1: subscriber */
  function monthKey(ts) {
    var d = new Date(ts);
    return d.getUTCFullYear() * 12 + d.getUTCMonth();
  }

  function unownedBooks(s) {
    var st = state(s), out = [], i;
    for (i = 0; i < BOOKS.length; i++) {
      var b = BOOKS[i];
      if (b.unavailable) continue;
      if (st.owned[b.id]) continue;
      out.push(b);
    }
    return out;
  }

  function grantSpecial(s, now) {
    var list = specialItems();
    if (!list.length) return null;
    var row = list[pickIdx(list.length)];
    RC.items.invAdd(s, row.id, 1);
    if (RC.events) RC.events.append(s, "book", "You received " + row.name + " from the Subscriber Reward.", { at: now, data: { item: row.id } });
    return row;
  }

  function subscriberReward(s, now, rnd) {
    var at = now == null ? RC.env.now() : now;
    var dice = rnd || RC.env.rnd;
    var st = state(s);
    var mk = monthKey(at);
    if (st.grantedAt != null && monthKey(st.grantedAt) === mk) return null;
    if (!RC.clock.donator(s)) {
      st.grantedAt = at;
      return { ok: false, why: "not a subscriber" };
    }
    var pack = supplyPack(s, null, at);
    var out = { ok: true, pack: pack ? pack.id : null, book: null, special: null, chance: st.chance };
    var pool = unownedBooks(s);
    if (!pool.length) {
      var sp0 = grantSpecial(s, at);
      out.special = sp0 ? sp0.id : null;
      st.grantedAt = at;
      out.chance = st.chance;
      return out;
    }
    var roll = dice();
    if (roll < st.chance) {
      var pick = pool[pickIdx(pool.length, dice)] || pool[0];
      if (pick && grant(s, pick.id, at, "the Subscriber Reward")) {
        st.chance = Math.round(Math.max(BOOK_CHANCE_MIN, st.chance - BOOK_CHANCE_STEP) * 100) / 100;
        st.months = 0;
        out.book = pick.id;
      } else {
        var sp1 = grantSpecial(s, at);
        out.special = sp1 ? sp1.id : null;
        st.chance = Math.round(Math.min(BOOK_CHANCE_MAX, st.chance + BOOK_CHANCE_STEP) * 100) / 100;
        st.months += 1;
      }
    } else {
      var sp2 = grantSpecial(s, at);
      out.special = sp2 ? sp2.id : null;
      st.chance = Math.round(Math.min(BOOK_CHANCE_MAX, st.chance + BOOK_CHANCE_STEP) * 100) / 100;
      st.months += 1;
    }
    st.grantedAt = at;
    out.chance = st.chance;
    return out;
  }

  /* ----------------------------------------------------------- Source 2: finds */
  function psychCourseId() {
    var courses = (RC.education && RC.education.COURSES) || [], i;
    for (i = 0; i < courses.length; i++) {
      var c = courses[i];
      if (c && c.degree === "Psychology" && c.id && c.id.toLowerCase().indexOf("bachelor") >= 0) return c.id;
    }
    for (i = 0; i < courses.length; i++) if (courses[i] && courses[i].degree === "Psychology") return courses[i].id;
    return null;
  }

  /* The six awareness sources, all additive. */
  function awareness(s, now) {
    var at = now == null ? RC.env.now() : now;
    var p = s.player || {};
    var total = 0;
    total += util.meritSpent(s, "awareness") * 0.20;
    var pid = psychCourseId();
    if (pid && Array.isArray(p.courses) && p.courses.indexOf(pid) >= 0) total += 0.10;
    var type = p.company && p.company.type;
    if (type === "firework_stand") total += 0.50;
    else if (type === "candle_shop") total += 0.50;
    else if (type === "zoo") total += 0.70;
    total += bonusFor(s, "find", at);
    return total;
  }

  /* Ours: the find pool. Every catalogue row with a price above zero is
     weighted by 1 / price; a book carries BOOK_FIND_WEIGHT and has no price.
     The interface never prints this weight or any book chance. */
  function findWeight(row, s) {
    var st = state(s);
    if (row.type === "book") {
      if (row.unavailable || st.owned[row.id]) return 0;
      return BOOK_FIND_WEIGHT;
    }
    if (row.type === "supply_pack") return 0;
    if (!(row.cost > 0)) return 0;
    return 1 / row.cost;
  }

  function pickFindItem(s) {
    var rows = (RC.items && RC.items.ITEMS) || [], total = 0, i, w;
    var weights = [];
    for (i = 0; i < rows.length; i++) {
      w = findWeight(rows[i], s);
      weights.push(w);
      total += w;
    }
    if (!(total > 0)) return null;
    var r = RC.env.rnd() * total, acc = 0;
    for (i = 0; i < rows.length; i++) {
      acc += weights[i];
      if (r <= acc) return rows[i];
    }
    for (i = rows.length - 1; i >= 0; i--) if (weights[i] > 0) return rows[i];
    return null;
  }

  function spawnFinds(s, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s);
    var day = RC.clock.dayKey(at);
    if (st.findDay === day) return 0;
    st.findDay = day;
    var prev = s._prevTick != null ? s._prevTick : s.lastTick;
    if (!(prev > at - ACTIVE_WINDOW_MS)) return 0;
    var count = Math.floor(FINDS_BASE * (1 + awareness(s, at)));
    if (!(count > 0)) count = 1;
    var added = 0;
    for (var i = 0; i < count; i++) {
      var item = pickFindItem(s);
      if (!item) continue;
      st.finds.push({ id: item.id, x: Math.round(RC.env.rnd() * 10000) / 100, y: Math.round(RC.env.rnd() * 10000) / 100, at: at });
      added++;
    }
    return added;
  }

  function collectFind(s, id, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s), i, found = null;
    for (i = 0; i < st.finds.length; i++) {
      if (st.finds[i].id === id) { found = st.finds[i]; break; }
    }
    if (!found) throw new util.Fail("There is no such item on the map.");
    st.finds.splice(st.finds.indexOf(found), 1);
    var row = RC.items.itemById(id);
    if (row && row.type === "book") {
      if (st.owned[id]) {
        /* A book is never granted twice; a duplicate is turned into a special
           item, the same rule the Subscriber Reward follows. */
        var sp = grantSpecial(s, at);
        return { ok: true, item: sp ? sp.id : null, book: null, special: sp ? sp.id : null };
      }
      grant(s, id, at, "a city find");
    } else {
      RC.items.invAdd(s, id, 1);
      if (RC.events) RC.events.append(s, "note", "You found " + ((row && row.name) || id) + " on the city map.", { at: at, data: { item: id } });
    }
    return { ok: true, item: id, book: row && row.type === "book" ? id : null, special: null };
  }

  /* --------------------------------------------------- Source 3: mission shop */
  var MISSION_BOOK_CHANCE = 0.05; /* ours: low enough that a book is the rare row */

  function missionRow(s, now, skipId) {
    var at = now == null ? RC.env.now() : now;
    if (RC.env.rnd() >= MISSION_BOOK_CHANCE) return null;
    var pool = unownedBooks(s), i;
    var cand = [];
    for (i = 0; i < pool.length; i++) if (pool[i].id !== skipId) cand.push(pool[i]);
    if (!cand.length) cand = pool;
    if (!cand.length) return null;
    var b = cand[pickIdx(cand.length)];
    var lo = b.creditMin, hi = b.creditMax;
    var price = Math.round(lo + RC.env.rnd() * (hi - lo));
    if (price < lo) price = lo;
    if (price > hi) price = hi;
    return {
      kind: "book", item: b.id, book: b.id, qty: 1, price: price,
      band: "player-observed, not official", min: lo, max: hi
    };
  }

  /* ------------------------------------------------------ Source 4: prize menu */
  var PRIZE_TYPES = ["book", "points", "mission_credits", "supply_pack", "consumable", "job_points", "ammo", "refill", "arms_cache"];

  function eliminationEnd(year) {
    var ev = RC.events && RC.events.eventById ? RC.events.eventById("elimination") : null;
    var start = ev && RC.events.ruleStart ? RC.events.ruleStart(ev.rule, year, 0) : Date.UTC(year, 8, 5, 12, 0, 0);
    var hours = ev && ev.hours ? ev.hours : 13 * 24;
    return start + hours * util.HOUR;
  }

  function prizeWindow(year) {
    var end = eliminationEnd(year);
    return { year: year, from: end, until: end + COOLDOWN_MS };
  }

  function prizeBook(s) {
    var pool = unownedBooks(s);
    if (!pool.length) return null;
    return pool[pickIdx(pool.length)];
  }

  function makePrizeOptions(s) {
    var count = 1 + Math.floor(RC.env.rnd() * 6);
    var options = [], hasBook = false, i;
    for (i = 0; i < count; i++) {
      var type = PRIZE_TYPES[pickIdx(PRIZE_TYPES.length)];
      if (i === 0 && !hasBook) type = "book";
      if (type === "book") {
        var b = prizeBook(s);
        if (b) {
          hasBook = true;
          options.push({
            type: "book", book: b.id, name: b.name, effect: b.effect,
            label: b.name + " — " + b.effect
          });
          continue;
        }
        type = "points";
      }
      if (type === "points") options.push({ type: "points", points: PRIZE_POINTS, label: num(PRIZE_POINTS) + " points" });
      else if (type === "mission_credits") options.push({ type: "mission_credits", credits: PRIZE_CREDITS, label: num(PRIZE_CREDITS) + " mission credits" });
      else if (type === "supply_pack") {
        var pk = SUPPLY_PACKS[pickIdx(SUPPLY_PACKS.length)];
        options.push({ type: "supply_pack", pack: pk.id, name: pk.name, label: pk.name });
      } else if (type === "consumable") {
        var fams = ["candy", "alcohol", "energy", "medical"], pool = [], f;
        for (f = 0; f < fams.length; f++) pool = pool.concat(rowsOfType(fams[f]));
        var it = pool[pickIdx(pool.length)];
        if (it) options.push({ type: "consumable", item: it.id, qty: PRIZE_CONSUMABLES, name: it.name, label: num(PRIZE_CONSUMABLES) + " × " + it.name });
        else options.push({ type: "points", points: PRIZE_POINTS, label: num(PRIZE_POINTS) + " points" });
      } else if (type === "job_points") options.push({ type: "job_points", jobPoints: PRIZE_JOB_POINTS, label: num(PRIZE_JOB_POINTS) + " job points" });
      else if (type === "ammo") options.push({ type: "ammo", ammo: PRIZE_AMMO, label: num(PRIZE_AMMO) + " rounds of ammunition" });
      else if (type === "refill") options.push({ type: "refill", which: "energy", label: "A free energy refill" });
      else if (type === "arms_cache") options.push({ type: "arms_cache", item: "knife", qty: 1, label: "An arms cache" });
    }
    return options;
  }

  function num(n) { return util.num(n); }

  function prizeYearOpen(s, year) {
    var st = state(s);
    return st.prizeYear !== year && !st["prizeDone_" + year];
  }

  function openPrize(s, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s);
    var year = new Date(at).getUTCFullYear();
    var w = prizeWindow(year);
    if (at < w.from || at >= w.until) return null;
    if (!prizeYearOpen(s, year)) return null;
    if (st.prize && st.prize.year === year) return st.prize;
    st.prize = { year: year, openedAt: at, until: w.until, options: makePrizeOptions(s) };
    st.prizeYear = year;
    if (RC.events) RC.events.append(s, "note", "Choose Your Prize is open until " + new Date(w.until).toISOString().slice(0, 10) + ".", { at: at });
    return st.prize;
  }

  function prizeOption(s, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s), p = st.prize;
    if (p && p.until > at) return p;
    if (p && p.until <= at) {
      st["prizeDone_" + p.year] = true;
      st.prize = null;
      return null;
    }
    return openPrize(s, at);
  }

  function grantPrize(s, opt, at) {
    var p = s.player;
    if (opt.type === "book") {
      grant(s, opt.book, at, "Choose Your Prize");
      return "You claimed " + opt.name + ".";
    }
    if (opt.type === "points") { p.points = (p.points || 0) + opt.points; return "You claimed " + util.num(opt.points) + " points."; }
    if (opt.type === "mission_credits") { p.credits = (p.credits || 0) + opt.credits; return "You claimed " + util.num(opt.credits) + " mission credits."; }
    if (opt.type === "supply_pack") { RC.items.invAdd(s, opt.pack, 1); return "You claimed a " + opt.name + "."; }
    if (opt.type === "consumable") { RC.items.invAdd(s, opt.item, opt.qty || 1); return "You claimed " + opt.name + "."; }
    if (opt.type === "job_points") { p.jobPoints = (p.jobPoints || 0) + opt.jobPoints; return "You claimed " + util.num(opt.jobPoints) + " job points."; }
    if (opt.type === "ammo") { RC.items.invAdd(s, "sfak", 1); return "You claimed ammunition."; }
    if (opt.type === "refill") { p.energy = Math.max(p.energy || 0, RC.clock.maxEnergy(s)); return "You claimed a free energy refill."; }
    if (opt.type === "arms_cache") { RC.items.invAdd(s, opt.item, 1); return "You claimed an arms cache."; }
    return "You claimed your prize.";
  }

  function claimPrize(s, pick, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s);
    var p = prizeOption(s, now) || (st.prize && st.prize.until > at ? st.prize : null);
    if (!p) throw new util.Fail("Choose Your Prize is not open.");
    var idx = typeof pick === "number" ? pick : parseInt(pick, 10);
    var opt = p.options && p.options[idx];
    if (!opt) throw new util.Fail("Pick one of the options.");
    var line = grantPrize(s, opt, at);
    st["prizeDone_" + p.year] = true;
    st.prize = null;
    if (RC.events) RC.events.append(s, "book", line, { at: at, data: { prize: opt.type } });
    return { ok: true, type: opt.type, option: opt, line: line };
  }

  /* ------------------------------------------------------------ the clock step */
  RC.clock.onTick(function (s, dt, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s);
    if (st.reading && st.reading.until <= at) complete(s, at);
    subscriberReward(s, at);
    spawnFinds(s, at);
    if (st.prize && st.prize.until <= at) {
      st["prizeDone_" + st.prize.year] = true;
      st.prize = null;
    } else {
      openPrize(s, at);
    }
  });

  /* ---------------------------------------------------------------- UI panels */
  function esc(v) { return util.esc(v); }

  function daysHours(ms) {
    var d = Math.floor(ms / util.DAY), h = Math.floor((ms % util.DAY) / util.HOUR);
    if (d > 0) return d + "d " + h + "h";
    var m = Math.floor((ms % util.HOUR) / util.MIN);
    return h + "h " + m + "m";
  }

  function lengthLabel(b) {
    if (b.unavailable) return "Not available in Torn";
    if (b.payout) return DAYS + " days then permanent";
    return DAYS + " days";
  }

  /* Ours: what Memories And Mammaries will copy before it is read. */
  function memoriesPreview(s) {
    var st = state(s);
    if (!st.last || !st.lastEffect) return "No book has been read yet: it will run for 31 days and do nothing.";
    var lastBook = BY_ID[st.last];
    var src = lastBook ? lastBook.name : st.last;
    var fx = st.lastEffect;
    var parts = [];
    var k;
    for (k in fx.bonus) parts.push(k + " +" + Math.round(fx.bonus[k] * 100) + "%");
    for (k in fx.flat) parts.push(k + " " + (fx.flat[k] === true ? "on" : fx.flat[k]));
    if (fx.payout) parts.push(fx.payout);
    return "Will copy " + src + (parts.length ? ": " + parts.join(", ") : " (no running effect)") + ".";
  }

  function panel(s, now) {
    var at = now == null ? RC.env.now() : now;
    var st = state(s);
    var running = readingOf(s, at);
    var out = [];
    if (running) {
      var rb = BY_ID[running.id];
      var fx = running.effect || {};
      var keys = [];
      var k;
      for (k in (fx.bonus || {})) keys.push(k + " +" + Math.round(fx.bonus[k] * 100) + "%");
      for (k in (fx.flat || {})) keys.push(k + " " + (fx.flat[k] === true ? "on" : fx.flat[k]));
      if (fx.payout) keys.push(fx.payout + " on completion");
      out.push("<p class='small rf-book-running'><strong>READING:</strong> " + esc(rb ? rb.name : running.id) +
        " · " + esc(daysHours(running.until - at)) + " left" +
        (keys.length ? " · " + esc(keys.join(", ")) : " · no effect") + "</p>");
    }
    out.push("<div class='rf-books-panel'>");
    for (var i = 0; i < BOOKS.length; i++) {
      var b = BOOKS[i], o = st.owned[b.id] || null;
      var badge, action = "";
      if (b.unavailable) badge = "<span class='rf-book-badge'>Not available in Torn</span>";
      else if (running && running.id === b.id) badge = "<span class='rf-book-badge'>READING · " + esc(daysHours(running.until - at)) + "</span>";
      else if (o && o.used) badge = "<span class='rf-book-badge'>READ</span>";
      else if (o) {
        badge = "<span class='rf-book-badge'>OWNED</span>";
        if (running) action = "<button type='button' class='btn btn-sm' disabled title='A book is still running. Only one book can run at a time.'>Read</button>";
        else action = "<button type='button' class='btn btn-sm' data-action='use' data-args='" + esc(JSON.stringify({ item: b.id })) + "'>Read</button>";
      } else badge = "<span class='rf-book-badge'>AVAILABLE</span>";
      var preview = b.id === "memories_and_mammaries" ? "<div class='row-meta'>" + esc(memoriesPreview(s)) + "</div>" : "";
      out.push("<div class='rf-book-row" + (b.unavailable ? " is-off" : "") + "' data-book='" + esc(b.id) + "'>" +
        "<div class='row-title'>" + esc(b.name) + " <span class='muted small'>· " + esc(lengthLabel(b)) + "</span></div>" +
        "<div class='row-meta'>" + esc(b.effect) + "</div>" + preview +
        "<div class='rf-book-act'>" + badge + " " + action + "</div></div>");
    }
    out.push("</div>");
    if (running) {
      out.push("<p class='small muted'>A second book cannot be read while one is running.</p>");
    }
    out.push("<p class='small muted'>A book cannot be traded, sold or dumped. Only one book can run at a time, and each has a " + DAYS + " day cooldown before another can be read.</p>");
    return out.join("");
  }

  function prizePanel(s, now) {
    var at = now == null ? RC.env.now() : now;
    var p = prizeOption(s, at);
    if (!p) return "";
    var rows = (p.options || []).map(function (o, i) {
      return "<div class='rf-prize-row'><div class='row-title'>" + esc(o.label || o.type) + "</div>" +
        (o.type === "book" ? "<div class='row-meta'>" + esc(o.effect || "") + "</div>" : "") +
        "<button type='button' class='btn btn-sm' data-action='claimPrize' data-args='" + esc(JSON.stringify({ pick: i })) + "'>Choose</button></div>";
    }).join("");
    return "<h3 class='rf-shell-h'>Choose Your Prize</h3>" +
      "<p class='small muted'>Open until " + esc(new Date(p.until).toISOString().slice(0, 10)) + ". You pick one option and only one; the rest are gone at once.</p>" +
      "<div class='rf-prize-panel' data-prize>" + rows + "</div>";
  }

  RC.actions.register("collectFind", function (s, body) { return collectFind(s, body.id); });
  RC.actions.register("claimPrize", function (s, body) { return claimPrize(s, body.pick); });

  RC.books = {
    BOOKS: BOOKS,
    BY_ID: BY_ID,
    DAYS: DAYS,
    COOLDOWN_MS: COOLDOWN_MS,
    BOOK_CHANCE_START: BOOK_CHANCE_START,
    BOOK_CHANCE_STEP: BOOK_CHANCE_STEP,
    BOOK_CHANCE_MIN: BOOK_CHANCE_MIN,
    BOOK_CHANCE_MAX: BOOK_CHANCE_MAX,
    SUPPLY_PACKS: SUPPLY_PACKS,
    SPECIAL_ITEMS: specialItems(),
    STATE: STATE,
    FINDS_BASE: FINDS_BASE,
    BOOK_FIND_WEIGHT: BOOK_FIND_WEIGHT,
    SHAWSHANK_BUST: SHAWSHANK_BUST,
    SHAWSHANK_ESCAPE: SHAWSHANK_ESCAPE,
    BROWN_NOSING_EMPLOYEE: BROWN_NOSING_EMPLOYEE,
    state: state,
    owned: owned,
    isBook: isBook,
    tradeable: tradeable,
    readingOf: readingOf,
    activeEffect: activeEffect,
    bonusFor: bonusFor,
    flatFor: flatFor,
    canRead: canRead,
    read: read,
    useBook: useBook,
    complete: complete,
    grant: grant,
    supplyPack: supplyPack,
    openPack: openPack,
    subscriberReward: subscriberReward,
    findWeight: findWeight,
    awareness: awareness,
    spawnFinds: spawnFinds,
    collectFind: collectFind,
    missionRow: missionRow,
    prizeOption: prizeOption,
    openPrize: openPrize,
    claimPrize: claimPrize,
    panel: panel,
    prizePanel: prizePanel,
    memoriesPreview: memoriesPreview
  };
})(typeof window !== "undefined" ? window : globalThis);
