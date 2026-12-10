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
  expect("forty-three subcrimes", subs === 43, subs + " subcrimes");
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

  // ---- the action door ----------------------------------------------------
  s.player.jailUntil = 0;
  let r = await post("crime", { crime: "graffiti", sub: 0 });
  expect("the crime action answers through the registry",
    r.status === 200 && r.body.result && ["success", "fail", "criticalFail"].indexOf(r.body.result.outcome) >= 0,
    r.status + " " + (r.body.error || (r.body.result && r.body.result.outcome)));

  r = await post("crime", { crime: "shoplift", sub: 0 });
  expect("an old id is refused by name, not as an unknown action",
    r.status === 400 && /no such crime/.test(r.body.error || ""), r.body.error);

  // Every name the modules register must reach a real reply.
  const names = ["casino", "spinWheel", "companyReport", "stock", "factionHit", "factionUpgrade",
    "buyGym", "use", "promote", "accept", "completeMission", "decline", "refill", "buyMerit",
    "resetMerits", "sellProperty", "race", "pawn", "list", "fly"];
  const missing = names.filter((n) => !w.RC.actions.has(n));
  expect("every module action is registered", missing.length === 0, missing.join(", ") || "20/20");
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

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " crime checks passed");
  process.exit(failed ? 1 : 0);
})();
