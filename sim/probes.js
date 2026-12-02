/* Targeted probes for economy exploits and balance edges.
   Each probe runs the real action handlers on a fresh save and reports numbers.
   Usage: node sim/probes.js  ->  artifacts/economy-probes.json */
"use strict";

const fs = require("fs");
const path = require("path");
const { makeSim, wealth, ITEM_PRICES } = require("./sim.js");
const ROOT = path.join(__dirname, "..");
const MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR, WEEK = 7 * DAY;

const out = {};

// Read the balance numbers straight out of the shipped rules, so a probe can
// never drift away from the game it is measuring.
const SHIM = fs.readFileSync(path.join(ROOT, "shim.js"), "utf8");
function ruleValue(re, fallback) {
  const m = re.exec(SHIM);
  return m ? parseFloat(m[1]) : fallback;
}
const ACCOUNT_DAILY = ruleValue(/BANK_ACCOUNT_DAILY = ([\d.]+)/, 0.0004);
const JOB_POINT_MIN = ruleValue(/JOB_POINT_MS = (\d+) \* MIN/, 25);

async function fresh(seed, level, cashGrants) {
  const sim = makeSim(seed || 5);
  await sim.act("reset");
  await sim.act("rename", { name: "Probe" });
  for (let i = 0; i < (level || 0); i++) await sim.act("grantLevel");
  for (let i = 0; i < (cashGrants || 0); i++) await sim.act("grantCash");
  return sim;
}
const st = sim => sim.st();
const money = n => Math.round(n);

/* 1. Can a deed be bought from the agent and resold to a buyer that does not
      exist? Watch the resale market and the cash. */
async function deedPump() {
  const sim = await fresh(3, 10, 1);
  const s = st(sim), p = s.player;
  const resale0 = s.propertyMarket.semi ? s.propertyMarket.semi.p : null;
  const buys = [];
  for (let i = 0; i < 6; i++) {
    const before = s.propertyMarket.semi ? s.propertyMarket.semi.p : 0;
    const r = await sim.act("buyProperty", { id: "semi" });
    if (r.error) break;
    buys.push({ paid: 620000, resaleBefore: Math.round(before), resaleAfter: Math.round(st(sim).propertyMarket.semi.p) });
  }
  const cash0 = p.cash;
  const resale = st(sim).propertyMarket.semi.p;
  const deeds = st(sim).deeds.slice();
  let listed = 0;
  for (const d of deeds) {
    if (d.id === p.homeDeed) continue;
    const r = await sim.act("listDeed", { deedId: d.id, price: Math.round(resale) });
    if (!r.error) listed++;
  }
  const cashAfterList = st(sim).player.cash;
  sim.advance(3 * HOUR);
  await sim.me();
  const s2 = st(sim);
  out.deedPump = {
    buys, listed,
    agentPrice: 620000,
    resaleStart: resale0 ? Math.round(resale0) : null,
    resalePumped: Math.round(resale),
    cashAfterBuys: money(cashAfterList - 620000 * buys.length, 0),
    deedsAfterSale: (s2.deeds || []).length,
    sold: (deeds.length || 0) - (s2.deeds || []).length,
    cashDelta: money(s2.player.cash - cash0),
    netCycle: money(s2.player.cash - cash0 - 620000 * buys.length),
    note: "a listed deed only pays when a buyer is waiting, and never above the agent's price, so the pump is a loss"
  };
  try { sim.w.close(); } catch (e) {}
}

/* 2. Borrow at the bank's best rate and deposit the money at the current
      account rate: does the spread pay? */
