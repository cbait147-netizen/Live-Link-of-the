/* Industry: ten sectors you can found a company in, each one settling once a
   game day out of its own working capital. The numbers here are asserted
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

  // ------------------------------------------------------------- the ladder
  const sectors = A().list;
  expect("ten sectors are on the ladder", sectors.length === 10, sectors.length + " sectors");
  expect("every founding price is dearer than the last",
    sectors.every((s, i) => i === 0 || s.cost > sectors[i - 1].cost),
    sectors.map((s) => s.cost).join(", "));
  expect("every sector wants a bigger name than the last",
    sectors.every((s, i) => i === 0 || s.level > sectors[i - 1].level),
    sectors.map((s) => s.level).join(", "));
  expect("the first sector is a corner shop at $250,000 on level 3",
    sectors[0].id === "retail" && sectors[0].cost === 250000 && sectors[0].level === 3,
    sectors[0].name);
  expect("the last is a launch yard at $60,000,000 on level 27",
    sectors[9].id === "launch" && sectors[9].cost === 60000000 && sectors[9].level === 27,
    sectors[9].name);
  expect("no save starts with a company", co().length === 0, co().length + " companies");

  // The plan's figures: net a day climbs from $11,000 to $1,350,000 and the
  // payback gets longer as the trade gets dearer.
  const defaults = sectors.map((s) => s.units * (s.price - s.input) - s.staff * s.wage - s.overhead);
  expect("the corner shop clears $11,000 a day at its defaults", defaults[0] === 11000, money(defaults[0]));
  expect("the launch yard clears $1,350,000 a day at its defaults", defaults[9] === 1350000, money(defaults[9]));
  expect("a dearer plant takes longer to pay itself back",
    sectors.every((s, i) => i === 0 || Math.round(s.cost / defaults[i]) >= Math.round(sectors[i - 1].cost / defaults[i - 1])),
    sectors.map((s, i) => Math.round(s.cost / defaults[i])).join(", "));

  // ------------------------------------------------------------- founding
  await act("grantCash");

  let r = await act("industryFound", { sector: "retail" });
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

  // ------------------------------------------------------------- levers
  const baseDemand = A().day(c).demand;
  r = await act("industryPrice", { id: c.id, price: 110 });
  expect("a higher price is allowed and lands", !r.error && Math.round(c.price) === 110, r.error || c.price + "%");
  expect("and the city buys less at that price", A().day(c).demand < baseDemand,
    A().day(c).demand.toFixed(0) + " vs " + baseDemand.toFixed(0));
  r = await act("industryPrice", { id: c.id, price: 500 });
  expect("the price is held to the 80 to 120 band", !r.error && Math.round(c.price) === 120, r.error || c.price + "%");
  await act("industryPrice", { id: c.id, price: 100 });

  const staffBefore = c.staff;
  r = await act("industryStaff", { id: c.id, delta: 1 });
  expect("the rota can be padded", !r.error && c.staff === staffBefore + 1, r.error || c.staff + " heads");
  expect("and the extra hands cost more in wages", A().day(c).wages > 1600, money(A().day(c).wages));
  await act("industryStaff", { id: c.id, delta: -1 });
  expect("and cut back again", c.staff === staffBefore, c.staff + " heads");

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

  // ------------------------------------------------------------- sale
  const price = Math.round((A().book(c) + c.cash) * A().sale);
  const wallet3 = cash();
  r = await act("industrySell", { id: c.id });
  expect("the agent buys the company at 65% of book and cash", !r.error && co().length === 0 && cash() === wallet3 + price,
    r.error || money(cash() - wallet3) + " vs " + money(price));

  // ------------------------------------------------------------- the page
  const navItem = () => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === "Industry");
  expect("the side slider offers an Industry tab", !!navItem());
  navItem().dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(400);
  expect("the page mounts into the route the app renders", !!doc.getElementById("rift-industry") && !!doc.getElementById("rift-industry-page"));
  const body = () => doc.getElementById("rift-ind-body");
  expect("it opens on an empty state that says what to do",
    /do not run a company yet/.test(body().textContent) && /Sectors/.test(body().textContent),
    body().textContent.trim().slice(0, 90));

  const sectorsTab = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]")).find((b) => b.getAttribute("data-tab") === "sectors");
  sectorsTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const rows = Array.from(doc.querySelectorAll("#rift-industry .ind-sec"));
  expect("the sectors tab lists all ten", rows.length === 10, rows.length + " rows");
  expect("a row quotes the founding price, the day's take and the payback",
    /Found for \$250,000/.test(rows[0].textContent) && /\$11,000 a day/.test(rows[0].textContent) && /pays back in 23 days/.test(rows[0].textContent),
    rows[0].textContent.replace(/\s+/g, " ").slice(0, 120));
  expect("a sector above your level is locked with the reason",
    /Needs level 7/.test(rows[2].textContent), rows[2].textContent.replace(/\s+/g, " ").slice(0, 90));

  const foundBtn = rows[0].querySelector('[data-act="industryFound"]');
  expect("the corner shop offers a Found button", !!foundBtn && /Found/.test(foundBtn.textContent));
  foundBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(500);
  expect("the button founds the company through the API", co().length === 1 && co()[0].sector === "retail",
    co().length + " companies");

  const mineTab = Array.from(doc.querySelectorAll("#rift-ind-tabs [data-tab]")).find((b) => b.getAttribute("data-tab") === "mine");
  mineTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const card = doc.querySelector("#rift-industry .ind-card");
  expect("the company card draws the day's figures", !!card && /Marlow Provisions/.test(card.textContent) &&
    /Sales a day/.test(card.textContent) && /Net a day/.test(card.textContent),
    card && card.textContent.replace(/\s+/g, " ").slice(0, 100));
  const halt = card && card.querySelector('[data-act="industryToggle"]');
  expect("the card carries the levers and the ways in and out",
    !!card && !!card.querySelector('[data-act="industryUpgrade"]') && !!card.querySelector('[data-act="industryMarketing"]') &&
    !!card.querySelector('[data-act="industrySell"]') && !!halt,
    card ? "controls present" : "no card");
  if (halt) {
    halt.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(400);
    expect("clicking Halt stops the company", co()[0].status === "halted", co()[0].status);
  }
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

  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("industry test crashed:", e);
  process.exit(2);
});
