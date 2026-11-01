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
const shopRow = () => Array.from(w.document.querySelectorAll(".row")).find((r) => /Beer/.test(r.textContent));
const mult = (id) => {
  const p = st().prices || {};
  return p[id] === undefined ? 1 : p[id];
};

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

  ok("state carries a price map", !!st().prices && Object.keys(st().prices).length >= 0);
  ok("untraded items start at base", mult("beer") === 1 || Math.abs(mult("beer") - 1) < 0.02, "beer x" + mult("beer"));

  // ---- buying should make things dearer
  await act("grantCash");
  const base = 18;
  const p0 = Math.round(base * mult("beer"));
  await buyFromShop("beer", 10, "Bits 'n' Bobs");
  const m1 = mult("beer");
  const p1 = Math.round(base * m1);
  ok("buying raises the price", m1 > 1 && p1 > p0, `${p0} -> ${p1} (x${m1.toFixed(3)})`);

  await buyFromShop("beer", 40, "Bits 'n' Bobs");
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
  const tab = Array.from(w.document.querySelectorAll("button")).find((b) => /^shops$/i.test(b.textContent.trim()));
  if (tab) tab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const beerRow = shopRow();
  const shown = beerRow && (beerRow.textContent.match(/\$([\d,]+) each/) || [])[1];
  const expected = Math.round(base * mult("beer")).toLocaleString("en-US");
  ok("shop screen shows the market price", shown === expected, `shown ${shown} / expected ${expected}`);

  // ---- the shelf the row shows is the shelf the buy action enforces
  const beerShelf = () => st().shopView["Bits 'n' Bobs"].beer;
  const buyBtn = (label) => Array.from(shopRow().querySelectorAll("button")).find((b) => b.textContent.trim() === label);
  ok("a sold-out row says so", /Sold out/i.test(shopRow().textContent),
    (shopRow().textContent.match(/Sold out[^·]*/) || [])[0]);
  ok("a sold-out row disables Buy 1", !!buyBtn("Buy 1") && buyBtn("Buy 1").disabled, "disabled=" + (buyBtn("Buy 1") || {}).disabled);
  ok("a sold-out row disables Buy 5", !!buyBtn("Buy 5") && buyBtn("Buy 5").disabled);
  st().shopStock["Bits 'n' Bobs"].beer = 6;
  await refreshUI();
  ok("a stocked row shows the count", /Stock 6\/10/.test(shopRow().textContent),
    (shopRow().textContent.match(/Stock \d+\/\d+/) || [])[0]);
  ok("a stocked row re-enables Buy 1", !!buyBtn("Buy 1") && !buyBtn("Buy 1").disabled);

  // ---- selling should make it cheaper
  const beforeSell = mult("beer");
  await act("sell", { id: "beer", qty: 50 });
  await refreshUI();
  const afterSell = mult("beer");
  ok("selling pushes the price down", afterSell < beforeSell, `x${beforeSell.toFixed(3)} -> x${afterSell.toFixed(3)}`);
  const counterOffer = (m) => Math.max(1, Math.round(Math.min(Math.max(1, Math.round(base * m)), base) * 0.5));
  const sellShown = (shopRow().textContent.match(/Shop pays you \$([\d,]+)/) || [])[1];
  ok("shop's buy-back price tracks the market",
    Number(String(sellShown).replace(/,/g, "")) === counterOffer(afterSell),
    `shown ${sellShown} / expected ${counterOffer(afterSell)}`);

  const peak = mult("beer");
  await buyFromShop("beer", 200, "Bits 'n' Bobs");
  const restocked = mult("beer");
  await act("sell", { id: "beer", qty: 200 });
  const dumped = mult("beer");
  ok("dumping stock collapses the price", dumped < restocked && dumped < peak,
    `x${restocked.toFixed(3)} -> x${dumped.toFixed(3)}`);
  ok("price stays above the floor", dumped >= 0.4499, "x" + dumped.toFixed(3));

  // ---- a counter is a dump, not a market: no round trip may pay
  const settleBeer = () => { st().market.beer = { d: 100, s: 100, p: base }; };
  const restockBeer = (n) => { st().shopStock["Bits 'n' Bobs"].beer = n; };
  settleBeer(); restockBeer(10); await act("refresh");

  const cashBefore = st().player.cash;
  await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Bits 'n' Bobs" });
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
    const bought = await act("buy", { id: "beer", qty: 1, source: "shop", shop: "Bits 'n' Bobs" });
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
    id: "bargain_beer", itemId: "beer", qty: 1, unitPrice: Math.round(base * 0.4),
    sellerName: "Bargain Bin", mine: false, createdAt: Date.now()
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
  const saved = JSON.parse(w.localStorage.getItem("riftcity.save.v2"));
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
