/* M7 - systems/gear.js
 *
 * Every weapon and every armour piece Torn lists, imported whole. Combat and
 * the shops both read this file; nothing else does.
 *
 * Owns:  WEAPONS, ARMOR, GEAR_BY_ID, weaponById, armorById, gearStat,
 *        rollPiece, ammoFor.
 * Needs: RC.util.
 * Exposes: RC.gear.
 *
 * Torn numbers, with the page each came from:
 *   - 146 weapons across four slots (Primary, Secondary, Melee, Temporary),
 *     each with a damage range, an accuracy range, a stealth figure, a type and
 *     a source, plus the ammo table for the guns: ammo, clip size, price and
 *     ammo types. https://wiki.torn.com/wiki/Weapon
 *   - 67 armour pieces with an armour rating range between 20.00 and 60.00,
 *     worn in five slots: helmet, body, pants, gloves, boots.
 *     https://wiki.torn.com/wiki/Armor
 *   - The rating is read as a straight percentage off incoming damage, so a
 *     60.00 rating takes 60 percent off. https://wiki.torn.com/wiki/Armor
 *
 * Ours, not Torn's: the item ids (a slug of the name), the two rolls that pick
 * a damage figure and an accuracy figure inside the published ranges (issue
 * #69 part 7), and the slot a piece lands in when its name does not say (a
 * vest and a jacket both cover the body).
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Ours: how far a legacy armor piece can roll above the bottom of its range. */
  var ROLL_TOP = 5.00;
  function rollIn(range, v) {
    if (!range) return 0;
    var lo = range[0], hi = range[1];
    return Math.round((lo + (hi - lo) * v) * 100) / 100;
  }

  /* 185 weapons from /v2/torn/items (base damage and base accuracy).
     The two published rolls run from the base figure to base + 5. */
  var WEAPONS = [
    { id: "hammer", tornId: 1, name: "Hammer", slot: "melee", damage: [17, 22], accuracy: [55, 60], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "baseball_bat", tornId: 2, name: "Baseball Bat", slot: "melee", damage: [16, 21], accuracy: [57, 62], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "crowbar", tornId: 3, name: "Crowbar", slot: "melee", damage: [20, 25], accuracy: [52, 57], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "knuckle_dusters", tornId: 4, name: "Knuckle Dusters", slot: "melee", damage: [11, 16], accuracy: [62, 67], stealth: 7.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pen_knife", tornId: 5, name: "Pen Knife", slot: "melee", damage: [21, 26], accuracy: [45, 50], stealth: 8.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "kitchen_knife", tornId: 6, name: "Kitchen Knife", slot: "melee", damage: [25, 30], accuracy: [55, 60], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dagger", tornId: 7, name: "Dagger", slot: "melee", damage: [28, 33], accuracy: [60, 65], stealth: 7.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "axe", tornId: 8, name: "Axe", slot: "melee", damage: [34, 39], accuracy: [52, 57], stealth: 5.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "scimitar", tornId: 9, name: "Scimitar", slot: "melee", damage: [40, 45], accuracy: [58, 63], stealth: 5.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "chainsaw", tornId: 10, name: "Chainsaw", slot: "melee", damage: [61, 66], accuracy: [23, 28], stealth: 3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "samurai_sword", tornId: 11, name: "Samurai Sword", slot: "melee", damage: [58, 63], accuracy: [52, 57], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "glock_17", tornId: 12, name: "Glock 17", slot: "secondary", damage: [28, 33], accuracy: [53, 58], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "raven_mp25", tornId: 13, name: "Raven MP25", slot: "secondary", damage: [29, 34], accuracy: [52, 57], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ruger_57", tornId: 14, name: "Ruger 57", slot: "secondary", damage: [32, 37], accuracy: [56, 61], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "beretta_m9", tornId: 15, name: "Beretta M9", slot: "secondary", damage: [36, 41], accuracy: [54, 59], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "usp", tornId: 16, name: "USP", slot: "secondary", damage: [44, 49], accuracy: [58, 63], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "beretta_92fs", tornId: 17, name: "Beretta 92FS", slot: "secondary", damage: [48, 53], accuracy: [51, 56], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "fiveseven", tornId: 18, name: "Fiveseven", slot: "secondary", damage: [52, 57], accuracy: [49, 54], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "magnum", tornId: 19, name: "Magnum", slot: "secondary", damage: [55, 60], accuracy: [38, 43], stealth: 3.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "desert_eagle", tornId: 20, name: "Desert Eagle", slot: "secondary", damage: [59, 64], accuracy: [36, 41], stealth: 4.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_92g_berettas", tornId: 21, name: "Dual 92G Berettas", slot: "secondary", damage: [64, 69], accuracy: [30, 35], stealth: 3.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "sawed_off_shotgun", tornId: 22, name: "Sawed-Off Shotgun", slot: "primary", damage: [41, 46], accuracy: [63, 68], stealth: 2.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "benelli_m1_tactical", tornId: 23, name: "Benelli M1 Tactical", slot: "primary", damage: [39, 44], accuracy: [65, 70], stealth: 2.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "mp5_navy", tornId: 24, name: "MP5 Navy", slot: "primary", damage: [45, 50], accuracy: [51, 56], stealth: 3.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "p90", tornId: 25, name: "P90", slot: "primary", damage: [48, 53], accuracy: [51, 56], stealth: 3.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ak_47", tornId: 26, name: "AK-47", slot: "primary", damage: [56, 61], accuracy: [52, 57], stealth: 2.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "m4a1_colt_carbine", tornId: 27, name: "M4A1 Colt Carbine", slot: "primary", damage: [55, 60], accuracy: [47, 52], stealth: 2.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "benelli_m4_super", tornId: 28, name: "Benelli M4 Super", slot: "primary", damage: [59, 64], accuracy: [55, 60], stealth: 2.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "m16_a2_rifle", tornId: 29, name: "M16 A2 Rifle", slot: "primary", damage: [61, 66], accuracy: [47, 52], stealth: 2.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "steyr_aug", tornId: 30, name: "Steyr AUG", slot: "primary", damage: [64, 69], accuracy: [45, 50], stealth: 2.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "m249_saw", tornId: 31, name: "M249 SAW", slot: "primary", damage: [67, 72], accuracy: [41, 46], stealth: 2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "minigun", tornId: 63, name: "Minigun", slot: "primary", damage: [72, 77], accuracy: [28, 33], stealth: 1.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "snow_cannon", tornId: 76, name: "Snow Cannon", slot: "primary", damage: [52, 57], accuracy: [24, 29], stealth: 3.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "neutrilux_2000", tornId: 98, name: "Neutrilux 2000", slot: "primary", damage: [59, 64], accuracy: [24, 29], stealth: 2.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "springfield_1911", tornId: 99, name: "Springfield 1911", slot: "secondary", damage: [33, 38], accuracy: [57, 62], stealth: 4.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "egg_propelled_launcher", tornId: 100, name: "Egg Propelled Launcher", slot: "primary", damage: [64, 69], accuracy: [24, 29], stealth: 3.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "9mm_uzi", tornId: 108, name: "9mm Uzi", slot: "primary", damage: [65, 70], accuracy: [43, 48], stealth: 3.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "rpg_launcher", tornId: 109, name: "RPG Launcher", slot: "secondary", damage: [77, 82], accuracy: [39, 44], stealth: 0.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "leather_bullwhip", tornId: 110, name: "Leather Bullwhip", slot: "melee", damage: [27, 32], accuracy: [52, 57], stealth: 5.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ninja_claws", tornId: 111, name: "Ninja Claws", slot: "melee", damage: [39, 44], accuracy: [51, 56], stealth: 7.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "yasukuni_sword", tornId: 146, name: "Yasukuni Sword", slot: "melee", damage: [65, 70], accuracy: [49, 54], stealth: 5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "rusty_sword", tornId: 147, name: "Rusty Sword", slot: "melee", damage: [22, 27], accuracy: [15, 20], stealth: 5.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "wand_of_destruction", tornId: 170, name: "Wand of Destruction", slot: "melee", damage: [60, 65], accuracy: [24, 29], stealth: 5.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "butterfly_knife", tornId: 173, name: "Butterfly Knife", slot: "melee", damage: [24, 29], accuracy: [55, 60], stealth: 8.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "xm8_rifle", tornId: 174, name: "XM8 Rifle", slot: "primary", damage: [50, 55], accuracy: [56, 61], stealth: 2.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "taser", tornId: 175, name: "Taser", slot: "secondary", damage: [1, 6], accuracy: [54, 59], stealth: 6.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "cobra_derringer", tornId: 177, name: "Cobra Derringer", slot: "secondary", damage: [61, 66], accuracy: [53, 58], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "s_and_w_revolver", tornId: 189, name: "S&W Revolver", slot: "secondary", damage: [42, 47], accuracy: [54, 59], stealth: 3.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "claymore_sword", tornId: 217, name: "Claymore Sword", slot: "melee", damage: [57, 62], accuracy: [49, 54], stealth: 4.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "crossbow", tornId: 218, name: "Crossbow", slot: "secondary", damage: [35, 40], accuracy: [63, 68], stealth: 4.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "enfield_sa_80", tornId: 219, name: "Enfield SA-80", slot: "primary", damage: [63, 68], accuracy: [55, 60], stealth: 3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "grenade", tornId: 220, name: "Grenade", slot: "temporary", damage: [86, 91], accuracy: [106, 111], stealth: 4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "stick_grenade", tornId: 221, name: "Stick Grenade", slot: "temporary", damage: [87, 92], accuracy: [97, 102], stealth: 3.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "flash_grenade", tornId: 222, name: "Flash Grenade", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "jackhammer", tornId: 223, name: "Jackhammer", slot: "primary", damage: [69, 74], accuracy: [52, 57], stealth: 2.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "swiss_army_knife", tornId: 224, name: "Swiss Army Knife", slot: "melee", damage: [23, 28], accuracy: [52, 57], stealth: 8.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "mag_7", tornId: 225, name: "Mag 7", slot: "primary", damage: [56, 61], accuracy: [62, 67], stealth: 2.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "smoke_grenade", tornId: 226, name: "Smoke Grenade", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "spear", tornId: 227, name: "Spear", slot: "melee", damage: [38, 43], accuracy: [48, 53], stealth: 5.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "vektor_cr_21", tornId: 228, name: "Vektor CR-21", slot: "primary", damage: [50, 55], accuracy: [48, 53], stealth: 3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "claymore_mine", tornId: 229, name: "Claymore Mine", slot: "temporary", damage: [83, 88], accuracy: [27, 32], stealth: 3.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "flare_gun", tornId: 230, name: "Flare Gun", slot: "secondary", damage: [18, 23], accuracy: [22, 27], stealth: 4.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "heckler_and_koch_sl8", tornId: 231, name: "Heckler & Koch SL8", slot: "primary", damage: [60, 65], accuracy: [46, 51], stealth: 2.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "sig_550", tornId: 232, name: "SIG 550", slot: "primary", damage: [62, 67], accuracy: [50, 55], stealth: 2.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bt_mp9", tornId: 233, name: "BT MP9", slot: "secondary", damage: [61, 66], accuracy: [55, 60], stealth: 3.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "chain_whip", tornId: 234, name: "Chain Whip", slot: "melee", damage: [31, 36], accuracy: [52, 57], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "wooden_nunchaku", tornId: 235, name: "Wooden Nunchaku", slot: "melee", damage: [22, 27], accuracy: [59, 64], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "kama", tornId: 236, name: "Kama", slot: "melee", damage: [35, 40], accuracy: [55, 60], stealth: 6.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "kodachi", tornId: 237, name: "Kodachi", slot: "melee", damage: [62, 67], accuracy: [56, 61], stealth: 4.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "sai", tornId: 238, name: "Sai", slot: "melee", damage: [29, 34], accuracy: [52, 57], stealth: 6.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ninja_star", tornId: 239, name: "Ninja Star", slot: "temporary", damage: [67, 72], accuracy: [67, 72], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "type_98_anti_tank", tornId: 240, name: "Type 98 Anti Tank", slot: "secondary", damage: [78, 83], accuracy: [25, 30], stealth: 1.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bushmaster_carbon_15", tornId: 241, name: "Bushmaster Carbon 15", slot: "primary", damage: [50, 55], accuracy: [57, 62], stealth: 2.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "heg", tornId: 242, name: "HEG", slot: "temporary", damage: [90, 95], accuracy: [116, 121], stealth: 3.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "taurus_pt92", tornId: 243, name: "Taurus PT92", slot: "secondary", damage: [30, 35], accuracy: [57, 62], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "blowgun", tornId: 244, name: "Blowgun", slot: "secondary", damage: [15, 20], accuracy: [39, 44], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bo_staff", tornId: 245, name: "Bo Staff", slot: "melee", damage: [13, 18], accuracy: [55, 60], stealth: 5.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "fireworks", tornId: 246, name: "Fireworks", slot: "temporary", damage: [45, 50], accuracy: [34, 39], stealth: 4.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "katana", tornId: 247, name: "Katana", slot: "melee", damage: [52, 57], accuracy: [55, 60], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "qsz_92", tornId: 248, name: "Qsz-92", slot: "secondary", damage: [62, 67], accuracy: [53, 58], stealth: 4.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "sks_carbine", tornId: 249, name: "SKS Carbine", slot: "primary", damage: [46, 51], accuracy: [47, 52], stealth: 2.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "twin_tiger_hooks", tornId: 250, name: "Twin Tiger Hooks", slot: "melee", damage: [50, 55], accuracy: [53, 58], stealth: 4.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "wushu_double_axes", tornId: 251, name: "Wushu Double Axes", slot: "melee", damage: [53, 58], accuracy: [51, 56], stealth: 4.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ithaca_37", tornId: 252, name: "Ithaca 37", slot: "primary", damage: [49, 54], accuracy: [62, 67], stealth: 2.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "lorcin_380", tornId: 253, name: "Lorcin 380", slot: "secondary", damage: [27, 32], accuracy: [41, 46], stealth: 4.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "s_and_w_m29", tornId: 254, name: "S&W M29", slot: "secondary", damage: [47, 52], accuracy: [52, 57], stealth: 4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "flamethrower", tornId: 255, name: "Flamethrower", slot: "secondary", damage: [67, 72], accuracy: [39, 44], stealth: 1.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "tear_gas", tornId: 256, name: "Tear Gas", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "throwing_knife", tornId: 257, name: "Throwing Knife", slot: "temporary", damage: [69, 74], accuracy: [63, 68], stealth: 7.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_axes", tornId: 289, name: "Dual Axes", slot: "melee", damage: [70, 75], accuracy: [54, 59], stealth: 4.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_hammers", tornId: 290, name: "Dual Hammers", slot: "melee", damage: [70, 75], accuracy: [54, 59], stealth: 4.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_scimitars", tornId: 291, name: "Dual Scimitars", slot: "melee", damage: [70, 75], accuracy: [54, 59], stealth: 4.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_samurai_swords", tornId: 292, name: "Dual Samurai Swords", slot: "melee", damage: [70, 75], accuracy: [54, 59], stealth: 3.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pair_of_high_heels", tornId: 346, name: "Pair of High Heels", slot: "melee", damage: [40, 45], accuracy: [63, 68], stealth: 7.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "fine_chisel", tornId: 359, name: "Fine Chisel", slot: "melee", damage: [16, 21], accuracy: [50, 55], stealth: 8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ivory_walking_cane", tornId: 360, name: "Ivory Walking Cane", slot: "melee", damage: [53, 58], accuracy: [57, 62], stealth: 6.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "gold_plated_ak_47", tornId: 382, name: "Gold Plated AK-47", slot: "primary", damage: [75, 80], accuracy: [62, 67], stealth: 2.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "handbag", tornId: 387, name: "Handbag", slot: "melee", damage: [67, 72], accuracy: [63, 68], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pink_mac_10", tornId: 388, name: "Pink Mac-10", slot: "secondary", damage: [74, 79], accuracy: [45, 50], stealth: 3.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "macana", tornId: 391, name: "Macana", slot: "melee", damage: [57, 62], accuracy: [65, 70], stealth: 7.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pepper_spray", tornId: 392, name: "Pepper Spray", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "slingshot", tornId: 393, name: "Slingshot", slot: "secondary", damage: [14, 19], accuracy: [54, 59], stealth: 7.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "brick", tornId: 394, name: "Brick", slot: "temporary", damage: [28, 33], accuracy: [43, 48], stealth: 7.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "metal_nunchaku", tornId: 395, name: "Metal Nunchaku", slot: "melee", damage: [61, 66], accuracy: [60, 65], stealth: 6.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "flail", tornId: 397, name: "Flail", slot: "melee", damage: [71, 76], accuracy: [28, 33], stealth: 5.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "sig_552", tornId: 398, name: "SIG 552", slot: "primary", damage: [69, 74], accuracy: [50, 55], stealth: 2.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "armalite_m_15a4", tornId: 399, name: "ArmaLite M-15A4", slot: "primary", damage: [68, 73], accuracy: [57, 62], stealth: 3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "guandao", tornId: 400, name: "Guandao", slot: "melee", damage: [63, 68], accuracy: [35, 40], stealth: 5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "lead_pipe", tornId: 401, name: "Lead Pipe", slot: "melee", damage: [26, 31], accuracy: [33, 38], stealth: 6.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ice_pick", tornId: 402, name: "Ice Pick", slot: "melee", damage: [51, 56], accuracy: [60, 65], stealth: 7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "cricket_bat", tornId: 438, name: "Cricket Bat", slot: "melee", damage: [18, 23], accuracy: [42, 47], stealth: 6.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "frying_pan", tornId: 439, name: "Frying Pan", slot: "melee", damage: [19, 24], accuracy: [43, 48], stealth: 6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pillow", tornId: 440, name: "Pillow", slot: "melee", damage: [1, 6], accuracy: [63, 68], stealth: 7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "epinephrine", tornId: 463, name: "Epinephrine", slot: "temporary", damage: [0, 5], accuracy: [0, 5], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "melatonin", tornId: 464, name: "Melatonin", slot: "temporary", damage: [0, 5], accuracy: [0, 5], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "serotonin", tornId: 465, name: "Serotonin", slot: "temporary", damage: [0, 5], accuracy: [0, 5], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "mp5k", tornId: 483, name: "MP5k", slot: "secondary", damage: [42, 47], accuracy: [52, 57], stealth: 3.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ak74u", tornId: 484, name: "AK74U", slot: "primary", damage: [46, 51], accuracy: [41, 46], stealth: 3.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "skorpion", tornId: 485, name: "Skorpion", slot: "secondary", damage: [40, 45], accuracy: [54, 59], stealth: 3.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "tmp", tornId: 486, name: "TMP", slot: "secondary", damage: [38, 43], accuracy: [45, 50], stealth: 3.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "thompson", tornId: 487, name: "Thompson", slot: "primary", damage: [39, 44], accuracy: [43, 48], stealth: 2.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "mp_40", tornId: 488, name: "MP 40", slot: "primary", damage: [37, 42], accuracy: [41, 46], stealth: 2.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "luger", tornId: 489, name: "Luger", slot: "secondary", damage: [35, 40], accuracy: [48, 53], stealth: 4.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "blunderbuss", tornId: 490, name: "Blunderbuss", slot: "secondary", damage: [46, 51], accuracy: [24, 29], stealth: 3.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "blood_spattered_sickle", tornId: 539, name: "Blood Spattered Sickle", slot: "melee", damage: [36, 41], accuracy: [55, 60], stealth: 6.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_tmps", tornId: 545, name: "Dual TMPs", slot: "primary", damage: [79, 84], accuracy: [38, 43], stealth: 1.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_bushmasters", tornId: 546, name: "Dual Bushmasters", slot: "primary", damage: [76, 81], accuracy: [47, 52], stealth: 1.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_mp5s", tornId: 547, name: "Dual MP5s", slot: "primary", damage: [78, 83], accuracy: [45, 50], stealth: 1.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_p90s", tornId: 548, name: "Dual P90s", slot: "primary", damage: [77, 82], accuracy: [45, 50], stealth: 2.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "dual_uzis", tornId: 549, name: "Dual Uzis", slot: "primary", damage: [80, 85], accuracy: [36, 41], stealth: 2.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "book", tornId: 581, name: "Book", slot: "temporary", damage: [10, 15], accuracy: [88, 93], stealth: 7.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "golden_broomstick", tornId: 599, name: "Golden Broomstick", slot: "melee", damage: [60, 65], accuracy: [48, 53], stealth: 5.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "devil_s_pitchfork", tornId: 600, name: "Devil's Pitchfork", slot: "melee", damage: [61, 66], accuracy: [41, 46], stealth: 5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pair_of_ice_skates", tornId: 604, name: "Pair of Ice Skates", slot: "melee", damage: [43, 48], accuracy: [45, 50], stealth: 7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "diamond_icicle", tornId: 605, name: "Diamond Icicle", slot: "melee", damage: [45, 50], accuracy: [48, 53], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "snowball", tornId: 611, name: "Snowball", slot: "temporary", damage: [5, 10], accuracy: [50, 55], stealth: 7.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "tavor_tar_21", tornId: 612, name: "Tavor TAR-21", slot: "primary", damage: [65, 70], accuracy: [52, 57], stealth: 3.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "harpoon", tornId: 613, name: "Harpoon", slot: "secondary", damage: [47, 52], accuracy: [63, 68], stealth: 5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "diamond_bladed_knife", tornId: 614, name: "Diamond Bladed Knife", slot: "melee", damage: [60, 65], accuracy: [62, 67], stealth: 7.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "naval_cutlass", tornId: 615, name: "Naval Cutlass", slot: "melee", damage: [64, 69], accuracy: [52, 57], stealth: 5.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "trout", tornId: 616, name: "Trout", slot: "temporary", damage: [35, 40], accuracy: [90, 95], stealth: 7.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "petrified_humerus", tornId: 632, name: "Petrified Humerus", slot: "melee", damage: [48, 53], accuracy: [48, 53], stealth: 6.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "molotov_cocktail", tornId: 742, name: "Molotov Cocktail", slot: "temporary", damage: [85, 90], accuracy: [78, 83], stealth: 3.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "plastic_sword", tornId: 790, name: "Plastic Sword", slot: "melee", damage: [5, 10], accuracy: [29, 34], stealth: 7.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "penelope", tornId: 792, name: "Penelope", slot: "melee", damage: [17, 22], accuracy: [57, 62], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "duke_s_hammer", tornId: 805, name: "Duke's Hammer", slot: "melee", damage: [18, 23], accuracy: [55, 60], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "tyrosine", tornId: 814, name: "Tyrosine", slot: "temporary", damage: [0, 5], accuracy: [0, 5], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "nock_gun", tornId: 830, name: "Nock Gun", slot: "primary", damage: [95, 100], accuracy: [45, 50], stealth: 1.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "beretta_pico", tornId: 831, name: "Beretta Pico", slot: "secondary", damage: [54, 59], accuracy: [53, 58], stealth: 4.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "riding_crop", tornId: 832, name: "Riding Crop", slot: "melee", damage: [21, 26], accuracy: [54, 59], stealth: 5.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "rheinmetall_mg_3", tornId: 837, name: "Rheinmetall MG 3", slot: "primary", damage: [66, 71], accuracy: [36, 41], stealth: 2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "homemade_pocket_shotgun", tornId: 838, name: "Homemade Pocket Shotgun", slot: "secondary", damage: [63, 68], accuracy: [60, 65], stealth: 2.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "madball", tornId: 839, name: "Madball", slot: "melee", damage: [60, 65], accuracy: [45, 50], stealth: 6.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "nail_bomb", tornId: 840, name: "Nail Bomb", slot: "temporary", damage: [99, 104], accuracy: [106, 111], stealth: 3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "tranquilizer_gun", tornId: 844, name: "Tranquilizer Gun", slot: "secondary", damage: [15, 20], accuracy: [45, 50], stealth: 7.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bolt_gun", tornId: 845, name: "Bolt Gun", slot: "melee", damage: [58, 63], accuracy: [53, 58], stealth: 5.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "scalpel", tornId: 846, name: "Scalpel", slot: "melee", damage: [56, 61], accuracy: [52, 57], stealth: 8.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "nerve_gas", tornId: 847, name: "Nerve Gas", slot: "temporary", damage: [37, 42], accuracy: [97, 102], stealth: 7.9, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "sledgehammer", tornId: 850, name: "Sledgehammer", slot: "melee", damage: [58, 63], accuracy: [50, 55], stealth: 4.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bug_swatter", tornId: 871, name: "Bug Swatter", slot: "melee", damage: [5, 10], accuracy: [59, 64], stealth: 7.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "prototype", tornId: 874, name: "Prototype", slot: "secondary", damage: [68, 73], accuracy: [57, 62], stealth: 2.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "concussion_grenade", tornId: 1042, name: "Concussion Grenade", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bread_knife", tornId: 1053, name: "Bread Knife", slot: "melee", damage: [41, 46], accuracy: [65, 70], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "semtex", tornId: 1054, name: "Semtex", slot: "temporary", damage: [81, 86], accuracy: [200, 205], stealth: 3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "poison_umbrella", tornId: 1055, name: "Poison Umbrella", slot: "melee", damage: [35, 40], accuracy: [49, 54], stealth: 8.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "millwall_brick", tornId: 1056, name: "Millwall Brick", slot: "melee", damage: [40, 45], accuracy: [47, 52], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "smaw_launcher", tornId: 1152, name: "SMAW Launcher", slot: "secondary", damage: [76, 81], accuracy: [42, 47], stealth: 1.1, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "china_lake", tornId: 1153, name: "China Lake", slot: "secondary", damage: [74, 79], accuracy: [44, 49], stealth: 1.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "milkor_mgl", tornId: 1154, name: "Milkor MGL", slot: "secondary", damage: [73, 78], accuracy: [40, 45], stealth: 1.4, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "pkm", tornId: 1155, name: "PKM", slot: "primary", damage: [70, 75], accuracy: [45, 50], stealth: 1.7, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "negev_ng_5", tornId: 1156, name: "Negev NG-5", slot: "primary", damage: [68, 73], accuracy: [36, 41], stealth: 1.5, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "stoner_96", tornId: 1157, name: "Stoner 96", slot: "primary", damage: [69, 74], accuracy: [49, 54], stealth: 2.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "meat_hook", tornId: 1158, name: "Meat Hook", slot: "melee", damage: [62, 67], accuracy: [39, 44], stealth: 7.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "cleaver", tornId: 1159, name: "Cleaver", slot: "melee", damage: [51, 56], accuracy: [56, 61], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "crystalline_falcata", tornId: 1173, name: "Crystalline Falcata", slot: "melee", damage: [37, 42], accuracy: [67, 72], stealth: 3.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "stygian_darkness", tornId: 1175, name: "Stygian Darkness", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "party_popper", tornId: 1178, name: "Party Popper", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "wrench", tornId: 1205, name: "Wrench", slot: "temporary", damage: [14, 19], accuracy: [53, 58], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "golf_club", tornId: 1231, name: "Golf Club", slot: "melee", damage: [29, 34], accuracy: [59, 64], stealth: 6.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bone_saw", tornId: 1255, name: "Bone Saw", slot: "melee", damage: [54, 59], accuracy: [52, 57], stealth: 6.3, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "cattle_prod", tornId: 1257, name: "Cattle Prod", slot: "melee", damage: [1, 6], accuracy: [59, 64], stealth: 6.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "glitter_bomb", tornId: 1294, name: "Glitter Bomb", slot: "temporary", damage: [0, 5], accuracy: [200, 205], stealth: 10, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "ban_hammer", tornId: 1296, name: "Ban Hammer", slot: "melee", damage: [27, 32], accuracy: [58, 63], stealth: 7.6, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "bolas", tornId: 1456, name: "Bolas", slot: "temporary", damage: [0, 5], accuracy: [31, 36], stealth: 8.2, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 },
    { id: "nightstick", tornId: 1552, name: "Nightstick", slot: "melee", damage: [54, 59], accuracy: [48, 53], stealth: 6.8, type: "Weapon", source: "Torn /v2/torn/items", ammo: null, clip: 0 }
  ];

  var ARMOR = [
    { id: 'assault_boots', name: 'Assault Boots', slot: 'feet', rating: [46.00, 51.00], source: 'Cache' },
    { id: 'assault_gloves', name: 'Assault Gloves', slot: 'hands', rating: [46.00, 51.00], source: 'Cache' },
    { id: 'assault_helmet', name: 'Assault Helmet', slot: 'helmet', rating: [46.00, 51.00], source: 'Cache' },
    { id: 'assault_pants', name: 'Assault Pants', slot: 'legs', rating: [46.00, 51.00], source: 'Cache' },
    { id: 'assault_body', name: 'Assault Body', slot: 'chest', rating: [46.00, 51.00], source: 'Cache' },
    { id: 'bulletproof_vest', name: 'Bulletproof Vest', slot: 'chest', rating: [34.00, 39.00], source: "Big Al's Gun Shop" },
    { id: 'chain_mail', name: 'Chain Mail', slot: 'chest', rating: [23.00, 28.00], source: "Big Al's Gun Shop" },
    { id: 'combat_boots', name: 'Combat Boots', slot: 'feet', rating: [38.00, 43.00], source: 'South Africa' },
    { id: 'combat_gloves', name: 'Combat Gloves', slot: 'hands', rating: [38.00, 43.00], source: 'South Africa' },
    { id: 'combat_helmet', name: 'Combat Helmet', slot: 'helmet', rating: [38.00, 43.00], source: 'South Africa' },
    { id: 'combat_pants', name: 'Combat Pants', slot: 'legs', rating: [38.00, 43.00], source: 'South Africa' },
    { id: 'combat_vest', name: 'Combat Vest', slot: 'chest', rating: [38.00, 43.00], source: 'South Africa' },
    { id: 'delta_boots', name: 'Delta Boots', slot: 'feet', rating: [49.00, 54.00], source: 'Cache' },
    { id: 'delta_gloves', name: 'Delta Gloves', slot: 'hands', rating: [49.00, 54.00], source: 'Cache' },
    { id: 'delta_gas_mask', name: 'Delta Gas Mask', slot: 'helmet', rating: [49.00, 54.00], source: 'Cache' },
    { id: 'delta_pants', name: 'Delta Pants', slot: 'legs', rating: [49.00, 54.00], source: 'Cache' },
    { id: 'delta_body', name: 'Delta Body', slot: 'chest', rating: [49.00, 54.00], source: 'Cache' },
    { id: 'dune_boots', name: 'Dune Boots', slot: 'feet', rating: [44.00, 49.00], source: 'Cache' },
    { id: 'dune_gloves', name: 'Dune Gloves', slot: 'hands', rating: [44.00, 49.00], source: 'Cache' },
    { id: 'dune_helmet', name: 'Dune Helmet', slot: 'helmet', rating: [44.00, 49.00], source: 'Cache' },
    { id: 'dune_pants', name: 'Dune Pants', slot: 'legs', rating: [44.00, 49.00], source: 'Cache' },
    { id: 'dune_vest', name: 'Dune Vest', slot: 'chest', rating: [44.00, 49.00], source: 'Cache' },
    { id: 'construction_helmet', name: 'Construction Helmet', slot: 'helmet', rating: [30.00, 35.00], source: 'China' },
    { id: 'eod_boots', name: 'EOD Boots', slot: 'feet', rating: [55.00, 60.00], source: 'Cache' },
    { id: 'eod_gloves', name: 'EOD Gloves', slot: 'hands', rating: [55.00, 60.00], source: 'Cache' },
    { id: 'eod_helmet', name: 'EOD Helmet', slot: 'helmet', rating: [55.00, 60.00], source: 'Cache' },
    { id: 'eod_pants', name: 'EOD Pants', slot: 'legs', rating: [55.00, 60.00], source: 'Cache' },
    { id: 'eod_apron', name: 'EOD Apron', slot: 'chest', rating: [55.00, 60.00], source: 'Cache' },
    { id: 'flak_jacket', name: 'Flak Jacket', slot: 'chest', rating: [30.00, 35.00], source: 'Mexico' },
    { id: 'flexible_body_armor', name: 'Flexible Body Armor', slot: 'chest', rating: [42.00, 47.00], source: 'Japan' },
    { id: 'full_body_armor', name: 'Full Body Armor', slot: 'chest', rating: [31.00, 36.00], source: "Big Al's Gun Shop" },
    { id: 'hazmat_suit', name: 'Hazmat Suit', slot: 'chest', rating: [10.00, 15.00], source: 'City Find' },
    { id: 'hiking_boots', name: 'Hiking Boots', slot: 'feet', rating: [24.00, 29.00], source: "Big Al's Gun Shop" },
    { id: 'kevlar_gloves', name: 'Kevlar Gloves', slot: 'hands', rating: [32.00, 37.00], source: 'Mexico' },
    { id: 'leather_boots', name: 'Leather Boots', slot: 'feet', rating: [20.00, 25.00], source: "Big Al's Gun Shop" },
    { id: 'leather_gloves', name: 'Leather Gloves', slot: 'hands', rating: [20.00, 25.00], source: "Big Al's Gun Shop" },
    { id: 'leather_helmet', name: 'Leather Helmet', slot: 'helmet', rating: [20.00, 25.00], source: "Big Al's Gun Shop" },
    { id: 'leather_pants', name: 'Leather Pants', slot: 'legs', rating: [20.00, 25.00], source: "Big Al's Gun Shop" },
    { id: 'leather_vest', name: 'Leather Vest', slot: 'chest', rating: [20.00, 25.00], source: "Big Al's Gun Shop" },
    { id: 'liquid_body_armor', name: 'Liquid Body Armor', slot: 'chest', rating: [40.00, 45.00], source: 'Argentina' },
    { id: 'marauder_boots', name: 'Marauder Boots', slot: 'feet', rating: [52.00, 57.00], source: 'Cache' },
    { id: 'marauder_gloves', name: 'Marauder Gloves', slot: 'hands', rating: [52.00, 57.00], source: 'Cache' },
    { id: 'marauder_face_mask', name: 'Marauder Face Mask', slot: 'helmet', rating: [40.00, 45.00], source: 'Cache' },
    { id: 'marauder_pants', name: 'Marauder Pants', slot: 'legs', rating: [52.00, 57.00], source: 'Cache' },
    { id: 'marauder_body', name: 'Marauder Body', slot: 'chest', rating: [52.00, 57.00], source: 'Cache' },
    { id: 'medieval_helmet', name: 'Medieval Helmet', slot: 'helmet', rating: [25.00, 30.00], source: 'Halloween 2010' },
    { id: 'motorcycle_helmet', name: 'Motorcycle Helmet', slot: 'helmet', rating: [30.00, 35.00], source: 'City Find' },
    { id: 'outer_tactical_vest', name: 'Outer Tactical Vest', slot: 'chest', rating: [36.00, 41.00], source: 'Mexico' },
    { id: 'police_vest', name: 'Police Vest', slot: 'chest', rating: [32.00, 37.00], source: "Big Al's Gun Shop" },
    { id: 'riot_boots', name: 'Riot Boots', slot: 'feet', rating: [45.00, 50.00], source: 'Cache' },
    { id: 'riot_gloves', name: 'Riot Gloves', slot: 'hands', rating: [45.00, 50.00], source: 'Cache' },
    { id: 'riot_helmet', name: 'Riot Helmet', slot: 'helmet', rating: [35.00, 40.00], source: 'Cache' },
    { id: 'riot_pants', name: 'Riot Pants', slot: 'legs', rating: [45.00, 50.00], source: 'Cache' },
    { id: 'riot_body', name: 'Riot Body', slot: 'chest', rating: [45.00, 50.00], source: 'Cache' },
    { id: 'safety_boots', name: 'Safety Boots', slot: 'feet', rating: [30.00, 35.00], source: 'Canada' },
    { id: 'sentinel_helmet', name: 'Sentinel Helmet', slot: 'helmet', rating: [53.00, 58.00], source: 'Cache' },
    { id: 'sentinel_apron', name: 'Sentinel Apron', slot: 'chest', rating: [53.00, 58.00], source: 'Cache' },
    { id: 'sentinel_pants', name: 'Sentinel Pants', slot: 'legs', rating: [53.00, 58.00], source: 'Cache' },
    { id: 'sentinel_gloves', name: 'Sentinel Gloves', slot: 'hands', rating: [53.00, 58.00], source: 'Cache' },
    { id: 'sentinel_boots', name: 'Sentinel Boots', slot: 'feet', rating: [53.00, 58.00], source: 'Cache' },
    { id: 'vanguard_respirator', name: 'Vanguard Respirator', slot: 'helmet', rating: [48.00, 53.00], source: 'Cache' },
    { id: 'vanguard_body', name: 'Vanguard Body', slot: 'chest', rating: [48.00, 53.00], source: 'Cache' },
    { id: 'vanguard_pants', name: 'Vanguard Pants', slot: 'legs', rating: [48.00, 53.00], source: 'Cache' },
    { id: 'vanguard_gloves', name: 'Vanguard Gloves', slot: 'hands', rating: [48.00, 53.00], source: 'Cache' },
    { id: 'vanguard_boots', name: 'Vanguard Boots', slot: 'feet', rating: [48.00, 53.00], source: 'Cache' },
    { id: 'welding_helmet', name: 'Welding Helmet', slot: 'helmet', rating: [34.00, 39.00], source: 'City Find' },
    { id: 'wwii_helmet', name: 'WWII Helmet', slot: 'helmet', rating: [34.00, 39.00], source: 'United Kingdom' },
  ];

  var GEAR_BY_ID = {};
  (function () {
    var i;
    for (i = 0; i < WEAPONS.length; i++) GEAR_BY_ID[WEAPONS[i].id] = WEAPONS[i];
    for (i = 0; i < ARMOR.length; i++) GEAR_BY_ID[ARMOR[i].id] = ARMOR[i];
  })();

  function weaponById(id) { return GEAR_BY_ID[id] || null; }
  function armorById(id) { return GEAR_BY_ID[id] || null; }

  function ammoFor(id) {
    var w = weaponById(id);
    return w && w.ammo ? w : null;
  }

  /* A fresh piece rolls its own figures inside the published ranges and keeps
     them for life: damage and accuracy are rolled separately for a weapon, and
     rating for armor. A piece carries a serial of its own, so two knives are
     two things: an equip slot and a listing name the serial, not the item id. */
  function rollPiece(item, rnd) {
    if (!item) return null;
    var r = rnd || RC.env.rnd;
    var piece = { serial: RC.env.newId("pc"), id: item.id };
    /* Issue #112: damage and accuracy take their own rolls, each inside its
       own published range. No stat is derived from a shared roll any more. */
    if (item.damage) {
      piece.damageRoll = r();
      piece.damage = rollIn(item.damage, piece.damageRoll);
    }
    if (item.accuracy) {
      piece.accuracyRoll = r();
      piece.accuracy = rollIn(item.accuracy, piece.accuracyRoll);
    }
    if (item.rating) {
      /* Armour keeps its own published roll: 0 to ROLL_TOP above the minimum. */
      var rr = r();
      piece.ratingRoll = rr;
      piece.roll = Math.round(Math.min(ROLL_TOP, rr * ROLL_TOP) * 100) / 100;
      piece.base = item.rating[0];
      piece.rating = Math.round(Math.min(item.rating[1], piece.base + piece.roll) * 100) / 100;
    }
    return piece;
  }

  /* The serial a slot holds is looked up on the player's own piece list. */
  function pieceOf(s, serial) {
    return (s && s.player && s.player.pieces && s.player.pieces[serial]) || null;
  }

  function equipPiece(s, slot, item, rnd) {
    var piece = rollPiece(item, rnd);
    if (!piece) throw new util.Fail("There is no such piece.");
    s.player.pieces = s.player.pieces || {};
    s.player.pieces[piece.serial] = piece;
    s.player.equipSlots = s.player.equipSlots || {};
    s.player.equipSlots[slot] = piece.serial;
    return piece;
  }

  /* The figure a piece actually carries: the rolled instance value when the
     piece has one, otherwise the low end of the item's own range (legacy armor
     keeps its old roll/base fields). */
  function gearStat(item, key, piece) {
    if (!item) return 0;
    if (piece && typeof piece[key] === "number") return piece[key];
    var range = item[key] || null;
    if (!range) return 0;
    var lo = range[0], hi = range[1];
    /* Issue #112: read this stat's own roll. Damage and accuracy never share a
       bump; only legacy armour rows use piece.base/piece.roll, and only for
       their rating. */
    var own = piece && typeof piece[key + "Roll"] === "number" ? piece[key + "Roll"] : null;
    if (own != null) return rollIn(range, own);
    if (key === "rating" && piece && typeof piece.roll === "number") {
      var base = piece && typeof piece.base === "number" ? piece.base : lo;
      var bump = 1 + piece.roll / 100;
      return Math.round(Math.min(hi, base * bump) * 100) / 100;
    }
    return Math.round(lo * 100) / 100;
  }

  /* Issue #71: the per-instance figures of one piece, read by its serial. */
  function pieceStats(s, serial) {
    var piece = pieceOf(s, serial);
    if (!piece) return null;
    var item = weaponById(piece.id) || armorById(piece.id);
    if (!item) return null;
    return {
      id: item.id,
      serial: piece.serial,
      damage: gearStat(item, "damage", piece),
      accuracy: gearStat(item, "accuracy", piece),
      rating: gearStat(item, "rating", piece)
    };
  }

  RC.gear = {
    WEAPONS: WEAPONS,
    ARMOR: ARMOR,
    ROLL_TOP: ROLL_TOP,
    rollIn: rollIn,
    weaponById: weaponById,
    armorById: armorById,
    ammoFor: ammoFor,
    rollPiece: rollPiece,
    pieceOf: pieceOf,
    equipPiece: equipPiece,
    gearStat: gearStat,
    pieceStats: pieceStats
  };
})(typeof window !== "undefined" ? window : globalThis);
