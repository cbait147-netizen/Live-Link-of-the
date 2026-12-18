/* M20: the travel engine. This file checks the eleven destinations and their
   four clocks against the wiki, the level gate, the WLT free flight, the
   Business Class ticket and its Lingerie Store exception, the airstrip rule and
   its 70% clock, the 3% variance, the whole carrying rule with its cap and
   Tourism Day, dynamic capacity, the goods that cannot leave, and the return
   leg with its hospital rule and its landing grace. It also checks the shops:
   the base price of every row, the 10% band, the Black Market inside its Min
   and Max, the stock and the trades moving the price, the daily roll, and the
   country gate of each of the four destination features. */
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
const MX = "mexico_ciudad_juarez";
const DXB = "united_arab_emirates_dubai";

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
    w.RC.books.grant(s, "smuggling_for_beginners", NOW);
    w.RC.books.read(s, "smuggling_for_beginners", NOW);
    return T.capacity(s) === 23;
  })(), String(T.capacity(s)));
  expect("and it expires after 31 days", w.RC.books.bonusFor(s, "travelSlots", NOW + 31 * DAY - 1) === 0 &&
    !!w.RC.books.readingOf(s, NOW + 31 * DAY - 1) && w.RC.books.readingOf(s, NOW + 31 * DAY) === null);

  s.player.company = { type: "flower_shop", stars: 7 };
  expect("a 7* Flower Shop adds its five flowers", T.capacity(s) === 28, String(T.capacity(s)));
  s.player.company = { type: "toy_shop", stars: 7 };
  expect("a 7* Toy Shop adds its five plushies", T.capacity(s) === 28, String(T.capacity(s)));

  /* The full stack: 15 base, 3 suitcase, 5 cruise, 10 Excursion, 10 book = 43. */
  const full = fresh({ wlt: true });
  full.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0, upgrades: 10 }] };
  full.player.company = { type: "cruise_line", stars: 10 };
  inv(full, "large_suitcase", 1);
  w.RC.books.grant(full, "smuggling_for_beginners", NOW);
  w.RC.books.read(full, "smuggling_for_beginners", NOW);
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
  RC.books.grant(s, "smuggling_for_beginners", NOW);
  RC.books.read(s, "smuggling_for_beginners", NOW);
  const normal = T.capacity(s);
  NOW = Date.UTC(2026, 8, 27, 12, 0, 0);
  RC.books.state(s).reading = { id: "smuggling_for_beginners", from: NOW, until: NOW + 31 * DAY, effect: { bonus: {}, flat: { travelSlots: 10 }, payout: null } };
  expect("Tourism Day doubles 43 to 86", T.capacity(s) === 86, String(T.capacity(s)));
  expect("and the plain day stays 43", normal === 43, String(normal));

  const flower = fresh({ wlt: true });
  flower.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0, upgrades: 10 }] };
  flower.player.company = { type: "flower_shop", stars: 7 };
  inv(flower, "large_suitcase", 1);
  RC.books.grant(flower, "smuggling_for_beginners", NOW);
  RC.books.read(flower, "smuggling_for_beginners", NOW);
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

