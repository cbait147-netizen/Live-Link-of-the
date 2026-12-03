#!/usr/bin/env node
/* The auto-desk sizing sweep.
 *
 * Runs the real shim in jsdom against a seeded tape and reports, for each
 * config, the six-hour return and the worst peak-to-trough drawdown of the
 * marked-to-market book. Equity is sampled every game minute by default, so a
 * drawdown between two ten-minute samples cannot be smoothed away.
 *
 *   node sim/botsweep.js --seeds 1,2,3 --hours 6 --sample 60 \
 *     --configs "12/3=size:0.12,maxPositions:3;20/4=size:0.2,maxPositions:4"
 *
 * Every config in a run faces the identical tape for a seed: the same seeded
 * Math.random, the same $100M book, the same clean exchange and warm-up. The
 * clock is frozen before the reset too, so the tape's step count comes from the
 * steps asked for rather than from how long the reset took on this run: two wire
 * runs of the same seeds report the same numbers.
 * Options: --seeds, --hours, --sample (seconds between equity samples),
 * --start (cash), --shim (path to a shim to test), --json (machine output).
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const ROOT = path.join(__dirname, "..");

function arg(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  return i === -1 ? fallback : process.argv[i + 1];
}

const SEEDS = String(arg("seeds", "1,2,3")).split(",").map((n) => Number(n.trim())).filter((n) => n > 0);
const HOURS = Number(arg("hours", 6));
const SAMPLE = Number(arg("sample", 60));                 // seconds of game time per sample
const START_CASH = Number(arg("start", 100000000));
const SHIM = path.resolve(ROOT, arg("shim", "shim.js"));
const JSON_OUT = process.argv.includes("--json");
const CONFIGS = String(arg("configs", "12%/3=size:0.12,maxPositions:3;20%/4=size:0.2,maxPositions:4"))
  .split(";").filter(Boolean).map((part) => {
    const eq = part.indexOf("=");
    const label = eq === -1 ? part : part.slice(0, eq);
    const cfg = {};
    if (eq !== -1 && part.slice(eq + 1).trim()) {
      for (const pair of part.slice(eq + 1).split(",")) {
        const [k, v] = pair.split(":").map((s) => s.trim());
        if (k) cfg[k] = Number(v);
      }
    }
    return { label: label.trim(), cfg };
  });

// A seeded stream so every config on a seed walks the same tape.
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

async function run(config, seed) {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
    virtualConsole: new VirtualConsole()
  });
  const w = dom.window;
  w.Response = w.Response || Response;
  w.fetch = () => Promise.reject(new Error("off"));
  w.scrollTo = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
  w.Math.random = seeded(seed);
  w.eval(fs.readFileSync(SHIM, "utf8"));

  const act = async (action, extra) => {
    const res = await w.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action }, extra))
    });
    return res.json();
  };

  // The tape steps on Date.now, so the clock is frozen before the reset: the
  // tape starts at exactly the instant the sweep steps from, and a run's step
  // count is the steps asked for rather than however much wall time the reset
  // happened to take. Freezing it afterwards left the first step to land a
  // step or two off, which was enough to walk a different tape on a rerun.
  let clock = w.Date.now();
  w.Date.now = () => clock;

  await act("reset");
  await act("rename", { name: "Sweep" });
  w.__rift.state.player.cash = START_CASH;
  w.__rift.state.exchange = undefined;
  await act("refresh");

  const ex = () => w.__rift.exchange;
  const cash = () => w.__rift.state.player.cash;
  const mark = () => cash() + ex().value();

  // Long enough for the slow average and the 90-step channel to be real.
  const warm = Math.max(120, Number(ex().botCfg.slow) + 40);
  for (let i = 0; i < warm; i++) { clock += 1000; await act("refresh"); }

  Object.assign(ex().botCfg, config.cfg);
  const start = mark();
  let peak = start, maxDd = 0, samples = 0, lowest = start;
  await act("stockBot", { on: 1 });

  const stepMs = Number(ex().stepMs) || 1000;
  const chunk = SAMPLE * 1000;
  for (let t = 0; t < HOURS * 3600 * 1000; t += chunk) {
    clock += chunk;
    await act("refresh");
    const eq = mark();
    samples++;
    lowest = Math.min(lowest, eq);
    peak = Math.max(peak, eq);
    const dd = (peak - eq) / peak;
    if (dd > maxDd) maxDd = dd;
  }

  const bot = ex().bot();
  const end = mark();
  const trades = ex().history();
  // The window's animation loop outlives the run; left open it keeps the
  // process alive after the rows are printed.
  dom.window.close();
  return {
    config: config.label,
    seed: seed,
    pct: +(((end - start) / start) * 100).toFixed(2),
    dd: +(maxDd * 100).toFixed(2),
    samples: samples,
    stepMs: stepMs,
    fills: bot.trades,
    wins: bot.wins,
    strategies: bot.strats || {},
    byKind: trades.reduce(function (m, t) {
      var k = t.kind || "other";
      m[k] = m[k] || { n: 0, pl: 0, wins: 0 };
      m[k].n++; m[k].pl += t.pl || 0; if ((t.pl || 0) > 0) m[k].wins++;
      return m;
    }, {}),
    closed: trades.length,
    closedWins: trades.filter((t) => t.pl > 0).length,
    start: Math.round(start),
    end: Math.round(end),
    open: bot.positions.length,
    working: bot.orders.length
  };
}

(async () => {
  const rows = [];
  for (const seed of SEEDS) {
    for (const config of CONFIGS) {
      const row = await run(config, seed);
      rows.push(row);
      if (!JSON_OUT) {
        console.log(JSON.stringify(row));
      }
    }
  }
  if (JSON_OUT) {
    console.log(JSON.stringify(rows, null, 2));
    process.exit(0);
  }
  // averages per config
  const by = {};
  for (const r of rows) (by[r.config] = by[r.config] || []).push(r);
  console.log("\nconfig       return%          drawdown%        fills   samples");
  var kindTotals = {};
  for (const r of rows) {
    for (const k in r.byKind) {
      kindTotals[k] = kindTotals[k] || { n: 0, pl: 0, wins: 0, label: r.config };
      kindTotals[k].n += r.byKind[k].n;
      kindTotals[k].pl += r.byKind[k].pl;
      kindTotals[k].wins += r.byKind[k].wins;
    }
  }
  for (const label of Object.keys(by)) {
    const list = by[label];
    const avg = (k) => list.reduce((a, r) => a + r[k], 0) / list.length;
    console.log(
      label.padEnd(12) +
      (avg("pct").toFixed(2) + " (min " + Math.min(...list.map((r) => r.pct)).toFixed(2) + ")").padEnd(17) +
      (avg("dd").toFixed(2) + " (max " + Math.max(...list.map((r) => r.dd)).toFixed(2) + ")").padEnd(17) +
      (avg("fills").toFixed(0)).padEnd(8) + list[0].samples
    );
  }
  console.log("\nstrategy      trades  win%   net P/L (all seeds, all configs)");
  for (const k of Object.keys(kindTotals).sort(function (x, y) { return kindTotals[y].pl - kindTotals[x].pl; })) {
    const t = kindTotals[k];
    console.log(k.padEnd(14) + String(t.n).padEnd(8) + ((100 * t.wins / t.n).toFixed(0) + "%").padEnd(7) + "$" + Math.round(t.pl).toLocaleString("en-US"));
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
