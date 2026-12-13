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
 *   - The player's worn set is `player.worn`, a list of item ids. One piece per
 *     worn id takes no slot: bagCount skips it, and taking it into a full bag
 *     is allowed. Every other item in the bag counts.
 *   - Weapons and armour are ordinary inventory rows and take a slot.
 *
 * Destination shops and features, all from each country's own wiki page:
 *   https://wiki.torn.com/wiki/Mexico          (and the ten other countries)
 *   - Three shops a destination: General Store, Arms Dealer and Black Market.
 *     The General Store and Arms Dealer print a buy price and an overseas sell
 *     price; the Black Market prints a Min and a Max instead, and its rows
 *     whose Min and Max are blank are recorded as null here. Dubai prints no
 *     overseas sell price for any row, so every Dubai sell price is null.
 *   - The Black Market buys at its own current price, 1:1. Every other shop
 *     buys at 75% of its price. A sale raises the shop's stock.
 *   - A weapon or an armour is sold to a shop at most 100 times in one trip.
 *     The page prints no limit for the other families, so none is applied.
 *   - Cayman Islands: an offshore account beside the city bank. The deposit
 *     minimum is $100. Interest is 0.5% a month on the lowest balance of the
 *     month, rounded half up, and money must stay a full month to earn it. No
 *     storage cap. The Excursion branch pays 1.25x and Oil Rig 7* Tax Haven
 *     1.10x, which together give 0.6875%.
 *   - Switzerland: the Rehabilitation Centre costs $250,000 a visit, only an
 *     addicted player may enter, and each visit cuts addiction and refills the
 *     happiness bar. The cut falls with every repeat visit, so the visits go
 *     up. It clears no drug aftereffect and no overdose.
 *   - China: the fortune teller costs $75,000 and prints the level progress.
 *     A level holder reads 100%.
 *   - South Africa: a hunting session costs 10 energy and $500 and answers at
 *     once. Hunting skill starts at 1, all three sessions pay the same skill,
 *     and the animals and their prices are the Hunting page's own. The page
 *     prints the exponential fall of the skill gain (about 0.025 a session at
 *     skill 40 and 0.0003 at 99), honours at 50, 75 and 100, and 5x skill on
 *     World Tiger Day.
 *
 * Ours, not Torn's, for the shops and the features:
 *   - The item ids are this city's slugs of the printed names, so Bottle of
 *     Tequila is bottle_of_tequila.
 *   - The shelf caps and refill times: General Store 6 and 20 minutes, Arms
 *     Dealer 3 and 45 minutes, Black Market 3 and 60 minutes. Torn publishes
 *     no shelf figure for a destination.
 *   - The Black Market pays 60% of its current price, not the 1:1 it prints;
 *     the General Store and the Arms Dealer keep the 75% they print. The 60%
 *     is read from the same day's price, so a sale moves it like a buy does.
 *   - Every item in the city trades between players, not only the drugs and
 *     the contraband. A trade happens in the Item Market or in the player's
 *     own Bazaar, and a direct gift carries any item between two players in
 *     the same country. No family is left out.
 *   - A jailed player can pay a guard a quarter of an item's price and have one
 *     consumable carried into the cell, where it is used. Torn's jail has no
 *     such order; this city serves it so the event log's "smuggle" type has a
 *     real source. A booked flight and that order each write one event line.
 *   - Dubai's missing sell column is read at the 75% the other shops use.
 *   - A purchase abroad leaves the shop and lands in the travel bag, so the
 *     bag's capacity is the limit, as the page's carrying rule says.
 *   - The Cayman month is the calendar month of the city clock. The lowest
 *     balance starts at zero, so a first deposit earns nothing until it has
 *     sat a whole month; a withdrawal lowers the lowest balance to what is
 *     left, and the month then pays on that figure.
 *   - The rehabilitation cut starts at 25% of what is left and falls by 20% a
 *     visit. Torn publishes no rate.
 *   - The level ladder is the shim's own 80 * level^1.55; a level holder is a
 *     player at the top rung of it, or one flagged player.levelHolder.
 *   - The hunting curve is A * B^skill fitted to the page's two printed
 *     points (A = 0.50184, B = 0.92779), the first session pays 1.0 as the page
 *     says, and the number of animals a session brings is 1 plus one for every
 *     25 skill, up to 5. The skill gain is 5x on 29 July, World Tiger Day.
 *     The page's 164,000-energy total for 0 to 100 does not follow from its own
 *     two points (those give about 47,000 sessions, so about 470,000 energy);
 *     the two points are followed here and the total is not.
 *   - The page prints no minimum skill for most animals, so none is applied;
 *     the event animals keep the two minimums it does print.
 *   - A player-to-player price abroad is not published, so no rule is added:
 *     the city's own item market stays the way shops.js has it.
 *   - The prices move. Torn prints a price and a Min and Max, not a rate of
 *     change, so the whole rule is ours: every row has a base (the printed
 *     price, or the middle of the Black Market's Min and Max), the day's price
 *     stays within 10% either side of that base, a Black Market price also
 *     stays inside its printed Min and Max, a full shelf sits 6% under base
 *     and an empty one 6% over, the day's roll moves 4%, and one trade pushes
 *     the price 1%, capped at 6% and faded by half on a new day. A row with no
 *     printed price has no base and cannot be bought or sold.
 *   - The three country gates: the Swiss Rehabilitation Centre needs the
 *     player in Switzerland, the Chinese fortune teller needs the player in
 *     China, and a Cayman deposit or withdrawal needs the player in the Cayman
 *     Islands. The monthly interest is paid wherever the player stands.
 *   - A pilot on the airstrip: an airstrip with a pilot hired on it flies free,
 *     out and back. With the airstrip and no pilot the fare is paid as usual.
 *     Torn prints no pilot, and the city has no staff system for a house, so
 *     the pilot is a flag on the house that owns the airstrip, set by the
 *     setPilot action at no cost.
 *   - The Detective Agency watchlist slows a flight 25%. Torn prints the
 *     watchlist and no figure, so the 25% is ours.
 *   - A fight is by country: only a player in the same country can be hit, and
 *     a player with no action for 168 hours is hiding out and off the list. A
 *     mission target still shows, first and marked. Abroad, a weapon or an
 *     armour must be in the travel bag to be used.
 *   - The laptop, the CD, the toilet paper, the stink bomb and the dog poop are
 *     not used abroad, and only the Resupply Box, the Greater Arca Fortunae and
 *     the Lesser Arca Fortunae open there.
 *   - The hospital abroad offers four choices: wait, revive, medicine from the
 *     bag, or medicine from another player in the same country. The revive is
 *     free here; Torn prints no price for a revive abroad.
 *   - Two players in the same country send each other items and cash, and the
 *     receiver needs the room in the bag.
 *   - The six travel honours are Mile High Club at 100 flights, Cascado at 50
 *     trips to Mexico, Tourist at 7 days in the air, Mule at 100 items brought
 *     home, Souvenir at one souvenir bought, and International at 100 fights
 *     abroad. The counters live in player.travelStats.
 *   - The clothing worn takes no slot, so it never needs room in the bag.
 *   - The return leg at half the standard fare is ours; see the return leg
 *     above.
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
  var PILOT_ID = "pilot";

  /* Ours: the watchlist slows a flight 25%, a player hides out after 168 hours
     with no action, and the six travel awards are these counts. */
  var WATCHLIST_SLOW = 0.25;
  var HIDING_AFTER = 168 * util.HOUR;
  var AWARD_MILE_HIGH = 100;
  var AWARD_CASCADO = 50;
  var AWARD_TOURIST_MS = 7 * util.DAY;
  var AWARD_MULE = 100;
  var AWARD_INTERNATIONAL = 100;

  /* Ours: these stay in the bag abroad and are never used there, and only
     these three supply packs open on a trip. */
  var BLOCKED_ABROAD = ["laptop", "cd", "toilet_paper", "stink_bomb", "dog_poop"];
  var PACKS_ABROAD = ["resupply_box", "greater_arca_fortunae", "lesser_arca_fortunae"];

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

  /* ------------------------------------------------------- destination shops
     Torn's own figures, row by row, from each country page. General Store and
     Arms Dealer rows are [name, type, buy, sell]; Black Market rows are
     [name, type, min, max]. A null is a figure the page does not print. */
  var GOODS = {
    mexico_ciudad_juarez: {
      general: [
        ["Bolt Cutters", "Tool", 20, 15],
        ["Bottle of Tequila", "Alcohol", 80, 60],
        ["Card Skimmer", "Tool", 180, 135],
        ["Crazy Straw", "Other Items", 20, 15],
        ["Dahlia", "Flower", 300, 225],
        ["Jaguar Plushie", "Plushie", 10000, 7500],
        ["Mayan Statue", "Other Items", 500, 375],
        ["Trench Coat", "Clothing", 500000, 375000],
        ["Yucca Plant", "Other Items", 20000, 15000],
        ["Zip Ties", "Material", 20, 15]
      ],
      arms: [
        ["9mm Uzi", "Primary", 1100000, 825000],
        ["AK-47", "Primary", 15000, 11250],
        ["ArmaLite M-15A4", "Primary", 20000000, 15000000],
        ["Axe", "Melee", 4200, 3150],
        ["Claymore Mine", "Temporary", 15000, 11250],
        ["Cobra Derringer", "Secondary", 70000, 52500],
        ["Desert Eagle", "Secondary", 45000, 33750],
        ["Flak Jacket", "Defensive", 7500, 5625],
        ["Flare Gun", "Secondary", 300, 225],
        ["Heckler & Koch SL8", "Primary", 45000, 33750],
        ["Kevlar Gloves", "Defensive", 400000, 300000],
        ["Leather Bullwhip", "Melee", 1500, 1125],
        ["M249 SAW", "Primary", 950000, 712500],
        ["Minigun", "Primary", 3000000, 2250000],
        ["Ninja Claws", "Melee", 8000, 6000],
        ["Outer Tactical Vest", "Defensive", 1000000, 750000],
        ["Samurai Sword", "Melee", 75000, 56250],
        ["Springfield 1911", "Secondary", 500, 375],
        ["Taser", "Secondary", 5500, 4125]
      ],
      black: [
        ["Obsidian Point", "Artifact", 108363, 152939],
        ["Opium", "Drug", 21797, 23556],
        ["Shrooms", "Drug", 1852, 2000],
        ["Speed", "Drug", 2460, 2765],
        ["Vicodin", "Drug", 1744, 2042]
      ]
    },
    cayman_islands_george_town: {
      general: [
        ["Banana Orchid", "Flower", 4000, 3000],
        ["Bikini", "Clothing", 8000, 6000],
        ["Diving Gloves", "Clothing", 5000, 3750],
        ["Flippers", "Clothing", 10000, 7500],
        ["Nodding Turtle", "Other Items", 750, 562.5],
        ["Snorkel", "Clothing", 20000, 15000],
        ["Speedo", "Clothing", 6000, 4500],
        ["Steel Drum", "Other Items", 1500, 1125],
        ["Stingray Plushie", "Plushie", 400, 300],
        ["Wetsuit", "Clothing", 30000, 22500]
      ],
      arms: [
        ["Diamond Bladed Knife", "Melee", 950000, 712500],
        ["Harpoon", "Secondary", 300000, 225000],
        ["Naval Cutlass", "Melee", 50000000, 37500000],
        ["Tavor TAR-21", "Primary", 495000, 371250],
        ["Trout", "Temporary", 20, 15]
      ],
      black: [
        ["Bearer Bond", "Other Items", 81702, 100988],
        ["Cannabis", "Drug", null, null],
        ["Shrooms", "Drug", null, null]
      ]
    },
    canada_toronto: {
      general: [
        ["Aluminum Plate", "Material", 1200, 900],
        ["Crocus", "Flower", 600, 450],
        ["Dog Treats", "Material", 20, 15],
        ["Fire Hydrant", "Other Items", 20000, 15000],
        ["Hockey Stick", "Other Items", 400, 300],
        ["Mountie Hat", "Clothing", 30000, 22500],
        ["PVC Cards", "Material", 12500, 9375],
        ["Wolverine Plushie", "Plushie", 20, 15]
      ],
      arms: [
        ["Ice Pick", "Melee", 20000, 15000],
        ["Ithaca 37", "Primary", 10000, 7500],
        ["Lorcin 380", "Secondary", 300, 225],
        ["Safety Boots", "Defensive", 77000, 57750]
      ],
      black: [
        ["Bear Gall", "Other", 28475, 33058],
        ["Cannabis", "Drug", 6672, 7390],
        ["Ecstasy", "Drug", 32020, 34288],
        ["Ketamine", "Drug", 55025, 59789],
        ["Insulin", "Other", 2467, 3115],
        ["PCP", "Drug", 2362, 2585],
        ["Quartz Point", "Artifact", 129509, 148657],
        ["Vicodin", "Drug", null, null],
        ["Xanax", "Drug", 749644, 815000]
      ]
    },
    hawaii_honolulu: {
      general: [
        ["Coconut Bra", "Clothing", 750000, 562500],
        ["Large Suitcase", "Enhancer", 10000000, 7500000],
        ["Medium Suitcase", "Enhancer", 4000000, 3000000],
        ["Orchid", "Flower", 700, 525],
        ["Pele Charm", "Other Items", 2000, 1500],
        ["Small Suitcase", "Enhancer", 2000000, 1500000]
      ],
      arms: [
        ["Bushmaster Carbon 15", "Primary", 15000, 11250],
        ["HEG", "Temporary", 20000, 15000],
        ["Taurus PT92", "Secondary", 600, 450],
        ["Type 98 Anti Tank", "Secondary", 25000000, 18750000]
      ],
      black: [
        ["Basalt Point", "Artifact", 107253, 130542],
        ["Cannabis", "Drug", null, null],
        ["PCP", "Drug", null, null],
        ["Shark Fin", "Other Items", 20200, 21892],
        ["Turtle Shell", "Other Items", 56269, 70481]
      ]
    },
    united_kingdom_london: {
      general: [
        ["Dart Board", "Other Items", 700, 525],
        ["Heather", "Flower", 5000, 3750],
        ["Inkwell", "Material", 380, 285],
        ["Model Space Ship", "Other Items", 17500, 13125],
        ["Nessie Plushie", "Plushie", 200, 150],
        ["Paper Weight", "Other Items", 1500, 1125],
        ["Red Fox Plushie", "Plushie", 1000, 750],
        ["Sextant", "Other Items", 25000, 18750],
        ["Ship in a Bottle", "Other Items", 40000, 30000],
        ["Tailor's Dummy", "Other Items", 10000, 7500]
      ],
      arms: [
        ["Claymore Sword", "Melee", 100000, 75000],
        ["Cricket Bat", "Melee", 15000, 11250],
        ["Crossbow", "Secondary", 900, 675],
        ["Enfield SA-80", "Primary", 250000, 187500],
        ["Flail", "Melee", 8000000, 6000000],
        ["Frying Pan", "Melee", 400, 300],
        ["Grenade", "Temporary", 10000, 7500],
        ["Stick Grenade", "Temporary", 8000, 6000],
        ["WWII Helmet", "Defensive", 89500, 67125]
      ],
      black: [
        ["Chert Point", "Artifact", 104228, 120570],
        ["Cannabis", "Drug", 10683, 12409],
        ["Ecstasy", "Drug", 38911, 43578],
        ["Ketamine", "Drug", 48780, 56574],
        ["PCP", "Drug", null, null],
        ["Shrooms", "Drug", null, null],
        ["Vicodin", "Drug", null, null],
        ["Xanax", "Drug", 790000, 903000]
      ]
    },
    argentina_buenos_aires: {
      general: [
        ["Ceibo Flower", "Flower", 500, 375],
        ["Compass", "Other Items", 2500, 1875],
        ["Lighter", "Tool", 20, 15],
        ["Monkey Plushie", "Plushie", 400, 300],
        ["Soccer Ball", "Other Items", 60, 45]
      ],
      arms: [
        ["Flamethrower", "Secondary", 3000000, 2250000],
        ["Liquid Body Armor", "Defensive", 7500000, 5625000],
        ["Macana", "Melee", 100000, 75000],
        ["Tear Gas", "Temporary", 15000, 11250],
        ["Throwing Knife", "Temporary", 35000, 26250]
      ],
      black: [
        ["Patagonian Fossil", "Artifact", 599257, 666306],
        ["Meteorite Fragment", "Artifact", 436555, 484816],
        ["Chalcedony Point", "Artifact", 124364, 132523],
        ["Cannabis", "Drug", 11902, 13018],
        ["Shrooms", "Drug", 4847, 5395]
      ]
    },
    switzerland_zurich: {
      general: [
        ["Chamois Plushie", "Plushie", 400, 300],
        ["Dozen White Roses", "Flower", 950000000, 712500000],
        ["Edelweiss", "Flower", 900, 675],
        ["Neumune Tablet", "Medical", 900000, 675000],
        ["Snowboard", "Other Items", 6000, 4500]
      ],
      arms: [
        ["Flash Grenade", "Temporary", 12000, 9000],
        ["Jackhammer", "Primary", 5000000, 3750000],
        ["SIG 552", "Primary", 7500000, 5625000],
        ["Swiss Army Knife", "Melee", 2500, 1875]
      ],
      black: [
        ["Ephedrine Powder", "Other", 14422, 15744],
        ["Safrole Oil", "Other", 4967, 5089],
        ["Ergotamine Ampoule", "Other", 4560, 5170],
        ["Cannabis", "Drug", null, null],
        ["Ketamine", "Drug", null, null],
        ["LSD", "Drug", 21282, 24399],
        ["PCP", "Drug", null, null],
        ["Shrooms", "Drug", 2524, 2916],
        ["Speed", "Drug", null, null]
      ]
    },
    japan_tokyo: {
      general: [
        ["Bonded Latex", "Material", 220000, 165000],
        ["Bottle of Saké", "Alcohol", 40, 30],
        ["Cherry Blossom", "Flower", 500, 375],
        ["Chopsticks", "Other Items", 20, 15],
        ["Glow Stick", "Material", 20, 15],
        ["Hydrochloric Acid", "Material", 24500, 18375],
        ["Kabuki Mask", "Clothing", 10000, 7500],
        ["Maneki Neko", "Other Items", 50000, 37500],
        ["Sensu", "Other Items", 500, 375],
        ["Sumo Doll", "Other Items", 300, 225],
        ["Yakitori Lantern", "Other Items", 4500, 3375]
      ],
      arms: [
        ["BT MP9", "Secondary", 55000, 41250],
        ["Chain Whip", "Melee", 2500, 1875],
        ["Flexible Body Armor", "Defensive", 15000000, 11250000],
        ["Kama", "Melee", 50000, 37500],
        ["Kodachi", "Melee", 95000, 71250],
        ["Metal Nunchaku", "Melee", 400000, 300000],
        ["Ninja Star", "Temporary", 500, 375],
        ["Sai", "Melee", 1000, 750],
        ["Wooden Nunchaku", "Melee", 5000, 3750]
      ],
      black: [
        ["Whale Meat", "Other", 2050, 2240],
        ["Counterfeit Manga", "Other", 20587, 24666],
        ["Opium", "Drug", null, null],
        ["Ecstasy", "Drug", 36504, 39387],
        ["Ketamine", "Drug", null, null],
        ["Shrooms", "Drug", null, null],
        ["Speed", "Drug", 5700, 6995],
        ["Vicodin", "Drug", 4840, 5695],
        ["Xanax", "Drug", 648164, 736349]
      ]
    },
    china_beijing: {
      general: [
        ["Blank Casino Chips", "Material", 20000, 15000],
        ["Jade Buddha", "Other Items", 12000, 9000],
        ["Magnesium Shavings", "Material", 22000, 16500],
        ["Panda Plushie", "Plushie", 400, 300],
        ["Peony", "Flower", 5000, 3750],
        ["Printing Paper", "Material", 75000, 56250],
        ["Stick of Dynamite", "Material", 50000, 37500]
      ],
      arms: [
        ["Blowgun", "Secondary", 2500, 1875],
        ["Bo Staff", "Melee", 500, 375],
        ["Construction Helmet", "Defensive", 14000, 10500],
        ["Fireworks", "Temporary", 500, 375],
        ["Guandao", "Melee", 200000, 150000],
        ["Katana", "Melee", 16000, 12000],
        ["Qsz-92", "Secondary", 90000, 67500],
        ["SKS Carbine", "Primary", 6500, 4875],
        ["Twin Tiger Hooks", "Melee", 50000, 37500],
        ["Wushu Double Axes", "Melee", 75000, 56250]
      ],
      black: [
        ["Pangolin Scales", "Other", 127969, 144536],
        ["Tiger Bone Powder", "Other", 29123, 31547],
        ["LSD", "Drug", null, null],
        ["Ecstasy", "Drug", null, null],
        ["Opium", "Drug", 12727, 14466],
        ["Speed", "Drug", 5529, 6376],
        ["PCP", "Drug", null, null]
      ]
    },
    united_arab_emirates_dubai: {
      /* Dubai prints no overseas sell price on any row, so every sell is null. */
      general: [
        ["Camel Plushie", "Plushie", 14000, null],
        ["Gold Laptop", "Tool", 8000000000, null],
        ["Potassium Nitrate", "Material", 3750, null],
        ["Proda Sunglasses", "Clothing", 100000, null],
        ["Sports Shades", "Clothing", 10000, null],
        ["Sports Sneakers", "Enhancer", 14000000000, null],
        ["Tribulus Omanense", "Flower", 6000, null]
      ],
      arms: [
        ["Gold Plated AK-47", "Primary", 25000000000, null],
        ["Handbag", "Melee", 16000000000, null],
        ["Pink Mac-10", "Secondary", 23000000000, null]
      ],
      black: [
        ["Ambergris Lump", "Other Items", 335597, 363773],
        ["Natural Pearls", "Other Items", 98622, 99876],
        ["Opium", "Drug", null, null],
        ["Vicodin", "Drug", null, null]
      ]
    },
    south_africa_johannesburg: {
      general: [
        ["African Violet", "Flower", 2000, 1500],
        ["Afro Comb", "Other Items", 50000, 37500],
        ["Elephant Statue", "Other Items", 500, 375],
        ["Lion Plushie", "Plushie", 400, 300]
      ],
      arms: [
        ["Combat Boots", "Defensive", 2400000, 1800000],
        ["Combat Gloves", "Defensive", 2100000, 1575000],
        ["Combat Helmet", "Defensive", 3100000, 2325000],
        ["Combat Pants", "Defensive", 2950000, 2212500],
        ["Combat Vest", "Defensive", 3500000, 2625000],
        ["Knuckle Dusters", "Melee", 800, 600],
        ["Mag 7", "Primary", 60000, 45000],
        ["Smoke Grenade", "Temporary", 20000, 15000],
        ["Spear", "Melee", 600, 450],
        ["Vektor CR-21", "Primary", 7500, 5625]
      ],
      black: [
        ["Uncut Diamonds", "Other", 192118, 204875],
        ["Quartzite Point", "Artifact", 114601, 117615],
        ["Raw Ivory", "Other", 1946, 2013],
        ["LSD", "Drug", null, null],
        ["Opium", "Drug", 24297, 26648],
        ["PCP", "Drug", null, null],
        ["Shrooms", "Drug", null, null],
        ["Xanax", "Drug", 663000, 743137]
      ]
    }
  };

  var SHOP_IDS = ["general", "arms", "black"];
  var SHOP_NAMES = { general: "General Store", arms: "Arms Dealer", black: "Black Market" };
  var WEAPON_TYPES = ["Primary", "Secondary", "Melee", "Defensive", "Temporary"];
  var SELL_LIMIT = 100;
  var FLOOR_SHARE = 0.75;
  /* Ours: the Black Market pays 60% of its current price, the two fixed shops
     the 75% they print. */
  var BLACK_SHARE = 0.6;

  /* Ours: a destination shelf holds a rate, like a city counter. */
  var DEST_STOCK = {
    general: { cap: 6, ms: 20 * util.MIN },
    arms:    { cap: 3, ms: 45 * util.MIN },
    black:   { cap: 3, ms: 60 * util.MIN }
  };

  function slug(name) {
    return String(name).toLowerCase()
      .replace(/['\u2019.]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }

  var DEST_ROWS = {};
  var DEST_INDEX = {};
  (function buildGoods() {
    var destId, shop, i, row, out, raw;
    for (destId in GOODS) {
      if (!Object.prototype.hasOwnProperty.call(GOODS, destId)) continue;
      DEST_ROWS[destId] = {};
      DEST_INDEX[destId] = {};
      for (shop in GOODS[destId]) {
        if (!Object.prototype.hasOwnProperty.call(GOODS[destId], shop)) continue;
        out = [];
        DEST_INDEX[destId][shop] = {};
        for (i = 0; i < GOODS[destId][shop].length; i++) {
          raw = GOODS[destId][shop][i];
          row = { id: slug(raw[0]), name: raw[0], type: raw[1], shop: shop,
            dest: destId, buy: null, sell: null, min: null, max: null };
          if (shop === "black") { row.min = raw[2]; row.max = raw[3]; }
          else { row.buy = raw[2]; row.sell = raw[3]; }
          out.push(row);
          DEST_INDEX[destId][shop][row.id] = row;
        }
        DEST_ROWS[destId][shop] = out;
      }
    }
  })();

  function goodsFor(destId, shop) {
    var byShop = DEST_ROWS[destId];
    return (byShop && byShop[shop]) || [];
  }

  function goodsRow(destId, shop, itemId) {
    var byShop = DEST_INDEX[destId];
    if (!byShop) return null;
    var rows = byShop[shop];
    return (rows && rows[itemId]) || null;
  }

  function isWeaponRow(row) { return !!row && WEAPON_TYPES.indexOf(row.type) >= 0; }

  /* Ours: every row has a base price. A fixed shop's base is the wiki price it
     prints. The Black Market's base is the middle of its Min and Max, and a
     row whose pair is blank has no base, so it has no price at all. */
  function baseBuy(row) {
    if (!row) return null;
    if (row.shop === "black") {
      if (row.min == null || row.max == null) return null;
      return (row.min + row.max) / 2;
    }
    return row.buy == null ? null : row.buy;
  }

  /* Ours: the Black Market pays 60% of its current price, and Dubai prints no
     overseas sell price, so the 75% the other shops use fills the gap. */
  function baseSell(row) {
    if (!row) return null;
    if (row.shop === "black") {
      var middle = baseBuy(row);
      return middle == null ? null : middle * BLACK_SHARE;
    }
    if (row.sell != null) return row.sell;
    if (row.buy != null) return row.buy * FLOOR_SHARE;
    return null;
  }

  /* Ours: the old single quote of a Black Market row is the middle of its
     printed range. A blank pair quotes nothing. */
  function blackQuote(row) { return baseBuy(row); }

  function buyPriceOf(row) { return baseBuy(row); }
  function sellPriceOf(row) { return baseSell(row); }

  /* Ours: the band and the weights of the price rule. The wiki prints no
     percentage for a destination price, so every figure here is the city's
     own choice. */
  var PRICE_BAND = 0.10;      /* the price never leaves 10% either side of base */
  var PRICE_DRIFT = 0.04;     /* the day's roll, a share of the base */
  var PRICE_STOCK = 0.06;     /* a full shelf sits 6% under base, an empty one 6% over */
  var PRICE_PUSH = 0.01;      /* one trade moves the price 1% */
  var PRICE_PUSH_MAX = 0.06;  /* the push of the trades is capped */
  var PRICE_FADE = 0.5;       /* a new day fades half of the push */

  function dayKey(now) {
    var d = new Date(nowOf(now));
    return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) +
      "-" + ("0" + d.getUTCDate()).slice(-2);
  }

  /* Ours: the day's roll and the push of the trades since. The roll is drawn
     once a UTC day, the first time the row is priced that day, so the price
     of the day is the same for every look. */
  function priceState(s, row, now) {
    if (!s.destPrices) s.destPrices = {};
    var key = shelfKey(row.dest, row.shop);
    if (!s.destPrices[key]) s.destPrices[key] = {};
    var map = s.destPrices[key], day = dayKey(now), st = map[row.id];
    if (!st || typeof st !== "object") st = map[row.id] = { day: day, drift: rnd() * 2 - 1, push: 0 };
    if (st.day !== day) {
      st.day = day;
      st.drift = rnd() * 2 - 1;
      st.push = (typeof st.push === "number" ? st.push : 0) * PRICE_FADE;
    }
    if (typeof st.drift !== "number") st.drift = 0;
    if (typeof st.push !== "number") st.push = 0;
    return st;
  }

  /* Ours: the price at this moment. The stock pulls it up as it empties and
     down as it fills, the day's roll moves it once a day, and the push of the
     last trades is added. The answer never leaves the 10% band, and a Black
     Market row never leaves its printed Min and Max. */
  function priceNow(s, row, side, now) {
    var base = side === "sell" ? baseSell(row) : baseBuy(row);
    if (base == null) return null;
    var at = nowOf(now), st = priceState(s, row, at);
    var cap = (DEST_STOCK[row.shop] || DEST_STOCK.general).cap;
    var stock = destHave(s, shelfKey(row.dest, row.shop), row.shop, row.id);
    var ratio = cap > 0 ? util.clamp(stock / cap, 0, 1) : 1;
    var stockTerm = (0.5 - ratio) * 2;
    var push = util.clamp(st.push, -PRICE_PUSH_MAX, PRICE_PUSH_MAX);
    var share = util.clamp(PRICE_DRIFT * st.drift + PRICE_STOCK * stockTerm + push,
      -PRICE_BAND, PRICE_BAND);
    var price = Math.round(base * (1 + share));
    var low = Math.ceil(base * (1 - PRICE_BAND)), high = Math.floor(base * (1 + PRICE_BAND));
    if (low > high) low = high;
    price = util.clamp(price, low, high);
    /* Ours: the printed Min and Max bound the market's own price, not the
       60% it pays a player. */
    if (side !== "sell" && row.shop === "black" && row.min != null && row.max != null) {
      price = util.clamp(price, row.min, row.max);
    }
    return Math.max(1, price);
  }

  /* Ours: a trade moves the row's price at once. A buy pushes it up and a sell
     pushes it down, so the next customer sees the move. */
  function pricePush(s, row, up, now) {
    var st = priceState(s, row, nowOf(now));
    var step = up ? PRICE_PUSH : -PRICE_PUSH;
    st.push = util.clamp(st.push + step, -PRICE_PUSH_MAX, PRICE_PUSH_MAX);
    return st.push;
  }

  function shelfKey(destId, shop) { return destId + "/" + shop; }

  function shelfOf(s, key, shop, itemId) {
    if (!s.destShops) s.destShops = {};
    if (!s.destShops[key]) s.destShops[key] = {};
    var row = s.destShops[key], cfg = DEST_STOCK[shop] || DEST_STOCK.general;
    if (typeof row[itemId] !== "number") row[itemId] = cfg.cap;
    return row;
  }

  function destHave(s, key, shop, itemId) {
    return Math.floor(shelfOf(s, key, shop, itemId)[itemId] + 1e-9);
  }

  function destNextMs(s, key, shop, itemId) {
    var cfg = DEST_STOCK[shop] || DEST_STOCK.general;
    var cur = shelfOf(s, key, shop, itemId)[itemId], whole = Math.floor(cur + 1e-9);
    if (whole >= cfg.cap) return 0;
    return Math.max(0, Math.round((1 - (cur - whole)) * cfg.ms));
  }

  /* Stock builds up while the clock runs, the same way a city shelf does. */
  function restockDest(s, now) {
    now = nowOf(now);
    if (!s.destShopsAt) s.destShopsAt = now;
    var dt = util.clamp(now - s.destShopsAt, 0, 12 * util.HOUR);
    s.destShopsAt = now;
    if (!(dt > 0)) return;
    var destId, shop, i, row;
    for (destId in DEST_ROWS) {
      if (!Object.prototype.hasOwnProperty.call(DEST_ROWS, destId)) continue;
      for (i = 0; i < SHOP_IDS.length; i++) {
        shop = SHOP_IDS[i];
        var rows = DEST_ROWS[destId][shop], cfg = DEST_STOCK[shop], key = shelfKey(destId, shop);
        for (var j = 0; j < rows.length; j++) {
          row = shelfOf(s, key, shop, rows[j].id);
          if (row[rows[j].id] < cfg.cap) row[rows[j].id] = Math.min(cfg.cap, row[rows[j].id] + dt / cfg.ms);
        }
      }
    }
  }

  function tripSells(s) {
    var p = s.player;
    if (!p.travelSells || typeof p.travelSells !== "object" || Array.isArray(p.travelSells)) p.travelSells = {};
    return p.travelSells;
  }

  function bagRow(s, id) {
    var bag = bagOf(s), i;
    for (i = 0; i < bag.length; i++) if (bag[i].id === id) return bag[i];
    return null;
  }

  function bagAdd(s, id, qty) {
    var row = bagRow(s, id);
    if (row) { row.qty += qty; return row.qty; }
    bagOf(s).push({ id: id, qty: qty });
    return qty;
  }

  function bagTake(s, id, qty) {
    var bag = bagOf(s), i, row;
    for (i = 0; i < bag.length; i++) {
      if (bag[i].id !== id) continue;
      row = bag[i];
      if ((row.qty || 0) < qty) return false;
      row.qty -= qty;
      if (row.qty <= 0) bag.splice(i, 1);
      return true;
    }
    return false;
  }

  /* A player is abroad when the country of record is the destination and no
     leg is in the air. */
  function abroad(s, destId) {
    return !s.player.travel && countryOf(s) === destId;
  }

  /* ------------------------------------------------------------- buy abroad
     The purchase leaves the shelf and lands in the travel bag, so the bag's
     own capacity is the limit. */
  function buyAbroad(s, destId, shop, itemId, qty, now) {
    qty = Math.max(1, Math.floor(qty || 1));
    if (!destById(destId)) throw new util.Fail("There is no such destination.");
    if (SHOP_IDS.indexOf(shop) < 0) throw new util.Fail("There is no such shop.");
    var row = goodsRow(destId, shop, itemId);
    if (!row) throw new util.Fail("That shop does not sell that.");
    if (!abroad(s, destId)) throw new util.Fail("You are not in that country.");
    var unit = priceNow(s, row, "buy", now);
    if (unit == null) throw new util.Fail("That price is not published.");
    if (bannedItem(itemId)) throw new util.Fail("You cannot take that on a flight.");
    var key = shelfKey(destId, shop), stocked = destHave(s, key, shop, itemId);
    if (stocked < 1) throw new util.Fail("That shop is out of stock.");
    if (qty > stocked) qty = stocked;
    var room = capacity(s, now) - bagCount(s);
    if (room <= 0) throw new util.Fail("Your travel inventory is full.");
    if (qty > room) qty = room;
    var total = unit * qty;
    if ((s.player.cash || 0) < total) throw new util.Fail("Not enough cash.");
    s.player.cash -= total;
    shelfOf(s, key, shop, itemId)[itemId] = Math.max(0, stocked - qty);
    pricePush(s, row, true, now);
    bagAdd(s, itemId, qty);
    /* Ours: a souvenir counts towards the Souvenir honour. */
    if (/souvenir/i.test(row.type || "") || /souvenir/i.test(row.name || "")) noteSouvenir(s, qty);
    return { ok: true, dest: destId, shop: shop, item: itemId, name: row.name,
      qty: qty, unit: unit, total: total, left: destHave(s, key, shop, itemId),
      slots: bagCount(s) };
  }

  /* ------------------------------------------------------------ sell abroad
     Ours: the Black Market pays 60% of its current price, the General Store
     and the Arms Dealer the 75% they print. A weapon or an armour is limited
     to 100 an item in one trip. */
  function sellAbroad(s, destId, shop, itemId, qty, now) {
    qty = Math.max(1, Math.floor(qty || 1));
    if (!destById(destId)) throw new util.Fail("There is no such destination.");
    if (SHOP_IDS.indexOf(shop) < 0) throw new util.Fail("There is no such shop.");
    var row = goodsRow(destId, shop, itemId);
    if (!row) throw new util.Fail("That shop does not buy that.");
    if (!abroad(s, destId)) throw new util.Fail("You are not in that country.");
    var unit = priceNow(s, row, "sell", now);
    if (unit == null) throw new util.Fail("That price is not published.");
    var carried = bagRow(s, itemId);
    var have = carried ? carried.qty : 0;
    if (have < qty) throw new util.Fail("You are not carrying that many.");
    var sells = tripSells(s), key = destId + ":" + itemId;
    if (isWeaponRow(row)) {
      var done = sells[key] || 0;
      if (done >= SELL_LIMIT) throw new util.Fail("That shop has bought all your " + row.name + " this trip.");
      if (done + qty > SELL_LIMIT) qty = SELL_LIMIT - done;
    }
    var gross = unit * qty;
    bagTake(s, itemId, qty);
    s.player.cash = (s.player.cash || 0) + gross;
    if (isWeaponRow(row)) sells[key] = (sells[key] || 0) + qty;
    var cfg = DEST_STOCK[shop] || DEST_STOCK.general, shelf = shelfOf(s, shelfKey(destId, shop), shop, itemId);
    shelf[itemId] = Math.min(cfg.cap, shelf[itemId] + qty);
    pricePush(s, row, false, now);
    return { ok: true, dest: destId, shop: shop, item: itemId, name: row.name,
      qty: qty, unit: unit, gross: gross, stock: destHave(s, shelfKey(destId, shop), shop, itemId),
      limit: isWeaponRow(row) ? SELL_LIMIT : null };
  }

  /* --------------------------------------------------------- Cayman banking */
  var CAYMAN_MIN = 100;
  var CAYMAN_RATE = 0.005;
  /* Ours: a feature is used in the country it belongs to. Interest is the
     exception: it is paid wherever the player stands on the first of a month. */
  var CAYMAN_ID = "cayman_islands_george_town";
  var MEXICO_ID = "mexico_ciudad_juarez";
  var SWISS_ID = "switzerland_zurich";
  var CHINA_ID = "china_beijing";
  var CAYMAN_BRANCH = 1.25;
  var CAYMAN_RIG = 1.10;

  function monthKey(now) {
    var d = new Date(nowOf(now));
    return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2);
  }

  function cayman(s) {
    var p = s.player;
    if (!p.cayman || typeof p.cayman !== "object") {
      p.cayman = { balance: 0, low: 0, month: monthKey(), paid: 0 };
    }
    if (typeof p.cayman.balance !== "number") p.cayman.balance = 0;
    if (typeof p.cayman.low !== "number") p.cayman.low = 0;
    if (!p.cayman.month) p.cayman.month = monthKey();
    return p.cayman;
  }

  function hasExcursion(s) {
    var f = s.faction, list = (f && f.branches) || [], i;
    for (i = 0; i < list.length; i++) if (list[i] && list[i].id === "excursion") return true;
    return false;
  }

  function caymanRate(s) {
    var rate = CAYMAN_RATE;
    if (hasExcursion(s)) rate *= CAYMAN_BRANCH;
    if (companyStars(s, "oil_rig") >= 7) rate *= CAYMAN_RIG;
    return rate;
  }

  function halfUp(v) { return Math.floor(v + 0.5); }

  /* The lowest balance of the month earns the interest, paid when the month
     turns. The lowest balance then starts again from what is in the account. */
  function caymanTick(s, now) {
    var at = nowOf(now), acc = cayman(s), key = monthKey(at), guard = 0;
    while (acc.month !== key && guard++ < 240) {
      var pay = halfUp(acc.low * caymanRate(s));
      acc.balance += pay;
      acc.paid = (acc.paid || 0) + pay;
      acc.low = acc.balance;
      var mk = acc.month.split("-"), y = parseInt(mk[0], 10), m = parseInt(mk[1], 10);
      m += 1;
      if (m > 12) { m = 1; y += 1; }
      acc.month = y + "-" + ("0" + m).slice(-2);
    }
    return acc;
  }

  function caymanDeposit(s, amount, now) {
    if (!abroad(s, CAYMAN_ID)) throw new util.Fail("You are not in Cayman.");
    amount = Math.floor(amount);
    if (!(amount >= CAYMAN_MIN)) throw new util.Fail("The smallest deposit is $100.");
    if ((s.player.cash || 0) < amount) throw new util.Fail("Not enough cash.");
    caymanTick(s, now);
    var acc = cayman(s);
    s.player.cash -= amount;
    acc.balance += amount;
    if (acc.low > acc.balance) acc.low = acc.balance;
    return { ok: true, balance: acc.balance, low: acc.low, month: acc.month };
  }

  function caymanWithdraw(s, amount, now) {
    if (!abroad(s, CAYMAN_ID)) throw new util.Fail("You are not in Cayman.");
    amount = Math.floor(amount);
    var acc = cayman(s);
    caymanTick(s, now);
    if (!(amount > 0)) throw new util.Fail("There is nothing to withdraw.");
    if (amount > acc.balance) throw new util.Fail("You do not have that much offshore.");
    acc.balance -= amount;
    s.player.cash = (s.player.cash || 0) + amount;
    acc.low = Math.min(acc.low, acc.balance);
    return { ok: true, balance: acc.balance, low: acc.low };
  }

  /* ------------------------------------------------------ Switzerland rehab */
  var REHAB_COST = 250000;
  var REHAB_CUT = 0.25;
  var REHAB_FADE = 0.8;

  function addictionTotal(s) {
    var map = s.player.addiction || {}, total = 0, k;
    for (k in map) if (Object.prototype.hasOwnProperty.call(map, k)) total += Math.max(0, map[k] || 0);
    return total;
  }

  function rehab(s, now) {
    var p = s.player;
    if (!abroad(s, SWISS_ID)) throw new util.Fail("You are not in Switzerland.");
    if (!(addictionTotal(s) > 0)) throw new util.Fail("You are not addicted to anything.");
    if ((p.cash || 0) < REHAB_COST) throw new util.Fail("Not enough cash for the rehabilitation centre.");
    p.cash -= REHAB_COST;
    p.rehab = p.rehab || { visits: 0 };
    var share = REHAB_CUT * Math.pow(REHAB_FADE, p.rehab.visits || 0);
    var map = p.addiction || {}, k, cut, removed = 0;
    for (k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      cut = Math.min(map[k] || 0, Math.max(1, halfUp((map[k] || 0) * share)));
      if (cut > 0) { map[k] = (map[k] || 0) - cut; removed += cut; }
      if (map[k] <= 0) delete map[k];
    }
    p.rehab.visits = (p.rehab.visits || 0) + 1;
    /* The bar is refilled, and no drug clock and no overdose is touched. */
    var base = RC.clock && typeof RC.clock.happyBase === "function" ? RC.clock.happyBase(s) : (p.happiness || 0);
    if ((p.happiness || 0) < base) p.happiness = base;
    return { ok: true, cost: REHAB_COST, removed: removed, addiction: addictionTotal(s),
      visits: p.rehab.visits, cut: share, happiness: p.happiness };
  }

  /* --------------------------------------------------------- China fortune */
  var FORTUNE_COST = 75000;
  var XP_BASE = 80;
  var XP_POWER = 1.55;

  function xpForLevel(level) { return Math.round(XP_BASE * Math.pow(level || 1, XP_POWER)); }

  function isLevelHolder(s) {
    var p = s.player;
    if (p.levelHolder === true) return true;
    return (p.level || 1) >= 100;
  }

  function fortuneTeller(s) {
    var p = s.player;
    if (!abroad(s, CHINA_ID)) throw new util.Fail("You are not in China.");
    if ((p.cash || 0) < FORTUNE_COST) throw new util.Fail("Not enough cash for the fortune teller.");
    p.cash -= FORTUNE_COST;
    var need = xpForLevel(p.level || 1), have = Math.max(0, p.xp || 0);
    var percent = isLevelHolder(s) ? 100 : Math.min(100, Math.round((have / need) * 100));
    return { ok: true, cost: FORTUNE_COST, level: p.level || 1, xp: have, needed: need, percent: percent };
  }

  /* ------------------------------------------------------- South Africa hunt */
  var HUNT_COST = 500;
  var HUNT_ENERGY = 10;
  var HUNT_SKILL_MAX = 100;
  var HUNT_GAIN_A = 0.50184;
  var HUNT_GAIN_B = 0.92779;
  var HUNT_WAREHOUSE_CUT = 0.2;
  var HUNT_TIGER_MULT = 5;
  var HONOR_AT = [50, 75, 100];
  var HUNT_COUNTRY = "south_africa_johannesburg";

  /* The Hunting page's animals, by session. Event animals are on the page with
     their own minimum skill, and two of them print no minimum. */
  var HUNT_ANIMALS = {
    beginner: [
      { name: "Buffalo", price: 250 },
      { name: "Zebra", price: 350 },
      { name: "Baboon", price: 500 },
      { name: "Warthog", price: 400 }
    ],
    standard: [
      { name: "Buffalo", price: 250 },
      { name: "Zebra", price: 350 },
      { name: "Baboon", price: 500 },
      { name: "Warthog", price: 400 },
      { name: "Giraffe", price: 1000 },
      { name: "Cheetah", price: 2000 },
      { name: "Hippo", price: 3000 },
      { name: "Leopard", price: 2500 }
    ],
    advanced: [
      { name: "Buffalo", price: 250 },
      { name: "Zebra", price: 350 },
      { name: "Baboon", price: 500 },
      { name: "Warthog", price: 400 },
      { name: "Giraffe", price: 1500 },
      { name: "Hippo", price: 4500 },
      { name: "Lion", price: 5000 },
      { name: "Rhino", price: 8500 },
      { name: "Elephant", price: 12000 },
      { name: "Hyena", price: 3000 },
      { name: "Gorilla", price: 4500 },
      { name: "Tiger", price: 20000 }
    ]
  };

  var TIGER_DAY_ANIMALS = [
    { name: "Addax", price: 850000, min: 13 },
    { name: "White Tiger", price: 5000000, min: 22 },
    { name: "Pangolin", price: 1400000 },
    { name: "Cape Vulture", price: 2800000 }
  ];

  function hunter(s) {
    var p = s.player;
    if (!p.hunting || typeof p.hunting !== "object") p.hunting = { skill: 1, sessions: 0 };
    if (typeof p.hunting.skill !== "number") p.hunting.skill = 1;
    if (typeof p.hunting.sessions !== "number") p.hunting.sessions = 0;
    return p.hunting;
  }

  function isTigerDay(now) {
    var d = new Date(nowOf(now));
    return d.getUTCMonth() === 6 && d.getUTCDate() === 29;
  }

  /* The page's exponential fall, fitted to its two printed points. */
  function huntGain(skill) {
    var S = Math.max(0, Math.min(HUNT_SKILL_MAX, skill || 0));
    if (S >= HUNT_SKILL_MAX) return 0;
    return Math.min(HUNT_SKILL_MAX - S, HUNT_GAIN_A * Math.pow(HUNT_GAIN_B, S));
  }

  function huntEnergy(s) {
    return companyStars(s, "meat_warehouse") >= 7 ? HUNT_ENERGY * (1 - HUNT_WAREHOUSE_CUT) : HUNT_ENERGY;
  }

  function huntAnimals(section, skill, tigerDay) {
    var out = [], list = HUNT_ANIMALS[section] || [], i;
    for (i = 0; i < list.length; i++) out.push(list[i]);
    if (tigerDay) {
      for (i = 0; i < TIGER_DAY_ANIMALS.length; i++) {
        if (TIGER_DAY_ANIMALS[i].min == null || skill >= TIGER_DAY_ANIMALS[i].min) out.push(TIGER_DAY_ANIMALS[i]);
      }
    }
    return out;
  }

  function hunt(s, session, now) {
    var p = s.player, at = nowOf(now);
    session = HUNT_ANIMALS[session] ? session : "beginner";
    if (!abroad(s, HUNT_COUNTRY)) throw new util.Fail("You are not in South Africa.");
    var energy = huntEnergy(s), h = hunter(s);
    if ((p.energy || 0) < energy) throw new util.Fail("Not enough energy for a hunting session.");
    if ((p.cash || 0) < HUNT_COST) throw new util.Fail("Not enough cash for a hunting session.");
    p.energy -= energy;
    p.cash -= HUNT_COST;
    /* M23: World Tiger Day multiplies the session's skill gain. */
    var tigerDay = isTigerDay(at) || (RC.events ? RC.events.eventMult(s, "hunting", at) > 1 : false);
    var gain = h.sessions === 0 ? Math.min(1, HUNT_SKILL_MAX - h.skill) : huntGain(h.skill);
    if (tigerDay) gain = gain * (RC.events ? RC.events.eventMult(s, "hunting", at) : HUNT_TIGER_MULT);
    gain = Math.min(gain, HUNT_SKILL_MAX - h.skill);
    h.skill = Math.min(HUNT_SKILL_MAX, h.skill + gain);
    h.sessions += 1;
    /* Ours: more skill brings more animals, from one to five a session. */
    var kills = Math.min(5, 1 + Math.floor(h.skill / 25));
    var pool = huntAnimals(session, h.skill, tigerDay), taken = [], money = 0, i, pick;
    for (i = 0; i < kills; i++) {
      pick = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
      taken.push(pick.name);
      money += pick.price;
    }
    p.cash += money;
    p.hunting = h;
    p.awards = Array.isArray(p.awards) ? p.awards : [];
    var earned = [];
    for (i = 0; i < HONOR_AT.length; i++) {
      var key = "hunting_" + HONOR_AT[i];
      if (h.skill >= HONOR_AT[i] && p.awards.indexOf(key) < 0) { p.awards.push(key); earned.push(key); }
    }
    return { ok: true, session: session, energy: energy, cost: HUNT_COST, gain: gain,
      skill: h.skill, animals: taken, earned: money, honors: earned, tigerDay: tigerDay };
  }

  /* ======================================================= away from home
     Everything below reads the country the player stands in. `isAway` is the
     plain question: a country of record that is not Torn and no leg in the air.
     It is not the Destinations table, because a player may stand in a country
     the table does not sell a ticket to. */

  function isAway(s) { return !s.player.travel && countryOf(s) !== "Torn"; }

  function countryOfActor(t) {
    if (!t) return "Torn";
    if (t.player) return countryOf(t);
    return t.country || "Torn";
  }

  function actorCash(t) { return (t && t.player ? t.player.cash : t.cash) || 0; }

  /* --------------------------------------------- the attack list by country
     Ours: a fight is a local thing. A player can hit only a player in the same
     country, and a player with no action for 168 hours is hiding out. A mission
     target still shows, at the top of the list, and is marked. */
  function lastActionOf(t) {
    var p = t && t.player ? t.player : t;
    if (!p) return 0;
    return Math.max(p.lastActionAt || 0, p.lastSeenAt || 0);
  }

  function hidingOut(t, now) {
    var last = lastActionOf(t);
    if (!(last > 0)) return false;
    return nowOf(now) - last > HIDING_AFTER;
  }

  function isMissionTarget(s, t) {
    if (!t) return false;
    if (t.missionTarget === true) return true;
    var list = s.player.missionTargets;
    return !!(Array.isArray(list) && list.indexOf(t.id) >= 0);
  }

  function sameCountry(s, t) {
    if (!t) return false;
    if (s.player.travel) return false;
    var there = t.player ? t.player.travel : t.travel;
    if (there) return false;
    return countryOf(s) === countryOfActor(t);
  }

  function canAttack(s, target, now) {
    if (!target) throw new util.Fail("There is no such player.");
    if (!sameCountry(s, target)) throw new util.Fail("You can only attack a player in the same country.");
    if (hidingOut(target, now) && !isMissionTarget(s, target)) {
      throw new util.Fail("That player is hiding out.");
    }
    return true;
  }

  /* The list the attack screen shows: only the players in this country, with
     the mission targets first and marked. */
  function attackList(s, rows, now) {
    var out = [], missions = [], i, t, mission, hiding;
    rows = rows || [];
    for (i = 0; i < rows.length; i++) {
      t = rows[i];
      if (!t || !sameCountry(s, t)) continue;
      mission = isMissionTarget(s, t);
      hiding = hidingOut(t, now);
      if (hiding && !mission) continue;
      var row = { id: t.id, name: t.name || t.id, country: countryOfActor(t),
        missionTarget: mission, hiding: hiding };
      if (mission) missions.push(row); else out.push(row);
    }
    return missions.concat(out);
  }

  /* ------------------------------------------------ the gear on the plane
     Torn: abroad, a weapon or an armour must be in the travel bag to be used.
     The bag is the only kit the player has with them. */
  function bagGear(s, type) {
    var bag = bagOf(s), out = [], i, row, item;
    for (i = 0; i < bag.length; i++) {
      row = goodsRowByItem(bag[i].id);
      item = itemRow(bag[i].id);
      var rowType = row ? row.type : (item && item.type);
      if (rowType === type) out.push(bag[i].id);
    }
    return out;
  }

  function itemRow(id) {
    if (RC.items && typeof RC.items.itemById === "function") return RC.items.itemById(id);
    return null;
  }

  /* An id may sit in a shop table of any destination; the first row of that id
     carries its family. */
  function goodsRowByItem(id) {
    var destId, shop, i, rows;
    for (destId in DEST_INDEX) {
      if (!Object.prototype.hasOwnProperty.call(DEST_INDEX, destId)) continue;
      for (shop in DEST_INDEX[destId]) {
        if (!Object.prototype.hasOwnProperty.call(DEST_INDEX[destId], shop)) continue;
        rows = DEST_INDEX[destId][shop];
        if (rows[id]) return rows[id];
      }
    }
    return null;
  }

  function bagWeapon(s) { return bagGear(s, "Primary")[0] || bagGear(s, "Secondary")[0] || bagGear(s, "Melee")[0] || null; }
  function bagArmour(s) { return bagGear(s, "Defensive")[0] || null; }

  /* The kit a fight may use. At home it is the equipped set; abroad it is what
     the bag holds, and nothing else. */
  function fightGear(s) {
    if (!isAway(s)) return { abroad: false, weapon: s.player.equipped && s.player.equipped.weapon || null, armour: null };
    return { abroad: true, weapon: bagWeapon(s), armour: bagArmour(s) };
  }

  /* -------------------------------------------- what the bag cannot do abroad
     Ours: the laptop, the CD, the toilet paper, the stink bomb and the dog poop
     are not used abroad. A supply pack opens abroad only if it is one of the
     three the page names. */
  function blockedAbroad(id) {
    var key = String(id == null ? "" : id).toLowerCase();
    return BLOCKED_ABROAD.indexOf(key) >= 0;
  }

  function canUseAbroad(s, id) {
    if (!isAway(s)) return true;
    if (blockedAbroad(id)) return false;
    return !!bagRow(s, id);
  }

  function openPackAbroad(s, id) {
    if (!isAway(s)) return { ok: true, abroad: false };
    if (PACKS_ABROAD.indexOf(String(id || "").toLowerCase()) < 0) {
      throw new util.Fail("That supply pack does not open abroad.");
    }
    if (!bagRow(s, id)) throw new util.Fail("You are not carrying that pack.");
    return { ok: true, abroad: true, pack: id };
  }

  /* ------------------------------------------------- the hospital abroad
     Ours: abroad a patient waits, is revived, uses medicine from the bag, or a
     player in the same country sends medicine. The city has no ward abroad, so
     the four choices are reported here and the three the player drives are the
     actions. */
  function hospitalAbroad(s, now) {
    var at = nowOf(now), until = s.player.hospitalUntil || 0;
    if (!isAway(s) || until <= at) return null;
    var bag = bagOf(s), meds = [], i, item;
    for (i = 0; i < bag.length; i++) {
      item = itemRow(bag[i].id);
      if (item && item.type === "medical") meds.push(bag[i].id);
    }
    return { until: until, waitMs: until - at, revive: true, medicine: meds, gift: true };
  }

  function reviveAbroad(s, now) {
    var at = nowOf(now);
    if (!isAway(s)) throw new util.Fail("You are not abroad.");
    if (!((s.player.hospitalUntil || 0) > at)) throw new util.Fail("You are not in hospital.");
    s.player.hospitalUntil = 0;
    return { ok: true, revived: true, cash: s.player.cash || 0 };
  }

  function medicineCut(s, id) {
    var item = itemRow(id);
    if (!item || item.type !== "medical") throw new util.Fail("That is not medicine.");
    return (item.minutes || 0) * util.MIN;
  }

  function useMedicineAbroad(s, id, now) {
    var at = nowOf(now);
    if (!isAway(s)) throw new util.Fail("You are not abroad.");
    if (!((s.player.hospitalUntil || 0) > at)) throw new util.Fail("You are not in hospital.");
    if (!bagRow(s, id)) throw new util.Fail("You are not carrying that medicine.");
    var cut = medicineCut(s, id);
    bagTake(s, id, 1);
    s.player.hospitalUntil = Math.max(at, s.player.hospitalUntil - cut);
    return { ok: true, item: id, cutMs: cut, until: s.player.hospitalUntil };
  }

  function sendMedicine(s, to, id, now) {
    var at = nowOf(now);
    if (!to) throw new util.Fail("There is no such player.");
    if (!isAway(s)) throw new util.Fail("You are not abroad.");
    if (countryOf(s) !== countryOfActor(to)) throw new util.Fail("That player is not in your country.");
    var patient = to.player || to;
    if (!((patient.hospitalUntil || 0) > at)) throw new util.Fail("That player is not in hospital.");
    if (!bagRow(s, id)) throw new util.Fail("You are not carrying that medicine.");
    var cut = medicineCut(s, id);
    bagTake(s, id, 1);
    patient.hospitalUntil = Math.max(at, (patient.hospitalUntil || 0) - cut);
    return { ok: true, to: to.id || null, item: id, cutMs: cut };
  }

  /* ------------------------------------- items and cash to a player abroad
     Ours: two players in the same country send each other items and cash. The
     receiver needs the room in the bag. */
  function sendAbroad(s, to, opts, now) {
    opts = opts || {};
    if (!to) throw new util.Fail("There is no such player.");
    if (s.player.travel) throw new util.Fail("You are in the air.");
    if (countryOf(s) !== countryOfActor(to)) throw new util.Fail("That player is not in your country.");
    var out = { ok: true, cash: 0, item: null, qty: 0 };
    if (opts.cash != null) {
      var amount = Math.floor(opts.cash);
      if (!(amount > 0)) throw new util.Fail("There is nothing to send.");
      if ((s.player.cash || 0) < amount) throw new util.Fail("Not enough cash.");
      s.player.cash -= amount;
      var theirs = to.player || to;
      theirs.cash = (theirs.cash || 0) + amount;
      out.cash = amount;
    }
    if (opts.item) {
      var qty = Math.max(1, Math.floor(opts.qty || 1)), carried = bagRow(s, opts.item);
      if (!carried || carried.qty < qty) throw new util.Fail("You are not carrying that many.");
      var box = { player: to.player || to };
      var room = capacity(box, now) - bagCount(box);
      if (room <= 0) throw new util.Fail("That player has no room for it.");
      if (qty > room) qty = room;
      bagTake(s, opts.item, qty);
      bagAdd(box, opts.item, qty);
      out.item = opts.item;
      out.qty = qty;
    }
    return out;
  }

  /* ------------------------------------------------ trading between players
     Ours: every item in the city trades between players, not only the drugs
     and the contraband. A trade happens in the Item Market or in the player's
     own Bazaar, and a direct gift carries any item between two players in the
     same country (sendAbroad above). */
  var TRADE_PLACES = { item_market: "Item Market", bazaar: "Bazaar" };

  function tradePlace(place) {
    var id = String(place || "").toLowerCase().replace(/[\s-]+/g, "_");
    if (id === "market") id = "item_market";
    if (!TRADE_PLACES[id]) throw new util.Fail("You can trade only in the item market or the bazaar.");
    return id;
  }

  /* Ours: no family is left out. A destination row or a city item trades; only
     an id the city does not know is refused. */
  function tradeableItem(id) {
    var row = goodsRowByItem(id);
    if (row) return row;
    return itemRow(id);
  }

  function playerTrade(s, place, itemId, qty, unitPrice, now) {
    var where = tradePlace(place);
    var row = tradeableItem(itemId);
    if (!row) throw new util.Fail("No player trades that item.");
    qty = Math.max(1, Math.floor(qty || 1));
    if (!(RC.items.invCount(s, itemId) >= qty)) throw new util.Fail("You do not have that many.");
    if (where === "bazaar" && !s.player.bazaar) throw new util.Fail("You do not own a bazaar.");
    var price = Math.max(1, Math.floor(unitPrice || row.buy || row.price || 1));
    RC.items.invTake(s, itemId, qty);
    if (!Array.isArray(s.listings)) s.listings = [];
    var listing = {
      listingId: RC.env.newId("l"), sellerId: s.player.id, sellerName: s.player.name,
      itemId: itemId, qty: qty, unitPrice: price, place: where, mine: true,
      at: nowOf(now), sellsAt: 0
    };
    s.listings.push(listing);
    return { ok: true, listingId: listing.listingId, place: where, placeName: TRADE_PLACES[where],
      item: itemId, name: row.name, qty: qty, unitPrice: price, total: price * qty };
  }

  /* ------------------------------------------------------- the travel awards
     Ours: Torn's travel honours, read from six counters on the player. */
  function travelStats(s) {
    var p = s.player, st = p.travelStats;
    if (!st || typeof st !== "object") st = p.travelStats = {};
    var keys = ["flights", "mexico", "airMs", "imported", "souvenirs", "abroadAttacks"], i;
    for (i = 0; i < keys.length; i++) if (typeof st[keys[i]] !== "number") st[keys[i]] = 0;
    return st;
  }

  var TRAVEL_AWARDS = [
    { id: "mile_high_club", name: "Mile High Club", of: "flights", need: AWARD_MILE_HIGH },
    { id: "cascado", name: "Cascado", of: "mexico", need: AWARD_CASCADO },
    { id: "tourist", name: "Tourist", of: "airMs", need: AWARD_TOURIST_MS },
    { id: "mule", name: "Mule", of: "imported", need: AWARD_MULE },
    { id: "souvenir", name: "Souvenir", of: "souvenirs", need: 1 },
    { id: "international", name: "International", of: "abroadAttacks", need: AWARD_INTERNATIONAL }
  ];

  function checkTravelAwards(s) {
    var p = s.player, st = travelStats(s), earned = [], i, a;
    p.awards = Array.isArray(p.awards) ? p.awards : [];
    for (i = 0; i < TRAVEL_AWARDS.length; i++) {
      a = TRAVEL_AWARDS[i];
      if (st[a.of] < a.need) continue;
      if (p.awards.indexOf(a.id) >= 0) continue;
      p.awards.push(a.id);
      earned.push(a.id);
    }
    return earned;
  }

  function noteFlight(s, destId, mins) {
    var st = travelStats(s);
    st.flights += 1;
    st.airMs += Math.max(0, Math.round((mins || 0) * util.MIN));
    if (destId === MEXICO_ID) st.mexico += 1;
    return checkTravelAwards(s);
  }

  function noteSouvenir(s, qty) {
    travelStats(s).souvenirs += Math.max(1, qty || 1);
    return checkTravelAwards(s);
  }

  function noteImported(s, qty) {
    if (!(qty > 0)) return [];
    travelStats(s).imported += qty;
    return checkTravelAwards(s);
  }

  /* A fight abroad counts towards International. */
  function noteAttackAbroad(s) {
    if (!isAway(s)) return [];
    travelStats(s).abroadAttacks += 1;
    return checkTravelAwards(s);
  }

  /* Torn: the clothing worn takes no slot, so the bag never carries it. */
  function wornList(s) {
    var p = s.player;
    if (!Array.isArray(p.worn)) p.worn = [];
    return p.worn;
  }

  function isWorn(s, id) { return wornList(s).indexOf(id) >= 0; }

  RC.clock.onTick(function (s, dt, now) {
    restockDest(s, now);
    caymanTick(s, now);
  });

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

  /* Torn: the WLT benefit is the stock market's WLT block. The flag is kept for
     an old save, and the exchange is asked while a block is held (M22). */
  function hasWlt(s) {
    if (s.player.wlt === true || !!(s.player.benefits && s.player.benefits.wlt)) return true;
    return !!(RC.exchange && RC.exchange.bonus(s, "WLT") > 0);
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
    /* M23: Tourism Day doubles the plain room; the company slots stay as they
       are, as the travel page prints. */
    var tourism = RC.events ? RC.events.eventMult(s, "travelCapacity", at) > 1 : isTourismDay(at);
    var total = (tourism ? plain * 2 : plain) + flowers + plushies;
    return Math.min(total, tourism ? TOURISM_CAPACITY : CAPACITY_CAP);
  }

  /* ------------------------------------------------------------- the items */

  /* A bag belongs to the leg in the air, and to the player once the leg has
     landed: s.player.travelBag holds it abroad so a shop can be used there. */
  function bagOf(s) {
    var t = s.player.travel;
    if (t) {
      if (!Array.isArray(t.bag)) t.bag = [];
      return t.bag;
    }
    if (!Array.isArray(s.player.travelBag)) s.player.travelBag = [];
    return s.player.travelBag;
  }

  /* Ours: the count is the bag's own items. The piece the player wears is in
     the bag and is skipped, one piece per worn id. */
  function bagCount(s) {
    var bag = bagOf(s), n = 0, i, q;
    for (i = 0; i < bag.length; i++) {
      q = Math.max(0, bag[i].qty || 0);
      if (q > 0 && isWorn(s, bag[i].id)) q -= 1;
      n += q;
    }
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
    /* Torn: the clothing worn takes no slot, so it never needs room. */
    var worn = isWorn(s, id);
    if (!worn && bannedItem(id)) throw new util.Fail("You cannot take that on a flight.");
    var room = capacity(s, now, speed) - bagCount(s);
    /* Ours: one worn piece goes in with no slot, but only if the bag does not
       hold it yet. The count already skips it once it is there. */
    if (worn && !bagRow(s, id)) room += 1;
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
  function timedMinutes(dest, speed, s) {
    var base = flightMinutes(dest, speed);
    var factor = 1 + (rnd() * 2 - 1) * VARIANCE;
    if (s) factor *= 1 + watchlistSlow(s);
    return Math.max(1, Math.round(base * factor));
  }

  function countryOf(s) { return s.player.country || "Torn"; }

  /* WLT flights are free and private. A Business Class seat always needs one
     ticket, bought or otherwise: no company makes the seat free. */
  function priceOf(s, dest, speed) {
    if (speed === "wlt") return { cost: 0, ticket: false, label: "Private" };
    /* Ours: an airstrip with a pilot on it flies free. */
    if (speed === "airstrip" && airstripFree(s)) return { cost: 0, ticket: false, label: "Private" };
    var ticket = false;
    if (speed === "business") {
      if (!RC.items || typeof RC.items.invCount !== "function" || RC.items.invCount(s, TICKET_ID) < 1) {
        throw new util.Fail("Business Class needs a Business Class Ticket.");
      }
      ticket = true;
    }
    return { cost: flightCost(dest), ticket: ticket, label: speed === "business" ? "Business Class" : "Standard" };
  }

  /* -------------------------------------------------- the airstrip and pilot
     Ours: an airstrip with a pilot on it flies free, both legs. The wiki says
     nothing about a pilot, and the city has no staff system for a property, so
     the pilot is a flag on the house that owns the airstrip. */
  function residenceRow(s) {
    var rows = ownedRows(s), home = s.player.residence, i;
    for (i = 0; i < rows.length; i++) {
      if (home != null && rows[i] && rows[i].propertyId !== home) continue;
      if (upgradeNames(rows[i]).indexOf(AIRSTRIP_ID) >= 0) return rows[i];
    }
    return null;
  }

  function hasPilot(s) {
    var row = residenceRow(s);
    if (row) {
      if (row.pilot === true) return true;
      if (row.staff && row.staff.pilot) return true;
      if (upgradeNames(row).indexOf(PILOT_ID) >= 0) return true;
    }
    return s.player.pilot === true;
  }

  /* Ours: the pilot is hired on the airstrip itself and costs nothing here; the
     city has no wage for a member of staff. */
  function setPilot(s, on) {
    var row = residenceRow(s);
    if (!row && !hasAirstrip(s)) throw new util.Fail("You have no airstrip to staff.");
    if (on === false) {
      if (row) { delete row.pilot; if (row.staff) delete row.staff.pilot; }
      s.player.pilot = false;
      return { ok: true, pilot: false };
    }
    if (row) row.pilot = true; else s.player.pilot = true;
    return { ok: true, pilot: true, free: airstripFree(s) };
  }

  function airstripFree(s) { return hasAirstrip(s) && hasPilot(s); }

  /* ---------------------------------------------------------- the watchlist
     Ours: a Detective Agency watchlist slows a flight. The wiki prints the
     watchlist but no slowdown, so the 25% here is the city's own figure. */
  function hasWatchlist(s) {
    if (s.player.watchlist === true) return true;
    return companyStars(s, "detective_agency") >= 1;
  }

  function watchlistSlow(s) { return hasWatchlist(s) ? WATCHLIST_SLOW : 0; }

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
    /* M21: a player in a race stays in the city. The racing module owns the
       rule, so this path only asks it. */
    if (RC.racing && typeof RC.racing.canTravel === "function" && !RC.racing.canTravel(s)) {
      throw new util.Fail("You cannot travel during a race.");
    }
    if ((s.player.level || 1) < MIN_LEVEL) throw new util.Fail("You are too new to fly.");
    speed = SPEEDS[speed] ? speed : "standard";
    if (speed === "airstrip" && !hasAirstrip(s)) {
      throw new util.Fail("That flight needs an airstrip on your property.");
    }
    var deal = priceOf(s, dest, speed);
    if ((s.player.cash || 0) < deal.cost) throw new util.Fail("Not enough cash for that flight.");
    if (deal.ticket) RC.items.invTake(s, TICKET_ID, 1);
    s.player.cash -= deal.cost;
    var mins = timedMinutes(dest, speed, s);
    s.player.travel = {
      to: id,
      speed: speed,
      direction: "out",
      label: deal.label,
      ticket: deal.ticket,
      landsAt: at + mins * util.MIN,
      from: countryOf(s),
      bag: Array.isArray(s.player.travelBag) ? s.player.travelBag : []
    };
    s.player.travelBag = [];
    s.player.travelSells = {};
    s.player.lastActionAt = at;
    noteFlight(s, id, mins);
    /* M23: the flight is an event in the player's own log. */
    if (RC.events) {
      RC.events.append(s, "travel", "You flew to " + dest.name + " from " + (countryOf(s) || "Torn") +
        ".", { at: at, data: { dest: id, minutes: mins } });
    }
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
    if (RC.racing && typeof RC.racing.canTravel === "function" && !RC.racing.canTravel(s)) {
      throw new util.Fail("You cannot travel during a race.");
    }
    if ((s.player.hospitalUntil || 0) > at && companyStars(s, "logistics_management") < 5) {
      throw new util.Fail("You cannot fly home: you are in hospital.");
    }
    var dest = destById(t.to);
    if (!dest) throw new util.Fail("There is no such destination.");
    var speed = SPEEDS[t.speed] ? t.speed : "standard";
    var cost = speed === "airstrip" && airstripFree(s) ? 0 : Math.round(flightCost(dest) * RETURN_SHARE);
    if ((s.player.cash || 0) < cost) throw new util.Fail("Not enough cash for that flight.");
    s.player.cash -= cost;
    var mins = timedMinutes(dest, speed, s);
    s.player.travel = {
      to: s.player.travel.home || "Torn",
      speed: speed,
      direction: "back",
      label: speed === "wlt" ? "Private" : "Standard",
      ticket: false,
      landsAt: at + mins * util.MIN,
      from: countryOf(s),
      dest: dest.id,
      bag: Array.isArray(t.bag) ? t.bag : bagOf(s),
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
    /* The bag stays with the player abroad, and comes home into the inventory. */
    var bag = Array.isArray(t.bag) ? t.bag : [], b, q, brought = 0;
    if (t.direction === "back") {
      for (b = 0; b < bag.length; b++) {
        /* Ours: the goods brought home count towards Mule. */
        q = Math.max(0, Math.round(bag[b].qty || 0));
        if (q > 0 && RC.items && typeof RC.items.invAdd === "function") RC.items.invAdd(s, bag[b].id, q);
        brought += q;
      }
      s.player.travelBag = [];
    } else {
      s.player.travelBag = bag;
    }
    s.player.travelSells = {};
    s.player.travel = null;
    s.player.stats = s.player.stats || {};
    s.player.stats.travelled = (s.player.stats.travelled || 0) + 1;
    s.player.travelLog = Array.isArray(s.player.travelLog) ? s.player.travelLog : [];
    s.player.travelLog.unshift({ from: from, to: arrived, at: at, direction: t.direction || "out" });
    if (s.player.travelLog.length > 20) s.player.travelLog.length = 20;
    var prizes = t.direction === "back" ? noteImported(s, brought) : [];
    return { ok: true, landed: arrived, from: from, graceUntil: s.player.graceUntil, awards: prizes };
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

  /* Ours: a jailed player pays a guard a quarter of an item's price and the
     guard brings it into the cell, where it is used. Torn's jail has no such
     order; this city serves it so the event log's "smuggle" type has a real
     source. */
  var SMUGGLE_FEE = 0.25;
  function jailSmuggle(s, itemId, now) {
    var at = nowOf(now), p = s.player;
    if (!((p.jailUntil || 0) > at)) throw new util.Fail("You are not in a cell.");
    var item = RC.items.itemById(itemId);
    if (!item) throw new util.Fail("There is no such item.");
    var kind = RC.items.ITEM_TYPES[item.type];
    if (!kind || kind.slot !== "consumable") throw new util.Fail("The guard will not carry that.");
    if (RC.items.invCount(s, itemId) < 1) throw new util.Fail("You do not have one of those.");
    var fee = Math.max(1, Math.round((item.cost || 0) * SMUGGLE_FEE));
    if ((p.cash || 0) < fee) throw new util.Fail("The guard wants " + util.money(fee) + ".");
    p.cash -= fee;
    var out = RC.items.use(s, itemId);
    if (RC.events) {
      RC.events.append(s, "smuggle", "You paid " + util.money(fee) + " to have " + item.name +
        " brought into your cell.", { at: at, data: { item: itemId, fee: fee } });
    }
    out.fee = fee;
    out.smuggled = itemId;
    return out;
  }

  RC.actions.register("fly", function (s, body) { return fly(s, body.to, body.speed); });
  RC.actions.register("jailSmuggle", function (s, body) { return jailSmuggle(s, body.item); });
  RC.actions.register("travelReturn", function (s) { return travelReturn(s); });
  RC.actions.register("buyBusinessTicket", function (s) { return buyBusinessTicket(s); });
  RC.actions.register("buyAbroad", function (s, body) {
    return buyAbroad(s, body.dest, body.shop, body.item, body.qty);
  });
  RC.actions.register("sellAbroad", function (s, body) {
    return sellAbroad(s, body.dest, body.shop, body.item, body.qty);
  });
  RC.actions.register("caymanDeposit", function (s, body) { return caymanDeposit(s, body.amount); });
  RC.actions.register("caymanWithdraw", function (s, body) { return caymanWithdraw(s, body.amount); });
  RC.actions.register("rehab", function (s) { return rehab(s); });
  RC.actions.register("fortuneTeller", function (s) { return fortuneTeller(s); });
  RC.actions.register("hunt", function (s, body) { return hunt(s, body.session); });
  RC.actions.register("setPilot", function (s, body) { return setPilot(s, !body || body.on !== false); });
  RC.actions.register("openPackAbroad", function (s, body) { return openPackAbroad(s, body.item); });
  RC.actions.register("reviveAbroad", function (s) { return reviveAbroad(s); });
  RC.actions.register("useMedicineAbroad", function (s, body) { return useMedicineAbroad(s, body.item); });
  RC.actions.register("sendMedicine", function (s, body) { return sendMedicine(s, body.to, body.item); });
  RC.actions.register("sendAbroad", function (s, body) { return sendAbroad(s, body.to, body); });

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
    jailSmuggle: jailSmuggle,
    travelReturn: travelReturn,
    land: land,
    canBeAttacked: canBeAttacked,
    travelVisible: travelVisible,
    GOODS: GOODS,
    SHOP_IDS: SHOP_IDS,
    SHOP_NAMES: SHOP_NAMES,
    SELL_LIMIT: SELL_LIMIT,
    DEST_STOCK: DEST_STOCK,
    FLOOR_SHARE: FLOOR_SHARE,
    BLACK_SHARE: BLACK_SHARE,
    goodsFor: goodsFor,
    goodsRow: goodsRow,
    slug: slug,
    isWeaponRow: isWeaponRow,
    buyPriceOf: buyPriceOf,
    sellPriceOf: sellPriceOf,
    blackQuote: blackQuote,
    baseBuy: baseBuy,
    baseSell: baseSell,
    PRICE_BAND: PRICE_BAND,
    PRICE_DRIFT: PRICE_DRIFT,
    PRICE_STOCK: PRICE_STOCK,
    PRICE_PUSH: PRICE_PUSH,
    PRICE_PUSH_MAX: PRICE_PUSH_MAX,
    PRICE_FADE: PRICE_FADE,
    dayKey: dayKey,
    priceState: priceState,
    priceNow: priceNow,
    pricePush: pricePush,
    CAYMAN_ID: CAYMAN_ID,
    SWISS_ID: SWISS_ID,
    CHINA_ID: CHINA_ID,
    shelfKey: shelfKey,
    destHave: destHave,
    destNextMs: destNextMs,
    restockDest: restockDest,
    buyAbroad: buyAbroad,
    sellAbroad: sellAbroad,
    CAYMAN_MIN: CAYMAN_MIN,
    CAYMAN_RATE: CAYMAN_RATE,
    cayman: cayman,
    caymanRate: caymanRate,
    caymanTick: caymanTick,
    caymanDeposit: caymanDeposit,
    caymanWithdraw: caymanWithdraw,
    REHAB_COST: REHAB_COST,
    REHAB_CUT: REHAB_CUT,
    REHAB_FADE: REHAB_FADE,
    addictionTotal: addictionTotal,
    rehab: rehab,
    FORTUNE_COST: FORTUNE_COST,
    xpForLevel: xpForLevel,
    isLevelHolder: isLevelHolder,
    fortuneTeller: fortuneTeller,
    HUNT_COST: HUNT_COST,
    HUNT_ENERGY: HUNT_ENERGY,
    HUNT_ANIMALS: HUNT_ANIMALS,
    TIGER_DAY_ANIMALS: TIGER_DAY_ANIMALS,
    hunter: hunter,
    isTigerDay: isTigerDay,
    huntGain: huntGain,
    huntEnergy: huntEnergy,
    huntAnimals: huntAnimals,
    hunt: hunt,
    PILOT_ID: PILOT_ID,
    residenceRow: residenceRow,
    hasPilot: hasPilot,
    setPilot: setPilot,
    airstripFree: airstripFree,
    WATCHLIST_SLOW: WATCHLIST_SLOW,
    HIDING_AFTER: HIDING_AFTER,
    hasWatchlist: hasWatchlist,
    watchlistSlow: watchlistSlow,
    isAway: isAway,
    lastActionOf: lastActionOf,
    hidingOut: hidingOut,
    isMissionTarget: isMissionTarget,
    sameCountry: sameCountry,
    canAttack: canAttack,
    attackList: attackList,
    bagGear: bagGear,
    bagWeapon: bagWeapon,
    bagArmour: bagArmour,
    fightGear: fightGear,
    BLOCKED_ABROAD: BLOCKED_ABROAD,
    PACKS_ABROAD: PACKS_ABROAD,
    blockedAbroad: blockedAbroad,
    canUseAbroad: canUseAbroad,
    openPackAbroad: openPackAbroad,
    hospitalAbroad: hospitalAbroad,
    reviveAbroad: reviveAbroad,
    useMedicineAbroad: useMedicineAbroad,
    sendMedicine: sendMedicine,
    sendAbroad: sendAbroad,
    TRADE_PLACES: TRADE_PLACES,
    tradePlace: tradePlace,
    tradeableItem: tradeableItem,
    playerTrade: playerTrade,
    travelStats: travelStats,
    TRAVEL_AWARDS: TRAVEL_AWARDS,
    checkTravelAwards: checkTravelAwards,
    noteFlight: noteFlight,
    noteImported: noteImported,
    noteSouvenir: noteSouvenir,
    noteAttackAbroad: noteAttackAbroad,
    wornList: wornList,
    isWorn: isWorn
  };
})(typeof window !== "undefined" ? window : globalThis);
