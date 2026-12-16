/* M27: the armour system. The percentage cut, the roll, per-part coverage,
   overlap by the highest piece, the two company perks, the nine sets and their
   area rule, the temp blocks, one piece a slot, and the Bare award counter. */
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
require("./load")(w);

const RC = w.RC;
const A = RC.armor;
const G = RC.gear;

let rnd = 0.5;
RC.env.provide(() => 1790000000000, () => rnd);
const fixed = (v) => { rnd = v; };

const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

function fresh() {
  const s = RC.save.newGame();
  s.player.cash = 1e9;
  return s;
}
function wear(s, id, roll) {
  fixed((roll == null ? 0 : roll) / 5);
  const item = G.armorById(id);
  return G.equipPiece(s, item.slot, item);
}

/* One: every one of the 67 pieces has a table row and all ten parts. */
{
  ok("the armour table holds 67 pieces", G.ARMOR.length === 67, String(G.ARMOR.length));
  const missing = G.ARMOR.filter((i) => !A.coverage(i.id)).map((i) => i.id);
  const short = G.ARMOR.filter((i) => {
    const c = A.coverage(i.id);
    return c && A.PARTS.some((p) => typeof c[p] !== "number");
  }).map((i) => i.id);
  ok("every piece has a coverage row", missing.length === 0, missing.join(","));
  ok("every row has all ten body parts", short.length === 0, short.join(","));
  const slots = new Set(G.ARMOR.map((i) => i.slot));
  ok("the pieces fill the five slots", A.SLOTS.every((s) => slots.has(s)) && slots.size === 5,
    [...slots].join(","));
}

/* Two: rating is a straight percentage off: 40 takes 1,000 to 600. */
{
  const s = fresh();
  wear(s, "liquid_body_armor", 0); /* 40.00 at its minimum */
  const best = A.bestFor(s, "chest");
  ok("a piece at its minimum carries the published minimum",
    best && best.rating === 40, best && String(best.rating));
  const hit = A.mitigation(s, "chest", 1000, { kind: "other", rnd: () => 0.9 });
  ok("a 40 rating turns 1,000 damage into 600", hit.dmg === 600, String(hit.dmg));
  ok("and the cut reads 40%", hit.cut === 40, String(hit.cut));
}

/* Three: one piece rolls 0 to +5 above its minimum. */
{
  const s = fresh();
  const lo = wear(s, "combat_vest", 0);
  ok("the bottom of the roll is the minimum", A.rating(lo) === 38, String(A.rating(lo)));
  const mid = wear(s, "combat_pants", 2.5);
  ok("a 2.5 roll sits 2.5 above the minimum", A.rating(mid) === 40.5, String(A.rating(mid)));
  const top = wear(s, "combat_boots", 5);
  ok("a 5.00 roll sits at the top of the range", A.rating(top) === 43, String(A.rating(top)));
  const over = wear(s, "combat_gloves", 9);
  ok("a roll past 5 never goes past the published top", A.rating(over) === 43, String(A.rating(over)));
}

/* Four: coverage is per body part, taken from the Armor page. */
{
  const helm = A.coverage("eod_helmet");
  ok("a helmet covers the head and the throat, not the chest",
    helm.head === 100 && helm.throat === 42.9 && helm.chest === 0,
    [helm.head, helm.throat, helm.chest].join("/"));
  const pants = A.coverage("vanguard_pants");
  ok("pants cover the legs and the groin, and part of the stomach",
    pants.legs === 100 && pants.groin === 99.07 && pants.stomach === 0,
    [pants.legs, pants.groin, pants.stomach].join("/"));
  const boots = A.coverage("riot_boots");
  ok("boots cover the feet fully and the legs partly",
    boots.feet === 100 && boots.legs === 11.62, [boots.feet, boots.legs].join("/"));
  const gloves = A.coverage("riot_gloves");
  ok("gloves cover the hands, with a sliver of the arms",
    gloves.hands === 100 && gloves.arms === 0.78, [gloves.hands, gloves.arms].join("/"));
  const hazmat = A.coverage("hazmat_suit");
  ok("the Hazmat Suit covers 70 of the head and the rest whole",
    hazmat.head === 70 && A.PARTS.filter((p) => p !== "head").every((p) => hazmat[p] === 100),
    String(hazmat.head));
  const s = fresh();
  wear(s, "combat_helmet", 0);
  const head = A.mitigation(s, "head", 1000, { kind: "other" });
  const foot = A.mitigation(s, "foot", 1000, { kind: "other" });
  ok("a covered part takes the cut", head.dmg === 620, String(head.dmg));
  ok("an uncovered part takes no protection", foot.dmg === 1000, String(foot.dmg));
}

