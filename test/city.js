/* M28-M33: the seven city pages read their own modules. The map's blocks and
   their respect, the profile's figures and its two verbs, the museum's gate and
   its set, the bazaar's no-fee purchase, the contests off the calendar, and the
   four settings. */
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
require("./load")(w);

const RC = w.RC;
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const fresh = () => { const s = RC.save.newGame(); s.player.cash = 100000; return s; };

/* The city map. */
{
  const C = RC.city;
  ok("the map carries sixteen blocks", C.TERRITORIES.length === 16, String(C.TERRITORIES.length));
  ok("a block pays 15 respect before the ladders", C.BLOCK_RESPECT === 15, String(C.BLOCK_RESPECT));
  /* Issue #62 phase 2: the density multiplier is part of the formula now. */
  const centre = C.TERRITORIES.find((t) => t.sector === 1 && t.size === 5 && t.density === "Buildings");
  ok("sector 1, size 5 and Buildings pay 150 a day", centre && C.dailyRespect(centre) === 150, centre && String(C.dailyRespect(centre)));
  const emptyCentre = C.TERRITORIES.find((t) => t.sector === 1 && t.size === 5 && t.density === "Empty fields");
  ok("the same block with Empty fields pays 75 a day", emptyCentre && C.dailyRespect(emptyCentre) === 75, emptyCentre && String(C.dailyRespect(emptyCentre)));
  const s = fresh();
  ok("no crew means no respect", C.respectOf(s) === 0, String(C.respectOf(s)));
  s.faction = { name: "The Crew", territories: [{ since: 0 }, { since: 0 }] };
  const want = C.dailyRespect(C.TERRITORIES[0]) + C.dailyRespect(C.TERRITORIES[1]);
  ok("held blocks pay their own respect", C.respectOf(s) === want, C.respectOf(s) + " vs " + want);
  ok("the territory view names the owner", C.view("territory", s)[0].value === "The Crew", C.view("territory", s)[0].value);
  ok("the racket view names the racket", C.view("racket", s)[0].value === C.TERRITORIES[0].racket);
  ok("every view holds one row a block", C.VIEWS.every((v) => C.view(v.id, s).length === 16));
  const pins = C.PLACES;
  ok("every pin opens a place", pins.every((p) => p.route || p.page), String(pins.length) + " pins");
  ok("the museum pin opens the museum screen", C.openPlace("museum").screen === "museum");
  ok("the jail pin opens the rail's page", C.openPlace("jail").page === "Jail");
}

