/* M3 - core/clock.js
 *
 * The clock and the bars. One dt, one regen step, one place where the ceiling
 * of energy, nerve and happiness is decided.
 *
 * Owns:  ENERGY_CAP, ENERGY_CAP_DONATOR, ENERGY_STORAGE, HAPPY_TEMP_MAX,
 *        donator, property (read through the registry), comfort, happyBase,
 *        comfortScale, maxHappy, maxEnergy, maxNerve, maxLife (delegated to
 *        util), dayKey, tick, tickRest, onTick, onTickRest.
 * Needs: RC.util, RC.save (for the state holder only).
 * Exposes: RC.clock. Systems that need a per-tick step (market drift, shop
 *          restock, listings, bank interest, exchange tape) register an
 *          onTick phase, so this file never names them.
 *
 * Torn numbers, all from the wiki:
 *   energy  5 per 15 minutes (5 per 10 for a donator), bar cap 100 / 150
 *           https://wiki.torn.com/wiki/Energy
 *   nerve   1 per 5 minutes, natural bar 20 growing with crime XP
 *           https://wiki.torn.com/wiki/Nerve
 *   life    5% of maximum life every 5 minutes, paused while in hospital
 *           https://wiki.torn.com/wiki/Life
 *   happy   5 per 15 minutes up to the property ceiling, and anything above
 *           the ceiling drops back at :00 :15 :30 :45
 *           https://wiki.torn.com/wiki/Happiness
 *   stack   the most energy a player can hold at any moment is 1,000
 *           https://wiki.torn.com/wiki/Energy
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var ENERGY_CAP = 100;
  var ENERGY_CAP_DONATOR = 150;
  var ENERGY_STORAGE = 1000;
  var HAPPY_TEMP_MAX = 99999;

  var ENERGY_STEP_MS = 180000;      // 5 energy per 15 minutes
  var ENERGY_STEP_MS_DONATOR = 120000; // 5 energy per 10 minutes
  var NERVE_STEP_MS = 300000;       // 1 nerve per 5 minutes
  var HAPPY_STEP_MS = 15 * util.MIN;
  var HAPPY_STEP = 5;
  var LIFE_STEP_MS = 5 * util.MIN;   // 5% of maximum life every 5 minutes
  var LIFE_HEAL_PCT = 0.05;

  var phases = [];
  var restPhases = [];

  function onTick(fn) { phases.push(fn); return fn; }
  function onTickRest(fn) { restPhases.push(fn); return fn; }

  /* --------------------------------------------------------------- ceilings */
  function donator(s) { return !!(s && s.player && s.player.donator); }

  function property(s) {
    var list = RC.registry.get("properties") || [];
    // The ceiling comes from the house the player lives in, not from the first
    // house they own.
    var api = RC.property;
    var id = api && typeof api.residenceId === "function"
      ? api.residenceId(s)
      : (s.player.ownedProperty || s.player.property);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || { id: "street", happy: 100, energy: 0 };
  }

  /* M15: the property module owns the happy a house gives, including Torn's
     cut while upkeep is owed. The registry row is the un-cut figure. */
  function comfort(s) {
    var api = RC.property;
    if (api && typeof api.comfortOf === "function") return Math.max(0, api.comfortOf(s));
    return Math.max(0, property(s).happy || 0);
  }
  function happyBase(s) { return comfort(s); }
  function comfortScale(s) { return 1 + comfort(s) / 10000; }
  function maxHappy(s) {
    /* M42: Ignorance Is Bliss lets happiness run to the temporary ceiling. */
    return bookFlat(s, "happyCeiling") ? HAPPY_TEMP_MAX : happyBase(s);
  }
  function bookFlat(s, key) {
    var api = RC.books;
    return api && typeof api.flatFor === "function" ? api.flatFor(s, key) : 0;
  }

  /* The bar is the base plus whatever the property adds. The 1,000 is the
     stack ceiling, not the bar: a drink can push past the bar and stops at
     1,000. Sources: wiki/Energy (1,000 at any moment) and wiki/Happiness
     (property raises the base). */
  function maxEnergy(s) {
    var base = donator(s) ? ENERGY_CAP_DONATOR : ENERGY_CAP;
    var ceiling = base + (property(s).energy || 0);
    /* M42: Ugly Energy lifts the ceiling to its flat 250. */
    var book = bookFlat(s, "maxEnergy");
    if (book > ceiling) ceiling = book;
    return Math.min(ceiling, ENERGY_STORAGE);
  }

  /* Natural nerve: 20, plus merits, plus five at each crime-experience
     milestone. Torn publishes the step and not the milestones, so the rate is
     our own model and is marked as such in the plan. */
  function maxNerve(s) {
    return 20 + util.meritSpent(s, "nerveBar") + Math.floor((s.player.crimeXp || 0) / 100) * 5 +
      specialNerve(s) + factionNerve(s);
  }

  /* M19: the faction Criminality branch adds flat nerve, up to 40. */
  function factionNerve(s) {
    var api = RC.faction;
    return api && typeof api.branchNerve === "function" ? api.branchNerve(s) : 0;
  }

  /* M18: a held company passive can print "10 maximum nerve", and it lifts the
     top of the bar. */
  function specialNerve(s) {
    var api = RC.companies;
    return api && typeof api.nerveBonus === "function" ? api.nerveBonus(s) : 0;
  }

  /* One key per play day, so every daily rule reads the same day. The game day
     is UTC: a player in one time zone and a server in another must agree on
     when the day turns, and a machine's own zone must never decide it. */
  function dayKey(ts) {
    var d = new Date(ts == null ? RC.env.now() : ts);
    return d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1) + "-" + d.getUTCDate();
  }

  /* -------------------------------------------------------------------- tick
     A phase that returns a promise (the exchange walking a week of tape) is
     waited for before the rest of the clock runs, so no panel reads a price
     from before the catch-up.
  */
  function runPhases(list, s, dt, now, i, done) {
    for (; i < list.length; i++) {
      var out = list[i](s, dt, now);
      if (out && typeof out.then === "function") {
        return out.then(function (next) {
          return runPhases(list, s, dt, now, next == null ? i + 1 : next, done);
        });
      }
    }
    if (done) done();
    return undefined;
  }

  function tick(s, now) {
    if (now == null) now = RC.env.now();
    if (!s.lastTick) s.lastTick = now;
    var dt = util.clamp(now - s.lastTick, 0, 12 * util.HOUR);
    /* M42: the city-find spawn asks whether the save was active in the last
       24 hours; keep the tick before this one so it can tell. */
    s._prevTick = s.lastTick;
    s.lastTick = now;
    var pending = runPhases(phases, s, dt, now, 0, null);
    if (pending && pending.then) return pending.then(function () { return tickRest(s, dt, now); });
    return tickRest(s, dt, now);
  }

  function tickRest(s, dt, now) {
    if (now == null) now = RC.env.now();
    if (dt == null) dt = 0;
    runPhases(restPhases, s, dt, now, 0, null);
    return regen(s, dt, now);
  }

  /* The bars themselves: the step, the ceiling, the quarter-hour happy cut and
     the hard caps. tickRest runs the rest phases first, then this. */
  function regen(s, dt, now) {
    if (now == null) now = RC.env.now();
    if (dt == null) dt = 0;
    var p = s.player;
    /* M42: each bar reads its own book key, added to the faction/company regen
       bonus the way Torn adds every bonus. */
    var energyBoost = 1 + util.bonus(s, "regen") + util.bonus(s, "energyRegen");
    var nerveBoost = 1 + util.bonus(s, "regen") + util.bonus(s, "nerveRegen");
    var lifeBoost = 1 + util.bonus(s, "lifeRegen");
    var happyBoost = 1 + util.bonus(s, "happyRegen");

    /* Energy: regen tops the bar up to its ceiling and stops. Energy stacked
       above the ceiling with a drink stays where it is until it is spent. */
    var stepMs = donator(s) ? ENERGY_STEP_MS_DONATOR : ENERGY_STEP_MS;
    if (p.energy < maxEnergy(s)) p.energy = Math.min(maxEnergy(s), p.energy + (dt / stepMs) * energyBoost);

    /* Nerve tops up to the natural bar and never above. */
    p.nerve = Math.min(maxNerve(s), p.nerve + (dt / NERVE_STEP_MS) * nerveBoost);

    /* Life heals 5% of maximum life every 5 minutes outside hospital. */
    var cap = util.maxLife(s);
    if (!(p.hospitalUntil > now) && p.life < cap) {
      p.life = Math.min(cap, p.life + cap * LIFE_HEAL_PCT * (dt / LIFE_STEP_MS) * lifeBoost);
    }

    /* Happiness fills 5 every quarter-hour up to the ceiling. Ignorance Is
       Bliss lifts the ceiling to the temporary maximum while it runs. */
    var happyCap = bookFlat(s, "happyCeiling") ? HAPPY_TEMP_MAX : happyBase(s);
    if (!(p.hospitalUntil > now) && p.happiness < happyCap) {
      p.happiness = Math.min(happyCap, p.happiness + (dt / HAPPY_STEP_MS) * HAPPY_STEP * happyBoost);
    }

    /* Anything above the ceiling is temporary: it drops back to the ceiling at
       :00, :15, :30 and :45, on the clock, not on a personal timer. The book
       keeps the bar above the property ceiling while it runs. */
    var quarter = Math.floor(now / HAPPY_STEP_MS);
    if (p.happyQuarter !== quarter) {
      p.happyQuarter = quarter;
      p.happiness = Math.min(p.happiness, happyCap);
    }

    /* A ceiling that has just been raised keeps the share of the bar the
       player was standing on instead of leaving a full body on an empty bar. */
    if (p.lifeCap && cap > p.lifeCap && p.life > 0) p.life = Math.min(cap, (p.life * cap) / p.lifeCap);
    p.lifeCap = cap;
    p.life = Math.min(p.life, cap);

    /* Hard caps. */
    p.happiness = Math.min(p.happiness, HAPPY_TEMP_MAX);
    p.energy = Math.min(p.energy, ENERGY_STORAGE);
    p.nerve = Math.min(p.nerve, 100 + util.meritSpent(s, "nerveBar") + specialNerve(s));

    return s;
  }

  RC.clock = {
    ENERGY_CAP: ENERGY_CAP,
    ENERGY_CAP_DONATOR: ENERGY_CAP_DONATOR,
    ENERGY_STORAGE: ENERGY_STORAGE,
    HAPPY_TEMP_MAX: HAPPY_TEMP_MAX,
    ENERGY_STEP_MS: ENERGY_STEP_MS,
    ENERGY_STEP_MS_DONATOR: ENERGY_STEP_MS_DONATOR,
    NERVE_STEP_MS: NERVE_STEP_MS,
    LIFE_STEP_MS: LIFE_STEP_MS,
    LIFE_HEAL_PCT: LIFE_HEAL_PCT,
    donator: donator,
    property: property,
    comfort: comfort,
    happyBase: happyBase,
    comfortScale: comfortScale,
    maxHappy: maxHappy,
    maxEnergy: maxEnergy,
    maxNerve: maxNerve,
    dayKey: dayKey,
    tick: tick,
    tickRest: tickRest,
    regen: regen,
    onTick: onTick,
    onTickRest: onTickRest
  };
})(typeof window !== "undefined" ? window : globalThis);
