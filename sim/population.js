/* Population economy run: N independent players, each playing P actions.
   Every number comes from the shipped shim.js action handlers inside jsdom.

   A "play" is one action (a crime, a shift, a fight, a mission); the clock
   moves four minutes between plays, so 100 plays is about 6.7 hours of play.
   The players do not share a market; each runs its own copy of the city, which
   is what the shim ships. Transfers between players therefore cannot happen,
   so the faucet total is money the game itself minted.

   Usage: node sim/population.js <players> <playsPerPlayer> [seed] [outfile] */
"use strict";

const fs = require("fs");
const path = require("path");
const { makeSim, wealth, classify, CRIMES, JOBS, MIN, START } = require("./sim.js");

const ROOT = path.join(__dirname, "..");
const STEP = 4 * MIN;

const PROFILES = [
  // weight, name, work-first, crime-first, fights
  [0.30, "worker", true, false, 1],
  [0.50, "criminal", false, true, 0],
  [0.20, "balanced", false, false, 1]
];

function pickProfile(rnd) {
  const r = rnd();
  let acc = 0;
  for (const row of PROFILES) {
    acc += row[0];
    if (r <= acc) return row;
  }
  return PROFILES[PROFILES.length - 1];
}

function bestCrime(p, allowed) {
  let best = null;
  for (const c of CRIMES) {
    if (c.req > p.level || c.nerve > p.nerve) continue;
    const chance = Math.max(10, Math.min(96, c.base + (p.level - c.req) * 1.4));
    // A job that lands three times in four is what a player who has to pay
    // his own bail can afford; the old 55% line fed the cells.
    if (chance < 55) continue;
    if (allowed && allowed.indexOf(c.id) === -1) continue;
    const ev = (chance / 100) * ((c.cash[0] + c.cash[1]) / 2) / c.nerve;
    if (!best || ev > best.ev) best = { crime: c, ev };
  }
  return best;
}