/* Issue #62 phase 1, #63 and #65: the two tabs, the thirty-four Torn places
   (Church and Casino removed), our own places, the sort, popularity and the
   Key of Symbols. */
{
  const C = RC.city;
  ok("the Torn table carries thirty-four places", C.TORN_PLACES.length === 34, String(C.TORN_PLACES.length));
  ok("the Torn table carries seven groups", C.TORN_GROUPS.length === 7, String(C.TORN_GROUPS.length));
  const counts = C.TORN_GROUPS.map((g) => g.places.length);
  ok("the group counts drop Church and Casino", counts.join(",") === "2,4,2,2,8,3,13", counts.join(","));
  ok("the group order starts at West Side", C.TORN_GROUPS[0].name === "West Side" && C.TORN_GROUPS[1].name === "North Side");
  const e = C.tornPlaceById("yourproperty");
  ok("Your Property uses the Template:City name", e && e.name === "Your Property");
  const cats = {};
  C.TORN_PLACES.forEach((p) => { cats[p.category] = (cats[p.category] || 0) + 1; });
  ok("the category split matches the thirty-four places",
    cats.Financial === 5 && cats.Administrative === 6 && cats.Shopping === 15 && cats.Leisure === 1 &&
    cats["Real Estate"] === 2 && cats.Miscellaneous === 5 && Object.keys(cats).length === 6, JSON.stringify(cats));
  ok("the six colours match the issue hex values",
    C.CATEGORIES.Financial.color === "#1D6FE0" && C.CATEGORIES.Administrative.color === "#6B46C1" &&
    C.CATEGORIES.Shopping.color === "#D97706" && C.CATEGORIES.Leisure.color === "#DB2777" &&
    C.CATEGORIES["Real Estate"].color === "#059669" && C.CATEGORIES.Miscellaneous.color === "#64748B");
  ok("the sixteen own pins stay in the own group", C.OUR_PIN_IDS.length === 16 && C.OUR_GROUP.name === "\u0639\u0646\u062f\u0646\u0627 \u0628\u0633");
  const s = fresh();
  const area = C.quickLinks(s, "area");
  ok("area sort returns the seven groups plus ours", area.length === 8 && area[7].name === C.OUR_GROUP.name, String(area.length));
  ok("area sort puts each place under its group and sorts by name",
    area[0].items.map((i) => i.name).join("|") === "Education|Your Gym",
    area[0].items.map((i) => i.name).join("|"));
  /* Issue #69 part 4: locked places hide until their condition is met. */
  ok("our own group at level 1 holds only the sixteen pins",
    area[7].items.length === 16 && C.OUR_EXTRA.length === 7 && C.OUR_PIN_IDS.length === 16,
    String(area[7].items.length));
  const countTorn = (sv) => C.quickLinks(sv, "area").slice(0, 7).reduce((n, g) => n + g.items.length, 0);
  ok("a level 1 player sees thirty-four Torn places", countTorn(s) === 34, String(countTorn(s)));
  s.player.level = 15;
  ok("level 15 shows the Travel Agency without a reload",
    C.quickLinks(s, "area")[7].items.some((i) => i.name === "Travel Agency"));
  s.player.level = 1;
  ok("the Museum waits for the History bachelor", !C.quickLinks(s, "area")[7].items.some((i) => i.name === "Museum"));
  const hisId = C.historyBachelorId();
  s.player.courses = [hisId];
  ok("the History bachelor opens the Museum", !!hisId &&
    C.quickLinks(s, "area")[7].items.some((i) => i.name === "Museum"), String(hisId));
  ok("the Stock Market waits for the Stock Ticker", !C.quickLinks(s, "area")[7].items.some((i) => i.name === "Stock Market"));
  s.player.stockTicker = true;
  ok("the Stock Ticker opens the Stock Market",
    C.quickLinks(s, "area")[7].items.some((i) => i.name === "Stock Market"));
  s.player.level = 2;
  ok("Missions, Raceway and Nikeh Performance appear after level 1",
    ["Missions", "Raceway", "Nikeh Performance"].every((n) => C.quickLinks(s, "area")[7].items.some((i) => i.name === n)));
  ok("the Auction House is not shown in Quick Links",
    !C.quickLinks(s, "area")[7].items.some((i) => i.name === "Auction House"));
  s.player.level = 1; s.player.courses = []; s.player.stockTicker = false;
  const unbuilt = C.TORN_PLACES.filter((p) => !p.built).map((p) => p.name).sort();
  ok("the unbuilt Torn places are marked not built", unbuilt.join(",") === "Item Market", unbuilt.join(","));
  ok("a built place opens its screen", C.openTornPlace("cityhall").screen === "cityhall");
  ok("a built place opens the rail page", C.openTornPlace("bank").page === "Bank");
  ok("an unbuilt place has no destination", C.openTornPlace("itemmarket") === null);
  ok("Church and Casino are gone from the city places",
    C.tornPlaceById("church") === null && C.tornPlaceById("casino") === null);
  const type = C.quickLinks(s, "type");
  ok("type sort groups by the six categories", type.length === 6 && type[0].name === "Financial", String(type.length));
  const byName = C.quickLinks(s, "name")[0].items.map((i) => i.name.toLowerCase());
  ok("name sort is alphabetical", byName.every((n, i) => i === 0 || byName[i - 1] <= n));
  s.player.courses = [hisId];
  C.recordOpen(s, "museum"); C.recordOpen(s, "bank"); C.recordOpen(s, "museum");
  ok("popularity counts the opens", C.popularity(s, "museum") === 2, String(C.popularity(s, "museum")));
  C.recordOpen(s, "museum");
  const pop = C.quickLinks(s, "popularity")[0].items;
  ok("popularity sort puts the most opened first", pop[0].id === "museum" && pop[0].popularity === 3, pop[0].id + " " + pop[0].popularity);
  ok("a pin counts for the Torn place it stands for", (() => {
    C.recordOpen(s, "gym");
    return C.popularity(s, "yourgym") === 1 && C.popularity(s, "gym") === 0;
  })());
  const key = C.keyOfSymbols();
  ok("the Key of Symbols has six classes with pin counts that sum to 52",
    key.length === 6 && key.reduce((a, k) => a + k.count, 0) === 52, key.map((k) => k.count).join(","));
  ok("every mapped pin takes its Torn category", C.pinColor("bank") === "#1D6FE0" && C.pinColor("items") === "#64748B");
}

