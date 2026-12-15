/* M19 - systems/faction.js
 *
 * Respect, the chain, the four upgrade ladders and the territory blocks.
 *
 * Owns:  UPGRADES, BONUS_HITS, CHAIN_WINDOW_MS, CHAIN_COOLDOWN_PER_HIT_MS,
 *        MUG, RETALIATION, WAR, OVERSEAS, FAIR_FIGHT_MIN, FAIR_FIGHT_MAX,
 *        respectOf, addRespect, baseRespect, chainScale, groupMultiplier,
 *        hitRespect, bonusAt, chainCooldownMs, chainHit, loseRespect, maxChain,
 *        bestChain, CHALLENGES, challengeMet, heldForLong, buyUpgrade,
 *        inventoryOf, inventoryCount, addToArmory, OC_TIERS, OC_SCENARIOS,
 *        ocGenerate, ocJoin, ocLeave, ocAdvance, ocExecute, ocChance, ocDay,
 *        memberCap, rankOf, canRaid, factionsInGame, factionCreate,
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
 *   - Organized crime: the ladder is Organized Crime I at 1,412 respect, II at
 *     4,719, III at 15,773, IV at 48,358 and V at 161,596. II asks for 5
 *     completed crimes, III for 10, IV for 25 and V for 100. Each rank opens a
 *     tier: I Introductory, II Simple, III Intermediate, IV Advanced, V
 *     Elaborate.
 *   - The scope pool starts at 25 and holds 100. It gains a point a day and a
 *     generation spends 1, 2, 3, 4 or 5 by tier. A finished crime returns 2, 3,
 *     4, 5 or 6. A generated crime lasts 7 days.
 *   - Planning starts the moment a member joins, each member takes 24 hours, and
 *     the turn then moves to the next member. Execution needs every member out
 *     of hospital, not travelling and holding the item the role calls for.
 *   - Materials are used up and tools are only needed. The payout is a
 *     percentage from 0 to 100 with one decimal: the faction keeps its cut and
 *     the members share the rest equally. Money goes to the faction or to the
 *     member, item rewards are worth their market value and stay in the
 *     faction's armory.
 *     https://wiki.torn.com/wiki/Organized_Crime_2.0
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
 *   - A held territory pays its city daily respect a day, paid once at 18:00
 *     UTC with the day's report. Issue #69: the figure is RC.city.dailyRespect
 *     (15 x sector x size x density), not a flat number kept here. The income
 *     is RC.city.racketDaily. The count is the territories actually held, not
 *     the licence cap. What a challenge is worth is not modeled.
 *   - The city holds no rival factions, so the creation price counts the
 *     factions in s.factions and starts at zero.
 *   - The city has one player, so a member's leave is applied by member id,
 *     and is refused for the leader.
 *   - The city keeps one activity stamp per member, so "the longest active in
 *     the last 24 hours" is read as the member whose stamp is the earliest one
 *     still inside the window. The old leader drops to the default rank; the
 *     page does not say what happens to it.
 *   - Leadership transfer and the territory payment run in the 18:00 tick.
 *   - Special branches: up to 6 of the 8 trees, a branch costs its slot's
 *     price, and slots II to VI open at 20, 45, 75, 110 and 150 owned
 *     upgrades and stay open.
 *   - The Faction page's Special Branches section says a special can be unset
 *     only 72 hours after it is set. The Upgrades Panel says a loadout is
 *     swapped instantly. Ours: the 72 hours wins, because it is the rule in
 *     the specials section. The instant swap is not modeled.
 *   - A faction inventory holds 100,000 items at most, and one more prints
 *     "This action will cause the faction's inventory to be over the maximum item limit of 100,000".
 *   - A player with a negative money balance cannot deposit points.
 *   Source: https://wiki.torn.com/wiki/Faction#Special_Branches
 *
 * Ours, on the respect loss, the challenges and the inventory:
 *   - The 25% loss is taken inside chainHit. A hit whose body marks the target
 *     as one of the faction's members (member: true) takes 25% of the respect
 *     the hit paid off the faction, and a raid hit (raid: true) takes all of
 *     it. The city has no attack screen, so the caller passes the flag.
 *   - A challenge is checked from the printed text, and the value sits in
 *     CHALLENGES. A chain of 10, 25, ... is the best chain the faction has
 *     reached; an age of 10, 20, ... days is now minus createdAt; a territory
 *     held 3 days counts the rows in s.faction.territories whose since stamp is
 *     at least 3 days old, and a row without a stamp does not count; the
 *     Laboratory needs 25 members on the roster.
 *   - The faction's items live in s.faction.inventory, item id to quantity.
 *     An older save that kept them in s.faction.armory.items is moved over when
 *     the inventory is read. Points stay in s.faction.armory.points.
 *   - A faction that still holds items cannot be deleted, the same as one that
 *     still holds money in its vault.
 *
 * Ours, on the special branches:
 *   - A branch is set whole, at the maximum of every row in its tree, because
 *     the save row holds only id, slot and setAt. The tree totals the page
 *     prints are kept as data, and they are not the price: the slot price is
 *     the page's doubling rule from 1,000, which is ours.
 *   - Only the leader sets or unsets a branch. Unsetting pays no respect back,
 *     because the page says nothing about a refund.
 *   - The branches apply to the player, who is the only member of the city's
 *     faction.
 *   - The item cap message is the page's own text. The negative-balance
 *     refusal text and the point deposit itself are ours.
 *   - Applied here, because the system exists: the four Steadfast training
 *     gains, Fortitude life regeneration, Suppression maximum life, and the
 *     Criminality crime experience, jail time and maximum nerve.
 *   - Gaps, declared and not applied: Toleration (addiction, overdosing, side
 *     effects), Steadfast's two secondary trees and its tertiary, Aggression
 *     (passive speed and strength, accuracy, outgoing hospital time, damage),
 *     Excursion (travel capacity, travel cost, hunting, rehab cost, overseas
 *     banking), Fortitude (hospital time, reviving cost, medical cooldown,
 *     medical effectiveness), Voracity (booster cooldown, alcohol, candy,
 *     energy drink), Criminality (bust skill, bust nerve) and Suppression
 *     (passive defense and dexterity, escape).
 *   - The Organized Crimes page says a scenario has "four difficulty ranges"
 *     while its own table lists five tiers. Ours: the five tiers are used, and
 *     the four range line is recorded as a conflict, not dropped.
 *   - The success rate of an organized crime is not published, except a figure
 *     for Pet Project that the page marks "needs confirmation". Ours: the rate
 *     is 0.85 - 0.12 x difficulty + the members' battle stats over 20,000 x
 *     difficulty, held to 5-95 percent. It is this city's model.
 *   - A finished crime returns its tier's scope whether it worked or not. The
 *     page ties the reward to finishing the crime and says nothing about a
 *     failed one.
 *   - The faction keeps 50 percent by default. The rest of the money is split
 *     equally over every filled seat, and every member of the crime takes one
 *     share, not only the member who ran it. A member's share goes to that
 *     member: the player's to s.player.cash, a bot's to its row in
 *     s.faction.oc.states, and a roster member's to its row in s.faction.members.
 *     An id in none of these keeps its share in s.faction.oc.unpaid, because
 *     the city holds no purse for it.
 *   - The members' share of an item reward's market value comes out of the
 *     faction's money, one equal part for every member, and the item stays in
 *     the armory; a short purse pays what it holds.
 *   - Crime experience is 40 for each point of difficulty, and every member of
 *     the crime takes it on a success, the same however long the member
 *     planned.
 *   - The planning and execution steps inside a scenario are not published, so
 *     a scenario here is its roles, its difficulty, its day count and its
 *     rewards. Disorderly Conduct and Thou Shalt Not Steal publish no reward:
 *     their rewards are null and no number is made up.
 *   - The pages do not say which of these items is a material. Ours, from the
 *     command that closed the gap: these are materials and are used up at
 *     execution: Shaving Foam, Dog Treats, Spray Paint Pink, Molotov Cocktail,
 *     Brick, Cell Phone, ID Badge and ATM Key. These are tools and are only
 *     needed: Lockpicks, Net, Megaphone, Cassock, Police Badge and Jemmy. One
 *     material is spent for every role that calls for it, and a failed crime
 *     spends them too.
 *   - Ours, on the member's state at execution: the city holds the player's
 *     state in s.player and a bot's in s.faction.oc.states[<id>], and it checks
 *     both. A roster member's state is checked only when its row carries
 *     hospitalUntil, travel or jailUntil. Any other member needs a shared
 *     member state that this city does not have: such a member is not assumed
 *     healthy, and ocExecute returns its id in unchecked.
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
    organized: [
      { id: 'organized_i', name: 'Organized Crime I', value: 1, respect: 1412, challenge: 'N/A' },
      { id: 'organized_ii', name: 'Organized Crime II', value: 2, respect: 4719, challenge: 'Complete 5 organized crimes' },
      { id: 'organized_iii', name: 'Organized Crime III', value: 3, respect: 15773, challenge: 'Complete 10 organized crimes' },
      { id: 'organized_iv', name: 'Organized Crime IV', value: 4, respect: 48358, challenge: 'Complete 25 organized crimes' },
      { id: 'organized_v', name: 'Organized Crime V', value: 5, respect: 161596, challenge: 'Complete 100 organized crimes' }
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

  /* Torn: 8 special trees, each row with the percentage one upgrade gives and
     the maximum it reaches, and the tree's total respect from the page. A row
     with "apply" points at a system this city already has; every other row is
     declared as a gap in the header. */
  var BRANCHES = [
    { id: "toleration", name: "Toleration", totalRespect: 254884, rows: [
      { id: "addiction", name: "Addiction", tier: "main", percent: 2, max: 50 },
      { id: "overdosing", name: "Overdosing", tier: "secondary", percent: 3, max: 30 },
      { id: "side_effects", name: "Side effects", tier: "secondary", percent: 3, max: 30 }
    ] },
    { id: "steadfast", name: "Steadfast", totalRespect: 249498, rows: [
      { id: "speed_training", name: "Speed training", tier: "main", percent: 1, max: 10, apply: "gym_speed", value: 0.10 },
      { id: "strength_training", name: "Strength training", tier: "main", percent: 1, max: 10, apply: "gym_strength", value: 0.10 },
      { id: "defense_training", name: "Defense training", tier: "main", percent: 1, max: 10, apply: "gym_defense", value: 0.10 },
      { id: "dexterity_training", name: "Dexterity training", tier: "main", percent: 1, max: 10, apply: "gym_dexterity", value: 0.10 },
      { id: "speed_or_strength", name: "An extra 5% on speed or strength", tier: "secondary", percent: 1, max: 5 },
      { id: "defense_or_dexterity", name: "An extra 5% on defense or dexterity", tier: "secondary", percent: 1, max: 5 },
      { id: "one_stat", name: "An extra 5% on one stat", tier: "tertiary", percent: 1, max: 5 }
    ] },
    { id: "aggression", name: "Aggression", totalRespect: 563249, rows: [
      { id: "speed", name: "Speed", tier: "main", percent: 1, max: 20 },
      { id: "strength", name: "Strength", tier: "main", percent: 1, max: 20 },
      { id: "accuracy", name: "Accuracy", tier: "secondary", percent: 0.2, max: 2 },
      { id: "hospitalization", name: "Hospitalization", tier: "secondary", percent: 5, max: 50 },
      { id: "damage", name: "Damage", tier: "secondary", percent: 1, max: 10 }
    ] },
    { id: "excursion", name: "Excursion", totalRespect: 320921, rows: [
      { id: "travel_capacity", name: "Travel capacity", tier: "main", percent: 1, max: 10 },
      { id: "travel_cost", name: "Travel cost", tier: "secondary", percent: 15, max: 75 },
      { id: "hunting", name: "Hunting", tier: "secondary", percent: 3, max: 30 },
      { id: "rehab_cost", name: "Rehab cost", tier: "secondary", percent: 2, max: 20 },
      { id: "overseas_banking", name: "Overseas banking", tier: "secondary", percent: 5, max: 25 }
    ] },
    { id: "fortitude", name: "Fortitude", totalRespect: 526142, rows: [
      { id: "hospital_time", name: "Hospital time", tier: "main", percent: 1, max: 25 },
      { id: "life_regeneration", name: "Life regeneration", tier: "secondary", percent: 0.2, max: 4, apply: "regen", value: 0.04 },
      { id: "reviving", name: "Reviving", tier: "secondary", percent: 5, max: 25 },
      { id: "medical_cooldown", name: "Medical cooldown", tier: "secondary", percent: 15, max: 180 },
      { id: "medical_effectiveness", name: "Medical effectiveness", tier: "tertiary", percent: 2, max: 30 }
    ] },
    { id: "voracity", name: "Voracity", totalRespect: 275581, rows: [
      { id: "booster_cooldown", name: "Booster cooldown", tier: "main", percent: 1, max: 24 },
      { id: "alcohol", name: "Alcohol effect", tier: "secondary", percent: 5, max: 50 },
      { id: "candy", name: "Candy effect", tier: "secondary", percent: 5, max: 50 },
      { id: "energy_drink", name: "Energy drink effect", tier: "secondary", percent: 5, max: 50 }
    ] },
    { id: "criminality", name: "Criminality", totalRespect: 593993, rows: [
      { id: "crimes", name: "Crimes", tier: "main", percent: 1, max: 10, apply: "crime", value: 0.10 },
      { id: "jail_time", name: "Jail time", tier: "secondary", percent: 2, max: 30, apply: "jail", value: 0.30 },
      { id: "nerve", name: "Nerve", tier: "secondary", percent: 1, max: 40, apply: "nerve", value: 40 },
      { id: "bust_skill", name: "Bust skill", tier: "tertiary", percent: 5, max: 50 },
      { id: "bust_nerve", name: "Bust nerve", tier: "quaternary", percent: 1, max: 3 }
    ] },
    { id: "suppression", name: "Suppression", totalRespect: 500004, rows: [
      { id: "defense", name: "Defense", tier: "main", percent: 1, max: 20 },
      { id: "dexterity", name: "Dexterity", tier: "main", percent: 1, max: 20 },
      { id: "escape", name: "Escape", tier: "secondary", percent: 50, max: 500 },
      { id: "maximum_life", name: "Maximum life", tier: "secondary", percent: 1, max: 20, apply: "life", value: 0.20 }
    ] }
  ];

  /* Torn: 6 trees at most, the first slot at the base price and every later
     slot doubled. Ours: the base is 1,000 respect. */
  var BRANCH_MAX = 6;
  var BRANCH_BASE_RESPECT = 1000;
  var BRANCH_LOCK_MS = 72 * util.HOUR;
  /* Torn: slots II to VI open at 20, 45, 75, 110 and 150 owned upgrades, and
     stay open. */
  var BRANCH_SLOT_UNLOCK = [0, 0, 20, 45, 75, 110, 150];

  /* Torn: a faction inventory holds 100,000 items. */
  var ARMORY_ITEM_CAP = 100000;

  /* Torn: a territory must be held 3 days before it counts as a challenge. */
  var TERRITORY_HOLD_MS = 3 * util.DAY;

  /* Ours: the challenge each ladder row prints, read as data. The printed text
     stays on the row and is the message a refusal quotes. */
  var CHALLENGES = {
    chaining_ii: { kind: "chain", value: 10 },
    chaining_iii: { kind: "chain", value: 25 },
    chaining_iv: { kind: "chain", value: 50 },
    chaining_v: { kind: "chain", value: 100 },
    chaining_vi: { kind: "chain", value: 250 },
    chaining_vii: { kind: "chain", value: 500 },
    chaining_viii: { kind: "chain", value: 1000 },
    chaining_ix: { kind: "chain", value: 2500 },
    chaining_x: { kind: "chain", value: 5000 },
    chaining_xi: { kind: "chain", value: 10000 },
    chaining_xii: { kind: "chain", value: 25000 },
    chaining_xiii: { kind: "chain", value: 50000 },
    iii: { kind: "age", value: 10 },
    iv: { kind: "age", value: 20 },
    v: { kind: "age", value: 30 },
    vi: { kind: "age", value: 40 },
    vii: { kind: "age", value: 50 },
    viii: { kind: "age", value: 75 },
    ix: { kind: "age", value: 100 },
    x: { kind: "age", value: 150 },
    territory_ii: { kind: "territory", value: 1 },
    territory_iii: { kind: "territory", value: 2 },
    territory_iv: { kind: "territory", value: 3 },
    territory_v: { kind: "territory", value: 4 },
    territory_vi: { kind: "territory", value: 5 },
    territory_vii: { kind: "territory", value: 6 },
    territory_viii: { kind: "territory", value: 7 },
    territory_ix: { kind: "territory", value: 8 },
    territory_x: { kind: "territory", value: 9 },
    territory_xi: { kind: "territory", value: 10 },
    territory_xii: { kind: "territory", value: 11 },
    territory_xiii: { kind: "territory", value: 12 },
    territory_xiv: { kind: "territory", value: 13 },
    territory_xv: { kind: "territory", value: 14 },
    territory_xvi: { kind: "territory", value: 15 },
    territory_xvii: { kind: "territory", value: 16 },
    laboratory: { kind: "members", value: 25 },
    organized_ii: { kind: "ocCompleted", value: 5 },
    organized_iii: { kind: "ocCompleted", value: 10 },
    organized_iv: { kind: "ocCompleted", value: 25 },
    organized_v: { kind: "ocCompleted", value: 100 }
  };

  function round2(n) { return Math.round(n * 100) / 100; }

  /* 100000 prints as 100,000 in the page's own message. */
  function thousands(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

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
     loss is rounded down to a whole point, and a raid takes the whole hit. */
  function loseRespect(s, gained, opts) {
    var rate = (opts && opts.raid) ? 1 : 0.25;
    var loss = Math.floor((gained || 0) * rate);
    addRespect(s, -loss);
    return loss;
  }

  /* A hit inside the window grows the chain, up to the cap the chaining ladder
     allows. A hit after the window breaks the chain into its cooldown. */
  function chainHit(s, hit, now) {
    var body = (hit && typeof hit === "object") ? hit : { won: hit !== false };

    /* Ours: a hit that lands on one of the faction's own members takes 25% of
       what it paid off the faction, or all of it during a raid. */
    function answer(out) {
      if (body.member && out.respect > 0) {
        out.lost = loseRespect(s, out.respect, { raid: body.raid });
        out.total = respectOf(s);
      }
      return out;
    }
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
        return answer({ ok: true, chain: 0, respect: 0, cooling: true, cooldownUntil: f.cooldownUntil, total: respectOf(s) });
      }
      var single = hitRespect(body);
      addRespect(s, single.respect);
      return answer({ ok: true, chain: 0, respect: single.respect, cooling: true,
        cooldownUntil: f.cooldownUntil, total: respectOf(s), detail: single });
    }

    if (!body.won) {
      return answer({ ok: true, chain: f.chain, respect: 0, cooling: false, cooldownUntil: 0, total: respectOf(s) });
    }

    var cap = maxChain(s);
    var next = Math.min(f.chain + 1, cap);
    var grew = next > f.chain;
    f.chain = next;
    f.chainAt = stamp;
    f.bestChain = Math.max(f.bestChain || 0, next);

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
      return answer({ ok: true, chain: 0, respect: bonus ? bonus.respect : detail.respect,
        bonus: bonus ? bonus.hit : undefined, completed: true, cooling: true,
        cooldownMs: chainCooldownMs(next), cooldownUntil: f.cooldownUntil,
        total: respectOf(s), detail: detail });
    }

    if (bonus) {
      return answer({ ok: true, chain: next, respect: bonus.respect, bonus: bonus.hit,
        cooling: false, cooldownUntil: 0, total: respectOf(s) });
    }

    return answer({ ok: true, chain: next, respect: detail.respect, cooling: false,
      cooldownUntil: 0, total: respectOf(s), detail: detail });
  }

  function maxChain(s) {
    var list = UPGRADES.chaining, best = 10, i;
    var owned = (s.faction && s.faction.upgrades) || {};
    for (i = 0; i < list.length; i++) {
      if (owned[list[i].id]) best = list[i].value;
    }
    return best;
  }

  /* Ours: the best chain the faction has reached, kept on the save so the
     chaining challenge still holds after the chain drops to zero. */
  function bestChain(s) {
    var f = s.faction || {};
    return Math.max(f.bestChain || 0, f.chain || 0);
  }

  /* Ours: a territory row counts once its since stamp is old enough. A row
     without one does not count. */
  function heldForLong(s, ms, now) {
    var rows = (s.faction && s.faction.territories) || [], n = 0, i, row, since;
    if (!Array.isArray(rows)) return 0;
    if (now == null) now = RC.env.now();
    for (i = 0; i < rows.length; i++) {
      row = rows[i];
      if (!row || typeof row !== "object") continue;
      since = row.since != null ? row.since : row.at;
      if (since == null) continue;
      if (now - since >= ms) n += 1;
    }
    return n;
  }

  function challengeMet(s, id, now) {
    var c = CHALLENGES[id];
    if (!c) return true;
    var f = s.faction || {};
    if (now == null) now = RC.env.now();
    if (c.kind === "chain") return bestChain(s) >= c.value;
    if (c.kind === "age") return now - (f.createdAt || now) >= c.value * util.DAY;
    if (c.kind === "territory") return heldForLong(s, TERRITORY_HOLD_MS, now) >= c.value;
    if (c.kind === "members") return (f.members || []).length >= c.value;
    if (c.kind === "ocCompleted") return ((f.oc && f.oc.completed) || 0) >= c.value;
    return true;
  }

  function buyUpgrade(s, group, id, now) {
    var list = UPGRADES[group];
    if (!list) throw new util.Fail("There is no such upgrade group.");
    var up = null, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) up = list[i];
    if (!up) throw new util.Fail("There is no such upgrade.");
    s.faction = s.faction || { respect: 0, upgrades: {}, blocks: 0 };
    s.faction.upgrades = s.faction.upgrades || {};
    if (s.faction.upgrades[id]) throw new util.Fail("You already have that one.");
    if (!challengeMet(s, id, now)) {
      throw new util.Fail("The challenge for that upgrade is not met: " + up.challenge + ".");
    }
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
    if (inventoryCount(s) > 0) throw new util.Fail("Empty the faction armory first.");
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

  /* One daily payment at 18:00 UTC: the city's own daily respect and racket
     income for every block the crew holds, kept as the day's report. */
  function territoryDay(s, now) {
    if (!hasFaction(s)) return null;
    if (now == null) now = RC.env.now();
    var f = s.faction;
    if (new Date(now).getUTCHours() < REPORT_DAY_HOUR) return null;
    var day = RC.clock.dayKey(now);
    if (f.lastTerritoryDay === day) return null;
    var rows = Array.isArray(f.territories) ? f.territories : [];
    var held = rows.length, gained = 0, income = 0, C = RC.city;
    function cash(v) {
      if (typeof v === "number") return v;
      var sum = 0, k;
      if (v && typeof v === "object") for (k in v) if (typeof v[k] === "number") sum += v[k];
      return sum;
    }
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var block = C && C.territoryById ? C.territoryById(row && row.id != null ? row.id : row) : null;
      if (!block) continue;
      gained += C.dailyRespect(block);
      income += cash(C.racketDaily(block));
    }
    f.lastTerritoryDay = day;
    if (gained) addRespect(s, gained);
    f.report = { day: day, at: now, held: held, respect: gained, income: income, total: respectOf(s) };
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

  /* ------------------------------------------------------- special branches
     A branch row is {id, slot, setAt} in s.faction.branches. */

  function branchById(id) {
    var i;
    for (i = 0; i < BRANCHES.length; i++) if (BRANCHES[i].id === id) return BRANCHES[i];
    return null;
  }

  /* Torn: the price doubles with each slot, 1,000 then 2,000 then 4,000. */
  function branchCost(base, slot) {
    var b = base == null ? BRANCH_BASE_RESPECT : base;
    var n = Math.max(1, Math.round(slot || 1));
    return Math.round(b * Math.pow(2, n - 1));
  }

  function ownedUpgradeCount(s) {
    var u = (s.faction && s.faction.upgrades) || {}, n = 0, k;
    for (k in u) if (Object.prototype.hasOwnProperty.call(u, k) && u[k]) n += 1;
    return n;
  }

  /* Torn: the open slots count the upgrades owned now, and an opened slot stays
     open after the count falls again. */
  function branchSlots(s) {
    if (!hasFaction(s)) return 0;
    var have = ownedUpgradeCount(s), open = 1, slot;
    for (slot = 2; slot <= BRANCH_MAX; slot++) {
      if (have >= BRANCH_SLOT_UNLOCK[slot]) open = slot;
    }
    var f = s.faction;
    open = Math.max(open, f.branchSlots || 0);
    f.branchSlots = open;
    return open;
  }

  function branchList(s) {
    var f = s.faction || {};
    f.branches = Array.isArray(f.branches) ? f.branches : [];
    s.faction = s.faction || f;
    return f.branches;
  }

  /* Ours: the leader sets a whole tree into a free, open slot, and pays that
     slot's price. */
  function branchSet(s, branchId, slot, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    if (s.faction.leaderId !== playerId(s)) throw new util.Fail("Only the leader can set a branch.");
    var tree = branchById(branchId);
    if (!tree) throw new util.Fail("There is no such branch.");
    var n = Math.round(slot || 0);
    if (n < 1 || n > BRANCH_MAX) throw new util.Fail("A faction runs " + BRANCH_MAX + " branches at most.");
    var open = branchSlots(s);
    if (n > open) {
      throw new util.Fail("Branch slot " + n + " is not open. It needs " + BRANCH_SLOT_UNLOCK[n] + " upgrades.");
    }
    var list = branchList(s), i;
    for (i = 0; i < list.length; i++) {
      if (list[i].slot === n) throw new util.Fail("That slot already holds a branch.");
      if (list[i].id === tree.id) throw new util.Fail("You already run that branch.");
    }
    var cost = branchCost(BRANCH_BASE_RESPECT, n);
    if (respectOf(s) < cost) throw new util.Fail("You need " + cost + " respect for that slot.");
    s.faction.respect = round2(s.faction.respect - cost);
    list.push({ id: tree.id, slot: n, setAt: now });
    return { ok: true, branch: tree.id, slot: n, cost: cost, respect: respectOf(s), slots: open };
  }

  /* Torn: a special can be unset only after 72 hours. No respect comes back. */
  function branchUnset(s, branchId, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    if (s.faction.leaderId !== playerId(s)) throw new util.Fail("Only the leader can unset a branch.");
    var list = branchList(s), i, row = null;
    for (i = 0; i < list.length; i++) if (list[i].id === branchId) row = list[i];
    if (!row) throw new util.Fail("You do not run that branch.");
    if (now - (row.setAt || 0) < BRANCH_LOCK_MS) {
      throw new util.Fail("A branch cannot be unset for 72 hours after it is set.");
    }
    list.splice(list.indexOf(row), 1);
    return { ok: true, unset: row.id, slot: row.slot, branches: list.length };
  }

  /* Every percentage the running branches give, added up. Only the rows that
     point at a system this city has carry a value. */
  function branchMods(s) {
    var out = {}, list = (s.faction && s.faction.branches) || [], i, j, tree, row;
    for (i = 0; i < list.length; i++) {
      tree = branchById(list[i].id);
      if (!tree) continue;
      for (j = 0; j < tree.rows.length; j++) {
        row = tree.rows[j];
        if (!row.apply) continue;
        out[row.apply] = (out[row.apply] || 0) + row.value;
      }
    }
    return out;
  }

  function branchBonus(s, key) { return branchMods(s)[key] || 0; }

  /* The flat nerve the Criminality branch adds. */
  function branchNerve(s) { return branchBonus(s, "nerve"); }

  /* ------------------------------------------------------------ faction armory
     s.faction.inventory is item id to quantity, and s.faction.armory holds the
     deposited points. */

  function armoryOf(s) {
    var f = s.faction;
    f.armory = (f.armory && typeof f.armory === "object") ? f.armory : {};
    f.armory.points = f.armory.points || 0;
    return f.armory;
  }

  /* Ours: an older save kept the items in armory.items. They move over once. */
  function inventoryOf(s) {
    var f = s.faction || (s.faction = {}), k;
    if (!f.inventory || typeof f.inventory !== "object") {
      f.inventory = {};
      var old = (f.armory && f.armory.items) || {};
      for (k in old) if (Object.prototype.hasOwnProperty.call(old, k)) f.inventory[k] = old[k];
    }
    if (f.armory && f.armory.items) delete f.armory.items;
    return f.inventory;
  }

  function inventoryCount(s) {
    var map = inventoryOf(s), n = 0, k;
    for (k in map) if (Object.prototype.hasOwnProperty.call(map, k)) n += Math.max(0, map[k] || 0);
    return n;
  }

  /* The old name for the item count, kept for the pages that read it. */
  function armoryItemCount(s) { return inventoryCount(s); }

  /* Torn: an item that takes the inventory over 100,000 is refused with the
     page's own message. */
  function addToArmory(s, itemId, qty) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    var n = Math.round(qty == null ? 1 : qty);
    if (!(n > 0)) throw new util.Fail("Add at least one item.");
    var id = String(itemId == null ? "" : itemId).trim();
    if (!id) throw new util.Fail("Name the item.");
    if (inventoryCount(s) + n > ARMORY_ITEM_CAP) {
      throw new util.Fail("This action will cause the faction's inventory to be over the maximum item limit of " + thousands(ARMORY_ITEM_CAP));
    }
    var map = inventoryOf(s);
    map[id] = (map[id] || 0) + n;
    return { ok: true, item: id, qty: map[id], total: inventoryCount(s), cap: ARMORY_ITEM_CAP };
  }

  var armoryAdd = addToArmory;

  /* Torn: a player with a negative money balance cannot deposit points. */
  function armoryDepositPoints(s, qty) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    var n = Math.round(qty == null ? 1 : qty);
    if (!(n > 0)) throw new util.Fail("Deposit at least one point.");
    if ((s.player.cash || 0) < 0) {
      throw new util.Fail("You cannot deposit points while your balance is negative.");
    }
    if ((s.player.points || 0) < n) throw new util.Fail("You do not hold that many points.");
    s.player.points -= n;
    var a = armoryOf(s);
    a.points += n;
    return { ok: true, deposited: n, points: a.points, held: s.player.points };
  }

  function armoryPoints(s) { return (s.faction && s.faction.armory && s.faction.armory.points) || 0; }

  /* ------------------------------------------------------ organized crimes
     s.faction.oc holds the scope pool, the completed count, the split, the
     running crime and the log. */

  var OC_SCOPE_START = 25;
  var OC_SCOPE_MAX = 100;
  var OC_SCOPE_PER_DAY = 1;
  var OC_GENERATED_MS = 7 * util.DAY;
  var OC_PLAN_MS = 24 * util.HOUR;
  var OC_EXEC_WINDOW_MS = 60 * 1000;
  var OC_DEFAULT_SPLIT = 50;
  var OC_XP_PER_DIFFICULTY = 40;

  /* Ours: the page prints a role's item and never says which item is a
     material and which is a tool. A material is used up at execution; a tool
     is only needed and stays in the armory. */
  var OC_MATERIALS = {
    shaving_foam: true, dog_treats: true, spray_paint_pink: true,
    molotov_cocktail: true, brick: true, cell_phone: true, id_badge: true,
    atm_key: true
  };
  var OC_TOOLS = {
    lockpicks: true, net: true, megaphone: true, cassock: true,
    police_badge: true, jemmy: true
  };

  /* Torn: the five tiers, the upgrade that opens each one, the scope a
     generation costs and the scope a finished crime returns. */
  var OC_TIERS = [
    { id: "introductory", name: "Introductory", upgrade: "organized_i", scope: 1, reward: 2 },
    { id: "simple", name: "Simple", upgrade: "organized_ii", scope: 2, reward: 3 },
    { id: "intermediate", name: "Intermediate", upgrade: "organized_iii", scope: 3, reward: 4 },
    { id: "advanced", name: "Advanced", upgrade: "organized_iv", scope: 4, reward: 5 },
    { id: "elaborate", name: "Elaborate", upgrade: "organized_v", scope: 5, reward: 6 }
  ];

  /* The seven Introductory scenarios, as the page prints them. Two of them do
     not publish a reward, and the steps inside a scenario are not published
     for any of them: rewards: null and steps: null say so.
     https://wiki.torn.com/wiki/Organized_Crime_2.0 */
  var OC_SCENARIOS = [
    { id: "first_aid_and_abet", name: "First Aid and Abet", tier: "introductory",
      difficulty: 1, days: 3, members: 3,
      roles: [{ role: "Picklock", item: "lockpicks" },
        { role: "Decoy", item: "shaving_foam" },
        { role: "Pickpocket", item: null }],
      rewards: { money: null, respect: [20, 40], scope: null, items: [
        { item: "morphine", min: 4, max: 26 },
        { item: "box_of_medical_supplies", min: 1, max: 2 },
        { oneOf: [{ item: "small_first_aid_kit", min: 2, max: 2 },
          { item: "first_aid_kit", min: 3, max: 4 }] }
      ] } },
    { id: "mob_mentality", name: "Mob Mentality", tier: "introductory",
      difficulty: 1, days: 4, members: 4,
      roles: [{ role: "Looter", item: "jemmy" }, { role: "Looter", item: "jemmy" },
        { role: "Looter", item: null }, { role: "Looter", item: null }],
      rewards: { money: [673000, 1500000], respect: [30, 53], scope: null, items: [] } },
    { id: "pet_project", name: "Pet Project", tier: "introductory",
      difficulty: 1, days: 3, members: 3,
      roles: [{ role: "Kidnapper", item: "dog_treats" },
        { role: "Muscle", item: "net" },
        { role: "Picklock", item: "lockpicks" }],
      rewards: { money: [414000, 806000], respect: [19, 40], scope: null, items: [] } },
    { id: "disorderly_conduct", name: "Disorderly Conduct", tier: "introductory",
      difficulty: 2, days: 4, members: 4,
      roles: [{ role: "Vandal", item: "spray_paint_pink" },
        { role: "Arsonist", item: "molotov_cocktail" },
        { role: "Muscle", item: "brick" },
        { role: "Looter", item: "megaphone" }],
      rewards: null },
    { id: "thou_shalt_not_steal", name: "Thou Shalt Not Steal", tier: "introductory",
      difficulty: 2, days: 3, members: 3,
      roles: [{ role: "Picklock", item: "lockpicks" },
        { role: "Pickpocket", item: "cell_phone" },
        { role: "Thief", item: "cassock" }],
      rewards: null },
    { id: "cash_me_if_you_can", name: "Cash Me If You Can", tier: "introductory",
      difficulty: 2, days: 3, members: 3,
      roles: [{ role: "Thief", item: "id_badge" },
        { role: "Thief", item: "atm_key" },
        { role: "Lookout", item: null }],
      rewards: { money: [829000, 1601000], respect: [25, 51], scope: null, items: [] } },
    { id: "best_of_the_lot", name: "Best of the Lot", tier: "introductory",
      difficulty: 2, days: 4, members: 4,
      roles: [{ role: "Picklock", item: "lockpicks" },
        { role: "Car Thief", item: null },
        { role: "Muscle", item: null },
        { role: "Impersonator", item: "police_badge" }],
      rewards: { money: null, respect: [34, 69], scope: [2, 3], items: [
        { oneOf: [{ item: "mercia_slr", min: 1, max: 1 },
          { item: "echo_r8", min: 1, max: 1 },
          { item: "lola_458", min: 1, max: 1 }] }
      ] } }
  ];

  function ocOf(s) {
    var f = s.faction || (s.faction = {});
    f.oc = (f.oc && typeof f.oc === "object") ? f.oc : {};
    if (f.oc.scope == null) f.oc.scope = OC_SCOPE_START;
    if (f.oc.completed == null) f.oc.completed = 0;
    if (f.oc.split == null) f.oc.split = OC_DEFAULT_SPLIT;
    f.oc.log = Array.isArray(f.oc.log) ? f.oc.log : [];
    return f.oc;
  }

  function ocTierById(id) {
    var i;
    for (i = 0; i < OC_TIERS.length; i++) if (OC_TIERS[i].id === id) return OC_TIERS[i];
    return null;
  }

  function ocScenarioById(id) {
    var i;
    for (i = 0; i < OC_SCENARIOS.length; i++) if (OC_SCENARIOS[i].id === id) return OC_SCENARIOS[i];
    return null;
  }

  /* Torn: a tier opens with its upgrade. */
  function ocOpenTiers(s) {
    var owned = (s.faction && s.faction.upgrades) || {}, out = [], i;
    for (i = 0; i < OC_TIERS.length; i++) if (owned[OC_TIERS[i].upgrade]) out.push(OC_TIERS[i]);
    return out;
  }

  function ocTierOpen(s, id) {
    var open = ocOpenTiers(s), i;
    for (i = 0; i < open.length; i++) if (open[i].id === id) return true;
    return false;
  }

  /* Torn: a generated crime that is not finished after 7 days is gone. */
  function ocExpire(s, now) {
    var oc = s.faction && s.faction.oc;
    if (!oc || !oc.active) return false;
    if (now == null) now = RC.env.now();
    if (now < oc.active.expiresAt) return false;
    oc.log.push({ id: oc.active.id, scenario: oc.active.scenario, expiredAt: now });
    oc.active = null;
    return true;
  }

  /* Torn: a scenario of an open tier is drawn at random and costs its tier's
     scope. */
  function ocGenerate(s, now) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    if (now == null) now = RC.env.now();
    var oc = ocOf(s);
    if (oc.active) throw new util.Fail("One organized crime runs at a time.");
    var open = ocOpenTiers(s);
    if (!open.length) throw new util.Fail("Buy Organized Crime I before you plan a crime.");
    var pool = [], i, j;
    for (i = 0; i < OC_SCENARIOS.length; i++) {
      for (j = 0; j < open.length; j++) if (open[j].id === OC_SCENARIOS[i].tier) pool.push(OC_SCENARIOS[i]);
    }
    if (!pool.length) throw new util.Fail("That tier has no scenario yet.");
    var pick = pool[Math.min(pool.length - 1, Math.floor(RC.env.rnd() * pool.length))];
    var tier = ocTierById(pick.tier);
    if ((oc.scope || 0) < tier.scope) {
      throw new util.Fail("You need " + tier.scope + " scope to generate an " + tier.name + " crime.");
    }
    oc.scope -= tier.scope;
    var rows = [], r;
    for (r = 0; r < pick.roles.length; r++) {
      rows.push({ index: r, role: pick.roles[r].role, item: pick.roles[r].item, member: null, planMs: 0 });
    }
    oc.active = {
      id: RC.env.newId("oc"), scenario: pick.id, tier: pick.tier, name: pick.name,
      generatedAt: now, expiresAt: now + OC_GENERATED_MS,
      phase: "planning", step: -1, stepAt: now, paused: false, readyAt: 0, rows: rows
    };
    return { ok: true, crime: oc.active.id, scenario: pick.id, tier: pick.tier,
      members: rows.length, scope: oc.scope, expiresAt: oc.active.expiresAt };
  }

  function ocNextFilled(a, from) {
    var i, row;
    for (i = from + 1; i < a.rows.length; i++) {
      row = a.rows[i];
      if (row.member && row.planMs < OC_PLAN_MS) return i;
    }
    return -1;
  }

  function ocFilled(a) {
    var i, n = 0;
    for (i = 0; i < a.rows.length; i++) if (a.rows[i].member) n += 1;
    return n;
  }

  function ocAllPlanned(a) {
    var i, row;
    if (!a.rows.length) return false;
    for (i = 0; i < a.rows.length; i++) {
      row = a.rows[i];
      if (!row.member || row.planMs < OC_PLAN_MS) return false;
    }
    return true;
  }

  /* Torn: each member plans for 24 hours, then the turn moves on. A group that
     is not full and has no member after the current one pauses. */
  function ocAdvance(s, now) {
    var oc = s.faction && s.faction.oc, a = oc && oc.active;
    if (!a || a.phase !== "planning") return a;
    if (now == null) now = RC.env.now();
    if (a.paused || a.step < 0) return a;
    var guard = 0, row, next;
    while (guard++ < 500) {
      row = a.rows[a.step];
      if (!row || !row.member) break;
      if (now - a.stepAt < OC_PLAN_MS) break;
      row.planMs += OC_PLAN_MS;
      next = ocNextFilled(a, a.step);
      a.stepAt += OC_PLAN_MS;
      if (next < 0) {
        if (ocAllPlanned(a)) {
          a.phase = "ready";
          a.readyAt = a.stepAt;
          a.paused = false;
        } else {
          a.paused = true;
          a.step = -1;
        }
        break;
      }
      a.step = next;
    }
    return a;
  }

  /* Torn: a member joins a free role, and a jailed member may join. Planning
     starts at the moment of the first join. */
  function ocJoin(s, index, memberId, now) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    if (now == null) now = RC.env.now();
    if (ocExpire(s, now)) throw new util.Fail("That crime expired.");
    var oc = ocOf(s), a = oc.active;
    if (!a) throw new util.Fail("There is no organized crime to join.");
    if (a.phase !== "planning") throw new util.Fail("That crime is past planning.");
    ocAdvance(s, now);
    if (a.phase !== "planning") throw new util.Fail("That crime is past planning.");
    var i, row = null;
    for (i = 0; i < a.rows.length; i++) if (a.rows[i].index === Math.round(index)) row = a.rows[i];
    if (!row) throw new util.Fail("That role is not on this crime.");
    var id = memberId == null ? playerId(s) : String(memberId);
    for (i = 0; i < a.rows.length; i++) {
      if (a.rows[i].member === id) throw new util.Fail("That person already holds a role here.");
    }
    if (row.member) throw new util.Fail("That role is taken.");
    row.member = id;
    row.joinedAt = now;
    if (a.step < 0) {
      a.step = row.index;
      a.stepAt = now;
      a.paused = false;
    }
    return { ok: true, crime: a.id, role: row.role, member: id, filled: ocFilled(a),
      members: a.rows.length, step: a.step };
  }

  /* Ours: a member who has not started leaves without a trace. A member who
     has started hands the elapsed time to the next member in the queue; when
     there is no next member the progress is lost and the crime pauses. */
  function ocLeave(s, memberId, now) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    if (now == null) now = RC.env.now();
    var oc = ocOf(s), a = oc.active;
    if (!a) throw new util.Fail("There is no organized crime to leave.");
    ocAdvance(s, now);
    var id = memberId == null ? playerId(s) : String(memberId);
    var at = -1, i;
    for (i = 0; i < a.rows.length; i++) if (a.rows[i].member === id) at = i;
    if (at === -1) throw new util.Fail("That person is not on this crime.");
    var row = a.rows[at];
    var started = row.planMs > 0 || at === a.step;
    if (!started) {
      row.member = null;
      return { ok: true, left: id, effect: "none", movedMs: 0, filled: ocFilled(a) };
    }
    var elapsed = row.planMs + (at === a.step ? Math.max(0, now - a.stepAt) : 0);
    row.member = null;
    row.planMs = 0;
    var next = ocNextFilled(a, at);
    if (next < 0) {
      a.paused = true;
      a.step = -1;
      return { ok: true, left: id, effect: "lost", movedMs: 0, filled: ocFilled(a) };
    }
    a.step = next;
    a.stepAt = now - elapsed;
    a.paused = false;
    return { ok: true, left: id, effect: "moved", movedMs: elapsed, to: a.rows[next].role };
  }

  /* Ours: what the published page does not give, worked out here. */
  function ocChance(scenario, stats) {
    var d = Math.max(1, (scenario && scenario.difficulty) || 1);
    var fromStats = Math.min(0.35, (stats || 0) / (20000 * d));
    return util.clamp(0.85 - 0.12 * d + fromStats, 0.05, 0.95);
  }

  /* Torn: every member must be out of hospital, not travelling, and hold the
     item the role calls for. Only the player has those states in this city. */
  function ocBlockers(s, now) {
    var oc = s.faction && s.faction.oc, a = oc && oc.active, out = [], i, row;
    if (!a) return ["there is no organized crime"];
    if (now == null) now = RC.env.now();
    /* Ours: every member whose state this city holds is checked. A member
       whose state is elsewhere is not assumed healthy; ocUnchecked names it. */
    for (i = 0; i < a.rows.length; i++) {
      row = a.rows[i];
      if (!row.member) continue;
      var st = ocMemberState(s, row.member);
      if (!st) continue;
      var who = row.member === playerId(s) ? "you" : ((memberNamed(s.faction, row.member) || {}).name || row.member);
      if ((st.hospitalUntil || 0) > now) out.push(who === "you" ? "you are in hospital" : who + " is in hospital");
      if (st.travel) out.push(who === "you" ? "you are travelling" : who + " is travelling");
    }
    for (i = 0; i < a.rows.length; i++) {
      row = a.rows[i];
      if (!row.member) { out.push("the " + row.role + " seat is empty"); continue; }
      if (row.item && (inventoryOf(s)[row.item] || 0) < 1) {
        out.push("the faction holds no " + row.item.replace(/_/g, " "));
      }
    }
    return out;
  }

  function ocItemValue(row) {
    var price = 100;
    if (RC.shops && RC.shops.priceOf) price = RC.shops.priceOf(row.item);
    return Math.round(price) * Math.max(0, row.qty || 0);
  }

  /* Ours: the split is a percentage the faction keeps, and the members share
     the rest equally. */
  function ocSplit(s) {
    var oc = ocOf(s);
    return util.clamp(oc.split == null ? OC_DEFAULT_SPLIT : oc.split, 0, 100);
  }

  function ocSetSplit(s, split) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    var v = Number(split);
    if (!isFinite(v) || v < 0 || v > 100) throw new util.Fail("The faction's cut is between 0 and 100 percent.");
    var oc = ocOf(s);
    oc.split = Math.round(v * 10) / 10;
    return { ok: true, split: oc.split };
  }

  /* The reward rows a success pays, rolled from the printed ranges. */
  function ocRollReward(sc) {
    var out = { money: 0, respect: 0, scope: 0, items: [] };
    var rw = sc && sc.rewards;
    if (!rw) return out;
    if (rw.money) out.money = util.irnd(rw.money[0], rw.money[1]);
    if (rw.respect) out.respect = util.irnd(rw.respect[0], rw.respect[1]);
    if (rw.scope) out.scope = util.irnd(rw.scope[0], rw.scope[1]);
    var rows = rw.items || [], i, row, pickRow;
    for (i = 0; i < rows.length; i++) {
      row = rows[i];
      if (row.oneOf) {
        pickRow = row.oneOf[Math.min(row.oneOf.length - 1, Math.floor(RC.env.rnd() * row.oneOf.length))];
        out.items.push({ item: pickRow.item, qty: util.irnd(pickRow.min, pickRow.max) });
      } else {
        out.items.push({ item: row.item, qty: util.irnd(row.min, row.max) });
      }
    }
    return out;
  }

  /* Torn: materials are spent and tools are only needed. Ours: which item is
     which, because the page prints the item and not its kind. One material is
     spent for every role that calls for it; a tool stays. */
  function ocItemKind(item) {
    if (OC_MATERIALS[item]) return "material";
    if (OC_TOOLS[item]) return "tool";
    return null;
  }

  function ocMaterials(sc) {
    var roles = (sc && sc.roles) || [], out = [], i, item;
    for (i = 0; i < roles.length; i++) {
      item = roles[i].item;
      if (item && OC_MATERIALS[item]) out.push(item);
    }
    return out;
  }

  function ocSpend(s, sc) {
    var spent = [], map = inventoryOf(s), rows = ocMaterials(sc), i;
    for (i = 0; i < rows.length; i++) {
      map[rows[i]] = Math.max(0, (map[rows[i]] || 0) - 1);
      spent.push(rows[i]);
    }
    return spent;
  }

  /* Ours: the city holds the player and its own bots. The player's state is
     s.player, a bot's state is s.faction.oc.states[<id>], and a roster member
     has one only when its row carries the fields. Any other member's state is
     not in this city, so this returns null for it. */
  function ocMemberState(s, id) {
    if (!id) return null;
    if (id === playerId(s)) return s.player;
    var oc = s.faction && s.faction.oc;
    var bot = oc && oc.states && oc.states[id];
    if (bot && typeof bot === "object") return bot;
    var row = memberNamed(s.faction, id);
    if (row && (row.hospitalUntil != null || row.travel != null || row.jailUntil != null)) return row;
    return null;
  }

  function ocUnchecked(s) {
    var a = s.faction && s.faction.oc && s.faction.oc.active, out = [], i, row;
    if (!a) return out;
    for (i = 0; i < a.rows.length; i++) {
      row = a.rows[i];
      if (row.member && !ocMemberState(s, row.member)) out.push(row.member);
    }
    return out;
  }

  /* Ours: a member's own record takes the share when the member is not the
     player: a bot's state, or the roster row. An id in neither keeps its money
     and its experience in s.faction.oc.unpaid, because the city cannot pay it. */
  function ocCredit(s, id, money, xp) {
    var oc = ocOf(s), bot, row;
    if (id === playerId(s)) {
      s.player.cash = (s.player.cash || 0) + money;
      s.player.crimeXp = (s.player.crimeXp || 0) + xp;
      return "player";
    }
    bot = oc.states && oc.states[id];
    if (bot && typeof bot === "object") {
      bot.cash = (bot.cash || 0) + money;
      bot.crimeXp = (bot.crimeXp || 0) + xp;
      return "bot";
    }
    row = memberNamed(s.faction, id);
    if (row) {
      row.cash = (row.cash || 0) + money;
      row.crimeXp = (row.crimeXp || 0) + xp;
      return "roster";
    }
    oc.unpaid = (oc.unpaid && typeof oc.unpaid === "object") ? oc.unpaid : {};
    var held = oc.unpaid[id] || (oc.unpaid[id] = { money: 0, xp: 0 });
    held.money += money;
    held.xp += xp;
    return "unpaid";
  }

  function ocPay(s, sc, reward, now) {
    var f = s.faction, cut = ocSplit(s);
    var a = ocOf(s).active, seats = Math.max(1, (a && a.rows.length) || 1);
    var xpEach = OC_XP_PER_DIFFICULTY * Math.max(1, sc.difficulty || 1);
    var out = { respect: reward.respect, money: reward.money, items: reward.items,
      factionMoney: 0, playerMoney: 0, itemValue: 0, itemCash: 0, split: cut,
      xp: xpEach, shares: [] };
    addRespect(s, reward.respect);

    var factionMoney = Math.round(reward.money * cut / 100);
    var eachMoney = Math.round((reward.money - factionMoney) / seats);
    f.vault = (f.vault || 0) + factionMoney;
    out.factionMoney = factionMoney;

    var map = inventoryOf(s), i, value = 0, row, id;
    for (i = 0; i < reward.items.length; i++) {
      map[reward.items[i].item] = (map[reward.items[i].item] || 0) + reward.items[i].qty;
      value += ocItemValue(reward.items[i]);
    }
    out.itemValue = value;

    /* Every filled seat is a member of the crime, and every member takes an
       equal share. The faction keeps its cut, and the items stay with it. */
    var parts = [], seen = {};
    for (i = 0; i < a.rows.length; i++) {
      row = a.rows[i];
      id = row.member;
      if (!id || seen[id]) continue;
      seen[id] = true;
      parts.push({ member: id, money: eachMoney, xp: xpEach, itemCash: 0 });
    }

    /* Ours: the members' share of the item reward's market value comes out of
       the faction's money, and a short purse pays what it holds. */
    var owed = Math.round(value * (100 - cut) / 100);
    var eachItem = Math.round(owed / seats), paid;
    for (i = 0; i < parts.length; i++) {
      paid = Math.min(eachItem, Math.max(0, f.vault || 0));
      f.vault = (f.vault || 0) - paid;
      parts[i].itemCash = paid;
      out.itemCash += paid;
    }

    for (i = 0; i < parts.length; i++) {
      parts[i].to = ocCredit(s, parts[i].member, parts[i].money + parts[i].itemCash, parts[i].xp);
      if (parts[i].member === playerId(s)) out.playerMoney = parts[i].money;
      out.shares.push(parts[i]);
    }
    return out;
  }

  /* Torn: after execution the crime is completed, whether it worked or not. */
  function ocExecute(s, now) {
    if (!hasFaction(s)) throw new util.Fail("You are not in a faction.");
    if (now == null) now = RC.env.now();
    if (ocExpire(s, now)) throw new util.Fail("That crime expired.");
    var oc = ocOf(s), a = oc.active;
    if (!a) throw new util.Fail("There is no organized crime to run.");
    ocAdvance(s, now);
    if (a.phase !== "ready") throw new util.Fail("The planning is not finished.");
    if (now - a.readyAt >= OC_EXEC_WINDOW_MS) throw new util.Fail("The execution window closed.");
    var blockers = ocBlockers(s, now);
    if (blockers.length) throw new util.Fail("You cannot run it: " + blockers[0] + ".");

    var sc = ocScenarioById(a.scenario), tier = ocTierById(a.tier);
    var id = a.id, seatCount = a.rows.length;
    var chance = ocChance(sc, util.battleTotal(s));
    var success = RC.env.rnd() < chance;

    var spent = ocSpend(s, sc);
    var unchecked = ocUnchecked(s);
    var reward = success ? ocRollReward(sc) : { money: 0, respect: 0, scope: 0, items: [] };
    var paidOut = success ? ocPay(s, sc, reward, now) : null;

    oc.completed += 1;
    oc.scope = Math.min(OC_SCOPE_MAX, (oc.scope || 0) + (tier ? tier.reward : 0));
    oc.active = null;
    var entry = { id: id, scenario: sc.id, success: success, at: now, chance: chance,
      respect: reward.respect, scope: tier ? tier.reward : 0 };
    oc.log.push(entry);
    /* M23: the choice in Organized Crime goes in the player's log. */
    if (RC.events) {
      RC.events.append(s, "oc", "Organized Crime " + sc.name + " " + (success ? "succeeded" : "failed") +
        " for " + seatCount + " members.", { at: now, data: { crime: id, success: success } });
    }
    return { ok: true, crime: id, scenario: sc.id, success: success, chance: chance,
      completed: oc.completed, members: seatCount, reward: reward, payout: paidOut,
      materials: spent, unchecked: unchecked, scope: oc.scope };
  }

  /* The day: one more scope point, then the planning queue and the 7 days. */
  function ocDay(s, now) {
    if (!hasFaction(s)) return null;
    if (now == null) now = RC.env.now();
    var oc = ocOf(s);
    var day = RC.clock.dayKey(now);
    if (oc.lastScopeDay !== day) {
      oc.scope = Math.min(OC_SCOPE_MAX, (oc.scope || 0) + OC_SCOPE_PER_DAY);
      oc.lastScopeDay = day;
    }
    ocAdvance(s, now);
    ocExpire(s, now);
    return oc;
  }

  /* Ours: the branch bonuses feed the one place that collects each kind of
     bonus already, so the systems that ask for it need no change beyond the
     stat-by-stat gym key. */
  RC.registry.addBonusSource(function (s, key) {
    var mods = branchMods(s);
    return mods[key] || 0;
  });

  function dayTick(s, now) {
    if (now == null) now = RC.env.now();
    if (!hasFaction(s)) return null;
    if (respectOf(s) <= 0) return collapse(s, now);
    transferLeadership(s, now);
    ocDay(s, now);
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
  RC.actions.register("factionBranch", function (s, body) { return branchSet(s, body.branch, body.slot); });
  RC.actions.register("factionBranchUnset", function (s, body) { return branchUnset(s, body.branch); });
  RC.actions.register("factionArmoryAdd", function (s, body) { return addToArmory(s, body.item, body.qty); });
  RC.actions.register("factionArmoryPoints", function (s, body) { return armoryDepositPoints(s, body.points); });
  RC.actions.register("factionOcGenerate", function (s) { return ocGenerate(s); });
  RC.actions.register("factionOcJoin", function (s, body) { return ocJoin(s, body.role, body.member); });
  RC.actions.register("factionOcLeave", function (s, body) { return ocLeave(s, body.member); });
  RC.actions.register("factionOcExecute", function (s) { return ocExecute(s); });
  RC.actions.register("factionOcSplit", function (s, body) { return ocSetSplit(s, body.split); });

  RC.faction = {
    UPGRADES: UPGRADES,
    BRANCHES: BRANCHES,
    BRANCH_MAX: BRANCH_MAX,
    BRANCH_BASE_RESPECT: BRANCH_BASE_RESPECT,
    BRANCH_LOCK_MS: BRANCH_LOCK_MS,
    BRANCH_SLOT_UNLOCK: BRANCH_SLOT_UNLOCK,
    ARMORY_ITEM_CAP: ARMORY_ITEM_CAP,
    TERRITORY_HOLD_MS: TERRITORY_HOLD_MS,
    CHALLENGES: CHALLENGES,
    challengeMet: challengeMet,
    heldForLong: heldForLong,
    bestChain: bestChain,
    inventoryOf: inventoryOf,
    inventoryCount: inventoryCount,
    addToArmory: addToArmory,
    branchById: branchById,
    branchCost: branchCost,
    ownedUpgradeCount: ownedUpgradeCount,
    branchSlots: branchSlots,
    branchSet: branchSet,
    branchUnset: branchUnset,
    branchMods: branchMods,
    branchNerve: branchNerve,
    armoryItemCount: armoryItemCount,
    armoryAdd: armoryAdd,
    armoryDepositPoints: armoryDepositPoints,
    armoryPoints: armoryPoints,
    OC_TIERS: OC_TIERS,
    OC_SCENARIOS: OC_SCENARIOS,
    OC_SCOPE_START: OC_SCOPE_START,
    OC_SCOPE_MAX: OC_SCOPE_MAX,
    OC_SCOPE_PER_DAY: OC_SCOPE_PER_DAY,
    OC_GENERATED_MS: OC_GENERATED_MS,
    OC_PLAN_MS: OC_PLAN_MS,
    OC_EXEC_WINDOW_MS: OC_EXEC_WINDOW_MS,
    OC_DEFAULT_SPLIT: OC_DEFAULT_SPLIT,
    OC_XP_PER_DIFFICULTY: OC_XP_PER_DIFFICULTY,
    OC_MATERIALS: OC_MATERIALS,
    OC_TOOLS: OC_TOOLS,
    ocOf: ocOf,
    ocItemKind: ocItemKind,
    ocMaterials: ocMaterials,
    ocSpend: ocSpend,
    ocMemberState: ocMemberState,
    ocUnchecked: ocUnchecked,
    ocTierById: ocTierById,
    ocScenarioById: ocScenarioById,
    ocOpenTiers: ocOpenTiers,
    ocTierOpen: ocTierOpen,
    ocAdvance: ocAdvance,
    ocExpire: ocExpire,
    ocGenerate: ocGenerate,
    ocJoin: ocJoin,
    ocLeave: ocLeave,
    ocChance: ocChance,
    ocBlockers: ocBlockers,
    ocExecute: ocExecute,
    ocRollReward: ocRollReward,
    ocSplit: ocSplit,
    ocSetSplit: ocSetSplit,
    ocItemValue: ocItemValue,
    ocDay: ocDay,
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
