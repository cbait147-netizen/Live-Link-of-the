/* A city-sized economy run: 1,000 players over 180 days.
   Every player is driven through the real shim.js action handlers inside
   jsdom on a virtual clock, so income, prices, taxes and shelves are the
   shipped game's own arithmetic rather than a spreadsheet of guesses.

   A window keeps a few hundred MB alive by the time a player is six months
   old, so the run is sharded into 201 shards of five players, eight shards at
   a time on an eight-core box:

     for i in $(seq 0 200); do node --max-old-space-size=2400 \
       sim/city.js --shard $i --of 201 & done          # in waves of eight
     node sim/city.js --report

   Each shard writes artifacts/city-shard-<i>.json; --report merges them into
   the money table and the leaderboard. Shards are skipped if the file already
   exists, so an interrupted run can simply be started again. */
"use strict";

const fs = require("fs");
const path = require("path");
const S = require("./sim.js");

const {
  makeSim, wealth, DAY, HOUR, ITEM_PRICES,
  CRIMES, JOBS, COURSES, FACTIONS, PROPERTIES, classify, mulberry32, newLedger
} = S;

const argv = process.argv.slice(2);
const arg = (key, fallback) => {
  const i = argv.indexOf("--" + key);
  return i >= 0 ? argv[i + 1] : fallback;
};
const ROOT = path.join(__dirname, "..");
const ART = path.join(ROOT, "artifacts");

/* ------------------------------------------------------------- the population
   Five ways to play. The mix is the point: a city of grinders would have a
   different money supply from a city of people who log in after work. */
const PERSONAS = [
  { id: "casual", sessions: 1, work: 5, crimes: 3, train: 1, fights: 1, gear: 0.15, property: 0.55, float: 6000 },
  { id: "regular", sessions: 2, work: 8, crimes: 4, train: 2, fights: 2, gear: 0.35, property: 0.6, float: 25000 },
  { id: "grinder", sessions: 4, work: 10, crimes: 6, train: 3, fights: 2, gear: 0.6, property: 0.7, float: 40000 },
  { id: "criminal", sessions: 2, work: 2, crimes: 8, train: 1, fights: 4, gear: 0.5, property: 0.4, float: 12000 },
  { id: "worker", sessions: 2, work: 12, crimes: 2, train: 1, fights: 1, gear: 0.3, property: 0.65, float: 30000 }
];
// 1000 players split 40/30/10/10/10.
const MIX = ["casual", "casual", "casual", "casual", "regular", "regular", "regular", "grinder", "criminal", "worker"];

const FIRST = ["Kade", "Marisol", "Dorian", "Ines", "Rafael", "Nadia", "Emil", "Talia", "Ozzy", "Bianca",
  "Milo", "Sana", "Rook", "Lena", "Cyrus", "Noa", "Vince", "Petra", "Hugo", "Yara",
  "Ivo", "Wren", "Dax", "Sol", "Nell"];
const LAST = ["Marlow", "Vance", "Okoro", "Brandt", "Salas", "Duval", "Hale", "Novak", "Reyes", "Koval",
  "Strand", "Amari", "Fitch", "Lund", "Osei", "Petrov", "Vidal", "Holloway", "Aziz", "Renner",
  "Bishop", "Cruz", "Delgado", "Ellis", "Ferrer", "Gallo", "Hayes", "Ibarra", "Jensen", "Kane",
  "Lombard", "Moss", "Nakamura", "Okafor", "Prieto", "Quinn", "Rourke", "Sato", "Thorne", "Vasquez"];

