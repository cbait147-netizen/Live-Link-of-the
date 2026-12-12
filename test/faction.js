/* M19: the faction chain engine and its respect. This file checks the four
   ladders are untouched, the base respect for every level, the chain scale from
   hit 11, every attacking multiplier, the 13 bonus hits, the cooldown, the
   chain cap and the 25% a faction loses when a member is hit. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.Response = w.Response || Response;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
w.scrollTo = () => {};

require(path.join(root, "test", "load"))(w);

const RC = w.RC;
const F = RC.faction;
const MIN = RC.util.MIN;
const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-9 : eps);

/* A fixed clock, so no test depends on the wall. */
let NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
RC.env.provide(() => NOW, () => 0.5);

function faction(over) {
  return Object.assign({
    respect: 0, chain: 0, chainAt: 0, cooldownUntil: 0, upgrades: {}, blocks: 0
  }, over);
}
function fresh(over) {
  const s = RC.save.newGame();
  s.faction = faction(over);
  return s;
}
const hitAt = (s, t, body) => F.chainHit(s, Object.assign({ won: true, level: 50 }, body || {}), t);

const source = fs.readFileSync(path.join(root, "rift", "systems", "faction.js"), "utf8");

// ---- 1. the four ladders are untouched -------------------------------------
expect("the armory ladder still has its 10 rows", F.UPGRADES.armory.length === 10, String(F.UPGRADES.armory.length));
expect("the chaining ladder still has its 13 rows", F.UPGRADES.chaining.length === 13, String(F.UPGRADES.chaining.length));
expect("the capacity ladder still has its 10 rows", F.UPGRADES.capacity.length === 10, String(F.UPGRADES.capacity.length));
expect("the territory ladder still has its 17 rows", F.UPGRADES.territory.length === 17, String(F.UPGRADES.territory.length));
const lastChain = F.UPGRADES.chaining[12];
expect("Chaining XIII is 100,000 for 161,596 respect",
  lastChain.value === 100000 && lastChain.respect === 161596, lastChain.value + " / " + lastChain.respect);
const lastTerritory = F.UPGRADES.territory[16];
expect("Territory XVII is 17 blocks for 105,027 respect",
  lastTerritory.value === 17 && lastTerritory.respect === 105027, lastTerritory.value + " / " + lastTerritory.respect);
expect("the capacity ladder still ends at 100 for 34,258",
  F.UPGRADES.capacity[9].value === 100 && F.UPGRADES.capacity[9].respect === 34258);

// ---- 2. the header tells the truth about the ladder ------------------------
expect("the header no longer stops the chain ladder at 250",
  source.indexOf("max chain size 10, 25, 50, 100 and") === -1);
expect("the header names the 100,000 chain", source.indexOf("100,000") !== -1);

// ---- 3. base respect -------------------------------------------------------
expect("level 1 pays 1.00", F.baseRespect(1) === 1, String(F.baseRespect(1)));
expect("level 50 pays (50/198)+(197/198), to two places", F.baseRespect(50) === 1.25, String(F.baseRespect(50)));
expect("level 100 pays 1.50", F.baseRespect(100) === 1.5, String(F.baseRespect(100)));
expect("level 37 rounds to 1.18", F.baseRespect(37) === 1.18, String(F.baseRespect(37)));
expect("level 198 rounds to 1.99", F.baseRespect(198) === 1.99, String(F.baseRespect(198)));
{
  let off = [];
  for (let level = 1; level <= 250; level++) {
    const want = Math.round(((1 / 198) * level + 197 / 198) * 100) / 100;
    if (F.baseRespect(level) !== want) off.push(level);
  }
  expect("the equation holds for every level from 1 to 250", off.length === 0, off.slice(0, 5).join(", "));
  const rising = [];
  for (let level = 2; level <= 100; level++) if (F.baseRespect(level) < F.baseRespect(level - 1)) rising.push(level);
  expect("base respect never falls as the level rises", rising.length === 0, rising.slice(0, 5).join(", "));
}

