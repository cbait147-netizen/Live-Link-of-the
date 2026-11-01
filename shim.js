/* ===========================================================================
   Rift City — local game server (drop-in for /api/me and /api/action)
   ---------------------------------------------------------------------------
   The published app is a React client whose game logic lived on its own
   server. This shim implements that same contract in the browser so the
   original UI runs unchanged: same sections, same content tables, same
   numbers, same look. Saves live in localStorage, so it works offline and
   identically on phone and desktop.

   Contract:
     GET  /api/me      -> { state, user }
     POST /api/action  -> { state, result } | { error }
   =========================================================================== */
(function () {
  "use strict";

  var SAVE_KEY = "riftcity.save.v2";
  var HOUR = 3600000;
  var MIN = 60000;

  /* ---------------------------------------------------------------- content
     Exact tables from the app (crimes, items, shops, gyms, jobs, courses,
     properties, factions, destinations, merits, awards, missions). */

  var CRIMES = [
    { id: "shoplift", name: "Shoplifting", nerve: 2, req: 1, base: 84, cash: [140, 420], xp: 8, jail: 5, desc: "Sweets and cigarettes from the corner store." },
    { id: "pickpocket", name: "Pickpocketing", nerve: 3, req: 1, base: 77, cash: [220, 700], xp: 12, jail: 7, desc: "Lift a wallet from a distracted commuter." },
    { id: "cartheft", name: "Grand Theft Auto", nerve: 5, req: 2, base: 68, cash: [800, 2400], xp: 20, jail: 11, desc: "A car, a brick, and forty seconds." },
    { id: "mugging", name: "Mugging", nerve: 6, req: 3, base: 64, cash: [900, 3000], xp: 24, jail: 13, desc: "Corner someone in a stairwell." },
    { id: "burglary", name: "Burglary", nerve: 7, req: 4, base: 61, cash: [1600, 4400], xp: 28, jail: 15, desc: "Back window, glass cutter, empty house." },
    { id: "forgery", name: "Forgery", nerve: 8, req: 6, base: 57, cash: [2400, 6200], xp: 34, jail: 18, desc: "Print money that looks almost right." },
    { id: "armed", name: "Armed Robbery", nerve: 11, req: 8, base: 51, cash: [5200, 13000], xp: 48, jail: 23, desc: "Liquor store, shotgun, no witnesses." },
    { id: "smuggle", name: "Drug Smuggling", nerve: 14, req: 11, base: 46, cash: [9000, 23000], xp: 62, jail: 29, desc: "Move product through the docks." },
    { id: "heist", name: "Bank Heist", nerve: 18, req: 15, base: 39, cash: [22000, 48000], xp: 90, jail: 37, desc: "Three minutes inside the vault." },
    { id: "kidnap", name: "Kidnapping", nerve: 22, req: 20, base: 33, cash: [42000, 94000], xp: 120, jail: 46, desc: "Somebody rich is somebody missed." }
  ];

  var ITEMS = {
    knife: { id: "knife", name: "Switchblade", cat: "weapon", price: 350, damage: 5, desc: "Small, quiet, always in your pocket." },
    bat: { id: "bat", name: "Baseball Bat", cat: "weapon", price: 700, damage: 9, desc: "Aluminium. Dented in the right places." },
    pistol: { id: "pistol", name: "Glock 17", cat: "weapon", price: 4800, damage: 17, desc: "Reliable, unregistered, untraceable." },
    smg: { id: "smg", name: "MP5", cat: "weapon", price: 16000, damage: 29, desc: "Spray and pray, mostly spray." },
    rifle: { id: "rifle", name: "AK-47", cat: "weapon", price: 42000, damage: 44, desc: "Loud enough to end an argument." },
    chainsaw: { id: "chainsaw", name: "Chainsaw", cat: "weapon", price: 120000, damage: 72, desc: "Theatre. Expensive, terrifying theatre." },
    jacket: { id: "jacket", name: "Leather Jacket", cat: "armor", price: 900, armor: 6, desc: "Better than skin. Barely." },
    vest: { id: "vest", name: "Kevlar Vest", cat: "armor", price: 8500, armor: 18, desc: "Stops most of the small stuff." },
    riot: { id: "riot", name: "Riot Gear", cat: "armor", price: 35000, armor: 34, desc: "Borrowed from a very unlucky cop." },
    exo: { id: "exo", name: "Exo-Frame", cat: "armor", price: 110000, armor: 60, desc: "Military surplus with the serials filed off." },
    sfak: { id: "sfak", name: "Small First Aid Kit", cat: "medical", price: 260, healPct: 5, hospReduce: 20, desc: "Heals 5% life, cuts 20m of hospital time." },
    fak: { id: "fak", name: "First Aid Kit", cat: "medical", price: 620, healPct: 10, hospReduce: 40, desc: "Heals 10% life, cuts 40m of hospital time." },
    morphine: { id: "morphine", name: "Morphine", cat: "medical", price: 1250, healPct: 15, hospReduce: 70, desc: "Heals 15% life, cuts 70m of hospital time." },
    blood: { id: "blood", name: "Blood Bag", cat: "medical", price: 980, healPct: 30, hospReduce: 120, desc: "Heals 30% life, cuts 2h of hospital time." },
    beer: { id: "beer", name: "Beer", cat: "drug", price: 18, nerve: 1, desc: "+1 nerve. Cheap courage." },
    weed: { id: "weed", name: "Cannabis", cat: "drug", price: 240, happiness: 240, desc: "+240 happiness." },
    lsd: { id: "lsd", name: "LSD", cat: "drug", price: 1600, happiness: 380, nerve: 2, desc: "+380 happiness, +2 nerve." },
    xanax: { id: "xanax", name: "Xanax", cat: "drug", price: 21000, happiness: 500, energy: 500, desc: "+500 happiness, +500 energy." },
    speed: { id: "speed", name: "Amphetamine", cat: "drug", price: 900, energy: 22, desc: "+22 energy. Your jaw will hurt." },
    edrink: { id: "edrink", name: "Energy Drink", cat: "booster", price: 1100, energy: 15, desc: "+15 energy." },
    fhc: { id: "fhc", name: "Feathery Hotel Coupon", cat: "booster", price: 4500, energy: 30, happiness: 260, desc: "+30 energy, +260 happiness." },
    uk_plush: { id: "uk_plush", name: "Union Jack Plushie", cat: "collectible", price: 7570, desc: "A tourist trinket worth money back home." },
    uk_watch: { id: "uk_watch", name: "Pocket Watch", cat: "collectible", price: 18920, desc: "Antique, engraved, probably stolen." },
    mx_figurine: { id: "mx_figurine", name: "Aztec Figurine", cat: "collectible", price: 15100, desc: "Clay, old, and worth a flight." },
    mx_bracelet: { id: "mx_bracelet", name: "Silver Bracelet", cat: "collectible", price: 33300, desc: "Sterling silver with a story attached." },
    ca_syrup: { id: "ca_syrup", name: "Maple Syrup", cat: "collectible", price: 7420, desc: "Bottled contraband of the breakfast kind." },
    ca_moose: { id: "ca_moose", name: "Moose Plushie", cat: "collectible", price: 14350, desc: "Absurd and therefore collectible." },
    jp_sword: { id: "jp_sword", name: "Katana", cat: "collectible", price: 56600, desc: "Folded steel, export banned." },
    jp_neon: { id: "jp_neon", name: "Neon Sign", cat: "collectible", price: 23300, desc: "A bar sign that hums." },
    ch_gold: { id: "ch_gold", name: "Gold Bar", cat: "collectible", price: 227300, desc: "Heavy. Very, very heavy." },
    za_diamond: { id: "za_diamond", name: "Rough Diamond", cat: "collectible", price: 143900, desc: "Uncut and entirely undocumented." }
  };

  var SHOPS = {
    "Bits 'n' Bobs": ["beer", "weed", "sfak", "edrink"],
    "Iron & Oak": ["knife", "bat", "jacket", "vest"],
    "Blackline Arms": ["pistol", "smg", "rifle", "chainsaw", "riot", "exo"],
    "Night Pharmacy": ["sfak", "fak", "morphine", "blood", "speed", "xanax", "fhc"]
  };

  /* Shops keep a shelf, not a bottomless crate. Every item has a cap and a
     per-unit refill time, and stock builds up continuously while the clock
     runs, so a shop is a rate limit on buying rather than a wall you bounce
     off: run the shelf dry and the next unit is minutes away, not a day.
     Buying drains the shelf it came from; the same item in another shop keeps
     its own count. */
  var SHOP_STOCK = {
    weapon: { cap: 3, ms: 45 * MIN },
    armor: { cap: 3, ms: 30 * MIN },
    medical: { cap: 15, ms: 5 * MIN },
    drug: { cap: 10, ms: 10 * MIN },
    booster: { cap: 8, ms: 8 * MIN },
    collectible: { cap: 4, ms: 20 * MIN }
  };

  var GYMS = [
    { id: "basic", name: "Iron Basement", mult: 1, req: 0, blurb: "A leaking basement with free weights and bad music." },
    { id: "military", name: "Camp Vigil Gym", mult: 1.4, req: 600, blurb: "Decommissioned army equipment, no air conditioning." },
    { id: "elite", name: "Meridian Athletic", mult: 1.9, req: 6000, blurb: "Glass walls, protein bars, people who never blink." },
    { id: "lab", name: "Project Vault", mult: 2.6, req: 40000, blurb: "A private lab that measures everything and asks nothing." }
  ];

  var JOBS = [
    {
      id: "grocery", name: "Grocery Store", req: 1, blurb: "Stacking shelves for people who will never thank you.",
      ranks: [
        { title: "Bagger", pay: 220, gain: { manual: 1.2, intelligence: 0.3, endurance: 0.8 }, promote: 0 },
        { title: "Cashier", pay: 520, gain: { manual: 1.4, intelligence: 0.7, endurance: 1 }, promote: 160 },
        { title: "Shift Lead", pay: 1100, gain: { manual: 1.8, intelligence: 1.2, endurance: 1.4 }, promote: 620 },
        { title: "Store Manager", pay: 2400, gain: { manual: 2.2, intelligence: 2, endurance: 1.8 }, promote: 1900 }
      ]
    },
    {
      id: "army", name: "Army", req: 3, blurb: "Discipline for people who cannot afford therapy.",
      ranks: [
        { title: "Recruit", pay: 380, gain: { manual: 2, intelligence: 0.4, endurance: 2.2 }, promote: 0 },
        { title: "Private", pay: 820, gain: { manual: 2.4, intelligence: 0.6, endurance: 2.6 }, promote: 240 },
        { title: "Sergeant", pay: 1800, gain: { manual: 2.8, intelligence: 1, endurance: 3 }, promote: 900 },
        { title: "Major", pay: 3800, gain: { manual: 3.2, intelligence: 1.6, endurance: 3.4 }, promote: 2600 }
      ]
    },
    {
      id: "medical", name: "Medical", req: 5, blurb: "Stitch up the city so someone else can break it again.",
      ranks: [
        { title: "Orderly", pay: 460, gain: { manual: 1, intelligence: 2.2, endurance: 1.2 }, promote: 0 },
        { title: "Nurse", pay: 1050, gain: { manual: 1.2, intelligence: 2.6, endurance: 1.5 }, promote: 300 },
        { title: "Resident", pay: 2300, gain: { manual: 1.4, intelligence: 3.2, endurance: 1.8 }, promote: 1100 },
        { title: "Surgeon", pay: 5200, gain: { manual: 1.6, intelligence: 3.8, endurance: 2.2 }, promote: 3200 }
      ]
    },
    {
      id: "law", name: "Law", req: 8, blurb: "Learn the rules well enough to charge for breaking them.",
      ranks: [
        { title: "Clerk", pay: 600, gain: { manual: 0.4, intelligence: 2.6, endurance: 0.8 }, promote: 0 },
        { title: "Paralegal", pay: 1400, gain: { manual: 0.5, intelligence: 3, endurance: 1 }, promote: 360 },
        { title: "Attorney", pay: 3100, gain: { manual: 0.6, intelligence: 3.6, endurance: 1.2 }, promote: 1300 },
        { title: "Partner", pay: 7000, gain: { manual: 0.8, intelligence: 4.2, endurance: 1.6 }, promote: 3800 }
      ]
    },
    {
      id: "education", name: "Education", req: 10, blurb: "No one respects you, but the holidays are excellent.",
      ranks: [
        { title: "Teaching Assistant", pay: 700, gain: { manual: 0.3, intelligence: 3, endurance: 0.6 }, promote: 0 },
        { title: "Teacher", pay: 1600, gain: { manual: 0.4, intelligence: 3.4, endurance: 0.8 }, promote: 400 },
        { title: "Head of Year", pay: 3400, gain: { manual: 0.5, intelligence: 3.8, endurance: 1 }, promote: 1500 },
        { title: "Principal", pay: 7600, gain: { manual: 0.6, intelligence: 4.4, endurance: 1.4 }, promote: 4200 }
      ]
    }
  ];

  var COURSES = [
    { id: "business", name: "Business Basics", minutes: 20, req: 1, desc: "Margin, leverage and how to spot a mark.", perks: { cash: 0.05 } },
    { id: "fitness", name: "Sports Science", minutes: 25, req: 1, desc: "Train smarter, lift heavier.", perks: { gym: 0.04 } },
    { id: "psych", name: "Psychology", minutes: 30, req: 2, desc: "People are predictable once you stop believing them.", perks: { crime: 0.03, gym: 0.02 } },
    { id: "law_c", name: "Criminal Law", minutes: 35, req: 3, desc: "Know exactly how long they can hold you.", perks: { jail: 0.2 } },
    { id: "biology", name: "Biology", minutes: 40, req: 4, desc: "Unlocks blood bags and steady hands.", perks: { life: 0.05 } },
    { id: "chem", name: "Chemistry", minutes: 45, req: 6, desc: "Reactions, solvents, and a few quiet recipes.", perks: { crime: 0.04 } },
    { id: "compsci", name: "Computer Science", minutes: 50, req: 8, desc: "Everything is a system. Systems leak.", perks: { xp: 0.08 } },
    { id: "military", name: "Military Science", minutes: 55, req: 10, desc: "Field medicine, cover, and closing distance.", perks: { gym: 0.06, life: 0.06 } }
  ];

  var PROPERTIES = [
    // The agent sells outright and never rents: rent only exists between
    // players (see the deed market page).
    { id: "street", name: "The Street", buy: 0, happy: 200, blurb: "A doorway and a newspaper blanket." },
    { id: "trailer", name: "Trailer Park", buy: 24000, happy: 1300, blurb: "Thin walls, loud neighbours, real roof." },
    { id: "apartment", name: "Riverside Apartment", buy: 180000, happy: 2200, blurb: "Fourth floor, no lift, good locks." },
    { id: "semi", name: "Semi-Detached", buy: 620000, happy: 3200, energy: 5, blurb: "A garden you will never use." },
    { id: "villa", name: "Hillside Villa", buy: 2400000, happy: 4500, energy: 10, blurb: "Gates, cameras, and a pool nobody swims in." },
    { id: "penthouse", name: "Glass Penthouse", buy: 9000000, happy: 6000, energy: 15, blurb: "The whole city below you, lit up and small." },
    { id: "castle", name: "Old Fortress", buy: 26000000, happy: 8000, energy: 20, life: 40, blurb: "Stone walls, cold halls, excellent privacy." },
    { id: "island", name: "Private Island", buy: 90000000, happy: 10000, energy: 30, life: 80, travel: 0.3, blurb: "Airstrip, pilot, and nobody asking questions." }
  ];

  var FACTIONS = [
    { id: "crew", name: "The Wrecking Crew", req: 1, blurb: "Street level muscle with a very short fuse.", perks: { gym: 0.03, crime: 0.02 } },
    { id: "syndicate", name: "Silent Syndicate", req: 3, blurb: "Quiet men, quiet money, quiet disappearances.", perks: { crime: 0.06, cash: 0.05 } },
    { id: "ironrow", name: "Iron Row", req: 6, blurb: "Old dock families who still pay their debts.", perks: { gym: 0.08, life: 0.1 } },
    { id: "nightfall", name: "Nightfall", req: 10, blurb: "Nobody has met the top of the chain and come back.", perks: { gym: 0.05, crime: 0.05, xp: 0.1, life: 0.05 } }
  ];

  var DESTS = [
    { id: "uk", name: "United Kingdom", minutes: 8, blurb: "Rain, history, and cheap antiques.", items: [{ id: "uk_plush", price: 4560 }, { id: "uk_watch", price: 11450 }] },
    { id: "canada", name: "Canada", minutes: 6, blurb: "Polite borders and easily resold kitsch.", items: [{ id: "ca_syrup", price: 4550 }, { id: "ca_moose", price: 8730 }] },
    { id: "mexico", name: "Mexico", minutes: 14, blurb: "Craft goods and a relaxed customs office.", items: [{ id: "mx_figurine", price: 9160 }, { id: "mx_bracelet", price: 20300 }] },
    { id: "japan", name: "Japan", minutes: 24, blurb: "Export-controlled steel and neon.", items: [{ id: "jp_sword", price: 34400 }, { id: "jp_neon", price: 14200 }] },
    { id: "southafrica", name: "South Africa", minutes: 60, blurb: "Rough stones with clean paperwork.", items: [{ id: "za_diamond", price: 88400 }] },
    { id: "switzerland", name: "Switzerland", minutes: 95, blurb: "A clinic that fixes your head for a fee.", items: [{ id: "ch_gold", price: 139500 }] }
  ];

  var MERITS = [
    { id: "gym", name: "Gym Gains", desc: "+4% gains from every training session.", max: 10 },
    { id: "crime", name: "Crime Success", desc: "+2% success chance on every crime.", max: 10 },
    { id: "edu", name: "Fast Learner", desc: "-5% education time per level.", max: 8 },
    { id: "energy", name: "Max Energy", desc: "+5 maximum energy per level.", max: 10 },
    { id: "nerve", name: "Max Nerve", desc: "+1 maximum nerve per level.", max: 10 },
    { id: "life", name: "Vitality", desc: "+15 maximum life per level.", max: 10 },
    { id: "regen", name: "Metabolism", desc: "+10% energy and nerve regeneration.", max: 5 },
    { id: "work", name: "Work Ethic", desc: "+10% salary and work stats.", max: 5 }
  ];

  var AWARDS = [
    { id: "blooded", name: "First Blood", desc: "Win your first fight." },
    { id: "thief", name: "Sticky Fingers", desc: "Commit 10 successful crimes." },
    { id: "iron", name: "Iron Addict", desc: "Train 50 times." },
    { id: "earner", name: "Working Class", desc: "Work 25 shifts." },
    { id: "jailbird", name: "Jailbird", desc: "Spend time behind bars." },
    { id: "medic", name: "Field Medic", desc: "Use 20 medical items." },
    { id: "bust", name: "Bail Bondsman", desc: "Bust 10 people out of jail." },
    { id: "mugger", name: "Street Tax", desc: "Mug 15 players." },
    { id: "traveller", name: "Frequent Flyer", desc: "Travel abroad 10 times." },
    { id: "trader", name: "Market Maker", desc: "Sell 100 items." },
    { id: "student", name: "Perpetual Student", desc: "Complete 5 courses." },
    { id: "rich", name: "Seven Figures", desc: "Hold $1,000,000 in cash." },
    { id: "tough", name: "Hard Target", desc: "Win 100 fights." },
    { id: "level", name: "Climbing", desc: "Reach level 10." },
    { id: "veteran", name: "City Veteran", desc: "Reach level 20." }
  ];

  var MISSIONS = [
    { id: "m1", name: "Learn the Ropes", desc: "Commit 3 crimes.", counter: "crimes", target: 3, cash: 1500, xp: 40 },
    { id: "m2", name: "Sweat Equity", desc: "Train 5 times at the gym.", counter: "trains", target: 5, cash: 1200, xp: 35, item: "sfak" },
    { id: "m3", name: "First Blood", desc: "Win a fight.", counter: "won", target: 1, cash: 2000, xp: 50, item: "knife" },
    { id: "m4", name: "Honest Work", desc: "Work 3 shifts.", counter: "work", target: 3, cash: 2600, xp: 55 },
    { id: "m5", name: "Night School", desc: "Complete an education course.", counter: "courses", target: 1, cash: 4000, xp: 80, item: "fak" },
    { id: "m6", name: "Good Citizen", desc: "Bust someone out of jail.", counter: "busts", target: 1, cash: 5000, xp: 90 },
    { id: "m7", name: "Loose Change", desc: "Sell 10 items on the market.", counter: "sold", target: 10, cash: 8000, xp: 110 },
    { id: "m8", name: "Passport Control", desc: "Travel abroad once.", counter: "travelled", target: 1, cash: 12000, xp: 140, item: "pistol" },
    { id: "m9", name: "Made", desc: "Join a faction.", counter: "faction", target: 1, cash: 20000, xp: 200 },
    { id: "m10", name: "Street Legend", desc: "Win 25 fights.", counter: "won", target: 25, cash: 60000, xp: 400, item: "smg" }
  ];

  var GYM_ENERGY = 50, GYM_HAPPY = 140, GYM_HAPPY_PER_STAT = 4, ATTACK_ENERGY = 10;
  // Losing a fight costs a slice of the cash you are carrying. Banked money is safe.
  var FIGHT_MUG_PCT = 0.15;
  var TRAVEL_COST = 1200, TRAVEL_CAP = 15, TRAVEL_LEVEL = 15, REHAB_COST = 8000;
  var BAG_CAP = 15, JOB_POINT_MAX = 20;
  // One shift's worth of points every 25 minutes, and a shift pays this share of
  // the rank's listed wage. A job is steady income beside crime, not a mint.
  var JOB_POINT_MS = 25 * MIN;
  var JOB_PAY_SCALE = 0.6;

  var FIRST = ["Vex", "Dex", "Rook", "Nyx", "Kade", "Silas", "Mara", "Juno", "Otis", "Wren", "Cato", "Iris", "Bram", "Sable", "Tess", "Enzo", "Rhea", "Milo", "Vera", "Ash"];
  var LAST = ["Marlow", "Kane", "Voss", "Reyes", "McCabe", "Lindqvist", "Doyle", "Okafor", "Prieto", "Novak", "Shaw", "Bellamy", "Ito", "Krause", "Duval", "Serrano", "Mercer", "Hale"];
  var HOF_NAMES = ["Vex Marlow", "Iris Kane", "Cato Voss", "Sable Reyes", "Milo McCabe", "Wren Doyle", "Enzo Okafor", "Nyx Prieto", "Bram Novak", "Rhea Shaw"];

  /* ------------------------------------------------------------------ utils */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function irnd(a, b) { return Math.floor(rnd(a, b + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ------------------------------------------------------------------ economy
     Every tradable item has its own market: `d` is how badly the city wants
     it, `s` how much of it is floating around, and `p` the price shops
     charge. Buying drains supply and stokes demand, so the price climbs;
     selling floods the shelves, so it falls. Both drift back to normal, which
     means prices also move on their own while you are away. */
  var MARKET_MID = 100;
  var PRICE_FLOOR = 0.45;
  var PRICE_CEIL = 2.8;
  // How hard an item reacts to being tight. Cheap consumables are twitchy,
  // gear is sticky, because nobody panic-buys a $4,800 pistol.
  var ELASTICITY = { weapon: 0.62, armor: 0.66, medical: 1.05, drug: 1.3, booster: 1.15, collectible: 0.95 };
  var DEMAND_HALFLIFE = 7;   // hours for demand to fall halfway back to normal
  var SUPPLY_HALFLIFE = 11;  // hours for supply to refill halfway

  // The price curve reaches its rails asymptotically instead of being cut off
  // by a clamp, so extra supply or demand always shows up in the number.
  function softKnee(x, lo, hi) {
    if (x >= 1) return 1 + (hi - 1) * (1 - Math.exp(-(x - 1) / (hi - 1)));
    return 1 - (1 - lo) * (1 - Math.exp(-(1 - x) / (1 - lo)));
  }
  function halfLife(cur, mid, hours, hl) {
    var k = clamp(1 - Math.pow(0.5, hours / hl), 0, 1);
    return cur + (mid - cur) * k;
  }

  function marketOf(s, id) {
    if (!s.market) s.market = {};
    var m = s.market[id];
    if (!m) {
      var it = ITEMS[id];
      m = s.market[id] = { d: MARKET_MID, s: MARKET_MID, p: it ? it.price : 1 };
    }
    return m;
  }

  // The UI multiplies each item's base price by state.prices[id], so that
  // map is the single source of truth for what anything costs.
  function priceMult(s, id) {
    var it = ITEMS[id];
    if (!it || !it.price) return 1;
    return marketOf(s, id).p / it.price;
  }

  function itemPrice(s, id) {
    if (!ITEMS[id]) return 0;
    return Math.max(1, Math.round(ITEMS[id].price * priceMult(s, id)));
  }

  /* What a shop pays for an item you hand over the counter. Shops are a dump,
     not a market: they pay half of what the item is worth on a normal day, and
     never more than half of what they are charging for it right now. So
     buy-then-sell-back at the same shop is always a 50% loss however hot the
     market is, and no version of buy-low-dump-high at a counter pays. The full
     price only exists on the player market, where you can ask what you like and
     wait for a buyer — that is where trading is supposed to pay. */
  var SELL_SHARE = 0.5;
  function sellPrice(s, id) {
    var it = ITEMS[id];
    if (!it) return 0;
    return Math.max(1, Math.round(Math.min(itemPrice(s, id), it.price) * SELL_SHARE));
  }

  function shopStockCfg(id) {
    var it = ITEMS[id];
    return SHOP_STOCK[(it && it.cat) || "drug"] || SHOP_STOCK.drug;
  }

  // Which shop's shelf an item comes off when the caller does not say.
  function shopOfItem(id) {
    for (var name in SHOPS) {
      if (!Object.prototype.hasOwnProperty.call(SHOPS, name)) continue;
      if (SHOPS[name].indexOf(id) >= 0) return name;
    }
    return null;
  }

  function shopShelf(s, shop, id) {
    if (!s.shopStock) s.shopStock = {};
    if (!s.shopStock[shop]) s.shopStock[shop] = {};
    var shelf = s.shopStock[shop];
    if (typeof shelf[id] !== "number") shelf[id] = shopStockCfg(id).cap;
    return shelf;
  }

  // Whole units on the shelf, and how long until the next one arrives.
  function shopHave(s, shop, id) {
    return Math.floor(shopShelf(s, shop, id)[id] + 1e-9);
  }

  function shopNextMs(s, shop, id) {
    var cfg = shopStockCfg(id), cur = shopShelf(s, shop, id)[id];
    var have = Math.floor(cur + 1e-9);
    if (have >= cfg.cap) return 0;
    return Math.max(0, Math.round((1 - (cur - have)) * cfg.ms));
  }

  function restockShops(s, now) {
    now = now || Date.now();
    if (!s.shopAt) s.shopAt = now;
    var dt = clamp(now - s.shopAt, 0, 12 * HOUR);
    s.shopAt = now;
    if (!(dt > 0)) return;
    for (var shop in SHOPS) {
      if (!Object.prototype.hasOwnProperty.call(SHOPS, shop)) continue;
      var rows = SHOPS[shop];
      for (var i = 0; i < rows.length; i++) {
        var id = rows[i], cfg = shopStockCfg(id), shelf = shopShelf(s, shop, id);
        if (shelf[id] < cfg.cap) shelf[id] = Math.min(cfg.cap, shelf[id] + dt / cfg.ms);
      }
    }
  }

  // The UI renders straight from this map, so the shelf the player reads and
  // the shelf the buy action enforces can never disagree.
  function syncShops(s) {
    var out = {};
    for (var shop in SHOPS) {
      if (!Object.prototype.hasOwnProperty.call(SHOPS, shop)) continue;
      var rows = SHOPS[shop], row = out[shop] = {};
      for (var i = 0; i < rows.length; i++) {
        var id = rows[i], cfg = shopStockCfg(id);
        row[id] = { have: shopHave(s, shop, id), cap: cfg.cap, nextMs: shopNextMs(s, shop, id) };
      }
    }
    s.shopView = out;
    return out;
  }

  function syncPrices(s) {
    if (!s.market) return {};
    var out = {};
    for (var id in s.market) {
      if (!Object.prototype.hasOwnProperty.call(s.market, id) || !ITEMS[id]) continue;
      out[id] = Math.round(priceMult(s, id) * 10000) / 10000;
    }
    s.prices = out;
    return out;
  }

  function marketTarget(s, id) {
    var it = ITEMS[id], m = marketOf(s, id);
    var ratio = m.d / Math.max(1, m.s);
    return it.price * softKnee(Math.pow(ratio, ELASTICITY[it.cat] || 0.9), PRICE_FLOOR, PRICE_CEIL);
  }

  // Close part of the gap to fair value. This only runs when something has
  // actually happened or time has passed, so a price never drifts on its own
  // just because you looked at a screen.
  function stepPrice(s, id, k) {
    var m = marketOf(s, id), it = ITEMS[id];
    m.p += (marketTarget(s, id) - m.p) * k;
    m.p = clamp(m.p, Math.max(1, it.price * PRICE_FLOOR * 0.95), it.price * PRICE_CEIL);
    return m.p;
  }

  // dir +1 = a buyer took stock, -1 = a seller added stock. The price slides
  // part of the way to the new equilibrium rather than jumping to it.
  function trade(s, id, dir, qty, weight) {
    var m = marketOf(s, id);
    var q = Math.max(0, qty) * (weight === undefined ? 1 : weight);
    if (!(q > 0)) return m.p;
    var before = m.p;
    // Buying drains stock and fires demand; selling restocks the shelves and
    // cools demand, so a buy-then-sell round trip lands back near the base.
    // Buying drains stock and fires demand; selling restocks the shelves and
    // cools demand, so a buy-then-sell round trip lands back near the base.
    if (dir > 0) { m.s -= q; m.d += q * 1.2; }
    else { m.s += q * 1.5; m.d -= q * 1.2; }
    m.s = clamp(m.s, 15, 400);
    m.d = clamp(m.d, 20, 400);
    // A 200-unit dump should move the price most of the way, a single beer
    // barely at all, so the step scales with how big the trade was.
    var after = stepPrice(s, id, clamp(0.4 + q / 250, 0.4, 0.95));
    // Selling can never lift a price and buying can never cut one, however
    // much the market was already drifting: the trade's own direction wins.
    m.p = dir > 0 ? Math.max(before, after) : Math.min(before, after);
    return m.p;
  }

  function driftMarket(s, dt) {
    if (!s.market) return;
    var hours = dt / HOUR;
    if (!(hours > 0)) return;
    var kp = 1 - Math.pow(0.5, hours / 2);   // prices settle within a couple of hours
    for (var id in s.market) {
      if (!Object.prototype.hasOwnProperty.call(s.market, id)) continue;
      var m = s.market[id];
      m.d = halfLife(m.d, MARKET_MID, hours, DEMAND_HALFLIFE);
      m.s = halfLife(m.s, MARKET_MID, hours, SUPPLY_HALFLIFE);
      if (!ITEMS[id]) continue;
      stepPrice(s, id, Math.min(0.9, kp));
    }
    if (!s.propertyMarket) return;
    for (var pid in s.propertyMarket) {
      if (!Object.prototype.hasOwnProperty.call(s.propertyMarket, pid)) continue;
      var pm = s.propertyMarket[pid];
      pm.d = halfLife(pm.d, PM_MID, hours, DEMAND_HALFLIFE);
      pm.s = propSupply(s, pid);
      if (!propDef(pid)) continue;
      pm.p += (propTarget(s, pid) - pm.p) * Math.min(0.9, kp);
    }
  }
  function uid(prefix) { return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function npcName() { return pick(FIRST) + " " + pick(LAST); }

  /* ------------------------------------------------------------- derived math */
  function meritSpent(s, id) { return s.player.meritSpent[id] || 0; }

  function property(s) {
    var id = s.player.ownedProperty || s.player.property;
    for (var i = 0; i < PROPERTIES.length; i++) if (PROPERTIES[i].id === id) return PROPERTIES[i];
    return PROPERTIES[0];
  }

  function bonus(s, key) {
    var total = 0;
    var n = { gym: 0.04, crime: 0.02, edu: 0.05, regen: 0.1, work: 0.1 };
    if (n[key] != null) total += meritSpent(s, key) * n[key];
    var f = null;
    for (var i = 0; i < FACTIONS.length; i++) if (FACTIONS[i].id === s.player.faction) f = FACTIONS[i];
    if (f && f.perks[key]) total += f.perks[key];
    for (var j = 0; j < s.player.courses.length; j++) {
      var c = null;
      for (var k = 0; k < COURSES.length; k++) if (COURSES[k].id === s.player.courses[j]) c = COURSES[k];
      if (c && c.perks[key]) total += c.perks[key];
    }
    return total;
  }

  function maxEnergy(s) { return Math.round(100 + meritSpent(s, "energy") * 5 + (property(s).energy || 0)); }
  function maxNerve(s) { return 20 + meritSpent(s, "nerve"); }
  function maxLife(s) { return Math.round((100 + s.player.level * 12 + meritSpent(s, "life") * 15) * (1 + bonus(s, "life"))); }
  function maxHappy(s) { return property(s).happy; }

  /* ---------------------------------------------------------------- upgrades
     The late-game sink. Happiness is the multiplier on every training session,
     so the happiness ceiling is the exchange rate between cash and battle
     stats. Each recovery suite lifts the ceiling by 5,000 and costs 55% more
     than the last one, so the next million always has somewhere to go and
     every level buys a little less than the one before it. */
  var UPGRADES = {
    suite: {
      id: "suite", name: "Recovery suite", base: 500000, growth: 1.55, step: 5000, max: 20,
      blurb: "Sauna, cold plunge and a blackout bed. Every level lifts the happiness ceiling by 5,000, up to 20 levels."
    }
  };
  function upgradeLevel(s, id) {
    var u = s.player.upgrades;
    return (u && u[id || "suite"]) || 0;
  }
  function upgradeCost(s, id) {
    var d = UPGRADES[id || "suite"];
    return Math.round(d.base * Math.pow(d.growth, upgradeLevel(s, id)));
  }
  function upgradeMax(s, id) {
    return UPGRADES[id || "suite"].max;
  }
  function upgradeMaxed(s, id) {
    return upgradeLevel(s, id) >= upgradeMax(s, id);
  }
  // How much happiness a player may hold: the drug-stacking cap, not the
  // property's regen ceiling.
  function happyCeiling(s) {
    return 50000 + upgradeLevel(s, "suite") * UPGRADES.suite.step;
  }
  // Whether a drug or booster would still move a meter. When energy is at the
  // 1,500 stack cap and happiness is at its ceiling, a pill that only feeds
  // those two would be eaten for nothing.
  function itemUseHasEffect(s, item) {
    var p = s.player;
    if (!item.energy && !item.happiness) return true;
    if (item.healPct && p.life < maxLife(s)) return true;
    if (item.hospReduce && p.hospitalUntil > Date.now()) return true;
    if (item.energy && p.energy < 1500) return true;
    if (item.happiness && p.happiness < happyCeiling(s)) return true;
    if (item.nerve && p.nerve < 100) return true;
    return false;
  }
  function xpForLevel(level) { return Math.round(80 * Math.pow(level, 1.55)); }
  function battleTotal(s) {
    var b = s.player.battle;
    return b.strength + b.defense + b.speed + b.dexterity;
  }
  function gymFor(s) {
    var total = battleTotal(s), g = GYMS[0];
    for (var i = 0; i < GYMS.length; i++) if (total >= GYMS[i].req) g = GYMS[i];
    return g;
  }
  function gymGainAt(s, happiness) {
    // Half-strength gains: levels are slower, and happiness stacking stretches
    // further before it hits the same numbers.
    var raw = (1.7 + s.player.level * 0.05) * (1 + happiness / 520) * gymFor(s).mult * (1 + bonus(s, "gym"));
    return Math.max(1, Math.round(raw / 2));
  }
  function gymGain(s) { return gymGainAt(s, s.player.happiness); }
  // What one session costs in happiness: a flat price per point of gain, never
  // less than the old flat 140. Charging a share of the stack looked fair but
  // priced the same session at about 8 happiness a stat on a full tank and
  // dozens on a thin one, so stacking mood made training cheaper instead of
  // bigger. Charging for the gain gives every level and every stack one
  // exchange rate (about $4 of Cannabis a stat at $1 a point): a full bar buys
  // a bigger session, not a discount, and a beginner still pays the old 140.
  function gymHappyCost(s, gain) {
    return Math.max(GYM_HAPPY, Math.round(gain * GYM_HAPPY_PER_STAT));
  }
  // Momentum: a Max Train pays 2% of the stat as it stood before the run, so a
  // bigger stat keeps training worthwhile. It is paid once per run, never per
  // click, and capped at four sessions of base gain so a huge stat cannot turn
  // the percentage into a runaway.
  function statMomentum(value, cap) { return Math.min(Math.floor(value * 0.02), cap); }
  function crimeChance(s, crime) {
    return Math.round(clamp(crime.base + (s.player.level - crime.req) * 1.4 + bonus(s, "crime") * 100, 10, 96));
  }
  function attackChance(s, rival) {
    return Math.round(clamp(44 + (s.player.level - rival.level) * 5, 20, 90));
  }
  function bailCost(s) {
    var mins = Math.ceil(Math.max(0, s.player.jailUntil - Date.now()) / MIN);
    return Math.max(100, mins * 90 * Math.max(1, s.player.level));
  }
  function netWorth(s) {
    var v = s.player.cash, inv = s.player.inventory.slice();
    if (s.player.travel && s.player.travel.bag) inv = inv.concat(s.player.travel.bag);
    for (var i = 0; i < inv.length; i++) {
      var it = ITEMS[inv[i].id];
      v += (it ? itemPrice(s, inv[i].id) : 0) * inv[i].qty;
    }
    for (var j = 0; j < (s.deeds || []).length; j++) {
      if (propDef(s.deeds[j].propId)) v += propResalePrice(s, s.deeds[j].propId);
    }
    // The bank is part of what you are worth: the current account, the deposits
    // on their way to maturity, and - with a minus sign - what you still owe.
    // Leaving the debt out let borrowing raise your own credit limit.
    v += bankWealth(s) - bankOwed(s);
    return Math.round(v);
  }

  /* ---------------------------------------------------------------- property
     Deeds are tradable: you can own as many as you like, list them on the
     player market, and rent them out. The estate agent's price (the "Buy"
     column) is fixed for all time — that is the anchor. What changes is the
     resale price, which moves with supply and demand exactly like items do. */
  var WEEK = 7 * 24 * HOUR;
  var DEED_FEE = 0.04;   // estate agent's cut of every resale
  var AGENT_BUYBACK = 0.8;  // instant exit: the agent pays 80% of the resale market
  var PM_MID = 100;
  var PROP_FLOOR = 0.6;        // resale never runs far from the agent's fixed ask
  var PROP_CEIL = 1.9;
  var PROP_ELASTICITY = 0.75;  // property is stickier than stock
  var PM_SUPPLY_STEP = 6;      // each deed actually on the shelf adds this much supply
  // A deed sale needs a buyer. Each property type has a small pool of them and
  // a fresh one turns up every DEED_BUYER_EVERY, so a listing that is due but
  // unwanted waits on the shelf instead of being paid out of thin air.
  var DEED_BUYER_EVERY = 90 * MIN;
  var DEED_BUYER_CAP = 6;
  // Keeping a deed costs money every week, as a share of what it is worth. It
  // is the only cost in the game that scales with a property portfolio.
  var DEED_UPKEEP_WEEKLY = 0.006;

  function propDef(id) {
    for (var i = 0; i < PROPERTIES.length; i++) if (PROPERTIES[i].id === id) return PROPERTIES[i];
    return null;
  }
  function propMarketOf(s, id) {
    if (!s.propertyMarket) s.propertyMarket = {};
    var m = s.propertyMarket[id], base = propDef(id);
    if (!m) m = s.propertyMarket[id] = { d: PM_MID, s: PM_MID, p: base ? base.buy : 1 };
    return m;
  }
  function propResalePrice(s, id) {
    var base = propDef(id);
    if (!base || !base.buy) return 0;
    return Math.max(1, Math.round(propMarketOf(s, id).p));
  }
  function propFairWeekly(s, id) {
    return Math.max(50, Math.round(propResalePrice(s, id) * 0.06));
  }
  // What the agent pays if you want out today: 80% of the resale market, and
  // never more than 80% of the agent's own fixed price. The cap matters — it
  // means buying from the agent and instantly selling back is always a loss,
  // so the buyback can never be farmed for profit.
  function agentBuybackPrice(s, id) {
    var base = propDef(id);
    if (!base || !base.buy) return 0;
    return Math.max(1, Math.round(Math.min(propResalePrice(s, id), base.buy) * AGENT_BUYBACK));
  }
  function propTarget(s, id) {
    var base = propDef(id), m = propMarketOf(s, id);
    if (!base) return 1;
    var ratio = m.d / Math.max(1, m.s);
    return base.buy * softKnee(Math.pow(ratio, PROP_ELASTICITY), PROP_FLOOR, PROP_CEIL);
  }
  // Supply is not a running tally: it is how many deeds of this type are
  // actually on the shelf right now. Listing and withdrawing are therefore
  // exactly reversible, and can never ratchet the price upwards.
  function propSupply(s, id) {
    var list = s.deedSales || [], n = 0;
    for (var i = 0; i < list.length; i++) if (list[i].propId === id) n++;
    return clamp(PM_MID + n * PM_SUPPLY_STEP, 20, 400);
  }
  // dir +1 a deed changed hands, -1 a deed went on the shelf, 0 it came off,
  // -2 the agent bought one back.
  // Only a sale is demand. Listing and withdrawing move nothing but the supply
  // count, and the price is a pure function of supply while they happen, so a
  // list/cancel round trip lands back on the exact same number.
  function tradeProperty(s, id, dir, n, weight) {
    var base = propDef(id);
    if (!base) return 0;
    var m = propMarketOf(s, id);
    n = Math.max(1, n || 1);
    var before = propTarget(s, id);
    if (dir > 0) m.d = clamp(m.d + 5 * n * (weight === undefined ? 1 : weight), 30, 400);
    // A buyback hands a deed back to the agent, so it undoes exactly the demand
    // that buying it created. Buy-then-sell-back settles on a fixed price
    // instead of walking the market upward.
    else if (dir === -2) m.d = clamp(m.d - 5 * n, 30, 400);
    m.s = propSupply(s, id);
    var after = propTarget(s, id);
    if (dir > 0 || dir === -2) m.p += (after - m.p) * 0.5;
    // Bookkeeping moves the price by the same proportion fair value moved, so
    // listing halves it by X% and cancelling puts exactly X% back.
    else m.p = m.p * (after / Math.max(1, before));
    m.p = clamp(m.p, base.buy * PROP_FLOOR, base.buy * PROP_CEIL);
    return m.p;
  }
  function deedsOf(s) { if (!s.deeds) s.deeds = []; return s.deeds; }
  function deedById(s, id) {
    var list = deedsOf(s);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function addDeed(s, propId, paid) {
    var deed = {
      id: uid("d"), propId: propId, paid: paid || 0, boughtAt: Date.now(),
      tenant: null, listed: null, upkeepAt: Date.now() + WEEK
    };
    deedsOf(s).push(deed);
    return deed;
  }
  // Who is looking to buy a deed of this type right now. The pool starts small
  // and refills over time, so sales are limited by real demand rather than by
  // a timer alone.
  function deedBuyers(s, propId, now) {
    if (!s.deedBuyers) s.deedBuyers = {};
    now = now || Date.now();
    var b = s.deedBuyers[propId];
    if (!b) b = s.deedBuyers[propId] = { n: 2, at: now };
    var fresh = Math.floor((now - b.at) / DEED_BUYER_EVERY);
    if (fresh > 0) {
      b.n = Math.min(DEED_BUYER_CAP, b.n + fresh);
      b.at += fresh * DEED_BUYER_EVERY;
    }
    return b.n;
  }
  function spendDeedBuyer(s, propId) {
    var b = s.deedBuyers && s.deedBuyers[propId];
    if (b) b.n = Math.max(0, b.n - 1);
  }
  function findBy(arr, id) {
    if (!arr) return null;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  // How long an asking price takes to find a buyer: cheap sells fast, greedy
  // sits for a week. Same idea for finding a tenant.
  function saleDelay(s, propId, price) {
    var fair = Math.max(1, propResalePrice(s, propId));
    var ratio = price / fair;
    if (ratio > 1.75) return WEEK;
    return clamp(25 * Math.pow(ratio, 4.5), 6, 60 * 24 * 7) * MIN * rnd(0.7, 1.4);
  }
  function tenancyDelay(s, propId, weekly) {
    var fair = Math.max(1, propFairWeekly(s, propId));
    var ratio = weekly / fair;
    if (ratio > 1.6) return WEEK;
    return clamp(40 * Math.pow(ratio, 3.5), 10, 60 * 24 * 7) * MIN * rnd(0.7, 1.4);
  }

  function seedDeedMarket(s, now) {
    var pool = [];
    for (var i = 0; i < PROPERTIES.length; i++) if (PROPERTIES[i].buy > 0) pool.push(PROPERTIES[i].id);
    if (!pool.length) return;
    var fresh = function (l) { return l.mine || now - (l.createdAt || 0) < 10 * HOUR; };
    s.deedSales = (s.deedSales || []).filter(fresh);
    s.deedRents = (s.deedRents || []).filter(fresh);
    var guard = 0;
    while (s.deedSales.filter(function (l) { return !l.mine; }).length < 4 && guard++ < 8) {
      var id = pick(pool), fair = propResalePrice(s, id);
      var ask = Math.max(1, Math.round(fair * rnd(0.9, 1.12)));
      s.deedSales.push({
        id: uid("ds"), propId: id, price: ask,
        sellerName: npcName(), mine: false, deedId: null, createdAt: now,
        sellsAt: now + clamp(60 * Math.pow(ask / Math.max(1, fair), 10), 20, 8 * 60) * MIN * rnd(0.7, 1.4)
      });
    }
    guard = 0;
    while (s.deedRents.filter(function (l) { return !l.mine; }).length < 4 && guard++ < 8) {
      var id2 = pick(pool), fair2 = propFairWeekly(s, id2);
      s.deedRents.push({
        id: uid("dr"), propId: id2, weekly: Math.max(1, Math.round(fair2 * rnd(0.85, 1.05))),
        landlord: npcName(), mine: false, deedId: null, createdAt: now
      });
    }
  }

  // Runs on every tick, so rent falls due and listings sell while you are away.
  function processPropertyHoldings(s) {
    var now = Date.now(), p = s.player;
    if (!s.deeds) s.deeds = [];
    if (!s.deedSales) s.deedSales = [];
    if (!s.deedRents) s.deedRents = [];

    // Upkeep falls due every week for every deed you hold, home included.
    var upkeep = 0;
    for (var u = 0; u < s.deeds.length; u++) {
      var ud = s.deeds[u];
      if (!ud.upkeepAt) ud.upkeepAt = now + WEEK;
      var uRounds = 0;
      while (ud.upkeepAt <= now && uRounds < 8) {
        uRounds++;
        upkeep += Math.max(1, Math.round(propResalePrice(s, ud.propId) * DEED_UPKEEP_WEEKLY));
        ud.upkeepAt += WEEK;
      }
    }
    if (upkeep > 0) {
      var unpaid = upkeep;
      var fromPocket = Math.min(Math.max(0, p.cash), unpaid);
      p.cash -= fromPocket;
      unpaid -= fromPocket;
      if (unpaid > 0) {
        var kb = bankOf(s);
        var fromAccount = Math.min(kb.balance, unpaid);
        kb.balance = Math.round((kb.balance - fromAccount) * 100) / 100;
        unpaid -= fromAccount;
      }
      var paidUp = upkeep - unpaid;
      if (paidUp > 0) {
        logEvent(s, "money", "Property upkeep paid: " + fmt(paidUp) + " for " + s.deeds.length +
          " deed" + (s.deeds.length === 1 ? "" : "s") + ".");
      }
    }

    for (var i = 0; i < s.deeds.length; i++) {
      var d = s.deeds[i];
      if (!d.tenant) continue;
      var rounds = 0;
      while (d.tenant && d.tenant.dueAt <= now && rounds < 40) {
        rounds++;
        p.cash += d.tenant.weekly;
        d.tenant.dueAt += WEEK;
        var dname = propDef(d.propId) ? propDef(d.propId).name : "your property";
        logEvent(s, "money", "Weekly rent from " + d.tenant.name + ": " + fmt(d.tenant.weekly) + " for " + dname + ".");
        if (Math.random() < 0.05) {
          logEvent(s, "info", d.tenant.name + " gave notice and moved out of " + dname + ".");
          d.tenant = null;
        }
      }
    }

    if (p.rentedDeed) {
      var rounds2 = 0;
      while (p.rentedDeed && p.rentedDeed.dueAt <= now && rounds2 < 40) {
        rounds2++;
        if (p.cash >= p.rentedDeed.weekly) {
          p.cash -= p.rentedDeed.weekly;
          p.rentedDeed.dueAt += WEEK;
          logEvent(s, "money", "Weekly rent paid to " + p.rentedDeed.landlord + ": " + fmt(p.rentedDeed.weekly) + ".");
        } else {
          var rentedProp = p.rentedDeed.propId;
          var rentedName = propDef(rentedProp) ? propDef(rentedProp).name : "the place";
          var landlord = p.rentedDeed.landlord;
          var ownerDeed = deedById(s, p.rentedDeed.deedId);
          if (ownerDeed) ownerDeed.tenant = null;
          p.rentedDeed = null;
          if (p.property === rentedProp) p.property = "street";
          logEvent(s, "bad", "You missed the weekly rent on " + rentedName + ". " + landlord + " changed the locks.");
        }
      }
    }

    for (var j = s.deedSales.length - 1; j >= 0; j--) {
      var sale = s.deedSales[j];
      if (!sale.mine || !(now >= sale.sellsAt)) continue;
      var saleDef = propDef(sale.propId);
      var oldDeed = deedById(s, sale.deedId);
      if (!saleDef || !oldDeed) { s.deedSales.splice(j, 1); continue; }
      // No buyer, no sale: the listing goes back in the queue at the same price.
      if (deedBuyers(s, sale.propId, now) < 1) {
        sale.sellsAt = now + DEED_BUYER_EVERY / 2;
        continue;
      }
      s.deedSales.splice(j, 1);
      spendDeedBuyer(s, sale.propId);
      // Nobody pays more for a used deed than the agent charges for a new one,
      // so a pumped resale price cannot be converted into cash.
      var gross = Math.min(sale.price, saleDef.buy);
      var fee = Math.round(gross * DEED_FEE);
      p.cash += gross - fee;
      s.deeds.splice(s.deeds.indexOf(oldDeed), 1);
      if (p.homeDeed === oldDeed.id) {
        p.homeDeed = null;
        p.ownedProperty = null;
        p.property = "street";
      }
      tradeProperty(s, sale.propId, 1, 1);
      logEvent(s, "money", "Sold " + saleDef.name + " for " + fmt(gross) + " (agent fee " + fmt(fee) + ")." +
        (gross < sale.price ? " The buyer would not go above the agent's " + fmt(saleDef.buy) + "." : ""));
      checkAwards(s);
    }

    // Other sellers' deeds find buyers too, cheapest ask first, so an
    // underpriced listing clears fast and a greedy one sits on the shelf.
    var dueDeeds = s.deedSales.filter(function (l) { return !l.mine && now >= (l.sellsAt || 0); });
    dueDeeds.sort(function (a, b) { return a.price - b.price || (a.createdAt || 0) - (b.createdAt || 0); });
    for (var q = 0; q < dueDeeds.length && q < 1; q++) {
      var bought = dueDeeds[q], at = s.deedSales.indexOf(bought);
      if (at < 0) continue;
      s.deedSales.splice(at, 1);
      tradeProperty(s, bought.propId, 1, 1, 0.15);
    }

    for (var k = s.deedRents.length - 1; k >= 0; k--) {
      var rent = s.deedRents[k];
      if (!rent.mine || !(now >= rent.rentsAt)) continue;
      var deed = deedById(s, rent.deedId);
      s.deedRents.splice(k, 1);
      if (!deed || deed.tenant) continue;
      var tenantName = npcName();
      deed.tenant = { name: tenantName, weekly: rent.weekly, dueAt: now + WEEK };
      p.cash += rent.weekly;
      var rentedOutName = propDef(deed.propId) ? propDef(deed.propId).name : "your property";
      logEvent(s, "money", tenantName + " moved into " + rentedOutName + " and paid " + fmt(rent.weekly) + " up front.");
    }

    seedDeedMarket(s, now);
  }
  /* -------------------------------------------------------------------- bank
     Rift City Mutual, in the shape a real bank has: a current account, a
     four fixed-term deposits that lock money away for a set number of weeks
     at a daily rate, and borrowing against a credit score. A week is the
     city's unit of time, so rates are quoted per week and the annualised
     equivalent sits beside them in the UI.

     The rules that matter:
       - a transfer between players costs the sender 3% (minimum $25) on top;
       - loan instalments are direct-debited weekly: the bank account first,
         then the cash in your pocket;
       - a missed instalment adds a 3% penalty, costs 35 credit points and puts
         you in arrears, where the bank offsets 35% of your deposits each week
         until the debt is clear;
       - a deposit is locked for its whole term and pays out automatically at
         maturity; breaking one early costs 2% of the principal and the profit. */

  var BANK_TRANSFER_FEE = 0.03;
  var BANK_TRANSFER_MIN = 25;
  var BANK_TERM_PENALTY = 0.02;
  var BANK_MIN_INVEST = 1000;
  // What the current account itself pays on the money parked in it. It is a
  // safe place to keep cash, not an investment: every fixed term on the rate
  // card pays more, and a loan always costs more than the account earns, so
  // the borrow-and-deposit round trip is a loss instead of free money.
  var BANK_ACCOUNT_DAILY = 0.0004;
  var BANK_SCORE_MIN = 300;
  var BANK_SCORE_MAX = 850;
  var BANK_SCORE_START = 620;
  var BANK_MISS_PENALTY = 0.03;
  var BANK_GARNISH = 0.35;
  var BANK_LOAN_TERMS = [4, 12, 26];
  var BANK_MIN_LOAN = 1000;
  var BANK_CITY = ["Elias Voss", "Mona Reyes", "Pike Delaney", "Ada Kwan", "Rufus Hale", "Nell Okafor"];

  /* Four fixed terms, shortest to longest. The longer the lock, the better the
     weekly rate. Nothing here is bought, sold or repriced. */
  var BANK_PLANS = [
    {
      id: "bond4", name: "2-week Bond", short: "2-week bond", weekly: 0.0045, lock: 2,
      verb: "Lock up",
      blurb: "Short and sweet. Two weeks locked, then the principal and its profit paid back."
    },
    {
      id: "term", name: "4-week Term Deposit", short: "Term deposit", weekly: 0.007, lock: 4,
      verb: "Lock up",
      blurb: "The bank's standard term. Four weeks locked, paid in one go at the end."
    },
    {
      id: "bond16", name: "8-week City Bond", short: "City bond", weekly: 0.0095, lock: 8,
      verb: "Lock up",
      blurb: "Lending to the city itself. Eight weeks locked, compounding the whole way."
    },
    {
      id: "bond26", name: "13-week Long Bond", short: "Long bond", weekly: 0.012, lock: 13,
      verb: "Lock up",
      blurb: "A full quarter locked. Nothing comes out before the end."
    }
  ];

  function bankPlan(id) {
    for (var i = 0; i < BANK_PLANS.length; i++) if (BANK_PLANS[i].id === id) return BANK_PLANS[i];
    return null;
  }

  function bankInit(s) {
    var now = Date.now();
    s.bank = {
      accountNo: "RC-" + irnd(1000, 9999) + "-" + irnd(1000, 9999),
      balance: 0,        // current account
      score: BANK_SCORE_START,
      loans: [],
      positions: [],
      tx: [],
      contacts: [],
      lastAccrual: now,
      schema: 3
    };
    return s.bank;
  }

  function bankOf(s) {
    if (!s.bank) return bankInit(s);
    var b = s.bank;
    bankMigrate(s, b);
    if (!b.loans) b.loans = [];
    if (!b.positions) b.positions = [];
    if (!b.tx) b.tx = [];
    if (!b.contacts) b.contacts = [];
    if (typeof b.balance !== "number") b.balance = 0;
    if (!b.lastAccrual) b.lastAccrual = Date.now();
    if (typeof b.score !== "number") b.score = BANK_SCORE_START;
    if (!b.accountNo) b.accountNo = "RC-" + irnd(1000, 9999) + "-" + irnd(1000, 9999);
    return b;
  }

  // Saves from before the priced funds were dropped still hold units of the
  // City Gilt and the Rift Index: they are closed out at their last market
  // value, in cash, into the current account. Saves from before the savings
  // account was dropped still park a balance in `savings`: that moves into the
  // current account too. Both one-time, then the fields are gone for good.
  function bankMigrate(s, b) {
    if (!(b.schema >= 3)) {
      b.schema = 3;
      var refund = 0, closed = 0, keep = [];
      for (var i = 0; i < (b.positions || []).length; i++) {
        var pos = b.positions[i];
        if (bankPlan(pos.plan)) { keep.push(pos); continue; }
        var level = 100;
        if (b.market) level = pos.plan === "gilt" ? b.market.gilt : b.market.index;
        refund += Math.round((pos.units || 0) * (level || 100));
        closed++;
      }
      b.positions = keep;
      delete b.market;
      if (refund > 0) {
        b.balance = Math.round((b.balance + refund) * 100) / 100;
        bankTx(s, "in", "Old fund holdings closed", refund);
        logEvent(s, "money", closed + " old fund holding" + (closed === 1 ? "" : "s") +
          " closed at market value: " + fmt(refund) + " is back in your current account.");
      }
    }
    if (!(b.schema >= 4)) {
      b.schema = 4;
      var parked = b.savings || 0;
      delete b.savings;
      if (parked > 0) {
        b.balance = Math.round((b.balance + parked) * 100) / 100;
        bankTx(s, "in", "Savings account closed", parked);
        logEvent(s, "money", "The savings account is gone: " + fmt(parked) +
          " moved into your current account.");
      }
    }
  }

  function bankOwed(s) {
    var b = bankOf(s), total = 0;
    for (var i = 0; i < b.loans.length; i++) total += b.loans[i].balance;
    return Math.round(total);
  }

  function bankArrears(s) {
    var b = bankOf(s), n = 0;
    for (var i = 0; i < b.loans.length; i++) n += b.loans[i].missed || 0;
    return n;
  }

  // What a deposit is worth on the way through its term, and what it pays on
  // the day it matures. The rate is fixed, so both are arithmetic.
  // A deposit remembers the term it was sold at, so shortening the rate card
  // never rewrites a deal a player has already locked in.
  function bankTerm(pos, plan) {
    return pos.weeks || (plan ? plan.lock : 0);
  }

  function bankPositionValue(s, pos, now) {
    var plan = bankPlan(pos.plan);
    if (!plan) return 0;
    now = now || Date.now();
    var weeks = clamp((now - pos.openedAt) / WEEK, 0, bankTerm(pos, plan));
    return Math.round(pos.principal * Math.pow(1 + plan.weekly, weeks));
  }

  function bankPayout(pos) {
    var plan = bankPlan(pos.plan);
    if (!plan) return 0;
    return Math.round(pos.principal * Math.pow(1 + plan.weekly, bankTerm(pos, plan)));
  }

  function bankInvested(s) {
    var b = bankOf(s), total = 0;
    for (var i = 0; i < b.positions.length; i++) total += bankPositionValue(s, b.positions[i]);
    return total;
  }

  function bankWealth(s) {
    var b = bankOf(s);
    return b.balance + bankInvested(s);
  }

  function bankCreditLimit(s) {
    var b = bankOf(s);
    // netWorth already counts the bank and takes the debt off, so the limit
    // falls as you borrow and does not rise when you move money into the bank.
    var base = clamp(netWorth(s), 20000, 60000000) * 0.5;
    var quality = (b.score - BANK_SCORE_MIN) / (BANK_SCORE_MAX - BANK_SCORE_MIN);
    return Math.max(0, Math.round(base * quality));
  }

  // 0.60% a week at an 850 score, 2.00% at 300.
  function bankWeekRate(s) {
    var b = bankOf(s);
    var quality = (b.score - BANK_SCORE_MIN) / (BANK_SCORE_MAX - BANK_SCORE_MIN);
    return Math.round((0.006 + (1 - quality) * 0.014) * 1e5) / 1e5;
  }

  function bankPayment(principal, rate, weeks) {
    if (!weeks) return Math.round(principal);
    if (rate <= 0) return Math.round(principal / weeks);
    var pay = principal * rate / (1 - Math.pow(1 + rate, -weeks));
    return Math.max(1, Math.round(pay));
  }

  function bankTx(s, kind, text, amount) {
    var b = bankOf(s);
    b.tx.unshift({ id: uid("tx"), t: Date.now(), kind: kind, text: text, amount: Math.round(amount || 0) });
    if (b.tx.length > 60) b.tx.length = 60;
  }

  // The current account pays BANK_ACCOUNT_DAILY (0.04% a day) on whatever is
  // sitting in it, compounded daily. Time offline counts, up to 120 days.
  function bankAccrue(s, now) {
    var b = bankOf(s);
    var last = b.lastAccrual || now;
    var dt = clamp(now - last, 0, 120 * 24 * HOUR);
    b.lastAccrual = now;
    if (dt > 0 && b.balance > 0) {
      b.balance = Math.round(b.balance * Math.pow(1 + BANK_ACCOUNT_DAILY, dt / (24 * HOUR)) * 100) / 100;
    }
  }

  function bankTake(s, pool, amount) {
    // Draws `amount` from the current account, then the cash in your pocket.
    var b = bankOf(s), left = Math.min(amount, Math.round(pool));
    var fromBalance = Math.min(b.balance, left);
    b.balance -= fromBalance;
    left -= fromBalance;
    if (left > 0) { s.player.cash -= left; left = 0; }
    b.balance = Math.round(b.balance * 100) / 100;
    s.player.cash = Math.round(s.player.cash);
    return amount;
  }

  function processBank(s) {
    var b = bankOf(s), now = Date.now(), p = s.player;
    bankAccrue(s, now);

    var keep = [];
    for (var i = 0; i < b.loans.length; i++) {
      var loan = b.loans[i];
      var rounds = 0;
      while (loan.balance > 0 && loan.nextDue <= now && rounds < 60) {
        rounds++;
        // The week's interest is added to what is owed before the instalment is
        // taken. Without this the balance fell by exactly the payment every
        // week, so a loan charged nothing and borrowing was free money.
        loan.balance = Math.round(loan.balance * (1 + (loan.rate || 0)) * 100) / 100;
        var due = Math.min(Math.round(loan.balance), Math.round(loan.payment));
        if (b.balance + p.cash >= due) {
          var fromBank = Math.min(b.balance, due);
          b.balance = Math.round((b.balance - fromBank) * 100) / 100;
          p.cash -= due - fromBank;
          loan.balance = Math.round(loan.balance - due);
          loan.nextDue += WEEK;
          loan.missed = 0;
          loan.defaulted = false;
          b.score = Math.min(BANK_SCORE_MAX, b.score + 2);
          bankTx(s, "loan", "Instalment on " + loan.id, -due);
          logEvent(s, "money", "Loan instalment taken: " + fmt(due) + " (" + fmt(loan.balance) + " still owed).");
        } else {
          loan.missed = (loan.missed || 0) + 1;
          loan.balance = Math.round(loan.balance * (1 + BANK_MISS_PENALTY));
          loan.nextDue += WEEK;
          b.score = Math.max(BANK_SCORE_MIN, b.score - 35);
          if (loan.missed >= 3) loan.defaulted = true;
          bankTx(s, "bad", "Missed instalment on " + loan.id, -Math.round(loan.balance * BANK_MISS_PENALTY));
          logEvent(s, "bad", "You missed a loan instalment. Penalty added: " + fmt(loan.balance) +
            " owed, credit score " + b.score + ".");
          // In arrears the bank offsets its own accounts, then your pocket.
          var pool = b.balance + p.cash;
          var seize = Math.min(Math.round(loan.balance), Math.round(pool * BANK_GARNISH));
          if (seize > 0) {
            bankTake(s, pool, seize);
            loan.balance = Math.max(0, Math.round(loan.balance - seize));
            bankTx(s, "bad", "Arrears offset recovery", -seize);
            logEvent(s, "bad", "Rift City Mutual offset " + fmt(seize) + " against your arrears.");
          }
        }
      }
      if (loan.balance > 0) {
        keep.push(loan);
      } else {
        b.score = Math.min(BANK_SCORE_MAX, b.score + 15);
        loan.balance = 0;
        bankTx(s, "good", "Loan " + loan.id + " settled", 0);
        logEvent(s, "good", "Loan " + loan.id + " is settled in full. Credit score " + b.score + ".");
      }
    }
    b.loans = keep;

    // A deposit that has reached its day pays itself back, whether or not the
    // player is looking: principal plus the fixed profit, into the account.
    var open = [];
    for (var j = 0; j < b.positions.length; j++) {
      var pos = b.positions[j], plan = bankPlan(pos.plan);
      if (!plan) continue;
      if (pos.maturesAt && pos.maturesAt <= now) {
        var payout = bankPayout(pos);
        b.balance = Math.round((b.balance + payout) * 100) / 100;
        bankTx(s, "good", plan.name + " matured", payout);
        logEvent(s, "good", plan.name + " matured: " + fmt(payout) + " paid into your account, " +
          fmt(payout - pos.principal) + " of it profit.");
      } else {
        open.push(pos);
      }
    }
    b.positions = open;
  }

  function bankPeople(s) {
    var out = [], seen = {};
    function add(n) {
      if (!n) return;
      var k = String(n).toLowerCase();
      if (k === String(s.player.name).toLowerCase() || seen[k]) return;
      seen[k] = 1;
      out.push(String(n));
    }
    for (var i = 0; i < BANK_CITY.length; i++) add(BANK_CITY[i]);
    for (var r = 0; r < s.rivals.length; r++) add(s.rivals[r].name);
    for (var h = 0; h < s.hof.length; h++) add(s.hof[h].name);
    for (var pr = 0; pr < s.prisoners.length; pr++) add(s.prisoners[pr].name);
    for (var d = 0; d < s.deedSales.length; d++) add(s.deedSales[d].sellerName);
    for (var t = 0; t < s.deedRents.length; t++) add(s.deedRents[t].landlord);
    for (var dd = 0; dd < (s.deeds || []).length; dd++) if (s.deeds[dd].tenant) add(s.deeds[dd].tenant.name);
    if (s.player.rentedDeed) add(s.player.rentedDeed.landlord);
    return out;
  }

  function bankRecipient(s, name) {
    var wanted = String(name || "").trim().toLowerCase();
    if (!wanted) return null;
    var people = bankPeople(s);
    for (var i = 0; i < people.length; i++) if (people[i].toLowerCase() === wanted) return people[i];
    return null;
  }

  function qtyOf(s, id) {
    for (var i = 0; i < s.player.inventory.length; i++) if (s.player.inventory[i].id === id) return s.player.inventory[i].qty;
    return 0;
  }

  /* -------------------------------------------------------------- mutations */
  function addItem(list, id, qty) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { list[i].qty += qty; return; }
    list.push({ id: id, qty: qty });
  }
  function takeItem(list, id, qty) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      list[i].qty -= qty;
      if (list[i].qty <= 0) list.splice(i, 1);
      return true;
    }
    return false;
  }
  function giveItem(s, id, qty) { addItem(s.player.inventory, id, qty || 1); }

  function logEvent(s, kind, text) {
    s.events.unshift({ id: uid("e"), kind: kind, text: text, at: Date.now() });
    if (s.events.length > 120) s.events.length = 120;
  }
  function addNews(s, headline, body) {
    s.news.unshift({ id: uid("n"), headline: headline, body: body, at: Date.now() });
    if (s.news.length > 12) s.news.length = 12;
  }

  function missionAdd(s, counter, n) {
    var m = MISSIONS[s.mission.idx];
    if (!m || m.counter !== counter) return;
    s.mission.progress += n || 1;
  }

  function checkLevel(s) {
    var levelled = 0;
    while (s.player.xp >= xpForLevel(s.player.level)) {
      s.player.xp -= xpForLevel(s.player.level);
      s.player.level += 1;
      s.player.merits += 1;
      levelled++;
      if (s.player.level % 5 === 0) s.player.points += 1;
    }
    if (levelled) {
      s.player.life = Math.min(maxLife(s), s.player.life + levelled * 12);
      logEvent(s, "good", "You reached level " + s.player.level + ". One merit to spend.");
      addNews(s, "Local name climbs to level " + s.player.level, s.player.name + " was seen leaving a gym at an hour no honest person keeps. The city has started to notice.");
    }
    return levelled;
  }

  function checkAwards(s) {
    var p = s.player, earned = 0;
    function has(id) { return p.awards.indexOf(id) !== -1; }
    function give(id) { p.awards.push(id); p.merits += 1; earned++; 
      logEvent(s, "good", "Award unlocked: " + AWARDS.filter(function (a) { return a.id === id; })[0].name + " (+1 merit)"); }
    if (!has("blooded") && p.stats.won >= 1) give("blooded");
    if (!has("thief") && p.stats.crimeWins >= 10) give("thief");
    if (!has("iron") && p.stats.trains >= 50) give("iron");
    if (!has("earner") && p.stats.work >= 25) give("earner");
    if (!has("jailbird") && p.stats.jailed >= 1) give("jailbird");
    if (!has("medic") && p.stats.meds >= 20) give("medic");
    if (!has("bust") && p.stats.busts >= 10) give("bust");
    if (!has("mugger") && p.stats.mugs >= 15) give("mugger");
    if (!has("traveller") && p.stats.travelled >= 10) give("traveller");
    if (!has("trader") && p.stats.sold >= 100) give("trader");
    if (!has("student") && p.courses.length >= 5) give("student");
    if (!has("rich") && p.cash >= 1000000) give("rich");
    if (!has("tough") && p.stats.won >= 100) give("tough");
    if (!has("level") && p.level >= 10) give("level");
    if (!has("veteran") && p.level >= 20) give("veteran");
    return earned;
  }

  /* ------------------------------------------------------------------- clock */
  function tick(s) {
    var now = Date.now();
    if (!s.lastTick) s.lastTick = now;
    var dt = clamp(now - s.lastTick, 0, 12 * HOUR);
    s.lastTick = now;
    driftMarket(s, dt);
    restockShops(s, now);
    processListings(s);
    processPropertyHoldings(s);
    processBank(s);
    var p = s.player;

    var regen = 1 + bonus(s, "regen");
    // Regen only tops the bar up to the property's ceiling: energy stacked past
    // it with drugs stays put until it is spent.
    p.energy = p.energy < maxEnergy(s) ? Math.min(maxEnergy(s), p.energy + (dt / 45000) * regen) : p.energy;
    p.nerve = Math.min(maxNerve(s), p.nerve + (dt / 180000) * regen);
    if (!(p.hospitalUntil > now) && p.life < maxLife(s)) {
      p.life = Math.min(maxLife(s), p.life + dt / 25000);
    }
    if (!(p.hospitalUntil > now)) {
      p.happiness = Math.max(0, p.happiness - dt / 90000);
    }
    p.life = Math.min(p.life, maxLife(s));
    // Drugs stack above the property's ceiling, up to the happiness ceiling
    // bought with recovery suites (50,000 to begin with) and 1,500 energy,
    // which is the whole point of a jump before a long session.
    p.happiness = Math.min(p.happiness, happyCeiling(s));
    p.energy = Math.min(p.energy, 1500);
    p.nerve = Math.min(p.nerve, 100);

    // job points
    p.jobAcc = (p.jobAcc || 0) + dt;
    while (p.jobAcc >= JOB_POINT_MS && p.jobPoints < JOB_POINT_MAX && p.job) {
      p.jobAcc -= JOB_POINT_MS;
      p.jobPoints += 1;
    }
    if (p.jobPoints >= JOB_POINT_MAX || !p.job) p.jobAcc = 0;

    // hospital
    if (p.hospitalUntil && p.hospitalUntil <= now) {
      p.hospitalUntil = 0;
      p.life = maxLife(s);
      logEvent(s, "good", "Discharged from St. Agnes. Patched up and free to move.");
    }
    // jail
    if (p.jailUntil && p.jailUntil <= now) {
      p.jailUntil = 0;
      logEvent(s, "good", "Released from county jail. Keep your head down.");
    }
    if (p.bustUntil && p.bustUntil <= now) p.bustUntil = 0;

    // education
    if (p.education && p.education.endsAt <= now) {
      var course = null;
      for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === p.education.id) course = COURSES[i];
      if (course && p.courses.indexOf(course.id) === -1) p.courses.push(course.id);
      p.education = null;
      logEvent(s, "good", "Course complete: " + (course ? course.name : "unknown") + ".");
      missionAdd(s, "courses", 1);
      addNews(s, "Night school pays off", "A local graduate of " + (course ? course.name : "an unnamed course") + " now knows things nobody taught them on the street.");
    }

    // travel
    if (p.travel && p.travel.endsAt && p.travel.endsAt <= now) {
      var dest = null;
      for (var d = 0; d < DESTS.length; d++) if (DESTS[d].id === p.travel.dest) dest = DESTS[d];
      if (p.travel.phase === "outbound") {
        p.travel.phase = "abroad";
        p.travel.endsAt = 0;
        logEvent(s, "info", "You landed in " + (dest ? dest.name : "somewhere") + ".");
        p.stats.travelled += 1;
        missionAdd(s, "travelled", 1);
      } else if (p.travel.phase === "inbound") {
        var bag = p.travel.bag || [];
        for (var b = 0; b < bag.length; b++) addItem(p.inventory, bag[b].id, bag[b].qty);
        p.travel = null;
        logEvent(s, "info", "You landed back in Rift City. Your bag was stowed.");
      }
    }

    checkLevel(s);
    checkAwards(s);
    topUpCity(s);
    clampTimers(s);
    return s;
  }

  // A few minutes of hospital time do not need sub-second precision in the UI.
  function clampTimers(s) {
    var p = s.player;
    p.energy = Math.round(p.energy * 100) / 100;
    p.nerve = Math.round(p.nerve * 100) / 100;
    p.life = Math.round(p.life * 10) / 10;
    p.happiness = Math.round(p.happiness * 10) / 10;
  }

  function fmt(n) { return "$" + Math.round(n).toLocaleString("en-US"); }

  /* -------------------------------------------------------------- city fabric */
  function makeRival(s, i) {
    var lvl = clamp(s.player.level + irnd(-2, 2), 1, 99);
    // Scale to what the player can actually fight: same weight class, some
    // easier, some harder. A fresh character should win roughly half.
    var mine = Math.max(40, battleTotal(s));
    var pool = mine * rnd(0.78, 1.05);
    var weights = [rnd(0.8, 1.2), rnd(0.8, 1.2), rnd(0.8, 1.2), rnd(0.8, 1.2)];
    var sum = weights[0] + weights[1] + weights[2] + weights[3];
    // Nobody on the street starts with an AK: hardware tracks what the
    // player is carrying, so fights stay a contest instead of a formality.
    var mineDmg = (ITEMS[s.player.equipped.weapon] || {}).damage || 5;
    var weapons = Object.keys(ITEMS).filter(function (k) {
      var it = ITEMS[k];
      return it.cat === "weapon" && it.damage <= mineDmg * 1.15 && it.damage >= mineDmg * 0.45;
    });
    if (!weapons.length) weapons = ["knife"];
    return {
      id: "r" + i + "_" + Math.random().toString(36).slice(2, 6),
      name: npcName(),
      level: lvl,
      stats: {
        strength: Math.max(1, Math.round((pool * weights[0]) / sum)),
        defense: Math.max(1, Math.round((pool * weights[1]) / sum)),
        speed: Math.max(1, Math.round((pool * weights[2]) / sum)),
        dexterity: Math.max(1, Math.round((pool * weights[3]) / sum))
      },
      hp: Math.round(80 + pool * 0.5),
      cash: irnd(150, 900) * Math.max(1, lvl),
      holds: 0,
      weapon: pick(weapons),
      status: Math.random() < 0.12 ? pick(["jail", "hospital"]) : "ok",
      until: Date.now() + irnd(1, 9) * MIN
    };
  }

  function refreshRivals(s) {
    // Somebody still carrying money they took off you stays on the street
    // until it is won back, so losing a fight is never a one-way loss and
    // pressing New targets cannot make your cash vanish.
    var now = Date.now(), kept = [];
    var old = s.rivals || [];
    for (var k = 0; k < old.length; k++) {
      var r = old[k];
      if (!r || !(r.holds > 0)) continue;
      if (r.status !== "ok" && (r.until || 0) <= now) { r.status = "ok"; r.until = 0; }
      kept.push(r);
    }
    s.rivals = kept.slice(0, 6);
    for (var i = s.rivals.length; i < 6; i++) s.rivals.push(makeRival(s, i));
    return s.rivals;
  }

  function makePrisoner() {
    var lvl = irnd(1, 18);
    return {
      id: uid("p"),
      name: npcName(),
      level: lvl,
      reward: irnd(4, 30) * 100 + lvl * 250,
      until: Date.now() + irnd(10, 90) * MIN
    };
  }

  function refreshPrisoners(s) {
    s.prisoners = [];
    for (var i = 0; i < 4; i++) s.prisoners.push(makePrisoner());
    return s.prisoners;
  }

  // How long an asking price takes to find a buyer: at market it is minutes,
  // double the going rate it is most of the day.
  function listingFillDelay(s, l) {
    var live = Math.max(1, itemPrice(s, l.itemId));
    var ratio = l.unitPrice / live;
    if (ratio > 2.2) return 12 * HOUR;
    return clamp(7 * Math.pow(ratio, 6), 2, 12 * 60) * MIN * rnd(0.7, 1.4);
  }

  /* Buyers actually turn up now. They work the shelf cheapest-first, so an
     undercutting ask clears and a greedy one waits; big lots fill in tranches
     rather than vanishing all at once. Runs on every tick, so your listings
     sell while you are away. */
  function processListings(s) {
    if (!s.listings) s.listings = [];
    var now = Date.now(), sold = 0;
    for (var i = 0; i < s.listings.length; i++) {
      if (!(s.listings[i].sellsAt > 0)) s.listings[i].sellsAt = now + listingFillDelay(s, s.listings[i]);
    }
    var due = s.listings.filter(function (l) { return now >= l.sellsAt; });
    due.sort(function (a, b) { return a.unitPrice - b.unitPrice || (a.createdAt || 0) - (b.createdAt || 0); });
    // Every listing that is due has already waited its own price-dependent time,
    // so each one may fill. The old six-a-tick cap let a stream of cheap asks
    // starve an expensive but fair listing forever.
    for (var j = 0; j < due.length && sold < 25; j++) {
      var l = due[j], idx = s.listings.indexOf(l);
      if (idx < 0 || !ITEMS[l.itemId]) continue;
      var live = Math.max(1, itemPrice(s, l.itemId));
      if (l.unitPrice > live * 2.2) { l.sellsAt = now + 6 * HOUR; continue; }
      var chunk = l.qty > 8 ? irnd(3, 8) : l.qty;
      var gross = chunk * l.unitPrice;
      if (l.mine) {
        s.player.cash += gross;
        logEvent(s, "money", "Sold " + chunk + "x " + ITEMS[l.itemId].name + " at " + fmt(l.unitPrice) + " each for " + fmt(gross) + ".");
      }
      trade(s, l.itemId, 1, chunk, l.mine ? 1 : 0.3);
      l.qty -= chunk;
      sold++;
      if (l.qty <= 0) s.listings.splice(idx, 1);
      else l.sellsAt = now + listingFillDelay(s, l);
    }
  }

  function seedListings(s, affectMarket) {
    var pool = ["knife", "bat", "jacket", "sfak", "beer", "weed", "edrink", "vest", "pistol", "fak"];
    for (var i = 0; i < 7; i++) {
      var id = pick(pool);
      var qty = irnd(1, 4);
      var listing = {
        id: uid("l"),
        itemId: id,
        qty: qty,
        unitPrice: Math.max(1, Math.round(itemPrice(s, id) * rnd(0.88, 1.14))),
        sellerName: npcName(),
        mine: false,
        createdAt: Date.now() - irnd(1, 300) * MIN
      };
      listing.sellsAt = Date.now() + listingFillDelay(s, listing);
      s.listings.push(listing);
      // Another seller's stock is supply, exactly like a player's listing —
      // except for the shelf a brand-new player walks up to, which is simply
      // the state of the world and must not start off the prices at a discount.
      if (affectMarket) trade(s, id, -1, qty, 0.35);
    }
  }

  function topUpCity(s) {
    if ((s.targetsAt || 0) < Date.now()) {
      refreshRivals(s);
      s.targetsAt = Date.now() + 2 * MIN;
    }
    if ((s.prisonersAt || 0) < Date.now()) {
      s.prisoners = s.prisoners && s.prisoners.length ? s.prisoners : refreshPrisoners(s);
      if (s.prisoners.length < 3) refreshPrisoners(s);
      s.prisonersAt = Date.now() + 5 * MIN;
    }
    if (!s.listings) s.listings = [];
    var live = s.listings.filter(function (l) { return l.mine || l.createdAt > Date.now() - 6 * HOUR; });
    s.listings = live;
    var shelf = live.filter(function (l) { return !l.mine; }).length;
    if (shelf < 6) seedListings(s, shelf > 0);
    if (!s.hof || !s.hof.length) {
      s.hof = HOF_NAMES.map(function (n, i) {
        return { name: n, level: 30 - i * 2, power: Math.round(260000 / (i + 1) + 900), cash: (i + 1) * 240000 };
      });
    }
    if (!s.news) s.news = [];
    if (!s.events) s.events = [];
    if (!s.market) s.market = {};
  }

  /* --------------------------------------------------------------- new player */
  function newGame() {
    var now = Date.now();
    var s = {
      player: {
        name: "",
        level: 1,
        xp: 0,
        cash: 2500,
        energy: 100,
        nerve: 20,
        happiness: 500,
        life: 112,
        battle: { strength: 10, defense: 10, speed: 10, dexterity: 10 },
        equipped: { weapon: "knife", armor: null },
        inventory: [{ id: "knife", qty: 1 }, { id: "sfak", qty: 1 }],
        job: null,
        jobPoints: 5,
        jobAcc: 0,
        work: { manual: 0, intelligence: 0, endurance: 0 },
        education: null,
        courses: [],
        property: "street",
        ownedProperty: null,
        faction: null,
        respect: 0,
        chain: 0,
        chainUntil: 0,
        travel: null,
        jailUntil: 0,
        hospitalUntil: 0,
        bustUntil: 0,
        merits: 1,
        points: 0,
        meritSpent: {},
        upgrades: {},
        awards: [],
        rentAcc: 0,
        homeDeed: null,
        rentedDeed: null,
        stats: { attacks: 0, won: 0, lost: 0, crimes: 0, crimeWins: 0, mugs: 0, busts: 0, trains: 0, work: 0, jailed: 0, meds: 0, travelled: 0, sold: 0 }
      },
      mission: { idx: 0, progress: 0 },
      rivals: [],
      prisoners: [],
      listings: [],
      events: [],
      news: [],
      hof: [],
      market: {},
      propertyMarket: {},
      propertyCatalog: PROPERTIES,
      deeds: [],
      deedSales: [],
      deedRents: [],
      lastTick: now,
      targetsAt: 0,
      prisonersAt: 0
    };
    topUpCity(s);
    refreshRivals(s);
    refreshPrisoners(s);
    logEvent(s, "info", "You arrived in Rift City with $2,500, a switchblade and no reputation.");
    addNews(s, "Another name for the ledgers", "Rift City swallowed somebody new today. The smart money says six weeks until the hospital, the dumb money says payday.");
    return s;
  }

  /* ------------------------------------------------------------------- storage */
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.player) return null;
      return s;
    } catch (e) {
      return null;
    }
  }

  function save(s) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {}
  }

  var state = null;

  function upgradeState(s) {
    bankOf(s);
    if (!s.deeds) s.deeds = [];
    if (!s.deedSales) s.deedSales = [];
    if (!s.deedRents) s.deedRents = [];
    if (!s.propertyMarket) s.propertyMarket = {};
    if (!s.propertyCatalog) s.propertyCatalog = PROPERTIES;
    if (s.player.homeDeed === undefined) s.player.homeDeed = null;
    if (s.player.rentedDeed === undefined) s.player.rentedDeed = null;
    s.player.rentAcc = 0;
    // The agent used to rent homes by the hour. Any home a save is sitting in
    // without a deed or a tenancy is handed back to the agent.
    if (s.player.property && s.player.property !== "street" && !s.player.ownedProperty &&
        !s.player.homeDeed && !s.player.rentedDeed) {
      var oldHome = propDef(s.player.property);
      s.player.property = "street";
      logEvent(s, "info", "The estate agent stopped renting. You handed back the keys to " +
        (oldHome ? oldHome.name : "your old place") + ".");
    }
    // A save from before deeds: the home you already own becomes your first deed.
    if (!s.deeds.length && s.player.ownedProperty) {
      var def = propDef(s.player.ownedProperty);
      if (def && def.buy > 0) {
        var deed = addDeed(s, def.id, def.buy);
        s.player.homeDeed = deed.id;
      } else {
        s.player.ownedProperty = null;
      }
    }
    return s;
  }

  function getState() {
    if (!state) state = upgradeState(load() || newGame());
    tick(state);
    return state;
  }

  /* ------------------------------------------------------------------- errors */
  function Fail(message) { this.message = message; }
  function fail(message) { throw new Fail(message); }

  function busy(s) {
    var now = Date.now(), p = s.player;
    if (p.jailUntil > now) return "You are in jail.";
    if (p.hospitalUntil > now) return "You are in hospital.";
    if (p.travel && p.travel.phase !== "abroad") return "You are in transit.";
    return null;
  }

  function inJail(s) { return s.player.jailUntil > Date.now(); }
  function inHospital(s) { return s.player.hospitalUntil > Date.now(); }
  function abroad(s) { return !!(s.player.travel && s.player.travel.phase === "abroad"); }

  /* ------------------------------------------------------------------ actions */
  var ACTIONS = {
    rename: function (s, a) {
      var name = String(a.name || "").replace(/[^A-Za-z0-9 _.\-']/g, "").trim().slice(0, 18);
      if (name.length < 3) fail("Pick a name with at least three characters.");
      s.player.name = name;
      logEvent(s, "info", "The city knows you as " + name + " now.");
      return {};
    },

    grantLevel: function (s) {
      s.player.level += 1;
      s.player.merits += 1;
      s.player.xp = 0;
      logEvent(s, "good", "Level " + s.player.level + " granted. One merit to spend.");
      return {};
    },

    grantCash: function (s) {
      s.player.cash += 100000000;
      logEvent(s, "money", "+$100,000,000 arrived from nowhere in particular.");
      return {};
    },

    refresh: function (s) {
      if (busy(s)) fail(busy(s));
      refreshRivals(s);
      s.targetsAt = Date.now() + 2 * MIN;
      return {};
    },

    train: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      var stat = a.stat;
      if (!stat || !s.player.battle.hasOwnProperty(stat)) fail("Pick a stat to train.");
      if (s.player.energy < GYM_ENERGY) fail("Not enough energy. A session costs " + GYM_ENERGY + ".");
      if (s.player.happiness < GYM_HAPPY) fail("You are too miserable to train. Happiness is needed.");
      var gain = gymGain(s);
      var cost = gymHappyCost(s, gain);
      s.player.energy -= GYM_ENERGY;
      s.player.happiness = Math.max(0, s.player.happiness - cost);
      s.player.battle[stat] += gain;
      s.player.stats.trains += 1;
      missionAdd(s, "trains", 1);
      checkAwards(s);
      return { stat: stat, gain: gain, happinessSpent: cost };
    },

    // One click for the bar. Energy goes in 50-point sessions; each session is
    // priced off the gain it pays at the happiness still on the bar, with the
    // old flat price as its floor, so the rate is the same all the way up the
    // stack. Nothing is spent that does not buy a session.
    trainMax: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      var stat = a.stat;
      if (!stat || !s.player.battle.hasOwnProperty(stat)) fail("Pick a stat to train.");
      if (s.player.energy < GYM_ENERGY) fail("Not enough energy. A session costs " + GYM_ENERGY + ".");
      if (s.player.happiness < GYM_HAPPY) fail("You are too miserable to train. Happiness is needed.");
      var energySessions = Math.floor(s.player.energy / GYM_ENERGY);
      var happinessBefore = s.player.happiness;
      // Walk the bar down session by session, because the next session's price
      // follows the stack the last one left behind.
      var costs = [], left = happinessBefore;
      while (costs.length < energySessions && left >= GYM_HAPPY) {
        var c = gymHappyCost(s, gymGainAt(s, left));
        costs.push(c);
        left -= c;
      }
      var sessions = costs.length;
      if (sessions < 1) fail("You need " + GYM_ENERGY + " energy and " + GYM_HAPPY + " happiness for a session.");
      var spend = happinessBefore - left;
      // Every session pays the multiplier the bar averages over the run, so the
      // gain is steady instead of a burst on the first session and crumbs after.
      var perSession = gymGainAt(s, happinessBefore - spend / 2);
      var momentum = statMomentum(s.player.battle[stat], perSession * 4);
      var gain = 0;
      for (var i = 0; i < sessions; i++) {
        s.player.energy -= GYM_ENERGY;
        s.player.happiness = Math.max(0, s.player.happiness - costs[i]);
        s.player.battle[stat] += perSession;
        gain += perSession;
      }
      // Momentum is paid once per run, on the stat the player held before it.
      s.player.battle[stat] += momentum;
      gain += momentum;
      s.player.stats.trains += sessions;
      missionAdd(s, "trains", sessions);
      checkAwards(s);
      return { stat: stat, gain: gain, sessions: sessions, perSession: perSession, momentum: momentum, happinessSpent: Math.round(spend) };
    },

    crime: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      var crime = null;
      for (var i = 0; i < CRIMES.length; i++) if (CRIMES[i].id === a.id) crime = CRIMES[i];
      if (!crime) fail("Unknown crime.");
      if (s.player.level < crime.req) fail("You need level " + crime.req + " for that.");
      if (s.player.nerve < crime.nerve) fail("Not enough nerve.");
      s.player.nerve -= crime.nerve;
      s.player.stats.crimes += 1;
      missionAdd(s, "crimes", 1);
      var chance = crimeChance(s, crime);
      var roll = Math.random() * 100;
      var success = roll < chance;
      if (success) {
        var cash = Math.round(rnd(crime.cash[0], crime.cash[1]) * (1 + bonus(s, "cash")));
        var xp = Math.round(crime.xp * (1 + bonus(s, "xp")));
        s.player.cash += cash;
        s.player.xp += xp;
        s.player.stats.crimeWins += 1;
        logEvent(s, "money", crime.name + " paid " + fmt(cash) + " and " + xp + " XP.");
        var drop = null;
        if (Math.random() < 0.18) {
          var pool = ["beer", "weed", "sfak", "bat", "knife", "jacket", "edrink"];
          drop = pick(pool);
          giveItem(s, drop, 1);
          logEvent(s, "good", "You picked up a " + ITEMS[drop].name + " along the way.");
        }
        checkLevel(s);
        checkAwards(s);
        return { success: true, crime: crime, cash: cash, xp: xp, jailedMs: 0, item: drop };
      }
      var jailedMs = 0;
      if (Math.random() < 0.5) {
        var minutes = crime.jail * (1 - bonus(s, "jail"));
        jailedMs = Math.max(MIN, Math.round(minutes * MIN));
        s.player.jailUntil = Date.now() + jailedMs;
        s.player.stats.jailed += 1;
        logEvent(s, "bad", crime.name + " went wrong. Arrested for " + Math.round(minutes) + " minutes.");
        checkAwards(s);
      } else {
        logEvent(s, "bad", crime.name + " failed, but you got away clean.");
      }
      return { success: false, crime: crime, cash: 0, xp: 0, jailedMs: jailedMs };
    },

    attack: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      if (inJail(s) || inHospital(s)) fail("You cannot fight right now.");
      if (s.player.energy < ATTACK_ENERGY) fail("Attacks cost " + ATTACK_ENERGY + " energy.");
      var rival = null;
      for (var i = 0; i < s.rivals.length; i++) if (s.rivals[i].id === a.targetId) rival = s.rivals[i];
      if (!rival) fail("That target is gone. Refresh the list.");
      if (rival.status !== "ok") fail("They are not on the street right now.");

      s.player.energy -= ATTACK_ENERGY;
      s.player.stats.attacks += 1;

      var p = s.player;
      var myWeapon = ITEMS[p.equipped.weapon] || { damage: 0 };
      var myArmor = ITEMS[p.equipped.armor] || { armor: 0 };
      var theirWeapon = ITEMS[rival.weapon] || { damage: 0 };
      var theirMaxHp = rival.hp || 110;
      var theirHp = theirMaxHp;
      var myHp = p.life;
      var myMaxHp = maxLife(s);
      var log = [];
      var rounds = 0;

      function hitChance(spd, dex) { return clamp(0.55 + ((spd - dex) / Math.max(1, spd + dex)) * 0.4, 0.2, 0.94); }
      function damage(str, weapon, def, armour) {
        var raw = str * 1.15 + weapon * 2.2;
        var crit = Math.random() < 0.12;
        var dmg = raw * rnd(0.85, 1.15) * (crit ? 1.6 : 1) - (def * 0.55 + armour * 0.9);
        return { dmg: Math.max(1, Math.round(dmg)), crit: crit };
      }

      var iGoFirst = p.battle.speed + p.battle.dexterity >= rival.stats.speed + rival.stats.dexterity;
      log.push(iGoFirst ? "You move first." : rival.name + " moves first.");

      while (myHp > 0 && theirHp > 0 && rounds < 24) {
        rounds++;
        var order = iGoFirst ? ["you", "them"] : ["them", "you"];
        for (var o = 0; o < order.length && myHp > 0 && theirHp > 0; o++) {
          if (order[o] === "you") {
            if (Math.random() < hitChance(p.battle.speed, rival.stats.dexterity)) {
              var r = damage(p.battle.strength, myWeapon.damage || 0, rival.stats.defense, 0);
              theirHp -= r.dmg;
              log.push("You hit " + rival.name + " for " + r.dmg + (r.crit ? " (critical)" : "") + ".");
            } else {
              log.push("You miss " + rival.name + ".");
            }
          } else {
            if (Math.random() < hitChance(rival.stats.speed, p.battle.dexterity)) {
              var t = damage(rival.stats.strength, theirWeapon.damage || 0, p.battle.defense, myArmor.armor || 0);
              myHp -= t.dmg;
              log.push(rival.name + " hits you for " + t.dmg + (t.crit ? " (critical)" : "") + ".");
            } else {
              log.push(rival.name + " misses you.");
            }
          }
        }
      }

      var win = theirHp <= 0 || (myHp > 0 && myHp / myMaxHp > theirHp / theirMaxHp);
      if (win) {
        var mug = Math.round(rival.cash * rnd(0.1, 0.25));
        if (mug < 1) mug = 0;
        rival.cash = Math.max(0, rival.cash - mug);
        if (rival.holds > 0) rival.holds = Math.max(0, rival.holds - mug);
        s.player.cash += mug;
        var xp = Math.round((30 + rival.level * 8) * (1 + bonus(s, "xp")));
        s.player.xp += xp;
        s.player.stats.won += 1;
        s.player.stats.mugs += 1;
        missionAdd(s, "won", 1);
        var respect = 0;
        if (p.faction) {
          var now = Date.now();
          p.chain = p.chainUntil > now ? p.chain + 1 : 1;
          p.chainUntil = now + 5 * MIN;
          respect = Math.max(1, Math.round(rival.level / 2 + p.chain));
          p.respect += respect;
        }
        var loot = null;
        if (Math.random() < 0.14) {
          loot = rival.weapon && ITEMS[rival.weapon] ? rival.weapon : "knife";
          giveItem(s, loot, 1);
        }
        rival.status = "hospital";
        rival.until = Date.now() + irnd(3, 10) * MIN;
        p.life = Math.max(1, Math.round(myHp));
        log.push("You win. " + fmt(mug) + " taken.");
        logEvent(s, "fight", "You beat " + rival.name + " and mugged " + fmt(mug) + ".");
        checkLevel(s);
        checkAwards(s);
        return { win: true, rival: rival.name, cash: mug, xp: xp, respect: respect, hospitalMs: 0, item: loot, log: log.slice(-40) };
      }

      var hospitalMs = Math.round(clamp(45000 + (1 - Math.max(0, myHp) / myMaxHp) * (4 + s.player.level) * MIN, 45000, 15 * MIN));
      s.player.hospitalUntil = Date.now() + hospitalMs;
      s.player.life = 0;
      s.player.stats.lost += 1;
      s.player.chain = 0;
      var dropped = Math.round(s.player.cash * FIGHT_MUG_PCT);
      if (dropped < 1) dropped = 0;
      if (dropped > 0) {
        // The winner actually pockets it, so it shows up in what they are
        // carrying and you can win it back by beating them.
        s.player.cash = Math.max(0, s.player.cash - dropped);
        rival.cash += dropped;
        rival.holds = (rival.holds || 0) + dropped;
      }
      log.push(dropped
        ? rival.name + " puts you down and takes " + fmt(dropped) + " from your pocket."
        : rival.name + " puts you down.");
      logEvent(s, "bad", rival.name + " beat you" +
        (dropped ? " and mugged " + fmt(dropped) + " off you" : "") +
        ". Hospital for " + Math.round(hospitalMs / MIN) + " minutes.");
      checkAwards(s);
      return { win: false, rival: rival.name, cash: 0, mugged: dropped, xp: 0, respect: 0, hospitalMs: hospitalMs, item: null, log: log.slice(-40) };
    },

    buy: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      var qty = Math.max(1, Math.floor(a.qty || 1));
      var price = itemPrice(s, a.id);
      var shelfShop = null;
      if (a.source !== "abroad") {
        // The shop page knows which counter it is standing at; a bare buy
        // action comes off the first shelf that stocks the item.
        shelfShop = a.shop && SHOPS[a.shop] && SHOPS[a.shop].indexOf(a.id) >= 0 ? a.shop : shopOfItem(a.id);
        if (shelfShop) {
          var have = shopHave(s, shelfShop, a.id);
          if (have < qty) {
            fail(have <= 0
              ? item.name + " is sold out at " + shelfShop + " — next one in " +
                Math.max(1, Math.ceil(shopNextMs(s, shelfShop, a.id) / MIN)) + "m."
              : "Only " + have + " " + item.name + " left on the " + shelfShop + " shelf.");
          }
        }
      }
      if (a.source === "abroad") {
        if (!abroad(s)) fail("You are not abroad.");
        var dest = null;
        for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === s.player.travel.dest) dest = DESTS[i];
        if (!dest) fail("Unknown destination.");
        var entry = null;
        for (var j = 0; j < dest.items.length; j++) if (dest.items[j].id === a.id) entry = dest.items[j];
        if (!entry) fail("They do not sell that here.");
        price = Math.max(1, Math.round(entry.price * (itemPrice(s, a.id) / item.price)));
        if ((s.player.travel.bag || []).reduce(function (n, x) { return n + x.qty; }, 0) + qty > TRAVEL_CAP) fail("Your bag only holds " + TRAVEL_CAP + " items.");
      }
      var total = price * qty;
      if (s.player.cash < total) fail("Not enough cash.");
      s.player.cash -= total;
      if (a.source === "abroad") addItem(s.player.travel.bag, a.id, qty);
      else giveItem(s, a.id, qty);
      if (shelfShop) {
        var shelf = shopShelf(s, shelfShop, a.id);
        shelf[a.id] = Math.max(0, shelf[a.id] - qty);
      }
      trade(s, a.id, 1, qty, a.source === "abroad" ? 0.8 : 1);
      logEvent(s, "money", "Bought " + qty + "x " + item.name + " for " + fmt(total) + ".");
      return { item: a.id, qty: qty, cost: total };
    },

    sell: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      if (a.source === "abroad") fail("Sell it when you get home.");
      var qty = Math.max(1, Math.floor(a.qty || 1));
      if (qtyOf(s, a.id) < qty) fail("You do not have that many.");
      var each = sellPrice(s, a.id);
      takeItem(s.player.inventory, a.id, qty);
      trade(s, a.id, -1, qty);
      s.player.cash += each * qty;
      s.player.stats.sold += qty;
      missionAdd(s, "sold", qty);
      logEvent(s, "money", "Sold " + qty + "x " + item.name + " for " + fmt(each * qty) + ".");
      checkLevel(s);
      checkAwards(s);
      return { cash: each * qty };
    },

    useItem: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      if (qtyOf(s, a.id) < 1) fail("You do not have one.");
      var p = s.player;
      if (item.cat === "weapon") { p.equipped.weapon = a.id; return { equipped: a.id }; }
      if (item.cat === "armor") { p.equipped.armor = a.id; return { equipped: a.id }; }
      if (item.cat === "collectible") fail("Collectibles are for selling, not eating.");
      if (!itemUseHasEffect(s, item)) fail("Max cap hit — " + item.name + " would change nothing right now.");

      takeItem(p.inventory, a.id, 1);
      if (item.healPct) {
        p.life = Math.min(maxLife(s), p.life + (maxLife(s) * item.healPct) / 100);
        p.stats.meds += 1;
      }
      if (item.hospReduce && p.hospitalUntil > Date.now()) {
        p.hospitalUntil = Math.max(Date.now(), p.hospitalUntil - item.hospReduce * MIN);
        if (p.hospitalUntil <= Date.now() + 500) { p.hospitalUntil = 0; p.life = Math.max(p.life, maxLife(s) * 0.5); }
      }
      if (item.energy) p.energy = clamp(p.energy + item.energy, 0, 1500);
      if (item.happiness) p.happiness = clamp(p.happiness + item.happiness, 0, happyCeiling(s));
      if (item.nerve) p.nerve = clamp(p.nerve + item.nerve, 0, 100);
      logEvent(s, "good", "Used " + item.name + ".");
      checkLevel(s);
      checkAwards(s);
      return { item: a.id };
    },

    equipItem: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      if (qtyOf(s, a.id) < 1) fail("You do not own that.");
      if (item.cat === "weapon") s.player.equipped.weapon = a.id;
      else if (item.cat === "armor") s.player.equipped.armor = a.id;
      else fail("That cannot be equipped.");
      logEvent(s, "info", "Equipped " + item.name + ".");
      return {};
    },

    listItem: function (s, a) {
      var item = ITEMS[a.id];
      if (!item) fail("Unknown item.");
      var qty = Math.max(1, Math.floor(a.qty || 1));
      var price = Math.max(1, Math.floor(a.price || itemPrice(s, a.id)));
      if (qtyOf(s, a.id) < qty) fail("You do not have that many.");
      if (s.player.equipped.weapon === a.id || s.player.equipped.armor === a.id) fail("Unequip it first.");
      takeItem(s.player.inventory, a.id, qty);
      s.listings.unshift({
        id: uid("l"), itemId: a.id, qty: qty, unitPrice: price,
        sellerName: s.player.name, mine: true, createdAt: Date.now()
      });
      trade(s, a.id, -1, qty, 0.6);
      logEvent(s, "money", "Listed " + qty + "x " + item.name + " at " + fmt(price) + " each.");
      return {};
    },

    cancelListing: function (s, a) {
      var listing = null, idx = -1;
      for (var i = 0; i < s.listings.length; i++) if (s.listings[i].id === a.listingId) { listing = s.listings[i]; idx = i; }
      if (!listing || !listing.mine) fail("That is not your listing.");
      giveItem(s, listing.itemId, listing.qty);
      s.listings.splice(idx, 1);
      trade(s, listing.itemId, 1, listing.qty, 0.4);
      logEvent(s, "info", "Listing cancelled. Items returned to your bag.");
      return {};
    },

    buyListing: function (s, a) {
      var listing = null, idx = -1;
      for (var i = 0; i < s.listings.length; i++) if (s.listings[i].id === a.listingId) { listing = s.listings[i]; idx = i; }
      if (!listing) fail("That listing is gone.");
      if (listing.mine) fail("That is yours.");
      var qty = clamp(Math.floor(a.qty || 1), 1, listing.qty);
      var total = listing.unitPrice * qty;
      if (s.player.cash < total) fail("Not enough cash.");
      if (abroad(s)) fail("Your bag is with you, not your locker.");
      s.player.cash -= total;
      giveItem(s, listing.itemId, qty);
      trade(s, listing.itemId, 1, qty);
      listing.qty -= qty;
      if (listing.qty <= 0) s.listings.splice(idx, 1);
      logEvent(s, "money", "Bought " + qty + "x " + ITEMS[listing.itemId].name + " from " + listing.sellerName + " for " + fmt(total) + ".");
      return { qty: qty, cost: total };
    },

    work: function (s) {
      var b = busy(s);
      if (b) fail(b);
      if (!s.player.job) fail("You do not have a job.");
      if (s.player.jobPoints < 1) fail("No job points left. They come back over time.");
      var def = null;
      for (var i = 0; i < JOBS.length; i++) if (JOBS[i].id === s.player.job.id) def = JOBS[i];
      if (!def) fail("Unknown job.");
      var rank = def.ranks[s.player.job.rank] || def.ranks[0];
      var pay = Math.round(rank.pay * JOB_PAY_SCALE * (1 + bonus(s, "work")));
      s.player.cash += pay;
      s.player.jobPoints -= 1;
      s.player.stats.work += 1;
      missionAdd(s, "work", 1);
      var gain = rank.gain;
      s.player.work.manual += gain.manual * (1 + bonus(s, "work") * 0.5);
      s.player.work.intelligence += gain.intelligence * (1 + bonus(s, "work") * 0.5);
      s.player.work.endurance += gain.endurance * (1 + bonus(s, "work") * 0.5);
      var totalWork = s.player.work.manual + s.player.work.intelligence + s.player.work.endurance;
      var next = def.ranks[s.player.job.rank + 1];
      var promoted = null;
      if (next && totalWork >= next.promote) {
        s.player.job.rank += 1;
        promoted = def.ranks[s.player.job.rank].title;
        logEvent(s, "good", "Promoted to " + promoted + " at " + def.name + ".");
      }
      logEvent(s, "money", "Worked a shift at " + def.name + " for " + fmt(pay) + ".");
      checkLevel(s);
      checkAwards(s);
      return { pay: pay, promoted: promoted };
    },

    takeJob: function (s, a) {
      var def = null;
      for (var i = 0; i < JOBS.length; i++) if (JOBS[i].id === a.id) def = JOBS[i];
      if (!def) fail("Unknown job.");
      if (s.player.level < def.req) fail("You need level " + def.req + ".");
      s.player.job = { id: def.id, rank: 0 };
      s.player.jobPoints = Math.max(s.player.jobPoints, 5);
      logEvent(s, "good", "Hired at " + def.name + " as " + def.ranks[0].title + ".");
      return {};
    },

    quitJob: function (s) {
      s.player.job = null;
      logEvent(s, "info", "You quit your job.");
      return {};
    },

    enroll: function (s, a) {
      var course = null;
      for (var i = 0; i < COURSES.length; i++) if (COURSES[i].id === a.id) course = COURSES[i];
      if (!course) fail("Unknown course.");
      if (s.player.level < course.req) fail("You need level " + course.req + ".");
      if (s.player.courses.indexOf(course.id) !== -1) fail("You already passed that.");
      if (s.player.education) fail("Finish your current course first.");
      var minutes = Math.round(course.minutes * (1 - bonus(s, "edu")));
      s.player.education = { id: course.id, endsAt: Date.now() + minutes * MIN };
      logEvent(s, "info", "Enrolled in " + course.name + " (" + minutes + " minutes).");
      return {};
    },

    // Moving out to the street. The agent does not rent any more, so there is
    // no "move into" anything: you either buy the deed or rent from a player.
    moveIn: function (s, a) {
      var prop = null;
      for (var i = 0; i < PROPERTIES.length; i++) if (PROPERTIES[i].id === a.id) prop = PROPERTIES[i];
      if (!prop) fail("Unknown property.");
      if (prop.id !== "street") {
        fail("The agent does not rent. Buy the deed, or rent from another player.");
      }
      s.player.property = "street";
      s.player.ownedProperty = null;
      s.player.homeDeed = null;
      s.player.rentedDeed = null;
      s.player.rentAcc = 0;
      logEvent(s, "info", "You moved out. Back on the street.");
      return {};
    },

    // The estate agent's price is fixed forever; the resale market is what moves.
    buyProperty: function (s, a) {
      var prop = null;
      for (var i = 0; i < PROPERTIES.length; i++) if (PROPERTIES[i].id === a.id) prop = PROPERTIES[i];
      if (!prop || prop.buy <= 0) fail("That is not for sale.");
      if (s.player.cash < prop.buy) fail("Not enough cash.");
      s.player.cash -= prop.buy;
      var deed = addDeed(s, prop.id, prop.buy);
      s.player.property = prop.id;
      s.player.ownedProperty = prop.id;
      s.player.homeDeed = deed.id;
      s.player.rentedDeed = null;
      s.player.rentAcc = 0;
      tradeProperty(s, prop.id, 1, 1);
      logEvent(s, "good", "You bought " + prop.name + " for " + fmt(prop.buy) + ". The agent's price never moves — what you can resell it for does.");
      addNews(s, "Deed changes hands", "Property records show " + s.player.name + " now owns " + prop.name + ". Neighbours are already complaining.");
      checkAwards(s);
      return { deedId: deed.id };
    },

    moveIntoDeed: function (s, a) {
      var deed = deedById(s, a.deedId);
      if (!deed) fail("You do not own that property.");
      if (deed.tenant) fail("A tenant is living there.");
      if (deed.listed) fail("Take it off the market first.");
      var def = propDef(deed.propId);
      if (!def) fail("Unknown property.");
      s.player.property = def.id;
      s.player.ownedProperty = def.id;
      s.player.homeDeed = deed.id;
      s.player.rentedDeed = null;
      s.player.rentAcc = 0;
      logEvent(s, "good", "Moved into your " + def.name + ".");
      return {};
    },

    // The late-game sink, bought through the Fit out tab of the deed market.
    // Repeatable, exponentially dearer and tied to a home you own.
    buyUpgrade: function (s, a) {
      var def = UPGRADES[a.id || "suite"];
      if (!def) fail("Unknown upgrade.");
      if (!s.player.homeDeed && !s.player.ownedProperty) fail("You need a home of your own before you can fit it out.");
      if (upgradeMaxed(s, def.id)) fail("Your " + def.name.toLowerCase() + " is already fully fitted (level " + def.max + ").");
      var cost = upgradeCost(s, def.id);
      if (s.player.cash < cost) fail("That costs " + fmt(cost) + ". You are carrying " + fmt(s.player.cash) + " in cash.");
      var was = happyCeiling(s), wasLevel = upgradeLevel(s, def.id);
      s.player.cash -= cost;
      if (!s.player.upgrades) s.player.upgrades = {};
      s.player.upgrades[def.id] = wasLevel + 1;
      logEvent(s, "money", "Fitted a " + def.name.toLowerCase() + ": happiness ceiling now " +
        Math.round(happyCeiling(s)).toLocaleString("en-US") + ". You paid " + fmt(cost) + ".");
      checkAwards(s);
      return { id: def.id, level: wasLevel + 1, cost: cost, ceiling: happyCeiling(s), wasCeiling: was };
    },

    listDeed: function (s, a) {
      var deed = deedById(s, a.deedId);
      if (!deed) fail("You do not own that property.");
      if (deed.listed) fail("That property is already on the market.");
      if (deed.tenant) fail("A tenant lives there. End the tenancy first.");
      if (s.player.homeDeed === deed.id) fail("You live here. Move somewhere else first.");
      var def = propDef(deed.propId);
      if (!def) fail("Unknown property.");
      var price = Math.max(1, Math.floor(a.price || propResalePrice(s, deed.propId)));
      var listing = {
        id: uid("ds"), propId: deed.propId, price: price, sellerName: s.player.name,
        mine: true, deedId: deed.id, createdAt: Date.now(),
        sellsAt: Date.now() + saleDelay(s, deed.propId, price)
      };
      s.deedSales.unshift(listing);
      deed.listed = { kind: "sale", listingId: listing.id, price: price };
      tradeProperty(s, deed.propId, -1, 1);
      logEvent(s, "money", "Listed " + def.name + " for " + fmt(price) + ". Resale prices move with supply and demand.");
      return { listingId: listing.id, sellsAt: listing.sellsAt };
    },

    cancelDeedSale: function (s, a) {
      var listing = findBy(s.deedSales, a.listingId);
      if (!listing || !listing.mine) fail("That is not your listing.");
      var deed = deedById(s, listing.deedId);
      if (deed) deed.listed = null;
      s.deedSales.splice(s.deedSales.indexOf(listing), 1);
      tradeProperty(s, listing.propId, 0, 1);
      logEvent(s, "info", "Took " + propDef(listing.propId).name + " off the market.");
      return {};
    },

    // Instant exit, no waiting for a buyer: the agent takes the deed today for
    // 80% of the resale market. Patient sellers list on the player market and
    // keep the full price (less the 4% fee).
    sellDeedToAgent: function (s, a) {
      var deed = deedById(s, a.deedId);
      if (!deed) fail("You do not own that property.");
      if (deed.listed) fail("Take it off the market first.");
      if (deed.tenant) fail("A tenant lives there. End the tenancy first.");
      if (s.player.homeDeed === deed.id) fail("You live here. Move out first.");
      var def = propDef(deed.propId);
      if (!def) fail("Unknown property.");
      var price = agentBuybackPrice(s, deed.propId);
      s.deeds.splice(s.deeds.indexOf(deed), 1);
      s.player.cash += price;
      tradeProperty(s, deed.propId, -2, 1);
      logEvent(s, "money", "Sold " + def.name + " back to the agent for " + fmt(price) + " (80% of the resale market).");
      checkAwards(s);
      return { price: price };
    },

    buyDeed: function (s, a) {
      var listing = findBy(s.deedSales, a.listingId);
      if (!listing) fail("That listing is gone.");
      if (listing.mine) fail("That one is already yours.");
      if (s.player.cash < listing.price) fail("Not enough cash.");
      var def = propDef(listing.propId);
      if (!def) fail("Unknown property.");
      s.player.cash -= listing.price;
      var deed = addDeed(s, listing.propId, listing.price);
      s.deedSales.splice(s.deedSales.indexOf(listing), 1);
      tradeProperty(s, listing.propId, 1, 1);
      logEvent(s, "good", "Bought " + def.name + " from " + listing.sellerName + " for " + fmt(listing.price) + ".");
      checkAwards(s);
      return { deedId: deed.id };
    },

    rentOutDeed: function (s, a) {
      var deed = deedById(s, a.deedId);
      if (!deed) fail("You do not own that property.");
      if (deed.listed) fail("That property is already on the market.");
      if (deed.tenant) fail("Somebody already rents it.");
      if (s.player.homeDeed === deed.id) fail("You live here. Move somewhere else first.");
      var def = propDef(deed.propId);
      if (!def) fail("Unknown property.");
      var weekly = Math.max(1, Math.floor(a.weekly || propFairWeekly(s, deed.propId)));
      var listing = {
        id: uid("dr"), propId: deed.propId, weekly: weekly, landlord: s.player.name,
        mine: true, deedId: deed.id, createdAt: Date.now(),
        rentsAt: Date.now() + tenancyDelay(s, deed.propId, weekly)
      };
      s.deedRents.unshift(listing);
      deed.listed = { kind: "rent", listingId: listing.id, weekly: weekly };
      logEvent(s, "info", "Offered " + def.name + " at " + fmt(weekly) + " a week. Rent is due weekly.");
      return { listingId: listing.id, rentsAt: listing.rentsAt };
    },

    cancelDeedRent: function (s, a) {
      var listing = findBy(s.deedRents, a.listingId);
      if (!listing || !listing.mine) fail("That is not your listing.");
      var deed = deedById(s, listing.deedId);
      if (deed) deed.listed = null;
      s.deedRents.splice(s.deedRents.indexOf(listing), 1);
      logEvent(s, "info", "Withdrew the rental on " + propDef(listing.propId).name + ".");
      return {};
    },

    endTenancy: function (s, a) {
      var deed = deedById(s, a.deedId);
      if (!deed) fail("You do not own that property.");
      if (!deed.tenant) fail("Nobody is renting it.");
      logEvent(s, "info", deed.tenant.name + " was given notice and moved out of " + propDef(deed.propId).name + ".");
      deed.tenant = null;
      return {};
    },

    rentDeed: function (s, a) {
      var listing = findBy(s.deedRents, a.listingId);
      if (!listing) fail("That rental is gone.");
      if (listing.mine) fail("That one is yours.");
      var def = propDef(listing.propId);
      if (!def) fail("Unknown property.");
      if (s.player.cash < listing.weekly) fail("You need the first week up front: " + fmt(listing.weekly) + ".");
      var now = Date.now();
      s.player.cash -= listing.weekly;
      s.player.property = def.id;
      s.player.ownedProperty = null;
      s.player.homeDeed = null;
      s.player.rentAcc = 0;
      s.player.rentedDeed = {
        deedId: listing.deedId, propId: def.id, weekly: listing.weekly,
        dueAt: now + WEEK, landlord: listing.landlord
      };
      var deed = deedById(s, listing.deedId);
      if (deed) {
        deed.tenant = { name: s.player.name, weekly: listing.weekly, dueAt: now + WEEK };
        deed.listed = null;
      }
      s.deedRents.splice(s.deedRents.indexOf(listing), 1);
      logEvent(s, "good", "Renting " + def.name + " from " + listing.landlord + " for " + fmt(listing.weekly) + " a week, first week paid.");
      return {};
    },

    payRent: function (s) {
      var r = s.player.rentedDeed;
      if (!r) fail("You are not renting from anyone.");
      if (s.player.cash < r.weekly) fail("Not enough cash for the next week.");
      s.player.cash -= r.weekly;
      r.dueAt = Math.max(Date.now(), r.dueAt) + WEEK;
      logEvent(s, "money", "Paid a week ahead: " + fmt(r.weekly) + " to " + r.landlord + ".");
      return {};
    },

    startTravel: function (s, a) {
      var b = busy(s);
      if (b) fail(b);
      if (inJail(s) || inHospital(s)) fail("You cannot fly right now.");
      if (s.player.level < TRAVEL_LEVEL) fail("Passport control says level " + TRAVEL_LEVEL + ".");
      if (s.player.travel) fail("You already have a flight booked.");
      var dest = null;
      for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === a.id) dest = DESTS[i];
      if (!dest) fail("Unknown destination.");
      if (s.player.cash < TRAVEL_COST) fail("Tickets cost " + fmt(TRAVEL_COST) + ".");
      s.player.cash -= TRAVEL_COST;
      var mins = dest.minutes * (1 - (property(s).travel || 0));
      s.player.travel = { dest: dest.id, phase: "outbound", endsAt: Date.now() + mins * MIN, bag: [] };
      logEvent(s, "info", "Booked a flight to " + dest.name + ".");
      return {};
    },

    returnHome: function (s) {
      if (!s.player.travel || s.player.travel.phase !== "abroad") fail("You are not abroad.");
      var dest = null;
      for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === s.player.travel.dest) dest = DESTS[i];
      var mins = (dest ? dest.minutes : 10) * (1 - (property(s).travel || 0));
      s.player.travel.phase = "inbound";
      s.player.travel.endsAt = Date.now() + mins * MIN;
      logEvent(s, "info", "Flying home. Wheels up.");
      return {};
    },

    rehab: function (s) {
      if (!abroad(s) || s.player.travel.dest !== "switzerland") fail("The clinic is in Switzerland.");
      if (s.player.cash < REHAB_COST) fail("The clinic wants " + fmt(REHAB_COST) + " up front.");
      s.player.cash -= REHAB_COST;
      s.player.happiness = maxHappy(s);
      logEvent(s, "good", "The clinic restored your happiness to " + Math.round(maxHappy(s)) + ".");
      return {};
    },

    joinFaction: function (s, a) {
      var f = null;
      for (var i = 0; i < FACTIONS.length; i++) if (FACTIONS[i].id === a.id) f = FACTIONS[i];
      if (!f) fail("Unknown faction.");
      if (s.player.level < f.req) fail("They want level " + f.req + ".");
      if (s.player.faction === f.id) fail("You are already a member.");
      s.player.faction = f.id;
      missionAdd(s, "faction", 1);
      logEvent(s, "good", "You joined " + f.name + ".");
      addNews(s, "New blood on the docks", f.name + " recruited a new face today. Nobody would say whose.");
      return {};
    },

    leaveFaction: function (s) {
      s.player.faction = null;
      s.player.chain = 0;
      logEvent(s, "info", "You left your faction. You are running alone.");
      return {};
    },

    bail: function (s) {
      if (!inJail(s)) fail("You are not in jail.");
      var cost = bailCost(s);
      if (s.player.cash < cost) fail("Bail is " + fmt(cost) + ".");
      s.player.cash -= cost;
      s.player.jailUntil = 0;
      logEvent(s, "money", "Paid " + fmt(cost) + " bail and walked out the front door.");
      return {};
    },

    bust: function (s, a) {
      if (inJail(s)) fail("You cannot bust anyone from inside.");
      if (s.player.hospitalUntil > Date.now()) fail("You are in hospital.");
      if (abroad(s)) fail("You are out of the country.");
      if (s.player.bustUntil > Date.now()) fail("Lay low for a bit longer.");
      var prisoner = null, idx = -1;
      for (var i = 0; i < s.prisoners.length; i++) if (s.prisoners[i].id === a.prisonerId) { prisoner = s.prisoners[i]; idx = i; }
      if (!prisoner) fail("They have already been released.");
      var chance = attackChance(s, prisoner);
      var success = Math.random() * 100 < chance;
      if (success) {
        var reward = prisoner.reward;
        s.player.cash += reward;
        s.player.xp += Math.round(25 + prisoner.level * 6);
        s.player.stats.busts += 1;
        s.prisoners.splice(idx, 1);
        missionAdd(s, "busts", 1);
        logEvent(s, "money", "Busted " + prisoner.name + " out for " + fmt(reward) + ".");
        checkLevel(s);
        checkAwards(s);
        return { success: true, cash: reward };
      }
      s.player.bustUntil = Date.now() + MIN;
      logEvent(s, "bad", "Failed to bust " + prisoner.name + " out. Lay low for a minute.");
      return { success: false, cash: 0 };
    },

    claimMission: function (s) {
      var m = MISSIONS[s.mission.idx];
      if (!m) fail("Nothing left on the list.");
      if (s.mission.progress < m.target) fail("That mission is not finished.");
      s.player.cash += m.cash;
      s.player.xp += m.xp;
      if (m.item) giveItem(s, m.item, 1);
      s.mission.idx += 1;
      s.mission.progress = 0;
      logEvent(s, "money", "Mission complete: " + m.name + " (+" + fmt(m.cash) + ", +" + m.xp + " XP).");
      if (s.mission.idx === MISSIONS.length) {
        addNews(s, "The agents have nothing left to ask", "Every favour on the books is settled. What happens next is entirely " + s.player.name + "'s idea.");
      }
      checkLevel(s);
      checkAwards(s);
      return {};
    },

    spendMerit: function (s, a) {
      var merit = null;
      for (var i = 0; i < MERITS.length; i++) if (MERITS[i].id === a.id) merit = MERITS[i];
      if (!merit) fail("Unknown merit.");
      if (s.player.merits < 1) fail("You have no merits to spend.");
      var spent = meritSpent(s, merit.id);
      if (spent >= merit.max) fail("That merit is maxed.");
      s.player.merits -= 1;
      s.player.meritSpent[merit.id] = spent + 1;
      logEvent(s, "good", "Merit spent: " + merit.name + " " + (spent + 1) + "/" + merit.max + ".");
      checkAwards(s);
      return {};
    }
    ,
    bankDeposit: function (s, a) {
      var b = bankOf(s);
      var amount = a.all ? Math.floor(s.player.cash) : Math.floor(a.amount || 0);
      if (!(amount > 0)) fail(a.all ? "You have no cash on you." : "Enter an amount to deposit.");
      if (s.player.cash < amount) fail("You only have " + fmt(s.player.cash) + " on you.");
      s.player.cash -= amount;
      b.balance = Math.round((b.balance + amount) * 100) / 100;
      bankTx(s, "in", a.all ? "Deposit all" : "Cash deposit", amount);
      logEvent(s, "money", "Deposited " + fmt(amount) + " at Rift City Mutual.");
      return { balance: b.balance };
    },

    bankWithdraw: function (s, a) {
      var b = bankOf(s);
      var amount = a.all ? Math.floor(b.balance) : Math.floor(a.amount || 0);
      if (!(amount > 0)) fail(a.all ? "There is nothing in the account to take out." : "Enter an amount to withdraw.");
      if (b.balance < amount) fail("Your current account holds " + fmt(b.balance) + ".");
      b.balance = Math.round((b.balance - amount) * 100) / 100;
      s.player.cash += amount;
      bankTx(s, "out", a.all ? "Withdraw all" : "Cash withdrawal", -amount);
      logEvent(s, "money", "Withdrew " + fmt(amount) + " from Rift City Mutual.");
      return { cash: s.player.cash };
    },

    bankTransfer: function (s, a) {
      var b = bankOf(s);
      var amount = Math.floor(a.amount || 0);
      if (!(amount > 0)) fail("Enter an amount to send.");
      if (String(a.to || "").trim().toLowerCase() === String(s.player.name).trim().toLowerCase()) {
        fail("You cannot send money to yourself.");
      }
      var to = bankRecipient(s, a.to);
      if (!to) fail("No Rift City Mutual customer answers to that name.");
      var fee = Math.max(BANK_TRANSFER_MIN, Math.round(amount * BANK_TRANSFER_FEE));
      var total = amount + fee;
      if (b.balance < total) fail("You need " + fmt(total) + " in the bank: " + fmt(amount) + " plus the " + fmt(fee) + " fee.");
      b.balance = Math.round((b.balance - total) * 100) / 100;
      bankTx(s, "out", "Transfer to " + to + " (fee " + fmt(fee) + ")", -total);
      b.contacts = [to].concat(b.contacts.filter(function (n) { return n !== to; })).slice(0, 5);
      logEvent(s, "money", "Sent " + fmt(amount) + " to " + to + " for a " + fmt(fee) + " fee.");
      if (Math.random() < 0.35) {
        logEvent(s, "info", to + " sends their regards. Money like that buys a lot of silence.");
      }
      return { amount: amount, fee: fee, to: to };
    },

    bankTakeLoan: function (s, a) {
      var b = bankOf(s);
      var amount = Math.floor(a.amount || 0);
      var weeks = Number(a.weeks || 0);
      if (BANK_LOAN_TERMS.indexOf(weeks) === -1) fail("Choose a term of 4, 12 or 26 weeks.");
      if (amount < BANK_MIN_LOAN) fail("The smallest loan the bank writes is " + fmt(BANK_MIN_LOAN) + ".");
      if (bankArrears(s)) fail("You have missed payments. Clear the arrears before borrowing again.");
      if (b.loans.length >= 3) fail("Three open loans is as far as the bank will go.");
      var limit = bankCreditLimit(s);
      if (amount > limit) fail("Your credit limit is " + fmt(limit) + ".");
      var rate = bankWeekRate(s);
      var loan = {
        id: uid("ln"), principal: amount, balance: amount, rate: rate, weeks: weeks,
        payment: bankPayment(amount, rate, weeks), takenAt: Date.now(),
        nextDue: Date.now() + WEEK, missed: 0, defaulted: false
      };
      b.loans.push(loan);
      b.balance = Math.round((b.balance + amount) * 100) / 100;
      b.score = Math.max(BANK_SCORE_MIN, b.score - 5);
      bankTx(s, "loan", "Loan " + loan.id + " drawn", amount);
      logEvent(s, "money", "Borrowed " + fmt(amount) + " over " + weeks + " weeks at " + fmt(loan.payment) + " a week.");
      return { loanId: loan.id, payment: loan.payment, rate: rate };
    },

    bankRepayLoan: function (s, a) {
      var b = bankOf(s), loan = null;
      for (var i = 0; i < b.loans.length; i++) if (b.loans[i].id === a.loanId) loan = b.loans[i];
      if (!loan) fail("That loan is already settled.");
      var amount = a.amount ? Math.floor(a.amount) : Math.round(loan.balance);
      if (!(amount > 0)) fail("Enter an amount to repay.");
      var pay = Math.min(amount, Math.round(loan.balance));
      var fromBank = Math.min(b.balance, pay);
      if (fromBank + s.player.cash < pay) fail("You need " + fmt(pay) + " to make that payment.");
      b.balance = Math.round((b.balance - fromBank) * 100) / 100;
      s.player.cash -= pay - fromBank;
      loan.balance = Math.max(0, loan.balance - pay);
      bankTx(s, "loan", "Repayment on " + loan.id, -pay);
      if (loan.balance <= 0) {
        b.loans = b.loans.filter(function (l) { return l.id !== loan.id; });
        b.score = Math.min(BANK_SCORE_MAX, b.score + 10);
        logEvent(s, "good", "Loan " + loan.id + " cleared. Credit score " + b.score + ".");
      } else {
        loan.missed = 0;
        loan.defaulted = false;
        b.score = Math.min(BANK_SCORE_MAX, b.score + 1);
        logEvent(s, "money", "Paid " + fmt(pay) + " off loan " + loan.id + ". " + fmt(loan.balance) + " to go.");
      }
      return { paid: pay, balance: Math.round(loan.balance), owed: bankOwed(s), score: b.score };
    },

    bankInvest: function (s, a) {
      var b = bankOf(s);
      var plan = bankPlan(a.plan);
      if (!plan) fail("Unknown plan.");
      var amount = Math.floor(a.amount || 0);
      if (!(amount > 0)) fail("Enter an amount to invest.");
      if (amount < BANK_MIN_INVEST) fail("The minimum is " + fmt(BANK_MIN_INVEST) + ".");
      if (b.balance < amount) fail("Your current account holds " + fmt(b.balance) + ".");
      if (bankArrears(s)) fail("You are in arrears. The bank will not take new money from you until that is cleared.");
      b.balance = Math.round((b.balance - amount) * 100) / 100;
      var now = Date.now();
      var pos = { id: uid("pos"), plan: plan.id, principal: amount, weeks: plan.lock, openedAt: now, maturesAt: now + plan.lock * WEEK };
      b.positions.push(pos);
      bankTx(s, "in", plan.name + " (" + plan.lock + " weeks)", amount);
      logEvent(s, "money", "Locked " + fmt(amount) + " in a " + plan.name + " for " + plan.lock +
        " weeks. It pays " + fmt(bankPayout(pos)) + " when it matures.");
      return { positionId: pos.id, maturesAt: pos.maturesAt, payout: bankPayout(pos) };
    },

    bankDivest: function (s, a) {
      var b = bankOf(s), pos = null;
      for (var i = 0; i < b.positions.length; i++) if (b.positions[i].id === a.positionId) pos = b.positions[i];
      if (!pos) fail("That holding is gone.");
      var plan = bankPlan(pos.plan);
      var now = Date.now(), payout, note;
      if (pos.maturesAt && now < pos.maturesAt) {
        payout = Math.round(pos.principal * (1 - BANK_TERM_PENALTY));
        note = "Broke the " + plan.name + " early: the profit is forfeited and 2% of the principal is charged.";
      } else {
        payout = bankPayout(pos);
        note = plan.name + " closed at maturity for " + fmt(payout) + ".";
      }
      b.positions = b.positions.filter(function (p) { return p.id !== pos.id; });
      b.balance = Math.round((b.balance + payout) * 100) / 100;
      bankTx(s, "out", plan.name + " closed", payout);
      logEvent(s, "money", note);
      return { payout: payout };
    },
  };

  /* ------------------------------------------------------------------- router */
  function respond(status, body) {
    return new Response(JSON.stringify(body), {
      status: status,
      headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  }

  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input && input.url ? input.url : "";
    if (url.indexOf("/api/me") === -1 && url.indexOf("/api/action") === -1) {
      return nativeFetch ? nativeFetch(input, init) : Promise.reject(new Error("no fetch"));
    }

    var s = getState();

    if (url.indexOf("/api/me") !== -1) {
      // Shelves refill while the page is open and watching them. Prices do
      // not: they only move on a tick, so a countdown can tick down on the
      // shop screen without the market drifting just because you looked.
      restockShops(s);
      save(s);
      syncPrices(s);
      syncShops(s);
      return Promise.resolve(respond(200, { state: s, user: { name: s.player.name || "Player", id: "local" } }));
    }

    var action = null;
    try {
      var raw = init && init.body;
      action = typeof raw === "string" ? JSON.parse(raw) : raw;
    } catch (e) {
      action = null;
    }
    if (!action || !action.action) return Promise.resolve(respond(400, { error: "Bad request." }));

    var fn = ACTIONS[action.action];
    if (!fn) return Promise.resolve(respond(400, { error: "Unknown action." }));

    try {
      var result = fn(s, action) || {};
      tick(s);
      save(s);
      syncPrices(s);
      syncShops(s);
      return Promise.resolve(respond(200, { state: s, result: result }));
    } catch (err) {
      save(s);
      if (err instanceof Fail) return Promise.resolve(respond(400, { error: err.message }));
      if (window.console) console.error("[shim] action failed", action.action, err);
      return Promise.resolve(respond(400, { error: "That did not work." }));
    }
  };

  // There is no account to sign out of locally; keep the form from navigating
  // into a 404 on a static host.
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (form && form.getAttribute && /\/auth\/freebuff\/signout/.test(form.getAttribute("action") || "")) {
      e.preventDefault();
    }
  }, true);

  // A fresh start is useful when a save gets into a bad state.
  try {
    if (/[?&]reset=1/.test(location.search)) localStorage.removeItem(SAVE_KEY);
  } catch (e) {}

  getState();
  save(state);

  // Small hook used by the test harness; the UI never reads it.
  window.__rift = {
    get state() { return state; },
    upgrades: {
      list: UPGRADES,
      level: function (id) { return upgradeLevel(state, id); },
      cost: function (id) { return upgradeCost(state, id); },
      max: function (id) { return upgradeMax(state, id); },
      maxed: function (id) { return upgradeMaxed(state, id); },
      ceiling: function () { return happyCeiling(state); },
      base: 50000
    },
    bank: {
      plans: BANK_PLANS,
      plan: function (id) { return bankPlan(id); },
      limit: function () { return bankCreditLimit(state); },
      rate: function () { return bankWeekRate(state); },
      payment: function (amount, weeks) { return bankPayment(amount, bankWeekRate(state), weeks); },
      owed: function () { return bankOwed(state); },
      arrears: function () { return bankArrears(state); },
      invested: function () { return bankInvested(state); },
      value: function (pos) { return bankPositionValue(state, pos); },
      payout: function (pos) { return bankPayout(pos); },
      people: function () { return bankPeople(state); },
      accountDaily: BANK_ACCOUNT_DAILY,
      fightMug: FIGHT_MUG_PCT
    },
    reload: function () { state = null; return getState(); },
    reset: function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} state = null; return getState(); }
  };
})();
/* === Themed box titles ===
   Every titled box in the build is a .panel with a <header class="panel-head">
   holding an .panel-title (shops, tables, mission/faction/education panels);
   the gym uses .train-card > .train-head instead. Both get the game's own
   accent band (--accent #ff6b2c, --accent-2 #ffb347) so a title is obvious
   at a glance on a phone. */
