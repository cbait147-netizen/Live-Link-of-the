/* M15: houses are systems/property.js's, in Torn's shape. This file checks the
   registry rows, the buy and the sell, the daily upkeep, the home a save from
   the deed market keeps, and that no deed is made any more. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e && e.message)));

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc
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

(async () => {
  require("./load")(w);
  run("assets/index-CIV6y_VA.js");
  await wait(300);

  const act = async (action, extra) => {
    const res = await w.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action }, extra))
    });
    return res.json();
  };
  const p = () => w.__rift.state.player;
  const st = () => w.__rift.state;
  const prop = () => w.RC.property;
  const rows = () => prop().PROPERTIES;

  await act("reset");
  const input = w.document.querySelector("#street-name");
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "House Test");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(50);
  w.document.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(400);

  // ---- the table ---------------------------------------------------------
  expect("the module holds Torn's 44 rows", rows().length === 44, rows().length + " rows");
  const ids = rows().map((r) => r.id);
  expect("every row has an id of its own", new Set(ids).size === 44,
    new Set(ids).size + " unique ids");
  const broken = rows().filter((r) => !prop().propertyById(r.id) || prop().propertyById(r.id) !== r);
  expect("BY_ID is one to one", broken.length === 0, broken.map((r) => r.id).slice(0, 3).join(", ") || "all 1:1");
  expect("every row carries cost, happy, upkeep and value",
    rows().every((r) => typeof r.cost === "number" && typeof r.happy === "number" &&
      typeof r.upkeep === "number" && typeof r.value === "number"), "numbers on every row");

  // The three Torn tables are the numbers on the wiki page.
  const spot = {
    trailer: [5000, 110, 10, 3750],
    semi_detached_house: [75000, 150, 70, 56250],
    private_island: [500000000, 2000, 100000, 375000000],
    penthouse_fully: [3538000, 925, 450, 2653500],
    mansion_staff: [5038000, 1725, 198000, 3778500],
    private_island_staff_vault: [1952788000, 5025, 352500, 1464591000]
  };
  const wrong = Object.keys(spot).filter((id) => {
    const r = prop().propertyById(id);
    return !r || r.cost !== spot[id][0] || r.happy !== spot[id][1] ||
      r.upkeep !== spot[id][2] || r.value !== spot[id][3];
  });
  expect("the wiki's cost, happy, upkeep and value are the table's", wrong.length === 0,
    wrong.join(", ") || "six spot rows match");

  const registry = () => w.RC.registry.get("properties") || [];
  const happyWrong = rows().filter((r) => {
    const e = registry().filter((x) => x.id === r.id)[0];
    return !e || e.happy !== r.happy;
  });
  expect("the registry serves each row's happy, all 44", happyWrong.length === 0,
    happyWrong.map((r) => r.id).slice(0, 3).join(", ") || "44 rows match");
  const ceilingWrong = rows().filter((r) =>
    w.RC.clock.comfort({ player: { ownedProperty: r.id, upkeepOwed: 0 } }) !== r.happy);
  expect("the happy ceiling is the row's happy for every id", ceilingWrong.length === 0,
    ceilingWrong.map((r) => r.id).slice(0, 3).join(", ") || "44 ids meet the clock");

  // ---- buying and selling ------------------------------------------------
  p().cash = 100000;
  p().ownedProperty = "shack";
  p().property = "shack";
  p().upkeepDay = w.RC.clock.dayKey(Date.now());
  let r = await act("buyProperty", { property: "trailer" });
  expect("buyProperty reads body.property", !r.error && p().ownedProperty === "trailer",
    r.error || p().ownedProperty);
  expect("buying pays the agent's price", p().cash === 95000, "$" + p().cash);
  r = await act("buyProperty", { id: "apartment" });
  expect("buyProperty reads body.id too", !r.error && p().ownedProperty === "apartment",
    r.error || p().ownedProperty);
  expect("the old home sells back at its value", p().cash === 95000 - 25000 + 3750, "$" + p().cash);
  const cashBeforeSale = p().cash;
  r = await act("sellProperty");
  expect("selling to the agent pays the row's value",
    !r.error && r.result && r.result.value === 18750 && p().cash === cashBeforeSale + 18750,
    r.error || ("$" + (r.result && r.result.value) + ", cash " + cashBeforeSale + " -> " + p().cash));
  expect("selling sends you back to the Shack",
    p().ownedProperty === "shack" && p().property === "shack", p().ownedProperty);
  r = await act("buyProperty", { id: "semi" });
  expect("the fourteen old ids still buy the Torn row", !r.error && p().ownedProperty === "semi_detached_house",
    r.error || p().ownedProperty);

  const oldIds = {
    street: "shack", trailer: "trailer", apartment: "apartment", semi: "semi_detached_house",
    detached: "detached_house", beach: "beach_house", chalet: "chalet", villa: "villa",
    penthouse: "penthouse", mansion: "mansion", ranch: "ranch", palace: "palace",
    castle: "castle", island: "private_island"
  };
  const missed = Object.keys(oldIds).filter((old) => prop().fromLegacyId(old) !== oldIds[old]);
  expect("all fourteen old ids name a Torn row", missed.length === 0,
    missed.join(", ") || "14 of 14 translated");

  // ---- upkeep, once a day ------------------------------------------------
  p().ownedProperty = "villa";
  p().property = "villa";
  p().cash = 100000;
  p().upkeepOwed = 0;
  p().upkeepDay = w.RC.clock.dayKey(Date.now());
  const paidSameDay = prop().chargeUpkeep(st(), 0, Date.now());
  expect("a second charge on the same day is refused", paidSameDay === 0 && p().cash === 100000,
    "$" + p().cash);
  p().upkeepDay = 0;
  const paid = prop().chargeUpkeep(st(), 0, Date.now());
  expect("one day at the villa charges the row's 350 upkeep", paid === 350 && p().cash === 99650,
    "$" + paid + ", cash $" + p().cash);
  expect("a repeat call the same day charges nothing", prop().chargeUpkeep(st(), 0, Date.now()) === 0,
    "$" + p().cash);

  // Torn: the happy falls once unpaid fees pass a tenth of the cost.
  p().upkeepOwed = 200000;
  expect("unpaid upkeep cuts the happy by Torn's formula",
    prop().comfortOf(st()) === Math.round(400 - 400 * Math.min(1, (200000 - 125000) / 1250000 * 2.5)),
    prop().comfortOf(st()) + " of 400 happy");
  p().upkeepOwed = 0;
  expect("a paid-up house gives its full happy", prop().comfortOf(st()) === 400, prop().comfortOf(st()));

  // ---- a save from the deed market ---------------------------------------
  const saved = {
    player: {
      name: "Old Save", cash: 5000, ownedProperty: "semi", property: "semi",
      homeDeed: "d1", rentedDeed: null
    },
    deeds: [
      { id: "d1", propId: "semi" },
      { id: "d2", propId: "island" },
      { id: "d3", propId: "villa" }
    ],
    deedSales: [{ id: "ds1" }],
    deedRents: [{ id: "dr1" }],
    propertyMarket: { semi: { p: 1 } },
    propertyCatalog: [{ id: "semi" }],
    events: []
  };
  prop().migrate(saved);
  expect("the home deed becomes the owned house", saved.player.ownedProperty === "semi_detached_house",
    saved.player.ownedProperty);
  expect("deeds and the deed market leave the save",
    saved.deeds === undefined && saved.deedSales === undefined && saved.deedRents === undefined &&
      saved.propertyMarket === undefined && saved.propertyCatalog === undefined &&
      saved.player.homeDeed === undefined,
    Object.keys(saved).join(", "));
  const lost = saved.events.filter((e) => /No compensation was paid/.test(e.text));
  expect("each extra deed is logged with its value, and none is paid for",
    lost.length === 2 && /Private Island/.test(lost.map((e) => e.text).join(" ")) &&
      /375,000,000/.test(lost.map((e) => e.text).join(" ")) && saved.player.cash === 5000,
    lost.map((e) => e.text).join(" | "));

  // ---- the load hook, and only once --------------------------------------
  const saveKey = w.RC.save.SAVE_KEY;
  const era = {
    saveVersion: w.RC.save.SAVE_VERSION,
    player: { name: "Deed Era", cash: 7000, ownedProperty: "semi", property: "semi", homeDeed: "d1" },
    deeds: [
      { id: "d1", propId: "semi" },
      { id: "d2", propId: "island" },
      { id: "d3", propId: "villa" }
    ],
    deedSales: [{ id: "ds1" }],
    deedRents: [{ id: "dr1" }],
    propertyMarket: { semi: { p: 1 } },
    propertyCatalog: [{ id: "semi" }],
    events: []
  };
  w.localStorage.setItem(saveKey, JSON.stringify(era));
  const loaded = w.RC.save.load();
  const topKeys = Object.keys(loaded);
  const playerKeys = Object.keys(loaded.player);
  expect("a current save holding the old ids is lifted on load",
    loaded.player.ownedProperty === "semi_detached_house" && loaded.deedEraCleared === true,
    loaded.player.ownedProperty + ", cleared " + loaded.deedEraCleared);
  expect("no deed key is left on the loaded save",
    ["deeds", "deedSales", "deedRents", "propertyMarket", "propertyCatalog"].every((k) => topKeys.indexOf(k) < 0) &&
      ["homeDeed", "rentedDeed", "rentAcc"].every((k) => playerKeys.indexOf(k) < 0),
    topKeys.join(", "));
  const lifted = loaded.events.filter((e) => /No compensation was paid/.test(e.text));
  expect("the spare deeds are logged with their value and nothing is paid",
    lifted.length === 2 && /375,000,000/.test(lifted.map((e) => e.text).join(" ")) && loaded.player.cash === 7000,
    lifted.map((e) => e.text).join(" | "));
  const stored = JSON.parse(w.localStorage.getItem(saveKey));
  expect("the clean save is written back", stored.deedEraCleared === true && stored.deeds === undefined,
    Object.keys(stored).join(", "));
  const again = w.RC.save.load();
  expect("a second load clears nothing new",
    again.deedEraCleared === true && again.events.length === 2 &&
      again.player.ownedProperty === "semi_detached_house",
    again.events.length + " events, " + again.player.ownedProperty);

  // ---- no deed is made ---------------------------------------------------
  const fresh = w.RC.save.newGame();
  expect("a new game starts in the Shack with no deeds",
    fresh.player.ownedProperty === "shack" && fresh.player.property === "shack" &&
      fresh.deeds === undefined && fresh.deedSales === undefined && fresh.deedRents === undefined &&
      fresh.propertyMarket === undefined && fresh.propertyCatalog === undefined,
    String(fresh.player.ownedProperty));
  p().cash = 100000;
  await act("buyProperty", { id: "trailer" });
  expect("buying a house makes no deed", st().deeds === undefined && p().homeDeed === undefined,
    "no deeds on the save");

  expect("no render errors", errors.length === 0, errors[0]);
  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " property checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