/* Five: two pieces over one part use the highest, never the sum. */
{
  const s = fresh();
  wear(s, "combat_vest", 0);      /* chest 38, throat 0 */
  wear(s, "bulletproof_vest", 5); /* chest 39 */
  const best = A.bestFor(s, "chest");
  ok("the higher of two chest pieces is the one used",
    best.rating === 39 && best.item.id === "bulletproof_vest", best.item.id + " " + best.rating);
  const hit = A.mitigation(s, "chest", 1000, { kind: "other" });
  ok("the cut is the higher piece alone, not 77%",
    hit.dmg === 610, String(hit.dmg));
  const thin = A.mitigation(s, "throat", 1000, { kind: "other" });
  ok("a part neither chest piece covers is still bare",
    thin.dmg === 1000, String(thin.dmg));
}

/* Six: Clothing Store 10 stars +20% always; Private Security 7 stars +25% on
   a full five-piece set and nothing less. */
{
  const s = fresh();
  wear(s, "combat_vest", 0); /* 38 */
  s.player.company = { type: "clothing_store", stars: 10 };
  ok("a 10-star Clothing Store lifts a 38 to 45.6",
    Math.round(A.cutFor(s, "chest") * 1000) === 456,
    String(A.cutFor(s, "chest") * 100));
  s.player.company = { type: "private_security_firm", stars: 7 };
  ok("a 7-star security firm pays nothing on a partial set",
    Math.round(A.cutFor(s, "chest") * 1000) === 380,
    String(A.cutFor(s, "chest") * 100));
  const full = fresh();
  for (const id of ["combat_helmet", "combat_vest", "combat_pants", "combat_gloves", "combat_boots"]) wear(full, id, 0);
  full.player.company = { type: "private_security_firm", stars: 7 };
  ok("the full five-piece set turns the 25% on",
    A.allSlotsWorn(full) && Math.round(A.cutFor(full, "chest") * 1000) === 475,
    String(A.cutFor(full, "chest") * 100));
  full.player.company = { type: "clothing_store", stars: 10 };
  ok("the Clothing Store still lifts the full set by 20%",
    Math.round(A.cutFor(full, "chest") * 1000) === 456,
    String(A.cutFor(full, "chest") * 100));
}

/* Seven: the nine sets, their bonus figures and their area rule. */
{
  const s = fresh();
  for (const id of ["riot_helmet", "riot_body", "riot_pants", "riot_gloves", "riot_boots"]) wear(s, id, 5);
  ok("a full Riot set is read as one set", A.fullSet(s) === "riot", String(A.fullSet(s)));
  ok("Riot pays 29 and the +10 set bonus on a covered chest",
    Math.round(A.setValue(s, "riot", "chest")) === 39, String(A.setValue(s, "riot", "chest")));
  ok("and on the hands its gloves cover",
    Math.round(A.setValue(s, "riot", "hands")) === 39, String(A.setValue(s, "riot", "hands")));

  /* A partial set keeps its own figure but loses the set bonus. */
  const part = fresh();
  wear(part, "riot_body", 5);
  ok("a partial Riot set pays its own 29 without the +10",
    Math.round(A.setValue(part, "riot", "chest")) === 29, String(A.setValue(part, "riot", "chest")));
  ok("and an area the body does not cover takes no Riot bonus at all",
    A.setValue(part, "riot", "head") === 0, String(A.setValue(part, "riot", "head")));

  const a = fresh();
  for (const id of ["assault_helmet", "assault_body", "assault_pants", "assault_gloves", "assault_boots"]) wear(a, id, 5);
  ok("Assault pays 29 + 10 = 39", Math.round(A.setValue(a, "assault", "chest")) === 39,
    String(A.setValue(a, "assault", "chest")));

  const d = fresh();
  for (const id of ["dune_helmet", "dune_vest", "dune_pants", "dune_gloves", "dune_boots"]) wear(d, id, 5);
  ok("Dune pays 39 + 15 = 54", Math.round(A.setValue(d, "dune", "chest")) === 54,
    String(A.setValue(d, "dune", "chest")));
  d.player.life = 100;
  const low = A.mitigation(d, "chest", 1000, { kind: "other", life: 100, maxLife: 1000 });
  ok("Dune pays only under a quarter life", low.dmg < 1000 && low.dmg > 0, String(low.dmg));

  const e = fresh();
  for (const id of ["eod_helmet", "eod_apron", "eod_pants", "eod_gloves", "eod_boots"]) wear(e, id, 5);
  ok("EOD pays 28 + 10 = 38", Math.round(A.setValue(e, "eod", "chest")) === 38,
    String(A.setValue(e, "eod", "chest")));
  fixed(0);
  const blocked = A.mitigation(e, "chest", 1000, { kind: "other", rnd: () => 0 });
  ok("EOD can block a hit whole", blocked.dmg === 0 && blocked.blocked === true, JSON.stringify(blocked));
  const thin = fresh();
  wear(thin, "eod_apron", 5);
  const notBlocked = A.mitigation(thin, "head", 1000, { kind: "other", rnd: () => 0 });
  ok("and a part EOD does not cover is not blocked or cut",
    notBlocked.dmg === 1000 && !notBlocked.blocked, String(notBlocked.dmg));

  /* Delta, Marauder, Sentinel, Vanguard and Spectre always pay. */
  const delta = fresh();
  wear(delta, "delta_body", 5);
  ok("Delta pays its body figure on any part, without an area",
    Math.round(A.setValue(delta, "delta", "head")) === 11, String(A.setValue(delta, "delta", "head")));
  delta.player.company = null;
  const mar = fresh();
  wear(mar, "marauder_face_mask", 5);
  ok("Marauder pays its face-mask figure on any part",
    Math.round(A.setValue(mar, "marauder", "feet")) === 7, String(A.setValue(mar, "marauder", "feet")));
  const sen = fresh();
  wear(sen, "sentinel_apron", 5);
  ok("Sentinel pays its body figure on any part",
    Math.round(A.setValue(sen, "sentinel", "head")) === 50, String(A.setValue(sen, "sentinel", "head")));
  const van = fresh();
  wear(van, "vanguard_respirator", 5);
  ok("Vanguard pays its helmet figure on any part",
    Math.round(A.setValue(van, "vanguard", "feet")) === 39, String(A.setValue(van, "vanguard", "feet")));
  ok("Spectre's set bonus is stored as +0.5 even with no piece in the table",
    A.SETS.spectre.setBonus === 0.5 && A.SETS.spectre.effect === "stealth",
    String(A.SETS.spectre.setBonus));
  ok("the nine sets are all named", Object.keys(A.SETS).length === 9, Object.keys(A.SETS).join(","));
}

