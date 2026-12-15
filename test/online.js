/* M26: the engine takes its clock and its dice from outside. This file pins
   both and checks that each engine gives the same answer twice, that nothing
   under rift/ reaches for the machine itself, that a piece carries a serial,
   that a bag row has its own rowId, that a market row names its seller, and
   that flipping RC.online stops the city making NPCs. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const run = (f) => w.eval(fs.readFileSync(path.join(root, f), "utf8"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

function seeded(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIXED = 1700000000000;
function pin(seed) { w.RC.env.provide(() => FIXED, seeded(seed)); }

function files(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const at = path.join(dir, name);
    if (fs.statSync(at).isDirectory()) files(at, out);
    else if (name.endsWith(".js")) out.push(at);
  }
  return out;
}

(async () => {
  require("./load")(w);
  run("assets/index-CIV6y_VA.js");
  await wait(300);

  const RC = () => w.RC;

  // ---- nothing under rift/ reads the machine's clock or dice ---------------
  const source = files(path.join(root, "rift"), []);
  const nowHits = [], rndHits = [];
  for (const file of source) {
    const text = fs.readFileSync(file, "utf8");
    text.split("\n").forEach((line, i) => {
      if (line.indexOf("Date.now(") >= 0) nowHits.push(path.relative(root, file) + ":" + (i + 1));
      if (line.indexOf("Math.random(") >= 0) rndHits.push(path.relative(root, file) + ":" + (i + 1));
    });
  }
  expect("no rift file reads the machine clock", nowHits.length === 0, nowHits.slice(0, 3).join(", "));
  expect("no rift file rolls the machine dice", rndHits.length === 0, rndHits.slice(0, 3).join(", "));
  expect("the engine asks one place for time", typeof RC().env.now === "function" && typeof RC().env.rnd === "function",
    Object.keys(RC().env).join(", "));

  // ---- the same pinned host gives the same answer twice -------------------
  const a = RC().save.newGame();
  a.player.nerve = 100;
  a.player.inventory = [{ id: "lsd", qty: 2, at: FIXED, rowId: "row_a" }];
  const b = JSON.parse(JSON.stringify(a));
  b.player.id = a.player.id;

  pin(1234);
  const gymOne = RC().gym.gymHappyCost(20);
  pin(1234);
  const gymTwo = RC().gym.gymHappyCost(20);
  expect("the gym's happy cost repeats under a pinned host", gymOne === gymTwo, gymOne + " / " + gymTwo);

  pin(99);
  const useOne = RC().items.use(a, "lsd");
  pin(99);
  const useTwo = RC().items.use(b, "lsd");
  expect("a dose lands the same twice", JSON.stringify(useOne) === JSON.stringify(useTwo) &&
    a.player.happiness === b.player.happiness, JSON.stringify(useOne));

  const crime = RC().crimes.CRIMES[0];
  pin(7);
  const crimeOne = RC().crimes.attempt(a, { id: crime.id });
  pin(7);
  const crimeTwo = RC().crimes.attempt(b, { id: crime.id });
  expect("a crime attempt lands the same twice", JSON.stringify(crimeOne) === JSON.stringify(crimeTwo),
    crimeOne.outcome + " / " + crimeTwo.outcome);

  const weapon = RC().gear.WEAPONS[0];
  pin(5);
  const pieceOne = RC().gear.rollPiece(weapon);
  pin(5);
  const pieceTwo = RC().gear.rollPiece(weapon);
  expect("a piece rolls the same damage and accuracy twice",
    pieceOne.id === pieceTwo.id && pieceOne.damage === pieceTwo.damage && pieceOne.accuracy === pieceTwo.accuracy,
    pieceOne.damage + "/" + pieceOne.accuracy + " vs " + pieceTwo.damage + "/" + pieceTwo.accuracy);

  // ---- Issue #69 part 7: each weapon rolls its own damage and accuracy -----
  {
    const hammer = RC().gear.WEAPONS.find((w) => w.name === "Hammer");
    let seed = 7;
    const roll = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const ten = [];
    for (let i = 0; i < 10; i++) ten.push(RC().gear.rollPiece(hammer, roll));
    expect("ten Hammers roll ten different damages inside 17 to 22",
      new Set(ten.map((p) => p.damage)).size === 10 && ten.every((p) => p.damage >= 17 && p.damage <= 22),
      ten.map((p) => p.damage).join(","));
    expect("every Hammer accuracy sits inside 55 to 60",
      ten.every((p) => p.accuracy >= 55 && p.accuracy <= 60), ten.map((p) => p.accuracy).join(","));
    expect("the equipped weapon reads its own rolled numbers",
      RC().gear.gearStat(hammer, "damage", ten[0]) === ten[0].damage &&
      RC().gear.gearStat(hammer, "accuracy", ten[0]) === ten[0].accuracy,
      RC().gear.gearStat(hammer, "damage", ten[0]) + "/" + RC().gear.gearStat(hammer, "accuracy", ten[0]));
  }

  // ---- a piece has a serial of its own ------------------------------------
  expect("a piece carries a serial", typeof pieceOne.serial === "string" && pieceOne.serial.indexOf("pc_") === 0,
    pieceOne.serial);
  expect("two pieces are two serials", pieceOne.serial !== pieceTwo.serial,
    pieceOne.serial + " / " + pieceTwo.serial);
  expect("and the serial is different from the item id", pieceOne.serial !== pieceOne.id, pieceOne.id);

  // ---- the v5 shapes lift an old save ------------------------------------
  const old = {
    saveVersion: 4,
    player: {
      id: "old_player", name: "Old Save", cash: 5000,
      inventory: [{ id: "katana", qty: 1 }],
      equipSlots: { melee: "katana", primary: null },
      equipped: { weapon: "katana", armor: null },
      awards: [], skills: { revive: 0, spy: 0, bust: 0, craft: 0 }
    },
    listings: [{ id: "l_old", itemId: "katana", qty: 1, unitPrice: 900, mine: true, sellerName: "Old Save", createdAt: FIXED }],
    events: []
  };
  w.localStorage.setItem(RC().save.SAVE_KEY, JSON.stringify(old));
  const back = RC().save.load();
  const slot = back.player.equipSlots.melee;
  expect("an old equip slot becomes a piece serial", typeof slot === "string" && slot.indexOf("pc_") === 0,
    String(slot));
  expect("the piece is on the player's list with its item id",
    !!back.player.pieces[slot] && back.player.pieces[slot].id === "katana",
    back.player.pieces[slot] && back.player.pieces[slot].id);
  expect("a bag row from an old save gets a rowId",
    !!back.player.inventory[0].rowId && typeof back.player.inventory[0].at === "number",
    JSON.stringify(back.player.inventory[0]));
  const oldListing = back.listings[0];
  expect("an old listing becomes the market shape",
    !!oldListing.listingId && oldListing.sellerId === "old_player" && oldListing.at === FIXED && oldListing.id === undefined,
    JSON.stringify(oldListing));
  expect("the listing keeps the page's own time, so no row prints NaNd ago",
    oldListing.createdAt === FIXED, JSON.stringify({ at: oldListing.at, createdAt: oldListing.createdAt }));

  // ---- a new bag row and a new listing ------------------------------------
  const fresh = RC().save.newGame();
  const rowId = fresh.player.inventory[0].rowId;
  expect("a new bag row is born with its own rowId and stamp",
    typeof rowId === "string" && rowId.length > 4 && typeof fresh.player.inventory[0].at === "number",
    rowId);

  w.__rift.reload();
  const s0 = w.__rift.state;
  const shopRow = s0.listings.find((l) => !l.mine);
  expect("a market row carries the five agreed fields",
    !!shopRow && typeof shopRow.listingId === "string" && typeof shopRow.sellerId === "string" &&
      typeof shopRow.itemId === "string" && typeof shopRow.qty === "number" &&
      typeof shopRow.unitPrice === "number" && typeof shopRow.at === "number" && shopRow.id === undefined,
    JSON.stringify(shopRow && { listingId: shopRow.listingId, sellerId: shopRow.sellerId, at: shopRow.at }));

  // ---- actor() reads both kinds ------------------------------------------
  const you = RC().actor(s0.player.id);
  expect("actor() finds the player by id", !!you && you.kind === "player" && you.id === s0.player.id,
    you && you.kind);
  const npc = (s0.rivals || [])[0] || (s0.prisoners || [])[0];
  const them = npc ? RC().actor(npc.id) : null;
  expect("actor() finds an NPC by the same kind of id", !!them && them.kind === "npc" && them.id === npc.id,
    them && them.kind);
  expect("an unknown id is nobody", RC().actor("nobody_here") === null, "null");

  // ---- the online flag stops the city making people ----------------------
  expect("the flag starts off for this city", RC().online === false, String(RC().online));
  RC().online = true;
  w.localStorage.removeItem(RC().save.SAVE_KEY);
  w.__rift.reload();
  const online = w.__rift.state;
  expect("online makes no rival", (online.rivals || []).length === 0, (online.rivals || []).length + " rivals");
  expect("online makes no prisoner", (online.prisoners || []).length === 0, (online.prisoners || []).length + " in cells");
  expect("online makes no seller and no hall of fame",
    (online.listings || []).filter((l) => !l.mine).length === 0 && !(online.hof || []).length,
    (online.listings || []).length + " listings");
  expect("and the player is still there", !!online.player && !!online.player.id, online.player && online.player.name);
  RC().online = false;

  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " online checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
