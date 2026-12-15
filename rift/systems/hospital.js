/* The ward — one place for every hospital figure and the state around it.
   https://wiki.torn.com/wiki/Hospital

   Torn: the page lists the ways into a bed, the four ways out (revive,
   medicine, early discharge, and abroad the ward has no beds at all) and the
   restrictions a patient still lives under. Every number below is the page's
   own:

   - §Revive: a revive costs the reviver 75 energy, 5 less for each Reviver
     upgrade, and never less than 25. Love Juice in Valentine's takes another
     15, to a floor of 10.
   - §Items: the doses and what each one does. A dose adds to the shared
     medical clock, and a patient at 6 hours is refused every dose but Opium
     until the clock falls back under; the faction upgrade lifts that ceiling
     to 9 hours.
   - §Early Discharge: a patient may leave with no medicine and no cooldown
     at all. It closes by itself in a ranked or territory war for outside
     hits; every Elimination hit counts as an inside hit.

   Not published: the life a revive gives back. The page says "a percentage…
   based on the revive skill" and prints no number, so REVIVE.lifePct stays
   null and the page says so instead of inventing one.

   Where the state lives: the stay itself is `player.hospitalUntil`; the time
   a knock-out costs comes from systems/combat.js (hospitalFor); the abroad
   ward is    systems/travel.js (hospitalAbroad, reviveAbroad, useMedicineAbroad,
   sendMedicine); the cell that keeps a patient out of a bed is systems/jail.js
   (its clock is `player.jailUntil`, which systems/crimes.js sets on a critical
   fail); the doses and their clock are systems/items.js. Nothing here writes a second
   copy of any of those.
*/

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn, §Revive. */
  var REVIVE = {
    energy: 75,          /* what a revive costs a reviver */
    perUpgrade: 5,       /* what each Reviver upgrade takes off */
    floor: 25,           /* and the lowest it can reach */
    loveJuice: 15,       /* the Valentine's event takes this much more off */
    loveJuiceFloor: 10,  /* with a floor of its own */
    lifePct: null        /* not published: the life a revive returns */
  };

  /* Torn, §Items: 6 hours of medical clock refuses the next dose, and the
     faction upgrade lifts the ceiling to 9. */
  var MED_CEILING_MIN = 360;
  var MED_CEILING_UPGRADED_MIN = 540;

  /* Torn, §Items: the doses this page offers, with their hospital time, the
     life they return and the clock they add. Neumune is the one dose that
     clears a stay caused by radiation poisoning. */
  var DOSES = [
    { id: "sfak", name: "Small First Aid Kit", hospitalMin: 20, lifePct: 5, cooldownMin: 10 },
    { id: "fak", name: "First Aid Kit", hospitalMin: 40, lifePct: 10, cooldownMin: 15 },
    { id: "morphine", name: "Morphine", hospitalMin: 70, lifePct: 15, cooldownMin: 20 },
    { id: "blood", name: "Blood Bag", hospitalMin: 120, lifePct: 30, cooldownMin: 30 },
    {
      id: "neumune", name: "Neumune Tablet", hospitalMin: 180, lifePct: 0, cooldownMin: 180,
      note: "Cuts 3 hours and clears a radiation stay. The city has no stock row for it yet."
    }
  ];

  /* Torn, §the introduction: the ways a player ends up in a bed. */
  var WAYS_IN = [
    "You lose a fight you started, or a fight that runs past five minutes.",
    "You lose a fight you were attacked in.",
    "You lose a game of Russian Roulette.",
    "A crime or an organized crime fails badly.",
    "Felovax while you are in a cell.",
    "Spin The Wheel lands on a face punch, a kick to the throat or a choke hold.",
    "An addiction past 9 percent catches you in the gym, off the drug cooldown.",
    "A stink bomb, dog poop or toilet paper fails on a player much bigger than you.",
    "A blood bag that does not match, Ipecac Syrup, or an irradiated blood bag.",
    "You are the target of a faction war hit, or of a Dirty Bomb."
  ];

  /* Torn, §Restrictions: what a patient may and may not do. */
  var RESTRICTIONS = [
    "Medicine, drugs and consumables are allowed in a bed.",
    "Boosters, eggs and stat enhancers are not; a radiation stay also bars drugs.",
    "Parcels and supply packs open, but an empty box cannot make a new parcel.",
    "Trades run in full: start, hold, add, remove, reject, accept and cancel.",
    "Money cannot go into the faction vault from a bed."
  ];

  /* ------------------------------------------------------------------ state */

  function nowOf(now) { return now == null ? RC.env.now() : now; }

  function untilOf(s) { return (s.player && s.player.hospitalUntil) || 0; }

  /* The whole hospital side of a save, read once: the stay, the bed's clock,
     the medical clock, the cell that keeps a patient out of the ward, and the
     abroad ward when there is one. */
  function state(s, now) {
    var at = nowOf(now);
    var until = untilOf(s);
    var abroad = null;
    if (RC.travel && RC.travel.hospitalAbroad) {
      abroad = RC.travel.hospitalAbroad(s, at);
    }
    return {
      now: at,
      inHospital: until > at,
      until: until,
      leftMs: until > at ? until - at : 0,
      jailed: !!(RC.jail && RC.jail.inJail ? RC.jail.inJail(s, at) : 0),
      abroad: abroad,
      away: !!(RC.travel && RC.travel.isAway && RC.travel.isAway(s)),
      medicalLeftMs: medicalLeft(s, at),
      medicalReady: medicalReady(s, at)
    };
  }

  /* Ours keeps no cause on the save, so the page names the ways in instead of
     a reason it does not have. */
  function cause() { return null; }

  /* ------------------------------------------------------------- the clocks */

  function medicalLeft(s, now) {
    if (!RC.items || !RC.items.medicalLeft) return 0;
    return RC.items.medicalLeft(s, nowOf(now));
  }

  function medicalReady(s, now) {
    if (!RC.items || !RC.items.medicalReady) return true;
    return RC.items.medicalReady(s, nowOf(now));
  }

  function medicalCeilingMin(s) {
    /* The faction's Fortitude branch carries the lifting row; the save keeps
       no level for it, so the base ceiling is the one the page prints. */
    return MED_CEILING_MIN;
  }

  /* Torn: 75 energy, 5 off each Reviver upgrade, floor 25. The upgrade count
     is the city's own, and no upgrade is bought yet, so the price starts at
     the published base. */
  function reviverLevel(s) {
    var n = Math.round((s.player && s.player.reviver) || 0);
    return n < 0 ? 0 : n;
  }

  function reviveEnergy(s) {
    var cost = REVIVE.energy - REVIVE.perUpgrade * reviverLevel(s);
    return Math.max(REVIVE.floor, cost);
  }

  /* A knock-out's time, from the combat module's own formula. */
  function stayFor(damage) {
    if (!RC.combat || !RC.combat.hospitalFor) return 0;
    return RC.combat.hospitalFor(damage || 0);
  }

  function stayRange() {
    if (!RC.combat) return null;
    return { floorMs: RC.combat.HOSPITAL_FLOOR, ceilMs: RC.combat.HOSPITAL_CEIL };
  }

  /* --------------------------------------------------------------- the doses */

  function doseById(id) {
    for (var i = 0; i < DOSES.length; i++) if (DOSES[i].id === id) return DOSES[i];
    return null;
  }

  function held(s, id) {
    if (!RC.items || !RC.items.invCount) return 0;
    return RC.items.invCount(s, id);
  }

  function doseList(s) {
    return DOSES.map(function (d) {
      return {
        id: d.id, name: d.name, hospitalMin: d.hospitalMin, lifePct: d.lifePct,
        cooldownMin: d.cooldownMin, note: d.note || null, held: held(s, d.id)
      };
    });
  }

  /* The dose verbs are the item module's own rules; this is the same call the
     Items page makes, so a dose can never cut a different time here. */
  function useDose(s, id, now) {
    var dose = doseById(id);
    if (!dose) throw new util.Fail("That is not a dose the ward hands out.");
    if (!RC.items || !RC.items.use) throw new util.Fail("The items module is not loaded.");
    if (!held(s, id)) throw new util.Fail("You are not carrying that dose.");
    return RC.items.use(s, id);
  }

  /* ---------------------------------------------------------------- revive

     Torn, §Revive: a revive is done to somebody in a bed and costs the reviver
     energy, never money. The ward list is the hospital side of the rival rows
     the save already carries (systems/jail.js and the fight layer put a rival
     in a bed by setting status "hospital" and an `until` stamp). */

  function patients(s, now) {
    var at = nowOf(now), out = [];
    (s.rivals || []).forEach(function (r) {
      if (!r || r.status !== "hospital") return;
      if ((r.until || 0) <= at) return;
      out.push({ name: r.name || String(r.id || ""), level: r.level || null, leftMs: (r.until || 0) - at });
    });
    return out;
  }

  function rivalNamed(s, name) {
    var key = String(name || "").trim().toLowerCase(), rows = s.rivals || [], i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i] && String(rows[i].name || "").toLowerCase() === key) return rows[i];
    }
    return null;
  }

  function revivePlayer(s, name, now) {
    var at = nowOf(now);
    var p = s.player || {};
    var who = name == null ? "" : String(name).trim();
    if (!who) throw new util.Fail("Name the player you are reviving.");
    if (who.toLowerCase() === String(p.name || "").toLowerCase()) throw new util.Fail("You cannot revive yourself.");
    var row = rivalNamed(s, who);
    if (!row) throw new util.Fail("There is no such player in the city.");
    if (row.status !== "hospital" || !((row.until || 0) > at)) {
      throw new util.Fail("That player is not in a hospital bed.");
    }
    var cost = reviveEnergy(s);
    if ((p.energy || 0) < cost) throw new util.Fail("A revive costs " + cost + " energy. You have " + Math.round(p.energy || 0) + ".");
    p.energy = Math.round((p.energy || 0) - cost);
    row.status = "ok";
    row.until = 0;
    row.revivedAt = at;
    if (row.hospitalUntil != null) row.hospitalUntil = 0;
    return { ok: true, target: row.name || who, energy: cost, lifePct: REVIVE.lifePct };
  }

  /* -------------------------------------------------------- early discharge */

  /* Torn, §Early Discharge: the patient walks out with no medicine and no
     cooldown. The war lock is not modelled, because the city runs no ranked
     or territory war yet; the page says so. */
  function earlyDischarge(s, now) {
    var at = nowOf(now);
    if (!(untilOf(s) > at)) throw new util.Fail("You are not in a hospital bed.");
    s.player.hospitalUntil = 0;
    return { ok: true, earlyDischarge: true, until: 0 };
  }

  RC.actions.register("hospitalRevive", function (s, body) {
    var who = typeof body === "string" ? body : (body && (body.patient || body.name));
    return revivePlayer(s, who);
  });

  RC.actions.register("hospitalUse", function (s, body) {
    var id = typeof body === "string" ? body : (body && (body.item || body.id));
    return useDose(s, id);
  });

  RC.actions.register("hospitalEarlyDischarge", function (s) { return earlyDischarge(s); });

  RC.hospital = {
    REVIVE: REVIVE,
    MED_CEILING_MIN: MED_CEILING_MIN,
    MED_CEILING_UPGRADED_MIN: MED_CEILING_UPGRADED_MIN,
    DOSES: DOSES,
    WAYS_IN: WAYS_IN,
    RESTRICTIONS: RESTRICTIONS,
    state: state,
    cause: cause,
    medicalLeft: medicalLeft,
    medicalReady: medicalReady,
    medicalCeilingMin: medicalCeilingMin,
    reviverLevel: reviverLevel,
    reviveEnergy: reviveEnergy,
    stayFor: stayFor,
    stayRange: stayRange,
    doseById: doseById,
    doseList: doseList,
    held: held,
    patients: patients,
    revivePlayer: revivePlayer,
    useDose: useDose,
    earlyDischarge: earlyDischarge
  };
})(typeof window !== "undefined" ? window : globalThis);