/* Eight: a helmet stops the temporary items Torn says it stops. */
{
  const cases = [
    ["pepperSpray", true, "motorcycle_helmet"],
    ["pepperSpray", true, "riot_helmet"],
    ["pepperSpray", true, "eod_helmet"],
    ["pepperSpray", false, "combat_helmet"],
    ["flashGrenade", true, "welding_helmet"],
    ["flashGrenade", false, "riot_helmet"],
    ["tearGas", true, "hazmat_suit"],
    ["tearGas", true, "delta_gas_mask"],
    ["tearGas", true, "vanguard_respirator"],
    ["tearGas", false, "motorcycle_helmet"],
    ["nerveGas", true, "hazmat_suit"],
    ["nerveGas", false, "eod_helmet"],
    ["concussionGrenade", true, "eod_helmet"],
    ["concussionGrenade", false, "welding_helmet"],
    ["smokeGrenade", false, "eod_helmet"]
  ];
  for (const [temp, want, helm] of cases) {
    ok(helm + (want ? " stops " : " does not stop ") + temp,
      A.canBlockTemp(helm, temp) === want, String(A.canBlockTemp(helm, temp)));
  }
  ok("six temporary items are covered", Object.keys(A.TEMP_BLOCKS).length === 6,
    Object.keys(A.TEMP_BLOCKS).join(","));
}

/* Nine: one piece a slot. Wearing a second chest piece puts the first away. */
{
  const s = fresh();
  wear(s, "combat_vest", 0);
  const second = wear(s, "riot_body", 0);
  ok("a second piece in a slot replaces the first",
    A.worn(s).length === 1 && A.worn(s)[0].piece.serial === second.serial,
    A.worn(s).map((x) => x.item.id).join(","));
  ok("so the chest rating is the new piece's own",
    Math.round(A.cutFor(s, "chest") * 100) === 45, String(A.cutFor(s, "chest") * 100));
  const off = A.takeOff(s, "chest");
  ok("taking a slot off empties it", off.serial === second.serial && A.worn(s).length === 0,
    String(A.worn(s).length));
}

/* Ten: the Bare award counts 250 hits or defends with no armour on. */
{
  const s = fresh();
  const first = A.bare(s, 249);
  ok("Bare counts hits with no armour", first.count === 249 && !first.earned, String(first.count));
  const last = A.bare(s, 1);
  ok("and pays at 250", last.count === 250 && last.earned, String(last.count));
  wear(s, "combat_vest", 0);
  const worn = A.bare(s, 1);
  ok("a hit taken in armour does not count", worn.count === 250, String(worn.count));
}

/* Eleven: issue #71, RC.gear.pieceStats reads one piece by its serial. */
{
  const s = fresh();
  const hammer = G.WEAPONS.find((x) => x.name === "Hammer");
  fixed(2 / 5);
  const piece = G.equipPiece(s, hammer.slot, hammer);
  const stats = G.pieceStats(s, piece.serial);
  ok("pieceStats returns id, serial, damage, accuracy and rating for an equipped Hammer",
    !!stats && stats.id === "hammer" && stats.serial === piece.serial &&
      stats.damage === piece.damage && stats.accuracy === piece.accuracy &&
      typeof stats.damage === "number" && typeof stats.accuracy === "number" && typeof stats.rating === "number",
    JSON.stringify(stats));
  const vest = wear(s, "combat_vest", 2.5);
  const vs = G.pieceStats(s, vest.serial);
  ok("pieceStats reads an armour rating too",
    !!vs && vs.id === "combat_vest" && vs.rating === A.rating(vest), JSON.stringify(vs));
}

console.log(out.join("\n"));
const failed = out.filter((r) => r.startsWith("FAIL"));
console.log("\n" + (out.length - failed.length) + "/" + out.length + " armour checks passed");
process.exit(failed.length ? 1 : 0);
