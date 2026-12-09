/* Industry: a food cart a level 1 player can found, and ten sectors above it,
   each one settling once a game day out of its own working capital. The numbers here are asserted
   against the shim's own maths, not a snapshot, so a change to a margin, a wage
   bill or a founding price shows up as a difference. */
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
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 24 * 3600000;
const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const doc = w.document;
const st = () => w.__rift.state;
const A = () => w.__rift.industry;
const co = () => (st().industry && st().industry.companies) || [];
const cash = () => st().player.cash;
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const near = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1 : tol);
const results = [];
const expect = (label, cond, extra) => results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const navigateTo = (name) => {
  const b = Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((x) => x.textContent.trim() === name);
  if (b) b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
};
const click = (el) => el && el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));

(async () => {
  w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(400);

  const nameInput = doc.querySelector("#street-name");
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameInput, "Vex Marlow");
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(600);

  // Hold the city's news still for the arithmetic below: the news is meant to
  // move demand, so a live story would make the sector's own figures random.
  A().news();
  st().industry.news = [];

  // ------------------------------------------------------------- the ladder
  const sectors = A().list;
  expect("the starter cart and ten trades are on the ladder", sectors.length === 11, sectors.length + " sectors");
  expect("every founding price is dearer than the last",
    sectors.every((s, i) => i === 0 || s.cost > sectors[i - 1].cost),
    sectors.map((s) => s.cost).join(", "));
  expect("every sector wants a bigger name than the last",
    sectors.every((s, i) => i === 0 || s.level > sectors[i - 1].level),
    sectors.map((s) => s.level).join(", "));
  expect("a level 1 player has a food cart to found at $2,000",
    sectors[0].id === "cart" && sectors[0].cost === 2000 && sectors[0].level === 1,
    sectors[0].name + " " + money(sectors[0].cost) + " at level " + sectors[0].level);
  expect("the ten trades still start with a corner shop at $250,000 on level 3",
    sectors[1].id === "retail" && sectors[1].cost === 250000 && sectors[1].level === 3,
    sectors[1].name);
  expect("and end with a launch yard at $60,000,000 on level 27",
    sectors[10].id === "launch" && sectors[10].cost === 60000000 && sectors[10].level === 27,
    sectors[10].name);
  expect("no save starts with a company", co().length === 0, co().length + " companies");

  // The plan's figures: net a day climbs from $11,000 to $1,350,000 and the
  // payback gets longer as the trade gets dearer.
  const defaults = sectors.map((s) => s.units * (s.price - s.input) - s.staff * s.wage - s.overhead);
  expect("the food cart clears about $90 a day at its defaults", near(defaults[0], 90, 20), money(defaults[0]));
  expect("the corner shop clears $11,000 a day at its defaults", defaults[1] === 11000, money(defaults[1]));
  expect("the launch yard clears $1,350,000 a day at its defaults", defaults[10] === 1350000, money(defaults[10]));
  expect("a dearer plant takes longer to pay itself back",
    sectors.every((s, i) => i === 0 || Math.round(s.cost / defaults[i]) >= Math.round(sectors[i - 1].cost / defaults[i - 1])),
    sectors.map((s, i) => Math.round(s.cost / defaults[i])).join(", "));

  // A fresh save starts on $2,500 and the cart now costs $2,000, so the first
  // row a new player opens in SECTORS must be a working Found button.
  expect("a fresh save starts with $2,500", cash() === 2500, money(cash()));
  navigateTo("Industry");
  await wait(400);
  const earlyTab = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]")).find((b) => b.getAttribute("data-tab") === "sectors");
  click(earlyTab);
  await wait(250);
  const earlyRows = Array.from(doc.querySelectorAll("#rift-industry .ind-sec"));
  const earlyFound = earlyRows[0] && earlyRows[0].querySelector('[data-act="industryFound"]');
  expect("the cart row gives a $2,500 player a Found button, not a price lock",
    !!earlyFound && !/Needs \$/.test(earlyRows[0].textContent),
    earlyRows[0] && earlyRows[0].textContent.replace(/\s+/g, " ").slice(-60));
  click(earlyFound);
  await wait(250);
  // Cash spent here has to reach the app's own wallet, header chip and Home hero
  // at once. Those read the app state, which only refetches on a tab switch or
  // its 12-second poll, so the Industry runner has to nudge it like every other
  // shim page. Without that the panel repaints and the wallet lags up to 12s.
  let nudges = 0;
  const onNudge = () => { nudges += 1; };
  w.addEventListener("visibilitychange", onNudge);
  click(doc.querySelector('[data-modal-act="found"]'));
  await wait(500);
  w.removeEventListener("visibilitychange", onNudge);
  expect("founding nudges the app so the wallet repaints without waiting for the poll",
    nudges >= 1, nudges + " visibilitychange event(s)");
  expect("and founding from that row opens the cart with its $200 float",
    co().length === 1 && co()[0].sector === "cart" && co()[0].cash === 200 && co()[0].days === 0,
    co()[0] && co()[0].name + " with " + money(co()[0].cash));
  const earlySale = await act("industrySell", { id: co()[0].id });
  expect("the first cart sells again so the rest of the run starts clean",
    !earlySale.error && co().length === 0, earlySale.error);
  // Leave the page on its default tab for the rest of the run.
  click(Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]")).find((b) => b.getAttribute("data-tab") === "mine"));
  await wait(200);
  navigateTo("Home");
  await wait(250);

  // ------------------------------------------------------------- founding
  await act("grantCash");

  // A level 1 player: the cart is the one thing open, and it runs on the same
  // clock, the same buyer desk and the same settlement as everything above it.
  const cashAtLevel1 = cash();
  let r = await act("industryFound", { sector: "cart", name: "Vex Cart" });
  const cart = co()[0];
  expect("a level 1 player can found the food cart", !r.error && !!cart && cart.sector === "cart" && cart.level === 1,
    r.error || (cart && cart.name + " at level " + cart.level));
  expect("the cart takes $2,000 and opens with a day's float",
    cash() === cashAtLevel1 - 2000 && !!cart && cart.cash === 200,
    money(cashAtLevel1 - cash()) + " spent, " + money(cart && cart.cash) + " in the account");
  // The first day used to wait a full 24 real hours, so a cart that cost 80% of
  // a new player's money showed +$0 until tomorrow. The founding day is wound
  // short, and every day after it is on the normal clock.
  const firstDue = cart.lastDay + DAY - Date.now();
  expect("the founding day falls due within a minute",
    firstDue > 0 && firstDue <= 60000,
    Math.round(firstDue / 1000) + " seconds after founding");
  expect("the page counts that first day down, not a whole day",
    A().nextDay(cart) > 0 && A().nextDay(cart) <= 60000, A().nextDay(cart) + " ms on the clock");
  const cartDay = A().day(cart);
  expect("the cart clears about $90 a day on the same settlement maths", near(cartDay.net, 90, 40),
    money(cartDay.net) + " on " + Math.round(cartDay.units) + " units");
  expect("it takes orders from the same buyer desk", cart.offers.length >= 1 && cart.offers.length <= 3,
    cart.offers.length + " offers");
  cart.lastDay -= DAY;
  A().settle();
  expect("and it banks a day on the same clock", cart.days === 1 && cart.history.length === 1,
    cart.days + " days, " + cart.history.length + " on the ledger");
  r = await act("industrySell", { id: cart.id });
  expect("the cart sells through the agent like any company", !r.error && co().length === 0, r.error);

  r = await act("industryFound", { sector: "retail" });
  expect("a company needs the sector's level", !!r.error && /needs level 3/.test(r.error) && co().length === 0, r.error);
  await act("grantLevel");
  await act("grantLevel");
  expect("two levels make three", st().player.level === 3, "level " + st().player.level);

  r = await act("industryFound", { sector: "launch" });
  expect("the launch yard is shut until level 27", !!r.error && /level 27/.test(r.error), r.error);

  const cashBefore = cash();
  const worthBefore = w.__rift.netWorth();
  r = await act("industryFound", { sector: "retail" });
  const c = co()[0];
  expect("founding takes the price out of your pocket", !r.error && cash() === cashBefore - 250000,
    r.error || money(cashBefore - cash()));
  expect("and gives you a running company", !!c && c.name === "Marlow Provisions" && c.status === "running" && c.level === 1,
    c && c.name + " " + c.status);
  expect("the company opens with working capital", !!c && c.cash === 25000, c && money(c.cash));
  expect("a company is worth three quarters of its book in net worth",
    near(w.__rift.netWorth(), worthBefore - 250000 + 250000 * 0.75 + 25000, 2),
    money(w.__rift.netWorth() - worthBefore));

  r = await act("industryFound", { sector: "retail" });
  expect("one sector cannot be founded twice", !!r.error && /already run/.test(r.error), r.error);
  await act("grantLevel");
  await act("grantLevel");
  r = await act("industryFound", { sector: "courier" });
  expect("the company cap holds you at one until level 15", st().player.level === 5 && !!r.error && /companies at this level/.test(r.error), r.error);
  expect("and the cap climbs with the name", A().max() === 1, "max " + A().max());

  // ------------------------------------------------------------- the day
  const day = A().day(c);
  expect("the day's projection is the sector's default take", near(day.net, 11000, 400),
    money(day.net) + " at index " + day.index.toFixed(3));
  expect("it makes what it can sell", near(day.units, 4400, 1), day.units + " units");
  expect("wages and materials and the site add up to the day's costs",
    near(day.cost, day.inputs + day.wages + day.overhead, 1) && near(day.revenue - day.cost, day.net, 1),
    money(day.cost));

  const cashAtCompany = c.cash;
  c.lastDay -= 3 * DAY;
  A().settle();
  expect("three days behind settle in one go", c.history.length === 3 && c.days === 3, c.days + " days");
  expect("the company account takes the takings", near(c.cash, cashAtCompany + 3 * day.net, 1200),
    money(c.cash - cashAtCompany));
  expect("the ledger holds the last day", c.history[0].net > 0 && typeof c.history[0].revenue === "number",
    JSON.stringify(c.history[0]));

  // ------------------------------------------------------------- the settlement card
  // Three days settled in one go, so the first card counts them up rather
  // than opening three of them. Issue #46: the card opens over the page the
  // player is on and never sends them to Industry, so the test stands on Home.
  navigateTo("Home");
  await wait(1300);
  const settleCard = doc.querySelector(".ind-modal");
  expect("the settlement card opens over the page the player is on, not Industry",
    !!settleCard && !doc.querySelector("#rift-industry"),
    settleCard ? "card over Home" : "no card");
  expect("a settled day opens a settlement card", !!settleCard && /Days 1 to 3 settled/.test(settleCard.textContent),
    settleCard && settleCard.textContent.replace(/\s+/g, " ").slice(0, 90));
  expect("the card gives money in, money out and the net",
    !!settleCard && /Money in/.test(settleCard.textContent) && /Money out/.test(settleCard.textContent) && /Net/.test(settleCard.textContent));
  expect("and one line saying why the day paid",
    !!settleCard && /Sold [\d,]+ units.*at 100% of the market rate/.test(settleCard.textContent),
    settleCard && (settleCard.textContent.match(/Sold [^.]+\./) || [""])[0]);
  click(settleCard && settleCard.querySelector('[data-modal-act="settle"]'));
  await wait(500);
  expect("dismissing it marks the day read", c.report.seen === true && !doc.querySelector(".ind-modal"),
    c.report ? "seen " + c.report.seen : "no report");
  expect("and closing it leaves the player on the same page",
    !doc.querySelector("#rift-industry"),
    "still on Home");

  // ------------------------------------------------------------- the city's news
  st().industry.news = [];
  st().industry.newsAt = Date.now() - 1;
  await act("grantCash");
  await wait(100);
  const news = A().news();
  expect("the city runs one or two stories at a time", news.length >= 1 && news.length <= 2, news.length + " stories");
  expect("every story names a sector, a demand multiplier and an end",
    news.every((n) => !!n.group && n.mult > 0.5 && n.mult < 1.7 && n.endsAt > Date.now()),
    JSON.stringify(news.map((n) => [n.group, n.mult])));
  expect("the news pool is deep enough to feel fresh", A().newsPool() >= 25, A().newsPool() + " stories in the pool");

  // ------------------------------------------------------------- buyer contracts
  expect("a company opens with one to three buyer offers", c.offers.length >= 1 && c.offers.length <= 3,
    c.offers.length + " offers");
  const offer = c.offers[0];
  expect("an offer names a buyer, units, a price and a penalty",
    !!offer && !!offer.buyer && offer.units > 0 && offer.price > 0 && offer.penalty > 0,
    offer && offer.buyer + " " + offer.units + " @ " + offer.price);
  let cr = await act("industryContractTake", { id: c.id, contractId: offer.id });
  expect("accepting an order reserves it", !cr.error && c.contracts.length === 1 && c.offers.every((o) => o.id !== offer.id),
    cr.error || c.contracts.length + " contracts");
  const reservedDay = A().day(c);
  expect("the day's projection serves the order first",
    reservedDay.contracts.length === 1 && reservedDay.contracts[0].want === offer.units && reservedDay.contractRevenue > 0,
    JSON.stringify(reservedDay.contracts));
  const cashAtOrder = c.cash;
  c.contracts[0].by = c.lastDay;
  c.lastDay -= DAY;
  A().settle();
  expect("the order is delivered at the next settlement",
    c.contracts.length === 0 && c.report.contracts.length === 1 && !c.report.contracts[0].missed,
    JSON.stringify(c.report.contracts));
  expect("and the company is paid for it", c.cash > cashAtOrder, money(c.cash - cashAtOrder));
  c.report.seen = true;

  // ------------------------------------------------------------- levers
  const baseDemand = A().day(c).demand;
  r = await act("industryPrice", { id: c.id, price: 110 });
  expect("a higher price is allowed and lands", !r.error && Math.round(c.price) === 110, r.error || c.price + "%");
  expect("and the city buys less at that price", A().day(c).demand < baseDemand,
    A().day(c).demand.toFixed(0) + " vs " + baseDemand.toFixed(0));
  r = await act("industryPrice", { id: c.id, price: 500 });
  expect("the price is held to the 80 to 120 band", !r.error && Math.round(c.price) === 120, r.error || c.price + "%");
  await act("industryPrice", { id: c.id, price: 100 });

  // ------------------------------------------------------------- the crew
  expect("a company starts with three to five named workers",
    c.crew.length >= 3 && c.crew.length <= 5 && c.crew.every((w) => !!w.name && w.skill > 0 && w.morale > 0),
    c.crew.map((w) => w.name + " " + w.skill + "/" + w.morale).join(", "));
  const crewBefore = c.crew.length;
  const baseUnits = A().day(c).units;
  for (const w of c.crew) w.skill = 100;
  const trainedUnits = A().day(c).units;
  expect("higher skill raises output", trainedUnits > baseUnits, trainedUnits.toFixed(0) + " from " + baseUnits.toFixed(0));
  for (const w of c.crew) w.skill = 50;

  const moraleBefore = A().crewMorale(c);
  c.unitsSold = 99000;
  const xpBefore = st().player.xp;
  r = await act("industryOvertime", { id: c.id });
  expect("overtime is a lever with a price",
    !r.error && c.overtime === true && A().day(c).capacity > 4400 * 1.1,
    r.error || A().day(c).capacity.toFixed(0) + " units");
  c.lastDay -= DAY;
  A().settle();
  expect("the pushed shift makes more and drains morale",
    A().crewMorale(c) <= moraleBefore - 13 && c.overtime === false,
    A().crewMorale(c).toFixed(0) + " from " + moraleBefore.toFixed(0));
  expect("a day on the books pays experience", st().player.xp > xpBefore, st().player.xp - xpBefore + " xp");
  expect("the first day earns its badges", c.badges.indexOf("first-day") !== -1 && c.badges.indexOf("black") !== -1,
    c.badges.join(","));
  expect("100k units is a milestone", c.badges.indexOf("hundred-k") !== -1, c.badges.join(","));

  // Low morale loses people; ten days on the books pays a merit.
  const meritsBefore = st().player.merits;
  for (const w of c.crew) w.morale = 0;
  for (let d = 0; d < 10; d++) { c.lastDay -= DAY; A().settle(); }
  expect("low morale loses workers", c.crew.length < crewBefore, c.crew.length + " left of " + crewBefore);
  expect("ten days on the books pays a merit", st().player.merits > meritsBefore, st().player.merits - meritsBefore + " merits");
  expect("ten days is a badge and the log says so",
    c.badges.indexOf("ten-days") !== -1 &&
      (st().industry.log || []).some((e) => /has traded 10 days|has traded 20 days/.test(e.text)),
    c.badges.join(","));

  const cashAtRefit = cash();
  const capacity = A().day(c).capacity;
  r = await act("industryUpgrade", { id: c.id });
  expect("a refit costs half the founding price and takes a level", !r.error && c.level === 2 && cash() === cashAtRefit - 125000,
    r.error || money(cashAtRefit - cash()));
  expect("the plant can make 18% more", near(A().day(c).capacity, capacity * 1.18, 2),
    A().day(c).capacity.toFixed(0) + " from " + capacity.toFixed(0));
  expect("and the refit is part of the book", A().book(c) === 375000, money(A().book(c)));

  const demandBefore = A().day(c).demand;
  r = await act("industryMarketing", { id: c.id });
  expect("advertising lifts demand by a tenth", !r.error && near(A().day(c).demand, demandBefore * 1.1, 3),
    r.error || A().day(c).demand.toFixed(0) + " from " + demandBefore.toFixed(0));

  // ------------------------------------------------------------- money in and out
  const held = Math.floor(c.cash);
  const wallet = cash();
  r = await act("industryWithdraw", { id: c.id });
  expect("profits can be drawn down into the wallet", !r.error && cash() === wallet + held && c.cash < 1,
    r.error || money(cash() - wallet));
  r = await act("industryWithdraw", { id: c.id });
  expect("an empty company account has nothing to draw", !!r.error, r.error);

  const wallet2 = cash();
  r = await act("industryInject", { id: c.id, amount: 25000 });
  expect("money can be put back in as working capital", !r.error && c.cash >= 25000 && cash() === wallet2 - 25000,
    r.error || money(c.cash));

  c.cash = 0;
  c.status = "insolvent";
  r = await act("industryToggle", { id: c.id });
  expect("a company with no money cannot just resume", !!r.error && /out of money/.test(r.error), r.error);
  r = await act("industryInject", { id: c.id, amount: 5000 });
  expect("putting money in opens it again", !r.error && c.status === "running", r.error || c.status);

  // ------------------------------------------------------------- halt and settle
  r = await act("industryToggle", { id: c.id });
  expect("a company can be halted", !r.error && c.status === "halted", r.error || c.status);
  const shutCash = c.cash;
  c.lastDay -= 2 * DAY;
  A().settle();
  expect("a halted company settles nothing", near(c.cash, shutCash, 0.001), money(c.cash - shutCash));
  r = await act("industryToggle", { id: c.id });
  expect("and it can be started again", !r.error && c.status === "running", r.error || c.status);

  // ------------------------------------------------------------- the page, phase 1
  navigateTo("Industry");
  await wait(500);
  const clock = doc.getElementById("rift-ind-clock");
  expect("the header counts down to the next settlement", !!clock && /Next day in \d+h/.test(clock.textContent),
    clock && clock.textContent);
  const ticker = doc.querySelector("#rift-ind-news .ind-news-item");
  expect("the industry page carries a news ticker", !!ticker && /demand/.test(ticker.textContent),
    ticker && ticker.textContent.replace(/\s+/g, " "));
  const newsTrack = doc.querySelector("#rift-ind-news .ind-news-track");
  const newsGroups = newsTrack ? newsTrack.querySelectorAll(".ind-news-group") : [];
  const newsCount = ((st().industry && st().industry.news) || []).length;
  const trackedItems = newsTrack ? newsTrack.querySelectorAll(".ind-news-item").length : 0;
  // Issue #46: each headline is printed once. The second marquee copy read as
  // every story printed twice, so the block is one list that wraps.
  expect("the news block prints each headline once",
    !!newsTrack && newsGroups.length === 1 && trackedItems === newsCount,
    newsGroups.length + " groups, " + trackedItems + " items for " + newsCount + " headlines");
  const sheet = (doc.getElementById("rift-industry-style") || {}).textContent || "";
  expect("the track no longer runs as a marquee",
    /\.ind-news-track\{[^}]*flex-wrap:wrap/.test(sheet) &&
      !/\.ind-news-track\{[^}]*animation:ind-news-scroll/.test(sheet),
    sheet.length + " chars of css");
  const newsBox = doc.getElementById("rift-ind-news");
  expect("the ticker's own box carries the class the clipping rule targets",
    !!newsBox && newsBox.classList.contains("ind-news") &&
      /#rift-industry \.ind-news\{[^}]*overflow:hidden/.test(sheet),
    newsBox ? "class \"" + newsBox.className + "\"" : "no box");
  expect("the clipping box is never wider than the panel",
    !!newsBox && /#rift-industry \.ind-news\{[^}]*max-width:100%/.test(sheet));
  const chart = doc.querySelector("#rift-industry .ind-chart-card");
  const bars = chart ? chart.querySelectorAll(".ind-bar") : [];
  const chartDays = Math.min(c.days, 14);
  expect("the 14 day chart draws one bar per settled day", bars.length === chartDays, bars.length + " bars, " + c.days + " days");
  expect("a paid day draws a green bar", !!chart && chart.querySelectorAll(".ind-bar.is-up").length === chartDays);
  expect("the chart labels the days it covers",
    !!chart && chart.textContent.indexOf("Day " + (c.days - chartDays + 1)) !== -1 &&
      chart.textContent.indexOf("Day " + c.days) !== -1,
    chart && chart.textContent.replace(/\s+/g, " ").slice(0, 90));

  // ------------------------------------------------------------- sale
  const price = Math.round((A().book(c) + c.cash) * A().sale);
  const wallet3 = cash();
  r = await act("industrySell", { id: c.id });
  expect("the agent buys the company at 65% of book and cash", !r.error && co().length === 0 && cash() === wallet3 + price,
    r.error || money(cash() - wallet3) + " vs " + money(price));

  // ------------------------------------------------------------- the page
  const navItem = () => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === "Industry");
  expect("the side slider offers an Industry tab", !!navItem());
  navigateTo("Home");
  await wait(250);
  click(navItem());
  await wait(400);
  expect("the page mounts into the route the app renders", !!doc.getElementById("rift-industry") && !!doc.getElementById("rift-industry-page"));
  const body = () => doc.getElementById("rift-ind-body");
  expect("it opens on an empty state that says what to do",
    /do not run a company yet/.test(body().textContent) && /Sectors/.test(body().textContent) && /Food Cart/.test(body().textContent),
    body().textContent.trim().slice(0, 120));

  const sectorsTab = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]")).find((b) => b.getAttribute("data-tab") === "sectors");
  sectorsTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const rows = Array.from(doc.querySelectorAll("#rift-industry .ind-sec"));
  expect("the sectors tab lists the cart and all ten trades", rows.length === 11, rows.length + " rows");
  expect("the first row is the cart, open at level 1, with its price, take and payback",
    /Food Cart/.test(rows[0].textContent) && /Level 1/.test(rows[0].textContent) &&
      /Found for \$2,000/.test(rows[0].textContent) && /\$90 a day/.test(rows[0].textContent) &&
      /pays back in 22 days/.test(rows[0].textContent),
    rows[0].textContent.replace(/\s+/g, " ").slice(0, 140));
  expect("the cart is foundable from the tab at level 1", !!rows[0].querySelector('[data-act="industryFound"]'),
    rows[0].textContent.replace(/\s+/g, " ").slice(-40));
  expect("the corner shop still quotes its price, take and payback",
    /Found for \$250,000/.test(rows[1].textContent) && /\$11,000 a day/.test(rows[1].textContent) && /pays back in 23 days/.test(rows[1].textContent),
    rows[1].textContent.replace(/\s+/g, " ").slice(0, 120));
  expect("a sector above your level is still locked with the reason",
    /Needs level 7/.test(rows[3].textContent), rows[3].textContent.replace(/\s+/g, " ").slice(0, 90));

  const foundBtn = rows[1].querySelector('[data-act="industryFound"]');
  expect("the corner shop offers a Found button", !!foundBtn && /Found/.test(foundBtn.textContent));
  click(foundBtn);
  await wait(250);
  const companyNameInput = doc.querySelector("#rift-ind-name");
  expect("Found opens a naming card with a suggestion", !!companyNameInput && /Vex Provisions/.test(companyNameInput.value),
    companyNameInput && companyNameInput.value);
  if (companyNameInput) {
    setValue.call(companyNameInput, "Vex Provisions");
    companyNameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  }
  click(doc.querySelector('[data-modal-act="found"]'));
  await wait(500);
  expect("the named company is founded through the API", co().length === 1 && co()[0].sector === "retail" && co()[0].name === "Vex Provisions",
    co().length + " companies, " + (co()[0] && co()[0].name));

  // The home screen carries the clock too, and a way back into the page.
  navigateTo("Home");
  await wait(1300);
  const homeHook = doc.getElementById("rift-ind-home");
  // The founding day is the short one, so a fresh company reads in minutes
  // until it settles; every day after it is counted in hours.
  expect("home carries the countdown once a company exists",
    !!homeHook && /Vex Provisions/.test(homeHook.textContent) && /Next day in \d+(h|m)/.test(homeHook.textContent),
    homeHook && homeHook.textContent.replace(/\s+/g, " "));
  const homeNews = doc.getElementById("rift-ind-news-home");
  expect("home carries one headline from the city's news",
    !!homeNews && homeNews.textContent.trim().length > 10 && /demand|City news/.test(homeNews.textContent),
    homeNews && homeNews.textContent.replace(/\s+/g, " "));
  click(homeHook);
  await wait(500);
  expect("the home card opens the Industry page", !!doc.getElementById("rift-industry-page") && /Industry/.test(doc.body.textContent),
    doc.querySelector(".sb-nav .nav-item.active") ? doc.querySelector(".sb-nav .nav-item.active").textContent.trim() : "no active nav");

  const mineTab = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]")).find((b) => b.getAttribute("data-tab") === "mine");
  mineTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const card = doc.querySelector("#rift-industry .ind-card");
  expect("the company card draws the day's figures", !!card && /Vex Provisions/.test(card.textContent) &&
    /Sales a day/.test(card.textContent) && /Net a day/.test(card.textContent),
    card && card.textContent.replace(/\s+/g, " ").slice(0, 100));
  click(card && card.querySelector('[data-act="industrySell"]'));
  await wait(200);
  const contractBox = doc.querySelector("#rift-industry .ind-contracts");
  expect("the card offers today's buyer contracts",
    !!contractBox && !!contractBox.querySelector(".ind-offer") && !!contractBox.querySelector('[data-act="industryContractTake"]'),
    contractBox ? contractBox.querySelectorAll(".ind-offer").length + " offers" : "no contracts box");
  const sellCard = doc.querySelector(".ind-modal");
  expect("SELL asks before it sells", !!sellCard && /Sell Vex Provisions\?/.test(sellCard.textContent) && co().length === 1,
    sellCard && sellCard.textContent.replace(/\s+/g, " ").slice(0, 80));
  click(sellCard && sellCard.querySelector('[data-modal-act="close"]'));
  await wait(200);
  expect("keeping the company leaves it running", !doc.querySelector(".ind-modal") && co().length === 1, co().length + " companies");
  const halt = card && card.querySelector('[data-act="industryToggle"]');
  expect("the card carries the levers and the ways in and out",
    !!card && !!card.querySelector('[data-act="industryUpgrade"]') && !!card.querySelector('[data-act="industryMarketing"]') &&
    !!card.querySelector('[data-act="industrySell"]') && !!halt,
    card ? "controls present" : "no card");
  expect("the card shows the named crew with skill and morale",
    !!card && card.querySelectorAll(".ind-worker").length >= 3 &&
      card.querySelectorAll(".ind-worker .ind-meter").length >= 6,
    card ? card.querySelectorAll(".ind-worker").length + " workers" : "no card");
  expect("the crew has overtime, a bonus and a hire button",
    !!card && !!card.querySelector('[data-act="industryOvertime"]') &&
      !!card.querySelector('[data-act="industryBonus"]') && !!card.querySelector('[data-act="industryHire"]'));
  expect("the badge shelf lists every milestone",
    !!card && card.querySelectorAll(".ind-badge").length === 7,
    card ? card.querySelectorAll(".ind-badge").length + " badges" : "no card");
  if (halt) {
    halt.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(400);
    expect("clicking Halt stops the company", co()[0].status === "halted", co()[0].status);
  }
  const marketBtn = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]"))
    .find((b) => b.getAttribute("data-tab") === "market");
  expect("the page offers a market tab", !!marketBtn);
  if (marketBtn) click(marketBtn);
  await wait(300);
  const boards = Array.from(doc.querySelectorAll("#rift-ind-body .ind-market-sec"));
  expect("the market tab boards every sector", boards.length === 11, boards.length + " boards");
  expect("every board holds the three rival firms",
    boards.every((b) => b.querySelectorAll(".ind-market-row").length >= 3),
    boards.map((b) => b.querySelectorAll(".ind-market-row").length).join(","));
  expect("the player's company is on its own sector board",
    /Vex Provisions/.test(doc.getElementById("rift-ind-body").textContent),
    (doc.getElementById("rift-ind-body").textContent.match(/Vex Provisions[^$]{0,40}/) || [""])[0]);
  expect("three rivals a sector are on the books", A().rivals().length === 33, A().rivals().length + " firms");
  const mobileCss = sheet.slice(sheet.indexOf("@media(max-width:520px)"));
  expect("narrow screens give the firm name a full line of its own",
    /\.ind-market-row\{grid-template-columns:18px minmax\(0,1fr\) auto auto;/.test(mobileCss) &&
      /grid-template-areas:'rank name name value' 'rank price cap value'/.test(mobileCss),
    mobileCss.slice(0, 70).replace(/\s+/g, " "));
  expect("and the name wraps instead of being ellipsized",
    /\.ind-market-row>:nth-child\(2\)\{grid-area:name;white-space:normal/.test(mobileCss));

  const deskBtn = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]"))
    .find((b) => b.getAttribute("data-tab") === "desk");
  expect("the page offers a desk tab", !!deskBtn);
  if (deskBtn) deskBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const entries = (st().industry && st().industry.log) || [];
  const deskRows = Array.from(doc.querySelectorAll("#rift-ind-body .ind-log"));
  expect("the desk tab swaps the cards for the log",
    !doc.querySelector("#rift-ind-body .ind-card") && entries.length > 0 && deskRows.length === entries.length,
    deskRows.length + " rows for " + entries.length + " entries");
  expect("every row is one entry, newest first, with its own clock",
    deskRows.length > 0 && deskRows.every((row, i) => {
      const spans = row.querySelectorAll("span");
      return spans.length === 2 && spans[0].textContent.trim() === entries[i].text &&
        /(just now|\d+[mhd] ago)$/.test(spans[1].textContent.trim());
    }),
    deskRows.map((r) => r.textContent.trim().replace(/\s+/g, " ")).slice(0, 2).join(" | "));
  expect("and the log is written down", /opened with/.test(doc.getElementById("rift-ind-body").textContent),
    doc.getElementById("rift-ind-body").textContent.replace(/\s+/g, " ").slice(0, 90));

  // ------------------------------------------------------------- a seven figure day
  // The launch yard's first day clears more than a million, so the badge is
  // earned by the settlement itself, not by the promise of one.
  await act("grantCash");
  for (let i = 0; i < 24; i++) await act("grantLevel");
  r = await act("industryFound", { sector: "launch", name: "Test Orbital" });
  const launch = co().find((x) => x.sector === "launch");
  expect("the launch yard can be founded at level 27", !r.error && !!launch, r.error || st().player.level + " levels");
  if (launch) {
    launch.lastDay -= DAY;
    A().settle();
    expect("a seven figure day earns the $1M day badge", launch.badges.indexOf("million-day") !== -1,
      launch.badges.join(",") + " net " + money(launch.history[0].net));
  }

  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("industry test crashed:", e);
  process.exit(2);
});
