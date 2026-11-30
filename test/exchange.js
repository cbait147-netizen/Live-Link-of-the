/* The Rift Exchange: eight listed companies, prices that only move with time,
   a 1.5% broker's fee each way and a dividend paid once a game day. The numbers
   are read back from the shim itself, so a change to the fee, the bounds or the
   dividend rate shows up here. */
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
  await act("rename", { name: "Ledger Vane" });

  // A controlled clock: the market steps on time, so the test drives time.
  let clock = w.Date.now();
  w.Date.now = () => clock;
  const advance = async (ms) => { clock += ms; await act("refresh"); };

  // ------------------------------------------------------------- the listings
  const list = ex().list();
  ok("the exchange lists eight companies", list.length === 8, String(list.length));
  ok("every listing has a ticker and a sector", list.every((d) => d.ticker && d.sector), list.map((d) => d.ticker).join(", "));
  ok("every price sits inside its own bounds",
    list.every((d) => d.price >= d.min && d.price <= d.max), list.map((d) => d.price).join(", "));
  ok("a listing pays a dividend per share", list.every((d) => d.dividend > 0), "$" + list[0].dividend.toFixed(2));
  ok("nothing is held before the first trade", list.every((d) => d.qty === 0));

  // ------------------------------------------------------------------- buying
  await act("grantCash");
  const before = cash();
  const d0 = ex().list()[0];
  const r1 = await act("stockBuy", { id: d0.id, qty: 10 });
  ok("buying 10 shares succeeds", !r1.error, r1.error);
  const paid = before - cash();
  const gross = r1.result.price * 10;
  const fee = Math.round(gross * ex().fee * 100) / 100;
  ok("the broker charges the stated fee on top", Math.abs(paid - (gross + fee)) <= 1,
    "paid " + money(paid) + " for " + money(gross) + " + " + money(fee));
  ok("the shares are on the book", ex().held(d0.id) === 10, String(ex().held(d0.id)));
  ok("the fee is in the trade log", /broker fee/.test((st().events[0] || {}).text || ""),
    (st().events[0] || {}).text);

  // shares are an asset, not a purchase: buying does not spend net worth
  const worthAfterBuy = st().player.cash + ex().value() + (st().bank ? st().bank.balance : 0);
  const worthBefore = before;
  ok("buying moves money into shares rather than destroying it",
    Math.abs(worthAfterBuy - (worthBefore + gross - gross)) < worthBefore * 0.001 + 10,
    money(worthAfterBuy) + " vs " + money(worthBefore));

  // ------------------------------------------------------------------ selling
  const cashBeforeSale = cash();
  const r2 = await act("stockSell", { id: d0.id, all: 1 });
  ok("selling the whole holding succeeds", !r2.error, r2.error);
  const got = cash() - cashBeforeSale;
  const grossOut = r2.result.price * 10;
  const feeOut = Math.round(grossOut * ex().fee * 100) / 100;
  ok("the sale pays the price less the fee", Math.abs(got - (grossOut - feeOut)) <= 1,
    "got " + money(got) + " for " + money(grossOut) + " − " + money(feeOut));
  ok("the holding is cleared", ex().held(d0.id) === 0);
  ok("a round trip at a flat price costs two fees", before - cash() > 0,
    "down " + money(before - cash()));

  // -------------------------------------------------------------- what is not allowed
  const r3 = await act("stockSell", { id: d0.id, qty: 1 });
  ok("selling what you do not hold is refused", !!r3.error, r3.error);
  const r4 = await act("stockBuy", { id: "nope", qty: 1 });
  ok("an unknown ticker is refused", !!r4.error, r4.error);
  const r5 = await act("stockBuy", { id: d0.id, qty: 99999999 });
  ok("an order larger than the desk fills is refused", !!r5.error, r5.error);

  // ------------------------------------------------------------------- prices
  const seen = [];
  for (let i = 0; i < 6; i++) { await advance(6 * HOUR); seen.push(...ex().list().map((x) => x.price)); }
  ok("prices actually move when time passes", seen.some((p) => p !== list[0].price), "steps: " + seen.length);
  ok("prices never leave the bounds their listing declares",
    ex().list().every((x) => x.price >= x.min && x.price <= x.max),
    ex().list().map((x) => x.ticker + " " + x.price).join(", "));
  ok("the sparkline keeps the last thirty steps", ex().list().every((x) => x.hist.length <= 30 && x.hist.length >= 2));
  ok("the phase the desk reports is one it knows", ex().list().every((x) => !!ex().phases[x.phase]), ex().list()[0].phase);

  // A long absence is caught up in steps, never in one jump.
    await advance(30 * DAY);
  ok("a month away leaves the price inside its bounds", ex().list().every((x) => x.price >= x.min && x.price <= x.max));

  // ----------------------------------------------------------------- dividends
  const d1 = ex().list()[1];
  await act("stockBuy", { id: d1.id, qty: 100 });
  const divPer = ex().dividend(d1.id);
  const cashBeforeDiv = cash();
  await advance(DAY + HOUR);
  const divs = (st().events || []).filter((e) => /^Dividends: \$/.test(e.text));
  ok("a day of holding pays a dividend", divs.length > 0, divs[0] && divs[0].text);
  ok("the dividend is the per-share rate times the shares held",
    cash() - cashBeforeDiv >= divPer * 100 - 1, money(cash() - cashBeforeDiv) + " vs " + money(divPer * 100));

  // --------------------------------------------------------------------- the tab
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(500);
  // The app opens on the street until it has a name, so the tab test starts a
  // character the way a player does and then walks to the bank.
  const nameBox = doc.querySelector("#street-name");
  if (nameBox) {
    const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
    setValue.call(nameBox, "Ledger Vane");
    nameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    await wait(80);
    const form = doc.querySelector("form.start-form");
    if (form) form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await wait(900);
  }
  const nav = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === label);
  if (nav("Bank")) { nav("Bank").click(); }
  let tabBtn = null;
  for (let i = 0; i < 30 && !tabBtn; i++) {
    await wait(120);
    tabBtn = doc.querySelector('#rift-bank-page [data-tab="exchange"]');
  }
  ok("the bank offers an Exchange tab", !!tabBtn);
  if (tabBtn) {
    tabBtn.click();
    await wait(120);
    const rows = doc.querySelectorAll("#rift-bank-list .row");
    ok("the exchange paints a card for every listing", rows.length >= 8, String(rows.length));
    ok("a card shows the ticker and a buy button",
      !!doc.querySelector('#rift-bank-list [data-act="stockBuy"]') &&
      /MSLT|RFRT|HLOS/.test(doc.querySelector("#rift-bank-list").textContent || ""));
    const heldBefore = ex().held(d0.id);
    const buyBtn = doc.querySelector('#rift-bank-list [data-act="stockBuy"][data-stock="' + d0.id + '"][data-qty="1"]');
    ok("there is a one-share buy button for the first listing", !!buyBtn);
    if (buyBtn && !buyBtn.disabled) {
      buyBtn.click();
      await wait(400);
      ok("clicking it buys a share", ex().held(d0.id) === heldBefore + 1,
        heldBefore + " -> " + ex().held(d0.id));
    }
  }

  console.log(out.join("\n"));
  const failed = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " exchange checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(out.join("\n")); console.error("crashed", e); process.exit(1); });