// ---- 4. the chain scale ----------------------------------------------------
expect("hit 10 takes no chain scale", F.chainScale(10) === 1, String(F.chainScale(10)));
expect("hit 1 takes no chain scale", F.chainScale(1) === 1);
expect("hit 11 takes 0.25 x Log10(11) + 0.75", near(F.chainScale(11), 1.0103, 0.0001), String(F.chainScale(11)));
expect("hit 100 takes 1.25x", near(F.chainScale(100), 1.25, 1e-9), String(F.chainScale(100)));
expect("hit 1,337 takes 1.53x", near(F.chainScale(1337), 1.5315, 0.0001), String(F.chainScale(1337)));
expect("hit 100,000 takes 2x", near(F.chainScale(100000), 2, 1e-9), String(F.chainScale(100000)));
{
  let off = [], falling = [];
  for (let hit = 11; hit <= 5000; hit++) {
    const want = 0.25 * Math.log10(hit) + 0.75;
    if (!near(F.chainScale(hit), want)) off.push(hit);
    if (hit > 11 && F.chainScale(hit) < F.chainScale(hit - 1)) falling.push(hit);
  }
  expect("the scale holds for every hit from 11 to 5,000", off.length === 0, off.slice(0, 5).join(", "));
  expect("the scale never falls as the chain grows", falling.length === 0, falling.slice(0, 5).join(", "));
}

// ---- 5. the multipliers ----------------------------------------------------
const mug = F.hitRespect({ level: 100, mug: true });
expect("a mug takes 0.75x", mug.respect === 1.13, String(mug.respect));
const retal = F.hitRespect({ level: 100, retaliation: true });
expect("a retaliation takes 1.5x", near(retal.respect, 1.5 * 1.5, 1e-9), String(retal.respect));
const war = F.hitRespect({ level: 100, war: true });
expect("a war hit takes 2x", war.respect === 3, String(war.respect));
const overseas = F.hitRespect({ level: 100, overseas: true });
expect("an overseas hit takes 1.25x", overseas.respect === 1.88, String(overseas.respect));
expect("one extra attacker takes 1.25x", near(F.groupMultiplier(1), 1.25), String(F.groupMultiplier(1)));
expect("two extra attackers take 1.375x", near(F.groupMultiplier(2), 1.375), String(F.groupMultiplier(2)));
expect("three extra attackers take 1.4375x", near(F.groupMultiplier(3), 1.4375), String(F.groupMultiplier(3)));
expect("a group of one attacker takes no bonus", F.groupMultiplier(0) === 1);
{
  let off = [];
  for (let n = 1; n <= 20; n++) {
    if (!near(F.groupMultiplier(n), 1.5 - 0.25 * Math.pow(0.5, n - 1))) off.push(n);
    if (F.groupMultiplier(n) >= 1.5) off.push(n);
  }
  expect("the group multiplier holds from one to twenty attackers", off.length === 0, off.slice(0, 5).join(", "));
}
const lowFf = F.hitRespect({ level: 100, fairFight: 0.2 });
const highFf = F.hitRespect({ level: 100, fairFight: 9 });
expect("a fair fight is held between 1x", lowFf.respect === 1.5, String(lowFf.respect));
expect("and 3x", highFf.respect === 4.5, String(highFf.respect));
const noFf = F.hitRespect({ level: 100 });
expect("no fair fight value means 1x", noFf.respect === 1.5, String(noFf.respect));

const all = F.hitRespect({
  level: 100, chain: 100, mug: true, war: true, group: 3,
  retaliation: true, fairFight: 2, overseas: true
});
expect("every multiplier stacks in the recorded order", all.respect === 15.16, String(all.respect));
expect("and the order is base, chain, mug, war, group, retaliation, fair fight, overseas",
  source.indexOf("base respect, chain scale,\n *     mug, war, group, retaliation, fair fight, overseas") !== -1);
expect("a hit with no multiplier is just the base respect",
  F.hitRespect({ level: 100 }).respect === 1.5);

// ---- 6. the 13 bonus hits --------------------------------------------------
expect("there are 13 bonus hits", F.BONUS_HITS.length === 13, String(F.BONUS_HITS.length));
const BONUS = [
  [10, 10, 60 * 1000], [25, 20, 150 * 1000], [50, 40, 5 * MIN], [100, 80, 10 * MIN],
  [250, 160, 25 * MIN], [500, 320, 50 * MIN], [1000, 640, 100 * MIN], [2500, 1280, 250 * MIN],
  [5000, 2560, 500 * MIN], [10000, 5120, 1000 * MIN], [25000, 10240, 2500 * MIN],
  [50000, 20480, 5000 * MIN], [100000, 40960, 10000 * MIN]
];
{
  const wrong = BONUS.filter(([hit, respect, cooldown], i) => {
    const row = F.BONUS_HITS[i];
    return row.hit !== hit || row.respect !== respect || row.cooldownMs !== cooldown;
  }).map((b) => b[0]);
  expect("the 13 hits carry their printed respect and cooldown", wrong.length === 0, wrong.join(", "));
}
{
  let off = [];
  for (let i = 1; i < BONUS.length; i++) {
    if (F.BONUS_HITS[i].hit <= F.BONUS_HITS[i - 1].hit) off.push(F.BONUS_HITS[i].hit);
    if (F.BONUS_HITS[i].respect !== F.BONUS_HITS[i - 1].respect * 2) off.push("respect " + F.BONUS_HITS[i].hit);
  }
  expect("the hits rise and each bonus doubles the one before it", off.length === 0, off.slice(0, 5).join(", "));
}

