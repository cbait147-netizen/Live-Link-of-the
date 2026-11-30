/* Headless 3-month economy simulation for Rift City.
   Drives the real shim.js action handlers inside jsdom on a virtual clock, so
   every number below comes from the shipped game code, not from a model.

   Usage:  node sim/sim.js [days] [--json out.json]
   Writes artifacts/economy-sim.json and prints a summary. */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, "..");

const MIN = 60000, HOUR = 3600000, DAY = 24 * HOUR, WEEK = 7 * DAY;
const START = Date.parse("2026-01-01T00:00:00Z");

/* ---- content mirrors, used only to choose actions (same numbers as shim) --- */
const CRIMES = [
  { id: "shoplift", nerve: 2, req: 1, base: 84, cash: [140, 420] },
  { id: "pickpocket", nerve: 3, req: 1, base: 77, cash: [220, 700] },
  { id: "cartheft", nerve: 5, req: 2, base: 68, cash: [800, 2400] },
  { id: "mugging", nerve: 6, req: 3, base: 64, cash: [900, 3000] },
  { id: "burglary", nerve: 7, req: 4, base: 61, cash: [1600, 4400] },
  { id: "forgery", nerve: 8, req: 6, base: 57, cash: [2400, 6200] },
  { id: "armed", nerve: 11, req: 8, base: 51, cash: [5200, 13000] },
  { id: "smuggle", nerve: 14, req: 11, base: 46, cash: [9000, 23000] },
  { id: "heist", nerve: 18, req: 15, base: 39, cash: [22000, 48000] },
  { id: "kidnap", nerve: 22, req: 20, base: 33, cash: [42000, 94000] }
];
const JOBS = [
  { id: "grocery", req: 1, pay: 2400 },
  { id: "army", req: 3, pay: 3800 },
  { id: "medical", req: 5, pay: 5200 },
  { id: "law", req: 8, pay: 7000 },
  { id: "education", req: 10, pay: 7600 }
];
const COURSES = [
  { id: "business", req: 1 }, { id: "fitness", req: 1 }, { id: "psych", req: 2 },
  { id: "law_c", req: 3 }, { id: "biology", req: 4 }, { id: "chem", req: 6 },
  { id: "compsci", req: 8 }, { id: "military", req: 10 }
];
const FACTIONS = [
  { id: "crew", req: 1 }, { id: "syndicate", req: 3 },
  { id: "ironrow", req: 6 }, { id: "nightfall", req: 10 }
];
const PROPERTIES = [
  { id: "trailer", buy: 24000 }, { id: "apartment", buy: 180000 },
  { id: "semi", buy: 620000 }, { id: "villa", buy: 2400000 },
  { id: "penthouse", buy: 9000000 }, { id: "castle", buy: 26000000 },
  { id: "island", buy: 90000000 }
];
const ITEM_PRICES = {
  knife: 350, bat: 700, pistol: 4800, smg: 16000, rifle: 42000, chainsaw: 120000,
  jacket: 900, vest: 8500, riot: 35000, exo: 110000,
  sfak: 260, fak: 620, morphine: 1250, blood: 980,
  beer: 18, weed: 400, lsd: 1600, xanax: 150000, speed: 900, edrink: 1100, fhc: 4500,
  uk_plush: 7570, uk_watch: 18920, mx_figurine: 15100, mx_bracelet: 33300,
  ca_syrup: 7420, ca_moose: 14350, jp_sword: 56600, jp_neon: 23300,
  ch_gold: 227300, za_diamond: 143900,
  mx_sombrero: 11000, jp_lacquer: 38000, za_beads: 7200, za_wine: 16000, ch_watch: 96000
};
const BANK_WEEKLY = { bond2: 0.0045, term: 0.007, bond16: 0.0095, bond26: 0.012 };
const BANK_LOCK = { bond2: 2, term: 4, bond16: 8, bond26: 13 };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------------------------------------------- the harness */
function makeSim(seed, overrides) {
  const dom = new JSDOM(`<!doctype html><html><body></body></html>`,
    { url: "http://localhost:3000/", runScripts: "outside-only" });
  const w = dom.window;
  let now = START;
  w.Date.now = () => now;
  w.Math.random = mulberry32(seed);
  w.Response = w.Response || Response;
  // The only rule the harness rewrites: what a training session costs in
  // happiness per point of gain. It is a module constant in shim.js, so
  // substituting it at load time lets a scenario change the price without
  // touching the shipped rule.
  let source = fs.readFileSync(path.join(ROOT, "shim.js"), "utf8");
  if (overrides && overrides.happyPerStat !== undefined) {
    const from = "GYM_HAPPY_PER_STAT = 4";
    if (source.indexOf(from) === -1) throw new Error("gym happiness per stat not found in shim.js");
    source = source.replace(from, "GYM_HAPPY_PER_STAT = " + overrides.happyPerStat);
  }
  w.eval(source);

  const st = () => w.__rift && w.__rift.state;
  async function act(action, extra) {
    const res = await w.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action }, extra || {}))
    });
    return res.json();
  }
  async function me() { return (await w.fetch("/api/me")).json(); }
  return {
    w, dom, st, act, me,
    close() { try { dom.window.close(); } catch (e) { /* already gone */ } },
    advance(ms) { now += ms; },
    now() { return now; },
    setNow(v) { now = v; }
  };
}

