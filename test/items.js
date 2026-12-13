/* M23: the five uses the order names, each with the event multiplier that
   scales it, and the drug line in the player's own log. */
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
const I = RC.items;
const E = RC.events;
const HOUR = 3600000;
const utc = (y, m, d, h) => Date.UTC(y, m - 1, d, h || 0, 0, 0);

let at = utc(2026, 1, 4, 12);
RC.env.provide(() => at, () => 0.5);

const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

function fresh(over) {
  const s = RC.save.newGame();
  s.player.cash = 1e9;
  s.player.energy = 0;
  s.player.nerve = 0;
  s.player.happiness = 0;
  Object.assign(s.player, over || {});
  return s;
}

/* One: an energy drink. Five energy on a quiet day, double on CaffeineCon. */
{
  const s = fresh();
  I.invAdd(s, "can_of_goose_juice", 2);

  at = utc(2026, 1, 4, 12);
  const plain = I.use(s, "can_of_goose_juice");
  ok("an energy drink gives its 5 energy on a quiet day",
    plain.energy === 5 && s.player.energy === 5, String(s.player.energy));
  ok("the drink puts the booster on its 120 minute clock",
    s.player.boosterUntil === at + 120 * 60000);

  const refused = (() => { try { I.use(s, "can_of_goose_juice"); return false; } catch (e) { return true; } })();
  ok("a second drink waits for the booster", refused);

  at = utc(2026, 10, 14, 12);
  s.player.boosterUntil = 0;
  s.player.energy = 0;
  const doubled = I.use(s, "can_of_goose_juice");
  ok("CaffeineCon doubles the energy drink to 10",
    doubled.energy === 10 && s.player.energy === 10 && E.eventMult(s, "energyDrink", at) === 2,
    String(doubled.energy));
}

/* Two: alcohol. One nerve, five on International Beer Day, and the beer's own
   key is read for a bottle. */
{
  const s = fresh();
  I.invAdd(s, "bottle_of_beer", 2);

  at = utc(2026, 1, 4, 12);
  s.player.boosterUntil = 0;
  const plain = I.use(s, "bottle_of_beer");
  ok("a bottle of beer gives its 1 nerve on a quiet day",
    plain.nerve === 1 && s.player.nerve === 1, String(s.player.nerve));

  const beer = E.windowsOf(E.eventById("beer"), s, utc(2026, 8, 1))[1].start + HOUR;
  at = beer;
  s.player.boosterUntil = 0;
  s.player.nerve = 0;
  const five = I.use(s, "bottle_of_beer");
  ok("International Beer Day pays 5 nerve for the bottle",
    five.nerve === 5 && s.player.nerve === 5 && E.eventMult(s, "beerNerve", at) === 5,
    String(five.nerve));

  /* St Patrick's Day reads the alcohol key, so another drink is 2 nerve. */
  const stout = fresh();
  I.invAdd(stout, "bottle_of_tequila", 1);
  at = utc(2026, 3, 17, 0) + 3600000;
  stout.player.boosterUntil = 0;
  const patrick = I.use(stout, "bottle_of_tequila");
  ok("St Patrick's Day doubles any other alcohol to 2 nerve",
    patrick.nerve === 2 && E.eventMult(stout, "alcohol", at) === 2, String(patrick.nerve));
}

/* Three: candy. 25 happy, 75 on World Diabetes Day. */
{
  const s = fresh();
  I.invAdd(s, "box_of_chocolate_bars", 2);

  at = utc(2026, 1, 4, 12);
  const plain = I.use(s, "box_of_chocolate_bars");
  ok("a box of chocolate gives its 25 happy on a quiet day",
    plain.happy === 25 && s.player.happiness === 25, String(s.player.happiness));

  at = utc(2026, 11, 13, 12);
  s.player.boosterUntil = 0;
  s.player.happiness = 0;
  const three = I.use(s, "box_of_chocolate_bars");
  ok("World Diabetes Day triples the candy to 75 happy",
    three.happy === 75 && s.player.happiness === 75 && E.eventMult(s, "candyHappy", at) === 3,
    String(three.happy));
}

/* Four: Cannabis, whose nerve is 8 to 12 and triples on 420 Day. */
{
  const s = fresh();
  I.invAdd(s, "cannabis", 2);

  at = utc(2026, 1, 4, 12);
  I.use(s, "cannabis");
  ok("Cannabis rolls 10 nerve at a 0.5 roll", s.player.nerve === 10, String(s.player.nerve));

  at = utc(2026, 4, 19, 12);
  s.player.nerve = 0;
  s.player.activeDrugs = {};
  I.use(s, "cannabis");
  ok("420 Day triples the Cannabis nerve to 30",
    s.player.nerve === 30 && E.eventMult(s, "cannabisNerve", at) === 3,
    String(s.player.nerve));
  ok("the Cannabis cooldown lands inside its 60 to 90 minutes",
    s.player.activeDrugs.cannabis >= at + 75 * 60000 && s.player.activeDrugs.cannabis <= at + 75 * 60000,
    String((s.player.activeDrugs.cannabis - at) / 60000));
}

/* Five: the drug line in the log, once per dose, and nothing for a drink. */
{
  const s = fresh();
  I.invAdd(s, "cannabis", 1);
  I.invAdd(s, "can_of_goose_juice", 1);
  at = utc(2026, 1, 4, 12);
  I.use(s, "cannabis");
  const drug = E.entries(s, { type: "drug" }).rows;
  ok("taking a drug writes one drug line in the log",
    drug.length === 1 && drug[0].text === "You took Cannabis." && drug[0].data.item === "cannabis",
    drug.length + " rows");

  s.player.boosterUntil = 0;
  I.use(s, "can_of_goose_juice");
  ok("a drink writes no drug line",
    E.entries(s, { type: "drug" }).total === 1, String(E.entries(s, { type: "drug" }).total));
}

console.log(out.join("\n"));
const failed = out.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (out.length - failed.length) + "/" + out.length + " item checks passed");
process.exit(failed.length ? 1 : 0);