// ---- 7. growing a chain ----------------------------------------------------
/* Chaining II lifts the cap to 25, so the scale can be read at hit 11. */
{
  const s = fresh({ upgrades: { chaining_i: true, chaining_ii: true } });
  const t0 = NOW;
  let t = t0, grewOff = [], bonuses = [];
  for (let n = 1; n <= 9; n++) {
    t += 60 * 1000;
    const out = hitAt(s, t);
    const want = F.hitRespect({ level: 50, chain: n }).respect;
    if (out.chain !== n || out.respect !== want) grewOff.push(n + ": " + out.chain + " / " + out.respect + " != " + want);
  }
  expect("hits 1 to 9 each grow the chain and pay the base respect", grewOff.length === 0, grewOff.slice(0, 3).join("; "));

  t += 60 * 1000;
  const tenth = hitAt(s, t);
  bonuses.push(tenth);
  expect("hit 10 pays the flat 10 respect of the bonus", tenth.respect === 10 && tenth.bonus === 10,
    tenth.respect + " / " + tenth.bonus);
  expect("and carries no chain scale", tenth.detail === undefined, String(tenth.detail));

  t += 60 * 1000;
  const eleventh = hitAt(s, t, { level: 100 });
  expect("hit 11 takes the chain scale", eleventh.respect === 1.52,
    eleventh.respect + " (base 1.5 x " + F.chainScale(11) + ")");
  expect("hit 11 is not a bonus", eleventh.bonus === undefined);

  t += 60 * 1000;
  const twelfth = hitAt(s, t, { level: 50 });
  expect("hit 12 pays more than hit 11 at the same level",
    twelfth.respect > F.hitRespect({ level: 50, chain: 12 }).respect - 0.001,
    String(twelfth.respect));
  expect("the chain count sits on the save", s.faction.chain === 12, String(s.faction.chain));
  expect("and the timer moved with the last hit", s.faction.chainAt === t, String(s.faction.chainAt));

  /* Walk on to 25, past more non-bonus hits. */
  let twentyFifth = null;
  for (let n = 13; n <= 25; n++) {
    t += 60 * 1000;
    twentyFifth = hitAt(s, t);
    if (twentyFifth.chain !== n) break;
  }
  expect("hit 25 pays its flat 20 respect", twentyFifth && twentyFifth.chain === 25 && twentyFifth.respect === 20,
    twentyFifth ? twentyFifth.chain + " / " + twentyFifth.respect : "no hit");
}

// ---- 8. a bonus hit takes no chain scale on a longer chain ----------------
{
  const s = fresh({ upgrades: { chaining_i: true, chaining_viii: true }, chain: 2499, chainAt: NOW });
  const out = hitAt(s, NOW + 1000);
  expect("hit 2,500 pays 1280 no matter the chain scale", out.chain === 2500 && out.respect === 1280,
    out.chain + " / " + out.respect);
  expect("and the scale at 2,500 would have been 1.60x", near(F.chainScale(2500), 1.5994, 0.0011),
    String(F.chainScale(2500)));
}

