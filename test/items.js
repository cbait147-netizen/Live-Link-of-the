/* M23: the five uses the order names, each with the event multiplier that
   scales it, and the drug line in the player's own log.
   M26: the cell's item ban and its one card, the jail gym, the open stock
   market, every way out, and the Special Fruitcake craft. */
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
  s.rivals = [];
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

/* Six: a cell refuses every use but the Lawyer's Business Card, which clears
   the sentence and adds an hour of booster clock. */
{
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  s.player.jailUntil = at + 3 * HOUR;
  I.invAdd(s, "cannabis", 1);
  I.invAdd(s, "lawyer_business_card", 1);
  const refused = (() => { try { I.use(s, "cannabis"); return false; } catch (e) { return true; } })();
  ok("a prisoner cannot use an item", refused);
  const card = I.use(s, "lawyer_business_card");
  ok("the card is the one use a cell allows",
    card.ok && I.invCount(s, "lawyer_business_card") === 0,
    I.invCount(s, "lawyer_business_card") + " cards left");
  ok("the card clears all jail time and adds one hour of booster",
    s.player.jailUntil === 0 && s.player.boosterUntil === at + 60 * 60000,
    String(s.player.boosterUntil - at));
  I.invAdd(s, "lawyer_business_card", 1);
  const outside = (() => { try { I.use(s, "lawyer_business_card"); return false; } catch (e) { return true; } })();
  ok("the card cannot be used outside a cell", outside);
}

/* Seven: the jail gym trains three stats, not dexterity, and it is the only
   gym a prisoner may use. */
{
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  s.player.jailUntil = at + 3 * HOUR;
  s.player.energy = 100;
  s.player.happiness = 500;
  const before = s.player.battle.strength || 0;
  const strength = RC.actions.apply(s, { a: "train", gym: "jail", stat: "strength" });
  ok("a prisoner trains strength at the jail gym",
    strength.ok && strength.gain > 0 && s.player.battle.strength === before + strength.gain,
    String(strength.gain));
  const dexterity = RC.actions.apply(s, { a: "train", gym: "jail", stat: "dexterity" });
  ok("a prisoner cannot train dexterity",
    !dexterity.ok && dexterity.why === "refused", dexterity.message);
  const other = RC.actions.apply(s, { a: "train", gym: "premier", stat: "speed" });
  ok("a prisoner cannot use a street gym",
    !other.ok && other.why === "refused", other.message);
}

/* Eight: the stock market stays open in a cell. */
{
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  s.player.jailUntil = at + 3 * HOUR;
  s.player.stockTicker = true;
  const stock = RC.exchange.STOCKS[0].id;
  const bought = RC.exchange.buy(s, stock);
  ok("a prisoner can buy stock", bought.ok && bought.qty > 0, String(bought.qty));
  const sold = RC.exchange.sell(s, stock, 1);
  ok("a prisoner can sell stock", sold.ok && sold.qty >= 1, String(sold.qty));
}

/* Nine: every way out of the cell. */
{
  /* Bail: 100 a minute a level. */
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  s.player.level = 10;
  s.player.jailUntil = at + 60 * 60000;
  s.player.cash = 1e9;
  const cost = RC.jail.bailCost(s, at);
  ok("bail is 100 times the minutes times the inmate's level", cost === 60000, String(cost));
  const paid = RC.jail.bail(s, at);
  ok("paying bail frees the player", paid.ok && s.player.jailUntil === 0 &&
    s.player.cash === 1e9 - 60000, String(paid.cost));

  /* Bust from outside: 5 nerve, and the sentence is the target's. */
  const b = fresh();
  b.player.level = 20;
  b.player.nerve = 10;
  b.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "jail",
    until: at + HOUR, jailSince: at });
  const busted = RC.jail.bust(b, "Rae Mercer", at, () => 0);
  ok("a bust costs 5 nerve and frees the prisoner",
    busted.success && b.player.nerve === 5 && b.rivals[0].status === "ok",
    b.player.nerve + " nerve");

  /* Self bust: half the max nerve bar, rounded up. */
  const sb = fresh();
  sb.player.jailUntil = at + HOUR;
  sb.player.nerve = 100;
  const need = RC.jail.selfBustCost(sb);
  ok("a self bust costs half the max nerve bar, rounded up",
    need === Math.ceil(RC.clock.maxNerve(sb) / 2), String(need));
  const outQuick = RC.jail.selfBust(sb, at, () => 0);
  ok("a self bust frees the player", outQuick.ok && sb.player.jailUntil === 0, String(sb.player.nerve));

  const sf = fresh();
  sf.player.jailUntil = at + HOUR;
  sf.player.nerve = 100;
  const before = sf.player.jailUntil;
  const lost = RC.jail.selfBust(sf, at, () => 0.99);
  ok("a failed self bust adds to the sentence",
    !lost.success && sf.player.jailUntil === before + 30 * 60000,
    String((sf.player.jailUntil - before) / 60000));

  /* Trial Lawyer: 15 job points. */
  const tl = fresh();
  tl.player.jailUntil = at + HOUR;
  tl.player.job = { ladder: "law", idx: 3, points: 20 };
  const trial = RC.jail.trialLawyer(tl, at);
  ok("a Trial Lawyer walks out for 15 job points",
    trial.ok && tl.player.jailUntil === 0 && tl.player.job.points === 5,
    String(tl.player.job.points));

  const wrong = fresh();
  wrong.player.jailUntil = at + HOUR;
  wrong.player.job = { ladder: "law", idx: 1, points: 100 };
  const denied = (() => { try { RC.jail.trialLawyer(wrong, at); return false; } catch (e) { return true; } })();
  ok("a lower Law position cannot use the Trial Lawyer special", denied);
}

/* Ten: the Special Fruitcake is made from the three items and nothing else. */
{
  const s = fresh();
  I.invAdd(s, "fruitcake", 1);
  I.invAdd(s, "cake_frosting", 1);
  I.invAdd(s, "lock_picking_kit", 1);
  const made = RC.jail.craftSpecialFruitcake(s);
  ok("the three items make one Special Fruitcake",
    made.ok && I.invCount(s, "special_fruitcake") === 1 &&
    I.invCount(s, "fruitcake") === 0 && I.invCount(s, "cake_frosting") === 0 &&
    I.invCount(s, "lock_picking_kit") === 0, String(I.invCount(s, "special_fruitcake")));
  const again = (() => { try { RC.jail.craftSpecialFruitcake(s); return false; } catch (e) { return true; } })();
  ok("the craft refuses without its three items", again);
}

console.log(out.join("\n"));
const failed = out.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (out.length - failed.length) + "/" + out.length + " item checks passed");
process.exit(failed.length ? 1 : 0);
