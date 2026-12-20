/* Exercises every action the UI can send, including the ones that need
   setup (level 15 travel, jail, listings, clinic). Fails loudly on errors. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const root = path.join(__dirname, "..");

const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only"
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
require("./load")(w);

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const st = () => w.__rift.state;
const p = () => st().player;
const results = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function expect(label, cond, extra) { results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : "")); }

(async () => {
  await act("reset");
  await act("rename", { name: "Test Subject" });

  // A /api/me read that throws keeps the save and its v2 backup on disk, and
  // prints one line instead of wiping the slot and opening a new city.
  const SAVE = "riftcity.save.v3", BACKUP = "riftcity.save.v2.backup";
  w.localStorage.setItem(BACKUP, "{\"kept\":true}");
  const savedBefore = w.localStorage.getItem(SAVE);
  const shopAt = st().shopAt;
  let boomed = 0;
  Object.defineProperty(st(), "shopAt", {
    configurable: true,
    get: function () { if (!boomed++) throw new Error("test boom"); return shopAt; }
  });
  const logged = [];
  const realError = w.console.error;
  w.console.error = function (msg) { logged.push(String(msg)); };
  let meText = "";
  try { meText = await (await w.fetch("/api/me")).text(); } catch (e) { meText = "threw: " + e.message; }
  w.console.error = realError;
  Object.defineProperty(st(), "shopAt", { configurable: true, writable: true, value: shopAt });
  expect("a failed /api/me keeps the save and the backup",
    w.localStorage.getItem(SAVE) === savedBefore &&
    w.localStorage.getItem(BACKUP) === "{\"kept\":true}" &&
    logged.length === 1 && meText.indexOf("state") !== -1 && meText.indexOf("threw") === -1,
    "save " + (w.localStorage.getItem(SAVE) === savedBefore) +
    ", backup " + w.localStorage.getItem(BACKUP) + ", logged " + logged.length +
    ", answer " + meText.slice(0, 40));
  w.localStorage.removeItem(BACKUP);

  // Level the character up to unlock mid/late content.
  for (let i = 0; i < 16; i++) await act("grantLevel");
  await act("grantCash");
  expect("grantLevel raises level", p().level >= 16, "level " + p().level);

  // Job loop: M17, the interview hires at the first rank and the shift runs on
  // the clock. The old work press is gone.
  p().work = { manual: 2, intelligence: 2, endurance: 2 };
  const answers = w.RC.jobs.questionsFor("army").map((q) => q.answer);
  let r = await act("interview", { ladder: "army", answers: answers });
  expect("interview", !r.error, r.error);
  r = await act("takeJob", { ladder: "army" });
  expect("takeJob", !r.error && !!p().job && p().job.ladder === "army", r.error || JSON.stringify(p().job));
  const shiftBefore = p().cash;
  p().costAcc = 0;
  st().lastTick = Date.now();
  p().job.lastShift = Date.now() - 25 * 60 * 60 * 1000;
  await act("refresh");
  expect("a day's shift pays from the clock",
    p().cash === shiftBefore + 125 && p().job.points === 6,
    "cash " + (p().cash - shiftBefore) + ", points " + p().job.points);
  r = await act("work");
  expect("work is no longer an action", !!r.error && /Unknown action/.test(r.error), r.error || "work answered");
  r = await act("quitJob");
  expect("quitJob", !r.error && p().job === null, r.error);

  // Education: M14, the tree is the module's, so the head course is BIO1340.
  r = await act("enroll", { id: "bio1340" });
  expect("enroll", !r.error && !!p().education, r.error);
  // Finish it instantly and let the tick complete the course.
  if (p().education) p().education.endsAt = Date.now() - 1000;
  await act("refresh");
  expect("course completes on time", p().courses.indexOf("bio1340") !== -1, JSON.stringify(p().courses));

  // Property: M15, Torn's rows, and the deed actions are gone.
  r = await act("buyDeed", { id: "semi" });
  expect("the deed actions are gone", !!r.error, r.error || "buyDeed answered");
  p().cash = 200000;
  r = await act("buyProperty", { id: "semi_detached_house_fully" });
  expect("buyProperty", !r.error && !!w.RC.property.ownedRow(st(), "semi_detached_house_fully"), r.error);
  r = await act("moveIn", { id: "semi_detached_house_fully" });
  expect("moveIn moves the player in", !r.error && p().residence === "semi_detached_house_fully",
    r.error || p().residence);

  // Phase 1: Torn's clock. 5 energy every 15 minutes, 1 nerve every 5, and the
  // happy bar fills to the property figure instead of decaying.
  p().energy = 0; p().happiness = 0;
  st().lastTick = Date.now() - 15 * 60000;
  await act("refresh");
  expect("energy refills 5 every 15 minutes", p().energy >= 4.9 && p().energy <= 5.2,
    p().energy + " energy");
  expect("the happy bar fills toward the property figure", p().happiness >= 4.5 && p().happiness <= 5.2,
    p().happiness + " happiness on a 275 base");
  p().nerve = 0;
  st().lastTick = Date.now() - 5 * 60000;
  await act("refresh");
  expect("nerve refills 1 every 5 minutes", p().nerve >= 0.99 && p().nerve <= 1.05,
    p().nerve + " nerve");
  p().happiness = 400;
  p().happyQuarter = Math.floor(Date.now() / (15 * 60000)) - 1;
  await act("refresh");
  expect("a stack above the base falls back at the quarter hour", p().happiness === 275,
    p().happiness + " happiness");

  // Gym: one session at a time, or the whole bar in one action. Torn's first
  // gym charges 5 energy a session and takes 40-60% of that as happy.
  p().jailUntil = 0; p().hospitalUntil = 0;
  p().energy = 100; p().happiness = 285;
  const trainsBefore = p().stats.trains;
  const energyBefore = p().energy;
  const gymExpBefore = p().gymExp || 0;
  r = await act("train", { stat: "strength" });
  const singleGain = r.error ? 0 : r.result.gain;
  expect("train spends one session",
    !r.error && p().stats.trains === trainsBefore + 1 && p().energy <= energyBefore - 4,
    r.error || p().energy + " energy");
  expect("a session takes 2 to 3 happiness",
    !r.error && r.result.happinessSpent >= 2 && r.result.happinessSpent <= 3,
    r.error || r.result.happinessSpent + " happiness");
  expect("the happiness charged is what the bar loses",
    !r.error && p().happiness === 285 - r.result.happinessSpent, r.error || p().happiness + " left");
  expect("train raises gym EXP by the session's energy (issue #71 follow-up)",
    !r.error && p().gymExp === gymExpBefore + 5 && w.RC.gym.exp(w.__rift.state).pct >= 0,
    gymExpBefore + " -> " + p().gymExp);
  p().energy = 100; p().happiness = 285;
  const trainsBeforeMax = p().stats.trains;
  r = await act("trainMax", { stat: "strength" });
  const leftE = p().energy;
  expect("trainMax runs every session the energy allows", !r.error && r.result.sessions === 20,
    r.error || JSON.stringify(r.result));
  expect("trainMax keeps nothing in reserve it could train away", leftE < 5,
    leftE + " energy");
  expect("trainMax counts each session", p().stats.trains === trainsBeforeMax + r.result.sessions,
    trainsBeforeMax + " -> " + p().stats.trains);
  expect("trainMax adds the gains of every session", r.result.gain > 0 && p().battle.strength > 0,
    "gain " + (r.result && r.result.gain));
  r = await act("trainMax", { stat: "strength" });
  expect("trainMax refuses when no session is affordable", !!r.error, r.error);

  // The price follows the energy, not the bar: a full stack pays the same 20-30
  // that a thin one does, and the gain it buys is bigger.
  const gymBattle = Object.assign({}, p().battle);
  Object.assign(p().battle, { strength: 12000, defense: 12000, speed: 12000, dexterity: 12000 });
  p().energy = 100; p().happiness = 10000;
  r = await act("train", { stat: "strength" });
  const oneCost = r.error ? 0 : r.result.happinessSpent;
  expect("a session on a full stack still costs 2 to 3",
    !r.error && oneCost >= 2 && oneCost <= 3,
    r.error || oneCost + " for " + (r.result && r.result.gain) + " stats");
  expect("the happiness charged is what the bar loses",
    !r.error && p().happiness === 10000 - oneCost, r.error || p().happiness + " left");
  p().energy = 100; p().happiness = 10;
  r = await act("trainMax", { stat: "strength" });
  expect("a thin bar no longer blocks a session",
    !r.error && r.result.sessions === 20 && p().happiness === 0,
    r.error || p().happiness + " happiness left, " + (r.result && r.result.sessions) + " sessions");
  Object.assign(p().battle, gymBattle);

  // Momentum: 2% of the stat, paid once by Max Train (never per click) and
  // capped at four sessions of base gain.
  const battleBefore = Object.assign({}, p().battle);
  p().battle.dexterity = 6000;
  p().energy = 50; p().happiness = 200;
  r = await act("train", { stat: "dexterity" });
  expect("a single session pays no momentum",
    !r.error && r.result.momentum === undefined && p().battle.dexterity === 6000 + r.result.gain,
    r.error || JSON.stringify(r.result));
  const dexBefore = p().battle.dexterity;
  p().energy = 150; p().happiness = 1400;
  r = await act("trainMax", { stat: "dexterity" });
  expect("a Max Train pays momentum once, on the pre-run stat",
    !r.error && r.result.momentum === Math.min(Math.floor(dexBefore * 0.02), r.result.perSession * 4) &&
      p().battle.dexterity === dexBefore + r.result.perSession * r.result.sessions + r.result.momentum,
    r.error || JSON.stringify(r.result));
  p().battle.dexterity = 1000000;
  p().energy = 150; p().happiness = 1400;
  r = await act("trainMax", { stat: "dexterity" });
  expect("momentum is capped at four sessions of base gain",
    !r.error && r.result.momentum === r.result.perSession * 4,
    r.error || JSON.stringify(r.result));
  Object.assign(p().battle, battleBefore);

  // Faction
  r = await act("joinFaction", { id: "syndicate" });
  expect("joinFaction", !r.error && p().faction === "syndicate", r.error);
  r = await act("leaveFaction");
  expect("leaveFaction", !r.error && !p().faction, r.error);

  // Merits (M11: the table and the ladder are systems/merits.js's)
  p().merits = 10;
  p().meritSpent.brawn = 0;
  const meritsBefore = p().merits;
  r = await act("buyMeritUpgrade", { id: "brawn" });
  expect("buyMeritUpgrade", !r.error && p().merits === meritsBefore - 1 && p().meritSpent.brawn === 1, r.error);
  r = await act("buyMeritUpgrade", { id: "brawn" });
  expect("the second rank of the same merit costs two",
    !r.error && p().merits === meritsBefore - 3 && p().meritSpent.brawn === 2, r.error || p().merits);
  p().merits = 2;
  p().meritSpent.brawn = 2;
  r = await act("buyMeritUpgrade", { id: "brawn" });
  expect("a rank the balance cannot cover is refused",
    !!r.error && /3 merits/.test(r.error) && p().merits === 2, r.error);

  // Agents and their weekly contract board
  const board = st().missionOffers;
  expect("the board holds six contracts", !!board && board.list.length === 6, board && board.list.length);
  const offer = board.list.filter((c) => c.need === 0)[0];
  r = await act("takeContract", { id: offer.id });
  expect("the easiest contract can be taken", !r.error && st().contract && st().contract.id === offer.id, r.error);
  const contract = st().contract;
  if (contract.counter === "faction") p().faction = "crew";
  else if (contract.counter === "courses") p().courses.push("synthetic");
  else p().stats[contract.counter] = contract.base + contract.target;
  await act("refresh");
  const payBefore = p().cash, standingBefore = st().agents.filter((a) => a.id === contract.agentId)[0].standing;
  r = await act("claimContract");
  expect("claiming a finished contract pays and raises standing",
    !r.error && p().cash > payBefore && !st().contract &&
      st().agents.filter((a) => a.id === contract.agentId)[0].standing > standingBefore, r.error);

  // Houses: M15, Torn's 44 rows, and the module charges upkeep once a day.
  expect("the estate agent lists forty-four homes", w.RC.property.PROPERTIES.length === 44,
    w.RC.property.PROPERTIES.length);
  const homeBefore = { owned: p().owned, residence: p().residence, property: p().property };
  st().player.owned = [{ propertyId: "villa_fully", upgrades: [], upkeepOwed: 0, since: 0 }];
  st().player.residence = "villa_fully";
  st().player.property = "villa_fully";
  st().player.upkeepDay = 0;
  st().player.costAcc = 0;
  p().cash = 5000;
  const upBefore = p().cash;
  await act("refresh");
  expect("a day in the upgraded villa charges the row's 350 upkeep", p().cash === upBefore - 350,
    upBefore + " -> " + p().cash);
  st().player.owned = homeBefore.owned;
  st().player.residence = homeBefore.residence;
  st().player.property = homeBefore.property;

  // Items
  await act("buy", { id: "weed", qty: 2, source: "shop" });
  r = await act("useItem", { id: "weed" });
  expect("useItem (drug)", !r.error, r.error);
  // Armour is a category of its own again: a shell off a shelf, worn in the
  // suit slot, worth the rating printed on it. The armory's commissioned
  // pieces are armour of the same type, bought with coins instead of cash.
  p().cash = Math.max(p().cash, 200000);
  r = await act("buy", { id: "vest", qty: 1, source: "shop" });
  expect("armour is bought as its own category",
    !r.error && p().inventory.some((i) => i.id === "vest"), r.error);
  r = await act("equipItem", { id: "vest" });
  expect("and it equips into the suit slot", !r.error && p().equipped.armor === "vest",
    r.error || ("equipped " + p().equipped.armor));

  r = await act("sell", { id: "weed", qty: 1 });
  expect("sell", !r.error && r.result.cash > 0, r.error);

  // Energy from drugs stacks past the property's ceiling and stays there.
  // Xanax is imported, so no counter in the city carries it any more.
  const carriers = Object.keys(st().shopView).filter((k) => st().shopView[k].xanax);
  expect("no city shop stocks xanax", carriers.length === 0, carriers.join(", ") || "none");
  expect("xanax is a 150,000 import", w.__rift.mercenary.price("xanax") >= 150000,
    String(w.__rift.mercenary.price("xanax")));
  if (!p().inventory.some((i) => i.id === "xanax")) p().inventory.push({ id: "xanax", qty: 3 });
  p().energy = 140; p().happiness = 0; p().consumeAt = {}; p().addiction = {};
  r = await act("useItem", { id: "xanax" });
  expect("drug energy stacks above the bar", !r.error && p().energy > 140, r.error || p().energy + " energy");
  // systems/items.js (M6) carries Torn's Xanax numbers: +250 energy, +75 happy.
  expect("xanax gives 250 energy", p().energy === 390, p().energy + " energy");
  expect("xanax gives 75 happiness", p().happiness === 75, p().happiness + " happiness");

  // A consumable that cannot move any meter is refused, never eaten.
  p().inventory.push({ id: "xanax", qty: 2 });
  p().energy = 1500;
  p().happiness = 99999;
  r = await act("useItem", { id: "xanax" });
  expect("a pill is refused at both caps", !!r.error && /^Max cap hit/.test(r.error), r.error || "no error");
  const heldPills = p().inventory.find((i) => i.id === "xanax");
  expect("the refused pill is still in the bag", !!heldPills && heldPills.qty === 2,
    heldPills ? heldPills.qty + " left" : "gone");
  p().energy = 0; p().consumeAt = {}; p().addiction = {}; p().activeDrugs = {};
  r = await act("useItem", { id: "xanax" });
  expect("the same pill works once energy has room", !r.error && p().energy === 250,
    r.error || (p().energy + " energy"));
  p().energy = 2000; p().consumeAt = {};
  await act("buy", { id: "weed", qty: 1, source: "shop" });
  expect("stacked energy is capped at 1,000", p().energy === 1000, p().energy + " energy");

  // Shops keep a finite shelf that refills on the clock.
  const shelf = (shop, id) => st().shopView[shop][id];
  expect("the medical counter starts full", shelf("Medical", "morphine").have === 15,
    JSON.stringify(shelf("Medical", "morphine")));
  p().cash = 1000000;
  r = await act("buy", { id: "morphine", qty: 15, source: "shop", shop: "Medical" });
  expect("buying empties the shelf", !r.error && shelf("Medical", "morphine").have === 0,
    r.error || JSON.stringify(shelf("Medical", "morphine")));
  r = await act("buy", { id: "morphine", qty: 1, source: "shop", shop: "Medical" });
  expect("an empty shelf refuses the sale", !!r.error && /is sold out/.test(r.error), r.error || "sold anyway");
  expect("a sold-out shelf says when it restocks", /next one in \d+m/i.test(r.error || ""), r.error);
  // The Swiss table is a shipment a day, not a trickle: a hundred land at the
  // turn of the day and the last one is the last one until tomorrow.
  const dest = (id) => w.__rift.mercenary.dest(id);
  expect("Switzerland lands a hundred xanax a day", dest("xanax").have === 100,
    JSON.stringify(dest("xanax")));
  st().destStock.xanax.qty = 0;
  expect("an empty day sells nothing", dest("xanax").have === 0, JSON.stringify(dest("xanax")));
  // The table turns at midnight, so the wait is however long is left of today.
  // The old floor of an hour failed whenever the suite ran in the last hour of
  // the day, which sits inside midnight's own window and is not a bug.
  const untilMidnight = 24 * 3600000 - (Date.now() % (24 * 3600000));
  expect("and says the wait is until tomorrow",
    dest("xanax").nextMs > 0 && Math.abs(dest("xanax").nextMs - untilMidnight) < 5 * 60000,
    dest("xanax").nextMs + "ms, midnight in " + untilMidnight + "ms");
  st().destStock.xanax.at -= 24 * 3600000;
  expect("the next day restocks the table", dest("xanax").have === 100,
    JSON.stringify(dest("xanax")));
  p().travel = { phase: "abroad", dest: "switzerland", bag: [], endsAt: 0 };
  p().cash = 50000000;
  r = await act("buy", { id: "xanax", qty: 15, source: "abroad" });
  expect("the Swiss counter sells xanax", !r.error, r.error);
  expect("and fifteen come off the hundred", dest("xanax").have === 85, JSON.stringify(dest("xanax")));
  delete p().travel;
  st().shopAt -= 6 * 60000;
  await act("refresh");
  expect("six minutes puts a unit back on the shelf", shelf("Medical", "morphine").have === 1,
    JSON.stringify(shelf("Medical", "morphine")));
  st().shopAt -= 3 * 3600000;
  await act("refresh");
  expect("the shelf refills to its cap", shelf("Medical", "morphine").have === 15,
    JSON.stringify(shelf("Medical", "morphine")));
  p().cash = 1000000;

  // Market
  await act("buy", { id: "sfak", qty: 3, source: "shop" });
  r = await act("listItem", { id: "sfak", qty: 2, price: 900 });
  expect("listItem", !r.error, r.error);
  const mine = st().listings.find((l) => l.mine);
  expect("listing is visible as mine", !!mine);
  r = await act("cancelListing", { listingId: mine.listingId });
  expect("cancelListing returns items", !r.error && p().inventory.some((i) => i.id === "sfak"), r.error);
  const npcListing = st().listings.find((l) => !l.mine);
  const cashBefore = p().cash;
  r = await act("buyListing", { listingId: npcListing.listingId, qty: 1 });
  expect("buyListing", !r.error && p().cash < cashBefore, r.error);

  // Jail
  p().jailUntil = Date.now() + 10 * 60000;
  p().cash = 1000000;
  r = await act("bail");
  expect("bail clears jail", !r.error && p().jailUntil === 0, r.error);

  // Busting: a prisoner with most of a sentence left needs a thief who has
  // done the work, so hand the character the top of the skill first.
  p().bustUntil = 0;
  p().skills.bust = 1050;
  p().nerve = 20;
  const prisoner = st().prisoners[0];
  const bustNerveBefore = p().nerve;
  r = await act("bust", { prisonerId: prisoner.id });
  expect("bust resolves", !r.error && typeof r.result.success === "boolean", r.error);
  expect("and a bust costs five nerve whether it works or not",
    p().nerve === bustNerveBefore - 5, "nerve " + p().nerve);

  // Paying somebody else's bail: the price rides the sentence, from the two-hour
  // floor to the day-long ceiling, and the prisoner walks without a roll.
  const nowMs = Date.now();
  const shortStay = { id: "short", name: "Short Stay", level: 2, reward: 500, since: nowMs, until: nowMs + 120 * 60000 };
  const longStay = { id: "long", name: "Long Stay", level: 9, reward: 900, since: nowMs, until: nowMs + 1440 * 60000 };
  st().prisoners = [shortStay, longStay].concat(st().prisoners);
  p().jailUntil = 0;
  p().hospitalUntil = 0;
  p().cash = 5000000;
  const walletBeforeBail = p().cash;
  r = await act("bailOut", { prisonerId: "short" });
  expect("a two-hour sentence bails for a hundred and fifty grand",
    !r.error && r.result.cash === 150000 && p().cash === walletBeforeBail - 150000,
    r.error || "cost " + (r.result && r.result.cash));
  expect("and the prisoner walks out", st().prisoners.every((x) => x.id !== "short"));
  const walletBeforeLong = p().cash;
  r = await act("bailOut", { prisonerId: "long" });
  expect("a day-long sentence bails for one and a half million",
    !r.error && r.result.cash === 1500000 && p().cash === walletBeforeLong - 1500000,
    r.error || "cost " + (r.result && r.result.cash));
  // The price is cash a minute on the same frames as the clock, so a prisoner
  // halfway through a day costs less than one just booked.
  const midStay = { id: "mid", name: "Mid Stay", level: 6, reward: 800, since: nowMs - 720 * 60000, until: nowMs + 720 * 60000 };
  const freshDay = { id: "freshday", name: "Fresh Day", level: 6, reward: 800, since: nowMs, until: nowMs + 1440 * 60000 };
  expect("twelve hours left bails for about three quarters of a million",
    w.__rift.skills.bust.bail(midStay) > 760000 && w.__rift.skills.bust.bail(midStay) < 767000,
    String(w.__rift.skills.bust.bail(midStay)));
  expect("and time served makes a bail cheaper than a fresh booking",
    w.__rift.skills.bust.bail(midStay) < w.__rift.skills.bust.bail(freshDay),
    w.__rift.skills.bust.bail(midStay) + " vs " + w.__rift.skills.bust.bail(freshDay));

  p().cash = 100000;
  p().prisoners = undefined;
  const pen = { id: "pen", name: "Penniless Test", level: 4, reward: 700, since: nowMs, until: nowMs + 300 * 60000 };
  st().prisoners = [pen].concat(st().prisoners);
  r = await act("bailOut", { prisonerId: "pen" });
  expect("and a short wallet cannot buy a release",
    !!r.error && st().prisoners.some((x) => x.id === "pen"), r.error || "bailed anyway");
  st().prisoners = st().prisoners.filter((x) => x.id !== "pen");
  p().cash = 1000000;

  // A prisoner whose sentence ran out is a released prisoner: the name comes
  // off the jail list and a new face fills the cell.
  st().prisoners = [{ id: "gone", name: "Released Already", level: 3, reward: 400, since: Date.now() - 7200000, until: Date.now() - 60000 }];
  r = await act("grantLevel");
  expect("an expired prisoner is taken off the jail list",
    !r.error && st().prisoners.every((x) => x.id !== "gone" && x.name !== "Released Already"),
    r.error || st().prisoners.map((x) => x.name).join(", "));
  expect("and the cells are filled again", st().prisoners.length === 4, String(st().prisoners.length));
  expect("with nobody already released on it",
    st().prisoners.every((x) => x.until > Date.now()), st().prisoners.map((x) => Math.round((x.until - Date.now()) / 60000)).join(", "));

  // The test button on the header steps the bust skill one level at a time.
  p().skills.bust = 0;
  r = await act("grantBust");
  expect("the +1 Bust button buys a level", !r.error && w.__rift.skills.bust.level() === 1,
    r.error || "level " + w.__rift.skills.bust.level());
  r = await act("grantBust");
  expect("and again", !r.error && w.__rift.skills.bust.level() === 2,
    r.error || "level " + w.__rift.skills.bust.level());
  p().skills.bust = 0;
  // The header carries a +1 Revive button beside +1 Bust, and it stops at thirty.
  p().skills.revive = 0;
  r = await act("grantRevive");
  expect("the +1 Revive button buys a level", !r.error && w.__rift.revive.level() === 1,
    r.error || "level " + w.__rift.revive.level());
  r = await act("grantRevive");
  expect("and again", !r.error && w.__rift.revive.level() === 2,
    r.error || "level " + w.__rift.revive.level());
  p().skills.revive = 1e9;
  r = await act("grantRevive");
  expect("but not past level thirty", !!r.error && w.__rift.revive.level() === 30,
    r.error || "level " + w.__rift.revive.level());
  // A revive level is dear, and dearer the higher it gets.
  expect("a revive level costs three points to start with",
    w.__rift.revive.cost(1) === 3 && w.__rift.revive.cost(5) === 3,
    "levels 1 and 5 cost " + w.__rift.revive.cost(1) + " and " + w.__rift.revive.cost(5));
  expect("and six apiece from level six on",
    w.__rift.revive.cost(6) === 6 && w.__rift.revive.cost(10) === 6,
    "levels 6 and 10 cost " + w.__rift.revive.cost(6) + " and " + w.__rift.revive.cost(10));
  expect("so climbing from four to six takes nine revives, not four",
    w.__rift.revive.total(6) - w.__rift.revive.total(4) === 9,
    (w.__rift.revive.total(6) - w.__rift.revive.total(4)) + " revives");
  expect("and the whole thirty-level ladder is long",
    w.__rift.revive.total(30) === 315 && w.__rift.revive.cost(30) === 18,
    w.__rift.revive.total(30) + " points, last level " + w.__rift.revive.cost(30));
  p().skills.revive = 0;

  // M13: crimes.js owns the odds. The bridge reports one row per module crime,
  // and every row is a percentage inside the module's own 10 to 90 band.
  const realRandom = w.Math.random;
  p().level = 40;
  const odds = w.__rift.crimeOdds();
  const crimeIds = w.RC.crimes.CRIMES.map((c) => c.id);
  expect("the odds bridge speaks for every module crime",
    Object.keys(odds).length === crimeIds.length && crimeIds.every((id) => odds[id] && typeof odds[id].chance === "number"),
    Object.keys(odds).length + " rows");
  expect("each odds row is a percentage inside the module's ten to ninety band",
    crimeIds.every((id) => odds[id].chance >= 10 && odds[id].chance <= 90),
    crimeIds.map((id) => odds[id].chance).join(", "));
  w.Math.random = realRandom;

  // The jail gate: three quarters of an hour of sentence per level, nothing in
  // the bank and a long sentence is out of reach.
  const bust = () => w.__rift.skills.bust.level();
  const bustPts = () => w.__rift.skills.bust.points();
  p().jailUntil = 0;
  p().bustUntil = 0;
  p().skills.bust = 0;
  const api = w.__rift.skills.bust;
  const ladder = api.table();
  expect("the ladder runs thirty levels from ten points to a thousand and fifty",
    ladder.length === 30 && ladder[0].points === 10 && ladder[4].points === 50 &&
    ladder[29].points === 1050 && ladder[29].minutes === 1440 && ladder[29].cost === 60,
    JSON.stringify(ladder[ladder.length - 1]));
  const longMinutes = Math.ceil(40);
  const farPrisoner = st().prisoners.find((x) => x.until - Date.now() > longMinutes * 60000) || st().prisoners[0];
  r = await act("bust", { prisonerId: farPrisoner.id });
  expect("a long sentence needs a bust level first", !!r.error && /^Level \d+ needed\.$/.test(r.error), r.error);
  const farNeed = api.need(farPrisoner);
  expect("and that level is three quarters of an hour apiece",
    farNeed === Math.min(30, Math.ceil(Math.ceil(Math.max(0, farPrisoner.until - Date.now()) / 60000) / 48)),
    "need " + farNeed);
  p().skills.bust = ladder[farNeed - 1].points;
  p().bustUntil = 0;
  w.Math.random = () => 0;
  const beforeBustPts = bustPts();
  r = await act("bust", { prisonerId: farPrisoner.id });
  expect("a successful bust never moves the skill",
    !r.error && r.result.success && bustPts() === beforeBustPts && bust() === farNeed,
    r.error || ("points " + bustPts() + ", level " + bust()));
  w.Math.random = realRandom;
  expect("and the bust odds sit at sixty percent halfway through a sentence",
    w.__rift.skills.bust.chance() === 60, String(w.__rift.skills.bust.chance()));

  // The clock decides the odds: a fresh arrest is the worst time to try, the
  // last few minutes the best, and a miss puts the buster inside as well.
  const now0 = Date.now();
  const fresh = { id: "fresh", name: "Fresh Face", level: 3, reward: 900, since: now0, until: now0 + 24 * 3600000 };
  const nearlyOut = { id: "out", name: "Nearly Out", level: 3, reward: 900, since: now0 - 24 * 3600000, until: now0 + 60000 };
  const api2 = w.__rift.skills.bust;
  expect("a fresh arrest gives the worst odds",
    api2.chance(fresh) === 45, String(api2.chance(fresh)));
  expect("and a prisoner about to walk gives the ceiling",
    api2.chance(nearlyOut) === 75, String(api2.chance(nearlyOut)));

  p().jailUntil = 0;
  p().hospitalUntil = 0;
  p().bustUntil = 0;
  p().nerve = 100;
  p().skills.bust = 1050;
  st().prisoners = [nearlyOut];
  w.Math.random = () => 0.999;
  const jailedBefore = p().stats.jailed;
  r = await act("bust", { prisonerId: "out" });
  expect("a failed bust leaves the prisoner inside and jails the buster",
    !r.error && r.result.success === false && p().jailUntil > Date.now() &&
    st().prisoners.some((x) => x.id === "out") && p().stats.jailed === jailedBefore + 1,
    r.error || ("jail " + Math.round((p().jailUntil - Date.now()) / 60000) + "m, prisoners " + st().prisoners.map((x) => x.name).join(", ")));
  expect("and the fall is half of what they still owed, an hour at the least",
    p().jailUntil - Date.now() <= 3600000 + 1000 && p().jailUntil - Date.now() > 1800000,
    String(Math.round((p().jailUntil - Date.now()) / 60000)) + "m");
  p().jailUntil = 0;
  w.Math.random = realRandom;

  // Missions
  st().mission.progress = 99;
  const idxBefore = st().mission.idx;
  r = await act("claimMission");
  expect("claimMission advances", !r.error && st().mission.idx === idxBefore + 1, r.error);

  // Travel
  p().travel = null;
  r = await act("startTravel", { id: "switzerland" });
  expect("startTravel", !r.error && !!p().travel, r.error);
  p().travel.phase = "abroad";
  p().travel.endsAt = 0;
  const bagCount = () => p().travel.bag.reduce((n, x) => n + x.qty, 0);
  r = await act("buy", { id: "ch_gold", qty: 1, source: "abroad" });
  expect("buy abroad fills the bag", !r.error && bagCount() === 1, r.error);
  const happyBefore = p().happiness;
  p().happiness = 100;
  r = await act("rehab");
  expect("rehab restores happiness", !r.error && p().happiness > 100, r.error);
  r = await act("returnHome");
  expect("returnHome books the flight", !r.error && p().travel.phase === "inbound", r.error);
  p().travel.endsAt = Date.now() - 1000;
  await act("refresh");
  expect("bag lands in inventory", !p().travel && p().inventory.some((i) => i.id === "ch_gold"));

  // Attack + refresh
  await act("refresh");
  expect("refresh repopulates targets", st().rivals.length === 6);
  p().energy = 100; p().hospitalUntil = 0;
  const target = st().rivals.find((x) => x.status === "ok");
  if (target) {
    r = await act("attack", { targetId: target.id });
    expect("attack returns a log", !r.error && Array.isArray(r.result.log) && r.result.log.length > 2, r.error);
  }

  // Losing a fight costs 15% of the cash in your pocket. Banked money is safe.
  await act("refresh");
  p().energy = 1000; p().hospitalUntil = 0; p().life = 100;
  p().battle.strength = 1; p().battle.speed = 1; p().battle.dexterity = 1; p().battle.defense = 1;
  p().cash = 100000;
  const mugTarget = st().rivals.find((x) => x.status === "ok");
  const targetCash = mugTarget.cash;
  const bankBefore = st().bank.balance;
  r = await act("attack", { targetId: mugTarget.id });
  expect("a hopeless fight is lost", !r.error && r.result.win === false, r.error || "win=" + (r.result && r.result.win));
  expect("losing costs 15% of the cash on hand",
    r.result.mugged === 15000 && p().cash === 85000, "mugged " + r.result.mugged + ", cash " + p().cash);
  expect("the bank balance is untouched", st().bank.balance === bankBefore, "balance " + st().bank.balance);
  expect("the winner pockets what they took",
    mugTarget.cash === targetCash + 15000, "carrying " + targetCash + " -> " + mugTarget.cash);
  expect("the fight log names what was taken",
    r.result.log.some((line) => /takes \$15,000 from your pocket/.test(line)), r.result.log.slice(-2).join(" | "));

  // The money follows them: the mugger stays on the street until it is won back.
  const holderId = mugTarget.id;
  await act("refresh");
  const holder = st().rivals.find((x) => x.id === holderId);
  expect("the mugger is still on the list after New targets", !!holder && holder.holds === 15000,
    holder ? "holds " + holder.holds : "gone");
  expect("New targets still fills the list", st().rivals.length === 6, "rivals " + st().rivals.length);

  p().energy = 1000; p().hospitalUntil = 0; p().life = 200;
  p().battle.strength = 9999; p().battle.speed = 999; p().battle.dexterity = 999; p().battle.defense = 999;
  const cashBeforeWin = p().cash;
  r = await act("attack", { targetId: holderId });
  expect("the mugger can be beaten and the pot taken",
    !r.error && r.result.win === true && p().cash === cashBeforeWin + r.result.cash,
    r.error || ("took " + (r.result && r.result.cash) + ", cash " + p().cash));
  expect("winning back cuts what they still hold",
    holder.holds === 15000 - r.result.cash, "holds " + holder.holds);


  // Revive: a free attempt on anybody in a bed. The odds rise with the skill and
  // with how little of the stay is left, and no combination passes seventy.
  p().hospitalUntil = 0;
  p().jailUntil = 0;
  p().travel = null;
  p().skills.revive = 0;
  const stay = (mins) => ({ id: "pat", status: "hospital", name: "Ward Test", level: 5, until: Date.now() + mins * 60000 });
  expect("a fresh medic has twenty percent on a full stay",
    w.__rift.revive.chance(stay(600)) === 20, String(w.__rift.revive.chance(stay(600))));
  p().skills.revive = 1e9;
  expect("thirty levels of revive is worth thirty more points",
    w.__rift.revive.level() === 30 && w.__rift.revive.chance(stay(600)) === 50,
    "level " + w.__rift.revive.level() + ", chance " + w.__rift.revive.chance(stay(600)));
  expect("an almost-out patient is the easiest save there is",
    w.__rift.revive.chance(stay(0)) === 70, String(w.__rift.revive.chance(stay(0))));
  // M14: the module's course rows carry no perks, so a finished degree adds
  // nothing to the odds any more; the skill and the clock alone set them.
  p().courses.push("bsc_med");
  expect("a finished degree adds no revive points any more",
    w.__rift.revive.chance(stay(600)) === 50, String(w.__rift.revive.chance(stay(600))));
  expect("and nothing pushes the roll past seventy",
    w.__rift.revive.chance(stay(0)) === 70, String(w.__rift.revive.chance(stay(0))));
  p().courses = p().courses.filter((c) => c !== "bsc_med");
  p().skills.revive = 1e9;
  expect("the skill stops at thirty levels", w.__rift.revive.level() === 30, "level " + w.__rift.revive.level());
  expect("and the points stop with it",
    w.__rift.revive.points() === 315 && w.__rift.revive.next() === 0,
    "points " + w.__rift.revive.points() + ", next " + w.__rift.revive.next());

  // There are faces in beds from the start, so the ward can be walked and tested.
  expect("the hospital has npcs laid up in it",
    st().rivals.filter((x) => x.status === "hospital").length >= 2,
    st().rivals.filter((x) => x.status === "hospital").length + " patients");

  // The roll itself: a success frees the patient and pays a point; a miss costs
  // the energy and no points, and shuts the ward for five minutes.
  const wardA = { id: "ward_a", name: "Ward Alpha", level: 5, status: "hospital", until: Date.now() + 5 * 3600000 };
  const wardB = { id: "ward_b", name: "Ward Beta", level: 5, status: "hospital", until: Date.now() + 5 * 3600000 };
  st().rivals.push(wardA, wardB);
  p().skills.revive = 0;
  p().reviveUntil = 0;
  p().energy = 400;
  const energyBeforeRevive = p().energy;
  w.Math.random = () => 0;
  r = await act("revive", { rivalId: "ward_a" });
  expect("a revive that lands sends them back to the street",
    !r.error && r.result.success === true && wardA.status === "ok" && wardA.until === 0,
    r.error || (wardA.status + " / " + wardA.until));
  expect("and pays a revive point for fifty energy",
    w.__rift.revive.points() === 1 && p().energy === energyBeforeRevive - 50,
    "points " + w.__rift.revive.points() + ", energy " + p().energy);
  expect("and the home screen's events say they came off the hospital",
    /^Revived Ward Alpha off the hospital\./.test((st().events[0] || {}).text || ""),
    (st().events[0] || {}).text);
  expect("but one point is not a level yet", w.__rift.revive.level() === 0,
    "level " + w.__rift.revive.level());
  w.Math.random = () => 0.999;
  r = await act("revive", { rivalId: "ward_b" });
  expect("a failed revive loses no points and leaves the patient put",
    !r.error && r.result.success === false && w.__rift.revive.points() === 1 && wardB.status === "hospital",
    r.error || ("points " + w.__rift.revive.points() + ", " + wardB.status));
  expect("while the energy is gone all the same",
    !r.error && p().energy === energyBeforeRevive - 100, r.error || ("energy " + p().energy));
  expect("the miss shuts the ward for five minutes",
    !r.error && r.result.cooldown > Date.now() + 4.5 * 60000 && w.__rift.revive.cooldown() > 4.5 * 60000,
    !r.error ? Math.round((r.result.cooldown - Date.now()) / 60000) + "m" : r.error);
  expect("and the log names the hospital for the miss too",
    /^Could not revive Ward Beta in the hospital\. 50 energy spent\.$/.test((st().events[0] || {}).text || ""),
    (st().events[0] || {}).text);
  r = await act("revive", { rivalId: "ward_a" });
  expect("a revive on cooldown never starts",
    !!r.error && /cooling off/.test(r.error), r.error);
  p().reviveUntil = 0;
  p().energy = 49;
  r = await act("revive", { rivalId: "ward_b" });
  expect("and a revive with less than fifty energy never starts",
    !!r.error && /50 energy/.test(r.error) && p().energy === 49, r.error || ("energy " + p().energy));
  p().energy = 400;
  r = await act("revive", { rivalId: "nobody" });
  expect("nobody who is not on the ward can be revived",
    !!r.error && /not on the ward/.test(r.error), r.error);

  // Whoever walks out of the ward stays out: reading the game again must not
  // carry the patient you just patched up back into a bed.
  w.__rift.reload();
  expect("the patient you brought back is on the street the next time you look",
    st().rivals.find((x) => x.id === "ward_a").status === "ok",
    st().rivals.find((x) => x.id === "ward_a").status);
  st().rivals.forEach((x) => { if (x.status === "hospital") { x.status = "ok"; x.until = 0; } });
  await act("rename", { name: "Test Subject" });
  w.__rift.reload();
  expect("and an emptied ward is not refilled the moment you look at it",
    st().rivals.filter((x) => x.status === "hospital").length === 0,
    st().rivals.filter((x) => x.status === "hospital").length + " carried in");
  p().wardSeedAt = 0;
  await act("rename", { name: "Test Subject" });
  w.__rift.reload();
  const refilled = st().rivals.filter((x) => x.status === "hospital");
  expect("an hour later the ward takes somebody new instead",
    refilled.length === 2, refilled.map((x) => x.name).join(", "));
  expect("never the one you patched up today",
    !refilled.some((x) => x.id === "ward_a"), refilled.map((x) => x.name).join(", "));

  // M17: the position's job points arrive once a day on the clock, not from a
  // timer in the shim, and the second shift waits for the next day.
  await act("reset");
  await act("rename", { name: "Test Subject" });
  for (let i = 0; i < 16; i++) await act("grantLevel");
  p().work = { manual: 2, intelligence: 2, endurance: 2 };
  await act("interview", { ladder: "army", answers: w.RC.jobs.questionsFor("army").map((q) => q.answer) });
  await act("takeJob", { ladder: "army" });
  const pointsStart = p().job.points;
  const payDayBefore = p().cash;
  p().costAcc = 0;
  st().lastTick = Date.now();
  p().job.lastShift = Date.now() - 25 * 60 * 60 * 1000;
  await act("refresh");
  expect("one shift adds the position's job points, not a timer's",
    p().job.points === pointsStart + 1, pointsStart + " -> " + p().job.points);
  p().job.lastShift = Date.now();
  await act("refresh");
  expect("the second shift waits for the next day",
    p().job.points === pointsStart + 1 && p().cash === payDayBefore + 125,
    "points " + p().job.points + ", cash " + (p().cash - payDayBefore));

  // County jail covers room and board: time inside neither bills rent nor
  // piles up a debt to collect the moment the player walks out.
  await act("reset");
  await act("rename", { name: "Test Subject" });
  p().level = 1;                       // living costs are $250 + $550 x level
  p().cash = 10000;
  st().bank.balance = 0;
  p().costAcc = 24 * 60 * 60 * 1000;   // a full day already owed
  p().jailUntil = Date.now() + 48 * 60 * 60 * 1000;
  await act("refresh");
  expect("a jailed player is not billed rent, and the day they banked is kept",
    p().cash === 10000 && p().costAcc === 24 * 60 * 60 * 1000,
    "cash " + p().cash + ", accrued " + p().costAcc);
  p().jailUntil = 0;
  await act("refresh");
  // 250 living + 550 for level 1, and nothing for upkeep: a fresh save lives
  // in the Shack, whose Torn upkeep is 0.
  expect("and the bill resumes the moment they walk out",
    p().cash === 9200, "cash " + p().cash + ", accrued " + p().costAcc);

  // A save that climbed the old two-point ladder keeps the level it earned.
  p().skills.revive = 12;
  delete p().reviveScale;
  await act("rename", { name: "Test Subject" });
  w.__rift.reload();
  expect("an old two-point save keeps the revive level it earned",
    w.__rift.revive.level() === 6 && w.__rift.revive.points() === w.__rift.revive.total(6),
    "level " + w.__rift.revive.level() + ", points " + w.__rift.revive.points());

  // The ward's Revive button carries the same odds the roll uses, and pressing
  // it really fires the action.
  const host = w.document.createElement("div");
  host.id = "rift-ward-page";
  w.document.body.appendChild(host);
  p().hospitalUntil = 0;
  p().jailUntil = 0;
  p().reviveUntil = 0;
  const uiPatient = st().rivals.find((x) => x.id === "ward_b") || st().rivals[0];
  uiPatient.status = "hospital";
  uiPatient.until = Date.now() + 30 * 60000;
  p().skills.revive = 1e9;
  await wait(1400);
  const reviveBtn = host.querySelector('[data-revive="' + uiPatient.id + '"]');
  expect("the ward gives every patient a Revive button",
    !!reviveBtn && reviveBtn.textContent.trim() === "Revive",
    reviveBtn ? reviveBtn.textContent : "no button");
  expect("and never prints the odds behind the button",
    !/Revive\s*\d+%/.test(host.textContent), host.textContent.slice(0, 160));
  w.Math.random = () => 0;
  if (reviveBtn) reviveBtn.click();
  await wait(500);
  expect("pressing it discharges the patient",
    !host.querySelector("#rift-ward-list").textContent.includes(uiPatient.name),
    host.querySelector("#rift-ward-list").textContent.slice(0, 120));
  expect("and the page holds patients and nothing else",
    !host.querySelector("#rift-revive-note") && !host.querySelector(".panel-head"),
    host.textContent.slice(0, 120));
  const bg = w.document.getElementById("rift-hospital-style");
  expect("the ward wears its own backdrop at a fifth opacity",
    !!bg && /hospital-bg\.webp/.test(bg.textContent) && /opacity:\.2/.test(bg.textContent),
    bg ? "style present" : "no style");
  expect("and the class that puts it up is on while the page is open",
    w.document.body.classList.contains("rf-hospital-open"),
    w.document.body.className);

  // A miss takes 50 energy and opens the failed screen with the clock on it.
  p().reviveUntil = 0;
  w.Math.random = () => 0.999;
  const missBtn = host.querySelector("[data-revive]");
  expect("there is still somebody in a bed to miss on", !!missBtn, missBtn ? missBtn.textContent : "none");
  if (missBtn) missBtn.click();
  await wait(600);
  const failScreen = w.document.getElementById("rift-revive-fail");
  expect("a miss opens the failed screen",
    !!failScreen && /Revive failed/.test(failScreen.textContent),
    failScreen ? failScreen.textContent.slice(0, 120) : "no screen");
  expect("with the five minute clock on it",
    !!failScreen && /[45]:[0-5]\d/.test(failScreen.textContent),
    failScreen ? (failScreen.textContent.match(/\d:\d\d/) || [""])[0] : "no clock");
  expect("and the ward buttons stay down while it runs",
    host.querySelectorAll("[data-revive]").length === 0 && /Cooling/.test(host.textContent),
    host.textContent.slice(0, 120));
  const closer = failScreen && failScreen.querySelector("[data-rift-close]");
  if (closer) closer.click();
  await wait(100);
  expect("closing the screen leaves the clock running",
    !w.document.getElementById("rift-revive-fail") && w.__rift.revive.cooldown() > 0,
    "cooldown " + Math.round(w.__rift.revive.cooldown() / 1000) + "s");

  // An empty ward is simply an empty page: no placeholder sentence any more.
  st().rivals.forEach((x) => { if (x.status === "hospital") { x.status = "ok"; x.until = 0; } });
  await wait(1300);
  const emptyBox = host.querySelector("#rift-ward-panel");
  expect("an empty ward shows no placeholder at all",
    !!emptyBox && emptyBox.style.display === "none" && !host.textContent.trim(),
    emptyBox ? "display " + emptyBox.style.display : "no panel");

  // Phase 4: points are one currency with a ledger, and every sink charges once.
  const ptsApi = w.__rift.points;
  p().jailUntil = 0; p().hospitalUntil = 0; p().travel = null;
  p().points = 0;
  p().pointsLog = [];
  const beforeLevel = p().level, beforePts = p().points;
  p().xp = 1e9;
  await act("refresh");
  const gainedPts = p().points - beforePts;
  const duePts = Math.floor(p().level / 5) - Math.floor(beforeLevel / 5);
  expect("levels pay a point every fifth level, through the module",
    gainedPts === duePts && gainedPts > 0, gainedPts + " points for " + duePts + " fifths");
  expect("and every point lands in the ledger",
    ptsApi.log().some((x) => x.dir === "in" && /^level /.test(x.why)) &&
    ptsApi.log().every((x) => (x.dir === "in" || x.dir === "out") && typeof x.n === "number"),
    JSON.stringify(ptsApi.log().slice(0, 2)));

  p().points = 40;
  p().energy = 0;
  p().refillDay = -1;
  r = await act("pointsRefill");
  expect("the energy refill costs 30 points and fills the bar",
    !r.error && p().points === 10 && p().energy > 0,
    r.error || (p().points + " points, " + p().energy + " energy"));
  r = await act("pointsRefill");
  expect("a second refill the same day is refused, with one charge logged",
    !!r.error && p().points === 10 &&
    ptsApi.log().filter((x) => x.dir === "out" && x.why === "energy refill").length === 1,
    r.error || "points " + p().points);

  p().points = 300; p().bazaar = false;
  r = await act("buyBazaar");
  expect("the bazaar costs 250 points",
    !r.error && p().points === 50 && p().bazaar === true, r.error || "points " + p().points);
  r = await act("buyBazaar");
  expect("and cannot be bought twice", !!r.error, r.error);

  /* The licence has one path: this verb forwards to systems/racing.js, so it
     needs a car first and charges the same 50 points. */
  p().points = 60; p().racingLicense = false;
  r = await act("buyRacingLicense");
  expect("the racing licence is not sold without a car",
    !!r.error && r.error.indexOf("car") !== -1 && p().points === 60 && !p().racingLicense,
    r.error || "points " + p().points);
  w.RC.racing.buyCar(st(), "bedford_racer");
  r = await act("buyRacingLicense");
  expect("the racing licence costs 50 points once a car is owned",
    !r.error && p().points === 10 && p().racingLicense === true && st().racing.license === true,
    r.error || "points " + p().points);
  p().points = 0;
  r = await act("buyRacingLicense");
  expect("the licence is bought once",
    !!r.error && p().points === 0, r.error);

  // The store's catalogue is empty until content lands, so the suite prices one
  // offer of its own to walk the delivery key.
  const offers = ptsApi.store.offers;
  offers.__test = { name: "Test Box", cost: 10, item: "beer", qty: 1 };
  p().points = 25;
  p().deliveries = {};
  const beerQty = () => p().inventory.reduce((n, x) => n + (x.id === "beer" ? x.qty : 0), 0);
  const beer0 = beerQty();
  r = await act("storeBuy", { offerId: "__test", formId: 2 });
  const twice = await act("storeBuy", { offerId: "__test", formId: 2 });
  expect("the store charges once and delivers once",
    !r.error && !!twice.error && p().points === 15 && beerQty() === beer0 + 1 &&
    ptsApi.log().filter((x) => x.why === "store __test").length === 1,
    r.error || twice.error || ("points " + p().points + ", beer " + (beerQty() - beer0)));
  r = await act("storeBuy", { offerId: "nope", formId: 0 });
  expect("an unknown offer is refused", !!r.error, r.error);
  delete offers.__test;

  /* M10: RC.points owns the prices, the key and the reset ladder. */
  const pts = w.RC.points;
  expect("points.js holds Torn's three point prices",
    pts.POINT_COST.refillEnergy === 30 && pts.POINT_COST.bazaar === 250 &&
    pts.POINT_COST.racingLicense === 50,
    [pts.POINT_COST.refillEnergy, pts.POINT_COST.bazaar, pts.POINT_COST.racingLicense].join("/"));
  expect("the merit reset climbs 500, 750, 1000 then 500 a step to 5000",
    pts.meritResetCost(0) === 500 && pts.meritResetCost(1) === 750 &&
    pts.meritResetCost(2) === 1000 && pts.meritResetCost(3) === 1500 &&
    pts.meritResetCost(20) === 5000,
    [0, 1, 2, 3, 20].map((n) => pts.meritResetCost(n)).join(","));
  const freshKey = "test:key:" + Date.now();
  st().deliveries = {};
  expect("one delivery key is spent once",
    pts.deliveryKey(st(), freshKey) === true && pts.deliveryKey(st(), freshKey) === false);

  // Phase 5: Torn's bail, the prison gym, the doctor's cooldown and the revive
  // penalty.
  p().jailUntil = Date.now() + 60 * 60000;
  p().level = 10;
  expect("bail is a hundred a minute per level", w.__rift.bailCost() === 60000,
    "$" + w.__rift.bailCost() + " for an hour at level 10");
  p().jailUntil = 0;

  p().jailUntil = Date.now() + 30 * 60000;
  p().hospitalUntil = 0; p().travel = null;
  p().energy = 100; p().happiness = 275;
  const trainBefore = p().stats.trains;
  r = await act("train", { stat: "strength" });
  expect("a prisoner can still train", !r.error && p().stats.trains === trainBefore + 1, r.error);
  r = await act("train", { stat: "dexterity" });
  expect("but not dexterity in a cell", !!r.error && /No room to move/.test(r.error), r.error);
  p().jailUntil = 0;

  p().hospitalUntil = Date.now() + 600 * 60000;
  p().medicalCooldown = 0;
  p().inventory.push({ id: "fak", qty: 4 });
  const hospitalBefore = p().hospitalUntil - Date.now();
  r = await act("useItem", { id: "fak" });
  const cut = (hospitalBefore - (p().hospitalUntil - Date.now())) / 60000;
  // Torn's kit takes 40 minutes off, exactly what the module's row says.
  expect("a first aid kit cuts the 40 minutes Torn publishes",
    !r.error && cut >= 39 && cut <= 41, r.error || (Math.round(cut) + " minutes cut"));
  // Torn's medical clock: 15 minutes a First Aid Kit, one timer for every kit,
  // and a 6 hour ceiling that shuts the ward until it falls back under.
  const kitAdd = Math.round((p().medicalCooldown - Date.now()) / 60000);
  expect("a first aid kit adds its 15 minutes to the medical cooldown",
    !r.error && kitAdd >= 14 && kitAdd <= 15, kitAdd + " minutes on the clock");
  p().life = 50;
  p().hospitalUntil = Date.now() + 600 * 60000;
  p().medicalCooldown = Date.now() + 5.9 * 3600000;
  r = await act("useItem", { id: "fak" });
  expect("a kit just under the 6 hour ceiling still works", !r.error, r.error);
  r = await act("useItem", { id: "fak" });
  expect("and the next one is refused over it",
    !!r.error && /doctor will not see you again/.test(r.error), r.error);
  p().hospitalUntil = 0; p().medicalCooldown = 0;

  const patient = { id: "rev_pat", name: "Repeat Patient", level: 5, status: "hospital", until: Date.now() + 120 * 60000 };
  p().skills.revive = 1e9;
  const cleanChance = w.__rift.revive.chance(patient);
  p().revivesOn = { rev_pat: { at: Date.now(), n: 3 } };
  expect("each revive of the same body takes eight points off the odds",
    w.__rift.revive.chance(patient) === cleanChance - 24,
    cleanChance + " -> " + w.__rift.revive.chance(patient));
  p().revivesOn = { rev_pat: { at: Date.now() - 25 * 3600000, n: 3 } };
  expect("and a day of quiet clears the penalty", w.__rift.revive.chance(patient) === cleanChance,
    String(w.__rift.revive.chance(patient)));
  p().revivesOn = {};

  const crimeRow = w.__rift.crimes()[0];
  p().crimeSkillBy[crimeRow.id] = 100;
  const withSkill = w.__rift.crimeChance(crimeRow);
  p().crimeSkillBy[crimeRow.id] = 0;
  const without = w.__rift.crimeChance(crimeRow);
  expect("crime skill raises the odds under the gap-share formula", withSkill > without,
    without + " -> " + withSkill);

  /* M9: RC.shops owns the counters, their shelves and the shelf view, and the
     bridge still answers for them. */
  const shops = w.RC.shops;
  expect("shops.js holds the fourteen counters", shops.SHOPS.length === 14,
    String(shops.SHOPS.length));
  expect("every counter has a district and the city lists 110 stocked items",
    shops.SHOPS.every((x) => !!x.district && Array.isArray(x.items)) &&
      shops.SHOPS.reduce((n, x) => n + x.items.length, 0) === 110);
  expect("a bare buy finds the counter that carries the item",
    shops.shopOf("beer").name === "Drugs" && shops.shopOf("smg").name === "Blackline Arms",
    (shops.shopOf("beer") || {}).name + "/" + (shops.shopOf("smg") || {}).name);
  const beerCfg = shops.stockFor("drug");
  expect("the drug shelf holds ten and refills one in ten minutes",
    beerCfg.cap === 10 && beerCfg.ms === 10 * 60000, beerCfg.cap + "/" + beerCfg.ms);
  st().shopStock = { Drugs: { beer: 0 } };
  st().shopAt = Date.now() - 25 * 60000;
  await act("refresh");
  expect("the shelf builds stock back while the clock runs",
    st().shopView.Drugs.beer.have >= 2 && st().shopView.Drugs.beer.have <= 3,
    String(st().shopView.Drugs.beer.have));
  expect("the view prints the cap and the wait for the next unit",
    st().shopView.Drugs.beer.cap === 10 && st().shopView.Drugs.beer.nextMs >= 0 && st().shopView.Drugs.beer.nextMs <= 600000,
    JSON.stringify(st().shopView.Drugs.beer));
  st().shopStock = { Drugs: { beer: 10 } };
  await act("refresh");
  expect("a full shelf waits for nothing", st().shopView.Drugs.beer.nextMs === 0);
  const beerCat = shops.catalogFor(shops.shopByName("Drugs"), shops.source);
  expect("a counter's catalog reads this city's item table",
    beerCat.some((x) => x.id === "beer" && x.name && x.type === "drug" && x.price > 0),
    beerCat.map((x) => x.id).join(","));
  expect("the market takes five percent and the pawn pays half",
    shops.MARKET_FEE === 0.05 && shops.PAWN_FLOOR === 0.5);
  expect("the bazaar costs 250 points and caps a buy at 10,000",
    shops.BAZAAR_COST === 250 && shops.BAZAAR_LIMIT === 10000);
  expect("the bridge still names an item and starts a buy",
    typeof w.__rift.itemIndex === "function" && w.__rift.itemIndex().beer === "beer" &&
    typeof w.__rift.buyItem === "function");
  /* The price engine stays with the shim by the owner's call: a buy still moves
     the price map and still costs the market price, not only the shelf. */
  st().shopStock = { Drugs: { beer: 10 } };
  st().market = undefined; st().prices = {};
  const purseBefore = p().cash;
  const bought = await act("buy", { id: "beer", qty: 5, source: "shop", shop: "Drugs" });
  expect("a buy charges the market price and moves the map",
    !bought.error && purseBefore - p().cash === bought.result.cost && st().prices.beer > 1,
    bought.error || ((purseBefore - p().cash) + " paid, x" + st().prices.beer));

  // ---- Issue #64: life heals 5% of maximum life and the hospital gate ------
  {
    p().hospitalUntil = 0; p().jailUntil = 0; p().travel = null;
    const nowL = Date.now();
    const cap1 = w.RC.util.maxLife(st());
    const start1 = Math.round(cap1 / 2);
    p().life = start1;
    w.RC.clock.regen(st(), 5 * 60000, nowL);
    const gain1 = p().life - start1;
    expect("life heals 5% of maximum life every 5 minutes",
      Math.abs(gain1 - cap1 * 0.05) < 0.02, gain1 + " of " + cap1);
    const levelBefore = p().level;
    p().level = levelBefore + 10;
    const cap2 = w.RC.util.maxLife(st());
    p().life = 100;
    p().lifeCap = cap2;
    w.RC.clock.regen(st(), 5 * 60000, nowL);
    const gain2 = p().life - 100;
    expect("the heal scales with maximum life",
      cap2 > cap1 && Math.abs(gain2 - cap2 * 0.05) < 0.02 && gain2 > gain1,
      gain1 + " -> " + gain2 + " (cap " + cap1 + " -> " + cap2 + ")");
    p().life = 10;
    p().hospitalUntil = nowL + 600000;
    w.RC.clock.regen(st(), 5 * 60000, nowL);
    expect("life does not heal in hospital", p().life === 10, String(p().life));
    p().level = levelBefore;

    expect("the dead busy gate is removed",
      typeof w.RC.actions.busy === "undefined" && typeof st().busyUntil === "undefined");
    p().hospitalUntil = nowL + 3600000;
    const closed = [];
    Object.keys(w.RC.actions.HOSPITAL_AREAS).forEach((area) => {
      w.RC.actions.HOSPITAL_AREAS[area].forEach((name) => closed.push(name));
    });
    const leaks = [];
    for (const name of closed) {
      const rr = await act(name, {});
      const area = w.RC.actions.HOSPITAL_AREAS && Object.keys(w.RC.actions.HOSPITAL_AREAS)
        .find((a) => w.RC.actions.HOSPITAL_AREAS[a].indexOf(name) >= 0);
      const want = area === "racing" || area === "travelAgency" ? w.RC.actions.HOSPITAL_PAGE_MESSAGE : w.RC.actions.HOSPITAL_MESSAGE;
      if (rr.error !== want) leaks.push(name + " -> " + (rr.error || "ok"));
    }
    expect("every closed-area action refuses in hospital with Torn's wording",
      closed.length >= 30 && leaks.length === 0, leaks.slice(0, 4).join("; ") || (closed.length + " actions"));
    expect("Racing and Travel refuse with the page sentence",
      w.RC.actions.hospitalBlocked(st(), "race") === "This page is not available while in hospital." &&
      w.RC.actions.hospitalBlocked(st(), "fly") === "This page is not available while in hospital." &&
      w.RC.actions.hospitalBlocked(st(), "bankDeposit") === "This area is unavailable while you're in hospital.");
    const openNames = ["use", "buy", "list", "pawn", "bazaarList", "enroll", "hospitalUse", "hospitalRevive", "hospitalEarlyDischarge", "placeBuy"];
    const blockedOpen = openNames.filter((n) => w.RC.actions.hospitalBlocked(st(), n) !== null);
    expect("the open areas are not in the hospital gate", blockedOpen.length === 0, blockedOpen.join(","));
    const marketBefore = p().cash;
    const buyInHospital = await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Drugs" });
    expect("Item Market buying still works from a hospital bed",
      !buyInHospital.error && p().cash < marketBefore,
      buyInHospital.error || ("cash " + marketBefore + " -> " + p().cash));
    p().hospitalUntil = nowL + 3600000;
    p().cash = Math.max(p().cash, 100000000);
    p().education = null;
    const course = w.RC.education.COURSES.find((x) => (p().courses || []).indexOf(x.id) === -1);
    const enrolled = course ? await act("enroll", { id: course.id }) : { error: "no course" };
    expect("Education still enrols from a hospital bed", !enrolled.error, enrolled.error || (course && course.id));
    p().hospitalUntil = nowL + 3600000;
    p().medicalCooldown = 0;
    p().inventory.push({ id: "fak", qty: 1 });
    const used = await act("use", { id: "fak", item: "fak" });
    expect("Items still work from a hospital bed", !used.error, used.error);
    p().hospitalUntil = nowL + 3600000;
    const discharged = await act("hospitalEarlyDischarge");
    expect("the Hospital list still works from a hospital bed",
      !discharged.error && !(p().hospitalUntil > Date.now()), discharged.error || String(p().hospitalUntil));
    p().education = null;
    p().hospitalUntil = 0;
  }

  // Issue #71 part 2: the gym refuses with the one hospital area sentence.
  {
    const st = w.__rift.state;
    st.player.hospitalUntil = Date.now() + 3600000;
    const msg = w.RC.actions.hospitalBlocked(st, "train");
    expect("the gym refuses with the area sentence in hospital",
      msg === w.RC.actions.HOSPITAL_MESSAGE && msg === "This area is unavailable while you're in hospital.", msg);
    st.player.hospitalUntil = 0;
    expect("the gym gate is open out of hospital", w.RC.actions.hospitalBlocked(st, "train") === null,
      String(w.RC.actions.hospitalBlocked(st, "train")));
  }

  // Issue #71: the gym EXP reader answers with a percentage.
  {
    const p0 = w.RC.save.newGame();
    p0.player.gymExp = 50;
    const g = w.RC.gym.exp(p0);
    expect("RC.gym.exp returns gymExp, nextGym, expNeeded and pct",
      typeof g === "object" && g.gymExp === 50 && typeof g.pct === "number" && typeof g.expNeeded === "number" && g.nextGym != null,
      JSON.stringify(g));
  }

  // Issue #95: every successful verb answers with a player sentence, and the
  // measured presses name the figure that moved.
  {
    const noReply = w.RC.actions.list().filter((name) => !w.RC.actions.replyLines(name, {}, {}, st()).length);
    expect("every registered verb has a player sentence", noReply.length === 0, noReply.join(", "));
    await act("reset");
    await act("rename", { name: "Test Subject" });
    for (let i = 0; i < 16; i++) await act("grantLevel");
    await act("grantCash");
    p().energy = 100; p().happiness = 300;
    r = await act("train", { stat: "strength" });
    expect("train names the gym, stat gain, energy and happiness",
      !r.error && Array.isArray(r.result.lines) && /Premier Fitness/.test(r.result.lines[0]) &&
        /Strength \+\d+/.test(r.result.lines[0]) && /Energy -5/.test(r.result.lines[0]) &&
        /happiness -\d+/.test(r.result.lines[0]), r.error || (r.result && r.result.lines && r.result.lines[0]));
    const cashText = () => "$" + Math.round(p().cash).toLocaleString("en-US");
    p().cash = 200000;
    r = await act("buyProperty", { id: "trailer" });
    expect("buyProperty names the Trailer and its price",
      !r.error && r.result.lines && /Trailer/.test(r.result.lines[0]) && /\$5,000/.test(r.result.lines[0]),
      r.error || (r.result && r.result.lines && r.result.lines[0]));
    expect("buyProperty ends with the balance the save holds",
      !r.error && r.result.lines && r.result.lines[0].endsWith("You now have " + cashText() + "."),
      r.error || (r.result && r.result.lines && r.result.lines[0]) || "cash " + p().cash);
    p().inventory.push({ id: "knife", qty: 1 });
    r = await act("pawn", { item: "knife", qty: 1 });
    expect("pawn names the item and the amount",
      !r.error && r.result.lines && /Switchblade/.test(r.result.lines[0]) && /\$175/.test(r.result.lines[0]),
      r.error || (r.result && r.result.lines && r.result.lines[0]));
    expect("pawn ends with the balance the save holds",
      !r.error && r.result.lines && /You now have \$[\d,]+\.$/.test(r.result.lines[0]) &&
        r.result.lines[0].endsWith("You now have " + cashText() + "."),
      r.error || (r.result && r.result.lines && r.result.lines[0]) || "cash " + p().cash);
    p().cash = 100000;
    r = await act("buy", { id: "weed", qty: 1, source: "shop" });
    expect("buy ends with the balance the save holds",
      !r.error && r.result.lines && r.result.lines[0].endsWith("You now have " + cashText() + "."),
      r.error || (r.result && r.result.lines && r.result.lines[0]) || "cash " + p().cash);
    for (const name of ["friendRemove", "enemyRemove", "inviteClaim"]) {
      r = await act(name, {});
      expect(name + " without a name asks for a player",
        !!r.error && r.error === "Pick a player first." && !/undefined/.test(r.error),
        r.error || "no error");
    }
    p().travel = null; p().cash = 200000;
    r = await act("fly", { to: "mexico_ciudad_juarez", speed: "standard" });
    expect("fly names the destination, fare and minutes",
      !r.error && r.result.lines && /Mexico: Ciudad Juárez/.test(r.result.lines[0]) &&
        /\$6,500/.test(r.result.lines[0]) && /2[45] minutes/.test(r.result.lines[0]),
      r.error || (r.result && r.result.lines && r.result.lines[0]));
    expect("fly ends with the balance the save holds",
      !r.error && r.result.lines && r.result.lines[0].endsWith("You now have " + cashText() + "."),
      r.error || (r.result && r.result.lines && r.result.lines[0]) || "cash " + p().cash);
    p().inventory.push({ id: "fak", qty: 1 }); p().life = 50; p().hospitalUntil = 0; p().medicalCooldown = 0;
    r = await act("use", { id: "fak" });
    expect("using a first aid kit names the life restored",
      !r.error && r.result.lines && /First Aid Kit/.test(r.result.lines[0]) && /restored \d+ life/.test(r.result.lines[0]),
      r.error || (r.result && r.result.lines && r.result.lines[0]));
    p().jailUntil = Date.now() + 3600000; p().cash = 1000000;
    r = await act("jailBail", {});
    expect("paying bail names the amount",
      !r.error && r.result.lines && /\$\d[\d,]*/.test(r.result.lines[0]),
      r.error || (r.result && r.result.lines && r.result.lines[0]));

    // Issue #95 follow-up: a two-line crime reply still ends with the balance.
    const cs = w.RC.save.newGame();
    cs.player.nerve = 100; cs.player.cash = 5000;
    const crime = w.RC.crimes.crimeById("graffiti");
    const sub = w.RC.crimes.subcrimeFor(crime, 0);
    const low = w.RC.crimes.critFailChance(cs), high = w.RC.crimes.successChance(cs, crime, sub);
    const realRnd = w.RC.env.rnd;
    w.RC.env.rnd = () => (low + high) / 2;
    let cr;
    try { cr = w.RC.actions.apply(cs, { a: "crime", crime: "graffiti", sub: 0 }); }
    finally { w.RC.env.rnd = realRnd; }
    expect("a multi-line crime reply still ends with the save balance",
      cr && cr.ok === true && Array.isArray(cr.lines) && cr.lines.length >= 2 &&
        cr.lines[cr.lines.length - 1].endsWith("You now have $" + Math.round(cs.player.cash).toLocaleString("en-US") + "."),
      cr && JSON.stringify(cr.lines));
  }

  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " actions passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
