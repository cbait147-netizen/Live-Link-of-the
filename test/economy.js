/* Checks the market fixes:
   - buyers actually turn up for listings, cheapest ask first, in tranches,
     and a ridiculous ask never sells;
   - a listing fires demand and nudges the item price;
   - listing and cancelling a deed is exactly reversible and can never
     ratchet the resale price upward (the reported bug);
   - property supply is the real shelf count, and resale stays near the
     agent's fixed price no matter how hard it is pushed. */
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
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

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
const cash = () => st().player.cash;
const itemPrice = (id) => {
  const base = { beer: 18, sfak: 260 }[id];
  const m = (st().prices || {})[id];
  return Math.round(base * (m === undefined ? 1 : m));
};
const resale = (id) => Math.round(st().propertyMarket[id].p);
const mine = () => st().listings.filter((l) => l.mine);
const due = (l) => { l.sellsAt = Date.now() - 1; };
// Park every NPC listing that is about to sell, so a check that is about your
// own listing is not muddied by somebody else's sale moving the price.
const hush = () => st().listings.filter((l) => !l.mine && !l.parked).forEach((l) => {
  if (l.sellsAt <= Date.now()) { l.sellsAt = Date.now() + 3600000; l.parked = true; }
});

(async () => {
  w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(300);
  const input = w.document.querySelector("#street-name");
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  w.document.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(350);
  await act("grantCash");

  // ---------------------------------------------------------------- items
  await buyFromShop("beer", 20, "Bits 'n' Bobs");
  hush();
  const ask = itemPrice("beer");
  const beforeList = itemPrice("beer");
  let r = await act("listItem", { id: "beer", qty: 5, price: ask });
  ok("you can list an item", !r.error && mine().length === 1, r.error);
  ok("a listing is given a fill time", mine()[0].sellsAt > Date.now(), new Date(mine()[0].sellsAt).toISOString());
  ok("listing cools the price", itemPrice("beer") <= beforeList, `${money(beforeList)} -> ${money(itemPrice("beer"))}`);

  const cashBeforeSale = cash();
  due(mine()[0]);
  await act("refresh");
  ok("a buyer turns up and takes the lot", mine().length === 0, mine().length + " listings left");
  ok("the sale pays you", cash() > cashBeforeSale, `${money(cashBeforeSale)} -> ${money(cash())}`);
  ok("the event log records the sale", st().events.some((e) => /^Sold /.test(e.text)));

  // A big lot fills in tranches rather than vanishing all at once.
  await act("buy", { id: "street", qty: 1, source: "shop" });
  await buyFromShop("sfak", 20, "Bits 'n' Bobs");
  hush();
  r = await act("listItem", { id: "sfak", qty: 20, price: itemPrice("sfak") });
  due(mine().find((l) => l.itemId === "sfak"));
  const lotCash = cash();
  await act("refresh");
  const lot = mine().find((l) => l.itemId === "sfak");
  ok("a big lot fills in tranches", !!lot && lot.qty < 20 && lot.qty > 0, lot ? "qty left " + lot.qty : "gone");
  ok("a partial fill pays for what sold", cash() > lotCash, `${money(lotCash)} -> ${money(cash())}`);

  // An absurd ask sits on the shelf.
  await buyFromShop("beer", 5, "Bits 'n' Bobs");
  hush();
  r = await act("listItem", { id: "beer", qty: 5, price: itemPrice("beer") * 3 });
  const dreamer = mine().find((l) => l.unitPrice > itemPrice("beer") * 2);
  due(dreamer);
  const dreamerCash = cash();
  await act("refresh");
  ok("an absurd ask does not sell", !!mine().find((l) => l.id === dreamer.id) && cash() === dreamerCash,
    "still listed, cash unchanged");
  ok("a stale ask is re-queued, not sold", mine().find((l) => l.id === dreamer.id).sellsAt > Date.now());

  // --------------------------------------------- a fair ask is never starved
  // Six sales a tick, cheapest first, let a shelf of cheap asks keep a fairly
  // priced listing from ever filling (15 plushies sat for 72 hours).
  st().listings = [];
  const live = itemPrice("sfak");
  for (let i = 0; i < 10; i++) {
    st().listings.push({
      id: "l_fill" + i, itemId: "sfak", qty: 1, unitPrice: Math.max(1, Math.round(live * 0.95)),
      sellerName: "Fill " + i, mine: false, createdAt: Date.now() - 60000, sellsAt: Date.now() - 1
    });
  }
  await act("buy", { id: "sfak", qty: 5, source: "shop" });
  await act("listItem", { id: "sfak", qty: 5, price: itemPrice("sfak") });
  const fair = mine().find((l) => l.itemId === "sfak");
  fair.sellsAt = Date.now() - 1;
  const beforeFair = cash();
  await act("refresh");
  ok("a fair ask is not starved by a shelf of cheaper listings",
    !mine().some((l) => l.id === fair.id) && cash() > beforeFair,
    mine().length + " of your listings left, cash " + money(cash() - beforeFair));
  ok("the cheap listings fill in the same tick",
    !st().listings.some((l) => /^l_fill/.test(l.id)),
    "listings left " + st().listings.length);

  // ------------------------------------------------------------- property
  await act("buyProperty", { id: "trailer" });
  await act("buyProperty", { id: "trailer" });
  const spare = st().deeds.filter((d) => st().player.homeDeed !== d.id)[0];
  ok("a spare deed to trade", !!spare);

  const anchor = 24000;
  const beforeAny = resale("trailer");
  r = await act("listDeed", { deedId: spare.id, price: beforeAny });
  ok("listing a deed works", !r.error, r.error);
  const listed = resale("trailer");
  ok("listing eases the resale price", listed < beforeAny, `${money(beforeAny)} -> ${money(listed)}`);
  ok("listing never lifts the resale price", listed <= beforeAny, `${money(beforeAny)} -> ${money(listed)}`);

  const lid = st().deedSales.find((l) => l.mine).id;
  await act("cancelDeedSale", { listingId: lid });
  ok("cancelling restores the exact same price", resale("trailer") === beforeAny,
    `${money(beforeAny)} -> ${money(resale("trailer"))}`);

  // The reported bug: repeated list/cancel used to walk the price upward.
  const cycle = [];
  for (let i = 0; i < 4; i++) {
    const listed2 = await act("listDeed", { deedId: spare.id, price: resale("trailer") });
    if (listed2.error) { ok("cycle " + (i + 1) + " lists", false, listed2.error); break; }
    const afterList = resale("trailer");
    const id2 = st().deedSales.find((l) => l.mine).id;
    await act("cancelDeedSale", { listingId: id2 });
    cycle.push({ afterList, afterCancel: resale("trailer") });
  }
  const cancels = cycle.map((c) => c.afterCancel);
  const lists = cycle.map((c) => c.afterList);
  ok("list/cancel cycles never ratchet upward", cancels.every((v) => v === beforeAny),
    cancels.map(money).join(" → "));
  ok("every listing shows the same price", new Set(lists).size === 1, lists.map(money).join(" , "));

  // Supply is the real shelf count, not a running counter.
  await act("listDeed", { deedId: spare.id, price: resale("trailer") });
  const shelf = st().deedSales.filter((l) => l.propId === "trailer").length;
  const supply = st().propertyMarket.trailer.s;
  ok("supply is the number actually on the shelf", Math.round(supply) === 100 + shelf * 6,
    `supply ${Math.round(supply)} for ${shelf} listings`);

  // Pushing hard still cannot drag resale away from the fixed agent price.
  const other = st().deeds.find((d) => d.listed === null && d.id !== spare.id);
  if (other) await act("buyProperty", { id: "trailer" });
  for (let i = 0; i < 12; i++) {
    const spareDeed = st().deeds.filter((d) => !d.listed && st().player.homeDeed !== d.id)[0];
    if (!spareDeed) break;
    await act("listDeed", { deedId: spareDeed.id, price: resale("trailer") });
  }
  const dropped = resale("trailer");
  ok("resale never falls below 60% of the agent price", dropped >= anchor * 0.6 - 1,
    money(dropped) + " vs floor " + money(anchor * 0.6));
  ok("resale stays inside the resale band", dropped <= anchor * 1.9 && dropped >= anchor * 0.6,
    money(dropped) + " in " + money(anchor * 0.6) + "–" + money(anchor * 1.9));

  // Other sellers' deeds find buyers too.
  const npcSale = st().deedSales.find((l) => !l.mine);
  if (npcSale) {
    npcSale.sellsAt = Date.now() - 1;
    const priceBefore = resale(npcSale.propId);
    await act("refresh");
    ok("another seller's deed sells too", !st().deedSales.some((l) => l.id === npcSale.id));
    ok("that sale moves the market", resale(npcSale.propId) !== priceBefore,
      `${money(priceBefore)} -> ${money(resale(npcSale.propId))}`);
  } else {
    ok("another seller's deed is on the market", false, "no NPC deed listing");
  }

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (out.length - failed.length) + "/" + out.length + " economy checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
