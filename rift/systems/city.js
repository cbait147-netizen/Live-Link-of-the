/* M28 - systems/city.js
 *
 * The city map: every place the rail carries as a pin, the five territory
 * views, and the respect a block pays a day.
 *
 * Owns:  BLOCK_RESPECT, SECTOR_MULT, SIZE_MULT, VIEWS, PLACES, TERRITORIES,
 *        placeById, placesByZone, dailyRespect, respectOf, held, view,
 *        openPlace.
 * Needs: RC.util, RC.faction (for the blocks a crew holds).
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
 *   - The twelve rackets are Torn's own list of block rackets.
 *
 * Ours, not Torn's:
 *   - The layout of this city: which block sits in which sector, its size, its
 *     density and its racket. Torn prints no block table, so this is our map.
 *   - The place list is the rail this city already draws. Each pin opens the
 *     page that owns the place, so the map never invents a destination.
 *   - A held block pays the same daily figure whether or not a racket stands
 *     on it, because this build has no racket proceeds yet.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: the base figure and the two ladders that scale it. */
  var BLOCK_RESPECT = 15;
  var SECTOR_MULT = { 7: 1.00, 6: 1.25, 5: 1.50, 4: 1.75, 3: 2.00, 2: 2.25, 1: 2.50 };
  var SIZE_MULT = { 1: 1.00, 2: 1.25, 3: 1.50, 4: 1.75, 5: 2.00 };

  /* Torn: the five zoom views, in the order the map lists them. */
  var VIEWS = [
    { id: "territory", name: "View territory", note: "Blocks shaded by the crew that holds them." },
    { id: "racket", name: "View block racket", note: "The racket standing on each block." },
    { id: "sector", name: "View block sector", note: "Blocks grouped by sector." },
    { id: "density", name: "View block density", note: "What stands inside each block." },
    { id: "size", name: "View block size", note: "The size band of each block." }
  ];

  /* Ours: the rail's places, each with a spot on the map. `route` opens a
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

  /* Ours: sixteen blocks. Sector 7 is the outskirts and sector 1 the centre,
     and each row carries the racket that stands on it. */
  var TERRITORIES = [
    { id: "blk_01", name: "Block 01", sector: 7, size: 1, density: "Empty",       racket: "Bar" },
    { id: "blk_02", name: "Block 02", sector: 7, size: 2, density: "Buildings",   racket: "Arcade" },
    { id: "blk_03", name: "Block 03", sector: 6, size: 1, density: "Empty",       racket: "Warehouse" },
    { id: "blk_04", name: "Block 04", sector: 6, size: 3, density: "Buildings",   racket: "Gun Shop" },
    { id: "blk_05", name: "Block 05", sector: 5, size: 2, density: "Park",        racket: "Restaurant" },
    { id: "blk_06", name: "Block 06", sector: 5, size: 3, density: "Buildings",   racket: "Car Lot" },
    { id: "blk_07", name: "Block 07", sector: 4, size: 2, density: "Buildings",   racket: "Mechanic" },
    { id: "blk_08", name: "Block 08", sector: 4, size: 4, density: "Buildings",   racket: "Casino" },
    { id: "blk_09", name: "Block 09", sector: 3, size: 3, density: "Buildings",   racket: "Brothel" },
    { id: "blk_10", name: "Block 10", sector: 3, size: 4, density: "Buildings",   racket: "Nightclub" },
    { id: "blk_11", name: "Block 11", sector: 2, size: 3, density: "Buildings",   racket: "Strip Club" },
    { id: "blk_12", name: "Block 12", sector: 2, size: 4, density: "Buildings",   racket: "Theater" },
    { id: "blk_13", name: "Block 13", sector: 1, size: 4, density: "Buildings",   racket: "Casino" },
    { id: "blk_14", name: "Block 14", sector: 1, size: 5, density: "Buildings",   racket: "Nightclub" },
    { id: "blk_15", name: "Block 15", sector: 1, size: 5, density: "Empty",       racket: "Warehouse" },
    { id: "blk_16", name: "Block 16", sector: 7, size: 1, density: "Park",        racket: "Arcade" }
  ];

  var BY_ID = {};
  (function () {
    for (var i = 0; i < PLACES.length; i++) BY_ID[PLACES[i].id] = PLACES[i];
  })();

  function placeById(id) { return BY_ID[id] || null; }

  function placesByZone() {
    var out = [], seen = {}, i, p;
    for (i = 0; i < PLACES.length; i++) {
      p = PLACES[i];
      if (!seen[p.zone]) { seen[p.zone] = { zone: p.zone, places: [] }; out.push(seen[p.zone]); }
      seen[p.zone].places.push(p);
    }
    return out;
  }

  /* Torn's own formula: base 15, times the sector, times the size. */
  function dailyRespect(t) {
    if (!t) return 0;
    return Math.round(BLOCK_RESPECT * (SECTOR_MULT[t.sector] || 1) * (SIZE_MULT[t.size] || 1));
  }

  function territoryById(id) {
    for (var i = 0; i < TERRITORIES.length; i++) if (TERRITORIES[i].id === id) return TERRITORIES[i];
    return null;
  }

  /* The blocks your crew holds. A faction keeps its held rows in
     s.faction.territories, one row a block, and the rows are matched to this
     map in order. Ours: no crew on the save holds nothing. */
  function held(s) {
    var rows = (s && s.faction && s.faction.territories) || [], out = {}, i;
    for (i = 0; i < rows.length && i < TERRITORIES.length; i++) out[TERRITORIES[i].id] = rows[i];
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
        density: t.density, racket: t.racket, respect: dailyRespect(t), held: !!owned[t.id] });
    }
    return out;
  }

  /* Where a pin goes: a screen the shell draws, or the rail's own page. */
  function openPlace(id) {
    var p = placeById(id);
    if (!p) return null;
    return p.route ? { screen: p.route, name: p.name } : { page: p.page, name: p.name };
  }

  RC.city = {
    BLOCK_RESPECT: BLOCK_RESPECT,
    SECTOR_MULT: SECTOR_MULT,
    SIZE_MULT: SIZE_MULT,
    VIEWS: VIEWS,
    PLACES: PLACES,
    TERRITORIES: TERRITORIES,
    placeById: placeById,
    territoryById: territoryById,
    placesByZone: placesByZone,
    dailyRespect: dailyRespect,
    held: held,
    respectOf: respectOf,
    view: view,
    openPlace: openPlace
  };
})(typeof window !== "undefined" ? window : globalThis);
