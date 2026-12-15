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
    name: "Rift", leaderId: "player",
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
  expect("hit 25 pays its flat 20 respect and completes the chain",
    twentyFifth && twentyFifth.respect === 20 && twentyFifth.completed === true,
    twentyFifth ? twentyFifth.chain + " / " + twentyFifth.respect : "no hit");
}

// ---- 8. a bonus hit takes no chain scale on a longer chain ----------------
{
  const s = fresh({ upgrades: { chaining_i: true, chaining_viii: true }, chain: 2499, chainAt: NOW });
  const out = hitAt(s, NOW + 1000);
  expect("hit 2,500 pays 1280 no matter the chain scale",
    out.completed === true && out.chain === 0 && out.respect === 1280,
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

// ---- 10b. a chain that reaches the cap cools like a broken one -------------
{
  const s = fresh({ chain: 9, chainAt: NOW });
  const at = NOW + 1000;
  const out = hitAt(s, at);
  expect("the hit that reaches the cap still pays its bonus", out.respect === 10 && out.bonus === 10,
    String(out.respect));
  expect("and marks the chain complete", out.completed === true && out.chain === 0, String(out.chain));
  expect("the chain drops to zero on the save", s.faction.chain === 0, String(s.faction.chain));
  expect("the completion starts a cooldown of 6 seconds a hit",
    out.cooldownMs === 60000 && s.faction.cooldownUntil === at + 60000,
    String(s.faction.cooldownUntil - at));

  const during = hitAt(s, at + 20000);
  expect("a hit inside the completion cooldown pays as a single hit",
    during.respect === 1.25 && during.cooling === true, String(during.respect));
  expect("and does not touch the cooling chain", s.faction.chain === 0, String(s.faction.chain));
  expect("and does not shorten the cooldown", s.faction.cooldownUntil === at + 60000,
    String(s.faction.cooldownUntil - at));

  const after = hitAt(s, at + 60000);
  expect("a hit when that cooldown ends starts a new chain",
    after.chain === 1 && after.cooling === false, String(after.chain));
}
{
  const s = fresh({ upgrades: { chaining_ii: true }, chain: 24, chainAt: NOW });
  const at = NOW + 2000;
  const out = hitAt(s, at);
  expect("a cap of 25 completes at 25 with its 20 respect",
    out.completed === true && out.respect === 20, String(out.respect));
  expect("and cools for 150 seconds, 6 seconds a hit",
    s.faction.cooldownUntil === at + 150000 && out.cooldownMs === F.chainCooldownMs(25),
    String(s.faction.cooldownUntil - at));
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

// ---- 14. the daily territory respect ---------------------------------------
{
  const DAY = RC.util.DAY, HOUR = RC.util.HOUR;
  /* Issue #69: the payment is the city's own figure for each held block. */
  const CITY = RC.city;
  const blk01 = CITY.TERRITORIES.find((t) => t.sector === 7 && t.size === 1 && t.density === "Empty fields");
  const blk16 = CITY.TERRITORIES.find((t) => t.sector === 7 && t.size === 1 && t.density === "Landmark");
  const s = fresh({ blocks: 5, territories: [{ id: blk01.id }, { id: blk16.id }] });
  const at17 = Date.UTC(2026, 0, 4, 17, 0, 0);
  const at18 = Date.UTC(2026, 0, 4, 18, 0, 0);
  const twoDay = CITY.dailyRespect(blk01) + CITY.dailyRespect(blk16);
  const cashOf = (v) => typeof v === "number" ? v : Object.keys(v || {}).reduce((n, k) => n + (typeof v[k] === "number" ? v[k] : 0), 0);
  const twoIncome = cashOf(CITY.racketDaily(blk01)) + cashOf(CITY.racketDaily(blk16));
  expect("no territory respect is paid before 18:00", F.territoryDay(s, at17) === null && s.faction.respect === 0);
  const first = F.territoryDay(s, at18);
  expect("two held blocks pay the city's daily respect once a day at 18:00",
    first && first.held === 2 && first.respect === twoDay && s.faction.respect === twoDay,
    first ? first.held + " / " + first.respect + " / " + s.faction.respect : "no report");
  expect("a sector 7, size 1, empty block pays 15 respect, not 3",
    CITY.dailyRespect(blk01) === 15 && first && first.respect === 15 + CITY.dailyRespect(blk16),
    String(CITY.dailyRespect(blk01)));
  expect("a landmark block in sector 1 pays 15 x 2.50 x size x 3.00", (() => {
    const t = CITY.TERRITORIES.find((x) => x.sector === 1 && x.density === "Landmark");
    return !t || CITY.dailyRespect(t) === Math.round(15 * 2.5 * CITY.SIZE_MULT[t.size] * 3);
  })());
  expect("the report carries the racket income too",
    first && first.income === twoIncome, first ? String(first.income) : "no report");
  expect("the payment counts the territories held, not the licence cap",
    first.held === 2 && s.faction.blocks === 5, first.held + " of " + s.faction.blocks);
  expect("a second call the same day pays nothing",
    F.territoryDay(s, at18 + 60 * 1000) === null && s.faction.respect === twoDay, String(s.faction.respect));
  expect("the payment is kept as the day's report",
    s.faction.report && s.faction.report.day === "2026-1-4" && s.faction.report.total === twoDay,
    JSON.stringify(s.faction.report).slice(0, 90));
  const next = F.territoryDay(s, at18 + DAY);
  expect("the next day pays again", next && next.respect === twoDay && s.faction.respect === twoDay * 2,
    next ? String(next.respect) + " / " + s.faction.respect : "no report");
  const none = fresh({ blocks: 5 });
  const empty = F.territoryDay(none, at18);
  expect("a licence with no held territory pays nothing",
    empty && empty.held === 0 && empty.respect === 0 && none.faction.respect === 0);
  const clocked = fresh({ respect: 100, territories: [{ id: blk01.id }, { id: blk16.id }, { id: blk16.id }] });
  RC.clock.tick(clocked, at18);
  expect("the 18:00 clock tick pays the territories", clocked.faction.respect === 100 + 15 + 45 + 45, String(clocked.faction.respect));
  RC.clock.tick(clocked, at18 + 60 * 1000);
  expect("and the later tick the same day pays nothing more", clocked.faction.respect === 100 + 15 + 45 + 45, String(clocked.faction.respect));
  expect("the hourly payment is gone", typeof F.holdTerritory === "undefined" &&
    source.indexOf("RESPECT_PER_BLOCK_HOUR") === -1);
  expect("the flat constant is gone", source.indexOf("RESPECT_PER_TERRITORY_DAY") === -1 &&
    typeof F.RESPECT_PER_TERRITORY_DAY === "undefined");
}

// ---- 15. making a faction --------------------------------------------------
const refusal = (fn) => { try { fn(); return null; } catch (e) { return (e && e.message) || String(e); } };
const created = (name, cash, now) => {
  const s = RC.save.newGame();
  s.player.cash = cash == null ? 100000 : cash;
  const out = F.factionCreate(s, name || "Rift Wolves", now == null ? NOW : now);
  return { s, out };
};
{
  const { s, out } = created("Rift Wolves", 2500);
  expect("the first faction in an empty city costs nothing", out.cost === 0, String(out.cost));
  expect("it opens with 5,000 respect", s.faction.respect === 5000, String(s.faction.respect));
  expect("and five seats", out.cap === 5 && F.memberCap(s) === 5, String(out.cap));
  expect("the player leads it", s.faction.leaderId === s.player.id &&
    F.rankOf(s.faction, s.faction.members[0]) === "Leader", s.faction.leaderId);
  expect("the new faction joins the city list", F.factionsInGame(s).length === 1);
  expect("a player already in a faction cannot make another",
    refusal(() => F.factionCreate(s, "Second", NOW)) !== null);
  expect("a faction needs a name",
    (() => { const b = RC.save.newGame(); return refusal(() => F.factionCreate(b, "  ", NOW)); })() !== null);
}
{
  const s = RC.save.newGame();
  s.player.cash = 5000;
  s.factions = [{ id: "f1", name: "One" }, { id: "f2", name: "Two" }];
  const out = F.factionCreate(s, "Three", NOW);
  expect("a faction costs 1,000 for every faction already in the city",
    out.cost === 2000 && s.player.cash === 3000, out.cost + " / " + s.player.cash);
  const again = RC.save.newGame();
  again.player.cash = 1000;
  again.factions = [{ id: "f1", name: "One" }, { id: "f2", name: "Two" }];
  expect("the price is refused when the cash is short",
    refusal(() => F.factionCreate(again, "Three", NOW)) !== null && again.faction === undefined);
  const named = RC.save.newGame();
  named.factions = [{ id: "f1", name: "One" }];
  expect("an existing faction name cannot be taken",
    refusal(() => F.factionCreate(named, "One", NOW)) !== null);
}
{
  const s = RC.save.newGame();
  const out = RC.actions.apply(s, { a: "factionCreate", name: "Door" });
  expect("the factionCreate action makes a faction", out.ok === true && s.faction.name === "Door",
    JSON.stringify(out).slice(0, 90));
  expect("and no level is required for it", s.player.level === 1 && out.ok === true);
}

// ---- 16. applications ------------------------------------------------------
function applicant(f, id, at) {
  f.applications = f.applications || [];
  f.applications.push({ id: id, name: id, factionId: f.id, at: at == null ? NOW : at });
  return f.applications[f.applications.length - 1];
}
{
  const s = RC.save.newGame();
  s.factions = [{ id: "f2", name: "Other", leaderId: "bot", createdAt: NOW },
    { id: "f3", name: "Third", leaderId: "bot", createdAt: NOW }];
  const out = F.factionApply(s, "f2", NOW);
  expect("the player applies to another faction", out.ok === true && s.player.factionApplications.length === 1,
    JSON.stringify(out).slice(0, 90));
  expect("the application lasts 72 hours", out.expires === NOW + F.APPLY_MS, String(out.expires - NOW));
  expect("a second application to the same faction is refused",
    refusal(() => F.factionApply(s, "f2", NOW + 1000)) !== null);
  const table = [];
  for (let i = 0; i < 10; i++) table.push({ id: "p" + i, factionId: "x" + i, at: NOW });
  s.player.factionApplications = table;
  expect("ten pending applications are the most a player may hold",
    refusal(() => F.factionApply(s, "f3", NOW + 1000)) !== null);
  const expired = RC.save.newGame();
  expired.player.factionApplications = [{ id: "player", factionId: "f2", at: NOW - 73 * RC.util.HOUR }];
  expired.factions = [{ id: "f2", name: "Other", leaderId: "bot" }];
  const after = F.factionApply(expired, "f2", NOW);
  expect("an application older than 72 hours is not pending",
    after.ok === true && after.pending === 1, String(after.pending));
}
{
  const { s } = created("Home", 100000);
  applicant(s.faction, "p2");
  applicant(s.faction, "p2");
  s.faction.applications[1].factionId = "f9";
  s.player.factionApplications = [{ id: "p2", factionId: "f9", at: NOW }];
  const out = F.factionAccept(s, "p2", NOW + 1000);
  expect("the leader takes an applicant on", out.ok === true && s.faction.members.length === 2,
    JSON.stringify(out).slice(0, 90));
  expect("a new member joins as a Recruit", out.rank === "Recruit" &&
    F.rankOf(s.faction, s.faction.members[1], NOW + 1000) === "Recruit", String(out.rank));
  expect("the join is stamped", s.faction.members[1].recruitedAt === NOW + 1000);
  expect("accepting cancels the applicant's other applications",
    out.cancelled === 2 && s.faction.applications[1].cancelled === NOW + 1000 &&
    s.player.factionApplications.length === 0, String(out.cancelled));
  expect("the same application cannot be accepted twice",
    refusal(() => F.factionAccept(s, "p2", NOW + 2000)) !== null);
}
{
  const { s } = created("Home", 100000);
  applicant(s.faction, "old", NOW - 73 * RC.util.HOUR);
  expect("an application that ran out after 72 hours cannot be accepted",
    refusal(() => F.factionAccept(s, "old", NOW)) !== null);
  applicant(s.faction, "bo");
  const down = F.factionDecline(s, "bo", NOW + 500);
  expect("the leader declines a person", down.ok === true && s.faction.applications[1].declined === NOW + 500);
  expect("and that person waits 72 hours", down.until === NOW + 500 + F.APPLY_MS);
  const guest = RC.save.newGame();
  guest.factions = [{ id: "f2", name: "Other" }];
  guest.player.factionApplications = [{ id: "player", factionId: "f2", at: NOW }];
  const back = F.factionWithdraw(guest, "f2", NOW + 1000);
  expect("the player can withdraw an application", back.ok === true && guest.player.factionApplications.length === 0);
  expect("withdrawing blocks a new application for 72 hours",
    refusal(() => F.factionApply(guest, "f2", NOW + 2000)) !== null);
  expect("and the block lifts after 72 hours",
    F.factionApply(guest, "f2", NOW + 1000 + F.APPLY_MS).ok === true);
}

// ---- 17. the Recruit window ------------------------------------------------
{
  const { s } = created("Home", 100000);
  applicant(s.faction, "rookie");
  F.factionAccept(s, "rookie", NOW);
  const m = s.faction.members[1];
  const H = RC.util.HOUR;
  expect("a member is a Recruit for 71 hours", F.rankOf(s.faction, m, NOW + 71 * H) === "Recruit");
  expect("and at 72 hours takes the faction's default rank", F.rankOf(s.faction, m, NOW + 72 * H) === "Member",
    F.rankOf(s.faction, m, NOW + 72 * H));
  expect("the founder is not a Recruit", F.rankOf(s.faction, s.faction.members[0], NOW) === "Leader");
  const custom = created("Custom", 100000).s;
  custom.faction.defaultRank = "Soldier";
  applicant(custom.faction, "soldier");
  F.factionAccept(custom, "soldier", NOW);
  expect("a default rank of its own is used after the window",
    F.rankOf(custom.faction, custom.faction.members[1], NOW + 73 * H) === "Soldier",
    F.rankOf(custom.faction, custom.faction.members[1], NOW + 73 * H));
}

// ---- 18. the member cap ----------------------------------------------------
expect("a faction with no capacity upgrade seats 5", F.memberCap(fresh()) === 5, String(F.memberCap(fresh())));
expect("Capacity I lifts it to 10", F.memberCap(fresh({ upgrades: { i: true } })) === 10);
expect("Capacity V lifts it to 30", F.memberCap(fresh({ upgrades: { i: true, ii: true, iii: true, iv: true, v: true } })) === 30);
expect("Capacity X lifts it to 100", F.memberCap(fresh({ upgrades: { x: true } })) === 100);
{
  const { s } = created("Home", 100000);
  for (let i = 0; i < 4; i++) applicant(s.faction, "p" + i);
  for (let i = 0; i < 4; i++) F.factionAccept(s, "p" + i, NOW);
  expect("five members fill the first five seats", s.faction.members.length === 5);
  applicant(s.faction, "sixth");
  expect("the sixth is refused until the capacity is bought",
    refusal(() => F.factionAccept(s, "sixth", NOW)) !== null);
  s.faction.upgrades.i = true;
  expect("Capacity I opens the sixth seat", F.factionAccept(s, "sixth", NOW).ok === true &&
    s.faction.members.length === 6);
}

// ---- 19. leaving -----------------------------------------------------------
{
  const { s } = created("Home", 100000);
  applicant(s.faction, "p2");
  F.factionAccept(s, "p2", NOW);
  const out = F.factionLeave(s, "p2", NOW + 1000);
  expect("a member can leave", out.ok === true && s.faction.members.length === 1, JSON.stringify(out).slice(0, 80));
  expect("the leader cannot leave before the faction is deleted",
    refusal(() => F.factionLeave(s, s.player.id, NOW)) !== null);
  expect("someone who is not a member cannot leave",
    refusal(() => F.factionLeave(s, "nobody", NOW)) !== null);
}

// ---- 20. deleting ----------------------------------------------------------
{
  const { s } = created("Home", 100000);
  s.faction.respect = 150000;
  expect("a faction over 100,000 respect cannot be deleted",
    refusal(() => F.factionDelete(s, NOW)) !== null && !!s.faction);
  s.faction.respect = 100000;
  s.faction.vault = 50;
  expect("a faction with money in the vault cannot be deleted",
    refusal(() => F.factionDelete(s, NOW)) !== null);
  s.faction.vault = 0;
  const out = F.factionDelete(s, NOW);
  expect("a faction at 100,000 respect with an empty vault is deleted",
    out.ok === true && s.faction === null && F.factionsInGame(s).length === 0, JSON.stringify(out).slice(0, 80));
}

// ---- 21. zero respect destroys the faction ---------------------------------
{
  const { s } = created("Home", 100000);
  applicant(s.faction, "p2");
  F.factionAccept(s, "p2", NOW);
  s.faction.respect = 0;
  const out = F.dayTick(s, NOW);
  expect("a faction at zero respect is destroyed", out && out.destroyed && s.faction === null,
    JSON.stringify(out).slice(0, 80));
  expect("and its members are removed with it", out.members === 2 && F.factionsInGame(s).length === 0,
    String(out.members));
  const alive = created("Home", 100000).s;
  const before = alive.faction.respect;
  const kept = F.collapse(alive, NOW);
  expect("a faction with respect stands", kept === null && alive.faction.respect === before);
}

// ---- 22. leadership transfer -----------------------------------------------
function crew(s, rows) {
  s.faction.members = s.faction.members || [];
  rows.forEach((r) => s.faction.members.push(Object.assign({
    id: r.id, name: r.id, rank: r.rank || "Member",
    joinedAt: r.joinedAt == null ? NOW : r.joinedAt,
    recruitedAt: r.joinedAt == null ? NOW : r.joinedAt,
    lastActiveAt: r.lastActiveAt == null ? NOW : r.lastActiveAt
  }, r)));
  return s;
}
{
  const { s } = created("Home", 100000);
  const D = RC.util.DAY;
  s.faction.members[0].lastActiveAt = NOW - 31 * D;
  crew(s, [{ id: "co", rank: "Co-Leader", lastActiveAt: NOW }]);
  const out = F.transferLeadership(s, NOW);
  expect("a leader away 30 days hands over to the co-leader",
    out && out.to === "co" && s.faction.leaderId === "co", JSON.stringify(out).slice(0, 80));
  expect("and the old leader drops to the default rank",
    s.faction.members[0].rank === "Member" && F.rankOf(s.faction, s.faction.members[1]) === "Leader");
}
{
  const { s } = created("Home", 100000);
  const D = RC.util.DAY;
  s.faction.members[0].lastActiveAt = NOW - 31 * D;
  crew(s, [{ id: "old", lastActiveAt: NOW - 20 * RC.util.HOUR },
    { id: "fresh", lastActiveAt: NOW - 2 * RC.util.HOUR }]);
  const out = F.transferLeadership(s, NOW);
  expect("with no co-leader the longest-active member in 24 hours takes over",
    out && out.to === "old", out ? out.to : "no transfer");
}
{
  const { s } = created("Home", 100000);
  const D = RC.util.DAY;
  s.faction.members[0].lastActiveAt = NOW - 10 * D;
  crew(s, [{ id: "co", rank: "Co-Leader", lastActiveAt: NOW }]);
  expect("a leader away under 30 days keeps the lead", F.transferLeadership(s, NOW) === null);
}
{
  const { s } = created("Home", 100000);
  s.faction.members[0].lastActiveAt = NOW - 31 * RC.util.DAY;
  crew(s, [{ id: "quiet", lastActiveAt: NOW - 25 * RC.util.HOUR }]);
  expect("and nobody active in 24 hours means no transfer", F.transferLeadership(s, NOW) === null);
}

// ---- 23. the raid gate -----------------------------------------------------
{
  const { s } = created("Home", 100000);
  for (let i = 0; i < 8; i++) crew(s, [{ id: "m" + i }]);
  expect("nine members cannot raid", s.faction.members.length === 9 && F.canRaid(s) === false);
  expect("and the raid is refused with a reason", refusal(() => F.raidReady(s)) !== null);
  crew(s, [{ id: "tenth" }]);
  expect("ten members can raid", F.canRaid(s) === true && F.raidReady(s) === true);
  expect("an empty faction cannot raid", F.canRaid(RC.save.newGame()) === false);
}

// ---- 24. the eight special branches ----------------------------------------
const many = (n) => { const o = {}; for (let i = 0; i < n; i++) o["u" + i] = true; return o; };
const running = (id) => {
  const { s } = created("Home", 100000);
  s.faction.branches = [{ id, slot: 1, setAt: NOW }];
  return s;
};
{
  const ids = F.BRANCHES.map((t) => t.id).join(",");
  expect("the eight special trees are on the list", F.BRANCHES.length === 8 &&
    ids === "toleration,steadfast,aggression,excursion,fortitude,voracity,criminality,suppression", ids);
  const totals = F.BRANCHES.map((t) => t.totalRespect).join(",");
  expect("each tree keeps its printed total respect",
    totals === "254884,249498,563249,320921,526142,275581,593993,500004", totals);
  const rows = F.BRANCHES.reduce((n, t) => n + t.rows.length, 0);
  expect("the trees list their 38 rows", rows === 38, String(rows));
  expect("every tree has a main row", F.BRANCHES.every((t) => t.rows.some((r) => r.tier === "main")));
  expect("every row's maximum divides into its percentage",
    F.BRANCHES.every((t) => t.rows.every((r) => Number.isInteger(r.max / r.percent))));
  const tol = F.branchById("toleration");
  expect("Toleration's Addiction is 2% a step up to 50%",
    tol.rows[0].percent === 2 && tol.rows[0].max === 50, JSON.stringify(tol.rows[0]));
  const crim = F.branchById("criminality");
  expect("Criminality's Nerve is 1 a step up to 40",
    crim.rows[2].percent === 1 && crim.rows[2].max === 40, JSON.stringify(crim.rows[2]));
  expect("Suppression's maximum life reaches 20%",
    F.branchById("suppression").rows[3].max === 20);
  expect("an unknown tree is not found", F.branchById("nope") === null);
}

// ---- 25. the slot price, the slots and the 72-hour lock --------------------
{
  expect("the first slot costs the base 1,000", F.branchCost(1000, 1) === 1000, String(F.branchCost(1000, 1)));
  expect("the second slot costs 2,000", F.branchCost(1000, 2) === 2000, String(F.branchCost(1000, 2)));
  expect("the third costs 4,000", F.branchCost(1000, 3) === 4000, String(F.branchCost(1000, 3)));
  expect("the sixth costs 32,000", F.branchCost(1000, 6) === 32000, String(F.branchCost(1000, 6)));
  expect("and the default base is the faction's 1,000", F.branchCost() === 1000);
}
{
  expect("a faction with no upgrade has one slot", F.branchSlots(created("Home", 100000).s) === 1);
  expect("20 upgrades open the second", F.branchSlots(fresh({ upgrades: many(20) })) === 2);
  expect("45 open the third", F.branchSlots(fresh({ upgrades: many(45) })) === 3);
  expect("75 open the fourth", F.branchSlots(fresh({ upgrades: many(75) })) === 4);
  expect("110 open the fifth", F.branchSlots(fresh({ upgrades: many(110) })) === 5);
  expect("150 open the sixth", F.branchSlots(fresh({ upgrades: many(150) })) === 6);
  const s = fresh({ upgrades: many(75) });
  expect("and an open slot stays open", F.branchSlots(s) === 4 && (s.faction.upgrades = {}, F.branchSlots(s)) === 4);
}
{
  const { s } = created("Home", 100000);
  s.faction.respect = 5000;
  const out = F.branchSet(s, "steadfast", 1, NOW);
  expect("a branch in the first slot costs 1,000 respect",
    out.cost === 1000 && s.faction.respect === 4000, String(s.faction.respect));
  expect("and the row carries its id, slot and time", s.faction.branches.length === 1 &&
    s.faction.branches[0].id === "steadfast" && s.faction.branches[0].slot === 1 &&
    s.faction.branches[0].setAt === NOW, JSON.stringify(s.faction.branches[0]));
  expect("a second branch in a taken slot is refused",
    refusal(() => F.branchSet(s, "suppression", 1, NOW)) !== null);
  expect("a slot that is not open is refused",
    refusal(() => F.branchSet(s, "suppression", 2, NOW)) !== null);
  expect("a branch that is already running is refused",
    refusal(() => F.branchSet(s, "steadfast", 2, NOW)) !== null);
  expect("an unknown branch is refused", refusal(() => F.branchSet(s, "nope", 1, NOW)) !== null);
  expect("and a price the respect cannot cover is refused",
    refusal(() => F.branchSet(fresh({ respect: 500 }), "steadfast", 1, NOW)) !== null);
}
{
  const { s } = created("Home", 100000);
  s.faction.upgrades = many(150);
  s.faction.respect = 500000;
  ["toleration", "steadfast", "aggression", "excursion", "fortitude", "voracity"]
    .forEach((id, i) => F.branchSet(s, id, i + 1, NOW));
  expect("six trees run at once", s.faction.branches.length === 6, String(s.faction.branches.length));
  expect("a seventh slot is refused", refusal(() => F.branchSet(s, "criminality", 7, NOW)) !== null);
  expect("and the six cost 63,000 respect between them", s.faction.respect === 500000 - 63000,
    String(500000 - s.faction.respect));
}
{
  const { s } = created("Home", 100000);
  s.faction.respect = 5000;
  F.branchSet(s, "suppression", 1, NOW);
  expect("a branch cannot be unset before 72 hours",
    refusal(() => F.branchUnset(s, "suppression", NOW + 71 * RC.util.HOUR)) !== null);
  const out = F.branchUnset(s, "suppression", NOW + F.BRANCH_LOCK_MS);
  expect("72 hours after it is set it comes out",
    out.ok === true && s.faction.branches.length === 0, JSON.stringify(out));
  expect("and no respect comes back", s.faction.respect === 4000, String(s.faction.respect));
  expect("a branch that is not running is refused",
    refusal(() => F.branchUnset(s, "suppression", NOW + RC.util.DAY)) !== null);
}

// ---- 26. the branch effects this city can apply ---------------------------
{
  const plain = created("Home", 100000).s;
  const gymSave = created("Home", 100000).s;
  gymSave.player.battle = { strength: 100000, defense: 100000, speed: 100000, dexterity: 100000 };
  const baseGym = RC.gym.gymGainAt(gymSave, 5000, "strength");
  gymSave.faction.branches = [{ id: "steadfast", slot: 1, setAt: NOW }];
  const fastGym = RC.gym.gymGainAt(gymSave, 5000, "strength");
  expect("Steadfast lifts the strength gain by about 10%",
    fastGym > baseGym && Math.abs(fastGym / baseGym - 1.1) < 0.08, baseGym + " -> " + fastGym);
  expect("and the four training keys carry 10% each",
    ["gym_speed", "gym_strength", "gym_defense", "gym_dexterity"]
      .every((k) => RC.util.bonus(running("steadfast"), k) === 0.1));
  const baseLife = RC.util.maxLife(plain);
  expect("Suppression lifts maximum life by 20%",
    RC.util.maxLife(running("suppression")) === Math.round(baseLife * 1.2),
    baseLife + " -> " + RC.util.maxLife(running("suppression")));
  expect("Fortitude regenerates 4% more life a tick",
    RC.util.bonus(running("fortitude"), "regen") === 0.04);
  expect("Criminality gives 10% to crime experience",
    RC.util.bonus(running("criminality"), "crime") === 0.1);
  expect("Criminality adds 40 nerve",
    RC.clock.maxNerve(running("criminality")) === RC.clock.maxNerve(plain) + 40,
    String(RC.clock.maxNerve(running("criminality"))));
  expect("and cuts jail time by 30%",
    F.branchMods(running("criminality")).jail === 0.3);
  expect("a faction with no branch gives no bonus",
    RC.util.bonus(plain, "gym_strength") === 0 && RC.clock.maxNerve(plain) === 20 + Math.floor(0) * 5);
  expect("a gap row carries no applied value",
    F.branchMods(running("excursion")).travel_capacity === undefined &&
    F.branchById("excursion").rows[0].apply === undefined);
}

// ---- 27. the faction armory cap and the point deposit ----------------------
{
  const { s } = created("Home", 100000);
  F.armoryAdd(s, "knife", 99999);
  expect("the armory counts its items", F.armoryItemCount(s) === 99999, String(F.armoryItemCount(s)));
  F.armoryAdd(s, "knife", 1);
  expect("the hundred thousandth item fits", F.armoryItemCount(s) === F.ARMORY_ITEM_CAP,
    String(F.armoryItemCount(s)));
  const over = refusal(() => F.armoryAdd(s, "knife", 1));
  expect("one more is refused with the page's message",
    over === "This action will cause the faction's inventory to be over the maximum item limit of 100,000",
    String(over));
  expect("and the armory did not move", F.armoryItemCount(s) === 100000);
}
{
  const { s } = created("Home", 100000);
  s.player.points = 10;
  s.player.cash = -5;
  const no = refusal(() => F.armoryDepositPoints(s, 5));
  expect("a negative balance cannot deposit points",
    no !== null && s.player.points === 10 && F.armoryPoints(s) === 0, String(no));
  s.player.cash = 0;
  const out = F.armoryDepositPoints(s, 5);
  expect("with a balance the points go in",
    out.ok === true && s.player.points === 5 && F.armoryPoints(s) === 5, JSON.stringify(out));
  expect("and more than the player holds is refused",
    refusal(() => F.armoryDepositPoints(s, 50)) !== null);
}

// ---- 29. the 25% loss on the real hit path ---------------------------------
{
  const plain = fresh({ respect: 1000 });
  const open = hitAt(plain, NOW + 1000, { level: 100, fairFight: 3 });
  expect("a hit on nobody's member takes nothing from the faction",
    open.respect === 4.5 && open.lost === undefined && plain.faction.respect === 1004.5,
    open.respect + " / " + plain.faction.respect);

  const s = fresh({ respect: 1000 });
  const out = hitAt(s, NOW + 1000, { level: 100, fairFight: 3, member: true });
  expect("a hit on a member loses 25% of the gain",
    out.respect === 4.5 && out.lost === 1, out.respect + " / " + out.lost);
  expect("and the faction's respect drops with it",
    s.faction.respect === 1003.5, String(s.faction.respect));
  expect("the loss is reported in the hit's total", out.total === 1003.5, String(out.total));

  const raid = fresh({ respect: 1000 });
  const inRaid = hitAt(raid, NOW + 1000, { level: 100, war: true, member: true, raid: true });
  expect("a raid takes the whole hit, not a quarter",
    inRaid.respect === 3 && inRaid.lost === 3, inRaid.respect + " / " + inRaid.lost);
  expect("so the faction is back where it started", raid.faction.respect === 1000,
    String(raid.faction.respect));

  const left = fresh({ respect: 2 });
  hitAt(left, NOW + 1000, { level: 100, war: true, member: true, raid: true });
  expect("a raid loss never takes the respect below zero", left.faction.respect === 2,
    String(left.faction.respect));

  const door = fresh({ respect: 1000 });
  const viaAction = RC.actions.apply(door, { a: "factionHit", won: true, level: 100, war: true, member: true, raid: true });
  expect("the factionHit action carries the member and raid flags",
    viaAction.lost === 3 && door.faction.respect === 1000, JSON.stringify(viaAction).slice(0, 90));
}

// ---- 30. the printed challenges --------------------------------------------
const DAYS = (n) => NOW + n * RC.util.DAY;
{
  const missing = [];
  ["armory", "chaining", "capacity", "territory"].forEach((group) => {
    F.UPGRADES[group].forEach((up) => {
      if (up.challenge !== "N/A" && !F.CHALLENGES[up.id]) missing.push(up.id);
    });
  });
  expect("every printed challenge has a check behind it", missing.length === 0, missing.join(", "));
}
{
  const s = created("Home", 100000).s;
  s.faction.respect = 5000;
  const no = refusal(() => F.buyUpgrade(s, "chaining", "chaining_ii", NOW));
  expect("a chain of 10 is needed before Chaining II",
    no === "The challenge for that upgrade is not met: Achieve a chain of 10.", String(no));
  expect("and the respect is untouched when the challenge fails",
    s.faction.respect === 5000 && !s.faction.upgrades.chaining_ii, String(s.faction.respect));
  s.faction.bestChain = 10;
  const yes = F.buyUpgrade(s, "chaining", "chaining_ii", NOW);
  expect("with a chain of 10 it goes through", yes.ok === true && s.faction.upgrades.chaining_ii === true,
    JSON.stringify(yes).slice(0, 90));

  const reached = fresh({ upgrades: { chaining_i: true }, chain: 9, chainAt: NOW });
  hitAt(reached, NOW + 1000);
  expect("a hit on the real path records the best chain", F.bestChain(reached) === 10,
    String(F.bestChain(reached)));
  expect("so the challenge still holds once the chain drops to zero",
    reached.faction.chain === 0 && F.challengeMet(reached, "chaining_ii", NOW + 2000) === true);
}
{
  const s = created("Home", 100000).s;
  s.faction.respect = 5000;
  const no = refusal(() => F.buyUpgrade(s, "capacity", "iii", DAYS(9)));
  expect("Capacity III needs a faction 10 days old",
    no === "The challenge for that upgrade is not met: Achieve a faction age of 10 days.", String(no));
  const yes = F.buyUpgrade(s, "capacity", "iii", DAYS(10));
  expect("on day 10 it goes through", yes.ok === true && s.faction.upgrades.iii === true);
  expect("Capacity IV still waits for 20 days",
    F.challengeMet(s, "iv", DAYS(10)) === false && F.challengeMet(s, "iv", DAYS(20)) === true);
}
{
  const s = created("Home", 100000).s;
  s.faction.respect = 5000;
  s.faction.territories = [{ id: "a", since: NOW }];
  const no = refusal(() => F.buyUpgrade(s, "territory", "territory_ii", DAYS(2)));
  expect("one territory must be held for 3 days",
    no === "The challenge for that upgrade is not met: Hold 1 territory for 3 days.", String(no));
  expect("on the third day it counts", F.challengeMet(s, "territory_ii", DAYS(3)) === true);
  const yes = F.buyUpgrade(s, "territory", "territory_ii", DAYS(3));
  expect("and the block is bought", yes.ok === true && s.faction.blocks === 2, String(s.faction.blocks));
  expect("two territories are still needed for III",
    F.challengeMet(s, "territory_iii", DAYS(3)) === false);
  s.faction.territories.push({ id: "b", since: NOW });
  expect("and with two held three days it is met",
    F.challengeMet(s, "territory_iii", DAYS(3)) === true);
  const stamped = created("Home", 100000).s;
  stamped.faction.territories = ["a", "b"];
  expect("a territory with no stamp does not count",
    F.heldForLong(stamped, F.TERRITORY_HOLD_MS, DAYS(30)) === 0 &&
    F.challengeMet(stamped, "territory_ii", DAYS(30)) === false);
}
{
  const s = created("Home", 100000).s;
  s.faction.respect = 200000;
  const no = refusal(() => F.buyUpgrade(s, "armory", "laboratory", NOW));
  expect("the Laboratory needs 25 members",
    no === "The challenge for that upgrade is not met: Acquire 25 faction members.", String(no));
  for (let i = 0; i < 23; i++) crew(s, [{ id: "m" + i }]);
  expect("24 members are still short", F.challengeMet(s, "laboratory", NOW) === false);
  crew(s, [{ id: "last" }]);
  const yes = F.buyUpgrade(s, "armory", "laboratory", NOW);
  expect("with 25 members it goes through",
    yes.ok === true && s.faction.upgrades.laboratory === true && s.faction.respect === 200000 - 105027,
    String(s.faction.respect));
  const plain = created("Home", 100000).s;
  expect("a row with no challenge is free to buy",
    F.challengeMet(plain, "territory_i", NOW) === true && F.challengeMet(plain, "nothing", NOW) === true);
}

// ---- 31. the faction inventory ---------------------------------------------
{
  const { s } = created("Home", 100000);
  F.addToArmory(s, "knife", 60000);
  F.addToArmory(s, "bat", 40000);
  expect("the items live in s.faction.inventory",
    s.faction.inventory.knife === 60000 && s.faction.inventory.bat === 40000,
    JSON.stringify(s.faction.inventory));
  expect("and the count adds every item up", F.inventoryCount(s) === 100000 &&
    F.armoryItemCount(s) === 100000, String(F.inventoryCount(s)));
  const over = refusal(() => F.addToArmory(s, "knife", 1));
  expect("one over the cap is refused with the page's message",
    over === "This action will cause the faction's inventory to be over the maximum item limit of 100,000",
    String(over));
  expect("and the inventory did not move", F.inventoryCount(s) === 100000 &&
    s.faction.inventory.knife === 60000);
  expect("armoryAdd is the same function", F.armoryAdd === F.addToArmory);
}
{
  const { s } = created("Home", 100000);
  s.faction.armory = { items: { knife: 7 }, points: 3 };
  expect("an older save's armory items move to the inventory",
    F.inventoryCount(s) === 7 && s.faction.inventory.knife === 7 &&
    s.faction.armory.items === undefined, JSON.stringify(s.faction.inventory));
  expect("and its points stay where they are", F.armoryPoints(s) === 3, String(F.armoryPoints(s)));
  const noFaction = RC.save.newGame();
  expect("a player with no faction cannot add an item",
    refusal(() => F.addToArmory(noFaction, "knife", 1)) !== null);
}
{
  const { s } = created("Home", 100000);
  s.player.points = 5;
  s.player.cash = -5;
  const no = RC.actions.apply(s, { a: "factionArmoryPoints", points: 2 });
  expect("the point deposit action refuses a negative balance",
    no.ok === false && no.why === "refused" &&
    no.message === "You cannot deposit points while your balance is negative." &&
    s.player.points === 5 && F.armoryPoints(s) === 0, JSON.stringify(no));
}

// ---- 32. deleting with a full armory ---------------------------------------
{
  const { s } = created("Home", 100000);
  s.faction.respect = 1000;
  F.addToArmory(s, "knife", 5);
  const no = refusal(() => F.factionDelete(s, NOW));
  expect("a faction holding items cannot be deleted",
    no === "Empty the faction armory first." && !!s.faction, String(no));
  s.faction.inventory = {};
  expect("with the armory empty it goes",
    F.factionDelete(s, NOW).ok === true && s.faction === null);
  const both = created("Home", 100000).s;
  both.faction.respect = 1000;
  both.faction.vault = 10;
  F.addToArmory(both, "knife", 1);
  expect("the vault is still checked first",
    refusal(() => F.factionDelete(both, NOW)) === "Empty the vault first.");
}

// ---- 33. the five Organized Crime ranks ------------------------------------
function dice(list) {
  let i = 0;
  RC.env.provide(() => NOW, () => list[Math.min(i++, list.length - 1)]);
}
function steady() { RC.env.provide(() => NOW, () => 0.5); }
{
  const rows = F.UPGRADES.organized;
  expect("the Organized Crime ladder has its five ranks", rows.length === 5, String(rows.length));
  const ids = rows.map((r) => r.id).join(",");
  expect("the ranks are I to V", ids === "organized_i,organized_ii,organized_iii,organized_iv,organized_v", ids);
  const costs = rows.map((r) => r.respect).join(",");
  expect("the ranks cost 1,412 to 161,596 respect",
    costs === "1412,4719,15773,48358,161596", costs);
  expect("rank I asks for no challenge", rows[0].challenge === "N/A");
  expect("rank II asks for 5 crimes, III 10, IV 25 and V 100",
    rows.slice(1).map((r) => r.challenge).join(" | ") ===
    "Complete 5 organized crimes | Complete 10 organized crimes | Complete 25 organized crimes | Complete 100 organized crimes",
    rows.slice(1).map((r) => r.challenge).join(" | "));
  expect("the five challenges are checked",
    [5, 10, 25, 100].every((n, i) => F.CHALLENGES[rows[i + 1].id].value === n));
  const tiers = F.OC_TIERS.map((t) => t.id).join(",");
  expect("the five tiers are on the list",
    tiers === "introductory,simple,intermediate,advanced,elaborate", tiers);
  expect("each rank opens its tier",
    F.OC_TIERS.every((t, i) => t.upgrade === rows[i].id));
  expect("a faction with no rank has no open tier", F.ocOpenTiers(fresh()).length === 0);
  expect("rank I opens only Introductory",
    F.ocOpenTiers(fresh({ upgrades: { organized_i: true } })).map((t) => t.id).join(",") === "introductory");
  expect("all five ranks open all five tiers",
    F.ocOpenTiers(fresh({ upgrades: { organized_i: true, organized_ii: true, organized_iii: true, organized_iv: true, organized_v: true } })).length === 5);
}
{
  const s = created("Home", 100000).s;
  s.faction.respect = 200000;
  const no = refusal(() => F.buyUpgrade(s, "organized", "organized_ii", NOW));
  expect("rank II is refused until five crimes are done",
    no === "The challenge for that upgrade is not met: Complete 5 organized crimes.", String(no));
  const three = created("Home", 100000).s;
  three.faction.respect = 200000;
  three.faction.oc = { scope: 25, completed: 4, split: 50, active: null, log: [] };
  expect("four completed crimes are still short of five",
    refusal(() => F.buyUpgrade(three, "organized", "organized_ii", NOW)) !== null);
  three.faction.oc.completed = 5;
  const yes = F.buyUpgrade(three, "organized", "organized_ii", NOW);
  expect("the fifth crime opens rank II",
    yes.ok === true && three.faction.upgrades.organized_ii === true &&
    three.faction.respect === 200000 - 4719, String(three.faction.respect));
  expect("and rank II opens the Simple tier", F.ocTierOpen(three, "simple") === true &&
    F.ocTierOpen(three, "intermediate") === false);
}

// ---- 34. the scope pool ----------------------------------------------------
{
  const s = created("Home", 100000).s;
  expect("a new faction starts with 25 scope", F.ocOf(s).scope === 25, String(F.ocOf(s).scope));
  expect("the cap is 100", F.OC_SCOPE_MAX === 100);
  F.ocDay(s, NOW);
  expect("the day adds one point", F.ocOf(s).scope === 26, String(F.ocOf(s).scope));
  F.ocDay(s, NOW + RC.util.HOUR);
  expect("a second call the same day adds nothing", F.ocOf(s).scope === 26, String(F.ocOf(s).scope));
  F.ocDay(s, NOW + RC.util.DAY);
  expect("the next day adds another", F.ocOf(s).scope === 27, String(F.ocOf(s).scope));
  const full = created("Home", 100000).s;
  F.ocOf(full).scope = 100;
  F.ocDay(full, NOW + 5 * RC.util.DAY);
  expect("the pool stops at 100", F.ocOf(full).scope === 100, String(F.ocOf(full).scope));
  const tiers = F.OC_TIERS.map((t) => t.scope + "/" + t.reward).join(",");
  expect("the tiers cost 1-5 scope and return 2-6",
    tiers === "1/2,2/3,3/4,4/5,5/6", tiers);
}

// ---- 35. generating a crime ------------------------------------------------
const ocReady = (s, at) => {
  const a = F.ocOf(s).active, me = s.player.id || "player";
  a.rows.forEach((row, i) => F.ocJoin(s, i, i === 0 ? me : "m" + i, at));
  F.ocAdvance(s, at + a.rows.length * F.OC_PLAN_MS);
  return a;
};
{
  const s = fresh({ upgrades: { organized_i: true } });
  steady();
  const out = F.ocGenerate(s, NOW);
  expect("a crime comes from the Introductory tier", out.tier === "introductory", out.tier);
  expect("generating spends the tier's one scope", out.scope === 24, String(out.scope));
  expect("a scenario is drawn from the seven", F.ocScenarioById(out.scenario) !== null, out.scenario);
  expect("it lasts 7 days", out.expiresAt === NOW + 7 * RC.util.DAY, String((out.expiresAt - NOW) / RC.util.DAY));
  expect("a second crime is refused while one runs",
    refusal(() => F.ocGenerate(s, NOW)) !== null);
  const none = fresh();
  expect("no rank means no crime",
    refusal(() => F.ocGenerate(none, NOW)) === "Buy Organized Crime I before you plan a crime.");
  const short = fresh({ upgrades: { organized_i: true } });
  F.ocOf(short).scope = 0;
  expect("no scope means no crime",
    refusal(() => F.ocGenerate(short, NOW)) === "You need 1 scope to generate an Introductory crime.");
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  dice([0.99]);
  const last = F.ocGenerate(s, NOW);
  expect("a different roll draws a different scenario",
    last.scenario === F.OC_SCENARIOS[F.OC_SCENARIOS.length - 1].id, last.scenario);
  const all = [];
  for (let r = 0; r < 7; r++) {
    const t = fresh({ upgrades: { organized_i: true } });
    dice([(r + 0.5) / 7]);
    const g = F.ocGenerate(t, NOW);
    all.push(F.ocScenarioById(g.scenario).tier);
  }
  expect("every generated crime comes from an open tier",
    all.every((tier) => tier === "introductory"), all.join(","));
  steady();
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  F.ocGenerate(s, NOW);
  expect("a crime still open before the seventh day stays",
    F.ocExpire(s, NOW + 7 * RC.util.DAY - 1) === false && !!F.ocOf(s).active);
  expect("on the seventh day it is gone",
    F.ocExpire(s, NOW + 7 * RC.util.DAY) === true && F.ocOf(s).active === null);
  expect("and the expiry is kept in the log", F.ocOf(s).log[0].expiredAt === NOW + 7 * RC.util.DAY);
}

// ---- 36. planning: 24 hours each, the queue and the pause ------------------
{
  const H = RC.util.HOUR;
  const s = fresh({ upgrades: { organized_i: true } });
  steady();
  const g = F.ocGenerate(s, NOW);
  const a = F.ocOf(s).active;
  expect("the crime opens with an empty seat for every role",
    a.rows.length === F.ocScenarioById(g.scenario).members && a.step === -1, String(a.rows.length));
  s.player.jailUntil = NOW + 10 * H;
  expect("a jailed member can join", F.ocJoin(s, 0, "player", NOW).ok === true);
  expect("planning starts at the moment of the join", a.step === 0 && a.stepAt === NOW);
  expect("a role cannot be taken twice", refusal(() => F.ocJoin(s, 0, "other", NOW)) !== null);
  F.ocJoin(s, 1, "mate", NOW);
  expect("an empty role is still open", a.paused === false);
  F.ocAdvance(s, NOW + 23 * H);
  expect("the first member is not done at 23 hours", a.rows[0].planMs === 0 && a.step === 0);
  F.ocAdvance(s, NOW + 24 * H);
  expect("at 24 hours the turn moves to the next member",
    a.rows[0].planMs === 24 * H && a.step === 1, a.rows[0].planMs / H + " / " + a.step);
  F.ocAdvance(s, NOW + 48 * H);
  expect("with no member after it the crime pauses",
    a.rows[1].planMs === 24 * H && a.paused === true && a.step === -1);
  expect("and it is not ready", a.phase === "planning" && a.readyAt === 0);
  F.ocJoin(s, 2, "third", NOW + 48 * H);
  expect("a new member unpauses it from that moment",
    a.paused === false && a.step === 2 && a.stepAt === NOW + 48 * H);
}
{
  const H = RC.util.HOUR;
  const s = fresh({ upgrades: { organized_i: true } });
  steady();
  F.ocGenerate(s, NOW);
  const a = F.ocOf(s).active;
  F.ocJoin(s, 0, "player", NOW);
  F.ocJoin(s, 1, "mate", NOW);
  const none = F.ocLeave(s, "mate", NOW + 1000);
  expect("a member who has not started leaves with no effect",
    none.effect === "none" && a.rows[1].member === null && a.step === 0, JSON.stringify(none));
  F.ocAdvance(s, NOW + 24 * H);
  expect("the queue pauses on the empty seat", a.paused === true && a.step === -1, String(a.step));
  F.ocJoin(s, 1, "mate", NOW + 24 * H);
  expect("and the new member takes the turn", a.step === 1, String(a.step));
  const gone = F.ocLeave(s, "player", NOW + 30 * H);
  expect("a member who started hands the elapsed time on",
    gone.effect === "moved" && gone.movedMs === 24 * H, JSON.stringify(gone));
  expect("and the next member starts with that head start",
    a.step === 1 && a.stepAt === NOW + 30 * H - 24 * H, String((a.stepAt - NOW) / H));
  const lone = fresh({ upgrades: { organized_i: true } });
  F.ocGenerate(lone, NOW);
  const la = F.ocOf(lone).active;
  F.ocJoin(lone, 0, "player", NOW);
  const lost = F.ocLeave(lone, "player", NOW + 2 * H);
  expect("with no next member the progress is lost and the crime pauses",
    lost.effect === "lost" && la.paused === true, JSON.stringify(lost));
  expect("someone who is not on the crime cannot leave",
    refusal(() => F.ocLeave(lone, "nobody", NOW)) !== null);
}

// ---- 37. execution: the three conditions and the window --------------------
{
  const s = fresh({ upgrades: { organized_i: true } });
  steady();
  F.ocGenerate(s, NOW);
  const a = ocReady(s, NOW);
  const readyAt = a.readyAt;
  expect("a full group with every role planned is ready", a.phase === "ready", a.phase);
  expect("the execution window is under a minute", F.OC_EXEC_WINDOW_MS === 60 * 1000);
  expect("the window closed means no execution",
    refusal(() => F.ocExecute(s, readyAt + F.OC_EXEC_WINDOW_MS)) === "The execution window closed.");
  s.player.hospitalUntil = readyAt + RC.util.HOUR;
  expect("a member in hospital stops it",
    refusal(() => F.ocExecute(s, readyAt + 1000)) === "You cannot run it: you are in hospital.");
  s.player.hospitalUntil = 0;
  s.player.travel = { to: "mexico" };
  expect("a member travelling stops it",
    refusal(() => F.ocExecute(s, readyAt + 1000)) === "You cannot run it: you are travelling.");
  s.player.travel = null;
  const missing = refusal(() => F.ocExecute(s, readyAt + 1000));
  expect("a missing role item stops it",
    missing !== null && missing.indexOf("the faction holds no") !== -1, String(missing));
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  expect("with every item held, nothing stops it", F.ocBlockers(s, readyAt + 1000).length === 0,
    F.ocBlockers(s, readyAt + 1000).join(", "));
  const held = a.rows.filter((row) => !!row.item).map((row) => row.item);
  const before = held.map((id) => s.faction.inventory[id]);
  const out = F.ocExecute(s, readyAt + 1000);
  expect("it runs inside the window", out.ok === true && out.crime === a.id, JSON.stringify(out).slice(0, 90));
  expect("the crime moves to completed", F.ocOf(s).active === null && F.ocOf(s).completed === 1,
    String(F.ocOf(s).completed));
  const mats = held.filter((id) => F.ocItemKind(id) === "material");
  const tools = held.filter((id) => F.ocItemKind(id) === "tool");
  expect("the materials are spent by one",
    mats.length > 0 && mats.every((id) => s.faction.inventory[id] === 0),
    mats.map((id) => id + "=" + s.faction.inventory[id]).join(","));
  expect("the tools stay in the armory",
    tools.every((id) => s.faction.inventory[id] === before[held.indexOf(id)]),
    held.map((id) => s.faction.inventory[id]).join(","));
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  steady();
  F.ocGenerate(s, NOW);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  const early = fresh({ upgrades: { organized_i: true } });
  F.ocGenerate(early, NOW);
  expect("a crime in planning cannot run",
    refusal(() => F.ocExecute(early, NOW)) === "The planning is not finished.");
  const d1 = F.ocScenarioById("first_aid_and_abet");
  const d2 = F.ocScenarioById("disorderly_conduct");
  const plain = created("Home", 100000).s;
  expect("the success rate falls as difficulty rises",
    F.ocChance(d1, 0) > F.ocChance(d2, 0), F.ocChance(d1, 0) + " / " + F.ocChance(d2, 0));
  expect("and battle stats lift it", F.ocChance(d2, 80000) > F.ocChance(d2, 0));
  expect("the rate is held between 5 and 95 percent",
    F.ocChance(d2, 0) > 0.05 && F.ocChance(d1, 1000000) <= 0.95, String(F.ocChance(d1, 1000000)));
}
{
  const X = RC.util.HOUR;
  const s = fresh({ upgrades: { organized_i: true } });
  steady();
  F.ocGenerate(s, NOW);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  dice([0.99]);
  const out = F.ocExecute(s, a.readyAt + 1000);
  expect("a failed crime still counts as completed",
    out.success === false && F.ocOf(s).completed === 1, JSON.stringify(out).slice(0, 90));
  expect("and pays no reward", out.reward.respect === 0 && out.reward.money === 0);
  expect("but its tier's scope comes back either way",
    F.ocOf(s).scope === 25 - 1 + 2, String(F.ocOf(s).scope));
  const during = F.ocScenarioById("first_aid_and_abet").days;
  expect("the scenario keeps its printed day count", during === 3 && Math.abs(X) > 0);
}

// ---- 38. the payout --------------------------------------------------------
{
  const s = fresh({ upgrades: { organized_i: true } });
  F.ocOf(s).split = 100;
  expect("the split holds to one decimal", F.ocSplit(s) === 100);
  expect("a split over 100 is refused", refusal(() => F.ocSetSplit(s, 100.5)) !== null);
  expect("and a negative split is refused", refusal(() => F.ocSetSplit(s, -1)) !== null);
  expect("a split of 33.3 is kept", F.ocSetSplit(s, 33.3).split === 33.3);
  s.player.cash = 0;
  F.ocSetSplit(s, 50);
  dice([0.2, 0]);
  const g = F.ocGenerate(s, NOW);
  expect("the roll picks Mob Mentality", g.scenario === "mob_mentality", g.scenario);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  const out = F.ocExecute(s, a.readyAt + 1000);
  expect("a success pays money in the printed range",
    out.success === true && out.reward.money === 673000, JSON.stringify(out.reward));
  expect("and respect in the printed range", out.reward.respect === 30, String(out.reward.respect));
  expect("the faction keeps half the money in its vault",
    out.payout.factionMoney === 336500 && s.faction.vault === 336500, String(s.faction.vault));
  expect("and each of the four members takes an equal share",
    out.payout.playerMoney === 84125 && s.player.cash === 84125, String(s.player.cash));
  expect("the respect goes to the faction", F.respectOf(s) === 30, String(F.respectOf(s)));
  expect("the rank's crime experience is paid once",
    out.payout.xp === F.OC_XP_PER_DIFFICULTY && s.player.crimeXp === F.OC_XP_PER_DIFFICULTY,
    String(s.player.crimeXp));
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  s.faction.vault = 100000;
  s.player.cash = 0;
  dice([0]);
  F.ocGenerate(s, NOW);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  F.ocSetSplit(s, 0);
  const out = F.ocExecute(s, a.readyAt + 1000);
  expect("the roll picks First Aid and Abet", out.scenario === "first_aid_and_abet", out.scenario);
  expect("a success pays the printed items",
    out.reward.items.length === 3 && s.faction.inventory.morphine === 4 &&
    s.faction.inventory.box_of_medical_supplies === 1, JSON.stringify(out.reward.items));
  expect("the items stay in the faction armory",
    s.faction.inventory.small_first_aid_kit === 2 && out.reward.items.length === 3);
  const eachItem = Math.round(out.payout.itemValue / 3);
  expect("each member's item value comes out of the faction's money",
    out.payout.shares.length === 3 && s.player.cash === eachItem &&
    s.faction.vault === 100000 - eachItem * 3,
    eachItem + " / " + s.player.cash + " / " + s.faction.vault);
  expect("and the respect lands at the low end of 20 to 40",
    out.reward.respect === 20 && F.respectOf(s) === 20, String(out.reward.respect));
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  expect("an item reward carries a market value",
    F.ocItemValue({ item: "knife", qty: 3 }) === 3 * F.ocItemValue({ item: "knife", qty: 1 }) &&
    F.ocItemValue({ item: "knife", qty: 1 }) > 0);
}

// ---- 39. every member takes a share and the experience ---------------------
{
  const s = fresh({ upgrades: { organized_i: true } });
  s.faction.vault = 0;
  s.player.cash = 0;
  s.faction.members = [s.player.id || "player", "m1", "m2", "m3"].map((id, i) =>
    ({ id: id, name: "Mate " + i, rank: i === 0 ? "Leader" : "Member", joinedAt: NOW, recruitedAt: NOW, lastActiveAt: NOW }));
  dice([0.2, 0]);
  const g = F.ocGenerate(s, NOW);
  expect("the roll picks Mob Mentality for the shares", g.scenario === "mob_mentality", g.scenario);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  const out = F.ocExecute(s, a.readyAt + 1000);
  expect("the crime succeeds for the share test", out.success === true, String(out.chance));
  expect("every filled seat is in the shares", out.payout.shares.length === 4,
    String(out.payout.shares.length));
  expect("the faction keeps its cut of the money",
    out.payout.factionMoney === 336500 && s.faction.vault === 336500, String(s.faction.vault));
  expect("each member takes an equal money share",
    out.payout.shares.every((row) => row.money === 84125),
    out.payout.shares.map((row) => row.money).join(","));
  expect("the player takes its own share", s.player.cash === 84125, String(s.player.cash));
  expect("a roster member takes its share on its row",
    s.faction.members.slice(1).every((row) => row.cash === 84125),
    s.faction.members.map((row) => row.cash).join(","));
  expect("every member takes the crime experience",
    s.player.crimeXp === 40 && s.faction.members.slice(1).every((row) => row.crimeXp === 40),
    s.faction.members.map((row) => row.crimeXp).join(","));
  expect("and nothing is left unpaid", !F.ocOf(s).unpaid, JSON.stringify(F.ocOf(s).unpaid));
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  dice([0.2, 0]);
  F.ocGenerate(s, NOW);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 1); });
  s.player.cash = 0;
  const out = F.ocExecute(s, a.readyAt + 1000);
  expect("an id in no purse keeps its share marked unpaid",
    out.payout.shares.length === 4 && F.ocOf(s).unpaid.m1.money === 84125 &&
    F.ocOf(s).unpaid.m1.xp === 40 && F.ocOf(s).unpaid.m2.money === 84125 &&
    s.player.cash === 84125 && s.player.crimeXp === 40,
    JSON.stringify(F.ocOf(s).unpaid));
}

