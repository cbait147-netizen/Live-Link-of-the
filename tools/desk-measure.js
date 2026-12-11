/* Issue #23: the auto-desk measured on the seven-day tape.
   Loads the real shim and the real client, starts a character, flattens the tape,
   gives the book $1,000,000 and walks seven simulated days at one appetite.
   Everything the closing comment needs comes out of the same walk:
     - each day's opening equity, closing equity and day-close multiple;
     - the largest intraday equity the day ever marked;
     - the round-trip win rate the engine keeps (b.wins / b.closes);
     - the worst peak-to-trough;
     - when the downturn wave started and what it took off the book.

   Usage: node tools/desk-measure.js [--seeds 11,29,47] [--days 7] [--json out]
   Catch-up timing is measured separately, the way the page walks it: slices of
   4,000 steps handed back with setTimeout(0), wall clock and largest gap. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const argv = process.argv.slice(2);
function arg(name, fallback) {
  const i = argv.indexOf("--" + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
}
const DAYS = +arg("days", "7");
const SEEDS = arg("seeds", "11,29,47").split(",").map((s) => +s);
const JSON_OUT = arg("json", "");

const DAY_STEPS = 24 * 3600;
const STEPS = DAYS * DAY_STEPS;

function seeded(seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

async function boot(seed) {
  const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
    url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
    virtualConsole: new VirtualConsole()
  });
  const w = dom.window;
  w.Response = w.Response || Response;
  w.fetch = () => Promise.reject(new Error("off"));
  w.scrollTo = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
  w.Math.random = seeded(seed);
  // Issue #39: the clock is frozen before the page boots, the way
  // sim/desk-balance.js freezes it. The page keeps an interval that walks the
  // tape by however much real time passed, so a fifty-second walk used to hand
  // the seed an unpredictable number of extra steps: one seed, one appetite, two
  // different books. Frozen, the same seed walks the same tape to the dollar.
  let clock = 1800000000000;
  w.Date.now = () => clock;
  // The page now boots as index.html lists it: shim.js first, then every rift
  // module, because the shim reads RC at load time. test/load reads that list.
  require(path.join(root, "test", "load"))(w);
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
  return w;
}

function flatten(w) {
  const x = w.__rift.state.exchange;
  for (const id of Object.keys(x.rows)) {
    const row = x.rows[id];
    row.p = row.prev = Math.round((row.p || 20) * 100) / 100;
    row.hist = row.hist.map(() => row.p);
    row.phase = "accumulation"; row.left = 0; row.newsAt = 0; row.newsDir = 0;
  }
  w.__rift.state.player.cash = 1000000;
  x.bot = { on: 1, risk: 0, lessons: {}, closed: {}, wins: 0, closes: 0 };
  x.history.length = 0; x.orders.length = 0;
  x.divAt = x.at;
  // Start the bear schedule from the beginning of the run, so the 6.2-6.4 day
  // downturn is measured from the same day zero as the equity curve.
  x.steps = 0; x.bear = null; x.bearIdx = 0; x.bearNext = 0; x.bearSeed = 0;
}

async function walk(risk, seed) {
  const w = await boot(seed);
  flatten(w);
  const X = () => w.__rift.state.exchange;
  const x = X();
  x.bot.risk = risk / 100;
  const equity = () => w.__rift.exchange.totalCash();
  const dayOf = (t) => Math.floor(t / (24 * 3600 * 1000));

  const t0 = x.at;
  let day = dayOf(x.at), open = equity();
  let peak = open, worst = 0, peakAt = x.at;
  const days = [];
  let maxIntraday = 0, minEquity = open, maxEquity = open;
  let bearStart = 0, bearLow = Infinity, bearPeak = 0, bearDepth = 0;
  const bookIndex = () => {
    let sum = 0, n = 0;
    for (const id in x.rows) { sum += x.rows[id].p || 0; n++; }
    return n ? sum / n : 0;
  };
  for (let k = 1; k <= STEPS; k++) {
    // The day turns on the step, not after it: the day's opening equity is what
    // the book was worth on the last step before midnight, which is the same
    // figure the brake opens the day on. Reading it after the first step made
    // the first move of the day part of the day and could show a day closing
    // over 1.2x that never did (issue #27).
    const nextDay = dayOf(x.at + 1000);
    if (nextDay !== day) {
      const before = equity();
      days.push({ day: days.length + 1, open, close: before, mult: before / open });
      // `peak` is not reset here: the worst drawdown is the whole run's
      // peak-to-trough, not each day's, so a book that bleeds all week shows it.
      day = nextDay; open = before;
    }
    w.__rift.exchange.walk(1);
    const eq = equity();
    if (eq > peak) peak = eq;
    const dd = peak > 0 ? (peak - eq) / peak : 0;
    if (dd > worst) { worst = dd; peakAt = x.at; }
    if (eq < minEquity) minEquity = eq;
    if (eq > maxEquity) maxEquity = eq;
    const ratio = eq / open;
    if (ratio > maxIntraday) maxIntraday = ratio;
    // The wave is a fall in the book's prices, not in the player's equity: the
    // index of every listing is what the tape took 19-22% off.
    const book = bookIndex();
    if (!bearStart && x.bear) { bearStart = x.at; bearPeak = book; }
    if (bearStart && x.bear) {
      if (book > bearPeak) bearPeak = book;
      const dip = bearPeak > 0 ? (bearPeak - book) / bearPeak : 0;
      if (dip > bearDepth) bearDepth = dip;
      if (book < bearLow) bearLow = book;
    }
  }
  // The walk ends exactly on a day boundary, so the last full day was already
  // pushed. Anything after it would be an eighth, part day and would flatter
  // the seven-day multiple.
  const close = days.length ? days[days.length - 1].close : equity();
  const b = X().bot;
  return {
    risk, seed,
    final: close,
    days,
    worstDayClose: Math.max(...days.map((d) => d.mult)),
    maxIntraday,
    winRate: b.closes ? (b.wins / b.closes) * 100 : 0,
    closes: b.closes || 0,
    wins: b.wins || 0,
    worstDrawdown: worst * 100,
    bearStartDay: bearStart ? (bearStart - t0) / (24 * 3600 * 1000) : 0,
    bearDepth: bearDepth * 100
  };
}

/* The catch-up exactly as the page runs it (exchangeCatchUp in shim.js): a
   slice hands the page back at STOCK_CATCHUP_SLICE (12ms) or at 4,000 steps,
   whichever comes first, and the state is saved every 6,000 steps. Wall clock
   is from the first slice to the last, the largest gap between two slices.
   jsdom costs about ten times what a browser charges for the same walk, so the
   figures the issue quotes are taken from the deployed build in a browser; this
   is the same schedule, run where the suite can run it. */
