/* Does the recovery suite actually change 90-day battle stats?
   Runs the same scenario twice, same seed, once with suite buying enabled. */
const fs = require("fs");
const path = require("path");
const { runScenario, DAY } = require("./sim.js");

const DAYS = Number(process.argv[2] || 90);

const base = [
  { name: "clicker", seed: 7, sessionHours: 6, trainer: "click" },
  { name: "maxtrain", seed: 11, sessionHours: 6, trainer: "max" }
];

function pick(o) {
  const f = o.final, st = o.stats;
  return {
    battle: f.battle, str: f.str, def: f.def, spd: f.spd, dex: f.dex,
    level: f.level, netWorth: f.netWorth, cash: f.cash, bank: f.bank,
    ceiling: st.ceiling, fitted: st.fitted, fitSpent: st.fitSpent,
    trainStats: st.trainStats, trains: st.trains,
    happyBought: st.happyBought, happyCost: st.happyCost
  };
}

(async () => {
  const out = {};
  for (const cfg of base) {
    const off = await runScenario({ ...cfg, days: DAYS, upgrades: false });
    const on = await runScenario({ ...cfg, days: DAYS, upgrades: true, name: cfg.name + "+fitout" });
    out[cfg.name] = { off: pick(off.out), on: pick(on.out) };
    // where the gap opens up, every 15 days
    const curve = [];
    for (let d = 15; d <= DAYS; d += 15) {
      curve.push({ day: d, off: off.out.series[d - 1].battle, on: on.out.series[d - 1].battle });
    }
    out[cfg.name].curve = curve;
    out[cfg.name].delta = {
      battle: on.out.final.battle - off.out.final.battle,
      pct: Math.round((on.out.final.battle / off.out.final.battle - 1) * 1000) / 10
    };
    console.log(`[fitout] ${cfg.name}: ${off.out.final.battle} -> ${on.out.final.battle} ` +
      `(+${out[cfg.name].delta.battle}, ${out[cfg.name].delta.pct}%), ` +
      `suites ${on.out.stats.fitted} costing $${on.out.stats.fitSpent.toLocaleString()}`);
  }
  fs.mkdirSync(path.join(__dirname, "..", "artifacts"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "..", "artifacts", "fitout-experiment.json"), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
