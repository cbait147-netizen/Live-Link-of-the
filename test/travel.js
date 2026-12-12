/* M20: the travel engine. This file checks the eleven destinations and their
   four clocks against the wiki, the level gate, the WLT free flight, the
   Business Class ticket and its Lingerie Store exception, the airstrip rule and
   its 70% clock, the 3% variance, the whole carrying rule with its cap and
   Tourism Day, dynamic capacity, the goods that cannot leave, and the return
   leg with its hospital rule and its landing grace. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.Response = w.Response || Response;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
w.scrollTo = () => {};

require(path.join(root, "test", "load"))(w);

const RC = w.RC;
const T = RC.travel;
const MIN = RC.util.MIN;
const HOUR = RC.util.HOUR;
const DAY = RC.util.DAY;
const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

/* A fixed clock and a fixed roll, so every number here is a fact. */
let NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
let ROLL = 0.5;
RC.env.provide(() => NOW, () => ROLL);

function fresh(over) {
  const s = RC.save.newGame();
  s.player.level = 15;
  s.player.cash = 100000000;
  Object.assign(s.player, over || {});
  return s;
}
const refusal = (fn) => {
  try { fn(); return null; } catch (e) { return e && e.message; }
};
const inv = (s, id, qty) => {
  s.player.inventory = s.player.inventory || [];
  s.player.inventory.push({ id: id, qty: qty == null ? 1 : qty });
};

// ---- 1. the eleven destinations, the four clocks and the cost --------------
expect("the table holds the eleven destinations", T.DESTS.length === 11, String(T.DESTS.length));
expect("every id is unique", new Set(T.DESTS.map((d) => d.id)).size === 11);
expect("every row is reachable by id", T.DESTS.every((d) => T.destById(d.id) === d));
const clockOff = T.DESTS.filter((d) => Math.round(d.minutes * 0.7) !== d.airstrip);
expect("the airstrip clock is 70% of the standard clock on every row",
  clockOff.length === 0, clockOff.map((d) => d.id + " " + d.airstrip + " vs " + d.minutes * 0.7).join(", "));
const bookOff = T.DESTS.filter((d) => Math.round(d.minutes * 0.75) !== d.book);
expect("the book clock is 25% below the standard clock on every row",
  bookOff.length === 0, bookOff.map((d) => d.id).join(", "));
const brought = T.DESTS.map((d) => T.flightMinutes(d, "brought"));
expect("an unknown speed reads the standard column", brought.every((n, i) => n === T.DESTS[i].minutes));
expect("Mexico standard costs $6,500 and takes 24 minutes",
  T.flightMinutes(T.destById("mexico_ciudad_juarez"), "standard") === 24 &&
  T.flightCost(T.destById("mexico_ciudad_juarez")) === 6500);
expect("South Africa standard costs $40,000 and takes 282 minutes",
  T.flightMinutes(T.destById("south_africa_johannesburg"), "standard") === 282 &&
  T.flightCost(T.destById("south_africa_johannesburg")) === 40000);

// ---- 2. the level gate is 15 ----------------------------------------------
{
  const s = fresh({ level: 14 });
  expect("level 14 cannot fly", refusal(() => T.fly(s, "canada_toronto", "standard")) === "You are too new to fly.");
  expect("and no flight is booked", s.player.travel === null);
  s.player.level = 15;
  const r = T.fly(s, "canada_toronto", "standard");
  expect("level 15 can fly", r.ok && !!s.player.travel, String(r.ok));
}

// ---- 3. WLT is always free and private -------------------------------------
{
  const s = fresh();
  const before = s.player.cash;
  const r = T.fly(s, "japan_tokyo", "wlt");
  expect("a WLT flight takes no cash", s.player.cash === before, "charged " + (before - s.player.cash));
  expect("and it shows as Private", r.label === "Private", r.label);
  expect("its clock is the WLT column", r.minutes === 107, String(r.minutes));
}