(function () {
  function inject() {
    if (document.getElementById("rift-panel-theme")) return;
    var css = document.createElement("style");
    css.id = "rift-panel-theme";
    css.textContent = [
      ".panel-head{",
      "  background:linear-gradient(100deg,rgba(255,107,44,.42) 0%,rgba(255,95,95,.20) 46%,rgba(23,26,33,0) 88%) !important;",
      "  box-shadow:inset 3px 0 0 var(--accent,#ff6b2c),inset 0 -1px 0 rgba(255,107,44,.45) !important;",
      "  border-bottom-color:rgba(255,107,44,.45) !important;",
      "}",
      ".panel-head .panel-title,.panel-head h2,.panel-head h3,.panel-head .panel-right{",
      "  color:var(--accent-2,#ffb347) !important;",
      "  text-shadow:0 1px 3px rgba(0,0,0,.75) !important;",
      "}",
      ".panel-head .panel-sub{color:#cfc4b8 !important;}",
      ".modal-head{",
      "  background:linear-gradient(100deg,rgba(255,107,44,.38) 0%,#14171d 78%) !important;",
      "  box-shadow:inset 3px 0 0 var(--accent,#ff6b2c),inset 0 -1px 0 rgba(255,107,44,.42) !important;",
      "}",
      ".modal-head h3{color:var(--accent-2,#ffb347) !important;text-shadow:0 1px 3px rgba(0,0,0,.7) !important;}",
      ".train-card{",
      "  background:linear-gradient(180deg,rgba(255,107,44,.15),rgba(255,107,44,.02)) !important;",
      "  border-color:rgba(255,107,44,.34) !important;",
      "  box-shadow:inset 3px 0 0 rgba(255,107,44,.7) !important;",
      "}",
      ".train-head{color:var(--accent-2,#ffb347) !important;}",
      ".train-grid{display:flex !important;flex-direction:column !important;grid-template-columns:1fr !important;gap:8px !important;}",
      ".train-card{width:100%;min-width:0;}",
      ".train-head{flex-direction:row !important;align-items:center !important;justify-content:space-between !important;gap:10px !important;min-width:0 !important;width:100%;}",
      ".train-head .stat-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".train-head .train-value{flex:0 0 auto;max-width:60%;white-space:nowrap;font-size:clamp(14px,4.4vw,22px) !important;line-height:1.05;letter-spacing:-.01em;}",
      ".stat-note{margin:0;font-size:12px;line-height:1.35;}",
      ".train-actions{display:flex;gap:6px;flex-wrap:nowrap !important;}",
      ".train-actions .btn{flex:1 1 0 !important;min-width:0;}",
      "@media(min-width:781px){",
      "  .train-card{display:grid !important;grid-template-columns:1fr auto !important;grid-template-areas:\"head acts\" \"note acts\" !important;align-items:center !important;column-gap:18px !important;}",
      "  .train-card .train-head{grid-area:head;}",
      "  .train-card .stat-note{grid-area:note;}",
      "  .train-head{justify-content:flex-start !important;gap:14px !important;}",
      "  .train-head .stat-name{flex:0 0 auto;}",
      "  .train-head .train-value{max-width:none;}",
      "  .train-card .train-actions{grid-area:acts;min-width:300px;}",
      "}",
      "@media(max-width:780px){",
      "  .panel-head{padding-left:14px !important;}",
      "  .panel-head .panel-sub{color:#d3cabf !important;}",
      "}"
    ].join("\n");
    document.head.appendChild(css);
  }
  inject();
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(inject).observe(document.documentElement, { childList: true, subtree: true });
  } else {
    setInterval(inject, 800);
  }
})();

