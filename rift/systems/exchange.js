/* M22 - systems/exchange.js
 *
 * The Rift Exchange: the thirty-five Torn stocks, the Stock Ticker, the blocks
 * and their doubling price, the minute tape, the payouts, the awards and the
 * benefits other systems read.
 *
 * Owns:  STOCKS, MINUTE, TICKER_POINTS, SELL_FEE, ANNUAL_DRIFT, PACK_CASH,
 *        stateOf, stockById, priceOf, baseOf, moneyInGame, pressureOf, walkOf,
 *        addImpact, priceStep, tickPrices, blockShares,
 *        nextBlock, buyTicker, hasTicker, buy, sell, heldOf, holdings, valueOf,
 *        cron, payoutsOf, collect, bonus, bonuses, checkAwards, the ten AWARDS,
 *        UNWIRED, and the "marketTicker", "marketBuy", "marketSell",
 *        "marketCollect" and "stock" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.points, RC.items, RC.property
 *        (each read at call time, guarded).
 * Exposes: RC.exchange.
 *
 * Torn numbers, with the page they came from.
 * Source: https://wiki.torn.com/wiki/Stock_Market
 *   - The Stock Ticker is bought once for 50 points at the Points Building.
 *     There is no level gate.
 *   - Each stock has thirty-five entries, a ticker, a first block of shares, an
 *     Active or Passive type, a 7 or 31 day cycle and a benefit.
 *   - "Buying doesn't come with any tax." Selling charges 0.1% of the value
 *     sold.
 *   - "There are no limits to how many shares you can purchase, sell or own at
 *     any one time."
 *   - "Every success..." block: each further block needs twice the shares of
 *     the one before, and the price doubles with it. MCS caps at ten blocks.
 *   - Passive benefits need the shares held for seven days. Active benefits pay
 *     every 7 or 31 days, each block pays its own share, and payouts do not
 *     stack: a matured payout must be collected before the next cycle.
 *   - The cycle cron runs at midnight. A payout has a 24 hour window; missing
 *     it delays the next payout, it never deletes the payout.
 *   - Extra blocks bought mid-cycle do not wipe the progress already earned.
 *   - Merging positions averages the bought price and the bought date.
 *   - No trading in hospital, in jail or while travelling.
 *   - "Stock prices are expected to increase by an average of 10% per year;
 *     however, there are no guarantees. Some stocks can be incredibly volatile,
 *     doubling within a month or crashing significantly." Prices move every
 *     minute.
 *   - Ten awards: Moneybags (invest $100,000,000), Dividend (100 payouts),
 *     Monopoly (every stock's benefit at once), City Slicker ($10,000,000 on
 *     one sale), Tendies ($100,000,000 on one sale), Stonks ($100,000,000 lost
 *     on one sale), Bullish ($1,000,000,000 of profit), Bearish
 *     ($1,000,000,000 of loss), Diamond Hands ($1,000,000,000 on one sale) and
 *     Stock Analyst (trade actively).
 *
 * Ours, not Torn's, and marked as ours wherever it shows:
 *   - A trade closes in a hospital bed and in the air. A cell stays open, as
 *     Patch #61 on the Stock Market page states: "Changed stock market to allow
 *     access while in Hospital / Jail." The jail half of that line is Torn's,
 *     and the hospital half was this city's before it; it is kept as it was.
 *   - The share price of every stock. Torn prints no price for a stock on its
 *     wiki, so the thirty-five opening prices here are ours: ASS 359, BAG 501,
 *     CNC 813, EWM 290, ELT 322, EVL 664, FHG 902, GRN 334, CBD 430, HRG 272,
 *     IIL 134, IOU 179, IST 545, LAG 473, LOS 110, LSC 601, MCS 845, MSG 292,
 *     MUN 541, PRN 646, PTS 80, SYM 758, SYS 664, TCP 564, TMI 228, TGP 146,
 *     TCT 319, TSB 1165, TCC 519, THS 385, TCI 1160, TCM 309, WSU 108, WLT 804,
 *     YAZ 52.
 *   - The name of each stock is its ticker. The listing order prints the ticker
 *     and the benefit, and no company name.
 *   - The size of a minute's move: each stock has a fixed coefficient between
 *     0.2% and 2%, printed in its row. The smallest is YAZ at 0.2% and the
 *     largest is PTS at 2%. Torn says
 *     the market is volatile and prints no figure, so the coefficient is ours.
 *   - The walk itself: a uniform roll in [-1, 1] times the coefficient, plus the
 *     annual drift divided across the minutes of a year. There is no ceiling,
 *     and no floor but zero: a stock can double in a month or halve.
 *   - Torn prints the 10% a year and says nothing about how a minute is drawn,
 *     so the mechanism below is our design and not Torn's: the market price is
 *     the stock's base times a walk, and the base follows the city's money.
 *   - The base: the printed price scaled by the money in the game over
 *     ECONOMY_FLOAT, the $1,000,000,000,000 the market starts against. Double
 *     the money and the base doubles; shrink it and the base shrinks. The money
 *     counted is cash on hand, the bank balance and its locked principal, the
 *     company vault, every faction vault, and the market value of the shares
 *     held in this market. A share position is priced against the base the cash
 *     alone sets, so counting it never feeds back into its own base.
 *   - The impact of a trade: a buy adds IMPACT_PER_BLOCK of pressure for each
 *     first block's worth of shares, up to 5% a trade, and a sell takes the same
 *     away. Pressure halves every day (1,440 minutes) and never drives a price
 *     below a tenth of its base, so a trade lifts or drops the price for a
 *     while and the price finds its base again on its own.
 *   - A block purchase adds that block's shares to the position; the next block
 *     costs twice the shares of the one before. Selling shares does not lower
 *     the block count until the position is sold out, when the ladder starts
 *     again at the first block.
 *   - The sale consumes the newest purchase first. A position's printed average
 *     price is the weighted average of its lots and its date is the newest lot's
 *     date.
 *   - The active reward of a stock with several blocks pays the first block's
 *     reward once for each block held at collection.
 *   - Rewards that name an item this city does not have pay `PACK_CASH`
 *     ($1,000,000) instead: the ammo pack, the grenade pack, the hotel coupon,
 *     the lawyer card, the lottery voucher, the erotic DVD and the clothing
 *     pack. A drug pack pays six Cannabis; an alcohol six-pack pays six Bottle
 *     of Beer; a medical pack pays one First Aid Kit. Every one of those
 *     mappings is ours.
 *   - The passive benefits are flags the serving module reads through
 *     `RC.exchange.bonus`: ELT (10% off a house), IST (free courses), LOS
 *     (+25% mission credits and cash), MSG (free classified ads), TCI (+10%
 *     bank interest), TCM (+10% racing skill), WSU (10% shorter courses), WLT
 *     (private jet access), TGP (company advertising boost) and TCP (company
 *     sales boost, and TCI reads through the bank's own rate function).
 *     IIL (virus time), SYS (Advanced Firewall), MSG (classified ads) and YAZ
 *     (free banner) have no system in this city yet: they are NOT served. They
 *     are listed in UNWIRED and wait for their own module; no page prints them
 *     as working.
 *   - "stock" is the old name of a market trade and is kept as an alias of
 *     "marketBuy" and "marketSell", so an old caller reaches the same path.
 *   - Stock Analyst is fifty completed sales. Torn prints "buy and sell shares
 *     actively" and no number.
 *   - Moneybags counts every dollar ever paid for shares.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var MINUTE = 60 * 1000;
  var TICKER_POINTS = 50;
  var SELL_FEE = 0.001;
  var ANNUAL_DRIFT = 0.10;
  var MINUTES_PER_YEAR = 365 * 24 * 60;
  var DRIFT_PER_MINUTE = Math.pow(1 + ANNUAL_DRIFT, 1 / MINUTES_PER_YEAR) - 1;
  var PACK_CASH = 1000000;
  var MCS_BLOCK_CAP = 10;
  var CATCHUP_MINUTES = 7 * 24 * 60;
  var HISTORY_STEPS = 90;
  /* Ours: the money the market starts against, the size of a trade's push and
     how long that push lasts. */
  var ECONOMY_FLOAT = 1000000000000;
  var IMPACT_PER_BLOCK = 0.01;
  var IMPACT_CAP = 0.05;
  var IMPACT_HALF_LIFE = 1440;
  var IMPACT_DECAY = Math.pow(0.5, 1 / IMPACT_HALF_LIFE);
  var TICKER_KEY = "stockTicker";

  /* The thirty-five stocks. `block` is the shares of the first block, `vol` the
     fixed size of a minute's move, `reward` what one block pays, `bonus` the
     passive code other modules read. */
  var STOCKS = [
    { id: "ASS", ticker: "ASS", block: 1000000, type: "Active", cycle: 7, price: 359, vol: 0.010, reward: { kind: "item", item: "bottle_of_beer", qty: 6 }, label: "An alcohol six-pack" },
    { id: "BAG", ticker: "BAG", block: 3000000, type: "Active", cycle: 7, price: 501, vol: 0.012, reward: { kind: "pack" }, label: "An ammo pack" },
    { id: "CNC", ticker: "CNC", block: 7500000, type: "Active", cycle: 31, price: 813, vol: 0.014, reward: { kind: "cash", amount: 80000000 }, label: "$80,000,000" },
    { id: "EWM", ticker: "EWM", block: 1000000, type: "Active", cycle: 7, price: 290, vol: 0.010, reward: { kind: "pack" }, label: "A grenade box" },
    { id: "ELT", ticker: "ELT", block: 5000000, type: "Passive", cycle: null, price: 322, vol: 0.006, bonus: "ELT", label: "10% off a house upgrade" },
    { id: "EVL", ticker: "EVL", block: 100000, type: "Active", cycle: 7, price: 664, vol: 0.008, reward: { kind: "happy", amount: 1000 }, label: "1,000 happiness" },
    { id: "FHG", ticker: "FHG", block: 2000000, type: "Active", cycle: 7, price: 902, vol: 0.011, reward: { kind: "pack" }, label: "A hotel coupon" },
    { id: "GRN", ticker: "GRN", block: 500000, type: "Active", cycle: 31, price: 334, vol: 0.009, reward: { kind: "cash", amount: 4000000 }, label: "$4,000,000" },
    { id: "CBD", ticker: "CBD", block: 350000, type: "Active", cycle: 7, price: 430, vol: 0.008, reward: { kind: "nerve", amount: 50 }, label: "50 nerve" },
    { id: "HRG", ticker: "HRG", block: 10000000, type: "Active", cycle: 31, price: 272, vol: 0.018, reward: { kind: "property" }, label: "A random house" },
    { id: "IIL", ticker: "IIL", block: 1000000, type: "Passive", cycle: null, price: 134, vol: 0.005, bonus: "IIL", label: "Virus coding 50% faster" },
    { id: "IOU", ticker: "IOU", block: 3000000, type: "Active", cycle: 31, price: 179, vol: 0.010, reward: { kind: "cash", amount: 12000000 }, label: "$12,000,000" },
    { id: "IST", ticker: "IST", block: 100000, type: "Passive", cycle: null, price: 545, vol: 0.004, bonus: "IST", label: "Free courses" },
    { id: "LAG", ticker: "LAG", block: 750000, type: "Active", cycle: 7, price: 473, vol: 0.009, reward: { kind: "pack" }, label: "A lawyer card" },
    { id: "LOS", ticker: "LOS", block: 7500000, type: "Passive", cycle: null, price: 110, vol: 0.007, bonus: "LOS", label: "25% more mission credits and cash" },
    { id: "LSC", ticker: "LSC", block: 500000, type: "Active", cycle: 7, price: 601, vol: 0.010, reward: { kind: "pack" }, label: "A lottery voucher" },
    { id: "MCS", ticker: "MCS", block: 350000, type: "Active", cycle: 7, price: 845, vol: 0.008, cap: MCS_BLOCK_CAP, reward: { kind: "energy", amount: 100 }, label: "100 energy" },
    { id: "MSG", ticker: "MSG", block: 300000, type: "Passive", cycle: null, price: 292, vol: 0.004, bonus: "MSG", label: "Free classified ads" },
    { id: "MUN", ticker: "MUN", block: 5000000, type: "Active", cycle: 7, price: 541, vol: 0.012, reward: { kind: "item", item: "can_of_munster", qty: 1 }, label: "An energy drink" },
    { id: "PRN", ticker: "PRN", block: 1000000, type: "Active", cycle: 7, price: 646, vol: 0.010, reward: { kind: "pack" }, label: "An erotic DVD" },
    { id: "PTS", ticker: "PTS", block: 10000000, type: "Active", cycle: 7, price: 80, vol: 0.020, reward: { kind: "points", amount: 100 }, label: "100 points" },
    { id: "SYM", ticker: "SYM", block: 500000, type: "Active", cycle: 7, price: 758, vol: 0.009, reward: { kind: "item", item: "cannabis", qty: 6 }, label: "A drug pack" },
    { id: "SYS", ticker: "SYS", block: 3000000, type: "Passive", cycle: null, price: 664, vol: 0.006, bonus: "SYS", label: "Advanced Firewall" },
    { id: "TCP", ticker: "TCP", block: 1000000, type: "Passive", cycle: null, price: 564, vol: 0.005, bonus: "TCP", label: "Company sales boost" },
    { id: "TMI", ticker: "TMI", block: 6000000, type: "Active", cycle: 31, price: 228, vol: 0.011, reward: { kind: "cash", amount: 25000000 }, label: "$25,000,000" },
    { id: "TGP", ticker: "TGP", block: 2500000, type: "Passive", cycle: null, price: 146, vol: 0.005, bonus: "TGP", label: "Company advertising boost" },
    { id: "TCT", ticker: "TCT", block: 100000, type: "Active", cycle: 31, price: 319, vol: 0.007, reward: { kind: "cash", amount: 1000000 }, label: "$1,000,000" },
    { id: "TSB", ticker: "TSB", block: 3000000, type: "Active", cycle: 31, price: 1165, vol: 0.016, reward: { kind: "cash", amount: 50000000 }, label: "$50,000,000" },
    { id: "TCC", ticker: "TCC", block: 7500000, type: "Active", cycle: 31, price: 519, vol: 0.013, reward: { kind: "pack" }, label: "A clothing pack" },
    { id: "THS", ticker: "THS", block: 150000, type: "Active", cycle: 7, price: 385, vol: 0.008, reward: { kind: "item", item: "fak", qty: 1 }, label: "A medical pack" },
    { id: "TCI", ticker: "TCI", block: 1500000, type: "Passive", cycle: null, price: 1160, vol: 0.004, bonus: "TCI", label: "10% bank interest" },
    { id: "TCM", ticker: "TCM", block: 1000000, type: "Passive", cycle: null, price: 309, vol: 0.005, bonus: "TCM", label: "10% racing skill" },
    { id: "WSU", ticker: "WSU", block: 1000000, type: "Passive", cycle: null, price: 108, vol: 0.004, bonus: "WSU", label: "10% shorter courses" },
    { id: "WLT", ticker: "WLT", block: 9000000, type: "Passive", cycle: null, price: 804, vol: 0.006, bonus: "WLT", label: "Private jet access" },
    { id: "YAZ", ticker: "YAZ", block: 1000000, type: "Passive", cycle: null, price: 52, vol: 0.002, bonus: "YAZ", label: "Free banner ads" }
  ];

  var BY_ID = {};
  var BY_TICKER = {};
  (function () {
    for (var i = 0; i < STOCKS.length; i++) {
      BY_ID[STOCKS[i].id] = STOCKS[i];
      BY_TICKER[STOCKS[i].ticker] = STOCKS[i];
    }
  })();

  function stockById(id) {
    if (id == null) return null;
    return BY_ID[id] || BY_TICKER[String(id).toUpperCase()] || null;
  }

  /* --------------------------------------------------------------- the awards */
  var AWARDS = [
    { id: "moneybags", name: "Moneybags", of: "invested", need: 100000000 },
    { id: "dividend", name: "Dividend", of: "collected", need: 100 },
    { id: "monopoly", name: "Monopoly", of: "everyStock", need: 1 },
    { id: "city_slicker", name: "City Slicker", of: "bestSale", need: 10000000 },
    { id: "tendies", name: "Tendies", of: "bestSale", need: 100000000 },
    { id: "stonks", name: "Stonks", of: "worstSale", need: 100000000 },
    { id: "bullish", name: "Bullish", of: "profit", need: 1000000000 },
    { id: "bearish", name: "Bearish", of: "loss", need: 1000000000 },
    { id: "diamond_hands", name: "Diamond Hands", of: "bestSale", need: 1000000000 },
    { id: "stock_analyst", name: "Stock Analyst", of: "sales", need: 50 }
  ];

  /* ----------------------------------------------------------------- the state */
  function stateOf(s) {
    var x = s.stocks;
    if (!x || typeof x !== "object") x = s.stocks = {};
    if (typeof x.ticker !== "boolean") x.ticker = false;
    if (!x.prices || typeof x.prices !== "object") x.prices = {};
    if (typeof x.at !== "number") x.at = RC.env.now();
    if (!x.held || typeof x.held !== "object") x.held = {};
    if (!x.history || typeof x.history !== "object") x.history = {};
    if (!x.walk || typeof x.walk !== "object") x.walk = {};
    if (!x.pressure || typeof x.pressure !== "object") x.pressure = {};
    if (x.cronDay === undefined) x.cronDay = null;
    if (!Array.isArray(x.awards)) x.awards = [];
    var st = x.stats;
    if (!st || typeof st !== "object") st = x.stats = {};
    if (typeof st.invested !== "number") st.invested = 0;
    if (typeof st.collected !== "number") st.collected = 0;
    if (typeof st.sales !== "number") st.sales = 0;
    if (typeof st.profit !== "number") st.profit = 0;
    if (typeof st.loss !== "number") st.loss = 0;
    if (typeof st.bestSale !== "number") st.bestSale = 0;
    if (typeof st.worstSale !== "number") st.worstSale = 0;
    return x;
  }

  RC.save.onInit(function (s) { stateOf(s); });

  /* ------------------------------------------------------------------ the tape */
  function amount(v) { return typeof v === "number" && isFinite(v) ? v : 0; }

  /* Ours: the money the game holds in cash and in bank accounts, without the
     shares. The float is the city's own money, so a fresh game opens at the
     printed prices and a player's own purse moves the base a little. */
  function cashInGame(s) {
    var total = ECONOMY_FLOAT, i;
    if (!s || typeof s !== "object") return total;
    var p = s.player || {};
    total += amount(p.cash);
    if (p.company) total += amount(p.company.balance);
    var b = s.bank;
    if (b) {
      total += amount(b.balance);
      if (Array.isArray(b.positions)) {
        for (i = 0; i < b.positions.length; i++) total += amount(b.positions[i].principal);
      }
    }
    if (Array.isArray(s.factions)) {
      for (i = 0; i < s.factions.length; i++) total += amount(s.factions[i].vault);
    }
    return total;
  }

  /* Ours: the base the cash alone sets. A share position is worth something
     too, so it is read against this base and never against its own base, which
     would loop. */
  function cashBaseOf(s, st) {
    return Math.max(0.01, st.price * cashInGame(s) / ECONOMY_FLOAT);
  }

  /* Ours: what the held shares are worth, so the market value of a position
     counts as money in the game as well as a bank balance does. */
  function sharesInGame(s) {
    var x = stateOf(s), total = 0;
    for (var i = 0; i < STOCKS.length; i++) {
      var st = STOCKS[i], h = x.held[st.id];
      if (!h || !h.qty) continue;
      var w = amount(x.walk[st.id]) || 1;
      total += h.qty * cashBaseOf(s, st) * w * pressFactor(amount(x.pressure[st.id]));
    }
    return total;
  }

  /* Ours: the money the game holds: every purse and vault above, plus the
     market value of the shares. */
  function moneyInGame(s) {
    return cashInGame(s) + sharesInGame(s);
  }

  /* Ours: the base is the printed price times the money in the game over the
     float, so the base moves with the economy, up or down. */
  function baseOf(s, stock) {
    var st = typeof stock === "string" ? stockById(stock) : stock;
    if (!st) return 0;
    var base = st.price * moneyInGame(s) / ECONOMY_FLOAT;
    return Math.max(0.01, Math.round(base * 1000000) / 1000000);
  }

  function pressureOf(s, id) {
    var st = stockById(id);
    if (!st) return 0;
    return amount(stateOf(s).pressure[st.id]);
  }

  /* A trade never drives the price below a tenth of its base. */
  function pressFactor(pr) { return Math.max(0.1, 1 + pr); }

  /* The walk is the part of the price the random steps own: its state, or the
     last price read back against the base on a save from before the walk. */
  function walkOf(s, st) {
    var x = stateOf(s), w = x.walk[st.id];
    if (typeof w === "number" && isFinite(w) && w > 0) return w;
    var p = x.prices[st.id], base = cashBaseOf(s, st);
    w = typeof p === "number" && p > 0 && base > 0 ? p / base : 1;
    x.walk[st.id] = w;
    return w;
  }

  function priceOf(s, id) {
    var st = stockById(id);
    if (!st) return 0;
    var x = stateOf(s);
    var price = baseOf(s, st) * walkOf(s, st) * pressFactor(amount(x.pressure[st.id]));
    return Math.max(0.01, Math.round(price * 1000000) / 1000000);
  }

  /* One minute of the walk: the annual drift spread across a year's minutes, a
     uniform roll inside the stock's own coefficient. No ceiling, so a hot stock
     can double in a month; the only floor keeps the walk above zero. */
  function priceStep(stock, price, rnd) {
    var r = rnd || RC.env.rnd;
    var noise = (r() * 2 - 1) * stock.vol;
    var next = price * (1 + DRIFT_PER_MINUTE + noise);
    /* The walk keeps every place: a minute's drift is far smaller than the
       sixth place a price is printed with. */
    return Math.max(1e-9, next);
  }

  /* Ours: a trade pushes the price by its size against the stock's first block,
     up for a buy and down for a sell, up to IMPACT_CAP a trade. */
  function addImpact(s, stock, shares, dir) {
    var st = typeof stock === "string" ? stockById(stock) : stock;
    if (!st) return 0;
    var x = stateOf(s);
    var units = Math.max(0, shares || 0) / blockShares(st, 1);
    var move = Math.min(IMPACT_CAP, units * IMPACT_PER_BLOCK);
    x.pressure[st.id] = amount(x.pressure[st.id]) + dir * move;
    return x.pressure[st.id];
  }

  function tickPrices(s, dt, now) {
    var x = stateOf(s);
    now = now || RC.env.now();
    var steps = Math.floor(Math.min(dt || 0, CATCHUP_MINUTES * MINUTE) / MINUTE);
    if (steps <= 0) { return 0; }
    for (var i = 0; i < STOCKS.length; i++) {
      var st = STOCKS[i], w = walkOf(s, st);
      var base = baseOf(s, st), pr = amount(x.pressure[st.id]);
      if (!Array.isArray(x.history[st.id])) x.history[st.id] = [priceOf(s, st.id)];
      var hist = x.history[st.id];
      for (var k = 0; k < steps; k++) {
        w = priceStep(st, w, null);
        pr *= IMPACT_DECAY;
        hist.push(Math.max(0.01, Math.round(base * w * pressFactor(pr) * 1000000) / 1000000));
      }
      if (hist.length > HISTORY_STEPS) hist.splice(0, hist.length - HISTORY_STEPS);
      x.walk[st.id] = w;
      x.pressure[st.id] = Math.abs(pr) < 1e-9 ? 0 : pr;
      x.prices[st.id] = Math.max(0.01,
        Math.round(base * w * pressFactor(x.pressure[st.id]) * 1000000) / 1000000);
    }
    x.at = now;
    return steps;
  }

  function historyOf(s, id) {
    var st = stockById(id);
    if (!st) return [];
    var x = stateOf(s), h = x.history && x.history[st.id];
    return Array.isArray(h) ? h.slice() : [priceOf(s, st.id)];
  }

  /* ------------------------------------------------------------ the Stock Ticker */
  function hasTicker(s) {
    if (stateOf(s).ticker) return true;
    return !!(s.player && (s.player.stockTicker || s.player[TICKER_KEY]));
  }

  function buyTicker(s) {
    if (hasTicker(s)) throw new util.Fail("You already hold a Stock Ticker.");
    if (!(RC.points && RC.points.pointsSpend)) throw new util.Fail("The Points Building is closed.");
    RC.points.pointsSpend(s, TICKER_POINTS, "Stock Ticker", "ticker:" + (s.player.id || "you"));
    stateOf(s).ticker = true;
    s.player.stockTicker = true;
    return { ok: true, ticker: true, cost: TICKER_POINTS, points: s.player.points || 0 };
  }

  /* ------------------------------------------------------------ the blocks */
  /* The first block is `block` shares, and each one after it is twice the one
     before. The rung is a block count, so block 3 is four first blocks. */
  function blockShares(stock, n) {
    var rung = Math.max(1, Math.floor(n || 1));
    return stock.block * Math.pow(2, rung - 1);
  }

  function heldOf(s, id) {
    var st = stockById(id);
    if (!st) return null;
    var x = stateOf(s), h = x.held[st.id];
    if (!h || typeof h !== "object") h = x.held[st.id] = {
      blocks: 0, qty: 0, lots: [], openedAt: null, dueAt: null, ready: false, claimBy: null
    };
    if (!Array.isArray(h.lots)) h.lots = [];
    if (typeof h.blocks !== "number") h.blocks = 0;
    if (typeof h.qty !== "number") h.qty = 0;
    if (h.ready !== true) h.ready = false;
    return h;
  }

  function blockCap(stock) { return stock.cap || Infinity; }

  function nextBlock(s, id) {
    var st = stockById(id);
    if (!st) throw new util.Fail("There is no such stock.");
    var h = heldOf(s, id);
    var n = (h.blocks || 0) + 1;
    if (n > blockCap(st)) throw new util.Fail(st.ticker + " stops at " + blockCap(st) + " blocks.");
    var shares = blockShares(st, n);
    var price = priceOf(s, st.id);
    return { block: n, shares: shares, price: price, cost: Math.round(shares * price), capped: blockCap(st) };
  }

  /* Torn: the stock market stays open in a cell (Patch #61) and closes in a
     hospital bed. Ours: the travel leg closes it too. */
  function canTrade(s) {
    var now = RC.env.now();
    if ((s.player.hospitalUntil || 0) > now) throw new util.Fail("You cannot trade from a hospital bed.");
    if (s.player.travel) throw new util.Fail("You cannot trade while you are travelling.");
  }

  /* Ours: a position takes the weighted average of its lots as its bought price
     and the newest lot's date as its bought date. */
  function merge(h) {
    var qty = 0, cost = 0, newest = 0, i;
    for (i = 0; i < h.lots.length; i++) {
      qty += h.lots[i].qty;
      cost += h.lots[i].qty * h.lots[i].price;
      if (h.lots[i].at > newest) newest = h.lots[i].at;
    }
    h.qty = qty;
    h.cost = Math.round(cost * 100) / 100;
    h.avg = qty ? cost / qty : 0;
    h.boughtAt = newest;
    return h;
  }

  function buy(s, id) {
    canTrade(s);
    if (!hasTicker(s)) throw new util.Fail("You need a Stock Ticker to trade.");
    var st = stockById(id);
    if (!st) throw new util.Fail("There is no such stock.");
    var next = nextBlock(s, st.id);
    if ((s.player.cash || 0) < next.cost) throw new util.Fail("Not enough cash for that block.");
    var x = stateOf(s), h = heldOf(s, st.id), now = RC.env.now();
    s.player.cash -= next.cost;
    h.blocks = next.block;
    h.lots.push({ qty: next.shares, price: next.price, at: now });
    if (!h.openedAt) {
      h.openedAt = now;
      if (st.type === "Active") h.dueAt = now + st.cycle * util.DAY;
    }
    merge(h);
    x.stats.invested += next.cost;
    addImpact(s, st, next.shares, 1);
    checkAwards(s);
    return {
      ok: true, stock: st.id, block: next.block, shares: next.shares,
      price: next.price, cost: next.cost, qty: h.qty, cash: s.player.cash
    };
  }

  function sell(s, id, qty, now) {
    canTrade(s);
    if (!hasTicker(s)) throw new util.Fail("You need a Stock Ticker to trade.");
    var st = stockById(id);
    if (!st) throw new util.Fail("There is no such stock.");
    var h = heldOf(s, st.id);
    qty = Math.max(1, Math.floor(qty || 0));
    if (h.qty < qty) throw new util.Fail("You do not hold that many shares.");
    var price = priceOf(s, st.id);
    var gross = Math.round(price * qty * 100) / 100;
    var fee = Math.round(gross * SELL_FEE * 100) / 100;
    var proceeds = gross - fee;
    /* Ours: the newest purchase goes first. */
    var left = qty, basis = 0;
    while (left > 0 && h.lots.length) {
      var lot = h.lots[h.lots.length - 1];
      var take = Math.min(left, lot.qty);
      basis += take * lot.price;
      lot.qty -= take;
      left -= take;
      if (lot.qty <= 0) h.lots.pop();
    }
    s.player.cash += proceeds;
    addImpact(s, st, qty, -1);
    merge(h);
    if (h.qty === 0) {
      h.blocks = 0;
      h.openedAt = null;
      h.dueAt = null;
      h.ready = false;
      h.claimBy = null;
    }
    var pl = Math.round((proceeds - basis) * 100) / 100;
    var x = stateOf(s);
    x.stats.sales += 1;
    if (pl > 0) {
      x.stats.profit += pl;
      if (pl > x.stats.bestSale) x.stats.bestSale = pl;
    } else if (pl < 0) {
      x.stats.loss += -pl;
      if (-pl > x.stats.worstSale) x.stats.worstSale = -pl;
    }
    checkAwards(s);
    return {
      ok: true, stock: st.id, qty: qty, price: price, gross: gross, fee: fee,
      proceeds: proceeds, basis: Math.round(basis * 100) / 100, pl: pl, cash: s.player.cash
    };
  }

  function holdings(s) {
    var x = stateOf(s), out = [];
    for (var i = 0; i < STOCKS.length; i++) {
      var st = STOCKS[i], h = x.held[st.id];
      if (!h || !h.qty) continue;
      out.push({
        id: st.id, ticker: st.ticker, blocks: h.blocks, qty: h.qty,
        avg: Math.round((h.avg || 0) * 100) / 100, cost: h.cost,
        boughtAt: h.boughtAt || null, price: priceOf(s, st.id),
        value: Math.round(h.qty * priceOf(s, st.id) * 100) / 100,
        dueAt: h.dueAt, ready: h.ready === true, claimBy: h.claimBy || null
      });
    }
    return out;
  }

  function valueOf(s) {
    var list = holdings(s), total = 0;
    for (var i = 0; i < list.length; i++) total += list[i].value;
    return Math.round(total * 100) / 100;
  }

  /* --------------------------------------------------- the cron and the payouts */
  function cron(s, now) {
    now = now || RC.env.now();
    var x = stateOf(s);
    var day = RC.clock.dayKey(now);
    if (x.cronDay === day) return 0;
    x.cronDay = day;
    var touched = 0, i, st, h;
    for (i = 0; i < STOCKS.length; i++) {
      st = STOCKS[i];
      if (st.type !== "Active") continue;
      h = x.held[st.id];
      if (!h || !h.qty) continue;
      if (h.ready) {
        /* The 24 hour window is gone: the payout waits, the next cycle starts. */
        if (h.claimBy && now >= h.claimBy) {
          h.ready = false;
          h.claimBy = null;
          h.dueAt = now + st.cycle * util.DAY;
          touched++;
        }
      } else if (h.dueAt && now >= h.dueAt) {
        h.ready = true;
        h.claimBy = now + util.DAY;
        touched++;
      }
    }
    return touched;
  }

  function payoutsOf(s, now) {
    now = now || RC.env.now();
    cron(s, now);
    var x = stateOf(s), out = [];
    for (var i = 0; i < STOCKS.length; i++) {
      var st = STOCKS[i], h = x.held[st.id];
      if (!h || !h.qty || st.type !== "Active") continue;
      out.push({
        id: st.id, ticker: st.ticker, blocks: h.blocks, ready: h.ready === true,
        dueAt: h.dueAt, claimBy: h.claimBy || null, label: st.label
      });
    }
    return out;
  }

  function grant(s, st, blocks) {
    var r = st.reward, n = Math.max(1, blocks || 1), out = null;
    if (!r) return null;
    if (r.kind === "cash") {
      s.player.cash = (s.player.cash || 0) + r.amount * n;
      out = { cash: r.amount * n };
    } else if (r.kind === "points") {
      if (RC.points && RC.points.pointsAdd) RC.points.pointsAdd(s, r.amount * n, st.ticker + " payout");
      else s.player.points = (s.player.points || 0) + r.amount * n;
      out = { points: r.amount * n };
    } else if (r.kind === "energy") {
      s.player.energy = (s.player.energy || 0) + r.amount * n;
      out = { energy: r.amount * n };
    } else if (r.kind === "nerve") {
      s.player.nerve = (s.player.nerve || 0) + r.amount * n;
      out = { nerve: r.amount * n };
    } else if (r.kind === "happy") {
      s.player.happiness = (s.player.happiness || 0) + r.amount * n;
      out = { happiness: r.amount * n };
    } else if (r.kind === "item") {
      if (RC.items && RC.items.invAdd) RC.items.invAdd(s, r.item, r.qty * n);
      out = { item: r.item, qty: r.qty * n };
    } else if (r.kind === "property") {
      out = { property: grantHouse(s, n) };
    } else if (r.kind === "pack") {
      s.player.cash = (s.player.cash || 0) + PACK_CASH * n;
      out = { cash: PACK_CASH * n };
    }
    return out;
  }

  /* Ours: a random house the player does not own yet, added through the
     property module; the city's own table picks it. */
  function grantHouse(s, count) {
    var got = [];
    if (!RC.property || !RC.property.PROPERTIES) return got;
    var list = RC.property.PROPERTIES.filter(function (r) { return r.cost > 0; });
    for (var k = 0; k < count && list.length; k++) {
      var row = list[Math.floor(RC.env.rnd() * list.length)];
      if (RC.property.grantProperty && RC.property.grantProperty(s, row.id)) got.push(row.id);
    }
    return got;
  }

  function collect(s, id, now) {
    now = now || RC.env.now();
    cron(s, now);
    var st = stockById(id), h = st ? stateOf(s).held[st.id] : null;
    if (!st || !h || !h.qty) throw new util.Fail("You do not hold that stock.");
    if (st.type !== "Active") throw new util.Fail(st.ticker + " pays a passive benefit, not a dividend.");
    if (!h.ready) throw new util.Fail("That payout is not ready yet.");
    var out = grant(s, st, h.blocks) || {};
    h.ready = false;
    h.claimBy = null;
    h.dueAt = now + st.cycle * util.DAY;
    stateOf(s).stats.collected += 1;
    checkAwards(s);
    return { ok: true, stock: st.id, blocks: h.blocks, granted: out, nextAt: h.dueAt };
  }

  /* ------------------------------------------------------------- the benefits
     A passive benefit needs the first block held for seven days. `bonus` hands
     the serving module the size of the effect and nothing else. */
  function passiveActive(s, code, now) {
    now = now || RC.env.now();
    var x = stateOf(s);
    for (var i = 0; i < STOCKS.length; i++) {
      var st = STOCKS[i];
      if (st.bonus !== code) continue;
      var h = x.held[st.id];
      if (!h || !h.qty || h.qty < blockShares(st, 1)) return false;
      if (!h.openedAt) return false;
      return now - h.openedAt >= 7 * util.DAY;
    }
    return false;
  }

  var BONUS_SIZE = {
    ELT: 0.10, IST: 1, LOS: 0.25, MSG: 1, TCI: 0.10, TCM: 0.10,
    WSU: 0.10, WLT: 1, TGP: 0.10, TCP: 0.10, IIL: 0.50, SYS: 1, YAZ: 1
  };

  function bonus(s, code) {
    if (!s || !s.stocks) return 0;
    if (!passiveActive(s, code)) return 0;
    return BONUS_SIZE[code] || 0;
  }

  function bonuses(s) {
    var out = [];
    for (var i = 0; i < STOCKS.length; i++) {
      if (STOCKS[i].bonus && passiveActive(s, STOCKS[i].bonus)) out.push(STOCKS[i].bonus);
    }
    return out;
  }

  /* ---------------------------------------------------------------- the awards */
  function checkAwards(s) {
    var x = stateOf(s), st = x.stats, got = [], i, a, have;
    for (i = 0; i < AWARDS.length; i++) {
      a = AWARDS[i];
      if (x.awards.indexOf(a.id) >= 0) continue;
      have = 0;
      if (a.of === "invested") have = st.invested;
      else if (a.of === "collected") have = st.collected;
      else if (a.of === "sales") have = st.sales;
      else if (a.of === "profit") have = st.profit;
      else if (a.of === "loss") have = st.loss;
      else if (a.of === "bestSale") have = st.bestSale;
      else if (a.of === "worstSale") have = st.worstSale;
      else if (a.of === "everyStock") {
        have = 1;
        for (var k = 0; k < STOCKS.length; k++) {
          var h = x.held[STOCKS[k].id];
          if (!h || !h.qty) { have = 0; break; }
        }
      }
      if (have >= a.need) {
        x.awards.push(a.id);
        if (s.player && Array.isArray(s.player.awards) && s.player.awards.indexOf(a.id) < 0) {
          s.player.awards.push(a.id);
        }
        got.push(a.id);
      }
    }
    return got;
  }

  /* ------------------------------------------------------------------ the list */
  function list(s) {
    var x = stateOf(s);
    return STOCKS.map(function (st) {
      var h = x.held[st.id] || { blocks: 0, qty: 0 };
      var next;
      try { next = nextBlock(s, st.id); } catch (e) { next = null; }
      return {
        id: st.id, ticker: st.ticker,
        block: st.block, type: st.type, cycle: st.cycle,
        price: priceOf(s, st.id), base: baseOf(s, st), vol: st.vol,
        label: st.label, bonus: st.bonus || null,
        hist: historyOf(s, st.id),
        blocks: h.blocks || 0, qty: h.qty || 0,
        nextShares: next ? next.shares : 0,
        nextCost: next ? next.cost : 0,
        ready: h.ready === true, dueAt: h.dueAt || null
      };
    });
  }

  RC.clock.onTick(function (s, dt, now) {
    tickPrices(s, dt, now);
    cron(s, now);
  });

  RC.actions.register("marketTicker", function (s) { return buyTicker(s); });
  RC.actions.register("marketBuy", function (s, body) { return buy(s, body.stock); });
  RC.actions.register("marketSell", function (s, body) { return sell(s, body.stock, body.qty); });
  RC.actions.register("marketCollect", function (s, body) { return collect(s, body.stock); });
  /* Ours: "stock" is the older name of a market trade, kept so a caller that
     still posts it reaches the same path. A body with a quantity sells; a body
     without one buys the next block. */
  RC.actions.register("stock", function (s, body) {
    body = body || {};
    if (body.qty != null || body.side === "sell") return sell(s, body.stock, body.qty);
    return buy(s, body.stock);
  });

  /* Ours: the passive codes whose system is not in this city yet. They are read
     and not served, and they wait here until their module exists. */
  var UNWIRED = ["IIL", "SYS", "MSG", "YAZ"];

  RC.exchange = {
    STOCKS: STOCKS,
    UNWIRED: UNWIRED,
    MINUTE: MINUTE,
    TICKER_POINTS: TICKER_POINTS,
    SELL_FEE: SELL_FEE,
    ANNUAL_DRIFT: ANNUAL_DRIFT,
    DRIFT_PER_MINUTE: DRIFT_PER_MINUTE,
    ECONOMY_FLOAT: ECONOMY_FLOAT,
    IMPACT_PER_BLOCK: IMPACT_PER_BLOCK,
    IMPACT_CAP: IMPACT_CAP,
    IMPACT_DECAY: IMPACT_DECAY,
    PACK_CASH: PACK_CASH,
    MCS_BLOCK_CAP: MCS_BLOCK_CAP,
    AWARDS: AWARDS,
    BONUS_SIZE: BONUS_SIZE,
    stateOf: stateOf,
    stockById: stockById,
    moneyInGame: moneyInGame,
    baseOf: baseOf,
    priceOf: priceOf,
    walkOf: walkOf,
    pressureOf: pressureOf,
    addImpact: addImpact,
    priceStep: priceStep,
    tickPrices: tickPrices,
    historyOf: historyOf,
    blockShares: blockShares,
    nextBlock: nextBlock,
    hasTicker: hasTicker,
    buyTicker: buyTicker,
    buy: buy,
    sell: sell,
    heldOf: heldOf,
    holdings: holdings,
    valueOf: valueOf,
    list: list,
    cron: cron,
    payoutsOf: payoutsOf,
    collect: collect,
    passiveActive: passiveActive,
    bonus: bonus,
    bonuses: bonuses,
    checkAwards: checkAwards
  };
})(typeof window !== "undefined" ? window : globalThis);