/* ------------------------------------------------------------- wealth + ledger */
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function itemValue(s) {
  let v = 0;
  const inv = s.player.inventory.slice();
  if (s.player.travel && s.player.travel.bag) v = 0;
  for (const it of inv) {
    const base = ITEM_PRICES[it.id] || 0;
    const mult = (s.prices && s.prices[it.id]) || 1;
    v += base * mult * it.qty;
  }
  return v;
}
function deedValue(s) {
  let v = 0;
  for (const d of s.deeds || []) {
    const m = s.propertyMarket && s.propertyMarket[d.propId];
    v += m ? m.p : 0;
  }
  return v;
}
function positionsValue(s) {
  let v = 0;
  for (const pos of (s.bank && s.bank.positions) || []) {
    const wk = BANK_WEEKLY[pos.plan] || 0, lock = BANK_LOCK[pos.plan] || 0;
    v += pos.principal * Math.pow(1 + wk, lock);
  }
  return v;
}
function debt(s) {
  const loans = (s.bank && s.bank.loans) || [];
  return loans.reduce((n, l) => n + l.balance, 0);
}
function stockValue(s) {
  const x = s.exchange;
  if (!x || !x.shares) return 0;
  let v = 0;
  for (const id of Object.keys(x.shares)) {
    const h = x.shares[id], row = x.rows && x.rows[id];
    if (h && h.qty > 0 && row && row.p > 0) v += h.qty * row.p;
  }
  return v;
}
function wealth(s) {
  // Net worth: what you own minus what you owe. The old version skipped the
  // debt, so borrowing looked like earning.
  return s.player.cash + (s.bank ? s.bank.balance : 0) + positionsValue(s) +
    itemValue(s) + deedValue(s) + stockValue(s) - debt(s);
}
function battleTotal(s) {
  const b = s.player.battle;
  return b.strength + b.defense + b.speed + b.dexterity;
}