const SLICE_MS = 12;
async function catchUp(risk, seed) {
  const w = await boot(seed);
  flatten(w);
  const X = () => w.__rift.state.exchange;
  const x = X();
  x.bot.risk = risk / 100;
  const started = Date.now();
  let left = STEPS, largestGap = 0, last = started, walkedTotal = 0;
  await new Promise((resolve) => {
    function slice() {
      const now = Date.now();
      if (now - last > largestGap) largestGap = now - last;
      last = now;
      let walked = 0;
      while (left > 0) {
        w.__rift.exchange.walk(1); left--; walked++; walkedTotal++;
        if ((walkedTotal % 6000) === 0) w.localStorage.setItem("riftcity.save.v2", JSON.stringify(w.__rift.state));
        if (walked >= 4000 || Date.now() - now >= SLICE_MS) break;
      }
      if (left > 0) { setTimeout(slice, 0); return; }
      resolve();
    }
    setTimeout(slice, 0);
  });
  return { risk, seed, wallMs: Date.now() - started, largestGapMs: largestGap };
}

async function main() {
  const runs = [];
  for (const risk of [5, 10, 25]) {
    for (const seed of SEEDS) {
      const r = await walk(risk, seed);
      runs.push(r);
      console.log(`risk ${risk}% seed ${seed}: final ${Math.round(r.final)} (${(r.final / 1e6).toFixed(3)}x) ` +
        `worst day ${r.worstDayClose.toFixed(3)}x, max intraday ${r.maxIntraday.toFixed(4)}x, ` +
        `win ${r.winRate.toFixed(1)}% of ${r.closes}, dd ${r.worstDrawdown.toFixed(2)}%, ` +
        `bear day ${r.bearStartDay.toFixed(2)} depth ${r.bearDepth.toFixed(1)}%`);
    }
  }
  const timings = [];
  for (const risk of [5, 10, 25]) timings.push(await catchUp(risk, SEEDS[0]));
  for (const t of timings) console.log(`catch-up risk ${t.risk}%: ${t.wallMs}ms wall, largest gap ${t.largestGapMs}ms`);

  const median = (xs) => {
    const s = xs.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const summary = {};
  for (const risk of [5, 10, 25]) {
    const rs = runs.filter((r) => r.risk === risk);
    summary[risk] = {
      medianFinal: median(rs.map((r) => r.final)),
      medianMultiple: median(rs.map((r) => r.final / 1e6)),
      worstDayClose: Math.max(...rs.map((r) => r.worstDayClose)),
      maxIntraday: Math.max(...rs.map((r) => r.maxIntraday)),
      winRate: median(rs.map((r) => r.winRate)),
      winRateEach: rs.map((r) => r.winRate),
      worstDrawdown: Math.max(...rs.map((r) => r.worstDrawdown)),
      bearStartDays: rs.map((r) => r.bearStartDay),
      bearDepth: median(rs.map((r) => r.bearDepth))
    };
  }
  const out = { days: DAYS, seeds: SEEDS, runs, summary, timings };
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  console.log("\nSUMMARY");
  for (const risk of [5, 10, 25]) {
    const s = summary[risk];
    console.log(`${risk}%: median ${s.medianMultiple.toFixed(3)}x, worst day ${s.worstDayClose.toFixed(3)}x, ` +
      `max intraday ${s.maxIntraday.toFixed(4)}x, win ${s.winRate.toFixed(1)}% [${s.winRateEach.map((v) => v.toFixed(1)).join(", ")}], ` +
      `worst dd ${s.worstDrawdown.toFixed(2)}%, bear ${s.bearStartDays.map((v) => v.toFixed(2)).join("/")} days, depth ${s.bearDepth.toFixed(1)}%`);
  }
  console.log("\nDAY BY DAY");
  for (const r of runs) {
    console.log(`risk ${r.risk}% seed ${r.seed}`);
    for (const d of r.days) console.log(`  day ${d.day}: ${Math.round(d.open)} -> ${Math.round(d.close)} = ${d.mult.toFixed(3)}x`);
  }
}

if (require.main === module) {
  main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(2); });
}
module.exports = { boot, flatten, walk, catchUp, main, SEEDS, DAYS };