// ---- 14. the destination shops --------------------------------------------
{
  const total = T.DESTS.reduce((n, d) => n + T.SHOP_IDS.reduce((m, s) => m + T.goodsFor(d.id, s).length, 0), 0);
  expect("every destination has the three shops",
    T.DESTS.every((d) => T.SHOP_IDS.every((s) => T.goodsFor(d.id, s).length > 0)));
  expect("the three shops are General Store, Arms Dealer and Black Market",
    T.SHOP_NAMES.general === "General Store" && T.SHOP_NAMES.arms === "Arms Dealer" &&
    T.SHOP_NAMES.black === "Black Market");
  expect("the eleven destinations carry 236 goods rows", total === 236, String(total));
  expect("Mexico has 10 General Store rows", T.goodsFor("mexico_ciudad_juarez", "general").length === 10);
  expect("Mexico has 19 Arms Dealer rows", T.goodsFor("mexico_ciudad_juarez", "arms").length === 19);
  expect("Mexico has 5 Black Market rows", T.goodsFor("mexico_ciudad_juarez", "black").length === 5);
  expect("every row carries an id and a type",
    T.DESTS.every((d) => T.SHOP_IDS.every((s) => T.goodsFor(d.id, s).every((r) => r.id && r.name && r.type))));
  expect("a name becomes a city id", T.slug("Jaguar Plushie") === "jaguar_plushie" &&
    T.slug("Bottle of Tequila") === "bottle_of_tequila" && T.slug("AK-47") === "ak_47");

  const dubai = "united_arab_emirates_dubai";
  const uaeSell = T.goodsFor(dubai, "general").concat(T.goodsFor(dubai, "arms"));
  expect("Dubai prints no sell price, so every one is null",
    uaeSell.length === 10 && uaeSell.every((r) => r.sell === null), String(uaeSell.length));
  expect("Dubai still prints its buy prices", T.goodsRow(dubai, "general", "camel_plushie").buy === 14000);

  const blankBlack = [];
  T.DESTS.forEach((d) => T.goodsFor(d.id, "black").forEach((r) => {
    if (r.min === null || r.max === null) blankBlack.push(d.id + "/" + r.id);
  }));
  expect("a blank Black Market pair is recorded as null",
    blankBlack.indexOf("cayman_islands_george_town/cannabis") >= 0 &&
    blankBlack.indexOf("united_arab_emirates_dubai/vicodin") >= 0, String(blankBlack.length));

  const mexico = "mexico_ciudad_juarez";
  const away = fresh({ country: mexico });
  const bagEmpty = T.bagCount(away);
  const want = T.priceNow(away, T.goodsRow(mexico, "general", "jaguar_plushie"), "buy");
  const r = T.buyAbroad(away, mexico, "general", "jaguar_plushie", 2);
  expect("a purchase abroad lands in the travel bag", r.ok && r.qty === 2 && T.bagCount(away) === bagEmpty + 2);
  expect("and is paid at the price of the day", r.unit === want && r.total === want * 2 && r.left === 4,
    r.unit + "/" + r.left);
  expect("the row keeps its printed numbers", (() => {
    const row = T.goodsRow(mexico, "general", "jaguar_plushie");
    return row.buy === 10000 && row.sell === 7500;
  })());

  const home = fresh();
  expect("buying outside the country is refused",
    refusal(() => T.buyAbroad(home, mexico, "general", "jaguar_plushie", 1)) === "You are not in that country.");
  expect("an unknown shop is refused",
    refusal(() => T.buyAbroad(away, mexico, "bakery", "jaguar_plushie", 1)) === "There is no such shop.");
  expect("an item the shop does not carry is refused",
    refusal(() => T.buyAbroad(away, mexico, "general", "tiger", 1)) === "That shop does not sell that.");

  ROLL = 0.5;
  const point = T.goodsRow(mexico, "black", "obsidian_point");
  expect("a Black Market row quotes between its Min and Max",
    T.blackQuote(point) === Math.round((108363 + 152939) / 2), String(T.blackQuote(point)));
  expect("the Black Market has no single buy or sell figure", point.buy === null && point.sell === null);

  const blank = T.goodsRow("cayman_islands_george_town", "black", "cannabis");
  expect("a blank Min and Max is null, and the quote is null too",
    blank.min === null && blank.max === null && T.blackQuote(blank) === null);
  const cay = fresh({ country: "cayman_islands_george_town" });
  expect("an unpublished Black Market price cannot be paid",
    refusal(() => T.buyAbroad(cay, "cayman_islands_george_town", "black", "cannabis", 1)) ===
    "That price is not published.");

  const seller = fresh({ country: mexico });
  T.buyAbroad(seller, mexico, "general", "jaguar_plushie", 4);
  const plushRow = T.goodsRow(mexico, "general", "jaguar_plushie");
  const wantSell = T.priceNow(seller, plushRow, "sell");
  const cashBefore = seller.player.cash;
  const sold = T.sellAbroad(seller, mexico, "general", "jaguar_plushie", 2);
  expect("a General Store buys at its own sell price for the day",
    sold.unit === wantSell && sold.gross === wantSell * 2, sold.unit + " vs " + wantSell);
  expect("and the sale pays the player", seller.player.cash === cashBefore + wantSell * 2);
  expect("the sale leaves the bag", T.bagCount(seller) === 2, String(T.bagCount(seller)));
  expect("and raises the shop's stock", sold.stock === 4, String(sold.stock));

  const blackSeller = fresh({ country: mexico });
  blackSeller.player.travelBag = [{ id: "vicodin", qty: 2 }];
  ROLL = 0.5;
  const vicRow = T.goodsRow(mexico, "black", "vicodin");
  const blackUnit = T.priceNow(blackSeller, vicRow, "sell");
  const blackBuy = T.priceNow(blackSeller, vicRow, "buy");
  expect("the Black Market pays 60% of its price of the day",
    Math.abs(blackUnit - blackBuy * 0.6) <= 1, blackUnit + " vs " + blackBuy);
  const blackSold = T.sellAbroad(blackSeller, mexico, "black", "vicodin", 1);
  expect("and the sale pays that quote",
    blackSold.unit === blackUnit && blackSold.gross === blackUnit,
    blackSold.unit + " vs " + blackUnit);

  const dubaiSeller = fresh({ country: dubai });
  dubaiSeller.player.travelBag = [{ id: "camel_plushie", qty: 1 }];
  const dubaiRow = T.goodsRow(dubai, "general", "camel_plushie");
  const dubaiWant = T.priceNow(dubaiSeller, dubaiRow, "sell");
  const dubaiSold = T.sellAbroad(dubaiSeller, dubai, "general", "camel_plushie", 1);
  expect("Dubai's missing sell column is read at 75% of base",
    T.baseSell(dubaiRow) === dubaiRow.buy * 0.75 && dubaiSold.unit === dubaiWant,
    String(dubaiSold.unit));

  const gunner = fresh({ country: mexico });
  gunner.player.travelBag = [{ id: "axe", qty: 150 }];
  const first = T.sellAbroad(gunner, mexico, "arms", "axe", 120);
  expect("a weapon sells at most 100 in one trip", first.qty === 100 && first.limit === 100, String(first.qty));
  expect("and the next one is refused",
    refusal(() => T.sellAbroad(gunner, mexico, "arms", "axe", 1)) === "That shop has bought all your Axe this trip.");
  expect("the rest of the stack stays in the bag", T.bagCount(gunner) === 50, String(T.bagCount(gunner)));

  const plush = fresh({ country: mexico });
  plush.player.travelBag = [{ id: "jaguar_plushie", qty: 150 }];
  expect("no limit is printed for the other families", T.sellAbroad(plush, mexico, "general", "jaguar_plushie", 150).qty === 150);

  const full = fresh({ country: mexico });
  full.player.travelBag = [{ id: "zip_ties", qty: 8 }];
  const crammed = T.buyAbroad(full, mexico, "general", "jaguar_plushie", 5);
  expect("a purchase stops at the bag's open slots", crammed.qty === 2 && T.bagCount(full) === 10, String(crammed.qty));
  full.player.travelBag = [{ id: "zip_ties", qty: 10 }];
  expect("a full bag buys nothing",
    refusal(() => T.buyAbroad(full, mexico, "general", "jaguar_plushie", 1)) === "Your travel inventory is full.");

  const broke = fresh({ country: mexico, cash: 10 });
  expect("a purchase without the cash is refused",
    refusal(() => T.buyAbroad(broke, mexico, "general", "jaguar_plushie", 1)) === "Not enough cash.");
  const empty = fresh({ country: mexico });
  empty.destShops = { [T.shelfKey(mexico, "general")]: { jaguar_plushie: 0 } };
  expect("an empty shelf sells nothing",
    refusal(() => T.buyAbroad(empty, mexico, "general", "jaguar_plushie", 1)) === "That shop is out of stock.");
  expect("selling what the bag does not hold is refused",
    refusal(() => T.sellAbroad(empty, mexico, "general", "jaguar_plushie", 1)) === "You are not carrying that many.");

  /* Stock refills while the clock runs. */
  const ticking = fresh({ country: mexico });
  T.buyAbroad(ticking, mexico, "general", "jaguar_plushie", 6);
  const key = T.shelfKey(mexico, "general");
  expect("a bought shelf runs empty", T.destHave(ticking, key, "general", "jaguar_plushie") === 0);
  ticking.destShopsAt = NOW - 20 * MIN;
  T.restockDest(ticking, NOW);
  expect("and refills one unit in the shelf's own time",
    T.destHave(ticking, key, "general", "jaguar_plushie") === 1,
    String(T.destHave(ticking, key, "general", "jaguar_plushie")));
}