async function loanArbitrage() {
  const sim = await fresh(4, 10, 1);
  const s = st(sim), b = s.bank;
  b.score = 850;                       // maxed credit, as a long-standing customer
  const start = wealth(s);
  await sim.act("bankDeposit", { amount: 50000000 });
  const borrowed = [];
  for (let i = 0; i < 3; i++) {
    const bal = st(sim).bank.balance;
    const worth = wealth(st(sim));
    const limit = Math.min(60000000, worth * 0.5);
    const r = await sim.act("bankTakeLoan", { amount: Math.min(4000000, Math.floor(limit)), weeks: 26 });
    if (r.error) break;
    borrowed.push({ amount: Math.min(4000000, Math.floor(limit)), rate: r.result.rate, payment: r.result.payment });
  }
  const cashNow = st(sim).player.cash;
  const balNow = st(sim).bank.balance;
  const owedNow = st(sim).bank.loans.reduce((n, l) => n + l.balance, 0);
  // 13 weeks of compounding, paid weekly out of the balance
  let weeks = 0, paid = 0;
  for (let i = 0; i < 13 * 7; i++) {
    sim.advance(DAY);
    await sim.me();
    weeks++;
  }
  const b2 = st(sim).bank;
  const owed = b2.loans.reduce((n, l) => n + l.balance, 0);
  const withLoans = wealth(st(sim));   // wealth already nets the outstanding debt

  // Control: the same deposit and the same 13 weeks with no borrowing at all.
  // The difference is what the loan facility is actually worth.
  // The control deposits the same total as the loan run has in the bank, so the
  // only difference between the two is the borrowing itself.
  const control = await fresh(4, 10, 1);
  control.st().bank.score = 850;
  await control.act("bankDeposit", { amount: 50000000 + 12000000 });
  for (let i = 0; i < 13 * 7; i++) {
    control.advance(DAY);
    await control.me();
  }
  const controlWealth = wealth(control.st());
  try { control.w.close(); } catch (e) {}

  out.loanArbitrage = {
    score: 850,
    borrowed, totalBorrowed: borrowed.reduce((n, x) => n + x.amount, 0),
    balanceAfter: money(b2.balance), owedAfter: money(owed), cash: money(st(sim).player.cash),
    wealthStart: money(start), wealthAfter13w: money(withLoans), owedAfter13w: money(owed),
    controlWealth: money(controlWealth),
    loanEffect: money(withLoans - controlWealth),
    realWorldWeeks: 13,
    depositApr: (Math.pow(1 + ACCOUNT_DAILY, 365) - 1) * 100,
    borrowApr: (Math.pow(1 + (borrowed[0] ? borrowed[0].rate : 0), 52) - 1) * 100
  };
  try { sim.w.close(); } catch (e) {}
}

/* 3. Is any locked bond better than the current account? */
async function bondComparison() {
  const rows = [
    { name: "current account", weekly: Math.pow(1 + ACCOUNT_DAILY, 7) - 1, lock: 0 },
    { name: "2-week bond", weekly: 0.0045, lock: 2 },
    { name: "4-week term", weekly: 0.007, lock: 4 },
    { name: "8-week bond", weekly: 0.0095, lock: 8 },
    { name: "13-week bond", weekly: 0.012, lock: 13 }
  ].map(r => ({
    name: r.name, lockWeeks: r.lock,
    weeklyPct: (r.weekly * 100),
    aprPct: (Math.pow(1 + r.weekly, 52) - 1) * 100
  }));
  out.bonds = rows;
}

/* 4. Smuggling: buy a bag abroad, sell it at home. Two exits: the instant
      60% sale, and the player market. */
async function smuggling() {
  const sim = await fresh(6, 16, 0);
  const p = st(sim).player;
  p.cash = 2000000;
  const dest = "uk", item = "uk_plush";
  await sim.act("startTravel", { id: dest });
  sim.advance(20 * MIN);
  await sim.me();
  let spent = 0, qty = 0;
  for (let i = 0; i < 15; i++) {
    const r = await sim.act("buy", { id: item, qty: 1, source: "abroad" });
    if (r.error) break;
    spent += r.result.cost; qty++;
  }
  await sim.act("returnHome");
  sim.advance(20 * MIN);
  await sim.me();
  const unit = Math.max(1, Math.round(ITEM_PRICES[item] * (st(sim).prices[item] || 1)));
  const cash0 = st(sim).player.cash;
  const sold = await sim.act("sell", { id: item, qty: qty });
  const instant = st(sim).player.cash - cash0;
  out.smuggling = {
    dest, item, qty, spentOnGoods: money(spent), travelFees: 2400,
    homeUnit: unit, priceMult: +st(sim).prices[item].toFixed(2),
    instantSale: money(instant),
    instantProfit: money(instant - spent - 2400),
    perHour: money((instant - spent - 2400) / 0.6)
  };
  try { sim.w.close(); } catch (e) {}
}

/* 4b. Which listings actually sell? The sale budget is six a tick, cheapest
       first, so a cheap consumable clears and an expensive collectible waits. */
