/* M6 - systems/items.js
 *
 * Every consumable Torn publishes, the shared booster cooldown, and the use
 * action. Gear (weapons and armour) lives in systems/gear.js next to this one,
 * because combat is the only thing that reads it.
 *
 * Owns:  ITEM_TYPES, ITEMS, itemById, itemsOfType, boosterReady, boosterLeft,
 *        invCount, invAdd, invTake, use, the "use" action.
 * Needs: RC.util, RC.clock, RC.actions, RC.save.
 * Exposes: RC.items.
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
    booster:  { type: "booster",  slot: "other" }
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

  /* Which published category this city's own item types fall under. Ours: the
     catalogue does not split weapons by slot, so a weapon is shown as Weapons. */
  var TYPE_GROUP = {
    weapon: "equipment", armor: "equipment",
    medical: "supplies", drug: "supplies", energy: "supplies", alcohol: "supplies",
    candy: "supplies", booster: "supplies", material: "supplies", tool: "supplies", special: "supplies",
    book: "books"
  };
  var TYPE_CATEGORY = {
    weapon: "Weapons", armor: "Armor",
    medical: "Medical", drug: "Drugs", energy: "Energy Drinks", alcohol: "Alcohol",
    candy: "Candy", booster: "Other Boosters", material: "Materials", tool: "Tools", special: "Special",
    book: "Books"
  };
  /* Not published: the button names and how the page sorts its rows. */
  var UNPUBLISHED = ["Button names and labels", "The sort order of the items page"];

  function itemGroup(item) { return (item && TYPE_GROUP[item.type]) || "shopping"; }
  function itemCategory(item) { return (item && TYPE_CATEGORY[item.type]) || "Miscellaneous"; }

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

  var BY_ID = {};
  (function () {
    for (var i = 0; i < ITEMS.length; i++) BY_ID[ITEMS[i].id] = ITEMS[i];
  })();

  function itemById(id) { return BY_ID[id] || null; }

  function itemsOfType(type) {
    var out = [], i;
    for (i = 0; i < ITEMS.length; i++) if (ITEMS[i].type === type) out.push(ITEMS[i]);
    return out;
  }

  /* ------------------------------------------------------------ inventory
     A list of { id, qty, at, rowId }, which is the shape save.js writes. */
  function invCount(s, id) {
    var inv = s.player.inventory || [], i;
    for (i = 0; i < inv.length; i++) if (inv[i].id === id) return inv[i].qty || 0;
    return 0;
  }

  function invAdd(s, id, n) {
    n = n == null ? 1 : n;
    var inv = s.player.inventory || (s.player.inventory = []), i;
    for (i = 0; i < inv.length; i++) {
      if (inv[i].id === id && (inv[i].qty || 0) < STACK_CAP) {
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
    var inv = s.player.inventory || [], i;
    for (i = 0; i < inv.length; i++) {
      if (inv[i].id === id) {
        if ((inv[i].qty || 0) < n) return false;
        inv[i].qty -= n;
        if (inv[i].qty <= 0) inv.splice(i, 1);
        return true;
      }
    }
    return false;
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
    s.player.boosterUntil = base + minutes * util.MIN;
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
    s.player.medicalCooldown = Math.max(t, s.player.medicalCooldown || 0) + minutes * util.MIN;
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
      var drink = item.energy * (ev ? ev.eventMult(s, "energyDrink", now) : 1);
      p.energy = Math.min(RC.clock.ENERGY_STORAGE, (p.energy || 0) + drink);
      out.energy = drink;
    } else if (item.type === "alcohol") {
      var nerveGain = item.nerve * (ev ? ev.eventMult(s, "alcohol", now) : 1);
      if (item.id === "bottle_of_beer" && ev) nerveGain = item.nerve * ev.eventMult(s, "beerNerve", now);
      p.nerve = Math.min(NERVE_GUARD, (p.nerve || 0) + nerveGain);
      out.nerve = nerveGain;
    } else if (item.type === "candy") {
      var happyGain = item.happy * (ev ? ev.eventMult(s, "candyHappy", now) : 1);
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
      p.addiction[item.id] = (p.addiction[item.id] || 0) + (item.addiction || 0);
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
    UNPUBLISHED: UNPUBLISHED,
    itemGroup: itemGroup,
    itemCategory: itemCategory,
    ITEMS: ITEMS,
    BOOSTER: BOOSTER,
    MED_COOLDOWN_MAX: MED_COOLDOWN_MAX,
    medicalReady: medicalReady,
    medicalLeft: medicalLeft,
    addMedical: addMedical,
    STACK_CAP: STACK_CAP,
    NERVE_GUARD: NERVE_GUARD,
    itemById: itemById,
    itemsOfType: itemsOfType,
    invCount: invCount,
    invAdd: invAdd,
    invTake: invTake,
    boosterReady: boosterReady,
    boosterLeft: boosterLeft,
    use: use
  };
})(typeof window !== "undefined" ? window : globalThis);
