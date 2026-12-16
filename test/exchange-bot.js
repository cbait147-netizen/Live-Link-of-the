/* The Exchange desk: four working order types, short selling and the
   auto-desk that trades a moving-average trend. The order book, the short leg
   and the bot's own readout are read back from the shim, and the tab is walked
   for the on/off switch beside the P/L counter. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { LCG, withSeed } = require("./lcg");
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
const RULES = ["trend", "breakout", "momentum", "swing", "meanrev", "news", "gap", "squeeze", "rs", "pairs", "carry"];
const RULE_LABEL = {
  trend: "trend", breakout: "breakout", momentum: "momentum", swing: "swing",
  meanrev: "mean reversion", news: "news", pairs: "pairs", carry: "carry",
  gap: "gap", squeeze: "squeeze", rs: "relative strength"
};

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};

(async () => {
  require("./load")(w);
  const doc = w.document;
  const st = () => w.__rift.state;
  const cash = () => st().player.cash;
  const ex = () => w.__rift.exchange;

  // The tape is random by design. It runs on one fixed seed here so a budget
  // readout can never fail on the draw alone: the same tape steps the same way
  // on every run, and every threshold it is held to is left as it was.
  w.Math.random = LCG(0x6f);
  // A controlled clock: the tape steps on time, so the test drives it. It is
  // frozen before the reset, so the tape's own start time is the instant the
  // test steps from: the number of steps then comes from the steps asked for,
  // not from however long the reset happened to take on this run.
  let clock = w.Date.now();
  w.Date.now = () => clock;
  await act("reset");
  await act("rename", { name: "Desk Vane" });
  await act("grantCash");

  const advance = async (steps) => { clock += steps * ex().stepMs; await act("refresh"); };

  const s = () => ex().list();
  const d0 = s()[0];
  const p0 = () => ex().price(d0.id);
  // The tape keeps every price inside its listing's own band and pulls a price
  // written outside it straight back to the cap, so a position the test drives
  // is opened from the listing price: a mark 15% either way is still inside the
  // band. Opening at a cap instead leaves no room to mark a winner at all.
  const park = (id) => {
    const row = w.__rift.state.exchange.rows[id];
    const d = s().find((l) => l.id === id);
    row.p = d.base;
    row.prev = d.base;
  };

  // ---------------------------------------------------------- the order types
  ok("the desk trades twenty-four listings before any order", s().length === 24, String(s().length));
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
  ok("a short sale never banks the price of the shares",
    Math.abs((cash() - beforeShort) + rs.result.fee) <= 0.02,
    money(cash() - beforeShort) + " moved, " + money(rs.result.fee) + " of it the entry commission");
  const shortList = ex().list().find((x) => x.id === d1.id);
  ok("the listing reports the short leg", shortList.shortQty === qtyShort, String(shortList.shortQty));
  const longValue = ex().list().reduce((a, x) => a + (x.qty > 0 ? x.qty * x.price : 0), 0);
  ok("the book's value is the shares held outright, the short carried in the cash",
    Math.abs(ex().value() - longValue) <= 1,
    money(ex().value()) + " vs " + money(longValue));
  // Both legs are charged: the sale banks its proceeds less the commission on
  // the way in, and the cover costs the price plus the commission on the way out.
  ok("the short carries a profit against its entry, after both commissions",
    Math.abs(shortList.shortPl -
      (shortList.shortEntry * qtyShort * (1 - shortList.fee) -
        shortList.price * qtyShort - shortList.price * qtyShort * shortList.fee)) <= 0.02,
    money(shortList.shortPl));

  // The cash on the player is a live figure: a step of the tape moves it by what
  // the short's own mark moved, so it rises and falls with the position instead
  // of jumping by the sale price when the short opens.
  const markRow = () => ex().list().find((x) => x.id === d1.id);
  // The wallet carries the position's mark, which is the tape against the entry
  // and nothing else: the exit commission belongs to the cover, so the fee-inclusive
  // P/L only agrees with a step while the tape has barely moved.
  const markOf = () => ((w.__rift.state.exchange.shorts[d1.id] || {}).mark) || 0;
  const liveCash0 = cash(), liveMark0 = markOf();
  await advance(1);
  ok("the cash on you is marked live against the tape",
    Math.abs((cash() - liveCash0) - (markOf() - liveMark0)) <= 0.02,
    (cash() - liveCash0).toFixed(4) + " wallet, " + (markOf() - liveMark0).toFixed(4) + " mark");

  ok("the desk keeps a short margin between a tenth and a half",
    ex().margin > 0.1 && ex().margin < 0.5, String(ex().margin));
  const rich = s().slice().sort((a, b) => b.price - a.price)[0];
  const huge = Math.floor(cash() / (ex().price(rich.id) * ex().margin)) + 1000;
  ok("the oversized short is still inside the desk's fill cap", huge <= ex().maxOrder, huge + " of " + ex().maxOrder);
  const rbig = await act("stockShort", { id: rich.id, qty: huge });
  ok("a short too big for the cash behind it is refused", !!rbig.error, rbig.error);

  const divStart = w.Date.now();
  const beforeDiv = cash();
  const divRate = ex().dividend(d1.id);
  const pxBeforeDiv = markRow().price;
  await advance(Math.round(DAY / ex().stepMs) + 1);
  const openShort = ex().shorted(d1.id);
  const pxAfterDiv = markRow().price;
  // The day's rent and bills move the wallet outside the exchange, so they are
  // taken back out of the change; what is left has to be the tape's own move on
  // the short less the dividend it owed, because the wallet carries the mark.
  const divLiving = (st().events || []).filter((e) => e.at >= divStart && /^Cost of living: \$/.test(e.text))
    .reduce((a, e) => a + parseFloat(e.text.replace(/^Cost of living: \$/, "").replace(/,/g, "")), 0);
  const divMark = qtyShort * (pxBeforeDiv - pxAfterDiv) - divRate * qtyShort;
  ok("a short pays the dividend out of its own mark instead of collecting it",
    Math.abs((cash() - beforeDiv + divLiving) - divMark) <= 1.5,
    money(cash() - beforeDiv) + " wallet, " + money(divMark) + " mark " + money(divRate * qtyShort) + " of it the dividend");
  ok("the short survived the dividend step", openShort === qtyShort, String(openShort));

  const beforeCover = cash();
  const qtyAtCover = ex().shorted(d1.id);
  const pxAtCover = ex().price(d1.id);
  const cover = await act("stockCover", { id: d1.id, all: 1 });
  ok("a short can be bought back", !cover.error && ex().shorted(d1.id) === 0, cover.error);
  // The wallet was already carrying the marked position, so the cover settles
  // the step the price moved and the commission on buying the shares back. The
  // price of the shares never leaves the wallet again.
  ok("covering settles the marked position and pays only the exit commission",
    Math.abs((cash() - beforeCover) - (qtyAtCover * (pxAtCover - cover.result.price) - cover.result.fee)) <= 0.02,
    money(cash() - beforeCover) + " wallet for a " + money(qtyAtCover * (pxAtCover - cover.result.price)) +
      " move and " + money(cover.result.fee) + " commission");
  ok("covering books the profit on the short", typeof cover.result.pl === "number", String(cover.result.pl));

  // A slice of a short taken on the step the tape moved: the covered shares'
  // profit is banked and what is left of the mark is re-priced at this step, so
  // the wallet keeps the move the shares still held made. Reading the cash
  // against a stale mark is what let the wallet and the book drift apart.
  const slicer = s().find((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0 &&
    cash() > 120 * l.price * (1 + ex().margin));
  if (slicer) {
    park(slicer.id);
    await act("stockShort", { id: slicer.id, qty: 120 });
    const srow = st().exchange.rows[slicer.id];
    srow.p = Math.round(srow.p * 0.9 * 100) / 100;   // the tape moved; the mark has not
    const markWas = (st().exchange.shorts[slicer.id] || {}).mark || 0;
    const cashBeforeSlice = cash();
    const slice = await act("stockCover", { id: slicer.id, qty: 48 });
    const markLeft = (st().exchange.shorts[slicer.id] || {}).mark || 0;
    ok("a slice on the step the tape moved leaves the rest of the mark on the wallet",
      !slice.error && ex().shorted(slicer.id) === 72 &&
        Math.abs((cash() - cashBeforeSlice) - ((slice.result || {}).pl + markLeft - markWas)) <= 0.02,
      slice.error || money(cash() - cashBeforeSlice) + " wallet vs " +
        money(((slice.result || {}).pl || 0) + markLeft - markWas) + " (banked " +
        money((slice.result || {}).pl || 0) + ", left " + money(markLeft) + ", carried " + money(markWas) + ")");
    await act("stockCover", { id: slicer.id, all: 1 });
  }

  // A one-day step also runs the desk's daily charges (rent, bills, travel).
  // A dividend on a held long is cash in and basis out, so the reported long
  // P/L moves by exactly the cash the wallet was credited. Run with the book
  // flat, so no short mark moves the wallet against the credit in that step.
  const longBefore = ex().held(d0.id);
  if (longBefore > 0) {
    const costOf = () => s().find((l) => l.id === d0.id).cost;
    const costBefore = costOf();
    const lrate = ex().dividend(d0.id);
    // The living charge moves cash outside the exchange. The dividend is the
    // part of the change that the cost basis gives up, so the check compares
    // against that.
    const stepStart = w.Date.now();
    const cashL0 = cash();
    await advance(Math.round(DAY / ex().stepMs) + 1);
    const costDrop = costBefore - costOf();
    const wallet = cash() - cashL0;
    // The living charge is logged in whole dollars; the rest of the wallet
    // change is the dividend. Strip that charge out, then the credit must
    // equal the cost basis it came off.
    const living = (st().events || []).filter((e) => e.at >= stepStart && /^Cost of living: \$/.test(e.text))
      .reduce((a, e) => a + parseFloat(e.text.replace(/^Cost of living: \$/, "").replace(/,/g, "")), 0);
    const credit = wallet + living;
    ok("a held long's dividend is paid at the desk's rate on the shares held",
      costDrop > 0 && Math.abs(costDrop - lrate * longBefore) <= 1, money(costDrop));
    ok("the dividend comes off the long's cost basis by the cash credited",
      Math.abs(credit - costDrop) <= 1.5, money(credit) + " vs " + money(costDrop));
  }

  // A short carried over from a save written before the mark existed has no
  // mark on it. It starts from where the tape stands and the wallet is left
  // exactly as it is: the shares in a position never move the cash.
  const legacy = s().find((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0 &&
    cash() > 3 * l.price * (1 + ex().margin));
  if (legacy) {
    await act("stockShort", { id: legacy.id, qty: 3 });
    const raw = st().exchange.shorts[legacy.id];
    const banked = raw.cost;
    delete raw.mark;
    const legacyCash = cash();
    const legacyRow = ex().list().find((l) => l.id === legacy.id);
    const markNow = st().exchange.shorts[legacy.id].mark;
    ok("an old save keeps its cash still when a short is first carried as a mark",
      cash() === legacyCash && typeof markNow === "number" && legacyRow.qty === 0,
      money(cash() - legacyCash) + " moved on the first read, mark " + money(markNow));
    const settledCash = cash();
    ex().list();
    ok("reading the book again does not move the money either",
      cash() === settledCash, money(cash() - settledCash) + " on the second read");
    const beforeCover = cash();
    const legacyCover = await act("stockCover", { id: legacy.id, all: 1 });
    const moved = cash() - beforeCover;
    ok("closing that short charges its loss or pays its profit, never the shares",
      legacyCover.result.qty === 3 && Math.abs(moved) < banked / 3,
      money(moved) + " moved on " + money(banked) + " of shares");
  }

  // A profit still open on a short is not money the player can bank: the account
  // takes only what is settled, and what is left on you is exactly the mark.
  const marked = s().find((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  if (marked) {
    park(marked.id);
    await act("stockShort", { id: marked.id, qty: 20 });
    const mrow = st().exchange.rows[marked.id];
    mrow.p = Math.round(mrow.p * 0.85 * 100) / 100;
    await advance(1);
    const markNow = st().exchange.shorts[marked.id].mark;
    const cashNow = cash(), balNow = st().bank.balance;
    ok("a short that is up leaves a real profit on the tape", markNow > 1, money(markNow));
    await act("bankDeposit", { all: 1 });
    const leftOnYou = cash(), bankedNow = st().bank.balance - balNow;
    ok("deposit all banks the settled money and leaves the open profit on you",
      Math.abs((cashNow - bankedNow) - leftOnYou) <= 2 && leftOnYou > 1 && markNow > leftOnYou * 0.5,
      money(bankedNow) + " banked, " + money(leftOnYou) + " left of a " + money(markNow) + " mark");
    await act("stockCover", { id: marked.id, all: 1 });
    await act("grantCash");
  }

  // A loss that outgrew the wallet is a debt: closing the short charges it in
  // full instead of rounding what is owed away to zero.
  const deep = s().find((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  if (deep) {
    park(deep.id);
    st().player.cash = 3000;
    await act("stockShort", { id: deep.id, qty: 40 });
    st().player.cash = 50;
    const drow = st().exchange.rows[deep.id];
    drow.p = Math.round(drow.p * 1.15 * 100) / 100;
    await advance(1);
    const drowning = cash();
    ok("a short that lost more than the wallet leaves it in the red",
      drowning < 0, money(drowning));
    await act("stockCover", { id: deep.id, all: 1 });
    ok("closing it charges the whole loss instead of rounding it to nothing",
      cash() < 0, money(cash()));
    await act("grantCash");
  }

  // ------------------------------------------------------- the order history
  const hist = ex().history();
  ok("closing a trade writes it to the order history", hist.length >= 2, hist.length + " closed");
  const longRec = hist.filter((h) => h.side === "long")[0];
  ok("the history names the side, the shares and both prices",
    !!longRec && longRec.qty > 0 && longRec.entry > 0 && longRec.exit > 0,
    longRec && longRec.ticker + " " + longRec.qty + " " + longRec.entry + " -> " + longRec.exit);
  ok("the history P/L is the exit less the entry less the commission",
    !!longRec && Math.abs(longRec.pl - (longRec.exit * longRec.qty - longRec.fee - longRec.entry * longRec.qty)) <= 0.01 * longRec.qty + 0.05,
    longRec && money(longRec.pl));
  const shortRec = hist.filter((h) => h.side === "short" && h.stock === d1.id)[0];
  ok("a covered short lands in the history too",
    !!shortRec && Math.abs(shortRec.pl - cover.result.pl) <= 0.02,
    shortRec && money(shortRec.pl) + " vs " + money(cover.result.pl));
  // A round trip at one price has to lose both commissions, and the wallet has
  // to move by exactly the figure the desk reports, so the entry commission can
  // never go missing from a short's profit again.
  const free = s().find((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  const cashRT = cash();
  const rOpen = await act("stockShort", { id: free.id, qty: 5 });
  const rClose = await act("stockCover", { id: free.id, all: 1 });
  ok("a short opened and covered at one price loses both commissions",
    !rOpen.error && !rClose.error &&
      Math.abs(rClose.result.pl + rOpen.result.fee + rClose.result.fee) <= 0.02,
    rClose.error || money(rClose.result.pl) + " vs " + money(-(rOpen.result.fee + rClose.result.fee)));
  ok("the wallet moves by exactly the realised P/L of that round trip",
    Math.abs((cash() - cashRT) - rClose.result.pl) <= 0.02,
    money(cash() - cashRT) + " vs " + money(rClose.result.pl));
  const rnone = await act("stockCover", { id: d1.id, all: 1 });
  ok("nothing to cover is refused", !!rnone.error, rnone.error);

  // --------------------------------------------------------------- the bot
  // A fill the test drives itself, so the rule tag is proven rather than left
  // to whichever way the random tape happened to move.
  let drivenRule = null, drivenTicker = "";
  const off = ex().bot();
  ok("the auto-desk starts switched off", off.on === false && off.orders.length === 0, JSON.stringify(off.on));
  const on = await act("stockBot", { on: 1 });
  ok("the auto-desk can be switched on", !on.error && ex().bot().on === true, on.error);
  ok("the strategy is a moving-average trend", ex().bot().fast < ex().bot().slow && ex().bot().fast > 1,
    ex().bot().fast + "/" + ex().bot().slow);

  // The dice, held to a fixed seed for one walk: the tape's own random draw is
  // swapped for a seeded stream while it runs, then put back.
  const seeded = (seed, fn) => withSeed(w, seed, fn);
  // The tape is random by design, so a walk that lands on a fast, wide-riding
  // position reads over the risk budget or past the heat cap by chance. A
  // repeatable readout needs a repeatable tape to start from, so every listing
  // goes back to its own price on a flat history in a quiet phase, and the
  // dice are seeded for this walk only. The budgets are untouched.
  const tape0 = w.__rift.state.exchange;
  tape0.themes = {}; tape0.themeTide = {};
  for (const l of ex().list()) {
    const row = tape0.rows[l.id];
    row.p = l.base; row.prev = l.base;
    row.hist = row.hist.map(() => l.base);
    row.phase = "accumulation"; row.left = 0; row.newsAt = 0; row.newsDir = 0;
  }
  const running = await seeded(0x2bd1, async () => {
    // Sampled as it goes: a trend desk can be flat on the last step of a tape
    // that has rolled into a quiet phase, and that is not the same thing as
    // having done nothing. What is asked of it is that it worked the tape.
    let active = 0, botFee = null;
    for (let k = 0; k < 12; k++) {
      await advance(100);
      const seen = ex().bot();
      active = Math.max(active, seen.positions.length + seen.orders.length);
      if (!botFee) {
        const held = ex().list().find((l) => l.qty > 0 &&
          (st().exchange.shares[l.id] || {}).by === "bot");
        if (held) botFee = { ticker: held.ticker, fee: held.fee, heldFee: held.heldFee };
      }
    }
    const b = ex().bot();
    b.active = active;
    b.botFee = botFee;
    b.botClose = ex().history().find((h) => h.by === "bot" && h.qty > 0 && h.fee > 0) || null;
    return b;
  });
  ok("the auto-desk trades on its own", running.trades > 0, running.trades + " fills");
  ok("the auto-desk holds a position or works one during the tape",
    running.active > 0, running.active + " live at its busiest, " +
      running.positions.length + " positions and " + running.orders.length + " orders at the end");
  ok("the auto-desk uses the bracket order types",
    Object.keys(running.used).length >= 2, Object.keys(running.used).join(", "));
  ok("no order on the book is stale after the run", running.orders.every((o) => o.type && o.price > 0),
    running.orders.map((o) => o.type + " " + o.ticker + " " + o.price).join(", ") || "none");
  ok("the desk never trades itself into debt", cash() >= 0, money(cash()));
  ok("the bot's cash and equity are reported", running.cash >= 0 && typeof running.equity === "number",
    money(running.cash) + " / " + money(running.equity));
  // The exit is priced at the rate the close that owns the position pays, and
  // the desk backs its own trades out at half the listing's rate. A name it
  // opened is carried at that half rate, so the counter it feeds can never be
  // deeper than the close that will actually happen.
  ok("a name the auto-desk opened is priced at the desk's own half rate",
    !!running.botFee && Math.abs(running.botFee.heldFee - running.botFee.fee / 2) <= 1e-9,
    running.botFee && running.botFee.ticker + " " + (running.botFee.heldFee * 100).toFixed(2) +
      "% exit against " + (running.botFee.fee * 100).toFixed(2) + "% the listing charges");
  const botRow = running.botClose;
  const botRate = botRow ? (s().find((l) => l.ticker === botRow.ticker) || {}).fee : 0;
  const botHalf = botRow ? Math.round(((botRow.qty * botRow.exit * botRate) / 2) * 100) / 100 : 0;
  ok("the auto-desk's own exits pay half the listing's rate",
    !!botRow && Math.abs(botRow.fee - botHalf) <= 0.011,
    botRow && botRow.ticker + " " + money(botRow.fee) + " on the exit against " + money(botHalf) +
      " half of " + money(botRow.qty * botRow.exit * botRate) + " at " + (botRate * 100).toFixed(2) + "%");
  ok("the bot leaves a last-action line", !!running.last && !!running.last.text, running.last && running.last.text);

  // The rate belongs to the trade, not to the hand that works a later leg: a
  // position the desk opened is carried at its half rate and pays it when a
  // person closes it too, so the wallet settles at the figure the row and the
  // counter were drawn at rather than some other number.
  const dBotName = s().find((l) => l.fee > 0 && ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  park(dBotName.id);
  await act("stockBuy", { id: dBotName.id, qty: 4 });
  st().exchange.shares[dBotName.id].by = "bot";
  const handOut = await act("stockSell", { id: dBotName.id, all: 1 });
  const handRow = ex().history().find((h) => h.stock === dBotName.id);
  const handHalf = Math.round(((handRow.qty * handRow.exit * dBotName.fee) / 2) * 100) / 100;
  ok("closing a name the auto-desk opened pays the rate it was carried at",
    !handOut.error && handRow.by === "player" && Math.abs(handRow.fee - handHalf) <= 0.011,
    handRow.ticker + " " + money(handRow.fee) + " on the exit against " + money(handHalf) +
      " half and " + money(handHalf * 2) + " full");

  const dBotShort = s().find((l) => l.fee > 0 && l.id !== dBotName.id &&
    ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  park(dBotShort.id);
  await act("stockShort", { id: dBotShort.id, qty: 4 });
  st().exchange.shorts[dBotShort.id].by = "bot";
  const coverOut = await act("stockCover", { id: dBotShort.id, all: 1 });
  const coverRow = ex().history().find((h) => h.stock === dBotShort.id);
  const coverHalf = Math.round(((coverRow.qty * coverRow.exit * dBotShort.fee) / 2) * 100) / 100;
  ok("covering a short the auto-desk opened pays the rate it was carried at",
    !coverOut.error && coverRow.by === "player" && Math.abs(coverRow.fee - coverHalf) <= 0.011,
    coverRow.ticker + " " + money(coverRow.fee) + " on the cover against " + money(coverHalf) +
      " half and " + money(coverHalf * 2) + " full");

  // The tape's own statistics, which is what the new rules are built on: moves
  // cluster, houses in one theme share a factor, and every listing names its
  // theme.
  const acf1 = (h) => {
    const r = [];
    for (let i = 1; i < h.length; i++) r.push(Math.abs(h[i] / h[i - 1] - 1));
    if (r.length < 8) return 0;
    const mean = r.reduce((a, b) => a + b, 0) / r.length;
    let num = 0, den = 0;
    for (let i = 1; i < r.length; i++) num += (r[i] - mean) * (r[i - 1] - mean);
    for (let i = 0; i < r.length; i++) den += (r[i] - mean) * (r[i] - mean);
    return den ? num / den : 0;
  };
  // One 60-step sample of the tape reads flat by chance often enough to fail
  // this check on a rerun, so it too is measured on a seeded, much longer walk.
  // The desk is switched off for the measurement so the extra steps move the
  // tape and nothing else: it goes back to work flat, with its slots free.
  await act("stockBot", { on: 0 });
  const tapeSeries = await seeded(0x51ed, async () => {
    const series = {};
    for (const l of ex().list()) series[l.id] = l.hist.slice();
    for (let k = 0; k < 8; k++) {
      await advance(50);
      for (const l of ex().list()) series[l.id] = series[l.id].concat(l.hist.slice(-50));
    }
    return series;
  });
  await act("stockBot", { on: 1 });
  const clustering = Object.values(tapeSeries).reduce((a, h) => a + acf1(h), 0) /
    Object.keys(tapeSeries).length;
  ok("the tape clusters its volatility instead of rolling iid noise", clustering > 0.02,
    "mean lag-1 |return| autocorrelation " + clustering.toFixed(3) + " over " +
      (Object.values(tapeSeries)[0] || []).length + " steps a listing");
  const listNow = ex().list();
  ok("every listing names the theme its factor rides on",
    listNow.every((l) => typeof l.group === "string" && l.group.length > 0),
    Array.from(new Set(listNow.map((l) => l.group))).join(", "));
  ok("the theme groups actually group houses together",
    listNow.filter((l) => l.group === "tech").length >= 3 &&
    listNow.filter((l) => l.group === "ai").length >= 2,
    listNow.filter((l) => l.group === "tech").length + " tech, " +
      listNow.filter((l) => l.group === "ai").length + " ai");

  // The desk's risk controls, read from the live book.
  const cfg = ex().botCfg;
  ok("the desk publishes its risk budget, heat cap, theme cap and cooldown",
    cfg.riskPerTrade > 0 && cfg.heatCap > 0 && cfg.groupMax >= 1 && cfg.coolMs > 0,
    "risk " + cfg.riskPerTrade + " heat " + cfg.heatCap + " theme " + cfg.groupMax + " cool " + cfg.coolMs + "ms");
  const heatLimit = running.equity * running.heatCap;
  ok("the open risk stays inside the heat cap", running.heat <= heatLimit * 1.05 + 1,
    money(running.heat) + " of " + money(heatLimit));
  const byTheme = {};
  for (const q of running.positions) byTheme[q.group] = (byTheme[q.group] || 0) + 1;
  ok("no theme holds more than its cap",
    Object.values(byTheme).every((n) => n <= cfg.groupMax),
    JSON.stringify(byTheme));
  const riskOf = (q) => {
    const l = ex().list().find((v) => v.id === q.id);
    return q.qty * Math.max(q.price * cfg.minRiskPct, 0);
  };
  ok("each position is sized so its stop costs about the risk budget",
    running.positions.every((q) => riskOf(q) <= running.equity * cfg.riskPerTrade * 1.6 + 1) ||
      running.positions.length === 0,
    running.positions.map((q) => q.ticker + " " + money(riskOf(q))).join(", ") || "nothing open");

  // Free the whole book — every position closed and every working order pulled —
  // then put every listing on the same rising tape in a running-hot phase.
  // Nothing is left divergent for the pairs filter to veto and nothing is a
  // tenth under its mean, so the next pass must open a breakout — and the test
  // decides where that stop fills. The orders are pulled because the ten slots
  // are filled by whatever is already working: left on the book, the stops the
  // desk placed earlier all fill on this tape and it has nowhere to put the
  // breakout this scenario is driving.
  const freeDesk = async () => {
    // The pause closed the desk's own book, and every name it closed sits out the
    // ten-minute cooldown; ten slots is most of the market, so the tape the test
    // lays down would find nothing left to trade. Ten minutes cannot be stepped
    // here without disturbing that tape, so the cooldowns are aged instead.
    const desk = w.__rift.state.exchange.bot || {};
    for (const id in (desk.closed || {})) desk.closed[id] -= cfg.coolMs + 1000;
    // A scenario starts from a clean lesson book: what the desk learned in the
    // previous tape is about that tape, not about this one.
    desk.lessons = {};
    desk.avgDown = 0;
    for (const o of ex().orders()) if (o.by === "bot") await act("stockOrderCancel", { orderId: o.id });
    for (const l of ex().list()) {
      if (l.qty > 0) await act("stockSell", { id: l.id, all: 1 });
      if (l.shortQty > 0) await act("stockCover", { id: l.id, all: 1 });
    }
  };
  await freeDesk();
  const xr = w.__rift.state.exchange.rows;
  const risingTide = () => {
    const exo = w.__rift.state.exchange;
    exo.mkt = 0.0008; exo.tide = 0.02;
    exo.themes = {}; exo.themeTide = {};
  };
  for (const l of ex().list()) {
    const row = xr[l.id], base = l.base, n = row.hist.length;
    row.p = base; row.prev = base;
    row.hist = row.hist.map((_, i) => Math.round(base * (0.8 + 0.2 * (i / Math.max(1, n - 1))) * 100) / 100);
    row.phase = "boom"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
  }
  risingTide();
  await advance(30);
  const works = ex().bot().orders.filter((o) => o.by === "bot" && o.type === "buy_stop");
  ok("a market that is running puts the desk into a bracket", works.length > 0,
    works.map((o) => o.ticker + " " + o.price).join(", ") || "none");
  const drive = works[0];
  ok("the bracket it works is tagged with a rule",
    !!drive && RULES.includes(drive.kind), drive && drive.ticker + " " + drive.kind);
  const dRow = xr[drive.stock];
  dRow.p = Math.round(drive.price * 1.01 * 100) / 100;
  await advance(1);
  const opened = ex().bot().positions.find((q) => q.id === drive.stock && q.side === "long");
  ok("the desk's own stop fills at the price the test sets",
    !!opened && opened.qty === drive.qty, opened ? opened.ticker + " " + opened.qty + " @ " + opened.entry : "no position");
  ok("the fill is counted under the rule that placed it",
    !!opened && (ex().bot().strats[drive.kind] || 0) > 0,
    drive.kind + " \u2192 " + JSON.stringify(ex().bot().strats));

  // End the phase, which is the desk's own exit rule, and read the record back.
  dRow.phase = "correction"; dRow.left = 60;
  await advance(30);
  const closedRec = ex().history().find((h) => h.by === "bot" && h.stock === drive.stock && h.side === "long");
  ok("the bot trade the test drove closes at market when its phase ends",
    !!closedRec && closedRec.kind === drive.kind, closedRec && closedRec.ticker + " " + closedRec.kind + " " + money(closedRec.pl));
  drivenRule = closedRec ? closedRec.kind : null;
  drivenTicker = closedRec ? closedRec.ticker : "";

  // Profit is banked in parts: the desk does not sit on a paper gain to a far
  // target while the run it bought can turn round first. A tenth ahead takes
  // the first slice, a fifth the second, and the rest is closed at market.
  // The book is cleared and the desk is paused first, so no order it left under
  // the tape fills against the price this test sets.
  await freeDesk();
  await act("stockBot", { on: 0 });
  const sliceNames = s().filter((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  const dSlice = sliceNames[0];
  park(dSlice.id);
  await act("stockBuy", { id: dSlice.id, qty: 4 });
  const sliceHeld = ex().list().find((l) => l.id === dSlice.id);
  const sliceBasis = sliceHeld.cost / sliceHeld.qty;
  const sliceAt = async (mult) => {
    xr[dSlice.id].p = Math.round(sliceBasis * mult * 100) / 100;
    // One step with the desk's next pass due: the tape moves, the working
    // orders fill against the new price, and the desk manages what is left.
    w.__rift.state.exchange.bot.step = 29;
    await advance(1);
  };
  await act("stockBot", { on: 1 });
  await sliceAt(1.12);
  const slice1 = ex().history().find((h) => h.stock === dSlice.id && h.by === "bot" && h.side === "long");
  ok("a tenth ahead takes the first slice off a long",
    !!slice1 && slice1.qty > 0 && slice1.qty < 4 && ex().held(dSlice.id) === 4 - slice1.qty,
    slice1 ? slice1.ticker + " sold " + slice1.qty + " - held " + ex().held(dSlice.id) : "no slice");
  const heldBefore2 = ex().held(dSlice.id);
  await sliceAt(1.24);
  const slice2 = ex().history().filter((h) => h.stock === dSlice.id && h.by === "bot" && h.side === "long");
  ok("a fifth ahead takes a second slice while the rest rides",
    slice2.length >= 2 && ex().held(dSlice.id) < heldBefore2 && ex().held(dSlice.id) > 0,
    "held " + ex().held(dSlice.id) + " from " + heldBefore2);
  const slicePlan = ex().bot();
  ok("the desk publishes its target and the slices on the way",
    Math.abs(slicePlan.targetPct - 0.25) < 1e-9 && slicePlan.tpTiers.length === 2 &&
      Math.abs(slicePlan.tpTiers[0].at - 0.10) < 1e-9 && Math.abs(slicePlan.tpTiers[1].at - 0.20) < 1e-9,
    slicePlan.targetPct + " target, " + slicePlan.tpTiers.map((t) => t.at + " takes " + t.frac).join(" / "));
  const slicePos = slicePlan.positions.find((q) => q.id === dSlice.id && q.side === "long");
  ok("the desk counts the slices each position has banked",
    !!slicePos && slicePos.tp === 2 && slicePos.qty === 2,
    slicePos ? slicePos.ticker + " " + slicePos.tp + " slices, " + slicePos.qty + " left" : "no position");
  await sliceAt(1.06);
  ok("the rest is closed rather than handed back down",
    ex().held(dSlice.id) === 0,
    ex().history().filter((h) => h.stock === dSlice.id).map((h) => money(h.pl)).join(", "));
  const lastSlice = ex().history().find((h) => h.stock === dSlice.id);
  ok("a trade taken in parts still banks money after commission",
    !!lastSlice && lastSlice.pl > 0, lastSlice ? money(lastSlice.pl) : "nothing");
  // The same staged take on the short side: a short a tenth under its sale
  // takes the first slice, a fifth under takes the second, and the rest is
  // covered under the target rather than ridden back up into the sale.
  await freeDesk();
  await act("stockBot", { on: 0 });
  const coverNames = s().filter((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  const dCover = coverNames[0];
  park(dCover.id);
  await act("stockShort", { id: dCover.id, qty: 4 });
  const coverHeld = ex().list().find((l) => l.id === dCover.id);
  const coverBasis = coverHeld.shortEntry;
  const coverAt = async (mult) => {
    xr[dCover.id].p = Math.round(coverBasis * mult * 100) / 100;
    w.__rift.state.exchange.bot.step = 29;
    await advance(1);
  };
  // A sliding tape, so the long-side rule does not close the short before the
  // staged take gets a pass at it.
  xr[dCover.id].phase = "dip"; xr[dCover.id].left = 600;
  await act("stockBot", { on: 1 });
  await coverAt(0.88);
  const cover1 = ex().history().find((h) => h.stock === dCover.id && h.by === "bot" && h.side === "short");
  ok("a tenth under takes the first slice off a short",
    !!cover1 && cover1.qty > 0 && cover1.qty < 4 && ex().shorted(dCover.id) === 4 - cover1.qty,
    cover1 ? cover1.ticker + " covered " + cover1.qty + " - short " + ex().shorted(dCover.id) : "no slice");
  const shortBefore2 = ex().shorted(dCover.id);
  await coverAt(0.76);
  const cover2 = ex().history().filter((h) => h.stock === dCover.id && h.by === "bot" && h.side === "short");
  ok("a fifth under takes a second slice while the rest rides",
    cover2.length >= 2 && ex().shorted(dCover.id) < shortBefore2 && ex().shorted(dCover.id) > 0,
    "short " + ex().shorted(dCover.id) + " from " + shortBefore2);
  const coverPos = ex().bot().positions.find((q) => q.id === dCover.id && q.side === "short");
  ok("the desk counts the slices the short has banked",
    !!coverPos && coverPos.tp === 2 && coverPos.qty === 2,
    coverPos ? coverPos.ticker + " " + coverPos.tp + " slices, " + coverPos.qty + " left" : "no position");
  await coverAt(0.9);
  ok("the rest is covered rather than handed back up",
    ex().shorted(dCover.id) === 0,
    ex().history().filter((h) => h.stock === dCover.id).map((h) => money(h.pl)).join(", "));
  const lastCover = ex().history().find((h) => h.stock === dCover.id);
  ok("a short taken in parts still banks money after commission",
    !!lastCover && lastCover.pl > 0, lastCover ? money(lastCover.pl) : "nothing");

  // The switch is also a flatten. Put the desk back into a position with its
  // bracket working, keep a by-hand holding beside it, and turn it off: the
  // desk's own book goes flat and the cash comes back, the manual share stays.
  await freeDesk();
  for (const l of ex().list()) {
    const row = xr[l.id], base = l.base, n = row.hist.length;
    row.p = base; row.prev = base;
    row.hist = row.hist.map((_, i) => Math.round(base * (0.8 + 0.2 * (i / Math.max(1, n - 1))) * 100) / 100);
    row.phase = "boom"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
  }
  risingTide();
  await advance(30);
  const works2 = ex().bot().orders.filter((o) => o.by === "bot" && o.type === "buy_stop");
  const drive2 = works2[0];
  if (drive2) {
    xr[drive2.stock].p = Math.round(drive2.price * 1.01 * 100) / 100;
    await advance(1);
  }
  await advance(30);
  const deskBefore = ex().bot();
  const deskOpen = deskBefore.positions.map((q) => q.id);
  const deskOrders = deskBefore.orders.filter((o) => o.by === "bot").length;
  const mine = s().find((l) => !deskOpen.includes(l.id) && ex().held(l.id) === 0);
  await act("stockBuy", { id: mine.id, qty: 1 });
  const cashBeforeOff = cash();
  const seenHist = new Set(ex().history().map((h) => h.id));
  const paused = await act("stockBot", { on: 0 });
  const after = ex().bot();
  ok("switching the auto-desk off pauses it", !paused.error && after.on === false, paused.error);
  ok("the test leaves the switch with the desk holding something", deskOpen.length > 0,
    deskOpen.join(", ") || "none");
  ok("a paused desk pulls its own working orders", after.orders.every((o) => o.by !== "bot"),
    deskOrders + " working before · " + (after.orders.map((o) => o.by + " " + o.type).join(", ") || "none after"));
  ok("switching it off closes every position the desk was running",
    deskOpen.every((id) => ex().held(id) === 0 && ex().shorted(id) === 0) &&
    after.positions.every((q) => q.id === mine.id),
    deskOpen.join(", ") + " \u2192 " + (after.positions.map((q) => q.ticker).join(", ") || "nothing") + " open");
  // Only the rows this switch just wrote: an earlier flatten left its own.
  const pauseRows = ex().history().filter((h) => h.kind === "pause" && h.by === "bot" && !seenHist.has(h.id));
  ok("every position the switch closed is in the history as the desk's",
    deskOpen.every((id) => pauseRows.some((h) => h.stock === id)),
    pauseRows.map((h) => h.ticker + " " + money(h.pl)).join(", ") || "none");
  ok("the cash the closed positions were riding is back on the wallet",
    cash() > cashBeforeOff, money(cashBeforeOff) + " \u2192 " + money(cash()));
  // The switch's own arithmetic, to the cent: closing a long banks what it
  // realised plus the cost basis it was holding, while a short's mark was
  // already on the wallet before the switch, so closing one settles only the
  // commission on buying the shares back.
  const pausePl = pauseRows.reduce((a, h) => a + h.pl, 0);
  const pauseCash = pauseRows.reduce((a, h) => a + (h.side === "long"
    ? h.pl + h.entry * h.qty
    : -h.fee), 0);
  const pauseSlack = 0.05 + 0.01 * pauseRows.reduce((a, h) => a + h.qty, 0);
  ok("the flatten's realised total plus the capital it held is the wallet change",
    pauseRows.length > 0 && Math.abs(pauseCash - (cash() - cashBeforeOff)) <= pauseSlack,
    money(pausePl) + " realised on " + pauseRows.length + " row" + (pauseRows.length === 1 ? "" : "s") +
      " \u00b7 wallet " + money(cash() - cashBeforeOff) + " of " + money(pauseCash) + " accounted");
  ok("a by-hand holding is left alone by the switch", ex().held(mine.id) === 1,
    mine.ticker + " " + ex().held(mine.id));
  ok("the switch leaves a last-action line saying what it did",
    !!after.last && /Auto-desk off/.test(after.last.text) && /closed at the market/.test(after.last.text),
    after.last && after.last.text);

  // The buttons only take a position once its close would clear the commission.
  // A holding a hair above its cost is still a loss after the fee, so it stays
  // on the book; the card and the counter book it on the same line.
  const freeList = s().filter((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  const dHair = freeList[0], dHairS = freeList[1];
  park(dHair.id);
  await act("stockBuy", { id: dHair.id, qty: 4 });
  const hairL = ex().list().find((x) => x.id === dHair.id);
  const hairBasis = hairL.cost / hairL.qty;
  w.__rift.state.exchange.rows[dHair.id].p = Math.round(hairBasis * (1 + hairL.fee * 0.5) * 100) / 100;
  const hairUp = ex().list().find((x) => x.id === dHair.id);
  ok("a long a hair above its cost is a loss once the exit commission is counted",
    hairUp.qty * hairUp.price - hairUp.cost > 0 && hairUp.pl < 0,
    money(hairUp.qty * hairUp.price - hairUp.cost) + " on the tape, " + money(hairUp.pl) + " after commission");
  const hairLong = await act("stockCloseProfitLong");
  ok("a long only a hair above its cost is left on the book by the button",
    !!hairLong.error && ex().held(dHair.id) === 4,
    (hairLong.error || "closed " + hairLong.result.closed) + " \u00b7 held " + ex().held(dHair.id));

  park(dHairS.id);
  await act("stockShort", { id: dHairS.id, qty: 4 });
  const hairS = ex().list().find((x) => x.id === dHairS.id);
  w.__rift.state.exchange.rows[dHairS.id].p = Math.round(hairS.shortEntry * (1 - hairS.fee * 0.5) * 100) / 100;
  const hairShort = await act("stockCloseProfitShort");
  ok("a short only a hair under its sale price is left on the book by the button",
    !!hairShort.error && ex().shorted(dHairS.id) === 4,
    (hairShort.error || "closed " + hairShort.result.closed) + " \u00b7 short " + ex().shorted(dHairS.id));
  ok("neither hair-thin close reached the history", ex().history().every((h) =>
    h.stock !== dHair.id && h.stock !== dHairS.id || h.kind !== "profit"),
    ex().history().filter((h) => h.stock === dHair.id || h.stock === dHairS.id)
      .map((h) => h.ticker + " " + h.kind + " " + money(h.pl)).join(", ") || "no closes");

  // The counter, the row and the button are one number: a desk-opened name a
  // hair up is green at the half rate it carries and would still be short at the
  // full rate a hand would pay, so the button has to take exactly what the row
  // painted rather than refuse a winner the screen just drew green.
  const dGreen = s().find((l) => l.fee > 0 && ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  park(dGreen.id);
  await act("stockBuy", { id: dGreen.id, qty: 4 });
  st().exchange.shares[dGreen.id].by = "bot";
  const greenL = ex().list().find((x) => x.id === dGreen.id);
  const greenBasis = greenL.cost / greenL.qty;
  w.__rift.state.exchange.rows[dGreen.id].p = Math.round(greenBasis * (1 + greenL.fee * 0.75) * 100) / 100;
  const greenUp = ex().list().find((x) => x.id === dGreen.id);
  const atFullRate = greenUp.qty * greenUp.price - greenUp.cost -
    Math.round(greenUp.qty * greenUp.price * greenUp.fee * 100) / 100;
  ok("a desk-opened name a hair up is green at its rate and short at a hand's",
    greenUp.pl > 0 && atFullRate < 0,
    money(greenUp.pl) + " at " + (greenUp.heldFee * 100).toFixed(2) + "% \u00b7 " +
      money(atFullRate) + " at " + (greenUp.fee * 100).toFixed(2) + "%");
  const greenTook = await act("stockCloseProfitLong");
  ok("the close button takes the name the row drew green",
    !greenTook.error && ex().held(dGreen.id) === 0 &&
      ex().history().some((h) => h.stock === dGreen.id && h.kind === "profit" && h.pl > 0),
    (greenTook.error || "closed " + greenTook.result.closed) + " \u00b7 " +
      ((ex().history().find((h) => h.stock === dGreen.id) || {}).pl));

  // Let the tape carry the same two past the fee and the buttons take them.
  await act("stockCover", { id: dHairS.id, all: 1 });
  w.__rift.state.exchange.rows[dHair.id].p = Math.round(hairBasis * (1 + hairL.fee * 2.2) * 100) / 100;
  const clearedLong = await act("stockCloseProfitLong");
  ok("a long past its commission is closed by the button",
    !clearedLong.error && ex().held(dHair.id) === 0,
    (clearedLong.error || "closed " + clearedLong.result.closed) + " \u00b7 held " + ex().held(dHair.id));
  ok("that close is in the history with a profit after commission",
    ex().history().some((h) => h.stock === dHair.id && h.kind === "profit" && h.pl > 0),
    (ex().history().find((h) => h.stock === dHair.id) || {}).pl);

  // One profit and one loss, at prices the test sets, so both colours are
  // proven rather than depending on which way the tape happened to move.
  const dP = s()[4];
  park(dP.id);
  await act("stockBuy", { id: dP.id, qty: 2 });
  const bought = ex().list().find((x) => x.id === dP.id);
  const basis = bought.cost / bought.qty;
  w.__rift.state.exchange.rows[dP.id].p = Math.round(basis * 1.12 * 100) / 100;
  const winSale = await act("stockSell", { id: dP.id, all: 1 });
  ok("a sale above the entry is a profit", !winSale.error && ex().history()[0].pl > 0, ex().history()[0].pl);
  park(dP.id);
  await act("stockBuy", { id: dP.id, qty: 2 });
  const bought2 = ex().list().find((x) => x.id === dP.id);
  const basis2 = bought2.cost / bought2.qty;
  w.__rift.state.exchange.rows[dP.id].p = Math.round(basis2 * 0.88 * 100) / 100;
  const loseSale = await act("stockSell", { id: dP.id, all: 1 });
  ok("a sale under the entry is a loss", !loseSale.error && ex().history()[0].pl < 0, ex().history()[0].pl);

  // -------------------------------------------------- one share over the slice
  // A tenth of equity is what a slot may spend, not a reason to skip a name.
  // On a small book an expensive listing's one share costs more than the slice,
  // and the desk has to take it anyway when the risk budget can carry the stop,
  // or a modest account could never fill its ten. $50,000 of equity, a $5,000
  // share: the tenth is $4,500, so the slice buys nothing, while an 8% stop on
  // one share risks $400 inside the $500 a percent of equity allows. The entry
  // is a headline, which the desk prices before the pairs filter can veto a
  // synthetic tape.
  await freeDesk();
  await act("stockBot", { on: 1 });
  // The scenario is about the slice, not the losing-run throttle: three straight
  // losses would halve the budget on their own and hide what is being checked.
  st().exchange.bot.streak = 0;
  st().player.cash = 50000;
  let wave = 0;
  for (const l of ex().list()) {
    const row = xr[l.id], base = l.base, n = row.hist.length;
    row.p = base; row.prev = base;
    row.hist = row.hist.map((_, i) => Math.round(base * (1 + 0.02 * Math.sin(i / 9 + wave)) * 100) / 100);
    row.phase = "correction"; row.left = 60; row.newsAt = 0; row.newsDir = 0;
    wave += 1.7;
  }
  const dear = s().find((l) => l.base > 4000 && l.base < 9000) || s()[s().length - 3];
  const dearRow = xr[dear.id], dearN = dearRow.hist.length, dearPrice0 = 5000;
  dearRow.p = dearPrice0; dearRow.prev = dearPrice0; dearRow.phase = "boom"; dearRow.left = 600;
  // A calm run that ends at the price being tested, so the step into it is not
  // a sixteen percent jump that would shrink the risk budget on volatility.
  dearRow.hist = dearRow.hist.map((_, i) => Math.round(dearPrice0 * (0.998 + 0.002 * (i / Math.max(1, dearN - 1))) * 100) / 100);
  dearRow.newsAt = clock; dearRow.newsDir = 1;   // a headline the desk trades with
  const dearPrice = dearRow.p;
  risingTide();
  st().exchange.bot.step = ex().botCfg.every - 1;   // the next step is a pass
  await advance(1);
  const slice = 50000 * ex().botCfg.size;
  const dearPos = ex().bot().orders.find((o) => o.by === "bot" && o.stock === dear.id) ||
    ex().bot().positions.find((q) => q.id === dear.id);
  ok("the test priced a share above the tenth of equity the slot may spend",
    slice < dearPrice && dearPrice * ex().botCfg.minRiskPct <= 50000 * ex().botCfg.riskPerTrade,
    money(slice) + " slice, " + money(dearPrice) + " a share, " + money(dearPrice * ex().botCfg.minRiskPct) + " at risk");
  ok("an expensive listing still gets one share when the risk budget can carry it",
    !!dearPos && dearPos.qty === 1,
    dearPos ? (dearPos.ticker || dear.ticker) + " " + dearPos.qty + " @ " + money(dearPos.price || dearPos.entry) : "no entry in " + dear.ticker);
  await act("stockBot", { on: 0 });
  await freeDesk();
  await act("grantCash");

  // ------------------------------------- the wallet is the desk's capital
  // A balance at the bank is not buying power for the desk: with millions on
  // deposit and a few thousand on the wallet, it sizes off the wallet and never
  // moves the account. The gate below is what keeps that true in play.
  await freeDesk();
  const walletCash = cash(), walletBank = st().bank.balance;
  await act("stockBot", { on: 1 });
  st().exchange.bot.streak = 0;
  st().player.cash = 4000;
  st().bank.balance = 5000000;
  const walletOnly = ex().bot();
  ok("the desk's equity is the wallet and its positions, not the bank balance",
    Math.abs(walletOnly.equity - (st().player.cash + ex().value())) <= 1,
    money(walletOnly.equity) + " equity with " + money(st().bank.balance) + " in the bank");
  for (const l of ex().list()) {
    const row = xr[l.id], base = l.base, n = row.hist.length;
    row.p = base; row.prev = base;
    row.hist = row.hist.map((_, i) => Math.round(base * (0.85 + 0.15 * (i / Math.max(1, n - 1))) * 100) / 100);
    row.phase = "boom"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
  }
  risingTide();
  await advance(40);
  const walletRun = ex().bot();
  ok("the desk never moves a cent in or out of the bank while it trades",
    st().bank.balance >= 5000000 && Math.abs(walletRun.equity - (st().player.cash + ex().value())) <= 1,
    money(st().bank.balance) + " in the bank, " + money(walletRun.equity) + " desk equity");
  await act("stockBot", { on: 0 });
  await freeDesk();
  st().player.cash = walletCash;
  st().bank.balance = walletBank;

  // ------------------------------------------- planned averaging down
  // The trade is planned at the size the budget allows and entered in part: the
  // rest is one add, halfway to the stop, under the same stop. The tape is
  // stilled for this block so the planned level means what the plan says.
  await freeDesk();
  await act("grantCash");
  st().player.cash = 50000;
  await act("stockBot", { on: 1 });
  st().exchange.bot.streak = 0;
  const realRandom = w.Math.random;
  w.Math.random = () => 0.5;
  const exo = st().exchange;
  exo.mkt = 0; exo.tide = 0.0001; exo.themes = {}; exo.themeTide = {};
  const dial = (id, dip) => {
    const row = xr[id], base = s().find((l) => l.id === id).base, n = row.hist.length;
    row.hist = row.hist.map((_, i) => (dip && i >= n - 3) ? Math.round(base * 0.85 * 100) / 100 : base);
    row.p = Math.round(base * (dip ? 0.85 : 1) * 100) / 100;
    row.prev = row.p;
    row.phase = "accumulation"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
  };
  const names = s().map((l) => l.id);
  names.forEach((id) => dial(id, false));
  const dipId = names[0];
  dial(dipId, true);
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const dipPos = () => st().exchange.shares[dipId];
  const firstQty = ex().held(dipId);
  const plan0 = dipPos() && dipPos().plan;
  ok("a new trade is entered in part, with the rest of its size planned",
    firstQty > 0 && !!plan0 && plan0.added === 0 &&
      firstQty <= Math.max(1, Math.floor(plan0.qty * cfg.firstFill)),
    firstQty + " of a planned " + (plan0 && plan0.qty));
  ok("the planned add waits between the entry and the stop",
    !!plan0 && plan0.addAt < plan0.entry0 && plan0.addAt > dipPos().stop0,
    plan0 && money(plan0.addAt) + " add, " + money(dipPos().stop0) + " stop, " + money(plan0.entry0) + " entry");
  const entry0 = plan0.entry0, stop0 = dipPos().stop0, budget0 = plan0.budget;
  const rowD = xr[dipId];
  // One pass at the entry price puts the bracket on the book, so the add can be
  // measured against the stop it was really sitting under.
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const stopOrder0 = ex().bot().orders.find((o) => o.by === "bot" && o.stock === dipId && o.type === "sell_stop");
  const stopBefore = stopOrder0 ? stopOrder0.price : null;
  rowD.p = Math.round((plan0.addAt - 0.01) * 100) / 100;
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const addedQty = ex().held(dipId), dipAfter = dipPos();
  ok("the desk adds to a losing trade at the planned level",
    addedQty > firstQty && !!dipAfter && dipAfter.plan.added === 1,
    firstQty + " -> " + addedQty + " shares");
  ok("the add lowers the average entry under the same stop",
    !!dipAfter && dipAfter.cost / dipAfter.qty < entry0 && dipAfter.stop0 === stop0,
    dipAfter && money(dipAfter.cost / dipAfter.qty) + " average, stop still " + money(dipAfter.stop0));
  const stopOrder = ex().bot().orders.find((o) => o.by === "bot" && o.stock === dipId && o.type === "sell_stop");
  ok("the add leaves the stop where it was, and covers the whole position",
    !!stopOrder && stopOrder.qty === addedQty && stopOrder.price === stopBefore && stopOrder.price >= stop0,
    stopOrder && stopOrder.qty + " at " + money(stopOrder.price) + ", was " + money(stopBefore || 0));
  const riskUsed = Math.abs(entry0 - stop0) * firstQty + Math.abs(rowD.p - stop0) * (addedQty - firstQty);
  ok("the added position still risks no more than the trade's budget",
    riskUsed <= budget0 + 1, money(riskUsed) + " of " + money(budget0));
  rowD.p = Math.round((plan0.addAt - 0.02) * 100) / 100;
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  ok("one add is all the plan allows", ex().held(dipId) === addedQty, ex().held(dipId) + " shares");

  // The lesson book: a stop-out writes the rule and the tape it was taken in.
  rowD.p = Math.round((stop0 - 1) * 100) / 100;
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const lessonKeys = Object.keys(ex().bot().lessons || {});
  const lessonKey = lessonKeys.find((k) => k.indexOf("meanrev|") === 0);
  ok("a losing close writes a lesson against the rule and the tape",
    !!lessonKey && ex().bot().lessons[lessonKey].losses >= 1,
    lessonKey ? lessonKey + " \u00b7 " + JSON.stringify(ex().bot().lessons[lessonKey]) : (lessonKeys.join(", ") || "no lessons"));
  const lessonBand = lessonKey ? lessonKey.split("|")[1] : "calm";
  ok("the losing trade is in the history under its rule",
    ex().history().some((h) => h.stock === dipId && h.by === "bot" && h.kind === "meanrev" && h.pl < 0),
    (ex().history().find((h) => h.stock === dipId) || {}).pl);

  // The veto: two losses in a tape and the rule sits that tape out.
  const dip2 = names[1];
  dial(dip2, true);
  st().exchange.bot.lessons["meanrev|" + lessonBand] =
    { kind: "meanrev", band: lessonBand, wins: 0, losses: 2, cold: w.Date.now() + 10 * 60 * 1000, last: w.Date.now() };
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  ok("a rule that has just lost twice in this tape sits the next one out",
    ex().held(dip2) === 0, ex().held(dip2) + " shares after the skip");
  st().exchange.bot.lessons["meanrev|" + lessonBand].cold = 0;
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  ok("and it trades the same setup again once the lesson has run its time",
    ex().held(dip2) > 0, ex().held(dip2) + " shares");
  w.Math.random = realRandom;
  await act("stockBot", { on: 0 });
  await freeDesk();
  await act("grantCash");

  // ---------------------------------- planned averaging down, short side
  // The mirror image: a short is opened in part and the rest of its size waits
  // above the sale, under the stop the trade was opened with. Averaging up can
  // no more widen the stop or spend past the budget than averaging down can.
  await freeDesk();
  await act("grantCash");
  st().player.cash = 50000;
  await act("stockBot", { on: 1 });
  st().exchange.bot.streak = 0;
  const realRandomS = w.Math.random;
  w.Math.random = () => 0.5;
  const exoS = st().exchange;
  exoS.mkt = 0; exoS.tide = -0.0001; exoS.themes = {}; exoS.themeTide = {};
  const dialS = (id, spike) => {
    const row = xr[id], base = s().find((l) => l.id === id).base, n = row.hist.length;
    row.hist = row.hist.map((_, i) => (spike && i >= n - 3) ? Math.round(base * 1.15 * 100) / 100 : base);
    row.p = Math.round(base * (spike ? 1.15 : 1) * 100) / 100;
    row.prev = row.p;
    row.phase = "accumulation"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
  };
  // A cheap name keeps the slot's slice wide enough for the add to be affordable;
  // the rule is the same one the expensive names follow.
  const shortId = s().slice().sort((a, b) => a.base - b.base)[0].id;
  s().forEach((l) => dialS(l.id, false));
  dialS(shortId, true);
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const shortBook = () => st().exchange.shorts[shortId];
  const firstShort = ex().shorted(shortId);
  const planS = shortBook() && shortBook().plan;
  ok("a new short is entered in part, with the rest of its size planned",
    firstShort > 0 && !!planS && planS.added === 0 &&
      firstShort <= Math.max(1, Math.floor(planS.qty * cfg.firstFill)),
    firstShort + " of a planned " + (planS && planS.qty));
  ok("the short's planned add waits between the sale and the stop",
    !!planS && planS.addAt > planS.entry0 && planS.addAt < shortBook().stop0,
    planS && money(planS.addAt) + " add, " + money(shortBook().stop0) + " stop, " + money(planS.entry0) + " sale");
  const entryS = planS.entry0, stopS = shortBook().stop0, budgetS = planS.budget;
  const rowS = xr[shortId];
  // One pass at the sale price puts the bracket on the book, so the add can be
  // measured against the stop it was really sitting under.
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const coverOrder0 = ex().bot().orders.find((o) => o.by === "bot" && o.stock === shortId && o.type === "buy_stop" && o.cover);
  const coverBefore = coverOrder0 ? coverOrder0.price : null;
  rowS.p = Math.round(planS.addAt * 1.002 * 100) / 100;
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  const addedQtyS = ex().shorted(shortId), shortAfter = shortBook();
  ok("the desk adds to a losing short at the planned level",
    addedQtyS > firstShort && !!shortAfter && shortAfter.plan.added === 1,
    firstShort + " -> " + addedQtyS + " shares short");
  ok("the add raises the average sale price under the same stop",
    !!shortAfter && shortAfter.entry > entryS && shortAfter.stop0 === stopS,
    shortAfter && money(shortAfter.entry) + " average, stop still " + money(shortAfter.stop0));
  const coverS = ex().bot().orders.find((o) => o.by === "bot" && o.stock === shortId && o.type === "buy_stop" && o.cover);
  ok("the short's add never widens the stop, and the stop covers the whole position",
    !!coverS && coverS.qty === addedQtyS && coverS.price <= coverBefore && coverS.price <= stopS + 0.02,
    coverS && coverS.qty + " at " + money(coverS.price) + ", was " + money(coverBefore || 0) + ", planned " + money(stopS));
  const riskUsedS = Math.abs(stopS - entryS) * firstShort + Math.abs(stopS - rowS.p) * (addedQtyS - firstShort);
  ok("the added short still risks no more than the trade's budget",
    riskUsedS <= budgetS + 1, money(riskUsedS) + " of " + money(budgetS));
  rowS.p = Math.round(planS.addAt * 1.003 * 100) / 100;
  st().exchange.bot.step = cfg.every - 1;
  await advance(1);
  ok("one add is all the short's plan allows", ex().shorted(shortId) === addedQtyS,
    ex().shorted(shortId) + " shares short");
  w.Math.random = realRandomS;
  await act("stockBot", { on: 0 });
  await freeDesk();
  await act("grantCash");

  // --------------------------------------------------------- the ten is a cap
  // Slots count positions now, not the entries waiting under the tape, so the
  // ten has to be held where a waiting entry becomes a position. Put the whole
  // market into a run so the desk works a stop on every name it may hold, then
  // drive all of those stops at once: the book has to stop at its slot count
  // and the entries it cannot fit have to be pulled, never filled.
  await freeDesk();
  await act("stockBot", { on: 1 });
  for (const l of ex().list()) {
    const row = xr[l.id], base = l.base, n = row.hist.length;
    row.p = base; row.prev = base;
    row.hist = row.hist.map((_, i) => Math.round(base * (0.8 + 0.2 * (i / Math.max(1, n - 1))) * 100) / 100);
    row.phase = "boom"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
  }
  risingTide();
  await advance(30);
  const queued = ex().bot().orders.filter((o) => o.by === "bot" && o.type === "buy_stop");
  ok("the desk works an entry on more names than it has slots",
    queued.length > cfg.maxPositions,
    queued.length + " stops working for " + cfg.maxPositions + " slots");
  // Re-price each live entry's name just over its stop every step until none is
  // left: what the tape does with the price between two reads cannot leave the
  // outcome to chance, and a stop the desk pulls is gone from the book either
  // way. A pass that re-places an entry is read again rather than raced.
  for (let k = 0; k < 12; k++) {
    const live = ex().bot().orders.filter((o) => o.by === "bot" && o.type === "buy_stop" && ex().held(o.stock) === 0);
    if (!live.length) break;
    for (const o of live) xr[o.stock].p = Math.round(o.price * 1.002 * 100) / 100;
    await advance(1);
  }
  const fullBook = ex().bot();
  ok("the auto-desk stops at maxPositions when every stop it works is hit",
    fullBook.positions.length === cfg.maxPositions,
    fullBook.positions.length + " open of " + cfg.maxPositions + " after " + queued.length + " stops were driven");
  ok("the entries the full book could not fit are pulled rather than filled",
    queued.every((o) => ex().held(o.stock) > 0 ||
      !fullBook.orders.some((w) => w.by === "bot" && w.stock === o.stock)),
    queued.filter((o) => ex().held(o.stock) === 0).map((o) => o.ticker).join(", ") +
      " never became a position and is no longer working");
  await freeDesk();
  await act("stockBot", { on: 0 });

  // ------------------------------------------------------------------- the tab
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(500);
  let nameBox = doc.querySelector("#street-name");
  for (let i = 0; i < 40 && !nameBox; i++) { await wait(100); nameBox = doc.querySelector("#street-name"); }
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
  // One position, opened by hand while the desk is paused, so the card this
  // tab paints has a live row to read the slice count from.
  const dCard = s().find((l) => ex().held(l.id) === 0 && ex().shorted(l.id) === 0);
  await act("stockBuy", { id: dCard.id, qty: 3 });
  if (tabBtn) {
    tabBtn.click();
    await wait(200);
    const plRow = doc.querySelector("#rift-bank-list .rift-pl-row");
    const botBtn = doc.querySelector("#rift-bank-list .rift-pl-row .rift-bot-btn");
    ok("the auto-desk switch sits beside the P/L counter", !!plRow && !!botBtn &&
      plRow.contains(plRow.querySelector(".rift-pl")) && plRow.contains(botBtn),
      plRow ? plRow.textContent.replace(/\s+/g, " ").trim().slice(0, 60) : "no row");
    ok("the switch reads Bot OFF while the desk is paused", !!botBtn && /Bot OFF/i.test(botBtn.textContent), botBtn && botBtn.textContent);
    const cardText = (doc.querySelector("#rift-bank-list .rift-bot-box") || {}).textContent || "";
    ok("the desk card names the take-profit and its slices",
      /Take-profit 25%/.test(cardText) && /10% banks 40%/.test(cardText) && /20% banks 35%/.test(cardText),
      cardText.replace(/\s+/g, " ").trim().slice(0, 130));
    const cardRow = Array.from(doc.querySelectorAll("#rift-bank-list .rift-bot-line"))
      .find((r) => r.textContent.includes(dCard.ticker));
    ok("the card counts the slices each position has banked",
      !!cardRow && /0\/2 slices/.test(cardRow.textContent),
      cardRow ? cardRow.textContent.replace(/\s+/g, " ").trim() :
        "no row for " + (dCard && dCard.ticker) + " in " + cardText.replace(/\s+/g, " ").trim().slice(0, 300));
    // One position on the book, so the header's Open P/L is that position and
    // nothing else. The counter and the
    // desk's own row have to be the same money: a single open trade whose
    // figure disagreed with the header was the complaint, and the gap was the
    // exit commission priced at the wrong rate.
    const oneBook = ex().bot().positions;
    const headPlText = ((doc.querySelector("#rift-bank-list .rift-pl strong")) || {}).textContent || "";
    const headPlNum = Number(headPlText.replace(/[^0-9.]/g, "")) * (headPlText.indexOf("\u2212") >= 0 ? -1 : 1);
    const rowPlM = cardRow && cardRow.textContent.match(/([+\u2212])\$([\d,]+\.\d{2})/);
    const rowPlNum = rowPlM ? Number(rowPlM[2].replace(/,/g, "")) * (rowPlM[1] === "\u2212" ? -1 : 1) : NaN;
    // The headline is the open book and nothing else, so a desk holding nothing
    // reads zero; the closes it already banked are not on the counter at all.
    const plPillText = ((doc.querySelector("#rift-bank-list .rift-pl")) || {}).textContent || "";
    ok("with one position open the counter is that position's own figure",
      oneBook.length === 1 && Math.abs(rowPlNum - oneBook[0].pl) < 0.02 &&
        Math.abs(headPlNum - oneBook[0].pl) < 0.02,
      oneBook.length + " open \u00b7 header " + headPlText + " \u00b7 row " + (rowPlM ? rowPlM[0] : "none"));
    ok("the counter carries no banked figure beside the open one",
      plPillText.trim().length > 0 && !/banked/i.test(plPillText),
      plPillText.replace(/\s+/g, " ").trim().slice(0, 120));
    await act("stockSell", { id: dCard.id, all: 1 });
    ok("the desk card states its risk budget and heat",
      /Risk 1(\.0)?% of equity a trade/.test(doc.querySelector("#rift-bank-list").textContent || "") &&
      /heat/i.test(doc.querySelector("#rift-bank-list").textContent || ""),
      (doc.querySelector("#rift-bank-list .rift-bot-box") || {}).textContent);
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

    // ------------------------------- the three risk copies of the desk
    const riskBtn = (r) => doc.querySelector('#rift-bank-list .rift-risk-row [data-risk="' + r + '"]');
    const riskBtns = Array.from(doc.querySelectorAll('#rift-bank-list .rift-risk-row [data-act="stockBot"]'));
    ok("three risk buttons sit under the P/L row",
      riskBtns.length === 3 && ["0.05", "0.1", "0.25"].every((r) => !!riskBtn(r)),
      riskBtns.map((b) => b.getAttribute("data-risk")).join(", "));
    ok("they read Risk 5%, Risk 10% and Risk 25%",
      ["Risk 5%", "Risk 10%", "Risk 25%"].every((t) => riskBtns.some((b) => b.textContent.trim() === t)),
      riskBtns.map((b) => b.textContent.trim()).join(" \u00b7 "));
    if (riskBtn("0.05")) { riskBtn("0.05").click(); await wait(700); }
    ok("Risk 5% starts the desk at five percent of equity a trade",
      ex().bot().on === true && Math.abs(ex().bot().riskPerTrade - 0.05) < 1e-9,
      "on " + ex().bot().on + ", risk " + ex().bot().riskPerTrade);
    ok("the heat cap follows the risk: ten slots at five percent, not the old tenth",
      Math.abs(ex().bot().heatCap - 0.5) < 1e-9, String(ex().bot().heatCap));
    ok("a slot may carry five times the notional it carries at one percent",
      Math.abs(ex().bot().size - 0.45) < 1e-6, String(ex().bot().size));
    ok("a five percent copy takes its profit sooner than the one percent desk",
      ex().bot().targetPct < cfg.targetPct && ex().bot().tpTiers[0].at < cfg.tpTiers[0].at,
      ex().bot().targetPct + " target and " + ex().bot().tpTiers[0].at + " first slice against " +
        cfg.targetPct + " and " + cfg.tpTiers[0].at);
    ok("the desk card reads the risk it is really running",
      /Risk 5(\.0)?% of equity a trade/.test(doc.querySelector("#rift-bank-list").textContent || ""),
      (doc.querySelector("#rift-bank-list .rift-bot-line") || {}).textContent);
    const lit = () => doc.querySelector("#rift-bank-list .rift-risk-btn.is-on");
    ok("the running appetite is the one drawn lit", !!lit() && /5%/.test(lit().textContent),
      lit() && lit().textContent);
    ok("the one percent the desk was built on is untouched by the copy",
      Math.abs(cfg.riskPerTrade - 0.01) < 1e-9, String(cfg.riskPerTrade));
    if (riskBtn("0.25")) { riskBtn("0.25").click(); await wait(700); }
    ok("Risk 25% goes to twenty-five percent with the whole book as heat",
      Math.abs(ex().bot().riskPerTrade - 0.25) < 1e-9 && Math.abs(ex().bot().heatCap - 1) < 1e-9,
      ex().bot().riskPerTrade + " risk, " + ex().bot().heatCap + " heat");
    ok("at twenty-five percent a slot may spend the whole book",
      Math.abs(ex().bot().size - 1) < 1e-9, String(ex().bot().size));
    ok("the bigger the appetite the smaller the target, and at twenty-five it is smallest",
      ex().bot().targetPct < 0.12 && ex().bot().tpTiers[0].at < 0.05 && ex().bot().tpTiers[1].at < 0.08,
      ex().bot().targetPct + " target, slices " + ex().bot().tpTiers.map((t) => t.at).join(" / "));
    ok("the desk card paints the smaller target it is really running",
      (doc.querySelector("#rift-bank-list").textContent || "")
        .includes("Take-profit " + Math.round(ex().bot().targetPct * 100) + "%"),
      "wanted Take-profit " + Math.round(ex().bot().targetPct * 100) + "%");
    // The cap is the desk's own heat setting times the appetite, not a figure
    // invented from the risk alone: a sweep that re-prices heatCap still moves
    // it, and it is still capped at the whole book.
    const heatSaved = cfg.heatCap;
    await act("stockBot", { on: 1, risk: 0.05 });
    cfg.heatCap = 0.02;
    ok("the heat cap is the desk's own setting times the risk, not the risk alone",
      Math.abs(ex().bot().heatCap - 0.1) < 1e-9, String(ex().bot().heatCap));
    cfg.heatCap = 0.004;
    ok("a swept heat setting moves the cap too",
      Math.abs(ex().bot().heatCap - 0.02) < 1e-9, String(ex().bot().heatCap));
    cfg.heatCap = heatSaved;
    ok("the one percent desk still carries the tenth it was swept at",
      Math.abs(ex().botCfg.heatCap - 0.1) < 1e-9 && Math.abs(ex().bot().heatCap - 0.5) < 1e-9,
      ex().botCfg.heatCap + " set, " + ex().bot().heatCap + " at 5%");
    await act("stockBot", { on: 0 });
    await act("stockBot", { on: 1 });
    ok("the plain switch comes back to the one percent the desk was built on",
      ex().bot().on === true && Math.abs(ex().bot().riskPerTrade - 0.01) < 1e-9 &&
      Math.abs(ex().bot().heatCap - 0.1) < 1e-9,
      ex().bot().riskPerTrade + " risk, " + ex().bot().heatCap + " heat");
    await act("stockBot", { on: 0 });
    const oddRisk = await act("stockBot", { on: 1, risk: 0.5 });
    ok("a risk the desk does not sell is refused",
      !!oddRisk.error && /1%, 5%, 10% or 25%/.test(oddRisk.error) && ex().bot().on === false, oddRisk.error);
    const cards = doc.querySelectorAll("#rift-bank-list .row");
    ok("the listings still paint under the bot box", cards.length >= 15, String(cards.length));

    // ---------------------------------- taking profit, long and short
    // Two longs (one up, one down) and two shorts (one up, one down), priced by
    // the test, then both buttons exercised the way a player would use them.
    const shortQty = (id) => { const l = ex().list().find((x) => x.id === id); return l ? l.shortQty : 0; };
    const mkPos = async (idx, side, move) => {
      const d = s()[idx];
      park(d.id);
      const r = await act(side === "long" ? "stockBuy" : "stockShort", { id: d.id, qty: 3 });
      if (r.error) return null;
      const row = w.__rift.state.exchange.rows[d.id];
      const l = ex().list().find((x) => x.id === d.id);
      const ref = side === "long" ? l.cost / l.qty : l.shortEntry;
      row.p = Math.round(ref * move * 100) / 100;
      return d;
    };
    const upLong = await mkPos(6, "long", 1.15);
    const downLong = await mkPos(7, "long", 0.85);
    const upShort = await mkPos(8, "short", 0.85);
    const downShort = await mkPos(9, "short", 1.15);
    ok("the test can hold a winner and a loser on each side",
      !!upLong && !!downLong && !!upShort && !!downShort, [upLong, downLong, upShort, downShort].map((d) => d && d.ticker).join(", "));

    const greenBtn = doc.querySelector('#rift-bank-list .rift-pl-row [data-act="stockCloseProfitLong"]');
    const redBtn = doc.querySelector('#rift-bank-list .rift-pl-row [data-act="stockCloseProfitShort"]');
    ok("a green Close profit long button sits in the P/L row",
      !!greenBtn && /Close profit long/i.test(greenBtn.textContent), greenBtn && greenBtn.textContent);
    ok("a red Close profit short button sits beside it",
      !!redBtn && /Close profit short/i.test(redBtn.textContent), redBtn && redBtn.textContent);
    ok("the long button is drawn green and the short one red",
      !!greenBtn && /rgb\(140,\s*232,\s*160\)/.test(w.getComputedStyle(greenBtn).color) &&
      !!redBtn && /rgb\(240,\s*201,\s*201\)/.test(w.getComputedStyle(redBtn).color),
      (greenBtn && w.getComputedStyle(greenBtn).color) + " / " + (redBtn && w.getComputedStyle(redBtn).color));

    const tookLong = await act("stockCloseProfitLong");
    ok("the long button closes the long that is up and only that one",
      !tookLong.error && tookLong.result.closed === 1 && ex().held(upLong.id) === 0 && ex().held(downLong.id) === 3,
      JSON.stringify(tookLong.result || tookLong.error) + " \u00b7 up " + ex().held(upLong.id) + ", down " + ex().held(downLong.id));
    const tookShort = await act("stockCloseProfitShort");
    ok("the short button closes the short that is up and only that one",
      !tookShort.error && tookShort.result.closed === 1 && shortQty(upShort.id) === 0 && shortQty(downShort.id) === 3,
      JSON.stringify(tookShort.result || tookShort.error) + " \u00b7 up " + shortQty(upShort.id) + ", down " + shortQty(downShort.id));

    // the buttons themselves, clicked with a fresh winner on each side
    const said = () => (doc.querySelector("#rift-bank-msg") || {}).textContent || "";
    const clickLong = await mkPos(10, "long", 1.16);
    const greenLive = doc.querySelector('#rift-bank-list [data-act="stockCloseProfitLong"]');
    if (greenLive) { greenLive.click(); await wait(450); }
    ok("clicking the green button takes the profit", !!clickLong && ex().held(clickLong.id) === 0,
      clickLong && clickLong.ticker + " held " + ex().held(clickLong.id));
    const longSaid = said();
    const clickShort = await mkPos(11, "short", 0.84);
    const redLive = doc.querySelector('#rift-bank-list [data-act="stockCloseProfitShort"]');
    if (redLive) { redLive.click(); await wait(450); }
    ok("clicking the red button takes the profit", !!clickShort && shortQty(clickShort.id) === 0,
      clickShort && clickShort.ticker + " short " + shortQty(clickShort.id));
    const shortSaid = said();
    ok("the green button's message says how many closed and what they realised after commission",
      /^Closed 1 long at the market/.test(longSaid) && /realised after commission/.test(longSaid) &&
      /\+/.test(longSaid), longSaid);
    ok("the red button's message says how many shorts closed and what they realised",
      /^Closed 1 short at the market/.test(shortSaid) && /realised after commission/.test(shortSaid) &&
      /\+/.test(shortSaid), shortSaid);

    // A close that only just clears the commission is taken, and the message
    // reports the money it really realised rather than the tape's paper gain.
    const thinD = s()[12];
    park(thinD.id);
    await act("stockBuy", { id: thinD.id, qty: 3 });
    const thinL = ex().list().find((x) => x.id === thinD.id);
    w.__rift.state.exchange.rows[thinD.id].p =
      Math.round((thinL.cost / thinL.qty) * (1 + thinL.fee * 2.2) * 100) / 100;
    const greenThin = doc.querySelector('#rift-bank-list [data-act="stockCloseProfitLong"]');
    if (greenThin) { greenThin.click(); await wait(500); }
    const thinSaid = said();
    ok("a close that only just clears the commission is taken and reported",
      /^Closed 1 long at the market/.test(thinSaid) && /realised after commission/.test(thinSaid) &&
      /\+/.test(thinSaid) && !/under its cost/.test(thinSaid), thinSaid);
    ok("the close it reports really did clear its commission",
      ex().held(thinD.id) === 0 &&
      ex().history().some((h) => h.stock === thinD.id && h.kind === "profit" && h.pl > 0),
      thinD.ticker + " held " + ex().held(thinD.id));

    const tookByButton = ex().history().filter((h) => h.kind === "profit" && h.by === "player");
    ok("every profit the buttons took is in the history",
      tookByButton.length >= 4 && [upLong, upShort, clickLong, clickShort].every((d) =>
        tookByButton.some((h) => h.stock === d.id)),
      tookByButton.map((h) => h.ticker + " " + money(h.pl)).join(", "));

    await act("stockSell", { id: downLong.id, all: 1 });
    await act("stockCover", { id: downShort.id, all: 1 });
    const closedIds = [upLong, upShort, clickLong, clickShort, downLong, downShort];
    ok("a losing long and short closed by hand are in the history too",
      ex().history().some((h) => h.stock === downLong.id && h.kind === "manual") &&
      ex().history().some((h) => h.stock === downShort.id && h.kind === "manual"));
    ok("every close, manual or automatic, has a history row",
      closedIds.every((d) => !!d && ex().history().some((h) => h.stock === d.id)),
      closedIds.map((d) => d && d.ticker).join(", "));

    // The order-history button is gone from the P/L row: the tab row is the only
    // way into the finished orders now.
    ok("the order-history button is gone from the P/L row",
      !doc.querySelector("#rift-bank-list .rift-hist-btn") &&
      !/Order history/i.test(doc.querySelector("#rift-bank-list").textContent || ""),
      (doc.querySelector("#rift-bank-list .rift-pl-row") || {}).textContent);
    const histBtn = doc.querySelector('#rift-bank-tabs [data-tab="history"]');
    ok("the history is not empty when the tab opens", ex().history().length >= 2, ex().history().length + " closed");
    if (histBtn) {
      histBtn.click();
      await wait(300);
      const histText = doc.querySelector("#rift-bank-list").textContent || "";
      ok("the History tab opens the completed-orders tab", /Order history/.test(histText) && /Realised P\/L/.test(histText),
        histText.replace(/\s+/g, " ").trim().slice(0, 70));
      // The session figure sits above the record's own sum: it is every fill
      // the book has taken, while the list below is only what the 240-row cap
      // still holds, so the two lines are painted from different numbers.
      const sessionLine = Array.from(doc.querySelectorAll("#rift-bank-list .rift-hist-sum"))
        .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim())
        .find((t) => /since the book opened/.test(t)) || "";
      ok("the History tab paints the session's whole realised figure",
        sessionLine.indexOf("$" + Math.abs(ex().realised()).toLocaleString("en-US",
          { minimumFractionDigits: 2, maximumFractionDigits: 2 })) !== -1,
        sessionLine + " vs " + ex().realised());
      const histRows = Array.from(doc.querySelectorAll("#rift-bank-list .row"))
        .filter((r) => /Profit|Loss/.test(r.textContent) && /opened at/.test(r.textContent));
      ok("every completed order is painted as a row", histRows.length >= 2, histRows.length + " rows");
      ok("the history says whether each order was closed by hand or by the desk",
        /by hand/.test(histText) && /auto-desk|profit take/.test(histText),
        histText.replace(/\s+/g, " ").trim().slice(0, 95));
      const first = ex().history()[0];
      const firstRow = histRows.find((r) => r.textContent.includes(first.ticker));
      const greenOk = first.pl >= 0 ? !!firstRow && !!firstRow.querySelector(".rift-gain")
        : !!firstRow && !!firstRow.querySelector(".tag.is-bad");
      ok("a profit reads green and a loss reads red", greenOk,
        first.ticker + " " + money(first.pl) + " · " + (firstRow && firstRow.textContent.replace(/\s+/g, " ").trim().slice(0, 60)));
      const profitRow = histRows.find((r) => /Profit/.test(r.textContent));
      const lossRow = histRows.find((r) => /Loss/.test(r.textContent));
      const green = profitRow && profitRow.querySelector(".rift-gain");
      const red = lossRow && lossRow.querySelector(".tag.is-bad");
      ok("a profit is drawn green and a loss red",
        !!green && !!red &&
        /rgb\(140,\s*232,\s*160\)/.test(w.getComputedStyle(green).color) &&
        /rgb\(240,\s*201,\s*201\)/.test(w.getComputedStyle(red).color),
        (green && w.getComputedStyle(green).color) + " / " + (red && w.getComputedStyle(red).color));
      ok("the tab row carries a History tab", !!doc.querySelector('#rift-bank-tabs [data-tab="history"]'),
        (doc.querySelector('#rift-bank-tabs [data-tab="history"]') || {}).textContent);
      const botFills = ex().history().filter((h) => h.by === "bot");
      ok("every auto-desk fill records the rule that made it, or the switch that closed it",
        botFills.length > 0 && botFills.every((h) => RULES.includes(h.kind) || h.kind === "pause"),
        botFills.length ? botFills.map((h) => h.kind).join(", ") : "no bot trade has closed in this run");
      const rules = ex().bot().strats || {};
      ok("the desk counts the rules it has traded",
        Object.keys(rules).length >= 1 && Object.values(rules).every((n) => n > 0),
        JSON.stringify(rules));
      const ruleRow = histRows.find((r) => r.textContent.includes(drivenTicker) && drivenRule &&
        r.textContent.includes(RULE_LABEL[drivenRule]));
      ok("the driven trade's row carries the rule that made it", !!ruleRow,
        ruleRow ? ruleRow.textContent.replace(/\s+/g, " ").trim().slice(0, 90) : drivenTicker + " " + drivenRule + " not found");
      const exTab = doc.querySelector('#rift-bank-tabs [data-tab="exchange"]');
      if (exTab) { exTab.click(); await wait(250); }
      ok("the Exchange tab comes back with its switch", !!doc.querySelector("#rift-bank-list .rift-pl-row .rift-bot-btn"));
      const mixHead = Array.from(doc.querySelectorAll("#rift-bank-list .rift-bot-sec"))
        .find((h) => /What it has traded/.test(h.textContent));
      const mixLine = mixHead && mixHead.nextElementSibling;
      ok("the desk card counts the driven trade under its rule",
        !!mixLine && !!drivenRule && mixLine.textContent.includes(RULE_LABEL[drivenRule]) && /\d/.test(mixLine.textContent),
        mixLine && mixLine.textContent.trim().slice(0, 70));

    }
  }

  // ----------------------------- the risk buttons are honest at the stop
  // The panel sells 5%, 10% and 25% of equity risked a trade. The position size
  // used to cap the stake before the risk budget did, so the 25% copy really
  // lost about 12% at its stop. Each setting must cost the printed slice, which
  // is bought with a wider stop rather than leverage.
  await act("stockBot", { on: 0 });
  await freeDesk();
  const runTape = () => {
    for (const l of ex().list()) {
      const row = xr[l.id], base = l.base, n = row.hist.length;
      row.p = base; row.prev = base;
      row.hist = row.hist.map((_, i) => Math.round(base * (0.8 + 0.2 * (i / Math.max(1, n - 1))) * 100) / 100);
      row.phase = "boom"; row.left = 600; row.newsAt = 0; row.newsDir = 0;
    }
    risingTide();
  };
  const fillAt = async (risk) => {
    await freeDesk();
    await act("stockBot", { on: 1, risk });
    runTape();
    await advance(30);
    const tries = ex().bot().orders.filter((q) => q.by === "bot" && q.type === "buy_stop").slice(0, 6);
    for (const o of tries) {
      xr[o.stock].p = Math.round(o.price * 1.01 * 100) / 100;
      xr[o.stock].phase = "boom"; xr[o.stock].left = 600;
      await advance(1);
      const pos = ex().bot().positions.find((q) => q.id === o.stock && q.side === "long" && q.budget > 0);
      if (pos) return { pos, ticker: o.ticker };
    }
    return null;
  };
  // The money the open shares lose between the entry and the bracket's stop,
  // as a share of the appetite the trade was planned with.
  const appetite = (p) => (p && p.budget > 0 && p.entry > p.stop
    ? (p.qty * (p.entry - p.stop)) / p.budget : 0);
  const fiveAt = await fillAt(0.05);
  const fiveEq = fiveAt ? ex().bot().equity : 0;
  ok("a five percent trade is planned against five percent of equity",
    !!fiveAt && Math.abs(fiveAt.pos.budget - fiveEq * 0.05) / (fiveEq * 0.05) < 0.06,
    fiveAt ? fiveAt.ticker + " budget " + money(fiveAt.pos.budget) + " against " + money(fiveEq) + " equity" : "no entry");
  ok("a five percent trade risks five percent of equity at its own stop",
    !!fiveAt && appetite(fiveAt.pos) > 0.78 && appetite(fiveAt.pos) < 1.2,
    fiveAt ? fiveAt.ticker + " loses " + money(fiveAt.pos.qty * (fiveAt.pos.entry - fiveAt.pos.stop)) +
      " at its stop, planned against " + money(fiveAt.pos.budget) : "no entry");
  const quarterAt = await fillAt(0.25);
  const quarterEq = quarterAt ? ex().bot().equity : 0;
  const quarterAppetite = quarterAt ? appetite(quarterAt.pos) : 0;
  ok("a twenty-five percent trade is planned against a quarter of equity",
    !!quarterAt && Math.abs(quarterAt.pos.budget - quarterEq * 0.25) / (quarterEq * 0.25) < 0.06, quarterAt ?
      quarterAt.ticker + " budget " + money(quarterAt.pos.budget) + " against " + money(quarterEq) + " equity" : "no entry");
  ok("a twenty-five percent trade risks a quarter at its stop, not the old twelfth",
    !!quarterAt && quarterAppetite > 0.78 && quarterAppetite < 1.2,
    quarterAt ? quarterAt.ticker + " loses " + money(quarterAt.pos.qty * (quarterAt.pos.entry - quarterAt.pos.stop)) +
      " at its stop, planned against " + money(quarterAt.pos.budget) : "no entry");
  ok("the bigger appetite takes a wider stop rather than a smaller stake",
    !!fiveAt && !!quarterAt && quarterAt.pos.stop > 0 && fiveAt.pos.stop > 0 &&
      (quarterAt.pos.entry - quarterAt.pos.stop) / quarterAt.pos.entry > 0.20 &&
      (fiveAt.pos.entry - fiveAt.pos.stop) / fiveAt.pos.entry < 0.15,
    fiveAt && quarterAt ?
      "5% stop " + Math.round((1 - fiveAt.pos.stop / fiveAt.pos.entry) * 100) + "% of the entry, " +
      "25% stop " + Math.round((1 - quarterAt.pos.stop / quarterAt.pos.entry) * 100) + "%" : "no entry");
  ok("the desk card says each trade risks exactly the appetite at its own stop",
    (doc.querySelector("#rift-bank-list").textContent || "").includes("exactly the appetite above at its own stop"),
    (doc.querySelector("#rift-bank-list .rift-bot-line") || {}).textContent);

  // ----------------------------------- a downturn wave comes from the market
  // Forced on its schedule here: the same save draws the same gap, length and
  // depth from its own seed, and the tape supplies the fall so no dollar is
  // ever taken off the account.
  await act("stockBot", { on: 0 });
  await freeDesk();
  const xs = w.__rift.state.exchange;
  ok("the save carries its own downturn seed", typeof xs.bearSeed === "number" && xs.bearSeed > 0,
    String(xs.bearSeed));
  ok("the first wave is six to ten days out on that seed",
    Math.abs(xs.bearNext) >= 6 * 24 * 3600 && Math.abs(xs.bearNext) <= 10 * 24 * 3600,
    Math.round(xs.bearNext / 86400) + " days of steps");
  xs.bearNext = (xs.steps || 0) + 2;
  const priceBefore = ex().price("applex"), cashBefore = cash();
  await advance(2);
  const bearWave = xs.bear;
  ok("a wave starts on its own schedule and names the slide in the news line",
    !!bearWave && bearWave.drop >= 0.15 && bearWave.drop <= 0.25 && /downturn/i.test(ex().market().headline || ""),
    bearWave ? "drop " + Math.round(bearWave.drop * 100) + "%, runs " + (bearWave.until - bearWave.start) + " steps" : "no wave");
  ok("its length is two to three days",
    !!bearWave && (bearWave.until - bearWave.start) >= 2 * 86400 && (bearWave.until - bearWave.start) <= 3 * 86400,
    bearWave ? ((bearWave.until - bearWave.start) / 86400).toFixed(2) + " days" : "no wave");
  const sameDrop = bearWave && bearWave.drop, sameRun = bearWave && (bearWave.until - bearWave.start), waveIdx = bearWave && bearWave.idx;
  clock += 12 * 3600 * 1000;      // twelve hours into the slide
  await act("refresh");
  const bankNav = Array.from(doc.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => /^Bank$/i.test((b.textContent || "").trim()));
  if (bankNav) { bankNav.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(300); }
  const exTabNow = doc.querySelector('#rift-bank-tabs [data-tab="exchange"]');
  if (exTabNow) { exTabNow.click(); await wait(250); }
  ok("the wave costs the account nothing: the cash is untouched while prices fall",
    Math.abs(cash() - cashBefore) < 1,
    money(cashBefore) + " -> " + money(cash()));
  ok("the price falls with the wave instead of the account being charged",
    ex().price("applex") < priceBefore * 0.98,
    money(priceBefore) + " -> " + money(ex().price("applex")) + " after twelve hours");
  ok("the Exchange news line names the wave and how far it has gone",
    /Market downturn/.test(doc.querySelector("#rift-bank-list").textContent || "") &&
      /down since the slide began/.test(doc.querySelector("#rift-bank-list").textContent || ""),
    ((doc.querySelector("#rift-bank-list .rift-market-news") || {}).textContent || "no line").replace(/\s+/g, " ").slice(0, 120));
  xs.bear = null; xs.bearIdx = waveIdx; xs.bearNext = (xs.steps || 0) + 1;
  await advance(1);
  ok("the same save draws the same wave again from its seed",
    !!xs.bear && xs.bear.drop === sameDrop && (xs.bear.until - xs.bear.start) === sameRun,
    xs.bear ? xs.bear.drop + " over " + (xs.bear.until - xs.bear.start) : "no wave");

  // ---------------------------- a week away is caught up a slice at a time
  xs.bear = null;
  await act("stockBot", { on: 0 });
  await freeDesk();
  const stepsBefore = xs.steps || 0;
  const cashWeek = cash();
  clock += (7 * 24 + 10) * 3600 * 1000;      // seven days and ten hours away
  const caught = act("refresh");
  await wait(0);
  const firstSlice = { left: xs.catchLeft, total: xs.catchTotal };
  let yields = 0;
  while (xs.catchJob && yields < 2000) { await wait(5); yields++; }
  await caught;
  ok("a week away is caught up as seven days of steps, not four hours",
    (xs.steps || 0) - stepsBefore === 7 * 86400,
    ((xs.steps || 0) - stepsBefore) + " steps walked");
  ok("the catch-up runs in slices instead of one blocking loop",
    firstSlice.total === 7 * 86400 && firstSlice.left > 0 && firstSlice.left < firstSlice.total && yields > 0,
    "first slice left " + firstSlice.left + " of " + firstSlice.total + " after " + yields + " yields");
  ok("the catch-up finishes with the desk flat and no trade left half done",
    ex().bot().positions.length === 0 && ex().bot().orders.length === 0,
    ex().bot().positions.length + " open and " + ex().bot().orders.length + " working, cash " +
      money(cashWeek) + " -> " + money(cash()));

  console.log(out.join("\n"));
  const fails = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - fails) + "/" + out.length + " desk checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
