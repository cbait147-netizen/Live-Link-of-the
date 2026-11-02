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

  /* What a thrown temp item is worth, written once because two things read it:
     the stat boxes that show the trade and the fight maths that applies it.
     Your side takes the plus, theirs the minus, always as a fraction of the
     number already there - so a boost is worth the same at level 3 and level
     40, and a marker on the card can never disagree with the hit chance
     underneath it. */
  var TEMP_BUFFS = {
    smoke: {
      label: "Smoke cover", turns: 5,
      me: { speed: 0.1 },
      them: { dexterity: -0.1 }
    }
  };
  /* The grenade itself, not a silhouette of it. */
  var TEMP_ART = { smoke: "/assets/items/smoke-grenade.png" };
  function tempArt(id) {
    var src = TEMP_ART[id];
    return src ? '<img class="rf-item-art" src="' + src + '" alt="">' : "";
  }
  /* Armed counts as in force for the preview: the numbers shown are the ones the
     first swing after the throw will use. */
  function armedBuff(p) { return p && (p.smoke || 0) > 0 ? TEMP_BUFFS.smoke : null; }
  function buffFactor(buff, side, key) {
    var f = buff && buff[side] ? buff[side][key] : 0;
    return 1 + (f || 0);
  }
  /* Just the stat swaps, as fractions, for the card to colour in. */
  function buffMarks(buff, side) {
    var out = {}, src = buff && buff[side], k;
    for (k in src || {}) if (src[k]) out[k] = src[k];
    return out;
  }

  /* The armory's other half: five armour slots, one piece each, worn together.
     The strip gives them five boxes of their own so a fight shows the suit you
     actually built rather than a single line naming the last thing bought. */
  var ARMOUR_ORDER = ["helmet", "chest", "gloves", "boots", "trousers"];
  var ARMOUR_LABEL = { helmet: "Helmet", chest: "Chest", gloves: "Gloves", boots: "Boots", trousers: "Trousers" };

  function gearRank(tierId) {
    for (var i = 0; i < GEAR_TIERS.length; i++) if (GEAR_TIERS[i].id === tierId) return i;
    return 0;
  }
  function pctOf(v) { return (Math.round((v || 0) * 10) / 10) + "%"; }
  function gearArtOf(key) {
    var fn = window.__rift && window.__rift.gearArt;
    return fn ? fn(key) : "";
  }

  /* The armory piece worn in a lane, if any. The three lanes are worn together,
     which is why the slot is read off the piece's kind rather than a single
     "weapon" ring. */
  function laneGear(s, lane) {
    var m = s.merc || {}, eq = m.equipped || {}, gear = m.gear || [], i;
    var serial = eq[lane];
    if (!serial) return null;
    for (i = 0; i < gear.length; i++) {
      if (gear[i].serial !== serial) continue;
      var g = GEAR[gear[i].key];
      if (g && g.slot === "weapon" && g.kind === lane) return { piece: gear[i], gear: g };
    }
    return null;
  }
  /* The shop weapon in the player's hands, and which lane it belongs to. It is
     the one thing that actually deals damage, so it is the one marked as swung. */
  function shopLane(p, lane) {
    var it = ITEMS[p.equipped && p.equipped.weapon];
    if (!it || it.cat !== "weapon") return null;
    if (WEAPON_CLASS[p.equipped.weapon] !== lane) return null;
    return { id: p.equipped.weapon, item: it };
  }

  /* One box per lane: the equipped armory piece with its own picture and its
     stat bonus, else the equipped shop weapon, else nothing at all. `extra`
     names the shop weapon when a lane is wearing both. */
  function laneBox(s, lane) {
    var p = s.player, gear = laneGear(s, lane), shop = shopLane(p, lane);
    if (gear) {
      var g = gear.gear, tier = gearTier(g.tier);
      return {
        slot: lane, label: SLOT_LABEL[lane], icon: SLOT_ICON[lane], kind: "gear",
        name: g.name, note: pctOf(g.strength) + " str \u00b7 " + pctOf(g.speed) + " spd",
        tier: tier.name, color: tier.color, rank: gearRank(g.tier),
        art: gearArtOf(gear.piece.key), filled: true,
        hand: !!shop, extra: shop ? "swings the " + shop.item.name : ""
      };
    }
    if (shop) {
      return {
        slot: lane, label: SLOT_LABEL[lane], icon: SLOT_ICON[lane], kind: "shop",
        name: shop.item.name, note: "DMG " + (shop.item.damage || 0),
        art: "", filled: true, hand: true, extra: ""
      };
    }
    return {
      slot: lane, label: SLOT_LABEL[lane], icon: SLOT_ICON[lane], kind: "",
      name: "Empty", note: "not equipped", art: "", filled: false, hand: false, extra: ""
    };
  }

  /* The fourth box only fills while a temp weapon is actually in force: a
     grenade in the bag is a grenade in the bag, not something already thrown.
     An unused slot draws no picture and no note at all - a grenade silhouette
     in a slot nothing has been used from reads as "smoke already equipped". */
  function tempBox(smoke) {
    var on = smoke.left > 0;
    return {
      slot: "temp", label: "Temporary", icon: on ? "grenade" : "", kind: on ? "temp" : "",
      name: on ? "Smoke Grenade" : "Empty", note: on ? smoke.left + " turns" : "",
      art: on ? tempArt("smoke") : "", filled: on, hand: false, extra: ""
    };
  }

  /* The armory piece worn in an armour slot, if any. */
  function armourGear(s, slot) {
    var m = s.merc || {}, eq = m.equipped || {}, gear = m.gear || [], i;
    var serial = eq[slot];
    if (!serial) return null;
    for (i = 0; i < gear.length; i++) {
      if (gear[i].serial !== serial) continue;
      var g = GEAR[gear[i].key];
      if (g && g.slot === "armor" && g.kind === slot) return { piece: gear[i], gear: g };
    }
    return null;
  }
  /* One compact box per set piece: its own picture and tier glow when worn, the
     bare slot name when not, so five boxes always say what the suit is. */
  function armourBox(s, slot) {
    var found = armourGear(s, slot), label = ARMOUR_LABEL[slot];
    if (found) {
      var g = found.gear, tier = gearTier(g.tier);
      return {
        slot: slot, label: label, icon: "armory", kind: "gear", compact: true,
        name: g.name, note: pctOf(g.defense) + " def \u00b7 " + pctOf(g.dexterity) + " dex",
        tier: tier.name, color: tier.color, rank: gearRank(g.tier),
        art: gearArtOf(found.piece.key), filled: true, hand: false, extra: ""
      };
    }
    return {
      slot: slot, label: label, icon: "armory", kind: "", compact: true,
      name: "Empty", note: "", art: "", filled: false, hand: false, extra: ""
    };
  }
  function armourOf(s) {
    var out = [], i;
    for (i = 0; i < ARMOUR_ORDER.length; i++) out.push(armourBox(s, ARMOUR_ORDER[i]));
    return out;
  }
  function armourEmpty() {
    var out = [], i;
    for (i = 0; i < ARMOUR_ORDER.length; i++) out.push({
      slot: ARMOUR_ORDER[i], label: ARMOUR_LABEL[ARMOUR_ORDER[i]], icon: "armory",
      kind: "", compact: true, name: "Empty", note: "", art: "",
      filled: false, hand: false, extra: ""
    });
    return out;
  }

  function boxesOf(s, smoke) {
    var out = [], i;
    for (i = 0; i < SLOT_ORDER.length; i++) out.push(laneBox(s, SLOT_ORDER[i]));
    out.push(tempBox(smoke));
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
    // A loaded grenade is thrown on your first turn, so the strip shows the
    // numbers that fight will use - boosted on your card, cut on theirs.
    var buff = armedBuff(p);
    var me = four({
      strength: p.battle.strength * (1 + gb.strength),
      defense: p.battle.defense * (1 + gb.defense),
      speed: p.battle.speed * (1 + gb.speed) * buffFactor(buff, "me", "speed"),
      dexterity: p.battle.dexterity * (1 + gb.dexterity)
    });
    var them = four({
      strength: rival.stats.strength, defense: rival.stats.defense,
      speed: rival.stats.speed,
      dexterity: rival.stats.dexterity * buffFactor(buff, "them", "dexterity")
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

    var smoke = { qty: smokeQty, left: smokeLeft, active: smokeLeft > 0 };
    // A rival has one weapon, so only its own lane fills.
    var theirSlots = [], theirLane = WEAPON_CLASS[rival.weapon];
    for (i = 0; i < SLOT_ORDER.length; i++) {
      var on = theirLane === SLOT_ORDER[i] && !!theirs;
      theirSlots.push({
        slot: SLOT_ORDER[i], label: SLOT_LABEL[SLOT_ORDER[i]], icon: SLOT_ICON[SLOT_ORDER[i]],
        kind: on ? "shop" : "", name: on ? theirs.name : "Empty",
        note: on ? "DMG " + (theirs.damage || 0) : "not equipped",
        art: "", filled: on, hand: on, extra: ""
      });
    }
    theirSlots.push({
      slot: "temp", label: "Temporary", icon: "", kind: "",
      name: "Empty", note: "", art: "", filled: false, hand: false, extra: ""
    });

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
        effects: buffMarks(buff, "me"),
        effect: buff ? buff.label : "",
        slots: boxesOf(s, smoke),
        armourSlots: armourOf(s)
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
        effects: buffMarks(buff, "them"),
        effect: buff ? buff.label : "",
        slots: theirSlots,
        armourSlots: armourEmpty()
      }
    };
  }
  /* === end solo attack preview === */
