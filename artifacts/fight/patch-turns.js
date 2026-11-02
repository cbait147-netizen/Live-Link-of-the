/* Turn-based fighting for the attack screen.

   The screen used to post one attack and receive the whole fight as a finished
   log. It now opens a live fight and plays it a round at a time: you click the
   weapon you want to swing, your blow resolves, the target answers, and the
   screen gets the lines and the life totals for that exchange. The instant
   `attack` action is untouched, so anything that resolves a fight in one call
   keeps working.

   A round is your chosen swing and then their reply. The lane you pick is what
   does the work: the armory piece worn in that lane lends its own strength and
   speed to the blow, and the lane holding the shop weapon swings its damage.
   The temp lane throws whatever is loaded from the Items page, which spends the
   turn and covers your next five swings.

   Idempotent. Runs after patch-temp.js. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const FILE = "shim.js";

let src = fs.readFileSync(path.join(ROOT, FILE), "utf8");

const engine = `  /* ------------------------------------------------------- live fight engine

     A fight on the attack screen is a session, not a single call: the screen
     asks for one round at a time so the player can choose the weapon. The
     session lives in memory - it is a stance in a street fight, not something
     to save - and it is settled by the same code the instant fight uses. */

  var fightLive = null;

  function fightHitChance(spd, dex) {
    return clamp(0.55 + ((spd - dex) / Math.max(1, spd + dex)) * 0.4, 0.2, 0.94);
  }

  function fightDamage(str, weapon, def, armour) {
    var raw = str * 1.15 + weapon * 2.2;
    var crit = Math.random() < 0.12;
    var dmg = raw * rnd(0.85, 1.15) * (crit ? 1.6 : 1) - (def * 0.55 + armour * 0.9);
    return { dmg: Math.max(1, Math.round(dmg)), crit: crit };
  }

  /* Every fight ends the same way, whichever mode ran it: the winner takes what
     the loser was carrying, the loser wakes up in a bed. Returns the result the
     screen reports plus the lines that belong in the log. */
  function fightSettle(s, rival, myHp, myMaxHp, theirHp, theirMaxHp) {
    var p = s.player;
    var win = theirHp <= 0 || (myHp > 0 && myHp / myMaxHp > theirHp / theirMaxHp);
    var lines = [];
    if (win) {
      var mug = Math.round(rival.cash * rnd(0.1, 0.25));
      if (mug < 1) mug = 0;
      rival.cash = Math.max(0, rival.cash - mug);
      if (rival.holds > 0) rival.holds = Math.max(0, rival.holds - mug);
      p.cash += mug;
      var xp = Math.round((30 + rival.level * 8) * (1 + bonus(s, "xp")));
      p.xp += xp;
      p.stats.won += 1;
      p.stats.mugs += 1;
      // A piece that has been carried through fights is worth more back at
      // the agency than one that sat in the locker. Use is the only thing
      // that grows its value, so parking gear earns nothing.
      gearService(s, 1);
      missionAdd(s, "won", 1);
      var respect = 0;
      if (p.faction) {
        var now = Date.now();
        p.chain = p.chainUntil > now ? p.chain + 1 : 1;
        p.chainUntil = now + 5 * MIN;
        respect = Math.max(1, Math.round(rival.level / 2 + p.chain));
        p.respect += respect;
      }
      var loot = null;
      if (Math.random() < 0.14) {
        loot = rival.weapon && ITEMS[rival.weapon] ? rival.weapon : "knife";
        giveItem(s, loot, 1);
      }
      rival.status = "hospital";
      rival.until = Date.now() + irnd(3, 10) * MIN;
      p.life = Math.max(1, Math.round(myHp));
      lines.push("You win. " + fmt(mug) + " taken.");
      logEvent(s, "fight", "You beat " + rival.name + " and mugged " + fmt(mug) + ".");
      checkLevel(s);
      checkAwards(s);
      return { win: true, rival: rival.name, cash: mug, xp: xp, respect: respect,
        hospitalMs: 0, item: loot, lines: lines };
    }

    var hospitalMs = Math.round(clamp(45000 + (1 - Math.max(0, myHp) / myMaxHp) * (4 + s.player.level) * MIN, 45000, 15 * MIN));
    p.hospitalUntil = Date.now() + hospitalMs;
    p.life = 0;
    p.stats.lost += 1;
    p.chain = 0;
    var dropped = Math.round(p.cash * FIGHT_MUG_PCT);
    if (dropped < 1) dropped = 0;
    if (dropped > 0) {
      // The winner actually pockets it, so it shows up in what they are
      // carrying and you can win it back by beating them.
      p.cash = Math.max(0, p.cash - dropped);
      rival.cash += dropped;
      rival.holds = (rival.holds || 0) + dropped;
    }
    lines.push(dropped
      ? rival.name + " puts you down and takes " + fmt(dropped) + " from your pocket."
      : rival.name + " puts you down.");
    logEvent(s, "bad", rival.name + " beat you" +
      (dropped ? " and mugged " + fmt(dropped) + " off you" : "") +
      ". Hospital for " + Math.round(hospitalMs / MIN) + " minutes.");
    checkAwards(s);
    return { win: false, rival: rival.name, cash: 0, mugged: dropped, xp: 0, respect: 0,
      hospitalMs: hospitalMs, item: null, lines: lines };
  }

  /* What the player can swing, lane by lane. The armory piece worn in a lane
     lends that lane its own strength and speed; the lane holding the shop weapon
     swings its damage. The temp lane holds whatever the Items page loaded. */
  function fightLanes(s) {
    var p = s.player, gb = gearBonus(s), hand = ITEMS[p.equipped.weapon] || null;
    var handLane = hand && hand.cat === "weapon" ? WEAPON_CLASS[hand.id] || "" : "";
    var out = [], i;
    for (i = 0; i < SLOT_ORDER.length; i++) {
      var lane = SLOT_ORDER[i], found = laneGear(s, lane), holds = !!hand && lane === handLane;
      var strength = p.battle.strength * (1 + gb.strength);
      var speed = p.battle.speed * (1 + gb.speed);
      var name = holds ? hand.name : found ? found.gear.name : "Empty";
      if (found) {
        strength *= 1 + (found.gear.strength || 0) / 100;
        speed *= 1 + (found.gear.speed || 0) / 100;
      }
      out.push({
        lane: lane, label: SLOT_LABEL[lane], name: name,
        damage: holds ? (hand.damage || 0) : 0,
        strength: strength, speed: speed,
        ready: !!(found || holds), throw: false
      });
    }
    out.push({
      lane: "temp", label: "Temporary",
      name: (p.smoke || 0) > 0 ? ITEMS.smoke.name : "Empty",
      damage: 0, strength: 0, speed: 0,
      ready: (p.smoke || 0) > 0, throw: true
    });
    return out;
  }

  function fightRivalOf(s) {
    if (!fightLive) return null;
    for (var i = 0; i < s.rivals.length; i++) {
      if (s.rivals[i].id === fightLive.rivalId) return s.rivals[i];
    }
    return null;
  }

  /* Every line carries the life totals it leaves behind, exactly like the instant
     fight's trace, so the screen walks the bars down with the log. */
  function fightSay(line) {
    fightLive.lines.push(line);
    fightLive.trace.push({
      you: Math.max(0, Math.round(fightLive.hp)),
      them: Math.max(0, Math.round(fightLive.theirHp))
    });
  }

  /* The stat trade travels with every view so the cards can colour it in: the
     cover is spent a swing at a time, and the green has to leave with it. */
  function fightBuff(s, cover) {
    // Cover is the whole condition: while it is spent down to nothing there is no
    // smoke on the street, whether or not another grenade is sitting in the slot.
    return cover > 0 ? TEMP_BUFFS.smoke : null;
  }

  function fightView(s, result) {
    var take = {
      lines: fightLive.lines.splice(0, fightLive.lines.length),
      trace: fightLive.trace.splice(0, fightLive.trace.length)
    };
    var buff = fightBuff(s, fightLive.cover);
    return {
      rivalId: fightLive.rivalId, round: fightLive.round,
      hp: Math.max(0, Math.round(fightLive.hp)), maxHp: fightLive.maxHp,
      theirHp: Math.max(0, Math.round(fightLive.theirHp)), theirMaxHp: fightLive.theirMaxHp,
      cover: fightLive.cover, lanes: fightLanes(s),
      effects: { me: buffMarks(buff, "me"), them: buffMarks(buff, "them") },
      effect: buff ? buff.label : "",
      over: !!result, result: result || null,
      lines: take.lines, trace: take.trace
    };
  }

  function fightBegin(s, targetId) {
    // A fight still on the screen is walked away from, not resumed: the energy
    // for it has already been spent, and nothing is owed either way.
    fightLive = null;
    var b = busy(s);
    if (b) fail(b);
    if (inJail(s) || inHospital(s)) fail("You cannot fight right now.");
    var p = s.player;
    if (p.energy < ATTACK_ENERGY) fail("Attacks cost " + ATTACK_ENERGY + " energy.");
    var rival = null, i;
    for (i = 0; i < s.rivals.length; i++) if (s.rivals[i].id === targetId) rival = s.rivals[i];
    if (!rival) fail("That target is gone. Refresh the list.");
    if (rival.status !== "ok") fail("They are not on the street right now.");
    var lanes = fightLanes(s), swingable = false;
    for (i = 0; i < lanes.length; i++) if (lanes[i].ready && !lanes[i].throw) swingable = true;
    if (!swingable) fail("You have nothing to swing. Equip a weapon or an armory piece first.");

    p.energy -= ATTACK_ENERGY;
    p.stats.attacks += 1;
    fightLive = {
      rivalId: rival.id, round: 0, cover: 0,
      hp: p.life, maxHp: maxLife(s),
      theirHp: rival.hp || 110, theirMaxHp: rival.hp || 110,
      lines: [], trace: []
    };
    fightSay("You square up with " + rival.name + ".");
    return fightView(s);
  }

  function fightTakeTurn(s, laneId) {
    if (!fightLive) fail("No fight is running.");
    var rival = fightRivalOf(s);
    if (!rival) { fightLive = null; fail("That target is gone."); }
    var p = s.player, gb = gearBonus(s), i;
    var pDex = p.battle.dexterity * (1 + gb.dexterity);
    var pDef = p.battle.defense * (1 + gb.defense);
    var armour = ITEMS[p.equipped.armor] || { armor: 0 };
    var theirWeapon = ITEMS[rival.weapon] || { damage: 0 };
    var lanes = fightLanes(s), lane = null;
    for (i = 0; i < lanes.length; i++) if (lanes[i].lane === laneId) lane = lanes[i];
    if (!lane || !lane.ready) fail("That lane is empty.");

    fightLive.round++;
    if (lane.throw) {
      // Throwing spends the turn: the grenade is the move, not a bonus on top
      // of one, and it covers the swings that follow.
      p.smoke = 0;
      fightLive.cover = SMOKE_TURNS;
      fightSay("You pull the pin and throw the " + lane.name + ". " + rival.name + " loses sight of you.");
    } else {
      // The temp item's trade, from the table the cards read: your lane swings
      // faster and their guard is slower for as long as the cover holds.
      var haze = fightLive.cover > 0 ? TEMP_BUFFS.smoke : null;
      if (haze) fightLive.cover--;
      if (Math.random() < fightHitChance(lane.speed * buffFactor(haze, "me", "speed"),
          rival.stats.dexterity * buffFactor(haze, "them", "dexterity"))) {
        var d = fightDamage(lane.strength, lane.damage, rival.stats.defense, 0);
        fightLive.theirHp -= d.dmg;
        fightSay("You swing the " + lane.name + " at " + rival.name + " for " + d.dmg +
          (d.crit ? " (critical)" : "") + ".");
      } else {
        fightSay("You swing the " + lane.name + " and miss " + rival.name + ".");
      }
    }

    if (fightLive.theirHp > 0) {
      var t = fightDamage(rival.stats.strength, theirWeapon.damage || 0, pDef, armour.armor || 0);
      if (Math.random() < fightHitChance(rival.stats.speed, pDex)) {
        fightLive.hp -= t.dmg;
        fightSay(rival.name + " hits you for " + t.dmg + (t.crit ? " (critical)" : "") + ".");
      } else {
        fightSay(rival.name + " misses you.");
      }
    }

    var over = fightLive.theirHp <= 0 || fightLive.hp <= 0 || fightLive.round >= 24;
    if (!over) return fightView(s);

    var outcome = fightSettle(s, rival, fightLive.hp, fightLive.maxHp, fightLive.theirHp, fightLive.theirMaxHp);
    for (i = 0; i < outcome.lines.length; i++) fightSay(outcome.lines[i]);
    delete outcome.lines;
    var view = fightView(s, outcome);
    fightLive = null;
    return view;
  }

