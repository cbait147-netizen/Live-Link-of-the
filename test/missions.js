/* M16: Duke's contracts. This file checks the 87 published contracts here (88
   on the page; issue #65 removed Field Trip, which pointed at the casino), the base
   pay and its Easy-to-Expert multiplier, the three or five slots, the four
   contracts that open a difficulty, and the six-slot Mission shop. */
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
w.scrollTo = () => {};

require(path.join(root, "test", "load"))(w);

const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const save = () => w.RC.save;
const missions = () => w.RC.missions;
const util = w.RC.util;

function refuses(fn) {
  try { fn(); return null; } catch (e) { return e; }
}

// ---- 1. the contract list ---------------------------------------------------
const list = missions().CONTRACTS;
expect("the list carries 87 contracts", list.length === 87, String(list.length));
const ids = new Set(list.map(c => c.id));
expect("every contract id is unique", ids.size === list.length, ids.size + " ids");
expect("every contract has id, name, objective and note",
  list.every(c => c.id && c.name && c.objective && c.note));
const jumping = missions().contractById("get_things_jumping");
const motivator = missions().contractById("motivator");
expect("Get Things Jumping is on the list with its published objective",
  !!jumping && /^Cause 2k, 8k, 10k, 40k, 50k dmg/.test(jumping.objective));
expect("Motivator is on the list with its published objective",
  !!motivator && motivator.objective === "Lose or stalemate to 1 Named Player");
const meeting = missions().contractById("meeting_the_challenge");
expect("Meeting the Challenge no longer carries the Motivator objective",
  !/Lose or stalemate/.test(meeting.note) && !/Objective:/.test(meeting.note));

// ---- 7. the slots -----------------------------------------------------------
const s7 = save().newGame();
expect("a new player holds 3 slots", missions().dukeSlots(s7) === 3);
s7.player.company = { type: "logistics_management", stars: 3 };
expect("Logistics Management at 3 stars gives 5 slots", missions().dukeSlots(s7) === 5);
s7.player.company = { type: "logistics_management" };
expect("a Logistics Management company without stars counts as 3 and gives 5",
  missions().dukeSlots(s7) === 5);
s7.player.company = { type: "logistics_management", stars: 2 };
expect("2 stars stays at 3 slots", missions().dukeSlots(s7) === 3);
s7.player.company = { type: "pub", stars: 5 };
expect("another company type stays at 3 slots", missions().dukeSlots(s7) === 3);

// ---- 4. the contracts held at once -----------------------------------------
const s4 = save().newGame();
missions().accept(s4, "Duke", "against_the_odds");
missions().accept(s4, "Duke", "undercutters");
missions().accept(s4, "Duke", "graffiti");
const fourth = refuses(() => missions().accept(s4, "Duke", "bounty_on_the_mutiny"));
expect("a fourth contract is refused", !!fourth && fourth.name === "Fail", fourth && fourth.message);
expect("the held contracts are a list", Array.isArray(s4.player.mission) && s4.player.mission.length === 3);
s4.player.company = { type: "logistics_management", stars: 3 };
missions().accept(s4, "Duke", "bounty_on_the_mutiny");
missions().accept(s4, "Duke", "double_jeopardy");
const sixth = refuses(() => missions().accept(s4, "Duke", "fireworks"));
expect("five are allowed in the company and the sixth is refused",
  s4.player.mission.length === 5 && !!sixth, String(s4.player.mission.length));

// ---- 2 and 3. credits and cash --------------------------------------------
expect("the credit multiplier runs 1 to 5",
  JSON.stringify(missions().CREDITS_FOR) === "[1,2,3,4,5]", JSON.stringify(missions().CREDITS_FOR));
expect("the cash multiplier runs 1 to 16",
  JSON.stringify(missions().MONEY_FOR) === "[1,5,8,12,16]", JSON.stringify(missions().MONEY_FOR));
expect("Against the Odds is 9 credits and 5500 cash",
  missions().payOf("against_the_odds").credits === 9 && missions().payOf("against_the_odds").money === 5500);
expect("Motivator takes the default pay",
  missions().payOf("motivator").credits === missions().DEFAULT_PAY.credits &&
  missions().payOf("motivator").money === missions().DEFAULT_PAY.money);

function payRun(id, level) {
  const s = save().newGame();
  s.player.missionsUnlocked = [true, true, true, true, true];
  const before = { credits: s.player.credits || 0, cash: s.player.cash };
  missions().accept(s, "Duke", id);
  s.player.mission[0].level = level;
  missions().complete(s, false);
  const out = missions().complete(s, true);
  return { s, out, gainCredits: (s.player.credits || 0) - before.credits, gainCash: s.player.cash - before.cash };
}
const easy = payRun("against_the_odds", 0);
expect("Easy pays the base: 9 credits and 5500 cash",
  easy.out.credits === 9 && easy.gainCash === 5500 && easy.gainCredits === 9,
  easy.out.credits + " credits, $" + easy.gainCash);
const expert = payRun("against_the_odds", 4);
expect("Expert pays 5x the credits and 16x the cash",
  expert.out.credits === 45 && expert.gainCash === 88000 && expert.gainCredits === 45,
  expert.out.credits + " credits, $" + expert.gainCash);