// ---- 4. Business Class always uses a ticket -------------------------------
{
  const s = fresh();
  expect("Business Class without a ticket is refused",
    refusal(() => T.fly(s, "canada_toronto", "business")) === "Business Class needs a Business Class Ticket.");
  expect("and nothing is booked", s.player.travel === null);

  const free = fresh({ company: { type: "lingerie_store", stars: 10 } });
  expect("a 10* Lingerie Store gets no free Business Class flight",
    refusal(() => T.fly(free, "canada_toronto", "business")) === "Business Class needs a Business Class Ticket.");
  expect("and no trip is booked for it", free.player.travel === null);

  inv(s, T.TICKET_ID, 2);
  const r = T.fly(s, "canada_toronto", "business");
  expect("with a ticket the flight books", r.ok && r.minutes === 12, String(r.minutes));
  expect("one ticket is used per flight", RC.items.invCount(s, T.TICKET_ID) === 1,
    String(RC.items.invCount(s, T.TICKET_ID)));
  expect("the seat lifts the base to 15", r.capacity === 15, String(r.capacity));

  const seat = fresh({ company: { type: "lingerie_store", stars: 10 } });
  inv(seat, T.TICKET_ID, 1);
  const f = T.fly(seat, "canada_toronto", "business");
  expect("a 10* Lingerie Store flies with a bought ticket", f.ok && f.ticket === true);
  expect("and the ticket is gone after it", RC.items.invCount(seat, T.TICKET_ID) === 0);
  expect("its 3* two slots still count", f.capacity === 17, String(f.capacity));
}

// ---- 4b. the 10* Lingerie Store buys the ticket with job points -----------
{
  const plain = fresh();
  expect("only a 10* Lingerie Store buys with job points",
    refusal(() => T.buyBusinessTicket(plain)) ===
    "Only a 10* Lingerie Store buys a ticket with job points.");
  const nine = fresh({ company: { type: "lingerie_store", stars: 9 }, job: { points: 10 } });
  expect("nine stars are refused too", refusal(() => T.buyBusinessTicket(nine)) !== null);

  const poor = fresh({ company: { type: "lingerie_store", stars: 10 }, job: { points: 0 } });
  expect("no job points, no ticket",
    refusal(() => T.buyBusinessTicket(poor)) === "You do not have enough job points for a ticket.");
  expect("and the inventory stays empty", RC.items.invCount(poor, T.TICKET_ID) === 0);
  expect("and the flight is still refused",
    refusal(() => T.fly(poor, "canada_toronto", "business")) ===
    "Business Class needs a Business Class Ticket.");

  const rich = fresh({ company: { type: "lingerie_store", stars: 10 }, job: { points: 3 } });
  const bought = T.buyBusinessTicket(rich);
  expect("a ticket costs one job point", bought.ok && bought.cost === 1 && rich.player.job.points === 2,
    String(rich.player.job.points));
  expect("and it lands in the inventory", RC.items.invCount(rich, T.TICKET_ID) === 1);
  const flown = T.fly(rich, "canada_toronto", "business");
  expect("the bought ticket takes the flight", flown.ok && RC.items.invCount(rich, T.TICKET_ID) === 0);
  expect("and the clock is the Business column", flown.minutes === 12, String(flown.minutes));
  T.buyBusinessTicket(rich);
  T.buyBusinessTicket(rich);
  expect("two tickets use the last two points", rich.player.job.points === 0, String(rich.player.job.points));
  expect("and a third ticket is refused", refusal(() => T.buyBusinessTicket(rich)) !== null);
}

// ---- 5. the airstrip is required and flies at 70% --------------------------
{
  const s = fresh();
  expect("an airstrip flight without the property is refused",
    refusal(() => T.fly(s, "united_kingdom_london", "airstrip")) ===
    "That flight needs an airstrip on your property.");
  s.player.owned = [{ propertyId: "shack", upgrades: ["airstrip"], upkeepOwed: 0, since: 0 }];
  s.player.residence = "shack";
  const r = T.fly(s, "united_kingdom_london", "airstrip");
  expect("with the airstrip the flight books", r.ok && r.minutes === 106, String(r.minutes));
  expect("and the base becomes 15", r.capacity === 15, String(r.capacity));
}

