/* Verifies the mercenary loop end to end: the travel page's longer flights,
   the finite foreign shelves, the fifteen-item manifest desk, and the gear
   section's elastic supply and profit.

   The point of most of these checks is what does NOT happen: buying abroad is
   capped by a shelf rather than by the bag alone, a manifest never pays cash,
   and a piece of gear can never be turned back into dollars. */
const fs = require("fs");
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
const doc = w.document;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const $ = (sel) => doc.querySelector(sel);
const $$ = (sel) => Array.from(doc.querySelectorAll(sel));
const click = (el) => el && el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const st = () => w.__rift.state;
const wornSlotCount = () => {
  const eq = (st().merc && st().merc.equipped) || {};
  return ["coat", "helmet", "chest", "gloves", "boots", "trousers"].filter((k) => eq[k]).length;
};
const merc = () => w.__rift.mercenary;

(async () => {
  try {
  require("./load")(w);
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(350);

  let nameField = $("#street-name");
  for (let i = 0; i < 40 && !nameField; i++) { await wait(100); nameField = $("#street-name"); }
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameField, "Vex Marlow");
  nameField.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  $("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const navItem = (label) => $$(".sb-nav .nav-item").find((b) => b.textContent.trim() === label);

  /* ---------------------------------------------------------- travel shelves */
  const dests = merc().manifest.reduce((acc, m) => {
    acc[m.dest] = (acc[m.dest] || 0) + 1;
    return acc;
  }, {});
  ok("fifteen foreign items exist, one per manifest slot", merc().manifest.length === 15,
    merc().manifest.length + " items");
  ok("the manifest spreads across all six destinations", Object.keys(dests).length === 6,
    Object.keys(dests).join(", "));
  ok("no destination is a single cheap shelf any more",
    Object.values(dests).every((n) => n >= 2) && Object.values(dests).every((n) => n <= 3),
    JSON.stringify(dests));

  const plush = merc().manifest.find((m) => m.id === "uk_plush");
  ok("foreign goods are bought below home value", plush.abroad < plush.home,
    plush.abroad + " abroad vs " + plush.home + " home");
  const shelfBefore = merc().dest("uk_plush").have;
  ok("a foreign shelf starts full", shelfBefore === 6, shelfBefore + " plushies on the table");

  /* Buying abroad draws off that shelf and cannot empty the bag and the country
     at once: the flight and the refill are both clocks. */
  st().player.level = 15;
  st().player.cash = 5000000;
  // nudge React into reading the state we just changed, the way the panels do
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(500);

  // The travel page prints the leg length, so the panel and the engine have to
  // agree about it: a route that says eight minutes but takes eighteen is a lie
  // the player only discovers with a bag full of plushies.
  click(navItem("Travel Agency"));
  await wait(350);
  const travelPage = ($(".page, #root").textContent || "").replace(/\s+/g, " ");
  ok("the travel page quotes the new leg length", /18 min flight/.test(travelPage),
    (travelPage.match(/\d+ min flight/g) || []).join(" / "));

  await act("startTravel", { id: "uk" });
  const flight = st().player.travel;
  ok("a booked flight lasts the new, longer leg", flight && flight.endsAt - Date.now() >= 17 * 60000,
    flight ? Math.round((flight.endsAt - Date.now()) / 60000) + " min outbound" : "no flight");
  st().player.travel.phase = "abroad";
  st().player.travel.endsAt = 0;
  const bag = await act("buy", { id: "uk_plush", qty: 4, source: "abroad" });
  ok("buying abroad works", !bag.error, bag.error || "4 bought");
  ok("the shelf drains by what you carried off", merc().dest("uk_plush").have === 2,
    merc().dest("uk_plush").have + " left");
  const greedy = await act("buy", { id: "uk_plush", qty: 9, source: "abroad" });
  ok("a country cannot be emptied in one order", !!greedy.error && /only 2/i.test(greedy.error), greedy.error || "no error");

  /* --------------------------------------------------------- manifest desk */
  await act("returnHome", {});

  const exchange = async () => {
    const btn = $("#rift-armory-page [data-act='exchangeSet']");
    if (!btn || btn.disabled) return null;
    click(btn);
    await wait(320);
    return true;
  };

  st().player.travel = null;
  ok("the nav carries a Mercenary tab", !!navItem("Mercenary"),
    "nav: " + $$(".sb-nav .nav-item").map((b) => b.textContent.trim()).join("|"));
  click(navItem("Mercenary"));
  await wait(400);
  ok("Mercenary has its own page slot", !!$("#rift-armory-page"));
  const page = () => ($("#rift-armory-page").textContent || "").replace(/\s+/g, " ");
  ok("the exchange is the page you land on", /Manifest desk/.test(page()), page().slice(0, 60));
  ok("the desk lists all fifteen items", $$("#rift-armory-page .rift-man").length === 15,
    $$("#rift-armory-page .rift-man").length + " rows");
  ok("the exchange button is locked until all fifteen are in the locker",
    $("#rift-armory-page [data-act='exchangeSet']").disabled, "disabled");

  // seed the manifest straight into the locker: this is test setup, and the
  // shelf-and-flight route that fills it is covered above.
  for (const m of merc().manifest) st().player.inventory.push({ id: m.id, qty: 1 });
  // repaint the desk the way a player would: switch tab away and back
  click($$("#rift-armory-page [data-tab]").find((b) => b.textContent.trim() === "Exchange"));
  await wait(150);
  ok("a complete manifest lights the desk up",
    !$("#rift-armory-page [data-act='exchangeSet']").disabled, "ready");
  ok("every row reads ready", $$("#rift-armory-page .rift-man.is-have").length === 15,
    $$("#rift-armory-page .rift-man.is-have").length + " ready");

  const cashBefore = st().player.cash;
  const coinsBefore = st().merc.coins;
  const exchanged = await exchange();
  ok("the desk takes the order", !!exchanged, exchanged ? "clicked" : "no button");
  ok("exchanging a manifest pays coins", st().merc.coins === coinsBefore + merc().setCoins,
    st().merc.coins + " coins");
  ok("it pays no cash at all", st().player.cash === cashBefore, "cash unchanged");
  ok("the goods are destroyed, not sold", merc().manifest.every((m) => merc().have(m.id) === 0),
    "locker empty");
  ok("the exchange counts the manifest", st().merc.sets === 1, st().merc.sets + " manifested");

  /* --------------------------------------------------------------- armory */
  click($$("#rift-armory-page [data-tab]").find((b) => b.textContent.trim() === "Weapons"));
  await wait(150);
  ok("the gear section has a Weapons tab", /Weapons/.test(page()), "weapons");
  const slots = $$("#rift-armory-page [data-slot]").map((b) => b.textContent.trim());
  ok("weapons split into three lanes", JSON.stringify(slots) === JSON.stringify(["Melee", "Long Range", "Short Range"]),
    slots.join(" / "));
  ok("a lane shows five tiers", $$("#rift-armory-page .rift-card").length === 5,
    $$("#rift-armory-page .rift-card").length + " cards");
  ok("the tiers are green, blue, purple, yellow, red in order",
    $$("#rift-armory-page .rift-card .rift-gtier").map((t) => t.textContent.split(" ")[0]).join(",") ===
      "Green,Blue,Purple,Yellow,Red",
    $$("#rift-armory-page .rift-card .rift-gtier").map((t) => t.textContent.split(" ")[0]).join(","));
  ok("every card draws its own art", $$("#rift-armory-page .rift-card .rift-art svg").length === 5,
    $$("#rift-armory-page .rift-card .rift-art svg").length + " glyphs");
  ok("each card's glow uses its tier colour",
    /--gc:#46c46a/.test($("#rift-armory-page .rift-card").getAttribute("style")),
    $("#rift-armory-page .rift-card").getAttribute("style"));

  click($$("#rift-armory-page [data-slot]").find((b) => b.textContent.trim() === "Long Range"));
  await wait(120);
  ok("the long range lane is its own cabinet",
    $$("#rift-armory-page .rift-card .rift-gname").map((n) => n.textContent).join(" ").indexOf("Carbine") >= 0,
    $("#rift-armory-page .rift-card .rift-gname").textContent);

  const key = "w_melee_green";
  const first = merc().cost(key);
  ok("the entry piece costs its tier price", first === 15, first + " coins");
  ok("a design starts with four commissions", merc().cap() === 4, merc().cap() + " slots");

  await act("buyGear", { key });
  ok("commissioning a piece spends coins", st().merc.coins === merc().setCoins - first,
    st().merc.coins + " coins left");
  ok("the piece is in the locker", st().merc.gear.length === 1, st().merc.gear.length + " held");
  ok("the next piece of that design costs more", merc().cost(key) > first,
    merc().cost(key) + " coins for the second");

  await act("buyGear", { key });
  await act("buyGear", { key });
  await act("buyGear", { key });
  ok("the design runs out at its cap", st().merc.gear.length === 4, st().merc.gear.length + " held");
  const closed = await act("buyGear", { key });
  ok("a closed commission refuses to be bought", !!closed.error && /closed/i.test(closed.error),
    closed.error || "no error");

  // Supply follows the sink: more manifests open more commissions, never faster.
  const capBefore = merc().cap();
  st().merc.sets = 4;
  ok("supply grows more slowly than the sink", merc().cap() === capBefore + 1,
    capBefore + " -> " + merc().cap() + " after one manifest per four exchanged");

  /* Gear is an asset you use, never a bank: it trades back for coins at a
     discount, and the discount shrinks only with fights actually won. */
  const piece = st().merc.gear[0];
  const walletBefore = st().player.cash;
  const spent = piece.paid;
  const fresh = merc().refund(piece.serial);
  const before = st().merc.coins;
  await act("sellGear", { serial: piece.serial });
  ok("trading a piece in returns coins", st().merc.coins === before + fresh,
    "+" + (st().merc.coins - before) + " coins");
  ok("trading a piece in never pays cash", st().player.cash === walletBefore, "cash unchanged");
  ok("a fresh piece trades back below what it cost", fresh < spent && fresh === Math.round(spent * 0.7),
    spent + " paid, " + fresh + " back");

  st().merc.gear.push({ serial: "g_test", key: "w_melee_red", paid: 110, service: 0, at: Date.now() });
  const green = merc().refund("g_test");
  st().merc.gear[st().merc.gear.length - 1].service = 300;
  const hardened = merc().refund("g_test");
  ok("service raises the trade-in slowly and to a cap", hardened > green && hardened === Math.round(110 * 1.2),
    green + " coins fresh, " + hardened + " coins after 300 wins");
  st().merc.gear.pop();

  /* Equipping is what turns a piece into stats, and a piece can never reach the
     player market. */
  const held = st().merc.gear[0];
  await act("equipGear", { serial: held.serial });
  const bonus = merc().bonus();
  ok("an equipped weapon no longer grants strength or speed",
    bonus.strength === 0 && bonus.speed === 0,
    "+" + Math.round(bonus.strength * 1000) / 10 + "% strength, +" + Math.round(bonus.speed * 1000) / 10 + "% speed");
  const laneOf = (lane) => w.__rift.fight.lanes().find((l) => l.lane === lane);
  const heldGear = merc().gear[held.key];
  const heldLane = laneOf(heldGear.kind);
  ok("an equipped weapon lends its lane flat accuracy and damage instead",
    heldLane && heldLane.accuracy === heldGear.accuracy &&
      heldLane.damage >= heldGear.damage,
    heldLane ? heldLane.accuracy + " accuracy, " +
      heldLane.damage + " damage in the " + heldGear.kind + " lane" : "no lane");
  ok("the trained stat itself is untouched",
    st().player.battle.strength === 10, "base strength still 10");

  /* The three weapon lanes are worn together: a long gun, a short gun and a
     blade each keep their own ring instead of taking turns in one hand. */
  st().merc.coins += 400;
  const lanes = {};
  for (const kind of ["long", "short", "melee"]) {
    const got = await act("buyGear", { key: "w_" + kind + "_red" });
    if (!got.error) {
      const put = await act("equipGear", { serial: got.result.piece.serial });
      if (!put.error) lanes[kind] = got.result.piece.serial;

    }
  }
  ok("a long gun, a pistol and a blade are worn at once",
    Object.keys(lanes).length === 3 &&
      st().merc.equipped.long === lanes.long &&
      st().merc.equipped.short === lanes.short &&
      st().merc.equipped.melee === lanes.melee,
    ["long", "short", "melee"].map((k) => (st().merc.equipped[k] ? k : "-")).join("/"));
  const red = (kind) => merc().gear["w_" + kind + "_red"];
  const perkOf = (kind) => {
    const lane = laneOf(kind);
    return lane ? { accuracy: lane.accuracy, damage: lane.damage } : null;
  };
  ok("each of the three lanes carries its own weapon's accuracy and damage",
    ["long", "short", "melee"].every((kind) => {
      const perk = perkOf(kind);
      return perk && perk.accuracy === red(kind).accuracy && perk.damage >= red(kind).damage;
    }),
    ["long", "short", "melee"].map((kind) => {
      const perk = perkOf(kind);
      return kind + " " + (perk ? perk.accuracy + "/" + perk.damage : "-");
    }).join(" "));
  ok("three worn weapons still add nothing to the trained stats",
    merc().bonus().strength === 0 && merc().bonus().speed === 0,
    "+" + Math.round(merc().bonus().strength * 1000) / 10 + "% strength");
  ok("a lower tier weapon carries lower accuracy and damage",
    merc().gear.w_melee_green.accuracy < red("melee").accuracy &&
      merc().gear.w_melee_green.damage < red("melee").damage,
    merc().gear.w_melee_green.accuracy + "/" + merc().gear.w_melee_green.damage + " vs " +
      red("melee").accuracy + "/" + red("melee").damage);

  const swapped = await act("buyGear", { key: "w_long_green" });
  await act("equipGear", { serial: swapped.result.piece.serial });
  ok("a lane still holds one piece, so a second long gun swaps the first out",
    st().merc.equipped.long === swapped.result.piece.serial && st().merc.equipped.short === lanes.short,
    "short lane untouched");
  await act("equipGear", { serial: lanes.long });

  await act("listItem", { id: held.serial, price: 999999 });
  ok("a gear serial is not a listable item", st().listings.filter((l) => l.itemId === held.serial).length === 0,
    "no listing created");

  /* The armory is six slots of five tiers: the same 22% a tier always gave,
     split across a suit, so it takes six commissions to wear a red set. */
  click($$("#rift-armory-page [data-tab]").find((b) => b.textContent.trim() === "Armory"));
  await wait(150);
  ok("the Armory tab exists beside Weapons", /Armory/.test(page()) && /armour rating/i.test(page()),
    page().slice(0, 50));
  const aslots = $$("#rift-armory-page [data-aslot]").map((b) => b.textContent.trim());
  ok("the armory splits into the suit, helmet, chest, gloves, boots and trousers",
    JSON.stringify(aslots) === JSON.stringify(["Suit", "Helmet", "Chest", "Gloves", "Boots", "Trousers"]),
    aslots.join(" / "));
  ok("a slot shows five tiers", $$("#rift-armory-page .rift-card").length === 5,
    $$("#rift-armory-page .rift-card").length + " cards");
  // the art is real steel: gradient-shaded plates, no flat single-colour fill
  const armourSvg = $$("#rift-armory-page .rift-card .rift-art svg");
  ok("every armour card draws its own blackout-shaded piece",
    armourSvg.length === 5 && armourSvg.every((s) => /linearGradient/.test(s.innerHTML) &&
      !/currentColor/.test(s.innerHTML)),
    armourSvg.length + " drawn pieces");
  ok("every slot draws a different piece",
    new Set(armourSvg.map((s) => s.innerHTML.length)).size >= 4,
    armourSvg.map((s) => s.innerHTML.length).join(" / "));
  ok("each armour card keeps the tier glow",
    /--gc:#46c46a/.test($("#rift-armory-page .rift-card").getAttribute("style")),
    $("#rift-armory-page .rift-card").getAttribute("style"));
  // the glow hugs the silhouette: a drop-shadow on the drawing, no ring on the box
  const artCss = ($("#rift-armory-style").textContent || "").replace(/\s+/g, " ");
  ok("the glow follows the item, not its box",
    /drop-shadow\(0 0 7px var\(--gc\)\)/.test(artCss) &&
      /\.rift-art\{[^}]*box-shadow:none/.test(artCss) &&
      !/\.rift-art\{[^}]*box-shadow:0 0 14px/.test(artCss),
    artCss.match(/\.rift-art\{[^}]*\}/) ? artCss.match(/\.rift-art\{[^}]*\}/)[0].slice(0, 90) : "missing rule");
  ok("tier pips mark the five strengths inside one slot",
    $$("#rift-armory-page .rift-card .rift-pip").length === 25 &&
      $$("#rift-armory-page .rift-card .rift-pip.is-lit").length === 15,
    $$("#rift-armory-page .rift-card .rift-pip.is-lit").length + " of " +
      $$("#rift-armory-page .rift-card .rift-pip").length + " lit across five cards");

  // the sixth slot is the coat: a real photograph on a bare canvas, still lit
  // by the tier glow that follows its silhouette
  click($$("#rift-armory-page [data-aslot]").find((b) => b.textContent.trim() === "Suit"));
  await wait(120);
  const coatSvg = $$("#rift-armory-page .rift-card .rift-art svg");
  ok("the Suit slot is the armory's sixth box, drawn as a coat",
    coatSvg.length === 5 && coatSvg.every((s) => /<image[^>]+data:image\/png;base64/.test(s.innerHTML)),
    coatSvg.length + " coats");
  ok("every Suit tier carries its own glow",
    $$("#rift-armory-page .rift-card").map((c) => c.getAttribute("style")).join(" ").indexOf("--gc:#46c46a") > -1 &&
      $$("#rift-armory-page .rift-card").map((c) => c.getAttribute("style")).join(" ").indexOf("--gc:#ff5a4d") > -1,
    "green and red glow set");
  ok("the Suit reads as a suit, not as a key",
    /Green · Suit/.test(page()),
    (page().match(/\w+ · Suit/) || ["missing"])[0]);

  click($$("#rift-armory-page [data-aslot]").find((b) => b.textContent.indexOf("Chest") === 0));
  await wait(120);
  ok("each slot is its own cabinet",
    /Kevlar|Longcoat/.test($$("#rift-armory-page .rift-card .rift-gname").map((n) => n.textContent).join(" ")),
    $$("#rift-armory-page .rift-card .rift-gname").textContent);

  st().merc.coins = 3000;
  const wear = {};
  for (const kind of ["coat", "helmet", "chest", "gloves", "boots", "trousers"]) {
    const bought = await act("buyGear", { key: "a_" + kind + "_red" });
    if (!bought.error) wear[kind] = bought.result.piece.serial;
  }
  ok("all six red pieces can be commissioned", Object.keys(wear).length === 6,
    Object.keys(wear).length + "/6");

  const armourBefore = merc().armour();
  for (const kind in wear) await act("equipGear", { serial: wear[kind] });
  const suit = Math.round((merc().armour() - armourBefore) * 10) / 10;
  // Issue #30: the red tier was raised to 70 so a full set clears the best
  // ordinary armour (the single Exo-Frame at 60) by 16.7%. The cut it is worth
  // is still capped at 60%.
  // Each commissioned piece carries its own 0.00-5.00 roll (QUALITY_ROLL), so a
  // full suit reads 70 plus up to 5 percent, never below the tier.
  ok("a full red suit is the whole tier: 70 armour, 60% off every hit",
    suit >= 70 && suit <= 73.6 && w.__rift.fight.armour() === 60,
    suit + " armour, " + w.__rift.fight.armour() + "% cut");
  ok("armour no longer adds a percentage to the trained stats",
    merc().bonus().defense === 0 && merc().bonus().dexterity === 0,
    "+" + Math.round(merc().bonus().defense * 1000) / 10 + "% defence");
  ok("the six armour slots are worn at once", wornSlotCount() === 6, wornSlotCount() + "/6 worn");

  // The summary line reads the worn cut off the published fight API, so a full
  // suit is the case that used to throw and leave the page with only its header.
  click($$("#rift-armory-page [data-tab]").find((b) => b.textContent.trim() === "Armory"));
  await wait(150);
  ok("the page still paints with a suit on", /Equipped: 7[0-3](\.\d+)? armour rating/.test(page()) &&
    $$("#rift-armory-page .rift-card").length === 5, page().slice(0, 120));

  // one ring per slot: a second helmet takes the first one off
  const spareHelm = await act("buyGear", { key: "a_helmet_green" });
  await act("equipGear", { serial: spareHelm.result.piece.serial });
  ok("a slot holds one piece, so a new helmet replaces the old",
    st().merc.equipped.helmet === spareHelm.result.piece.serial && wornSlotCount() === 6,
    wornSlotCount() + "/6 still worn");
  await act("equipGear", { serial: wear.helmet });
  await act("sellGear", { serial: wear.boots });
  ok("trading a worn piece empties its slot", !st().merc.equipped.boots && wornSlotCount() === 5,
    wornSlotCount() + "/6 worn");

  // an old save kept one suit under a_<tier>; it must land in the chest ring
  st().merc.gear.push({ serial: "g_old", key: "a_green", paid: 15, service: 0, at: Date.now() });
  st().merc.equipped = { weapon: null, armor: "g_old" }; // how an old save looked
  st().merc.coins = 500;
  await act("buyGear", { key: "a_gloves_green" }); // any action runs the upgrader
  ok("an old single-suit piece migrates to the chest slot",
    st().merc.gear[st().merc.gear.length - 2].key === "a_chest_green" &&
      st().merc.equipped.chest === "g_old" && !("armor" in st().merc.equipped),
    st().merc.gear[st().merc.gear.length - 2].key);

  /* ------------------------------------------------------- the header grant */
  // the hero's quick buttons are the only way to fill the purse without touring
  click(navItem("Home"));
  await wait(350);
  const quick = $$(".hero-quick button").map((b) => b.textContent.trim());
  ok("a mercenary grant sits beside the level and cash grants",
    quick.includes("+100 Merc"), quick.join(" | "));
  const purseBefore = st().merc.coins;
  click($$(".hero-quick button").find((b) => b.textContent.trim() === "+100 Merc"));
  await wait(500);
  ok("the grant pays 100 coins", st().merc.coins === purseBefore + 100,
    purseBefore + " -> " + st().merc.coins);

  } catch (err) { out.push("FAIL crashed — " + (err && err.stack ? err.stack.split("\n")[0] : err)); }
  console.log(out.join("\n"));
  const failed = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " mercenary checks passed");
  process.exit(failed ? 1 : 0);
})();
