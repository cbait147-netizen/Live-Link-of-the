/* M8 - systems/combat.js
 *
 * One swing, start to finish: does it land, where does it land, how much does
 * it hurt, and how long does the other side spend in hospital.
 *
 * Owns:  HIT_PARTS, hitChance, rollHitPart, weaponFactor, armourShare,
 *        armourRating, swing, strike, hospitalMs, hospitalFor.
 * Needs: RC.util, RC.gear.
 * Exposes: RC.combat.
 *
 * Torn numbers, with the page each came from:
 *   - A weapon's damage is a range, and a stronger weapon multiplies the swing
 *     instead of adding a flat block on top of it. Two weapons 40 damage apart
 *     are not almost the same hit.
 *     https://wiki.torn.com/wiki/Weapon
 *   - The figure a weapon lands with is the one this build already used: the
 *     strength times (1 + damage / 50).
 *   - An armour rating is a straight percentage off the incoming damage:
 *     D(armour) = D(no armour) * (1 - rating/100). A 60.00 rating takes 60
 *     percent off. https://wiki.torn.com/wiki/Armor
 *   - M27: the figure applied is the one for the part the swing found. A
 *     caller may hand in cutForPart(part), so a hit to the head reads the
 *     helmet and a hit to the chest reads the body piece, never one blanket
 *     figure for the whole fight. systems/armor.js owns that reading.
 *   - The worn set is capped so a fighter can never become untouchable. Ours:
 *     the cap is 0.60 off, which is the highest rating the wiki lists for a
 *     single piece, so no stack of pieces beats a perfect piece.
 *   - Hospital time grows with the damage taken and is not linear in it.
 *     https://wiki.torn.com/wiki/Hospital
 *
 * Ours, not Torn's, and marked as ours: the hit-part table (a head is 1.75
 * times a chest, a hand 0.35), the 10 percent critical chance, the spread
 * inside a swing, the 0.55 defence factor, and the weapon factor curve below.
 * Torn publishes none of those; they are this city's model, and the plan says
 * so wherever they are named.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: where a swing can land, and what each part is worth. */
  var HIT_PARTS = [
    { part: "head", mult: 1.75, label: "the head" },
    { part: "throat", mult: 1.75, label: "the throat" },
    { part: "heart", mult: 1.75, label: "the heart" },
    { part: "chest", mult: 1, label: "the chest" },
    { part: "stomach", mult: 1, label: "the stomach" },
    { part: "groin", mult: 1, label: "the groin" },
    { part: "arm", mult: 0.5, label: "an arm" },
    { part: "leg", mult: 0.5, label: "a leg" },
    { part: "hand", mult: 0.35, label: "a hand" },
    { part: "foot", mult: 0.35, label: "a foot" }
  ];

  /* Ours: the armour cap, and the defence and spread factors. */
  var ARMOUR_CAP = 0.60;
  var DEFENCE_FACTOR = 0.55;
  var CRIT_CHANCE = 0.10;

  /* Does the swing land. Accuracy is the weapon's, speed is yours, dexterity is
     theirs, and the answer is a share that never falls to nothing. */
  function hitChance(speed, dexterity, accuracy) {
    var mine = speed + (accuracy || 0);
    var theirs = dexterity || 0;
    return util.clamp(0.55 + ((mine - theirs) / Math.max(1, mine + theirs)) * 0.4, 0.2, 0.94);
  }

  /* Which part a swing finds. A critical always finds something vital; the rest
     of the time the chest and the stomach take most of it. */
  function rollHitPart(crit, v) {
    if (crit) return v < 0.5 ? HIT_PARTS[0] : v < 0.8 ? HIT_PARTS[1] : HIT_PARTS[2];
    if (v < 0.37) return HIT_PARTS[3];
    if (v < 0.58) return HIT_PARTS[4];
    if (v < 0.65) return HIT_PARTS[5];
    if (v < 0.78) return HIT_PARTS[6];
    if (v < 0.90) return HIT_PARTS[7];
    if (v < 0.95) return HIT_PARTS[8];
    return HIT_PARTS[9];
  }

  /* Ours: a weapon multiplies the strength behind it instead of adding a flat
     block of damage, so a 50-damage weapon and a 10-damage weapon are not
     almost the same swing. The build reads 50 damage as twice the hands. */
  function weaponFactor(damage) {
    return 1 + (damage || 0) / 50;
  }

  /* Torn reads the rating as a percentage, so this is a straight divide by a
     hundred, held under the cap. */
  function armourShare(rating) {
    return util.clamp((rating || 0) / 100, 0, ARMOUR_CAP);
  }

  /* The armour a fighter is actually wearing: every piece on, its own rolled
     figure, added up and held under the cap. */
  function armourRating(worn, pieces) {
    var total = 0, i, piece, item;
    worn = worn || [];
    for (i = 0; i < worn.length; i++) {
      piece = worn[i];
      if (!piece) continue;
      item = RC.gear.armorById(piece.id);
      if (!item) continue;
      total += RC.gear.gearStat(item, "rating", piece);
    }
    if (pieces) {
      for (i = 0; i < pieces.length; i++) {
        item = RC.gear.armorById(pieces[i]);
        if (item) total += RC.gear.gearStat(item, "rating", null);
      }
    }
    return Math.round(total * 100) / 100;
  }

  /* One swing. `rnd` is injected so a test can fix the dice. */
  function swing(opts) {
    var rnd = opts.rnd || RC.env.rnd;
    var crit = rnd() < CRIT_CHANCE;
    var v = rnd();
    var part = rollHitPart(crit, v);
    var strength = opts.strength || 0;
    var weapon = opts.weaponDamage || 0;

    /* The weapon multiplies the strength behind it. */
    var raw = strength * weaponFactor(weapon);

    /* Ours: the spread inside a swing, then the part, then their defence, and
       only then the armour's percentage off the whole thing. */
    var body = raw * (0.85 + 0.3 * v) * part.mult - (opts.defence || 0) * DEFENCE_FACTOR;
    var cut = typeof opts.cutForPart === "function"
      ? util.clamp(opts.cutForPart(part.part), 0, 1)
      : armourShare(opts.armourPct != null ? opts.armourPct : opts.armourRating);
    var dmg = Math.max(1, Math.round(body * (1 - cut)));

    return {
      dmg: dmg,
      crit: crit,
      part: part.part,
      label: part.label,
      mult: part.mult,
      cut: Math.round(cut * 100),
      armourCut: Math.round(cut * 1000) / 10,
      raw: Math.round(raw)
    };
  }

  /* A full strike: pick the weapon, read its figure, take the armour off, write
     the hit into the log, and hand back what the defender loses. Issue #69
     part 8: a knock-out puts the target in hospital through hospitalFor. */
  function strike(s, target) {
    var eq = (s && s.player && s.player.equipped) || {};
    var weapon = eq.weapon ? RC.gear.weaponById(eq.weapon) : null;
    var piece = eq.weaponPiece || null;
    var dmg = weapon ? RC.gear.gearStat(weapon, "damage", piece) : 0;
    var acc = weapon ? RC.gear.gearStat(weapon, "accuracy", piece) : 0;
    var rating = target && target.armourRating != null ? target.armourRating : 0;
    var out = swing({
      strength: util.stat(s, "strength", RC.env.now()),
      weaponDamage: dmg,
      accuracy: acc,
      defence: target ? target.defence : 0,
      armourRating: rating
    });
    var line = "You swing the " + (weapon ? weapon.name : "fists") + " into " + out.label +
      " for " + out.dmg + (out.crit ? " (critical)." : ".");
    out.line = line;
    if (RC.events && s && s.player) RC.events.append(s, "fight", line, { data: { dmg: out.dmg, part: out.part } });
    if (target) {
      var maxHp = target.maxHp != null ? target.maxHp : (target.hp != null ? target.hp : (target.life != null ? target.life : 0));
      var hp = target.hp != null ? target.hp : (target.life != null ? target.life : maxHp);
      if (maxHp > 0 && hp != null) {
        hp = Math.max(0, hp - out.dmg);
        if (target.hp != null) target.hp = hp; else if (target.life != null) target.life = hp;
        out.hp = hp;
        if (hp <= 0) {
          var stay = hospitalFor(maxHp || out.dmg);
          /* M42: Medical Degree cuts the stay where it is set. */
          stay = Math.round(stay * Math.max(0, 1 + util.bonus(s, "hospital")));
          target.hospitalUntil = RC.env.now() + stay;
          target.status = "hospital";
          out.knockout = true;
          out.hospitalMs = stay;
        }
      }
    }
    return out;
  }

  /* Hospital time for a hit that took `damage` off a fighter, and for a
     beating that took a whole bar. Ours, not Torn's: the curve is logarithmic
     on purpose, because the order of magnitude of the beating is what matters -
     two hundred points is an hour's rest and twenty thousand is the full ten.
     Torn publishes no formula, so the timing is this city's model. */
  var HOSPITAL_FLOOR = 60 * util.MIN, HOSPITAL_CEIL = 10 * 60 * util.MIN, HOSPITAL_STEP = 140;
  function hospitalMs(taken) {
    var top = Math.log(1 + 40000 / HOSPITAL_STEP);
    var part = Math.log(1 + Math.max(0, taken || 0) / HOSPITAL_STEP) / top;
    return Math.round(HOSPITAL_FLOOR + (HOSPITAL_CEIL - HOSPITAL_FLOOR) * util.clamp(part, 0, 1));
  }
  function hospitalFor(damage) {
    return hospitalMs(damage);
  }

  RC.combat = {
    HIT_PARTS: HIT_PARTS,
    ARMOUR_CAP: ARMOUR_CAP,
    DEFENCE_FACTOR: DEFENCE_FACTOR,
    CRIT_CHANCE: CRIT_CHANCE,
    hitChance: hitChance,
    rollHitPart: rollHitPart,
    weaponFactor: weaponFactor,
    armourShare: armourShare,
    armourRating: armourRating,
    swing: swing,
    strike: strike,
    HOSPITAL_FLOOR: HOSPITAL_FLOOR,
    HOSPITAL_CEIL: HOSPITAL_CEIL,
    HOSPITAL_STEP: HOSPITAL_STEP,
    hospitalMs: hospitalMs,
    hospitalFor: hospitalFor
  };
})(typeof window !== "undefined" ? window : globalThis);
