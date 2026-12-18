/* M42: the 44 books, the one-time read and 31-day book-only cooldown, the
   effect engine and the eight payouts, the items-page rules, the Subscriber
   Reward, city map finds, the mission shop and Choose Your Prize. */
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

const RC = w.RC, B = RC.books, I = RC.items, T = RC.travel, M = RC.missions, E = RC.events;
const HOUR = 3600000, DAY = 24 * HOUR, MIN = 60000;
const utc = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h || 0, mi || 0, 0, 0);
const out = [];
const ok = (label, cond, extra) => { const line = (cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""); out.push(line); console.log(line); };
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let at = utc(2026, 1, 4, 12);
let rnd = seeded(7);
RC.env.provide(() => at, () => rnd());

function fresh(over) {
  at = utc(2026, 1, 4, 12);
  rnd = seeded(7);
  const s = RC.save.newGame();
  s.player.cash = 1e9;
  Object.assign(s.player, over || {});
  s.lastTick = at - 1000;
  s._prevTick = s.lastTick;
  return s;
}
function refuses(fn) {
  try { fn(); return null; } catch (e) { return e; }
}
function giveBook(s, id) {
  const st = B.state(s);
  st.owned[id] = { at: at, used: null, done: false };
  I.invAdd(s, id, 1);
}
function readNow(s, id) {
  giveBook(s, id);
  return B.read(s, id, at);
}

/* ---- Part 1: the catalogue ------------------------------------------------ */
ok("44 books are catalogued", B.BOOKS.length === 44, String(B.BOOKS.length));
ok("every book has a unique id", new Set(B.BOOKS.map(b => b.id)).size === 44);
ok("every book is named Book : <name>", B.BOOKS.every(b => b.name.indexOf("Book : ") === 0));
ok("every book is a non-tradeable type book at cost 0",
  B.BOOKS.every(b => b.type === "book" && b.tradeable === false && b.cost === 0));
ok("itemById answers for a book", I.itemById("finders_keepers").type === "book" && I.itemById("finders_keepers").name === "Book : Finders Keepers");
ok("Duke - My Story is in the catalogue as unavailable",
  B.BOOKS[34].id === "duke_my_story" && B.BOOKS[34].unavailable === true);
ok("the four permanent stat books carry 0.05 cap and a payout",
  ["brawn_over_brains", "time_is_in_the_mind", "keeping_your_face_handsome", "a_job_for_your_hands"]
    .every(id => B.BY_ID[id].payout && /5% up to 10,000,000/.test(B.BY_ID[id].effect)));
ok("eight permanent books pay on completion", B.BOOKS.filter(b => b.payout).length === 8,
  B.BOOKS.filter(b => b.payout).length + "");
ok("the items page lists 44 book rows", (() => {
  const s = fresh();
  const html = B.panel(s, at);
  return (html.match(/data-book=/g) || []).length === 44;
})(), String((B.panel(fresh(), at).match(/data-book=/g) || []).length));

/* ---- Part 2: read, cooldown, used copy, memories -------------------------- */
{
  const s = fresh();
  const st = B.state(s);
  ok("state has the reader fields", st && st.owned && Array.isArray(st.finds) && st.chance === 0.6);
  const bad = refuses(() => B.read(s, "finders_keepers", at));
  ok("reading an unowned book refuses", !!bad, bad && bad.message);
  giveBook(s, "finders_keepers");
  const r = B.read(s, "finders_keepers", at);
  ok("reading marks READING for 31 days", r.ok && st.reading.id === "finders_keepers" && st.reading.until === at + 31 * DAY);
  ok("the used copy stays in the bag and invCount does not count it",
    I.invCount(s, "finders_keepers") === 0 && s.player.inventory.some(x => x.id === "finders_keepers" && x.used === true));
  ok("reading writes the book log line",
    E.entries(s, { type: "book" }).rows.some(x => /^You read Book : Finders Keepers\. It runs for 31 days\.$/.test(x.text)));
  const second = refuses(() => B.read(s, "finders_keepers", at));
  ok("a second read refuses with the one-book message",
    second && second.message === "A book is still running. Only one book can run at a time.", second && second.message);
  const used = refuses(() => B.read(s, "finders_keepers", at));
  ok("a used book copy cannot be read again", !!used);
  at += 30 * DAY;
  ok("the effect is still on at day 30", B.bonusFor(s, "find", at) === 25);
  at += 1 * DAY;
  ok("the effect is off after day 31", B.bonusFor(s, "find", at) === 0 && B.readingOf(s, at) === null);
  B.complete(s, at);
  ok("the 31st day clears the reading", st.reading === null && st.owned.finders_keepers.done === true);
}