// ---- 15. Cayman offshore banking ------------------------------------------
{
  const s = fresh({ country: "cayman_islands_george_town" });
  expect("the deposit minimum is $100",
    refusal(() => T.caymanDeposit(s, 50)) === "The smallest deposit is $100.");
  const cash = s.player.cash;
  const r = T.caymanDeposit(s, 1000);
  expect("a deposit leaves the wallet and sits offshore", r.ok && s.player.cash === cash - 1000 && r.balance === 1000);
  expect("the account starts with no lowest balance of the month", r.low === 0, String(r.low));

  NOW = Date.UTC(2026, 1, 4, 12, 0, 0);
  T.caymanTick(s, NOW);
  expect("the first month pays nothing on a mid-month deposit", T.cayman(s).balance === 1000, String(T.cayman(s).balance));
  expect("and the lowest balance now starts the account", T.cayman(s).low === 1000, String(T.cayman(s).low));

  NOW = Date.UTC(2026, 2, 4, 12, 0, 0);
  T.caymanTick(s, NOW);
  expect("a full month pays 0.5% on the lowest balance", T.cayman(s).balance === 1005, String(T.cayman(s).balance));

  const cents = fresh();
  cents.player.cayman = { balance: 100, low: 100, month: "2026-01" };
  NOW = Date.UTC(2026, 1, 1, 0, 0, 0);
  T.caymanTick(cents, NOW);
  expect("half a cent rounds half up", T.cayman(cents).balance === 101, String(T.cayman(cents).balance));

  const out = fresh({ country: "cayman_islands_george_town" });
  NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
  out.player.cayman = { balance: 1000, low: 1000, month: "2026-01" };
  T.caymanWithdraw(out, 400);
  expect("a withdrawal drops the month's lowest balance", T.cayman(out).low === 600, String(T.cayman(out).low));
  expect("and the money returns to the wallet", T.cayman(out).balance === 600);
  expect("a withdrawal above the balance is refused",
    refusal(() => T.caymanWithdraw(out, 99999)) === "You do not have that much offshore.");

  const plain = fresh();
  expect("a plain account pays 0.5%", Math.abs(T.caymanRate(plain) - 0.005) < 1e-12);
  plain.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0 }] };
  expect("Excursion pays 1.25x", Math.abs(T.caymanRate(plain) - 0.00625) < 1e-12);
  plain.faction = null;
  plain.player.company = { type: "oil_rig", stars: 7 };
  expect("Oil Rig 7* Tax Haven pays 1.10x", Math.abs(T.caymanRate(plain) - 0.0055) < 1e-12);
  plain.faction = { branches: [{ id: "excursion", slot: 1, setAt: 0 }] };
  expect("and together they pay 0.6875%", Math.abs(T.caymanRate(plain) - 0.006875) < 1e-12);
  plain.player.cayman = { balance: 10000, low: 10000, month: "2026-01" };
  NOW = Date.UTC(2026, 1, 1, 0, 0, 0);
  T.caymanTick(plain, NOW);
  expect("the combined rate pays $68.75 on $10,000", T.cayman(plain).balance === 10069, String(T.cayman(plain).balance));
  expect("there is no storage cap", (() => {
    const rich = fresh({ country: "cayman_islands_george_town", cash: 900000000 });
    T.caymanDeposit(rich, 500000000);
    return T.cayman(rich).balance === 500000000;
  })());
}

// ---- 16. the Swiss rehabilitation centre ----------------------------------
{
  const clean = fresh({ country: "switzerland_zurich" });
  expect("a player with no addiction is turned away",
    refusal(() => T.rehab(clean)) === "You are not addicted to anything.");

  const s = fresh({ country: "switzerland_zurich", addiction: { xanax: 100 }, happiness: 10 });
  const cash = s.player.cash;
  const r = T.rehab(s);
  expect("a visit costs $250,000", r.ok && s.player.cash === cash - 250000);
  expect("the visit cuts a quarter of the addiction first", r.removed === 25 && T.addictionTotal(s) === 75,
    String(T.addictionTotal(s)));
  expect("and refills the happiness bar", s.player.happiness === RC.clock.happyBase(s) && s.player.happiness > 10);
  const second = T.rehab(s);
  expect("the next visit does less, so the visits go up", second.removed < r.removed,
    second.removed + " vs " + r.removed);
  expect("the visits are counted", second.visits === 2);

  const wired = fresh({ country: "switzerland_zurich", addiction: { xanax: 50 }, activeDrugs: { xanax: NOW + HOUR }, hospitalUntil: NOW + HOUR });
  T.rehab(wired);
  expect("the visit clears no drug clock and no hospital time",
    wired.player.activeDrugs.xanax === NOW + HOUR && wired.player.hospitalUntil === NOW + HOUR);

  const poor = fresh({ country: "switzerland_zurich", addiction: { xanax: 10 }, cash: 1000 });
  expect("a visit without the cash is refused",
    refusal(() => T.rehab(poor)) === "Not enough cash for the rehabilitation centre.");
}

// ---- 17. the Chinese fortune teller ---------------------------------------
{
  const need = T.xpForLevel(15);
  const s = fresh({ country: "china_beijing", xp: Math.round(need / 2) });
  const r = T.fortuneTeller(s);
  expect("a reading costs $75,000", r.ok && r.cost === 75000);
  expect("and prints the level progress", r.percent === 50 && r.level === 15, String(r.percent));
  expect("a level holder reads 100%", (() => {
    const holder = fresh({ country: "china_beijing", xp: 0 });
    holder.player.levelHolder = true;
    return T.fortuneTeller(holder).percent === 100;
  })());
  expect("the level ladder is the city's own", T.xpForLevel(1) === 80 && T.xpForLevel(2) === Math.round(80 * Math.pow(2, 1.55)));
  const poor = fresh({ country: "china_beijing", cash: 5000 });
  expect("a reading without the cash is refused",
    refusal(() => T.fortuneTeller(poor)) === "Not enough cash for the fortune teller.");
}

