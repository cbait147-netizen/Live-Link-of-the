  /* --------------------------------------------------------- solo attack view
     Find Targets hands a fight straight to the call that resolves it, so there
     is nowhere to see who you are about to hit. This returns both sides as
     display data - names, bars, loadout, stats, odds and the reason a fight is
     refused - for the attack screen the UI opens. Each refusal is attributed to
     a side so only that card has to explain itself. */

  /* The attack strip is Torn's: Primary, Secondary, Melee, Temporary. A shop
     weapon only says what it is by its category, so the lanes are declared
     here rather than on every item. */
  var WEAPON_CLASS = {
    rifle: "long", pistol: "short", smg: "short",
    knife: "melee", bat: "melee", chainsaw: "melee"
  };
  var SLOT_LABEL = { long: "Primary", short: "Secondary", melee: "Melee" };
  var SLOT_ICON = { long: "w_long", short: "w_short", melee: "w_melee" };
  var SLOT_ORDER = ["long", "short", "melee"];

  function gearRank(tierId) {
    for (var i = 0; i < GEAR_TIERS.length; i++) if (GEAR_TIERS[i].id === tierId) return i;
    return 0;
  }

  /* What fills the three weapon boxes. The game equips one weapon at a time,
     so a box is filled by what the player owns: armory gear outranks the shop
     rack in its lane, the equipped piece outranks everything, and the shop
     piece with the most damage wins the rest. `hand` marks the one that
     actually swings. */
  function kitOf(s, rivalWeapon) {
    var best = { long: null, short: null, melee: null }, i;
    function offer(cls, cand) {
      if (!cls || !Object.prototype.hasOwnProperty.call(best, cls)) return;
      if (!best[cls] || cand.score > best[cls].score) best[cls] = cand;
    }
    var p = s.player;
    if (!rivalWeapon) {
      var gear = (s.merc && s.merc.gear) || [], eq = (s.merc && s.merc.equipped) || {};
      for (i = 0; i < gear.length; i++) {
        var piece = gear[i], g = GEAR[piece.key];
        if (!g || g.slot !== "weapon") continue;
        var hand = piece.serial === eq.weapon;
        offer(g.kind, {
          name: g.name, note: "premium",
          hand: hand, score: (hand ? 1000 : 0) + 100 + gearRank(g.tier)
        });
      }
      for (i = 0; i < (p.inventory || []).length; i++) {
        var row = p.inventory[i], it = ITEMS[row.id];
        if (!it || it.cat !== "weapon" || !(row.qty > 0)) continue;
        var held = p.equipped.weapon === row.id, dmg = it.damage || 0;
        offer(WEAPON_CLASS[row.id], {
          name: it.name, note: "DMG " + dmg, hand: held,
          score: (held ? 1000 : 0) + dmg
        });
      }
    } else {
      var theirs = ITEMS[rivalWeapon];
      if (theirs) offer(WEAPON_CLASS[rivalWeapon], { name: theirs.name, note: "DMG " + (theirs.damage || 0), hand: true, score: 1 });
    }
    return best;
  }

  function boxesOf(kit, smoke) {
    var out = [], i, cls, w;
    for (i = 0; i < SLOT_ORDER.length; i++) {
      cls = SLOT_ORDER[i];
      w = kit[cls];
      out.push({
        slot: cls, label: SLOT_LABEL[cls], icon: SLOT_ICON[cls],
        name: w ? w.name : "Empty", note: w ? w.note : "",
        filled: !!w, hand: !!(w && w.hand)
      });
    }
    // The box is full while cover is running or a grenade is in the bag, so a
    // popped grenade keeps its count on the strip instead of reading "Empty".
    out.push({
      slot: "temp", label: "Temporary", icon: "grenade",
      name: (smoke.carried || smoke.left > 0) ? "Smoke Grenade" : "Empty",
      note: smoke.left > 0 ? smoke.left + " fights" : (smoke.carried ? "ready" : ""),
      filled: smoke.carried || smoke.left > 0, hand: false,
      action: smoke.carried ? "smoke" : ""
    });
    return out;
  }

  function fightPreview(s, targetId) {
    var p = s.player, rival = null, i;
    for (i = 0; i < (s.rivals || []).length; i++) {
      if (s.rivals[i].id === targetId) rival = s.rivals[i];
    }
    if (!rival) return null;

    var gb = gearBonus(s);
    var mine = ITEMS[p.equipped.weapon] || null;
    var worn = ITEMS[p.equipped.armor] || null;
    var theirs = ITEMS[rival.weapon] || null;
    var smokeLeft = Math.max(0, p.smoke || 0);
    var smokeQty = qtyOf(s, "smoke");
    function four(o) {
      return {
        strength: Math.round(o.strength), defense: Math.round(o.defense),
        speed: Math.round(o.speed), dexterity: Math.round(o.dexterity)
      };
    }
    var me = four({
      strength: p.battle.strength * (1 + gb.strength),
      defense: p.battle.defense * (1 + gb.defense),
      // smoke is already in force on the next attack, so the strip shows the
      // numbers the fight will actually use
      speed: p.battle.speed * (1 + gb.speed) * (smokeLeft > 0 ? 1.1 : 1),
      dexterity: p.battle.dexterity * (1 + gb.dexterity)
    });
    var them = four({
      strength: rival.stats.strength, defense: rival.stats.defense,
      speed: rival.stats.speed,
      dexterity: rival.stats.dexterity * (smokeLeft > 0 ? 0.9 : 1)
    });

    var reason = "", blockSide = "";
    var b = busy(s);
    if (b) { reason = b; blockSide = "me"; }
    else if (p.energy < ATTACK_ENERGY) {
      reason = "An attack costs " + ATTACK_ENERGY + " energy and you have " + Math.floor(p.energy) + ".";
      blockSide = "me";
    } else if (rival.status !== "ok") {
      reason = rival.name + (rival.status === "jail" ? " is in jail for another " : " is in hospital for another ") +
        Math.max(1, Math.ceil(((rival.until || 0) - Date.now()) / MIN)) + " minutes.";
      blockSide = "them";
    }

    var smoke = { carried: smokeQty > 0, qty: smokeQty, left: smokeLeft };
    var mineKit = kitOf(s, null);
    var theirKit = kitOf(s, rival.weapon);

    return {
      cost: ATTACK_ENERGY,
      ready: !reason,
      reason: reason,
      blockSide: blockSide,
      odds: attackChance(s, rival),
      smoke: smoke,
      me: {
        name: p.name || "You", level: p.level,
        hp: Math.max(0, Math.round(p.life)), maxHp: maxLife(s),
        energy: Math.max(0, Math.round(p.energy)), maxEnergy: maxEnergy(s),
        power: me.strength + me.defense + me.speed + me.dexterity,
        weapon: mine ? mine.name : "Bare hands",
        damage: mine ? (mine.damage || 0) : 0,
        armour: worn ? worn.name : "",
        armourValue: worn ? (worn.armor || 0) : 0,
        stats: me,
        bonus: { strength: gb.strength, defense: gb.defense, speed: gb.speed, dexterity: gb.dexterity },
        slots: boxesOf(mineKit, smoke)
      },
      them: {
        id: rival.id, name: rival.name, level: rival.level,
        hp: rival.hp || 110, maxHp: rival.hp || 110,
        energy: 0, maxEnergy: 0,
        power: them.strength + them.defense + them.speed + them.dexterity,
        weapon: theirs ? theirs.name : "Bare hands",
        damage: theirs ? (theirs.damage || 0) : 0,
        armour: "", armourValue: 0,
        cash: rival.cash || 0, holds: rival.holds || 0,
        status: rival.status, until: rival.until || 0,
        stats: them,
        bonus: { strength: 0, defense: 0, speed: 0, dexterity: 0 },
        slots: boxesOf(theirKit, { carried: false, qty: 0, left: 0 })
      }
    };
  }
  /* === end solo attack preview === */
