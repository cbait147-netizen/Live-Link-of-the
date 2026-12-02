/* The Exchange desk: four working order types, short selling and the
   auto-desk that trades a moving-average trend. The order book, the short leg
   and the bot's own readout are read back from the shim, and the tab is walked
   for the on/off switch beside the P/L counter. */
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
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra !== undefined ? " — " + extra : ""));
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
const HOUR = 3600000, DAY = 24 * HOUR;

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};

(async () => {
  w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
  const doc = w.document;
  const st = () => w.__rift.state;
  const cash = () => st().player.cash;
  const ex = () => w.__rift.exchange;

  await act("reset");
  await act("rename", { name: "Desk Vane" });
  await act("grantCash");

  // A controlled clock: the tape steps on time, so the test drives it.
  let clock = w.Date.now();
  w.Date.now = () => clock;
  const advance = async (steps) => { clock += steps * ex().stepMs; await act("refresh"); };

  const s = () => ex().list();
  const d0 = s()[0];
  const p0 = () => ex().price(d0.id);

  // ---------------------------------------------------------- the order types
  ok("the desk trades fourteen listings before any order", s().length === 14, String(s().length));
  ok("the desk publishes the four order types",
    ex().orderTypes.length === 4 && ["buy_limit", "buy_stop", "sell_limit", "sell_stop"].every((t) => ex().orderTypes.includes(t)),
    ex().orderTypes.join(", "));
  ok("the book starts empty", ex().orders().length === 0, String(ex().orders().length));

  const held0 = ex().held(d0.id);
  const p = p0();
  const rb1 = await act("stockOrder", { id: d0.id, type: "buy_limit", qty: 2, price: Math.round(p * 1.02 * 100) / 100 });
  ok("a buy limit goes on the book", !rb1.error && ex().orders().length === 1, rb1.error || JSON.stringify(ex().orders()[0]));
  const rb2 = await act("stockOrder", { id: d0.id, type: "buy_stop", qty: 3, price: Math.round(p * 0.98 * 100) / 100 });
  ok("a buy stop goes on the book", !rb2.error && ex().orders().length === 2, rb2.error);
  await advance(1);
  ok("a buy limit above the tape fills on the next step", ex().held(d0.id) - held0 >= 2,
    held0 + " -> " + ex().held(d0.id));
  ok("a buy stop under the tape fills on the next step", ex().held(d0.id) - held0 === 5,
    (ex().held(d0.id) - held0) + " bought");
  ok("a filled order leaves the book", ex().orders().length === 0, String(ex().orders().length));

  const heldLong = ex().held(d0.id);
  const rb3 = await act("stockOrder", { id: d0.id, type: "sell_limit", qty: 2, price: Math.round(p0() * 0.98 * 100) / 100 });
  ok("a sell limit takes the other side of the tape", !rb3.error && ex().orders().length === 1, rb3.error);
  const rb4 = await act("stockOrder", { id: d0.id, type: "sell_stop", qty: 1, price: Math.round(p0() * 1.02 * 100) / 100 });
  ok("a sell stop is a second working order", !rb4.error && ex().orders().length === 2, rb4.error);
  await advance(1);
  ok("both sell orders fill when the tape is through them", ex().held(d0.id) === heldLong - 3,
    heldLong + " -> " + ex().held(d0.id));

  const rb5 = await act("stockOrder", { id: d0.id, type: "buy_limit", qty: 1, price: Math.round(p0() * 0.4 * 100) / 100 });
  ok("an order far from the tape waits", !rb5.error && ex().orders().length === 1, rb5.error);
  await advance(2);
  ok("a limit that is not touched does not fill", ex().orders().length === 1 && ex().held(d0.id) === heldLong - 3,
    ex().orders().length + " working");
  const rc = await act("stockOrderCancel", { orderId: ex().orders()[0].id });
  ok("a working order can be pulled", !rc.error && ex().orders().length === 0, rc.error);
  const rc2 = await act("stockOrderCancel", { orderId: "nope" });
  ok("cancelling an order that is not there is refused", !!rc2.error, rc2.error);
  const rbad = await act("stockOrder", { id: d0.id, type: "market_if_touched", qty: 1, price: p0() });
  ok("an order type the desk does not run is refused", !!rbad.error, rbad.error);

  // ------------------------------------------------------------ short selling
  const d1 = s()[2];
  const beforeShort = cash();
  const qtyShort = 10;
  const rs = await act("stockShort", { id: d1.id, qty: qtyShort });
  ok("a short sale opens a position", !rs.error && ex().shorted(d1.id) === qtyShort, rs.error);
  ok("a short sale banks the proceeds less the commission",
    Math.abs((cash() - beforeShort) - (rs.result.price * qtyShort - rs.result.fee)) <= 1,
    money(cash() - beforeShort) + " for " + money(rs.result.price * qtyShort - rs.result.fee));
  const shortList = ex().list().find((x) => x.id === d1.id);
  ok("the listing reports the short leg", shortList.shortQty === qtyShort, String(shortList.shortQty));
  const longValue = ex().list().reduce((a, x) => a + (x.qty > 0 ? x.qty * x.price : 0), 0);
  const shortValue = ex().list().reduce((a, x) => a + (x.shortQty > 0 ? x.shortQty * x.price : 0), 0);
  ok("a short is a liability against the shares' value",
    Math.abs(ex().value() - (longValue - shortValue)) <= 1,
    money(ex().value()) + " vs " + money(longValue - shortValue));
  ok("the short carries a profit against its entry",
    Math.abs(shortList.shortPl - (shortList.shortEntry - shortList.price) * qtyShort) <= 0.02,
    money(shortList.shortPl));

  ok("the desk keeps a short margin between a tenth and a half",
    ex().margin > 0.1 && ex().margin < 0.5, String(ex().margin));
  const rich = s().slice().sort((a, b) => b.price - a.price)[0];
  const huge = Math.floor(cash() / (ex().price(rich.id) * ex().margin)) + 1000;
  ok("the oversized short is still inside the desk's fill cap", huge <= ex().maxOrder, huge + " of " + ex().maxOrder);
  const rbig = await act("stockShort", { id: rich.id, qty: huge });
  ok("a short too big for the cash behind it is refused", !!rbig.error, rbig.error);

  const beforeDiv = cash();
  const divRate = ex().dividend(d1.id);
  await advance(Math.round(DAY / ex().stepMs) + 1);
  const openShort = ex().shorted(d1.id);
  ok("a short pays the dividend out instead of collecting it",
    Math.abs((cash() - beforeDiv) + divRate * openShort) <= 1,
    money(cash() - beforeDiv) + " vs " + money(-divRate * openShort));
  ok("the short survived the dividend step", openShort === qtyShort, String(openShort));

  const beforeCover = cash();
  const qtyAtCover = ex().shorted(d1.id);
  const cover = await act("stockCover", { id: d1.id, all: 1 });
  ok("a short can be bought back", !cover.error && ex().shorted(d1.id) === 0, cover.error);
  ok("covering pays the price plus the commission",
    Math.abs((beforeCover - cash()) - (cover.result.price * qtyAtCover + cover.result.fee)) <= 1,
    money(beforeCover - cash()));
  ok("covering books the profit on the short", typeof cover.result.pl === "number", String(cover.result.pl));
  const rnone = await act("stockCover", { id: d1.id, all: 1 });
  ok("nothing to cover is refused", !!rnone.error, rnone.error);

  // --------------------------------------------------------------- the bot
  const off = ex().bot();
  ok("the auto-desk starts switched off", off.on === false && off.orders.length === 0, JSON.stringify(off.on));
  const on = await act("stockBot", { on: 1 });
  ok("the auto-desk can be switched on", !on.error && ex().bot().on === true, on.error);
  ok("the strategy is a moving-average trend", ex().bot().fast < ex().bot().slow && ex().bot().fast > 1,
    ex().bot().fast + "/" + ex().bot().slow);

  await advance(1200);
  const running = ex().bot();
  ok("the auto-desk trades on its own", running.trades > 0, running.trades + " fills");
  ok("the auto-desk holds a position or has one working", running.positions.length > 0 || running.orders.length > 0,
    running.positions.length + " positions, " + running.orders.length + " orders");
  ok("the auto-desk uses the bracket order types",
    Object.keys(running.used).length >= 2, Object.keys(running.used).join(", "));
  ok("no order on the book is stale after the run", running.orders.every((o) => o.type && o.price > 0),
    running.orders.map((o) => o.type + " " + o.ticker + " " + o.price).join(", ") || "none");
  ok("the desk never trades itself into debt", cash() >= 0, money(cash()));
  ok("the bot's cash and equity are reported", running.cash >= 0 && typeof running.equity === "number",
    money(running.cash) + " / " + money(running.equity));
  ok("the bot leaves a last-action line", !!running.last && !!running.last.text, running.last && running.last.text);

  const paused = await act("stockBot", { on: 0 });
  const after = ex().bot();
  ok("switching the auto-desk off pauses it", !paused.error && after.on === false, paused.error);
  ok("a paused desk pulls its own working orders", after.orders.every((o) => o.by !== "bot"),
    after.orders.map((o) => o.by + " " + o.type).join(", ") || "none");

  // ------------------------------------------------------------------- the tab
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(500);
  const nameBox = doc.querySelector("#street-name");
  if (nameBox) {
    const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
    setValue.call(nameBox, "Desk Vane");
    nameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    await wait(80);
    const form = doc.querySelector("form.start-form");
    if (form) form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await wait(900);
  }
  const nav = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === label);
  if (nav("Bank")) nav("Bank").click();
  let tabBtn = null;
  for (let i = 0; i < 30 && !tabBtn; i++) {
    await wait(120);
    tabBtn = doc.querySelector('#rift-bank-page [data-tab="exchange"]');
  }
  ok("the bank still offers the Exchange tab", !!tabBtn);
  if (tabBtn) {
    tabBtn.click();
    await wait(200);
    const plRow = doc.querySelector("#rift-bank-list .rift-pl-row");
    const botBtn = doc.querySelector("#rift-bank-list .rift-pl-row .rift-bot-btn");
    ok("the auto-desk switch sits beside the P/L counter", !!plRow && !!botBtn &&
      plRow.contains(plRow.querySelector(".rift-pl")) && plRow.contains(botBtn),
      plRow ? plRow.textContent.replace(/\s+/g, " ").trim().slice(0, 60) : "no row");
    ok("the switch reads Bot OFF while the desk is paused", !!botBtn && /Bot OFF/i.test(botBtn.textContent), botBtn && botBtn.textContent);
    ok("the auto-desk box says it is paused", /Auto-desk/.test(doc.querySelector("#rift-bank-list").textContent || "") &&
      /paused/i.test(doc.querySelector("#rift-bank-list .rift-bot-box").textContent || ""));
    if (botBtn) {
      botBtn.click();
      await wait(700);
      ok("clicking the switch turns the auto-desk on", ex().bot().on === true, String(ex().bot().on));
      ok("the switch reads Bot ON", /Bot ON/i.test((doc.querySelector("#rift-bank-list .rift-bot-btn") || {}).textContent || ""),
        (doc.querySelector("#rift-bank-list .rift-bot-btn") || {}).textContent);
      doc.querySelector("#rift-bank-list .rift-bot-btn").click();
      await wait(700);
      ok("clicking it again turns the auto-desk off", ex().bot().on === false, String(ex().bot().on));
    }
    const cards = doc.querySelectorAll("#rift-bank-list .row");
    ok("the listings still paint under the bot box", cards.length >= 15, String(cards.length));
  }

  console.log(out.join("\n"));
  const fails = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - fails) + "/" + out.length + " desk checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