async function runPlayer(index, plays, seed, rnd) {
  const sim = makeSim(seed);
  const ledger = {};
  let seen = new Set();
  let actions = 0;
  const add = (cat, sign, amount) => {
    const r = ledger[cat] || (ledger[cat] = { in: 0, out: 0, n: 0 });
    if (sign > 0) r.in += amount; else r.out += amount;
    r.n += 1;
  };
  const harvest = () => {
    const s = sim.st();
    for (const e of (s && s.events) || []) {
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      const c = classify(e.text);
      if (c) add(c.cat, c.sign, c.amount);
    }
  };
  const act = async (action, extra) => {
    const r = await sim.act(action, extra);
    actions++;
    harvest();
    return r;
  };

  await sim.act("reset");
  await sim.act("rename", { name: "Player " + (index + 1) });
  const startWealth = wealth(sim.st());

  const profile = pickProfile(rnd);
  let jobSet = false, courseSet = false, factionSet = false;

  for (let play = 0; play < plays; play++) {
    sim.advance(STEP);
    harvest();

    let s = sim.st(), p = s.player;
    // A sentence is dead time, but a fee is dead money. The engine prices bail
    // at mins * 10 * level (nine times less than the old rule assumed), so pay
    // only when the fee is small against the pocket and the plays left can earn
    // it back. Otherwise serve the time and keep the cash.
    if (p.jailUntil > sim.now()) {
      const mins = Math.ceil((p.jailUntil - sim.now()) / MIN);
      const cost = Math.max(100, mins * 10 * Math.max(1, p.level));
      const remaining = plays - play;
      const worthIt = cost <= p.cash * 0.05 && cost <= 50 * remaining;
      if (!worthIt) continue;
      if ((await act("bail")).error) continue;
      s = sim.st();
      p = s.player;
    }

    if (!jobSet) {
      const job = JOBS.filter((j) => j.req <= p.level).sort((a, b) => b.pay - a.pay)[0];
      if (job) { await act("takeJob", { id: job.id }); jobSet = true; }
    }
    if (!courseSet) {
      const courses = [["business", 1], ["fitness", 1], ["psych", 2], ["law_c", 3], ["biology", 4], ["chem", 6]];
      const next = courses.filter((c) => c[1] <= p.level).sort((a, b) => b[1] - a[1])[0];
      if (next) { await act("enroll", { id: next[0] }); courseSet = true; }
    }
    if (!factionSet) {
      const f = [["crew", 1], ["syndicate", 3], ["ironrow", 6]].filter((x) => x[1] <= p.level).sort((a, b) => b[1] - a[1])[0];
      if (f) { await act("joinFaction", { id: f[0] }); factionSet = true; }
    }
    if (p.merits > 0) {
      const m = (p.meritSpent.gym || 0) < 10 ? "gym" : (p.meritSpent.energy || 0) < 10 ? "energy" : "crime";
      await act("spendMerit", { id: m });
      p = sim.st().player;
    }

    // Up to three paying actions per play: whatever resources the clock handed
    // back get spent instead of being left on the floor.
    for (let k = 0; k < 3; k++) {
      p = sim.st().player;
      if (profile[2] && p.jobPoints >= 1) {
        if (!(await act("work")).error) continue;
      }
      // Only take a risk the pocket can undo: the fee for half an hour behind
      // bars stays in hand, so a failed job never turns into a lost run.
      const bailReserve = 30 * 10 * Math.max(1, p.level);
      const crime = p.cash >= bailReserve ? bestCrime(p) : null;
      if (crime) {
        if (!(await act("crime", { id: crime.crime.id })).error) continue;
      }
      if (p.jobPoints >= 1) {
        if (!(await act("work")).error) continue;
      }
      if (profile[4] && p.energy >= 10) {
        const target = (s.rivals || []).filter((r) => r.status === "ok" && r.level <= p.level)
          .sort((a, b) => a.level - b.level)[0];
        if (target && !(await act("attack", { targetId: target.id })).error) continue;
      }
      break;
    }

    await act("claimMission");
  }

  // The last play can still end behind bars. The run is over, so the rest of
  // the sentence is booked as served: no fee, no earnings, no clock. The closing
  // snapshot is a free player, not a cell block.
  let finalState = sim.st();
  let servedMinutes = 0;
  if (finalState.player.jailUntil > sim.now()) {
    servedMinutes = Math.ceil((finalState.player.jailUntil - sim.now()) / MIN);
    finalState.player.jailUntil = 0;
    finalState.player.jailSince = 0;
  }

  const s = finalState;
  const endWealth = wealth(s);
  const faucets = {}, sinks = {};
  let minted = 0, burned = 0;
  for (const cat of Object.keys(ledger)) {
    const row = ledger[cat];
    if (row.in) { faucets[cat] = row.in; minted += row.in; }
    if (row.out) { sinks[cat] = row.out; burned += row.out; }
  }
  const out = {
    profile: profile[1], level: s.player.level, actions,
    startWealth: Math.round(startWealth),
    cash: Math.round(s.player.cash),
    bank: Math.round((s.bank && s.bank.balance) || 0),
    items: Math.round(wealth(s) - s.player.cash - ((s.bank && s.bank.balance) || 0) + (((s.bank && s.bank.loans) || []).reduce((n, l) => n + l.balance, 0))),
    netWorth: Math.round(endWealth),
    earned: Math.round(endWealth - startWealth),
    minted: Math.round(minted),
    burned: Math.round(burned),
    faucets, sinks, servedMinutes, jail: s.player.jailUntil > sim.now()
  };
  return out;
}