// ---- 6. the 3% variance ----------------------------------------------------
{
  const dest = T.destById("japan_tokyo");
  ROLL = 0;
  const low = T.timedMinutes(dest, "standard");
  ROLL = 1;
  const high = T.timedMinutes(dest, "standard");
  ROLL = 0.5;
  const mid = T.timedMinutes(dest, "standard");
  const want = [213 * 0.97, 213, 213 * 1.03];
  expect("a low roll lands 3% under the clock", Math.abs(low - want[0]) <= 1, low + " vs " + want[0]);
  expect("a plain roll lands on the clock", mid === 213, String(mid));
  expect("a high roll lands 3% over the clock", Math.abs(high - want[2]) <= 1, high + " vs " + want[2]);
}

// ---- 7. the carrying rule --------------------------------------------------
{
  const s = fresh();
  expect("the base is 10 items", T.capacity(s) === 10, String(T.capacity(s)));

  s.player.owned = [{ propertyId: "shack", upgrades: ["airstrip"], upkeepOwed: 0, since: 0 }];
  s.player.residence = "shack";
  expect("an airstrip lifts the base to 15", T.capacity(s) === 15, String(T.capacity(s)));
  s.player.owned = [];
  s.player.wlt = true;
  expect("the WLT benefit lifts the base to 15", T.capacity(s) === 15, String(T.capacity(s)));
  s.player.wlt = false;
  expect("a Business Class seat lifts the base to 15", T.capacity(s, NOW, "business") === 15);

  inv(s, "small_suitcase", 1);
  inv(s, "large_suitcase", 1);
  expect("only the biggest suitcase counts", T.capacity(s) === 13, String(T.capacity(s)));

  s.player.company = { type: "lingerie_store", stars: 3 };
  expect("a 3* Lingerie Store adds 2", T.capacity(s) === 15, String(T.capacity(s)));
  s.player.company = { type: "cruise_line", stars: 3 };
  expect("a 3* Cruise Line adds 2", T.capacity(s) === 15, String(T.capacity(s)));
  s.player.company = { type: "cruise_line", stars: 10 };
  expect("a 10* Cruise Line adds 2 and 3, so 5", T.capacity(s) === 18, String(T.capacity(s)));
  s.player.company = null;

  s.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0, upgrades: 10 }] };
  expect("Excursion adds its ten slots", T.capacity(s) === 23, String(T.capacity(s)));
  s.faction = null;

  expect("the travel book adds 10 for 31 days", (() => {
    T.readTravelBook(s, NOW);
    return T.capacity(s) === 23;
  })(), String(T.capacity(s)));
  expect("and it expires after 31 days", T.bookActive(s, NOW + 31 * DAY - 1) === true &&
    T.bookActive(s, NOW + 31 * DAY) === false);

  s.player.company = { type: "flower_shop", stars: 7 };
  expect("a 7* Flower Shop adds its five flowers", T.capacity(s) === 28, String(T.capacity(s)));
  s.player.company = { type: "toy_shop", stars: 7 };
  expect("a 7* Toy Shop adds its five plushies", T.capacity(s) === 28, String(T.capacity(s)));

  /* The full stack: 15 base, 3 suitcase, 5 cruise, 10 Excursion, 10 book = 43. */
  const full = fresh({ wlt: true });
  full.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0, upgrades: 10 }] };
  full.player.company = { type: "cruise_line", stars: 10 };
  inv(full, "large_suitcase", 1);
  T.readTravelBook(full, NOW);
  expect("the full stack sits on the cap of 43", T.capacity(full) === 43, String(T.capacity(full)));
}