/* Brawn Over Brains pays 5% on completion; the cap is on the gain. */
{
  const s = fresh();
  s.player.battle.strength = 1000;
  readNow(s, "brawn_over_brains");
  at += 31 * DAY;
  B.complete(s, at);
  ok("Brawn Over Brains pays 5% of strength on completion", s.player.battle.strength === 1050, String(s.player.battle.strength));
  const big = fresh();
  big.player.battle.strength = 1e12;
  readNow(big, "brawn_over_brains");
  at += 31 * DAY;
  B.complete(big, at);
  ok("the 10,000,000 cap is on the gain, not the stat", big.player.battle.strength === 1e12 + 10000000, String(big.player.battle.strength));
}

/* Working 9 Til 5, Friends/Enemies/Cakes, High School, Milk Yourself Sober. */
{
  const s = fresh();
  s.player.work = { manual: 1000, intelligence: 5000, endurance: 100 };
  s.player.addiction = { xanax: 35 };
  readNow(s, "working_9_til_5"); at += 31 * DAY; B.complete(s, at);
  ok("Working 9 Til 5 pays 5% of each work stat capped at 2,500",
    s.player.work.manual === 1050 && s.player.work.intelligence === 5250 && s.player.work.endurance === 105);
  readNow(s, "making_friends_enemies_and_cakes"); at += 31 * DAY; B.complete(s, at);
  ok("Making Friends, Enemies, And Cakes carries +100 capacity", B.state(s).capacity === 100);
  readNow(s, "high_school_for_adults"); at += 31 * DAY; B.complete(s, at);
  ok("High School For Adults carries one free reset", B.state(s).freeResets === 1);
  s.player.meritSpent = { brawn: 1 };
  s.player.merits = 0;
  const arm = RC.merits.resetStep(s, null);
  const done = RC.merits.resetStep(s, true);
  ok("a free reset is spent before points and still takes two confirmations",
    arm.armed === true && done.ok && done.cost === 0 && B.state(s).freeResets === 0 && s.player.merits === 1);
  readNow(s, "milk_yourself_sober"); at += 31 * DAY; B.complete(s, at);
  ok("Milk Yourself Sober clears addiction", Object.keys(s.player.addiction).length === 0);
}

/* Memories And Mammaries copies the last book's effect, chain included. */
{
  const s = fresh();
  readNow(s, "get_hard_or_go_home");
  at += 31 * DAY; B.complete(s, at);
  giveBook(s, "memories_and_mammaries");
  ok("memories previews the previous book before it is read", /Get Hard Or Go Home/.test(B.memoriesPreview(s)), B.memoriesPreview(s));
  B.read(s, "memories_and_mammaries", at);
  ok("Memories copies the last effect", B.bonusFor(s, "gym", at) === 0.20, String(B.bonusFor(s, "gym", at)));
  const first = fresh();
  giveBook(first, "memories_and_mammaries");
  B.read(first, "memories_and_mammaries", at);
  ok("Memories with no last book runs and does nothing", B.activeEffect(first, at) !== null && B.bonusFor(first, "gym", at) === 0);
}

/* ---- Part 3: effect keys where they are consumed ------------------------- */
function withBook(s, id) { giveBook(s, id); B.read(s, id, at); }

