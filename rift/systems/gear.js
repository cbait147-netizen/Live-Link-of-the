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

  var WEAPONS = [
    { id: '9mm_uzi', name: '9mm Uzi', slot: 'primary', damage: [65, 70], accuracy: [43, 48], stealth: 3.4, type: 'SMG', source: 'Mexico', ammo: '9mm', clip: 30, ammoPrice: [15, 25], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'ak_47', name: 'AK-47', slot: 'primary', damage: [56, 61], accuracy: [52, 57], stealth: 2.7, type: 'Rifle', source: 'Mexico', ammo: '7.62mm', clip: 30, ammoPrice: [4, 8], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'ak74u', name: 'AK74U', slot: 'primary', damage: [46, 51], accuracy: [41, 46], stealth: 3.5, type: 'SMG', source: 'City Find', ammo: '5.45mm', clip: 30, ammoPrice: [4, 6], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'armalite_m_15a4', name: 'ArmaLite M-15A4', slot: 'primary', damage: [68, 73], accuracy: [57, 62], stealth: 3.0, type: 'Rifle', source: 'Mexico', ammo: '5.56mm', clip: 15, ammoPrice: [3, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'benelli_m1_tactical', name: 'Benelli M1 Tactical', slot: 'primary', damage: [39, 44], accuracy: [65, 70], stealth: 2.8, type: 'Shotgun', source: "Big Al's Gun Shop", ammo: '12 Gauge', clip: 7, ammoPrice: [2, 3], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'benelli_m4_super', name: 'Benelli M4 Super', slot: 'primary', damage: [59, 64], accuracy: [55, 60], stealth: 2.8, type: 'Shotgun', source: "Big Al's Gun Shop", ammo: '12 Gauge', clip: 7, ammoPrice: [2, 3], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'bushmaster_carbon_15', name: 'Bushmaster Carbon 15', slot: 'primary', damage: [50, 55], accuracy: [57, 62], stealth: 2.8, type: 'SMG', source: 'Hawaii', ammo: '5.56mm', clip: 30, ammoPrice: [2, 28], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'dual_bushmasters', name: 'Dual Bushmasters', slot: 'primary', damage: [76, 81], accuracy: [47, 52], stealth: 1.6, type: 'SMG', source: 'Auction House', ammo: '5.56mm', clip: 60, ammoPrice: [4, 30], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'dual_mp5s', name: 'Dual MP5s', slot: 'primary', damage: [78, 83], accuracy: [46, 51], stealth: 1.7, type: 'SMG', source: 'Auction House', ammo: '9mm', clip: 60, ammoPrice: [10, 16], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'dual_p90s', name: 'Dual P90s', slot: 'primary', damage: [77, 82], accuracy: [45, 50], stealth: 2.1, type: 'SMG', source: 'Auction House', ammo: '5.7mm', clip: 100, ammoPrice: [10, 20], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'dual_tmps', name: 'Dual TMPs', slot: 'primary', damage: [79, 84], accuracy: [40, 45], stealth: 1.9, type: 'SMG', source: 'Auction House', ammo: '9mm', clip: 30, ammoPrice: [15, 25], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'dual_uzis', name: 'Dual Uzis', slot: 'primary', damage: [80, 85], accuracy: [36, 41], stealth: 2.2, type: 'SMG', source: 'Auction House', ammo: '9mm', clip: 60, ammoPrice: [15, 25], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'egg_propelled_launcher', name: 'Egg Propelled Launcher', slot: 'primary', damage: [64, 69], accuracy: [24, 29], stealth: 3.8, type: 'Heavy Artillery', source: 'Loot Easter Bunny [17]', ammo: 'Egg', clip: 1000, ammoPrice: [255, 555], ammoTypes: ['None'] },
    { id: 'enfield_sa_80', name: 'Enfield SA-80', slot: 'primary', damage: [63, 68], accuracy: [55, 60], stealth: 3.0, type: 'Rifle', source: 'United Kingdom', ammo: '5.56mm', clip: 30, ammoPrice: [2, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'gold_plated_ak_47', name: 'Gold Plated AK-47', slot: 'primary', damage: [75, 80], accuracy: [62, 67], stealth: 2.7, type: 'Rifle', source: 'United Arab Emirates', ammo: '7.62mm', clip: 45, ammoPrice: [4, 6], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'heckler_and_koch_sl8', name: 'Heckler & Koch SL8', slot: 'primary', damage: [60, 65], accuracy: [46, 51], stealth: 2.5, type: 'Rifle', source: 'Mexico', ammo: '5.56mm', clip: 10, ammoPrice: [2, 9], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'ithaca_37', name: 'Ithaca 37', slot: 'primary', damage: [49, 54], accuracy: [62, 67], stealth: 2.4, type: 'Shotgun', source: 'Canada', ammo: '12 Gauge', clip: 4, ammoPrice: [1, 4], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'jackhammer', name: 'Jackhammer', slot: 'primary', damage: [69, 74], accuracy: [52, 57], stealth: 2.1, type: 'Shotgun', source: 'Switzerland', ammo: '12 Gauge', clip: 10, ammoPrice: [5, 10], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'm16_a2_rifle', name: 'M16 A2 Rifle', slot: 'primary', damage: [61, 66], accuracy: [47, 52], stealth: 2.9, type: 'Rifle', source: "Big Al's Gun Shop", ammo: '5.56mm', clip: 30, ammoPrice: [5, 9], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'm249_saw', name: 'M249 SAW', slot: 'primary', damage: [67, 72], accuracy: [41, 46], stealth: 2.0, type: 'Machine Gun', source: 'Mexico', ammo: '5.56mm', clip: 100, ammoPrice: [15, 25], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'm4a1_colt_carbine', name: 'M4A1 Colt Carbine', slot: 'primary', damage: [55, 60], accuracy: [47, 52], stealth: 2.8, type: 'Rifle', source: "Big Al's Gun Shop", ammo: '5.56mm', clip: 30, ammoPrice: [4, 9], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'mag_7', name: 'Mag 7', slot: 'primary', damage: [56, 61], accuracy: [62, 67], stealth: 2.7, type: 'Shotgun', source: 'South Africa', ammo: '12 Gauge', clip: 5, ammoPrice: [2, 4], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'minigun', name: 'Minigun', slot: 'primary', damage: [72, 77], accuracy: [28, 33], stealth: 1.3, type: 'Machine Gun', source: 'Mexico', ammo: '5.56mm', clip: 200, ammoPrice: [20, 30], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'mp_40', name: 'MP 40', slot: 'primary', damage: [37, 42], accuracy: [41, 46], stealth: 2.8, type: 'SMG', source: 'City Find', ammo: '9mm', clip: 32, ammoPrice: [3, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'mp5_navy', name: 'MP5 Navy', slot: 'primary', damage: [45, 50], accuracy: [51, 56], stealth: 3.1, type: 'SMG', source: "Big Al's Gun Shop", ammo: '9mm', clip: 30, ammoPrice: [5, 8], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'negev_ng_5', name: 'Negev NG-5', slot: 'primary', damage: [69, 74], accuracy: [35, 40], stealth: 1.5, type: 'Machine Gun', source: 'Heavy Arms Cache', ammo: '5.56mm', clip: 200, ammoPrice: [18, 27], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'neutrilux_2000', name: 'Neutrilux 2000', slot: 'primary', damage: [59, 64], accuracy: [25, 30], stealth: 2.1, type: 'Machine Gun', source: "St. Patrick's Day 2005", ammo: '5.56mm', clip: 1000, ammoPrice: [233, 533], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'nock_gun', name: 'Nock Gun', slot: 'primary', damage: [95, 100], accuracy: [45, 50], stealth: 1.9, type: 'Shotgun', source: 'Loot Leslie [15]', ammo: '12 Gauge', clip: 7, ammoPrice: [7, 7], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'p90', name: 'P90', slot: 'primary', damage: [48, 53], accuracy: [51, 56], stealth: 3.4, type: 'SMG', source: "Big Al's Gun Shop", ammo: '5.7mm', clip: 50, ammoPrice: [10, 30], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'pkm', name: 'PKM', slot: 'primary', damage: [76, 79], accuracy: [49, 51], stealth: 1.7, type: 'Machine Gun', source: 'Heavy Arms Cache', ammo: '7.62mm', clip: 50, ammoPrice: [9, 17], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'prototype', name: 'Prototype', slot: 'primary', damage: [68, 73], accuracy: [36, 41], stealth: 2.0, type: 'Machine Gun', source: 'Committee Test Weapon', ammo: '5.56mm', clip: 100, ammoPrice: [20, 30], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'rheinmetall_mg_3', name: 'Rheinmetall MG 3', slot: 'primary', damage: [66, 71], accuracy: [36, 41], stealth: 2.0, type: 'Machine Gun', source: 'Loot DUKE [4]', ammo: '7.62mm', clip: 100, ammoPrice: [20, 30], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'sawed_off_shotgun', name: 'Sawed-Off Shotgun', slot: 'primary', damage: [41, 46], accuracy: [63, 68], stealth: 2.4, type: 'Shotgun', source: "Big Al's Gun Shop", ammo: '12 Gauge', clip: 2, ammoPrice: [1, 2], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'sig_550', name: 'SIG 550', slot: 'primary', damage: [62, 67], accuracy: [50, 55], stealth: 2.9, type: 'Rifle', source: 'Mexico', ammo: '5.56mm', clip: 20, ammoPrice: [4, 7], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'sig_552', name: 'SIG 552', slot: 'primary', damage: [69, 74], accuracy: [50, 55], stealth: 2.9, type: 'Rifle', source: 'Switzerland', ammo: '5.56mm', clip: 30, ammoPrice: [4, 7], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'sks_carbine', name: 'SKS Carbine', slot: 'primary', damage: [46, 51], accuracy: [47, 52], stealth: 2.6, type: 'Rifle', source: 'China', ammo: '7.62mm', clip: 10, ammoPrice: [1, 8], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'snow_cannon', name: 'Snow Cannon', slot: 'primary', damage: [52, 57], accuracy: [24, 29], stealth: 3.6, type: 'Heavy Artillery', source: 'Loot Scrooge [10]', ammo: 'Snowball', clip: 950, ammoPrice: [3, 10], ammoTypes: ['None'] },
    { id: 'steyr_aug', name: 'Steyr AUG', slot: 'primary', damage: [64, 69], accuracy: [45, 50], stealth: 2.7, type: 'Rifle', source: "Big Al's Gun Shop", ammo: '5.56mm', clip: 30, ammoPrice: [5, 8], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'stoner_96', name: 'Stoner 96', slot: 'primary', damage: [69, 74], accuracy: [49, 54], stealth: 2.2, type: 'Machine Gun', source: 'Heavy Arms Cache', ammo: '5.56mm', clip: 100, ammoPrice: [9, 14], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'tavor_tar_21', name: 'Tavor TAR-21', slot: 'primary', damage: [65, 70], accuracy: [52, 57], stealth: 3.2, type: 'Rifle', source: 'Cayman Islands', ammo: '5.56mm', clip: 30, ammoPrice: [4, 8], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'thompson', name: 'Thompson', slot: 'primary', damage: [39, 44], accuracy: [43, 48], stealth: 2.9, type: 'SMG', source: 'City Find', ammo: '.45', clip: 20, ammoPrice: [3, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'vektor_cr_21', name: 'Vektor CR-21', slot: 'primary', damage: [50, 55], accuracy: [48, 53], stealth: 3.0, type: 'Rifle', source: 'South Africa', ammo: '5.56mm', clip: 20, ammoPrice: [7, 8], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'xm8_rifle', name: 'XM8 Rifle', slot: 'primary', damage: [50, 55], accuracy: [56, 61], stealth: 2.6, type: 'Rifle', source: "Big Al's Gun Shop", ammo: '5.56mm', clip: 30, ammoPrice: [5, 20], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'type_98_anti_tank', name: 'Type 98 Anti Tank', slot: 'secondary', damage: [78, 83], accuracy: [25, 30], stealth: 1.3, type: 'Heavy Artillery', source: 'Hawaii', ammo: 'Warhead', clip: 1, ammoPrice: [1, 1], ammoTypes: ['PI', 'IN'] },
    { id: 'beretta_92fs', name: 'Beretta 92FS', slot: 'secondary', damage: [48, 53], accuracy: [51, 56], stealth: 4.5, type: 'Pistol', source: 'Small Arms Cache', ammo: '9mm', clip: 20, ammoPrice: [3, 6], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'beretta_m9', name: 'Beretta M9', slot: 'secondary', damage: [36, 41], accuracy: [54, 59], stealth: 4.5, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '9mm', clip: 17, ammoPrice: [4, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'beretta_pico', name: 'Beretta Pico', slot: 'secondary', damage: [54, 59], accuracy: [53, 58], stealth: 4.9, type: 'Pistol', source: 'Loot Leslie [15]', ammo: '.380', clip: 6, ammoPrice: [1, 2], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'blowgun', name: 'Blowgun', slot: 'secondary', damage: [15, 20], accuracy: [39, 44], stealth: 6.6, type: 'Piercing', source: 'China', ammo: 'Dart', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'blunderbuss', name: 'Blunderbuss', slot: 'secondary', damage: [46, 51], accuracy: [24, 29], stealth: 3.2, type: 'Shotgun', source: 'City Find', ammo: '12 Gauge', clip: 1, ammoPrice: [1, 1], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'bt_mp9', name: 'BT MP9', slot: 'secondary', damage: [61, 66], accuracy: [55, 60], stealth: 3.4, type: 'SMG', source: 'Japan', ammo: '9mm', clip: 30, ammoPrice: [2, 25], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'cobra_derringer', name: 'Cobra Derringer', slot: 'secondary', damage: [61, 66], accuracy: [53, 58], stealth: 4.5, type: 'Pistol', source: 'Mexico', ammo: '.45', clip: 2, ammoPrice: [1, 2], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'crossbow', name: 'Crossbow', slot: 'secondary', damage: [35, 40], accuracy: [63, 68], stealth: 4.6, type: 'Piercing', source: 'United Kingdom', ammo: 'Bolt', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'desert_eagle', name: 'Desert Eagle', slot: 'secondary', damage: [59, 64], accuracy: [36, 41], stealth: 4.3, type: 'Pistol', source: 'Mexico', ammo: '.44', clip: 8, ammoPrice: [2, 3], ammoTypes: ['HP'] },
    { id: 'dual_92g_berettas', name: 'Dual 92G Berettas', slot: 'secondary', damage: [64, 69], accuracy: [30, 35], stealth: 3.2, type: 'Pistol', source: 'City Find', ammo: '9mm', clip: 46, ammoPrice: [5, 15], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'fiveseven', name: 'Fiveseven', slot: 'secondary', damage: [52, 57], accuracy: [49, 54], stealth: 4.9, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '5.7mm', clip: 20, ammoPrice: [6, 7], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'flamethrower', name: 'Flamethrower', slot: 'secondary', damage: [67, 72], accuracy: [39, 44], stealth: 1.1, type: 'Heavy Artillery', source: 'Argentina', ammo: 'Litre of Fuel', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'flare_gun', name: 'Flare Gun', slot: 'secondary', damage: [18, 23], accuracy: [22, 27], stealth: 4.8, type: 'Pistol', source: 'Mexico', ammo: 'Flare', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'glock_17', name: 'Glock 17', slot: 'secondary', damage: [28, 33], accuracy: [53, 58], stealth: 4.5, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '9mm', clip: 20, ammoPrice: [3, 6], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'harpoon', name: 'Harpoon', slot: 'secondary', damage: [47, 52], accuracy: [63, 68], stealth: 5.0, type: 'Piercing', source: 'Cayman Islands', ammo: 'Bolt', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'homemade_pocket_shotgun', name: 'Homemade Pocket Shotgun', slot: 'secondary', damage: [63, 68], accuracy: [60, 65], stealth: 2.4, type: 'Shotgun', source: 'Loot DUKE [4]', ammo: '12 Gauge', clip: 1, ammoPrice: [1, 1], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'lorcin_380', name: 'Lorcin 380', slot: 'secondary', damage: [27, 32], accuracy: [41, 46], stealth: 4.8, type: 'Pistol', source: 'Canada', ammo: '.380', clip: 6, ammoPrice: [1, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'luger', name: 'Luger', slot: 'secondary', damage: [35, 40], accuracy: [48, 53], stealth: 4.7, type: 'Pistol', source: 'City Find', ammo: '9mm', clip: 8, ammoPrice: [1, 3], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'magnum', name: 'Magnum', slot: 'secondary', damage: [55, 60], accuracy: [38, 43], stealth: 3.8, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '.44', clip: 6, ammoPrice: [1, 2], ammoTypes: ['HP'] },
    { id: 'milkor_mgl', name: 'Milkor MGL', slot: 'secondary', damage: [74, 79], accuracy: [39, 44], stealth: 1.4, type: 'Heavy Artillery', source: 'Heavy Arms Cache', ammo: '40mm Grenade', clip: 6, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'mp5k', name: 'MP5k', slot: 'secondary', damage: [42, 47], accuracy: [52, 57], stealth: 3.1, type: 'SMG', source: 'City Find', ammo: '9mm', clip: 15, ammoPrice: [5, 7], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'pink_mac_10', name: 'Pink Mac-10', slot: 'secondary', damage: [74, 79], accuracy: [45, 50], stealth: 3.1, type: 'SMG', source: 'United Arab Emirates', ammo: '9mm', clip: 120, ammoPrice: [10, 15], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'qsz_92', name: 'Qsz-92', slot: 'secondary', damage: [62, 67], accuracy: [53, 58], stealth: 4.6, type: 'Pistol', source: 'China', ammo: '9mm', clip: 15, ammoPrice: [2, 12], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'raven_mp25', name: 'Raven MP25', slot: 'secondary', damage: [29, 34], accuracy: [52, 57], stealth: 4.9, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '.25', clip: 6, ammoPrice: [3, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'rpg_launcher', name: 'RPG Launcher', slot: 'secondary', damage: [77, 82], accuracy: [39, 44], stealth: 0.8, type: 'Heavy Artillery', source: 'City Find', ammo: 'RPG', clip: 1, ammoPrice: [1, 1], ammoTypes: ['PI', 'IN'] },
    { id: 'ruger_57', name: 'Ruger 57', slot: 'secondary', damage: [32, 37], accuracy: [56, 61], stealth: 4.9, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '5.7mm', clip: 20, ammoPrice: [3, 4], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 's_and_w_m29', name: 'S&W M29', slot: 'secondary', damage: [47, 52], accuracy: [52, 57], stealth: 4.0, type: 'Pistol', source: 'Mission Shop', ammo: '.44', clip: 6, ammoPrice: [2, 5], ammoTypes: ['HP'] },
    { id: 's_and_w_revolver', name: 'S&W Revolver', slot: 'secondary', damage: [42, 47], accuracy: [54, 59], stealth: 3.9, type: 'Pistol', source: 'City Find', ammo: '.44', clip: 6, ammoPrice: [1, 2], ammoTypes: ['HP'] },
    { id: 'skorpion', name: 'Skorpion', slot: 'secondary', damage: [40, 45], accuracy: [54, 59], stealth: 3.1, type: 'SMG', source: 'City Find', ammo: '9mm', clip: 20, ammoPrice: [3, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'slingshot', name: 'Slingshot', slot: 'secondary', damage: [14, 18], accuracy: [54, 59], stealth: 7.1, type: 'Clubbing', source: 'City Find', ammo: 'Stone', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'springfield_1911', name: 'Springfield 1911', slot: 'secondary', damage: [33, 38], accuracy: [57, 62], stealth: 4.6, type: 'Pistol', source: 'Mexico', ammo: '.45', clip: 8, ammoPrice: [2, 3], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'taser', name: 'Taser', slot: 'secondary', damage: [1, 5], accuracy: [54, 59], stealth: 6.1, type: 'Mechanical', source: 'Mexico', ammo: 'Taser Cartridge', clip: 2, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'taurus', name: 'Taurus', slot: 'secondary', damage: [30, 35], accuracy: [57, 62], stealth: 4.5, type: 'Pistol', source: 'Hawaii', ammo: '9mm', clip: 13, ammoPrice: [1, 12], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'tmp', name: 'TMP', slot: 'secondary', damage: [38, 43], accuracy: [45, 50], stealth: 3.3, type: 'SMG', source: 'City Find', ammo: '9mm', clip: 15, ammoPrice: [3, 6], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'tranquilizer_gun', name: 'Tranquilizer Gun', slot: 'secondary', damage: [15, 20], accuracy: [45, 50], stealth: 7.2, type: 'Piercing', source: 'Coming Soon', ammo: 'Dart', clip: 1, ammoPrice: [1, 1], ammoTypes: ['None'] },
    { id: 'usp', name: 'USP', slot: 'secondary', damage: [44, 49], accuracy: [58, 63], stealth: 4.5, type: 'Pistol', source: "Big Al's Gun Shop", ammo: '9mm', clip: 15, ammoPrice: [4, 5], ammoTypes: ['HP', 'TR', 'PI', 'IN'] },
    { id: 'axe', name: 'Axe', slot: 'melee', damage: [34, 39], accuracy: [52, 57], stealth: 5.9, type: 'Clubbing', source: 'Mexico' },
    { id: 'baseball_bat', name: 'Baseball Bat', slot: 'melee', damage: [16, 21], accuracy: [57, 62], stealth: 6.6, type: 'Clubbing', source: "Big Al's Gun Shop" },
    { id: 'blood_spattered_sickle', name: 'Blood Spattered Sickle', slot: 'melee', damage: [36, 41], accuracy: [55, 60], stealth: 6.1, type: 'Slashing', source: 'Halloween 2010' },
    { id: 'bone_saw', name: 'Bone Saw', slot: 'melee', damage: [54, 58], accuracy: [52, 56], stealth: 6.3, type: 'Slashing', source: 'Crime result' },
    { id: 'bo_staff', name: 'Bo Staff', slot: 'melee', damage: [13, 18], accuracy: [55, 60], stealth: 5.6, type: 'Clubbing', source: 'China' },
    { id: 'bread_knife', name: 'Bread Knife', slot: 'melee', damage: [41, 43], accuracy: [65, 70], stealth: 7.6, type: 'Slashing', source: 'Loot Jimmy [19]' },
    { id: 'bug_swatter', name: 'Bug Swatter', slot: 'melee', damage: [5, 10], accuracy: [59, 64], stealth: 7.8, type: 'Slashing', source: 'Bug Bounty Program [1]' },
    { id: 'butterfly_knife', name: 'Butterfly Knife', slot: 'melee', damage: [24, 29], accuracy: [55, 60], stealth: 8.3, type: 'Piercing', source: "Big Al's Gun Shop" },
    { id: 'cattle_prod', name: 'Cattle Prod', slot: 'melee', damage: [1, 6], accuracy: [59, 64], stealth: 6.6, type: 'Mechanical', source: 'Crime result' },
    { id: 'chain_whip', name: 'Chain Whip', slot: 'melee', damage: [31, 36], accuracy: [52, 57], stealth: 4.9, type: 'Slashing', source: 'Japan' },
    { id: 'chainsaw', name: 'Chainsaw', slot: 'melee', damage: [61, 66], accuracy: [23, 28], stealth: 3.0, type: 'Mechanical', source: "Big Al's Gun Shop" },
    { id: 'claymore_sword', name: 'Claymore Sword', slot: 'melee', damage: [57, 62], accuracy: [49, 54], stealth: 4.3, type: 'Slashing', source: 'United Kingdom' },
    { id: 'cleaver', name: 'Cleaver', slot: 'melee', damage: [51, 56], accuracy: [56, 61], stealth: 6.6, type: 'Slashing', source: 'City Find' },
    { id: 'cricket_bat', name: 'Cricket Bat', slot: 'melee', damage: [18, 23], accuracy: [42, 47], stealth: 6.9, type: 'Clubbing', source: 'United Kingdom' },
    { id: 'crowbar', name: 'Crowbar', slot: 'melee', damage: [20, 25], accuracy: [52, 57], stealth: 6.6, type: 'Clubbing', source: "Big Al's Gun Shop" },
    { id: 'dagger', name: 'Dagger', slot: 'melee', damage: [28, 33], accuracy: [60, 65], stealth: 7.8, type: 'Piercing', source: "Big Al's Gun Shop" },
    { id: 'devils_pitchfork', name: "Devil's Pitchfork", slot: 'melee', damage: [61, 66], accuracy: [41, 46], stealth: 5.0, type: 'Piercing', source: 'Halloween 2011' },
    { id: 'diamond_bladed_knife', name: 'Diamond Bladed Knife', slot: 'melee', damage: [60, 65], accuracy: [62, 67], stealth: 7.1, type: 'Piercing', source: 'Cayman Islands' },
    { id: 'diamond_icicle', name: 'Diamond Icicle', slot: 'melee', damage: [45, 50], accuracy: [48, 53], stealth: 7.6, type: 'Piercing', source: 'Xmas 2011' },
    { id: 'dual_axes', name: 'Dual Axes', slot: 'melee', damage: [70, 75], accuracy: [54, 59], stealth: 4.1, type: 'Clubbing', source: 'Old Mission System' },
    { id: 'dual_hammers', name: 'Dual Hammers', slot: 'melee', damage: [70, 75], accuracy: [54, 59], stealth: 4.5, type: 'Clubbing', source: 'Old Mission System' },
    { id: 'dual_samurai_swords', name: 'Dual Samurai Swords', slot: 'melee', damage: [70, 75], accuracy: [54, 59], stealth: 3.6, type: 'Slashing', source: 'Old Mission System' },
    { id: 'dual_scimitars', name: 'Dual Scimitars', slot: 'melee', damage: [70, 75], accuracy: [54, 59], stealth: 4.3, type: 'Slashing', source: 'Old Mission System' },
    { id: 'fine_chisel', name: 'Fine Chisel', slot: 'melee', damage: [16, 21], accuracy: [50, 55], stealth: 8.0, type: 'Piercing', source: 'Old Mission System' },
    { id: 'flail', name: 'Flail', slot: 'melee', damage: [71, 76], accuracy: [28, 33], stealth: 5.8, type: 'Clubbing', source: 'United Kingdom' },
    { id: 'frying_pan', name: 'Frying Pan', slot: 'melee', damage: [19, 24], accuracy: [43, 48], stealth: 6.0, type: 'Clubbing', source: 'United Kingdom' },
    { id: 'golden_broomstick', name: 'Golden Broomstick', slot: 'melee', damage: [60, 65], accuracy: [48, 53], stealth: 5.8, type: 'Clubbing', source: 'Halloween 2011' },
    { id: 'golf_club', name: 'Golf Club', slot: 'melee', damage: [29, 32], accuracy: [59, 63], stealth: 6.2, type: 'Clubbing', source: 'Crime result' },
    { id: 'guandao', name: 'Guandao', slot: 'melee', damage: [63, 68], accuracy: [35, 40], stealth: 5.0, type: 'Slashing', source: 'China' },
    { id: 'hammer', name: 'Hammer', slot: 'melee', damage: [17, 22], accuracy: [55, 60], stealth: 7.6, type: 'Clubbing', source: "Big Al's Gun Shop" },
    { id: 'handbag', name: 'Handbag', slot: 'melee', damage: [67, 72], accuracy: [63, 68], stealth: 7.6, type: 'Clubbing', source: 'United Arab Emirates' },
    { id: 'ice_pick', name: 'Ice Pick', slot: 'melee', damage: [51, 56], accuracy: [60, 65], stealth: 7.0, type: 'Piercing', source: 'Canada' },
    { id: 'ivory_walking_cane', name: 'Ivory Walking Cane', slot: 'melee', damage: [53, 58], accuracy: [57, 62], stealth: 6.8, type: 'Clubbing', source: 'Old Mission System' },
    { id: 'kama', name: 'Kama', slot: 'melee', damage: [35, 40], accuracy: [55, 60], stealth: 6.4, type: 'Slashing', source: 'Japan' },
    { id: 'katana', name: 'Katana', slot: 'melee', damage: [52, 57], accuracy: [55, 60], stealth: 4.9, type: 'Slashing', source: 'China' },
    { id: 'kitchen_knife', name: 'Kitchen Knife', slot: 'melee', damage: [25, 30], accuracy: [55, 60], stealth: 7.6, type: 'Piercing', source: "Big Al's Gun Shop" },
    { id: 'knuckle_dusters', name: 'Knuckle Dusters', slot: 'melee', damage: [11, 16], accuracy: [62, 67], stealth: 7.9, type: 'Clubbing', source: 'South Africa' },
    { id: 'kodachi', name: 'Kodachi', slot: 'melee', damage: [62, 67], accuracy: [56, 61], stealth: 4.1, type: 'Slashing', source: 'Japan' },
    { id: 'lead_pipe', name: 'Lead Pipe', slot: 'melee', damage: [26, 31], accuracy: [33, 38], stealth: 6.4, type: 'Clubbing', source: "Bits 'n' Bobs" },
    { id: 'leather_bullwhip', name: 'Leather Bullwhip', slot: 'melee', damage: [27, 32], accuracy: [52, 57], stealth: 5.4, type: 'Slashing', source: 'Mexico' },
    { id: 'macana', name: 'Macana', slot: 'melee', damage: [57, 62], accuracy: [65, 70], stealth: 7.4, type: 'Piercing', source: 'Argentina' },
    { id: 'madball', name: 'Madball', slot: 'melee', damage: [60, 65], accuracy: [45, 50], stealth: 6.8, type: 'Clubbing', source: 'Loot DUKE [4]' },
    { id: 'meat_hook', name: 'Meat Hook', slot: 'melee', damage: [62, 67], accuracy: [39, 44], stealth: 7.2, type: 'Piercing', source: 'City Find' },
    { id: 'metal_nunchakus', name: 'Metal Nunchakus', slot: 'melee', damage: [61, 66], accuracy: [60, 65], stealth: 6.5, type: 'Clubbing', source: 'Japan' },
    { id: 'naval_cutlass', name: 'Naval Cutlass', slot: 'melee', damage: [64, 69], accuracy: [52, 57], stealth: 5.1, type: 'Slashing', source: 'Cayman Islands' },
    { id: 'ninja_claws', name: 'Ninja Claws', slot: 'melee', damage: [39, 44], accuracy: [51, 56], stealth: 7.4, type: 'Piercing', source: 'Mexico' },
    { id: 'pair_of_high_heels', name: 'Pair of High Heels', slot: 'melee', damage: [40, 45], accuracy: [63, 68], stealth: 7.1, type: 'Piercing', source: 'Crime result' },
    { id: 'pair_of_ice_skates', name: 'Pair of Ice Skates', slot: 'melee', damage: [43, 48], accuracy: [45, 50], stealth: 7.0, type: 'Slashing', source: 'Xmas 2011' },
    { id: 'pen_knife', name: 'Pen Knife', slot: 'melee', damage: [21, 26], accuracy: [45, 50], stealth: 8.5, type: 'Piercing', source: "Big Al's Gun Shop" },
    { id: 'petrified_humerus', name: 'Petrified Humerus', slot: 'melee', damage: [48, 53], accuracy: [48, 53], stealth: 6.8, type: 'Clubbing', source: 'Halloween 2012' },
    { id: 'plastic_sword', name: 'Plastic Sword', slot: 'melee', damage: [5, 10], accuracy: [29, 34], stealth: 7.1, type: 'Clubbing', source: "Leslie's Wheel of Lame" },
    { id: 'poison_umbrella', name: 'Poison Umbrella', slot: 'melee', damage: [35, 40], accuracy: [49, 54], stealth: 8.5, type: 'Piercing', source: 'Loot Fernando [20]' },
    { id: 'riding_crop', name: 'Riding Crop', slot: 'melee', damage: [21, 26], accuracy: [54, 59], stealth: 5.4, type: 'Slashing', source: 'Loot Leslie [15]' },
    { id: 'rusty_sword', name: 'Rusty Sword', slot: 'melee', damage: [22, 27], accuracy: [15, 20], stealth: 5.1, type: 'Slashing', source: 'City Find' },
    { id: 'sai', name: 'Sai', slot: 'melee', damage: [29, 34], accuracy: [52, 57], stealth: 6.8, type: 'Piercing', source: 'Japan' },
    { id: 'samurai_sword', name: 'Samurai Sword', slot: 'melee', damage: [58, 63], accuracy: [52, 57], stealth: 4.9, type: 'Slashing', source: 'Mexico' },
    { id: 'scalpel', name: 'Scalpel', slot: 'melee', damage: [56, 61], accuracy: [47, 52], stealth: 8.7, type: 'Piercing', source: 'Coming Soon' },
    { id: 'scimitar', name: 'Scimitar', slot: 'melee', damage: [40, 45], accuracy: [58, 63], stealth: 5.4, type: 'Slashing', source: "Big Al's Gun Shop" },
    { id: 'sledgehammer', name: 'Sledgehammer', slot: 'melee', damage: [58, 63], accuracy: [50, 55], stealth: 4.1, type: 'Clubbing', source: 'Loot Tiny [21]' },
    { id: 'spear', name: 'Spear', slot: 'melee', damage: [38, 43], accuracy: [48, 53], stealth: 5.1, type: 'Piercing', source: 'South Africa' },
    { id: 'swiss_army_knife', name: 'Swiss Army Knife', slot: 'melee', damage: [23, 28], accuracy: [52, 57], stealth: 8.4, type: 'Piercing', source: 'Switzerland' },
    { id: 'twin_tiger_hooks', name: 'Twin Tiger Hooks', slot: 'melee', damage: [50, 55], accuracy: [53, 58], stealth: 4.8, type: 'Piercing', source: 'China' },
    { id: 'wand_of_destruction', name: 'Wand of Destruction', slot: 'melee', damage: [60, 65], accuracy: [26, 31], stealth: 5.4, type: 'Piercing', source: 'Halloween 2005' },
    { id: 'wooden_nunchaku', name: 'Wooden Nunchaku', slot: 'melee', damage: [22, 27], accuracy: [59, 64], stealth: 6.6, type: 'Clubbing', source: 'Japan' },
    { id: 'wushu_double_axes', name: 'Wushu Double Axes', slot: 'melee', damage: [53, 58], accuracy: [51, 56], stealth: 4.4, type: 'Clubbing', source: 'China' },
    { id: 'yasukuni_sword', name: 'Yasukuni Sword', slot: 'melee', damage: [65, 70], accuracy: [49, 54], stealth: 5.0, type: 'Slashing', source: 'City Find' },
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
    if (item.damage) piece.damage = rollIn(item.damage, r());
    if (item.accuracy) piece.accuracy = rollIn(item.accuracy, r());
    if (item.rating) {
      piece.rating = rollIn(item.rating, r());
      piece.roll = Math.round(r() * ROLL_TOP * 100) / 100;
      piece.base = item.rating[0];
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
    var base = piece && typeof piece.base === "number" ? piece.base : lo;
    var bump = piece && typeof piece.roll === "number" ? 1 + piece.roll / 100 : 1;
    var v = base * bump;
    return Math.round(Math.min(hi, v) * 100) / 100;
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
