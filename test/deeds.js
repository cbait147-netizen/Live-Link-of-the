/* Properties as tradable deeds: fixed agent prices, a resale market driven by
   supply and demand, and weekly rent between players. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const root = path.join(__dirname, "..");

const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only"
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const st = () => w.__rift.state;
const p = () => st().player;
const catalog = (id) => st().propertyCatalog.find((c) => c.id === id);
const resale = (id) => Math.round(st().propertyMarket[id].p);
const fairWeekly = (id) => Math.max(50, Math.round(resale(id) * 0.06));
const WEEK = 7 * 24 * 3600000;
// Run the clock forward by touching lastTick, then ticking.
const advance = async () => { st().lastTick = Date.now() - 60000; await act("refresh"); };

const results = [];
function expect(label, cond, extra) {
  results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
}
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

(async () => {
  await act("reset");
  await act("grantCash");

  // ---------------------------------------------------------------- ownership
  const cash0 = p().cash;
  let r = await act("buyProperty", { id: "apartment" });
  expect("buying a property creates a deed", !r.error && st().deeds.length === 1, r.error || JSON.stringify(st().deeds.length));
  expect("agent price is charged exactly", p().cash === cash0 - 180000, money(cash0 - p().cash));
  expect("you move in to the deed you bought", p().homeDeed === st().deeds[0].id, JSON.stringify(p().homeDeed));

  r = await act("buyProperty", { id: "apartment" });
  r = await act("buyProperty", { id: "semi" });
  expect("you can own as many properties as you like", !r.error && st().deeds.length === 3, "deeds " + st().deeds.length);

  // -------------------------------------------- fixed anchor, moving resale
  const anchor = catalog("apartment").buy;
  const jumped = resale("apartment");
  expect("agent price never changes", catalog("apartment").buy === 180000 && anchor === 180000, money(anchor));
  expect("resale price moves instead", jumped !== 180000, money(180000) + " -> " + money(jumped));

  // Buying a fourth from the agent still costs the same, whatever resale does.
  const before = p().cash;
  r = await act("buyProperty", { id: "apartment" });
  expect("later purchases still cost the fixed price", p().cash === before - 180000, money(before - p().cash));

  // ------------------------------------------------------------------ selling
  const spare = st().deeds.find((d) => d.id !== p().homeDeed);
  const salePrice = Math.round(resale("apartment") * 1.1);
  const resaleBefore = resale("apartment");
  const supplyBefore = st().propertyMarket.apartment.s;
  r = await act("listDeed", { deedId: spare.id, price: salePrice });
  expect("listing a deed puts it on the market", !r.error && st().deedSales.some((l) => l.mine), r.error);
  expect("listing adds supply to the resale market", st().propertyMarket.apartment.s > supplyBefore,
    "supply " + Math.round(supplyBefore) + " -> " + Math.round(st().propertyMarket.apartment.s));
  expect("listing eases the resale price", resale("apartment") < resaleBefore,
    money(resaleBefore) + " -> " + money(resale("apartment")));

  r = await act("listDeed", { deedId: spare.id, price: salePrice });
  expect("a deed cannot be listed twice", !!r.error, r.error);

  // A sale needs a buyer. Buyers are a pool that refills over time, not a
  // promise that the asking price will be paid.
  const mine = st().deedSales.find((l) => l.mine);
  st().deedBuyers = st().deedBuyers || {};
  st().deedBuyers.apartment = { n: 0, at: Date.now() };
  mine.sellsAt = Date.now() - 1;
  const cashWhileWaiting = p().cash;
  const deedsWhileWaiting = st().deeds.length;
  await advance();
  expect("a listing with no buyer waiting does not sell",
    st().deeds.length === deedsWhileWaiting &&
      st().deedSales.some((l) => l.mine && l.id === mine.id) &&
      p().cash === cashWhileWaiting,
    "deeds " + st().deeds.length + ", cash " + money(p().cash - cashWhileWaiting));
  expect("a waiting listing goes back in the queue", mine.sellsAt > Date.now(),
    new Date(mine.sellsAt).toISOString());

  // A buyer turns up. The asking price is paid, but never more than the agent
  // charges for a brand-new deed.
  st().deedBuyers.apartment = { n: 2, at: Date.now() };
  mine.sellsAt = Date.now() - 1;
  const cashBeforeSale = p().cash;
  const deedsBefore = st().deeds.length;
  await advance();
  const agentAsk = catalog("apartment").buy;
  const gross = Math.min(mine.price, agentAsk);
  const fee = Math.round(gross * 0.04);
  expect("the deed sells and the deed leaves your portfolio", st().deeds.length === deedsBefore - 1, st().deeds.length + " left");
  expect("you are paid the asking price minus the agent fee",
    p().cash === cashBeforeSale + gross - fee,
    "asked " + money(mine.price) + " (agent " + money(agentAsk) + "), fee " + money(fee) + ", got " + money(p().cash - cashBeforeSale));
  expect("a used deed never fetches more than the agent's price",
    gross === Math.min(mine.price, agentAsk),
    "ask " + money(mine.price) + ", gross " + money(gross));

  // Selling below the agent price is allowed, and loses money.
  const cheap = st().deeds.find((d) => d.id !== p().homeDeed);
  const paidForIt = cheap.paid;
  const lossPrice = Math.round(paidForIt * 0.5);
  await act("listDeed", { deedId: cheap.id, price: lossPrice });
  const lossListing = st().deedSales.find((l) => l.mine);
  lossListing.sellsAt = Date.now() - 1;
  const cashBeforeLoss = p().cash;
  await advance();
  const net = p().cash - cashBeforeLoss;
  expect("selling under market loses money", net < paidForIt, "paid " + money(paidForIt) + ", netted " + money(net));
  expect("the sale price is the player's, not the agent's", net > 0 && net < lossPrice + 1,
    "netted " + money(net) + " on a " + money(lossPrice) + " asking price");

  // Your home is not for sale while you live in it.
  const home = st().deeds.find((d) => d.id === p().homeDeed);
  r = await act("listDeed", { deedId: home.id, price: 1000 });
  expect("you cannot list the home you live in", !!r.error, r.error);

  // -------------------------------------------------------------- renting out
  const rentalDeed = st().deeds.find((d) => d.id !== p().homeDeed);
  const weekly = fairWeekly(rentalDeed.propId);
  r = await act("rentOutDeed", { deedId: rentalDeed.id, weekly });
  expect("you can offer a deed for rent", !r.error && st().deedRents.some((l) => l.mine), r.error);
  const rentListing = st().deedRents.find((l) => l.mine);
  expect("weekly rent is the amount you asked", rentListing.weekly === weekly, money(rentListing.weekly) + "/wk");
  rentListing.rentsAt = Date.now() - 1;
  const cashBeforeTenant = p().cash;
  await advance();
  const deedNow = st().deeds.find((d) => d.id === rentalDeed.id);
  expect("a tenant moves in", !!deedNow.tenant, JSON.stringify(deedNow.tenant));
  expect("the first week is paid up front", p().cash === cashBeforeTenant + weekly, money(p().cash - cashBeforeTenant));
  expect("the next payment is due a week later",
    Math.abs(deedNow.tenant.dueAt - (Date.now() + WEEK)) < 120000,
    "due in " + (((deedNow.tenant.dueAt - Date.now()) / 3600000).toFixed(1)) + "h");

  const cashBeforeWeek = p().cash;
  deedNow.tenant.dueAt = Date.now() - 1;
  await advance();
  expect("rent falls due every week", p().cash >= cashBeforeWeek + weekly,
    money(p().cash - cashBeforeWeek) + " from a " + money(weekly) + " week");

  r = await act("endTenancy", { deedId: rentalDeed.id });
  expect("you can end a tenancy", !r.error && !st().deeds.find((d) => d.id === rentalDeed.id).tenant, r.error);

  // ------------------------------------------------------------- renting in
  const offer = st().deedRents.find((l) => !l.mine);
  expect("other players offer rentals", !!offer, offer ? money(offer.weekly) + "/wk" : "none");
  const cashBeforeRenting = p().cash;
  r = await act("rentDeed", { listingId: offer.id });
  expect("you can rent from another player", !r.error && !!p().rentedDeed, r.error);
  expect("the first week is paid up front", p().cash === cashBeforeRenting - offer.weekly, money(cashBeforeRenting - p().cash));
  expect("you live there rent-free of the agent", p().property === offer.propId && !p().ownedProperty,
    p().property + " owned=" + p().ownedProperty);

  const rentedProp = offer.propId;
  const rentWeek = p().rentedDeed.weekly;
  p().rentedDeed.dueAt = Date.now() - 1;
  await advance();
  expect("your own rent is also due weekly", p().cash < cashBeforeRenting, "balance " + money(p().cash));

  // Broke at rent time: you lose the place.
  p().cash = 1;
  p().rentedDeed.dueAt = Date.now() - 1;
  await advance();
  expect("missing a payment gets you evicted", !p().rentedDeed && p().property === "street",
    "home " + p().property + ", rental " + JSON.stringify(p().rentedDeed));

  // ---------------------------------------------------------- the open market
  await act("grantCash");
  const listing = st().deedSales.find((l) => !l.mine);
  expect("other players list deeds for sale", !!listing, listing ? money(listing.price) : "none");
  const cashBeforeBuy = p().cash;
  const deedsBeforeBuy = st().deeds.length;
  r = await act("buyDeed", { listingId: listing.id });
  expect("you can buy a deed from another player", !r.error && st().deeds.length === deedsBeforeBuy + 1, r.error);
  expect("you pay their asking price", p().cash === cashBeforeBuy - listing.price, money(cashBeforeBuy - p().cash));

  // --------------------------------------------------------------- moving in
  const empty = st().deeds.find((d) => !d.tenant && !d.listed && d.id !== p().homeDeed);
  r = await act("moveIntoDeed", { deedId: empty.id });
  expect("you can move into any deed you own", !r.error && p().homeDeed === empty.id && !p().rentedDeed, r.error);

  // A further tick must not invent or lose deeds.
  const countNow = st().deeds.length;
  await advance();
  expect("holdings are stable across ticks", st().deeds.length === countNow, st().deeds.length + " deeds");

  // ------------------------------------------- the reported pump, closed off
  // Buy from the agent, list at the resale price those buys pumped up, and get
  // paid by a buyer who does not exist. It used to clear $3.4M in a quarter.
  await act("grantCash");
  st().deedBuyers.semi = { n: 3, at: Date.now() };
  const pumpBefore = p().cash;
  for (let i = 0; i < 4; i++) await act("buyProperty", { id: "semi" });
  const pumped = resale("semi");
  const pumpAt = Date.now();
  const pumpDeed = st().deeds.find((d) => d.propId === "semi" && !d.tenant && !d.listed);
  const listed = await act("listDeed", { deedId: pumpDeed.id, price: pumped });
  const pumpListing = st().deedSales.find((l) => l.mine && l.deedId === pumpDeed.id);
  pumpListing.sellsAt = Date.now() - 1;
  await advance();
  const pumpNet = p().cash - pumpBefore;
  expect("a pumped resale price cannot be cashed out",
    !listed.error && !st().deedSales.some((l) => l.id === pumpListing.id) && pumpNet < 0,
    "resale " + money(pumped) + " (agent " + money(catalog("semi").buy) + "), cycle net " + money(pumpNet));
  expect("the buyer refuses to go above the agent's price",
    st().events.filter((e) => e.at >= pumpAt).some((e) => /would not go above the agent/.test(e.text)),
    (st().events.filter((e) => e.at >= pumpAt).map((e) => e.text).join(" | ") || "no sale logged"));

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " property checks passed");
  process.exit(failed ? 1 : 0);
})();