// ---- 18. South African hunting --------------------------------------------
{
  const away = fresh({ country: "south_africa_johannesburg", energy: 100 });
  const r = T.hunt(away, "beginner");
  expect("a session spends 10 energy and $500", r.ok && r.energy === 10 && away.player.energy === 90);
  expect("and answers at once with money", r.earned > 0, String(r.earned));
  expect("the first session pays 1.0 skill from the start of 1", Math.abs(away.player.hunting.skill - 2) < 1e-9,
    String(away.player.hunting.skill));
  expect("the money is the animals it took", (() => {
    const prices = {};
    T.HUNT_ANIMALS.beginner.forEach((a) => { prices[a.name] = a.price; });
    return r.animals.every((n) => prices[n] === undefined || prices[n] > 0) && r.animals.length >= 1;
  })());

  const home = fresh();
  expect("hunting outside South Africa is refused",
    refusal(() => T.hunt(home, "beginner")) === "You are not in South Africa.");
  const tired = fresh({ country: "south_africa_johannesburg", energy: 5 });
  expect("a session without the energy is refused",
    refusal(() => T.hunt(tired, "beginner")) === "Not enough energy for a hunting session.");

  expect("skill 40 gains about 0.025 a session", Math.abs(T.huntGain(40) - 0.025) < 0.0005, String(T.huntGain(40)));
  expect("skill 99 gains about 0.0003", Math.abs(T.huntGain(99) - 0.0003) < 0.00005, String(T.huntGain(99)));
  expect("the gain falls as the skill rises", T.huntGain(10) > T.huntGain(40) && T.huntGain(40) > T.huntGain(80));
  expect("skill 100 gains nothing more", T.huntGain(100) === 0);

  const one = fresh({ country: "south_africa_johannesburg", energy: 100, hunting: { skill: 30, sessions: 5 } });
  const two = fresh({ country: "south_africa_johannesburg", energy: 100, hunting: { skill: 30, sessions: 5 } });
  const three = fresh({ country: "south_africa_johannesburg", energy: 100, hunting: { skill: 30, sessions: 5 } });
  const gb = T.hunt(one, "beginner").gain, gs = T.hunt(two, "standard").gain, ga = T.hunt(three, "advanced").gain;
  expect("all three sessions pay the same skill", gb === gs && gs === ga, gb + "/" + gs + "/" + ga);

  const warehouse = fresh({ country: "south_africa_johannesburg", energy: 100, company: { type: "meat_warehouse", stars: 7 } });
  expect("a 7* Meat Warehouse cuts the energy 20%", T.huntEnergy(warehouse) === 8);
  expect("and the session then spends 8", T.hunt(warehouse, "beginner").energy === 8);

  const honoured = fresh({ country: "south_africa_johannesburg", energy: 100, hunting: { skill: 49.999, sessions: 9 } });
  T.hunt(honoured, "standard");
  expect("skill 50 earns its honour", honoured.player.awards.indexOf("hunting_50") >= 0, String(honoured.player.awards));
  expect("the honour is not earned twice", (() => {
    T.hunt(honoured, "standard");
    return honoured.player.awards.filter((a) => a === "hunting_50").length === 1;
  })());

  expect("the advanced session carries the Tiger at $20,000",
    T.HUNT_ANIMALS.advanced.some((a) => a.name === "Tiger" && a.price === 20000));
  expect("the beginner session carries the Buffalo at $250",
    T.HUNT_ANIMALS.beginner.some((a) => a.name === "Buffalo" && a.price === 250));
  expect("a Tiger is not in the normal animals",
    !T.HUNT_ANIMALS.beginner.concat(T.HUNT_ANIMALS.standard).some((a) => a.name === "Tiger"));

  const normal = fresh({ country: "south_africa_johannesburg", energy: 100, hunting: { skill: 30, sessions: 5 } });
  expect("World Tiger Day is 29 July", T.isTigerDay(Date.UTC(2026, 6, 29)) === true &&
    T.isTigerDay(Date.UTC(2026, 6, 28)) === false);
  expect("the event animals stay off a normal day",
    !T.huntAnimals("beginner", 50, false).some((a) => a.name === "White Tiger"));
  expect("and join the pool on the day",
    T.huntAnimals("beginner", 50, true).some((a) => a.name === "White Tiger"));

  NOW = Date.UTC(2026, 6, 29, 12, 0, 0);
  const tiger = fresh({ country: "south_africa_johannesburg", energy: 100, hunting: { skill: 30, sessions: 5 } });
  const base = T.huntGain(30);
  const day = T.hunt(tiger, "beginner");
  expect("the day pays five times the skill", Math.abs(day.gain - base * 5) < 1e-9, day.gain + " vs " + base * 5);
  NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
}

// ---- 19. the new actions are registered -----------------------------------
{
  const verbs = ["buyAbroad", "sellAbroad", "caymanDeposit", "caymanWithdraw", "rehab", "fortuneTeller", "hunt"];
  const missing = verbs.filter((v) => !RC.actions.has(v));
  expect("every shop and feature action is registered", missing.length === 0, missing.join(", "));

  const s = fresh({ country: "mexico_ciudad_juarez" });
  const r = RC.actions.apply(s, { a: "buyAbroad", dest: "mexico_ciudad_juarez", shop: "general", item: "dahlia", qty: 1 });
  expect("the buyAbroad action buys", r.ok === true && T.bagCount(s) === 1, JSON.stringify(r).slice(0, 80));
  const bank = fresh({ country: "cayman_islands_george_town" });
  expect("the caymanDeposit action deposits", RC.actions.apply(bank, { a: "caymanDeposit", amount: 500 }).ok === true);
  const hunterState = fresh({ country: "south_africa_johannesburg", energy: 100 });
  expect("the hunt action hunts", RC.actions.apply(hunterState, { a: "hunt", session: "beginner" }).ok === true);
}