/* === Deed market ===
   The estate agent page sells you one home at a fixed price; a Deed market panel
   there opens this page, which adds the rest of the property game: every deed
   you own, a resale market driven by supply and demand, and weekly rentals
   between players. It is plain DOM mounted into the page slot the app renders
   for the deedmarket route, so it survives every React re-render; actions go
   through the same /api/action pipeline as everything else. */
(function () {
  var tab = "mine";
  var mounted = false;
  var panel = null;

  function st() { return window.__rift && window.__rift.state; }

  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function short(n) {
    var a = Math.abs(n || 0);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "b";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(2) + "m";
    if (a >= 10000) return "$" + Math.round(n / 1000) + "k";
    return money(n);
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function def(id) {
    var s = st();
    if (!s) return null;
    var list = s.propertyCatalog || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function market(id) { var s = st(); return s && s.propertyMarket ? s.propertyMarket[id] : null; }
  function resale(id) {
    var m = market(id);
    if (!m) { var d = def(id); return d ? d.buy : 0; }
    return Math.max(1, Math.round(m.p));
  }
  function fairWeekly(id) { return Math.max(50, Math.round(resale(id) * 0.06)); }
  // Mirrors agentBuybackPrice() on the server: 80% of market, capped at 80% of
  // the agent's fixed price.
  function agentBuyback(id) {
    var d = def(id);
    if (!d || !d.buy) return 0;
    return Math.max(1, Math.round(Math.min(resale(id), d.buy) * 0.8));
  }
  function when(ts) {
    var ms = ts - Date.now();
    if (ms <= 0) return "due now";
    var d = Math.floor(ms / 86400000);
    var h = Math.floor((ms % 86400000) / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    return "in " + (d > 0 ? d + "d " : "") + (h > 0 ? h + "h" : m + "m");
  }
  function signed(n) { return (n >= 0 ? "+" : "\u2212") + short(Math.abs(n)); }

  function deedRow(s, d) {
    var info = def(d.propId) || { name: d.propId, buy: 0, happy: 0 };
    var home = s.player.homeDeed === d.id;
    var tags = "";
    if (home) tags += '<span class="tag">You live here</span>';
    if (d.listed) tags += '<span class="tag">' + (d.listed.kind === "sale" ? "For sale" : "For rent") + "</span>";
    if (d.tenant) tags += '<span class="tag">Tenant</span>';

    var val = resale(d.propId);
    var diff = val - (d.paid || 0);
    var buyback = agentBuyback(d.propId);
    var meta = [
      "Agent sells " + short(info.buy),
      "agent buys back " + money(buyback) + " today",
      "resale now " + short(val) + " (" + signed(diff) + " vs what you paid)",
      d.tenant
        ? "Rented to " + esc(d.tenant.name) + " · " + money(d.tenant.weekly) + "/wk · next payment " + when(d.tenant.dueAt)
        : d.listed && d.listed.kind === "rent"
          ? "Offered at " + money(d.listed.weekly) + "/wk"
          : d.listed
            ? "On the market at " + money(d.listed.price)
            : "Empty · fair rent " + money(fairWeekly(d.propId)) + "/wk"
    ].join(" · ");

    var side = "";
    if (d.listed) {
      side += '<button class="btn btn-sm btn-ghost" data-act="' +
        (d.listed.kind === "sale" ? "cancelDeedSale" : "cancelDeedRent") +
        '" data-listing="' + d.listed.listingId + '">Cancel listing</button>';
    } else if (d.tenant) {
      side += '<button class="btn btn-sm btn-ghost" data-act="endTenancy" data-deed="' + d.id + '">End tenancy</button>';
    } else if (home) {
      side += '<button class="btn btn-sm btn-ghost" data-act="moveOut">Move out</button>';
    } else {
      side += '<button class="btn btn-sm btn-dark" data-act="moveIntoDeed" data-deed="' + d.id + '">Live here</button>';
      side += '<input class="input rift-num" type="number" min="1" data-field="sale" value="' + val + '" aria-label="Asking price">';
      side += '<button class="btn btn-sm btn-ghost" data-act="listDeed" data-deed="' + d.id + '">List for sale</button>';
      side += '<input class="input rift-num" type="number" min="1" data-field="weekly" value="' + fairWeekly(d.propId) + '" aria-label="Weekly rent">';
      side += '<button class="btn btn-sm btn-ghost" data-act="rentOutDeed" data-deed="' + d.id + '">Offer for rent</button>';
      side += '<button class="btn btn-sm btn-gold" data-act="sellDeedToAgent" data-deed="' + d.id + '" title="Sell today for 80% of the resale market">Sell now · ' + short(buyback) + "</button>";
    }

    return '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">' + esc(info.name) + " " + tags + "</div>" +
        '<div class="row-meta">' + meta + "</div>" +
      "</div>" +
      '<div class="row-side">' + side + "</div>" +
    "</div>";
  }

  // The deed you own for this property type, if it is free to move into.
  function freeDeedFor(s, propId) {
    var deeds = s.deeds || [];
    for (var i = 0; i < deeds.length; i++) {
      var d = deeds[i];
      if (d.propId === propId && !d.tenant && !d.listed) return d;
    }
    return null;
  }

  function myTenancyRow(s) {
    var r = s.player.rentedDeed;
    if (!r) return "";
    var info = def(r.propId) || { name: r.propId };
    return '<div class="row row-active">' +
      '<div class="row-main">' +
        '<div class="row-title">' + esc(info.name) + ' <span class="tag">You rent this</span></div>' +
        '<div class="row-meta">Landlord ' + esc(r.landlord) + " · " + money(r.weekly) +
          "/wk · next payment " + when(r.dueAt) + " · no agent rent while you live here</div>" +
      "</div>" +
      '<div class="row-side">' +
        '<button class="btn btn-sm btn-ghost" data-act="payRent">Pay a week</button>' +
        '<button class="btn btn-sm btn-ghost" data-act="moveOut">Move out</button>' +
      "</div>" +
    "</div>";
  }

  function mineTab(s) {
    var deeds = s.deeds || [];
    var rows = myTenancyRow(s);
    for (var i = 0; i < deeds.length; i++) rows += deedRow(s, deeds[i]);
    if (!deeds.length) {
      rows += '<div class="row"><div class="row-main">' +
        '<div class="row-title">No deeds yet</div>' +
        '<div class="row-meta">Buy from the estate agents page. The agent price never moves — you can own as many as you like and resell them.</div>' +
        "</div></div>";
    }
    return rows;
  }

  function saleTab(s) {
    var list = s.deedSales || [], rows = "";
    for (var i = 0; i < list.length; i++) {
      var l = list[i], info = def(l.propId) || { name: l.propId, buy: 0 };
      var owned = freeDeedFor(s, l.propId);
      var living = owned && s.player.homeDeed === owned.id;
      var moveBtn = living
        ? '<button class="btn btn-sm btn-ghost" disabled title="You already live here">Move in</button>'
        : owned
          ? '<button class="btn btn-sm btn-dark" data-act="moveIntoDeed" data-deed="' + owned.id + '">Move in</button>'
          : '<button class="btn btn-sm btn-ghost" disabled title="' + (l.mine
            ? "Take it off the market first"
            : "You need to own a deed for this property to move in") + '">Move in</button>';
      var side = (l.mine
        ? '<button class="btn btn-sm btn-ghost" data-act="cancelDeedSale" data-listing="' + l.id + '">Cancel</button>'
        : '<button class="btn btn-sm btn-gold" data-act="buyDeed" data-listing="' + l.id + '">Buy ' + short(l.price) + "</button>") + moveBtn;
      rows += '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(info.name) + (l.mine ? ' <span class="tag">Yours</span>' : "") + "</div>" +
          '<div class="row-meta">Seller ' + esc(l.sellerName) + " · asking " + money(l.price) +
            " · agent price " + short(info.buy) + " · resale market " + short(resale(l.propId)) + "</div>" +
        "</div>" +
        '<div class="row-side">' + side + "</div>" +
      "</div>";
    }
    if (!rows) rows = '<div class="row"><div class="row-main"><div class="row-title">Nothing listed</div></div></div>';
    return rows;
  }

  function rentTab(s) {
    var list = s.deedRents || [], rows = "";
    for (var i = 0; i < list.length; i++) {
      var l = list[i], info = def(l.propId) || { name: l.propId, buy: 0, happy: 0 };
      var side = l.mine
        ? '<button class="btn btn-sm btn-ghost" data-act="cancelDeedRent" data-listing="' + l.id + '">Cancel</button>'
        : '<button class="btn btn-sm btn-gold" data-act="rentDeed" data-listing="' + l.id + '">Rent ' + money(l.weekly) + "/wk</button>";
      rows += '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(info.name) + (l.mine ? ' <span class="tag">Yours</span>' : "") + "</div>" +
          '<div class="row-meta">Landlord ' + esc(l.landlord) + " · " + money(l.weekly) + "/wk · market rent " +
            money(fairWeekly(l.propId)) + "/wk · happiness cap " + (info.happy || 0).toLocaleString("en-US") + "</div>" +
        "</div>" +
        '<div class="row-side">' + side + "</div>" +
      "</div>";
    }
    if (!rows) rows = '<div class="row"><div class="row-main"><div class="row-title">Nothing to rent</div></div></div>';
    return rows;
  }

  // ------------------------------------------------------------- fit out
  // The money sink: each recovery suite lifts the happiness ceiling, and the
  // happiness ceiling is what every training session is multiplied by.
  function fitTab(s) {
    var api = (window.__rift && window.__rift.upgrades) || null;
    if (!api) return '<p class="note">Upgrades are not available right now.</p>';
    var suite = api.list.suite;
    var lvl = api.level("suite"), cost = api.cost("suite"), cap = api.ceiling();
    var max = api.max("suite"), maxed = api.maxed("suite");
    var home = !!(s.player.homeDeed || s.player.ownedProperty);
    var gainPct = Math.round(((1 + cap / 520) / (1 + api.base / 520) - 1) * 1000) / 10;
    var html = '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">' + suite.name + ' <span class="tag">Level ' + lvl + ' / ' + max + '</span></div>' +
        '<div class="row-sub">' + suite.blurb + '</div>' +
        '<div class="row-meta">Happiness ceiling ' + Math.round(cap).toLocaleString("en-US") +
          ' · gym gains at a full stack +' + gainPct + '% against the base ceiling' +
          (maxed ? ' · fully fitted' : ' · next level +' + suite.step.toLocaleString("en-US")) + '</div>' +
      '</div>' +
      '<div class="row-side">' +
        (maxed
          ? '<button class="btn btn-sm" disabled>Fully fitted</button>'
          : '<button class="btn btn-sm btn-gold" data-act="buyUpgrade" data-up="suite"' +
            (home ? "" : " disabled") + '>Fit out · ' + short(cost) + '</button>') +
      '</div>' +
    '</div>';
    if (!home) {
      html += '<p class="note">You need a home of your own before you can fit it out. Buy a deed, then come back.</p>';
    } else {
      html += '<p class="note">Happiness is the multiplier on every gym session and it is capped. ' +
        'Each level raises that cap by ' + suite.step.toLocaleString("en-US") + ' and costs 55% more than the last. ' +
        'It stops at level ' + max + ', where the ceiling is ' +
        Math.round(api.base + max * suite.step).toLocaleString("en-US") + '. ' +
        'The suite belongs to you, not the deed: sell the house and it stays with you.</p>';
    }
    return html;
  }

  function summary(s) {
    var deeds = s.deeds || [], value = 0, income = 0;
    for (var i = 0; i < deeds.length; i++) {
      value += resale(deeds[i].propId);
      if (deeds[i].tenant) income += deeds[i].tenant.weekly;
    }
    var out = s.player.rentedDeed ? s.player.rentedDeed.weekly : 0;
    return '<div class="rift-sum">' +
      "<div><span class=\"eyebrow\">Deeds</span><strong>" + deeds.length + "</strong></div>" +
      "<div><span class=\"eyebrow\">Portfolio value</span><strong>" + short(value) + "</strong></div>" +
      "<div><span class=\"eyebrow\">Rent in</span><strong>" + (income ? money(income) + "/wk" : "—") + "</strong></div>" +
      "<div><span class=\"eyebrow\">Rent out</span><strong>" + (out ? money(out) + "/wk" : "—") + "</strong></div>" +
    "</div>";
  }

  function paint() {
    var s = st();
    var root = panel;
    if (!root || !root.isConnected || !s) return;

    var tabs = root.querySelector("#rift-prop-tabs");
    var defs = [["mine", "My deeds"], ["sale", "For sale"], ["rent", "For rent"], ["fit", "Fit out"]];
    var tabHtml = "";
    for (var i = 0; i < defs.length; i++) {
      tabHtml += '<button class="btn btn-sm ' + (tab === defs[i][0] ? "btn-dark" : "btn-ghost") +
        '" data-tab="' + defs[i][0] + '">' + defs[i][1] + "</button>";
    }
    tabs.innerHTML = tabHtml;

    root.querySelector("#rift-prop-sum").innerHTML = summary(s);
    root.querySelector("#rift-prop-list").innerHTML =
      tab === "sale" ? saleTab(s) : tab === "rent" ? rentTab(s) :
      tab === "fit" ? fitTab(s) : mineTab(s);
  }

  function msg(text, bad) {
    var box = document.getElementById("rift-prop-msg");
    if (!box) return;
    box.textContent = text || "";
    box.className = "rift-msg" + (bad ? " is-bad" : "");
    box.style.display = text ? "block" : "none";
    if (text) {
      clearTimeout(msg.timer);
      msg.timer = setTimeout(function () { box.style.display = "none"; }, 6000);
    }
  }

  function run(action, payload) {
    var body = { action: action };
    for (var k in payload) if (payload[k] !== undefined && payload[k] !== null) body[k] = payload[k];
    msg("Working…", false);
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.error) { msg(res.error, true); return; }
      paint();
      msg(doneText(action), false);
      // Let the app itself pick up the new cash and residence.
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () { msg("That did not go through.", true); });
  }

  function doneText(action) {
    switch (action) {
      case "listDeed": return "Listed. Buyers will find it when the price is right.";
      case "buyDeed": return "Deed bought.";
      case "cancelDeedSale": return "Taken off the market.";
      case "rentOutDeed": return "Offered for rent. Rent is due weekly.";
      case "rentDeed": return "First week paid up front.";
      case "endTenancy": return "Tenant has moved out.";
      case "payRent": return "Paid a week ahead.";
      case "moveIntoDeed": return "Moved in.";
      case "sellDeedToAgent": return "Sold to the agent. Cash is in hand.";
      case "buyUpgrade": return "Fitted out. The happiness ceiling is higher.";
      case "moveOut": return "You are back on the street.";
      default: return "Done.";
    }
  }

  function numberIn(row, field, fallback) {
    var input = row && row.querySelector('[data-field="' + field + '"]');
    var n = input ? Number(input.value) : NaN;
    return isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
  }

  function mount() {
    if (mounted || !document.body) return;
    mounted = true;

    var style = document.createElement("style");
    style.id = "rift-prop-style";
    style.textContent = [
      "#rift-prop{display:block;}",
      "#rift-prop .rift-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;}",
      "#rift-prop .rift-tabs .btn{flex:1;min-width:90px;}",
      "#rift-prop .rift-sum{display:flex;gap:18px;flex-wrap:wrap;padding:10px 12px;margin-bottom:12px;",
      "  border:1px solid rgba(255,107,44,.3);border-radius:10px;background:rgba(255,107,44,.07);}",
      "#rift-prop .rift-sum strong{display:block;font-family:'Barlow Condensed',sans-serif;font-size:18px;color:#ffd9a8;}",
      "#rift-prop .rift-num{width:104px;padding:6px 8px;font-size:13px;}",
      "#rift-prop .row{padding:11px 0;gap:10px;}",
      "#rift-prop .row-side{gap:6px;}",
      "@media(max-width:620px){",
      "  #rift-prop .row{flex-direction:column;align-items:stretch;}",
      "  #rift-prop .row-side{justify-content:flex-start;}",
      "  #rift-prop .rift-num{width:92px;}",
      "}",
      "#rift-prop .rift-msg{display:none;margin:0 0 10px;padding:8px 10px;border-radius:8px;font-size:12.5px;",
      "  background:rgba(120,200,140,.12);border:1px solid rgba(120,200,140,.35);color:#cfe9d6;}",
      "#rift-prop .rift-msg.is-bad{background:rgba(220,90,90,.12);border-color:rgba(220,90,90,.4);color:#f0c9c9;}",
      "#rift-prop .rift-foot{margin-top:12px;}",
      "#rift-deed-link .panel-body .btn{width:100%;margin-top:10px;}",
      "#rift-deed-link .panel-body .note{margin:0;}"
    ].join("\n");
    document.head.appendChild(style);

    panel = document.createElement("div");
    panel.id = "rift-prop";
    panel.innerHTML = '<section class="panel">' +
      '<header class="panel-head"><div><h2 class="panel-title">Deed market</h2>' +
      '<p class="panel-sub">Deeds change hands here: buy, sell or rent a place straight from the listings.</p></div>' +
      '<div class="panel-right"><button type="button" class="btn btn-sm btn-ghost" data-back="property">← Properties</button></div></header>' +
      '<div class="panel-body">' +
        '<div class="rift-msg" id="rift-prop-msg"></div>' +
        '<div class="rift-sum" id="rift-prop-sum"></div>' +
        '<div class="rift-tabs" id="rift-prop-tabs"></div>' +
        '<div class="rows" id="rift-prop-list"></div>' +
        '<p class="note rift-foot">Agent prices never move and the agent does not rent: rent is only between players. Resale prices and rents follow supply and demand. Selling now is instant and pays 80% of the resale market (never more than 80% of the agent price); list on the player market if you can wait for the full price. Rent is due weekly — pay up or the landlord changes the locks.</p>' +
      '</div>' +
    '</section>';

    // The Properties tab holds a small Deed market panel with a single button;
    // the market itself is a page of its own. Each mounts into the slot the app
    // renders for that page and nowhere else: no floating button, no drawer.
    var launcher = document.createElement("section");
    launcher.className = "panel";
    launcher.id = "rift-deed-link";
    launcher.innerHTML =
      '<header class="panel-head"><div><h2 class="panel-title">Deed market</h2>' +
      '<p class="panel-sub">Where deeds are bought, sold and rented between players.</p></div></header>' +
      '<div class="panel-body">' +
        '<p class="note">Agent prices are fixed for all time; the deed market is where prices move. Open it for the deeds you own, the deeds for sale and the places offered for rent.</p>' +
        '<button type="button" class="btn btn-gold" data-open-market="1">Open the deed market →</button>' +
      '</div>';

    function go(route) {
      if (typeof window.__riftCityGo === "function") window.__riftCityGo(route);
    }

    launcher.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest("[data-open-market]")) return;
      e.preventDefault();
      go("deedmarket");
    });

    function syncMount() {
      var propHost = document.getElementById("rift-prop-page");
      if (propHost && launcher.parentNode !== propHost) propHost.appendChild(launcher);
      var deedHost = document.getElementById("rift-deed-page");
      if (deedHost && panel.parentNode !== deedHost) {
        deedHost.appendChild(panel);
        paint();
      }
    }
    syncMount();
    setInterval(syncMount, 300);
    if (window.MutationObserver) {
      new window.MutationObserver(syncMount).observe(document.body, { childList: true, subtree: true });
    }

    panel.addEventListener("click", function (e) {
      var back = e.target.closest && e.target.closest("[data-back]");
      if (back) { e.preventDefault(); go(back.getAttribute("data-back")); return; }

      var tabBtn = e.target.closest && e.target.closest("[data-tab]");
      if (tabBtn) { tab = tabBtn.getAttribute("data-tab"); paint(); return; }

      var btn = e.target.closest && e.target.closest("[data-act]");
      if (!btn) return;
      e.preventDefault();
      var act = btn.getAttribute("data-act");
      var row = btn.closest(".row");
      var payload = {};
      var listing = btn.getAttribute("data-listing");
      var deed = btn.getAttribute("data-deed");
      var up = btn.getAttribute("data-up");
      if (listing) payload.listingId = listing;
      if (deed) payload.deedId = deed;
      if (up) payload.id = up;
      if (act === "listDeed") payload.price = numberIn(row, "sale", undefined);
      if (act === "rentOutDeed") payload.weekly = numberIn(row, "weekly", undefined);
      if (act === "moveOut") { run("moveIn", { id: "street" }); return; }
      run(act, payload);
    });

    paint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();

/* === Rift City Mutual ===
   The bank has its own tab in the side slider: a current account,
   transfers between players for a 3% fee, loans serviced weekly out of the
   account, and four fixed-term plans (4, 8, 16 and 26 weeks) that lock money
   away for a fixed profit.
   Plain DOM mounted into the page slot the app renders for the Bank tab, so
   it survives React re-renders and works the same on a phone. */
(function () {
  var tab = "account";
  var mounted = false;
  var panel = null;

  function st() { return window.__rift && window.__rift.state; }
  function api() { return (window.__rift && window.__rift.bank) || null; }
  function bank() { var s = st(); return s && s.bank; }

  function money(n) { return "$" + Math.round(n || 0).toLocaleString("en-US"); }
  function short(n) {
    var a = Math.abs(n || 0);
    if (a >= 1e9) return "$" + (n / 1e9).toFixed(2) + "b";
    if (a >= 1e6) return "$" + (n / 1e6).toFixed(2) + "m";
    if (a >= 10000) return "$" + Math.round(n / 1000) + "k";
    return money(n);
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function pct(v, d) { return (v * 100).toFixed(d == null ? 2 : d) + "%"; }
  function apr(weekly) { return ((Math.pow(1 + weekly, 52) - 1) * 100).toFixed(0) + "% a year"; }

  function when(ts) {
    var ms = (ts || 0) - Date.now();
    if (ms <= 0) return "due now";
    var d = Math.floor(ms / 86400000);
    var h = Math.floor((ms % 86400000) / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    return "in " + (d > 0 ? d + "d " : "") + (h > 0 ? h + "h" : m + "m");
  }
  function ago(ts) {
    var ms = Date.now() - (ts || 0);
    if (ms < 90000) return "just now";
    if (ms < 3600000) return Math.round(ms / 60000) + "m ago";
    if (ms < 86400000) return Math.round(ms / 3600000) + "h ago";
    return Math.round(ms / 86400000) + "d ago";
  }
  function signed(n) { return (n > 0 ? "+" : n < 0 ? "\u2212" : "") + money(Math.abs(n || 0)); }
  function countdown(ts) {
    var ms = (ts || 0) - Date.now();
    if (ms <= 0) return "due now";
    var total = Math.floor(ms / 1000);
    var d = Math.floor(total / 86400), h = Math.floor((total % 86400) / 3600);
    var m = Math.floor((total % 3600) / 60), sec = total % 60;
    return "in " + (d ? d + "d " : "") + (d || h ? h + "h " : "") + m + "m " + sec + "s";
  }

  function accountTab(s) {
    var b = s.bank, bal = b.balance;
    var daily = (api() && api().accountDaily) || 0.0004;
    var mugPct = (api() && api().fightMug) || 0.15;
    var perDay = Math.round(bal * daily);
    var html = '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">Current account <span class="tag">' + esc(b.accountNo) + "</span></div>" +
        '<div class="row-meta">' + money(bal) + " in the bank · " + money(s.player.cash) +
          " in your pocket. Cash on you can be mugged — lose a fight and " + pct(mugPct, 0) +
          " of it is gone. The bank balance is safe.</div>" +
        '<div class="row-meta rift-profit">' + (bal > 0
          ? "The bank pays <strong>" + pct(daily) + "</strong> a day on this balance, added every day on top of " +
            "itself — that is <strong>+" + money(perDay) + "</strong> a day right now."
          : "The bank pays <strong>" + pct(daily) + "</strong> a day on the money deposited here, added every day " +
            "on top of itself. The balance is empty, so nothing is earning yet.") + "</div>" +
      "</div>" +
      '<div class="row-side">' +
        '<input class="input rift-num" type="number" min="1" step="1" data-field="deposit" placeholder="Amount" aria-label="Deposit amount">' +
        '<button class="btn btn-sm btn-gold" data-act="bankDeposit">Deposit</button>' +
        '<button class="btn btn-sm btn-ghost" data-act="bankDeposit" data-all="1"' +
          (s.player.cash >= 1 ? "" : " disabled") + '>Deposit all · ' + short(Math.floor(s.player.cash)) + "</button>" +
        '<input class="input rift-num" type="number" min="1" step="1" data-field="withdraw" placeholder="Amount" aria-label="Withdraw amount">' +
        '<button class="btn btn-sm btn-ghost" data-act="bankWithdraw">Withdraw</button>' +
        '<button class="btn btn-sm btn-ghost" data-act="bankWithdraw" data-all="1"' +
          (bal >= 1 ? "" : " disabled") + '>Withdraw all · ' + short(Math.floor(bal)) + "</button>" +
      "</div>" +
    "</div>";

    return html;
  }

  function transferTab(s) {
    var b = s.bank, people = (api() && api().people()) || [];
    var opts = "";
    for (var i = 0; i < people.length; i++) opts += '<option value="' + esc(people[i]) + '"></option>';
    var html = '<datalist id="rift-bank-people">' + opts + "</datalist>" +
      '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">Send money to another player</div>' +
          '<div class="row-meta">A 3% fee (minimum $25) is charged on top of the amount, so the recipient receives every cent you send. '
            + money(b.balance) + " available.</div>" +
        "</div>" +
        '<div class="row-side">' +
          '<input class="input rift-num" type="text" data-field="to" list="rift-bank-people" placeholder="Player name" aria-label="Recipient">' +
          '<input class="input rift-num" type="number" min="1" step="1" data-field="amount" placeholder="Amount" aria-label="Amount">' +
          '<button class="btn btn-sm btn-gold" data-act="bankTransfer">Send</button>' +
        "</div>" +
      "</div>";

    if (b.contacts && b.contacts.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title small">Recent recipients</div>' +
        '<div class="row-meta">' + b.contacts.map(esc).join(" · ") + "</div></div></div>";
    }

    var sent = (b.tx || []).filter(function (t) { return /^Transfer to/.test(t.text); }).slice(0, 8);
    for (var j = 0; j < sent.length; j++) {
      html += '<div class="row">' +
        '<div class="row-main"><div class="row-title small">' + esc(sent[j].text) + "</div>" +
        '<div class="row-meta">' + ago(sent[j].t) + " · fee included in the total</div></div>" +
        '<div class="row-side"><span class="tag is-bad">' + signed(sent[j].amount) + "</span></div>" +
      "</div>";
    }
    if (!sent.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title">Nobody paid yet</div>' +
        '<div class="row-meta">Pay a landlord, settle a debt, or buy somebody\'s silence. Money sent is gone — there is no recall.</div></div></div>';
    }
    return html;
  }

  function loansTab(s) {
    var b = s.bank, a = api();
    var limit = a ? a.limit() : 0, rate = a ? a.rate() : 0, arrears = a ? a.arrears() : 0;
    var html = '<div class="row">' +
      '<div class="row-main">' +
        '<div class="row-title">Borrow from the bank</div>' +
        '<div class="row-meta">Credit score ' + b.score + " · limit " + money(limit) + " · " + pct(rate) +
          " a week (" + apr(rate) + "). Instalments are direct-debited weekly, straight out of the account.</div>" +
      "</div>" +
      '<div class="row-side">' +
        '<input class="input rift-num" type="number" min="1000" step="1000" data-field="amount" placeholder="Amount" aria-label="Loan amount">' +
        '<select class="input rift-num" data-field="weeks" aria-label="Loan term">' +
          '<option value="4">4 weeks</option>' +
          '<option value="12" selected>12 weeks</option>' +
          '<option value="26">26 weeks</option>' +
        "</select>" +
        '<button class="btn btn-sm btn-gold" data-act="bankTakeLoan">Borrow</button>' +
      "</div>" +
    "</div>";

    if (arrears) {
      html += '<div class="row row-active"><div class="row-main"><div class="row-title">You are in arrears</div>' +
        '<div class="row-meta">Missed payments are on the record. While they stand the bank will not lend you more, take new investments, ' +
        'and it will offset 35% of your deposits each week against the debt.</div></div></div>';
    }

    if (b.loans.length) {
      var soonest = b.loans.slice().sort(function (x, y) { return x.nextDue - y.nextDue; })[0];
      html += '<div class="rift-duebar"><span class="eyebrow">Next instalment</span> <strong>' + money(soonest.payment) +
        '</strong> <span class="rift-timer" data-countdown="' + soonest.nextDue + '">' + countdown(soonest.nextDue) +
        "</span>" + (soonest.missed ? ' <span class="tag is-bad">In arrears</span>' : "") + "</div>";
    }

    if (!b.loans.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title">No open loans</div>' +
        '<div class="row-meta">Nothing owed. Missing an instalment adds 3% to the balance and costs 35 credit points.</div></div></div>';
    }
    for (var i = 0; i < b.loans.length; i++) {
      var l = b.loans[i];
      html += '<div class="row' + (l.missed ? " row-active" : "") + '">' +
        '<div class="row-main">' +
          '<div class="row-title">Loan ' + esc(l.id) + (l.missed ? ' <span class="tag is-bad">In arrears</span>' : "") + "</div>" +
          '<div class="row-meta">' + money(l.balance) + " outstanding of " + money(l.principal) +
            " · " + money(l.payment) + "/wk · " + pct(l.rate) + "/wk · next instalment " +
            '<span class="rift-timer" data-countdown="' + l.nextDue + '">' + countdown(l.nextDue) + "</span>" +
            " · " + l.weeks + "-week term</div>" +
        "</div>" +
        '<div class="row-side">' +
          '<button class="btn btn-sm btn-ghost" data-act="bankRepayLoan" data-loan="' + esc(l.id) + '" data-amount="' + l.payment + '">Pay a week · ' + short(l.payment) + "</button>" +
          '<button class="btn btn-sm btn-gold" data-act="bankRepayLoan" data-loan="' + esc(l.id) + '" data-amount="' + Math.round(l.balance) + '">Pay off · ' + short(l.balance) + "</button>" +
        "</div>" +
      "</div>";
    }
    return html;
  }

  // What a plan pays on an amount: the example $10,000 until the player types
  // their own number into that plan's box.
  function planForecast(p, amount) {
    var invested = Math.floor(amount || 0);
    var base = invested > 0 ? invested : 10000;
    var label = invested > 0 ? "Expected profit on " : "Profit on ";
    var short = invested > 0 && invested < 1000 ? "The minimum is $1,000. " : "";
    var gain = Math.round(base * Math.pow(1 + p.weekly, p.lock) - base);
    var rolled = Math.round(base * Math.pow(1 + p.weekly, 52) - base);
    return short + label + "<strong>" + money(base) + "</strong>: <strong>+" + money(gain) + "</strong> after " +
      p.lock + " weeks, guaranteed. Left in for a year it is <strong>+" + money(rolled) + "</strong>.";
  }

  function investTab(s) {
    var b = s.bank, a = api();
    if (!a) return "";
    var plans = a.plans, html = "";
    for (var i = 0; i < plans.length; i++) {
      var p = plans[i];
      var terms = [p.lock + "-week lock", pct(p.weekly) + " a week", apr(p.weekly)];
      html += '<div class="row">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(p.name) + "</div>" +
          '<div class="row-meta">' + terms.join(" · ") + ". " + esc(p.blurb) + "</div>" +
          '<div class="row-meta rift-profit" data-forecast="' + esc(p.id) + '">' + planForecast(p, 0) + "</div>" +
        "</div>" +
        '<div class="row-side">' +
          '<input class="input rift-num" type="number" min="1000" step="500" data-field="amount" placeholder="Amount" aria-label="Amount for ' + esc(p.name) + '">' +
          '<button class="btn btn-sm btn-gold" data-act="bankInvest" data-plan="' + p.id + '">' + esc(p.verb) + "</button>" +
        "</div>" +
      "</div>";
    }
    html += '<p class="note">The minimum for every plan is ' + money(1000) + ". Money is locked for the whole term and pays " +
      "principal plus profit into your current account on the day it matures. Breaking a plan early returns the principal " +
      "less 2% and forfeits the profit.</p>";

    var positions = b.positions || [];
    for (var j = 0; j < positions.length; j++) {
      var pos = positions[j], plan = a.plan(pos.plan);
      if (!plan) continue;
      var payout = a.payout(pos), profit = payout - pos.principal;
      var locked = pos.maturesAt && Date.now() < pos.maturesAt;
      var status = locked
        ? "pays <strong class=\"rift-gain\">+" + money(profit) + "</strong> when it matures · unlocks " +
          '<span class="rift-timer" data-countdown="' + pos.maturesAt + '">' + countdown(pos.maturesAt) + "</span>"
        : "matured — the payout is on its way to your account";
      html += '<div class="row row-active">' +
        '<div class="row-main">' +
          '<div class="row-title">' + esc(plan.name) + ' <span class="tag">' + short(payout) + "</span></div>" +
          '<div class="row-meta">' + money(pos.principal) + " locked in · " + status + "</div>" +
        "</div>" +
        '<div class="row-side">' +
          '<button class="btn btn-sm btn-ghost" data-act="bankDivest" data-pos="' + esc(pos.id) + '">' +
            "Break early · " + short(Math.round(pos.principal * (1 - 0.02))) +
          "</button>" +
        "</div>" +
      "</div>";
    }
    if (!positions.length) {
      html += '<div class="row"><div class="row-main"><div class="row-title">Nothing locked up</div>' +
        '<div class="row-meta">Pick a term above and the profit is fixed the moment you lock the money in. ' +
        'No prices to watch and nothing to sell — each plan simply pays out when its term is up.</div></div></div>';
    }
    return html;
  }

  function summary(s) {
    var b = s.bank, a = api();
    var invested = a ? a.invested() : 0, owed = a ? a.owed() : 0;
    var due = "";
    if (owed > 0 && b.loans && b.loans.length) {
      var next = b.loans.slice().sort(function (x, y) { return x.nextDue - y.nextDue; })[0];
      due = '<div><span class="eyebrow">Next payment</span><strong class="rift-timer">' +
        money(next.payment) + ' <span data-countdown="' + next.nextDue + '">' + countdown(next.nextDue) + "</span></strong></div>";
    }
    return '<div class="rift-sum">' +
      '<div><span class="eyebrow">In the bank</span><strong>' + short(b.balance) + "</strong></div>" +
      '<div><span class="eyebrow">Locked up</span><strong>' + short(invested) + "</strong></div>" +
      '<div><span class="eyebrow">Owed</span><strong>' + (owed ? money(owed) : "—") + "</strong></div>" +
      '<div><span class="eyebrow">Credit score</span><strong>' + b.score + "</strong></div>" +
      due +
    "</div>";
  }

  function paint() {
    var s = st();
    var root = panel;
    if (!root || !root.isConnected || !s || !s.bank) return;

    var tabs = root.querySelector("#rift-bank-tabs");
    var defs = [["account", "Account"], ["transfer", "Transfer"], ["loans", "Loans"], ["invest", "Invest"]];
    var tabHtml = "";
    for (var i = 0; i < defs.length; i++) {
      tabHtml += '<button class="btn btn-sm ' + (tab === defs[i][0] ? "btn-dark" : "btn-ghost") +
        '" data-tab="' + defs[i][0] + '">' + defs[i][1] + "</button>";
    }
    tabs.innerHTML = tabHtml;

    root.querySelector("#rift-bank-sum").innerHTML = summary(s);
    root.querySelector("#rift-bank-list").innerHTML =
      tab === "transfer" ? transferTab(s) : tab === "loans" ? loansTab(s) : tab === "invest" ? investTab(s) : accountTab(s);
  }

  function msg(text, bad) {
    var box = document.getElementById("rift-bank-msg");
    if (!box) return;
    box.textContent = text || "";
    box.className = "rift-msg" + (bad ? " is-bad" : "");
    box.style.display = text ? "block" : "none";
    if (text) {
      clearTimeout(msg.timer);
      msg.timer = setTimeout(function () { box.style.display = "none"; }, 6000);
    }
  }

  function doneText(action) {
    switch (action) {
      case "bankDeposit": return "Deposited.";
      case "bankWithdraw": return "Cash in hand.";
      case "bankTransfer": return "Sent. The fee is on your side of the ledger.";
      case "bankTakeLoan": return "Loan drawn. Instalments start in a week.";
      case "bankRepayLoan": return "Payment made.";
      case "bankInvest": return "Locked up. It pays out when the term is up.";
      case "bankDivest": return "Closed early. The payout is in your account.";
      default: return "Done.";
    }
  }

  function run(action, payload) {
    var body = { action: action };
    for (var k in payload) if (payload[k] !== undefined && payload[k] !== null && payload[k] !== "") body[k] = payload[k];
    msg("Working…", false);
    window.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res && res.error) { msg(res.error, true); return; }
      paint();
      msg(doneText(action), false);
      if (action === "refresh") msg("", false);
      try { window.dispatchEvent(new Event("visibilitychange")); } catch (e) {}
    }).catch(function () { msg("That did not go through.", true); });
  }

  function numberIn(row, field, fallback) {
    var input = row && row.querySelector('[data-field="' + field + '"]');
    var n = input ? Number(input.value) : NaN;
    return isFinite(n) && n >= 1 ? Math.floor(n) : fallback;
  }

  function mount() {
    if (mounted || !document.body) return;
    mounted = true;

    var style = document.createElement("style");
    style.id = "rift-bank-style";
    style.textContent = [
      "#rift-bank{display:block;}",
      "#rift-bank .rift-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;}",
      "#rift-bank .rift-tabs .btn{flex:1;min-width:78px;}",
      "#rift-bank .rift-sum{display:flex;gap:18px;flex-wrap:wrap;padding:10px 12px;margin-bottom:12px;",
      "  border:1px solid rgba(92,200,176,.3);border-radius:10px;background:rgba(92,200,176,.07);}",
      "#rift-bank .rift-sum strong{display:block;font-family:'Barlow Condensed',sans-serif;font-size:18px;color:#bff0e2;}",
      "#rift-bank .rift-num{width:112px;padding:6px 8px;font-size:13px;}",
      "#rift-bank select.rift-num{width:112px;}",
      "#rift-bank .row{padding:11px 0;gap:10px;}",
      "#rift-bank .row-side{gap:6px;flex-wrap:wrap;}",
      "#rift-bank .tag.is-bad{color:#f0c9c9;border-color:rgba(220,90,90,.45);background:rgba(220,90,90,.14);}",
      "#rift-bank .rift-profit{margin-top:3px;color:#7ee39a;}",
      "#rift-bank .rift-profit strong{color:#9bf5ad;font-weight:600;}",
      "#rift-bank .rift-gain{color:#8ce8a0;font-weight:600;}",
      "#rift-bank .rift-timer{color:#ffd28a;font-variant-numeric:tabular-nums;}",
      "#rift-bank .rift-duebar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;padding:9px 11px;",
      "  border-radius:10px;border:1px solid rgba(255,210,138,.35);background:rgba(255,210,138,.07);font-size:13px;}",
      "#rift-bank .rift-duebar .eyebrow{color:#d9b98a;}",
      "@media(max-width:620px){",
      "  #rift-bank .row{flex-direction:column;align-items:stretch;}",
      "  #rift-bank .row-side{justify-content:flex-start;}",
      "  #rift-bank .rift-num{width:104px;}",
      "}",
      "#rift-bank .rift-msg{display:none;margin:0 0 10px;padding:8px 10px;border-radius:8px;font-size:12.5px;",
      "  background:rgba(120,200,140,.12);border:1px solid rgba(120,200,140,.35);color:#cfe9d6;}",
      "#rift-bank .rift-msg.is-bad{background:rgba(220,90,90,.12);border-color:rgba(220,90,90,.4);color:#f0c9c9;}",
      "#rift-bank .rift-foot{margin-top:12px;}"
    ].join("\n");
    document.head.appendChild(style);

    panel = document.createElement("div");
    panel.id = "rift-bank";
    panel.innerHTML = '<section class="panel">' +
      '<header class="panel-head"><div><h2 class="panel-title">Rift City Mutual</h2>' +
      '<p class="panel-sub">Current account, transfers, loans and four fixed-term plans.</p></div></header>' +
      '<div class="panel-body">' +
        '<div class="rift-msg" id="rift-bank-msg"></div>' +
        '<div class="rift-sum" id="rift-bank-sum"></div>' +
        '<div class="rift-tabs" id="rift-bank-tabs"></div>' +
        '<div class="rows" id="rift-bank-list"></div>' +
        '<p class="note rift-foot">Transfer fees are 3% (minimum $25) on top of the amount. Loan instalments are taken weekly from the account, then from cash; ' +
        'a miss adds 3% to the balance, costs 35 credit points and lets the bank offset 35% of your deposits each week until it is repaid. ' +
        'Plans are quoted per week because a week is the unit of time here; the yearly figure beside each rate is what it compounds to. ' +
        'The current account pays 0.04% a day on whatever is deposited in it. ' +
        'Every plan locks your money for its whole term and pays principal plus fixed profit into the current account on the day it matures; ' +
        'breaking one early returns the principal less 2% and forfeits the profit.</p>' +
      '</div>' +
    '</section>';

    // The bank lives in its own tab in the side slider: it mounts into the
    // page slot the app renders for that tab and nowhere else.
    function syncMount() {
      var host = document.getElementById("rift-bank-page");
      if (!host) return;
      if (panel.parentNode !== host) {
        host.appendChild(panel);
        paint();
      }
    }
    syncMount();
    setInterval(syncMount, 300);
    if (window.MutationObserver) {
      new window.MutationObserver(syncMount).observe(document.body, { childList: true, subtree: true });
    }

    panel.addEventListener("click", function (e) {
      var tabBtn = e.target.closest && e.target.closest("[data-tab]");
      if (tabBtn) { tab = tabBtn.getAttribute("data-tab"); paint(); return; }

      var btn = e.target.closest && e.target.closest("[data-act]");
      if (!btn) return;
      e.preventDefault();
      var act = btn.getAttribute("data-act");
      var row = btn.closest(".row");
      var payload = {};
      var pos = btn.getAttribute("data-pos");
      var loan = btn.getAttribute("data-loan");
      if (pos) payload.positionId = pos;
      if (loan) payload.loanId = loan;
      if (act === "bankDeposit") payload.amount = numberIn(row, "deposit", undefined);
      if (act === "bankWithdraw") payload.amount = numberIn(row, "withdraw", undefined);
      if (btn.getAttribute("data-all")) { payload.all = 1; delete payload.amount; }
      if (act === "bankTransfer") {
        var to = row && row.querySelector('[data-field="to"]');
        payload.to = to ? to.value.trim() : "";
        payload.amount = numberIn(row, "amount", undefined);
      }
      if (act === "bankTakeLoan") {
        var sel = row && row.querySelector('[data-field="weeks"]');
        payload.weeks = sel ? Number(sel.value) : 12;
        payload.amount = numberIn(row, "amount", undefined);
      }
      if (act === "bankInvest") {
        payload.plan = btn.getAttribute("data-plan");
        payload.amount = numberIn(row, "amount", undefined);
      }
      if (act === "bankRepayLoan") {
        var amt = btn.getAttribute("data-amount");
        payload.amount = amt ? Number(amt) : undefined;
      }
      run(act, payload);
    });

    // Typing an amount into a plan's box reprices that plan's profit line.
    panel.addEventListener("input", function (e) {
      var input = e.target, a = api();
      if (!a || !input || !input.getAttribute) return;
      if (input.getAttribute("data-field") !== "amount") return;
      var row = input.closest && input.closest(".row");
      var box = row && row.querySelector("[data-forecast]");
      if (!box) return;
      var plan = a.plan(box.getAttribute("data-forecast"));
      if (!plan) return;
      box.innerHTML = planForecast(plan, Number(input.value) || 0);
    });

    // tick every countdown on screen, once a second, while the drawer is open
    setInterval(function () {
      if (!panel || !panel.isConnected) return;
      var ticks = panel.querySelectorAll("[data-countdown]");
      for (var i = 0; i < ticks.length; i++) {
        ticks[i].textContent = countdown(Number(ticks[i].getAttribute("data-countdown")));
      }
    }, 1000);

    // when an instalment's moment passes, ask the game to take it so the timer
    // starts again rather than sitting on "due now" until the next action
    var lastDue = 0, lastMature = 0;
    setInterval(function () {
      var s = st();
      if (!s || !s.bank) return;
      var now = Date.now();
      var positions = s.bank.positions || [];
      for (var j = 0; j < positions.length; j++) {
        var matures = positions[j].maturesAt;
        if (matures && matures <= now && matures > lastMature) {
          lastMature = matures;
          run("refresh", {});
          return;
        }
      }
      if (!s.bank.loans) return;
      for (var i = 0; i < s.bank.loans.length; i++) {
        var due = s.bank.loans[i].nextDue;
        if (due <= now && due > lastDue) {
          lastDue = due;
          run("refresh", {});
          return;
        }
      }
    }, 4000);

    paint();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
