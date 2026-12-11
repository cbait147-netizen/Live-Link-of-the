/* M4 - core/actions.js
 *
 * The one door every button in the city knocks on. A screen never calls a
 * system directly: it posts { a: "train" } and reads the answer, so a busy
 * gate, a save and a refusal all happen in one place.
 *
 * Owns:  register, has, list, busy, apply.
 * Needs: RC.util, RC.save.
 * Exposes: RC.actions. Each system registers its own verbs, so this file
 *          never names a system and stays small as the city grows.
 *
 * The rule the busy gate protects: a job, a crime or a fight locks the city
 * until it resolves, except for the four things a locked player may still do
 * (get out of jail, bail a friend, revive, and claim a finished mission).
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var verbs = {};
  var BUSY_OK = { bail: 1, bust: 1, revive: 1, claimMission: 1 };

  function register(name, fn) {
    if (typeof fn !== "function") throw new util.Fail("action " + name + " needs a function");
    verbs[name] = fn;
    return fn;
  }

  function has(name) { return !!verbs[name]; }

  function list() {
    var out = [], k;
    for (k in verbs) if (Object.prototype.hasOwnProperty.call(verbs, k)) out.push(k);
    return out.sort();
  }

  function busy(s) { return (s.busyUntil || 0) > RC.env.now(); }

  /* apply(s, body) -> { ok, ... }
     A refusal is a value, not a thrown error, so a card can print it. A thrown
     Fail is caught and turned into the same shape with its message kept. */
  /* The screen sends a row id in `id`; a system names the same field after
     what it accepts. This is the one place the two names meet. */
  var ID_ALIAS = { enroll: "course", buyProperty: "property" };

  function apply(s, body) {
    var name = body && body.a;
    if (!name) return { ok: false, why: "no-action" };
    if (!has(name)) return { ok: false, why: "unknown-action", action: name };
    var alias = ID_ALIAS[name];
    if (alias && body[alias] === undefined && body.id !== undefined) body[alias] = body.id;
    if (busy(s) && !BUSY_OK[name]) return { ok: false, why: "busy", until: s.busyUntil };

    var out;
    try {
      out = verbs[name](s, body);
    } catch (err) {
      if (err instanceof util.Fail) return { ok: false, why: "refused", message: err.message };
      return { ok: false, why: "error", message: String(err && err.message || err) };
    }
    if (!out) out = {};
    if (out.ok === undefined) out.ok = true;
    if (out.ok) RC.save.save(s);
    out.action = name;
    return out;
  }

  RC.actions = { register: register, has: has, list: list, busy: busy, apply: apply };
})(typeof window !== "undefined" ? window : globalThis);
