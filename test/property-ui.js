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

  // The happiness bar is measured against the stack ceiling the recovery
  // suites buy, not the property's small figure: a full tank used to read as an
  // overflow even with nothing wrong.
  const happyMeter = $$(".meter").find((m) => /^Happy/.test((m.querySelector(".meter-label") || {}).textContent || ""));
  expect("the happiness bar is measured against the stack ceiling",
    !!happyMeter && /\/10000$/.test(happyMeter.querySelector(".meter-value").textContent.replace(/,/g, "")),
    happyMeter ? happyMeter.textContent : "no happiness meter");

  // One cap everywhere: the properties band used to print the property's own
  // comfort figure (200 for The Street) under the label "Happiness cap" while
  // the header measured the same bar against 10,000.
  const capStat = () => $$(".band-stats > div").find((d) =>
    /^Happiness cap$/.test(((d.querySelector(".muted.small") || {}).textContent || "").trim()));
  const capText = () => (capStat() && capStat().querySelector("strong").textContent.trim()) || "missing";
  const freshHappy = () => $$(".meter").find((m) => /^Happy/.test((m.querySelector(".meter-label") || {}).textContent || ""));
  const meterMax = () => ((freshHappy().querySelector(".meter-value") || {}).textContent || "").split("/")[1];

  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === label);
  expect("the side slider has a Properties tab", !!navItem("Properties"));
  click(navItem("Properties"));
  await wait(400);
  expect("Properties holds a Deed market panel", /Deed market/.test($("#rift-prop-page").textContent),
    ($("#rift-prop-page").textContent || "").replace(/\s+/g, " ").slice(0, 70));
  expect("Properties names the same happiness cap as the header",
    capText().replace(/,/g, "") === "10000" && meterMax() === "10000",
    capText() + " in the band, " + meterMax() + " in the header");
  expect("the market itself is not on the Properties page", !$("#rift-prop-page #rift-prop"));
  const opener = $("#rift-deed-link [data-open-market]");
  expect("the panel carries a button into the market", !!opener && /deed market/i.test(opener.textContent),
    opener ? opener.textContent.trim() : "missing");
  click(opener);
  await wait(450);
  expect("the button opens the deed market page", !!$("#rift-deed-page #rift-prop"));
  expect("the page title says Deed market", /Deed market/.test(($(".topbar h2") || {}).textContent || ""),
    (($(".topbar h2") || {}).textContent || "").trim());
  expect("it has four tabs", $$("#rift-prop-tabs [data-tab]").length === 4, $$("#rift-prop-tabs [data-tab]").length + " tabs");
  expect("the market is no longer under Properties", !$("#rift-prop-page #rift-prop"));

  // Buy a home through the app's own estate page.
  await act("grantCash");
  await act("buyProperty", { id: "trailer" });
  await act("refresh");
  click($('#rift-prop-tabs [data-tab="mine"]'));
  await wait(60);
  // ------------------------------------------------------------- fit out
  click($('#rift-prop-tabs [data-tab="fit"]'));
  await wait(80);
  const fitRow = $$("#rift-prop-list .row").find((r) => /Recovery suite/.test(r.textContent));
  expect("the Fit out tab offers the recovery suite", !!fitRow && /Level 0/.test(fitRow.textContent),
    fitRow ? fitRow.textContent.replace(/\s+/g, " ").slice(0, 80) : "missing");
  expect("it prices the upgrade", !!button("Fit out", fitRow) && /\$500k|\$500,000/.test(fitRow.textContent),
    fitRow ? fitRow.textContent.replace(/\s+/g, " ").slice(-60) : "missing");
  const fitCash = st().player.cash;
  click(button("Fit out", fitRow));
  await wait(420);
  expect("buying it raises the level", st().player.upgrades.suite === 1, String(st().player.upgrades.suite));
  expect("and charges the player", st().player.cash === fitCash - 500000,
    (fitCash - st().player.cash) + " charged");
  // A maxed ladder says so instead of offering a dead button.
  st().player.upgrades.suite = 20;
  await act("refresh");
  click($('#rift-prop-tabs [data-tab="fit"]'));
  await wait(80);
  const maxedRow = $$("#rift-prop-list .row").find((r) => /Recovery suite/.test(r.textContent));
  expect("a maxed suite shows level 20 of 20", !!maxedRow && /Level 20 \/ 20/.test(maxedRow.textContent),
    maxedRow ? maxedRow.textContent.replace(/\s+/g, " ").slice(0, 80) : "missing");
  expect("and offers no further level", !!maxedRow && /Fully fitted/.test(maxedRow.textContent) && !button("Fit out", maxedRow),
    maxedRow ? maxedRow.textContent.replace(/\s+/g, " ").slice(-80) : "missing");
  st().player.upgrades.suite = 1;
  await act("refresh");
  // A suite lifts the one cap, and the header follows it.
  expect("a fitted suite lifts the frame the header measures against",
    meterMax() === "11000", meterMax() + " in the header");
  click($('#rift-prop-tabs [data-tab="mine"]'));
  await wait(80);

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

  // Every deed on the shelf carries a Move in button beside Buy, but only a
  // property you already own can be moved into.
  const boughtDeed = st().deeds[st().deeds.length - 1];
  st().deedSales.push({
    id: "ds_test_own", propId: boughtDeed.propId, price: 12345, sellerName: "Test Seller",
    mine: false, deedId: null, createdAt: Date.now(), sellsAt: Date.now() + 3600000
  });
  w.dispatchEvent(new w.Event("visibilitychange"));   // the app's own refetch
  await wait(600);
  click($('#rift-prop-tabs [data-tab="sale"]'));
  await wait(80);
  const saleRows = $$("#rift-prop-list .row");
  const moveInOf = (row) => row && Array.from(row.querySelectorAll("button")).find((b) => b.textContent.trim() === "Move in");
  expect("every deed for sale has a Move in button next to Buy",
    saleRows.length > 0 && saleRows.every((r) => !!moveInOf(r)),
    saleRows.filter((r) => !!moveInOf(r)).length + "/" + saleRows.length);
  const foreignRow = saleRows.find((r) => r.querySelector("[data-act='buyDeed']") && !r.querySelector('[data-deed="' + boughtDeed.id + '"]'));
  const foreignMove = moveInOf(foreignRow || saleRows.find((r) => !r.querySelector('[data-deed="' + boughtDeed.id + '"]')));
  expect("Move in is disabled for a property you do not own", !!foreignMove && foreignMove.disabled,
    foreignMove ? (foreignMove.disabled ? "disabled" : "ENABLED") : "no button");
  const ownedRow = saleRows.find((r) => r.querySelector('[data-deed="' + boughtDeed.id + '"]'));
  const ownedMove = moveInOf(ownedRow);
  expect("Move in is enabled for a deed you own", !!ownedMove && !ownedMove.disabled,
    ownedMove ? (ownedMove.disabled ? "disabled" : "enabled") : "no row for " + boughtDeed.propId);
  click(ownedMove);
  await wait(250);
  expect("Move in moves you into the deed you own", st().player.homeDeed === boughtDeed.id,
    st().player.homeDeed + " vs " + boughtDeed.id);
  const movedRow = $$("#rift-prop-list .row").find((r) => /Test Seller/.test(r.textContent));
  const movedBtn = moveInOf(movedRow);
  expect("once you live there Move in is disabled again", !!movedBtn && movedBtn.disabled,
    movedBtn ? (movedBtn.disabled ? "disabled" : "ENABLED") : "no row");
  st().deedSales = st().deedSales.filter((l) => l.id !== "ds_test_own");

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

  // The market belongs to its own page, not to every page.
  click(navItem("Crimes"));
  await wait(300);
  expect("the market leaves with the page", !$("#rift-prop"));
  click(navItem("Properties"));
  await wait(400);
  expect("Properties still offers the Deed market", !!$("#rift-deed-link [data-open-market]") && !$("#rift-prop"));
  click($("#rift-deed-link [data-open-market]"));
  await wait(400);
  expect("it opens again from Properties", !!$("#rift-deed-page #rift-prop"));
  click($('#rift-deed-page [data-back="property"]'));
  await wait(400);
  expect("the back button returns to Properties", !!$("#rift-deed-link") && !$("#rift-prop"));

  // The estate agent sells deeds only — no hourly rent and no Rent button.
  click(navItem("Properties"));
  await wait(350);
  const labels = Array.from(doc.querySelectorAll("button")).map((b) => b.textContent.trim());
  expect("the agent page offers Buy and never Rent", labels.includes("Buy") && !labels.includes("Rent"),
    labels.filter((l) => /^(Buy|Rent)$/.test(l)).join(",") || "no buttons");
  const streetRow = $$(".row").find((r) => /The Street/.test(r.textContent));
  expect("the street is not for sale: no price and no Buy button",
    !!streetRow && !/Buy/.test(streetRow.textContent) && !Array.from(streetRow.querySelectorAll("button")).length,
    streetRow ? streetRow.textContent.replace(/\s+/g, " ").slice(0, 90) : "no row");
  // Issue #46: a listing's own figure is comfort and nothing else; the one
  // cap is printed once, on the band above the list.
  const streetSpans = Array.from(streetRow.querySelectorAll(".row-meta > span"));
  const comfortLine = streetSpans.find((s) => /^Comfort 200$/.test(s.textContent.trim()));
  const oldCapLine = streetSpans.find((s) => /^Happiness 200$/.test(s.textContent.trim()));
  expect("a listing sells comfort and does not repeat the cap",
    !!comfortLine && !!oldCapLine && oldCapLine.style.display === "none" &&
      !streetSpans.some((s) => /happiness cap/i.test(s.textContent)),
    comfortLine ? comfortLine.textContent : streetRow.textContent.replace(/\s+/g, " ").slice(0, 100));
  expect("the agent page drops the hourly rent line", !/Rent is charged by the hour/.test(doc.body.textContent) &&
    /rent happens between players/.test(doc.body.textContent), "agent copy updated");

  // The page's closing paragraph used to name the old 200 while every other
  // figure on it read 10,000. It now reads from the same ceiling.
  const proseLine = $$("#rift-prop-list *").concat($$(".content *"))
    .map((e) => (e.children.length === 0 ? e.textContent : ""))
    .find((t) => /Your happiness ceiling is now/.test(t));
  const liveCap = Math.round(w.__rift.upgrades.ceiling()).toLocaleString("en-US");
  expect("the closing paragraph names the same cap as the header",
    !!proseLine && proseLine.indexOf("now " + liveCap + ".") !== -1,
    (proseLine || "no line found") + " (cap " + liveCap + ")");
  expect("no copy still claims the old ceiling of 200",
    liveCap === "200" || !/ceiling is now 200\./.test(doc.body.textContent));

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
  click($("#rift-deed-link [data-open-market]"));
  await wait(400);
  const sum = $("#rift-prop-sum").textContent;
  expect("the summary reports deeds and portfolio value", /Deeds/.test(sum) && /Portfolio value/.test(sum), sum.replace(/\s+/g, " ").slice(0, 80));
  expect("the summary shows weekly rent in and out", /Rent in/.test(sum) && /Rent out/.test(sum), sum.replace(/\s+/g, " ").slice(0, 120));

  // Items: a drug the player cannot use any more stops the Take button.
  await act("grantCash");
  await act("buy", { id: "xanax", qty: 2, source: "shop" });
  w.dispatchEvent(new w.Event("visibilitychange"));   // the app's own refetch
  await wait(600);
  click(navItem("Items"));
  await wait(300);
  st().player.energy = 1500;
  st().player.happiness = w.__rift.upgrades.ceiling();
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(600);
  const pillRow = () => $$(".row").find((r) => /Xanax/.test(r.textContent));
  const pillBtn = () => {
    const row = pillRow();
    return row && Array.from(row.querySelectorAll("button"))
      .find((b) => /^(Max cap hit|Take|Use)$/.test(b.textContent.trim()));
  };
  expect("the pill row is on the Items page", !!pillRow(), pillRow() ? "listed" : "missing");
  expect("a pill at both caps says Max cap hit on the button",
    !!pillBtn() && pillBtn().textContent.trim() === "Max cap hit",
    pillBtn() ? pillBtn().textContent.trim() : "no button");
  const pillsBefore = (st().player.inventory.find((i) => i.id === "xanax") || {}).qty;
  if (pillBtn()) { click(pillBtn()); await wait(200); }
  const toasts = $$(".toast").map((n) => n.textContent.trim());
  expect("tapping it notifies Max cap hit", toasts.some((x) => /Max cap hit/.test(x)),
    toasts.join(" | ") || "no toast");
  expect("and the pill is not eaten",
    (st().player.inventory.find((i) => i.id === "xanax") || {}).qty === pillsBefore,
    pillsBefore + " -> " + (st().player.inventory.find((i) => i.id === "xanax") || {}).qty);
  st().player.energy = 0;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(600);
  expect("with energy room the button is Take again",
    !!pillBtn() && pillBtn().textContent.trim() === "Take",
    pillBtn() ? pillBtn().textContent.trim() : "no button");

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " portfolio UI checks passed");
  process.exit(failed ? 1 : 0);
})();