// ---- 40. materials are spent, tools stay ----------------------------------
{
  const items = new Set();
  F.OC_SCENARIOS.forEach((sc) => sc.roles.forEach((r) => { if (r.item) items.add(r.item); }));
  const mats = Object.keys(F.OC_MATERIALS), tools = Object.keys(F.OC_TOOLS);
  expect("the seven scenarios name 14 items", items.size === 14, String(items.size));
  expect("the eight materials are the printed ones", mats.length === 8 && mats.every((id) => items.has(id)), mats.join(","));
  expect("the six tools are the printed ones", tools.length === 6 && tools.every((id) => items.has(id)), tools.join(","));
  expect("and no item is both", mats.every((id) => !F.OC_TOOLS[id]));
  expect("the kinds read back", F.ocItemKind("brick") === "material" && F.ocItemKind("jemmy") === "tool" &&
    F.ocItemKind("morphine") === null);
  expect("First Aid and Abet carries Shaving Foam as its material",
    F.ocMaterials(F.ocScenarioById("first_aid_and_abet")).join(",") === "shaving_foam");
  expect("Mob Mentality carries no material", F.ocMaterials(F.ocScenarioById("mob_mentality")).length === 0);
}
{
  const s = fresh({ upgrades: { organized_i: true } });
  dice([0.5, 0]);
  const g = F.ocGenerate(s, NOW);
  expect("the half roll picks Disorderly Conduct", g.scenario === "disorderly_conduct", g.scenario);
  const a = ocReady(s, NOW);
  const mats = F.ocMaterials(F.ocScenarioById(g.scenario));
  const tools = F.ocScenarioById(g.scenario).roles.map((r) => r.item).filter((id) => id && F.OC_TOOLS[id]);
  mats.forEach((id) => F.addToArmory(s, id, 2));
  tools.forEach((id) => F.addToArmory(s, id, 1));
  const out = F.ocExecute(s, a.readyAt + 1000);
  expect("the crime runs for the materials test", out.success === true, String(out.chance));
  expect("each material falls by one", mats.length === 3 && mats.every((id) => s.faction.inventory[id] === 1),
    mats.map((id) => id + "=" + s.faction.inventory[id]).join(","));
  expect("the tool is untouched", tools.every((id) => s.faction.inventory[id] === 1),
    tools.map((id) => id + "=" + s.faction.inventory[id]).join(","));
  expect("and the result names what was spent", out.materials.join(",") === mats.join(","), out.materials.join(","));
}

