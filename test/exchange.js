/* The Rift Exchange: twenty-four listed houses with tickers, sectors and risk
   grades, a phase-driven price model, a chart of the last forty steps, a fixed
   dividend per share paid once a game day and a broker's commission each way.
   The numbers are read back from the shim itself, so a change to a fee, a bound
   or a dividend rate shows up here. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { LCG } = require("./lcg");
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

const DESK = ["APLX", "MCRS", "GOGL", "AMZNX", "METO", "TSLO", "NVDO", "TSMX", "ARMK", "LVX", "OIA", "SPXO", "BRKX", "BLRK",
  "WLMT", "SHNX", "PFZR", "GNTK", "UNHL", "DRNX", "LKMT", "AURM", "CNST", "IRHM"];

(async () => {
  // The tape is random by design. It runs on one fixed seed here so the same
  // run steps the same prices: the whole tape is one fixed script, and every
  // threshold it is held to is left as it was.
  w.Math.random = LCG(0x6f);
  // A controlled clock on a fixed origin: the market steps on time, so the test
  // drives time. It is set before the shim loads, so the start times the city
  // stamps for its shops and its tape are the same instant on every run: a step
  // then covers exactly the time asked for, never the load's own.
  let clock = 1790000000000;
  w.Date.now = () => clock;
  require("./load")(w);
  const doc = w.document;
  const st = () => w.__rift.state;
  const cash = () => st().player.cash;
  const ex = () => w.__rift.exchange;

  await act("reset");
  await act("rename", { name: "Ledger Vane" });

  const advance = async (ms) => { clock += ms; await act("refresh"); };

  // ------------------------------------------------------------- the listings
  const list = ex().list();
  ok("the exchange lists twenty-four companies", list.length === 24, String(list.length));
  ok("the roster is the desk's own", DESK.every((t) => list.some((d) => d.ticker === t)),
    list.map((d) => d.ticker).join(", "));
  ok("every listing has a ticker, a sector and a risk grade",
    list.every((d) => d.ticker && d.sector && d.risk && d.riskLabel),
    list.slice(0, 3).map((d) => d.ticker + " " + d.risk).join(", "));
  ok("the risk grades are the desk's three", list.every((d) => ["moderate", "high", "extreme"].includes(d.risk)));
  ok("every price sits inside its own bounds",
    list.every((d) => d.price >= d.min && d.price <= d.max), list.map((d) => d.price).join(", "));
  ok("a listing pays a dividend per share", list.every((d) => d.dividend > 0), "$" + list[0].dividend.toFixed(2));
  ok("a listing charges its own commission each way",
    list.every((d) => d.fee > 0 && d.fee < 0.05), list.map((d) => (d.fee * 100).toFixed(1) + "%").join(", "));
  ok("nothing is held before the first trade", list.every((d) => d.qty === 0));

  // ------------------------------------------------------------------- buying
  await act("grantCash");
  const before = cash();
  const d0 = ex().list()[0];
  const r1 = await act("stockBuy", { id: d0.id, qty: 10 });
  ok("buying 10 shares succeeds", !r1.error, r1.error);
  const paid = before - cash();
  const gross = r1.result.price * 10;
  const fee = Math.round(gross * d0.fee * 100) / 100;
  ok("the broker charges this listing's commission on top", Math.abs(paid - (gross + fee)) <= 1,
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

  // The total cash the header paints is the wallet plus the shares at the market:
  // opening a holding moves money into shares instead of spending it, and a step
  // of the tape moves that total by exactly what it moves the shares. The wallet
  // is still the money on you, and what may leave it is the wallet less a profit
  // still riding on a short that has to be bought back first.
  const headerOf = async () => (await (await w.fetch("/api/me")).json()).state.player;
  const headerBuy = await headerOf();
  ok("the header paints the wallet plus the shares at the market",
    Math.abs(headerBuy.cash - (cash() + ex().value())) <= 1 &&
    Math.abs(headerBuy.wallet - cash()) <= 0.001 &&
    Math.abs(headerBuy.spendable - ex().cashOnHand()) <= 1,
    money(headerBuy.cash) + " vs " + money(cash() + ex().value()));
  ok("opening a holding moves the total by the commission, not the shares' price",
    Math.abs(headerBuy.cash - (before - fee)) <= 1,
    money(headerBuy.cash) + " vs " + money(before) + " less " + money(fee));
  const rowHeld = w.__rift.state.exchange.rows[d0.id];
  const pin = rowHeld.p, qtyHeld = ex().held(d0.id);
  rowHeld.p = Math.round(pin * 1.05 * 100) / 100;
  const headerStep = await headerOf();
  ok("a rise in the tape is money in the total, by the amount the price moved",
    Math.abs((headerStep.cash - headerBuy.cash) - qtyHeld * (rowHeld.p - pin)) <= 1,
    money(headerStep.cash - headerBuy.cash) + " vs " + money(qtyHeld * (rowHeld.p - pin)));
  rowHeld.p = pin;

  // ------------------------------------------------------------------ selling
  const cashBeforeSale = cash();
  const r2 = await act("stockSell", { id: d0.id, all: 1 });
  ok("selling the whole holding succeeds", !r2.error, r2.error);
  const got = cash() - cashBeforeSale;
  const grossOut = r2.result.price * 10;
  const feeOut = Math.round(grossOut * d0.fee * 100) / 100;
  ok("the sale pays the price less the commission", Math.abs(got - (grossOut - feeOut)) <= 1,
    "got " + money(got) + " for " + money(grossOut) + " − " + money(feeOut));
  ok("the holding is cleared", ex().held(d0.id) === 0);
  ok("a round trip at a flat price costs two fees", before - cash() > 0,
    "down " + money(before - cash()));

  // ------------------------------------------------- the session counter
  // The History tab's session figure adds up every order that closes in the
  // run, not only the ones the record still lists. The record is capped at 240
  // rows, so the total is kept beside the fills and takes each one as it lands:
  // close past the cap and it must still hold the fills the cap pushed out.
  const startTotal = ex().realised();
  const recordSum = () => Math.round(ex().history().reduce((a, r) => a + (r.pl || 0), 0) * 100) / 100;
  ok("the session counter starts at the fills the book already holds",
    Math.abs(startTotal - recordSum()) <= 0.011, money(startTotal) + " vs " + money(recordSum()));
  const dPush = ex().list()[2];
  const pushBuy = await act("stockBuy", { id: dPush.id, qty: 260 });
  ok("a 260-share holding opens for the cap test", !pushBuy.error, pushBuy.error);
  let added = 0, pushed = 0;
  for (let i = 0; i < 250; i++) {
    const r = await act("stockSell", { id: dPush.id, qty: 1 });
    if (r.error) break;
    const newest = ex().history()[0];
    added += newest ? newest.pl || 0 : 0;
    pushed++;
  }
  added = Math.round(added * 100) / 100;
  ok("the record still keeps only the last 240 fills",
    pushed === 250 && ex().history().length === 240,
    pushed + " fills closed, " + ex().history().length + " kept");
  ok("the session counter holds every fill, including the ones the cap dropped",
    Math.abs(ex().realised() - (startTotal + added)) <= 0.011,
    money(ex().realised()) + " vs " + money(startTotal + added));
  ok("the record's own sum is the smaller figure once the cap has bitten",
    Math.abs(recordSum() - ex().realised()) > 0.011, money(recordSum()) + " in the record");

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
  ok("the desk reprices every second", ex().stepMs === 1000, ex().stepMs + "ms a step");
  ok("a fresh tick is pulled less often than the board is painted",
    ex().syncMs > ex().stepMs, ex().stepMs + "ms step, " + ex().syncMs + "ms pull");
  ok("prices actually move when time passes", seen.some((p) => p !== list[0].price), "steps: " + seen.length);
  ok("prices never leave the bounds their listing declares",
    ex().list().every((x) => x.price >= x.min && x.price <= x.max),
    ex().list().map((x) => x.ticker + " " + x.price).join(", "));
  ok("the chart keeps the last ninety steps",
    ex().list().every((x) => x.hist.length <= 90 && x.hist.length >= 2),
    String(ex().list()[0].hist.length));
  ok("every phase is one the desk knows", ex().list().every((x) => !!ex().phases[x.phase]), ex().list()[0].phase);
  // A phase runs for ten to twenty-one ten-minute windows, however long a step is.
  const phaseCap = Math.round(22 * (10 * 60 * 1000) / ex().stepMs);
  ok("a phase reports how many steps it has left", ex().list().every((x) => x.left >= 0 && x.left <= phaseCap),
    String(ex().list()[0].left) + " of " + phaseCap);

  // A long absence is caught up in steps, never in one jump.
  const jumpRows = () => ex().list().map((l) => st().exchange.rows[l.id] || {});
  const jumps0 = jumpRows().reduce((a, r) => a + (r.jumps || 0), 0);
  await advance(30 * DAY);
  const rowsGap = jumpRows();
  const jumps = rowsGap.reduce((a, r) => a + (r.jumps || 0), 0) - jumps0;
  ok("a month away leaves the price inside its bounds", ex().list().every((x) => x.price >= x.min && x.price <= x.max));
  // Gaps are on a draw, not a clock: over four hours of steps a market of
  // twenty-four names lurches more than a few times, both ways, and the count per
  // listing spreads out instead of every house gapping on the same beat.
  const gapDirs = rowsGap.map((r) => r.newsDir).filter((d) => d);
  const counts = rowsGap.map((r) => r.jumps || 0);
  ok("the tape gaps at random moments, not on a fixed schedule", jumps >= 8,
    jumps + " gaps over four hours, " + Math.min(...counts) + "\u2013" + Math.max(...counts) + " a listing");
  ok("a gap can come up or down", gapDirs.includes(1) && gapDirs.includes(-1),
    gapDirs.join(", "));
  ok("the wait between two gaps is random too", new Set(counts).size >= 3,
    Array.from(new Set(counts)).sort((a, b) => a - b).join(", "));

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
  let nameBox = doc.querySelector("#street-name");
  for (let i = 0; i < 40 && !nameBox; i++) { await wait(100); nameBox = doc.querySelector("#street-name"); }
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
    ok("the exchange paints a card for every listing", rows.length >= 15, String(rows.length));
    // The panel names the total the header paints and the two parts it is made
    // of, so the arithmetic is on the line: the total is the cash on the wallet
    // plus the shares at the tape. The auto-desk card splits the same pair.
    const panelHeader = await headerOf();
    const exRow = Array.from(doc.querySelectorAll("#rift-bank-list .row"))
      .find((r) => /Rift Exchange/.test(r.textContent || ""));
    const exMeta = exRow && exRow.querySelector(".row-meta");
    ok("the exchange names the total, the cash and the shares that make it",
      !!exMeta && exMeta.textContent.indexOf(money(panelHeader.cash) + " total") === 0 &&
        exMeta.textContent.indexOf(money(panelHeader.wallet) + " cash") !== -1 &&
        exMeta.textContent.indexOf(money(Math.round(ex().value())) + " in shares") !== -1 &&
        Math.abs(panelHeader.cash - (panelHeader.wallet + ex().value())) <= 1 &&
        ex().held(d1.id) > 0,
      (exMeta && exMeta.textContent) + " vs " + money(panelHeader.cash) +
        " (wallet " + money(panelHeader.wallet) + ")");
    const botBox = doc.querySelector("#rift-bank-list .rift-bot-box");
    ok("the auto-desk card's cash is the wallet and its equity the total",
      !!botBox && botBox.textContent.indexOf("Cash " + money(panelHeader.wallet) + " \u00b7") !== -1 &&
        botBox.textContent.indexOf("equity " + money(panelHeader.cash)) !== -1,
      (botBox && botBox.textContent.replace(/\s+/g, " ").trim()) + " vs " +
        money(panelHeader.wallet) + " / " + money(panelHeader.cash));
    const svgs = doc.querySelectorAll("#rift-bank-list svg.rift-chart");
    ok("every card carries its own chart", svgs.length >= 14, String(svgs.length));
    ok("a card shows the ticker, the sector and the risk grade",
      /APLX|MCRS|GOGL/.test(doc.querySelector("#rift-bank-list").textContent || "") &&
      /Moderate risk|High risk|Extreme risk/.test(doc.querySelector("#rift-bank-list").textContent || ""));
    const pricePill = doc.querySelector("#rift-bank-list .rift-price");
    ok("the price pill carries the cents, not a rounded dollar",
      !!pricePill && /\$\d[\d,]*\.\d\d/.test(pricePill.textContent.trim()), pricePill && pricePill.textContent);
    // There is no manual refresh button any more: the open tab asks for a tick
    // every second, so the price box follows the clock on its own.
    const refreshBtn = doc.querySelector('#rift-bank-list [data-act="refresh"]');
    ok("the exchange has no manual refresh button", !refreshBtn);
    const beforePill = pricePill.textContent;
    clock += 2 * 60000;
    await wait(3000);
    const afterPill = doc.querySelector("#rift-bank-list .rift-price");
    ok("the price box shows the new price after the tab's own refresh",
      !!afterPill && afterPill.textContent !== beforePill,
      beforePill + " -> " + (afterPill && afterPill.textContent));
    // The split loop: the board repaints on the price clock, but the game is only
    // asked for a tick once a sync window. Mark a card, wait, and check it was
    // repainted with no more than one refresh sent in the meantime.
    const realFetch = w.fetch;
    let refreshPulls = 0;
    w.fetch = function (input, init) {
      try {
        const sent = JSON.parse((init && init.body) || "{}");
        if (sent && sent.action === "refresh") refreshPulls++;
      } catch (e) {}
      return realFetch.apply(this, arguments);
    };
    const mark = doc.querySelector("#rift-bank-list .row");
    if (mark) mark.setAttribute("data-stale", "yes");
    refreshPulls = 0;
    await wait(2600);
    const markGone = !doc.querySelector("#rift-bank-list [data-stale]");
    const pullsInWindow = refreshPulls;
    w.fetch = realFetch;
    ok("the board repaints every second without pulling a tick every second",
      markGone && pullsInWindow <= 1,
      "repainted " + markGone + ", " + pullsInWindow + " refresh pull(s) in 2.6s, window " + ex().syncMs + "ms");
    const chg = Array.from(doc.querySelectorAll("#rift-bank-list .rift-chg"));
    ok("every change is green when it rose and red when it fell",
      chg.length >= 14 && chg.every((n) =>
        n.classList.contains("rift-chg-up") || n.classList.contains("rift-chg-down")),
      chg.length + " changes");
    // A card must not reach for a constant from the city's scope: a listing that
    // carries no commission of its own still quotes the desk default the API
    // publishes, and the repaint goes through rather than throwing.
    const listApi = ex(), realList = listApi.list, deskFee = listApi.fee;
    listApi.list = () => realList.call(listApi).map((x) => Object.assign({}, x, { fee: undefined, ticker: x.ticker + "*" }));
    await wait(1600);
    const feeText = doc.querySelector("#rift-bank-list").textContent || "";
    listApi.list = realList;
    const deskPct = "commission " + (deskFee * 100).toFixed(1) + "% each way";
    const feeQuotes = feeText.match(/commission [\d.]+% each way/g) || [];
    ok("a listing with no fee of its own still quotes the desk commission",
      feeText.includes("APLX*") && feeQuotes.length >= 14 && feeQuotes.every((t) => t === deskPct),
      feeQuotes.length + " quotes, first \"" + (feeQuotes[0] || "none") + "\", repainted " + feeText.includes("APLX*"));
    await wait(1400);
    const readPl = () => {
      const n = doc.querySelector("#rift-bank-list .rift-pl");
      if (!n) return null;
      const txt = (n.textContent || "").replace(/\s+/g, " ").trim();
      const m = txt.match(/([+\u2212-])?\$([\d,]+(?:\.\d+)?)/);
      return { node: n, text: txt, cls: n.className,
        value: m ? Number(m[2].replace(/,/g, "")) * (m[1] === "\u2212" || m[1] === "-" ? -1 : 1) : null };
    };
    // The headline is the open book, after the commission a close would pay.
    const expectedPl = () => Math.round(ex().list().reduce((a, x) =>
      a + (x.qty || 0) * x.price - (x.qty ? x.cost : 0) -
        (x.qty ? x.qty * x.price * (x.heldFee || x.fee) : 0), 0) * 100) / 100;
    // The exit a position is carried at is the rate the close that owns it
    // pays: half the listing's rate on a trade the desk opened, the full rate
    // on one bought by hand. The counter and the cards read the same figure, so
    // the note beside the number says exactly what has been taken off.
    const exitFees = () => Math.round(ex().list().reduce((a, x) =>
      a + (x.qty || 0) * x.price * (x.heldFee || 0), 0) * 100) / 100;
    const exitText = () => "$" + exitFees().toLocaleString("en-US",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const hand = ex().list().find((x) => x.id === d1.id) || {};
    ok("a name bought by hand is carried at the full listing rate",
      Math.abs(hand.heldFee - hand.fee) <= 1e-9,
      hand.ticker + " " + (hand.heldFee * 100).toFixed(2) + "% exit against " +
        (hand.fee * 100).toFixed(2) + "% the listing charges");
    const plNode = readPl();
    ok("the exchange shows an open P/L counter", !!plNode && /Open P\/L/i.test(plNode.text),
      plNode && plNode.text);
    // The figure already pays the exit, so it sits under the raw move on the
    // tape; the pill says which rate it is priced at, beside the number.
    ok("the counter names the exit commission it has already taken off",
      !!plNode && plNode.text.indexOf("after " + exitText() + " exit commission") !== -1,
      plNode && plNode.text + " vs " + exitText());
    ok("the counter shows the open book alone, with no banked figure on it",
      !!plNode && !/banked/i.test(plNode.text), plNode && plNode.text);
    ok("the counter matches the holdings, their cost and the exit commission",
      !!plNode && plNode.value !== null && Math.abs(plNode.value - expectedPl()) <= 0.011 &&
      plNode.cls.includes(expectedPl() > 0 ? "rift-pl-up" : expectedPl() < 0 ? "rift-pl-down" : "rift-pl-flat"),
      plNode && plNode.value + " vs " + expectedPl() + ", class " + (plNode && plNode.cls));
    ok("a seven-figure counter is grouped so it scans",
      !plNode || Math.abs(plNode.value) < 1000 || /\$\d{1,3}(,\d{3})+\.\d\d/.test(plNode.text),
      plNode && plNode.text);
    const count = ex().list().length;
    const buys = Array.from(doc.querySelectorAll('#rift-bank-list .rift-buy-row .btn'));
    const sells = Array.from(doc.querySelectorAll('#rift-bank-list .rift-sell-row .btn'));
    ok("every card has four buy buttons and four sell buttons",
      buys.length === count * 4 && sells.length === count * 4,
      buys.length + " buy / " + sells.length + " sell for " + count + " cards");
    ok("the buy buttons are green and read 25/50/75/100%",
      buys.every((b) => b.classList.contains("rift-buy") && b.getAttribute("data-act") === "stockBuy") &&
      ["25", "50", "75", "100"].every((t) => buys.slice(0, 4).some((b) => b.textContent.trim() === "Buy " + t + "%")),
      buys.slice(0, 4).map((b) => b.textContent.trim()).join(" "));
    ok("the sell buttons are red and read 25/50/75/100%",
      sells.every((b) => b.classList.contains("rift-sell") && b.getAttribute("data-act") === "stockSell") &&
      ["25", "50", "75", "100"].every((t) => sells.slice(0, 4).some((b) => b.textContent.trim() === "Sell " + t + "%")),
      sells.slice(0, 4).map((b) => b.textContent.trim()).join(" "));
    ok("the old buy-ten and sell-all buttons are gone",
      !/\bBuy 10\b|\bSell all\b|\bBuy 1 ·/.test(doc.querySelector("#rift-bank-list").textContent || ""));

    const heldBefore = ex().held(d0.id);
    const priceNow = ex().list().find((x) => x.id === d0.id).price;
    const expectQty = Math.floor((st().player.cash * 0.25) / (priceNow * (1 + d0.fee)));
    const buySel = '#rift-bank-list [data-act="stockBuy"][data-stock="' + d0.id + '"][data-frac="0.25"]';
    const buyBtn = doc.querySelector(buySel);
    ok("the first listing has a quarter-cash buy button", !!buyBtn);
    if (buyBtn && !buyBtn.disabled) {
      (doc.querySelector(buySel) || buyBtn).click();
      await wait(400);
      const gotQty = ex().held(d0.id) - heldBefore;
      const plAfter = readPl();
      const plWant = expectedPl();
      ok("the open P/L tracks every holding after a buy",
        !!plAfter && plAfter.value !== null && Math.abs(plAfter.value - plWant) <= 0.011 &&
        plAfter.cls.includes(plWant > 0 ? "rift-pl-up" : plWant < 0 ? "rift-pl-down" : "rift-pl-flat"),
        "shown " + (plAfter && plAfter.value) + ", expected " + plWant + ", class " + (plAfter && plAfter.cls));
      const tipQty = Number((buyBtn.title || "").split(" ")[0]);
      ok("the card promises the same share count the buy fills",
        tipQty > 0 && tipQty === gotQty, "tooltip " + tipQty + ", filled " + gotQty);
      ok("clicking buy 25% spends a quarter of the money held",
        gotQty > 0 && Math.abs(gotQty - expectQty) <= 1,
        heldBefore + " -> " + ex().held(d0.id) + ", expected +" + expectQty);
      ok("a percentage order is not clipped by the desk's share cap",
        ex().maxOrder ? gotQty > ex().maxOrder || expectQty <= ex().maxOrder : true,
        gotQty + " bought, cap " + ex().maxOrder);
      const sellSel = '#rift-bank-list [data-act="stockSell"][data-stock="' + d0.id + '"][data-frac="0.5"]';
      const sellBtn = doc.querySelector(sellSel);
      ok("the same card has a half-holding sell button", !!sellBtn && !sellBtn.disabled);
      if (sellBtn && !sellBtn.disabled) {
        const heldMid = ex().held(d0.id);
        (doc.querySelector(sellSel) || sellBtn).click();
        await wait(400);
        const sold = heldMid - ex().held(d0.id);
        ok("clicking sell 50% halves the holding",
          sold >= Math.floor(heldMid * 0.5) && sold <= Math.ceil(heldMid * 0.5),
          heldMid + " -> " + ex().held(d0.id));
        const allSel = '#rift-bank-list [data-act="stockSell"][data-stock="' + d0.id + '"][data-frac="1"]';
        const allBtn = doc.querySelector(allSel);
        ok("the same card has a sell-all button", !!allBtn && !allBtn.disabled);
        if (allBtn && !allBtn.disabled) {
          (doc.querySelector(allSel) || allBtn).click();
          await wait(400);
          ok("clicking sell 100% clears what is left",
            ex().held(d0.id) === 0, "holding " + ex().held(d0.id));
        }
      }
    }
  }

  /* =======================================================================
     M22: the thirty-five Torn stocks in systems/exchange.js. Everything below
     reads that module alone, on a state of its own and a clock of its own, so
     the synthetic desk above keeps its seeded tape. */
  {
    const E = w.RC.exchange;
    const D = 24 * HOUR;
    let at = Date.UTC(2026, 0, 4, 12, 0, 0), roll = 0.5;
    w.RC.env.provide(() => at, () => roll);

    const TICKERS = ["ASS", "BAG", "CNC", "EWM", "ELT", "EVL", "FHG", "GRN", "CBD", "HRG", "IIL", "IOU",
      "IST", "LAG", "LOS", "LSC", "MCS", "MSG", "MUN", "PRN", "PTS", "SYM", "SYS", "TCP", "TMI", "TGP",
      "TCT", "TSB", "TCC", "THS", "TCI", "TCM", "WSU", "WLT", "YAZ"];
    const s = w.RC.save.newGame();
    s.player.points = 500;
    s.player.cash = 1000000000000000;
    s.player.level = 1;

    // the sheet
    ok("M22 lists thirty-five stocks", E.STOCKS.length === 35, String(E.STOCKS.length));
    ok("M22 carries every printed ticker", TICKERS.every((t) => E.stockById(t)),
      TICKERS.filter((t) => !E.stockById(t)).join(","));
    ok("M22 reads the printed first blocks, types and cycles",
      E.stockById("ASS").block === 1000000 && E.stockById("FHG").block === 2000000 &&
      E.stockById("PTS").block === 10000000 && E.stockById("ELT").type === "Passive" &&
      E.stockById("CNC").cycle === 31 && E.stockById("FHG").cycle === 7, "FHG/A 7d");
    ok("M22 opens at the agreed prices",
      E.stockById("ASS").price === 359 && E.stockById("TSB").price === 1165 &&
      E.stockById("YAZ").price === 52 && E.stockById("PTS").price === 80);
    const vols = E.STOCKS.map((st) => st.vol);
    ok("every stock has a fixed coefficient between 0.2% and 2%",
      vols.every((v) => v >= 0.002 && v <= 0.02),
      Math.min(...vols) + " to " + Math.max(...vols));
    ok("the smallest coefficient is 0.2% and the largest is 2%",
      Math.min(...vols) === 0.002 && Math.max(...vols) === 0.02,
      "min " + (Math.min(...vols) * 100) + "%, max " + (Math.max(...vols) * 100) + "%");
    const smallest = E.STOCKS.reduce((a, b) => (b.vol < a.vol ? b : a), E.STOCKS[0]);
    let fine = 0;
    for (let i = 0; i <= 100; i++) {
      const next = E.priceStep(smallest, 100, () => i / 100);
      fine = Math.max(fine, Math.abs(next / 100 - 1));
    }
    ok("the smallest stock moves no more than 0.2% in one minute",
      smallest.id === "YAZ" && fine <= 0.002 + 1e-6,
      smallest.id + " " + (fine * 100).toFixed(4) + "%");

    // the ticker
    const noTicker = (() => { try { E.buy(s, "FHG"); return null; } catch (e) { return e.message; } })();
    ok("M22 refuses a trade without the Stock Ticker",
      noTicker === "You need a Stock Ticker to trade.", noTicker);
    const p0 = s.player.points;
    const tick = E.buyTicker(s);
    ok("the Stock Ticker costs 50 points, at any level",
      tick.ok === true && s.player.points === p0 - 50 && E.hasTicker(s) && s.player.level === 1,
      "points " + s.player.points);
    ok("and is bought once",
      (() => { try { E.buyTicker(s); return false; } catch (e) { return e.message === "You already hold a Stock Ticker."; } })());

    // the blocks: each one doubles the one before
    const cash0 = s.player.cash;
    const b1 = E.buy(s, "FHG");
    ok("the first block is 2,000,000 shares at the tape price",
      b1.shares === 2000000 && Math.abs(b1.cost - 2000000 * b1.price) < 1,
      b1.shares + " @ " + b1.price);
    ok("buying carries no tax", s.player.cash === cash0 - b1.cost, String(s.player.cash - cash0));
    const b2 = E.buy(s, "FHG"), b3 = E.buy(s, "FHG");
    ok("the second block is twice the shares", b2.shares === 4000000, String(b2.shares));
    ok("and the third twice again", b3.shares === 8000000, String(b3.shares));
    ok("the position merges into one holding", E.heldOf(s, "FHG").qty === 14000000 &&
      E.heldOf(s, "FHG").blocks === 3, String(E.heldOf(s, "FHG").qty));
    ok("the merged position carries an average price", E.heldOf(s, "FHG").avg > 0,
      String(E.heldOf(s, "FHG").avg));

    // MCS stops at ten blocks
    for (let i = 0; i < 10; i++) { try { E.buy(s, "MCS"); } catch (e) {} }
    const mcsLeft = (() => { try { E.buy(s, "MCS"); return null; } catch (e) { return e.message; } })();
    ok("MCS stops at ten blocks", mcsLeft === "MCS stops at 10 blocks.", mcsLeft);

    // the sale: 0.1%, newest first
    const hFhg = E.heldOf(s, "FHG");
    const newest = hFhg.lots[hFhg.lots.length - 1].price;
    const before = s.player.cash;
    const sale = E.sell(s, "FHG", 2000000);
    ok("selling charges 0.1% and nothing else",
      Math.abs(sale.fee - Math.round(sale.gross * 0.001 * 100) / 100) < 0.011 &&
      Math.abs((s.player.cash - before) - (sale.gross - sale.fee)) < 0.02,
      "fee " + sale.fee);
    ok("the newest purchase is sold first", Math.abs(sale.basis - 2000000 * newest) < 1,
      sale.basis + " vs " + 2000000 * newest);
    ok("the rest of the position stays", E.heldOf(s, "FHG").qty === 12000000,
      String(E.heldOf(s, "FHG").qty));

    // a minute of the tape, and the coefficient
    const fhg = E.stockById("FHG");
    const start = E.priceOf(s, "FHG");
    let worst = 0;
    for (let i = 0; i < 500; i++) {
      const next = E.priceStep(fhg, 100, w.Math.random);
      worst = Math.max(worst, Math.abs(next / 100 - 1));
    }
    ok("a minute's move stays inside the stock's own coefficient",
      worst <= fhg.vol + 0.0002, (worst * 100).toFixed(3) + "% vs " + (fhg.vol * 100) + "%");
    const stepped = E.tickPrices(s, 60 * 1000);
    ok("the tape steps once a minute", stepped === 1 && E.priceOf(s, "FHG") !== start,
      "steps " + stepped + ", " + start + " -> " + E.priceOf(s, "FHG"));
    ok("and not for half a minute", E.tickPrices(s, 30 * 1000) === 0);

    // a year of flat rolls is the 10% drift, and a hot stock can double
    const flat = w.RC.save.newGame();
    for (let i = 0; i < 53; i++) E.tickPrices(flat, 7 * 24 * HOUR);
    const year = E.priceOf(flat, "TCT") / E.stockById("TCT").price;
    ok("a quiet year grows the price by about 10%", Math.abs(year - 1.1) < 0.002,
      (year * 100).toFixed(2) + "%");
    roll = 0.75;
    const move = w.RC.save.newGame();
    E.tickPrices(move, 60 * 1000);
    ok("one minute moves a price inside the coefficient",
      E.priceOf(move, "FHG") !== E.stockById("FHG").price, String(E.priceOf(move, "FHG")));
    roll = 1;
    const hot = w.RC.save.newGame();
    E.tickPrices(hot, 30 * 24 * HOUR);
    const month = E.priceOf(hot, "PTS") / E.stockById("PTS").price;
    ok("a hot stock can double in a month, with no ceiling", month > 2,
      (month * 100).toFixed(0) + "%");
    roll = 0.5;

    // the economy sets the base, and a trade moves the price for a while
    const eco = w.RC.save.newGame();
    eco.player.cash = 1000000;
    const base0 = E.baseOf(eco, "LAG");
    const quiet = E.priceOf(eco, "LAG");
    ok("a stock's base is its printed price against the city's money",
      Math.abs(base0 / E.stockById("LAG").price - 1) < 0.00001 && Math.abs(quiet - base0) < 0.01,
      base0 + " vs " + E.stockById("LAG").price);
    eco.player.cash += E.moneyInGame(eco);
    ok("doubling the money in the game doubles the base",
      Math.abs(E.baseOf(eco, "LAG") / base0 - 2) < 0.000001,
      (E.baseOf(eco, "LAG") / base0).toFixed(9));
    ok("and the price follows the base", Math.abs(E.priceOf(eco, "LAG") / quiet - 2) < 0.001,
      (E.priceOf(eco, "LAG") / quiet).toFixed(6));

    const small = w.RC.save.newGame();
    small.player.cash = 1000000000000;
    const bigBase = E.baseOf(small, "LAG");
    small.player.cash = 0;
    ok("a smaller economy gives a smaller base", E.baseOf(small, "LAG") < bigBase,
      bigBase + " -> " + E.baseOf(small, "LAG"));

    const holder = w.RC.save.newGame();
    holder.stocks.ticker = true; holder.player.cash = 1000000000;
    const money0 = E.moneyInGame(holder);
    E.buy(holder, "LAG");
    ok("a share position counts as money in the game",
      Math.abs(E.moneyInGame(holder) / money0 - 1) < 0.01,
      (E.moneyInGame(holder) / money0).toFixed(6));

    const mover = w.RC.save.newGame();
    mover.stocks.ticker = true; mover.player.cash = 1000000000;
    const beforeBuy = E.priceOf(mover, "LAG");
    E.buy(mover, "LAG");
    const press0 = E.pressureOf(mover, "LAG");
    ok("a buy lifts the price for a while",
      E.priceOf(mover, "LAG") > beforeBuy && press0 > 0 && press0 <= E.IMPACT_CAP,
      beforeBuy + " -> " + E.priceOf(mover, "LAG"));
    E.sell(mover, "LAG", 375000);
    ok("a sell takes the push down", E.pressureOf(mover, "LAG") < press0,
      (E.pressureOf(mover, "LAG") * 100).toFixed(2) + "%");
    E.sell(mover, "LAG", 375000);
    ok("a bought block and a sold block cancel the push",
      Math.abs(E.pressureOf(mover, "LAG")) < 1e-9 &&
      Math.abs(E.priceOf(mover, "LAG") - E.baseOf(mover, "LAG")) < 0.01,
      String(E.priceOf(mover, "LAG")) + " vs base " + E.baseOf(mover, "LAG"));

    const decay = w.RC.save.newGame();
    decay.stocks.ticker = true; decay.player.cash = 1000000000;
    E.buy(decay, "LAG");
    const lift0 = E.pressureOf(decay, "LAG");
    E.tickPrices(decay, 24 * 60 * 60 * 1000);
    ok("the lift of a buy halves in a day",
      Math.abs(E.pressureOf(decay, "LAG") / lift0 - 0.5) < 0.001,
      (E.pressureOf(decay, "LAG") / lift0).toFixed(4));
    E.tickPrices(decay, 7 * 24 * 60 * 60 * 1000);
    const home = E.priceOf(decay, "LAG"), homeBase = E.baseOf(decay, "LAG");
    ok("and the price returns to its base on its own",
      Math.abs(home / homeBase - 1) < 0.005 && Math.abs(E.pressureOf(decay, "LAG")) < 0.0001,
      (home / homeBase).toFixed(6));

    // the trading gates
    const gate = (setup) => { const c = w.RC.save.newGame(); c.player.cash = 1e9; c.stocks.ticker = true; setup(c); try { E.buy(c, "ASS"); return null; } catch (e) { return e.message; } };
    ok("no trade from a hospital bed", gate((c) => { c.player.hospitalUntil = at + HOUR; }) === "You cannot trade from a hospital bed.");
    /* Torn: Patch #61 keeps the stock market open in a cell. */
    ok("a trade is allowed from a cell", gate((c) => { c.player.jailUntil = at + HOUR; }) === null);
    ok("no trade while travelling", gate((c) => { c.player.travel = { to: "hawaii_honolulu" }; }) === "You cannot trade while you are travelling.");

    // the payouts, the cron and the 24 hour window
    const pay = w.RC.save.newGame();
    pay.player.cash = 1e15; pay.stocks.ticker = true;
    E.buy(pay, "FHG");
    const h = E.heldOf(pay, "FHG");
    ok("an active block starts its 7 day count when it is bought",
      h.dueAt === at + 7 * D, String(h.dueAt - at));
    at += 7 * D + HOUR;
    E.cron(pay, at);
    ok("the midnight cron marks the payout ready", h.ready === true && h.claimBy === at + D,
      "ready " + h.ready);
    const cashBefore = pay.player.cash;
    const got = E.collect(pay, "FHG");
    ok("collecting pays the block and restarts the count",
      got.ok === true && pay.player.cash === cashBefore + E.PACK_CASH && h.dueAt === at + 7 * D,
      "cash +" + (pay.player.cash - cashBefore));
    ok("a payout cannot be collected twice",
      (() => { try { E.collect(pay, "FHG"); return false; } catch (e) { return e.message === "That payout is not ready yet."; } })());
    // a missed 24 hour window delays the next payout instead of deleting it
    at = h.dueAt + HOUR;
    E.cron(pay, at);
    ok("a matured payout is ready again", h.ready === true);
    at += 2 * D;
    E.cron(pay, at);
    ok("a missed window restarts the count, the payout is not lost",
      h.ready === false && h.dueAt === at + 7 * D, String(h.dueAt - at));
    // a block bought mid-cycle does not reset the count
    const mid = w.RC.save.newGame();
    mid.player.cash = 1e15; mid.stocks.ticker = true;
    E.buy(mid, "FHG");
    const due0 = E.heldOf(mid, "FHG").dueAt;
    E.buy(mid, "FHG");
    ok("a second block does not reset the cycle", E.heldOf(mid, "FHG").dueAt === due0);
    const collector = w.RC.save.newGame();
    collector.player.cash = 1e15; collector.stocks.ticker = true;
    E.buy(collector, "FHG"); E.buy(collector, "FHG");
    at = E.heldOf(collector, "FHG").dueAt + HOUR;
    E.cron(collector, at);
    const two = E.collect(collector, "FHG");
    ok("a payout pays once for every block held", two.granted.cash === 2 * E.PACK_CASH,
      String(two.granted.cash));

    // the passive benefits, and the modules that serve them
    const ben = w.RC.save.newGame();
    ben.player.cash = 1e15; ben.player.level = 20; ben.player.points = 1000;
    ben.stocks.ticker = true;
    ok("a passive block is silent until seven days pass",
      (E.buy(ben, "WLT"), E.bonus(ben, "WLT") === 0));
    E.heldOf(ben, "WLT").openedAt = at - 8 * D;
    ok("and pays after them", E.bonus(ben, "WLT") > 0 && E.bonuses(ben).includes("WLT"));
    const traveller = w.RC.save.newGame();
    traveller.player.cash = 1e15; traveller.player.level = 20; traveller.stocks.ticker = true;
    E.buy(traveller, "WLT"); E.heldOf(traveller, "WLT").openedAt = at - 8 * D;
    const jet = w.RC.travel.fly(traveller, "mexico_ciudad_juarez", "wlt", at);
    ok("WLT opens the private jet in travel", jet.ok === true && jet.cost === 0, "cost " + jet.cost);
    E.buy(ben, "IST"); E.heldOf(ben, "IST").openedAt = at - 8 * D;
    const course = w.RC.education.COURSES.find((c) => c.fee > 0 && c.req.length === 0);
    ben.player.education = null;
    const beforeCash = ben.player.cash;
    const en = w.RC.education.enroll(ben, course.id);
    ok("IST makes a course free", en.ok === true && ben.player.cash === beforeCash,
      "$" + (beforeCash - ben.player.cash));
    E.buy(ben, "WSU"); E.heldOf(ben, "WSU").openedAt = at - 8 * D;
    const slow = w.RC.save.newGame(); slow.player.level = 20;
    const withWsu = w.RC.education.remainingDays(ben, course);
    const without = w.RC.education.remainingDays(slow, course);
    ok("WSU shortens a course by 10%", withWsu != null && withWsu < without,
      withWsu + " vs " + without);
    E.buy(ben, "TCM"); E.heldOf(ben, "TCM").openedAt = at - 8 * D;
    ok("TCM adds 10% racing skill in that module",
      w.RC.racing.raceSkillGain(4, 6, 2, true, false, true) > w.RC.racing.raceSkillGain(4, 6, 2, true, false, false));
    E.buy(ben, "ELT"); E.heldOf(ben, "ELT").openedAt = at - 8 * D;
    const house = w.RC.property.PROPERTIES.find((r) => r.cost === 25000);
    const plain = w.RC.save.newGame();
    plain.player.cash = 1e9;
    const paid1 = w.RC.property.buyProperty(plain, house.id).cost;
    const paid2 = w.RC.property.buyProperty(ben, house.id).cost;
    ok("ELT takes 10% off a house", paid2 === Math.round(paid1 * 0.9),
      paid2 + " vs " + paid1);
    E.buy(ben, "LOS"); E.heldOf(ben, "LOS").openedAt = at - 8 * D;
    ok("LOS reads as 25% more mission pay", E.bonus(ben, "LOS") === 0.25);
    E.buy(ben, "TCP"); E.heldOf(ben, "TCP").openedAt = at - 8 * D;
    E.buy(ben, "TGP"); E.heldOf(ben, "TGP").openedAt = at - 8 * D;
    E.buy(ben, "TCI"); E.heldOf(ben, "TCI").openedAt = at - 8 * D;
    ok("TCP, TGP and TCI read as 10% each",
      E.bonus(ben, "TCP") === 0.10 && E.bonus(ben, "TGP") === 0.10 && E.bonus(ben, "TCI") === 0.10);
    const ratePlain = w.__rift.bank.rate("term", plain);
    const rateTci = w.__rift.bank.rate("term", ben);
    ok("TCI lifts the bank's own weekly rate by 10%, in the number",
      ratePlain > 0 && Math.abs(rateTci / ratePlain - 1.10) < 1e-9,
      (ratePlain * 100).toFixed(4) + "% -> " + (rateTci * 100).toFixed(4) + "%");
    const unwired = ["IIL", "SYS", "MSG", "YAZ"];
    ok("IIL, SYS, MSG and YAZ wait for a module and are marked so",
      unwired.every((c) => E.UNWIRED.includes(c)) && E.UNWIRED.length === 4 &&
      unwired.every((c) => E.BONUS_SIZE[c] > 0), E.UNWIRED.join(","));
    ok("the old \"stock\" action still reaches the market",
      w.RC.actions.has("stock") && w.RC.actions.has("marketBuy") && w.RC.actions.has("marketSell"));
    ok("TGP lifts the company's advertising figure",
      w.RC.companies.advertising({ adSpend: 100000 }, ben) >
      w.RC.companies.advertising({ adSpend: 100000 }, plain));

    // the awards
    const awards = w.RC.save.newGame();
    awards.player.cash = 1e12; awards.stocks.ticker = true;
    E.buy(awards, "TCT");
    const st8 = E.stateOf(awards).stats;
    st8.invested = 100000000; st8.collected = 100; st8.bestSale = 100000000;
    st8.sales = 50; st8.profit = 1000000000;
    const won = E.checkAwards(awards);
    ok("the ten awards are registered", E.AWARDS.length === 10, String(E.AWARDS.length));
    ok("Moneybags, Dividend, City Slicker, Tendies and Stock Analyst land",
      ["moneybags", "dividend", "city_slicker", "tendies", "stock_analyst"].every((id) => won.includes(id)),
      won.join(","));
    ok("Bullish lands on a billion of profit, and an award is given once",
      won.includes("bullish") && E.checkAwards(awards).length === 0);
  }

  console.log(out.join("\n"));
  const failed = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " exchange checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(out.join("\n")); console.error("crashed", e); process.exit(1); });
