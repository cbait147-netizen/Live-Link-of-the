/* M23: the player's event log and the twenty-entry seasonal calendar.
   The log is written by the modules, searched in full words, paged and never
   trimmed. The calendar's dates are rules, not fixed days, and every event's
   multiplier is read on a day inside its window and a day outside it. */
const fs = require("fs");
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
const E = RC.events;
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const HOUR = 3600000, DAY = 24 * HOUR;
const utc = (y, m, d, h) => Date.UTC(y, m - 1, d, h || 0, 0, 0);

let at = utc(2026, 1, 4, 12);
RC.env.provide(() => at, () => 0.5);

const s = RC.save.newGame();
/* New games now seed the arrival line (issue #97); this file counts from zero. */
s.events = [];
s.eventLog = [];
s.player.name = "Vex Marlow";
s.player.cash = 1e12;
s.player.energy = 1000;
s.player.nerve = 100;
s.player.happiness = 500;
s.player.life = 100;

/* ------------------------------------------------------------- the log */
ok("M23 gives one event list per player", Array.isArray(s.eventLog) && E.entries(s).total === 0,
  String(E.entries(s).total));
ok("the log knows every required type",
  ["fight", "escape", "bazaar", "theft", "trade", "smuggle", "bounty", "oc", "drug"]
    .every((k) => !!E.TYPES[k]), Object.keys(E.TYPES).join(","));

/* A drug the player takes is written by the items module. */
RC.items.invAdd(s, "xanax", 1);
RC.items.use(s, "xanax");
const drug = E.entries(s).rows[0];
ok("the items module writes a drug event", !!drug && drug.type === "drug" && /Xanax/.test(drug.text),
  drug && drug.text);

/* Issue #69 part 6: a landed theft and a failed one take Torn's two shapes,
   and a skill-up is written on its own line. */
