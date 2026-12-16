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
  let input = w.document.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await wait(100); input = w.document.querySelector("#street-name"); }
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
    w.RC.clock.comfort({ player: { owned: [{ propertyId: r.id, upkeepOwed: 0 }], residence: r.id } }) !== r.happy);
  expect("the happy ceiling is the row's happy for every id", ceilingWrong.length === 0,
    ceilingWrong.map((r) => r.id).slice(0, 3).join(", ") || "44 ids meet the clock");

  // ---- owning several houses ---------------------------------------------
  const owned = () => p().owned;
  const ownedIds = () => owned().map((e) => e.propertyId).join(",");
  p().cash = 200000;
  p().owned = [{ propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 }];
  p().residence = "shack";
  p().property = "shack";
  p().ownedProperty = "shack";
  p().upkeepDay = w.RC.clock.dayKey(Date.now());
  let r = await act("buyProperty", { property: "trailer" });
  expect("buying adds a row to owned", !r.error && ownedIds() === "shack,trailer", r.error || ownedIds());
  expect("buying pays the agent's price", p().cash === 195000, "$" + p().cash);
  expect("buying does not move you in", p().residence === "shack", p().residence);
  r = await act("buyProperty", { id: "apartment" });
  expect("a third house is a third row", !r.error && owned().length === 3, ownedIds());
  r = await act("buyProperty", { id: "trailer" });
  expect("buying the same house twice is refused", !!r.error, r.error);

  r = await act("moveIn", { property: "apartment" });
  expect("moveIn sets the residence", !r.error && p().residence === "apartment", r.error || p().residence);
  expect("the happy bar follows the residence", w.RC.clock.comfort(st()) === 125, w.RC.clock.comfort(st()));
  expect("moving in keeps every owned house", ownedIds() === "shack,trailer,apartment", ownedIds());

  const cashBeforeSale = p().cash;
  r = await act("sellProperty", { id: "trailer" });
  expect("selling removes one row", !r.error && ownedIds() === "shack,apartment", r.error || ownedIds());
  expect("selling pays the row's value", p().cash === cashBeforeSale + 3750, "$" + (p().cash - cashBeforeSale));
  r = await act("sellProperty", { id: "apartment" });
  expect("the house you live in cannot be sold",
    !!r.error && /Move into another house/.test(r.error || r.message || ""),
    r.error || r.message);

  // ---- three houses, one home, two let -----------------------------------
  p().owned = [
    { propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "villa_fully", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "apartment_fully", upgrades: [], upkeepOwed: 0, since: 0 }
  ];
  p().residence = "shack";
  p().cash = 0;
  w.RC.rentals.rentToBot(st(), { propertyId: "villa_fully", price: 9000, days: 10, tenantId: "bot_tenant_a" });
  w.RC.rentals.rentToBot(st(), { propertyId: "apartment_fully", price: 4000, days: 5, tenantId: "bot_tenant_b" });
  expect("two of three houses can be let at once",
    w.RC.rentals.contractsOf(st()).length === 2 && p().cash === 13000,
    w.RC.rentals.contractsOf(st()).length + " leases, $" + p().cash);
  expect("the lets leave the residence alone", p().residence === "shack" && owned().length === 3,
    p().residence + ", " + ownedIds());
  const rentHome = (() => { try { w.RC.rentals.rentToBot(st(), { propertyId: "shack", price: 100, days: 2 }); return null; } catch (e) { return e; } })();
  expect("the house you live in cannot be let", !!rentHome && /live in/.test(rentHome.message),
    rentHome && rentHome.message);
  const sellLet = (() => { try { prop().sellProperty(st(), "villa_fully"); return null; } catch (e) { return e; } })();
  expect("a house with a tenant cannot be sold",
    !!sellLet && /tenant/i.test(sellLet.message), sellLet && sellLet.message);
  const notMine = (() => { try { w.RC.rentals.rentToBot(st(), { propertyId: "castle", price: 100, days: 2 }); return null; } catch (e) { return e; } })();
  expect("a house you do not own cannot be let", !!notMine && /do not own/.test(notMine.message),
    notMine && notMine.message);

  p().cash = 200000;
  r = await act("buyProperty", { id: "semi" });
  expect("the fourteen old ids still buy the Torn row", !r.error && !!prop().ownedRow(st(), "semi_detached_house_fully"),
    r.error || ownedIds());

  const oldIds = {
    street: "shack", trailer: "trailer_fully", apartment: "apartment_fully", semi: "semi_detached_house_fully",
    detached: "detached_house_fully", beach: "beach_house_fully", chalet: "chalet_fully", villa: "villa_fully",
    penthouse: "penthouse_fully", mansion: "mansion_fully", ranch: "ranch_fully", palace: "palace_fully",
    castle: "castle_fully", island: "private_island_fully"
  };
  const missed = Object.keys(oldIds).filter((old) => prop().fromLegacyId(old) !== oldIds[old]);
  expect("all fourteen old ids name a Torn row", missed.length === 0,
    missed.join(", ") || "14 of 14 translated");

  // ---- upkeep on every owned house, once a day ---------------------------
  p().owned = [
    { propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "villa_fully", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "apartment_fully", upgrades: [], upkeepOwed: 0, since: 0 }
  ];
  p().residence = "villa_fully";
  p().property = "villa_fully";
  p().cash = 100000;
  p().upkeepDay = w.RC.clock.dayKey(Date.now());
  const paidSameDay = prop().chargeUpkeep(st(), 0, Date.now());
  expect("a second charge on the same day is refused", paidSameDay === 0 && p().cash === 100000,
    "$" + p().cash);
  p().upkeepDay = 0;
  const paid = prop().chargeUpkeep(st(), 0, Date.now());
  expect("every owned house is billed once a day", paid === 375 && p().cash === 99625,
    "$" + paid + ", cash $" + p().cash);
  expect("a repeat call the same day charges nothing", prop().chargeUpkeep(st(), 0, Date.now()) === 0,
    "$" + p().cash);

  // Torn: the happy falls once unpaid fees pass a tenth of the cost.
  prop().ownedRows(st()).forEach((e) => { e.upkeepOwed = 0; });
  prop().ownedRow(st(), "villa_fully").upkeepOwed = 400000;
  const villaRow = prop().propertyById("villa_fully");
  expect("unpaid upkeep on the residence cuts the happy by Torn's formula",
    prop().comfortOf(st()) === Math.round(villaRow.happy - villaRow.happy * Math.min(1, (400000 - 0.1 * villaRow.cost) / villaRow.cost * 2.5)),
    prop().comfortOf(st()) + " of " + villaRow.happy + " happy");
  prop().ownedRow(st(), "villa_fully").upkeepOwed = 0;
  expect("a paid-up house gives its full happy", prop().comfortOf(st()) === 800, prop().comfortOf(st()));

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
  const kept = saved.player.owned.map((e) => e.propertyId).sort().join(",");
  expect("every deed becomes a fully upgraded house",
    kept === "private_island_fully,semi_detached_house_fully,villa_fully", kept);
  expect("the home deed becomes the residence", saved.player.residence === "semi_detached_house_fully",
    saved.player.residence);
  expect("deeds and the deed market leave the save",
    saved.deeds === undefined && saved.deedSales === undefined && saved.deedRents === undefined &&
      saved.deedBuyers === undefined &&
      saved.propertyMarket === undefined && saved.propertyCatalog === undefined &&
      saved.player.homeDeed === undefined,
    Object.keys(saved).join(", "));
  expect("no house is removed and none is paid for",
    saved.player.owned.length === 3 && saved.player.cash === 5000 &&
      saved.events.filter((e) => /removed|compensation/i.test(e.text)).length === 0,
    saved.player.owned.length + " houses, cash $" + saved.player.cash);

  // ---- the load hook, and only once --------------------------------------
  const saveKey = w.RC.save.SAVE_KEY;
  const backupKey = w.RC.save.SAVE_KEY_BACKUP_V3;
  w.localStorage.removeItem(backupKey);
  const era = {
    saveVersion: 3,
    player: { name: "Deed Era", cash: 7000, ownedProperty: "villa", property: "villa", homeDeed: "d1", upkeepOwed: 0 },
    deeds: [
      { id: "d1", propId: "villa" },
      { id: "d2", propId: "island" }
    ],
    deedSales: [{ id: "ds1" }],
    deedRents: [{ id: "dr1" }],
    deedBuyers: [{ id: "db1" }],
    propertyMarket: { villa: { p: 1 } },
    propertyCatalog: [{ id: "villa" }],
    events: []
  };
  const eraText = JSON.stringify(era);
  w.localStorage.setItem(saveKey, eraText);
  const loaded = w.RC.save.load();
  const topKeys = Object.keys(loaded);
  const playerKeys = Object.keys(loaded.player);
  const loadedIds = loaded.player.owned.map((e) => e.propertyId).sort().join(",");
  expect("a v3 save holding the old deed ids is lifted on load",
    loadedIds === "private_island_fully,villa_fully" && loaded.player.residence === "villa_fully" &&
      loaded.deedEraCleared === true,
    loadedIds + ", home " + loaded.player.residence);
  expect("the old happy is kept: the villa still gives 800",
    w.RC.property.comfortOf(loaded) === 800, w.RC.property.comfortOf(loaded) + " happy");
  expect("the highest old houses keep their old happy too",
    w.RC.property.comfortOf(Object.assign({}, loaded, {
      player: Object.assign({}, loaded.player, {
        owned: [{ propertyId: "palace_fully", upgrades: [], upkeepOwed: 0, happy: 2550, since: 0 }],
        residence: "palace_fully"
      })
    })) === 2550, "palace 2550");
  expect("no deed key is left on the loaded save",
    ["deeds", "deedSales", "deedRents", "deedBuyers", "propertyMarket", "propertyCatalog"].every((k) => topKeys.indexOf(k) < 0) &&
      ["homeDeed", "rentedDeed", "rentAcc"].every((k) => playerKeys.indexOf(k) < 0),
    topKeys.join(", "));
  const lostDeeds = loaded.events.filter((e) => /removed|compensation/i.test(e.text));
  expect("no deed is logged as lost and nothing is paid",
    lostDeeds.length === 0 && loaded.player.owned.length === 2 && loaded.player.cash === 7000,
    lostDeeds.map((e) => e.text).join(" | ") || "two houses kept, cash $" + loaded.player.cash);
  expect("the raw v3 text is in the backup, exactly as it arrived",
    w.localStorage.getItem(backupKey) === eraText, "backup " + (w.localStorage.getItem(backupKey) || "missing"));
  const stored = JSON.parse(w.localStorage.getItem(saveKey));
  expect("the clean save is written back", stored.deedEraCleared === true && stored.deeds === undefined,
    Object.keys(stored).join(", "));
  const again = w.RC.save.load();
  expect("a second load keeps the same two houses",
    again.deedEraCleared === true && again.events.length === 1 && again.player.owned.length === 2 &&
      again.player.residence === "villa_fully",
    again.player.owned.length + " houses, " + again.events.length + " events");
  expect("a second load does not write over the backup",
    w.localStorage.getItem(backupKey) === eraText, "backup kept");

  // ---- no deed is made ---------------------------------------------------
  const fresh = w.RC.save.newGame();
  expect("a new game owns the Shack and lives in it",
    fresh.player.owned.length === 1 && fresh.player.owned[0].propertyId === "shack" &&
      fresh.player.residence === "shack" &&
      fresh.deeds === undefined && fresh.deedSales === undefined && fresh.deedRents === undefined &&
      fresh.propertyMarket === undefined && fresh.propertyCatalog === undefined,
    String(fresh.player.residence));
  p().cash = 100000;
  await act("buyProperty", { id: "trailer" });
  expect("buying a house makes no deed", st().deeds === undefined && p().homeDeed === undefined,
    "no deeds on the save");

  // ---- the estate page ---------------------------------------------------
  p().owned = [
    { propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "villa_fully", upgrades: [], upkeepOwed: 0, since: 0 }
  ];
  p().residence = "shack";
  p().property = "shack";
  p().ownedProperty = "shack";
  const bridgeRows = (w.__rift.properties && w.__rift.properties()) || [];
  const bridgeWrong = rows().filter((r) => {
    const b = bridgeRows.filter((x) => x.id === r.id)[0];
    return !b || b.buy !== r.cost || b.happy !== r.happy;
  });
  expect("the page's rows carry the engine's cost and happy, all 44",
    bridgeRows.length === 44 && bridgeWrong.length === 0,
    bridgeWrong.map((r) => r.id).slice(0, 3).join(", ") || "44 rows match the table");

  // A page booted on a save that already holds two houses: one owned house is
  // the home, the other offers Move in, and every price is the table's.
  const page = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
    url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc
  });
  const w2 = page.window;
  w2.Response = w2.Response || Response;
  w2.fetch = () => Promise.reject(new Error("off"));
  w2.scrollTo = () => {};
  w2.matchMedia = w2.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
  const carried = w.RC.save.newGame();
  carried.player.name = "Estate Save";
  carried.player.cash = 200000;
  carried.player.owned = [
    { propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "villa_fully", upgrades: [], upkeepOwed: 0, since: 0 }
  ];
  carried.player.residence = "shack";
  carried.player.property = "shack";
  carried.player.ownedProperty = "shack";
  w2.localStorage.setItem(saveKey, JSON.stringify(carried));
  require("./load")(w2);
  w2.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(500);
  const nav2 = Array.from(w2.document.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => b.textContent.trim() === "Properties");
  if (nav2) { nav2.dispatchEvent(new w2.MouseEvent("click", { bubbles: true })); await wait(300); }
  const rows2 = Array.from(w2.document.querySelectorAll(".row"));
  const row2 = (name, extra) => rows2.filter((r) => {
    const t = r.querySelector(".row-title");
    return !!t && t.textContent.indexOf(name) >= 0 && (!extra || extra.test(r.textContent || ""));
  })[0];
  const trailer2 = row2("Trailer", /Standard Houses/);
  const trailerShown = trailer2 ? (trailer2.textContent.match(/Buy ([$][\d,.]+m?)/) || [])[1] : null;
  expect("the estate page prints the trailer's own 5,000",
    trailerShown === "$5,000", trailer2 ? trailer2.textContent.slice(0, 100) : "no row");
  const villa2 = row2("Villa", /Owned/);
  expect("an owned house reads Owned and offers Move in",
    !!villa2 && /Owned/.test(villa2.textContent) && /Move in/.test(villa2.textContent) &&
      !/Buy/.test(villa2.textContent),
    villa2 ? villa2.textContent.slice(0, 120) : "no row");
  const shack2 = row2("Shack", /Owned/);
  expect("the house you live in offers no Move in",
    !!shack2 && /Owned/.test(shack2.textContent) && !/Move in/.test(shack2.textContent) &&
      !/Buy/.test(shack2.textContent),
    shack2 ? shack2.textContent.slice(0, 120) : "no row");
  const moveBtn = villa2 ? Array.from(villa2.querySelectorAll("button"))
    .find((b) => b.textContent.trim() === "Move in") : null;
  if (moveBtn) { moveBtn.dispatchEvent(new w2.MouseEvent("click", { bubbles: true })); await wait(500); }
  expect("Move in on an owned house changes the residence",
    w2.__rift.state.player.residence === "villa_fully",
    String(w2.__rift.state.player.residence));

  expect("no render errors", errors.length === 0, errors[0]);
  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " property checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
