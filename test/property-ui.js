/* The portfolio drawer: it has to mount, survive React re-renders, and drive
   the property actions through the same API the rest of the UI uses. */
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
w.matchMedia = w.matchMedia || function () { return { matches: false, addListener() {}, removeListener() {} }; };
w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const doc = w.document;
const st = () => w.__rift.state;
const $ = (sel) => doc.querySelector(sel);
const $$ = (sel) => Array.from(doc.querySelectorAll(sel));
const click = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
const button = (text, scope) =>
  (scope || doc).querySelectorAll("button").length &&
  Array.from((scope || doc).querySelectorAll("button")).find((b) => b.textContent.trim().indexOf(text) === 0);
const results = [];
function expect(label, cond, extra) { results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : "")); }

(async () => {
  await wait(350);

  // The portfolio is a page now: nothing floats over the front door.
  expect("there is no floating property button", !$("#rift-prop-open"));

  // Start a character so the app has a state to show.
  const nameInput = $("#street-name");
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameInput, "Vex Marlow");
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  $("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === label);
  expect("the side slider has a Properties tab", !!navItem("Properties"));
  click(navItem("Properties"));
  await wait(400);
  expect("the market mounts inside the Properties tab", !!$("#rift-prop-page #rift-prop"));
  expect("it has three tabs", $$("#rift-prop-tabs [data-tab]").length === 3, $$("#rift-prop-tabs [data-tab]").length + " tabs");

  // Buy a home through the app's own estate page.
  await act("grantCash");
  await act("buyProperty", { id: "trailer" });
  await act("refresh");
  click($('#rift-prop-tabs [data-tab="mine"]'));
  await wait(60);
  const mineRow = $$("#rift-prop-list .row").find((r) => /Trailer Park/.test(r.textContent));
  expect("the deed appears in the portfolio", !!mineRow, mineRow ? "listed" : "missing");
  expect("the row compares agent price with resale", /Agent sells/.test(mineRow.textContent) && /resale now/.test(mineRow.textContent),
    (mineRow.textContent.match(/Agent sells[^·]*·[^·]*/) || [""])[0].trim());

  // Live here, so it cannot be listed yet.
  expect("your home is not offered for sale", !Array.from(mineRow.querySelectorAll("button")).some((b) => b.textContent === "List for sale"));

  // Buy a second deed to trade, from another player.
  const saleListing = st().deedSales.find((l) => !l.mine);
  click($('#rift-prop-tabs [data-tab="sale"]'));
  await wait(60);
  const saleRow = $$("#rift-prop-list .row").find((r) => r.querySelector("[data-act='buyDeed']"));
  const deedsBefore = st().deeds.length;
  click(saleRow.querySelector("[data-act='buyDeed']"));
  await wait(250);
  expect("buying from the For sale tab adds a deed", st().deeds.length === deedsBefore + 1,
    deedsBefore + " -> " + st().deeds.length);
  expect("the listing you bought leaves the market", !st().deedSales.some((l) => l.id === saleListing.id));

  // List that deed for sale through the drawer.
  click($('#rift-prop-tabs [data-tab="mine"]'));
  await wait(60);
  const spare = st().deeds.find((d) => d.id !== st().player.homeDeed);
  const spareRow = $$("#rift-prop-list .row").find((r) => r.getAttribute("data-x") === spare.id) ||
    $$("#rift-prop-list .row").find((r) => r.querySelector('[data-deed="' + spare.id + '"]'));
  const priceInput = spareRow.querySelector('[data-field="sale"]');
  setValue.call(priceInput, String(Math.round(st().propertyMarket[spare.propId].p)));
  click(Array.from(spareRow.querySelectorAll("button")).find((b) => b.textContent === "List for sale"));
  await wait(250);
  expect("listing from the drawer works", st().deedSales.some((l) => l.mine && l.deedId === spare.id),
    st().deedSales.filter((l) => l.mine).length + " of yours listed");

  // Offer it for rent instead.
  click($$("#rift-prop-tabs [data-tab='mine']")[0]);
  await wait(60);
  const listedDeed = st().deeds.find((d) => d.id === spare.id);
  const row2 = $$("#rift-prop-list .row").find((r) =>
    r.querySelector('[data-listing="' + listedDeed.listed.listingId + '"]'));
  expect("a listed deed shows a cancel button instead of a price box", !!row2, listedDeed.listed.kind);
  const cancelBtn = Array.from(row2.querySelectorAll("button")).find((b) => b.textContent === "Cancel listing");
  click(cancelBtn);
  await wait(250);
  const row3 = $$("#rift-prop-list .row").find((r) => r.querySelector('[data-deed="' + spare.id + '"]'));
  const sellNow = Array.from(row3.querySelectorAll("button")).find((b) => /^Sell now/.test(b.textContent));
  expect("a spare deed offers Sell now at the buyback price", !!sellNow && /Sell now · \$/.test(sellNow.textContent),
    sellNow ? sellNow.textContent : "missing");
  click(Array.from(row3.querySelectorAll("button")).find((b) => b.textContent === "Offer for rent"));
  await wait(250);
  expect("offering a deed for rent works", st().deedRents.some((l) => l.mine && l.deedId === spare.id),
    JSON.stringify(st().deeds.find((d) => d.id === spare.id).listed));

  // Rent a place from another player. The seeded listings can be any property
  // type, so top the balance up first: a villa's first week is not pocket change.
  await act("grantCash");
  click($$("#rift-prop-tabs [data-tab='rent']")[0]);
  await wait(60);
  const rentRow = $$("#rift-prop-list .row").find((r) => r.querySelector("[data-act='rentDeed']"));
  click(rentRow.querySelector("[data-act='rentDeed']"));
  await wait(250);
  expect("renting from the For rent tab works", !!st().player.rentedDeed,
    st().player.rentedDeed ? st().player.rentedDeed.landlord : "no tenancy");

  // The market belongs to the Properties tab, not to every page.
  click(navItem("Crimes"));
  await wait(300);
  expect("the market leaves with the tab", !$("#rift-prop"));
  click(navItem("Properties"));
  await wait(400);
  expect("it comes back with the Properties tab", !!$("#rift-prop-page #rift-prop"));

  // The estate agent sells deeds only — no hourly rent and no Rent button.
  click(navItem("Properties"));
  await wait(350);
  const labels = Array.from(doc.querySelectorAll("button")).map((b) => b.textContent.trim());
  expect("the agent page offers Buy and never Rent", labels.includes("Buy") && !labels.includes("Rent"),
    labels.filter((l) => /^(Buy|Rent)$/.test(l)).join(",") || "no buttons");
  expect("the agent page drops the hourly rent line", !/Rent is charged by the hour/.test(doc.body.textContent) &&
    /rent happens between players/.test(doc.body.textContent), "agent copy updated");

  // Deeds are not one-per-type: money is the only limit. The trailer row is
  // still buyable while you live in a trailer, and buying again adds a deed.
  await act("grantCash");
  await act("buyProperty", { id: "trailer" });
  await act("refresh");
  await wait(200);
  const trailerRow = $$(".row").find((r) => /Trailer Park/.test(r.textContent) && r.querySelector("button"));
  const trailerBuy = trailerRow && Array.from(trailerRow.querySelectorAll("button")).find((b) => b.textContent.trim() === "Buy");
  expect("you own a trailer to test with", st().player.ownedProperty === "trailer", String(st().player.ownedProperty));
  expect("a property you already own is still for sale to you", !!trailerBuy && !trailerBuy.disabled,
    trailerBuy ? (trailerBuy.disabled ? "disabled" : "enabled") : "no Buy button");
  const trailersBefore = st().deeds.filter((d) => d.propId === "trailer").length;
  if (trailerBuy && !trailerBuy.disabled) { click(trailerBuy); await wait(300); }
  expect("you can buy a second copy of the same property",
    st().deeds.filter((d) => d.propId === "trailer").length === trailersBefore + 1,
    trailersBefore + " -> " + st().deeds.filter((d) => d.propId === "trailer").length);

  // Summary numbers reflect the holdings.
  const sum = $("#rift-prop-sum").textContent;
  expect("the summary reports deeds and portfolio value", /Deeds/.test(sum) && /Portfolio value/.test(sum), sum.replace(/\s+/g, " ").slice(0, 80));
  expect("the summary shows weekly rent in and out", /Rent in/.test(sum) && /Rent out/.test(sum), sum.replace(/\s+/g, " ").slice(0, 120));

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " portfolio UI checks passed");
  process.exit(failed ? 1 : 0);
})();