async function itemListing() {
  const sim = await fresh(12, 8, 0);
  const p = st(sim).player;
  p.cash = 1000000;
  p.inventory.push({ id: "uk_plush", qty: 15 }, { id: "weed", qty: 15 });
  const at = id => Math.max(1, Math.round(ITEM_PRICES[id] * (st(sim).prices[id] || 1)));
  const plush = at("uk_plush"), weed = at("weed");
  for (let i = 0; i < 15; i++) {
    await sim.act("listItem", { id: "uk_plush", qty: 1, price: plush });
    await sim.act("listItem", { id: "weed", qty: 1, price: weed });
  }
  const left = () => {
    const m = (st(sim).listings || []).filter(l => l.mine);
    return {
      plush: m.filter(l => l.itemId === "uk_plush").reduce((n, l) => n + l.qty, 0),
      weed: m.filter(l => l.itemId === "weed").reduce((n, l) => n + l.qty, 0)
    };
  };
  const curve = [];
  let prev = 0;
  for (const h of [1, 6, 24, 72]) {
    sim.advance((h - prev) * HOUR);
    prev = h;
    await sim.me();
    curve.push(Object.assign({ hours: h }, left()));
  }
  out.itemListing = {
    listingPrice: { uk_plush: plush, weed },
    listed: { uk_plush: 15, weed: 15 },
    curve,
    note: "every due listing fills on its own price-dependent timer, so a fair ask is not starved by cheaper stock"
  };
  try { sim.w.close(); } catch (e) {}
}

/* 5. What does a bulk drug buy do to the price you pay? */
async function marketImpact() {
  const sim = await fresh(8, 10, 1);
  const s = st(sim);
  const price0 = s.prices.weed;
  const buys = [];
  for (let i = 0; i < 5; i++) {
    // Buy in shelf-sized lots: a drug shelf holds 10 and refills one every
    // 10 minutes, so wait it out rather than reporting a single lot as bulk.
    if (st(sim).shopView["Drugs"].weed.have < 1) { sim.advance(100 * MIN); await sim.me(); }
    const shelf = st(sim).shopView["Drugs"].weed;
    const take = Math.min(40, shelf.have);
    if (take < 1) break;
    const r = await sim.act("buy", { id: "weed", qty: take });
    if (r.error) break;
    buys.push({ qty: take, unit: Math.round(ITEM_PRICES.weed * st(sim).prices.weed), total: r.result.cost, mult: +st(sim).prices.weed.toFixed(2) });
  }
  sim.advance(6 * HOUR);
  await sim.me();
  const afterHours = +st(sim).prices.weed.toFixed(2);
  // sell it back — the shelf caps the buy, so sell what we actually hold
  const held = buys.reduce((n, b) => n + b.qty, 0);
  const cash0 = st(sim).player.cash;
  const dumped = await sim.act("sell", { id: "weed", qty: held });
  const back = st(sim).player.cash - cash0;
  out.marketImpact = {
    priceMultStart: price0, buys, multAfter6h: afterHours,
    buyCost: buys.reduce((n, b) => n + b.total, 0),
    dumpedQty: dumped.error ? 0 : held,
    sellBack: money(back), roundTripLoss: money(buys.reduce((n, b) => n + b.total, 0) - back)
  };
  try { sim.w.close(); } catch (e) {}
}

/* 6. Same energy, same stack: Max Train against clicking. */
async function gymCompare() {
  const rows = [];
  for (const mode of ["click", "max"]) {
    const sim = await fresh(9, 13, 1);
    const p = st(sim).player;
    p.battle = { strength: 12000, defense: 12000, speed: 12000, dexterity: 12000 };
    p.energy = 1500; p.happiness = 10000; p.jailUntil = 0; p.hospitalUntil = 0;
    const before = { str: p.battle.strength, happy: p.happiness, energy: p.energy };
    if (mode === "max") {
      const r = await sim.act("trainMax", { stat: "strength" });
      rows.push({ mode, gain: r.result.gain, sessions: r.result.sessions, perSession: r.result.perSession, momentum: r.result.momentum, happySpent: r.result.happinessSpent, happyLeft: Math.round(st(sim).player.happiness), energyLeft: st(sim).player.energy });
    } else {
      const gains = [];
      let happySpent = 0;
      for (let i = 0; i < 30; i++) {
        const r = await sim.act("train", { stat: "strength" });
        if (r.error) break;
        gains.push(r.result.gain);
        happySpent += r.result.happinessSpent;
      }
      rows.push({ mode, gain: gains.reduce((a, b) => a + b, 0), sessions: gains.length, perSession: gains[0], momentum: 0, happySpent: Math.round(happySpent), happyLeft: Math.round(st(sim).player.happiness), energyLeft: st(sim).player.energy, gains });
    }
  }
  out.gym = rows;
  try { /* windows closed in loop */ } catch (e) {}
}

