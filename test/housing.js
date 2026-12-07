/* Checks the housing rules:
   - the estate agent does not rent; rent exists only between players;
   - a deed can be sold back to the agent instantly for 80% of the resale
     market, capped at 80% of the agent's fixed price;
   - the buyback cannot be farmed: buy-then-sell-back always loses money and
     never walks the market upward. */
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
const p = () => st().player;
const cash = () => st().player.cash;
const deeds = () => st().deeds;
const resale = (id) => Math.round(st().propertyMarket[id].p);
const spare = () => deeds().find((d) => d.id !== p().homeDeed);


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

  // ----------------------------------------------------- the agent does not rent
  const cashBeforeMove = cash();
  let r = await act("moveIn", { id: "trailer" });
  ok("the agent refuses to rent a home", !!r.error && p().property === "street", r.error || p().property);
  ok("refused renting costs nothing", cash() === cashBeforeMove, money(cashBeforeMove) + " -> " + money(cash()));

  r = await act("buyUpgrade", { id: "suite" });
  ok("fitting out needs a home of your own", !!r.error && !p().upgrades.suite, r.error);

  // ---------------------------------------------------------------- buying
  const anchor = 24000;
  const cashBeforeBuy = cash();
  r = await act("buyProperty", { id: "trailer" });
  ok("buying a deed still works", !r.error && deeds().length === 1 && p().ownedProperty === "trailer", r.error);
  ok("buying charges the fixed agent price", cash() === cashBeforeBuy - anchor,
    money(cashBeforeBuy) + " -> " + money(cash()));

  // No hourly rent on the home you own, even after time passes.
  const cashBeforeIdle = cash();
  st().lastTick = Date.now() - 6 * 3600000;
  await act("refresh");
  ok("owning a home charges no hourly rent", cash() === cashBeforeIdle,
    money(cashBeforeIdle) + " -> " + money(cash()));

  // --------------------------------------------------------------- upkeep
  // A deed is not free to hold: upkeep falls due every week, scaled to what
  // the property is worth, so a portfolio costs money to sit on.
  const upkeepAt = Date.now();
  st().deeds[0].upkeepAt = Date.now() - 1;
  const beforeUpkeep = cash();
  await act("refresh");
  const upkeepBill = Math.max(1, Math.round(resale("trailer") * 0.006));
  const upkeepEvents = st().events.filter((e) => e.at >= upkeepAt && /^Property upkeep paid:/.test(e.text));
  ok("holding a deed costs upkeep every week", cash() < beforeUpkeep && upkeepEvents.length > 0,
    money(beforeUpkeep) + " -> " + money(cash()) + " · " + ((upkeepEvents[0] || {}).text || "no event"));
  ok("upkeep is a share of what the deed is worth", beforeUpkeep - cash() === upkeepBill,
    "paid " + money(beforeUpkeep - cash()) + " on a " + money(resale("trailer")) + " deed");

  // ------------------------------------------------------------ fitting out
  // The late-game sink: each suite lifts the happiness ceiling, which is the
  // multiplier on every training session.
  const beforeSuite = cash();
  r = await act("buyUpgrade", { id: "suite" });
  ok("a home can be fitted out", !r.error && p().upgrades.suite === 1, r.error);
  ok("the first suite costs $500,000", beforeSuite - cash() === 500000, money(beforeSuite - cash()));
  ok("it lifts the happiness ceiling by 1,000", !!r.result && r.result.ceiling === 11000,
    r.result ? String(r.result.ceiling) : "no result");
  const beforeSecond = cash();
  r = await act("buyUpgrade", { id: "suite" });
  ok("the next level costs 55% more", !r.error && beforeSecond - cash() === 775000,
    money(beforeSecond - cash()));
  ok("levels stack on the ceiling", !!r.result && r.result.ceiling === 12000 && p().upgrades.suite === 2,
    r.result ? String(r.result.ceiling) : "no result");
  // The cap is the drug-stacking ceiling, so a stack now survives above 10,000.
  p().happiness = 90000;
  st().lastTick = Date.now() - 60000;
  await act("refresh");
  ok("happiness is held to the bought ceiling", p().happiness <= 12001 && p().happiness > 10000,
    p().happiness + " happiness vs ceiling 12,000");
  // The property's own figure is comfort, never a ceiling. It buys a slower
  // decay of mood: the same minute costs less on a comfortable address.
  ok("the only ceiling is the suite's", Math.round(w.__rift.upgrades.ceiling()) === 12000,
    String(w.__rift.upgrades.ceiling()));
  p().happiness = 1000;
  p().ownedProperty = "street";
  st().lastTick = Date.now() - 60000;
  await act("refresh");
  const onStreet = p().happiness;
  p().happiness = 1000;
  p().ownedProperty = "penthouse";
  st().lastTick = Date.now() - 60000;
  await act("refresh");
  const inPenthouse = p().happiness;
  ok("a comfortable home holds the mood bar longer", inPenthouse > onStreet && onStreet > 990,
    inPenthouse + " left in the penthouse, " + onStreet + " on the street");
  p().ownedProperty = "trailer";
  st().lastTick = Date.now();

  // The ladder is finite: twenty levels, and the ceiling stops at 30,000.
  p().upgrades.suite = 19;
  p().cash = 3000000000; // level 19 costs $2.29B
  r = await act("buyUpgrade", { id: "suite" });
  ok("the twentieth level can still be bought", !r.error && r.result.level === 20 && r.result.ceiling === 30000,
    r.error || String(r.result && r.result.ceiling));
  const atCap = cash();
  r = await act("buyUpgrade", { id: "suite" });
  ok("there is no twenty-first level", !!r.error && p().upgrades.suite === 20 && cash() === atCap,
    r.error || "level " + p().upgrades.suite);
  ok("the fully fitted ceiling is 30,000", w.__rift.upgrades.ceiling() === 30000,
    String(w.__rift.upgrades.ceiling()));
  ok("the cap is published to the UI", w.__rift.upgrades.max("suite") === 20 && w.__rift.upgrades.maxed("suite") === true,
    "max " + w.__rift.upgrades.max("suite"));
  p().upgrades.suite = 2;

  // ------------------------------------------------------------ sell now rules
  r = await act("sellDeedToAgent", { deedId: p().homeDeed });
  ok("you cannot sell the home you live in", !!r.error, r.error);

  r = await act("buyProperty", { id: "trailer" });
  const extra = spare();
  ok("a spare deed to sell", !r.error && !!extra, r.error);

  r = await act("listDeed", { deedId: extra.id, price: resale("trailer") });
  ok("a spare deed can be listed", !r.error, r.error);
  const listingId = st().deedSales.find((l) => l.mine).id;
  r = await act("sellDeedToAgent", { deedId: extra.id });
  ok("sell now refuses a deed that is already listed", !!r.error, r.error);
  await act("cancelDeedSale", { listingId });

  const expected = Math.max(1, Math.round(Math.min(resale("trailer"), anchor) * 0.8));
  const cashBeforeSell = cash();
  const deedCount = deeds().length;
  r = await act("sellDeedToAgent", { deedId: extra.id });
  ok("sell now completes", !r.error && deeds().length === deedCount - 1, r.error);
  ok("sell now pays 80% of the resale market", r.result && r.result.price === expected,
    (r.result ? money(r.result.price) : "?") + " vs " + money(expected));
  ok("sell now pays into your hand", cash() === cashBeforeSell + expected,
    money(cashBeforeSell) + " -> " + money(cash()));

  // A hot market cannot make the agent overpay its own price.
  st().propertyMarket.trailer.p = anchor * 1.8;
  const hot = Math.round(anchor * 0.8);
  r = await act("buyProperty", { id: "trailer" });
  const hotDeed = spare();
  const hotBefore = cash();
  r = await act("sellDeedToAgent", { deedId: hotDeed.id });
  ok("the buyback is capped at 80% of the agent price", !r.error && r.result.price === hot,
    (r.result ? money(r.result.price) : "?") + " vs cap " + money(hot));
  ok("so buying and instantly selling back is a loss", cash() === hotBefore + hot && hot < anchor,
    "round trip " + money(hot - anchor));

  // ------------------------------------------- no farming, no upward creep
  st().propertyMarket.trailer.p = anchor;
  st().propertyMarket.trailer.d = 100;
  const beforeFarming = cash();
  const buys = [];
  for (let i = 0; i < 6; i++) {
    const bought = await act("buyProperty", { id: "trailer" });
    if (bought.error) { ok("farming cycle " + i + " buys", false, bought.error); break; }
    buys.push(resale("trailer"));
    const d = spare();
    if (!d) { ok("farming cycle " + i + " has a deed", false, "none"); break; }
    const sold = await act("sellDeedToAgent", { deedId: d.id });
    if (sold.error) { ok("farming cycle " + i + " sells", false, sold.error); break; }
  }
  ok("repeated buy/sell never pumps the resale price", Math.max(...buys) <= anchor * 1.06,
    buys.map(money).join(" , ") + " (agent " + money(anchor) + ")");
  ok("repeated buy/sell settles instead of creeping", Math.abs(buys[buys.length - 1] - buys[2]) <= 200,
    money(buys[2]) + " -> " + money(buys[buys.length - 1]));
  ok("farming the buyback loses money", cash() < beforeFarming,
    money(beforeFarming) + " -> " + money(cash()));

  // ------------------------------------------------------ renting between players
  const offer = st().deedRents.find((l) => !l.mine);
  ok("players still offer rentals", !!offer, offer ? money(offer.weekly) + "/wk" : "none");
  if (offer) {
    const cashBeforeRent = cash();
    r = await act("rentDeed", { listingId: offer.id });
    ok("renting from a player still works", !r.error && !!p().rentedDeed, r.error);
    ok("the first week is paid to the landlord", cash() < cashBeforeRent,
      money(cashBeforeRent) + " -> " + money(cash()));
    const weekly = p().rentedDeed.weekly;
    p().rentedDeed.dueAt = Date.now() - 1;
    const cashBeforeDue = cash();
    await act("refresh");
    ok("the next week is paid to that player, not an agent", cash() === cashBeforeDue - weekly,
      money(cashBeforeDue) + " -> " + money(cash()) + " at " + money(weekly) + "/wk");
  }

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (out.length - failed.length) + "/" + out.length + " housing checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