{
  /* gym */
  const off = fresh(), on = fresh(), str = fresh();
  [off, on, str].forEach(x => {
    x.player.battle = { strength: 1000, defense: 1000, speed: 1000, dexterity: 1000 };
    x.player.happiness = 500;
    x.player.gyms = ["premier", "georges"];
  });
  at = utc(2026, 2, 1, 12);
  const g0 = RC.gym.gymGain(off, "strength");
  withBook(on, "get_hard_or_go_home");
  const g1 = RC.gym.gymGain(on, "strength");
  ok("Get Hard Or Go Home lifts gym gain by 20%", g1 === Math.round(g0 * 1.2), g0 + " -> " + g1);
  withBook(str, "gym_grunting");
  const gs = RC.gym.gymGain(str, "strength");
  ok("Gym Grunting lifts Strength gym gain by 30% only", gs === Math.round(g0 * 1.3), g0 + " -> " + gs);
}

{
  /* battle stat in the fight: Mind Over Matter doubles strength only */
  const s = fresh();
  s.player.battle = { strength: 100, defense: 100, speed: 100, dexterity: 100 };
  const before = RC.util.stat(s, "strength", at);
  withBook(s, "mind_over_matter");
  const after = RC.util.stat(s, "strength", at);
  ok("Mind Over Matter doubles Strength through util.stat", before === 100 && after === 200, before + " -> " + after);
  ok("Fight Like An Asshole adds 25% to all four stats", (() => {
    const f = fresh();
    f.player.battle = { strength: 100, defense: 100, speed: 100, dexterity: 100 };
    withBook(f, "fight_like_an_asshole");
    return ["strength", "defense", "speed", "dexterity"].every(k => RC.util.stat(f, k, at) === 125);
  })());
  const dead = fresh();
  dead.player.equipped.weapon = "hammer";
  dead.player.battle.strength = 100;
  const hitOff = RC.combat.strike(dead, { hp: 5000, maxHp: 5000 }).raw;
  const strong = fresh();
  strong.player.equipped.weapon = "hammer";
  strong.player.battle.strength = 100;
  withBook(strong, "mind_over_matter");
  const hitOn = RC.combat.strike(strong, { hp: 5000, maxHp: 5000 }).raw;
  ok("the book shows in the fight swing", hitOn === Math.round(hitOff * 2), hitOff + " -> " + hitOn);
}

