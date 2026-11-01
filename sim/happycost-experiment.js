/* What share of the happiness bar should a training session cost? The rule is
   max(140, share * current happiness); share 0 is the old flat 140 and is the
   baseline here. Runs the same 90-day Max Train player at each share.

   Two modes, because the price binds differently for each:
     stacked   has the recovery suite (happiness ceiling 50,000+, the endgame)
     unfitted  ceiling still 50,000 and no cash for suites (early/mid game)

   Each run gets its own child process: a 90-day scenario keeps a jsdom window
   alive and eighteen of them in one heap runs Node out of memory.

   Usage: node --max-old-space-size=3000 sim/happycost-experiment.js [days] */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const DAYS = Number(process.argv[2] || 90);
const SHARES = [0, 0.02, 0.03, 0.05, 0.1];
const SEEDS = [7, 11, 13];
const MODES = [
  { name: "stacked", upgrades: true },
  { name: "unfitted", upgrades: false }
];

function pick(out) {
  const f = out.final, st = out.stats;
  const curve = [];
  for (let d = 15; d <= DAYS; d += 15) curve.push({ day: d, battle: out.series[d - 1].battle });
  return {
    battle: f.battle, level: f.level, netWorth: f.netWorth,
    ceiling: st.ceiling, fitted: st.fitted, fitSpent: st.fitSpent,
    trainStats: st.trainStats, trains: st.trains,
    happyBought: st.happyBought, happyCost: st.happyCost,
    spentHappy: st.spentHappy, spentEnergy: st.spentEnergy,
    curve
  };
}

/* ---- child mode: one scenario, one JSON line on stdout ------------------ */
if (process.argv.includes("--one")) {
  const i = process.argv.indexOf("--one");
  const mode = MODES.find(m => m.name === process.argv[i + 1]);
  const share = Number(process.argv[i + 2]);
  const seed = Number(process.argv[i + 3]);
  require("./sim.js").runScenario({
    name: `${mode.name}-${share}`, seed, days: DAYS, sessionHours: 6,
    trainer: "max", upgrades: mode.upgrades, happyShare: share
  }).then(({ out }) => {
    process.stdout.write("RESULT " + JSON.stringify(pick(out)) + "\n");
    process.exit(0);
  }).catch(e => { console.error(e); process.exit(1); });
} else {
  const out = { days: DAYS, shares: SHARES, seeds: SEEDS, rows: [] };
  for (const mode of MODES) {
    for (const share of SHARES) {
      const runs = [];
      for (const seed of SEEDS) {
        const log = execFileSync(process.execPath,
          ["--max-old-space-size=3000", __filename, String(DAYS), "--one", mode.name, String(share), String(seed)],
          { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
        const line = log.split("\n").filter(l => l.startsWith("RESULT ")).pop();
        if (!line) throw new Error(`no result for ${mode.name} @${share} seed ${seed}:\n${log}`);
        runs.push(JSON.parse(line.slice(7)));
      }
      const mean = k => Math.round(runs.reduce((a, r) => a + r[k], 0) / runs.length);
      const row = {
        mode: mode.name, share,
        battle: mean("battle"), trainStats: mean("trainStats"), trains: mean("trains"),
        happyBought: mean("happyBought"), happyCost: mean("happyCost"),
        spentHappy: mean("spentHappy"), fitted: mean("fitted"),
        netWorth: mean("netWorth"),
        curve: runs[0].curve.map((c, i) => ({
          day: c.day,
          battle: Math.round(runs.reduce((a, r) => a + r.curve[i].battle, 0) / runs.length)
        }))
      };
      out.rows.push(row);
      console.log(`[happycost] ${mode.name} share ${share}: battle ${row.battle.toLocaleString()} ` +
        `(${row.trains} sessions, ${row.trainStats.toLocaleString()} gain, ` +
        `${row.spentHappy.toLocaleString()} happiness spent, ${row.happyBought.toLocaleString()} bought for $${row.happyCost.toLocaleString()})`);
    }
  }
  fs.mkdirSync(path.join(__dirname, "..", "artifacts"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "..", "artifacts", "happycost-experiment.json"), JSON.stringify(out, null, 1));
  console.log("[happycost] wrote artifacts/happycost-experiment.json");
  process.exit(0);
}
