/* M21 - systems/racing.js
 *
 * The fifty cars, the forty-nine tunes, the sixteen tracks, the five classes,
 * the official race, the custom race, the crash and the six awards.
 *
 * Owns:  CLASSES, MAXES, CARS, TRACKS, TUNES, TUNE_GROUPS, AWARDS, FULL_TUNE,
 *        CAR_NAME_MAX, RULES, carById, trackById, tuneById, classFor,
 *        classRank, classOf, stateOf, pointsEarned, pointsHeld, skillOf,
 *        license, buyCar, nameCar, enlist, unenlist, carOf, tuneList,
 *        tuneBuy, tuneRemoved, tuneScore, carRating, lapSeconds, raceSkillGain,
 *        startOfficial, resolveRace, startCustom, joinCustom, withdrawCustom,
 *        cancelCustom, claimCheque, chequesOf, buyRacingPoints, randomCar,
 *        checkAwards, inRace, canTravel, and the actions "raceLicense",
 *        "raceBuyCar", "raceNameCar", "raceEnlist", "raceUnenlist", "raceTune",
 *        "raceStartOfficial", "raceResolve", "raceStartCustom", "raceJoinCustom",
 *        "raceWithdrawCustom", "raceCancelCustom", "raceClaimCheque",
 *        "raceBuyPoints", "raceRandomCar", and "race".
 * Needs: RC.util, RC.clock, RC.actions, RC.save, RC.points (read only).
 * Exposes: RC.racing.
 *
 * Torn numbers, with the page each came from.
 * Source: https://wiki.torn.com/wiki/Racing
 *   - The racing licence is bought once for 50 points at the Points Building.
 *     It has no level requirement and there are no stepped licences.
 *   - The five classes are read from racing points earned: E at 0, D at 25,
 *     C at 100, B at 250, A at 475. Points count for the class even after
 *     they are spent or lost in a crash. Company points do not count.
 *   - An official race pays 3 points for first, 2 for second and 1 for third,
 *     and pays nothing for any other place. A custom race pays no points.
 *   - The driving skill is capped at 100. It rises in every official race and
 *     every custom race, and an official race gives double. It rises with the
 *     laps, the number of racers and the finishing place. The Torn City Motors
 *     Stock block adds 10%.
 *   - Fifty cars, with the Car Stats table's own speed, acceleration, braking,
 *     dirt, handling, safety and tarmac, and the Cars table's buy and sell
 *     price. The maxima are speed 60, acceleration 60, braking 55, handling
 *     55, dirt 40, tarmac 50 and safety 50.
 *   - The car's class locks the enlistment: a car above the player's class
 *     cannot be enlisted, and any car below it can. A car's name is at most
 *     22 characters.
 *   - Forty-nine tuning parts. Each is bought once at a fixed cost, has a
 *     class, and has no levels. The part's class is its purchase condition.
 *     The full tune is 45 parts, 266 points and $690,700. Four are either/or
 *     pairs and cannot be fitted together.
 *   - A tune cannot be removed, only replaced by its pair's other part. When a
 *     car is unenlisted every tune on it is lost with it.
 *   - The sixteen tracks, each with its length in miles.
 *   - An official race is free, gathers six racers of the same class, has one
 *     hour of preparation, and ends when every racer crosses the finish line.
 *     After leaving an official race there are 15 minutes before the next one.
 *   - A custom race is set by its creator: the name, the drivers wanted up to
 *     six, the most drivers up to 100, the track, the laps up to 100, the cars
 *     allowed, tunes allowed or stock, a bet up to 100,000,000 paid to the
 *     first three, a wait up to 2,880 minutes, and an optional password. A
 *     player who withdraws, or whose race is cancelled, gets the bet back as a
 *     cheque.
 *   - A crash can take tuning parts off the car with a probability. There is
 *     no repair and no car health. Mechanic Shop 7* Refurbish stops the parts
 *     being lost.
 *   - No travel while in a race, and one race at a time.
 *   - Six awards: Driving Elite for Class A, Redline for 250 wins with the
 *     same car, Motorhead for skill 10, Wrecked for the first crash,
 *     Checkered Past for 100 wins, and On Track for 2,500 points.
 *   - Car Dealership 1* and Mechanic Shop 1* sell racing points for 5 job
 *     points. Car Dealership 3* gives 75% off car parts. Mechanic Shop 5*
 *     sells a random car for 10 job points.
 *   Source: https://wiki.torn.com/wiki/Racing
 *           https://wiki.torn.com/wiki/Cars
 *           https://wiki.torn.com/wiki/Racing_Skill
 *           https://torn.ing/racing-tunes
 *
 * Ours, not Torn's, and marked as ours wherever it shows:
 *   - The race result. The wiki prints no lap time, no finishing order and no
 *     prize formula, so the model is ours: a car rating built from the seven
 *     stats with the track's surface, raised by its tunes, cut by the driving
 *     skill, and converted into a lap time per mile; a 4% spread on every
 *     racer's own total; the field sorted by total time. See lapSeconds and
 *     resolveRace.
 *   - The driving skill gain: 0.2 x square root of the laps x the racers over
 *     six x the place factor (1 for first, 0.8, 0.65, 0.5, 0.4 and 0.3), x2 in
 *     an official race, x1.1 with the Torn City Motors Stock block.
 *   - The surface of each track, tarmac or dirt. The wiki prints each track's
 *     length; this city reads a dirt and a tarmac rating on the car sheet, so
 *     every track needs a surface.
 *   - The car ids, the track ids and the tune ids are this city's slugs of the
 *     printed names.
 *   - The crash chance of 8% a race and the 25% chance of losing each fitted
 *     part. Torn prints that a crash can take parts and prints no figure.
 *   - The 60/25/15 split of a custom race's pot between the first three.
 *     Torn prints the bet ceiling and that the first three are paid.
 *   - The racing point per job point bought at 1* (5 job points, 5 racing
 *     points).
 *   - 75% off a tune's cash cost at Car Dealership 3*: the cash is paid at 25%
 *     of its printed price, and the points are not discounted.
 *   - The refund is a cheque row on the player (s.racing.cheques). The city has
 *     no bank instrument yet, so claiming the cheque pays it into the wallet.
 *   - `inRace` and `canTravel` are exposed here. The city's travel path reads
 *     `canTravel` before it books a flight and refuses one with "You cannot
 *     travel during a race."
 *   - The licence is sold here only, through `license` and the `raceLicense`
 *     action. The city build's old verb, `buyRacingLicense`, is registered here
 *     as a second name for the same call, so it takes the same car rule, the
 *     same 50 points and the same messages.
 *   - The state keys: s.racing holds the licence, the two point counters, the
 *     skill, the cars, the enlisted car, the race and the cheques.
 *   - The award ids.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;
  var MIN = util.MIN;
  var HOUR = util.HOUR;

  function now() { return RC.env.now(); }
  function rnd() { return RC.env.rnd(); }

  /* ------------------------------------------------------------------ classes
     Torn: the thresholds are racing points EARNED, so they never go back down. */
  var CLASSES = [
    { id: "E", name: "Class E", points: 0 },
    { id: "D", name: "Class D", points: 25 },
    { id: "C", name: "Class C", points: 100 },
    { id: "B", name: "Class B", points: 250 },
    { id: "A", name: "Class A", points: 475 }
  ];

  /* Torn: the maximum each stat reaches on the fifty cars. */
  var MAXES = { speed: 60, accel: 60, braking: 55, handling: 55, dirt: 40, tarmac: 50, safety: 50 };

  /* Torn: the Car Stats table and the Cars table, row for row. A null is a
     figure the page does not print (no Docks price, or no sell price). */
  var CARS = [
    { id: "alpha_milano_156", name: "Alpha Milano 156", cls: "D", speed: 20, accel: 25, braking: 15, dirt: 15, handling: 20, safety: 20, tarmac: 20, buy: 14000, sell: 9000 },
    { id: "bavaria_m5", name: "Bavaria M5", cls: "B", speed: 45, accel: 35, braking: 40, dirt: 35, handling: 40, safety: 40, tarmac: 40, buy: null, sell: 43000 },
    { id: "bavaria_x5", name: "Bavaria X5", cls: "D", speed: 20, accel: 20, braking: 25, dirt: 20, handling: 15, safety: 20, tarmac: 15, buy: 35000, sell: 20000 },
    { id: "bavaria_z8", name: "Bavaria Z8", cls: "C", speed: 30, accel: 25, braking: 35, dirt: 25, handling: 30, safety: 30, tarmac: 30, buy: null, sell: 80000 },
    { id: "bedford_nova", name: "Bedford Nova", cls: "D", speed: 25, accel: 15, braking: 20, dirt: 15, handling: 20, safety: 20, tarmac: 20, buy: null, sell: 8500 },
    { id: "bedford_racer", name: "Bedford Racer", cls: "E", speed: 5, accel: 10, braking: 15, dirt: 5, handling: 10, safety: 10, tarmac: 10, buy: 9000, sell: 7000 },
    { id: "cagoutte_10_6", name: "Çagoutte 10-6", cls: "E", speed: 10, accel: 15, braking: 5, dirt: 5, handling: 10, safety: 10, tarmac: 10, buy: 8000, sell: 6500 },
    { id: "chevalier_cvr", name: "Chevalier CVR", cls: "D", speed: 25, accel: 20, braking: 20, dirt: 15, handling: 15, safety: 20, tarmac: 20, buy: null, sell: 5600 },
    { id: "chevalier_cz06", name: "Chevalier CZ06", cls: "C", speed: 35, accel: 30, braking: 30, dirt: 25, handling: 25, safety: 30, tarmac: 30, buy: 75000, sell: 50000 },
    { id: "coche_basurero", name: "Coche Basurero", cls: "D", speed: 15, accel: 25, braking: 20, dirt: 15, handling: 20, safety: 20, tarmac: 20, buy: 17500, sell: 11000 },
    { id: "colina_tanprice", name: "Colina Tanprice", cls: "B", speed: 35, accel: 40, braking: 40, dirt: 40, handling: 45, safety: 40, tarmac: 35, buy: null, sell: 22000 },
    { id: "cosmos_ex", name: "Cosmos EX", cls: "B", speed: 35, accel: 40, braking: 40, dirt: 35, handling: 45, safety: 40, tarmac: 40, buy: 40000, sell: 19000 },
    { id: "dart_rampager", name: "Dart Rampager", cls: "B", speed: 45, accel: 40, braking: 40, dirt: 35, handling: 35, safety: 40, tarmac: 40, buy: null, sell: 69000 },
    { id: "echo_quadrato", name: "Echo Quadrato", cls: "C", speed: 25, accel: 35, braking: 30, dirt: 25, handling: 30, safety: 30, tarmac: 30, buy: 85000, sell: 55000 },
    { id: "echo_r8", name: "Echo R8", cls: "A", speed: 45, accel: 50, braking: 50, dirt: 35, handling: 55, safety: 50, tarmac: 50, buy: null, sell: 125000 },
    { id: "echo_s3", name: "Echo S3", cls: "C", speed: 25, accel: 35, braking: 30, dirt: 25, handling: 30, safety: 30, tarmac: 30, buy: null, sell: null },
    { id: "echo_s4", name: "Echo S4", cls: "B", speed: 40, accel: 35, braking: 45, dirt: 35, handling: 40, safety: 40, tarmac: 40, buy: null, sell: 13000 },
    { id: "edomondo_acd", name: "Edomondo ACD", cls: "D", speed: 20, accel: 15, braking: 20, dirt: 15, handling: 25, safety: 20, tarmac: 20, buy: null, sell: 23000 },
    { id: "edomondo_ir", name: "Edomondo IR", cls: "C", speed: 30, accel: 30, braking: 25, dirt: 25, handling: 35, safety: 30, tarmac: 30, buy: null, sell: 15000 },
    { id: "edomondo_locale", name: "Edomondo Localé", cls: "E", speed: 15, accel: 10, braking: 10, dirt: 5, handling: 5, safety: 10, tarmac: 10, buy: null, sell: 9000 },
    { id: "edomondo_nsx", name: "Edomondo NSX", cls: "A", speed: 45, accel: 45, braking: 55, dirt: 35, handling: 55, safety: 50, tarmac: 50, buy: null, sell: 40000 },
    { id: "edomondo_s2", name: "Edomondo S2", cls: "C", speed: 30, accel: 30, braking: 35, dirt: 25, handling: 25, safety: 30, tarmac: 30, buy: 40000, sell: 21000 },
    { id: "invader_h3", name: "Invader H3", cls: "D", speed: 20, accel: 20, braking: 25, dirt: 20, handling: 15, safety: 20, tarmac: 15, buy: null, sell: 21000 },
    { id: "knight_firebrand", name: "Knight Firebrand", cls: "C", speed: 35, accel: 30, braking: 30, dirt: 25, handling: 25, safety: 30, tarmac: 30, buy: null, sell: 59000 },
    { id: "lambrini_torobravo", name: "Lambrini Torobravo", cls: "A", speed: 50, accel: 55, braking: 50, dirt: 35, handling: 45, safety: 50, tarmac: 50, buy: null, sell: 812500 },
    { id: "limoen_saxon", name: "Limoen Saxon", cls: "E", speed: 5, accel: 15, braking: 10, dirt: 5, handling: 10, safety: 10, tarmac: 10, buy: null, sell: 8000 },
    { id: "lolo_458", name: "Lolo 458", cls: "A", speed: 45, accel: 55, braking: 50, dirt: 35, handling: 50, safety: 50, tarmac: 50, buy: null, sell: 1075000 },
    { id: "mercia_slr", name: "Mercia SLR", cls: "A", speed: 55, accel: 50, braking: 50, dirt: 35, handling: 45, safety: 50, tarmac: 50, buy: null, sell: 1187500 },
    { id: "nano_cavalier", name: "Nano Cavalier", cls: "C", speed: 25, accel: 35, braking: 35, dirt: 25, handling: 25, safety: 30, tarmac: 30, buy: null, sell: 27000 },
    { id: "nano_pioneer", name: "Nano Pioneer", cls: "E", speed: 10, accel: 10, braking: 5, dirt: 5, handling: 15, safety: 10, tarmac: 10, buy: 9500, sell: 7500 },
    { id: "oceania_ss", name: "Oceania SS", cls: "C", speed: 35, accel: 25, braking: 30, dirt: 25, handling: 30, safety: 30, tarmac: 30, buy: null, sell: 25000 },
    { id: "papani_cole", name: "Papani Colé", cls: "E", speed: 15, accel: 5, braking: 10, dirt: 5, handling: 10, safety: 10, tarmac: 10, buy: 11000, sell: 8000 },
    { id: "stalhog_860", name: "Stålhög 860", cls: "E", speed: 15, accel: 5, braking: 10, dirt: 5, handling: 10, safety: 10, tarmac: 10, buy: null, sell: 5500 },
    { id: "stormatti_casteon", name: "Stormatti Casteon", cls: "A", speed: 60, accel: 60, braking: 40, dirt: 35, handling: 40, safety: 50, tarmac: 50, buy: null, sell: 1000000 },
    { id: "sturmfahrt_111", name: "Sturmfahrt 111", cls: "B", speed: 35, accel: 45, braking: 40, dirt: 35, handling: 40, safety: 40, tarmac: 40, buy: 95000, sell: 60000 },
    { id: "tabata_rm2", name: "Tabata RM2", cls: "D", speed: 25, accel: 20, braking: 15, dirt: 15, handling: 20, safety: 20, tarmac: 20, buy: null, sell: 29000 },
    { id: "trident", name: "Trident", cls: "E", speed: 10, accel: 10, braking: 5, dirt: 5, handling: 15, safety: 10, tarmac: 10, buy: null, sell: 7000 },
    { id: "tsubasa_impressor", name: "Tsubasa Impressor", cls: "B", speed: 40, accel: 45, braking: 40, dirt: 40, handling: 35, safety: 40, tarmac: 35, buy: 55000, sell: 28000 },
    { id: "veloria_lfa", name: "Veloria LFA", cls: "A", speed: 55, accel: 50, braking: 45, dirt: 35, handling: 50, safety: 50, tarmac: 50, buy: null, sell: 875000 },
    { id: "verpestung_insecta", name: "Verpestung Insecta", cls: "D", speed: 15, accel: 20, braking: 20, dirt: 15, handling: 25, safety: 20, tarmac: 20, buy: null, sell: 7600 },
    { id: "verpestung_sport", name: "Verpestung Sport", cls: "D", speed: 15, accel: 20, braking: 20, dirt: 15, handling: 25, safety: 20, tarmac: 20, buy: 12500, sell: 7300 },
    { id: "vita_bravo", name: "Vita Bravo", cls: "E", speed: 5, accel: 10, braking: 10, dirt: 5, handling: 15, safety: 10, tarmac: 10, buy: null, sell: 8000 },
    { id: "volt_gt", name: "Volt GT", cls: "A", speed: 50, accel: 45, braking: 55, dirt: 35, handling: 50, safety: 50, tarmac: 50, buy: null, sell: 150000 },
    { id: "volt_mng", name: "Volt MNG", cls: "B", speed: 45, accel: 40, braking: 35, dirt: 35, handling: 40, safety: 40, tarmac: 40, buy: 38000, sell: 17000 },
    { id: "volt_rs", name: "Volt RS", cls: "C", speed: 30, accel: 35, braking: 25, dirt: 30, handling: 30, safety: 25, tarmac: 30, buy: 55000, sell: 30000 },
    { id: "weston_marlin_177", name: "Weston Marlin 177", cls: "A", speed: 55, accel: 50, braking: 50, dirt: 35, handling: 45, safety: 50, tarmac: 50, buy: null, sell: 2100000 },
    { id: "wington_ggu", name: "Wington GGU", cls: "B", speed: 40, accel: 40, braking: 35, dirt: 35, handling: 45, safety: 40, tarmac: 40, buy: null, sell: 32000 },
    { id: "yotsuhada_evx", name: "Yotsuhada EVX", cls: "B", speed: 40, accel: 45, braking: 40, dirt: 40, handling: 35, safety: 40, tarmac: 35, buy: null, sell: 27000 },
    { id: "zaibatsu_gt_r", name: "Zaibatsu GT-R", cls: "A", speed: 45, accel: 55, braking: 50, dirt: 35, handling: 50, safety: 50, tarmac: 50, buy: null, sell: 87500 },
    { id: "zaibatsu_macro", name: "Zaibatsu Macro", cls: "E", speed: 10, accel: 10, braking: 15, dirt: 5, handling: 5, safety: 10, tarmac: 10, buy: null, sell: 7500 }
  ];

  var CAR_BY_ID = {};
  (function () { for (var i = 0; i < CARS.length; i++) CAR_BY_ID[CARS[i].id] = CARS[i]; })();

  function carById(id) { return CAR_BY_ID[id] || null; }

  /* Torn: the sixteen tracks and their lengths. Ours: the surface, because the
     car sheet prints a dirt and a tarmac rating. */
  var TRACKS = [
    { id: "uptown", name: "Uptown", miles: 2.25, surface: "tarmac" },
    { id: "withdrawal", name: "Withdrawal", miles: 3.4, surface: "tarmac" },
    { id: "underdog", name: "Underdog", miles: 1.73, surface: "dirt" },
    { id: "parkland", name: "Parkland", miles: 3.43, surface: "tarmac" },
    { id: "docks", name: "Docks", miles: 3.81, surface: "dirt" },
    { id: "commerce", name: "Commerce", miles: 1.09, surface: "tarmac" },
    { id: "two_islands", name: "Two Islands", miles: 2.71, surface: "tarmac" },
    { id: "industrial", name: "Industrial", miles: 1.35, surface: "dirt" },
    { id: "vector", name: "Vector", miles: 1.16, surface: "tarmac" },
    { id: "mudpit", name: "Mudpit", miles: 1.06, surface: "dirt" },
    { id: "hammerhead", name: "Hammerhead", miles: 1.16, surface: "tarmac" },
    { id: "sewage", name: "Sewage", miles: 1.5, surface: "dirt" },
    { id: "meltdown", name: "Meltdown", miles: 1.2, surface: "dirt" },
    { id: "speedway", name: "Speedway", miles: 0.9, surface: "tarmac" },
    { id: "stone_park", name: "Stone Park", miles: 2.08, surface: "tarmac" },
    { id: "convict", name: "Convict", miles: 1.64, surface: "tarmac" }
  ];

  var TRACK_BY_ID = {};
  (function () { for (var i = 0; i < TRACKS.length; i++) TRACK_BY_ID[TRACKS[i].id] = TRACKS[i]; })();

  function trackById(id) { return TRACK_BY_ID[id] || null; }

  /* Torn: the forty-nine parts, their class (the purchase condition), their
     points and their cash. `pair` names the either/or pair; a part replaces
     the other part of its pair. */
  var TUNE_GROUPS = ["aerodynamics", "brakes", "engine", "exhaust", "fuel", "suspension", "transmission", "weight", "wheels"];

  var TUNES = [
    { id: "air_forced_engine_cooling", name: "Air Forced Engine Cooling", group: "aerodynamics", cls: "C", points: 4, cash: 6000 },
    { id: "air_cooling_ducts_for_brakes", name: "Air Cooling Ducts for Brakes", group: "aerodynamics", cls: "C", points: 6, cash: 12000 },
    { id: "adjustable_rear_spoiler", name: "Adjustable Rear Spoiler", group: "aerodynamics", cls: "B", points: 6, cash: 20000 },
    { id: "front_diffuser", name: "Front Diffuser", group: "aerodynamics", cls: "A", points: 8, cash: 25000 },
    { id: "rear_diffuser", name: "Rear Diffuser", group: "aerodynamics", cls: "A", points: 8, cash: 25000 },

    { id: "fast_road_brake_fluid", name: "Fast Road Brake Fluid", group: "brakes", cls: "D", points: 4, cash: 4000 },
    { id: "braided_brake_hoses", name: "Braided Brake Hoses", group: "brakes", cls: "C", points: 4, cash: 6000 },
    { id: "brake_balance_bias_control", name: "Brake Balance Bias Control", group: "brakes", cls: "C", points: 6, cash: 9000 },
    { id: "grooved_drilled_brake_discs", name: "Grooved and Drilled Brake Discs", group: "brakes", cls: "C", points: 6, cash: 17000 },
    { id: "competition_racing_brake_pads", name: "Competition Racing Brake Pads", group: "brakes", cls: "C", points: 6, cash: 20000 },
    { id: "six_pot_uprated_brakes", name: "6 Pot Uprated Brakes", group: "brakes", cls: "A", points: 10, cash: 30000 },

    { id: "ported_polished_head", name: "Ported and Polished Head", group: "engine", cls: "E", points: 3, cash: 6000 },
    { id: "competition_racing_fuel_pump", name: "Competition Racing Fuel Pump", group: "engine", cls: "C", points: 6, cash: 9000 },
    { id: "polished_throttle_body", name: "Competition Polished Throttle Body", group: "engine", cls: "C", points: 6, cash: 8000 },
    { id: "bored_engine_forged_pistons", name: "Bored Out Engine + Forged Pistons", group: "engine", cls: "B", points: 6, cash: 30000 },
    { id: "front_mounted_intercooler", name: "Front Mounted Intercooler", group: "engine", cls: "B", points: 6, cash: 15000 },
    { id: "stage_two_turbo_kit", name: "Stage Two Turbo Kit", group: "engine", cls: "B", points: 12, cash: 50000, pair: "turbo" },
    { id: "stage_three_turbo_kit", name: "Stage Three Turbo Kit", group: "engine", cls: "A", points: 18, cash: 60000, pair: "turbo" },
    { id: "stage_three_remap", name: "Stage Three Remap", group: "engine", cls: "A", points: 10, cash: 35000 },
    { id: "competition_racing_camshaft", name: "Competition Racing Camshaft", group: "engine", cls: "A", points: 6, cash: 12000 },

    { id: "full_exhaust_system", name: "Full Exhaust System", group: "exhaust", cls: "C", points: 6, cash: 25000 },
    { id: "stainless_steel_manifold", name: "Stainless Steel 4-1 Manifold", group: "exhaust", cls: "B", points: 6, cash: 15000 },
    { id: "custom_forced_induction_kit", name: "Custom Forced Induction Kit", group: "exhaust", cls: "A", points: 6, cash: 15000 },

    { id: "super_octane_nitrous", name: "Super Octane Fuel Plus Nitrous", group: "fuel", cls: "A", points: 6, cash: 17000 },

    { id: "polyurethane_bushings_front", name: "Polyurethane Bushings Front", group: "suspension", cls: "D", points: 4, cash: 5000 },
    { id: "polyurethane_bushings_rear", name: "Polyurethane Bushings Rear", group: "suspension", cls: "D", points: 4, cash: 5000 },
    { id: "upper_front_strut_brace", name: "Upper Front Strut Brace", group: "suspension", cls: "C", points: 4, cash: 6000 },
    { id: "lower_front_strut_brace", name: "Lower Front Strut Brace", group: "suspension", cls: "C", points: 4, cash: 6000 },
    { id: "rear_strut_brace", name: "Rear Strut Brace", group: "suspension", cls: "C", points: 4, cash: 6000 },
    { id: "front_adjustable_tie_rods", name: "Front Adjustable Tie Rods", group: "suspension", cls: "B", points: 4, cash: 5000 },
    { id: "adjustable_rear_control_arms", name: "Adjustable Rear Control Arms", group: "suspension", cls: "B", points: 4, cash: 5000 },
    { id: "adjustable_coilover_suspension", name: "Adjustable Coilover Suspension", group: "suspension", cls: "A", points: 8, cash: 30000, pair: "suspension" },
    { id: "group_n_rally_suspension", name: "Group N Rally Suspension", group: "suspension", cls: "A", points: 8, cash: 30000, pair: "suspension" },

    { id: "quick_shift", name: "Quick Shift", group: "transmission", cls: "E", points: 2, cash: 2500 },
    { id: "four_pin_differential", name: "4 Pin Differential", group: "transmission", cls: "D", points: 4, cash: 25000 },
    { id: "competition_racing_clutch", name: "Competition Racing Clutch", group: "transmission", cls: "C", points: 6, cash: 9000 },
    { id: "ultra_light_flywheel", name: "Ultra-Light Flywheel", group: "transmission", cls: "C", points: 6, cash: 12000 },
    { id: "paddle_shift_gearbox", name: "Paddle Shift Gearbox (Short Ratio)", group: "transmission", cls: "B", points: 10, cash: 40000, pair: "gearbox" },
    { id: "rally_gearbox", name: "Rally Gearbox (Long Ratio)", group: "transmission", cls: "B", points: 10, cash: 40000, pair: "gearbox" },

    { id: "strip_out", name: "Strip Out", group: "weight", cls: "E", points: 1, cash: 0 },
    { id: "racing_steering_wheel", name: "Racing Steering Wheel", group: "weight", cls: "D", points: 4, cash: 1200 },
    { id: "lightweight_flocked_dash", name: "Lightweight Flocked Dash", group: "weight", cls: "D", points: 6, cash: 15000 },
    { id: "polycarbonate_windows", name: "Polycarbonate Windows", group: "weight", cls: "C", points: 6, cash: 9000 },
    { id: "carbon_fiber_roof", name: "Carbon Fiber Roof", group: "weight", cls: "B", points: 6, cash: 12000 },
    { id: "carbon_fiber_trunk", name: "Carbon Fiber Trunk", group: "weight", cls: "B", points: 6, cash: 17000 },
    { id: "carbon_fiber_hood", name: "Carbon Fiber Hood", group: "weight", cls: "A", points: 6, cash: 10000 },

    { id: "track_tires", name: "Track Tires", group: "wheels", cls: "C", points: 6, cash: 20000, pair: "tyres" },
    { id: "rally_tires", name: "Rally Tires", group: "wheels", cls: "C", points: 6, cash: 20000, pair: "tyres" },
    { id: "ultra_lightweight_alloys", name: "Ultra-Lightweight Alloys", group: "wheels", cls: "A", points: 8, cash: 29000 }
  ];

  var TUNE_BY_ID = {};
  (function () { for (var i = 0; i < TUNES.length; i++) TUNE_BY_ID[TUNES[i].id] = TUNES[i]; })();

  function tuneById(id) { return TUNE_BY_ID[id] || null; }

  /* Torn: the full tune is these 45 parts, 266 points and $690,700. The four
     parts left out are the second half of each either/or pair. */
  var FULL_TUNE = TUNES.filter(function (t) {
    return ["stage_two_turbo_kit", "group_n_rally_suspension", "rally_gearbox", "rally_tires"].indexOf(t.id) < 0;
  }).map(function (t) { return t.id; });

  /* Ours: how much one fitted part adds to the car's rating. */
  var TUNE_GAIN = {
    aerodynamics: 0.008,
    brakes: 0.005,
    engine: 0.009,
    exhaust: 0.006,
    fuel: 0.006,
    suspension: 0.007,
    transmission: 0.007,
    weight: 0.005,
    wheels: 0.009
  };

  /* Torn: the licence, the race sizes, the cooldown, the custom caps, the bet
     split and the company offers. */
  var CAR_NAME_MAX = 22;
  var LICENSE_POINTS = 50;
  var LICENSE_KEY = "racingLicense";
  var OFFICIAL_SIZE = 6;
  var PREP_MS = HOUR;
  var COOLDOWN_MS = 15 * MIN;
  var CUSTOM_LIMITS = { wanted: 6, drivers: 100, laps: 100, bet: 100000000, wait: 2880 };
  var BET_SPLIT = [0.6, 0.25, 0.15];
  var RACING_JP = 5;
  var RANDOM_CAR_JP = 10;
  var DISCOUNT_STARS = 3;
  var DISCOUNT_OFF = 0.75;
  var REFURBISH_STARS = 7;

  /* Ours: the crash, the skill and the timing model (see the header). */
  var CRASH_CHANCE = 0.08;
  var TUNE_LOSS_CHANCE = 0.25;
  var RACE_SKILL = 0.2;
  var PLACE_FACTOR = [1, 0.8, 0.65, 0.5, 0.4, 0.3];
  var SKILL_CAP = 100;

  /* Torn: the six awards. */
  var AWARDS = [
    { id: "driving_elite", name: "Driving Elite", of: "class", need: "A" },
    { id: "redline", name: "Redline", of: "carWins", need: 250 },
    { id: "motorhead", name: "Motorhead", of: "skill", need: 10 },
    { id: "wrecked", name: "Wrecked", of: "crashes", need: 1 },
    { id: "checkered_past", name: "Checkered Past", of: "wins", need: 100 },
    { id: "on_track", name: "On Track", of: "points", need: 2500 }
  ];

  /* -------------------------------------------------------------- the state */
  function stateOf(s) {
    var r = s.racing;
    if (!r || typeof r !== "object") r = s.racing = {};
    if (typeof r.license !== "boolean") r.license = false;
    if (typeof r.points !== "number") r.points = 0;
    if (typeof r.held !== "number") r.held = 0;
    if (typeof r.skill !== "number") r.skill = 0;
    if (typeof r.wins !== "number") r.wins = 0;
    if (typeof r.races !== "number") r.races = 0;
    if (typeof r.crashes !== "number") r.crashes = 0;
    if (!Array.isArray(r.cars)) r.cars = [];
    if (!r.winsByCar || typeof r.winsByCar !== "object") r.winsByCar = {};
    if (r.enlisted === undefined) r.enlisted = null;
    if (r.race === undefined) r.race = null;
    if (typeof r.cooldownUntil !== "number") r.cooldownUntil = 0;
    if (!Array.isArray(r.cheques)) r.cheques = [];
    if (!Array.isArray(r.customs)) r.customs = [];
    return r;
  }

  RC.save.onInit(function (s) { stateOf(s); });

  function pointsEarned(s) { return stateOf(s).points; }
  function pointsHeld(s) { return stateOf(s).held; }
  function skillOf(s) { return stateOf(s).skill; }

  function classFor(points) {
    var out = CLASSES[0], i;
    for (i = 0; i < CLASSES.length; i++) if ((points || 0) >= CLASSES[i].points) out = CLASSES[i];
    return out;
  }

  function classRank(id) {
    for (var i = 0; i < CLASSES.length; i++) if (CLASSES[i].id === id) return i;
    return -1;
  }

  function classOf(s) { return classFor(pointsEarned(s)); }

  function atLeastClass(s, id) {
    var need = classRank(id);
    if (need < 0) return false;
    return classRank(classOf(s).id) >= need;
  }

  /* ------------------------------------------------------------------ cars */
  function license(s) {
    var r = stateOf(s);
    if (r.license) throw new util.Fail("You already hold a racing licence.");
    /* Torn: the licence is bought with a car in hand. */
    if (!r.cars.length) throw new util.Fail("You need a car before you can take out a licence.");
    var cost = LICENSE_POINTS;
    if (RC.points && RC.points.pointsSpend) RC.points.pointsSpend(s, cost, "racing licence");
    else {
      if ((s.player.points || 0) < cost) throw new util.Fail("You do not have enough points.");
      s.player.points -= cost;
    }
    r.license = true;
    s.player.racingLicense = true;
    return { ok: true, license: true, cost: cost, points: s.player.points || 0 };
  }

  function buyCar(s, carId) {
    var row = carById(carId);
    if (!row) throw new util.Fail("There is no such car.");
    if (row.buy == null) throw new util.Fail("That car is not for sale.");
    if ((s.player.cash || 0) < row.buy) throw new util.Fail("You cannot afford that car.");
    s.player.cash -= row.buy;
    var r = stateOf(s);
    var car = { key: RC.env.newId("car"), carId: row.id, name: row.name, cls: row.cls, tunes: [] };
    r.cars.push(car);
    return { ok: true, car: car, cost: row.buy, cash: s.player.cash };
  }

  function carOf(s, key) {
    var r = stateOf(s), i;
    if (key == null) key = r.enlisted;
    if (key == null) return null;
    for (i = 0; i < r.cars.length; i++) if (r.cars[i].key === key) return r.cars[i];
    return null;
  }

  /* Torn: a car's name is at most 22 characters. */
  function nameCar(s, key, name) {
    var car = carOf(s, key);
    if (!car) throw new util.Fail("You do not own that car.");
    var text = String(name == null ? "" : name).trim();
    if (!text) throw new util.Fail("A car needs a name.");
    if (text.length > CAR_NAME_MAX) throw new util.Fail("A car name is at most " + CAR_NAME_MAX + " characters.");
    car.name = text;
    return { ok: true, car: car.key, name: car.name };
  }

  /* Torn: a car above the player's class cannot be enlisted, and any car below
     it can. Enlisting another car unenlists the first, and its tunes go. */
  function enlist(s, key) {
    var car = carOf(s, key);
    if (!car) throw new util.Fail("You do not own that car.");
    if (!atLeastClass(s, car.cls)) throw new util.Fail("That car is above your class.");
    var r = stateOf(s);
    if (r.enlisted && r.enlisted !== car.key) unenlist(s);
    r.enlisted = car.key;
    return { ok: true, car: car.key, name: car.name, cls: car.cls, class: classOf(s).id };
  }

  /* Torn: unenlisting a car takes every tune with it, and nothing is refunded. */
  function unenlist(s) {
    var r = stateOf(s);
    if (!r.enlisted) throw new util.Fail("You have no car enlisted.");
    var car = carOf(s, r.enlisted);
    var lost = car ? car.tunes.slice() : [];
    if (car) car.tunes = [];
    r.enlisted = null;
    return { ok: true, lost: lost, count: lost.length };
  }

  function tuneList(s, key) {
    var car = carOf(s, key);
    return car ? car.tunes.slice() : [];
  }

  /* ---------------------------------------------------------------- the tunes
     Torn: one fixed cost, no levels, the class is the purchase condition, and
     the second part of a pair replaces the first. */
  function discount(s) {
    if (companyStars(s, "car_dealership") >= DISCOUNT_STARS) return DISCOUNT_OFF;
    return 0;
  }

  function tuneCash(s, tune) {
    var off = discount(s);
    return Math.round(tune.cash * (1 - off));
  }

  function tuneBuy(s, key, tuneId) {
    var r = stateOf(s);
    if (!r.license) throw new util.Fail("You need a Racing License first.");
    var car = carOf(s, key);
    if (!car) throw new util.Fail("You do not own that car.");
    if (car.key !== r.enlisted) throw new util.Fail("Enlist the car before you tune it.");
    var tune = tuneById(tuneId);
    if (!tune) throw new util.Fail("There is no such tuning part.");
    if (car.tunes.indexOf(tune.id) >= 0) throw new util.Fail("That part is already fitted.");
    if (!atLeastClass(s, tune.cls)) throw new util.Fail("That part needs " + tune.cls + " class.");
    var cash = tuneCash(s, tune);
    if ((s.player.cash || 0) < cash) throw new util.Fail("You cannot afford that part.");
    if (r.held < tune.points) throw new util.Fail("You need " + tune.points + " racing points.");

    /* Torn: a pair's other part is replaced, not removed. */
    var replaced = null;
    if (tune.pair) {
      for (var i = 0; i < car.tunes.length; i++) {
        var have = tuneById(car.tunes[i]);
        if (have && have.pair === tune.pair && have.id !== tune.id) {
          replaced = have.id;
          car.tunes.splice(i, 1);
          break;
        }
      }
    }

    s.player.cash -= cash;
    r.held -= tune.points;
    car.tunes.push(tune.id);

    /* The points stay spent: the class reads points earned, not points held. */
    return { ok: true, car: car.key, tune: tune.id, name: tune.name, points: tune.points,
      cash: cash, discount: discount(s), replaced: replaced, held: r.held };
  }

  /* Torn: a tune cannot be taken off. */
  function tuneRemoved() { return false; }

  function tuneTotal(ids) {
    var out = { parts: 0, points: 0, cash: 0 }, i;
    for (i = 0; i < (ids || []).length; i++) {
      var t = tuneById(ids[i]);
      if (!t) continue;
      out.parts += 1;
      out.points += t.points;
      out.cash += t.cash;
    }
    return out;
  }

  function tuneScore(car) {
    var gain = 0, i;
    if (!car) return 0;
    for (i = 0; i < car.tunes.length; i++) {
      var t = tuneById(car.tunes[i]);
      if (!t) continue;
      gain += TUNE_GAIN[t.group] || 0.005;
    }
    return gain;
  }

  /* ------------------------------------------------------------ the car sheet
     Ours: the rating the model races on. The two surface stats are read by the
     track's own surface. */
  function carRating(car, surface) {
    var row = carById(car && car.carId);
    if (!row) return 0;
    var grip = surface === "dirt" ? row.dirt : row.tarmac;
    var base = row.speed * 1.6 + row.accel * 1.4 + row.braking * 1.0 +
      row.handling * 1.2 + grip * 1.8 + row.safety * 0.2;
    return base * (1 + tuneScore(car));
  }

  /* Ours: one lap in seconds. A mile at rating 64 takes 75 seconds, and the
     skill cuts it by up to a third. */
  function lapSeconds(track, car, skill) {
    if (!track) return 0;
    var rating = carRating(car, track.surface);
    if (!(rating > 0)) return 0;
    var perMile = 75 * (220 / (rating + 156));
    var skilled = 1 - Math.min(0.6, (skill || 0) / 300);
    return Math.round(track.miles * perMile * skilled * 100) / 100;
  }

  /* ----------------------------------------------------------------- companies
     The company the player runs answers for its stars. */
  function companyStars(s, type) {
    var c = s.player.company;
    if (!c || c.type !== type) return 0;
    var n = c.stars;
    if (typeof n === "number") return n;
    if (typeof n === "string") return parseInt(n, 10) || 0;
    return 0;
  }

  function jobPoints(s) {
    var j = s.player.job;
    var n = j && typeof j.points === "number" ? j.points : s.player.jobPoints;
    return typeof n === "number" ? n : 0;
  }

  function payJobPoints(s, n) {
    var have = jobPoints(s);
    if (have < n) throw new util.Fail("You need " + n + " job points.");
    var j = s.player.job;
    if (j && typeof j.points === "number") j.points -= n;
    else s.player.jobPoints = have - n;
    return have - n;
  }

  /* Torn: Car Dealership 1* and Mechanic Shop 1* sell racing points for 5 job
     points. Ours: one racing point a job point, five at a time. */
  function buyRacingPoints(s) {
    if (companyStars(s, "car_dealership") < 1 && companyStars(s, "mechanic_shop") < 1) {
      throw new util.Fail("Your company does not sell racing points.");
    }
    payJobPoints(s, RACING_JP);
    var r = stateOf(s);
    /* Torn: company points do not count for the class, so they are spendable
       points and never earned points. */
    r.held += RACING_JP;
    return { ok: true, points: RACING_JP, earned: r.points, held: r.held, class: classOf(s).id };
  }

  /* Torn: Mechanic Shop 5* sells a random car for 10 job points. */
  function randomCar(s) {
    if (companyStars(s, "mechanic_shop") < 5) throw new util.Fail("Your company needs 5 stars for that.");
    payJobPoints(s, RANDOM_CAR_JP);
    var pick = CARS[Math.floor(rnd() * CARS.length)];
    var r = stateOf(s);
    var car = { key: RC.env.newId("car"), carId: pick.id, name: pick.name, cls: pick.cls, tunes: [] };
    r.cars.push(car);
    return { ok: true, car: car, name: pick.name, cls: pick.cls };
  }

  /* ------------------------------------------------------------------ cheques
     Ours: a refund arrives as a cheque row. */
  function cheque(s, amount, why) {
    if (!(amount > 0)) return null;
    var row = { id: RC.env.newId("chq"), amount: Math.round(amount), at: now(), why: why || "race bet" };
    stateOf(s).cheques.push(row);
    return row;
  }

  function chequesOf(s) { return stateOf(s).cheques.slice(); }

  function claimCheque(s, id) {
    var r = stateOf(s), i, row = null;
    for (i = 0; i < r.cheques.length; i++) if (r.cheques[i].id === id) row = r.cheques[i];
    if (!row) throw new util.Fail("You hold no such cheque.");
    r.cheques.splice(r.cheques.indexOf(row), 1);
    s.player.cash = (s.player.cash || 0) + row.amount;
    return { ok: true, amount: row.amount, cash: s.player.cash };
  }

  /* -------------------------------------------------------------- the awards */
  function checkAwards(s) {
    var r = stateOf(s), p = s.player, earned = [], i, a, v;
    p.awards = Array.isArray(p.awards) ? p.awards : [];
    for (i = 0; i < AWARDS.length; i++) {
      a = AWARDS[i];
      if (a.of === "class") {
        /* The class award reads its own letter, not a count. */
        if (classRank(classOf(s).id) >= classRank(a.need) && p.awards.indexOf(a.id) < 0) {
          p.awards.push(a.id);
          earned.push(a.id);
        }
        continue;
      }
      if (a.of === "carWins") v = bestCarWins(s);
      else if (a.of === "skill") v = r.skill;
      else if (a.of === "crashes") v = r.crashes;
      else if (a.of === "wins") v = r.wins;
      else if (a.of === "points") v = r.points;
      else v = 0;
      if (!(v >= a.need)) continue;
      if (p.awards.indexOf(a.id) >= 0) continue;
      p.awards.push(a.id);
      earned.push(a.id);
    }
    return earned;
  }

  function bestCarWins(s) {
    var table = stateOf(s).winsByCar, k, best = 0;
    for (k in table) {
      if (!Object.prototype.hasOwnProperty.call(table, k)) continue;
      if (table[k] > best) best = table[k];
    }
    return best;
  }

  /* ------------------------------------------------------------- the race day
     Torn: an official race is free, gathers six racers of the player's class,
     has an hour of preparation, and ends when every racer crosses the line. */
  function rivalCar(cls) {
    var pool = CARS.filter(function (c) { return c.cls === cls; });
    if (!pool.length) pool = CARS;
    return pool[Math.floor(rnd() * pool.length)];
  }

  function rivalSkill(skill) {
    var v = (skill || 0) + (rnd() * 20 - 10);
    return Math.max(0, Math.min(SKILL_CAP, Math.round(v * 10) / 10));
  }

  var RIVAL_NAMES = ["Dana Cole", "Rex Madden", "Mona Vega", "Lee Bishop", "Kai Rowe",
    "Ana Ferrer", "Bo Danes", "Ivy Shaw", "Ned Arlo", "Ruta Vance"];

  function rivalName(taken) {
    var i, name;
    for (i = 0; i < RIVAL_NAMES.length; i++) {
      name = RIVAL_NAMES[(Math.floor(rnd() * RIVAL_NAMES.length) + i) % RIVAL_NAMES.length];
      if (taken.indexOf(name) < 0) return name;
    }
    return RIVAL_NAMES[0];
  }

  function startOfficial(s, trackId) {
    var r = stateOf(s);
    var track = trackById(trackId);
    if (!r.license) throw new util.Fail("You need a Racing License first.");
    if (!r.enlisted) throw new util.Fail("Enlist a car first.");
    if (r.race) throw new util.Fail("You are already in a race.");
    var at = now();
    if (r.cooldownUntil > at) throw new util.Fail("You must wait before another official race.");
    if (!track) throw new util.Fail("There is no such track.");
    var car = carOf(s);
    var cls = classOf(s).id;
    var taken = [s.player.name || "You"], entries = [{
      mine: true, name: s.player.name || "You", carId: car.carId, tunes: car.tunes.slice(),
      skill: r.skill, cls: cls
    }], i;
    for (i = 1; i < OFFICIAL_SIZE; i++) {
      var name = rivalName(taken);
      taken.push(name);
      var pick = rivalCar(cls);
      entries.push({ mine: false, name: name, carId: pick.id, tunes: [], skill: rivalSkill(r.skill), cls: cls });
    }
    r.race = {
      kind: "official", track: track.id, cls: cls, laps: 1, at: at,
      prepUntil: at + PREP_MS, entries: entries, cars: "any", tunes: "any",
      bet: 0, started: false
    };
    return { ok: true, race: raceView(r.race), entries: entries.length, prepUntil: r.race.prepUntil };
  }

  function raceView(race) {
    if (!race) return null;
    var t = trackById(race.track);
    return { kind: race.kind, id: race.id || null, track: race.track, trackName: t ? t.name : race.track,
      laps: race.laps, cls: race.cls, bet: race.bet, prepUntil: race.prepUntil,
      entries: race.entries.length, wanted: race.wanted == null ? null : race.wanted,
      started: !!race.started };
  }

  /* Ours: the field is timed and sorted, then the place, the points, the skill
     and the crash are read off it. */
  function resolveRace(s) {
    var r = stateOf(s), race = r.race;
    if (!race) throw new util.Fail("You are not in a race.");
    if (race.kind === "custom" && !race.started) throw new util.Fail("That race has not started.");
    if (race.kind === "official" && now() < race.prepUntil) throw new util.Fail("The race has not started yet.");
    if (race.kind === "official" && race.entries.length < OFFICIAL_SIZE) throw new util.Fail("The grid is not full yet.");

    var track = trackById(race.track), i, e, rows = [];
    for (i = 0; i < race.entries.length; i++) {
      e = race.entries[i];
      var car = { carId: e.carId, tunes: race.tunes === "stock" ? [] : (e.tunes || []) };
      var lap = lapSeconds(track, car, e.skill);
      var spread = 1 + (rnd() - 0.5) * 0.04;
      rows.push({ mine: !!e.mine, name: e.name, carId: e.carId, carName: (carById(e.carId) || {}).name || e.carId,
        laps: race.laps, lapSeconds: lap, total: Math.round((lap * race.laps * spread) * 100) / 100 });
    }
    /* Ours: a tie on the total is broken by the lap, then by the name, so the
       same race on the same clock is always the same order. */
    rows.sort(function (a, b) {
      if (a.total !== b.total) return a.total - b.total;
      if (a.lapSeconds !== b.lapSeconds) return a.lapSeconds - b.lapSeconds;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    for (i = 0; i < rows.length; i++) rows[i].place = i + 1;

    var mineRow = null;
    for (i = 0; i < rows.length; i++) if (rows[i].mine) mineRow = rows[i];
    var place = mineRow ? mineRow.place : 0;

    /* Torn: an official race pays 3, 2 and 1. A custom race pays no points. */
    var points = 0;
    if (race.kind === "official" && place >= 1 && place <= 3) points = 4 - place;
    /* M23: Weekend Road Trip doubles the race points and the skill gain. */
    if (points > 0 && RC.events) points = Math.round(points * RC.events.eventMult(s, "racingPoints"));
    if (points > 0) { r.points += points; r.held += points; }

    /* Ours: the skill gain. */
    var gain = raceSkillGain(race.laps, race.entries.length, place, race.kind === "official", hasStockBlock(s),
      !!(RC.exchange && RC.exchange.bonus(s, "TCM") > 0));
    if (RC.events) gain *= RC.events.eventMult(s, "racingSkill");
    var before = r.skill;
    r.skill = Math.min(SKILL_CAP, Math.round((r.skill + gain) * 100) / 100);
    gain = Math.round((r.skill - before) * 100) / 100;

    r.races += 1;
    if (place === 1) {
      r.wins += 1;
      var key = r.enlisted;
      if (key) r.winsByCar[key] = (r.winsByCar[key] || 0) + 1;
    }

    /* Ours: the crash. Torn Shop 7* Refurbish stops the parts being lost. */
    var crash = null;
    if (rnd() < CRASH_CHANCE) {
      var lost = [], refurbished = companyStars(s, "mechanic_shop") >= REFURBISH_STARS;
      var carRow = carOf(s);
      if (carRow && !refurbished) {
        for (i = carRow.tunes.length - 1; i >= 0; i--) {
          if (rnd() < TUNE_LOSS_CHANCE) { lost.push(carRow.tunes[i]); carRow.tunes.splice(i, 1); }
        }
      }
      r.crashes += 1;
      crash = { crash: true, lost: lost, refurbished: refurbished };
    }

    /* Ours: a custom race pays its pot to the first three. */
    var payout = [];
    if (race.kind === "custom" && race.bet > 0) {
      var pot = race.bet * race.entries.length;
      for (i = 0; i < BET_SPLIT.length && i < rows.length; i++) {
        var amount = Math.round(pot * BET_SPLIT[i]);
        payout.push({ place: i + 1, name: rows[i].name, amount: amount });
        if (rows[i].mine) s.player.cash = (s.player.cash || 0) + amount;
      }
    }

    /* Torn: 15 minutes before the next official race. */
    if (race.kind === "official") r.cooldownUntil = now() + COOLDOWN_MS;

    var out = {
      ok: true, kind: race.kind, track: track.id, laps: race.laps, entries: rows.length,
      place: place, points: points, skill: r.skill, skillGain: gain, class: classFor(r.points).id,
      rows: rows, crash: crash, payout: payout, cooldownUntil: r.cooldownUntil
    };
    r.race = null;
    if (RC.events) {
      RC.events.append(s, "race", "You finished " + (place ? "P" + place : "out") + " at " + track.name +
        " in " + race.laps + " laps.", { data: { track: track.id, place: place, points: points } });
    }
    var earned = checkAwards(s);
    if (earned.length) out.awards = earned;
    return out;
  }

  /* Ours: the skill one race adds. */
  function raceSkillGain(laps, racers, place, official, stock, tcm) {
    var lap = Math.max(1, Math.min(100, Math.floor(laps || 1)));
    var field = Math.max(1, Math.min(100, Math.floor(racers || 1)));
    var factor = PLACE_FACTOR[Math.max(1, Math.min(6, Math.floor(place || 6))) - 1];
    var gain = RACE_SKILL * Math.sqrt(lap) * (field / OFFICIAL_SIZE) * factor;
    if (official) gain *= 2;
    if (stock) gain *= 1.1;
    /* M22: the TCM stock benefit adds 10% on top. */
    if (tcm) gain *= 1.1;
    return Math.round(gain * 1000) / 1000;
  }

  /* Ours: the Torn City Motors Stock block. */
  /* Torn: the Torn City Motors block pays 10% more racing skill. */
  function hasStockBlock(s) {
    var p = s.player;
    if (p.tornCityMotors || p.tcmStock) return true;
    var b = p.benefits;
    return !!(b && (b.tornCityMotors || b.tcmStock || b.motors));
  }

  /* ------------------------------------------------------------ custom races
     Torn: the creator sets every dial, and the caps are these. */
  function startCustom(s, opt) {
    var r = stateOf(s);
    opt = opt || {};
    if (!r.license) throw new util.Fail("You need a Racing License first.");
    if (!r.enlisted) throw new util.Fail("Enlist a car first.");
    if (r.race) throw new util.Fail("You are already in a race.");
    var track = trackById(opt.track);
    if (!track) throw new util.Fail("There is no such track.");
    var name = String(opt.name == null ? "" : opt.name).trim();
    if (!name) throw new util.Fail("A race needs a name.");

    var wanted = opt.wanted == null ? 2 : Math.floor(opt.wanted);
    if (wanted < 2 || wanted > CUSTOM_LIMITS.wanted) throw new util.Fail("Drivers wanted is 2 to " + CUSTOM_LIMITS.wanted + ".");
    var drivers = opt.drivers == null ? wanted : Math.floor(opt.drivers);
    if (drivers < wanted || drivers > CUSTOM_LIMITS.drivers) throw new util.Fail("The most drivers is " + CUSTOM_LIMITS.drivers + ".");
    var laps = opt.laps == null ? 1 : Math.floor(opt.laps);
    if (laps < 1 || laps > CUSTOM_LIMITS.laps) throw new util.Fail("Laps is 1 to " + CUSTOM_LIMITS.laps + ".");
    var bet = opt.bet == null ? 0 : Math.floor(opt.bet);
    if (bet < 0 || bet > CUSTOM_LIMITS.bet) throw new util.Fail("A bet is at most " + util.num(CUSTOM_LIMITS.bet) + ".");
    var wait = opt.wait == null ? 30 : Math.floor(opt.wait);
    if (wait < 1 || wait > CUSTOM_LIMITS.wait) throw new util.Fail("The wait is 1 to " + util.num(CUSTOM_LIMITS.wait) + " minutes.");
    if (bet > (s.player.cash || 0)) throw new util.Fail("You cannot cover that bet.");

    var cars = opt.cars == null || opt.cars === "any" ? "any" : opt.cars;
    if (cars !== "any") {
      if (!Array.isArray(cars)) cars = [cars];
      for (var i = 0; i < cars.length; i++) if (!carById(cars[i])) throw new util.Fail("There is no such car.");
    }
    var tunes = opt.tunes === "stock" ? "stock" : "any";
    /* Torn: the allowed cars are read when a racer joins. */
    var myCar = carOf(s);
    if (cars !== "any" && cars.indexOf(myCar.carId) < 0) throw new util.Fail("Your car is not allowed in that race.");

    if (bet > 0) s.player.cash -= bet;
    var race = {
      id: RC.env.newId("race"), kind: "custom", name: name, track: track.id,
      laps: laps, wanted: wanted, drivers: drivers, cars: cars, tunes: tunes,
      bet: bet, wait: wait, password: opt.password ? String(opt.password) : "",
      at: now(), until: now() + wait * MIN, started: false, owner: s.player.id,
      entries: [{
        mine: true, name: s.player.name || "You", carId: myCar.carId,
        tunes: myCar.tunes.slice(), skill: r.skill, cls: classOf(s).id
      }]
    };
    r.race = race;
    return { ok: true, race: raceView(race), id: race.id, bet: bet, until: race.until };
  }

  function joinCustom(s, name, password) {
    var r = stateOf(s), race = r.race;
    if (!race || race.kind !== "custom") throw new util.Fail("There is no custom race to join.");
    if (race.started) throw new util.Fail("That race has already started.");
    if (race.password && race.password !== String(password == null ? "" : password)) {
      throw new util.Fail("That password is wrong.");
    }
    if (race.entries.length >= race.drivers) throw new util.Fail("That race is full.");
    var cls = classOf(s).id;
    var pick = rivalCar(cls);
    if (race.cars !== "any" && race.cars.indexOf(pick.id) < 0) pick = { id: race.cars[0], cls: cls };
    var e = { mine: false, name: String(name || rivalName(race.entries.map(function (x) { return x.name; }))),
      carId: pick.id, tunes: [], skill: rivalSkill(r.skill), cls: cls };
    race.entries.push(e);
    return { ok: true, entries: race.entries.length, drivers: race.drivers, name: e.name };
  }

  /* Torn: the creator starts it once the drivers wanted are in. */
  function startCustomRun(s) {
    var r = stateOf(s), race = r.race;
    if (!race || race.kind !== "custom") throw new util.Fail("You are not in a custom race.");
    if (race.entries.length < race.wanted) {
      throw new util.Fail("That race needs " + race.wanted + " drivers.");
    }
    race.started = true;
    return { ok: true, started: true, entries: race.entries.length };
  }

  /* Torn: a player who withdraws gets the bet back as a cheque, and a cancelled
     race pays every entrant back the same way. */
  function withdrawCustom(s) {
    var r = stateOf(s), race = r.race;
    if (!race || race.kind !== "custom") throw new util.Fail("You are not in a custom race.");
    if (race.started) throw new util.Fail("That race has started.");
    var back = cheque(s, race.bet, "race bet refund");
    r.race = null;
    return { ok: true, cheque: back, count: r.cheques.length };
  }

  function cancelCustom(s) {
    var r = stateOf(s), race = r.race;
    if (!race || race.kind !== "custom") throw new util.Fail("You are not in a custom race.");
    if (race.started) throw new util.Fail("That race has started.");
    var pot = race.bet * race.entries.length;
    var back = cheque(s, race.bet * race.entries.length - race.bet, "race bet refunds");
    var mine = cheque(s, race.bet, "race bet refund");
    r.race = null;
    return { ok: true, refunded: race.entries.length, total: pot, cheques: [mine, back].filter(Boolean) };
  }

  /* ------------------------------------------------------------- the travel gate
     Torn: no travel in a race. RC.travel reads this before it books a flight. */
  function inRace(s) { return !!stateOf(s).race; }
  function canTravel(s) { return !inRace(s); }

  /* ---------------------------------------------------------------- the actions */
  RC.actions.register("raceLicense", function (s) { return license(s); });
  /* The city build's old licence verb, kept as a name for the one licence. */
  RC.actions.register("buyRacingLicense", function (s) { return license(s); });
  RC.actions.register("raceBuyCar", function (s, body) { return buyCar(s, body.car); });
  RC.actions.register("raceNameCar", function (s, body) { return nameCar(s, body.key, body.name); });
  RC.actions.register("raceEnlist", function (s, body) { return enlist(s, body.key); });
  RC.actions.register("raceUnenlist", function (s) { return unenlist(s); });
  RC.actions.register("raceTune", function (s, body) { return tuneBuy(s, body.key, body.tune); });
  RC.actions.register("raceStartOfficial", function (s, body) { return startOfficial(s, body.track); });
  RC.actions.register("raceResolve", function (s) { return resolveRace(s); });
  RC.actions.register("raceStartCustom", function (s, body) { return startCustom(s, body); });
  RC.actions.register("raceJoinCustom", function (s, body) { return joinCustom(s, body.name, body.password); });
  RC.actions.register("raceStartCustomRun", function (s) { return startCustomRun(s); });
  RC.actions.register("raceWithdrawCustom", function (s) { return withdrawCustom(s); });
  RC.actions.register("raceCancelCustom", function (s) { return cancelCustom(s); });
  RC.actions.register("raceClaimCheque", function (s, body) { return claimCheque(s, body.cheque); });
  RC.actions.register("raceBuyPoints", function (s) { return buyRacingPoints(s); });
  RC.actions.register("raceRandomCar", function (s) { return randomCar(s); });
  /* The first M21 stub's verb, kept so an older screen still starts a race. */
  RC.actions.register("race", function (s, body) { return startOfficial(s, body.track); });

  RC.racing = {
    CLASSES: CLASSES,
    MAXES: MAXES,
    CARS: CARS,
    TRACKS: TRACKS,
    TUNES: TUNES,
    TUNE_GROUPS: TUNE_GROUPS,
    TUNE_GAIN: TUNE_GAIN,
    AWARDS: AWARDS,
    FULL_TUNE: FULL_TUNE,
    CAR_NAME_MAX: CAR_NAME_MAX,
    LICENSE_POINTS: LICENSE_POINTS,
    OFFICIAL_SIZE: OFFICIAL_SIZE,
    PREP_MS: PREP_MS,
    COOLDOWN_MS: COOLDOWN_MS,
    CUSTOM_LIMITS: CUSTOM_LIMITS,
    BET_SPLIT: BET_SPLIT,
    SKILL_CAP: SKILL_CAP,
    carById: carById,
    trackById: trackById,
    tuneById: tuneById,
    classFor: classFor,
    classRank: classRank,
    classOf: classOf,
    atLeastClass: atLeastClass,
    stateOf: stateOf,
    pointsEarned: pointsEarned,
    pointsHeld: pointsHeld,
    skillOf: skillOf,
    license: license,
    buyCar: buyCar,
    nameCar: nameCar,
    enlist: enlist,
    unenlist: unenlist,
    carOf: carOf,
    tuneList: tuneList,
    tuneBuy: tuneBuy,
    tuneRemoved: tuneRemoved,
    tuneTotal: tuneTotal,
    tuneCash: tuneCash,
    discount: discount,
    tuneScore: tuneScore,
    carRating: carRating,
    lapSeconds: lapSeconds,
    raceSkillGain: raceSkillGain,
    startOfficial: startOfficial,
    resolveRace: resolveRace,
    startCustom: startCustom,
    joinCustom: joinCustom,
    startCustomRun: startCustomRun,
    withdrawCustom: withdrawCustom,
    cancelCustom: cancelCustom,
    chequesOf: chequesOf,
    claimCheque: claimCheque,
    companyStars: companyStars,
    buyRacingPoints: buyRacingPoints,
    randomCar: randomCar,
    checkAwards: checkAwards,
    inRace: inRace,
    canTravel: canTravel
  };
})(typeof window !== "undefined" ? window : globalThis);