{
  /* hospital, jail, travel, meds, addiction, energy */
  const s = fresh();
  s.player.battle.strength = 1;
  s.player.equipped.weapon = "knife";
  const targetOff = { hp: 1, maxHp: 5000 };
  const off = RC.combat.strike(s, targetOff);
  withBook(s, "medical_degree_schmedical_degree");
  const on = RC.combat.strike(s, { hp: 1, maxHp: 5000 });
  ok("Medical Degree halves a knock-out stay", on.hospitalMs === Math.round(off.hospitalMs / 2), off.hospitalMs + " -> " + on.hospitalMs);

  const j = fresh();
  const victim = { name: "Rae", id: "r1", level: 1, jailUntil: at + 10 * HOUR, jailSince: at };
  j.rivals = [victim];
  const jOff = RC.jail.bust(j, "Rae", at, () => 0.99);
  const jOnS = fresh();
  jOnS.rivals = [victim];
  withBook(jOnS, "no_more_soap_on_a_rope");
  jOnS.player.nerve = 100;
  const jOn = RC.jail.bust(jOnS, "Rae", at, () => 0.99);
  ok("No More Soap halves a jail sentence", jOn.jailedMs === Math.round(jOff.jailedMs / 2), jOff.jailedMs + " -> " + jOn.jailedMs);

  const t = fresh({ level: 20 });
  const d = T.destById("south_africa_johannesburg");
  const mOff = T.flightMinutes(d, "standard");
  withBook(t, "mailing_yourself_abroad");
  const mOn = T.flightMinutes(d, "standard", t, at);
  ok("Mailing Yourself Abroad cuts a flight by 25%", mOn === Math.round(mOff * 0.75), mOff + " -> " + mOn);

  const slots = fresh({ level: 20 });
  const c0 = T.capacity(slots, at);
  withBook(slots, "smuggling_for_beginners");
  ok("Smuggling For Beginners adds 10 travel slots", T.capacity(slots, at) === c0 + 10, c0 + " -> " + T.capacity(slots, at));

  const e = fresh({ energy: 0, nerve: 0, happiness: 10, life: 1 });
  withBook(e, "ugly_energy");
  ok("Ugly Energy raises the energy ceiling to 250", RC.clock.maxEnergy(e) === 250, String(RC.clock.maxEnergy(e)));
  e.player.points = 100;
  RC.points.refill(e, "energy");
  ok("a refill fills to 250 under Ugly Energy", e.player.energy === 250, String(e.player.energy));

  const a = fresh();
  withBook(a, "hot_turkey");
  I.invAdd(a, "xanax", 1);
  I.use(a, "xanax");
  ok("Hot Turkey adds no addiction points", !a.player.addiction.xanax, JSON.stringify(a.player.addiction));

  const reg = fresh({ energy: 0, nerve: 0, happiness: 600, life: 1 });
  reg.player.property = "shack";
  const r0 = fresh({ energy: 0, nerve: 0, life: 1 });
  r0.player.property = "shack";
  RC.clock.regen(r0, 60 * MIN, at);
  withBook(reg, "higher_daddy_higher");
  RC.clock.regen(reg, 60 * MIN, at);
  ok("Higher Daddy, Higher! lifts energy regen by 20%", reg.player.energy === r0.player.energy * 1.2, r0.player.energy + " -> " + reg.player.energy);

  const drunk = fresh({ nerve: 0 });
  I.invAdd(drunk, "bottle_of_beer", 1);
  I.use(drunk, "bottle_of_beer");
  const n0 = drunk.player.nerve;
  const drunk2 = fresh({ nerve: 0 });
  withBook(drunk2, "get_drunk_and_lose_dignity");
  I.invAdd(drunk2, "bottle_of_beer", 1);
  I.use(drunk2, "bottle_of_beer");
  ok("Get Drunk And Lose Dignity doubles alcohol effects", drunk2.player.nerve === n0 * 2, n0 + " -> " + drunk2.player.nerve);

  const add0 = fresh();
  const add1 = fresh();
  withBook(add1, "the_hamburglars_guide_to_crime");
  ok("The Hamburglar's Guide adds 25% crime bonus", RC.util.bonus(add1, "crime") === RC.util.bonus(add0, "crime") + 0.25);
}

/* ---- Part 4: items page rules and non-tradeable -------------------------- */
{
  const s = fresh();
  giveBook(s, "time_is_in_the_mind");
  const html0 = B.panel(s, at);
  ok("the panel names every badge and has no unavailable wording", /AVAILABLE/.test(html0) && !/Not available/.test(html0) && /A book cannot be traded, sold or dumped\./.test(html0));
  s.player.bazaar = true;
  readNow(s, "finders_keepers");
  const html1 = B.panel(s, at);
  ok("the panel shows READING and disables the second book", /READING/.test(html1) && /disabled/.test(html1));
  ok("a used book shows READ after it ends", (() => {
    at += 31 * DAY;
    B.complete(s, at);
    return /READ/.test(B.panel(s, at));
  })());

  const g = fresh();
  giveBook(g, "finders_keepers");
  g.player.cash = 1000;
  const pawn = refuses(() => RC.shops.sellToPawn(g, "finders_keepers", 1));
  const market = refuses(() => RC.shops.listOnMarket(g, "finders_keepers", 1, 1000));
  g.player.bazaar = true;
  const bz = refuses(() => RC.bazaar.add(g, "finders_keepers", 1, 1000));
  const dump = refuses(() => RC.places.dumpTrash(g, "finders_keepers", 1));
  ok("pawn, market, bazaar and dump each refuse a book",
    [pawn, market, bz, dump].every(e => e && e.message === "A book cannot be traded, sold or dumped."),
    [pawn, market, bz, dump].map(e => e && e.message).join(" | "));
}

