/* M26: the cell on its own. Bail, a bust from either side, the card, the Trial
   Lawyer, the item ban and its one exception, the jail gym, the Special
   Fruitcake craft and the send. Every rule is called on RC.jail directly, so
   the test proves the guard lives in the function and not only in the shim. */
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
const J = RC.jail;
const HOUR = 3600000;
const MIN = 60000;
const utc = (y, m, d, h) => Date.UTC(y, m - 1, d, h || 0, 0, 0);

let at = utc(2026, 1, 4, 12);
RC.env.provide(() => at, () => 0.5);

const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const threw = (fn) => { try { fn(); return false; } catch (e) { return e && e.message ? e.message : true; } };

function fresh(over) {
  const s = RC.save.newGame();
  s.player.cash = 0;
  s.player.energy = 100;
  s.player.happiness = 500;
  s.player.nerve = 0;
  s.rivals = [];
  Object.assign(s.player, over || {});
  return s;
}

/* One: bail is 100 a minute a level, paid from cash, and only from a cell. */
{
  const s = fresh({ level: 10, cash: 1e9 });
  at = utc(2026, 1, 4, 12);
  ok("bail is refused when the player is free",
    threw(() => J.bail(s, at)) !== false);

  s.player.jailUntil = at + 60 * MIN;
  s.player.jailSince = at;
  const cost = J.bailCost(s, at);
  ok("bail is 100 times the minutes left times the level", cost === 60000, String(cost));
  const paid = J.bail(s, at);
  ok("bail leaves the cash and frees the player",
    paid.ok && paid.cost === 60000 && s.player.cash === 1e9 - 60000 &&
    s.player.jailUntil === 0, String(s.player.cash));

  const poor = fresh({ level: 10, cash: 10 });
  poor.player.jailUntil = at + 60 * MIN;
  ok("bail is refused without the cash",
    threw(() => J.bail(poor, at)) !== false && poor.player.jailUntil > at);

  const part = fresh({ level: 1, cash: 1e9 });
  part.player.jailUntil = at + 90 * MIN + 1000;
  ok("a part minute is a whole minute on the bail bill",
    J.bailCost(part, at) === 100 * 91 * 1, String(J.bailCost(part, at)));
}

/* Two: a bust from outside. It costs 5 nerve, frees the target on a win, and
   can land the buster in a cell on a loss. */
{
  const s = fresh({ level: 20, nerve: 10 });
  at = utc(2026, 1, 4, 12);
  s.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "jail",
    until: at + HOUR, jailSince: at });

  const win = J.bust(s, "Rae Mercer", at, () => 0);
  ok("a bust costs 5 nerve and frees the prisoner",
    win.success && s.player.nerve === 5 && s.rivals[0].status === "ok" &&
    s.rivals[0].until === 0, win.chance + "%");

  s.player.nerve = 10;
  s.rivals[0].status = "jail";
  s.rivals[0].until = at + HOUR;
  s.rivals[0].jailSince = at;
  let roll = 0;
  const dice = () => (roll++ === 0 ? 0.99 : 0.5); // a miss, then a 2 hour fall
  const lose = J.bust(s, "Rae Mercer", at, dice);
  ok("a failed bust sends the buster to a cell",
    !lose.success && s.player.jailUntil === at + 2 * HOUR && s.player.jailSince === at,
    String((s.player.jailUntil - at) / HOUR) + " hours");
  ok("the failed bust still costs 5 nerve", s.player.nerve === 5);

  const low = fresh({ level: 1, nerve: 1 });
  low.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "jail",
    until: at + HOUR, jailSince: at });
  ok("a bust needs 5 nerve", threw(() => J.bust(low, "Rae Mercer", at, () => 0)) !== false);

  const inside = fresh({ level: 5, nerve: 10 });
  inside.player.jailUntil = at + HOUR;
  ok("a prisoner cannot bust anyone",
    threw(() => J.bust(inside, "Rae Mercer", at, () => 0)) !== false);

  const free = fresh({ level: 5, nerve: 10 });
  free.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "ok" });
  ok("a free player cannot be busted",
    threw(() => J.bust(free, "Rae Mercer", at, () => 0)) !== false);

  const self = fresh({ level: 5, nerve: 10 });
  self.player.jailUntil = 0;
  ok("busting yourself is refused",
    threw(() => J.bust(self, self.player.name, at, () => 0)) !== false);
}

