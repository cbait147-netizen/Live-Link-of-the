/* Verifies supply-and-demand pricing: buying pushes prices up, selling pushes
   them down, unrelated items stay put, the UI shows the moved price, and the
   price drifts back toward base while time passes. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const st = () => w.__rift.state;
/* A shelf is a rate limit now, so a big order arrives in shelf-sized batches,
   exactly as a player queueing at the counter would get it. Filling a shelf
   directly here is test setup; the refill timer itself is covered by
   test/actions.js. */
const buyFromShop = async (id, qty, shop) => {
  let left = qty, guard = 0;
  while (left > 0 && guard++ < 200) {
    const view = (st().shopView[shop] || {})[id];
    if (!view) return;
    if (view.have < 1) { st().shopStock[shop][id] = view.cap; await act("refresh"); continue; }
    const n = Math.min(left, view.have);
    await act("buy", { id, qty: n, source: "shop", shop });
    left -= n;
  }
};
const refreshUI = async () => {
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(180);
};
const mult = (id) => {
  const p = st().prices || {};
  return p[id] === undefined ? 1 : p[id];
};

(async () => {
  require("./load")(w);
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(300);
  let input = w.document.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await wait(100); input = w.document.querySelector("#street-name"); }
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  w.document.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(350);

  ok("state carries a price map", !!st().prices && Object.keys(st().prices).length >= 0);
  ok("untraded items start at base", mult("beer") === 1 || Math.abs(mult("beer") - 1) < 0.02, "beer x" + mult("beer"));

  // ---- buying should make things dearer
  await act("grantCash");
  const base = 18;
  const p0 = Math.round(base * mult("beer"));
  await buyFromShop("beer", 10, "Drugs");
  const m1 = mult("beer");
  const p1 = Math.round(base * m1);
  ok("buying raises the price", m1 > 1 && p1 > p0, `${p0} -> ${p1} (x${m1.toFixed(3)})`);

  await buyFromShop("beer", 40, "Drugs");
  const m2 = mult("beer");
  ok("more buying raises it further", m2 > m1, `x${m1.toFixed(3)} -> x${m2.toFixed(3)}`);
  ok("price stays under the ceiling", m2 <= 2.8001, "x" + m2.toFixed(3));

  ok("an untouched item is unaffected", Math.abs(mult("weed") - 1) < 0.02, "weed x" + mult("weed"));

  await refreshUI();

  // ---- the shop screen must show the moved price
  const nav = (l) => Array.from(w.document.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === l);
  nav("Marketplace").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const tabs = Array.from(w.document.querySelectorAll(".tab")).map((b) => b.textContent.trim());
  ok("the screen is called Marketplace", /Marketplace/.test(w.document.body.textContent), w.document.body.textContent.slice(0, 60));
  ok("no sell-to-shops section in the market",
    !tabs.some((t) => /sell/i.test(t)) && !/Sell to shops/.test(w.document.body.textContent), tabs.join(", "));
  // ---- the Shops tab is a directory of every counter in the city, not a wall
  //      of stock. The list is read from the same catalog the server builds, so
  //      a counter added or renamed there cannot quietly drop off the tab.
  const shopsTab = Array.from(w.document.querySelectorAll("button")).find((b) => /^shops$/i.test(b.textContent.trim()));
  if (shopsTab) shopsTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const cardTexts = () => Array.from(w.document.querySelectorAll(".shop-card")).map((c) => c.textContent);
  // Weapon Shop and Armor Shop are the two lane counters; the catalog holds the
  // fourteen named district shops, so the tab carries all sixteen boxes.
  const catalog = w.RC.shops.SHOPS.map((s) => s.name);
  ok("the shops tab lists every counter in the city as a box",
    cardTexts().length === catalog.length + 2 &&
      ["Weapon Shop", "Armor Shop"].concat(catalog).every((n) => cardTexts().some((t) => t.indexOf(n) === 0)),
    cardTexts().length + " boxes of " + (catalog.length + 2) + ": " + cardTexts().join(" | ").slice(0, 200));
  ok("the old city shop shelves are gone from the tab",
    !/Bits 'n' Bobs|Buy 1|Buy 5/.test((w.document.querySelector(".content") || w.document.body).textContent));
  const openCounter = (name) => {
    const card = Array.from(w.document.querySelectorAll(".shop-card")).find((c) => c.textContent.indexOf(name) === 0);
    if (card) card.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  };
  const laneTabs = () => Array.from(w.document.querySelectorAll(".tabs .tab")).map((b) => b.textContent.trim())
    .filter((t) => ["Player listings", "Shops", "My listings"].indexOf(t) === -1);
  const backToShops = () => {
    const back = Array.from(w.document.querySelectorAll("button")).find((b) => b.textContent.trim() === "All shops");
    if (back) back.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  };
  openCounter("Weapon Shop");
  await wait(220);
  ok("the weapon shop has its three lanes",
    laneTabs().join(",") === "Long Range / Primary,Short Range / Secondary,Melee", laneTabs().join(","));

  // ---- goods are boxes with the item's picture and price, not rows
  const page = () => w.document.body.textContent;
  const thompsonCard = () => Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /The Thompson/.test(c.textContent));
  ok("the long range lane shows The Thompson as a box", !!thompsonCard(), (thompsonCard() || {}).textContent);
  ok("the box carries the gun's own picture",
    !!thompsonCard().querySelector('img.shop-art[src="/assets/items/thompson.png"]'),
    thompsonCard().innerHTML.slice(0, 140));
  ok("the box shows the price under it", /\$34,000/.test(thompsonCard().textContent), thompsonCard().textContent);
  ok("the box is tagged as an SMG", /SMG/.test((thompsonCard().querySelector(".shop-card-meta") || {}).textContent || ""),
    (thompsonCard().querySelector(".shop-card-meta") || {}).textContent);
  ok("the shop page itself has no Buy button",
    !Array.from(w.document.querySelectorAll("button")).some((b) => /^Buy\b/.test(b.textContent.trim())),
    Array.from(w.document.querySelectorAll("button")).map((b) => b.textContent.trim()).filter((t) => /buy/i.test(t)).join(","));
  ok("no quality wording and no sell price on the shop page",
    !/quality/i.test(page()) && !/Sells for/i.test(page()));

  // ---- clicking a box floats the item's window, and only that window sells
  thompsonCard().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const modal = w.document.querySelector(".modal");
  ok("clicking the box opens a floating window", !!w.document.querySelector(".modal-scrim") && !!modal);
  const modalText = () => (w.document.querySelector(".modal") || {}).textContent || "";
  ok("the window shows the picture", !!modal && !!modal.querySelector('img.shop-art[src="/assets/items/thompson.png"]'));
  ok("the window lists the item's information",
    /The Thompson/.test(modalText()) && /American blowback/.test(modalText()) &&
    /Damage 39\.11/.test(modalText()) && /Accuracy 49\.93/.test(modalText()) &&
    /\$34,000/.test(modalText()), modalText().slice(0, 160));
  ok("the window carries no quality label and no sell price",
    !/quality/i.test(modalText()) && !/Sells for/i.test(modalText()), modalText().slice(0, 200));
  const buyBtn = Array.from(modal.querySelectorAll("button")).find((b) => /^Buy for/.test(b.textContent.trim()));
  ok("the window has the Buy button", !!buyBtn, buyBtn && buyBtn.textContent);
  if (buyBtn) buyBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(350);
  ok("buying from the window puts it in the inventory",
    (st().player.inventory || []).some((r) => r.id === "thompson"),
    (st().player.inventory || []).map((r) => r.id).join(","));
  ok("the window closes after the sale", !w.document.querySelector(".modal-scrim"));
  await act("equipItem", { id: "thompson" });
  await act("refresh");
  const longLane = () => (w.__rift.fight.lanes() || []).find((l) => l.lane === "long") || {};
  ok("The Thompson swings in the primary lane", longLane().name === "The Thompson", JSON.stringify(longLane()));
  ok("the lane carries its graded numbers",
    longLane().damage === 39.11 && longLane().accuracy === 49.93, JSON.stringify(longLane()));
  ok("quality is the factor behind those numbers",
    w.__rift.fight.item("thompson").quality === "Custom" && w.__rift.fight.item("thompson").qualityMult === 1.3,
    JSON.stringify(w.__rift.fight.item("thompson")));
  ok("standard stock is untouched by the factor",
    w.__rift.fight.item("knife").quality === "Standard" && w.__rift.fight.item("knife").damage === 17.85,
    JSON.stringify(w.__rift.fight.item("knife")));
  // ---- fourteen more primaries, all below the premium long-range ceiling
  const fresh = ["akm", "m4a1", "m16", "g36", "aug", "famas", "scar", "tavor", "mp5a3", "uzi", "p90", "vector", "mp40", "sten"];
  ok("the long range lane stacks fifteen primaries", w.document.querySelectorAll(".shop-card").length === 15,
    w.document.querySelectorAll(".shop-card").length + " boxes");
  ok("every new box carries its own photograph",
    fresh.every((id) => !!w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')),
    fresh.filter((id) => !w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')).join(","));
  const newDamage = fresh.map((id) => w.__rift.fight.item(id).damage);
  ok("no normal primary reaches the premium primary's red tier",
    newDamage.every((d) => d > 0 && d < w.__rift.mercenary.gear.w_long_red.damage),
    Math.max.apply(null, newDamage) + " vs red " + w.__rift.mercenary.gear.w_long_red.damage);
  ok("all fourteen carry a grade",
    fresh.every((id) => ["Scrap", "Standard", "Tuned", "Custom", "Masterwork"].indexOf(w.__rift.quality.of(id).name) >= 0),
    fresh.map((id) => w.__rift.quality.of(id).name).join(","));
  const akmCard = () => Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /AKM/.test(c.textContent));
  akmCard().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  ok("a new gun's window shows its own numbers",
    /Damage 21\.5/.test(modalText()) && /Accuracy 46/.test(modalText()) && /\$26,000/.test(modalText()),
    modalText().slice(0, 150));
  const akmBuy = Array.from(w.document.querySelectorAll(".modal button")).find((b) => /^Buy for/.test(b.textContent.trim()));
  if (akmBuy) akmBuy.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(350);
  await act("equipItem", { id: "akm" });
  await act("refresh");
  ok("the bought rifle swings with the numbers its box promised",
    longLane().name === "AKM" && longLane().damage === 21.5 && longLane().accuracy === 46, JSON.stringify(longLane()));
  // ---- fifteen secondaries, all below the premium short-range ceiling
  const shortBtn = Array.from(w.document.querySelectorAll(".tabs .tab")).find((b) => b.textContent.trim() === laneTabs()[1]);
  if (shortBtn) shortBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const secondary = ["reichs", "luger", "c96", "ppk", "glock17", "m9", "m1911", "cz75", "usp", "p30l",
    "sw19", "m712", "rem870", "deagle", "mp7"];
  ok("the short range lane stacks fifteen secondaries", w.document.querySelectorAll(".shop-card").length === 15,
    w.document.querySelectorAll(".shop-card").length + " boxes");
  ok("every secondary box carries its own photograph",
    secondary.every((id) => !!w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')),
    secondary.filter((id) => !w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')).join(","));
  const secDamage = secondary.map((id) => w.__rift.fight.item(id).damage);
  ok("no normal secondary reaches the premium secondary's red tier",
    secDamage.every((d) => d > 0 && d < w.__rift.mercenary.gear.w_short_red.damage),
    Math.max.apply(null, secDamage) + " vs red " + w.__rift.mercenary.gear.w_short_red.damage);
  ok("all fifteen secondaries carry a grade",
    secondary.every((id) => ["Scrap", "Standard", "Tuned", "Custom", "Masterwork"].indexOf(w.__rift.quality.of(id).name) >= 0),
    secondary.map((id) => w.__rift.quality.of(id).name).join(","));
  ok("a secondary is in the short lane, not the primary lane",
    w.__rift.fight.item("m1911").lane === "short" && w.__rift.fight.item("mp7").lane === "short",
    w.__rift.fight.item("m1911").lane + "/" + w.__rift.fight.item("mp7").lane);
  const pistolCard = () => Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /M1911A1/.test(c.textContent));
  ok("a pistol's box shows its price and tag",
    /\$11,500/.test(pistolCard().textContent) && /Pistol/.test(pistolCard().textContent), pistolCard().textContent);
  pistolCard().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  ok("the pistol's window shows its own numbers",
    /Damage 15/.test(modalText()) && /Accuracy 40/.test(modalText()) && /\$11,500/.test(modalText()),
    modalText().slice(0, 150));
  const pistolBuy = Array.from(w.document.querySelectorAll(".modal button")).find((b) => /^Buy for/.test(b.textContent.trim()));
  if (pistolBuy) pistolBuy.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(350);
  ok("the pistol lands in the inventory", (st().player.inventory || []).some((r) => r.id === "m1911"),
    (st().player.inventory || []).map((r) => r.id).join(","));
  await act("equipItem", { id: "m1911" });
  await act("refresh");
  const shortLane = () => (w.__rift.fight.lanes() || []).find((l) => l.lane === "short") || {};
  ok("the bought pistol fills the secondary lane",
    shortLane().name === "M1911A1" && shortLane().damage === 15 && shortLane().accuracy === 40,
    JSON.stringify(shortLane()));
  // ---- fifteen melee weapons, all below the premium melee ceiling
  const meleeBtn = Array.from(w.document.querySelectorAll(".tabs .tab")).find((b) => b.textContent.trim() === laneTabs()[2]);
  if (meleeBtn) meleeBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const melee = ["fs", "knuckles", "cricket", "kabar", "machete", "bayonet", "crowbar", "kukri",
    "tomahawk", "nunchaku", "pickaxe", "fireaxe", "wakizashi", "longsword", "katana"];
  ok("the melee lane stacks fifteen hand weapons", w.document.querySelectorAll(".shop-card").length === 15,
    w.document.querySelectorAll(".shop-card").length + " boxes");
  ok("every melee box carries its own photograph",
    melee.every((id) => !!w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')),
    melee.filter((id) => !w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')).join(","));
  const meleeDamage = melee.map((id) => w.__rift.fight.item(id).damage);
  ok("no normal melee weapon reaches the premium melee's red tier",
    meleeDamage.every((d) => d > 0 && d < w.__rift.mercenary.gear.w_melee_red.damage),
    Math.max.apply(null, meleeDamage) + " vs red " + w.__rift.mercenary.gear.w_melee_red.damage);
  ok("all fifteen melee weapons carry a grade",
    melee.every((id) => ["Scrap", "Standard", "Tuned", "Custom", "Masterwork"].indexOf(w.__rift.quality.of(id).name) >= 0),
    melee.map((id) => w.__rift.quality.of(id).name).join(","));
  ok("a melee weapon is in the melee lane, not the gun lanes",
    w.__rift.fight.item("katana").lane === "melee" && w.__rift.fight.item("fs").lane === "melee",
    w.__rift.fight.item("katana").lane + "/" + w.__rift.fight.item("fs").lane);
  const katanaCard = () => Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /Katana/.test(c.textContent));
  ok("a sword's box shows its price and tag",
    /\$31,000/.test(katanaCard().textContent) && /Sword/.test(katanaCard().textContent), katanaCard().textContent);
  katanaCard().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  ok("the sword's window shows its own numbers",
    /Damage 28\.5/.test(modalText()) && /Accuracy 50/.test(modalText()) && /\$31,000/.test(modalText()),
    modalText().slice(0, 150));
  const katanaBuy = Array.from(w.document.querySelectorAll(".modal button")).find((b) => /^Buy for/.test(b.textContent.trim()));
  if (katanaBuy) katanaBuy.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(350);
  ok("the sword lands in the inventory", (st().player.inventory || []).some((r) => r.id === "katana"),
    (st().player.inventory || []).map((r) => r.id).join(","));
  await act("equipItem", { id: "katana" });
  await act("refresh");
  const meleeLane = () => (w.__rift.fight.lanes() || []).find((l) => l.lane === "melee") || {};
  const katana = w.__rift.fight.item("katana");
  ok("the bought sword fills the melee lane with its own numbers",
    meleeLane().name === "Katana" && meleeLane().damage === katana.damage &&
      meleeLane().accuracy === katana.accuracy,
    JSON.stringify(meleeLane()) + " vs item " + katana.damage + "/" + katana.accuracy);
  // ---- the Items page keeps the same two silences
  nav("Items").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(320);
  const itemsText = w.document.body.textContent;
  ok("the Items page names the gun without a quality label",
    /The Thompson/.test(itemsText) && !/quality/i.test(itemsText), itemsText.slice(0, 140));
  ok("the Items page shows no sell-for line", !/Sells for/i.test(itemsText));
  nav("Marketplace").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  Array.from(w.document.querySelectorAll("button")).find((b) => /^shops$/i.test(b.textContent.trim()))
    .dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  openCounter("Weapon Shop");
  await wait(250);
  await act("equipItem", { id: "knife" });
  await act("refresh");
  backToShops();
  await wait(180);
  openCounter("Armor Shop");
  await wait(220);
  ok("the armor shop has its six pieces",
    laneTabs().join(",") === "Suit,Helmet,Gloves,Chest,Boots,Trousers", laneTabs().join(","));
  // ---- fifteen suits on the Suit wall, every one under the premium suit
  const suits = ["denim", "bomber", "windbreaker", "motoleather", "fieldjacket", "peacoat",
    "trench", "chorecoat", "parka", "blazer", "frockcoat", "tuxedo", "bespoke", "threepiece", "tailcoat"];
  ok("the suit wall stacks fifteen coats and suits", w.document.querySelectorAll(".shop-card").length === 15,
    w.document.querySelectorAll(".shop-card").length + " boxes");
  ok("every suit box carries its own photograph",
    suits.every((id) => !!w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')),
    suits.filter((id) => !w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]')).join(","));
  const redSet = ["coat", "helmet", "chest", "gloves", "boots", "trousers"]
    .reduce((n, k) => n + w.__rift.mercenary.gear["a_" + k + "_red"].armor, 0);
  // A shop suit lifts as much as its own number says, and the fight stops its
  // cut at 30%; a full red set is read on the same percent scale at 70.
  const capped = (a) => Math.min(a / 100, 0.3) * 100;
  const suitArmor = suits.map((id) => w.__rift.fight.item(id).armor);
  ok("a full red set out-protects the capped share a counter suit can take",
    redSet > capped(Math.max.apply(null, suitArmor)),
    redSet + " vs " + capped(Math.max.apply(null, suitArmor)) + " (raw " + Math.max.apply(null, suitArmor) + ")");
  ok("all fifteen suits carry a grade",
    suits.every((id) => ["Scrap", "Standard", "Tuned", "Custom", "Masterwork"].indexOf(w.__rift.quality.of(id).name) >= 0),
    suits.map((id) => w.__rift.quality.of(id).name).join(","));
  ok("a suit is armour, not a weapon",
    w.__rift.fight.item("denim").armor > 0 && !w.__rift.fight.item("denim").damage &&
      w.__rift.fight.item("tailcoat").armor > 0 && !w.__rift.fight.item("tailcoat").damage,
    JSON.stringify(w.__rift.fight.item("tailcoat")));
  const tailcoatCard = () => Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /Tailcoat/.test(c.textContent));
  ok("a suit's box shows its price and tag",
    /\$28,000/.test(tailcoatCard().textContent) && /Suit/.test(tailcoatCard().textContent), tailcoatCard().textContent);
  tailcoatCard().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  ok("the suit's window shows its own rating",
    /Armour 7\.2/.test(modalText()) && /\$28,000/.test(modalText()), modalText().slice(0, 150));
  const tailcoatBuy = Array.from(w.document.querySelectorAll(".modal button")).find((b) => /^Buy for/.test(b.textContent.trim()));
  if (tailcoatBuy) tailcoatBuy.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(350);
  ok("the suit lands in the inventory", (st().player.inventory || []).some((r) => r.id === "tailcoat"),
    (st().player.inventory || []).map((r) => r.id).join(","));
  await act("equipItem", { id: "tailcoat" });
  await act("refresh");
  ok("the bought suit fills the armour slot", st().player.equipped.armor === "tailcoat",
    String(st().player.equipped.armor));
  // ---- the other five walls: helmet, gloves, chest, boots, trousers
  const walls = [
    { tab: "Helmet", slot: "helmet", ids: ["bikehelmet", "roadhelmet", "climbhelmet", "hardhat",
      "openface", "footballhelmet", "goaliemask", "motohelmet", "riothelmet", "tacticalhelmet",
      "combathelmet", "steelhelmet", "weldinghelmet", "firehelmet", "kendomen"] },
    { tab: "Gloves", slot: "gloves", ids: ["workgloves", "gardengloves", "dressgloves", "leathergloves",
      "knitmittens", "cyclinggloves", "boxinggloves", "motogloves", "tacticalgloves", "weldinggloves",
      "firegloves", "fencingglove", "gauntlets", "plategauntlet", "riotgloves"] },
    { tab: "Chest", slot: "chest", ids: ["windvest", "paddedshirt", "denimvest", "leathervest",
      "quiltedgilet", "motoguard", "flakjacket", "platecarrier", "stabvest", "riotvest",
      "ballisticvest", "bombsuit", "aramidvest", "hardplate", "ceramicrig"] },
    { tab: "Boots", slot: "boots", ids: ["sneakers", "canvasboots", "workboots", "hikingboots",
      "cowboyboots", "combatboots", "steeltoe", "engineerboots", "motoboots", "jumpboots",
      "riotboots", "tacticalboots", "mountainboots", "fireboots", "racingboots"] },
    { tab: "Trousers", slot: "trousers", ids: ["jeans", "cargopants", "workpants", "chinos",
      "bikerjeans", "trackpants", "breeches", "motopants", "skipants", "riottrousers",
      "tacticalpants", "firetrousers", "kevlartrousers", "racingleathers", "bombtrousers"] },
  ];
  for (const wall of walls) {
    const tabBtn = () => Array.from(w.document.querySelectorAll(".tabs .tab")).find((b) => b.textContent.trim() === wall.tab);
    tabBtn().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(220);
    const cards = w.document.querySelectorAll(".shop-card").length;
    ok("the " + wall.tab.toLowerCase() + " wall stacks fifteen pieces", cards === 15, cards + " boxes");
    const missing = wall.ids.filter((id) => !w.document.querySelector('.shop-card img.shop-art[src="/assets/items/' + id + '.png"]'));
    ok("every piece on the " + wall.tab.toLowerCase() + " wall carries its own photograph", missing.length === 0,
      missing.join(",") || "all fifteen");
    const ratings = wall.ids.map((id) => w.__rift.fight.item(id).armor);
    const bestBought = capped(Math.max.apply(null, ratings));
    ok("a full red set out-protects the capped share a bought " + wall.slot + " can take",
      ratings.every((a) => a > 0) && redSet > bestBought,
      redSet + " vs " + bestBought);
    ok("all fifteen " + wall.slot + " pieces carry a grade",
      wall.ids.every((id) => ["Scrap", "Standard", "Tuned", "Custom", "Masterwork"].indexOf(w.__rift.quality.of(id).name) >= 0),
      wall.ids.map((id) => w.__rift.quality.of(id).name).join(","));
  }
  // one bought piece, end to end: the steel helmet
  const helmTab = Array.from(w.document.querySelectorAll(".tabs .tab")).find((b) => b.textContent.trim() === "Helmet");
  helmTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(220);
  const helmCard = () => Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /Steel Helmet/.test(c.textContent));
  ok("a helmet's box shows its price and tag",
    /\$13,500/.test(helmCard().textContent) && /Helmet/.test(helmCard().textContent), helmCard().textContent);
  helmCard().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  ok("the helmet's window shows its rating",
    /Armour 3\.9/.test(modalText()) && /\$13,500/.test(modalText()), modalText().slice(0, 150));
  const helmBuy = Array.from(w.document.querySelectorAll(".modal button")).find((b) => /^Buy for/.test(b.textContent.trim()));
  if (helmBuy) helmBuy.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(350);
  await act("refresh");
  ok("the helmet lands in the inventory", (st().player.inventory || []).some((r) => r.id === "steelhelmet"),
    (st().player.inventory || []).map((r) => r.id).join(","));
  backToShops();
  await wait(180);
  openCounter("Drugs");
  await wait(220);
  ok("drugs is one page with no tabs", laneTabs().length === 0, laneTabs().join(","));
  backToShops();
  await wait(180);
  openCounter("Medical");
  await wait(220);
  ok("medical is one page with no tabs", laneTabs().length === 0, laneTabs().join(","));
  // The counter's boxes carry the name and the lane tag; the item's own window
  // is where the description is printed, so the promise is read there.
  const medCard = Array.from(w.document.querySelectorAll(".shop-card")).find((c) => /Small First Aid Kit/.test(c.textContent));
  if (medCard) medCard.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  ok("medical covers hospital time and life points",
    /hospital time/i.test(modalText()) && /life/i.test(modalText()), modalText().slice(0, 160));
  if (w.document.querySelector(".modal-scrim")) {
    const close = Array.from(w.document.querySelectorAll(".modal button")).find((b) => /close/i.test(b.textContent));
    if (close) { close.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(150); }
  }

  ok("the medical counter stocks the four medical items",
    ["Small First Aid Kit", "First Aid Kit", "Morphine", "Blood Bag"]
      .every((n) => cardTexts().some((t) => t.indexOf(n) >= 0)),
    cardTexts().join(" | ").slice(0, 160));
  // Every counter in the catalog opens from its own box. There is no empty
  // counter any more, so the old "no stock yet" step had nothing to stand on;
  // this walks the whole directory instead and leaves none of it unchecked.
  backToShops();
  await wait(250);
  let openedCounters = 0;
  for (const name of catalog) {
    openCounter(name);
    await wait(200);
    const onCounter = !/Fourteen named counters across the districts/.test(w.document.body.textContent);
    if (onCounter) openedCounters++;
    backToShops();
    await wait(180);
  }
  ok("every counter in the city opens from its box",
    openedCounters === catalog.length, openedCounters + "/" + catalog.length + " opened");

  // ---- the shelf the counter enforces is still the shelf the shim keeps
  st().shopStock["Drugs"].beer = 0;
  await act("refresh");
  const emptyShelf = await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Drugs" });
  ok("an empty shelf refuses the sale", !!emptyShelf.error && /sold out/i.test(emptyShelf.error),
    emptyShelf.error || "no error");
  st().shopStock["Drugs"].beer = 6;
  await act("refresh");
  await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Drugs" });
  ok("a sale takes one off the shelf", st().shopView["Drugs"].beer.have === 5,
    st().shopView["Drugs"].beer.have + " left of 10");

  // ---- selling should make it cheaper
  const beforeSell = mult("beer");
  const sold50 = await act("sell", { id: "beer", qty: 50 });
  const afterSell = mult("beer");
  ok("selling pushes the price down", afterSell < beforeSell, `x${beforeSell.toFixed(3)} -> x${afterSell.toFixed(3)}`);
  const counterOffer = (m) => Math.max(1, Math.round(Math.min(Math.max(1, Math.round(base * m)), base) * 0.5));
  const each = Math.round(((sold50.result && sold50.result.cash) || 0) / 50);
  ok("the counter pays half the price on the day of the sale", each === counterOffer(beforeSell),
    `${each} paid / ${counterOffer(beforeSell)} expected at x${beforeSell.toFixed(3)}`);

  const peak = mult("beer");
  await buyFromShop("beer", 200, "Drugs");
  const restocked = mult("beer");
  await act("sell", { id: "beer", qty: 200 });
  const dumped = mult("beer");
  ok("dumping stock collapses the price", dumped < restocked && dumped < peak,
    `x${restocked.toFixed(3)} -> x${dumped.toFixed(3)}`);
  ok("price stays above the floor", dumped >= 0.4499, "x" + dumped.toFixed(3));

  // ---- a counter is a dump, not a market: no round trip may pay
  const settleBeer = () => { st().market.beer = { d: 100, s: 100, p: base }; };
  const restockBeer = (n) => { st().shopStock["Drugs"].beer = n; };
  settleBeer(); restockBeer(10); await act("refresh");

  const cashBefore = st().player.cash;
  await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Drugs" });
  const paid = cashBefore - st().player.cash;
  const back = await act("sell", { id: "beer", qty: 1 });
  ok("selling one beer pays half its normal price",
    !back.error && back.result.cash === Math.round(base * 0.5),
    back.error || "offered " + (back.result && back.result.cash) + " on a base of " + base);
  ok("a buy-sell round trip at the counter loses most of the money",
    paid > 0 && back.result.cash <= paid * 0.6,
    `paid ${paid}, got back ${back.result && back.result.cash}`);

  // Eight loops is enough for any compounding to show: each pass buys at the
  // shelf price and sells straight back, so cash must fall every time.
  settleBeer();
  let profitableCycles = 0, cycles = 0;
  for (let i = 0; i < 8; i++) {
    restockBeer(10);
    await act("refresh");
    const before = st().player.cash;
    const bought = await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Drugs" });
    const sold = await act("sell", { id: "beer", qty: 1 });
    if (bought.error || sold.error) break;
    cycles++;
    if (st().player.cash > before) profitableCycles++;
  }
  ok("eight counter round trips never make money",
    cycles === 8 && profitableCycles === 0,
    `${profitableCycles} profitable of ${cycles} cycles`);

  // A spike must not turn the counter into an ATM: shops pay half of what the
  // item is worth on a normal day, not half of whatever the market is asking.
  st().market.beer = { d: 100, s: 100, p: base * 2.4 };
  st().player.inventory.push({ id: "beer", qty: 1 });
  await act("refresh");
  const spiked = await act("sell", { id: "beer", qty: 1 });
  ok("a spiked price does not spike the counter's offer",
    !spiked.error && spiked.result.cash === Math.round(base * 0.5),
    spiked.error || "offered " + (spiked.result && spiked.result.cash) + " at x" + mult("beer").toFixed(2) + " base");

  // Buying a bargain on the player market is the one path that pays: a small
  // margin, never a jackpot, because the counter still only offers half.
  st().market.beer = { d: 100, s: 100, p: base };
  st().listings = st().listings || [];
  st().listings.unshift({
    listingId: "bargain_beer", sellerId: "npc_bargain", itemId: "beer", qty: 1, unitPrice: Math.round(base * 0.4),
    sellerName: "Bargain Bin", mine: false, at: Date.now()
  });
  await act("refresh");
  const purse = st().player.cash;
  const cheap = await act("buyListing", { listingId: "bargain_beer", qty: 1 });
  const flip = await act("sell", { id: "beer", qty: 1 });
  const margin = st().player.cash - purse;
  ok("a player-market bargain resells at a small margin",
    !cheap.error && !flip.error && margin > 0 && margin <= Math.round(base * 0.4) * 0.35,
    cheap.error || flip.error || `margin ${margin} on ${Math.round(base * 0.4)} paid`);

  // ---- persistence and drift
  const saved = JSON.parse(w.localStorage.getItem("riftcity.save.v3"));
  ok("market state is saved", !!saved.market && typeof saved.market.beer === "object" && saved.market.beer.p > 0);
  w.__rift.reload();
  ok("prices survive a reload", Math.abs(mult("beer") - saved.prices.beer) < 0.001, "x" + mult("beer").toFixed(3));

  const drained = mult("beer");
  st().lastTick = Date.now() - 6 * 3600000;
  await act("refresh");
  const later = mult("beer");
  ok("prices drift back toward base over time",
    Math.abs(later - 1) < Math.abs(drained - 1),
    `x${drained.toFixed(3)} -> x${later.toFixed(3)}`);

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (out.length - failed.length) + "/" + out.length + " market checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
