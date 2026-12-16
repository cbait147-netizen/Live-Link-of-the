/* M28 - systems/city.js
 *
 * The city page: the two tabs (Quick Links and Map), the thirty-four Torn
 * places, our own places, the five territory views, and the respect a block
 * pays a day.
 *
 * Owns:  BLOCK_RESPECT, SECTOR_MULT, SIZE_MULT, DENSITY_MULT, WAR, RACKETS,
 *        VIEWS, PLACES, TERRITORIES, CATEGORIES, CATEGORY_ORDER, TORN_GROUPS,
 *        TORN_PLACES, OUR_GROUP, QUICK_SORTS, keyOfSymbols, quickLinks,
 *        popularity, recordOpen, placeById, placesByZone, dailyRespect,
 *        respectOf, held, view, openPlace, openTornPlace, racketOutput,
 *        racketDaily, wallSlots, warGoal, warStatus, canStartWar, startWar,
 *        joinWall, resolveWar, warAttackRespect, factionIncome.
 * Needs: RC.util, RC.faction (for the blocks a crew holds), RC.save.
 * Exposes: RC.city.
 *
 * Torn numbers, with the page each came from:
 *   - A territory pays a base of 15 respect a day.
 *   - The sector multiplies it: sector 7 x1.00, 6 x1.25, 5 x1.50, 4 x1.75,
 *     3 x2.00, 2 x2.25, 1 x2.50.
 *   - The size multiplies it: size 1 x1.00, 2 x1.25, 3 x1.50, 4 x1.75,
 *     5 x2.00.
 *   - The map has five views under the zoom tools: view territory, view block
 *     racket, view block sector, view block density and view block size.
 *     https://wiki.torn.com/wiki/City
 *     https://wiki.torn.com/wiki/Territory
 *   - Repeated levels of a racket double the supplied resource; issue #62
 *     phase 3 lists Torn's eleven racket types with their resources and level
 *     1 figures (https://wiki.torn.com/wiki/Racket).
 *   - Territory war, issue #62 phase 4: 10 members, 5 energy for an empty
 *     wall spot, walls of 5 to 30, goal 50,000 x wall spots, 72 hours, 17
 *     territories, 60-second reservations, one point a second, x2 war
 *     respect, and the three cooldowns (https://wiki.torn.com/wiki/Territory).
 *
 * Ours, not Torn's:
 *   - The layout of this city: which block sits in which sector, its size, its
 *     density, its slots, its racket and its racket level. Torn prints no
 *     block table, so this is our map.
 *   - The place list is the rail this city already draws. Each pin opens the
 *     page that owns the place, so the map never invents a destination.
 *   - A held block pays its daily respect plus the daily output of the racket
 *     standing on it (factionIncome).
 *   - Issue #62: the seven Quick Links groups follow Template:City, in the
 *     issue table's order (our choice). The six pin categories and their hex
 *     colours are our choice too; Torn publishes neither the hex values nor
 *     the place-to-category map. Popularity is our own figure: how many times
 *     the place was opened in this save, highest first, ties by name.
 *   - The sixteen pins Torn does not have stay in one extra group, «عندنا بس»
 *     (our own), in Miscellaneous. Nothing is deleted.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: the base figure and the three ladders that scale it. */
  var BLOCK_RESPECT = 15;
  var SECTOR_MULT = { 7: 1.00, 6: 1.25, 5: 1.50, 4: 1.75, 3: 2.00, 2: 2.25, 1: 2.50 };
  var SIZE_MULT = { 1: 1.00, 2: 1.25, 3: 1.50, 4: 1.75, 5: 2.00 };
  var DENSITY_MULT = { "Empty fields": 1.00, "Buildings": 2.00, "Landmark": 3.00 };
  /* Issue #63: the blocks show by default, with no need to tick Show territories. */
  var FULL_VIEW_DEFAULT = true;
  var HOUR = 3600000, DAY = 86400000;

  /* Issue #62 phase 4: Torn's territory war figures (https://wiki.torn.com/wiki/Territory,
     sections Territory Warfare and Control). All from the wiki; the wall slots
     per block are our own design inside Torn's 5 to 30. */
  var WAR = {
    MIN_MEMBERS: 10,            // at least 10 members to assault or claim
    EMPTY_SLOT_ENERGY: 5,       // joining an empty wall spot costs 5 energy
    WALL_MIN: 5,                // wall holds between 5 and 30 spots
    WALL_MAX: 30,
    GOAL_PER_SLOT: 50000,       // score goal = 50,000 x wall spots
    GOAL_MIN: 250000,           // 5 spots x 50,000
    GOAL_MAX: 1500000,          // 30 spots x 50,000
    MAX_HOURS: 72,              // an assault fails after 72 hours
    FASTEST_WIN_HOURS: 14,      // trivia: fastest possible win
    MAX_DAYS: 3,                // trivia: longest war
    MAX_TERRITORIES: 17,        // a faction holds up to 17 territories
    RESERVE_SECONDS: 60,        // a cleared wall spot stays reserved 60 seconds
    POINT_PER_SECOND: 1,        // one point per second per spot on the wall
    WAR_RESPECT_MULT: 2,        // war-related attacks pay x2 respect (Patch #39)
    COOLDOWN_HOURS: 72,         // lost-all and lost-war cooldowns
    REATTACK_DAYS: 90,          // any war on the same territory in 90 days
    JOIN_LOCK_PATCH: 119        // a member who joined after the war began cannot join the wall
  };

  /* Torn: the five zoom views, in the order the map lists them. */
  var VIEWS = [
    { id: "territory", name: "View territory", note: "Blocks shaded by the crew that holds them." },
    { id: "racket", name: "View block racket", note: "The racket standing on each block." },
    { id: "sector", name: "View block sector", note: "Blocks grouped by sector." },
    { id: "density", name: "View block density", note: "Blocks coloured by daily respect, green lowest and red highest." },
    { id: "size", name: "View block size", note: "The size band of each block." }
  ];

  /* Issue #62 phase 3: Torn's eleven racket types (https://wiki.torn.com/wiki/Racket,
     section Racket Types). Every level doubles the supplied resource, and each
     block spawns at level 1. Street Surgeon supplies either Medical or
     Pharmaceutical items; the rest supply one thing. */
  var RACKETS = [
    { id: "illegal-casino",    name: "Illegal Casino",      resource: "Cash",                        kind: "cash",   level1: 25000000 },
    { id: "money-launderer",   name: "Money Launderer",     resource: "Cash",                        kind: "cash",   level1: 10000000 },
    { id: "protection-racket", name: "Protection Racket",   resource: "Cash",                        kind: "cash",   level1: 5000000 },
    { id: "point-broker",      name: "Point Broker",        resource: "Points",                      kind: "points", level1: 500 },
    { id: "street-surgeon",    name: "Street Surgeon",      resource: "Medical or Pharmaceutical items", kind: "items", level1: { medical: 25, pharmaceutical: 5 } },
    { id: "bordello",          name: "Bordello",            resource: "Erotic DVDs",                 kind: "items",  level1: 5 },
    { id: "arms-dealer",       name: "Arms Dealer",         resource: "Temporary items",             kind: "items",  level1: 25 },
    { id: "drugs-lab",         name: "Drugs Lab",           resource: "Drugs",                       kind: "items",  level1: 25 },
    { id: "cannabis-factory",  name: "Cannabis Factory",    resource: "Cannabis",                    kind: "items",  level1: 25 },
    { id: "truck-stop",        name: "Truck Stop",          resource: "Energy Cans",                 kind: "items",  level1: 10 },
    { id: "bootleg-distillery", name: "Bootleg Distillery", resource: "Alcohol (Moonshine)",         kind: "items",  level1: 10 }
  ];
  var RACKET_NAMES = RACKETS.map(function (r) { return r.name; });

  function racketByName(nameOrId) {
    for (var i = 0; i < RACKETS.length; i++) {
      if (RACKETS[i].name === nameOrId || RACKETS[i].id === nameOrId) return RACKETS[i];
    }
    return null;
  }

  /* Level 1 is the base figure; every later level doubles it (level n = level 1
     x 2^(n-1)), so level 5 is sixteen times level 1. */
  function racketOutput(nameOrId, level) {
    var r = racketByName(nameOrId);
    if (!r) return 0;
    var n = Math.max(1, Math.min(5, Math.floor(Number(level) || 1)));
    var mult = Math.pow(2, n - 1);
    if (typeof r.level1 === "number") return r.level1 * mult;
    var out = {};
    Object.keys(r.level1).forEach(function (k) { out[k] = r.level1[k] * mult; });
    return out;
  }

  /* ------------------------------------------------------------------ issue #62
     The six pin categories and their colours (issue 1.5, ours). */
  var CATEGORIES = {
    Financial:      { name: "Financial",      color: "#1D6FE0" },
    Administrative: { name: "Administrative", color: "#6B46C1" },
    Shopping:       { name: "Shopping",       color: "#D97706" },
    Leisure:        { name: "Leisure",        color: "#DB2777" },
    "Real Estate":  { name: "Real Estate",    color: "#059669" },
    Miscellaneous:  { name: "Miscellaneous",  color: "#64748B" }
  };
  var CATEGORY_ORDER = ["Financial", "Administrative", "Shopping", "Leisure", "Real Estate", "Miscellaneous"];

  /* Issue #63 and #65: the thirty-four Torn places, in the seven Quick Links
     groups of the owner's list (Template:City names). Issue #65 removed Church
     and Casino from this table. `route` opens a shell screen, `page` opens the
     rail's own page, and no destination means the place is not built yet. */
  var TORN_GROUPS = [
    { id: "west-side", name: "West Side", places: [
      { id: "education",   name: "Education",     category: "Miscellaneous", pin: "education",   page: "Education" },
      { id: "yourgym",     name: "Your Gym",      category: "Miscellaneous", pin: "gym",         page: "Gym" }
    ] },
    { id: "north-side", name: "North Side", places: [
      { id: "bazaardirectory", name: "Bazaar Directory", category: "Shopping",  pin: "bazaar", route: "bazaar" },
      { id: "itemmarket",      name: "Item Market",      category: "Shopping" },
      { id: "pointsbuilding",  name: "Points Building",  category: "Shopping",  pin: "points", page: "Points" },
      { id: "pointsmarket",    name: "Points Market",    category: "Financial", route: "pointsmarket" }
    ] },
    { id: "red-light", name: "Red-Light", places: [
      { id: "dump",      name: "Dump",       category: "Miscellaneous", pin: "dump", route: "dump" },
      { id: "loanshark", name: "Loan Shark", category: "Financial", pin: "loanshark", route: "loanshark" }
    ] },
    { id: "residential", name: "Residential", places: [
      { id: "estateagents", name: "Estate Agents", category: "Real Estate", pin: "estateagents", route: "estateagents" },
      { id: "yourproperty", name: "Your Property", category: "Real Estate", pin: "properties", page: "Properties" }
    ] },
    { id: "city-center", name: "City Center", places: [
      { id: "chroniclearchives", name: "Chronicle Archives", category: "Administrative", pin: "chronicle", route: "chronicle" },
      { id: "cityhall",          name: "City Hall",          category: "Administrative", pin: "cityhall", route: "cityhall" },
      { id: "communitycenter",   name: "Community Center",   category: "Leisure",        pin: "community", route: "community" },
      { id: "hospital",          name: "Hospital",           category: "Miscellaneous",  pin: "hospital", page: "Hospital" },
      { id: "jail",              name: "Jail",               category: "Miscellaneous",  pin: "jail", page: "Jail" },
      { id: "playercommittee",   name: "Player Committee",   category: "Administrative", pin: "committee", route: "committee" },
      { id: "staff",             name: "Staff",              category: "Administrative", pin: "staff", route: "staff" },
      { id: "visitorcenter",     name: "Visitor Center",     category: "Administrative", pin: "visitor", route: "visitor" }
    ] },
    { id: "financial", name: "Financial", places: [
      { id: "bank",          name: "Bank",          category: "Financial", pin: "bank", page: "Bank" },
      { id: "donatorhouse",  name: "Donator House", category: "Financial", pin: "donator", route: "donator" },
      { id: "messaginginc",  name: "Messaging Inc", category: "Financial", route: "messages" }
    ] },
    { id: "east-side", name: "East Side", places: [
      { id: "bigals",       name: "Big Al's Gun Shop", category: "Shopping",       pin: "bigal", route: "bigal" },
      { id: "bitsnbobs",    name: "Bits 'n' Bobs",     category: "Shopping",       pin: "bitsnbobs", route: "bitsnbobs" },
      { id: "cyberforce",   name: "Cyber Force",       category: "Shopping",       pin: "cyberforce", route: "cyberforce" },
      { id: "docks",        name: "Docks",             category: "Shopping",       pin: "docks", route: "docks" },
      { id: "jewelrystore", name: "Jewelry Store",     category: "Shopping",       pin: "jewelry", route: "jewelry" },
      { id: "pawnshop",     name: "Pawn Shop",         category: "Shopping",       pin: "pawnshop", route: "pawnshop" },
      { id: "pharmacy",     name: "Pharmacy",          category: "Shopping",       pin: "pharmacy", route: "pharmacy" },
      { id: "postoffice",   name: "Post Office",       category: "Administrative", pin: "postoffice", route: "postoffice" },
      { id: "printstore",   name: "Print Store",       category: "Shopping",       pin: "printstore", route: "printstore" },
      { id: "recycling",    name: "Recycling Center",  category: "Shopping",       pin: "recycling", route: "recycling" },
      { id: "superstore",   name: "Super Store",       category: "Shopping",       pin: "superstore", route: "superstore" },
      { id: "sweetshop",    name: "Sweet Shop",        category: "Shopping",       pin: "sweetshop", route: "sweetshop" },
      { id: "tcclothing",   name: "TC Clothing",       category: "Shopping",       pin: "tcclothing", route: "tcclothing" }
    ] }
  ];

  /* Issue 1.6: the sixteen pins we have that Torn's city list does not. They
     stay visible in one extra group at the end of Quick Links, as our own. */
  var OUR_GROUP = { id: "ours", name: "عندنا بس", category: "Miscellaneous" };
  var OUR_PIN_IDS = ["items", "awards", "crimes", "fight", "market", "jobs", "mercenary",
    "faction", "newspaper", "hof", "armory", "events", "map", "hunting", "profile", "settings"];
  /* Issue #63: the seven places that left Torn's city list (Travel Agency,
     Auction House, Missions, Raceway, Museum, Stock Market, Nikeh Performance)
     are still in this game, so they move to «عندنا بس» and nothing is deleted. */
  var OUR_EXTRA = [
    { id: "travelagency", name: "Travel Agency",     category: "Miscellaneous", pin: "travel",   page: "Travel Agency" },
    { id: "auctionhouse", name: "Auction House",     category: "Shopping",       route: "auction" },
    { id: "missions",     name: "Missions",          category: "Miscellaneous", pin: "missions", page: "Missions" },
    { id: "raceway",      name: "Raceway",           category: "Leisure",        route: "racing" },
    { id: "museum",       name: "Museum",            category: "Leisure",        pin: "museum",   route: "museum" },
    { id: "stockmarket",  name: "Stock Market",      category: "Financial",      route: "exchange" },
    { id: "nikeh",        name: "Nikeh Performance", category: "Shopping",       pin: "nikeh",    route: "nikeh" }
  ];

  /* Issue #69 part 4: places appear as they unlock instead of always showing.
     Travel Agency at level 15, Museum on the History bachelor (id read from
     RC.education), Stock Market on the stockTicker item; Missions, Raceway and
     Nikeh Performance are hidden at level 1 (reason unconfirmed); Auction House
     does not exist in Torn and stays hidden. */
  function historyBachelorId() {
    var E = RC.education;
    if (!E || !E.COURSES) return null;
    for (var i = 0; i < E.COURSES.length; i++) {
      var c = E.COURSES[i];
      if (c.degree === "History" && /bachelor/i.test(c.name || "")) return c.id;
    }
    return null;
  }
  function hasHistoryBachelor(s) {
    var id = historyBachelorId();
    if (!id || !s || !s.player) return false;
    return (s.player.courses || []).indexOf(id) >= 0;
  }
  function hasStockTicker(s) {
    if (RC.exchange && typeof RC.exchange.hasTicker === "function") return RC.exchange.hasTicker(s);
    return !!(s && s.player && s.player.stockTicker);
  }
  function placeUnlocked(s, p) {
    if (!p) return false;
    var level = (s && s.player && s.player.level) || 1;
    if (p.id === "travelagency") return level >= 15;
    if (p.id === "museum") return hasHistoryBachelor(s);
    if (p.id === "stockmarket") return hasStockTicker(s);
    if (p.id === "bazaar") return !!(s && s.player && s.player.bazaar);
    if (p.id === "missions" || p.id === "raceway" || p.id === "nikeh") return level > 1;
    if (p.id === "auctionhouse") return false;
    return true;
  }
  var QUICK_SORTS = [
    { id: "area", name: "Area" },
    { id: "type", name: "Type" },
    { id: "name", name: "Name" },
    { id: "popularity", name: "Popularity" }
  ];

  var TORN_PLACES = [];
  TORN_GROUPS.forEach(function (g) {
    g.places.forEach(function (p) {
      p.group = g.id;
      p.groupName = g.name;
      p.built = !!(p.route || p.page);
      TORN_PLACES.push(p);
    });
  });

  var TORN_BY_ID = {}, TORN_BY_PIN = {}, GROUP_BY_ID = {};
  TORN_GROUPS.forEach(function (g) { GROUP_BY_ID[g.id] = g; });
  TORN_PLACES.forEach(function (p) {
    TORN_BY_ID[p.id] = p;
    if (p.pin) TORN_BY_PIN[p.pin] = p;
  });

  /* The rail's places, each with a spot on the map. `route` opens a
     screen this file's sibling shell draws; `page` opens the rail's own page. */
  var PLACES = [
    { id: "home",       name: "Home",            page: "Home",          zone: "Residential", x: 33, y: 62 },
    { id: "items",      name: "Items",           page: "Items",         zone: "Residential", x: 22, y: 74 },
    { id: "awards",     name: "Awards & Merits", page: "Awards & Merits", zone: "City Center", x: 52, y: 44 },
    { id: "crimes",     name: "Crimes",          page: "Crimes",        zone: "Red-Light",   x: 63, y: 72 },
    { id: "gym",        name: "Gym",             page: "Gym",           zone: "West Side",   x: 17, y: 40 },
    { id: "fight",      name: "Fight Club",      page: "Fight Club",    zone: "Red-Light",   x: 72, y: 60 },
    { id: "market",     name: "Marketplace",     page: "Marketplace",   zone: "North Side",  x: 46, y: 18 },
    { id: "jobs",       name: "Job Centre",      page: "Job Centre",    zone: "Financial",   x: 60, y: 33 },
    { id: "education",  name: "Education",       page: "Education",     zone: "West Side",   x: 12, y: 52 },
    { id: "properties", name: "Properties",      page: "Properties",    zone: "Residential", x: 30, y: 84 },
    { id: "bank",       name: "Bank",            page: "Bank",          zone: "Financial",   x: 74, y: 36 },
    { id: "travel",     name: "Travel Agency",   page: "Travel Agency", zone: "West Side",   x: 24, y: 26 },
    { id: "mercenary",  name: "Mercenary",       page: "Mercenary",     zone: "East Side",   x: 85, y: 50 },
    { id: "jail",       name: "Jail",            page: "Jail",          zone: "City Center", x: 56, y: 56 },
    { id: "hospital",   name: "Hospital",        page: "Hospital",      zone: "City Center", x: 42, y: 52 },
    { id: "missions",   name: "Missions",        page: "Missions",      zone: "Red-Light",   x: 78, y: 70 },
    { id: "faction",    name: "Faction",         route: "faction",      zone: "East Side",   x: 88, y: 26 },
    { id: "newspaper",  name: "Newspaper",       route: "newspaper",    zone: "City Center", x: 64, y: 46 },
    { id: "hof",        name: "Hall of Fame",    page: "Hall of Fame",  zone: "Financial",   x: 68, y: 22 },
    { id: "points",     name: "Points",          page: "Points",        zone: "North Side",  x: 38, y: 30 },
    { id: "armory",     name: "Armory",          page: "Armory",        zone: "East Side",   x: 82, y: 78 },
    { id: "events",     name: "Event Log",       route: "events",       zone: "City Center", x: 50, y: 66 },
    { id: "map",        name: "City Map",        route: "citymap",      zone: "Outskirts",   x: 8, y: 16 },
    { id: "hunting",    name: "Hunting",         route: "hunting",      zone: "Outskirts",   x: 92, y: 88 },
    { id: "bazaar",     name: "Bazaar",          route: "bazaar",       zone: "North Side",  x: 56, y: 12 },
    { id: "museum",     name: "Museum",          route: "museum",       zone: "City Center", x: 34, y: 46 },
    { id: "profile",    name: "Profile",         route: "profile",      zone: "Residential", x: 26, y: 90 },
    { id: "settings",   name: "Settings",        route: "settings",     zone: "Residential", x: 16, y: 88 },
    /* Issue #60: the twenty-four Torn city places, in the issue order. */
    { id: "pharmacy",     name: "Pharmacy",           route: "pharmacy",     zone: "East Side",   x: 84, y: 76 },
    { id: "bigal",        name: "Big Al's Gun Shop",  route: "bigal",        zone: "East Side",   x: 88, y: 70 },
    { id: "dump",         name: "Dump",               route: "dump",         zone: "Red-Light",   x: 66, y: 78 },
    { id: "recycling",    name: "Recycling Center",   route: "recycling",    zone: "East Side",   x: 88, y: 88 },
    { id: "pawnshop",     name: "Pawn Shop",          route: "pawnshop",     zone: "East Side",   x: 80, y: 86 },
    { id: "loanshark",    name: "Loan Shark",         route: "loanshark",    zone: "Red-Light",   x: 70, y: 82 },
    { id: "docks",        name: "Docks",              route: "docks",        zone: "East Side",   x: 86, y: 84 },
    { id: "bitsnbobs",    name: "Bits 'n' Bobs",      route: "bitsnbobs",    zone: "East Side",   x: 90, y: 58 },
    { id: "superstore",   name: "Super Store",        route: "superstore",   zone: "East Side",   x: 80, y: 60 },
    { id: "printstore",   name: "Print Store",        route: "printstore",   zone: "East Side",   x: 76, y: 88 },
    { id: "cyberforce",   name: "Cyber Force",        route: "cyberforce",   zone: "East Side",   x: 84, y: 64 },
    { id: "jewelry",      name: "Jewelry Store",      route: "jewelry",      zone: "East Side",   x: 78, y: 78 },
    { id: "nikeh",        name: "Nikeh Performance",  route: "nikeh",        zone: "East Side",   x: 92, y: 48 },
    { id: "sweetshop",    name: "Sally's Sweet Shop", route: "sweetshop",    zone: "East Side",   x: 86, y: 72 },
    { id: "tcclothing",   name: "TC Clothing",        route: "tcclothing",   zone: "East Side",   x: 92, y: 76 },
    { id: "postoffice",   name: "Post Office",        route: "postoffice",   zone: "East Side",   x: 90, y: 66 },
    { id: "estateagents", name: "Estate Agents",      route: "estateagents", zone: "Residential", x: 36, y: 80 },
    { id: "cityhall",     name: "City Hall",          route: "cityhall",     zone: "City Center", x: 46, y: 40 },
    { id: "staff",        name: "Staff",              route: "staff",        zone: "City Center", x: 48, y: 58 },
    { id: "committee",    name: "Player Committee",   route: "committee",    zone: "City Center", x: 60, y: 52 },
    { id: "chronicle",    name: "Chronicle Archives", route: "chronicle",    zone: "City Center", x: 58, y: 44 },
    { id: "community",    name: "Community Center",   route: "community",    zone: "City Center", x: 44, y: 60 },
    { id: "visitor",      name: "Visitor Center",     route: "visitor",      zone: "City Center", x: 62, y: 60 },
    { id: "donator",      name: "Donator House",      route: "donator",      zone: "Financial",   x: 70, y: 30 },
  ];

  /* Ours: sixteen blocks. Sector 7 is the outskirts and sector 1 the centre.
     Issue #62 phase 2: density names are Torn's own three (Empty fields,
     Buildings, Landmark); the old Park rows are Landmark. `slots` is our own
     design inside Torn's published 5 to 30 wall slots; it grows with size.
     Issue #62 phase 3: every racket is one of Torn's eleven types; the old
     invented names are gone (Casino became Illegal Casino, Brothel Bordello),
     and every block has a `racketLevel` from 1 to 5, level 1 at the start. */
  var SLOT_BY_SIZE = { 1: 5, 2: 10, 3: 16, 4: 23, 5: 30 };
  var TERRITORIES = [
    { id: "blk_01", name: "Block 01", sector: 7, size: 1, density: "Empty fields", slots: SLOT_BY_SIZE[1], racket: "Street Surgeon",    racketLevel: 1 },
    { id: "blk_02", name: "Block 02", sector: 7, size: 2, density: "Buildings",    slots: SLOT_BY_SIZE[2], racket: "Truck Stop",        racketLevel: 1 },
    { id: "blk_03", name: "Block 03", sector: 6, size: 1, density: "Empty fields", slots: SLOT_BY_SIZE[1], racket: "Cannabis Factory",  racketLevel: 1 },
    { id: "blk_04", name: "Block 04", sector: 6, size: 3, density: "Buildings",    slots: SLOT_BY_SIZE[3], racket: "Protection Racket", racketLevel: 1 },
    { id: "blk_05", name: "Block 05", sector: 5, size: 2, density: "Landmark",     slots: SLOT_BY_SIZE[2], racket: "Bootleg Distillery", racketLevel: 1 },
    { id: "blk_06", name: "Block 06", sector: 5, size: 3, density: "Buildings",    slots: SLOT_BY_SIZE[3], racket: "Arms Dealer",       racketLevel: 1 },
    { id: "blk_07", name: "Block 07", sector: 4, size: 2, density: "Buildings",    slots: SLOT_BY_SIZE[2], racket: "Drugs Lab",          racketLevel: 1 },
    { id: "blk_08", name: "Block 08", sector: 4, size: 4, density: "Buildings",    slots: SLOT_BY_SIZE[4], racket: "Illegal Casino",     racketLevel: 1 },
    { id: "blk_09", name: "Block 09", sector: 3, size: 3, density: "Buildings",    slots: SLOT_BY_SIZE[3], racket: "Bordello",           racketLevel: 1 },
    { id: "blk_10", name: "Block 10", sector: 3, size: 4, density: "Buildings",    slots: SLOT_BY_SIZE[4], racket: "Money Launderer",    racketLevel: 1 },
    { id: "blk_11", name: "Block 11", sector: 2, size: 3, density: "Buildings",    slots: SLOT_BY_SIZE[3], racket: "Point Broker",       racketLevel: 1 },
    { id: "blk_12", name: "Block 12", sector: 2, size: 4, density: "Buildings",    slots: SLOT_BY_SIZE[4], racket: "Street Surgeon",     racketLevel: 1 },
    { id: "blk_13", name: "Block 13", sector: 1, size: 4, density: "Buildings",    slots: SLOT_BY_SIZE[4], racket: "Illegal Casino",      racketLevel: 1 },
    { id: "blk_14", name: "Block 14", sector: 1, size: 5, density: "Buildings",    slots: SLOT_BY_SIZE[5], racket: "Money Launderer",     racketLevel: 1 },
    { id: "blk_15", name: "Block 15", sector: 1, size: 5, density: "Empty fields", slots: SLOT_BY_SIZE[5], racket: "Protection Racket",  racketLevel: 1 },
    { id: "blk_16", name: "Block 16", sector: 7, size: 1, density: "Landmark",     slots: SLOT_BY_SIZE[1], racket: "Bordello",            racketLevel: 1 }
  ];

  /* Our design: each block carries one of the eleven rackets, spread so every
     sector has two or three rackets (equal-ish chance per sector), level 1 at
     the start. */
  function racketDaily(t) {
    if (!t) return 0;
    return racketOutput(t.racket, t.racketLevel || 1);
  }

  var BY_ID = {};
  (function () {
    for (var i = 0; i < PLACES.length; i++) BY_ID[PLACES[i].id] = PLACES[i];
  })();

  function placeById(id) { return BY_ID[id] || null; }

  function tornPlaceById(id) { return TORN_BY_ID[id] || null; }

  function pinCategory(pinId) {
    var t = TORN_BY_PIN[pinId];
    if (t) return t.category;
    if (pinId === "home") return "Real Estate";
    return "Miscellaneous";
  }

  function pinColor(pinId) {
    return (CATEGORIES[pinCategory(pinId)] || CATEGORIES.Miscellaneous).color;
  }

  /* Ours: the Key of Symbols counts the map pins in each of the six classes. */
  function keyOfSymbols() {
    var counts = {}, i;
    for (i = 0; i < PLACES.length; i++) {
      var c = pinCategory(PLACES[i].id);
      counts[c] = (counts[c] || 0) + 1;
    }
    return CATEGORY_ORDER.map(function (id) {
      return { id: id, name: CATEGORIES[id].name, color: CATEGORIES[id].color, count: counts[id] || 0 };
    });
  }

  /* ------------------------------------------------- issue #62: the save slice
     Ours: one counter per place, the number of times it was opened. A fresh
     game starts empty, and an old save gets the slice without losing data. */
  function ensureCity(s) {
    if (!s) return {};
    if (!s.city || typeof s.city !== "object") s.city = {};
    if (!s.city.opens || typeof s.city.opens !== "object") s.city.opens = {};
    if (!s.city.war || typeof s.city.war !== "object") s.city.war = {};
    var w = s.city.war;
    if (!w.active || typeof w.active !== "object") w.active = {};
    if (!w.lostAt) w.lostAt = 0;
    if (!w.lostWarAt || typeof w.lostWarAt !== "object") w.lostWarAt = {};
    if (!w.history || typeof w.history !== "object") w.history = {};
    return s.city.opens;
  }
  if (RC.save && RC.save.onInit) RC.save.onInit(ensureCity);
  if (RC.save && RC.save.onMigrate) RC.save.onMigrate(function (s) { ensureCity(s); return s; });

  function popularity(s, id) {
    var opens = s && s.city && s.city.opens;
    return (opens && Number(opens[id])) || 0;
  }

  /* Count one open against the Torn place it names, or the pin itself when it
     is one of our own. The pin id of a Torn place counts for that place. */
  function recordOpen(s, id) {
    if (!s || !id) return 0;
    var key = id;
    if (TORN_BY_ID[id]) key = id;
    else if (TORN_BY_PIN[id]) key = TORN_BY_PIN[id].id;
    var opens = ensureCity(s);
    opens[key] = (Number(opens[key]) || 0) + 1;
    return opens[key];
  }

  function byName(a, b) {
    var an = String(a.name || "").toLowerCase(), bn = String(b.name || "").toLowerCase();
    return an < bn ? -1 : an > bn ? 1 : 0;
  }

  function quickEntry(p, s, group) {
    return {
      id: p.id, name: p.name, category: p.category, color: CATEGORIES[p.category].color,
      built: p.built, route: p.route || null, page: p.page || null, pin: p.pin || null,
      group: group || p.groupName, popularity: popularity(s, p.id), ours: false
    };
  }

  function ourEntry(pin, s) {
    var p = placeById(pin) || { id: pin, name: pin };
    return {
      id: pin, name: p.name, category: "Miscellaneous", color: CATEGORIES.Miscellaneous.color,
      built: true, route: p.route || null, page: p.page || null, pin: p.id,
      group: OUR_GROUP.name, popularity: popularity(s, pin), ours: true
    };
  }

  function extraEntry(x, s) {
    return {
      id: x.id, name: x.name, category: x.category, color: CATEGORIES[x.category].color,
      built: true, route: x.route || null, page: x.page || null, pin: x.pin || null,
      group: OUR_GROUP.name, popularity: popularity(s, x.pin || x.id), ours: true
    };
  }

  function allQuickEntries(s) {
    var out = TORN_PLACES.map(function (p) { return quickEntry(p, s); });
    OUR_PIN_IDS.forEach(function (id) { out.push(ourEntry(id, s)); });
    OUR_EXTRA.forEach(function (x) { if (placeUnlocked(s, x)) out.push(extraEntry(x, s)); });
    return out;
  }

  /* Quick Links in the chosen sort. Returns groups { id, name, color, items }.
     - area: the seven Torn groups in the issue table order, each alphabetical,
       then the «عندنا بس» group.
     - type: the six pin categories in the issue table order, each alphabetical.
     - name: one alphabetical list.
     - popularity: opens descending, ties alphabetical (our own definition). */
  function quickLinks(s, sort) {
    var id = sort || "area", entries, groups = [];
    if (id === "area") {
      TORN_GROUPS.forEach(function (g) {
        var items = TORN_PLACES.filter(function (p) { return p.group === g.id; })
          .map(function (p) { return quickEntry(p, s, g.name); }).sort(byName);
        groups.push({ id: g.id, name: g.name, items: items });
      });
      var ours = OUR_PIN_IDS.map(function (pin) { return ourEntry(pin, s); })
        .concat(OUR_EXTRA.filter(function (x) { return placeUnlocked(s, x); })
          .map(function (x) { return extraEntry(x, s); })).sort(byName);
      groups.push({ id: OUR_GROUP.id, name: OUR_GROUP.name, items: ours });
      return groups;
    }
    entries = allQuickEntries(s);
    if (id === "type") {
      CATEGORY_ORDER.forEach(function (cat) {
        var items = entries.filter(function (e) { return e.category === cat; }).sort(byName);
        if (items.length) groups.push({ id: cat, name: CATEGORIES[cat].name, color: CATEGORIES[cat].color, items: items });
      });
      return groups;
    }
    if (id === "popularity") {
      entries.sort(function (a, b) { return (b.popularity - a.popularity) || byName(a, b); });
    } else {
      entries.sort(byName);
    }
    return [{ id: id, name: "", items: entries }];
  }

  function placesByZone() {
    var out = [], seen = {}, i, p;
    for (i = 0; i < PLACES.length; i++) {
      p = PLACES[i];
      if (!seen[p.zone]) { seen[p.zone] = { zone: p.zone, places: [] }; out.push(seen[p.zone]); }
      seen[p.zone].places.push(p);
    }
    return out;
  }

  /* Torn's own formula, in one place:
       Daily respect = 15 x sector multiplier x size multiplier x density multiplier
     Source: https://wiki.torn.com/wiki/City (section Territories).
       Base respect: 15
       Sector: 1 x2.50, 2 x2.25, 3 x2.00, 4 x1.75, 5 x1.50, 6 x1.25, 7 x1.00
       Size:   Very small x1.00, Small x1.25, Medium x1.50, Large x1.75, Very large x2.00
               (sizes 1 to 5 in this file)
       Density: Empty fields x1.00, Buildings x2.00, Landmark x3.00
     Every screen calls this function; no view repeats the arithmetic. */
  function dailyRespect(t) {
    if (!t) return 0;
    return Math.round(BLOCK_RESPECT * (SECTOR_MULT[t.sector] || 1) * (SIZE_MULT[t.size] || 1) *
      (DENSITY_MULT[t.density] || 1));
  }

  /* Issue #62 phase 2: the colours the five block views paint on the map.
     Torn publishes the meaning of each view, not its palette, so the palettes
     below are our own. Density follows the wiki's words: green is the lowest
     daily respect and red the highest. */
  var SECTOR_COLORS = { 1: "#b91c1c", 2: "#c2410c", 3: "#a16207", 4: "#15803d", 5: "#0e7490", 6: "#1d4ed8", 7: "#6d28d9" };
  var SIZE_COLORS = { 1: "#c7d2fe", 2: "#93c5fd", 3: "#60a5fa", 4: "#3b82f6", 5: "#1d4ed8" };
  var RACKET_COLORS = ["#7c3aed", "#0ea5e9", "#16a34a", "#ca8a04", "#db2777", "#dc2626", "#0891b2", "#65a30d", "#9333ea", "#b45309", "#334155"];

  function mixHex(a, b, f) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - f) + ((pb >> 16) & 255) * f);
    var g = Math.round(((pa >> 8) & 255) * (1 - f) + ((pb >> 8) & 255) * f);
    var bl = Math.round((pa & 255) * (1 - f) + (pb & 255) * f);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  function blockColor(viewId, t, s) {
    if (!t) return "#64748B";
    var id = viewId || "territory", i;
    if (id === "racket") {
      for (i = 0; i < RACKET_NAMES.length; i++) if (RACKET_NAMES[i] === t.racket) return RACKET_COLORS[i % RACKET_COLORS.length];
      return "#64748B";
    }
    if (id === "sector") return SECTOR_COLORS[t.sector] || "#64748B";
    if (id === "size") return SIZE_COLORS[t.size] || "#64748B";
    if (id === "density") {
      var lo = Infinity, hi = -Infinity, r;
      for (i = 0; i < TERRITORIES.length; i++) {
        r = dailyRespect(TERRITORIES[i]);
        if (r < lo) lo = r;
        if (r > hi) hi = r;
      }
      var f = hi > lo ? (dailyRespect(t) - lo) / (hi - lo) : 0;
      return mixHex("#16a34a", "#dc2626", f);
    }
    /* Territory view: held blocks take the crew's colour, the rest are grey
       (https://wiki.torn.com/wiki/Territory: shaded for held, gray for free). */
    if (s && held(s)[t.id]) return "#8a6a22";
    return "#9aa3ad";
  }

  /* The block panel fields, in the wiki's order. */
  function blockDetails(t, s) {
    if (!t) return null;
    return {
      id: t.id, name: t.name, sector: t.sector, size: t.size, density: t.density,
      slots: t.slots, dailyRespect: dailyRespect(t), racket: t.racket,
      racketLevel: t.racketLevel || 1, racketDaily: racketDaily(t),
      held: !!(s && held(s)[t.id]), color: blockColor("territory", t, s)
    };
  }

  function territoryById(id) {
    for (var i = 0; i < TERRITORIES.length; i++) if (TERRITORIES[i].id === id) return TERRITORIES[i];
    return null;
  }

  /* The blocks your crew holds. A faction keeps its held rows in
     s.faction.territories, one row a block, and the rows are matched to this
     map in order. Ours: no crew on the save holds nothing. */
  function held(s) {
    var rows = (s && s.faction && s.faction.territories) || [], out = {}, i, id;
    for (i = 0; i < rows.length; i++) {
      id = (rows[i] && rows[i].id) || (TERRITORIES[i] && TERRITORIES[i].id);
      if (id && territoryById(id)) out[id] = rows[i];
    }
    return out;
  }

  function respectOf(s) {
    var owned = held(s), total = 0, i;
    for (i = 0; i < TERRITORIES.length; i++) {
      if (owned[TERRITORIES[i].id]) total += dailyRespect(TERRITORIES[i]);
    }
    return total;
  }

  /* One row per block, wearing the field the chosen view prints. */
  function view(name, s) {
    var id = name || "territory", owned = held(s), out = [], i, t, value;
    for (i = 0; i < TERRITORIES.length; i++) {
      t = TERRITORIES[i];
      if (id === "racket") value = t.racket;
      else if (id === "sector") value = "Sector " + t.sector;
      else if (id === "density") value = t.density;
      else if (id === "size") value = "Size " + t.size;
      else value = owned[t.id] ? ((s.faction && s.faction.name) || "Your crew") : "Unclaimed";
      out.push({ id: t.id, name: t.name, value: value, sector: t.sector, size: t.size,
        density: t.density, slots: t.slots, racket: t.racket, racketLevel: t.racketLevel || 1,
        racketDaily: racketDaily(t), respect: dailyRespect(t),
        held: !!owned[t.id], color: blockColor(id, t, s) });
    }
    return out;
  }

  /* Where a pin goes: a screen the shell draws, or the rail's own page. */
  function openPlace(id) {
    var p = placeById(id);
    if (!p) return null;
    return p.route ? { screen: p.route, name: p.name } : { page: p.page, name: p.name };
  }

  /* Where a Torn Quick Links place goes; null while it is not built yet. */
  function openTornPlace(id) {
    var p = TORN_BY_ID[id];
    if (!p) return null;
    if (p.route) return { screen: p.route, name: p.name };
    if (p.page) return { page: p.page, name: p.name };
    return null;
  }

  /* ---------------------------------------------------- issue #62 phase 4: war */

  function clockNow(n) {
    if (n != null) return Number(n);
    return (RC.env && RC.env.now) ? RC.env.now() : 0;
  }

  function warState(s) {
    ensureCity(s);
    return s.city.war;
  }

  function membersCount(s) {
    var f = s && s.faction;
    if (!f) return 0;
    if (Array.isArray(f.members)) return f.members.length;
    return Number(f.memberCount) || 0;
  }

  function wallSlots(t) {
    var n = t ? Number(t.slots) : WAR.WALL_MIN;
    if (!n || isNaN(n)) n = WAR.WALL_MIN;
    return Math.max(WAR.WALL_MIN, Math.min(WAR.WALL_MAX, Math.floor(n)));
  }

  function warGoal(t) {
    return WAR.GOAL_PER_SLOT * wallSlots(t);
  }

  function elapsedSec(war, now) {
    return Math.max(0, Math.floor((clockNow(now) - war.startedAt) / 1000));
  }

  /* One point per second for each player on the wall; defenders lower the
     score toward zero and the score never passes the goal. */
  function warScore(war, now) {
    if (!war) return 0;
    var rate = Number(war.participants) || 0;
    var pts = elapsedSec(war, now) * rate * WAR.POINT_PER_SECOND - (Number(war.defenderPoints) || 0);
    return Math.max(0, Math.min(war.goal, Math.floor(pts)));
  }

  /* The war panel row: how many are on the wall and how close the score is. */
  function warStatus(t, s, now) {
    if (!t || !s) return null;
    var w = warState(s).active[t.id];
    if (!w) return null;
    var score = warScore(w, now);
    var left = Math.max(0, WAR.MAX_HOURS * 3600 - elapsedSec(w, now));
    return {
      block: t.id, attacker: w.attacker, participants: w.wall.length, wallSlots: w.slots,
      score: score, goal: w.goal, progress: w.goal ? Math.min(1, score / w.goal) : 0,
      hoursLeft: Math.round((left / 3600) * 100) / 100
    };
  }

  /* All entry conditions of the war, from the issue's four tables. */
  function canStartWar(s, t, now) {
    var n = clockNow(now);
    if (!s || !t) return { ok: false, reason: "no-block" };
    if (!s.faction) return { ok: false, reason: "no-faction" };
    var w = warState(s);
    if (w.active[t.id]) return { ok: false, reason: "active" };
    if (membersCount(s) < WAR.MIN_MEMBERS) return { ok: false, reason: "members" };
    var owned = (s.faction && Array.isArray(s.faction.territories)) ? s.faction.territories.length : Object.keys(held(s)).length;
    if (owned >= WAR.MAX_TERRITORIES) return { ok: false, reason: "cap" };
    if (owned === 0 && t.sector !== 7) return { ok: false, reason: "sector7" };
    if (owned === 0 && w.lostAt && n - w.lostAt < WAR.COOLDOWN_HOURS * HOUR) return { ok: false, reason: "lost-all-cooldown" };
    if (w.lostWarAt[t.id] && n - w.lostWarAt[t.id] < WAR.COOLDOWN_HOURS * HOUR) return { ok: false, reason: "lost-war-cooldown" };
    var hist = (w.history[t.id] || []).filter(function (ts) { return n - ts < WAR.REATTACK_DAYS * DAY; });
    w.history[t.id] = hist;
    if (hist.length) {
      var last = Math.max.apply(null, hist);
      if (n - last < WAR.COOLDOWN_HOURS * HOUR) return { ok: false, reason: "recent-war-cooldown" };
    }
    return { ok: true };
  }

  function startWar(s, t, now, opts) {
    var n = clockNow(now);
    var check = canStartWar(s, t, n);
    if (!check.ok) return check;
    var w = warState(s);
    var war = {
      block: t.id, attacker: (opts && opts.attacker) || (s.faction && s.faction.name) || "Your crew",
      startedAt: n, slots: wallSlots(t), goal: warGoal(t), wall: [], participants: 0, defenderPoints: 0
    };
    w.active[t.id] = war;
    w.history[t.id] = (w.history[t.id] || []).concat([n]);
    return { ok: true, war: war };
  }

  function joinWall(s, t, now, member) {
    if (!s || !t) return { ok: false, reason: "no-block" };
    var war = warState(s).active[t.id];
    if (!war) return { ok: false, reason: "no-war" };
    var n = clockNow(now);
    if (elapsedSec(war, n) >= WAR.MAX_HOURS * 3600) return { ok: false, reason: "expired" };
    var m = member || { id: "you", isPlayer: true, joinedAt: (s.faction && s.faction.joinedAt) || 0 };
    if (m.joinedAt != null && m.joinedAt > war.startedAt) return { ok: false, reason: "joined-after-start" };
    if (war.wall.indexOf(m.id) > -1) return { ok: false, reason: "on-wall" };
    if (war.wall.length >= war.slots) return { ok: false, reason: "full" };
    var cost = WAR.EMPTY_SLOT_ENERGY;
    if (m.isPlayer && s.player) {
      if ((Number(s.player.energy) || 0) < cost) return { ok: false, reason: "energy" };
      s.player.energy = (Number(s.player.energy) || 0) - cost;
    }
    war.wall.push(m.id);
    war.participants = war.wall.length;
    return { ok: true, cost: cost, participants: war.participants };
  }

  /* Resolve an active war: a won assault takes the block, a war still short
     after 72 hours fails and starts the lost-war cooldown. */
  function resolveWar(s, t, now) {
    if (!s || !t) return null;
    var n = clockNow(now);
    var w = warState(s);
    var war = w.active[t.id];
    if (!war) return null;
    var score = warScore(war, n);
    if (score >= war.goal) {
      delete w.active[t.id];
      if (s.faction) {
        s.faction.territories = s.faction.territories || [];
        if (!held(s)[t.id]) s.faction.territories.push({ id: t.id, since: n });
      }
      return { status: "won", score: score, goal: war.goal, at: n };
    }
    var elapsed = elapsedSec(war, n);
    if (elapsed >= WAR.MAX_HOURS * 3600) {
      delete w.active[t.id];
      w.lostWarAt[t.id] = n;
      return { status: "failed", score: score, goal: war.goal, at: n, hours: WAR.MAX_HOURS };
    }
    return { status: "active", score: score, goal: war.goal, hoursLeft: Math.round(((WAR.MAX_HOURS * 3600 - elapsed) / 3600) * 100) / 100 };
  }

  /* War-related attacks pay twice the respect (Patch #39). */
  function warAttackRespect(respect) {
    return Math.round((Number(respect) || 0) * WAR.WAR_RESPECT_MULT);
  }

  /* The daily income of every block the crew holds: the daily respect from
     the formula plus the racket's daily output. */
  function factionIncome(s) {
    var owned = held(s), inc = { respect: 0, cash: 0, points: 0, goods: {}, blocks: 0 };
    Object.keys(owned).forEach(function (id) {
      var t = territoryById(id);
      if (!t) return;
      inc.blocks += 1;
      inc.respect += dailyRespect(t);
      var r = racketByName(t.racket);
      var out = racketDaily(t);
      if (!r) return;
      if (r.kind === "cash") inc.cash += Number(out) || 0;
      else if (r.kind === "points") inc.points += Number(out) || 0;
      else if (out && typeof out === "object") {
        Object.keys(out).forEach(function (k) { inc.goods[k] = (inc.goods[k] || 0) + out[k]; });
      } else {
        inc.goods[r.resource] = (inc.goods[r.resource] || 0) + (Number(out) || 0);
      }
    });
    return inc;
  }

  RC.city = {
    BLOCK_RESPECT: BLOCK_RESPECT,
    SECTOR_MULT: SECTOR_MULT,
    SIZE_MULT: SIZE_MULT,
    DENSITY_MULT: DENSITY_MULT,
    FULL_VIEW_DEFAULT: FULL_VIEW_DEFAULT,
    SLOT_BY_SIZE: SLOT_BY_SIZE,
    VIEWS: VIEWS,
    RACKETS: RACKETS,
    RACKET_NAMES: RACKET_NAMES,
    WAR: WAR,
    PLACES: PLACES,
    TERRITORIES: TERRITORIES,
    CATEGORIES: CATEGORIES,
    CATEGORY_ORDER: CATEGORY_ORDER,
    TORN_GROUPS: TORN_GROUPS,
    TORN_PLACES: TORN_PLACES,
    OUR_GROUP: OUR_GROUP,
    OUR_PIN_IDS: OUR_PIN_IDS,
    OUR_EXTRA: OUR_EXTRA,
    QUICK_SORTS: QUICK_SORTS,
    placeById: placeById,
    tornPlaceById: tornPlaceById,
    pinCategory: pinCategory,
    pinColor: pinColor,
    keyOfSymbols: keyOfSymbols,
    popularity: popularity,
    recordOpen: recordOpen,
    quickLinks: quickLinks,
    placeUnlocked: placeUnlocked,
    historyBachelorId: historyBachelorId,
    territoryById: territoryById,
    placesByZone: placesByZone,
    dailyRespect: dailyRespect,
    racketByName: racketByName,
    racketOutput: racketOutput,
    racketDaily: racketDaily,
    wallSlots: wallSlots,
    warGoal: warGoal,
    warState: warState,
    warScore: warScore,
    warStatus: warStatus,
    canStartWar: canStartWar,
    startWar: startWar,
    joinWall: joinWall,
    resolveWar: resolveWar,
    warAttackRespect: warAttackRespect,
    factionIncome: factionIncome,
    membersCount: membersCount,
    blockColor: blockColor,
    blockDetails: blockDetails,
    held: held,
    respectOf: respectOf,
    view: view,
    openPlace: openPlace,
    openTornPlace: openTornPlace
  };
})(typeof window !== "undefined" ? window : globalThis);