/* Three: a self bust costs half the max nerve bar, rounded up. */
{
  const s = fresh({ nerve: 100 });
  at = utc(2026, 1, 4, 12);
  s.player.jailUntil = at + HOUR;
  s.player.jailSince = at;
  const need = J.selfBustCost(s);
  ok("a self bust costs half the max nerve, rounded up",
    need === Math.ceil(RC.clock.maxNerve(s) / 2), String(need));
  const win = J.selfBust(s, at, () => 0);
  ok("a won self bust frees the player and spends the nerve",
    win.ok && win.success && s.player.jailUntil === 0 &&
    s.player.nerve === 100 - need, String(s.player.nerve));

  const loseS = fresh({ nerve: 100 });
  loseS.player.jailUntil = at + HOUR;
  loseS.player.jailSince = at;
  const before = loseS.player.jailUntil;
  const lose = J.selfBust(loseS, at, () => 0.99);
  ok("a lost self bust adds 30 minutes to the sentence",
    lose.ok && !lose.success && loseS.player.jailUntil === before + 30 * MIN,
    String((loseS.player.jailUntil - before) / MIN) + " minutes");

  const poor = fresh({ nerve: 1 });
  poor.player.jailUntil = at + HOUR;
  ok("a self bust needs half the bar in nerve",
    threw(() => J.selfBust(poor, at, () => 0)) !== false && poor.player.jailUntil > at);

  const free = fresh({ nerve: 100 });
  ok("a self bust is refused outside a cell",
    threw(() => J.selfBust(free, at, () => 0)) !== false);
}

/* Four: the card. The guard sits in lawyerCard itself, so a direct call from
   outside a cell fails even when the inventory holds one. */
{
  const s = fresh({ cash: 0 });
  at = utc(2026, 1, 4, 12);
  I.invAdd(s, J.CARD_ID, 1);
  ok("the card refuses a player who is not in a cell",
    threw(() => J.lawyerCard(s, at)) !== false && I.invCount(s, J.CARD_ID) === 1);
  ok("the item use path refuses the card outside a cell too",
    threw(() => I.use(s, J.CARD_ID)) !== false && I.invCount(s, J.CARD_ID) === 1);

  s.player.jailUntil = at + 3 * HOUR;
  s.player.jailSince = at;
  s.player.boosterUntil = at + 10 * MIN;
  const used = J.lawyerCard(s, at);
  ok("the card frees the player and is consumed",
    used.ok && s.player.jailUntil === 0 && I.invCount(s, J.CARD_ID) === 0);
  ok("the card adds one hour to an existing booster clock",
    s.player.boosterUntil === at + 70 * MIN, String((s.player.boosterUntil - at) / MIN) + " minutes");

  const bare = fresh();
  bare.player.jailUntil = at + HOUR;
  ok("the card is refused without one in the pack",
    threw(() => J.lawyerCard(bare, at)) !== false && bare.player.jailUntil > at);

  const both = fresh();
  both.player.jailUntil = at + HOUR;
  both.player.boosterUntil = 0;
  I.invAdd(both, J.CARD_ID, 1);
  J.lawyerCard(both, at);
  ok("the card starts the booster clock at one hour", both.player.boosterUntil === at + HOUR);
}

/* Five: the Trial Lawyer special is 15 job points and only from that rung. */
{
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  s.player.jailUntil = at + HOUR;
  s.player.job = { ladder: "law", idx: 3, points: 20 };
  const outCell = J.trialLawyer(s, at);
  ok("a Trial Lawyer walks out for 15 job points",
    outCell.ok && s.player.jailUntil === 0 && s.player.job.points === 5,
    String(s.player.job.points));

  const low = fresh();
  low.player.jailUntil = at + HOUR;
  low.player.job = { ladder: "law", idx: 1, points: 100 };
  ok("a lower Law rung cannot use the special",
    threw(() => J.trialLawyer(low, at)) !== false && low.player.jailUntil > at &&
    low.player.job.points === 100);

  const other = fresh();
  other.player.jailUntil = at + HOUR;
  other.player.job = { ladder: "medical", idx: 3, points: 100 };
  ok("another job cannot use the special",
    threw(() => J.trialLawyer(other, at)) !== false && other.player.jailUntil > at);

  const broke = fresh();
  broke.player.jailUntil = at + HOUR;
  broke.player.job = { ladder: "law", idx: 3, points: 10 };
  ok("the special is refused under 15 job points",
    threw(() => J.trialLawyer(broke, at)) !== false && broke.player.jailUntil > at);

  const freeS = fresh();
  freeS.player.job = { ladder: "law", idx: 3, points: 100 };
  ok("the special is refused outside a cell",
    threw(() => J.trialLawyer(freeS, at)) !== false);
}

/* Six: the item ban, and the card as its only exception. */
{
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  I.invAdd(s, "can_of_goose_juice", 1);
  I.invAdd(s, J.CARD_ID, 1);
  ok("a free player may use an ordinary item", J.canUseItem(s, "can_of_goose_juice", at));

  s.player.jailUntil = at + HOUR;
  ok("a cell refuses an ordinary item", !J.canUseItem(s, "can_of_goose_juice", at));
  ok("a cell allows the card", J.canUseItem(s, J.CARD_ID, at));
  const before = I.invCount(s, "can_of_goose_juice");
  ok("using an ordinary item in a cell fails and keeps it",
    threw(() => I.use(s, "can_of_goose_juice")) !== false &&
    I.invCount(s, "can_of_goose_juice") === before);
}

