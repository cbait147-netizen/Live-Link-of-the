/* M22 - systems/exchange.js
 *
 * The Rift Exchange: twenty-four listings, the price walk, buying and selling,
 * the fee on each name, and the dividend.
 *
 * Owns:  STOCKS, STOCK_STEP_MS, stockById, priceStep, tickStocks, buy, sell,
 *        holdingValue, payDividends, and the "stock" action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.exchange.
 *
 * Torn numbers: none. The Exchange is ours, not Torn's, so there is no wiki
 * page to take a figure from. Everything in this file comes from our own shim
 * (the twenty-four names, their tickers, sectors, risk bands, starting prices,
 * floors and ceilings, volatility, fee and dividend), and every one of those
 * fields is this city's own invention. The plan marks the whole module as ours.
 *
 * What the shim did, kept: one price step every second of real time, a walk
 * inside each name's floor and ceiling, a fee per name on the way in, a
 * dividend paid from the name's own rate, and no trading while the player is in
 * hospital or in a cell.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var STOCK_STEP_MS = 1000;      /* one price step per second of real time */
  var STOCK_HISTORY = 90;        /* steps kept for the chart */
  var STOCK_CATCHUP = 7 * util.DAY / STOCK_STEP_MS;
  /* The walk is tuned over ten minutes, not per second: the drift is spread
     across the window and the noise is its square root, so a second of trading
     is a small move and a day is a real one. */
  var STOCK_TUNE_MS = 10 * util.MIN;
  var STOCK_DRIFT_K = STOCK_STEP_MS / STOCK_TUNE_MS;
  var STOCK_NOISE_K = Math.sqrt(STOCK_DRIFT_K);

  var STOCKS =   [
  { id: "applex", name: "Applex", ticker: "APLX", sector: "Devices and smart tech", risk: "moderate", group: "tech", riskLabel: "Moderate risk · steady demand", price: 48, min: 16, max: 140, vol: 0.052, fee: 0.018, div: 0.06 },
  { id: "macrosoft", name: "Macrosoft", ticker: "MCRS", sector: "Cloud and enterprise software", risk: "moderate", group: "tech", riskLabel: "Moderate risk · steady demand", price: 82, min: 27, max: 240, vol: 0.052, fee: 0.019, div: 0.09 },
  { id: "googol", name: "Googol", ticker: "GOGL", sector: "Search and artificial intelligence", risk: "high", group: "tech", riskLabel: "High risk · sharp swings", price: 135, min: 45, max: 390, vol: 0.062, fee: 0.02, div: 0.08 },
  { id: "amazoon", name: "Amazoon", ticker: "AMZNX", sector: "Online trade and cloud", risk: "high", group: "tech", riskLabel: "High risk · fast growth", price: 225, min: 75, max: 650, vol: 0.068, fee: 0.022, div: 0.14 },
  { id: "meto", name: "Meto", ticker: "METO", sector: "Social networks and virtual worlds", risk: "high", group: "social", riskLabel: "High risk · big moves either way", price: 390, min: 130, max: 1130, vol: 0.082, fee: 0.024, div: 0.2 },
  { id: "teslo", name: "Teslo", ticker: "TSLO", sector: "Electric cars and power", risk: "extreme", group: "industry", riskLabel: "Extreme risk · news and violence", price: 640, min: 210, max: 1850, vol: 0.102, fee: 0.027, div: 0.22 },
  { id: "nvidio", name: "Nvidio", ticker: "NVDO", sector: "AI processors", risk: "extreme", group: "ai", riskLabel: "Extreme risk · huge AI runs", price: 1050, min: 350, max: 3050, vol: 0.096, fee: 0.026, div: 0.3 },
  { id: "tsmx", name: "TSMX", ticker: "TSMX", sector: "Chip fabrication", risk: "high", group: "ai", riskLabel: "High risk · global supply chains", price: 1700, min: 560, max: 4900, vol: 0.076, fee: 0.022, div: 0.65 },
  { id: "aramko", name: "Aramko", ticker: "ARMK", sector: "Oil and petrochemicals", risk: "moderate", group: "energy", riskLabel: "Moderate risk · strong payouts, lower commission", price: 2750, min: 900, max: 7950, vol: 0.054, fee: 0.017, div: 3.2 },
  { id: "lvmx", name: "LVMX", ticker: "LVX", sector: "Global luxury houses", risk: "high", group: "consumer", riskLabel: "High risk · luxury markets", price: 4300, min: 1400, max: 12500, vol: 0.068, fee: 0.022, div: 2.4 },
  { id: "openia", name: "OpenIA", ticker: "OIA", sector: "Frontier AI models", risk: "extreme", group: "ai", riskLabel: "Extreme risk · an AI listing with a fuse", price: 6600, min: 2200, max: 19000, vol: 0.108, fee: 0.03, div: 1.8 },
  { id: "spacox", name: "SpacoX", ticker: "SPXO", sector: "Space and satellites", risk: "extreme", group: "space", riskLabel: "Extreme risk · a launch, or a delay", price: 10500, min: 3500, max: 30500, vol: 0.104, fee: 0.029, div: 2.6 },
  { id: "berkshyre", name: "Berkshyre Global", ticker: "BRKX", sector: "Global investment conglomerate", risk: "moderate", group: "finance", riskLabel: "Moderate risk · heavy institutional money", price: 16500, min: 5500, max: 48000, vol: 0.06, fee: 0.02, div: 9.5 },
  { id: "blackrokk", name: "BlackRokk", ticker: "BLRK", sector: "Asset management and funds", risk: "high", group: "finance", riskLabel: "High risk · the trillion-dollar gate", price: 26000, min: 8600, max: 76000, vol: 0.074, fee: 0.024, div: 12 },
  { id: "walmrt", name: "Walmrt", ticker: "WLMT", sector: "Discount retail and groceries", risk: "moderate", group: "retail", riskLabel: "Moderate risk · thin margins, steady footfall", price: 74, min: 25, max: 215, vol: 0.048, fee: 0.016, div: 0.42 },
  { id: "sheinx", name: "Sheinx", ticker: "SHNX", sector: "Online fast fashion", risk: "high", group: "retail", riskLabel: "High risk · a trend can turn in a week", price: 33, min: 11, max: 96, vol: 0.078, fee: 0.024, div: 0.05 },
  { id: "pfizor", name: "Pfizor", ticker: "PFZR", sector: "Pharmaceuticals", risk: "moderate", group: "health", riskLabel: "Moderate risk · patent cliffs and pipelines", price: 58, min: 19, max: 168, vol: 0.05, fee: 0.017, div: 0.9 },
  { id: "genetek", name: "Genetek", ticker: "GNTK", sector: "Gene therapy", risk: "extreme", group: "health", riskLabel: "Extreme risk · one trial decides it", price: 380, min: 125, max: 1100, vol: 0.112, fee: 0.03, div: 0.15 },
  { id: "unihlth", name: "UniHealth", ticker: "UNHL", sector: "Hospitals and health cover", risk: "moderate", group: "health", riskLabel: "Moderate risk · regulated, defensive demand", price: 620, min: 205, max: 1800, vol: 0.046, fee: 0.016, div: 5.4 },
  { id: "dronex", name: "Dronex", ticker: "DRNX", sector: "Autonomous systems and drones", risk: "extreme", group: "defence", riskLabel: "Extreme risk · a contract, or a crash", price: 210, min: 70, max: 610, vol: 0.108, fee: 0.029, div: 0.12 },
  { id: "lockmart", name: "Lockmart", ticker: "LKMT", sector: "Defence and aerospace", risk: "moderate", group: "defence", riskLabel: "Moderate risk · long contracts, small swings", price: 1450, min: 480, max: 4200, vol: 0.05, fee: 0.018, div: 6.8 },
  { id: "aurum", name: "Aurum", ticker: "AURM", sector: "Gold and precious metals", risk: "moderate", group: "metals", riskLabel: "Moderate risk · a hedge that pays a little", price: 3200, min: 1050, max: 9300, vol: 0.058, fee: 0.019, div: 7.5 },
  { id: "coinstack", name: "Coinstack", ticker: "CNST", sector: "Crypto exchange and custody", risk: "extreme", group: "crypto", riskLabel: "Extreme risk · the whole book follows it", price: 260, min: 85, max: 760, vol: 0.115, fee: 0.031, div: 0.3 },
  { id: "ironhelm", name: "Ironhelm", ticker: "IRHM", sector: "Heavy machinery and mining", risk: "high", group: "industry", riskLabel: "High risk · a cycle, not a story", price: 880, min: 290, max: 2550, vol: 0.072, fee: 0.021, div: 4.1 }
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < STOCKS.length; i++) BY_ID[STOCKS[i].id] = STOCKS[i]; })();

  function stockById(id) { return BY_ID[id] || null; }

  /* One step of the walk: a small drift towards the name's own middle, plus
     noise sized by its volatility, held between the floor and the ceiling. */
  function priceStep(stock, price, rnd) {
    var r = rnd || RC.env.rnd;
    var mid = (stock.min + stock.max) / 2;
    var drift = ((mid - price) / mid) * STOCK_DRIFT_K;
    var noise = (r() * 2 - 1) * stock.vol * STOCK_NOISE_K;
    var next = price * (1 + drift + noise);
    return Math.max(stock.min, Math.min(stock.max, Math.round(next * 100) / 100));
  }

  /* The exchange walks itself on the clock, so a player who was away comes back
     to a market that moved while they were gone. */
  /* The tape keeps its own key. `s.market` is the item market's row map (the
     rows are objects), so the stock prices live in `s.tape` and the two walk
     on the same clock without one writing a number over the other. */
  function tickStocks(s, dt, now) {
    s.tape = s.tape || {};
    var steps = Math.min(Math.floor((dt || 0) / STOCK_STEP_MS), STOCK_CATCHUP);
    if (steps <= 0) return 0;
    var i, st, p;
    for (i = 0; i < STOCKS.length; i++) {
      st = STOCKS[i];
      p = s.tape[st.id] || st.price;
      for (var k = 0; k < steps; k++) p = priceStep(st, p);
      s.tape[st.id] = p;
    }
    return steps;
  }

  function priceOf(s, id) {
    var st = stockById(id);
    if (!st) return 0;
    s.tape = s.tape || {};
    return s.tape[id] || st.price;
  }

  function holding(s, id) {
    s.portfolio = s.portfolio || {};
    return s.portfolio[id] || { qty: 0, cost: 0 };
  }

  function holdingValue(s) {
    s.portfolio = s.portfolio || {};
    var total = 0, k;
    for (k in s.portfolio) {
      if (!Object.prototype.hasOwnProperty.call(s.portfolio, k)) continue;
      total += s.portfolio[k].qty * priceOf(s, k);
    }
    return Math.round(total * 100) / 100;
  }

  function canTrade(s) {
    var now = RC.env.now();
    if ((s.player.hospitalUntil || 0) > now) throw new util.Fail("You cannot trade from a hospital bed.");
    if ((s.player.jailUntil || 0) > now) throw new util.Fail("You cannot trade from a cell.");
  }

  function buy(s, id, qty) {
    canTrade(s);
    var st = stockById(id);
    if (!st) throw new util.Fail("There is no such listing.");
    qty = Math.max(1, Math.floor(qty || 1));
    var price = priceOf(s, id);
    var gross = price * qty;
    var fee = Math.round(gross * st.fee);
    if ((s.player.cash || 0) < gross + fee) throw new util.Fail("Not enough cash for that order.");
    s.player.cash -= gross + fee;
    var h = holding(s, id);
    s.portfolio[id] = { qty: h.qty + qty, cost: h.cost + gross + fee };
    return { ok: true, stock: id, qty: qty, price: price, fee: fee };
  }

  function sell(s, id, qty) {
    canTrade(s);
    var st = stockById(id);
    if (!st) throw new util.Fail("There is no such listing.");
    qty = Math.max(1, Math.floor(qty || 1));
    var h = holding(s, id);
    if (h.qty < qty) throw new util.Fail("You do not hold that many.");
    var price = priceOf(s, id);
    var gross = price * qty;
    var fee = Math.round(gross * st.fee);
    s.player.cash += gross - fee;
    s.portfolio[id] = { qty: h.qty - qty, cost: Math.max(0, h.cost - (h.cost / h.qty) * qty) };
    if (s.portfolio[id].qty === 0) delete s.portfolio[id];
    return { ok: true, stock: id, qty: qty, price: price, fee: fee, gross: gross };
  }

  /* Ours: a dividend pays the name's own rate against what is held, once a day. */
  function payDividends(s, now) {
    s.portfolio = s.portfolio || {};
    var day = RC.clock.dayKey(now);
    if (s.player.divDay === day) return 0;
    s.player.divDay = day;
    var total = 0, k, st;
    for (k in s.portfolio) {
      if (!Object.prototype.hasOwnProperty.call(s.portfolio, k)) continue;
      st = stockById(k);
      if (!st || !s.portfolio[k].qty) continue;
      total += s.portfolio[k].qty * priceOf(s, k) * (st.div / 100) / 30;
    }
    total = Math.round(total);
    if (total > 0) s.player.cash += total;
    return total;
  }

  RC.clock.onTick(tickStocks);
  RC.clock.onTick(payDividends);

  /* A save from before the tape had its own key kept its prices as numbers in
     `s.market`. They move across once, so nobody's book opens at a reset. */
  RC.save.onMigrate(function (s) {
    s.tape = s.tape || {};
    if (!s.market) return s;
    for (var i = 0; i < STOCKS.length; i++) {
      var id = STOCKS[i].id;
      if (typeof s.market[id] === "number") {
        if (s.tape[id] == null) s.tape[id] = s.market[id];
        delete s.market[id];
      }
    }
    return s;
  });

  RC.actions.register("stock", function (s, body) {
    return body.side === "sell" ? sell(s, body.stock, body.qty) : buy(s, body.stock, body.qty);
  });

  RC.exchange = {
    STOCKS: STOCKS,
    STOCK_STEP_MS: STOCK_STEP_MS,
    STOCK_HISTORY: STOCK_HISTORY,
    STOCK_TUNE_MS: STOCK_TUNE_MS,
    stockById: stockById,
    priceStep: priceStep,
    tickStocks: tickStocks,
    priceOf: priceOf,
    holding: holding,
    holdingValue: holdingValue,
    buy: buy,
    sell: sell,
    payDividends: payDividends
  };
})(typeof window !== "undefined" ? window : globalThis);