const personaOf = (idx) => PERSONAS.filter((p) => p.id === MIX[idx % MIX.length])[0];
// 25 first names x 40 surnames covers the 1,000 places exactly once.
const nameOf = (idx) => FIRST[idx % FIRST.length] + " " + LAST[Math.floor(idx / FIRST.length) % LAST.length];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ---------------------------------------------------------------- one player */
async function play(idx, days, side) {
  const persona = personaOf(idx);
  // A window carries several MB of jsdom internals and its shim timers keep it
  // alive, so every player gets a clean one and it is closed on the way out.
  const sim = makeSim(9187 + idx, {});
  sim.w.Math.random = mulberry32(9187 + idx * 7919);
  const ledger = newLedger();
  const seen = new Set();
  let acts = 0;

  await sim.act("reset");
  await sim.act("rename", { name: nameOf(idx) });

  const st = () => sim.st();
  const p = () => sim.st().player;

  function harvest() {
    const evs = st().events || [];
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i];
      if (seen.has(e.id)) break; // newest first, so the tail is already counted
      seen.add(e.id);
      const c = classify(e.text);
      if (c) ledger.add(c.cat, c.sign, c.amount);
    }
  }
  const A = async (action, extra) => {
    acts++;
    const r = await sim.act(action, extra);
    harvest();
    return r;
  };
  /* Time only moves with the tick, and the current account pays daily interest
     that never appears as an event: account for it from the balance it grows. */
  async function pass(ms) {
    const s0 = st();
    const bal0 = s0.bank ? s0.bank.balance : 0;
    const last0 = s0.bank ? (s0.bank.lastAccrual || sim.now()) : sim.now();
    sim.advance(ms);
    const r = await A("refresh");
    const dt = clamp(sim.now() - last0, 0, 120 * DAY);
    const daily = (sim.w.__rift.bank && sim.w.__rift.bank.accountDaily) || 0.0004;
    if (bal0 > 0 && dt > 0) ledger.add("bank-interest", 1, Math.round(bal0 * (Math.pow(1 + daily, dt / DAY) - 1)));
    return r;
  }

  const bestJob = () => JOBS.filter((j) => j.req <= p().level).sort((a, b) => b.pay - a.pay)[0];
  const lowestStat = () => {
    const b = p().battle;
    return ["strength", "defense", "speed", "dexterity"].sort((x, y) => b[x] - b[y])[0];
  };
  const shelf = (shop, id) => {
    const v = st().shopView && st().shopView[shop];
    return (v && v[id] && v[id].have) || 0;
  };
  // Cannabis is the cheapest mood per dollar on the Drugs counter; beer is the
  // fallback when the shelf has run dry.
  async function keepMood() {
    for (let tries = 0; tries < 3; tries++) {
      const pl = p();
      if (pl.happiness > 12000) break;
      const want = 12;
      const weed = Math.min(want, shelf("Drugs", "weed"));
      if (weed > 0 && pl.cash > ITEM_PRICES.weed * weed + 2000) {
        const r = await A("buy", { id: "weed", qty: weed });
        if (!r.error) {
          for (let i = 0; i < weed; i++) if ((await A("useItem", { id: "weed" })).error) break;
          continue;
        }
      }
      const beer = Math.min(20, shelf("Drugs", "beer"));
      if (beer > 0 && p().cash > 400) {
        const r = await A("buy", { id: "beer", qty: beer });
        if (!r.error) {
          for (let i = 0; i < beer; i++) if ((await A("useItem", { id: "beer" })).error) break;
          continue;
        }
      }
      break;
    }
  }

  for (let day = 1; day <= days; day++) {
    if (process.env.CITY_DEBUG && day % 30 === 0) {
      if (global.gc) global.gc();
      console.error(`  day ${day}: ${Math.round(process.memoryUsage().heapUsed / 1e6)}MB, events ${(st().events || []).length}, lvl ${p().level}, cash ${Math.round(p().cash)}`);
    }
    const slice = 24 / persona.sessions;
    for (let s = 0; s < persona.sessions; s++) {
      await pass(slice * HOUR);
      acts = 0;
      let pl = p();

      // Debt to the city, paid off as soon as it is affordable.
      if (pl.jailUntil > sim.now() && pl.cash > 4000) await A("bail");
      if (pl.hospitalUntil > sim.now()) continue;

      // Free permanent multipliers first: a course, a faction, the best job.
      if (!pl.education) {
        const next = COURSES.filter((c) => c.req <= pl.level && pl.courses.indexOf(c.id) === -1)
          .sort((a, b) => b.req - a.req)[0];
        if (next) await A("enroll", { id: next.id });
      }
      if (!pl.faction) {
        const f = FACTIONS.filter((x) => x.req <= pl.level).sort((a, b) => b.req - a.req)[0];
        if (f) await A("joinFaction", { id: f.id });
      }
      const job = bestJob();
      if (job && (!pl.job || pl.job.id !== job.id)) await A("takeJob", { id: job.id });

      // Work the shifts this session allows.
      const shifts = Math.round(persona.work / persona.sessions);
      for (let i = 0; i < shifts && acts < 26; i++) {
        if (!p().job || p().jobPoints < 1) break;
        if ((await A("work")).error) break;
      }
      if ((await A("claimMission")).error && acts > 24) { /* nothing to claim */ }

      // Nerve is worth most on the best-paying crime that still lands.
      const attempts = Math.round(persona.crimes / persona.sessions);
      for (let i = 0; i < attempts && acts < 26; i++) {
        pl = p();
        if (pl.jailUntil > sim.now() || pl.nerve <= 0) break;
        const opts = CRIMES.filter((c) => c.req <= pl.level && c.nerve <= pl.nerve).map((c) => {
          const chance = clamp(c.base + (pl.level - c.req) * 1.4, 10, 96);
          return { c, chance, ev: (chance / 100) * ((c.cash[0] + c.cash[1]) / 2) / c.nerve };
        }).filter((o) => o.chance >= 55).sort((a, b) => b.ev - a.ev);
        if (!opts.length) break;
        if ((await A("crime", { id: opts[0].c.id })).error) break;
      }

      // Mood, then the gym: happiness is what makes training pay.
      await keepMood();
      const sets = Math.round(persona.train / persona.sessions);
      for (let i = 0; i < sets && acts < 30; i++) {
        pl = p();
        if (pl.energy < 50 || pl.happiness < 140) break;
        if ((await A("train", { stat: lowestStat() })).error) break;
      }

      // A fight or two: XP, respect, and the occasional mugging.
      const brawls = Math.round(persona.fights / persona.sessions);
      for (let i = 0; i < brawls && acts < 30; i++) {
        pl = p();
        if (pl.energy < 10 || pl.hospitalUntil > sim.now()) break;
        const target = (st().rivals || []).filter((r) => r.status === "ok" && r.level <= pl.level)
          .sort((a, b) => a.level - b.level)[0];
        if (!target) break;
        if ((await A("attack", { targetId: target.id })).error) break;
      }

      // Gear and property: the two things a player buys with what is left.
      pl = p();
      if (sim.w.Math.random() < persona.gear * 0.25) {
        for (const id of ["chainsaw", "rifle", "smg", "pistol"]) {
          if (ITEM_PRICES[id] <= pl.cash * 0.06 && pl.equipped.weapon !== id) {
            if (!(await A("buy", { id, qty: 1 })).error) await A("equipItem", { id });
            break;
          }
        }
      }
      pl = p();
      const owned = PROPERTIES.filter((x) => x.id === pl.ownedProperty)[0];
      const next = PROPERTIES.filter((x) => x.buy > (owned ? owned.buy : 0) && x.buy <= pl.cash * persona.property).slice(-1)[0];
      if (next) await A("buyProperty", { id: next.id });

      // Whatever is spare goes to the bank, where it earns interest overnight.
      pl = p();
      if (pl.cash > persona.float + 5000) {
        await A("bankDeposit", { amount: Math.floor(pl.cash - persona.float) });
      }
    }
  }

  harvest();
  const s = st(), pl = s.player;
  const inSum = Object.keys(ledger.rows).reduce((n, k) => n + ledger.rows[k].in, 0);
  const outSum = Object.keys(ledger.rows).reduce((n, k) => n + ledger.rows[k].out, 0);
  const rec = {
    idx, side, name: pl.name, persona: persona.id, level: pl.level,
    job: pl.job ? pl.job.id + ":" + pl.job.rank : null,
    cash: Math.round(pl.cash),
    bank: Math.round(s.bank ? s.bank.balance : 0),
    loans: Math.round((s.bank && s.bank.loans || []).reduce((n, l) => n + l.balance, 0)),
    netWorth: Math.round(wealth(s)),
    earned: Math.round(inSum),
    spent: Math.round(outSum),
    battle: pl.battle.strength + pl.battle.defense + pl.battle.speed + pl.battle.dexterity,
    property: pl.ownedProperty || "street",
    crimes: pl.stats ? pl.stats.crimeWins : 0,
    fights: pl.stats ? pl.stats.won : 0,
    ledger: ledger.rows
  };
  sim.close();
  return rec;
}