// ---- 7b. Excursion is one slot per upgrade, capped at ten -----------------
{
  const s = fresh();
  s.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0 }] };
  expect("a running Excursion with no upgrade adds nothing", T.capacity(s) === 10, String(T.capacity(s)));
  s.faction.branches[0].upgrades = 1;
  expect("one upgrade is one slot", T.capacity(s) === 11, String(T.capacity(s)));
  s.faction.branches[0].upgrades = 4;
  expect("four upgrades are four slots", T.capacity(s) === 14, String(T.capacity(s)));
  s.faction.branches[0].upgrades = ["a", "b", "c", "d", "e"];
  expect("a list of upgrades counts its rows", T.capacity(s) === 15, String(T.capacity(s)));
  s.faction.branches[0].upgrades = 12;
  expect("the ten-slot maximum caps it", T.capacity(s) === 20, String(T.capacity(s)));
  s.faction.branchUpgrades = { travel_capacity: 7 };
  s.faction.branches[0].upgrades = undefined;
  expect("the branch record is read when the row has no count", T.capacity(s) === 17, String(T.capacity(s)));
  s.faction = { branches: [{ id: "steadfast", slot: 1, setAt: 0, upgrades: 10 }] };
  expect("another branch gives no travel slots", T.capacity(s) === 10, String(T.capacity(s)));
}

// ---- 8. Tourism Day doubles, flowers and plushies do not -------------------
{
  const s = fresh({ wlt: true });
  s.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0, upgrades: 10 }] };
  s.player.company = { type: "cruise_line", stars: 10 };
  inv(s, "large_suitcase", 1);
  T.readTravelBook(s, NOW);
  const normal = T.capacity(s);
  NOW = Date.UTC(2026, 8, 27, 12, 0, 0);
  T.readTravelBook(s, NOW);
  expect("Tourism Day doubles 43 to 86", T.capacity(s) === 86, String(T.capacity(s)));
  expect("and the plain day stays 43", normal === 43, String(normal));

  const flower = fresh({ wlt: true });
  flower.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0, upgrades: 10 }] };
  flower.player.company = { type: "flower_shop", stars: 7 };
  inv(flower, "large_suitcase", 1);
  T.readTravelBook(flower, NOW);
  expect("the flower slots are not doubled: 81 on Tourism Day",
    T.capacity(flower) === 81, String(T.capacity(flower)));
  NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
}

// ---- 9. dynamic capacity keeps the filled slots ----------------------------
{
  const s = fresh();
  s.player.company = { type: "cruise_line", stars: 10 };
  s.player.travel = { to: "canada_toronto", speed: "standard", direction: "out", landsAt: NOW + HOUR, from: "Torn", bag: [] };
  inv(s, "bottle_of_beer", 12);
  expect("the bag takes 12 of 15", T.takeItem(s, "bottle_of_beer", 12).qty === 12, String(T.bagCount(s)));
  s.player.company = null;
  expect("a perk that ends drops the open slots to 10", T.capacity(s) === 10, String(T.capacity(s)));
  expect("the filled slots keep their items", T.bagCount(s) === 12, String(T.bagCount(s)));
  expect("and a full bag takes nothing more",
    refusal(() => T.takeItem(s, "bottle_of_beer", 1)) === "Your travel inventory is full.");
}

// ---- 10. the goods that cannot leave --------------------------------------
{
  const banned = ["car", "halloween_basket", "parcel_1", "present", "large_suitcase"];
  const wrong = banned.filter((id) => !T.bannedItem(id));
  expect("cars, baskets, parcels, presents and suitcases stay behind", wrong.length === 0, wrong.join(", "));
  expect("beer and drugs are allowed", !T.bannedItem("bottle_of_beer") && !T.bannedItem("cannabis"));
  const s = fresh();
  s.player.travel = { to: "canada_toronto", speed: "standard", direction: "out", landsAt: NOW + HOUR, from: "Torn", bag: [] };
  expect("the ban is enforced on the bag",
    refusal(() => T.takeItem(s, "car", 1)) === "You cannot take that on a flight.");
}

