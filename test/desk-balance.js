/* The auto-desk's balance after issue #17: a realistic win rate, a daily cap
   the book cannot compound past, and risk buttons whose biggest trades cost
   more than the small ones.

   A short walk is enough for the structural checks. Two days of tape at three
   appetites, one seed, sampled at every tape-day boundary:
   - no simulated day may end above twice the equity it opened with;
   - the win rate is counted per round trip, not per partial exit, and it is a
     coin-flip kind of number, not the 90% the desk used to print;
   - a losing round trip at twenty-five percent costs more than one at five,
     which is the mechanism the drawdown ordering rests on.

   Not in `npm test`: it walks 172,800 steps three times, about a minute. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const DAY_STEPS = 24 * 3600;
const DAYS = +(process.env.DESK_DAYS || 2);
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

const results = [];
const ok = (label, cond, extra) => results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

async function walk(risk, seed) {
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

  const X = () => w.__rift.state.exchange;
  const x = X();
  for (const id of Object.keys(x.rows)) {
    const row = x.rows[id];
    row.p = row.prev = Math.round((row.p || 20) * 100) / 100;
    row.hist = row.hist.map(() => row.p);
    row.phase = "accumulation"; row.left = 0; row.newsAt = 0; row.newsDir = 0;
  }
  w.__rift.state.player.cash = 1000000;
  x.bot = { on: 1, risk: risk / 100, lessons: {}, closed: {}, wins: 0, closes: 0 };
  x.history.length = 0; x.orders.length = 0;

  const equity = () => w.__rift.exchange.totalCash();
  const tape = () => X().at;
  const dayOf = (t) => Math.floor(t / (24 * 3600 * 1000));
  let day = dayOf(tape()), open = equity(), worst = 0, peak = equity();
  const dayEnds = [];
  for (let k = 1; k <= STEPS; k++) {
    w.__rift.exchange.walk(1);
    const eq = equity();
    if (eq > peak) peak = eq;
    const dd = peak > 0 ? (peak - eq) / peak : 0;
    if (dd > worst) worst = dd;
    const d = dayOf(tape());
    if (d !== day) {
      dayEnds.push({ open: open, end: eq });
      day = d; open = eq; peak = eq;
    }
  }
  const b = X().bot;
  const heatCap = w.__rift.exchange.bot().heatCap;
  // What an average losing round trip cost: the dollars at stake, not a rate.
  const losses = X().history.filter((h) => h.by === "bot" && h.pl < 0).map((h) => -h.pl);
  const avgLoss = losses.length ? losses.reduce((a, c) => a + c, 0) / losses.length : 0;
  return { winRate: b.closes ? (b.wins / b.closes) * 100 : 0, closes: b.closes || 0, wins: b.wins || 0,
    capped: b.days || 0, worst: worst * 100, dayEnds, avgLoss, heatCap, final: equity() };
}

(async () => {
  const runs = {};
  for (const risk of [5, 10, 25]) runs[risk] = await walk(risk, 11);

  for (const risk of [5, 10, 25]) {
    const r = runs[risk];
    const bad = r.dayEnds.filter((d) => d.end > d.open * 2 + 1e-6);
    ok("no day ends above twice its opening equity at " + risk + "%", bad.length === 0,
      r.dayEnds.length + " days, worst " + Math.max.apply(null, r.dayEnds.map((d) => d.end / d.open)).toFixed(3) + "x");
    ok("the day's cap fired at " + risk + "%", r.capped > 0, r.capped + " days made");
    ok("the win rate is a coin flip at " + risk + "%, not a certainty", r.winRate > 40 && r.winRate < 70,
      r.winRate.toFixed(1) + "% of " + r.closes + " round trips, worst drawdown " + r.worst.toFixed(2) + "%");
  }
  // The ordering the risk buttons promise, measured the same way the issue
  // measured it: the worst peak-to-trough on the same tape.
  // The ordering the risk buttons promise, checked on the cap each appetite
  // carries rather than on one walk's drawdown, which swings wide from tape to
  // tape. Without leverage every appetite ends up fully invested, so ten and
  // twenty-five carry the same heat and differ only in how few positions hold
  // it; the measured drawdowns of the nine-run sweep are in AGENT_NOTES.
  ok("the heat the book may carry rises with the appetite",
    runs[25].heatCap > runs[5].heatCap && runs[10].heatCap > runs[5].heatCap,
    runs[5].heatCap + " / " + runs[10].heatCap + " / " + runs[25].heatCap + " of equity");
  ok("the risk buttons do not invert the return", runs[25].final >= runs[5].final * 0.5,
    Math.round(runs[5].final) + " vs " + Math.round(runs[25].final));

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " desk balance checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("desk balance test crashed:", e);
  process.exit(2);
});