`;

// 1. the engine, before the action table. Re-running replaces the region, so
//    editing the engine above is enough to get it into the game layer.
const banner = "  /* ------------------------------------------------------------------ actions */\n  var ACTIONS = {\n";
const engineStart = "  /* ------------------------------------------------------- live fight engine";
const at = src.indexOf(banner);
if (at < 0) throw new Error("actions banner missing");
const from = src.indexOf(engineStart);
if (from >= 0 && from < at) {
  src = src.slice(0, from) + engine + src.slice(at);
} else {
  src = src.slice(0, at) + engine + src.slice(at);
}

// 2. the two actions the screen calls
if (src.indexOf("fightStart: function (s, a)") < 0) {
  const anchor = "    attack: function (s, a) {\n";
  const at = src.indexOf(anchor);
  if (at < 0) throw new Error("attack anchor missing");
  src = src.slice(0, at) +
    "    /* The attack screen's live fight: open it, then play it a round at a time. */\n" +
    "    fightStart: function (s, a) { return fightBegin(s, a.targetId); },\n" +
    "    fightTurn: function (s, a) { return fightTakeTurn(s, a.lane); },\n\n" +
    src.slice(at);
}

// 3. the instant fight hands its ending to the shared settler
if (src.indexOf("var outcome = fightSettle(s, rival, myHp") < 0) {
  const fromMark = "      var win = theirHp <= 0 || (myHp > 0 && myHp / myMaxHp > theirHp / theirMaxHp);\n";
  const toMark = "      return { win: false, rival: rival.name, cash: 0, mugged: dropped, xp: 0, respect: 0, hospitalMs: hospitalMs, item: null, log: log.slice(-40), hp: hpAt.slice(-40) };\n";
  const from = src.indexOf(fromMark);
  if (from < 0) throw new Error("win line missing");
  const to = src.indexOf(toMark, from);
  if (to < 0) throw new Error("loss return missing");
  src = src.slice(0, from) +
    "      var outcome = fightSettle(s, rival, myHp, myMaxHp, theirHp, theirMaxHp);\n" +
    "      for (var q = 0; q < outcome.lines.length; q++) note(outcome.lines[q]);\n" +
    "      delete outcome.lines;\n" +
    "      outcome.log = log.slice(-40);\n" +
    "      outcome.hp = hpAt.slice(-40);\n" +
    "      return outcome;\n" +
    src.slice(to + toMark.length);
}

// 4. the instant fight applies the same trade, from the same numbers, so a
//    grenade is worth the same whether the fight is played or resolved in one go
if (src.indexOf("var hazeBuff = haze ? TEMP_BUFFS.smoke : null;") < 0) {
  const firstFrom = "      var iGoFirst = (pSpd * (opening ? 1.1 : 1)) + pDex >= theirSpd + (theirDex * (opening ? 0.9 : 1));\n";
  const firstTo =
    "      var buff = opening ? TEMP_BUFFS.smoke : null;\n" +
    "      var iGoFirst = (pSpd * buffFactor(buff, \"me\", \"speed\")) + pDex >=\n" +
    "        theirSpd + (theirDex * buffFactor(buff, \"them\", \"dexterity\"));\n";
  if (src.indexOf(firstFrom) < 0) throw new Error("opening order line missing");
  src = src.replace(firstFrom, firstTo);

  const swingFrom = "            if (Math.random() < hitChance(pSpd * (haze ? 1.1 : 1), theirDex * (haze ? 0.9 : 1))) {\n";
  const swingTo =
    "            var hazeBuff = haze ? TEMP_BUFFS.smoke : null;\n" +
    "            if (Math.random() < hitChance(pSpd * buffFactor(hazeBuff, \"me\", \"speed\"),\n" +
    "                theirDex * buffFactor(hazeBuff, \"them\", \"dexterity\"))) {\n";
  if (src.indexOf(swingFrom) < 0) throw new Error("instant swing line missing");
  src = src.replace(swingFrom, swingTo);
}

fs.writeFileSync(path.join(ROOT, FILE), src);
console.log({
  bytes: src.length,
  engines: (src.match(/function fightBegin\(/g) || []).length,
  actions: (src.match(/fightTurn: function/g) || []).length,
  settled: (src.match(/var outcome = fightSettle\(/g) || []).length
});