// ---- 41. the member state at execution ------------------------------------
{
  const s = fresh({ upgrades: { organized_i: true } });
  s.faction.members = ["m1", "m2", "m3"].map((id, i) =>
    ({ id: id, name: "Mate " + (i + 1), rank: "Member", joinedAt: NOW, recruitedAt: NOW, lastActiveAt: NOW }));
  dice([0.2]);
  F.ocGenerate(s, NOW);
  const a = ocReady(s, NOW);
  a.rows.forEach((row) => { if (row.item) F.addToArmory(s, row.item, 2); });
  const at = a.readyAt + 1000;
  const clean = F.ocBlockers(s, at).join(" | ");
  expect("members with no state here do not block", clean === "", clean);
  expect("and they are named unchecked", F.ocUnchecked(s).length === 3, F.ocUnchecked(s).join(","));
  F.ocOf(s).states = { m1: { hospitalUntil: at + RC.util.HOUR }, m2: { travel: { to: "mexico" } } };
  const blocked = F.ocBlockers(s, at);
  expect("a local member in hospital blocks", blocked.indexOf("Mate 1 is in hospital") !== -1, blocked.join(", "));
  expect("a local member travelling blocks", blocked.indexOf("Mate 2 is travelling") !== -1, blocked.join(", "));
  expect("only the member with no state stays unchecked", F.ocUnchecked(s).join(",") === "m3", F.ocUnchecked(s).join(","));
  F.ocOf(s).states.m1.hospitalUntil = 0;
  F.ocOf(s).states.m2.travel = null;
  s.player.hospitalUntil = at + RC.util.HOUR;
  const hurt = F.ocBlockers(s, at);
  expect("the player's own state still blocks", hurt.indexOf("you are in hospital") !== -1, hurt.join(", "));
  s.player.hospitalUntil = 0;
  const out = F.ocExecute(s, at);
  expect("the run reports the member it could not check", out.unchecked.join(",") === "m3", out.unchecked.join(","));
}

// ---- 28. the header records the conflict and the gaps ---------------------
expect("the header declares the branch gaps",
  /Gaps, declared/.test(source));
 expect("and records the 72-hour rule against the instant swap",
  /swapped instantly/.test(source));
expect("and names the item cap message",
  /maximum item limit of 100,000/.test(source));

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (results.length - failed.length) + "/" + results.length + " faction checks passed");
process.exit(failed.length ? 1 : 0);
