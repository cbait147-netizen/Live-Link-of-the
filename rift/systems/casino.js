/* M24 - systems/casino.js
 *
 * The eleven games, the daily token, and one play each.
 *
 * Owns:  GAMES, TOKENS_PER_DAY, and one function per game, plus the
 *        "casino" and "spinWheel" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.events.
 * Exposes: RC.casino.
 *
 * M23: every played game writes one "casino" line in the player's event log.
 * The lottery is the one game that stays off it, as the order says.
 *
 * Each game carries a source, because the eleven articles do not all publish
 * the same thing:
 *   torn     - Torn's own numbers, imported as printed.
 *   standard - the article says the game follows the real-world casino rules and
 *              prints no table, so the standard rules are implemented and the
 *              payouts are the standard ones, not Torn's.
 *   ours     - the article publishes no table, so the table below is ours. Every
 *              one of these is labelled in the game row and in the plan as ours,
 *              not Torn's.
 *
 * House edge, measured by simulation in scripts/sim_casino.js. The random source
 * there is seeded, so the measured column below reproduces exactly on every run:
 * 500,000 rounds per game, two million each for Lottery and Slots, 500,000 per
 * picks count for Keno, and 200,000 per High-Low run. Theoretical is what the
 * table says it should be; measured is what the run gave.
 *
 *   game                source    theoretical   measured
 *   Bookie              ours      95.00         94.93
 *   Russian Roulette    ours      95.00         94.99
 *   Lottery             ours      95.00         94.81
 *   Slots               ours      97.21         97.07
 *   Poker               ours      97.49         97.24
 *   Spin The Wheel      ours      95.00         95.36
 *   High-Low, optimal   torn      89.3 to 97.2  96.93
 *   Roulette, even      standard  97.30         97.33
 *   Roulette, straight  standard  97.30         97.13
 *   Craps               standard  98.60         98.42
 *   Blackjack           torn      98.26         98.22
 *   High-Low, always high  torn   65.8          65.85
 *   Keno, by picks      torn      97.31 to 100  97.64 to 100.11
 *
 * High-Low is the one game where the return depends on which end of the floating
 * multiplier the table is at, so both ends are written and both were run: at the
 * bottom of the dial an optimal player returns 89.3 percent, and at the top of
 * what is paid, 97.2. Torn floats the multiplier from 15 to 35 percent; here the
 * dial still runs 15 to 35, but the multiplier that is paid stops at 26, so the
 * paid range is narrower than Torn's on purpose. That cap is what keeps the
 * optimal return under 98 percent: at a paid 35 it would be 103.5.
 * The farming scenario was run too: ten thousand tiny rounds bet to lose on
 * purpose, then two hundred thousand large rounds on the better call, returns
 * 97.07 percent against the honest player's 96.93. The ratio is measured in
 * money, so the small bets buy almost nothing, and the cap stops them buying
 * the rest.
 *
 * Every table of ours sits between 1 and 8 percent edge. Keno is Torn's own
 * table, kept as printed, and four of its columns sit below a 1 percent edge:
 * one pick returns exactly 100.00 percent, six about 99.8, eight and nine about
 * 99.5. The run printed 100.11 on one pick, which is sampling noise on a game
 * whose top prize is 8x, not a table that pays more than it takes. The plan says
 * so.
 *
 * Torn numbers, with the page they came from:
 *   - Eleven games: Poker, Bookie, Blackjack, Russian Roulette, Slots, Spin The
 *     Wheel, Roulette, Lottery, High-Low, Keno, Craps.
 *   - 75 tokens at the new day, not stacking; most games one token a round;
 *     Spin the Wheel, Poker, Russian Roulette and the Bookie take none.
 *   - Blackjack needs level 4: eight decks, dealer stands on soft 17, double on
 *     any hand, split on any two cards of equal value, no re-split, blackjack
 *     pays 2.5x, six-card Charlie wins.
 *   - Spin the Wheel: three wheels at 1,000, 50,000 and 1,000,000, one spin each
 *     a day, no token.
 *   - High-Low: a multiplier between 15 and 35 percent that moves with the
 *     win-to-loss ratio across all players, and cashing out after the dealer's
 *     card takes 50 percent.
 *   - Keno: a bet from 10 to 1,000,000, one to ten numbers from 1 to 80, ten
 *     drawn, one token a game, single win capped at 10,000,000,000.
 *   - Roulette and Craps: "The Torn Casino roulette wheel is based on Real World
 *     Casino's roulette wheels", and the Craps article is a stub that points at
 *     the real-world rules. That sentence is the whole basis for using the
 *     standard tables, and the plan says so.
 *   Sources: https://wiki.torn.com/wiki/Blackjack, /wiki/Spin_The_Wheel,
 *            /wiki/High-Low, /wiki/Keno, /wiki/Roulette, /wiki/Craps, /wiki/Casino
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var TOKENS_PER_DAY = 75;

  /* ---------------------------------------------------------------- the games
     edge is the theoretical house edge as a fraction, and it is what the header
     promises: our tables between 0.01 and 0.08, Torn's own numbers wherever they
     land. source says where every number in the row comes from. */
  var GAMES = [
    { id: "poker", name: "Poker", token: false, level: 1, source: "ours",
      edge: 0.0238, note: "Video poker, Jacks or Better; the pay table is ours." },
    { id: "bookie", name: "Bookie", token: false, level: 1, source: "ours",
      edge: 0.05, note: "Two-way event at 1.90 either side; the odds are ours." },
    { id: "blackjack", name: "Blackjack", token: true, level: 4, source: "torn",
      edge: 0.0178, note: "Torn's variant rules, 2.5x blackjack, six-card Charlie; measured at 1.78 percent with a basic strategy.",
      rules: { decks: 8, dealerStandsSoft17: true, doubleAny: true, splitAnyPair: true,
               resplit: false, blackjackPays: 2.5, sixCardCharlie: true } },
    { id: "russian_roulette", name: "Russian Roulette", token: false, level: 1, source: "ours",
      edge: 0.05, note: "Six chambers, one round, 1.14x on a safe pull; ours." },
    { id: "slots", name: "Slots", token: true, level: 1, source: "ours",
      edge: 0.0279, note: "Three reels, six symbols; the reel weights and the table are ours." },
    { id: "spin_the_wheel", name: "Spin The Wheel", token: false, level: 1, source: "ours",
      edge: 0.05, note: "Three wheels, one spin each a day; the prize ladder is ours.",
      wheels: [1000, 50000, 1000000] },
    { id: "roulette", name: "Roulette", token: true, level: 1, source: "standard",
      edge: 0.027, note: "European single-zero wheel, 37 pockets, standard payouts; standard, not Torn's." },
    { id: "lottery", name: "Lottery", token: true, level: 1, source: "ours",
      edge: 0.05, note: "Three numbers from ten, two prize tiers; ours." },
    { id: "high_low", name: "High-Low", token: true, level: 1, source: "torn",
      edge: 0.03, note: "Torn's dial runs 15 to 35 percent; the paid multiplier stops at 26, so the paid range is narrower than Torn's and the table never returns more than 98. The bar is random every round, both calls are live, a tie pushes the stake back. Reading the card returns 89.3 at the floor of the dial and 97.2 at the cap, measured 96.9; always calling high returns 65.9.", multiplier: [0.15, 0.35],
      cashOutAfterDealer: 0.50 },
    { id: "keno", name: "Keno", token: true, level: 1, source: "torn",
      edge: null, note: "Torn's published pay table, imported as printed. The return swings with the picks: exactly 100.00 percent on one pick, 97.3 to 99.8 on the rest, which is Torn's table and not ours to change.",
      bet: [10, 1000000], picks: [1, 10], numbers: 80, drawn: 10, maxWin: 10000000000 },
    { id: "craps", name: "Craps", token: true, level: 1, source: "standard",
      edge: 0.014, note: "Standard pass line, no odds bet; standard, not Torn's." }
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < GAMES.length; i++) BY_ID[GAMES[i].id] = GAMES[i]; })();

  function gameById(id) { return BY_ID[id] || null; }

  /* Keno's pay table, from https://wiki.torn.com/wiki/Keno, exactly as printed:
     a multiplier of the bet, indexed [picks - 1][matches - 1]. null is a cell the
     page prints as N/A. */
  var KENO_PAYOUTS = [
    [8, null, null, null, null, null, null, null, null, null],
    [2, 38, null, null, null, null, null, null, null, null],
    [2, 7, 80, null, null, null, null, null, null, null],
    [2, 3, 10, 300, null, null, null, null, null, null],
    [1.5, 3, 5, 50, 2000, null, null, null, null, null],
    [1.5, 2, 4, 10, 200, 4000, null, null, null, null],
    [null, 3, 10, 25, 150, 1000, 5000, null, null, null],
    [null, 2, 7, 20, 200, 500, 1000, 10000, null, null],
    [null, 2, 5, 10, 70, 200, 1000, 10000, 50000, null],
    [null, 1.5, 3, 10, 50, 500, 5000, 10000, 50000, 100000]
  ];

  /* Our tables, all of them ours. */
  var SLOT_REELS = [
    { sym: "cherry",  p: 0.30 },
    { sym: "lemon",   p: 0.25 },
    { sym: "bell",    p: 0.20 },
    { sym: "bar",     p: 0.12 },
    { sym: "seven",   p: 0.08 },
    { sym: "diamond", p: 0.05 }
  ];
  var SLOT_PAY = { diamond: 900, seven: 180, bar: 45, bell: 18, lemon: 9, cherry: 4.5 };
  var SLOT_TWO_CHERRY = 1.5;

  /* One ladder for all three wheels: probabilities fixed, prizes as a multiple of
     the wheel's stake. Chosen so the edge is 5 percent. */
  var WHEEL_LADDER = [
    { p: 0.52, mult: 0 },
    { p: 0.26, mult: 0.6 },
    { p: 0.16, mult: 2.4 },
    { p: 0.05, mult: 5 },
    { p: 0.01, mult: 16 }
  ];

  /* Jacks or Better, and the table is ours: 9 for a full house, 6 for a flush,
     275 for a royal. It is set so that the return with the strategy in pokerPlay
     lands near 97 percent, not to copy the 8/5 or 9/6 tables a real machine
     carries. */
  var VP_PAY = { royal: 275, straightFlush: 55, four: 27, fullHouse: 9, flush: 6,
                 straight: 4, three: 4, twoPair: 2, jacks: 1 };

  /* ------------------------------------------------------------------ helpers */
  function rnd() { return RC.env.rnd(); }

  /* A card is an id from 1 to 52: suit is which block of thirteen it sits in,
     and the rank is its place in that block. */
  function rankOf(c) { return ((c - 1) % 13) + 1; }
  function suitOf(c) { return Math.floor((c - 1) / 13); }

  function shuffle(n, decks) {
    var cards = [], d, s, r;
    for (d = 0; d < (decks || 1); d++) for (s = 0; s < 4; s++) for (r = 1; r <= 13; r++) cards.push(s * 13 + r);
    for (var i = cards.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = cards[i]; cards[i] = cards[j]; cards[j] = t;
    }
    return cards;
  }

  function cardValue(c) { var r = rankOf(c); return r > 10 ? 10 : r; }

  function handTotal(cards) {
    var total = 0, aces = 0, i;
    for (i = 0; i < cards.length; i++) {
      if (rankOf(cards[i]) === 1) { aces += 1; total += 11; }
      else total += cardValue(cards[i]);
    }
    while (total > 21 && aces > 0) { total -= 10; aces -= 1; }
    return { total: total, soft: aces > 0 && total <= 21 };
  }

  function grantTokens(s, now) {
    var day = RC.clock.dayKey(now);
    if (s.player.tokenDay === day) return 0;
    s.player.tokenDay = day;
    s.player.tokens = TOKENS_PER_DAY;
    return TOKENS_PER_DAY;
  }

  RC.clock.onTick(function (s, dt, now) { grantTokens(s, now); });

  function entry(s, id) {
    var g = gameById(id);
    if (!g) throw new util.Fail("There is no such game.");
    if ((s.player.level || 1) < g.level) throw new util.Fail(g.name + " opens at level " + g.level + ".");
    if (g.token && (s.player.tokens || 0) < 1) throw new util.Fail("You are out of casino tokens.");
    return g;
  }

  function take(s, g, stake) {
    if (g.token) s.player.tokens -= 1;
    if (stake > 0) {
      if ((s.player.cash || 0) < stake) throw new util.Fail("Not enough cash for that bet.");
      s.player.cash -= stake;
    }
  }

  /* Payouts land in whole dollars: a 1.14 multiplier on a stake should not leave
     a fraction of a cent on the wallet. */
  function pay(s, amount) { s.player.cash = (s.player.cash || 0) + Math.round(amount); }

  /* -------------------------------------------------------------------- keno */
  function kenoPlay(s, bet, picks) {
    var g = gameById("keno");
    if (!(bet >= g.bet[0] && bet <= g.bet[1])) throw new util.Fail("Keno takes a bet from " + g.bet[0] + " to " + g.bet[1] + ".");
    if (!(picks >= g.picks[0] && picks <= g.picks[1])) throw new util.Fail("Keno takes one to ten numbers.");
    take(s, g, bet);

    var pool = [], i;
    for (i = 1; i <= g.numbers; i++) pool.push(i);
    for (i = 0; i < g.drawn; i++) {
      var j = i + Math.floor(rnd() * (pool.length - i));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    var drawn = pool.slice(0, g.drawn);
    var mine = [];
    while (mine.length < picks) {
      var n = 1 + Math.floor(rnd() * g.numbers);
      if (mine.indexOf(n) < 0) mine.push(n);
    }
    var hits = 0;
    for (i = 0; i < mine.length; i++) if (drawn.indexOf(mine[i]) >= 0) hits += 1;

    var mult = hits > 0 ? KENO_PAYOUTS[picks - 1][hits - 1] : null;
    var win = mult === null || mult === undefined ? 0 : bet * mult;
    if (win > g.maxWin) win = g.maxWin;
    pay(s, win);
    return { game: "keno", picks: picks, drawn: drawn, mine: mine, hits: hits,
             multiplier: mult, win: win, tokens: s.player.tokens };
  }

  /* --------------------------------------------------------------- blackjack
     Torn's variant, played with a basic strategy. Eight decks, dealer stands on
     soft 17, double on any hand, one split, no re-split, blackjack pays 2.5x, and
     a six-card Charlie wins. */
  function bjDealer(deck, at, hand) {
    while (true) {
      var t = handTotal(hand);
      if (t.total < 17 || (t.total === 17 && t.soft)) hand.push(deck[at.i++]);
      else break;
    }
    return hand;
  }

  function bjBasic(hand, dealerUp, canDouble) {
    var t = handTotal(hand);
    var up = cardValue(dealerUp);
    if (t.soft) {
      if (t.total >= 19) return "stand";
      if (t.total === 18) return (up >= 3 && up <= 6 && canDouble) ? "double" : "stand";
      if (t.total === 17) return (up >= 3 && up <= 6 && canDouble) ? "double" : "hit";
      if (t.total >= 15) return (up >= 4 && up <= 6 && canDouble) ? "double" : "hit";
      return "hit";
    }
    if (t.total >= 17) return "stand";
    if (t.total >= 13) return up <= 6 ? "stand" : "hit";
    if (t.total === 12) return (up >= 4 && up <= 6) ? "stand" : "hit";
    if (t.total === 11) return canDouble ? "double" : "hit";
    if (t.total === 10) return (canDouble && up <= 9) ? "double" : "hit";
    if (t.total === 9) return (canDouble && up >= 3 && up <= 6) ? "double" : "hit";
    return "hit";
  }

  function bjPlayHand(deck, at, hand, stake, allowDouble) {
    var doubled = false;
    while (true) {
      var t = handTotal(hand);
      if (t.total > 21) return { hand: hand, stake: stake, bust: true };
      if (hand.length >= 6) return { hand: hand, stake: stake, sixCard: true };
      var act = bjBasic(hand, at.dealerUp, allowDouble && !doubled);
      if (act === "stand") break;
      if (act === "double") {
        stake *= 2; doubled = true;
        hand.push(deck[at.i++]);
        if (handTotal(hand).total > 21) return { hand: hand, stake: stake, bust: true };
        break;
      }
      hand.push(deck[at.i++]);
    }
    return { hand: hand, stake: stake };
  }

  function blackjackPlay(s, stake) {
    var g = gameById("blackjack");
    if (stake <= 0) throw new util.Fail("Blackjack takes a stake.");
    take(s, g, stake);
    var deck = shuffle(0, g.rules.decks);
    var at = { i: 0, dealerUp: deck[3] };
    var p1 = deck[at.i++], p2 = deck[at.i++];
    var d1 = deck[at.i++], d2 = deck[at.i++];
    at.dealerUp = d1;

    var hands = [], extra = 0;
    var pair = rankOf(p1) === rankOf(p2) && (rankOf(p1) === 1 || rankOf(p1) === 8);
    if (pair) {
      hands.push([p1, deck[at.i++]]);
      hands.push([p2, deck[at.i++]]);
      extra = stake;                     /* the second hand is a second bet */
    } else {
      hands.push([p1, p2]);
    }

    var playerBJ = hands.length === 1 && handTotal(hands[0]).total === 21;
    var dealerBJ = handTotal([d1, d2]).total === 21;
    var played = [], i;

    for (i = 0; i < hands.length; i++) {
      if (playerBJ) { played.push({ hand: hands[i], stake: stake, blackjack: true }); continue; }
      played.push(bjPlayHand(deck, at, hands[i], stake, !pair));
    }

    var live = played.some(function (h) { return !h.bust; });
    var dealer = [d1, d2];
    if (live && !playerBJ) dealer = bjDealer(deck, at, [d1, d2]);
    var dt = handTotal(dealer);

    /* A double or a split puts more of the player's money on the table, so the
       extra comes off the wallet before anything is paid back. */
    var realStake = extra;
    for (i = 0; i < played.length; i++) realStake += played[i].stake;
    if (realStake > stake) s.player.cash -= (realStake - stake);

    var total = 0;
    for (i = 0; i < played.length; i++) {
      var h = played[i];
      if (h.bust) continue;
      if (h.blackjack) { total += dealerBJ ? h.stake : h.stake * 2.5; continue; }
      if (h.sixCard) { total += h.stake * 2; continue; }
      if (dt.total > 21) { total += h.stake * 2; continue; }
      var pt = handTotal(h.hand).total;
      if (pt > dt.total) total += h.stake * 2;
      else if (pt === dt.total) total += h.stake;
    }
    pay(s, total);
    return { game: "blackjack", stake: realStake, win: total, net: total - realStake };
  }

  /* -------------------------------------------------------------- high-low
     Torn's High-Low, with three things of ours and a cap. Every number below is
     either Torn's, cited, or ours, labelled.

     Torn's, from https://wiki.torn.com/wiki/High-Low: the multiplier floats
     between 15 and 35 percent and moves with the win-to-loss ratio across all
     players, and cashing out after the dealer's card takes 50 percent. The
     article publishes no cards and no pay table.

     Ours: the bar card is drawn at random from a full deck every round and shown
     before the call, the player calls high or low against it, a tie pushes the
     stake back, and a correct call pays the stake times one plus the multiplier.
     A random bar from 1 to 13 leaves the better side winning 120/169 = 71.0
     percent of rounds with a tie on 1/13 = 7.7 percent, so an optimal player
     returns

         0.710 x (1 + m) + 0.077

     which is 89.3 percent at the bottom of the dial (m = 0.15) and would be 103.5
     percent at the top of it (m = 0.35). A table cannot pay that, so the
     multiplier that is actually paid stops at 26 percent: the dial runs 15 to 35
     as Torn describes, the pay runs 15 to 26, and the optimal return runs 89.3
     percent at the floor to 97.2 percent at the cap. It never reaches 98.

     The ratio is measured in money, not in rounds: hlWon adds the profit of a
     winning round and hlLost adds the stake of a losing round. Betting small on
     purpose to push the dial up therefore buys almost nothing, and the cap stops
     it buying the rest; scripts/sim_casino.js runs that scenario and prints what
     the large bets return afterwards.

     Both calls are live, so reading the card is worth a lot: a player who always
     calls high wins 78/169 = 46.2 percent of rounds and returns 65.9 percent
     once the dial settles at the cap, against 97.2 for one who calls the better
     side. */
  var HL_CAP = 0.26;

  function highLowMultiplier(s) {
    var won = s.player.hlWon || 0, lost = s.player.hlLost || 0;
    var total = won + lost;
    if (!total) return 0.25;
    var dial = util.clamp(0.35 - 0.20 * (won / total), 0.15, 0.35);
    return Math.min(dial, HL_CAP);
  }

  /* The better call for a bar card, which is what an optimal player makes. */
  function highLowBetterCall(bar) {
    return bar <= 7 ? "high" : "low";
  }

  /* The bar is shown before the call, which is how the table works: you see the
     card, then you call. It is drawn fresh for every round. */
  function highLowDeal(s) {
    s.player.hlBar = 1 + Math.floor(rnd() * 13);
    return s.player.hlBar;
  }

  function highLowPlay(s, stake, call) {
    var g = gameById("high_low");
    if (stake <= 0) throw new util.Fail("High-Low takes a stake.");
    if (call !== "high" && call !== "low") throw new util.Fail("Call high or low.");
    var bar = s.player.hlBar || highLowDeal(s);
    s.player.hlBar = null;
    take(s, g, stake);
    var deck = shuffle(0, 1);
    var next = rankOf(deck[0]);
    var m = highLowMultiplier(s);
    var win = 0, result;
    if (next === bar) { win = stake; result = "tie"; }
    else if ((call === "high" && next > bar) || (call === "low" && next < bar)) {
      win = stake * (1 + m); result = "win";
      s.player.hlWon = (s.player.hlWon || 0) + (win - stake);
    } else {
      win = 0; result = "lose";
      s.player.hlLost = (s.player.hlLost || 0) + stake;
    }
    pay(s, win);
    return { game: "high_low", bar: bar, next: next, call: call, multiplier: m,
             result: result, win: win, net: win - stake };
  }

  /* -------------------------------------------------------- spin the wheel */
  function spinWheel(s, wheel) {
    var g = gameById("spin_the_wheel");
    var idx = g.wheels.indexOf(wheel);
    if (idx < 0) throw new util.Fail("There is no wheel at that stake.");
    var day = RC.clock.dayKey();
    s.player.spun = s.player.spun || {};
    if (s.player.spun[idx] === day) throw new util.Fail("That wheel has already been spun today.");
    if ((s.player.cash || 0) < wheel) throw new util.Fail("Not enough cash for that wheel.");
    s.player.spun[idx] = day;
    s.player.cash -= wheel;
    var roll = rnd(), acc = 0, prize = 0, mult = 0;
    for (var i = 0; i < WHEEL_LADDER.length; i++) {
      acc += WHEEL_LADDER[i].p;
      if (roll <= acc) { mult = WHEEL_LADDER[i].mult; break; }
    }
    prize = wheel * mult;
    pay(s, prize);
    return { game: "spin_the_wheel", wheel: wheel, mult: mult, win: prize, net: prize - wheel };
  }

  /* -------------------------------------------------------------- roulette
     Standard European wheel: one zero, 37 pockets. Even-money bets pay 1 to 1,
     a dozen or a column pays 2 to 1, a straight pays 35 to 1. */
  var RED = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];

  function roulettePlay(s, stake, bet) {
    var g = gameById("roulette");
    if (stake <= 0) throw new util.Fail("Roulette takes a stake.");
    take(s, g, stake);
    var n = Math.floor(rnd() * 37);
    var win = 0;
    if (bet === "red") win = n !== 0 && RED.indexOf(n) >= 0 ? stake * 2 : 0;
    else if (bet === "black") win = n !== 0 && RED.indexOf(n) < 0 ? stake * 2 : 0;
    else if (bet === "odd") win = n !== 0 && n % 2 === 1 ? stake * 2 : 0;
    else if (bet === "even") win = n !== 0 && n % 2 === 0 ? stake * 2 : 0;
    else if (bet === "low") win = n !== 0 && n <= 18 ? stake * 2 : 0;
    else if (bet === "high") win = n !== 0 && n >= 19 ? stake * 2 : 0;
    else if (bet === "dozen1") win = n >= 1 && n <= 12 ? stake * 3 : 0;
    else if (bet === "dozen2") win = n >= 13 && n <= 24 ? stake * 3 : 0;
    else if (bet === "dozen3") win = n >= 25 && n <= 36 ? stake * 3 : 0;
    else {
      var straight = parseInt(bet, 10);
      if (!(straight >= 0 && straight <= 36)) throw new util.Fail("That is not a bet on the wheel.");
      win = n === straight ? stake * 36 : 0;
    }
    pay(s, win);
    return { game: "roulette", number: n, bet: bet, win: win, net: win - stake };
  }

  /* ------------------------------------------------------------------ craps
     Standard pass line: a come-out 7 or 11 wins, 2, 3 or 12 loses, any other
     number becomes the point and must repeat before a 7. */
  function crapsPlay(s, stake) {
    var g = gameById("craps");
    if (stake <= 0) throw new util.Fail("Craps takes a stake.");
    take(s, g, stake);
    var d1 = 1 + Math.floor(rnd() * 6), d2 = 1 + Math.floor(rnd() * 6);
    var roll = d1 + d2, win = 0, point = 0;
    if (roll === 7 || roll === 11) win = stake * 2;
    else if (roll === 2 || roll === 3 || roll === 12) win = 0;
    else {
      point = roll;
      while (true) {
        d1 = 1 + Math.floor(rnd() * 6); d2 = 1 + Math.floor(rnd() * 6);
        roll = d1 + d2;
        if (roll === point) { win = stake * 2; break; }
        if (roll === 7) { win = 0; break; }
      }
    }
    pay(s, win);
    return { game: "craps", point: point, roll: roll, win: win, net: win - stake };
  }

  /* ------------------------------------------------------------------ slots */
  function slotSymbol() {
    var roll = rnd(), acc = 0;
    for (var i = 0; i < SLOT_REELS.length; i++) {
      acc += SLOT_REELS[i].p;
      if (roll <= acc) return SLOT_REELS[i].sym;
    }
    return SLOT_REELS[SLOT_REELS.length - 1].sym;
  }

  function slotsPlay(s, stake) {
    var g = gameById("slots");
    if (stake <= 0) throw new util.Fail("Slots takes a stake.");
    take(s, g, stake);
    var r = [slotSymbol(), slotSymbol(), slotSymbol()];
    var win = 0;
    if (r[0] === r[1] && r[1] === r[2]) win = stake * (SLOT_PAY[r[0]] || 0);
    else {
      var cherries = r.filter(function (x) { return x === "cherry"; }).length;
      if (cherries === 2) win = stake * SLOT_TWO_CHERRY;
    }
    pay(s, win);
    return { game: "slots", reels: r, win: win, net: win - stake };
  }

  /* ------------------------------------------------------------- video poker
     Five cards, one draw, Jacks or Better with 9 for a full house and 6 for a
     flush. */
  function vpRank(hand) {
    var ranks = hand.map(rankOf).sort(function (a, b) { return a - b; });
    var suits = hand.map(suitOf);
    var flush = suits.every(function (x) { return x === suits[0]; });
    var counts = {}, i;
    for (i = 0; i < ranks.length; i++) counts[ranks[i]] = (counts[ranks[i]] || 0) + 1;
    var groups = Object.keys(counts).map(function (k) { return counts[k]; }).sort(function (a, b) { return b - a; });
    var distinct = ranks.filter(function (v, i2, a) { return a.indexOf(v) === i2; });
    var straight = distinct.length === 5 && distinct[4] - distinct[0] === 4;
    var royal = straight && distinct[0] === 10 && flush;
    if (royal) return "royal";
    if (straight && flush) return "straightFlush";
    if (groups[0] === 4) return "four";
    if (groups[0] === 3 && groups[1] === 2) return "fullHouse";
    if (flush) return "flush";
    if (straight) return "straight";
    if (groups[0] === 3) return "three";
    if (groups[0] === 2 && groups[1] === 2) return "twoPair";
    if (groups[0] === 2) {
      for (i = 0; i < ranks.length; i++) {
        if (counts[ranks[i]] === 2 && ranks[i] >= 11) return "jacks";
      }
    }
    return "none";
  }

  function pokerPlay(s, stake) {
    var g = gameById("poker");
    if (stake <= 0) throw new util.Fail("Poker takes a stake.");
    take(s, g, stake);
    var deck = shuffle(0, 1);
    var hand = deck.slice(0, 5);
    /* Simple strategy: keep any made hand from a pair of jacks up, keep a
       four-flush or an open straight, otherwise draw five. */
    var rank = vpRank(hand);
    var keep = [];
    var made = { royal: 1, straightFlush: 1, four: 1, fullHouse: 1, flush: 1, straight: 1, three: 1 };
    if (made[rank]) keep = hand.slice();
    else if (rank === "twoPair") {
      /* Keep both pairs and draw one. */
      var pc = {};
      hand.forEach(function (c) { pc[rankOf(c)] = (pc[rankOf(c)] || 0) + 1; });
      keep = hand.filter(function (c) { return pc[rankOf(c)] === 2; });
    } else if (rank === "jacks") {
      /* Keep the paying pair and draw three. */
      var jc = {};
      hand.forEach(function (c) { jc[rankOf(c)] = (jc[rankOf(c)] || 0) + 1; });
      var jr = Object.keys(jc).filter(function (k) { return jc[k] === 2 && Number(k) >= 11; })[0];
      keep = hand.filter(function (c) { return rankOf(c) === Number(jr); });
    } else {
      /* Any pair is worth keeping, even under jacks: the draw is worth more than
         a fresh five. */
      var rc = {};
      hand.forEach(function (c) { rc[rankOf(c)] = (rc[rankOf(c)] || 0) + 1; });
      var pairRank = Object.keys(rc).filter(function (k) { return rc[k] === 2; })[0];
      if (pairRank !== undefined) {
        keep = hand.filter(function (c) { return rankOf(c) === Number(pairRank); });
      }
    }
    if (!keep.length) {
      var suitCount = {};
      hand.map(suitOf).forEach(function (x) { suitCount[x] = (suitCount[x] || 0) + 1; });
      var flushSuit = Object.keys(suitCount).filter(function (k) { return suitCount[k] === 4; })[0];
      if (flushSuit !== undefined) {
        keep = hand.filter(function (c) { return suitOf(c) === Number(flushSuit); });
      } else {
        /* A four-card open straight, with no gap. */
        var rs = hand.map(rankOf).sort(function (a, b) { return a - b; });
        for (var i = 0; i + 3 < rs.length; i++) {
          if (rs[i + 3] - rs[i] === 3) {
            keep = hand.filter(function (c) { return rs.indexOf(rankOf(c)) >= i && rs.indexOf(rankOf(c)) <= i + 3; });
            break;
          }
        }
        /* Nothing else worth holding: keep the highest card if it can still make
           a paying pair. */
        if (!keep.length) {
          var high = hand.filter(function (c) { return rankOf(c) >= 11; })
                         .sort(function (a, b) { return rankOf(b) - rankOf(a); })[0];
          if (high) keep = [high];
        }
      }
    }
    var next = 5;
    while (keep.length < 5) keep.push(deck[next++]);
    var finalRank = vpRank(keep);
    var mult = VP_PAY[finalRank] || 0;
    var win = stake * mult;
    pay(s, win);
    return { game: "poker", hand: keep, rank: finalRank, win: win, net: win - stake };
  }

  /* ----------------------------------------------------------------- bookie
     Two-way event, 1.90 either side. */
  function bookiePlay(s, stake, side) {
    var g = gameById("bookie");
    if (stake <= 0) throw new util.Fail("The bookie takes a stake.");
    if (side !== "a" && side !== "b") throw new util.Fail("Pick a side.");
    take(s, g, stake);
    var winner = rnd() < 0.5 ? "a" : "b";
    var win = winner === side ? stake * 1.9 : 0;
    pay(s, win);
    return { game: "bookie", side: side, winner: winner, win: win, net: win - stake };
  }

  /* -------------------------------------------------------- russian roulette
     Six chambers, one round. The player pulls once and cashes out; a safe pull
     pays 1.14 times the stake. */
  function russianPlay(s, stake) {
    var g = gameById("russian_roulette");
    if (stake <= 0) throw new util.Fail("Russian Roulette takes a stake.");
    take(s, g, stake);
    var chamber = Math.floor(rnd() * 6);
    var win = chamber === 0 ? 0 : Math.round(stake * 1.14);
    pay(s, win);
    return { game: "russian_roulette", chamber: chamber, win: win, net: win - stake };
  }

  /* ---------------------------------------------------------------- lottery
     Three numbers from ten. All three pays 72 times, two pays 2 times. */
  function lotteryPlay(s, stake, picks) {
    var g = gameById("lottery");
    if (stake <= 0) throw new util.Fail("The lottery takes a stake.");
    if (!picks || picks.length !== 3) throw new util.Fail("Pick three numbers from one to ten.");
    take(s, g, stake);
    var pool = [1,2,3,4,5,6,7,8,9,10], drawn = [], i;
    for (i = 0; i < 3; i++) {
      var j = Math.floor(rnd() * pool.length);
      drawn.push(pool.splice(j, 1)[0]);
    }
    var hits = picks.filter(function (p) { return drawn.indexOf(p) >= 0; }).length;
    var mult = hits === 3 ? 72 : (hits === 2 ? 2 : 0);
    var win = stake * mult;
    pay(s, win);
    return { game: "lottery", drawn: drawn, picks: picks, hits: hits, win: win, net: win - stake };
  }

  /* ------------------------------------------------------------------ router */
  function play(s, id, stake, opt) {
    var g = entry(s, id), out;
    opt = opt || {};
    switch (id) {
      case "keno": out = kenoPlay(s, stake, opt.picks || 1); break;
      case "blackjack": out = blackjackPlay(s, stake); break;
      case "high_low": out = highLowPlay(s, stake, opt.call); break;
      case "roulette": out = roulettePlay(s, stake, opt.bet || "red"); break;
      case "craps": out = crapsPlay(s, stake); break;
      case "slots": out = slotsPlay(s, stake); break;
      case "poker": out = pokerPlay(s, stake); break;
      case "bookie": out = bookiePlay(s, stake, opt.side || "a"); break;
      case "russian_roulette": out = russianPlay(s, stake); break;
      case "lottery": out = lotteryPlay(s, stake, opt.picks); break;
      default: throw new util.Fail("That game is not playable here.");
    }
    /* M23: a game is an event in the player's log. The lottery is the one win
       that stays off it, as the order says. */
    if (id !== "lottery" && RC.events) {
      RC.events.append(s, "casino", "You played " + g.name +
        (out.win > 0 ? " and won " + util.money(out.win) : " and won nothing") + ".",
        { data: { game: id, win: out.win, net: out.net } });
    }
    return out;
  }

  RC.actions.register("casino", function (s, body) {
    return play(s, body.game, body.stake, body);
  });
  RC.actions.register("spinWheel", function (s, body) { return spinWheel(s, body.wheel); });

  RC.casino = {
    GAMES: GAMES,
    TOKENS_PER_DAY: TOKENS_PER_DAY,
    gameById: gameById,
    grantTokens: grantTokens,
    play: play,
    spinWheel: spinWheel,
    KENO_PAYOUTS: KENO_PAYOUTS,
    WHEEL_LADDER: WHEEL_LADDER,
    SLOT_PAY: SLOT_PAY,
    SLOT_TWO_CHERRY: SLOT_TWO_CHERRY,
    VP_PAY: VP_PAY,
    highLowMultiplier: highLowMultiplier,
    highLowBetterCall: highLowBetterCall,
    highLowDeal: highLowDeal
  };
})(typeof window !== "undefined" ? window : globalThis);
