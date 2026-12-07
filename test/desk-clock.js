/* The auto-desk on the tape clock.
   The desk's cool-off after a close, and the cold rule that follows two losses,
   are both measured against the tape. They used to be stamped with the wall
   clock, which is the same thing in play and a week apart during a catch-up: a
   name that closed 12 hours of tape into a seven-day walk stayed blocked for the
   rest of it, so eight runs of ten days traded for half a day and then sat idle.

   This suite walks a week of tape and asks where the last close landed, and
   whether the lesson stamps are on the same clock the gate reads. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const STEPS = +(process.env.DESK_STEPS || 7 * 24 * 3600);
const HOUR = 3600 * 1000;
const STEP_MS = 1000;

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const results = [];
const ok = (label, cond, extra) => results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

(async () => {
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

  const state = w.__rift.state;
  const x = state.exchange;
  // A level tape to start from, so the walk is about the clock and not about
  // which way the names happened to be drifting when the character was made.
  for (const id of Object.keys(x.rows)) {
    const row = x.rows[id];
    row.p = row.prev = Math.round((row.p || 20) * 100) / 100;
    row.hist = row.hist.map(() => row.p);
    row.phase = "accumulation"; row.left = 0; row.newsAt = 0; row.newsDir = 0;
  }
  state.player.cash = 250000;
  x.bot = x.bot || {};
  x.bot.on = 1;
  x.bot.risk = x.bot.risk || 5;
  x.bot.lessons = {};
  x.bot.closed = {};

  const tapeFrom = x.at;
  w.__rift.exchange.walk(STEPS);
  const tapeTo = x.at;
  const bot = w.__rift.state.exchange.bot;
  const closedAt = Object.keys(bot.closed || {}).map((k) => bot.closed[k]);
  const last = closedAt.length ? Math.max.apply(null, closedAt) : 0;
  const hoursLeft = (tapeTo - last) / HOUR;
  const hours = (tapeTo - tapeFrom) / HOUR;

  ok("the walk covered a week of tape", Math.round((tapeTo - tapeFrom) / STEP_MS) === STEPS,
    Math.round(hours) + " hours, " + Object.keys(bot.closed || {}).length + " names closed");
  ok("the desk traded across the whole walk, not the first hours",
    hoursLeft < 24, "the last close was " + hoursLeft.toFixed(1) + " tape hours before the end");
  ok("the last close lands in the walk's final hours", hoursLeft >= 0 && hoursLeft < 6,
    hoursLeft.toFixed(2) + " hours from the end");
  ok("no close is stamped in the tape's future", closedAt.every((t) => t <= tapeTo + STEP_MS),
    closedAt.length + " stamps");
  // Wall stamps would sit near the real clock, which is a week past the tape the
  // walk just produced, so every stamp has to fall inside the walked tape.
  ok("every close is stamped on the tape, not on the wall",
    closedAt.every((t) => t >= tapeFrom - STEP_MS && t <= tapeTo + STEP_MS),
    closedAt.length + " stamps between the walk's first and last step");

  const lessons = bot.lessons || {};
  const keys = Object.keys(lessons);
  const colds = keys.map((k) => lessons[k].cold).filter((c) => c > 0);
  ok("some rule learned something in a week of tape", keys.length > 0, keys.length + " lessons");
  ok("cold rules are stamped on the same clock as the gate",
    colds.every((c) => c > tapeFrom && c <= tapeTo + 3 * HOUR),
    colds.length ? colds.length + " cold rules, all inside the walk" : "none hit the cold window");

  // The bug's signature: with wall-clock stamps the desk is blocked for the rest
  // of the walk within the first day, because tape time is days ahead of it.
  const firstDayCloses = closedAt.filter((t) => t <= tapeFrom + 24 * HOUR).length;
  ok("the desk is not pinned by wall-clock stamps inside the first day",
    !(firstDayCloses === Object.keys(bot.closed || {}).length && hours > 48),
    firstDayCloses + " of " + Object.keys(bot.closed || {}).length + " closes in the first day");

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " desk clock checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("desk clock test crashed:", e);
  process.exit(2);
});