expect("the contract leaves the list once claimed", expert.s.player.mission.length === 0);

// Every level, not just the two ends: credits x [1,2,3,4,5] and cash x [1,5,8,12,16].
const LEVELS = ["Easy", "Medium", "Hard", "Very hard", "Expert"];
for (let level = 0; level < 5; level++) {
  const run = payRun("against_the_odds", level);
  const wantCredits = 9 * missions().CREDITS_FOR[level];
  const wantCash = 5500 * missions().MONEY_FOR[level];
  expect(LEVELS[level] + " pays " + wantCredits + " credits and $" + wantCash,
    run.out.credits === wantCredits && run.gainCredits === wantCredits && run.gainCash === wantCash,
    run.out.credits + " credits, $" + run.gainCash);
}
expect("Expert credits are 5x Easy and Expert cash is 16x Easy",
  9 * missions().CREDITS_FOR[4] === 45 && 5500 * missions().MONEY_FOR[4] === 88000);
expect("the cash multiplier rises at every level",
  missions().MONEY_FOR.every((m, i, a) => i === 0 || m > a[i - 1]), JSON.stringify(missions().MONEY_FOR));
const unpaid = save().newGame();
missions().accept(unpaid, "Duke", "graffiti");
const early = refuses(() => missions().complete(unpaid, true));
expect("a contract that is not done pays nothing", !!early && early.name === "Fail", early && early.message);

// ---- 5. the unlock contracts ----------------------------------------------
function unlockRun(id) {
  const s = save().newGame();
  const before = missions().difficultyOf(s, "Duke");
  missions().accept(s, "Duke", id);
  missions().complete(s, false);
  const out = missions().complete(s, true);
  return { s, before, after: missions().difficultyOf(s, "Duke"), out };
}
const medium = unlockRun("three_peat");
expect("Three-Peat opens Medium", medium.before === 0 && medium.after === 1, medium.before + " -> " + medium.after);
const hard = unlockRun("hobgoblin");
expect("Hobgoblin opens Hard", hard.after === 2, String(hard.after));
const veryHard = unlockRun("cut_them_down_to_size");
expect("Cut Them Down to Size opens Very hard", veryHard.after === 3, String(veryHard.after));
const expertUnlock = unlockRun("bring_it");
expect("Bring It! opens Expert", expertUnlock.after === 4, String(expertUnlock.after));
expect("a normal contract opens nothing",
  unlockRun("against_the_odds").after === 0);
const offered = save().newGame();
offered.player.missionsUnlocked = [true, true, false, false, false];
expect("a new contract is offered at the highest opened level",
  missions().accept(offered, "Duke", "graffiti").difficulty === "Medium");

// ---- 6. the Mission shop ---------------------------------------------------
const s6 = save().newGame();
const rows = missions().refreshRewards(s6);
expect("six rewards are on offer", rows.length === 6, String(rows.length));
expect("every slot names an item, a quantity and a credit price",
  rows.every(r => r.item && r.qty > 0 && r.price > 0),
  rows.map(r => r.item + " x" + r.qty + " @" + r.price).join(", "));
const catalogIds = missions().REWARD_CATALOG.map(r => r.item);
const known = id => !!w.RC.items.itemById(id) || !!(w.RC.gear.weaponById(id) || w.RC.gear.armorById(id));
expect("every catalog item exists in the item or gear list", catalogIds.every(known),
  catalogIds.filter(id => !known(id)).join(", ") || "all known");

s6.player.credits = 1000000;
const slot0 = rows[0];
const boughtItem = slot0.item, boughtQty = slot0.qty, boughtPrice = slot0.price;
const beforeItem = w.RC.items.invCount(s6, boughtItem);
const buy = missions().buyReward(s6, 0);
expect("buying a reward charges its price in credits",
  s6.player.credits === 1000000 - boughtPrice, String(s6.player.credits));
expect("buying a reward puts the item in the bag",
  w.RC.items.invCount(s6, boughtItem) > beforeItem,
  beforeItem + " -> " + w.RC.items.invCount(s6, boughtItem));
expect("the bought slot is replaced with another offer",
  !!slot0.item && slot0.qty > 0 && slot0.price > 0 && !slot0.taken,
  slot0.item + " x" + slot0.qty + " @" + slot0.price);
expect("the replacement can be bought again", !!buy && buy.ok);
const poor = save().newGame();
poor.player.credits = 0;
const noCredits = refuses(() => missions().buyReward(poor, 1));
expect("a reward cannot be bought without the credits",
  !!noCredits && /credits/.test(noCredits.message), noCredits && noCredits.message);
const later = w.RC.env.now() + w.RC.util.DAY * 8;
missions().refreshRewards(s6, later);
expect("all six rewards turn over after 7 days",
  s6.player.rewards.at === later && s6.player.rewards.items.length === 6);

let failed = 0;
for (const line of results) { if (line.indexOf("FAIL ") === 0) failed++; console.log(line); }
console.log((results.length - failed) + "/" + results.length + " passed");
process.exit(failed ? 1 : 0);