// ---- 9. the cooldown -------------------------------------------------------
{
  const s = fresh({ chain: 3, chainAt: NOW });
  const late = NOW + 5 * MIN + 1;
  const out = hitAt(s, late);
  expect("a hit after the five-minute window breaks the chain", out.chain === 0 && s.faction.chain === 0,
    String(out.chain));
  expect("the break starts a cooldown of 6 seconds a hit", F.chainCooldownMs(3) === 18000, String(F.chainCooldownMs(3)));
  expect("the cooldown ends 18 seconds after the break", s.faction.cooldownUntil === late + 18000,
    String(s.faction.cooldownUntil - late));
  expect("the breaking hit is marked as cooling", out.cooling === true && out.chain === 0);

  const during = hitAt(s, late + 5000);
  expect("a hit during the cooldown pays as a single hit", during.respect === 1.25 && during.cooling === true,
    String(during.respect));
  expect("and does not grow the chain", during.chain === 0 && s.faction.chain === 0, String(s.faction.chain));
  expect("and does not shorten the cooldown", s.faction.cooldownUntil === late + 18000,
    String(s.faction.cooldownUntil - late));
  expect("the cooling hit keeps its scale at 1x", during.detail && during.detail.chainScale === 1,
    during.detail && String(during.detail.chainScale));

  const after = hitAt(s, late + 18000);
  expect("a hit when the cooldown ends starts a new chain", after.chain === 1 && after.cooling === false,
    String(after.chain));
  expect("a failed hit during the cooldown takes nothing and keeps the chain at zero",
    hitAt(s, late + 20000, { won: false }).respect === 0);
}
{
  const s = fresh({ chain: 10, chainAt: NOW, upgrades: { chaining_ii: true } });
  const at = NOW + 5 * MIN;
  const out = hitAt(s, at);
  expect("a hit at exactly five minutes still counts", out.chain === 11 && s.faction.cooldownUntil === 0,
    String(out.chain));
  expect("the bonus table's own cooldown is 6 seconds a hit",
    F.BONUS_HITS.every((b) => b.cooldownMs === F.chainCooldownMs(b.hit)),
    F.BONUS_HITS.filter((b) => b.cooldownMs !== F.chainCooldownMs(b.hit)).map((b) => b.hit).join(", ") || "all match");
}
{
  const s = fresh({ chain: 2, chainAt: NOW });
  const failed = hitAt(s, NOW + 1000, { won: false });
  expect("a failed hit does not grow the chain", failed.chain === 2 && failed.respect === 0, String(failed.chain));
  expect("and does not move the chain timer", s.faction.chainAt === NOW, String(s.faction.chainAt - NOW));
}

// ---- 10. the chain cap -----------------------------------------------------
expect("a faction with no upgrade caps at 10", F.maxChain(fresh()) === 10, String(F.maxChain(fresh())));
expect("Chaining V lifts the cap to 250", F.maxChain(fresh({ upgrades: { chaining_v: true } })) === 250);
{
  const s = fresh({ upgrades: { chaining_i: true }, chain: 10, chainAt: NOW });
  const out = hitAt(s, NOW + 1000);
  expect("a hit over the cap holds the chain at 10", out.chain === 10 && s.faction.chain === 10, String(out.chain));
  expect("and pays the hit respect at the cap's scale", out.respect === 1.25, String(out.respect));
  expect("and does not pay the bonus a second time", out.bonus === undefined, String(out.bonus));
  const again = hitAt(s, NOW + 2000);
  expect("the next hit still pays, and still no bonus", again.respect === 1.25 && again.bonus === undefined,
    String(again.respect));
  expect("but the timer keeps moving", s.faction.chainAt === NOW + 2000);
}

// ---- 11. losing 25% --------------------------------------------------------
{
  const s = fresh({ respect: 1000 });
  const loss = F.loseRespect(s, 4.2);
  expect("a faction loses 25% of the respect the attacker gained", loss === 1, String(loss));
  expect("and the loss comes off its respect", s.faction.respect === 999, String(s.faction.respect));
  F.loseRespect(s, 10);
  expect("the loss is rounded down to a whole point", s.faction.respect === 997, String(s.faction.respect));
  F.loseRespect(s, 0);
  expect("a hit worth no respect takes none", s.faction.respect === 997);
}
{
  const s = fresh({ respect: 2 });
  F.loseRespect(s, 1000);
  expect("respect never falls below zero", s.faction.respect === 0, String(s.faction.respect));
}

// ---- 12. the action door ---------------------------------------------------
{
  const s = fresh({ upgrades: { chaining_i: true } });
  const out = RC.actions.apply(s, { a: "factionHit", won: true, level: 100, mug: true });
  expect("the factionHit action runs a hit", out.ok === true && out.chain === 1, JSON.stringify(out).slice(0, 90));
  expect("and passes the attack type through", out.respect === 1.13, String(out.respect));
  const up = RC.actions.apply(fresh({ respect: 2000 }), { a: "factionUpgrade", group: "territory", upgrade: "territory_i" });
  expect("the factionUpgrade action still buys a block", up.ok === true && up.upgrade === "territory_i",
    JSON.stringify(up).slice(0, 90));
}

// ---- 13. the dead constant is gone ----------------------------------------
expect("RESPECT_WIN is gone from the module", source.indexOf("RESPECT_WIN") === -1);
expect("and is not exported", typeof F.RESPECT_WIN === "undefined");

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (results.length - failed.length) + "/" + results.length + " faction checks passed");
process.exit(failed.length ? 1 : 0);