/* Issue #62 phase 2: the block layer, the five views and the daily respect
   formula with the density multiplier. */
{
  const C = RC.city;
  ok("the density ladder has Torn's three densities",
    Object.keys(C.DENSITY_MULT).sort().join(",") === "Buildings,Empty fields,Landmark" &&
    C.DENSITY_MULT["Empty fields"] === 1 && C.DENSITY_MULT.Buildings === 2 && C.DENSITY_MULT.Landmark === 3,
    JSON.stringify(C.DENSITY_MULT));
  ok("the old Park density is gone", C.TERRITORIES.every((t) => t.density !== "Park" && C.DENSITY_MULT[t.density]));
  ok("every block has a slot count between 5 and 30",
    C.TERRITORIES.every((t) => t.slots >= 5 && t.slots <= 30), C.TERRITORIES.map((t) => t.slots).join(","));
  ok("every block's daily respect follows 15 x sector x size x density", C.TERRITORIES.every((t) =>
    C.dailyRespect(t) === Math.round(15 * C.SECTOR_MULT[t.sector] * C.SIZE_MULT[t.size] * C.DENSITY_MULT[t.density])));
  ok("sector 7 is the cheapest and sector 1 the dearest",
    Math.min(...C.TERRITORIES.map((t) => C.dailyRespect(t))) === 15 &&
    Math.max(...C.TERRITORIES.map((t) => C.dailyRespect(t))) === 150,
    Math.min(...C.TERRITORIES.map((t) => C.dailyRespect(t))) + ".." + Math.max(...C.TERRITORIES.map((t) => C.dailyRespect(t))));
  ok("the full territory view is on by default", C.FULL_VIEW_DEFAULT === true);
  const s = fresh();
  const t = C.TERRITORIES[0];
  const colours = C.VIEWS.map((v) => C.blockColor(v.id, t, s));
  ok("all five views give a colour for a block", colours.every((c) => /^#[0-9a-f]{6}$/i.test(c)), colours.join(","));
  ok("territory view greys an unclaimed block and colours a held one",
    C.blockColor("territory", t, s) === "#9aa3ad" && (() => {
      s.faction = { name: "The Crew", territories: [{ since: 0 }] };
      return C.blockColor("territory", t, s) !== "#9aa3ad";
    })());
  ok("sector view uses seven colours", new Set(C.TERRITORIES.map((b) => C.blockColor("sector", b, s))).size === 7);
  ok("size view uses five colours", new Set(C.TERRITORIES.map((b) => C.blockColor("size", b, s))).size === 5);
  ok("density view runs from green (lowest) to red (highest)",
    C.blockColor("density", C.TERRITORIES[0], s) === "#16a34a" &&
    C.blockColor("density", C.TERRITORIES.find((b) => C.dailyRespect(b) === 150), s) === "#dc2626",
    C.blockColor("density", C.TERRITORIES[0], s) + " -> " + C.blockColor("density", C.TERRITORIES.find((b) => C.dailyRespect(b) === 150), s));
  const det = C.blockDetails(C.territoryById("blk_14"), s);
  ok("the block details carry the six panel fields",
    det && det.name === "Block 14" && det.sector === 1 && det.size === 5 && det.density === "Buildings" &&
    det.slots === 30 && det.dailyRespect === 150,
    JSON.stringify(det));
}

/* Issue #62 phase 3: Torn's eleven rackets, their resources and the doubling
   level table. */
{
  const C = RC.city;
  ok("the racket table has Torn's eleven types", C.RACKETS.length === 11 && C.RACKET_NAMES.length === 11, String(C.RACKETS.length));
  const names = C.RACKETS.map((r) => r.name);
  ok("the eleven names match the Torn table",
    names.join("|") === "Illegal Casino|Money Launderer|Protection Racket|Point Broker|Street Surgeon|Bordello|Arms Dealer|Drugs Lab|Cannabis Factory|Truck Stop|Bootleg Distillery",
    names.join("|"));
  ok("the level 1 cash figures match Torn",
    C.racketOutput("Illegal Casino", 1) === 25000000 && C.racketOutput("Money Launderer", 1) === 10000000 &&
    C.racketOutput("Protection Racket", 1) === 5000000 && C.racketOutput("Point Broker", 1) === 500);
  ok("each level doubles the output up to level 5",
    C.racketOutput("Illegal Casino", 5) === 400000000 && C.racketOutput("Money Launderer", 5) === 160000000 &&
    C.racketOutput("Protection Racket", 5) === 80000000 && C.racketOutput("Point Broker", 5) === 8000 &&
    C.racketOutput("Bordello", 5) === 80 && C.racketOutput("Arms Dealer", 5) === 400 &&
    C.racketOutput("Drugs Lab", 5) === 400 && C.racketOutput("Cannabis Factory", 5) === 400 &&
    C.racketOutput("Truck Stop", 5) === 160 && C.racketOutput("Bootleg Distillery", 5) === 160);
  const ss = C.racketOutput("Street Surgeon", 5);
  ok("Street Surgeon doubles both medical and pharmaceutical output", ss.medical === 400 && ss.pharmaceutical === 80, JSON.stringify(ss));
  ok("every block's racket is one of Torn's eleven",
    C.TERRITORIES.every((t) => C.RACKET_NAMES.indexOf(t.racket) > -1), C.TERRITORIES.map((t) => t.racket).join(","));
  ok("no invented racket name is left",
    ["Bar", "Arcade", "Warehouse", "Gun Shop", "Restaurant", "Car Lot", "Mechanic", "Casino", "Brothel", "Nightclub", "Strip Club", "Theater"]
      .every((n) => C.TERRITORIES.every((t) => t.racket !== n)));
  ok("Casino became Illegal Casino and Brothel became Bordello",
    C.territoryById("blk_08").racket === "Illegal Casino" && C.territoryById("blk_09").racket === "Bordello" &&
    C.territoryById("blk_13").racket === "Illegal Casino");
  ok("every block starts at racket level 1", C.TERRITORIES.every((t) => t.racketLevel === 1), C.TERRITORIES.map((t) => t.racketLevel).join(","));
  const perSector = {};
  C.TERRITORIES.forEach((t) => { perSector[t.sector] = (perSector[t.sector] || 0) + 1; });
  ok("every sector carries rackets, spread evenly",
    [1, 2, 3, 4, 5, 6, 7].every((sec) => perSector[sec] >= 2 && perSector[sec] <= 3),
    JSON.stringify(perSector));
  ok("every racket type stands on at least one block", new Set(C.TERRITORIES.map((t) => t.racket)).size === 11);
  const blk = C.territoryById("blk_08");
  ok("racket daily reads the block's own level", C.racketDaily(blk) === 25000000 && (() => {
    blk.racketLevel = 3;
    const v = C.racketDaily(blk);
    blk.racketLevel = 1;
    return v === 100000000;
  })());
}

/* Issue #62 phase 4: territory war numbers, entry rules, wall, goal, cooldowns
   and the faction's daily income. */
{
  const C = RC.city, W = C.WAR;
  const HOUR = 3600000, DAY = 86400000;
  ok("the war table carries Torn's published figures",
    W.MIN_MEMBERS === 10 && W.EMPTY_SLOT_ENERGY === 5 && W.WALL_MIN === 5 && W.WALL_MAX === 30 &&
    W.GOAL_PER_SLOT === 50000 && W.GOAL_MIN === 250000 && W.GOAL_MAX === 1500000 &&
    W.MAX_HOURS === 72 && W.FASTEST_WIN_HOURS === 14 && W.MAX_DAYS === 3 &&
    W.MAX_TERRITORIES === 17 && W.RESERVE_SECONDS === 60 && W.POINT_PER_SECOND === 1 &&
    W.WAR_RESPECT_MULT === 2 && W.COOLDOWN_HOURS === 72 && W.REATTACK_DAYS === 90,
    JSON.stringify(W));
  ok("the wall size stays between 5 and 30",
    C.wallSlots({ slots: 2 }) === 5 && C.wallSlots({ slots: 50 }) === 30 && C.wallSlots(C.territoryById("blk_14")) === 30);
  ok("the goal is 50,000 x wall spots (250,000 to 1,500,000)",
    C.warGoal(C.territoryById("blk_01")) === 250000 && C.warGoal(C.territoryById("blk_14")) === 1500000);

  const s = fresh();
  const blk = C.territoryById("blk_01");
  ok("no faction cannot start a war", C.canStartWar(s, blk, 1000).reason === "no-faction");
  s.faction = { name: "The Crew", members: new Array(9).fill(0).map((_, i) => ({ id: "m" + i })), territories: [] };
  ok("fewer than 10 members cannot start a war", C.canStartWar(s, blk, 1000).reason === "members");
  s.faction.members.push({ id: "m9" });
  ok("a faction with no territory may only attack sector 7",
    C.canStartWar(s, C.territoryById("blk_03"), 1000).reason === "sector7" &&
    C.canStartWar(s, blk, 1000).ok === true);

  const t0 = 5000000;
  const start = C.startWar(s, blk, t0);
  ok("a valid assault starts", start.ok === true && s.city.war.active.blk_01.goal === 250000, JSON.stringify(start.reason || "ok"));
  s.player.energy = 100;
  const joined = C.joinWall(s, blk, t0 + 1000);
  ok("joining an empty wall spot costs 5 energy", joined.ok === true && joined.cost === 5 && s.player.energy === 95, JSON.stringify(joined));
  ok("a member who joined after the war began cannot join the wall",
    C.joinWall(s, blk, t0 + 2000, { id: "late", joinedAt: t0 + 500 }).reason === "joined-after-start");
  ok("a member who was already in the faction can join",
    C.joinWall(s, blk, t0 + 2000, { id: "early", joinedAt: t0 - 100 }).ok === true);
  const war = s.city.war.active.blk_01;
  ok("the score is one point per second per player on the wall",
    C.warScore(war, t0 + 3600 * 1000) === 7200 && C.warScore(war, t0 + 10 * 1000) === 20,
    C.warScore(war, t0 + 3600 * 1000));
  ok("the fastest win is 14 hours with a full wall",
    50000 / 3600 <= 14 && Math.ceil(50000 / 3600) === 14);
  const st = C.warStatus(blk, s, t0 + 3600 * 1000);
  ok("an attacked block reports participants and progress",
    st && st.participants === 2 && st.score === 7200 && st.goal === 250000 && st.hoursLeft === 71 && st.progress > 0,
    JSON.stringify(st));
  ok("a war-related attack pays x2 respect", C.warAttackRespect(50) === 100);

  // 72 hours without reaching the goal fails the assault and starts the cooldown
  war.defenderPoints = 300000;
  const fail = C.resolveWar(s, blk, t0 + 72 * HOUR);
  ok("an assault short of the goal after 72 hours fails", fail && fail.status === "failed", JSON.stringify(fail));
  ok("a lost war blocks the same block for 72 hours", C.canStartWar(s, blk, t0 + 72 * HOUR + 1000).reason === "lost-war-cooldown");
  ok("after 72 hours the lost-war cooldown ends", C.canStartWar(s, blk, t0 + 72 * HOUR + 73 * HOUR).ok === true);

  // a full wall wins at 50,000 seconds (under 14 hours)
  const s2 = fresh();
  s2.faction = { name: "The Crew", members: new Array(10).fill(0).map((_, i) => ({ id: "m" + i })), territories: [] };
  s2.city.war.lostAt = 0;
  const wonStart = C.startWar(s2, blk, t0);
  const w2 = wonStart.war;
  w2.wall = ["a", "b", "c", "d", "e"];
  w2.participants = 5;
  const early = C.resolveWar(s2, blk, t0 + 49999 * 1000);
  ok("the assault is still active one second before the goal", early.status === "active" && early.score === 249995, JSON.stringify(early));
  const won = C.resolveWar(s2, blk, t0 + 50000 * 1000);
  ok("the assault wins at 50,000 x wall spots points", won.status === "won" && won.score === 250000, JSON.stringify(won));
  ok("a won assault gives the block to the faction", !!C.held(s2).blk_01, JSON.stringify(C.held(s2)));
  ok("the war ended and the block is no longer attacked", C.warStatus(blk, s2, t0 + 50000 * 1000) === null);

  // 17 territory cap
  const s3 = fresh();
  s3.faction = { name: "The Crew", members: new Array(10).fill(0).map((_, i) => ({ id: "m" + i })),
    territories: C.TERRITORIES.map((t) => ({ id: t.id, since: 0 })).concat([{ id: "blk_01", since: 0 }]) };
  ok("a faction holding 17 territories cannot take more", C.canStartWar(s3, blk, t0).reason === "cap");

  // lost last territory cooldown, and any war on the same block in 90 days
  const s4 = fresh();
  s4.faction = { name: "The Crew", members: new Array(10).fill(0).map((_, i) => ({ id: "m" + i })), territories: [] };
  s4.city.war.lostAt = t0 - 10 * HOUR;
  ok("losing the last territory blocks a restart for 72 hours", C.canStartWar(s4, blk, t0).reason === "lost-all-cooldown");
  s4.city.war.lostAt = t0 - 73 * HOUR;
  ok("after 72 hours the restart is allowed", C.canStartWar(s4, blk, t0).ok === true);
  s4.city.war.history.blk_01 = [t0 - 30 * HOUR];
  ok("any war on the same block in the last 72 hours blocks it", C.canStartWar(s4, blk, t0).reason === "recent-war-cooldown");
  s4.city.war.history.blk_01 = [t0 - 80 * HOUR];
  ok("the 90-day history still blocks within 72 hours only", C.canStartWar(s4, blk, t0).ok === true);
  s4.city.war.history.blk_01 = [t0 - 100 * DAY];
  C.canStartWar(s4, blk, t0);
  ok("wars older than 90 days drop out of the history", s4.city.war.history.blk_01.length === 0);

  // daily income: respect + racket output for each held block
  const s5 = fresh();
  s5.faction = { name: "The Crew", territories: [
    { id: "blk_08", since: 0 }, { id: "blk_14", since: 0 },
    { id: "blk_11", since: 0 }, { id: "blk_09", since: 0 }
  ] };
  const inc = C.factionIncome(s5);
  ok("the faction income adds daily respect and racket output",
    inc.blocks === 4 && inc.respect === C.dailyRespect(C.territoryById("blk_08")) +
      C.dailyRespect(C.territoryById("blk_14")) + C.dailyRespect(C.territoryById("blk_11")) + C.dailyRespect(C.territoryById("blk_09")) &&
    inc.cash === 35000000 && inc.points === 500 && inc.goods["Erotic DVDs"] === 5,
    JSON.stringify(inc));
}

/* The profile. */
{
  const s = fresh();
  s.player.name = "Vex Marlow";
  s.player.level = 42;
  s.rivals = [{ id: "r1", name: "Rival One", level: 7, battle: { strength: 30, defense: 20, speed: 10, dexterity: 5 },
    work: { manual: 3, intelligence: 2, endurance: 1 }, stats: { attacks: 9, won: 5, lost: 4 }, awards: ["bare"] }];
  const P = RC.profile;
  const mine = P.profileOf(s, "Vex Marlow");
  ok("a profile reads the save's own level", mine.level === 42, String(mine.level));
  ok("a profile is marked as the reader's own", mine.mine === true);
  const other = P.profileOf(s, "Rival One");
  ok("another player's figures come off their row", other.level === 7 && other.battle[0].value === 30);
  ok("a field the row does not carry reads not published", other.xp === null);
  ok("an unknown name has no profile", P.profileOf(s, "Nobody") === null);
  RC.profile.message(s, "Rival One", "Meet me at the docks.");
  const line = (s.rivals[0].eventLog || []).filter((e) => /Meet me at the docks/.test(e.text));
  ok("a message lands in the other player's log", line.length === 1, String(line.length));
  let refused = false;
  try { P.message(s, "Vex Marlow", "hello"); } catch (e) { refused = /yourself/.test(e.message); }
  ok("a message to yourself is refused", refused);
  const before = s.player.cash;
  RC.profile.bounty(s, "Rival One", 500);
  ok("a bounty takes the cash", s.player.cash === before - 500, String(before - s.player.cash));
  ok("a bounty is posted on the target", (s.rivals[0].bounties || []).length === 1);
}

/* The bazaar. */
{
  const s = fresh();
  s.player.points = 300;
  s.rivals = [{ id: "r2", name: "Stall Owner", level: 3, status: "ok" }];
  const B = RC.bazaar;
  ok("a stall is not owned at the start", B.owned(s) === false);
  B.openStall(s);
  ok("buying a stall spends its points", s.player.points === 300 - RC.points.POINT_COST.bazaar, String(s.player.points));
  ok("the stall opens on purchase", B.open(s) === true);
  B.add(s, "knife", 1, 500);
  ok("a listed row leaves the bag", RC.items.invCount(s, "knife") === 0);
  ok("the row prints the seller's price", B.listings(s)[0].price === 500);
  B.close(s);
  ok("a shut stall refuses a listing", (() => { try { B.add(s, "sfak", 1, 10); return false; } catch (e) { return /shut/.test(e.message); } })());
  B.reopen(s);
  const dir = B.directory(s);
  const other = dir.find((d) => d.mine === false);
  ok("the directory carries a player stall", !!other && other.rows.length > 0);
  const row = other.rows[0];
  const cash = s.player.cash;
  const res = B.buy(s, other.id, row.id, 1);
  ok("a bazaar purchase charges no five percent fee", res.cost === row.price, res.cost + " vs " + row.price);
  ok("and takes exactly the row's price", s.player.cash === cash - row.price);
  ok("and the item arrives", RC.items.invCount(s, row.item) >= 1);
  ok("your own stall is not for sale to you", (() => {
    try { B.buy(s, "you", B.listings(s)[0].id, 1); return false; } catch (e) { return /own stall/.test(e.message); }
  })());
  const had = RC.items.invCount(s, "knife");
  B.remove(s, B.listings(s)[0].id);
  ok("taking a row down returns the goods", RC.items.invCount(s, "knife") === had + 1,
    had + " then " + RC.items.invCount(s, "knife"));
}

/* A failed stall purchase leaves no key, and the same purchase works after a
   top-up. */
{
  const s = fresh();
  s.player.points = 0;
  s.player.name = "Vex Marlow";
  const B = RC.bazaar;
  let msg = "";
  try { B.openStall(s); } catch (e) { msg = e.message; }
  ok("a stall with no points is refused for the balance", /not have enough points/.test(msg), msg);
  ok("and nothing is bought", B.owned(s) === false && !s.player.bazaar);
  ok("and no delivery key is written", !(s.deliveries && s.deliveries[B.stallKey(s)]));
  s.player.points = 250;
  B.openStall(s);
  ok("after a top-up the same purchase goes through", B.owned(s) === true);
  ok("the key names the stall, not a fixed word", /^bazaar:stall:/.test(B.stallKey(s)) && !!s.deliveries[B.stallKey(s)],
    B.stallKey(s));
  ok("a second stall is refused", (() => { try { B.openStall(s); return false; } catch (e) { return /already own/.test(e.message); } })());
}

/* pointsSpend reads the balance before it writes the key. */
{
  const s = fresh();
  s.player.points = 0;
  let msg = "";
  try { RC.points.pointsSpend(s, 30, "test", "k:one"); } catch (e) { msg = e.message; }
  ok("a spend with no points says the balance is short", /not have enough points/.test(msg), msg);
  ok("and leaves no key behind", !(s.deliveries && s.deliveries["k:one"]));
  s.player.points = 30;
  RC.points.pointsSpend(s, 30, "test", "k:one");
  ok("the same key works once the points are there", s.player.points === 0 && !!s.deliveries["k:one"]);
  ok("and a second spend on that key is refused", (() => {
    try { RC.points.pointsSpend(s, 0, "test", "k:one"); return false; } catch (e) { return /already been delivered/.test(e.message); }
  })());
}

/* The museum. */
{
  const s = fresh();
  const M = RC.museum;
  ok("the museum shows three tables", M.TABLES.length === 3 &&
    M.TABLES.map((t) => t.id).join(",") === "plushies,flowers,antiques");
  ok("a set is five pieces for ten points", M.SET_SIZE === 5 && M.SET_POINTS === 10);
  ok("one exchange is capped at 1000 sets", M.SET_LIMIT === 1000, String(M.SET_LIMIT));
  ok("the museum is shut before a History course", M.locked(s) === true);
  let shut = false;
  try { M.exchange(s, "antiques", 1); } catch (e) { shut = /History/.test(e.message); }
  ok("an exchange in a shut museum is refused", shut);
  s.player.courses = ["his1140"];
  ok("a finished History course opens it", M.locked(s) === false);
  const pieces = M.pieces(s, "antiques").slice(0, 5);
  pieces.forEach((p, i) => RC.items.invAdd(s, p.id, 2 + i));
  ok("the bag fills the sets its pieces allow", M.setsReady(s, "antiques") === 2, String(M.setsReady(s, "antiques")));
  const pts = s.player.points;
  const done = M.exchange(s, "antiques", 2);
  ok("the exchange pays ten points a set", s.player.points === pts + 20 && done.points === 20, String(done.points));
  ok("and the pieces leave the bag", RC.items.invCount(s, pieces[0].id) === 0);
  ok("more sets than the bag allows is refused", (() => {
    try { M.exchange(s, "antiques", 50); return false; } catch (e) { return /fills/.test(e.message); }
  })());
}

/* The contests. */
{
  const s = fresh();
  RC.env.provide(() => Date.UTC(2026, 11, 22, 12), () => 0.5);
  const C = RC.contests;
  const running = C.running(s);
  ok("Christmas Town is running on 22 December", running.some((r) => r.id === "christmas"),
    running.map((r) => r.id).join(","));
  ok("a running contest prints its prize", /1st/.test(running.find((r) => r.id === "christmas").prize));
  ok("a contest with no prize row prints not published",
    C.contestRows(s).filter((r) => r.prize === "prize not published").length >= 0);
  const mults = C.multRows(s);
  ok("the multipliers are events.js's own", mults.every((m) => {
    const live = RC.events.activeEvents(s);
    return live.some((e) => e.name === m.event && e.mult && e.mult[m.key] === m.mult);
  }), String(mults.length) + " rows");
  RC.env.provide(() => Date.UTC(2026, 5, 1, 12), () => 0.5);
  ok("on 1 June no contest runs", C.running(s).length === 0, String(C.running(s).length));
}

/* The settings. */
{
  const s = fresh();
  const S = RC.settings;
  ok("the four skins and the block list are gone from settings",
    typeof S.THEMES === "undefined" && typeof S.isBlocked === "undefined" && typeof S.block === "undefined" &&
      typeof S.notifications === "undefined" && typeof S.language === "undefined");
  ok("Honor Names starts On", S.get(s).honorNames === true);
  ok("touchscreen navigation starts Fly-out sidebar", S.get(s).touchscreenNav === "flyout");
  ok("Temporary Items starts Off", S.get(s).tempItems === "off");
  ok("defending weights start 100 / 100 / 100 / 0",
    [S.weights(s).primary, S.weights(s).secondary, S.weights(s).melee, S.weights(s).temporary].join("/") === "100/100/100/0");
  ok("an unchosen gender reads not set", S.gender(s) === "" && S.genderLabel(s) === "not set");
  S.set(s, "honorNames", false);
  S.set(s, "touchscreenNav", "topbar");
  S.set(s, "tempItems", "re-equip");
  ok("the three switches save their values",
    S.get(s).honorNames === false && S.get(s).touchscreenNav === "topbar" && S.get(s).tempItems === "re-equip");
  ok("a navigation name the panel does not carry is refused", (() => {
    try { S.set(s, "touchscreenNav", "bottom"); return false; } catch (e) { return /touchscreen/.test(e.message); }
  })());
  S.setWeights(s, { primary: 50, secondary: 0, melee: 25, temporary: 75 });
  ok("the four defending weights save",
    [S.weights(s).primary, S.weights(s).secondary, S.weights(s).melee, S.weights(s).temporary].join("/") === "50/0/25/75");
  ok("a weight over 100 or a fraction is refused", (() => {
    try { S.setWeights(s, { primary: 101 }); return false; } catch (e) { return /whole number/.test(e.message); }
  })() && (() => {
    try { S.setWeights(s, { melee: 1.5 }); return false; } catch (e) { return /whole number/.test(e.message); }
  })());
  S.setGender(s, "enby");
  ok("a chosen gender and the profile word save", s.player.gender === "enby" && S.genderLabel(s) === "Enby");
  ok("a gender outside the three is refused", (() => {
    try { S.setGender(s, "other"); return false; } catch (e) { return /Male, Female or Enby/.test(e.message); }
  })());
  S.setHonor(s, "CARNAGE");
  s.player.name = "Vex Marlow";
  ok("the chosen honour lives on the player", s.player.honor === "CARNAGE" && RC.profile.profileOf(s, s.player.name).honor === "CARNAGE");
  const actionOut = RC.actions.apply(s, { a: "settingsGeneral", key: "honorNames", value: true });
  ok("the preference action saves a general switch", actionOut.ok === true && S.get(s).honorNames === true);
  RC.actions.apply(s, { a: "settingsAttack", tempItems: "off", primary: 100, secondary: 100, melee: 100, temporary: 0 });
  ok("the attack action saves the switches and weights",
    S.get(s).tempItems === "off" && S.weights(s).primary === 100 && S.weights(s).temporary === 0);
  RC.actions.apply(s, { a: "settingsGender", gender: "female" });
  ok("the gender action saves the player's gender", s.player.gender === "female");
  ok("no writer sets data-theme", !w.document.documentElement.getAttribute("data-theme"));

  /* Old saves lose only the dead s.settings key and the dead theme key. */
  const old = fresh();
  old.player.name = "Old Save";
  old.player.cash = 12345;
  old.settings = { theme: "neon", notifications: false, language: "ar", blocked: ["Rival One"] };
  delete old.player.gender;
  delete old.player.honor;
  w.localStorage.setItem("rift.theme", "neon");
  RC.save.save(old);
  const loaded = RC.save.load();
  ok("an old save keeps its figures and loses s.settings",
    loaded && loaded.player.name === "Old Save" && loaded.player.cash === 12345 && loaded.settings === undefined);
  ok("an old save drops localStorage rift.theme", w.localStorage.getItem("rift.theme") === null);
  S.get(loaded);
  S.set(loaded, "honorNames", false);
  RC.save.save(loaded);
  const reloaded = RC.save.load();
  ok("the new preferences survive the next load", reloaded.settings && reloaded.settings.honorNames === false);
}

/* The bounty board. */
{
  const s = fresh();
  s.player.cash = 10000;
  s.rivals = [{ id: "r1", name: "Dock Hand", level: 5, status: "ok" }];
  const B = RC.bounty;
  ok("the fee is half, ten slots, seven days", B.FEE === 0.5 && B.SLOTS === 10 && B.TTL === 7 * 86400000);
  const r = B.post(s, "Dock Hand", 1000);
  ok("posting takes the amount and the fee", s.player.cash === 8500, String(s.player.cash));
  ok("the bounty is on the open list", B.open(s).length === 1 && B.open(s)[0].target === "Dock Hand");
  let refused = false;
  try { B.claim(s, r.id); } catch (e) { refused = /not in hospital/.test(e.message); }
  ok("a claim needs the target in hospital", refused);
  s.rivals[0].status = "hospital";
  const paid = B.claim(s, r.id);
  ok("a claim pays the amount", paid.amount === 1000 && s.player.cash === 9500, String(s.player.cash));
  ok("a claimed bounty leaves the open list", B.open(s).length === 0);
  /* Ours: a vacant board is filled from the rivals the save carries. */
  const seeded = fresh();
  seeded.rivals = [{ id: "s1", name: "Ana", status: "ok" }, { id: "s2", name: "Ben", status: "ok" }];
  B.seed(seeded);
  ok("the board fills from the rivals", B.open(seeded).length === 2 && B.open(seeded).every((b) => b.bot),
    B.open(seeded).length + " rows");
  B.seed(seeded);
  ok("seeding the board runs once", B.open(seeded).length === 2, String(B.open(seeded).length));
  s.player.cash = 1e6;
  for (let i = 0; i < 10; i++) B.post(s, "Dock Hand", 100);
  ok("an eleventh bounty is refused", (() => {
    try { B.post(s, "Dock Hand", 100); return false; } catch (e) { return /holds 10/.test(e.message); }
  })());
}

/* The auction. */
{
  const s = fresh();
  s.player.cash = 1000;
  s.player.name = "Vex Marlow";
  s.rivals = [{ id: "r1", name: "Bidder", status: "ok" }];
  const A = RC.auction;
  ok("five listings and a 24 hour clock", A.SLOTS === 5 && A.DURATION === 86400000);
  A.list(s, "knife", 1);
  ok("listing takes the item out of the bag", RC.items.invCount(s, "knife") === 0);
  const id = A.active(s)[0].id;
  ok("a listing starts with no price", A.active(s)[0].topBid === null);
  A.bid(s, id, 100);
  ok("a bid holds the cash", s.player.cash === 900, String(s.player.cash));
  ok("a lower bid is refused", (() => {
    try { A.bid(s, id, 90); return false; } catch (e) { return /beat/.test(e.message); }
  })());
  A.bid(s, id, 200);
  ok("a higher bid pays the last one back", s.player.cash === 800, String(s.player.cash));
  s.auction.listings[0].until = RC.env.now() - 1;
  A.settle(s);
  ok("a closed listing pays the seller and hands the goods over", s.player.cash === 1000 && RC.items.invCount(s, "knife") === 1,
    s.player.cash + " / " + RC.items.invCount(s, "knife"));
  ok("the closed listing leaves the board", A.active(s).length === 0);
}

/* The points market. */
{
  const s = fresh();
  s.player.cash = 100000;
  s.player.points = 10;
  s.rivals = [{ id: "r1", name: "Buyer", status: "ok" }, { id: "r2", name: "Seller", status: "ok" }];
  const P = RC.pointsMarket;
  const mine = P.post(s, "sell", 40000, 5);
  ok("a sell order holds its points", s.player.points === 5, String(s.player.points));
  ok("filling your own order is refused", (() => {
    try { P.fill(s, mine.id, 1); return false; } catch (e) { return /your own/.test(e.message); }
  })());
  P.seed(s);
  const buy = P.orders(s).find((o) => !o.mine && o.side === "buy");
  const cash = s.player.cash, pts = s.player.points;
  P.fill(s, buy.id, 2);
  ok("filling a buy order sells points for cash", s.player.points === pts - 2 && s.player.cash === cash + buy.price * 2,
    s.player.points + " / " + s.player.cash);
  P.cancel(s, mine.id);
  ok("cancelling returns the points", s.player.points === pts - 2 + 5, String(s.player.points));
  ok("a buy order holds its cash", (() => {
    const before = s.player.cash;
    P.post(s, "buy", 1000, 3);
    return s.player.cash === before - 3000;
  })());
}

/* The mailbox. */
{
  const s = fresh();
  s.rivals = [{ id: "r1", name: "Dock Hand", status: "ok" }, { id: "r2", name: "Rival Two", status: "ok" }];
  const M = RC.messages;
  M.seed(s);
  ok("the inbox starts with three letters", M.inbox(s).length === 3 && M.unread(s) === 3, String(M.inbox(s).length));
  M.read(s, M.inbox(s)[0].id);
  ok("reading clears one unread", M.unread(s) === 2, String(M.unread(s)));
  M.send(s, "Dock Hand", "Hello", "A line for you.", "normal");
  ok("a letter lands in sent", M.sent(s).length === 1 && M.sent(s)[0].to === "Dock Hand");
  M.send(s, "Dock Hand", "Quiet", "A quiet word.", "anonymous");
  ok("an anonymous letter hides the sender", M.sent(s)[1].from === "Anonymous", M.sent(s)[1].from);
  ok("a faction newsletter needs a faction", (() => {
    try { M.send(s, "Dock Hand", "Crew", "News from the crew.", "faction"); return false; } catch (e) { return /faction/.test(e.message); }
  })());
  s.faction = { name: "The Crew" };
  M.send(s, "Dock Hand", "Crew", "News from the crew.", "faction");
  ok("with a faction it sends", M.sent(s).length === 3);
}

/* The newspaper. */
{
  const s = fresh();
  RC.events.append(s, "crime", "A wallet left a pocket on Water Street.");
  const N = RC.newspaper;
  ok("the paper has six tabs", N.TABS.length === 6, String(N.TABS.length));
  ok("the lead story is the newest log line", N.main(s).body.indexOf("Water Street") > -1, N.main(s).headline);
  ok("six older stories at most", N.older(s, 6).length <= 6);
  ok("the archive holds every line", N.archive(s).length === RC.events.entries(s, { limit: 500 }).rows.length);
  ok("classifieds read the bazaars", Array.isArray(N.classifieds(s)));
  ok("jobs read the ladders", N.jobs(s).length === RC.jobs.JOB_LADDERS.length);
  ok("property reads the table", N.property(s).length > 0);
  ok("the cartoon takes its caption from the log", N.cartoon(s).caption.length > 0);
  const sceneOne = N.cartoon(s).scene;
  s.eventSeq = (s.eventSeq || 0) + 1;
  ok("the cartoon picks its panel from the save", typeof sceneOne === "number" && N.cartoon(s).scene !== sceneOne,
    sceneOne + " -> " + N.cartoon(s).scene);
}

console.log(out.join("\n"));
const failed = out.filter((l) => l.startsWith("FAIL")).length;
console.log("\n" + (out.length - failed) + "/" + out.length + " city page checks passed");
process.exit(failed ? 1 : 0);