function seedRandom(seed) {
  let a = seed | 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stats(values) {
  const v = values.slice().sort((a, b) => a - b);
  const sum = v.reduce((n, x) => n + x, 0);
  const at = (q) => v[Math.min(v.length - 1, Math.max(0, Math.floor((v.length - 1) * q)))];
  return {
    min: Math.round(v[0]), max: Math.round(v[v.length - 1]),
    mean: Math.round(sum / v.length), median: Math.round(at(0.5)),
    p10: Math.round(at(0.1)), p90: Math.round(at(0.9)), total: Math.round(sum)
  };
}

function summarize(rows, meta) {
  const earned = rows.map((r) => r.earned);
  const worth = rows.map((r) => r.netWorth);
  const minted = rows.reduce((n, r) => n + r.minted, 0);
  const burned = rows.reduce((n, r) => n + r.burned, 0);
  const cash = rows.reduce((n, r) => n + r.cash, 0);
  const wealthTotal = rows.reduce((n, r) => n + r.netWorth, 0);
  const richest = rows.reduce((a, b) => (b.netWorth > a.netWorth ? b : a));
  const poorest = rows.reduce((a, b) => (b.netWorth < a.netWorth ? b : a));
  const bestEarner = rows.reduce((a, b) => (b.earned > a.earned ? b : a));
  const worstEarner = rows.reduce((a, b) => (b.earned < a.earned ? b : a));
  const byProfile = {};
  for (const r of rows) {
    const p = byProfile[r.profile] || (byProfile[r.profile] = { n: 0, earned: 0, worth: 0 });
    p.n++; p.earned += r.earned; p.worth += r.netWorth;
  }
  for (const k of Object.keys(byProfile)) {
    byProfile[k].meanEarned = Math.round(byProfile[k].earned / byProfile[k].n);
    byProfile[k].meanWorth = Math.round(byProfile[k].worth / byProfile[k].n);
  }
  const faucets = {};
  for (const r of rows) for (const k of Object.keys(r.faucets)) faucets[k] = (faucets[k] || 0) + r.faucets[k];

  return {
    generated: new Date().toISOString(),
    model: {
      players: rows.length, playsPerPlayer: meta.plays, minutesPerPlay: 4,
      hours: (meta.plays * 4) / 60, seed: meta.seed, engine: "shim.js"
    },
    totals: {
      minted: Math.round(minted), burned: Math.round(burned), netCreated: Math.round(minted - burned),
      wealth: Math.round(wealthTotal), cashHeld: Math.round(cash),
      playersInJail: rows.filter((r) => r.jail).length
    },
    earned: stats(earned), worth: stats(worth), faucets,
    richest: { name: "Player " + (rows.indexOf(richest) + 1), profile: richest.profile, netWorth: richest.netWorth, earned: richest.earned, cash: richest.cash },
    poorest: { name: "Player " + (rows.indexOf(poorest) + 1), profile: poorest.profile, netWorth: poorest.netWorth, earned: poorest.earned, cash: poorest.cash },
    bestEarner: { name: "Player " + (rows.indexOf(bestEarner) + 1), profile: bestEarner.profile, earned: bestEarner.earned, netWorth: bestEarner.netWorth },
    worstEarner: { name: "Player " + (rows.indexOf(worstEarner) + 1), profile: worstEarner.profile, earned: worstEarner.earned, netWorth: worstEarner.netWorth },
    byProfile
  };
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--merge") {
    const outFile = args[1];
    const files = args.slice(2);
    const rows = [];
    let plays = 100;
    for (const f of files) {
      const d = JSON.parse(fs.readFileSync(f, "utf8"));
      rows.push.apply(rows, d.rows || []);
      if (d.summary && d.summary.model) plays = d.summary.model.playsPerPlayer;
    }
    const summary = summarize(rows, { plays, seed: 0 });
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify({ summary, rows }, null, 1));
    console.log(JSON.stringify(summary, null, 1));
    console.log("merged " + rows.length + " players -> " + outFile);
    return;
  }

  const players = Number(args[0] || 100);
  const plays = Number(args[1] || 100);
  const seed = Number(args[2] || 1);
  const outFile = args[3] || path.join(ROOT, "artifacts", "population-" + players + ".json");
  const offset = Number(args[4] || 0);

  const rows = [];
  const t0 = Date.now();
  const rnd = seedRandom(seed);
  for (let i = 0; i < players; i++) {
    rows.push(await runPlayer(offset + i, plays, seed + (offset + i) * 7919, rnd));
    if ((i + 1) % 50 === 0 || i === players - 1) {
      console.log("[" + players + "+" + offset + "] " + (i + 1) + "/" + players + " in " + ((Date.now() - t0) / 1000).toFixed(0) + "s");
    }
  }

  const summary = summarize(rows, { plays, seed });
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify({ summary, rows }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  console.log("wrote " + path.relative(process.cwd(), outFile));
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