// ---- 11. the return leg ----------------------------------------------------
{
  const s = fresh();
  T.fly(s, "united_kingdom_london", "standard");
  const half = Math.round(18000 * 0.5);
  const cash = s.player.cash;
  const r = T.travelReturn(s);
  expect("the return keeps the destination's clock", r.minutes === 151, String(r.minutes));
  expect("and costs half the standard fare", s.player.cash === cash - half, String(cash - s.player.cash));
  expect("the trip is marked as the way home", s.player.travel.direction === "back");

  const parked = fresh({ hospitalUntil: NOW + HOUR });
  parked.player.country = "United Kingdom";
  parked.player.travel = { to: "united_kingdom_london", speed: "standard", direction: "out",
    landsAt: NOW - 1, from: "Torn", bag: [] };
  expect("in hospital the return is refused",
    refusal(() => T.travelReturn(parked)) === "You cannot fly home: you are in hospital.");
  parked.player.company = { type: "logistics_management", stars: 5 };
  expect("a 5* Logistics Management flies home anyway", T.travelReturn(parked).ok === true);
  parked.player.company = { type: "logistics_management", stars: 4 };
  parked.player.travel = { to: "united_kingdom_london", speed: "standard", direction: "out",
    landsAt: NOW - 1, from: "Torn", bag: [] };
  expect("4 stars still waits", refusal(() => T.travelReturn(parked)) !== null);
}

// ---- 12. landing, the 15 second grace and where the player came from ------
{
  const s = fresh();
  T.fly(s, "japan_tokyo", "standard");
  const t = s.player.travel;
  expect("the leg records where it started", t.from === "Torn", String(t.from));
  expect("nothing lands early", T.land(s, t.landsAt - 1) === null);
  const at = t.landsAt;
  const r = T.land(s, at);
  expect("it lands on the clock", r && r.landed === "japan_tokyo" && s.player.country === "japan_tokyo");
  expect("the grace runs for 15 seconds", s.player.graceUntil === at + 15000, String(s.player.graceUntil - at));
  expect("the grace blocks an attack", T.canBeAttacked(s, at + 14000) === false);
  expect("and lets one through after it", T.canBeAttacked(s, at + 15000) === true);
  expect("the leg is read into the travel log",
    s.player.travelLog[0].from === "Torn" && s.player.travelLog[0].to === "japan_tokyo" &&
    s.player.travelLog[0].direction === "out");

  const back = fresh();
  back.player.country = "japan_tokyo";
  back.player.travel = { to: "japan_tokyo", speed: "standard", direction: "out", landsAt: NOW - 1, from: "Torn", bag: [] };
  T.travelReturn(back);
  T.land(back, back.player.travel.landsAt);
  expect("the way home lands in Torn", back.player.country === "Torn", String(back.player.country));

  const hidden = fresh({ company: { type: "theater", stars: 10 } });
  expect("a 10* Theater hides the travel status", T.travelVisible(hidden) === false);
  expect("anything less shows it", T.travelVisible(fresh({ company: { type: "theater", stars: 9 } })) === true);
}

// ---- 13. the actions are registered ---------------------------------------
{
  const s = fresh();
  const r = RC.actions.apply(s, { a: "fly", to: "canada_toronto", speed: "standard" });
  expect("the fly action books the flight", r.ok === true && !!s.player.travel, JSON.stringify(r).slice(0, 80));
  const home = RC.actions.apply(s, { a: "travelReturn" });
  expect("the travelReturn action books the way home", home.ok === true && s.player.travel.direction === "back");

  const shop = fresh({ company: { type: "lingerie_store", stars: 10 }, job: { points: 2 } });
  const buy = RC.actions.apply(shop, { a: "buyBusinessTicket" });
  expect("the buyBusinessTicket action makes a ticket", buy.ok === true &&
    RC.items.invCount(shop, T.TICKET_ID) === 1 && shop.player.job.points === 1, JSON.stringify(buy));
}

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (results.length - failed.length) + "/" + results.length + " travel checks passed");
process.exit(failed.length ? 1 : 0);