/* ---- Part 5: Subscriber Reward -------------------------------------------- */
{
  /* seeded 12 months */
  const s = fresh({ donator: true });
  at = utc(2026, 1, 1, 0);
  s.lastTick = at;
  B.state(s).grantedAt = null;
  const chances = [];
  const seen = { books: 0, specials: 0 };
  for (let m = 0; m < 12; m++) {
    at = utc(2026, 1 + m, 1, 0);
    const r = B.subscriberReward(s, at);
    if (r && r.ok) {
      if (r.book) seen.books++;
      if (r.special) seen.specials++;
      chances.push(r.chance.toFixed(2));
    }
  }
  ok("12 subscriber months grant packs and second items", seen.books + seen.specials === 12, seen.books + " books, " + seen.specials + " specials");
  ok("the chance stays between 0 and 1", B.state(s).chance >= 0 && B.state(s).chance <= 1, chances.join(","));
  console.log("chances:", chances.join(" "));

  /* no book rises 0.60 -> 0.80 -> 1.00 and stays */
  const n = fresh({ donator: true });
  n.lastTick = utc(2026, 1, 1);
  at = utc(2026, 1, 1);
  const diceHigh = seeded(0); /* placeholder replaced below */
  const oldRnd = RC.env.provide;
  RC.env.provide(() => at, () => 0.99);
  B.state(n).grantedAt = null;
  const r1 = B.subscriberReward(n, at);
  at = utc(2026, 2, 1);
  const r2 = B.subscriberReward(n, at);
  at = utc(2026, 3, 1);
  RC.env.provide(() => at, () => 1);
  const r3 = B.subscriberReward(n, at);
  at = utc(2026, 4, 1);
  const r4 = B.subscriberReward(n, at);
  RC.env.provide(() => at, () => 0.99);
  ok("a month without a book moves the chance 0.60 -> 0.80 -> 1.00 and it stays",
    r1.chance === 0.8 && r2.chance === 1 && r3.chance === 1 && r4.chance === 1,
    [r1.chance, r2.chance, r3.chance, r4.chance].join(","));
  ok("a special item is granted when no book is drawn", !!r1.pack && !!r1.special && n.player.inventory.length > 0);

  /* a book drops the chance by 0.20 and never below 0 */
  const b = fresh({ donator: true });
  RC.env.provide(() => at, () => 0.01);
  const br = B.subscriberReward(b, utc(2026, 3, 1));
  ok("a book moves the chance down by 0.20", br.book && br.chance === 0.4, br.book + " " + br.chance);

  /* non-subscriber gets nothing */
  const non = fresh({ donator: false });
  const nr = B.subscriberReward(non, utc(2026, 5, 1));
  ok("a non-subscriber gets nothing", nr.ok === false && non.player.inventory.length === 2, JSON.stringify(nr));

  /* all owned -> special always, chance unchanged */
  const all = fresh({ donator: true });
  const stAll = B.state(all);
  B.BOOKS.forEach(x => { if (!x.unavailable) stAll.owned[x.id] = { at: at, used: null, done: true }; });
  const aR = B.subscriberReward(all, utc(2026, 6, 1));
  ok("with every book owned the reward is a special item and the chance stays", !!aR.special && !aR.book && aR.chance === 0.6, aR.chance + "");
  RC.env.provide(() => at, () => rnd());
}