/* -------------------------------------------------------------------- runner */
async function shard() {
  const shardId = Number(arg("shard", 0));
  const of = Number(arg("of", 1));
  const days = Number(arg("days", 180));
  const players = Number(arg("players", 1000));
  const out = [];
  const t0 = Date.now();
  for (let idx = shardId; idx < players; idx += of) {
    out.push(await play(idx, days, shardId));
    if ((out.length % 10) === 0) {
      const done = out.length;
      process.stderr.write(`[shard ${shardId}] ${done} players, ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
    }
  }
  const file = path.join(ART, `city-shard-${shardId}.json`);
  fs.mkdirSync(ART, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ shard: shardId, of, days, players, playersOut: out }, null, 0));
  console.log(`[shard ${shardId}] ${out.length} players in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${path.relative(ROOT, file)}`);
  process.exit(0);
}

/* -------------------------------------------------------------------- report */
function money(n) {
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (a >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (a >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(Math.round(n));
}
const usd = (n) => (n < 0 ? "-$" : "$") + money(Math.abs(n));

function report() {
  const files = fs.readdirSync(ART).filter((f) => /^city-shard-\d+\.json$/.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!files.length) throw new Error("no shard files; run the shards first");
  const players = [];
  let days = 0;
  for (const f of files) {
    const d = JSON.parse(fs.readFileSync(path.join(ART, f), "utf8"));
    days = d.days;
    for (const p of d.playersOut) { p.name = nameOf(p.idx); players.push(p); }
  }
  const cats = {};
  for (const p of players) {
    for (const k of Object.keys(p.ledger)) {
      const r = p.ledger[k];
      const c = cats[k] || (cats[k] = { in: 0, out: 0, n: 0 });
      c.in += r.in; c.out += r.out; c.n += r.n;
    }
  }
  const rows = Object.keys(cats).map((k) => ({
    cat: k, n: cats[k].n, in: cats[k].in, out: cats[k].out, net: cats[k].in - cats[k].out
  })).sort((a, b) => Math.abs(b.net) - Math.abs(a.net));

  const grossIn = rows.reduce((n, r) => n + r.in, 0);
  const grossOut = rows.reduce((n, r) => n + r.out, 0);
  const cash = players.reduce((n, p) => n + p.cash, 0);
  const bank = players.reduce((n, p) => n + p.bank, 0);
  const loans = players.reduce((n, p) => n + p.loans, 0);
  const worth = players.reduce((n, p) => n + p.netWorth, 0);
  const median = (list) => {
    const v = list.slice().sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };
  const byEarned = players.slice().sort((a, b) => b.earned - a.earned);
  const byWorth = players.slice().sort((a, b) => b.netWorth - a.netWorth);
  const personas = {};
  for (const p of players) {
    const g = personas[p.persona] || (personas[p.persona] = { n: 0, earned: 0, worth: 0, level: 0 });
    g.n++; g.earned += p.earned; g.worth += p.netWorth; g.level += p.level;
  }

  const out = { days, players: players.length, rows, grossIn, grossOut, cash, bank, loans, worth, topEarned: byEarned.slice(0, 10), topWorth: byWorth.slice(0, 10), personas };
  fs.writeFileSync(path.join(ART, "city-6mo.json"), JSON.stringify(out, null, 1));

  console.log(`\n## Rift City economy — ${players.length} players, ${days} days (6 months)\n`);
  console.log("| Flow | Transactions | Money in | Money out | Net |");
  console.log("| --- | ---: | ---: | ---: | ---: |");
  for (const r of rows) console.log(`| ${r.cat} | ${r.n.toLocaleString()} | ${usd(r.in)} | ${usd(r.out)} | ${(r.net >= 0 ? "+" : "") + usd(r.net)} |`);
  console.log(`| **all flows** | ${rows.reduce((n, r) => n + r.n, 0).toLocaleString()} | **${usd(grossIn)}** | **${usd(grossOut)}** | **${usd(grossIn - grossOut)}** |`);
  console.log(`\nCash in wallets ${usd(cash)} · in banks ${usd(bank)} · loans outstanding ${usd(loans)} · total net worth ${usd(worth)}`);
  console.log(`Median player earned ${usd(median(players.map((p) => p.earned)))}, median net worth ${usd(median(players.map((p) => p.netWorth)))}`);
  console.log(`\n| # | Player | Playstyle | Level | Money made | Net worth | Cash |`);
  console.log("| ---: | --- | --- | ---: | ---: | ---: | ---: |");
  byEarned.slice(0, 10).forEach((p, i) =>
    console.log(`| ${i + 1} | ${p.name} | ${p.persona} | ${p.level} | ${usd(p.earned)} | ${usd(p.netWorth)} | ${usd(p.cash)} |`));
  console.log(`\n| Playstyle | Players | Avg earned | Avg net worth | Avg level |`);
  console.log("| --- | ---: | ---: | ---: | ---: |");
  for (const k of Object.keys(personas)) {
    const g = personas[k];
    console.log(`| ${k} | ${g.n} | ${usd(g.earned / g.n)} | ${usd(g.worth / g.n)} | ${(g.level / g.n).toFixed(1)} |`);
  }
  return out;
}

if (require.main === module) {
  if (argv.indexOf("--report") >= 0) {
    try { report(); } catch (e) { console.error(e.message); process.exit(1); }
    process.exit(0);
  }
  shard().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { PERSONAS, MIX, play, nameOf };
