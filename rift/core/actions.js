/* M4 - core/actions.js
 *
 * The one door every button in the city knocks on. A screen never calls a
 * system directly: it posts { a: "train" } and reads the answer, so the
 * hospital gate, a save and a refusal all happen in one place.
 *
 * Owns:  register, has, list, hospitalBlocked, apply.
 * Needs: RC.util, RC.env, RC.save.
 * Exposes: RC.actions. Each system registers its own verbs, so this file
 *          never names a system and stays small as the city grows.
 *
 * The hospital rule (issue #64, Torn's list; issue #69 part 8): while
 * player.hospitalUntil is in the future Bank, Points Market, Properties, Job,
 * Museum, Gym and Bazaar refuse with "This area is unavailable while you're in
 * hospital.", and Racing and the Travel Agency refuse with "This page is not
 * available while in hospital.". Casino has no verbs left after #65. Items,
 * Item Market, Education, Newspaper and the Hospital list stay open. There is
 * no busy gate: this build has no persistent live fight or timed job/crime
 * state to lock the city with, so the dead gate and its exception list were
 * removed issue #64.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var verbs = {};

  var HOSPITAL_MESSAGE = "This area is unavailable while you're in hospital.";
  var HOSPITAL_PAGE_MESSAGE = "This page is not available while in hospital.";
  var HOSPITAL_AREAS = {
    gym: ["train", "trainMax", "buyGym"],
    bank: ["bankDeposit", "bankWithdraw", "bankTransfer", "bankInvest", "bankDivest"],
    pointsMarket: ["pointsPost", "pointsFill", "pointsCancel"],
    properties: ["buyProperty", "sellProperty", "moveIn", "rentOffer", "rentAccept",
      "rentFromBot", "rentToBot", "rentCancel"],
    job: ["interview", "jobInterview", "takeJob", "quitJob", "promote", "jobSpecial"],
    museum: ["museumExchange", "museumSet"],
    racing: ["raceLicense", "buyRacingLicense", "raceBuyCar", "raceNameCar", "raceEnlist",
      "raceUnenlist", "raceTune", "raceStartOfficial", "raceResolve", "raceStartCustom",
      "raceJoinCustom", "raceStartCustomRun", "raceWithdrawCustom", "raceCancelCustom",
      "raceClaimCheque", "raceBuyPoints", "raceRandomCar", "race"],
    travelAgency: ["fly", "travelReturn", "buyBusinessTicket", "setPilot"]
  };
  var HOSPITAL_BLOCKED = {};
  Object.keys(HOSPITAL_AREAS).forEach(function (area) {
    HOSPITAL_AREAS[area].forEach(function (name) { HOSPITAL_BLOCKED[name] = area; });
  });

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

  /* Returns Torn's sentence when the action belongs to a closed area and the
     player is still in hospital, otherwise null. */
  function hospitalBlocked(s, name) {
    var area = HOSPITAL_BLOCKED[name];
    if (!area || !s || !s.player) return null;
    if (!((s.player.hospitalUntil || 0) > RC.env.now())) return null;
    return area === "racing" || area === "travelAgency" ? HOSPITAL_PAGE_MESSAGE : HOSPITAL_MESSAGE;
  }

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
    var blocked = hospitalBlocked(s, name);
    if (blocked) return { ok: false, why: "hospital", message: blocked };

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

  RC.actions = { register: register, has: has, list: list, hospitalBlocked: hospitalBlocked,
    HOSPITAL_MESSAGE: HOSPITAL_MESSAGE, HOSPITAL_PAGE_MESSAGE: HOSPITAL_PAGE_MESSAGE,
    HOSPITAL_AREAS: HOSPITAL_AREAS, apply: apply };
})(typeof window !== "undefined" ? window : globalThis);