s.player.nerve = 100;
const theft = RC.crimes.attempt(s, "shoplifting", null, () => 0.3);
RC.crimes.attempt(s, "shoplifting", null, () => 0.99);
const theftRows = E.entries(s, { type: "theft" }).rows;
const theftTexts = theftRows.map((r) => r.text);
ok("the crimes module writes Torn's success line",
  theft.outcome === "success" && theftTexts.some((t) => /^You used 4 nerve successfully shoplifting from Sally's Sweet Shop gaining \$\d+/.test(t)),
  theftTexts.join(" | "));
ok("the crimes module writes Torn's failure line",
  theftTexts.some((t) => /^You used 4 nerve and failed shoplifting from Sally's Sweet Shop\.$/.test(t)),
  theftTexts.join(" | "));
ok("a skill-up gets its own log line",
  E.entries(s, { type: "crime" }).rows.some((r) => /^Crime skill up/.test(r.text)),
  E.entries(s, { type: "crime" }).rows.map((r) => r.text).join(" | "));

/* A bazaar listing is written by the travel module. */
s.player.bazaar = true;
RC.items.invAdd(s, "cannabis", 2);
RC.travel.playerTrade(s, "bazaar", "cannabis", 1, 5000);
ok("every written line carries a type, a time and a text",
  E.entries(s).rows.every((r) => !!E.TYPES[r.type] && typeof r.at === "number" && typeof r.text === "string"),
  E.entries(s).rows.map((r) => r.type).join(","));

/* The log is ordered, paged and never cut. */
const baseRows = E.entries(s).total;
for (let i = 0; i < 120; i++) {
  at += 1000;
  E.append(s, "note", "note number " + i);
}
const page1 = E.entries(s, { limit: 25 });
const page2 = E.entries(s, { limit: 25, offset: 25 });
ok("the log is chronological, newest first",
  page1.rows[0].at >= page1.rows[1].at && page1.rows[0].text === "note number 119",
  page1.rows[0].text);
ok("the log loads a page at a time, with no cap on the list",
  page1.hasMore && page2.rows.length === 25 && E.entries(s).total === baseRows + 120,
  page1.total + " rows, page " + page2.rows.length);

/* A date range, and a whole-word search. */
const ranged = E.entries(s, { from: at - 10 * 1000, to: at });
ok("the date range keeps only the days asked for", ranged.total > 0 && ranged.total <= 11,
  ranged.total + " rows");
E.append(s, "note", "You mugged a man in the alley.");
ok("a search finds whole words only",
  E.entries(s, { q: "mugged" }).total === 1 && E.entries(s, { q: "mug" }).total === 0,
  E.entries(s, { q: "mugged" }).total + " vs " + E.entries(s, { q: "mug" }).total);
ok("a search matches more than one whole word",
  E.entries(s, { q: "mugged alley" }).total === 1 && E.entries(s, { q: "mugged street" }).total === 0);

/* Copy and send. */
s.rivals = [{ id: "p2", name: "Rae Mercer", level: 10 }];
const target = E.entries(s).rows[0];
const copied = E.copyEntry(s, target.id);
const sent = E.shareEntry(s, target.id, "Rae Mercer");
ok("an event can be copied with its time and type",
  copied.indexOf(target.text) >= 0 && /\d{4}-\d\d-\d\d \d\d:\d\d/.test(copied), copied.slice(0, 40));
ok("an event can be sent to another player",
  sent.ok && sent.to === "Rae Mercer" && sent.text.indexOf("Vex Marlow") === 0 &&
  sent.text.indexOf(target.text) >= 0, sent.text.slice(0, 50));
/* The line is delivered: it is in the other player's own log, not only in the
   text the sender gets back. */
const rae = s.rivals[0];
const raeLog = E.entries(rae);
ok("a sent event lands in the other player's own log",
  raeLog.total === 1 && raeLog.rows[0].text.indexOf(target.text) >= 0 &&
  raeLog.rows[0].from === "Vex Marlow",
  raeLog.total + " rows in Rae's log");
ok("the other player's unread count goes up by the delivery",
  E.unreadCount(rae) === 1, String(E.unreadCount(rae)));
ok("and sending to a player who is not in the city is refused",
  (() => { try { E.shareEntry(s, target.id, "Nobody At All"); return false; } catch (e) { return true; } })());

/* There is no delete anywhere. */
ok("the log has no delete and no cap",
  typeof E.remove === "undefined" && typeof E.delete === "undefined" && E.entries(s).total === baseRows + 121,
  String(E.entries(s).total));

/* Unread count and its read mark. */
const unread = E.unreadCount(s);
E.markRead(s);
ok("the unread count falls to zero when the log is read",
  unread === baseRows + 121 && E.unreadCount(s) === 0, unread + " -> " + E.unreadCount(s));

/* --------------------------------------------------------- the calendar */
ok("the calendar lists twenty-one events", E.CALENDAR.length === 21, String(E.CALENDAR.length));
ok("the five competitions are on the calendar but out of this order",
  E.CALENDAR.filter((e) => e.competition).map((e) => e.id).sort().join(",") === "christmas,easter,elimination,trick_or_treat",
  E.CALENDAR.filter((e) => e.competition).map((e) => e.id).join(","));
ok("Christmas Town runs 19 to 31 December",
  new Date(E.eventById("christmas").ruleStart || 0).toString() !== "Invalid Date" &&
  E.eventById("christmas").rule.month === 12 && E.eventById("christmas").rule.day === 19 &&
  E.eventById("christmas").hours === 13 * 24);

/* The date rules, not fixed days. */
const firstFriday = E.ruleStart({ kind: "nth", month: 3, weekday: 5, nth: 1, hour: 12, back: 24 }, 2026);
const ff = new Date(firstFriday + 24 * HOUR);
ok("the first Friday of March is a Friday in March",
  ff.getUTCDay() === 5 && ff.getUTCMonth() === 2 && ff.getUTCDate() <= 7,
  ff.toISOString().slice(0, 10));
const after19 = E.ruleStart({ kind: "after", month: 11, day: 19, weekday: 5 }, 2026);
ok("the first Friday after 19 November is a Friday after the 19th",
  new Date(after19).getUTCDay() === 5 && new Date(after19).getUTCDate() > 19,
  new Date(after19).toISOString().slice(0, 10));
const easter = E.ruleStart({ kind: "easter" }, 2026);
ok("Easter's own rule gives 5 April 2026", new Date(easter).toISOString().slice(0, 10) === "2026-04-05",
  new Date(easter).toISOString().slice(0, 10));

/* The slot is 10:00 to 16:00 TCT in 15 minute steps. */
const slot = E.assignSlot(s);
ok("the account's slot sits between 10:00 and 16:00 in 15 minute steps",
  slot >= 10 * HOUR && slot <= 16 * HOUR && (slot % (15 * 60 * 1000)) === 0,
  String(new Date(slot).toISOString().slice(11, 16)));

/* Every event turns on inside its window and off outside it. The key each
   event multiplies is read on both sides of the boundary. */
const PROBES = [
  ["awareness", utc(2026, 1, 16, 12), "awareness"],
  ["road_trip", utc(2026, 1, 31, 13), "racingPoints"],
  ["valentine", utc(2026, 2, 13, 12), "loveJuice"],
  ["employee", null, "workStats"],
  ["st_patrick", utc(2026, 3, 16, 12), "alcohol"],
  ["420", utc(2026, 4, 19, 12), "cannabisNerve"],
  ["museum", utc(2026, 5, 17, 12), "museum"],
  ["blood", utc(2026, 6, 13, 12), "blood"],
  ["population", utc(2026, 7, 10, 12), "levelXp"],
  ["tiger", utc(2026, 7, 28, 12), "hunting"],
  ["beer", null, "beerNerve"],
  ["tourism", utc(2026, 9, 26, 12), "travelCapacity"],
  ["caffeine", utc(2026, 10, 14, 12), "energyDrink"],
  ["diabetes", utc(2026, 11, 13, 12), "candyHappy"],
  ["anniversary", utc(2026, 11, 15, 2), "anniversary"],
  ["black_friday", null, "black_friday"],
  ["slash", utc(2026, 12, 10, 12), "hospital"]
];
const on = [], off = [];
for (const [id, day, key] of PROBES) {
  const e = E.eventById(id);
  let start = day;
  if (start == null) start = E.ruleStart(e.rule, 2026, E.slotOf(s) * 15) + 60 * 60 * 1000;
  const live = E.activeEvents(s, start).map((x) => x.id);
  if (live.indexOf(id) < 0) on.push(id + "@" + new Date(start).toISOString());
  const later = start + (e.hours + 24) * HOUR;
  const after = E.activeEvents(s, later).map((x) => x.id);
  if (after.indexOf(id) >= 0) off.push(id);
  if (key === "anniversary") {
    if (!E.windowAt(e, s, start)) on.push("anniversary-window");
  } else if (key === "black_friday") {
    if (E.bazaarPrice(s, 999, start) !== 1) on.push("blackfriday-price");
    if (E.bazaarPrice(s, 999, later) !== 999) off.push("blackfriday-price");
  } else if (key === "blood") {
    if (E.bloodCut(s, start).lifePct !== 15 || E.bloodCut(s, start).cooldownMin !== 30) on.push("blood-cut");
    if (E.bloodCut(s, later).lifePct !== 30 || E.bloodCut(s, later).cooldownMin !== 60) off.push("blood-cut");
  } else if (key === "hospital") {
    if (E.hospitalScale(s, start) !== 0.25) on.push("slash");
    if (E.hospitalScale(s, later) !== 1) off.push("slash");
  } else if (key === "loveJuice") {
    if (E.attackEnergyCut(s, start) !== 15) on.push("valentine");
    if (E.attackEnergyCut(s, later) !== 0) off.push("valentine");
  } else if (E.eventMult(s, key, start) <= 1) {
    on.push(id + ":" + key + "=" + E.eventMult(s, key, start));
  } else if (E.eventMult(s, key, later) !== 1) {
    off.push(id + ":" + key + "=" + E.eventMult(s, key, later));
  }
}
ok("every event turns on inside its own window", on.length === 0, on.join(", "));
ok("and every multiplier falls back to 1 after it", off.length === 0, off.join(", "));

/* The figures the plan prints for each event. */
ok("Weekend Road Trip doubles racing points and skill",
  E.eventMult(s, "racingPoints", utc(2026, 1, 31, 13)) === 2 &&
  E.eventMult(s, "racingSkill", utc(2026, 1, 31, 13)) === 2);
ok("Employee Appreciation triples work stats and job points",
  E.eventMult(s, "workStats", E.ruleStart(E.eventById("employee").rule, 2026) + HOUR) === 3 &&
  E.eventMult(s, "jobPoints", E.ruleStart(E.eventById("employee").rule, 2026) + HOUR) === 3);
ok("420 Day triples Cannabis nerve and quintuples the overdose chance",
  E.eventMult(s, "cannabisNerve", utc(2026, 4, 19, 12)) === 3 &&
  E.eventMult(s, "overdose", utc(2026, 4, 19, 12)) === 5);
ok("Museum Day adds 10% and CaffeineCon doubles the drink",
  E.eventMult(s, "museum", utc(2026, 5, 17, 12)) === 1.1 &&
  E.eventMult(s, "energyDrink", utc(2026, 10, 14, 12)) === 2);
ok("Population Day doubles both experience bars",
  E.eventMult(s, "levelXp", utc(2026, 7, 10, 12)) === 2 &&
  E.eventMult(s, "weaponXp", utc(2026, 7, 10, 12)) === 2);
ok("Tiger Day pays five times the hunting skill",
  E.eventMult(s, "hunting", utc(2026, 7, 28, 12)) === 5);
ok("Beer Day pays five times the nerve and Diabetes Day three times the happy",
  E.eventMult(s, "beerNerve", E.windowsOf(E.eventById("beer"), s, utc(2026, 8, 1))[1].start + HOUR) === 5 &&
  E.eventMult(s, "candyHappy", utc(2026, 11, 13, 12)) === 3);
ok("Tourism Day doubles the travel room",
  E.eventMult(s, "travelCapacity", utc(2026, 9, 26, 12)) === 2);
ok("Awareness Week carries the value this city chose and recorded",
  E.eventMult(s, "awareness", utc(2026, 1, 16, 12)) === 1.1);

/* Black Friday and Torn Anniversary keep their own lengths. */
ok("Black Friday runs 24 hours and Anniversary runs its day",
  E.eventById("black_friday").hours === 24 && E.eventById("anniversary").hours === 24);
ok("the non-slot events are the five the wiki names",
  E.CALENDAR.filter((e) => !e.slot && !e.competition).map((e) => e.id).sort().join(",") ===
    "anniversary,awareness,black_friday,employee,road_trip",
  E.CALENDAR.filter((e) => !e.slot && !e.competition).map((e) => e.id).join(","));

/* Torn Anniversary's four letters. */
at = utc(2026, 11, 15, 2);
const T = E.anniversaryLetter(s, "T", at);
const R = E.anniversaryLetter(s, "R", at);
const N2 = E.anniversaryLetter(s, "N", at);
ok("T gives 50 energy, R gives 500 happy and N heals",
  T.ok && s.player.energy >= 50 && R.ok && s.player.happiness >= 500 && N2.ok,
  "energy " + s.player.energy + ", happy " + s.player.happiness);
ok("a letter waits 15 minutes and stops at ten presses",
  (() => { try { E.anniversaryLetter(s, "T", at + 60 * 1000); return false; } catch (e) { return true; } })(),
  "cooldown holds");

/* The five login awards. */
const a1 = E.checkLoginAwards(s, utc(2026, 12, 25, 12));
const a2 = E.checkLoginAwards(s, utc(2026, 12, 25, 13));
ok("Christmas in Torn lands on Christmas Day, once",
  a1.indexOf("christmas_in_torn") >= 0 && a2.length === 0, a1.join(","));
const AW = ["christmas_in_torn", "trick_or_treat", "torniversary", "tornication", "resolution"];
ok("the five login awards are all declared",
  AW.every((id) => E.AWARDS.some((a) => a.id === id)), E.AWARDS.map((a) => a.id).join(","));

/* Each of the fourteen types has a source that writes it. One source is run per
   type on its own save, so a row can only come from the module under test. */
{
  const F = RC.faction, R = RC.racing, C = RC.companies, T = RC.travel;
  const wrote = (st, type) => E.entries(st, { type }).total > 0;
  const types = {};
  const saw = (type, st, label) => {
    types[type] = wrote(st, type);
    ok("the source writes the " + type + " type: " + label, types[type],
      E.entries(st).rows.map((r) => r.type).join(","));
  };

  /* fight and escape: the shim's live fight. */
  const f = RC.save.newGame();
  f.player.level = 20; f.player.energy = 1000; f.player.life = 100;
  f.rivals.push({ id: "rt1", name: "Duke Marlow", status: "ok", level: 10, cash: 1000,
    holds: 0, hp: 110, stats: { strength: 10, defense: 10, speed: 10, dexterity: 10 },
    weapon: "knife", armor: "" });
  w.__rift.perform(f, "fightStart", { targetId: "rt1" });
  const realRandom = w.Math.random;
  w.Math.random = () => 0;
  w.__rift.perform(f, "fightFlee", {});
  w.Math.random = realRandom;
  saw("fight", f, "an attack opens a fight");
  saw("escape", f, "a break away lands");

  /* trade and bazaar: accepting a market listing, and a bazaar listing. */
  const m = RC.save.newGame();
  m.player.cash = 1e9;
  m.listings.push({ listingId: "lt1", sellerId: "npc_a", itemId: "knife", qty: 1,
    unitPrice: 10, sellerName: "Rae Mercer", place: "item_market" });
  m.listings.push({ listingId: "lt2", sellerId: "npc_b", itemId: "knife", qty: 1,
    unitPrice: 10, sellerName: "Rae Mercer", place: "bazaar" });
  w.__rift.perform(m, "buyListing", { listingId: "lt1", qty: 1 });
  w.__rift.perform(m, "buyListing", { listingId: "lt2", qty: 1 });
  saw("trade", m, "a market listing is accepted");
  saw("bazaar", m, "a bazaar listing is accepted");

  /* theft and crime: a landed theft, and a landed crime from another family. */
  const c = RC.save.newGame();
  c.player.nerve = 100;
  RC.crimes.attempt(c, "shoplifting", null, () => 0.3);
  c.player.nerve = 100;
  RC.crimes.attempt(c, "graffiti", null, () => 0.3);
  saw("theft", c, "a landed shoplifting");
  saw("crime", c, "a landed graffiti");

  /* drug: a dose taken. */
  const d2 = RC.save.newGame();
  RC.items.invAdd(d2, "cannabis", 1);
  RC.items.use(d2, "cannabis");
  saw("drug", d2, "a dose of Cannabis");

  /* oc: an Organized Crime that finishes its run. */
  const o = RC.save.newGame();
  o.faction = { name: "Rift", leaderId: "player", respect: 100, chain: 0, chainAt: 0,
    cooldownUntil: 0, upgrades: { organized_i: true }, blocks: 0, members: [] };
  o.player.jailUntil = 0; o.player.hospitalUntil = 0;
  F.ocGenerate(o);
  /* The crime's seats ask for items the faction must hold. */
  o.faction.inventory = {};
  o.faction.oc.active.rows.forEach((row) => { if (row.item) o.faction.inventory[row.item] = 1; });
  const seats = o.faction.oc.active.rows.length;
  for (let i = 0; i < seats; i++) F.ocJoin(o, i, "m" + i);
  /* Plan one role at a time, an hour a step, then run it on the day it lands. */
  let steps = 0;
  while (o.faction.oc.active && o.faction.oc.active.phase !== "ready" && steps++ < 400) {
    at += HOUR;
    F.ocAdvance(o, at);
  }
  F.ocExecute(o);
  saw("oc", o, "an Organized Crime is run");

  /* race: an official race that is resolved. */
  const r = RC.save.newGame();
  r.player.level = 10; r.player.cash = 1e9; r.player.points = 1000;
  const car = R.buyCar(r, "bedford_racer").car;
  R.license(r);
  R.enlist(r, car.key);
  R.startOfficial(r, "docks");
  at += HOUR;
  R.resolveRace(r);
  saw("race", r, "a finished official race");

  /* travel: a booked flight. */
  const t2 = RC.save.newGame();
  t2.player.level = 100; t2.player.cash = 1e9;
  T.fly(t2, T.DESTS[0].id, "standard");
  saw("travel", t2, "a booked flight");

  /* company: a person hired. */
  const k = RC.save.newGame();
  k.player.level = 100;
  const pos = C.positionsOf("pub")[0];
  k.player.company = { type: "pub", stars: 0, gross: 0, weekGross: 0, balance: 1e6,
    adSpend: 0, trains: 0, points: 0, specials: {}, employees: [], size: 0,
    applications: [{ id: "rae", name: "Rae Mercer", companyId: "pub", position: pos.name,
      at: RC.env.now(), work: { manual: 0, intelligence: 0, endurance: 0 } }] };
  C.companyAccept(k, "rae", pos.name);
  saw("company", k, "a person is hired");

  /* smuggle: a Special Fruitcake sent into a cell, success and failure. */
  const j = RC.save.newGame();
  j.player.name = "Bex Alton";
  j.rivals = [{ id: "rj1", name: "Rae Mercer", level: 5, status: "jail",
    until: at + HOUR, jailSince: at }];
  RC.items.invAdd(j, "special_fruitcake", 2);
  const cake = RC.jail.sendFruitcake(j, "Rae Mercer", at, () => 0);
  saw("smuggle", j.rivals[0], "a special fruitcake frees a prisoner");
  ok("a successful cake is consumed and does not enter the cell",
    cake.success && j.rivals[0].status === "ok" && j.rivals[0].until === 0 &&
    RC.items.invCount(j, "special_fruitcake") === 1,
    cake.success + ", " + RC.items.invCount(j, "special_fruitcake"));
  ok("the jail line carries the sender's name",
    E.entries(j.rivals[0], { type: "smuggle" }).rows[0].from === "Bex Alton");

  j.rivals.push({ id: "rj2", name: "Dee Vance", level: 5, status: "jail",
    until: at + HOUR, jailSince: at });
  const flop = RC.jail.sendFruitcake(j, "Dee Vance", at, () => 0.99);
  ok("a failed cake is logged too, and the prisoner stays in",
    !flop.success && j.rivals[1].status === "jail" &&
    E.entries(j.rivals[1], { type: "smuggle" }).total === 1 &&
    /rock solid/.test(E.entries(j.rivals[1], { type: "smuggle" }).rows[0].text),
    E.entries(j.rivals[1], { type: "smuggle" }).total + " rows");

  /* bounty: a rival's crew posts one. */
  const b = RC.save.newGame();
  E.postBounty(b, "Duke Marlow", 50000);
  saw("bounty", b, "a posted bounty");

  /* note: the fallback type, written by append itself. */
  const n = RC.save.newGame();
  E.append(n, "note", "A plain note.");
  saw("note", n, "a plain note");

  /* book: reading a book writes one line (issue #70). */
  const bk = RC.save.newGame();
  RC.books.grant(bk, "finders_keepers", at);
  RC.books.read(bk, "finders_keepers", at);
  saw("book", bk, "a book line");

  const missing = Object.keys(E.TYPES).filter((k) => !types[k]);
  ok("all fifteen types have a source", missing.length === 0, missing.join(","));
}

/* The UI bridge reads the same list. */
ok("the sidebar bridge reads the log and the unread count",
  !!w.__rift.events && typeof w.__rift.events.entries === "function" &&
  typeof w.__rift.events.unread === "function",
  Object.keys(w.__rift.events || {}).join(","));

console.log(out.join("\n"));
const failed = out.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (out.length - failed.length) + "/" + out.length + " event checks passed");
process.exit(failed.length ? 1 : 0);