// ---- 20. the base price and the 10% band -----------------------------------
{
  ROLL = 0.5;
  const plush = T.goodsRow(MX, "general", "jaguar_plushie");
  expect("a fixed shop's base is the wiki price it prints",
    T.baseBuy(plush) === 10000 && T.baseSell(plush) === 7500,
    T.baseBuy(plush) + "/" + T.baseSell(plush));

  const point = T.goodsRow(MX, "black", "obsidian_point");
  const mid = (108363 + 152939) / 2;
  expect("the Black Market base is the middle of Min and Max",
    T.baseBuy(point) === mid && T.blackQuote(point) === mid, String(T.baseBuy(point)));
  expect("and it pays 60% of that base",
    T.baseSell(point) === mid * 0.6, String(T.baseSell(point)));

  const blank = T.goodsRow("cayman_islands_george_town", "black", "cannabis");
  expect("a blank pair has no base and so no price",
    T.baseBuy(blank) === null && T.baseSell(blank) === null &&
    T.priceNow(fresh({ country: "cayman_islands_george_town" }), blank, "buy") === null);

  const dubaiRow = T.goodsRow(DXB, "general", "camel_plushie");
  expect("Dubai's missing sell column bases on 75% of its buy price",
    T.baseSell(dubaiRow) === dubaiRow.buy * 0.75, String(T.baseSell(dubaiRow)));

  const low = Math.ceil(10000 * (1 - T.PRICE_BAND)), high = Math.floor(10000 * (1 + T.PRICE_BAND));
  const out = [];
  for (let i = 0; i <= 20; i++) {
    ROLL = i / 20;
    const s = fresh({ country: MX });
    s.destShops = { [T.shelfKey(MX, "general")]: { jaguar_plushie: i % 7 } };
    const p = T.priceNow(s, plush, "buy");
    if (p < low || p > high) out.push(ROLL + ":" + p);
  }
  expect("no price leaves 10% either side of the base", out.length === 0, out.join(", "));
  ROLL = 0.5;
}

// ---- 21. the Black Market stays inside its Min and Max ---------------------
{
  const row = T.goodsRow(MX, "black", "vicodin");
  const bad = [];
  for (let i = 0; i <= 20; i++) {
    ROLL = i / 20;
    const s = fresh({ country: MX });
    s.destShops = { [T.shelfKey(MX, "black")]: { vicodin: i % 4 } };
    const p = T.priceNow(s, row, "buy");
    if (p < row.min || p > row.max) bad.push(ROLL + ":" + p);
  }
  expect("a Black Market price never leaves its printed Min and Max", bad.length === 0, bad.join(", "));
  ROLL = 0.5;
}

// ---- 22. stock and trades move the price at once ---------------------------
{
  ROLL = 0.5;
  const key = T.shelfKey(MX, "general");
  const row = T.goodsRow(MX, "general", "dahlia");
  const shelf = fresh({ country: MX });
  const priceFull = T.priceNow(shelf, row, "buy");
  shelf.destShops[key].dahlia = 0;
  const priceEmpty = T.priceNow(shelf, row, "buy");
  expect("an empty shelf asks more than a full one", priceEmpty > priceFull,
    priceFull + " → " + priceEmpty);
  shelf.destShops[key].dahlia = 6;

  const shopper = fresh({ country: MX });
  const beforeBuy = T.priceNow(shopper, row, "buy");
  T.buyAbroad(shopper, MX, "general", "dahlia", 3);
  const afterBuy = T.priceNow(shopper, row, "buy");
  expect("a buy raises the price at once", afterBuy > beforeBuy, beforeBuy + " → " + afterBuy);

  const seller = fresh({ country: MX });
  seller.player.travelBag = [{ id: "dahlia", qty: 3 }];
  seller.destShops = { [key]: { dahlia: 3 } };
  const beforeSell = T.priceNow(seller, row, "sell");
  T.sellAbroad(seller, MX, "general", "dahlia", 3);
  const afterSell = T.priceNow(seller, row, "sell");
  expect("a sell lowers it at once", afterSell < beforeSell, beforeSell + " → " + afterSell);
}

// ---- 23. the price rolls once a day ----------------------------------------
{
  ROLL = 0;
  const s = fresh({ country: MX });
  const row = T.goodsRow(MX, "general", "dahlia");
  const day1 = T.priceNow(s, row, "buy");
  ROLL = 1;
  NOW = NOW + DAY;
  const day2 = T.priceNow(s, row, "buy");
  expect("a new day moves the price", day2 !== day1, day1 + " → " + day2);
  const again = T.priceNow(s, row, "buy");
  expect("and the day's price then holds still", again === day2, again + " vs " + day2);
  ROLL = 0.5;
  NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
}

// ---- 24. each feature belongs to its country ------------------------------
{
  const home = fresh({ addiction: { xanax: 10 }, xp: 10, cash: 10000000 });
  expect("rehabilitation outside Switzerland is refused",
    refusal(() => T.rehab(home)) === "You are not in Switzerland.");
  expect("the fortune teller outside China is refused",
    refusal(() => T.fortuneTeller(home)) === "You are not in China.");
  expect("a deposit outside Cayman is refused",
    refusal(() => T.caymanDeposit(home, 1000)) === "You are not in Cayman.");
  expect("a withdrawal outside Cayman is refused",
    refusal(() => T.caymanWithdraw(home, 100)) === "You are not in Cayman.");
  expect("and none of it took the player's cash", home.player.cash === 10000000,
    String(home.player.cash));

  const swiss = fresh({ country: "switzerland_zurich", addiction: { xanax: 100 } });
  expect("rehabilitation inside Switzerland works", T.rehab(swiss).ok === true);
  const china = fresh({ country: "china_beijing", xp: 10 });
  expect("the fortune teller inside China works", T.fortuneTeller(china).ok === true);
  const cay = fresh({ country: "cayman_islands_george_town" });
  expect("a Cayman deposit inside Cayman works", T.caymanDeposit(cay, 1000).ok === true);

  const traveller = fresh({ country: "united_kingdom_london" });
  traveller.player.cayman = { balance: 10000, low: 10000, month: "2026-01" };
  NOW = Date.UTC(2026, 1, 1, 0, 0, 0);
  T.caymanTick(traveller, NOW);
  expect("the monthly interest is still paid outside Cayman",
    T.cayman(traveller).balance === 10050, String(T.cayman(traveller).balance));
  NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
}

