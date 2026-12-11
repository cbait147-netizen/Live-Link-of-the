/* M28: the player id and the lease. This file checks the id a save is born
   with, the lift of a v3 save, the rent paid up front, the closed door after
   acceptance, the 100-day ceiling, the 03:30 end, the locked vault, Torn's
   happy cut, and a lease whose two sides are both player ids. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
w.scrollTo = () => {};

require("./load")(w);

const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const save = () => w.RC.save;
const rentals = () => w.RC.rentals;
const day = w.RC.util.DAY;

function refuses(fn) {
  try { fn(); return null; } catch (e) { return e; }
}

(async () => {
  // ---- the id -----------------------------------------------------------
  const a = save().newGame();
  expect("a new game is born with an id", typeof a.player.id === "string" && a.player.id.length >= 8,
    String(a.player.id));
  const b = save().newGame();
  expect("two games do not share one id", a.player.id !== b.player.id, a.player.id + " / " + b.player.id);

  save().save(a);
  const back = save().load();
  expect("the id survives a save and a load", !!back && back.player.id === a.player.id,
    back && String(back.player.id));

  const old = save().migrate({ saveVersion: 3, player: { name: "Old Save" } });
  expect("a v3 save without an id gets one and moves to the current version",
    typeof old.player.id === "string" && old.player.id.length >= 8 &&
      old.saveVersion === save().SAVE_VERSION,
    String(old.player.id) + ", v" + old.saveVersion);
  const kept = save().migrate({ saveVersion: 3, player: { name: "Kept", id: "held-id" } });
  expect("a save that already has an id keeps it", kept.player.id === "held-id", kept.player.id);

  // ---- the rent, paid once, up front -------------------------------------
  const t = save().newGame();
  t.player.cash = 200000;
  const c = rentals().rentFromBot(t, { propertyId: "villa_fully", price: 50000, days: 10, upgrades: ["garage", "vault"] });
  expect("the tenant pays the whole price at once", t.player.cash === 150000, "$" + t.player.cash);
  expect("the bot landlord is an id like any player's",
    c.landlordId === rentals().BOT_LANDLORD && c.tenantId === t.player.id,
    c.landlordId + " -> " + c.tenantId);
  expect("the offer is gone once it is accepted",
    t.rental.offers.length === 0 && rentals().contractsOf(t).length === 1);
  expect("the contract carries the eight agreed fields",
    Object.keys(c).sort().join(",") === "endsAt,id,landlordId,price,propertyId,startAt,tenantId,upgrades",
    Object.keys(c).join(", "));
  expect("the landlord's upgrades are on the contract", c.upgrades.join(",") === "garage,vault", c.upgrades.join(","));
  expect("the accepted contract cannot be edited", Object.isFrozen(c), "frozen");

  // ---- no change, no early exit -----------------------------------------
  const noCancel = refuses(() => rentals().cancel(t));
  const noAmend = refuses(() => rentals().amend(t));
  const noEarly = refuses(() => rentals().end(t, Date.now()));
  expect("neither side can cancel the lease", !!noCancel && noCancel.name === "Fail", noCancel && noCancel.message);
  expect("neither side can change the lease", !!noAmend && noAmend.name === "Fail", noAmend && noAmend.message);
  expect("the lease cannot end before its day", !!noEarly && noEarly.name === "Fail", noEarly && noEarly.message);

  // ---- the term ----------------------------------------------------------
  const long = refuses(() => rentals().offer(t, { propertyId: "castle", price: 1000, days: 101, landlordId: "player-two" }));
  const none = refuses(() => rentals().offer(t, { propertyId: "castle", price: 1000, days: 0, landlordId: "player-two" }));
  expect("a lease of more than 100 days is refused", !!long && /100 days/.test(long.message), long && long.message);
  expect("a lease of no days is refused", !!none && none.name === "Fail", none && none.message);
  const edge = save().newGame();
  edge.player.cash = 5000;
  const hundred = rentals().rentFromBot(edge, { propertyId: "trailer", price: 1000, days: 100 });
  expect("100 days is allowed", new Date(hundred.endsAt) - hundred.startAt >= 100 * day &&
    new Date(hundred.endsAt) - hundred.startAt < 101 * day,
    ((new Date(hundred.endsAt) - hundred.startAt) / day).toFixed(2) + " days");

  const ends = new Date(c.endsAt);
  expect("every lease ends at 03:30, game time", ends.getUTCHours() === 3 && ends.getUTCMinutes() === 30,
    ends.getUTCHours() + ":" + ends.getUTCMinutes());
  expect("the end is after the days that were paid for", c.endsAt >= c.startAt + 10 * day,
    ((c.endsAt - c.startAt) / day).toFixed(2) + " days");

  // ---- the vault ---------------------------------------------------------
  expect("the vault is locked for the tenant", rentals().vaultLocked(t) === true, "locked");
  expect("and open for anyone who is not the tenant",
    rentals().vaultLocked(t, c.landlordId) === false, "open");
  expect("the one vault check refuses the tenant",
    rentals().canUseVault(t, t.player.id) === false, String(rentals().canUseVault(t, t.player.id)));
  expect("the one vault check lets the landlord in",
    rentals().canUseVault(t, c.landlordId) === true, String(rentals().canUseVault(t, c.landlordId)));
  expect("the check names the leased house and opens on any other",
    rentals().canUseVault(t, t.player.id, "villa_fully") === false &&
      rentals().canUseVault(t, t.player.id, "shack") === true, "villa_fully / shack");

  // ---- the happy cut -----------------------------------------------------
  // The upgraded villa: cost 2,404,000, 800 happy, 350 upkeep. Below a tenth of
  // cost the happy is whole.
  t.rental.arrears[c.id] = 240400;
  expect("arrears at a tenth of the cost leave the happy alone", rentals().happyOf(t) === 800,
    rentals().happyOf(t));
  t.rental.arrears[c.id] = 400000;
  expect("past a tenth, Torn's formula cuts the happy",
    rentals().happyOf(t) === Math.round(800 - 800 * ((400000 - 240400) / 2404000 * 2.5)),
    rentals().happyOf(t) + " of 800");
  t.rental.arrears[c.id] = 5000000;
  expect("the cut never goes below zero happy", rentals().happyOf(t) === 0, rentals().happyOf(t));

  // ---- the leased house is the tenant's home ------------------------------
  t.rental.arrears[c.id] = 0;
  expect("the leased house becomes the tenant's residence",
    w.RC.property.residenceId(t) === "villa_fully", w.RC.property.residenceId(t));
  expect("the tenant's bar is the leased house's happy, not the owned shack's",
    w.RC.clock.comfort(t) === 800, w.RC.clock.comfort(t));
  t.rental.arrears[c.id] = 400000;
  expect("the clock reads the lease's own happy cut",
    w.RC.clock.comfort(t) === rentals().happyOf(t) && w.RC.clock.comfort(t) < 800,
    w.RC.clock.comfort(t) + " = " + rentals().happyOf(t));
  t.rental.arrears[c.id] = 0;

  // ---- the day's upkeep, never a daily rent ------------------------------
  t.player.cash = 100000;
  t.rental.chargedDay = 0;
  const charged = rentals().chargeUpkeep(t, 0, Date.now());
  expect("a day in the leased house costs the house's upkeep, not the rent",
    charged === 350 && t.player.cash === 99650, "$" + charged + ", cash $" + t.player.cash);
  expect("a second charge on the same day takes nothing",
    rentals().chargeUpkeep(t, 0, Date.now()) === 0 && t.player.cash === 99650, "$" + t.player.cash);

  // ---- arrears at the end become a debt ----------------------------------
  t.rental.arrears[c.id] = 5000;
  const done = rentals().end(t, c.endsAt);
  expect("the lease ends at 03:30 and stops",
    !!done && rentals().contractsOf(t).length === 0, String(rentals().contractsOf(t).length));
  expect("what is still owed at the end becomes a debt on the tenant",
    t.rental.debts.length === 1 && t.rental.debts[0].amount === 5000 &&
      t.rental.debts[0].tenantId === t.player.id,
    JSON.stringify(t.rental.debts[0]));
  expect("the vault opens when the lease is over", rentals().vaultLocked(t) === false, "open");
  expect("the one vault check opens when the lease is over",
    rentals().canUseVault(t, t.player.id) === true, String(rentals().canUseVault(t, t.player.id)));

  // ---- two player ids on one contract ------------------------------------
  const u = save().newGame();
  u.player.cash = 10000;
  const o = rentals().offer(u, { propertyId: "apartment", price: 4000, days: 7, landlordId: "player-two" });
  const both = rentals().accept(u, o.id, u.player.id);
  expect("a lease is valid when both sides are player ids",
    both.landlordId === "player-two" && both.tenantId === u.player.id && u.player.cash === 6000,
    both.landlordId + " -> " + both.tenantId + ", $" + u.player.cash);

  // ---- the player as landlord --------------------------------------------
  const v = save().newGame();
  v.player.owned = [
    { propertyId: "shack", upgrades: [], upkeepOwed: 0, since: 0 },
    { propertyId: "villa_fully", upgrades: [], upkeepOwed: 0, since: 0 }
  ];
  v.player.residence = "shack";
  v.player.property = "shack";
  v.player.ownedProperty = "shack";
  v.player.cash = 0;
  const letOut = rentals().rentToBot(v, { propertyId: "villa_fully", price: 30000, days: 30 });
  expect("the player can let a second house to a bot",
    letOut.landlordId === v.player.id && letOut.tenantId === rentals().BOT_TENANT && v.player.cash === 30000,
    letOut.tenantId + ", $" + v.player.cash);
  expect("a bot tenant's upkeep is not the player's bill",
    rentals().chargeUpkeep(v, 0, Date.now()) === 0 && v.player.cash === 30000, "$" + v.player.cash);
  const wrongHouse = refuses(() => rentals().rentToBot(v, { propertyId: "shack", price: 100, days: 3 }));
  expect("a player cannot let the house they live in", !!wrongHouse && /live in/.test(wrongHouse.message),
    wrongHouse && wrongHouse.message);
  const notOwned = refuses(() => rentals().rentToBot(v, { propertyId: "castle", price: 100, days: 3 }));
  expect("a player cannot let a house they do not own", !!notOwned && /do not own/.test(notOwned.message),
    notOwned && notOwned.message);

  // ---- its own keys only -------------------------------------------------
  const deedNames = ["deeds", "deedSales", "deedRents", "propertyMarket", "propertyCatalog"];
  expect("the lease reads and writes no deed name",
    deedNames.every((k) => v[k] === undefined) &&
      ["homeDeed", "rentedDeed", "rentAcc"].every((k) => v.player[k] === undefined),
    Object.keys(v.rental).join(", "));

  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " rental checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("crashed", e); process.exit(2); });
