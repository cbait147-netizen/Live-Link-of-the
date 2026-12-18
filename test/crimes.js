/* M13: Crimes 2.0 and the shared action door. Checks the module's table, the
   three outcomes on a fixed tape, and that every action a module registers
   answers through /api/action instead of "Unknown action". */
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
  const p = () => w.__rift.state.player;

  // ---- the table ----------------------------------------------------------
  expect("thirteen crimes", C.CRIMES.length === 13, C.CRIMES.length + " crimes");
  const subs = C.CRIMES.reduce((n, c) => n + (c.subcrimes || []).length, 0);
  expect("ninety subcrimes", subs === 90, subs + " subcrimes");
  const nerveOf = (crime, name) => {
    const c = C.crimeById(crime), s = (c.subcrimes || []).find((x) => x.name === name);
    return s ? s.nerve : null;
  };
  const wiki = [
    ["card_skimming", "Install", 6], ["card_skimming", "Sell details", 6], ["card_skimming", "Recover", 4],
    ["burglary", "Scouting", 3], ["burglary", "Focused Scouting", 9], ["burglary", "Casing", 2],
    ["burglary", "Burglarize", 6],
    ["hustling", "Gather", 4], ["hustling", "Games", 2],
    ["disposal", "Abandoning", 6], ["disposal", "Burying", 8], ["disposal", "Burning", 10],
    ["disposal", "Sinking", 12], ["disposal", "Dissolving", 14],
    ["cracking", "Brute-Forcing", 7], ["cracking", "Cracking", 5],
    ["arson", "Breach", 3], ["arson", "Place", 5], ["arson", "Ignite", 5],
    ["arson", "Stoke", 5], ["arson", "Dampen", 5], ["arson", "Collect", 2],
    ["scamming", "Farm emails", 8], ["scamming", "Concern", 3],
    ["bootlegging", "Collect funds", 1]
  ];
  const wrong = wiki.filter((r) => nerveOf(r[0], r[1]) !== r[2]);
  expect("every wiki nerve cost is the number its page prints", wrong.length === 0,
    wrong.map((r) => r[0] + "/" + r[1] + " " + nerveOf(r[0], r[1]) + " not " + r[2]).join(", ") || wiki.length + " rows");
  expect("pickpocketing runs on its twenty-two targets at five nerve",
    C.crimeById("pickpocketing").subcrimes.length === 22 &&
      C.crimeById("pickpocketing").subcrimes.every((s) => s.nerve === 5),
    C.crimeById("pickpocketing").subcrimes.length + " targets");
  expect("eight categories, six of them released",
    C.CATEGORIES.length === 8 && C.CATEGORIES.indexOf("Theft") === 0,
    C.CATEGORIES.join(", "));
  expect("the three outcomes keep their module numbers",
    C.BASE_SUCCESS === 0.55 && C.CRIT_FAIL === 0.06 && C.CHAIN_STEP === 0.02 &&
      C.CHAIN_MAX === 0.5 && C.DEMORALISED === 0.35,
    [C.BASE_SUCCESS, C.CRIT_FAIL, C.CHAIN_STEP, C.CHAIN_MAX, C.DEMORALISED].join(", "));

  // ---- three thousand attempts on a fixed tape ----------------------------
  // Skill at its 100 ceiling, the tape pinned to seed 18729, so the plan's
  // acceptance counts repeat exactly on every run.
  const real = w.Math.random;
  w.Math.random = LCG(18729);
  const s = w.__rift.state;
  s.player.crimeSkill = 100;
  s.player.crimeChain = 0;
  s.player.demoralised = 0;
  // Every attempt costs nerve, so the tape is supplied with enough of it to
  // run all 3,000 attempts and still leave enough for the action-door checks.
  s.player.nerve = 1e9;
  const tally = { success: 0, fail: 0, criticalFail: 0 };
  for (let i = 0; i < 3000; i++) {
    s.player.jailUntil = 0;
    tally[C.attempt(s, "graffiti", 0).outcome] += 1;
  }
  w.Math.random = real;
  expect("3,000 attempts: 2,570 success and 330 fail",
    tally.success === 2570 && tally.fail === 330, tally.success + " / " + tally.fail);
  expect("3,000 attempts: 100 critical fails put the player inside",
    tally.criticalFail === 100, tally.criticalFail + " critical fails");

  // ---- nerve ----------------------------------------------------------------
  s.player.nerve = 20;
  const before = s.player.nerve;
  const sub = C.crimeById("shoplifting").subcrimes[0];
  C.attempt(s, "shoplifting", 0);
  expect("a subcrime spends its wiki nerve cost", s.player.nerve === before - sub.nerve,
    before + " -> " + s.player.nerve + " (cost " + sub.nerve + ")");
  s.player.nerve = sub.nerve - 1;
  let low = null;
  try { C.attempt(s, "shoplifting", 0); } catch (e) { low = e.message; }
  expect("an attempt below the nerve cost is refused, not charged",
    !!low && /nerve/.test(low) && s.player.nerve === sub.nerve - 1, low || "no refusal");
  s.player.nerve = 1e9;

  // ---- the action door ----------------------------------------------------
  s.player.jailUntil = 0;
  let r = await post("crime", { crime: "graffiti", sub: 0 });
  expect("the crime action answers through the registry",
    r.status === 200 && r.body.result && ["success", "fail", "criticalFail"].indexOf(r.body.result.outcome) >= 0,
    r.status + " " + (r.body.error || (r.body.result && r.body.result.outcome)));

  // The page sends {id}, an older caller sends {crime}. Both must reach the
  // same crime with the same numbers.
  s.player.jailUntil = 0;
  const tape = () => { const real = w.Math.random; w.Math.random = () => 0.2; return () => { w.Math.random = real; }; };
  s.player.crimeChain = 0;
  s.player.demoralised = 0;
  s.player.cash = 1000;
  let done = tape();
  const byCrime = await post("crime", { crime: "search_for_cash", sub: 0 });
  done();
  s.player.crimeChain = 0;
  s.player.demoralised = 0;
  s.player.cash = 1000;
  done = tape();
  const byId = await post("crime", { id: "search_for_cash", sub: 0 });
  done();
  expect("the page shape {id} reaches the crime and pays cash, ce and cs",
    byId.status === 200 && byId.body.result && byId.body.result.outcome === "success" &&
      byId.body.result.cash > 0 && byId.body.result.ce > 0 && byId.body.result.cs > 0,
    byId.status + " " + JSON.stringify(byId.body.result || byId.body.error));
  expect("{id} and {crime} give the same result",
    JSON.stringify(byCrime.body.result) === JSON.stringify(byId.body.result),
    JSON.stringify(byCrime.body.result) + " / " + JSON.stringify(byId.body.result));
  expect("an unknown id is refused by name",
    (await post("crime", { id: "money_laundering" })).body.error === "There is no such crime.",
    (await post("crime", { id: "money_laundering" })).body.error);
  // The old page's five short ids are translated, not refused.
  const translated = await post("crime", { id: "shoplift", sub: 0 });
  expect("an old page id reaches its crime",
    translated.status === 200 && translated.body.result && translated.body.result.crime === "shoplifting",
    translated.status + " " + JSON.stringify(translated.body.result || translated.body.error));

  // The old page sends {id} and no sub. Each row prints a nerve cost, and the
  // charge has to be the number the row printed.
  const printed = { searchcash: 2, copymedia: 3, shoplift: 4, pickpocket: 5 };
  for (const id of Object.keys(printed)) {
    s.player.nerve = 100;
    s.player.jailUntil = 0;
    done = tape();
    const direct = C.attempt(s, C.PAGE_IDS[id] || id, null);
    done();
    const spent = 100 - s.player.nerve;
    expect("the old " + id + " row charges the " + printed[id] + " nerve it prints",
      !!direct && spent === printed[id], "spent " + spent + " " + (direct && direct.outcome));
    s.player.nerve = 100;
    s.player.jailUntil = 0;
    done = tape();
    const res = await post("crime", { id });
    done();
    expect("the old " + id + " row reaches a subcrime through the action door",
      res.status === 200 && !!res.body.result && !/subcrime/.test(res.body.error || ""),
      res.status + " " + (res.body.error || (res.body.result && res.body.result.outcome)));
  }
  {
    // Every click that reaches the engine has a subcrime to run.
    const dead = ["pickpocket", "pickpocketing", "copymedia", "bootlegging", "searchcash", "search_for_cash",
      "shoplift", "shoplifting", "card_skimming", "burglary", "hustling", "disposal", "cracking", "arson",
      "scamming", "forgery", "graffiti"];
    const missing = [];
    for (const id of dead) {
      const crime = C.crimeById(C.PAGE_IDS[id] || id);
      if (!crime || !C.subcrimeFor(crime, null)) missing.push(id);
    }
    expect("every crime a page can click has a subcrime to run", missing.length === 0, missing.join(", ") || dead.length + " ids");
  }

  r = await post("crime", { crime: "shoplift", sub: 0 });
  expect("an old id is refused by name, not as an unknown action",
    r.status === 400 && /no such crime/.test(r.body.error || ""), r.body.error);

  // ---- the rows the page draws -------------------------------------------
  const bridge = w.__rift.crimes();
  expect("the bridge serves the module's rows in its order",
    bridge.length === C.CRIMES.length && bridge.every((row, i) => row.id === C.CRIMES[i].id),
    bridge.length + " rows");
  expect("every row carries the fields the page reads",
    bridge.every((row) => row.name && typeof row.nerve === "number" && typeof row.desc === "string" &&
      typeof row.icon === "string" && typeof row.req === "number" && typeof row.xp === "number" &&
      typeof row.jail === "number" && Array.isArray(row.cash) && row.cash.length === 2),
    "id/name/nerve/desc/icon/req/xp/jail/cash");
  const retiredIds = ["larceny", "armed", "smuggle", "virus", "assassinate", "cartheft", "pawnshop",
    "counterfeit", "kidnap", "arms", "bombing", "hacking"];
  expect("the twelve crimes Torn does not have are not served",
    bridge.every((row) => retiredIds.indexOf(row.id) < 0),
    bridge.map((row) => row.id).length + " ids, none retired");
  expect("each row's nerve is the cost a sub-less click pays",
    bridge.every((row) => row.nerve === C.pageNerveCost(C.crimeById(row.id))),
    bridge.map((row) => row.nerve).join(","));
  {
    const offRows = [];
    for (const row of bridge) {
      s.player.nerve = 100;
      s.player.jailUntil = 0;
      s.player.crimeChain = 0;
      s.player.demoralised = 0;
      const before = s.player.nerve;
      done = tape();
      const res = C.attempt(s, row.id, null);
      done();
      const spent = before - s.player.nerve;
      if (!(res && res.ok && spent === row.nerve)) {
        offRows.push(row.id + " printed " + row.nerve + " spent " + spent);
      }
    }
    expect("a click on every row spends the nerve the row prints", offRows.length === 0,
      offRows.join("; ") || bridge.length + " rows");
    s.player.nerve = 100;
    s.player.jailUntil = 0;
  }

  // Every name the modules register must reach a real reply.
  const names = ["companyReport", "stock", "factionHit", "factionUpgrade",
    "buyGym", "use", "promote", "accept", "completeMission", "decline", "refill", "buyMerit",
    "resetMerits", "sellProperty", "race", "pawn", "list", "fly"];
  const missing = names.filter((n) => !w.RC.actions.has(n));
  expect("every module action is registered", missing.length === 0, missing.join(", ") || "18/18");
  for (const name of names) {
    const reply = await post(name, {});
    expect(name + " gives a real reply", !(reply.body && reply.body.error === "Unknown action."),
      reply.status + " " + (reply.body.error || "ok"));
  }

  // ---- spendMerit reaches the merits table --------------------------------
  p().merits = 5;
  p().meritSpent.brawn = 0;
  r = await post("spendMerit", { id: "brawn" });
  expect("spendMerit returns 200 and charges one merit",
    r.status === 200 && p().merits === 4 && p().meritSpent.brawn === 1,
    r.status + " " + (r.body.error || p().merits + " merits left"));
  r = await post("buyMeritUpgrade", { merit: "brawn" });
  expect("buyMeritUpgrade is the same action at the module's price of two",
    r.status === 200 && p().merits === 2 && p().meritSpent.brawn === 2,
    r.status + " " + (r.body.error || p().merits + " merits left"));

  // Issue #71 part 1: attempt returns the lines it wrote to the event log.
  {
    s.player.nerve = 100;
    const seen = [];
    const orig = w.RC.events.append;
    w.RC.events.append = function (st, cat, text, o) { seen.push(text); return orig.apply(this, arguments); };
    w.Math.random = LCG(18729);
    let good = null, bad = null, crit = null, mismatch = null;
    for (let i = 0; i < 60 && !(good && bad && crit); i++) {
      s.player.nerve = 100;
      s.player.jailUntil = 0;
      seen.length = 0;
      const res = C.attempt(s, "graffiti", 0);
      if (!res || !Array.isArray(res.lines) || JSON.stringify(res.lines) !== JSON.stringify(seen)) {
        mismatch = JSON.stringify(res && res.lines) + " vs " + JSON.stringify(seen);
        break;
      }
      if (res.outcome === "success" && res.cs > 0 && res.lines.length === 2) good = res;
      if (res.outcome === "fail") bad = res;
      if (res.outcome === "criticalFail") crit = res;
    }
    w.RC.events.append = orig;
    w.Math.random = real;
    expect("attempt returns a lines array holding exactly what it logged",
      !mismatch && !!good && !!bad && !!crit,
      mismatch || [good && good.lines.length, bad && bad.lines[0], crit && crit.lines[0]].join(" | "));
  }

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " crime checks passed");
  process.exit(failed ? 1 : 0);
})();
