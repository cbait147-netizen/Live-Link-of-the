/* M26 - systems/jail.js
 *
 * The cell: what a prisoner may do, and every way out of it.
 *
 * Owns:  inJail, leftMs, leftMinutes, bailCost, bail, bustChance, bust,
 *        selfBustCost, selfBust, lawyerCard, trialLawyer, canUseItem,
 *        craftSpecialFruitcake, sendFruitcake, jailedUntilOf, and the
 *        "jailBail", "jailBust", "jailSelfBust", "lawyerCard", "trialLawyer",
 *        "craftSpecialFruitcake" and "sendFruitcake" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.items, RC.events (read at call time).
 * Exposes: RC.jail.
 *
 * Torn numbers, with the page each came from:
 *   https://wiki.torn.com/wiki/Jail
 *   - "Whilst in the City Jail you have restricted access to the game" and
 *     "You can do your gym training at Crims. You cannot train dexterity, but
 *     you can train the other three stats."
 *   - "Every bust attempt costs 5 nerve."
 *   - A failed bust can send the buster to jail for one to three hours.
 *   - "Attempting a self bust will cost half of a player's max nerve bar
 *     (rounded up)." A failure "will add to a player's Jail time".
 *   - "buy someone out of jail costing an amount in dollars equal to (100 *
 *     remaining Jail time in minutes * inmate level)."
 *   - "Using a Lawyer Business Card will instantly get you out of jail, though
 *     this item is consumed on use."
 *   https://wiki.torn.com/wiki/Lawyer%27s_Business_Card
 *   - "Removes all jail time and increases booster cooldown by 1 hour", and the
 *     card can be used only in the city's Jail.
 *   - "Players in the Law job who have reached the position of Trial Lawyer can
 *     get a player out of jail in exchange for 15 job points."
 *   https://wiki.torn.com/wiki/Stock_Market
 *   - Patch #61: "Changed stock market to allow access while in Hospital / Jail."
 *
 * Ours, not Torn's, and marked as ours wherever it shows:
 *   - Torn prints the full list of actions a cell blocks nowhere, so this city
 *     carries the list here: every item use is refused except the Lawyer's
 *     Business Card. The gym and the stock market stay open.
 *   - The item ids are this city's slugs of the printed names, so the card is
 *     lawyer_business_card.
 *   - The bust chance and the self-bust chance. Torn names what moves them
 *     (level, time served, bust skill) and prints no number, so this city uses
 *     its own: a bust starts at 40% and moves 3 points a level either way and
 *     40 points over the sentence; a self bust is 50%. Both stay between 5%
 *     and 95%, and the roll comes in from the caller, so a test can pin it.
 *   - A failed self bust adds 30 minutes to the sentence. Torn says only that
 *     the sentence grows.
 *   - The escape chance of a Special Fruitcake is 25%. Torn prints "the chance
 *     to immediately escape" and no figure.
 *   - The Trial Lawyer special frees the holder themself. Torn's page prints
 *     getting "a player" out; this city has one real player, so the holder is
 *     the one who walks.
 *   - The Fruitcake, Cake Frosting and Lock Picking Kit row prices are the
 *     published Fruitcake of $30 buy and $4 sell; the two Duke items print no
 *     price and carry none. A Special Fruitcake is non tradeable and non
 *     sellable, as its page states.
 *   - The craft is one action that takes one of each and gives one Special
 *     Fruitcake. Torn's screen combines them in either order; no order is kept
 *     here.
 *   - A Special Fruitcake is consumed on the send whether or not the prisoner
 *     escapes, and the prisoner never receives it, as the page says.
 *
 * Declared missing, not served: the bundled Jail and Items screens print no
 * button for the card, the craft, the send, the self bust or the Trial Lawyer
 * special. The rules are served through RC.jail and its actions; the screens
 * wait for their own order.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;
  var MIN = 60 * 1000;
  var HOUR = 60 * MIN;

  /* Torn: one bust is 5 nerve. */
  var BUST_NERVE = 5;
  /* Torn: half the max nerve bar, rounded up. */
  var SELF_BUST_SHARE = 0.5;
  /* Torn: bail is 100 a minute a level. */
  var BAIL_RATE = 100;
  /* Torn: the card removes all jail time and adds an hour of booster clock. */
  var CARD_BOOSTER_MIN = 60;
  /* Torn: the Trial Lawyer special costs 15 job points. */
  var TRIAL_LAWYER_POINTS = 15;
  var TRIAL_LAWYER_POSITION = "Trial Lawyer";
  var LAW_LADDER = "law";

  /* Ours: the item ids this module owns. */
  var CARD_ID = "lawyer_business_card";
  var FRUITCAKE_ID = "fruitcake";
  var FROSTING_ID = "cake_frosting";
  var LOCK_KIT_ID = "lock_picking_kit";
  var SPECIAL_CAKE_ID = "special_fruitcake";

  /* Ours: the chances, and the sentence a failed self bust adds. */
  var BUST_BASE = 40;
  var BUST_LEVEL_STEP = 3;
  var BUST_SERVED_STEP = 40;
  var SELF_BUST_CHANCE = 50;
  var CAKE_CHANCE = 25;
  var SELF_BUST_EXTRA_MS = 30 * MIN;
  var CHANCE_FLOOR = 5;
  var CHANCE_CEIL = 95;

  function nowOf(at) { return typeof at === "number" ? at : RC.env.now(); }

  function inJail(s, at) {
    return ((s.player && s.player.jailUntil) || 0) > nowOf(at);
  }

  function leftMs(s, at) {
    return Math.max(0, ((s.player && s.player.jailUntil) || 0) - nowOf(at));
  }

  /* Remaining minutes, rounded up: a part minute is a minute on the bill. */
  function leftMinutes(s, at) {
    return Math.ceil(leftMs(s, at) / MIN);
  }

  function release(s) {
    s.player.jailUntil = 0;
    s.player.jailSince = 0;
  }

  /* Torn: 100 * remaining minutes * inmate level. */
  function bailCost(s, at) {
    return BAIL_RATE * leftMinutes(s, at) * Math.max(1, s.player.level || 1);
  }

  function bail(s, at) {
    at = nowOf(at);
    if (!inJail(s, at)) throw new util.Fail("You are not in jail.");
    var cost = bailCost(s, at);
    if ((s.player.cash || 0) < cost) {
      throw new util.Fail("That bail is " + util.money(cost) + ".");
    }
    s.player.cash -= cost;
    if (RC.awards) { RC.awards.bump(s, "jail.bails", 1); RC.awards.bump(s, "money.spent", cost); }
    release(s);
    return { ok: true, cost: cost, minutes: leftMinutes(s, at) };
  }

  /* How much of the sentence is served, from 0 to 1. */
  function servedShare(target, at) {
    var until = jailedUntilOf(target);
    var since = (target && target.jailSince) || 0;
    var total = until - since;
    if (!(total > 0)) return 0;
    return util.clamp(1 - Math.max(0, until - at) / total, 0, 1);
  }

  /* Ours: 40% at the gate, 3 points a level either way and 40 points over the
     sentence, kept between 5% and 95%. */
  function bustChance(s, target, at) {
    at = nowOf(at);
    var mine = Math.max(1, (s.player && s.player.level) || 1);
    var theirs = Math.max(1, target && target.level ? target.level : 1);
    var chance = BUST_BASE + (mine - theirs) * BUST_LEVEL_STEP +
      servedShare(target, at) * BUST_SERVED_STEP;
    /* M42: Shawshank's large bust boost (ours: 0.50). */
    chance += util.bonus(s, "bust") * 100;
    return Math.round(util.clamp(chance, CHANCE_FLOOR, CHANCE_CEIL));
  }

  function jailedUntilOf(target) {
    if (!target) return 0;
    if ((target.jailUntil || 0) > 0) return target.jailUntil;
    if (target.status === "jail") return target.until || 0;
    return 0;
  }

  function freeTarget(target) {
    if (!target) return;
    target.jailUntil = 0;
    target.jailSince = 0;
    if (target.status === "jail") { target.status = "ok"; target.until = 0; }
  }

  /* Bust a jailed player from outside. Torn: 5 nerve, and a bungled attempt can
     land the buster in the next cell for one to three hours. */
  function bust(s, who, at, rnd) {
    at = nowOf(at);
    var dice = rnd || RC.env.rnd;
    if (inJail(s, at)) throw new util.Fail("You cannot bust anyone from inside.");
    var target = resolve(s, who);
    if (!target) throw new util.Fail("There is no player by that name.");
    if (target === s.player) throw new util.Fail("You cannot bust yourself. Use a self bust.");
    if (!(jailedUntilOf(target) > at)) throw new util.Fail("They are not in a cell.");
    if ((s.player.nerve || 0) < BUST_NERVE) {
      throw new util.Fail("A bust costs " + BUST_NERVE + " nerve.");
    }
    s.player.nerve -= BUST_NERVE;
    var chance = bustChance(s, target, at);
    var success = dice() * 100 < chance;
    if (success) {
      freeTarget(target);
      note(s, "escape", "You busted " + (target.name || "a prisoner") + " out of jail.",
        { at: at, data: { target: target.id || null, chance: chance } });
      return { ok: true, success: true, chance: chance, nerve: s.player.nerve };
    }
    /* Ours: caught at the wall. One to three hours, drawn from the roll. */
    var hours = 1 + Math.floor(dice() * 3);
    if (hours > 3) hours = 3;
    /* M42: No More Soap On A Rope halves a sentence where it is set. */
    var jailCut = Math.max(0, 1 + util.bonus(s, "jail"));
    var stayMs = Math.round(hours * HOUR * jailCut);
    s.player.jailUntil = at + stayMs;
    if (RC.awards) RC.awards.bump(s, "jail.times", 1);
    s.player.jailSince = at;
    note(s, "escape", "You were caught trying to bust " + (target.name || "a prisoner") +
      " out. You went down for " + hours + " hour" + (hours === 1 ? "" : "s") + ".",
      { at: at, data: { target: target.id || null, success: false } });
    return { ok: true, success: false, chance: chance, jailedMs: stayMs };
  }

  function selfBustCost(s) {
    return Math.ceil((RC.clock.maxNerve(s) || 1) * SELF_BUST_SHARE);
  }

  /* Torn: half the max nerve bar, rounded up, and a failure adds to the
     sentence. Ours: the roll is 50% and the extra time is 30 minutes. */
  function selfBust(s, at, rnd) {
    at = nowOf(at);
    var dice = rnd || RC.env.rnd;
    if (!inJail(s, at)) throw new util.Fail("You are not in jail.");
    var cost = selfBustCost(s);
    if ((s.player.nerve || 0) < cost) {
      throw new util.Fail("A self bust costs " + cost + " nerve.");
    }
    s.player.nerve -= cost;
    var success = dice() * 100 < SELF_BUST_CHANCE;
    if (success) {
      release(s);
      return { ok: true, success: true, cost: cost, nerve: s.player.nerve };
    }
    s.player.jailUntil = (s.player.jailUntil || 0) + Math.round(SELF_BUST_EXTRA_MS * Math.max(0, 1 + util.bonus(s, "jail")));
    return { ok: true, success: false, cost: cost, nerve: s.player.nerve,
      extraMs: SELF_BUST_EXTRA_MS };
  }

  /* Torn: the card removes all jail time and adds an hour of booster clock. */
  function lawyerCard(s, at) {
    at = nowOf(at);
    if (!inJail(s, at)) throw new util.Fail("You can use that only in a cell.");
    if (RC.items.invCount(s, CARD_ID) < 1) throw new util.Fail("You do not have one of those.");
    RC.items.invTake(s, CARD_ID, 1);
    release(s);
    var base = Math.max(at, s.player.boosterUntil || 0);
    s.player.boosterUntil = base + CARD_BOOSTER_MIN * MIN;
    return { ok: true, item: CARD_ID, boosterUntil: s.player.boosterUntil };
  }

  function trialLawyer(s, at) {
    at = nowOf(at);
    if (!inJail(s, at)) throw new util.Fail("You are not in jail.");
    var job = s.player.job;
    if (!job || job.ladder !== LAW_LADDER) throw new util.Fail("You are not in the Law job.");
    var pos = RC.jobs && RC.jobs.currentPosition ? RC.jobs.currentPosition(s) : null;
    if (!pos || pos.name !== TRIAL_LAWYER_POSITION) {
      throw new util.Fail("Only a Trial Lawyer can do that.");
    }
    if ((job.points || 0) < TRIAL_LAWYER_POINTS) {
      throw new util.Fail("That costs " + TRIAL_LAWYER_POINTS + " job points.");
    }
    job.points -= TRIAL_LAWYER_POINTS;
    release(s);
    return { ok: true, points: job.points };
  }

  /* Torn: items do not work in a cell; the card is the one exception. */
  function canUseItem(s, id, at) {
    if (!inJail(s, at)) return true;
    return id === CARD_ID;
  }

  function craftSpecialFruitcake(s) {
    var need = [FRUITCAKE_ID, FROSTING_ID, LOCK_KIT_ID], i;
    for (i = 0; i < need.length; i++) {
      if (RC.items.invCount(s, need[i]) < 1) {
        throw new util.Fail("You need a " + RC.items.itemById(need[i]).name + ".");
      }
    }
    for (i = 0; i < need.length; i++) RC.items.invTake(s, need[i], 1);
    RC.items.invAdd(s, SPECIAL_CAKE_ID, 1);
    return { ok: true, item: SPECIAL_CAKE_ID, made: 1 };
  }

  /* Send a Special Fruitcake into a cell. The prisoner does not receive it; a
     roll decides an instant release. Success and failure are both a "smuggle"
     line in the prisoner's own log. */
  function sendFruitcake(s, who, at, rnd) {
    at = nowOf(at);
    var dice = rnd || RC.env.rnd;
    if (inJail(s, at)) throw new util.Fail("You cannot send one from inside.");
    if (RC.items.invCount(s, SPECIAL_CAKE_ID) < 1) {
      throw new util.Fail("You do not have a Special Fruitcake.");
    }
    var target = resolve(s, who);
    if (!target) throw new util.Fail("There is no player by that name.");
    if (target === s.player) throw new util.Fail("You cannot send one to yourself.");
    if (!(jailedUntilOf(target) > at)) throw new util.Fail("They are not in a cell.");
    var sender = (s.player && s.player.name) || "A player";
    RC.items.invTake(s, SPECIAL_CAKE_ID, 1);
    var success = dice() * 100 < CAKE_CHANCE;
    var text;
    if (success) {
      freeTarget(target);
      text = "A delicious looking fruitcake is delivered to your jail cell from " + sender +
        ", how kind! You find a Lock Pick planted inside, surrender the cake to another " +
        "inmate, and get to work. Before you know it, you're home free!";
    } else {
      text = "A delicious looking fruitcake is delivered to your jail cell from " + sender +
        ", how kind! You take a bite, but it's rock solid, you give it away to another " +
        "inmate who looks very keen on it.";
    }
    var line = null;
    if (RC.events) {
      line = RC.events.append(target, "smuggle", text, {
        at: at, from: sender,
        data: { item: SPECIAL_CAKE_ID, success: success, sender: sender }
      });
    }
    return { ok: true, success: success, chance: CAKE_CHANCE, to: target.name || who,
      text: text, id: line ? line.id : null };
  }

  function resolve(s, who) {
    if (RC.events && RC.events.resolvePlayer) return RC.events.resolvePlayer(s, who);
    return null;
  }

  function note(s, type, text, opts) {
    if (RC.events) RC.events.append(s, type, text, opts);
  }

  /* ------------------------------------------------------------- actions */
  RC.actions.register("jailBail", function (s) { return bail(s); });
  RC.actions.register("jailBust", function (s, body) {
    return bust(s, body.who, undefined, body.rnd);
  });
  RC.actions.register("jailSelfBust", function (s) { return selfBust(s); });
  RC.actions.register("lawyerCard", function (s) { return lawyerCard(s); });
  RC.actions.register("trialLawyer", function (s) { return trialLawyer(s); });
  RC.actions.register("craftSpecialFruitcake", function (s) { return craftSpecialFruitcake(s); });
  RC.actions.register("sendFruitcake", function (s, body) {
    return sendFruitcake(s, body.who || body.to);
  });

  RC.jail = {
    BUST_NERVE: BUST_NERVE,
    SELF_BUST_SHARE: SELF_BUST_SHARE,
    BAIL_RATE: BAIL_RATE,
    CARD_BOOSTER_MIN: CARD_BOOSTER_MIN,
    TRIAL_LAWYER_POINTS: TRIAL_LAWYER_POINTS,
    TRIAL_LAWYER_POSITION: TRIAL_LAWYER_POSITION,
    CAKE_CHANCE: CAKE_CHANCE,
    SELF_BUST_CHANCE: SELF_BUST_CHANCE,
    SELF_BUST_EXTRA_MS: SELF_BUST_EXTRA_MS,
    CARD_ID: CARD_ID,
    FRUITCAKE_ID: FRUITCAKE_ID,
    FROSTING_ID: FROSTING_ID,
    LOCK_KIT_ID: LOCK_KIT_ID,
    SPECIAL_CAKE_ID: SPECIAL_CAKE_ID,
    inJail: inJail,
    leftMs: leftMs,
    leftMinutes: leftMinutes,
    bailCost: bailCost,
    bail: bail,
    bustChance: bustChance,
    bust: bust,
    selfBustCost: selfBustCost,
    selfBust: selfBust,
    lawyerCard: lawyerCard,
    trialLawyer: trialLawyer,
    canUseItem: canUseItem,
    craftSpecialFruitcake: craftSpecialFruitcake,
    sendFruitcake: sendFruitcake,
    jailedUntilOf: jailedUntilOf
  };
})(typeof window !== "undefined" ? window : globalThis);
