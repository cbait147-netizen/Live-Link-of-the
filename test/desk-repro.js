/* Two runs of one seed are one book (issue #40).
   The desk used to be stamped with the wall clock and its tape was pinned to
   Date.now(), so the same seed and appetite produced 66 trades on one run and
   61 on the next, and setting the tape to a date walked it straight back to
   today. This suite opens the same save twice, on two different days of the
   wall clock, walks the same week of tape, and asks for the same book to the
   dollar.

   Issue #42 pins the tape too: the market's draws come from the tape's start, so
   the same save on two wall-clock days only fills one book if it opens one tape.

   The walk used to default to a full week, 1,209,600 steps in jsdom between the
   two runs: about two minutes of silence before the first line of output, which
   reads as a hang. Six hours of tape still fills around a hundred trades, which
   is plenty to catch a wall-clock stamp, and the full week is still one flag
   away.

   Usage: DESK_STEPS=604800 node test/desk-repro.js */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const STEPS = +(process.env.DESK_STEPS || 6 * 3600);
const SEED = +(process.env.SEED || 7);
const RISK = +(process.env.RISK || 10);
const DAY = 24 * 3600 * 1000;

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
const ok = (label, cond, extra) =>
  results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

async function book(clock) {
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
  w.Date.now = () => clock;

  require("./load")(w);
  w.eval(read("assets/index-CIV6y_VA.js"));
  await new Promise((r) => setTimeout(r, 300));
  const doc = w.document;
  let input = doc.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await new Promise((r) => setTimeout(r, 100)); input = doc.querySelector("#street-name"); }
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 60));
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 900));

  const state = w.__rift.state;
  const x = state.exchange;
  // A level tape, the way sim/desk-balance starts one: the walk is about the
  // clock, not about which way the names were drifting when the page opened.
  for (const id of Object.keys(x.rows)) {
    const row = x.rows[id];
    row.p = row.prev = Math.round((row.p || 20) * 100) / 100;
    row.hist = row.hist.map(() => row.p);
    row.phase = "accumulation"; row.left = 0; row.newsAt = 0; row.newsDir = 0;
  }
  state.player.cash = 1000000;
  x.bot = x.bot || {};
  x.bot.on = 1;
  x.bot.risk = RISK / 100;
  x.bot.lessons = {};
  x.bot.closed = {};
  x.bot.wins = 0;
  x.bot.closes = 0;
  x.history.length = 0;
  x.orders.length = 0;

  // Issue #42: the market's own draws now come from the tape's start, not from
  // Math.random, so both runs have to open the same tape for the comparison to
  // mean anything. Each run is on a different wall-clock day, which is the
  // point: the day changes, the tape and its book do not.
  const TAPE = +(process.env.TAPE || Math.floor(1796095200000 / DAY) * DAY);
  x.at = TAPE;
  x.divAt = TAPE;
  delete x.marketSeed;
  x.draw = 0;

  const tapeFrom = x.at;
  w.__rift.exchange.walk(STEPS);
  const bot = x.bot;
  const closed = Object.keys(bot.closed || {}).map((k) => bot.closed[k]);
  const out = {
    tapeFrom, tapeTo: x.at, steps: x.steps,
    final: Math.round(w.__rift.exchange.totalCash()),
    trades: bot.trades || 0, closes: bot.closes || 0,
    winRate: +(bot.closes ? (bot.wins / bot.closes) * 100 : 0).toFixed(2),
    // Measured from the tape's own start: two books opened a day apart hold the
    // same close at the same offset, which is the thing being asked here.
    lastClose: closed.length ? Math.max.apply(null, closed) - tapeFrom : -1,
    dividends: x.divAt
  };
  dom.window.close();
  return out;
}

(async () => {
  // The same seed, the same appetite, two different days of the wall clock:
  // 37 hours and 17 minutes apart, so the two books cannot share a phase
  // through luck.
  const a = await book(1800000000000);
  const b = await book(1800000000000 + 37 * 3600 * 1000 + 17 * 60 * 1000);

  ok("both runs walked the same tape", a.steps === b.steps && a.steps >= STEPS,
    a.steps + " / " + b.steps + " steps");
  ok("and started their tapes on a day boundary", a.tapeFrom % DAY === 0 && b.tapeFrom % DAY === 0,
    new Date(a.tapeFrom).toISOString().slice(0, 10) + " / " + new Date(b.tapeFrom).toISOString().slice(0, 10));
  ok("the same seed trades the same number of times", a.trades === b.trades,
    a.trades + " vs " + b.trades + " trades");
  ok("and closes the same number of trades", a.closes === b.closes, a.closes + " vs " + b.closes);
  ok("with the same win rate", a.winRate === b.winRate, a.winRate + "% vs " + b.winRate + "%");
  ok("and the same last close at the same step of the tape", a.lastClose === b.lastClose,
    Math.round(a.lastClose / 1000) + "s vs " + Math.round(b.lastClose / 1000) + "s into the walk");
  ok("ending on the same money, to the dollar", a.final === b.final,
    "$" + a.final.toLocaleString("en-US") + " vs $" + b.final.toLocaleString("en-US"));

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " desk repro checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("desk repro crashed:", e);
  process.exit(2);
});