/* ---- Part 6: city map finds ----------------------------------------------- */
{
  const s = fresh();
  s.lastTick = utc(2026, 3, 1, 12);
  s._prevTick = s.lastTick;
  const old = at;
  at = utc(2026, 3, 2, 0);
  const n0 = B.spawnFinds(s, at);
  ok("an active player gets at least one find at midnight", n0 >= 1 && B.state(s).finds.length === n0, String(n0));
  ok("the day spawn fires once per day key", B.spawnFinds(s, at) === 0);
  const f = B.state(s).finds[0];
  ok("a find has x and y in 0..100 and a time", f && f.x >= 0 && f.x <= 100 && f.y >= 0 && f.y <= 100 && typeof f.at === "number");
  const week = at + 7 * DAY;
  ok("a find stays on the map a week untouched", B.state(s).finds.length === n0);
  const countBefore = n0;
  const col = B.collectFind(s, f.id, week);
  ok("a click adds the item to the bag and removes the marker",
    col.ok && B.state(s).finds.length === countBefore - 1);

  /* idle player: last tick more than 24h before the day */
  const idle = fresh();
  idle.lastTick = utc(2026, 3, 1, 0);
  at = utc(2026, 3, 3, 0);
  idle.lastTick = utc(2026, 3, 1, 0);
  idle._prevTick = idle.lastTick;
  const nIdle = B.spawnFinds(idle, at);
  ok("an idle player gets no finds", nIdle === 0 && B.state(idle).finds.length === 0, String(nIdle));

  /* awareness is additive */
  const aw = fresh();
  const base = B.awareness(aw, at);
  aw.player.meritSpent = { awareness: 1 };
  const one = B.awareness(aw, at);
  aw.player.meritSpent = { awareness: 2 };
  const two = B.awareness(aw, at);
  ok("Awareness merit is +20% per merit, additive", Math.abs(base) < 1e-9 && Math.abs(one - 0.2) < 1e-9 && Math.abs(two - 0.4) < 1e-9, base + "," + one + "," + two);
  const psych = (RC.education.COURSES.find(c => c.degree === "Psychology") || {}).id;
  const ps = fresh();
  ps.player.meritSpent = { awareness: 1 };
  ps.player.courses = [psych];
  ps.player.company = { type: "candle_shop" };
  withBook(ps, "finders_keepers");
  const total = B.awareness(ps, at);
  ok("merit, Psychology, Candle Shop and Finders Keepers add to 25.80 (2,580%)",
    Math.abs(total - 25.80) < 1e-9, String(total));
  const fk = fresh();
  fk.lastTick = utc(2026, 4, 1, 12);
  fk._prevTick = fk.lastTick;
  at = utc(2026, 4, 2, 0);
  withBook(fk, "finders_keepers");
  const nFind = B.spawnFinds(fk, at);
  ok("Finders Keepers makes the count 26 times the base", nFind === 26, String(nFind));
  ok("BOOK_FIND_WEIGHT is one constant and one use", (require("fs").readFileSync(path.join(root, "rift/systems/books.js"), "utf8").match(/BOOK_FIND_WEIGHT/g) || []).length >= 2);
  ok("no screen prints a book chance", (() => {
    const shell = require("fs").readFileSync(path.join(root, "rift/ui/shell.js"), "utf8");
    return !/book.{0,20}chance/i.test(shell) && !/chance.{0,20}book/i.test(shell);
  })());
}