/* Every logEvent text that moves cash, mapped to a faucet/sink category. */
const RULES = [
  [/^Payday: \$[\d,]+ in wages, \$([\d,]+) withheld for city tax\./, "tax", -1],
  [/^Cost of living: \$([\d,]+) for rent, food and utilities\./, "living", -1],
  [/^The fence took \$([\d,]+) off the top\./, "fence", -1],
  [/^Vault fee: \$([\d,]+) taken from your current account\./, "vault-fee", -1],
  [/^Worked a shift at .* for \$([\d,]+)\./, "work", 1],
  [/ paid \$([\d,]+) and \d+ XP\./, "crime", 1],
  [/^Sold [\d,]+x .* at \$[\d,]+ each for \$([\d,]+)\./, "market-listing", 1],
  [/^Sold [\d,]+x .* for \$([\d,]+)\./, "item-sale", 1],
  [/^Sold .* for \$([\d,]+) \(agent fee \$([\d,]+)\)/, "deed-sale", 1],
  [/^Sold .* back to the agent for \$([\d,]+)/, "agent-buyback", 1],
  [/^Weekly rent from .*: \$([\d,]+)/, "rent-in", 1],
  [/ rent .* and paid \$([\d,]+) up front/, "rent-in", 1],
  [/^Busted .* out for \$([\d,]+)/, "bust", 1],
  [/^Mission complete: .* \(\+\$([\d,]+)/, "mission", 1],
  [/^You beat .* and mugged \$([\d,]+)/, "mug", 1],
  [/ and mugged \$([\d,]+) off you/, "mugged", -1],
  [/^Bought [\d,]+x .* from .* for \$([\d,]+)\./, "player-market-buy", -1],
  [/^Bought [\d,]+x .* for \$([\d,]+)\./, "shop", -1],
  [/^You bought .* for \$([\d,]+)/, "property-buy", -1],
  [/^Bought .* from .* for \$([\d,]+)/, "deed-buy", -1],
  [/^Paid \$([\d,]+) bail/, "bail", -1],
  [/^Paid a week ahead: \$([\d,]+)/, "rent-out", -1],
  [/^Weekly rent paid to .*: \$([\d,]+)/, "rent-out", -1],
  [/^Loan instalment taken: \$([\d,]+)/, "loan-interest", -1],
  [/^Exchange: bought .* broker fee \$([\d,]+)\.$/, "broker-fee", -1],
  [/^Exchange: sold .* broker fee \$([\d,]+)\.$/, "broker-fee", -1],
  [/^Dividends: \$([\d,]+) from your shares\./, "dividend", 1],
  [/^Property upkeep paid: \$([\d,]+)/, "upkeep", -1],
  [/^Fitted a .* You paid \$([\d,]+)\./, "upgrade", -1],
  [/offset \$([\d,]+) against your arrears/, "arrears", -1]
];

function classify(text) {
  for (const [re, cat, sign] of RULES) {
    const m = re.exec(text);
    if (m) return { cat, sign, amount: parseInt(m[1].replace(/,/g, ""), 10) };
  }
  return null;
}

function newLedger() {
  return { rows: {}, add(cat, sign, amount, day) {
    const r = this.rows[cat] || (this.rows[cat] = { in: 0, out: 0, n: 0 });
    if (sign > 0) r.in += amount; else r.out += amount;
    r.n += 1;
  } };
}

/* ------------------------------------------------------------------- runner */
async function runScenario(cfg) {
  const sim = makeSim(cfg.seed || 7, cfg);
  // A session costs a share of the stack, with the flat 140 as the floor
  // (shim.js: GYM_HAPPY / GYM_HAPPY_SHARE). The share is set per scenario.
  const GYM_FLOOR = 140;
  let eventsSeen = new Set(), txSeen = new Set();
  const ledger = newLedger();
  const series = [];
  const notes = [];
  let interest = 0, trainStats = 0, trains = 0;
  let fitted = 0, fitSpent = 0;
  // The happiness a player may hold: the suite ladder lifts this above 50,000.
  const happyCap = () => (sim.w && sim.w.__rift ? sim.w.__rift.upgrades.ceiling() : 50000);
  let spentEnergy = 0, spentHappy = 0, happyBought = 0, happyCost = 0, fought = 0;

  await sim.act("reset");
  await sim.act("rename", { name: "Sim Player" });

  function harvest() {
    const s = sim.st();
    const evs = s.events || [];
    for (let i = evs.length - 1; i >= 0; i--) {
      const e = evs[i];
      if (eventsSeen.has(e.id)) continue;
      eventsSeen.add(e.id);
      const c = classify(e.text);
      if (c) ledger.add(c.cat, c.sign, c.amount);
    }
    for (const tx of (s.bank && s.bank.tx) || []) {
      if (txSeen.has(tx.id)) continue;
      txSeen.add(tx.id);
    }
  }
  // The current account's daily interest is created, not paid by anyone, and it
  // is only visible as a silent balance change: account for it from the rate the
  // running game actually uses.
  async function T() {
    const s0 = sim.st();
    const bal0 = s0.bank ? s0.bank.balance : 0;
    const last0 = s0.bank ? (s0.bank.lastAccrual || sim.now()) : sim.now();
    sim.advance(cfg.sessionHours * HOUR);
    const r = await sim.me();
    const dt = clamp(sim.now() - last0, 0, 120 * DAY);
    const daily = (sim.w && sim.w.__rift && sim.w.__rift.bank && sim.w.__rift.bank.accountDaily) || 0.0004;
    if (bal0 > 0 && dt > 0) interest += bal0 * (Math.pow(1 + daily, dt / DAY) - 1);
    harvest();
    return r;
  }
  const A = async (action, extra) => { const r = await sim.act(action, extra); harvest(); return r; };

  const snap = () => {
    const s = sim.st(), p = s.player;
    return {
      day: cfg._day, level: p.level, xp: p.xp,
      cash: p.cash, bank: s.bank.balance, invested: positionsValue(s),
      items: itemValue(s), deeds: deedValue(s), netWorth: wealth(s),
      str: p.battle.strength, def: p.battle.defense, spd: p.battle.speed, dex: p.battle.dexterity,
      battle: battleTotal(s), energy: p.energy, happy: p.happiness,
      job: p.job ? p.job.id + ":" + p.job.rank : null,
      merits: p.merits, courses: p.courses.length, faction: p.faction,
      property: p.property, deedsOwned: (s.deeds || []).length,
      ceiling: happyCap(),
      loans: (s.bank.loans || []).length, credit: s.bank.score,
      prices: s.prices ? { weed: s.prices.weed || 1 } : {},
      flows: JSON.parse(JSON.stringify(ledger.rows))
    };
  };

  function itemPriceOf(s, id) {
    const mult = (s.prices && s.prices[id]) || 1;
    return Math.max(1, Math.round(ITEM_PRICES[id] * mult));
  }
  function lowestStat(p) {
    const b = p.battle;
    return ["strength", "defense", "speed", "dexterity"].sort((x, y) => b[x] - b[y])[0];
  }
  async function stackHappiness(target) {
    for (let tries = 0; tries < 14; tries++) {
      const st = sim.st(), pl = st.player;
      const need = target - pl.happiness;
      if (need < 240) break;
      let qty = Math.min(40, Math.ceil(need / 240));
      // The corner shop has a shelf, not a warehouse: take what is on it and
      // come back after the restock.
      const shelf = st.shopView && st.shopView["Drugs"] && st.shopView["Drugs"].weed;
      if (shelf) qty = Math.min(qty, shelf.have);
      if (qty < 1) break;
      if (pl.cash < itemPriceOf(st, "weed") * qty + 3000) break;
      const r = await A("buy", { id: "weed", qty });
      if (r.error) break;
      happyBought += qty * 240; happyCost += r.result.cost;
      for (let i = 0; i < qty; i++) if ((await A("useItem", { id: "weed" })).error) break;
    }
  }

  /* --- one login session, every cfg.sessionHours of game time --- */
  async function session() {
    await T();
    // cfg.dailyGrant models income the scenario does not earn itself (a richer
    // player's take). It is deliberately outside the ledger.
    if (cfg.dailyGrant) {
      const st0 = sim.st();
      st0.player.cash += Math.round((cfg.dailyGrant * cfg.sessionHours) / 24);
    }
    let s = sim.st(), p = s.player;

    // out of jail as fast as a real player would pay for it
    if (p.jailUntil > sim.now()) {
      const mins = Math.ceil((p.jailUntil - sim.now()) / MIN);
      const cost = Math.max(100, mins * 90 * Math.max(1, p.level));
      if (p.cash > cost * 4 + 5000) await A("bail");
    }
    // education: free permanent multipliers, one course at a time
    s = sim.st(); p = s.player;
    if (!p.education) {
      const next = COURSES.filter(c => c.req <= p.level && p.courses.indexOf(c.id) === -1)
        .sort((a, b) => b.req - a.req)[0];
      if (next) await A("enroll", { id: next.id });
    }
    // faction: free multipliers
    s = sim.st(); p = s.player;
    if (!p.faction) {
      const f = FACTIONS.filter(x => x.req <= p.level).sort((a, b) => b.req - a.req)[0];
      if (f) await A("joinFaction", { id: f.id });
    }
    // the best job the level allows
    s = sim.st(); p = s.player;
    const job = JOBS.filter(j => j.req <= p.level).sort((a, b) => b.pay - a.pay)[0];
    if (job && (!p.job || p.job.id !== job.id)) await A("takeJob", { id: job.id });

    // work every job point
    for (let i = 0; i < 30; i++) {
      s = sim.st(); p = s.player;
      if (!p.job || p.jobPoints < 1) break;
      if ((await A("work")).error) break;
    }
    // contracts
    for (let i = 0; i < 3; i++) if ((await A("claimMission")).error) break;
    // spend nerve on the best-paying crime that still lands
    for (let i = 0; i < 12; i++) {
      s = sim.st(); p = s.player;
      if (p.jailUntil > sim.now()) break;
      const opts = CRIMES.filter(c => c.req <= p.level && c.nerve <= p.nerve).map(c => {
        const chance = clamp(c.base + (p.level - c.req) * 1.4, 10, 96);
        return { c, chance, ev: (chance / 100) * ((c.cash[0] + c.cash[1]) / 2) / c.nerve };
      }).filter(o => o.chance >= 55).sort((a, b) => b.ev - a.ev);
      if (!opts.length) break;
      if ((await A("crime", { id: opts[0].c.id })).error) break;
    }
    // merits: gym first, then energy
    s = sim.st();
    while (s.player.merits > 0) {
      const gym = s.player.meritSpent.gym || 0;
      const m = gym < 10 ? "gym" : (s.player.meritSpent.energy || 0) < 10 ? "energy" : "crime";
      if ((await A("spendMerit", { id: m })).error) break;
      s = sim.st();
    }

    // ---- happiness + training (energy belongs to the gym first)
    s = sim.st(); p = s.player;
    const sessions = Math.floor(p.energy / 50);
    if (cfg.trainer === "max") {
      await stackHappiness(happyCap());
      s = sim.st(); p = s.player;
      if (Math.floor(p.energy / 50) >= 1 && p.happiness >= GYM_FLOOR) {
        const r = await A("trainMax", { stat: lowestStat(p) });
        if (!r.error) {
          trainStats += r.result.gain; trains += r.result.sessions;
          spentEnergy += r.result.sessions * 50; spentHappy += r.result.happinessSpent;
        }
      }
    } else {
      const target = cfg.trainer === "lean" ? Math.min(happyCap(), GYM_FLOOR * Math.max(1, sessions) + 2000) : happyCap();
      await stackHappiness(target);
      for (let i = 0; i < 40; i++) {
        s = sim.st(); p = s.player;
        if (p.energy < 50 || p.happiness < GYM_FLOOR) break;
        const r = await A("train", { stat: lowestStat(p) });
        if (r.error) break;
        trainStats += r.result.gain; trains++;
        spentEnergy += 50; spentHappy += r.result.happinessSpent;
      }
    }

    // a couple of fights, for XP and pocket money
    for (let i = 0; i < (cfg.fights === undefined ? 2 : cfg.fights); i++) {
      s = sim.st(); p = s.player;
      if (p.energy < 10 || p.hospitalUntil > sim.now()) break;
      const target = (s.rivals || []).filter(r => r.status === "ok" && r.level <= p.level)
        .sort((a, b) => a.level - b.level)[0];
      if (!target) break;
      if ((await A("attack", { targetId: target.id })).error) break;
      fought++;
    }

    // gear: one weapon and one armour upgrade when the money is there
    s = sim.st(); p = s.player;
    for (const id of ["chainsaw", "rifle", "smg", "pistol"]) {
      if (ITEM_PRICES[id] <= p.cash * 0.05 && p.equipped.weapon !== id) {
        if (!(await A("buy", { id, qty: 1 })).error) await A("equipItem", { id });
        break;
      }
    }
    for (const id of ["exo", "riot", "vest"]) {
      if (ITEM_PRICES[id] <= p.cash * 0.05 && p.equipped.armor !== id) {
        if (!(await A("buy", { id, qty: 1 })).error) await A("equipItem", { id });
        break;
      }
    }

    // property: the best one affordable, kept as the home
    s = sim.st(); p = s.player;
    const owned = PROPERTIES.filter(x => x.id === p.ownedProperty)[0];
    const next = PROPERTIES.filter(x => x.buy > (owned ? owned.buy : 0) && x.buy <= p.cash * (cfg.propertyCash || 0.6)).slice(-1)[0];
    if (next) await A("buyProperty", { id: next.id });

    // fit out: a recovery suite whenever the cash is there and the float survives
    if (cfg.upgrades) {
      s = sim.st(); p = s.player;
      if (p.ownedProperty && sim.w.__rift.upgrades.level("suite") < (cfg.maxSuites || 99)) {
        const cost = sim.w.__rift.upgrades.cost("suite");
        const reserve = cfg.upgradeReserve === undefined ? 150000 : cfg.upgradeReserve;
        const pool = p.cash + (s.bank ? s.bank.balance : 0);
        if (pool >= cost + reserve) {
          if (p.cash < cost) await A("bankWithdraw", { amount: Math.ceil(cost - p.cash) });
          s = sim.st();
          if (s.player.cash >= cost) {
            const r = await A("buyUpgrade", { id: "suite" });
            if (!r.error) { fitted++; fitSpent += r.result.cost; }
          }
        }
      }
    }

    // investor: rent every spare deed out, and buy more to rent
    if (cfg.investor) {
      s = sim.st(); p = s.player;
      for (const d of (s.deeds || []).slice()) {
        if (d.listed || d.tenant || d.id === p.homeDeed) continue;
        const m = s.propertyMarket[d.propId];
        await A("rentOutDeed", { deedId: d.id, weekly: Math.max(50, Math.round((m ? m.p : 0) * 0.06)) });
      }
      let bought = 0;
      for (const prop of PROPERTIES) {
        if (bought >= 4) break;
        s = sim.st(); p = s.player;
        if ((s.deeds || []).length >= (cfg.maxDeeds || 24)) break;
        if (prop.buy <= p.cash * 0.5) { await A("buyProperty", { id: prop.id }); bought++; }
      }
    }

    // bank: park the surplus (current account beats every locked bond)
    s = sim.st(); p = s.player;
    const float = cfg.float || 40000;
    if (p.cash > float + 5000) await A("bankDeposit", { amount: Math.floor(p.cash - float) });
    if (cfg.borrow) {
      s = sim.st();
      const limit = Math.min(60000000, wealth(s) * 0.5);
      if (s.bank.loans.length < 3 && limit > 5000) {
        await A("bankTakeLoan", { amount: Math.min(2000000, Math.floor(limit)), weeks: 26 });
      }
    }
  }

  for (let day = 1; day <= cfg.days; day++) {
    cfg._day = day;
    const perDay = Math.round(24 / cfg.sessionHours);
    for (let i = 0; i < perDay; i++) await session();
    series.push(snap());
  }

  // bank interest is money created out of nothing: add it to the ledger
  ledger.add("bank-interest", 1, Math.round(interest));
  const s = sim.st();
  const out = {
    cfg: { name: cfg.name, days: cfg.days, sessionHours: cfg.sessionHours, trainer: cfg.trainer, investor: !!cfg.investor, borrow: !!cfg.borrow, seed: cfg.seed, upgrades: !!cfg.upgrades, happyPerStat: cfg.happyPerStat === undefined ? 4 : cfg.happyPerStat },
    final: series[series.length - 1],
    series,
    ledger: ledger.rows,
    stats: { trains, trainStats, fought, spentEnergy, spentHappy, happyBought, happyCost, interest: Math.round(interest), fitted, fitSpent, ceiling: happyCap() },
    meta: { events: eventsSeen.size, notes }
  };
  try { sim.w.close(); } catch (e) { /* jsdom already closed */ }
  return { out, sim };
}

module.exports = {
  runScenario, makeSim, wealth, debt, battleTotal, itemValue, deedValue, positionsValue,
  ITEM_PRICES, PROPERTIES, MIN, HOUR, DAY, WEEK, START,
  CRIMES, JOBS, COURSES, FACTIONS, RULES, classify, mulberry32, newLedger
};

if (require.main === module) {
  (async () => {
    const days = Number(process.argv[2] || 90);
    const scenarios = [
      { name: "clicker", seed: 7, days, sessionHours: 6, trainer: "click" },
      { name: "maxtrain", seed: 11, days, sessionHours: 6, trainer: "max" },
      { name: "investor", seed: 23, days, sessionHours: 6, trainer: "click", investor: true, borrow: true },
      { name: "casual", seed: 31, days, sessionHours: 24, trainer: "click" }
    ];
    const report = { generated: new Date().toISOString(), scenarios: {} };
    for (const cfg of scenarios) {
      const t0 = Date.now();
      const { out } = await runScenario(cfg);
      report.scenarios[cfg.name] = out;
      console.log(`[sim] ${cfg.name}: day ${days}, netWorth $${out.final.netWorth.toLocaleString()}, ` +
        `battle ${out.final.battle.toLocaleString()}, level ${out.final.level}, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    }
    fs.mkdirSync(path.join(ROOT, "artifacts"), { recursive: true });
    fs.writeFileSync(path.join(ROOT, "artifacts", "economy-sim.json"), JSON.stringify(report, null, 1));
    console.log("[sim] wrote artifacts/economy-sim.json");
    process.exit(0);
  })().catch(e => { console.error(e); process.exit(1); });
}
