/* Xanax pricing experiment.

   Loads the real shim.js in jsdom, overrides only the Xanax row (effects and
   price), fills energy with that one item, and trains it all away. The result
   is cash-per-battle-stat with the game's own gym formula, so the question
   "what should a 500 energy pill cost" has a measured answer instead of a guess.

   Usage: node sim/xanax-experiment.js                                        */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.join(__dirname, "..");

const ORIGINAL = '    xanax: { id: "xanax", name: "Xanax", cat: "drug", price: 21000, happiness: 500, energy: 500, desc: "+500 happiness, +500 energy." },';
const SOURCE = fs.readFileSync(path.join(ROOT, "shim.js"), "utf8");

function load({ price, happiness, energy, itemId }) {
  const xanax = `    xanax: { id: "xanax", name: "Xanax", cat: "drug", price: ${price}, happiness: ${happiness}, energy: ${energy}, desc: "test" },`;
  if (SOURCE.indexOf(ORIGINAL) === -1) throw new Error("xanax row not found in shim.js");
  const src = SOURCE.replace(ORIGINAL, xanax);
  const dom = new JSDOM(`<!doctype html><html><body></body></html>`,
    { url: "http://localhost:3000/", runScripts: "outside-only" });
  const w = dom.window;
  let now = Date.parse("2026-01-01T00:00:00Z");
  w.Date.now = () => now;
  w.Response = w.Response || Response;
  w.eval(src);
  const act = async (action, extra) => (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra || {}))
  })).json();
  return { w, act, st: () => w.__rift && w.__rift.state };
}

/* Empty -> full energy with one item, then train the whole bar away. */
async function measure({ price, happiness, itemId, pillHappy = 500, pillEnergy = 500 }) {
  const sim = load({ price, happiness: pillHappy, energy: pillEnergy, itemId });
  await sim.act("reset");
  await sim.act("rename", { name: "Test" });
  const p = sim.st().player;
  p.level = 20;
  p.battle = { strength: 5000, defense: 5000, speed: 5000, dexterity: 5000 };
  p.energy = 0;
  p.happiness = happiness;
  p.cash = 5e6;
  p.jailUntil = 0;
  p.hospitalUntil = 0;

  // How many of this item fills the 1500 energy cap from empty?
  const per = itemId === "xanax" ? pillEnergy : 22;
  let qty = Math.ceil(1500 / per);
  const buy = await sim.act("buy", { id: itemId, qty });
  if (buy.error) throw new Error(itemId + ": " + buy.error);
  const cost = buy.result.cost;
  const used = [];
  for (let i = 0; i < qty; i++) {
    const r = await sim.act("useItem", { id: itemId });
    if (r.error) { used.push(i); break; } // energy full or none left
    used.push(i);
  }
  const energy = sim.st().player.energy;
  const before = sim.st().player.battle.strength;
  const train = await sim.act("trainMax", { stat: "strength" });
  if (train.error) throw new Error(itemId + " train: " + train.error);
  const gained = sim.st().player.battle.strength - before;
  try { sim.w.close(); } catch (e) {}
  return {
    item: itemId, price: itemId === "xanax" ? price : buy.result.cost / qty,
    bought: qty, used: used.length, cost, energy,
    sessions: train.result.sessions, gained,
    happySpent: Math.round(train.result.happinessSpent || 0),
    cashPerStat: cost / gained
  };
}

(async () => {
  const HAPPY = [10000, 50000, 150000];
  const rows = [];
  for (const h of HAPPY) {
    const push = async (o) => {
      const r = await measure(o);
      r.label = o.itemId === "speed" ? "Amphetamine"
        : (o.pillEnergy === 15 ? "Xanax 520/15" : "Xanax 500/500");
      r.happiness = h;
      rows.push(r);
    };
    await push({ price: 15000, happiness: h, pillHappy: 520, pillEnergy: 15, itemId: "xanax" });
    await push({ price: 900, happiness: h, pillHappy: 500, pillEnergy: 500, itemId: "speed" });
    for (const price of [15000, 18500, 21000, 22000, 30000]) await push({ price, happiness: h, itemId: "xanax" });
  }
  fs.writeFileSync(path.join(ROOT, "artifacts", "xanax-experiment.json"), JSON.stringify(rows, null, 2));

  const head = "  happiness  item               price    energy  sessions      stat     $/stat";
  for (const h of HAPPY) {
    console.log("\n== happiness " + h.toLocaleString() + " ==");
    console.log(head);
    for (const r of rows.filter((x) => x.happiness === h)) {
      console.log("  " + String(r.happiness).padStart(9) + "  " + r.label.padEnd(16) +
        String(r.price).padStart(6) + String(r.energy).padStart(9) +
        String(r.sessions).padStart(9) + String(r.gained).padStart(10) +
        ("$" + r.cashPerStat.toFixed(2)).padStart(11));
    }
  }

  console.log("\n== break-even price for a 500 energy pill (energy parity with Amphetamine) ==");
  for (const h of HAPPY) {
    const block = rows.filter((x) => x.happiness === h);
    const speed = block.find((x) => x.item === "speed");
    const perEnergy = speed.cost / speed.energy;
    console.log("  happiness " + String(h).padStart(6) + ": amphetamine $" + perEnergy.toFixed(2) +
      "/energy -> 500 energy = $" + Math.round(perEnergy * 500) +
      " per pill (1500 energy = 3 pills = $" + Math.round(perEnergy * 1500) + ")");
  }
})().catch((e) => { console.error(e); process.exit(1); });
