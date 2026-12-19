/* M6 - systems/items.js
 *
 * Every consumable Torn publishes, the shared booster cooldown, and the use
 * action. Gear (weapons and armour) lives in systems/gear.js next to this one,
 * because combat is the only thing that reads it.
 *
 * Owns:  ITEM_TYPES, ITEMS, CITY, itemById, cityItem, itemsOfType,
 *        boosterReady, boosterLeft, invCount, invAdd, invTake, use, the "use"
 *        action.
 * Needs: RC.util, RC.clock, RC.actions, RC.save.
 * Exposes: RC.items.
 *
 * Issue #59: CITY is this city's own 172-row item catalogue, moved here from
 * the shim so it is the one source every screen and action reads. Each row
 * carries its type, weight, price and role (equip, use or sell). The Torn
 * catalogue above keeps its own 63 rows; itemById answers from either, and a
 * city item is never refused as unknown.
 *
 * Torn numbers, each with the page it came from:
 *   - 9 energy drinks, base energy 5 to 30, and using one adds 2 hours (120
 *     minutes) to the booster cooldown.
 *     https://wiki.torn.com/wiki/Energy_Drink
 *   - 15 alcohol, base nerve 1 to 5, 60 minutes on the booster cooldown.
 *     https://wiki.torn.com/wiki/Alcohol
 *   - 19 candy, base happiness 25 to 250, 30 minutes on the booster cooldown.
 *     https://wiki.torn.com/wiki/Candy
 *   - 11 drugs with their effect text, cooldown range and addiction points, and
 *     their overdose effect.
 *     https://wiki.torn.com/wiki/Drugs
 *   - 4 medical items: 20, 40, 70 and 120 minutes of hospital removed, 5, 10,
 *     15 and 30 percent of life restored, and 10, 15, 20 and 30 minutes added
 *     to the one medical cooldown. That cooldown has a 6 hour ceiling: at or
 *     over it a player waits for the timer to fall back under before the next
 *     kit. Torn prints no 1.5x on these cuts and no dose cut for addiction;
 *     the only medical boost it publishes is Education +20% and the faction
 *     Fortitude branch, which are not in this city.
 *     https://wiki.torn.com/wiki/Medical
 *     https://wiki.torn.com/wiki/Hospital
 *     https://wiki.torn.com/wiki/Drug
 *   - The most energy a player can hold at any moment is 1,000.
 *     https://wiki.torn.com/wiki/Energy
 *
 * The jail's own item rules, from the Jail page:
 *   https://wiki.torn.com/wiki/Jail
 *   - "Whilst in the City Jail you have restricted access to the game." The
 *     page prints no full list of the items a cell refuses.
 *   https://wiki.torn.com/wiki/Lawyer%27s_Business_Card
 *   - The Lawyer's Business Card is a Booster that removes all jail time and
 *     adds one hour of booster cooldown, and it works only in the city's Jail.
 *
 * Ours, not Torn's, and marked as ours wherever it shows:
 *   - the item ids, the inventory shape (a list of { id, qty }), the stack cap
 *     of 99 per item, and the nerve guard of 1,000. Torn publishes none of
 *     these; they are this city's storage rules.
 *   - The cell refuses every use except the Lawyer's Business Card. Torn prints
 *     the restriction and no list, so the list is this city's, and the card is
 *     its one exception. RC.jail owns the rule; this file only asks.
 *   - The four rows that serve the Special Fruitcake: Fruitcake (Material, $30
 *     buy and $4 sell on its page), Cake Frosting and Lock Picking Kit
 *     (Special, both sent by Duke, no price printed), and the Special Fruitcake
 *     itself (Tool). Their ids are the city's slugs. A Special Fruitcake is non
 *     tradeable and non sellable, as its page says.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;
  /* Issue #112: the complete Torn item catalogue (1514 rows) and the 185
     weapons come from /v2/torn/items, loaded by torn-data.js before this file. */
  var TORN = (RC.tornData && RC.tornData.ITEMS) || [];

  /* The cooldown a consumable puts on the shared booster timer, in minutes.
     Energy drink, alcohol and candy all feed the same timer: Torn calls it the
     Booster Cooldown, and it is one clock, not one per family. */
  var BOOSTER = { energy: 120, alcohol: 60, candy: 30 };

  /* Ours: storage rules. */
  var STACK_CAP = 99;
  var NERVE_GUARD = 1000;

  var ITEM_TYPES = {
    energy:  { type: "energy",  slot: "consumable", cooldown: BOOSTER.energy,  effect: "energy" },
    alcohol: { type: "alcohol", slot: "consumable", cooldown: BOOSTER.alcohol, effect: "nerve" },
    candy:   { type: "candy",   slot: "consumable", cooldown: BOOSTER.candy,   effect: "happy" },
    drug:    { type: "drug",    slot: "consumable", cooldown: 0,               effect: "drug" },
    medical: { type: "medical", slot: "consumable", cooldown: 0,               effect: "life" },
    weapon:  { type: "weapon",  slot: "gear" },
    armor:   { type: "armor",   slot: "gear" },
    /* Ours: the four non-consumable families these rows carry. */
    material: { type: "material", slot: "other" },
    special:  { type: "special",  slot: "other" },
    tool:     { type: "tool",     slot: "other" },
    booster:  { type: "booster",  slot: "other" },
    /* M42: books and supply packs join the one item catalogue. */
    book:     { type: "book",     slot: "other" },
    supply_pack: { type: "supply_pack", slot: "other" }
  };

  /* Torn, https://wiki.torn.com/wiki/Item: the four groups and the categories
     under each one, exactly as the page lists them. Virus and Electronics were
     removed by Patch #332 (02/04/2024). */
  var GROUPS = [
    { id: "equipment", name: "Equipment", categories: ["Primary", "Secondary", "Melee", "Temporary", "Armor"] },
    { id: "supplies", name: "Useful Supplies", categories: ["Medical", "Drugs", "Energy Drinks", "Alcohol", "Candy", "Other Boosters", "Enhancers", "Special", "Tools", "Materials", "Supply Packs"] },
    { id: "shopping", name: "General Shopping", categories: ["Clothing", "Jewelry", "Flowers", "Plushies", "Cars", "Artifacts", "Collectibles", "Miscellaneous"] },
    { id: "books", name: "Non-tradeable", categories: ["Books"] }
  ];

  /* Issue #112: every Torn type belongs to the same group and category shown
     on https://wiki.torn.com/wiki/Item. Weapon categories are the slot names
     (Primary, Secondary, Melee, Temporary) carried on each row. */
  var TYPE_GROUP = {
    weapon: "equipment", armor: "equipment",
    medical: "supplies", drug: "supplies", energy: "supplies", alcohol: "supplies",
    candy: "supplies", booster: "supplies", enhancer: "supplies", material: "supplies",
    tool: "supplies", special: "supplies", supply_pack: "supplies",
    clothing: "shopping", jewelry: "shopping", flower: "shopping", plushie: "shopping",
    car: "shopping", artifact: "shopping", collectible: "shopping", misc: "shopping",
    book: "books"
  };
  var TYPE_CATEGORY = {
    weapon: "Melee", armor: "Armor",
    medical: "Medical", drug: "Drugs", energy: "Energy Drinks", alcohol: "Alcohol",
    candy: "Candy", booster: "Other Boosters", enhancer: "Enhancers", material: "Materials",
    tool: "Tools", special: "Special", supply_pack: "Supply Packs",
    clothing: "Clothing", jewelry: "Jewelry", flower: "Flowers", plushie: "Plushies",
    car: "Cars", artifact: "Artifacts", collectible: "Collectibles", misc: "Miscellaneous",
    book: "Books"
  };

  function itemGroup(item) {
    if (!item) return "shopping";
    if (item.group && GROUPS.some(function (g) { return g.id === item.group; })) return item.group;
    return TYPE_GROUP[item.type] || "shopping";
  }
  function itemCategory(item) {
    if (!item) return "Miscellaneous";
    if (item.type === "weapon" && item.category && GROUPS[0].categories.indexOf(item.category) >= 0) return item.category;
    if (item.category && item.category !== "Weapon") return item.category;
    return TYPE_CATEGORY[item.type] || (item.cat ? item.cat : "Miscellaneous");
  }

  var ITEMS = [
    { id: 'can_of_goose_juice', name: 'Can of Goose Juice', type: 'energy', energy: 5, cost: 256336, cooldown: 120 },
    { id: 'can_of_damp_valley', name: 'Can of Damp Valley', type: 'energy', energy: 10, cost: 624728, cooldown: 120 },
    { id: 'can_of_crocozade', name: 'Can of Crocozade', type: 'energy', energy: 15, cost: 1029906, cooldown: 120 },
    { id: 'can_of_munster', name: 'Can of Munster', type: 'energy', energy: 20, cost: 1372847, cooldown: 120 },
    { id: 'can_of_santa_shooters', name: 'Can of Santa Shooters', type: 'energy', energy: 20, cost: 1735295, cooldown: 120 },
    { id: 'can_of_red_cow', name: 'Can of Red Cow', type: 'energy', energy: 25, cost: 2517715, cooldown: 120 },
    { id: 'can_of_rockstar_rudolph', name: 'Can of Rockstar Rudolph', type: 'energy', energy: 25, cost: 2525955, cooldown: 120 },
    { id: 'can_of_taurine_elite', name: 'Can of Taurine Elite', type: 'energy', energy: 30, cost: 4207768, cooldown: 120 },
    { id: 'can_of_x_mass', name: 'Can of X-MASS', type: 'energy', energy: 30, cost: 4233690, cooldown: 120 },
    { id: 'bottle_of_beer', name: 'Bottle of Beer', type: 'alcohol', nerve: 1, cost: 922, cooldown: 60 },
    { id: 'bottle_of_champagne', name: 'Bottle of Champagne', type: 'alcohol', nerve: 1, cost: 2955, cooldown: 60 },
    { id: 'bottle_of_sak', name: 'Bottle of Saké', type: 'alcohol', nerve: 1, cost: 3131, cooldown: 60 },
    { id: 'bottle_of_tequila', name: 'Bottle of Tequila', type: 'alcohol', nerve: 1, cost: 911, cooldown: 60 },
    { id: 'bottle_of_kandy_kane', name: 'Bottle of Kandy Kane', type: 'alcohol', nerve: 2, cost: 45738, cooldown: 60 },
    { id: 'bottle_of_pumpkin_brew', name: 'Bottle of Pumpkin Brew', type: 'alcohol', nerve: 2, cost: 39467, cooldown: 60 },
    { id: 'glass_of_beer', name: 'Glass of Beer', type: 'alcohol', nerve: 2, cost: 0, cooldown: 60 },
    { id: 'bottle_of_christmas_cocktail', name: 'Bottle of Christmas Cocktail', type: 'alcohol', nerve: 3, cost: 129437, cooldown: 60 },
    { id: 'bottle_of_minty_mayhem', name: 'Bottle of Minty Mayhem', type: 'alcohol', nerve: 3, cost: 104229, cooldown: 60 },
    { id: 'bottle_of_wicked_witch', name: 'Bottle of Wicked Witch', type: 'alcohol', nerve: 3, cost: 119649, cooldown: 60 },
    { id: 'bottle_of_mistletoe_madness', name: 'Bottle of Mistletoe Madness', type: 'alcohol', nerve: 4, cost: 202899, cooldown: 60 },
    { id: 'bottle_of_stinky_swamp_punch', name: 'Bottle of Stinky Swamp Punch', type: 'alcohol', nerve: 4, cost: 203179, cooldown: 60 },
    { id: 'bottle_of_christmas_spirit', name: 'Bottle of Christmas Spirit', type: 'alcohol', nerve: 5, cost: 1599996, cooldown: 60 },
    { id: 'bottle_of_green_stout', name: 'Bottle of Green Stout', type: 'alcohol', nerve: 5, cost: 905000, cooldown: 60 },
    { id: 'bottle_of_moonshine', name: 'Bottle of Moonshine', type: 'alcohol', nerve: 5, cost: 914919, cooldown: 60 },
    { id: 'box_of_chocolate_bars', name: 'Box of Chocolate Bars', type: 'candy', happy: 25, cost: 862, cooldown: 30 },
    { id: 'bag_of_bon_bons', name: 'Bag of Bon Bons', type: 'candy', happy: 25, cost: 871, cooldown: 30 },
    { id: 'bag_of_chocolate_kisses', name: 'Bag of Chocolate Kisses', type: 'candy', happy: 25, cost: 862, cooldown: 30 },
    { id: 'box_of_sweet_hearts', name: 'Box of Sweet Hearts', type: 'candy', happy: 25, cost: 879, cooldown: 30 },
    { id: 'lollipop', name: 'Lollipop', type: 'candy', happy: 25, cost: 999, cooldown: 30 },
    { id: 'box_of_extra_strong_mints', name: 'Box of Extra Strong Mints', type: 'candy', happy: 25, cost: 849, cooldown: 30 },
    { id: 'box_of_bon_bons', name: 'Box of Bon Bons', type: 'candy', happy: 25, cost: 1219, cooldown: 30 },
    { id: 'big_box_of_chocolate_bars', name: 'Big Box of Chocolate Bars', type: 'candy', happy: 35, cost: 54964, cooldown: 30 },
    { id: 'chocolate_egg', name: 'Chocolate Egg', type: 'candy', happy: 50, cost: 1025407, cooldown: 30 },
    { id: 'bag_of_candy_kisses', name: 'Bag of Candy Kisses', type: 'candy', happy: 50, cost: 53257, cooldown: 30 },
    { id: 'bag_of_bloody_eyeballs', name: 'Bag of Bloody Eyeballs', type: 'candy', happy: 75, cost: 69704, cooldown: 30 },
    { id: 'bag_of_tootsie_rolls', name: 'Bag of Tootsie Rolls', type: 'candy', happy: 75, cost: 49728, cooldown: 30 },
    { id: 'bag_of_reindeer_droppings', name: 'Bag of Reindeer Droppings', type: 'candy', happy: 100, cost: 141064, cooldown: 30 },
    { id: 'bag_of_chocolate_truffles', name: 'Bag of Chocolate Truffles', type: 'candy', happy: 100, cost: 111423, cooldown: 30 },
    { id: 'bag_of_sherbet', name: 'Bag of Sherbet', type: 'candy', happy: 150, cost: 401237, cooldown: 30 },
    { id: 'bag_of_humbugs', name: 'Bag of Humbugs', type: 'candy', happy: 150, cost: 730770, cooldown: 30 },
    { id: 'pixie_sticks', name: 'Pixie Sticks', type: 'candy', happy: 150, cost: 399124, cooldown: 30 },
    { id: 'jawbreaker', name: 'Jawbreaker', type: 'candy', happy: 150, cost: 380060, cooldown: 30 },
    { id: 'birthday_cupcake', name: 'Birthday Cupcake', type: 'candy', happy: 250, cost: 5078101, cooldown: 30 },
    /* On a medical row `cooldown` is the time the dose adds to the shared
       medical clock, Torn's own 10, 15, 20 and 30 minutes. */
    { id: 'sfak', name: 'Small First Aid Kit', type: 'medical', minutes: 20, lifePct: 5, cost: 0, cooldown: 10 },
    { id: 'fak', name: 'First Aid Kit', type: 'medical', minutes: 40, lifePct: 10, cost: 0, cooldown: 15 },
    { id: 'morphine', name: 'Morphine', type: 'medical', minutes: 70, lifePct: 15, cost: 0, cooldown: 20 },
    { id: 'blood', name: 'Blood Bags', type: 'medical', minutes: 120, lifePct: 30, cost: 0, cooldown: 30 },
    /* The Special Fruitcake family, and the one item a cell lets a player use. */
    { id: 'fruitcake', name: 'Fruitcake', type: 'material', cost: 30, sell: 4 },
    { id: 'cake_frosting', name: 'Cake Frosting', type: 'special', cost: 0 },
    { id: 'lock_picking_kit', name: 'Lock Picking Kit', type: 'special', cost: 0 },
    { id: 'special_fruitcake', name: 'Special Fruitcake', type: 'tool', cost: 0 },
    { id: 'lawyer_business_card', name: "Lawyer's Business Card", type: 'booster', cost: 0 },
    { id: 'cannabis', name: 'Cannabis', type: 'drug', cooldown: 60, cooldownMax: 90, addiction: 1,
      nerveMin: 8, nerveMax: 12,
      effects: '20% to Strength - 25% to Defense - 35% to Speed + 8-12 Nerve Cooldown: 60-90 minutes 1 Addiction Point',
      overdose: '- 100% Energy & Nerve Hospital: 300-350 minutes \'Spaced Out\' honor bar ? Addiction Points (no data)' },
    { id: 'ecstasy', name: 'Ecstasy', type: 'drug', cooldown: 200, cooldownMax: 230, addiction: 20,
      effects: 'Doubles Happy Cooldown: 200-230 minutes 20 Addiction Points',
      overdose: '- 100% Energy & Happy 20 Addiction Points' },
    { id: 'ketamine', name: 'Ketamine', type: 'drug', cooldown: 45, cooldownMax: 60, addiction: 8,
      effects: '20% to Strength & Speed + 50% to Defense Cooldown: 45-60 minutes 8 Addiction Points',
      overdose: '- 100% Energy, Nerve & Happy Hospital: 1,000 minutes Increased cooldown (24-27 hours) -20% to Strength & Speed 50 Addiction Points' },
    { id: 'lsd', name: 'LSD', type: 'drug', cooldown: 400, cooldownMax: 450, addiction: 20,
      energy: 50, happyMin: 200, happyMax: 500, nerve: 5,
      effects: '+ 30% to Strength + 50% to Defense - 30% to Speed & Dexterity + 50 Energy + 200-500 Happy + 5 Nerve Cooldown: 400-450 minutes 20 addiction points',
      overdose: '- 100% Energy & Nerve - 50% Happy - 30% to Speed & Dexterity - Drug Cooldown up to 590 minutes (~10 hours). 50 Addiction Points (estimate)' },
    { id: 'opium', name: 'Opium', type: 'drug', cooldown: 120, cooldownMax: 180, addiction: 10,
      effects: '+30% boost to Defense Removes all standard hospital time and replenishes life to 50% Opium is also affected by Medical Effectiveness boost in the faction Fortitude branch. Cooldown: 120-180 minutes 10 Addiction Points',
      overdose: 'N/A' },
    { id: 'pcp', name: 'PCP', type: 'drug', cooldown: 260, cooldownMax: 400, addiction: 26,
      happy: 250,
      effects: '+ 20% to Strength & Dexterity + 250 Happy Cooldown: 260-400 minutes 26 Addiction Points',
      overdose: '- 100% Energy, Nerve & Happy Hospital: 750 to 1000 minutes Increased cooldown (26-27 hours) - 10 x (current level) to Speed (permanent) 50 Addiction Points' },
    { id: 'shrooms', name: 'Shrooms', type: 'drug', cooldown: 182, cooldownMax: 237, addiction: 6,
      energy: -25, happy: 500,
      effects: '+ 500 Happy - 20% to all Battle stats - 25 Energy (caps at 0) Cooldown: 182-237 minutes 6 Addiction Points',
      overdose: '- 100% Energy, Nerve & Happy Hospital: 100 minutes 50 Addiction Points' },
    { id: 'speed', name: 'Speed', type: 'drug', cooldown: 250, cooldownMax: 352, addiction: 14,
      happy: 50,
      effects: '20% to Dexterity + 20% to Speed + 50 Happy Cooldown: 250 - 352 minutes 14 Addiction Points',
      overdose: '100% Loss of Energy, Nerve & Happiness Hospital: 150 minutes - 6 x (current level) to Strength & Defense (permanent) 50 Addiction Points' },
    { id: 'vicodin', name: 'Vicodin', type: 'drug', cooldown: 240, cooldownMax: 360, addiction: 13,
      happy: 75,
      effects: '+ 25% to all Battle stats + 75 Happy Cooldown: 240-360 minutes 13 Addiction Points',
      overdose: '- 150 Happy 50 Addiction Points' },
    { id: 'xanax', name: 'Xanax', type: 'drug', cooldown: 360, cooldownMax: 480, addiction: 35,
      energy: 250, happy: 75,
      effects: '+ 250 Energy + 75 Happy - 35% to all Battle stats Cooldown: 360-480 minutes 35 Addiction Points',
      overdose: '- 100% Energy, Nerve and Happy Hospital: 5000 minutes Increased cooldown & addiction (~24-25 hours) 100 Addiction Points [1]' },
    { id: 'love_juice', name: 'Love Juice', type: 'drug', cooldown: 300, cooldownMax: 480, addiction: 50,
      effects: 'Reduces cost of attacking and reviving by 10 E + 50% to Speed + 25% to Dexterity Cooldown: 300-480 minutes 50 Addiction Points Only useable during the Valentine\'s Day event Effects may last longer than the duration of the event',
      overdose: 'N/A' },
  ];

  var CITY = {
    knife: { id: "knife", name: "Switchblade", cat: "weapon", price: 350, damage: 17.85, accuracy: 55.35, desc: "Small, quiet, always in your pocket." },
    bat: { id: "bat", name: "Baseball Bat", cat: "weapon", price: 700, desc: "Aluminium. Dented in the right places." },
    pistol: { id: "pistol", name: "Glock 17", cat: "weapon", price: 4800, desc: "Reliable, unregistered, untraceable." },
    smg: { id: "smg", name: "MP5", cat: "weapon", price: 16000, damage: 29, desc: "Spray and pray, mostly spray." },
    /* An American blowback SMG with a double-row box magazine that slots in
       from below. The numbers are the gun at Custom grade: 30.085 damage and
       38.4077 accuracy off its base, raised by the quality factor to 39.11 and
       49.93, which is what the counter and the lane show. */
    thompson: { id: "thompson", name: "The Thompson", cat: "weapon", price: 34000, quality: "custom",
      damage: 30.085, accuracy: 38.4077, desc: "American blowback SMG, double-row box magazine from below." },

    /* The Weapon Shop's primary wall: real service rifles and SMGs, all in the
       long lane. Every one is graded, so its base numbers below are the grade
       taken back out, and none of them reaches the armory's red long-range
       primary (45 damage): premium gear stays the ceiling. */
    akm: { id: "akm", name: "AKM", cat: "weapon", price: 26000, quality: "custom",
      damage: 16.53846, accuracy: 35.38462, desc: "Soviet stamped-receiver rifle. Loose tolerances, hard hits." },
    m4a1: { id: "m4a1", name: "M4A1 Carbine", cat: "weapon", price: 24000, quality: "tuned",
      damage: 16.95652, accuracy: 45.21739, desc: "Carbine-length AR with a flat-top rail." },
    m16: { id: "m16", name: "M16A4", cat: "weapon", price: 17000, quality: "standard",
      damage: 18.0, accuracy: 48.0, desc: "Full-length service rifle, three-round burst." },
    g36: { id: "g36", name: "G36", cat: "weapon", price: 20000, quality: "tuned",
      damage: 15.21739, accuracy: 47.82609, desc: "German polymer rifle with a red-dot carry handle." },
    aug: { id: "aug", name: "Steyr AUG", cat: "weapon", price: 23000, quality: "custom",
      desc: "Austrian bullpup with an integrated optic." },
    famas: { id: "famas", name: "FAMAS", cat: "weapon", price: 15500, quality: "standard",
      damage: 16.0, accuracy: 50.0, desc: "French bullpup with a wire carry handle." },
    scar: { id: "scar", name: "SCAR-L", cat: "weapon", price: 32000, quality: "masterwork",
      damage: 15.66667, accuracy: 38.66667, desc: "Special forces carbine in 5.56." },
    tavor: { id: "tavor", name: "Tavor TAR-21", cat: "weapon", price: 25000, quality: "custom",
      desc: "Israeli bullpup, compact and balanced." },
    mp5a3: { id: "mp5a3", name: "MP5A3", cat: "weapon", price: 14000, quality: "custom",
      damage: 11.15385, accuracy: 43.07692, desc: "Roller-delayed SMG with a retractable stock." },
    uzi: { id: "uzi", name: "Uzi", cat: "weapon", price: 7500, quality: "standard",
      damage: 11.0, accuracy: 42.0, desc: "Israeli open-bolt SMG, magazine in the grip." },
    p90: { id: "p90", name: "FN P90", cat: "weapon", price: 16000, quality: "tuned",
      damage: 11.30435, accuracy: 50.43478, desc: "Belgian bullpup PDW with a fifty-round top magazine." },
    vector: { id: "vector", name: "KRISS Vector", cat: "weapon", price: 19000, quality: "custom",
      damage: 11.92308, accuracy: 40.76923, desc: "Super-V recoil system, very little muzzle climb." },
    mp40: { id: "mp40", name: "MP40", cat: "weapon", price: 4800, quality: "scrap",
      damage: 12.0, accuracy: 42.5, desc: "German stamped SMG with a folding stock." },
    sten: { id: "sten", name: "Sten", cat: "weapon", price: 5200, quality: "scrap",
      damage: 13.0, accuracy: 45.0, desc: "British pipe-gun, cheap and everywhere." },
    /* The Weapon Shop's secondary wall: real pistols, revolvers, a machine
       pistol and a combat shotgun, all in the short lane. Graded the same way,
       and again none of them reaches the armory's red short-range piece (50
       damage), so premium gear stays the ceiling. */
    reichs: { id: "reichs", name: "Reichsrevolver", cat: "weapon", price: 3800, quality: "scrap",
      damage: 10.625, accuracy: 27.5, desc: "Single-action antique revolver, gate-loaded by hand." },
    luger: { id: "luger", name: "Luger P08", cat: "weapon", price: 5400, quality: "scrap",
      damage: 11.875, accuracy: 42.5, desc: "Toggle-locked German sidearm, accurate for its age." },
    c96: { id: "c96", name: "Mauser C96", cat: "weapon", price: 6000, quality: "scrap",
      damage: 13.125, accuracy: 40.0, desc: "Broomhandle Mauser, stripper-fed and muzzle-light." },
    ppk: { id: "ppk", name: "Walther PPK", cat: "weapon", price: 7000, quality: "standard",
      damage: 10.0, accuracy: 46.0, desc: "Small blowback pistol that disappears in a coat pocket." },
    glock17: { id: "glock17", name: "Glock 17", cat: "weapon", price: 9500, quality: "standard",
      desc: "Polymer-frame nine, seventeen rounds, no ceremony." },
    m9: { id: "m9", name: "Beretta M9", cat: "weapon", price: 10200, quality: "standard",
      desc: "Open-slide service pistol, fifteen rounds." },
    m1911: { id: "m1911", name: "M1911A1", cat: "weapon", price: 11500, quality: "standard",
      damage: 15.0, accuracy: 40.0, desc: "Forty-five automatic. Seven rounds, all of them loud." },
    cz75: { id: "cz75", name: "CZ 75", cat: "weapon", price: 12800, quality: "tuned",
      damage: 12.6087, accuracy: 41.73913, desc: "Czech steel-frame nine with a slide that rides inside it." },
    usp: { id: "usp", name: "HK USP", cat: "weapon", price: 15500, quality: "tuned",
      damage: 13.91304, accuracy: 44.34783, desc: "German polymer pistol, overbuilt and soft-shooting." },
    p30l: { id: "p30l", name: "HK P30L", cat: "weapon", price: 17000, quality: "tuned",
      damage: 14.34783, accuracy: 45.21739, desc: "Long-slide P30 with an ambidextrous everything." },
    sw19: { id: "sw19", name: "S&W Model 19", cat: "weapon", price: 18500, quality: "custom",
      damage: 14.23077, accuracy: 32.30769, desc: "Six-inch .357 revolver, hand-tuned trigger." },
    m712: { id: "m712", name: "Mauser M712", cat: "weapon", price: 19500, quality: "custom",
      damage: 10.76923, accuracy: 40.0, desc: "Select-fire C96 with a detachable box magazine." },
    rem870: { id: "rem870", name: "Remington 870", cat: "weapon", price: 21500, quality: "custom",
      damage: 16.92308, accuracy: 25.38462, desc: "Pump shotgun with a short barrel and a side saddle." },
    deagle: { id: "deagle", name: "Desert Eagle", cat: "weapon", price: 24000, quality: "custom",
      desc: "Gas-operated .50, mostly a very loud statement." },
    mp7: { id: "mp7", name: "HK MP7", cat: "weapon", price: 30000, quality: "masterwork",
      damage: 13.0, accuracy: 38.66667, desc: "Armour-piercing PDW that fits in a shoulder rig." },
    /* The melee wall: fifteen real hand weapons in the melee lane, graded the
       same way as the guns and again none of them reaches the armory's red
       melee piece (56 damage), so a commissioned blade is still the ceiling. */
    fs: { id: "fs", name: "Fairbairn-Sykes", cat: "weapon", price: 2600, quality: "scrap",
      damage: 9.375, accuracy: 37.5, desc: "Fairbairn-Sykes fighting knife, balanced for the throat." },
    knuckles: { id: "knuckles", name: "Brass Knuckles", cat: "weapon", price: 2200, quality: "scrap",
      damage: 10.0, accuracy: 30.0, desc: "Cast brass, four fingers of bad news." },
    cricket: { id: "cricket", name: "Cricket Bat", cat: "weapon", price: 3200, quality: "scrap",
      desc: "Willow cricket bat, taped grip and a long follow-through." },
    kabar: { id: "kabar", name: "KA-BAR", cat: "weapon", price: 6500, quality: "standard",
      damage: 13.0, accuracy: 36.0, desc: "US combat knife, clipped point and a stacked leather grip." },
    machete: { id: "machete", name: "Machete", cat: "weapon", price: 5600, quality: "standard",
      damage: 14.0, accuracy: 26.0, desc: "Long blade for clearing brush and arguments." },
    bayonet: { id: "bayonet", name: "Bayonet", cat: "weapon", price: 7400, quality: "standard",
      damage: 15.0, accuracy: 32.0, desc: "Rifle bayonet with a blood groove and a wire cutter." },
    crowbar: { id: "crowbar", name: "Crowbar", cat: "weapon", price: 9800, quality: "tuned",
      desc: "Forged steel pry bar, all the weight at the hook." },
    kukri: { id: "kukri", name: "Kukri", cat: "weapon", price: 11500, quality: "tuned",
      damage: 15.21739, accuracy: 33.04348, desc: "Nepalese kukri, forward-weighted for a chopping cut." },
    tomahawk: { id: "tomahawk", name: "Tomahawk", cat: "weapon", price: 13000, quality: "tuned",
      damage: 16.52174, accuracy: 29.56522, desc: "Throwing tomahawk, hickory handle and a flat poll." },
    nunchaku: { id: "nunchaku", name: "Nunchaku", cat: "weapon", price: 16000, quality: "custom",
      damage: 15.38462, accuracy: 35.38462, desc: "Two sticks on a chain, fast in the right hands." },
    pickaxe: { id: "pickaxe", name: "Pickaxe", cat: "weapon", price: 14500, quality: "custom",
      damage: 16.92308, accuracy: 15.38462, desc: "Miner's pick, one swing and the fight is over." },
    fireaxe: { id: "fireaxe", name: "Fire Axe", cat: "weapon", price: 18000, quality: "custom",
      damage: 18.07692, accuracy: 23.07692, desc: "Fire brigade axe with a pick on the back." },
    wakizashi: { id: "wakizashi", name: "Wakizashi", cat: "weapon", price: 19500, quality: "custom",
      damage: 17.30769, accuracy: 41.53846, desc: "Short Japanese sword, drawn and cut in one motion." },
    longsword: { id: "longsword", name: "Longsword", cat: "weapon", price: 23000, quality: "custom",
      damage: 19.61538, accuracy: 32.30769, desc: "Two-handed longsword, crossguard and full tang." },
    katana: { id: "katana", name: "Katana", cat: "weapon", price: 31000, quality: "masterwork",
      desc: "Folded katana, single edge and a long curve." },
    rifle: { id: "rifle", name: "AK-47", cat: "weapon", price: 42000, desc: "Loud enough to end an argument." },
    chainsaw: { id: "chainsaw", name: "Chainsaw", cat: "weapon", price: 120000, desc: "Theatre. Expensive, terrifying theatre." },
    /* Armour is a category of its own: a shell worn over the body, not a thing
       swung with a hand, so it fills the suit slot and never a weapon lane. Its
       rating comes straight off every hit that lands, and it is capped together
       with the armory's pieces, so a suit is an edge and never a licence to
       stand still. The armory's commissioned pieces are armour of this same
       type; they are priced in coins because they are not sold for cash. */
    /* The suit wall: fifteen real coats and suits, graded like the guns and
       kept under the armory's green suit (7.5 armour), so a commissioned coat
       is still the ceiling on what can be bought over a counter. */
    denim: { id: "denim", name: "Denim Jacket", cat: "armor", price: 700, quality: "scrap",
      armor: 1.75, desc: "Blue denim trucker jacket, copper rivets and a stiff collar." },
    bomber: { id: "bomber", name: "Bomber Jacket", cat: "armor", price: 900, quality: "scrap",
      armor: 2.0, desc: "MA-1 bomber, orange lining and a zip sleeve pocket." },
    windbreaker: { id: "windbreaker", name: "Windbreaker", cat: "armor", price: 1150, quality: "scrap",
      armor: 2.25, desc: "Nylon shell with a hood folded into the collar." },
    motoleather: { id: "motoleather", name: "Motorcycle Jacket", cat: "armor", price: 3200, quality: "standard",
      armor: 2.6, desc: "Asymmetric Perfecto, thick hide and a belt at the hem." },
    fieldjacket: { id: "fieldjacket", name: "M-65 Field Jacket", cat: "armor", price: 3900, quality: "standard",
      armor: 2.8, desc: "Olive sateen field jacket with four bellows pockets." },
    peacoat: { id: "peacoat", name: "Peacoat", cat: "armor", price: 4600, quality: "standard",
      armor: 3.0, desc: "Heavy melton wool, double-breasted, wide lapels." },
    trench: { id: "trench", name: "Trench Coat", cat: "armor", price: 7200, quality: "tuned",
      armor: 3.47826, desc: "Gabardine trench, storm flap and a buckled belt." },
    chorecoat: { id: "chorecoat", name: "Chore Coat", cat: "armor", price: 8400, quality: "tuned",
      armor: 3.82609, desc: "French canvas chore coat, three patch pockets and a square hem." },
    parka: { id: "parka", name: "Parka", cat: "armor", price: 9500, quality: "tuned",
      armor: 4.0, desc: "Olive fishtail parka, fur hood and a pocket for everything." },
    blazer: { id: "blazer", name: "Blazer", cat: "armor", price: 14000, quality: "custom",
      armor: 4.46154, desc: "Single-breasted blazer, notch lapel and patch pockets." },
    frockcoat: { id: "frockcoat", name: "Frock Coat", cat: "armor", price: 16500, quality: "custom",
      armor: 4.76923, desc: "Victorian frock coat, full skirt and a velvet collar." },
    tuxedo: { id: "tuxedo", name: "Tuxedo", cat: "armor", price: 18000, quality: "custom",
      armor: 4.92308, desc: "Black tie with satin lapels and a single button." },
    bespoke: { id: "bespoke", name: "Bespoke Suit", cat: "armor", price: 23000, quality: "masterwork",
      armor: 4.53333, desc: "Cut to the wearer: canvassed front, working cuffs." },
    threepiece: { id: "threepiece", name: "Three-Piece Suit", cat: "armor", price: 26000, quality: "masterwork",
      armor: 4.66667, desc: "Worsted three-piece: jacket, waistcoat and a knife-edge crease." },
    tailcoat: { id: "tailcoat", name: "Tailcoat", cat: "armor", price: 28000, quality: "masterwork",
      armor: 4.8, desc: "White tie tailcoat, cut away at the waist and lined in silk." },
    /* Five more walls behind the suit: helmet, gloves, chest, boots and
       trousers. Each carries fifteen real pieces, graded like everything else
       and kept under the armory's green piece for its slot (helmet 4.5,
       gloves 3.0, chest 7.5, boots 3.0, trousers 4.5), so a commission is
       still the best thing that slot can hold. */
    bikehelmet: { id: "bikehelmet", name: "Bicycle Helmet", cat: "armor", price: 400, quality: "scrap",
      armor: 1.0, desc: "Moulded foam and vents, good for one bad decision." },
    roadhelmet: { id: "roadhelmet", name: "Retro Helmet", cat: "armor", price: 520, quality: "scrap",
      armor: 1.25, desc: "Aero road helmet, straps and a cracked shell." },
    climbhelmet: { id: "climbhelmet", name: "Climbing Helmet", cat: "armor", price: 700, quality: "scrap",
      armor: 1.5, desc: "Cracked-egg shell that shrugs off rockfall." },
    hardhat: { id: "hardhat", name: "Hard Hat", cat: "armor", price: 1400, quality: "standard",
      armor: 1.6, desc: "High-vis site helmet with a ratchet band." },
    openface: { id: "openface", name: "Open-Face Helmet", cat: "armor", price: 2000, quality: "standard",
      armor: 1.8, desc: "Three-quarter lid with a snap-on visor." },
    footballhelmet: { id: "footballhelmet", name: "Football Helmet", cat: "armor", price: 2800, quality: "standard",
      armor: 2.0, desc: "Face cage, ear holes and a chipped paint job." },
    goaliemask: { id: "goaliemask", name: "Hockey Helmet", cat: "armor", price: 4600, quality: "tuned",
      armor: 2.26087, desc: "Caged goalie mask, built to take a puck." },
    motohelmet: { id: "motohelmet", name: "Motorcycle Helmet", cat: "armor", price: 5800, quality: "tuned",
      desc: "Full-face shell with a pinlock visor." },
    riothelmet: { id: "riothelmet", name: "Riot Helmet", cat: "armor", price: 7200, quality: "tuned",
      desc: "Police riot lid with a full face shield." },
    tacticalhelmet: { id: "tacticalhelmet", name: "Tactical Helmet", cat: "armor", price: 9500, quality: "custom",
      armor: 2.53846, desc: "Hard shell helmet with a strap and a visor." },
    combathelmet: { id: "combathelmet", name: "Combat Helmet", cat: "armor", price: 11000, quality: "custom",
      desc: "Ballistic shell with a night-vision mount." },
    steelhelmet: { id: "steelhelmet", name: "Steel Helmet", cat: "armor", price: 13500, quality: "custom",
      armor: 3.0, desc: "Pressed steel pot with a chin strap." },
    weldinghelmet: { id: "weldinghelmet", name: "Welding Helmet", cat: "armor", price: 18000, quality: "masterwork",
      desc: "Auto-darkening shield with a leather bib." },
    firehelmet: { id: "firehelmet", name: "Fire Helmet", cat: "armor", price: 20000, quality: "masterwork",
      armor: 2.86667, desc: "Leather fire helmet with a long rear brim." },
    kendomen: { id: "kendomen", name: "Kendo Men", cat: "armor", price: 22000, quality: "masterwork",
      armor: 2.93333, desc: "Lacquered kendo helmet, steel bars and a throat flap." },
    workgloves: { id: "workgloves", name: "Work Gloves", cat: "armor", price: 180, quality: "scrap",
      armor: 0.625, desc: "Canvas gloves with a leather palm." },
    gardengloves: { id: "gardengloves", name: "Garden Gloves", cat: "armor", price: 220, quality: "scrap",
      armor: 0.75, desc: "Rubber-dipped cotton, thorn proof." },
    dressgloves: { id: "dressgloves", name: "Dress Gloves", cat: "armor", price: 300, quality: "scrap",
      armor: 0.875, desc: "White cotton gloves, cuffed and clean." },
    leathergloves: { id: "leathergloves", name: "Leather Gloves", cat: "armor", price: 900, quality: "standard",
      desc: "Thin kidskin, stitched at the back of the hand." },
    knitmittens: { id: "knitmittens", name: "Knit Mittens", cat: "armor", price: 1100, quality: "standard",
      armor: 1.3, desc: "Wool mittens with a folded cuff." },
    cyclinggloves: { id: "cyclinggloves", name: "Cycling Gloves", cat: "armor", price: 1300, quality: "standard",
      armor: 1.4, desc: "Fingerless mitts with gel palms." },
    boxinggloves: { id: "boxinggloves", name: "Boxing Gloves", cat: "armor", price: 3400, quality: "tuned",
      armor: 1.65217, desc: "Padded gloves, laced at the wrist." },
    motogloves: { id: "motogloves", name: "Motorcycle Gloves", cat: "armor", price: 3900, quality: "tuned",
      armor: 1.73913, desc: "Knuckle-armoured leather gauntlets." },
    tacticalgloves: { id: "tacticalgloves", name: "Tactical Gloves", cat: "armor", price: 4300, quality: "tuned",
      armor: 1.82609, desc: "Hard-knuckle gloves with a cut-resistant palm." },
    weldinggloves: { id: "weldinggloves", name: "Snowboard Gloves", cat: "armor", price: 6800, quality: "custom",
      armor: 1.92308, desc: "Snowboard mitts with kevlar panels across the knuckles." },
    firegloves: { id: "firegloves", name: "Firefighter Gloves", cat: "armor", price: 7900, quality: "custom",
      armor: 2.0, desc: "Heat-resistant gloves with a reflective cuff." },
    fencingglove: { id: "fencingglove", name: "Kevlar Glove", cat: "armor", price: 9200, quality: "custom",
      armor: 2.07692, desc: "Single kevlar-lined glove, cut resistant across the palm." },
    gauntlets: { id: "gauntlets", name: "Gauntlets", cat: "armor", price: 11500, quality: "masterwork",
      armor: 1.86667, desc: "Plate gauntlets, articulated across the fingers." },
    plategauntlet: { id: "plategauntlet", name: "Plate Gauntlet", cat: "armor", price: 13000, quality: "masterwork",
      armor: 1.9, desc: "Single plate gauntlet on a museum stand." },
    riotgloves: { id: "riotgloves", name: "Riot Gloves", cat: "armor", price: 14500, quality: "masterwork",
      desc: "Police riot gloves with a hard knuckle guard." },
    windvest: { id: "windvest", name: "Cycling Gilet", cat: "armor", price: 380, quality: "scrap",
      armor: 1.5, desc: "Thin cycling gilet, windproof and loud." },
    paddedshirt: { id: "paddedshirt", name: "Quilted Jacket", cat: "armor", price: 620, quality: "scrap",
      armor: 1.875, desc: "Quilted jacket, stitched in squares." },
    denimvest: { id: "denimvest", name: "Denim Vest", cat: "armor", price: 900, quality: "scrap",
      armor: 2.25, desc: "Sleeveless denim cut with a frayed hem." },
    leathervest: { id: "leathervest", name: "Leather Vest", cat: "armor", price: 2500, quality: "standard",
      desc: "Thick hide vest, laced at the sides." },
    quiltedgilet: { id: "quiltedgilet", name: "Quilted Vest", cat: "armor", price: 3100, quality: "standard",
      armor: 2.6, desc: "Padded gilet with a high collar." },
    motoguard: { id: "motoguard", name: "Moto Chest Guard", cat: "armor", price: 3800, quality: "standard",
      armor: 2.9, desc: "Moulded plastic chest protector on a mesh vest." },
    flakjacket: { id: "flakjacket", name: "Flak Jacket", cat: "armor", price: 6800, quality: "tuned",
      desc: "Canvas flak jacket with a frag collar." },
    platecarrier: { id: "platecarrier", name: "Plate Carrier", cat: "armor", price: 8200, quality: "tuned",
      armor: 3.56522, desc: "Plate carrier with three mag pouches." },
    stabvest: { id: "stabvest", name: "Stab Vest", cat: "armor", price: 9600, quality: "tuned",
      armor: 3.82609, desc: "Chain-mail lined vest, made for knives." },
    riotvest: { id: "riotvest", name: "Riot Vest", cat: "armor", price: 14000, quality: "custom",
      armor: 4.23077, desc: "Hard riot shell over foam padding." },
    ballisticvest: { id: "ballisticvest", name: "Ballistic Vest", cat: "armor", price: 16000, quality: "custom",
      armor: 4.46154, desc: "Ballistic vest with ceramic inserts." },
    bombsuit: { id: "bombsuit", name: "Bomb Suit", cat: "armor", price: 18500, quality: "custom",
      armor: 4.69231, desc: "EOD suit chest piece, thick and heavy." },
    aramidvest: { id: "aramidvest", name: "Aramid Vest", cat: "armor", price: 23000, quality: "masterwork",
      armor: 4.4, desc: "Full aramid vest, cut to the wearer." },
    hardplate: { id: "hardplate", name: "Hard Plate Rig", cat: "armor", price: 26000, quality: "masterwork",
      armor: 4.6, desc: "Hard plate rig with side plates and a collar." },
    ceramicrig: { id: "ceramicrig", name: "Ceramic Plate", cat: "armor", price: 29000, quality: "masterwork",
      armor: 4.8, desc: "Ceramic plate, rated for a rifle round." },
    sneakers: { id: "sneakers", name: "Sneakers", cat: "armor", price: 150, quality: "scrap",
      armor: 0.625, desc: "Canvas trainers with a rubber toe cap." },
    canvasboots: { id: "canvasboots", name: "Canvas Boots", cat: "armor", price: 260, quality: "scrap",
      armor: 0.875, desc: "Jungle boots in olive canvas and rubber." },
    workboots: { id: "workboots", name: "Work Boots", cat: "armor", price: 420, quality: "scrap",
      armor: 1.125, desc: "Brown leather work boots, scuffed toes." },
    hikingboots: { id: "hikingboots", name: "Hiking Boots", cat: "armor", price: 1200, quality: "standard",
      desc: "Suede hiking boots with a lugged sole." },
    cowboyboots: { id: "cowboyboots", name: "Cowboy Boots", cat: "armor", price: 1800, quality: "standard",
      armor: 1.6, desc: "Tooled leather boots with a stacked heel." },
    combatboots: { id: "combatboots", name: "Combat Boots", cat: "armor", price: 2600, quality: "standard",
      desc: "Black combat boots, speed-laced and sturdy." },
    steeltoe: { id: "steeltoe", name: "Steel-Toe Boots", cat: "armor", price: 4200, quality: "tuned",
      armor: 1.91304, desc: "Steel caps under oiled leather." },
    engineerboots: { id: "engineerboots", name: "Engineer Boots", cat: "armor", price: 5400, quality: "tuned",
      armor: 2.08696, desc: "Engineer boots with a buckled strap." },
    motoboots: { id: "motoboots", name: "Motorcycle Boots", cat: "armor", price: 6300, quality: "tuned",
      armor: 2.17391, desc: "Armoured road boots with a shift pad." },
    jumpboots: { id: "jumpboots", name: "Jump Boots", cat: "armor", price: 9000, quality: "custom",
      armor: 2.07692, desc: "Paratrooper boots, laced to the knee." },
    riotboots: { id: "riotboots", name: "Riot Boots", cat: "armor", price: 10500, quality: "custom",
      desc: "Tall police boots with a steel shank." },
    tacticalboots: { id: "tacticalboots", name: "Tactical Boots", cat: "armor", price: 12000, quality: "custom",
      armor: 2.15385, desc: "Tactical boots with a side zip and a hard toe." },
    mountainboots: { id: "mountainboots", name: "Mountaineering Boots", cat: "armor", price: 15000, quality: "masterwork",
      armor: 1.9, desc: "Crampon-ready boots, rigid and warm." },
    fireboots: { id: "fireboots", name: "Firefighter Boots", cat: "armor", price: 17000, quality: "masterwork",
      armor: 1.92, desc: "Rubber fire boots with a steel midsole." },
    racingboots: { id: "racingboots", name: "Racing Boots", cat: "armor", price: 19000, quality: "masterwork",
      armor: 1.93333, desc: "Track boots with sliders on the toe and heel." },
    jeans: { id: "jeans", name: "Jeans", cat: "armor", price: 300, quality: "scrap",
      armor: 1.0, desc: "Blue jeans, worn at the knee." },
    cargopants: { id: "cargopants", name: "Cargo Pants", cat: "armor", price: 450, quality: "scrap",
      armor: 1.25, desc: "Cargo pants with six pockets." },
    workpants: { id: "workpants", name: "Work Pants", cat: "armor", price: 600, quality: "scrap",
      armor: 1.5, desc: "Heavy cotton work trousers." },
    chinos: { id: "chinos", name: "Chinos", cat: "armor", price: 1200, quality: "standard",
      armor: 1.6, desc: "Cotton chinos with a crease." },
    bikerjeans: { id: "bikerjeans", name: "Biker Jeans", cat: "armor", price: 1800, quality: "standard",
      armor: 1.8, desc: "Denim with aramid panels at the knee." },
    trackpants: { id: "trackpants", name: "Track Pants", cat: "armor", price: 2100, quality: "standard",
      armor: 1.9, desc: "Tracksuit trousers with taped seams." },
    breeches: { id: "breeches", name: "Riding Breeches", cat: "armor", price: 3600, quality: "tuned",
      armor: 2.08696, desc: "Leather-seated riding breeches." },
    motopants: { id: "motopants", name: "Motorcycle Pants", cat: "armor", price: 4600, quality: "tuned",
      armor: 2.26087, desc: "Textile riding trousers with knee armour." },
    skipants: { id: "skipants", name: "Ski Pants", cat: "armor", price: 5600, quality: "tuned",
      armor: 2.43478, desc: "Insulated ski trousers with reinforced hems." },
    riottrousers: { id: "riottrousers", name: "Riot Trousers", cat: "armor", price: 9000, quality: "custom",
      armor: 2.61538, desc: "Police riot trousers with shin guards." },
    tacticalpants: { id: "tacticalpants", name: "Tactical Pants", cat: "armor", price: 10500, quality: "custom",
      armor: 2.76923, desc: "Tactical trousers with knee pads." },
    firetrousers: { id: "firetrousers", name: "Firefighter Trousers", cat: "armor", price: 12000, quality: "custom",
      armor: 2.92308, desc: "Turnout trousers with reflective trim." },
    kevlartrousers: { id: "kevlartrousers", name: "Kevlar Trousers", cat: "armor", price: 16000, quality: "masterwork",
      armor: 2.66667, desc: "Kevlar-lined trousers, cut for the street." },
    racingleathers: { id: "racingleathers", name: "Racing Leathers", cat: "armor", price: 19000, quality: "masterwork",
      armor: 2.8, desc: "Leather racing trousers with knee sliders." },
    bombtrousers: { id: "bombtrousers", name: "Bomb Suit Trousers", cat: "armor", price: 22000, quality: "masterwork",
      armor: 2.93333, desc: "EOD trousers, padded and impossibly heavy." },
    jacket: { id: "jacket", name: "Leather Jacket", cat: "armor", price: 900, armor: 6, desc: "Better than skin. Barely." },
    vest: { id: "vest", name: "Kevlar Vest", cat: "armor", price: 8500, armor: 18, desc: "Stops most of the small stuff." },
    riot: { id: "riot", name: "Riot Gear", cat: "armor", price: 35000, armor: 34, desc: "Borrowed from a very unlucky cop." },
    exo: { id: "exo", name: "Exo-Frame", cat: "armor", price: 110000, armor: 60, desc: "Military surplus with the serials filed off." },
    /* The numbers on the consumables below live in systems/items.js (M6), so a
       dose is read from one place. Only the save id, the shelf price and the
       line the screen prints stay here. */
    sfak: { id: "sfak", name: "Small First Aid Kit", cat: "medical", price: 260, desc: "Heals 5% life, cuts 20m of hospital time." },
    fak: { id: "fak", name: "First Aid Kit", cat: "medical", price: 620, desc: "Heals 10% life, cuts 40m of hospital time." },
    morphine: { id: "morphine", name: "Morphine", cat: "medical", price: 1250, desc: "Heals 15% life, cuts 70m of hospital time." },
    blood: { id: "blood", name: "Blood Bag", cat: "medical", price: 980, desc: "Heals 30% life, cuts 2h of hospital time." },
    beer: { id: "beer", name: "Beer", cat: "drug", price: 18, desc: "+1 nerve. Cheap courage." },
    weed: { id: "weed", name: "Cannabis", cat: "drug", price: 400, desc: "Numb, quick, and it costs you later." },
    lsd: { id: "lsd", name: "LSD", cat: "drug", price: 1600, desc: "Hours of colour and a lung of nerve." },
    xanax: { id: "xanax", name: "Xanax", cat: "drug", price: 150000, desc: "A full bar and a soft head. Only the Swiss counter has it." },
    speed: { id: "speed", name: "Amphetamine", cat: "drug", price: 900, desc: "Cheap, fast, and it sends a bill." },
    edrink: { id: "edrink", name: "Energy Drink", cat: "booster", price: 1100, desc: "+5 energy." },
    /* Priced between the first aid kit and the amphetamine: five attacks is
       half an energy bar, and the swing it buys is worth well under the
       energy those attacks already cost. */
    smoke: { id: "smoke", name: "Smoke Grenade", cat: "booster", price: 450, smokeCover: 1,
      desc: "Thrown into one fight: +10% speed and -10% target dexterity for fifteen seconds." },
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
    za_diamond: { id: "za_diamond", name: "Rough Diamond", cat: "collectible", price: 143900, desc: "Uncut and entirely undocumented." },
    mx_sombrero: { id: "mx_sombrero", name: "Charro Sombrero", cat: "collectible", price: 11000, desc: "Felt and gold braid. Impossible to fold." },
    jp_lacquer: { id: "jp_lacquer", name: "Lacquer Box", cat: "collectible", price: 38000, desc: "Urushi, thirty coats, brittle as glass." },
    za_beads: { id: "za_beads", name: "Trade Beads", cat: "collectible", price: 7200, desc: "Glass beads older than the borders." },
    za_wine: { id: "za_wine", name: "Pinotage Crate", cat: "collectible", price: 16000, desc: "Six bottles, no export stamp." },
    ch_watch: { id: "ch_watch", name: "Chronograph", cat: "collectible", price: 96000, desc: "Swiss, numbered, on no register anywhere." }
  };

  var BY_ID = {};
  (function () {
    for (var i = 0; i < ITEMS.length; i++) BY_ID[ITEMS[i].id] = ITEMS[i];
  })();
  var TORN_BY_ID = {}, TORN_BY_SLUG = {};
  (function () {
    for (var i = 0; i < TORN.length; i++) {
      var t = TORN[i];
      if (!t) continue;
      TORN_BY_ID[t.id] = t;
      if (t.slug) TORN_BY_SLUG[t.slug] = t;
      if (typeof t.slug === "string") TORN_BY_SLUG[t.slug.replace(/_/g, "")] = t;
    }
  })();
  function tornItem(id) {
    if (id == null) return null;
    var k = String(id);
    if (TORN_BY_ID[k]) return TORN_BY_ID[k];
    if (TORN_BY_ID[Number(id)]) return TORN_BY_ID[Number(id)];
    return TORN_BY_SLUG[k] || null;
  }

  /* Moved from the shim (issue #59): the city's own 172-row item catalogue.
     The shim reads this same object as ITEMS. */
  /* Every city row gets the four things a catalogue must state: its type, its
     weight, its price (already on the row) and its role. Ours: the weights
     are a nominal figure per family; the city table never published one. */
  var CITY_FAMILY = {
    weapon:      { type: "weapon",      slot: "gear",       role: "equip", weight: 2.5 },
    armor:       { type: "armor",       slot: "gear",       role: "equip", weight: 2.0 },
    medical:     { type: "medical",     slot: "consumable", role: "use",   weight: 0.5 },
    drug:        { type: "drug",        slot: "consumable", role: "use",   weight: 0.1 },
    booster:     { type: "booster",     slot: "other",      role: "use",   weight: 0.3 },
    collectible: { type: "collectible", slot: "other",      role: "sell",  weight: 0.4 }
  };
  /* The five city-only consumables whose effect the shim knew and Torn's
     catalogue does not carry under this id. Ours: the effects are the city's
     own descriptions on these rows. */
  var CITY_USE = {
    beer:   { type: "alcohol", nerve: 1, cooldown: 60 },
    weed:   { type: "drug", cooldown: 60, cooldownMax: 90, addiction: 1, nerveMin: 8, nerveMax: 12 },
    edrink: { type: "energy", energy: 5, cooldown: 120 },
    fhc:    { type: "energy", energy: 30, happy: 260, cooldown: 120 },
    smoke:  { type: "booster", smokeCover: 1 }
  };
  (function () {
    var has = Object.prototype.hasOwnProperty, id, row, fam, ov, k;
    for (id in CITY) {
      if (!has.call(CITY, id)) continue;
      row = CITY[id];
      fam = CITY_FAMILY[row.cat] || CITY_FAMILY.collectible;
      ov = CITY_USE[id] || null;
      row.type = (ov && ov.type) || fam.type;
      row.role = fam.role;
      row.slot = fam.slot;
      row.weight = fam.weight;
      if (ov) {
        for (k in ov) if (has.call(ov, k) && k !== "type") row[k] = ov[k];
        if (ITEM_TYPES[row.type]) row.slot = ITEM_TYPES[row.type].slot;
      }
    }
  })();

  /* New Torn rows share names with the city's original consumables. Copy the
     published effect fields (energy, nerve, happy, lifePct, minutes, clock)
     where they exist so using a newly stocked item pays what its old twin did. */
  (function () {
    var EFFECT_KEYS = ["energy", "nerve", "happy", "happyMin", "happyMax", "nerveMin", "nerveMax",
      "lifePct", "minutes", "cooldown", "cooldownMax", "addiction", "healPct", "hospReduce"];
    var byName = {}, i, j, row, key, t;
    function norm(v) { return String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
    for (i = 0; i < ITEMS.length; i++) { row = ITEMS[i]; if (row && row.name) byName[norm(row.name)] = row; }
    for (key in CITY) if (Object.prototype.hasOwnProperty.call(CITY, key)) {
      row = CITY[key]; if (row && row.name) byName[norm(row.name)] = row;
    }
    for (i = 0; i < TORN.length; i++) {
      t = TORN[i]; if (!t || !t.name) continue;
      row = byName[norm(t.name)];
      if (!row) continue;
      for (j = 0; j < EFFECT_KEYS.length; j++) {
        var k = EFFECT_KEYS[j];
        if (row[k] != null && t[k] == null) t[k] = row[k];
      }
      if (row.cost && !t.cost) t.cost = row.cost;
    }
  })();

  function itemById(id) {
    if (BY_ID[id] || CITY[id]) return BY_ID[id] || CITY[id];
    /* M42: books.js pushes its rows into ITEMS at load, so look there before
       asking the places module. */
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i] && ITEMS[i].id === id) return ITEMS[i];
    var torn = tornItem(id);
    if (torn) return torn;
    return (RC.places && RC.places.itemById ? RC.places.itemById(id) : null) || null;
  }
  function cityItem(id) { return CITY[id] || null; }

  function itemsOfType(type) {
    var out = [], i;
    for (i = 0; i < ITEMS.length; i++) if (ITEMS[i].type === type) out.push(ITEMS[i]);
    return out;
  }

  /* ------------------------------------------------------------ inventory
     A list of { id, qty, at, rowId }, which is the shape save.js writes. */
  /* M42: a used book leaves a display copy behind. `used` rows are shown in
     the bag but never counted as usable stock and never taken by a use. */
  function invCount(s, id) {
    var inv = s.player.inventory || [], i, total = 0;
    for (i = 0; i < inv.length; i++) if (inv[i].id === id && !inv[i].used) total += inv[i].qty || 0;
    return total;
  }

  function invAdd(s, id, n, opts) {
    n = n == null ? 1 : n;
    var inv = s.player.inventory || (s.player.inventory = []), i;
    if (opts && opts.used) {
      inv.push({ id: id, qty: Math.min(STACK_CAP, n), at: RC.env.now(), rowId: RC.env.newId("row"), used: true });
      return Math.min(STACK_CAP, n);
    }
    for (i = 0; i < inv.length; i++) {
      if (inv[i].id === id && !inv[i].used && (inv[i].qty || 0) < STACK_CAP) {
        inv[i].qty = Math.min(STACK_CAP, (inv[i].qty || 0) + n);
        return inv[i].qty;
      }
    }
    // Ours: a row carries its own rowId, so part of a stack can be listed or
    // sold on its own, and the stamp it arrived at.
    inv.push({ id: id, qty: Math.min(STACK_CAP, n), at: RC.env.now(), rowId: RC.env.newId("row") });
    return Math.min(STACK_CAP, n);
  }

  function invTake(s, id, n) {
    n = n == null ? 1 : n;
    var inv = s.player.inventory || [], i, left = n;
    for (i = 0; i < inv.length && left > 0; i++) {
      if (inv[i].id === id && !inv[i].used) {
        var take = Math.min(left, inv[i].qty || 0);
        inv[i].qty -= take;
        left -= take;
        if (inv[i].qty <= 0) { inv.splice(i, 1); i--; }
      }
    }
    return left === 0;
  }

  /* ------------------------------------------------------------- cooldown */
  function boosterReady(s, now) { return (s.player.boosterUntil || 0) <= (now || RC.env.now()); }

  function boosterLeft(s, now) {
    var left = (s.player.boosterUntil || 0) - (now || RC.env.now());
    return left > 0 ? left : 0;
  }

  function addBooster(s, minutes, now) {
    var t = now || RC.env.now();
    var base = Math.max(t, s.player.boosterUntil || 0);
    /* M42: Self Control Is For Losers cuts all consumable cooldowns. */
    var cut = Math.max(0, 1 + util.bonus(s, "consumableCd"));
    s.player.boosterUntil = base + minutes * cut * util.MIN;
  }

  /* ---------------------------------------------------------- medical clock
     Every kit feeds one medical timer, which Torn calls the medical cooldown.
     Each use adds that item's own 10, 15, 20 or 30 minutes, and a player at or
     over 6 hours cannot take another until the timer falls back under.
     https://wiki.torn.com/wiki/Medical */
  var MED_COOLDOWN_MAX = 360;

  function medicalLeft(s, now) {
    var left = (s.player.medicalCooldown || 0) - (now || RC.env.now());
    return left > 0 ? left : 0;
  }

  function medicalReady(s, now) {
    return medicalLeft(s, now) < MED_COOLDOWN_MAX * util.MIN;
  }

  function addMedical(s, minutes, now) {
    var t = now || RC.env.now();
    /* M42: Going Back For More cuts all medical cooldowns. */
    var cut = Math.max(0, 1 + util.bonus(s, "medicalCd"));
    s.player.medicalCooldown = Math.max(t, s.player.medicalCooldown || 0) + minutes * cut * util.MIN;
  }

  /* ----------------------------------------------------------------- use */
  function use(s, body, rnd) {
    var id = typeof body === "string" ? body : (body && (body.item || body.id));
    var dice = rnd || RC.env.rnd;
    var item = itemById(id);
    if (!item) throw new util.Fail("There is no such item.");

    /* M26: a cell refuses every use but the Lawyer's Business Card, which is
       the one exception on Torn's own page. RC.jail owns both rules. */
    var jail = RC.jail;
    if (jail && jail.inJail(s)) {
      if (id === jail.CARD_ID) return jail.lawyerCard(s);
      throw new util.Fail("You cannot use items in a cell.");
    }
    if (jail && id === jail.CARD_ID) {
      throw new util.Fail("You can use that only in a cell.");
    }

    /* Issue #59: the city rows. A smoke grenade is loaded, a weapon or a piece
       of armour goes into its worn slot, and a collectible is refused with its
       own reason instead of the old "no such item". */
    if (item.smokeCover) {
      if (invCount(s, id) < 1) throw new util.Fail("You do not have one of those.");
      if ((s.player.smoke || 0) > 0) throw new util.Fail(item.name + " is already loaded. Throw it in a fight first.");
      s.player.smoke = 1;
      invTake(s, id, 1);
      return { ok: true, item: id, type: item.type, smoke: 1 };
    }
    /* M42: a book is used through the one use verb; a supply pack opens. */
    if (item.type === "book") return RC.books.read(s, id, RC.env.now());
    if (item.type === "supply_pack") return RC.books.openPack(s, id, RC.env.now());
    if (item.type === "weapon" || item.type === "armor") {
      if (invCount(s, id) < 1) throw new util.Fail("You do not have one of those.");
      s.player.equipped = s.player.equipped || {};
      if (item.type === "weapon") s.player.equipped.weapon = id;
      else s.player.equipped.armor = id;
      return { ok: true, item: id, type: item.type, equipped: id, slot: item.type };
    }
    if (item.type === "collectible") {
      throw new util.Fail("Collectibles cannot be used. Sell them from the Items page.");
    }

    var type = ITEM_TYPES[item.type];
    if (!type || type.slot !== "consumable") throw new util.Fail("You cannot use that.");
    if (invCount(s, id) < 1) throw new util.Fail("You do not have one of those.");

    var now = RC.env.now();
    var cd = BOOSTER[item.type] || 0;

    /* Two different clocks. Energy drinks, alcohol and candy share the one
       booster timer Torn describes; a drug has its own cooldown per drug. */
    if (cd > 0 && !boosterReady(s, now)) {
      throw new util.Fail("The booster is still working. " + util.countdown(s.player.boosterUntil) + " left.");
    }
    if (item.type === "drug") {
      var until = (s.player.activeDrugs || {})[item.id] || 0;
      if (until > now) throw new util.Fail("That one is still working. " + util.countdown(until) + " left.");
    }
    if (item.type === "medical" && !medicalReady(s, now)) {
      throw new util.Fail("The doctor will not see you again yet. " +
        util.countdown(s.player.medicalCooldown) + " left.");
    }

    var p = s.player;
    var out = { ok: true, item: id, type: item.type };

    /* M23: a live event scales the figure the item already pays. */
    var ev = RC.events;
    if (item.type === "energy") {
      /* A drink stacks past the bar and stops at the 1,000 the wiki states. */
      var drink = item.energy * (ev ? ev.eventMult(s, "energyDrink", now) : 1) * (1 + util.bonus(s, "energyDrink"));
      p.energy = Math.min(RC.clock.ENERGY_STORAGE, (p.energy || 0) + drink);
      out.energy = drink;
      /* The Feathery Hotel Coupon carries happiness beside its energy. */
      if (item.happy) {
        p.happiness = Math.min(RC.clock.HAPPY_TEMP_MAX, (p.happiness || 0) + item.happy);
        out.happy = item.happy;
      }
    } else if (item.type === "alcohol") {
      var nerveGain = item.nerve * (ev ? ev.eventMult(s, "alcohol", now) : 1) * (1 + util.bonus(s, "alcohol"));
      if (item.id === "bottle_of_beer" && ev) nerveGain = item.nerve * ev.eventMult(s, "beerNerve", now) * (1 + util.bonus(s, "alcohol"));
      p.nerve = Math.min(NERVE_GUARD, (p.nerve || 0) + nerveGain);
      out.nerve = nerveGain;
    } else if (item.type === "candy") {
      var happyGain = item.happy * (ev ? ev.eventMult(s, "candyHappy", now) : 1) * (1 + util.bonus(s, "candy"));
      p.happiness = Math.min(RC.clock.HAPPY_TEMP_MAX, (p.happiness || 0) + happyGain);
      out.happy = happyGain;
    } else if (item.type === "medical") {
      var cap = util.maxLife(s);
      var heal = Math.round(cap * (item.lifePct / 100));
      p.life = Math.min(cap, (p.life || 0) + heal);
      if (p.hospitalUntil > now) {
        var left = p.hospitalUntil - now - item.minutes * util.MIN;
        p.hospitalUntil = left > 0 ? now + left : 0;
      }
      addMedical(s, item.cooldown || 0, now);
      out.heal = heal;
      out.hospitalCleared = !(p.hospitalUntil > now);
      out.medicalCooldown = s.player.medicalCooldown;
    } else if (item.type === "drug") {
      p.drugsTaken = (p.drugsTaken || 0) + 1;
      /* Torn publishes what the dose moves beside what it costs, so the meter
         is filled here with the drug's own numbers, the ranges rolled. */
      if (item.energy) {
        p.energy = Math.max(0, Math.min(RC.clock.ENERGY_STORAGE, (p.energy || 0) + item.energy));
      }
      var doseHappy = item.happyMax
        ? item.happyMin + dice() * (item.happyMax - item.happyMin)
        : (item.happy || 0);
      if (doseHappy) p.happiness = Math.min(RC.clock.HAPPY_TEMP_MAX, (p.happiness || 0) + Math.round(doseHappy));
      var doseNerve = item.nerveMax
        ? item.nerveMin + dice() * (item.nerveMax - item.nerveMin)
        : (item.nerve || 0);
      /* M23: 420 Day triples the nerve from Cannabis and nothing else. */
      if (doseNerve && item.id === "cannabis" && ev) doseNerve *= ev.eventMult(s, "cannabisNerve", now);
      if (doseNerve) p.nerve = Math.min(NERVE_GUARD, (p.nerve || 0) + Math.round(doseNerve));
      p.addiction = p.addiction || {};
      /* M42: Hot Turkey (-1.00) adds no addiction; the merit addiction
         mitigation key also lands here. */
      var addictionAdd = Math.max(0, Math.round((item.addiction || 0) * Math.max(0, 1 + util.bonus(s, "addiction"))));
      if (addictionAdd) p.addiction[item.id] = (p.addiction[item.id] || 0) + addictionAdd;
      p.activeDrugs = p.activeDrugs || {};
      /* A drug's published cooldown is a range. The roll lands inside it, the
         same way the game rolls every other range. */
      var lo = item.cooldown || 0;
      var hi = Math.max(lo, item.cooldownMax || lo);
      var mins = lo + dice() * (hi - lo);
      p.activeDrugs[item.id] = now + Math.round(mins) * util.MIN;
      out.addiction = item.addiction || 0;
      out.drugUntil = p.activeDrugs[item.id];
    }

    invTake(s, id, 1);
    if (RC.awards) {
      RC.awards.bump(s, "items.used", 1);
      RC.awards.bump(s, "items.consumed[" + item.type + "]", 1);
      if (item.type === "medical") RC.awards.bump(s, "items.usedMedical", 1);
      if (item.type === "drug") RC.awards.bump(s, "drugs.used[" + id + "]", 1);
    }
    if (cd > 0) addBooster(s, cd, now);
    /* M23: eating a drug is an event in the player's own log. */
    if (item.type === "drug" && RC.events) {
      RC.events.append(s, "drug", "You took " + item.name + ".", { at: now, data: { item: id } });
    }
    return out;
  }

  RC.actions.register("use", function (s, body) { return use(s, body); });

  RC.items = {
    ITEM_TYPES: ITEM_TYPES,
    GROUPS: GROUPS,
    CATALOG: TORN,
    TORN_ITEMS: TORN,
    tornadoCount: TORN.length,
    tornItem: tornItem,
    itemGroup: itemGroup,
    itemCategory: itemCategory,
    ITEMS: ITEMS,
    CITY: CITY,
    CITY_FAMILY: CITY_FAMILY,
    BOOSTER: BOOSTER,
    MED_COOLDOWN_MAX: MED_COOLDOWN_MAX,
    medicalReady: medicalReady,
    medicalLeft: medicalLeft,
    addMedical: addMedical,
    STACK_CAP: STACK_CAP,
    NERVE_GUARD: NERVE_GUARD,
    itemById: itemById,
    cityItem: cityItem,
    itemsOfType: itemsOfType,
    invCount: invCount,
    invAdd: invAdd,
    invTake: invTake,
    boosterReady: boosterReady,
    boosterLeft: boosterLeft,
    use: use
  };
})(typeof window !== "undefined" ? window : globalThis);