/* Seven: the jail gym trains three stats and refuses dexterity and the street. */
{
  const s = fresh({ level: 5 });
  at = utc(2026, 1, 4, 12);
  s.player.jailUntil = at + 3 * HOUR;
  s.player.jailSince = at;
  const base = Object.assign({}, s.player.battle);
  const win = RC.actions.apply(s, { a: "train", gym: "jail", stat: "strength" });
  ok("a prisoner trains strength at the jail gym",
    win.ok && win.gain > 0 && s.player.battle.strength === (base.strength || 0) + win.gain,
    String(win.gain));
  const dex = RC.actions.apply(s, { a: "train", gym: "jail", stat: "dexterity" });
  ok("a prisoner cannot train dexterity",
    !dex.ok && dex.why === "refused", dex.message);
  const street = RC.actions.apply(s, { a: "train", gym: "premier", stat: "speed" });
  ok("a prisoner cannot train at a street gym",
    !street.ok && street.why === "refused", street.message);
}

/* Eight: the craft takes one of each and gives one Special Fruitcake. */
{
  const s = fresh();
  I.invAdd(s, J.FRUITCAKE_ID, 1);
  I.invAdd(s, J.FROSTING_ID, 1);
  I.invAdd(s, J.LOCK_KIT_ID, 1);
  const made = J.craftSpecialFruitcake(s);
  ok("the three items make one Special Fruitcake",
    made.ok && I.invCount(s, J.SPECIAL_CAKE_ID) === 1 &&
    I.invCount(s, J.FRUITCAKE_ID) === 0 && I.invCount(s, J.FROSTING_ID) === 0 &&
    I.invCount(s, J.LOCK_KIT_ID) === 0);
  ok("the craft refuses without its three items",
    threw(() => J.craftSpecialFruitcake(s)) !== false);
  ok("the Fruitcake row carries its $30 buy and $4 sell",
    I.itemById(J.FRUITCAKE_ID).cost === 30 && I.itemById(J.FRUITCAKE_ID).sell === 4,
    String(I.itemById(J.FRUITCAKE_ID).sell));
}

/* Nine: the send. It spends the cake, never hands it over, and writes one
   "smuggle" line to the prisoner either way. */
{
  const s = fresh();
  at = utc(2026, 1, 4, 12);
  s.player.name = "Nadia Pike";
  I.invAdd(s, J.SPECIAL_CAKE_ID, 1);
  s.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "jail",
    until: at + HOUR, jailSince: at });

  const win = J.sendFruitcake(s, "Rae Mercer", at, () => 0);
  const winLog = RC.events.entries(s.rivals[0], { type: "smuggle", limit: 200 });
  const winLine = winLog.rows;
  ok("a sent cake frees the prisoner on a win",
    win.ok && win.success && s.rivals[0].status === "ok" && s.rivals[0].until === 0);
  ok("the cake is spent on the send and not received",
    I.invCount(s, J.SPECIAL_CAKE_ID) === 0);
  ok("the win writes one smuggle line with the sender's name",
    winLine.length === 1 && winLine[0].from === "Nadia Pike" &&
    winLine[0].data.sender === "Nadia Pike", String(winLine.length));

  s.rivals[0].status = "jail";
  s.rivals[0].until = at + HOUR;
  s.rivals[0].jailSince = at;
  I.invAdd(s, J.SPECIAL_CAKE_ID, 1);
  const lose = J.sendFruitcake(s, "Rae Mercer", at, () => 0.99);
  const loseLog = RC.events.entries(s.rivals[0], { type: "smuggle", limit: 200 });
  const loseLine = loseLog.rows;
  ok("a lost cake leaves the prisoner inside",
    lose.ok && !lose.success && s.rivals[0].status === "jail" &&
    s.rivals[0].until === at + HOUR);
  ok("the loss writes its own smuggle line",
    loseLog.total === 2 && loseLine[0].data.success === false &&
    loseLine[0].from === "Nadia Pike", String(loseLog.total));

  const empty = fresh();
  empty.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "jail",
    until: at + HOUR, jailSince: at });
  ok("the send is refused without a cake",
    threw(() => J.sendFruitcake(empty, "Rae Mercer", at, () => 0)) !== false);

  const locked = fresh();
  locked.rivals.push({ id: "rj", name: "Rae Mercer", level: 5, status: "ok" });
  I.invAdd(locked, J.SPECIAL_CAKE_ID, 1);
  ok("the send is refused when the target is free",
    threw(() => J.sendFruitcake(locked, "Rae Mercer", at, () => 0)) !== false &&
    I.invCount(locked, J.SPECIAL_CAKE_ID) === 1);

  const inside = fresh();
  inside.player.jailUntil = at + HOUR;
  I.invAdd(inside, J.SPECIAL_CAKE_ID, 1);
  ok("a prisoner cannot send one",
    threw(() => J.sendFruitcake(inside, "Rae Mercer", at, () => 0)) !== false);
}

console.log(out.join("\n"));
const failed = out.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (out.length - failed.length) + "/" + out.length + " jail checks passed");
process.exit(failed.length ? 1 : 0);
