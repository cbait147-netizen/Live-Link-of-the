/* Issue #130: the Crimes package engine, data and action door. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { LCG } = require("./lcg");
const root = path.join(__dirname, "..");

const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only"
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
require("./load")(w);

const out = [];
const expect = (label, ok, extra) => out.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

const post = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return { status: res.status, body: await res.json() };
};

(async () => {
  const C = w.RC.crimes;
  const D = w.RC.crimeData;
  let clock = 1800000000000;
  w.RC.env.provide(() => clock, () => 0.5);
  let s = w.RC.save.newGame();
  w.__rift.state = s;
  const p = () => s.player;

  // ---- the table and the issue #130 data ----------------------------------
  expect("thirteen crimes", C.CRIMES.length === 13, C.CRIMES.length + " crimes");
  const subs = C.CRIMES.reduce((n, c) => n + (c.subcrimes || []).length, 0);
  expect("356 approaches", subs === 356, subs + " approaches");
  expect("eight categories in the Criminal Record order",
    C.CATEGORIES.length === 8 && C.CATEGORIES.indexOf("Vandalism") === 0 && C.CATEGORIES[1] === "Theft" &&
      C.CATEGORIES[7] === "Illegal Production", C.CATEGORIES.join(", "));
  expect("the module keeps its three outcome constants",
    C.CRIT_FAIL === 0.06 && C.CHAIN_STEP === 0.02 && C.CHAIN_MAX === 0.5,
    [C.CRIT_FAIL, C.CHAIN_STEP, C.CHAIN_MAX].join(", "));
  const keys = ["APPROACH_CASH", "APPROACH_ITEMS", "JAIL_RANGES", "APPROACH_GATES", "ENHANCERS", "LOCKED_CELLS"];
  expect("crime_data carries every issue #130 table", keys.every((k) => D[k] != null), keys.filter((k) => D[k] == null).join(", ") || "6 tables");
  const dataProblems = [];
  for (const c of C.CRIMES) {
    for (const sub of c.subcrimes) {
      for (const key of ["baseOdds", "moneyMin", "moneyMax", "jailMin", "jailMax", "requirement"]) {
        if (!(key in sub)) dataProblems.push(key + "." + c.id + "." + sub.name);
      }
      if (sub.baseOdds != null && typeof sub.baseOdds !== "number") dataProblems.push("odds." + c.id + "." + sub.name);
    }
  }
  expect("every crime and every approach has odds, cash, jail and gate entries",
    dataProblems.length === 0, dataProblems.join(", ") || "13 crimes x 356 approaches");
  expect("Locked cells are three and enhancers cover all thirteen",
    D.LOCKED_CELLS === 3 && Object.keys(D.ENHANCERS).length === 13 && D.ENHANCERS.search_for_cash === "Glasses");
  expect("scamming opens with two 8-nerve approaches",
    C.crimeById("scamming").subcrimes.length === 23 &&
      C.crimeById("scamming").subcrimes.slice(0, 2).map((x) => x.nerve).join(",") === "8,8",
    C.crimeById("scamming").subcrimes.slice(0, 2).map((x) => x.name + " " + x.nerve).join(", "));
  expect("pickpocketing runs on its twenty-two targets at five nerve",
    C.crimeById("pickpocketing").subcrimes.length === 22 &&
      C.crimeById("pickpocketing").subcrimes.every((x) => x.nerve === 5));

  // ---- per-crime skill and migration --------------------------------------
  const old = w.RC.save.newGame();
  old.player.crimeSkill = 42;
  delete old.player.crimeSkillBy;
  C.ensureCrimes(old);
  expect("an old single crime skill migrates into every crime",
    C.CRIMES.every((c) => old.player.crimeSkillBy[c.id] === 42) && old.player.crimeSkill === 42,
    JSON.stringify(old.player.crimeSkillBy).slice(0, 80));
  const sl = { player: { crimeSkill: 10, crimeSkillBy: { search_for_cash: 30, bootlegging: 0 } } };
  C.ensureCrimes(sl);
  expect("a partially shaped save keeps its existing skills and recomputes the mean",
    sl.player.crimeSkillBy.search_for_cash === 30 && sl.player.crimeSkillBy.bootlegging === 0 &&
      sl.player.crimeSkillBy.shoplifting === 0 && Math.abs(sl.player.crimeSkill - 30 / 13) < 0.01,
    sl.player.crimeSkill + " mean");

  // ---- approach odds ------------------------------------------------------
  const cSearch = C.crimeById("search_for_cash");
  const trash = C.crimeById("search_for_cash").subcrimes[0];
  const subway = C.crimeById("search_for_cash").subcrimes[1];
  const denseDays = cSearch.subcrimes.map((_, i) => C.searchDenseDay(s, cSearch, i));
  expect("every Search for Cash location has one dense weekday",
    denseDays.length === 6 && denseDays.every((d, i) => d && d.day && d.index === i),
    denseDays.map((d) => (d && d.day) || "none").join(","));
  const o1 = C.approachOdds(s, cSearch, 0);
  const o2 = C.approachOdds(s, cSearch, 1);
  expect("two approaches on one crime have different odds", o1 !== o2, o1.toFixed(3) + " vs " + o2.toFixed(3));
  expect("successChance returns the approach's own odds", C.successChance(s, cSearch, subway) === o2);
  const oSeeded = C.approachOdds(s, C.crimeById("graffiti"), 0);
  expect("graffiti East Side is seeded near the captured 78 percent", oSeeded > 0.70 && oSeeded < 0.86, oSeeded.toFixed(3));
  const sOdds = w.RC.save.newGame();
  sOdds.player.crimeSkillBy.search_for_cash = 50;
  C.ensureCrimes(sOdds);
  const oHigh = C.approachOdds(sOdds, cSearch, 0);
  expect("approach odds rise with the crime's skill", oHigh > o1, o1.toFixed(3) + " -> " + oHigh.toFixed(3));
  expect("rollsChance marks only the chance-rolling crimes",
    C.rollsChance("search_for_cash", 0) && C.rollsChance("graffiti", 0) && !C.rollsChance("disposal", 0) && !C.rollsChance("burglary", 0));

  // ---- attempt outcomes, counters, rewards --------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  p().crimeChain = 0;
  p().demoralised = 0;
  p().crimeSkillBy.search_for_cash = 7;
  p().crimeXpBy.search_for_cash = w.RC.crimeMechanics.xpForLevel(7);
  C.ensureCrimes(s);
  const tape = (v) => () => v;
  let res = C.attempt(s, "search_for_cash", 1, tape(0.3));
  const stSearch = C.crimeStatsOf(s, "search_for_cash");
  const stBoot = C.crimeStatsOf(s, "bootlegging");
  expect("one Search for Cash success pays cash in its range and raises only its own stats",
    res.outcome === "success" && res.cash >= subway.moneyMin && res.cash <= subway.moneyMax && stSearch.s === 1 && stSearch.attempts === 1 && stBoot.s === 0,
    res.outcome + " $" + res.cash + " now " + JSON.stringify(stSearch));
  expect("the success writes the legacy crimes and crimeWins counters",
    p().stats.crimes === 1 && p().stats.crimeWins === 1, p().stats.crimes + "/" + p().stats.crimeWins);
  expect("the success raises Search for Cash from 7 to 7.02 and leaves Bootlegging alone",
    C.crimeSkillOf(s, "search_for_cash") === 7.02 && p().crimeSkill > 0 && C.crimeSkillOf(s, "bootlegging") === 0,
    C.crimeSkillOf(s, "search_for_cash") + " mean " + p().crimeSkill);
  expect("the per-approach counter counts attempts and wins",
    C.approachStatsOf(s, "search_for_cash", 1).won === 1 && C.approachStatsOf(s, "search_for_cash", 1).attempts === 1);
  expect("the ledger tracks cash found", C.crimeTotals(s, "search_for_cash").cash === res.cash);
  expect("a success records a unique outcome and hub progress",
    Object.keys(p().crimeUniques.search_for_cash).length === 1 && C.hubProgress(s, cSearch) > 0);
  expect("a plain success writes the Torn line and a skill-up line",
    res.lines.some((l) => /^You used 2 nerve successfully searching the subway gaining \$\d+/.test(l)) &&
      res.lines.some((l) => /^Crime skill up: Search for Cash \+/.test(l)), res.lines.join(" | "));

  // failure costs only nerve
  const beforeFail = { life: p().life, cash: p().cash, jail: p().jailUntil || 0, hosp: p().hospitalUntil || 0, nerve: p().nerve };
  res = C.attempt(s, "shoplifting", 0, tape(0.97));
  expect("a failure costs only the nerve",
    res.outcome === "fail" && p().life === beforeFail.life && p().cash === beforeFail.cash &&
      (p().jailUntil || 0) === beforeFail.jail && (p().hospitalUntil || 0) === beforeFail.hosp &&
      beforeFail.nerve - p().nerve === 4,
    res.outcome + " nerve " + beforeFail.nerve + " -> " + p().nerve);

  // critical fail jails inside the crime's own range
  const beforeCash = p().cash;
  clock = 1800001000000;
  res = C.attempt(s, "graffiti", 0, tape(0.001));
  expect("a critical fail jails for the crime's own range",
    res.outcome === "criticalFail" && res.jailMinutes >= 34 && res.jailMinutes <= 68 &&
      (p().jailUntil || 0) > clock && p().cash === beforeCash,
    res.outcome + " jail " + res.jailMinutes + "m");
  expect("a critical fail writes the crime's c counter and a jail record print",
    C.crimeStatsOf(s, "graffiti").c === 1 && p().jailRecord.prints === 1 && p().jailRecord.last === clock);

  // forgery and scamming never jail
  p().nerve = 500; p().jailUntil = 0;
  res = C.attempt(s, "forgery", 0, tape(0.001));
  expect("a forgery critical fail never jails", res.outcome === "criticalFail" && res.jailMinutes === 0 && !(p().jailUntil > clock));
  res = C.attempt(s, "scamming", 0, tape(0.001));
  expect("a scamming critical fail never jails", res.outcome === "criticalFail" && res.jailMinutes === 0);

  // item reward from pickpocketing
  p().nerve = 500; p().inventory = [];
  res = C.attempt(s, "pickpocketing", 0, tape(0.3));
  expect("a pickpocketing success can land an item from the target table",
    res.outcome === "success" && !!res.item && C.crimeTotals(s, "pickpocketing").items > 0 && p().inventory.length > 0,
    res.item || "no item");

  // ---- bootlegging timed job ----------------------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  w.RC.items.invAdd(s, "blank_dvds", 2);
  w.RC.items.invAdd(s, "personal_computer", 1);
  res = C.attempt(s, "bootlegging", 0, tape(0.3));
  const genre = "Action";
  expect("Bootlegging COPY starts a job, consumes a blank DVD and leaves stock unchanged",
    res.outcome === "success" && p().crimeJobs.length === 1 && p().crimeJobs[0].genre === "Action" &&
      w.RC.items.invCount(s, "blank_dvds") === 1 && ((p().crimeStock.Action || 0) === 0),
    "jobs " + p().crimeJobs.length + " dvds " + w.RC.items.invCount(s, "blank_dvds"));
  const finishAt = p().crimeJobs[0].finishes + 1000;
  C.syncJobs(s, finishAt);
  expect("the clock finishing the job moves copies into stock",
    p().crimeJobs.length === 0 && p().crimeStock.Action > 0, String(p().crimeStock.Action));
  const stockBeforeSell = p().crimeStock.Action;
  const cashBeforeSell = p().cash;
  res = C.attempt(s, "bootlegging", 1, tape(0.3));
  expect("Bootlegging SELL pays from stock and empties it",
    res.outcome === "success" && p().cash > cashBeforeSell && p().crimeStock.Action === 0,
    "stock " + stockBeforeSell + " -> " + p().crimeStock.Action + " cash +" + (p().cash - cashBeforeSell));
  expect("online store requires crime level 50 and a computer",
    /Requires crime level 50/.test(C.crimeGate(s, C.crimeById("bootlegging"), C.crimeById("bootlegging").subcrimes[2])),
    C.crimeGate(s, C.crimeById("bootlegging"), C.crimeById("bootlegging").subcrimes[2]));

  // ---- graffiti territory -------------------------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  res = C.attempt(s, "graffiti", 0, tape(0.3));
  const tagsAfterWin = p().graffiti["East Side"].tags;
  expect("Graffiti SPRAY adds a tag on a success",
    res.outcome === "success" && tagsAfterWin === 1 && p().graffiti["East Side"].rep > 0,
    "tags " + tagsAfterWin);
  res = C.attempt(s, "graffiti", 0, tape(0.99));
  expect("Graffiti SPRAY adds nothing on a fail",
    res.outcome === "fail" && p().graffiti["East Side"].tags === tagsAfterWin,
    "tags " + p().graffiti["East Side"].tags);

  // ---- hustling audience --------------------------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  res = C.attempt(s, "hustling", 0, tape(0.99));
  expect("Hustling GATHER can fail and leave the audience at zero",
    res.outcome === "fail" && p().hustle.audience === 0, String(p().hustle.audience));
  const gameIdx = C.crimeById("hustling").subcrimes.findIndex((x) => x.game);
  let blocked = null;
  try { C.attempt(s, "hustling", gameIdx, tape(0.3)); } catch (e) { blocked = e.message; }
  expect("every game is refused while the audience is zero", blocked === "No audience", blocked || "no refusal");
  res = C.attempt(s, "hustling", 0, tape(0.3));
  const aud = p().hustle.audience;
  const gameNerve = p().nerve;
  res = C.attempt(s, "hustling", gameIdx, tape(0.3));
  expect("a game pays from the audience and spends two nerve",
    aud > 0 && res.outcome === "success" && p().hustle.audience < aud && gameNerve - p().nerve === 2,
    aud + " -> " + p().hustle.audience + " nerve " + gameNerve + " -> " + p().nerve);

  // ---- pickpocketing live targets ----------------------------------------
  const live1 = C.livePickpockets(s);
  clock += 200000;
  const live2 = C.livePickpockets(s);
  expect("pickpocketing targets are keyed by instance id and carry a build line, height, weight, activity and expires = started + totalTime - 2s",
    live1.length >= 1 && live1.every((t) => t.id && t.name && t.build && / m$/.test(t.height) && / kg$/.test(t.weight) &&
      t.activity && t.totalTime >= 3000 && t.expires === t.started + t.totalTime - 2000 && t.leftMs > 0),
    live1.map((t) => t.id + ":" + t.name).join(", "));
  expect("the poll list changes by instance id as targets expire and new ones arrive",
    live1.map((t) => t.id).join(",") !== live2.map((t) => t.id).join(",") || live2.some((t) => t.lost),
    live2.map((t) => t.id + (t.lost ? " lost" : "")).join(", "));

  // ---- scamming -----------------------------------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  const n0 = p().nerve;
  res = C.attempt(s, "scamming", 0, tape(0.3));
  expect("Scamming FARM charges 8 and fills the address count",
    res.outcome === "success" && n0 - p().nerve === 8 && p().crimeAddresses > 0, "addresses " + p().crimeAddresses);
  const n1 = p().nerve;
  res = C.attempt(s, "scamming", 1, tape(0.3));
  const scamSub = C.crimeById("scamming").subcrimes[1];
  expect("Scamming SPAM charges 8 and pays the selected template range",
    res.outcome === "success" && n1 - p().nerve === 8 && res.cash >= scamSub.moneyMin && res.cash <= scamSub.moneyMax,
    res.outcome + " $" + res.cash);
  p().crimeSkillBy.scamming = 0;
  let gated = null;
  try { C.attempt(s, { crime: "scamming", sub: 1, template: "Charity" }); } catch (e) { gated = e.message; }
  expect("a scam template keeps its own skill gate", /Requires crime (skill|level) 20/.test(gated || ""), gated || "no refusal");

  // ---- card skimming ------------------------------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  w.RC.items.invAdd(s, "spy_camera", 1);
  w.RC.items.invAdd(s, "card_skimmer", 1);
  w.RC.items.invAdd(s, "personal_computer", 1);
  let n2 = p().nerve;
  res = C.attempt(s, "card_skimming", 0, tape(0.3));
  expect("Card Skimming INSTALL charges 6, consumes items and adds a site with Card Details",
    res.outcome === "success" && n2 - p().nerve === 6 && p().crimeSites.length === 1 && p().crimeSites[0].details > 0 &&
      w.RC.items.invCount(s, "spy_camera") === 0 && w.RC.items.invCount(s, "card_skimmer") === 0,
    "sites " + p().crimeSites.length);
  n2 = p().nerve;
  const c0 = p().cash;
  res = C.attempt(s, "card_skimming", 1, tape(0.3));
  expect("Card Skimming SELL charges 6, sells every detail and clears the sites",
    res.outcome === "success" && n2 - p().nerve === 6 && p().cash > c0 && p().crimeSites.length === 0,
    "cash +" + (p().cash - c0));

  // ---- cracking and forgery gates ----------------------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  let gate = null;
  try { C.attempt(s, "cracking", 0, tape(0.3)); } catch (e) { gate = e.message; }
  expect("Cracking needs a personal computer and the course", /Personal Computer/.test(gate || ""), gate || "no refusal");
  w.RC.items.invAdd(s, "personal_computer", 1);
  p().courses = ["cmt1520"];
  res = C.attempt(s, "cracking", 0, tape(0.3));
  expect("Cracking runs once the gate is open", res.outcome === "success", res.outcome);
  const nf = p().nerve;
  res = C.attempt(s, "forgery", 0, tape(0.3));
  expect("Forgery BEGIN PROJECT costs 5 and advances a step",
    res.outcome === "success" && nf - p().nerve === 5 && p().forgery.step === 1, "step " + p().forgery.step);

  // ---- action door and the removed old bridge ----------------------------
  s = w.RC.save.newGame();
  w.__rift.state = s;
  p().nerve = 500;
  p().jailUntil = 0;
  let r = await post("crime", { crime: "search_for_cash", sub: 0 });
  expect("the crime action answers through the registry",
    r.status === 200 && r.body.result && ["success", "fail", "criticalFail"].indexOf(r.body.result.outcome) >= 0,
    r.status + " " + (r.body.error || (r.body.result && r.body.result.outcome)));
  r = await post("crime", { id: "shoplift", sub: 0 });
  expect("the old page short id is refused, not translated",
    r.status === 400 && /no such crime/.test(r.body.error || ""), r.body.error);
  r = await post("crime", { crime: "arson", inquire: true, target: "Bazaar (Anon Starter)" });
  expect("INQUIRE is logged through the crime action and costs no nerve",
    r.status === 200 && r.body.result && /You inquired about the Bazaar \(Anon Starter\) Arson job/.test((r.body.result.lines || []).join(" ")) && p().nerve === 500,
    JSON.stringify(r.body.result || r.body.error));
  const bridge = w.__rift.crimes();
  expect("the bridge still serves thirteen rows with the fields the bundle reads",
    bridge.length === 13 && bridge.every((row) => row.name && typeof row.nerve === "number" && Array.isArray(row.cash) && row.cash.length === 2),
    bridge.length + " rows");
  expect("the bridge's crimeChance still answers for the bundle",
    typeof w.__rift.crimeChance({ id: "search_for_cash", enhancer: null }) === "number");

  // ---- fixed tape repeatability ------------------------------------------
  const a = w.RC.save.newGame(), b = w.RC.save.newGame();
  a.player.nerve = 100; b.player.nerve = 100;
  a.player.id = "same"; b.player.id = "same";
  clock = 1800002000000;
  const realRnd = w.RC.env.rnd;
  w.RC.env.rnd = LCG(7);
  const one = C.attempt(a, { crime: "graffiti", sub: 0 });
  w.RC.env.rnd = LCG(7);
  const two = C.attempt(b, { crime: "graffiti", sub: 0 });
  w.RC.env.rnd = realRnd;
  expect("a crime attempt lands the same twice under a pinned clock and dice",
    JSON.stringify(one) === JSON.stringify(two), one.outcome + " / " + two.outcome);

  w.RC.env.provide(() => Date.now(), () => Math.random());
  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " crime checks passed");
  process.exit(failed ? 1 : 0);
})();
