/* M19 - systems/faction.js
 *
 * Respect, the chain, the four upgrade ladders and the territory blocks.
 *
 * Owns:  UPGRADES, BONUS_HITS, CHAIN_WINDOW_MS, CHAIN_COOLDOWN_PER_HIT_MS,
 *        MUG, RETALIATION, WAR, OVERSEAS, FAIR_FIGHT_MIN, FAIR_FIGHT_MAX,
 *        respectOf, addRespect, baseRespect, chainScale, groupMultiplier,
 *        hitRespect, bonusAt, chainCooldownMs, chainHit, loseRespect, maxChain,
 *        buyUpgrade, memberCap, rankOf, canRaid, factionsInGame, factionCreate,
 *        factionApply, factionAccept, factionDecline, factionWithdraw,
 *        factionLeave, factionDelete, territoryDay, transferLeadership,
 *        collapse, dayTick, territoriesHeld, and the faction actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.faction.
 *
 * Torn numbers, with the page they came from:
 *   - The armory ladder and its respect costs, from Weapon Armory at 1,000 up.
 *   - The chaining ladder: Chaining I to XIII, max chain size 10, 25, 50, 100,
 *     250, 500, 1,000, 2,500, 5,000, 10,000, 25,000, 50,000 and 100,000, each
 *     with its respect cost and the challenge that unlocks it.
 *   - The member capacity ladder: 10, 15, 20, 25, 30.
 *   - The territory capacity ladder: 1 to 5 blocks, each with its respect cost
 *     and the challenge.
 *   - The first 10 hits must land inside five minutes, and every hit after that
 *     must land inside five minutes of the one before it.
 *   - Base respect is (1/198) x + (197/198), where x is the target's level,
 *     rounded to two decimal places.
 *   - The chain scale is 0.25 x Log10(hit) + 0.75. It applies from hit 11 and
 *     not to a bonus hit.
 *   - The attacking multipliers: mug 0.75, retaliation 1.5, war 2, overseas
 *     1.25, a group attack 1.5 - 0.25 x 0.5^(n-1) for n extra attackers, and a
 *     fair fight from 1 to 3.
 *   - The 13 bonus hits pay 10, 20, 40, 80, 160, 320, 640, 1280, 2560, 5120,
 *     10240, 20480 and 40960 respect, at hits 10, 25, 50, 100, 250, 500,
 *     1,000, 2,500, 5,000, 10,000, 25,000, 50,000 and 100,000. A bonus hit
 *     takes no chain scale and no weapon bonus.
 *   - A broken chain cools down at 6 seconds for every hit in it, and a hit
 *     during the cooldown does not shorten it or touch the cooling chain.
 *   - A faction loses 25% of the respect an attacker gained when the attacker
 *     hits one of its members.
 *   - A faction costs 1,000 for every faction already in the game, opens with
 *     5,000 respect, and seats 5 members before the capacity ladder.
 *   - A pending application lasts 72 hours, a new member is a Recruit for 72
 *     hours and then takes the faction's default rank, and a refused or
 *     withdrawn application blocks a new one for 72 hours.
 *   - A faction seats 5 members, then 10, 15, 20, 25, 30, 40, 50, 65, 80 and
 *     100 down the capacity ladder.
 *   - A leader who is away for 30 days passes the leadership to the co-leader,
 *     else to the longest-active member of the last 24 hours.
 *   - A faction needs 10 members to declare a raid, attack or claim a
 *     territory.
 *   - A faction at zero respect is destroyed and its members are removed.
 *   - The leader cannot leave until the faction is deleted, and a faction over
 *     100,000 respect or with a non-empty vault cannot be deleted.
 *   Source: https://wiki.torn.com/wiki/Chain and
 *           https://wiki.torn.com/wiki/Faction
 *
 * Ours, not Torn's:
 *   - The order the multipliers are applied in: base respect, chain scale,
 *     mug, war, group, retaliation, fair fight, overseas. The page does not
 *     publish the order. The result is rounded to two decimal places at the
 *     end, and a respect total is kept to two decimal places.
 *   - The fair fight value is an input. The page prints its formula as an
 *     image, so hitRespect takes 1 to 3 from the caller and clamps it.
 *   - A hit made while the chain cools pays as a single hit at chain scale 1
 *     and does not start a new chain. The page does not say.
 *   - A hit over the chain cap keeps the chain at the cap, pays the hit
 *     respect at the cap's scale, and does not pay a bonus a second time. The
 *     page does not say what happens over the cap.
 *   - A hit that takes the chain to its cap completes the chain. The hit pays
 *     its own respect, and its bonus if the cap is a bonus hit. The chain then
 *     drops to zero and cools for 6 seconds a hit, the same as a break. The
 *     page says the chain ends at its maximum size and gives no order for the
 *     payment and the cooldown.
 *   - The respect a faction loses is rounded down to a whole point.
 *   - The chain cooldown sits in s.faction.cooldownUntil as a timestamp.
 *   - A held territory pays 3 respect a day, paid once at 18:00 UTC with the
 *     day's report. Torn says the payment is daily and per territory, by the
 *     territory's own stats, and prints no figure; 3 is ours. The count is the
 *     territories actually held, not the licence cap. What a challenge is
 *     worth is not modeled.
 *   - The city holds no rival factions, so the creation price counts the
 *     factions in s.factions and starts at zero.
 *   - The city has one player, so a member's leave is applied by member id,
 *     and is refused for the leader.
 *   - The city keeps one activity stamp per member, so "the longest active in
 *     the last 24 hours" is read as the member whose stamp is the earliest one
 *     still inside the window. The old leader drops to the default rank; the
 *     page does not say what happens to it.
 *   - Leadership transfer and the territory payment run in the 18:00 tick.
 *   - Not modeled yet, out of M19's scope: the five Organized Crime tiers, and
 *     six of the eight special branches.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var CHAIN_WINDOW_MS = 5 * util.MIN;
  var CHAIN_COOLDOWN_PER_HIT_MS = 6 * 1000;
  var CHAIN_SCALE_FROM = 11;

  /* Torn: the attacking multipliers, and the fair fight range. */
  var MUG = 0.75;
  var RETALIATION = 1.5;
  var WAR = 2;
  var OVERSEAS = 1.25;
  var FAIR_FIGHT_MIN = 1;
  var FAIR_FIGHT_MAX = 3;

  /* Torn: the 13 bonus hits. The cooldown is the 6 seconds a hit of that chain
     takes to cool once the chain breaks. */
  var BONUS_HITS = [
    { hit: 10, respect: 10, cooldownMs: 60 * 1000 },
    { hit: 25, respect: 20, cooldownMs: 150 * 1000 },
    { hit: 50, respect: 40, cooldownMs: 5 * util.MIN },
    { hit: 100, respect: 80, cooldownMs: 10 * util.MIN },
    { hit: 250, respect: 160, cooldownMs: 25 * util.MIN },
    { hit: 500, respect: 320, cooldownMs: 50 * util.MIN },
    { hit: 1000, respect: 640, cooldownMs: 100 * util.MIN },
    { hit: 2500, respect: 1280, cooldownMs: 250 * util.MIN },
    { hit: 5000, respect: 2560, cooldownMs: 500 * util.MIN },
    { hit: 10000, respect: 5120, cooldownMs: 1000 * util.MIN },
    { hit: 25000, respect: 10240, cooldownMs: 2500 * util.MIN },
    { hit: 50000, respect: 20480, cooldownMs: 5000 * util.MIN },
    { hit: 100000, respect: 40960, cooldownMs: 10000 * util.MIN }
  ];

  /* Torn: the faction day turns at about 18:00 TCT, like the company day. */
  var REPORT_DAY_HOUR = 18;
  /* Ours: a held territory pays this a day. Torn says daily and per territory
     and prints no figure. */
  var RESPECT_PER_TERRITORY_DAY = 3;

  /* Torn: a faction costs 1,000 for every faction already in the game, opens
     with 5,000 respect and seats 5 members. */
  var CREATE_BASE = 1000;
  var STARTING_RESPECT = 5000;
  var BASE_MEMBER_CAP = 5;

  /* Torn: ten pending applications at most, each one 72 hours, a Recruit for
     72 hours, and a 72-hour wait after a refusal or a withdrawal. */
  var APPLY_CAP = 10;
  var APPLY_MS = 72 * util.HOUR;
  var RECRUIT_MS = 72 * util.HOUR;

  /* Torn: the leader who is away 30 days hands over, and 10 members are needed
     to raid, attack or claim a territory. */
  var LEADER_IDLE_MS = 30 * util.DAY;
  var ACTIVE_WINDOW_MS = 24 * util.HOUR;
  var MIN_RAID_MEMBERS = 10;
  var DELETE_RESPECT_CAP = 100000;

  var RANKS = { LEADER: "Leader", CO_LEADER: "Co-Leader", RECRUIT: "Recruit", MEMBER: "Member" };

  var UPGRADES = {
    armory: [
      { id: 'weapon_armory', name: 'Weapon Armory', value: 1000, respect: 1000, challenge: 'N/A' },
      { id: 'armor_armory', name: 'Armor Armory', value: 1412, respect: 1412, challenge: 'N/A' },
      { id: 'temporary_armory', name: 'Temporary Armory', value: 2173, respect: 2173, challenge: 'N/A' },
      { id: 'medical_armory', name: 'Medical Armory', value: 3067, respect: 3067, challenge: 'N/A' },
      { id: 'drug_armory', name: 'Drug Armory', value: 6662, respect: 6662, challenge: 'N/A' },
      { id: 'booster_armory', name: 'Booster Armory', value: 10251, respect: 10251, challenge: 'N/A' },
      { id: 'point_storage', name: 'Point Storage', value: 22265, respect: 22265, challenge: 'N/A' },
      { id: 'utility_armory', name: 'Utility Armory', value: 15773, respect: 15773, challenge: 'N/A' },
      { id: 'consumable_armory', name: 'Consumable Armory', value: 4719, respect: 4719, challenge: 'N/A' },
      { id: 'laboratory', name: 'Laboratory', value: 105027, respect: 105027, challenge: 'Acquire 25 faction members' }
    ],
    chaining: [
      { id: 'chaining_i', name: 'Chaining I', value: 10, respect: 1412, challenge: 'N/A' },
      { id: 'chaining_ii', name: 'Chaining II', value: 25, respect: 2173, challenge: 'Achieve a chain of 10' },
      { id: 'chaining_iii', name: 'Chaining III', value: 50, respect: 3067, challenge: 'Achieve a chain of 25' },
      { id: 'chaining_iv', name: 'Chaining IV', value: 100, respect: 4719, challenge: 'Achieve a chain of 50' },
      { id: 'chaining_v', name: 'Chaining V', value: 250, respect: 6662, challenge: 'Achieve a chain of 100' },
      { id: 'chaining_vi', name: 'Chaining VI', value: 500, respect: 10251, challenge: 'Achieve a chain of 250' },
      { id: 'chaining_vii', name: 'Chaining VII', value: 1000, respect: 15773, challenge: 'Achieve a chain of 500' },
      { id: 'chaining_viii', name: 'Chaining VIII', value: 2500, respect: 22265, challenge: 'Achieve a chain of 1,000' },
      { id: 'chaining_ix', name: 'Chaining IX', value: 5000, respect: 34258, challenge: 'Achieve a chain of 2,500' },
      { id: 'chaining_x', name: 'Chaining X', value: 10000, respect: 48358, challenge: 'Achieve a chain of 5,000' },
      { id: 'chaining_xi', name: 'Chaining XI', value: 25000, respect: 74404, challenge: 'Achieve a chain of 10,000' },
      { id: 'chaining_xii', name: 'Chaining XII', value: 50000, respect: 105027, challenge: 'Achieve a chain of 25,000' },
      { id: 'chaining_xiii', name: 'Chaining XIII', value: 100000, respect: 161596, challenge: 'Achieve a chain of 50,000' }
    ],
    capacity: [
      { id: 'i', name: 'I', value: 10, respect: 1000, challenge: 'N/A' },
      { id: 'ii', name: 'II', value: 15, respect: 1412, challenge: 'N/A' },
      { id: 'iii', name: 'III', value: 20, respect: 2173, challenge: 'Achieve a faction age of 10 days' },
      { id: 'iv', name: 'IV', value: 25, respect: 3067, challenge: 'Achieve a faction age of 20 days' },
      { id: 'v', name: 'V', value: 30, respect: 4719, challenge: 'Achieve a faction age of 30 days' },
      { id: 'vi', name: 'VI', value: 40, respect: 6662, challenge: 'Achieve a faction age of 40 days' },
      { id: 'vii', name: 'VII', value: 50, respect: 10251, challenge: 'Achieve a faction age of 50 days' },
      { id: 'viii', name: 'VIII', value: 65, respect: 15773, challenge: 'Achieve a faction age of 75 days' },
      { id: 'ix', name: 'IX', value: 80, respect: 22265, challenge: 'Achieve a faction age of 100 days' },
      { id: 'x', name: 'X', value: 100, respect: 34258, challenge: 'Achieve a faction age of 150 days' }
    ],
    territory: [
      { id: 'territory_i', name: 'Territory I', value: 1, respect: 1295, challenge: 'N/A' },
      { id: 'territory_ii', name: 'Territory II', value: 2, respect: 1678, challenge: 'Hold 1 territory for 3 days' },
      { id: 'territory_iii', name: 'Territory III', value: 3, respect: 2173, challenge: 'Hold 2 territories for 3 days' },
      { id: 'territory_iv', name: 'Territory IV', value: 4, respect: 3067, challenge: 'Hold 3 territories for 3 days' },
      { id: 'territory_v', name: 'Territory V', value: 5, respect: 3972, challenge: 'Hold 4 territories for 3 days' },
      { id: 'territory_vi', name: 'Territory VI', value: 6, respect: 5144, challenge: 'Hold 5 territories for 3 days' },
      { id: 'territory_vii', name: 'Territory VII', value: 7, respect: 6662, challenge: 'Hold 6 territories for 3 days' },
      { id: 'territory_viii', name: 'Territory VIII', value: 8, respect: 8628, challenge: 'Hold 7 territories for 3 days' },
      { id: 'territory_ix', name: 'Territory IX', value: 9, respect: 12180, challenge: 'Hold 8 territories for 3 days' },
      { id: 'territory_x', name: 'Territory X', value: 10, respect: 15773, challenge: 'Hold 9 territories for 3 days' },
      { id: 'territory_xi', name: 'Territory XI', value: 11, respect: 20427, challenge: 'Hold 10 territories for 3 days' },
      { id: 'territory_xii', name: 'Territory XII', value: 12, respect: 26453, challenge: 'Hold 11 territories for 3 days' },
      { id: 'territory_xiii', name: 'Territory XIII', value: 13, respect: 37341, challenge: 'Hold 12 territories for 3 days' },
      { id: 'territory_xiv', name: 'Territory XIV', value: 14, respect: 48358, challenge: 'Hold 13 territories for 3 days' },
      { id: 'territory_xv', name: 'Territory XV', value: 15, respect: 62625, challenge: 'Hold 14 territories for 3 days' },
      { id: 'territory_xvi', name: 'Territory XVI', value: 16, respect: 81100, challenge: 'Hold 15 territories for 3 days' },
      { id: 'territory_xvii', name: 'Territory XVII', value: 17, respect: 105027, challenge: 'Hold 16 territories for 3 days' }
    ]
  };

  function round2(n) { return Math.round(n * 100) / 100; }

  function respectOf(s) { return round2((s.faction && s.faction.respect) || 0); }

  function addRespect(s, n) {
    s.faction = s.faction || { respect: 0, chain: 0, chainAt: 0, cooldownUntil: 0, upgrades: {}, blocks: 0 };
    s.faction.respect = Math.max(0, round2((s.faction.respect || 0) + n));
    return s.faction.respect;
  }

  /* Torn: base respect for a target's level, to two decimal places. */
  function baseRespect(level) {
    var x = level == null ? 1 : level;
    return round2((1 / 198) * x + (197 / 198));
  }

  /* Torn: the chain scale, from hit 11 on. Bonus hits take none. */
  function chainScale(hit) {
    if (!hit || hit < CHAIN_SCALE_FROM) return 1;
    return 0.25 * Math.log(hit) / Math.LN10 + 0.75;
  }

  /* Torn: 1.5 - 0.25 x 0.5^(n-1) for n extra friendly attackers. */
  function groupMultiplier(extra) {
    var n = extra || 0;
    if (n <= 0) return 1;
    return 1.5 - 0.25 * Math.pow(0.5, n - 1);
  }

  function bonusAt(hit) {
    var i;
    for (i = 0; i < BONUS_HITS.length; i++) if (BONUS_HITS[i].hit === hit) return BONUS_HITS[i];
    return null;
  }

  function chainCooldownMs(chain) {
    return Math.max(0, Math.round((chain || 0) * CHAIN_COOLDOWN_PER_HIT_MS));
  }

  /* Ours: the multipliers are applied in one fixed order, base respect first
     and overseas last, and the value is rounded once, at the end. */
  function hitRespect(opts) {
    opts = opts || {};
    var ff = opts.fairFight == null ? FAIR_FIGHT_MIN : opts.fairFight;
    var parts = {
      base: baseRespect(opts.level),
      chainScale: chainScale(opts.chain),
      mug: opts.mug ? MUG : 1,
      war: opts.war ? WAR : 1,
      group: groupMultiplier(opts.group),
      retaliation: opts.retaliation ? RETALIATION : 1,
      fairFight: Math.min(FAIR_FIGHT_MAX, Math.max(FAIR_FIGHT_MIN, ff)),
      overseas: opts.overseas ? OVERSEAS : 1
    };
    parts.respect = round2(parts.base * parts.chainScale * parts.mug * parts.war *
      parts.group * parts.retaliation * parts.fairFight * parts.overseas);
    return parts;
  }

  /* Torn: a faction loses 25% of the respect an attacker gained. Ours: the
     loss is rounded down to a whole point. */
  function loseRespect(s, gained) {
    var loss = Math.floor((gained || 0) * 0.25);
    addRespect(s, -loss);
    return loss;
  }

  /* A hit inside the window grows the chain, up to the cap the chaining ladder
     allows. A hit after the window breaks the chain into its cooldown. */
  function chainHit(s, hit, now) {
    var body = (hit && typeof hit === "object") ? hit : { won: hit !== false };
    s.faction = s.faction || { respect: 0, chain: 0, chainAt: 0, cooldownUntil: 0, upgrades: {}, blocks: 0 };
    var f = s.faction;
    f.chain = f.chain || 0;
    f.chainAt = f.chainAt || 0;
    f.cooldownUntil = f.cooldownUntil || 0;
    var stamp = now || RC.env.now();

    /* The five-minute timer ran out: the chain is broken and starts cooling. */
    if (f.chain > 0 && stamp - f.chainAt > CHAIN_WINDOW_MS) {
      f.cooldownUntil = stamp + chainCooldownMs(f.chain);
      f.chain = 0;
    }

    /* Ours: a hit while the chain cools pays on its own and leaves the chain
       and the cooldown alone. */
    if (stamp < f.cooldownUntil) {
      if (!body.won) {
        return { ok: true, chain: 0, respect: 0, cooling: true, cooldownUntil: f.cooldownUntil, total: respectOf(s) };
      }
      var single = hitRespect(body);
      addRespect(s, single.respect);
      return { ok: true, chain: 0, respect: single.respect, cooling: true,
        cooldownUntil: f.cooldownUntil, total: respectOf(s), detail: single };
    }

    if (!body.won) {
      return { ok: true, chain: f.chain, respect: 0, cooling: false, cooldownUntil: 0, total: respectOf(s) };
    }

    var cap = maxChain(s);
    var next = Math.min(f.chain + 1, cap);
    var grew = next > f.chain;
    f.chain = next;
    f.chainAt = stamp;

    /* Ours: the hit that reaches the cap completes the chain. It pays first,
       then the chain drops to zero and cools like a break. */
    var completes = grew && next === cap;

    var bonus = grew ? bonusAt(next) : null;
    if (bonus) addRespect(s, bonus.respect);
    var detail = null;
    if (!bonus) {
      detail = hitRespect({
        level: body.level, chain: next, mug: body.mug, war: body.war,
        group: body.group, retaliation: body.retaliation,
        fairFight: body.fairFight, overseas: body.overseas
      });
      addRespect(s, detail.respect);
    }

    if (completes) {
      f.cooldownUntil = stamp + chainCooldownMs(next);
      f.chain = 0;
      return { ok: true, chain: 0, respect: bonus ? bonus.respect : detail.respect,
        bonus: bonus ? bonus.hit : undefined, completed: true, cooling: true,
        cooldownMs: chainCooldownMs(next), cooldownUntil: f.cooldownUntil,
        total: respectOf(s), detail: detail };
    }

    if (bonus) {
      return { ok: true, chain: next, respect: bonus.respect, bonus: bonus.hit,
        cooling: false, cooldownUntil: 0, total: respectOf(s) };
    }

    return { ok: true, chain: next, respect: detail.respect, cooling: false,
      cooldownUntil: 0, total: respectOf(s), detail: detail };
  }

  function maxChain(s) {
    var list = UPGRADES.chaining, best = 10, i;
    var owned = (s.faction && s.faction.upgrades) || {};
    for (i = 0; i < list.length; i++) {
      if (owned[list[i].id]) best = list[i].value;
    }
    return best;
  }

  function buyUpgrade(s, group, id) {
    var list = UPGRADES[group];
    if (!list) throw new util.Fail("There is no such upgrade group.");
    var up = null, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) up = list[i];
    if (!up) throw new util.Fail("There is no such upgrade.");
    s.faction = s.faction || { respect: 0, upgrades: {}, blocks: 0 };
    s.faction.upgrades = s.faction.upgrades || {};
    if (s.faction.upgrades[id]) throw new util.Fail("You already have that one.");
    if (respectOf(s) < up.respect) throw new util.Fail("You need " + up.respect + " respect for that.");
    s.faction.respect -= up.respect;
    s.faction.upgrades[id] = true;
    if (group === "territory") s.faction.blocks = Math.max(s.faction.blocks || 0, up.value);
    return { ok: true, upgrade: id, respect: s.faction.respect, value: up.value };
  }

  /* ------------------------------------------------------------- the faction
     The player's faction lives in s.faction, and every faction in the city has
     a line in s.factions so the creation price can count them. */
  function playerId(s) { return (s.player && s.player.id) || "player"; }
  function playerName(s) { return (s.player && s.player.name) || "You"; }
  function hasFaction(s) { return !!(s.faction && s.faction.name); }

  function factionsInGame(s) {
    if (!Array.isArray(s.factions)) s.factions = [];
    return s.factions;
  }

  function factionNamed(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function memberNamed(f, id) {
    var rows = (f && f.members) || [], i;
    for (i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
    return null;
  }

  /* Torn: the capacity ladder, from 5 before the first upgrade. */
  function memberCap(s) {
    var list = UPGRADES.capacity, best = BASE_MEMBER_CAP, i;
    var owned = (s.faction && s.faction.upgrades) || {};
    for (i = 0; i < list.length; i++) {
      if (owned[list[i].id]) best = Math.max(best, list[i].value);
    }
    return best;
  }

  /* Torn: a new member is a Recruit for 72 hours, then takes the faction's
     default rank. The leader is always the leader. */
  function rankOf(f, member, now) {
    if (!member) return null;
    if (f && member.id === f.leaderId) return RANKS.LEADER;
    if (member.rank === RANKS.CO_LEADER || member.rank === RANKS.LEADER) return member.rank;
    if (now == null) now = RC.env.now();
    var at = member.recruitedAt != null ? member.recruitedAt : member.joinedAt;
    if (at != null && now - at < RECRUIT_MS) return RANKS.RECRUIT;
    if (member.rank && member.rank !== RANKS.RECRUIT) return member.rank;
    return (f && f.defaultRank) || RANKS.MEMBER;
  }

  function touch(s, now) {
    var f = s.faction;
    if (!hasFaction(s)) return;
    var me = memberNamed(f, playerId(s));
    if (me) me.lastActiveAt = now;
  }

  function newMember(id, name, now, rank) {
    return {
      id: id, name: name, rank: rank || RANKS.MEMBER,
      joinedAt: now, recruitedAt: now, lastActiveAt: now
    };
  }

  /* Torn: 1,000 for every faction already in the city, 5,000 respect to open,
     and 5 seats. A player who is already in a faction cannot make one. */
  function factionCreate(s, name, now) {
    if (now == null) now = RC.env.now();
    if (hasFaction(s)) throw new util.Fail("You are already in a faction.");
    name = String(name == null ? "" : name).trim();
    if (!name) throw new util.Fail("Give the faction a name.");
    var list = factionsInGame(s), i;
    for (i = 0; i < list.length; i++) {
      if (list[i].name === name) throw new util.Fail("That faction name is taken.");
    }
    var cost = CREATE_BASE * list.length;
    if ((s.player.cash || 0) < cost) {
      throw new util.Fail("A faction costs " + util.money(cost) + " with " + list.length + " in the city.");
    }
    s.player.cash -= cost;
    var f = s.faction || {};
    f.id = f.id || RC.env.newId("f");
    f.name = name;
    f.leaderId = playerId(s);
    f.respect = STARTING_RESPECT;
    f.chain = f.chain || 0;
    f.chainAt = f.chainAt || 0;
    f.cooldownUntil = f.cooldownUntil || 0;
    f.upgrades = f.upgrades || {};
    f.blocks = f.blocks || 0;
    f.territories = Array.isArray(f.territories) ? f.territories : [];
    f.vault = f.vault || 0;
    f.defaultRank = f.defaultRank || RANKS.MEMBER;
    f.members = [newMember(playerId(s), playerName(s), now, RANKS.LEADER)];
    f.applications = Array.isArray(f.applications) ? f.applications : [];
    f.declined = f.declined || {};
    f.createdAt = now;
    f.lastTerritoryDay = null;
    f.report = null;
    s.faction = f;
    list.push({ id: f.id, name: f.name, leaderId: f.leaderId, createdAt: now });
    return { ok: true, faction: f.id, name: f.name, cost: cost, respect: f.respect,
      members: f.members.length, cap: memberCap(s) };
  }

  /* Ours: a row keeps pending, accepted, declined or cancelled, and an
     application older than 72 hours is no longer pending. */
  function pendingApplications(list, now) {
    var out = [], i, row;
    list = list || [];
    if (now == null) now = RC.env.now();
    for (i = 0; i < list.length; i++) {
      row = list[i];
      if (!row || row.cancelled || row.accepted || row.declined) continue;
      if (now - (row.at || 0) >= APPLY_MS) continue;
      out.push(row);
    }
    return out;
  }

  function applicantNamed(f, id, now) {
    var rows = (f && f.applications) || [], i;
    if (now == null) now = RC.env.now();
    for (i = 0; i < rows.length; i++) {
      if (!rows[i] || rows[i].cancelled || rows[i].accepted || rows[i].declined) continue;
      if (rows[i].id !== id) continue;
      if (now - (rows[i].at || 0) >= APPLY_MS) return null;
      return rows[i];
    }
    return null;
  }

  /* The player applies to a faction in the city. A member cannot apply, ten
     pending rows at most, and a refusal or a withdrawal blocks 72 hours. */
  function factionApply(s, factionId, now) {
    if (now == null) now = RC.env.now();
    if (hasFaction(s)) throw new util.Fail("Leave your faction first.");
    var list = factionsInGame(s);
    var id = factionId;
    if (!id && list.length === 1) id = list[0].id;
    var target = factionNamed(list, id);
    if (!target) throw new util.Fail("That faction is not in the city.");
    var mine = pendingApplications(s.player.factionApplications, now), i;
    for (i = 0; i < mine.length; i++) {
      if (mine[i].factionId === id) throw new util.Fail("You already have a pending application there.");
    }
    var wait = (s.player.factionDeclined || {})[id];
    if (wait != null && now - wait < APPLY_MS) {
      throw new util.Fail("That faction turned you down. You can apply there again after 72 hours.");
    }
    if (mine.length >= APPLY_CAP) {
      throw new util.Fail("You may hold " + APPLY_CAP + " pending applications at a time.");
    }
    var row = { id: playerId(s), name: playerName(s), factionId: id, at: now };
    s.player.factionApplications = mine;
    s.player.factionApplications.push(row);
    return { ok: true, faction: id, at: now, expires: now + APPLY_MS, pending: mine.length };
  }

  /* The leader takes an applicant on. The applicant's other pending rows are
     cancelled, and the seat must be free. */
  function factionAccept(s, applicantId, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) throw new util.Fail("You do not run a faction.");
    var f = s.faction;
    if (f.leaderId !== playerId(s)) throw new util.Fail("Only the leader can accept a member.");
    var row = applicantNamed(f, applicantId, now);
    if (!row) throw new util.Fail("That person has not applied to your faction.");
    f.members = f.members || [];
    var cap = memberCap(s);
    if (f.members.length >= cap) throw new util.Fail("Your faction has no free seat. Upgrade the capacity first.");
    var cancelled = 0, i, o;
    var rows = f.applications || [];
    for (i = 0; i < rows.length; i++) {
      o = rows[i];
      if (!o || o === row || o.cancelled || o.accepted || o.declined) continue;
      if (o.id !== row.id) continue;
      o.cancelled = now;
      cancelled += 1;
    }
    var mine = s.player.factionApplications || [];
    for (i = 0; i < mine.length; i++) {
      o = mine[i];
      if (!o || o.cancelled || o.accepted || o.declined) continue;
      if (o.id !== row.id) continue;
      o.cancelled = now;
      cancelled += 1;
    }
    s.player.factionApplications = pendingApplications(mine, now);
    row.accepted = now;
    var member = newMember(row.id, row.name || row.id, now, f.defaultRank || RANKS.MEMBER);
    f.members.push(member);
    return { ok: true, member: member.id, name: member.name, rank: RANKS.RECRUIT,
      recruitedAt: now, cancelled: cancelled, seats: f.members.length, cap: cap };
  }

  /* The leader turns a person down. That person waits 72 hours. */
  function factionDecline(s, applicantId, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) throw new util.Fail("You do not run a faction.");
    var f = s.faction;
    if (f.leaderId !== playerId(s)) throw new util.Fail("Only the leader can decline a member.");
    var row = applicantNamed(f, applicantId, now);
    if (!row) throw new util.Fail("That person has not applied to your faction.");
    row.declined = now;
    f.declined = f.declined || {};
    f.declined[row.id] = now;
    return { ok: true, declined: row.id, faction: f.id, until: now + APPLY_MS };
  }

  /* The player takes an application back. The 72-hour wait starts now. */
  function factionWithdraw(s, factionId, now) {
    if (now == null) now = RC.env.now();
    var mine = s.player.factionApplications || [], i, row = null;
    for (i = 0; i < mine.length; i++) {
      if (!mine[i] || mine[i].cancelled || mine[i].accepted || mine[i].declined) continue;
      if (factionId != null && mine[i].factionId !== factionId) continue;
      row = mine[i];
      break;
    }
    if (!row) throw new util.Fail("You have no pending application there.");
    row.cancelled = now;
    s.player.factionDeclined = s.player.factionDeclined || {};
    s.player.factionDeclined[row.factionId] = now;
    s.player.factionApplications = pendingApplications(mine, now);
    return { ok: true, withdrew: row.factionId, until: now + APPLY_MS };
  }

  /* A member leaves. The leader cannot leave until the faction is deleted. */
  function factionLeave(s, memberId, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    var f = s.faction;
    var id = memberId == null ? playerId(s) : memberId;
    if (id === f.leaderId) throw new util.Fail("The leader cannot leave. Delete the faction first.");
    var rows = f.members || [], i, at = -1;
    for (i = 0; i < rows.length; i++) if (rows[i].id === id) at = i;
    if (at === -1) throw new util.Fail("That person is not in your faction.");
    rows.splice(at, 1);
    return { ok: true, left: id, members: rows.length };
  }

  /* Torn: the leader deletes the faction, and only while it is small. */
  function factionDelete(s, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    var f = s.faction;
    if (f.leaderId !== playerId(s)) throw new util.Fail("Only the leader can delete the faction.");
    if (respectOf(s) > DELETE_RESPECT_CAP) {
      throw new util.Fail("A faction over 100,000 respect cannot be deleted.");
    }
    if ((f.vault || 0) > 0) throw new util.Fail("Empty the vault first.");
    var list = factionsInGame(s), i;
    for (i = 0; i < list.length; i++) if (list[i].id === f.id) list.splice(i, 1);
    var id = f.id;
    s.faction = null;
    return { ok: true, deleted: id };
  }

  /* Torn: a faction at zero respect is destroyed and its members are removed. */
  function collapse(s, now) {
    if (!hasFaction(s)) return null;
    if (respectOf(s) > 0) return null;
    var f = s.faction, id = f.id, seats = (f.members || []).length;
    var list = factionsInGame(s), i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) list.splice(i, 1);
    s.faction = null;
    return { ok: true, destroyed: id, members: seats, at: now == null ? RC.env.now() : now };
  }

  /* Torn: a leader away for 30 days hands over to the co-leader, else to the
     longest-active member of the last 24 hours. */
  function transferLeadership(s, now) {
    if (!hasFaction(s)) return null;
    if (now == null) now = RC.env.now();
    var f = s.faction;
    var leader = memberNamed(f, f.leaderId);
    if (!leader) return null;
    if (now - (leader.lastActiveAt || 0) <= LEADER_IDLE_MS) return null;
    var rows = f.members || [], i, pick = null, best = null;
    for (i = 0; i < rows.length; i++) {
      if (rows[i].id === f.leaderId) continue;
      if (rankOf(f, rows[i], now) !== RANKS.CO_LEADER) continue;
      if (!pick || (rows[i].joinedAt || 0) < (pick.joinedAt || 0)) pick = rows[i];
    }
    if (!pick) {
      for (i = 0; i < rows.length; i++) {
        if (rows[i].id === f.leaderId) continue;
        var seen = rows[i].lastActiveAt || 0;
        if (now - seen > ACTIVE_WINDOW_MS) continue;
        if (!best || seen < best) { pick = rows[i]; best = seen; }
      }
    }
    if (!pick) return null;
    var from = f.leaderId;
    leader.rank = f.defaultRank || RANKS.MEMBER;
    pick.rank = RANKS.LEADER;
    f.leaderId = pick.id;
    return { ok: true, from: from, to: pick.id, at: now };
  }

  /* Ours: the territories actually held, not the licence cap. A territory is a
     row in s.faction.territories. */
  function territoriesHeld(s) {
    var list = (s.faction && s.faction.territories) || [];
    return Array.isArray(list) ? list.length : 0;
  }

  /* Ours: one daily payment at 18:00 UTC, 3 respect for each held territory,
     kept as the day's report. */
  function territoryDay(s, now) {
    if (!hasFaction(s)) return null;
    if (now == null) now = RC.env.now();
    var f = s.faction;
    if (new Date(now).getUTCHours() < REPORT_DAY_HOUR) return null;
    var day = RC.clock.dayKey(now);
    if (f.lastTerritoryDay === day) return null;
    var held = territoriesHeld(s);
    var gained = held * RESPECT_PER_TERRITORY_DAY;
    f.lastTerritoryDay = day;
    if (gained) addRespect(s, gained);
    f.report = { day: day, at: now, held: held, respect: gained, total: respectOf(s) };
    return f.report;
  }

  /* Torn: 10 members are needed to raid, attack or claim a territory. */
  function canRaid(s) {
    return !!s.faction && Array.isArray(s.faction.members) && s.faction.members.length >= MIN_RAID_MEMBERS;
  }

  function raidReady(s) {
    if (!canRaid(s)) {
      throw new util.Fail("A faction needs " + MIN_RAID_MEMBERS + " members to raid, attack or claim a territory.");
    }
    return true;
  }

  function dayTick(s, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) return null;
    if (respectOf(s) <= 0) return collapse(s, now);
    transferLeadership(s, now);
    var report = territoryDay(s, now);
    touch(s, now);
    return report;
  }

  RC.clock.onTick(function (s, dt, now) { dayTick(s, now); });

  RC.actions.register("factionHit", function (s, body) { return chainHit(s, body); });
  RC.actions.register("factionUpgrade", function (s, body) { return buyUpgrade(s, body.group, body.upgrade); });
  RC.actions.register("factionCreate", function (s, body) { return factionCreate(s, body.name); });
  RC.actions.register("factionApply", function (s, body) { return factionApply(s, body.faction); });
  RC.actions.register("factionAccept", function (s, body) { return factionAccept(s, body.applicant); });
  RC.actions.register("factionDecline", function (s, body) { return factionDecline(s, body.applicant); });
  RC.actions.register("factionWithdraw", function (s, body) { return factionWithdraw(s, body.faction); });
  RC.actions.register("factionLeave", function (s, body) { return factionLeave(s, body.member); });
  RC.actions.register("factionDelete", function (s) { return factionDelete(s); });

  RC.faction = {
    UPGRADES: UPGRADES,
    BONUS_HITS: BONUS_HITS,
    CHAIN_WINDOW_MS: CHAIN_WINDOW_MS,
    CHAIN_COOLDOWN_PER_HIT_MS: CHAIN_COOLDOWN_PER_HIT_MS,
    MUG: MUG,
    RETALIATION: RETALIATION,
    WAR: WAR,
    OVERSEAS: OVERSEAS,
    FAIR_FIGHT_MIN: FAIR_FIGHT_MIN,
    FAIR_FIGHT_MAX: FAIR_FIGHT_MAX,
    REPORT_DAY_HOUR: REPORT_DAY_HOUR,
    RESPECT_PER_TERRITORY_DAY: RESPECT_PER_TERRITORY_DAY,
    CREATE_BASE: CREATE_BASE,
    STARTING_RESPECT: STARTING_RESPECT,
    BASE_MEMBER_CAP: BASE_MEMBER_CAP,
    APPLY_CAP: APPLY_CAP,
    APPLY_MS: APPLY_MS,
    RECRUIT_MS: RECRUIT_MS,
    LEADER_IDLE_MS: LEADER_IDLE_MS,
    ACTIVE_WINDOW_MS: ACTIVE_WINDOW_MS,
    MIN_RAID_MEMBERS: MIN_RAID_MEMBERS,
    DELETE_RESPECT_CAP: DELETE_RESPECT_CAP,
    RANKS: RANKS,
    respectOf: respectOf,
    addRespect: addRespect,
    baseRespect: baseRespect,
    chainScale: chainScale,
    groupMultiplier: groupMultiplier,
    hitRespect: hitRespect,
    bonusAt: bonusAt,
    chainCooldownMs: chainCooldownMs,
    chainHit: chainHit,
    loseRespect: loseRespect,
    maxChain: maxChain,
    buyUpgrade: buyUpgrade,
    memberCap: memberCap,
    rankOf: rankOf,
    hasFaction: hasFaction,
    factionsInGame: factionsInGame,
    factionCreate: factionCreate,
    factionApply: factionApply,
    factionAccept: factionAccept,
    factionDecline: factionDecline,
    factionWithdraw: factionWithdraw,
    factionLeave: factionLeave,
    factionDelete: factionDelete,
    pendingApplications: pendingApplications,
    territoriesHeld: territoriesHeld,
    territoryDay: territoryDay,
    transferLeadership: transferLeadership,
    collapse: collapse,
    dayTick: dayTick,
    canRaid: canRaid,
    raidReady: raidReady
  };
})(typeof window !== "undefined" ? window : globalThis);