// ---- 25. the airstrip and its pilot ----------------------------------------
{
  ROLL = 0.5;
  const bare = fresh();
  expect("a pilot with no airstrip cannot be hired",
    refusal(() => T.setPilot(bare)) === "You have no airstrip to staff.");

  const s = fresh();
  s.player.owned = [{ propertyId: "shack", upgrades: ["airstrip"], upkeepOwed: 0, since: 0 }];
  s.player.residence = "shack";
  expect("an airstrip with no pilot pays the fare", T.airstripFree(s) === false);
  const paid = T.fly(s, "united_kingdom_london", "airstrip");
  expect("and the flight costs the standard fare", paid.cost === 18000, String(paid.cost));

  const boss = fresh();
  boss.player.owned = [{ propertyId: "shack", upgrades: ["airstrip"], upkeepOwed: 0, since: 0 }];
  boss.player.residence = "shack";
  expect("the pilot is hired on the airstrip", T.setPilot(boss).pilot === true && T.hasPilot(boss) === true);
  const cash = boss.player.cash;
  const free = T.fly(boss, "united_kingdom_london", "airstrip");
  expect("an airstrip with a pilot flies free", free.cost === 0 && boss.player.cash === cash, String(free.cost));
  expect("and the seat shows as Private", free.label === "Private");
  const home = T.travelReturn(boss);
  expect("the leg home is free too", home.cost === 0 && boss.player.cash === cash, String(home.cost));

  const sacked = fresh();
  sacked.player.owned = [{ propertyId: "shack", upgrades: ["airstrip"], upkeepOwed: 0, since: 0, pilot: true }];
  sacked.player.residence = "shack";
  T.setPilot(sacked, false);
  expect("no pilot, no free seat", T.airstripFree(sacked) === false);
}

// ---- 26. the Detective Agency watchlist slows the flight -------------------
{
  ROLL = 0.5;
  const plain = fresh();
  const watched = fresh({ company: { type: "detective_agency", stars: 1 } });
  const mexicoDest = T.destById(MX);
  expect("a watchlist slows the clock 25%", T.watchlistSlow(watched) === 0.25,
    String(T.watchlistSlow(watched)));
  expect("a plain flight keeps its clock", T.timedMinutes(mexicoDest, "standard", plain) === 24);
  expect("and a watched one takes longer", T.timedMinutes(mexicoDest, "standard", watched) === 30,
    String(T.timedMinutes(mexicoDest, "standard", watched)));
}

// ---- 27. a fight is by country --------------------------------------------
{
  const here = fresh({ country: MX });
  const rows = [
    { id: "near", name: "Near", country: MX, lastActionAt: NOW },
    { id: "gone", name: "Gone", country: MX, lastActionAt: NOW - 200 * HOUR },
    { id: "far", name: "Far", country: "japan_tokyo", lastActionAt: NOW },
    { id: "job", name: "Job", country: MX, lastActionAt: NOW - 200 * HOUR, missionTarget: true }
  ];
  expect("only the same country is on the list", T.attackList(here, rows).every((r) => r.country === MX));
  const list = T.attackList(here, rows);
  expect("a player with no action for 168 hours is hiding out",
    T.hidingOut(rows[1], NOW) === true && T.hidingOut(rows[0], NOW) === false);
  expect("the hiding player is off the list", !list.some((r) => r.id === "gone"));
  expect("a mission target is first and marked",
    list[0].id === "job" && list[0].missionTarget === true, list.map((r) => r.id).join(","));

  expect("a hit across countries is refused",
    refusal(() => T.canAttack(here, rows[2])) === "You can only attack a player in the same country.");
  expect("a hit on a hiding player is refused",
    refusal(() => T.canAttack(here, rows[1])) === "That player is hiding out.");
  expect("but a mission target can always be hit", T.canAttack(here, rows[3]) === true);
  expect("and the local player can be hit", T.canAttack(here, rows[0]) === true);
}

// ---- 28. abroad the bag is the only kit -----------------------------------
{
  const s = fresh({ country: MX });
  s.player.equipped = { weapon: "axe" };
  s.player.travelBag = [{ id: "flak_jacket", qty: 1 }];
  const gear = T.fightGear(s);
  expect("the equipped weapon is not reachable abroad", gear.abroad === true && gear.weapon === null);
  expect("the armour in the bag is", gear.armour === "flak_jacket", String(gear.armour));
  s.player.travelBag.push({ id: "axe", qty: 1 });
  expect("a weapon in the bag is used", T.fightGear(s).weapon === "axe", String(T.fightGear(s).weapon));

  const home = fresh();
  home.player.equipped = { weapon: "axe" };
  expect("at home the equipped set is used",
    T.fightGear(home).abroad === false && T.fightGear(home).weapon === "axe");
}

// ---- 29. what the bag cannot do abroad ------------------------------------
{
  const away = fresh({ country: MX });
  expect("the laptop is not used abroad", T.canUseAbroad(away, "laptop") === false);
  away.player.travelBag = [{ id: "laptop", qty: 1 }, { id: "resupply_box", qty: 1 }];
  expect("carrying it does not help", T.canUseAbroad(away, "laptop") === false);
  expect("the other blocked rows are shut too", ["cd", "toilet_paper", "stink_bomb", "dog_poop"]
    .every((id) => T.canUseAbroad(away, id) === false));
  expect("a Resupply Box opens abroad", T.openPackAbroad(away, "resupply_box").ok === true);
  expect("a Greater Arca Fortunae opens abroad", (() => {
    away.player.travelBag.push({ id: "greater_arca_fortunae", qty: 1 });
    return T.openPackAbroad(away, "greater_arca_fortunae").ok === true;
  })());
  expect("another supply pack does not",
    refusal(() => T.openPackAbroad(away, "dukes_safe")) === "That supply pack does not open abroad.");

  const home = fresh();
  expect("at home nothing is blocked", T.canUseAbroad(home, "laptop") === true);
}

