/* M1 - core/util.js
 *
 * Shared primitives every other module reads: time units, number and string
 * formatting, the bonus registry, life bars, hospital maths and the error
 * type. Nothing in here knows about a screen or an action.
 *
 * Owns:  SEC, MIN, HOUR, DAY, clamp, rnd, irnd, pick, num, pct, width, esc,
 *        when, ago, countdown, hospitalMs, hospitalText, lifeBase, maxLife,
 *        battleTotal, meritSpent, bonus, registry, fail/Fail.
 * Needs: nothing. This is the first module in the load order.
 * Exposes: RC.util, RC.registry.
 *
 * The old shim carried five copies of esc(), three of pct() and three of
 * when(); this file is the single copy, so a fix lands once.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};

  /* ------------------------------------------------------------------ time */
  var SEC = 1000;
  var MIN = 60 * SEC;
  var HOUR = 60 * MIN;
  var DAY = 24 * HOUR;

  /* ---------------------------------------------------------------- numbers */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rnd(a, b) { return a + RC.env.rnd() * (b - a); }
  function irnd(a, b) { return Math.floor(rnd(a, b + 1)); }
  function pick(a) { return a[Math.floor(RC.env.rnd() * a.length)]; }
  function num(n) { return Math.round(n || 0).toLocaleString("en-US"); }
  function money(n) { return "$" + num(n); }
  function pct(v, d) { return (v * 100).toFixed(d == null ? 2 : d) + "%"; }
  function width(v) { return Math.max(0, Math.min(100, Math.round(v * 100))) + "%"; }

  /* ---------------------------------------------------------------- strings */
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function when(ts) {
    if (!ts) return "-";
    var d = new Date(ts);
    return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }

  function ago(ts) {
    if (!ts) return "-";
    var dt = Math.max(0, RC.env.now() - ts);
    if (dt < MIN) return Math.floor(dt / SEC) + "s";
    if (dt < HOUR) return Math.floor(dt / MIN) + "m";
    if (dt < DAY) return Math.floor(dt / HOUR) + "h";
    return Math.floor(dt / DAY) + "d";
  }

  function countdown(ts) {
    var left = Math.max(0, (ts || 0) - RC.env.now());
    var h = Math.floor(left / HOUR), m = Math.floor((left % HOUR) / MIN), s = Math.floor((left % MIN) / SEC);
    return (h ? h + "h " : "") + (h || m ? m + "m " : "") + s + "s";
  }

  /* ---------------------------------------------------------------- registry
     Later modules hand their tables up instead of being reached for by name.
     util.bonus() and util.maxLife() work whether or not the merits, faction or
     course module has loaded yet, which is what keeps the load order honest:
     dependencies only ever point backwards.
  */
  var tables = {};
  var bonusSources = [];

  var registry = {
    provide: function (name, value) {
      tables[name] = value;
      return value;
    },
    get: function (name) {
      return tables[name];
    },
    has: function (name) {
      return tables[name] != null;
    },
    addBonusSource: function (fn) {
      bonusSources.push(fn);
      return fn;
    },
    bonusSources: function () { return bonusSources.slice(); }
  };

  /* ------------------------------------------------------------------ perks
     Every percentage bonus in the game is asked for by key: "gym", "crime",
     "regen", "work", "life", "edu". Each source returns its own slice; the
     total is their sum, which is how Torn stacks them (additive, never
     multiplicative). Source: https://wiki.torn.com/wiki/Education
  */
  function bonus(s, key) {
    var total = 0;
    if (!s || !s.player) return 0;
    for (var i = 0; i < bonusSources.length; i++) {
      var v = bonusSources[i](s, key);
      if (typeof v === "number" && isFinite(v)) total += v;
    }
    return total;
  }

  /* Merits are spent one id at a time; the merits module owns the table, the
     save field is read here because six systems ask for it. */
  function meritSpent(s, id) {
    return (s && s.player && s.player.meritSpent && s.player.meritSpent[id]) || 0;
  }

  /* ------------------------------------------------------------------ body
     One recipe for both life bars: level and the weight carried. Torn's own
     formula is not published, so this is our model and it is marked as such in
     the plan; the shape is the one the fight balance was tuned against.
  */
  /* M42: a battle stat is the raw figure times every book bonus on that stat.
     Bonuses add, as Torn's do. */
  function stat(s, name, now) {
    var b = (s && s.player && s.player.battle) || {};
    var raw = b[name] || 0;
    return Math.round(raw * (1 + bonus(s, "stat") + bonus(s, "stat_" + name)));
  }

  function battleTotal(s) {
    return stat(s, "strength") + stat(s, "defense") + stat(s, "speed") + stat(s, "dexterity");
  }

  function lifeBase(level, total) { return 100 + level * 12 + total * 0.5; }

  function maxLife(s) {
    var base = lifeBase(s.player.level || 1, battleTotal(s));
    return Math.round((base + meritSpent(s, "life") * 15) * (1 + bonus(s, "life")));
  }

  /* --------------------------------------------------------------- hospital
     Hospital time comes from the damage taken, on a curve that is steep at the
     bottom and flat at the top, so a bad loss early costs minutes and a bad
     loss late costs hours.
  */
  var HOSPITAL_STEP = 900;
  var HOSPITAL_FLOOR = 5 * MIN;
  var HOSPITAL_CEIL = 4 * HOUR;

  function hospitalMs(taken) {
    var top = Math.log(1 + 40000 / HOSPITAL_STEP);
    var part = Math.log(1 + Math.max(0, taken || 0) / HOSPITAL_STEP) / top;
    return Math.round(HOSPITAL_FLOOR + (HOSPITAL_CEIL - HOSPITAL_FLOOR) * clamp(part, 0, 1));
  }

  function hospitalText(ms) {
    var mins = Math.max(1, Math.round((ms || 0) / MIN));
    var hours = Math.floor(mins / 60), rest = mins % 60;
    return hours ? hours + "h" + (rest ? " " + rest + "m" : "") : rest + "m";
  }

  /* ----------------------------------------------------------------- errors
     A rejected action carries a message the screen can print. Anything else
     thrown is a bug and must reach the console.
  */
  function Fail(message) { this.message = message; this.name = "Fail"; }
  Fail.prototype = Object.create(Error.prototype);
  Fail.prototype.constructor = Fail;

  function fail(message) { throw new Fail(message); }

  /* ---------------------------------------------------------------- exports */
  RC.util = {
    SEC: SEC, MIN: MIN, HOUR: HOUR, DAY: DAY,
    clamp: clamp, rnd: rnd, irnd: irnd, pick: pick,
    num: num, money: money, pct: pct, width: width,
    esc: esc, when: when, ago: ago, countdown: countdown,
    hospitalMs: hospitalMs, hospitalText: hospitalText,
    lifeBase: lifeBase, maxLife: maxLife, battleTotal: battleTotal, stat: stat,
    meritSpent: meritSpent, bonus: bonus,
    fail: fail, Fail: Fail
  };
  RC.registry = registry;

  /* The shim exposed a handful of these on window for the React shell; keep
     the same names so nothing that already reads them breaks. */
  global.EDUCATION = global.EDUCATION || undefined;
})(typeof window !== "undefined" ? window : globalThis);

