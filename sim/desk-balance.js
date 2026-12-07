/* What the auto-desk does with a million over a week of tape.
   The measurement issue #17 asks for: a flat $1,000,000 book, a seven-day
   catch-up, three seeds per appetite, at 5, 10 and 25 percent. It walks the
   tape one step at a time so the book can be read at every simulated day
   boundary and every hundred game minutes.

   Win rate: closed trades with positive net P&L over all closed trades. Net
   means after both commissions - the entry fee is inside the cost basis the
   P&L is measured against, the exit fee is taken off the proceeds - so a
   trade that only "wins" before fees counts as a loss.

   Usage: SEED=7 RISK=5 node sim/desk-balance.js
   Prints one JSON line. WALK_STEPS overrides the length (default 7 days). */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const SEED = +(process.env.SEED || 7);
const RISK = +(process.env.RISK || 5);
const STEPS = +(process.env.WALK_STEPS || 7 * 24 * 3600);
const STEP_MS = 1000;
const DAY = 24 * 3600 * 1000; // one simulated day of tape
const SAMPLE = 100 * 60; // every hundred game minutes, as #12 measured it

function seeded(seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

(async () => {
  const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
    url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
    virtualConsole: new VirtualConsole()
  });
  const w = dom.window;
  w.Response = w.Response || Response;
  w.fetch = () => Promise.reject(new Error("off"));
  w.scrollTo = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
  w.Math.random = seeded(SEED);
  // The clock is frozen before anything boots, not after: the tape's start is
  // read off Date.now, and the page keeps an interval that advances the tape by
  // however long a walk took. Either one makes two runs of the same seed walk
  // two different tapes, which is what made this measurement swing run to run.
  let clock = 1800000000000;
  w.Date.now = () => clock;

  w.eval(read("shim.js"));
  w.eval(read("assets/index-CIV6y_VA.js"));
  await new Promise((r) => setTimeout(r, 300));
  const doc = w.document;
  const input = doc.querySelector("#street-name");
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 60));
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 900));

  await new Promise((r) => setTimeout(r, 1200));
  // The live save, read through the getter every time: the app swaps the save
  // object when it finishes booting, and a capture taken too early would flatten
  // a tape nobody trades and count days that never happened.
  const X = () => w.__rift.state.exchange;
  const state = w.__rift.state;
  const x = X();
  for (const id of Object.keys(x.rows)) {
    const row = x.rows[id];
    row.p = row.prev = Math.round((row.p || 20) * 100) / 100;
    row.hist = row.hist.map(() => row.p);
    row.phase = "accumulation"; row.left = 0; row.newsAt = 0; row.newsDir = 0;
  }
  state.player.cash = 1000000;
  x.bot = x.bot || {};
  x.bot.on = 1;
  // The appetite is stored as a fraction: 0.05, 0.1, 0.25. A whole number
  // falls through stockBotRiskPct's guard and quietly runs the one-percent desk.
  x.bot.risk = RISK / 100;
  x.bot.lessons = {};
  x.bot.closed = {};
  x.bot.wins = 0;
  x.bot.closes = 0;
  x.history.length = 0;
  x.orders.length = 0;

  const equity = () => w.__rift.exchange.totalCash();
  let peak = equity(), worst = 0, breaches = 0;
  // Days are counted off the tape, the way the desk itself counts them: a
  // simulated day starts where the tape's day index changes, not where this
  // loop happens to be 86,400 steps in.
  let day = Math.floor((X().at || 0) / DAY), dayOpen = peak, dayMax = 1;
  const dayEnds = [], dayMults = [];
  const t0 = Date.now();

  for (let k = 1; k <= STEPS; k++) {
    w.__rift.exchange.walk(1);
    const eq = equity();
    if (eq > peak) peak = eq;
    const dd = peak > 0 ? (peak - eq) / peak : 0;
    if (dd > worst) worst = dd;
    const now = Math.floor((X().at || 0) / DAY);
    if (now !== day) {
      if (eq > dayOpen * 2 + 1e-9) breaches++;
      dayEnds.push(Math.round(eq));
      dayMults.push(+(eq / dayOpen).toFixed(3));
      day = now; dayOpen = eq; dayMax = 1;
    }
    if (eq / (dayOpen || 1) > dayMax) dayMax = eq / (dayOpen || 1);
  }
  const ms = Date.now() - t0;
  const b = X().bot;
  console.log(JSON.stringify({
    seed: SEED, risk: RISK, steps: STEPS,
    final: Math.round(equity()),
    multiple: +(equity() / 1000000).toFixed(3),
    winRate: +(b.closes ? (b.wins / b.closes) * 100 : 0).toFixed(2),
    wins: b.wins || 0, closes: b.closes || 0,
    fillWinRate: +(b.fills ? (b.fillWins / b.fills) * 100 : 0).toFixed(2),
    fills: b.fills || 0, fillWins: b.fillWins || 0,
    worstDrawdownPct: +(worst * 100).toFixed(2),
    trades: b.trades || 0,
    dayMaxMultiple: +dayMax.toFixed(3),
    daysOver2x: breaches, days: dayEnds.length,
    cappedDays: (X().bot.days || 0),
    biggestDayRise: dayMults.length ? Math.max.apply(null, dayMults) : 0,
    firstDays: dayMults.slice(0, 8),
    ms
  }));
  process.exit(0);
})().catch((e) => {
  console.error("desk-balance crashed:", e);
  process.exit(2);
});