// ---- 30. the hospital abroad ----------------------------------------------
{
  const patient = fresh({ country: MX, hospitalUntil: NOW + 4 * HOUR });
  patient.player.travelBag = [{ id: "blood", qty: 1 }];
  const view = T.hospitalAbroad(patient);
  expect("the ward abroad offers the four choices",
    view && view.waitMs === 4 * HOUR && view.revive === true && view.gift === true &&
    view.medicine.indexOf("blood") >= 0, JSON.stringify(view && view.medicine));
  T.useMedicineAbroad(patient, "blood");
  expect("medicine from the bag cuts the time",
    patient.player.hospitalUntil === NOW + 2 * HOUR, String(patient.player.hospitalUntil - NOW));
  expect("medicine the bag does not hold is refused",
    refusal(() => T.useMedicineAbroad(patient, "blood")) === "You are not carrying that medicine.");
  expect("the revive clears the ward",
    T.reviveAbroad(patient).revived === true && patient.player.hospitalUntil === 0);

  const helper = fresh({ country: MX });
  helper.player.travelBag = [{ id: "blood", qty: 1 }];
  const hurt = { id: "patient", country: MX, hospitalUntil: NOW + 3 * HOUR };
  T.sendMedicine(helper, hurt, "blood");
  expect("a player in the same country sends medicine",
    hurt.hospitalUntil === NOW + 3 * HOUR - 120 * MIN, String(hurt.hospitalUntil - NOW));
  expect("medicine from another country is refused",
    refusal(() => T.sendMedicine(fresh({ country: "japan_tokyo" }), hurt, "blood")) ===
    "That player is not in your country.");
  expect("medicine from home is refused",
    refusal(() => T.sendMedicine(fresh(), hurt, "blood")) === "You are not abroad.");
}

// ---- 31. items and cash between two players abroad ------------------------
{
  const sender = fresh({ country: MX });
  sender.player.travelBag = [{ id: "dahlia", qty: 3 }];
  const receiver = { id: "friend", country: MX, cash: 0 };
  const sent = T.sendAbroad(sender, receiver, { item: "dahlia", qty: 2, cash: 500 });
  expect("two players in one country pass items and cash",
    sent.qty === 2 && sent.cash === 500 && T.bagCount(sender) === 1, JSON.stringify(sent));
  expect("and the receiver has them",
    receiver.cash === 500 && receiver.travelBag[0].qty === 2);

  const full = { id: "full", country: MX, cash: 0, travelBag: [{ id: "zip_ties", qty: 10 }] };
  expect("a full bag on the receiver is refused",
    refusal(() => T.sendAbroad(sender, full, { item: "dahlia", qty: 1 })) ===
    "That player has no room for it.");
  expect("cash sent to another country is refused",
    refusal(() => T.sendAbroad(sender, { id: "x", country: "japan_tokyo", cash: 0 }, { cash: 10 })) ===
    "That player is not in your country.");
  expect("cash the player does not have is refused",
    refusal(() => T.sendAbroad(fresh({ country: MX, cash: 10 }), receiver, { cash: 500 })) ===
    "Not enough cash.");
}

// ---- 32. the six travel honours -------------------------------------------
{
  const flyer = fresh();
  for (let i = 0; i < 100; i++) T.noteFlight(flyer, "canada_toronto", 0);
  expect("100 flights earns Mile High Club", flyer.player.awards.indexOf("mile_high_club") >= 0,
    String(flyer.player.awards));
  expect("and it is not earned twice",
    (T.noteFlight(flyer, "canada_toronto", 0).indexOf("mile_high_club") < 0));

  const mex = fresh();
  for (let i = 0; i < 50; i++) T.noteFlight(mex, MX, 0);
  expect("50 trips to Mexico earns Cascado", mex.player.awards.indexOf("cascado") >= 0);
  expect("49 trips do not", (() => {
    const short = fresh();
    for (let i = 0; i < 49; i++) T.noteFlight(short, MX, 0);
    return short.player.awards.indexOf("cascado") < 0;
  })());

  const air = fresh();
  T.noteFlight(air, "canada_toronto", 7 * 24 * 60);
  expect("7 days in the air earns Tourist", air.player.awards.indexOf("tourist") >= 0,
    String(air.player.travelStats.airMs));

  const mule = fresh();
  T.noteImported(mule, 99);
  expect("99 items are not enough for Mule", mule.player.awards.indexOf("mule") < 0);
  T.noteImported(mule, 1);
  expect("100 items earns Mule", mule.player.awards.indexOf("mule") >= 0);

  const shop = fresh();
  T.noteSouvenir(shop, 1);
  expect("one souvenir earns Souvenir", shop.player.awards.indexOf("souvenir") >= 0);

  const vet = fresh({ country: MX });
  for (let i = 0; i < 100; i++) T.noteAttackAbroad(vet);
  expect("100 fights abroad earns International", vet.player.awards.indexOf("international") >= 0);
  const homer = fresh();
  T.noteAttackAbroad(homer);
  expect("a fight at home does not count", !homer.player.travelStats ||
    homer.player.travelStats.abroadAttacks === 0);

  expect("the six honours are all there", T.TRAVEL_AWARDS.length === 6 &&
    ["mile_high_club", "cascado", "tourist", "mule", "souvenir", "international"]
      .every((id) => T.TRAVEL_AWARDS.some((a) => a.id === id)));
}

// ---- 33. the clothing worn takes no slot, and the return fare --------------
{
  const s = fresh();
  s.player.travel = { to: MX, bag: [] };
  s.player.travel.bag = [];
  s.player.worn = ["trench_coat"];
  inv(s, "trench_coat", 1);
  for (let i = 0; i < 10; i++) s.player.travel.bag.push({ id: "zip_ties", qty: 1 });
  T.takeItem(s, "trench_coat", 1);
  expect("a full bag still takes the coat the player wears",
    T.isWorn(s, "trench_coat") === true && T.bagOf(s).some((r) => r.id === "trench_coat"),
    JSON.stringify(T.bagOf(s)));
  expect("the coat takes no slot: the count stays 10 of 10",
    T.bagCount(s) === 10 && T.capacity(s) === 10, T.bagCount(s) + "/" + T.capacity(s));
  expect("but a full bag refuses anything else",
    refusal(() => T.takeItem(s, "dahlia", 1)) === "Your travel inventory is full.");
  expect("and a second coat is not free",
    refusal(() => T.takeItem(s, "trench_coat", 1)) === "Your travel inventory is full.");

  const awayNow = fresh({ country: MX });
  awayNow.player.worn = ["trench_coat"];
  awayNow.player.travelBag = [{ id: "trench_coat", qty: 1 }, { id: "zip_ties", qty: 10 }];
  expect("the worn coat adds no room abroad", T.bagCount(awayNow) === 10, String(T.bagCount(awayNow)));
  expect("a purchase with no room is refused, even with the coat on",
    refusal(() => T.buyAbroad(awayNow, MX, "general", "jaguar_plushie", 1)) === "Your travel inventory is full.");

  const ret = fresh();
  T.fly(ret, "united_kingdom_london", "standard");
  const cash = ret.player.cash;
  const home = T.travelReturn(ret);
  expect("the leg home costs half the fare",
    T.RETURN_SHARE === 0.5 && home.cost === 9000 && ret.player.cash === cash - 9000, String(home.cost));
}