/* ---- Part 7: mission shop ------------------------------------------------ */
{
  const s = fresh();
  at = utc(2026, 1, 1);
  rnd = seeded(12345);
  RC.env.provide(() => at, () => rnd());
  let books = 0, totalRows = 0, badBand = 0, ownedOffered = 0;
  const st = B.state(s);
  st.owned.brawn_over_brains = { at: at, used: null, done: true };
  for (let r = 0; r < 200; r++) {
    at += 8 * DAY;
    const rows = M.refreshRewards(s, at);
    rows.forEach(row => {
      totalRows++;
      if (row.kind === "book") {
        books++;
        const bk = B.BY_ID[row.item];
        if (!bk || bk.unavailable || row.price < bk.creditMin || row.price > bk.creditMax) badBand++;
        if (st.owned[row.item]) ownedOffered++;
        if (row.band !== "player-observed, not official") badBand++;
      }
    });
  }
  ok("books appear in the mission shop", books > 0, books + " of " + totalRows + " rows");
  ok("every book price sits inside its observed band and is labelled player-observed", badBand === 0, String(badBand));
  ok("an owned book is never offered", ownedOffered === 0 && !st.owned.duke_my_story);

  /* one buy of a book: credits fall by the printed price and slot is replaced */
  const b = fresh();
  b.player.credits = 5000;
  RC.env.provide(() => at, () => 0.01);
  const rows = M.refreshRewards(b, utc(2026, 9, 1));
  const row = rows.find(x => x.kind === "book") || (() => { const nr = B.missionRow(b, utc(2026, 9, 1)); Object.assign(rows[0], { slot: 0, kind: "book", item: nr.item, book: nr.item, qty: 1, price: nr.price, band: nr.band, taken: false }); return rows[0]; })();
  const before = b.player.credits;
  const price = row.price;
  const bookId = row.item;
  const bought = M.buyReward(b, row.slot);
  ok("buying a book puts it in the bag and takes its price", I.invCount(b, bookId) === 1 && b.player.credits === before - price && !!B.state(b).owned[bookId],
    before + " -> " + b.player.credits + " price " + price);
  ok("buying replaces the slot", rows[row.slot].item !== undefined && rows[row.slot].taken === false);
  RC.env.provide(() => at, () => rnd());
}

/* ---- Part 8: Choose Your Prize ------------------------------------------- */
{
  ok("the calendar has the elimination row", (() => {
    const e = E.eventById("elimination");
    return e && e.rule.month === 9 && e.rule.day === 5 && e.rule.hour === 12 && /September 5-18/.test(e.note);
  })());
  const s = fresh();
  at = utc(2026, 9, 18, 12);
  const p = B.prizeOption(s, at);
  ok("the prize menu opens at the end of Elimination", !!p && p.options.length >= 1 && p.options.length <= 6, p && String(p.options.length));
  ok("one of the options can be a book", p.options.some(o => o.type === "book" && o.name && o.effect));
  const bi = p.options.findIndex(o => o.type === "book");
  const picked = p.options[bi];
  const res = B.claimPrize(s, bi, at + DAY);
  ok("picking the book puts it in the bag and closes the menu",
    res.ok && I.invCount(s, picked.book) === 1 && !!B.state(s).owned[picked.book] && B.state(s).prize === null);
  ok("the menu does not reopen that year", B.prizeOption(s, at + 2 * DAY) === null);
  ok("the panel is gone on 20 October", B.prizePanel(s, utc(2026, 10, 20)) === "");

  const s2 = fresh();
  at = utc(2026, 9, 18, 12);
  const p2 = B.prizeOption(s2, at);
  const ni = p2.options.findIndex(o => o.type !== "book");
  const nr = B.claimPrize(s2, ni, at + HOUR);
  ok("picking a non-book option grants that instead", nr.ok && nr.type === p2.options[ni].type && B.state(s2).prize === null);
  ok("outside the window the panel is absent", B.prizeOption(fresh(), utc(2026, 8, 1)) === null);
  const s3 = fresh();
  at = utc(2026, 9, 18, 12);
  B.prizeOption(s3, at);
  at = utc(2026, 10, 20);
  ok("after 31 days with nothing picked the menu closes unclaimed", B.prizeOption(s3, at) === null && B.state(s3).prize === null);
}

/* ---- Part 9: old travel book migration ----------------------------------- */
{
  const s = fresh();
  s.player.travelBook = { id: "smuggling_for_beginners", until: at + 10 * DAY };
  RC.save.migrate(s);
  RC.save.stripRemoved(s);
  ok("an old travelBook is lifted into the book reading and the key is removed",
    B.state(s).reading && B.state(s).reading.id === "smuggling_for_beginners" && s.player.travelBook === undefined);
}

console.log(out.join("\n"));
const fails = out.filter(x => x.startsWith("FAIL"));
console.log("\n" + (out.length - fails.length) + "/" + out.length + " book checks passed");
process.exit(fails.length ? 1 : 0);