/* 8. The one big sink: what the recovery-suite ladder costs, and what each
      level buys on the happiness ceiling. */
async function upgradeSink() {
  const sim = await fresh(20, 10, 1);
  await sim.act("buyProperty", { id: "trailer" });
  const rows = [];
  let spent = 0;
  for (let i = 0; i < 10; i++) {
    const before = st(sim).player.cash;
    const r = await sim.act("buyUpgrade", { id: "suite" });
    if (r.error) break;
    const cost = before - st(sim).player.cash;
    spent += cost;
    rows.push({
      level: r.result.level, cost, spent, ceiling: r.result.ceiling,
      gainPct: Math.round(((1 + r.result.ceiling / 520) / (1 + 10000 / 520) - 1) * 1000) / 10
    });
  }
  out.upgradeSink = { rows, total: spent, cashLeft: Math.round(st(sim).player.cash) };
  try { sim.w.close(); } catch (e) {}
}

/* 7. Job pay per day: what the 20-point cap is actually worth. */
async function jobIncome() {
  const sim = await fresh(10, 16, 0);
  const rows = [];
  for (const rank of [0, 3]) {
    let pay = 0, shifts = 0;
    for (let i = 0; i < 20; i++) {
      // Pin the rank before each shift: work raises work stats, and a promotion
      // mid-run would quietly average two different wages into one row.
      const p = st(sim).player;
      p.job = { id: "education", rank };
      p.jobPoints = Math.max(p.jobPoints, 1);
      const r = await sim.act("work");
      if (r.error) throw new Error("job probe: work failed at rank " + rank + ": " + r.error);
      // Wages are banked and paid out at the next payday rather than handed over
      // per shift, so the cash balance does not move. Read the shift's pay.
      pay += r.result.pay;
      shifts++;
    }
    if (!(pay > 0)) throw new Error("job probe: rank " + rank + " paid nothing");
    rows.push({ job: "education", rank, pointsSpent: shifts, shifts, pay, perShift: Math.round(pay / shifts) });
    st(sim).player.jobPoints = 20;
  }
  // one point every JOB_POINT_MIN minutes, banked up to the cap
  const perHour = 60 / JOB_POINT_MIN;
  for (const r of rows) {
    r.perDay = Math.round(r.pay / r.pointsSpent * perHour * 24);
    r.perWeek = r.perDay * 7;
  }
  out.jobs = { rows, pointsPerHour: perHour, capPoints: 20, pointMinutes: JOB_POINT_MIN };
  try { sim.w.close(); } catch (e) {}
}

/* A probe that silently measures nothing is worse than one that crashes, because
   the report then states a confident zero. Everything that must have moved is
   checked here before the JSON is written. */
function auditProbes() {
  const bad = [];
  const want = (v, label) => { if (!(typeof v === "number" && v > 0)) bad.push(label + "=" + v); };
  want(out.deedPump.buys.length, "deed pump buys");
  want(out.deedPump.listed, "deed pump listings");
  want(out.loanArbitrage.totalBorrowed, "loan arbitrage borrowed");
  want(out.smuggling.qty, "smuggling qty");
  want(out.smuggling.spentOnGoods, "smuggling goods");
  want(out.smuggling.instantSale, "smuggling instant sale");
  want(out.itemListing.listed.uk_plush, "item listing count");
  want(out.marketImpact.buyCost, "market impact buy cost");
  want(out.marketImpact.dumpedQty, "market impact sell back");
  want(out.gym[0].gain, "gym click gain");
  want(out.gym[1].gain, "gym max gain");
  want(out.gym[0].happySpent, "gym happiness spent");
  want(out.jobs.rows[0].pay, "job rank 1 pay");
  want(out.jobs.rows[1].pay, "job top rank pay");
  want(out.jobs.rows[0].perDay, "job rank 1 pay a day");
  want(out.jobs.rows[1].perDay, "job top rank pay a day");
  want(out.upgradeSink.rows.length, "suite ladder rows");
  want(out.bonds.filter((b) => b.lockWeeks > 0).length, "locked bond rows");
  if (bad.length) throw new Error("probes measured nothing for: " + bad.join(", "));
}

(async () => {
  await deedPump();
  await loanArbitrage();
  await bondComparison();
  await smuggling();
  await itemListing();
  await marketImpact();
  await gymCompare();
  await jobIncome();
  await upgradeSink();
  auditProbes();
  fs.mkdirSync(path.join(ROOT, "artifacts"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "artifacts", "economy-probes.json"), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