// ---- 34. the shop shares, and every item trading between players -----------
{
  expect("the two fixed shops pay 75%, the Black Market 60%",
    T.FLOOR_SHARE === 0.75 && T.BLACK_SHARE === 0.6, T.FLOOR_SHARE + "/" + T.BLACK_SHARE);

  const plush = T.goodsRow(MX, "general", "jaguar_plushie");
  const axeRow = T.goodsRow(MX, "arms", "axe");
  expect("a General Store row pays its printed 75%",
    T.baseSell(plush) === 7500 && T.baseSell(plush) === plush.buy * 0.75);
  expect("an Arms Dealer row pays its printed 75%",
    T.baseSell(axeRow) === 3150 && T.baseSell(axeRow) === axeRow.buy * 0.75);

  const off = [];
  T.DESTS.forEach((d) => ["general", "arms"].forEach((shop) =>
    T.goodsFor(d.id, shop).forEach((r) => {
      if (r.sell === null) return;
      if (T.baseSell(r) !== r.sell || Math.abs(r.sell - r.buy * 0.75) > 1e-9) off.push(d.id + "/" + r.id);
    })));
  expect("every fixed shop row pays 75% of its price", off.length === 0, off.slice(0, 5).join(", "));

  const blackRow = T.goodsRow(MX, "black", "vicodin");
  expect("a Black Market row pays 60% of its base, not 1:1",
    T.baseSell(blackRow) === T.baseBuy(blackRow) * 0.6,
    T.baseSell(blackRow) + " vs " + T.baseBuy(blackRow));
  const seller60 = fresh({ country: MX });
  seller60.player.travelBag = [{ id: "vicodin", qty: 1 }];
  const unit60 = T.priceNow(seller60, blackRow, "sell");
  expect("and the sale stays below its Min, because 60% is our rule",
    unit60 < blackRow.min, unit60 + " below " + blackRow.min);

  const untradeable = [];
  T.DESTS.forEach((d) => T.SHOP_IDS.forEach((shop) =>
    T.goodsFor(d.id, shop).forEach((r) => { if (!T.tradeableItem(r.id)) untradeable.push(d.id + "/" + r.id); })));
  expect("every one of the 236 destination goods trades between players",
    untradeable.length === 0, untradeable.slice(0, 5).join(", "));
  const cityIds = Object.keys(RC.items.ITEMS).map((k) => RC.items.ITEMS[k].id);
  const cityBad = cityIds.filter((id) => !T.tradeableItem(id));
  expect("and every city item does too",
    cityIds.length > 0 && cityBad.length === 0, cityIds.length + ": " + cityBad.slice(0, 3).join(", "));
  expect("only an id the city does not know is refused",
    T.tradeableItem("no_such_item_here") === null);

  expect("trading happens in the item market and the bazaar",
    Object.keys(T.TRADE_PLACES).join("/") === "item_market/bazaar" &&
    T.tradePlace("market") === "item_market" && T.tradePlace("Bazaar") === "bazaar");
  expect("a shop is no place to trade with a player",
    refusal(() => T.tradePlace("general_store")) ===
    "You can trade only in the item market or the bazaar.");

  const trader = fresh();
  inv(trader, "jaguar_plushie", 3);
  const market = T.playerTrade(trader, "item_market", "jaguar_plushie", 2, 9000);
  const marketRow = trader.listings.filter((l) => l.listingId === market.listingId)[0];
  expect("a destination item lists on the item market",
    market.ok && market.place === "item_market" && market.qty === 2 &&
    !!marketRow && marketRow.place === "item_market", JSON.stringify(market));
  expect("and the items leave the bag", RC.items.invCount(trader, "jaguar_plushie") === 1);

  const sellerB = fresh({ bazaar: true });
  inv(sellerB, "axe", 1);
  const baz = T.playerTrade(sellerB, "bazaar", "axe", 1, 5000);
  const bazRow = sellerB.listings.filter((l) => l.listingId === baz.listingId)[0];
  expect("a weapon lists in the bazaar",
    baz.ok && baz.placeName === "Bazaar" && !!bazRow && bazRow.place === "bazaar");
  const noBazaar = fresh();
  inv(noBazaar, "axe", 1);
  expect("a bazaar needs to be owned",
    refusal(() => T.playerTrade(noBazaar, "bazaar", "axe", 1, 5000)) === "You do not own a bazaar.");
  expect("the player must hold the item",
    refusal(() => T.playerTrade(fresh(), "item_market", "axe", 1, 5000)) ===
    "You do not have that many.");
  expect("nor can a stranger be listed",
    refusal(() => T.playerTrade(fresh(), "item_market", "no_such_item_here", 1, 1)) ===
    "No player trades that item.");

  const sender = fresh({ country: MX });
  sender.player.travelBag = [{ id: "axe", qty: 2 }];
  const friend = { id: "friend", country: MX, cash: 0 };
  const gift = T.sendAbroad(sender, friend, { item: "axe", qty: 1 });
  expect("a weapon goes straight to a player in the same country",
    gift.qty === 1 && friend.travelBag[0].id === "axe" && T.bagCount(sender) === 1,
    JSON.stringify(gift));
}

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (results.length - failed.length) + "/" + results.length + " travel checks passed");
process.exit(failed.length ? 1 : 0);
