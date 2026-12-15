/* M18 - systems/companies.js
 *
 * A company's stars, its four dials, its special positions, its daily report
 * and its director's trains.
 *
 * Owns:  COMPANY_TYPES, POSITIONS, COMPANY_SPECIALS, SPECIAL_POSITIONS, DIALS,
 *        popularity, efficiency, environment, advertising,
 *        employeeEffectiveness, trainerTrains, effPart, efficiencyFor,
 *        directorStats, ranking, starsFromGross, starCap, runReport,
 *        reportFor, weeklyReview, dayTick, companyTrain, weeklyReserve,
 *        standingsOf, recordStanding, standingOf, rankedStars, bestOfType,
 *        positionsOf, specialsOf, specialAt, hasStockTable, hasWarehouseUpgrades,
 *        sizeLadder, employeesAllowed, upgradePrice, buyUpgrade, effectGrant,
 *        grantEffect, ownedSpecials, activatePassives, specialBonus,
 *        nerveBonus, isLocked, wageCap, clampWage, setWage, dailyPoints,
 *        payPoints, spendCompanyPoints, buySpecial, companyApply, companyAccept,
 *        companyDecline, companyQuit, STOCK, stockOf, stockItem, sellStock,
 *        companyDeposit, companyWithdraw, companyOrderStock, companySetPrice,
 *        companyFound, companySellToSystem, vaultOf, hackCompany, and the
 *        "companyReport", "companyTrain", "companyWage", "companySpecial",
 *        "companyUpgrade", "companyApply", "companyAccept", "companyDecline",
 *        "companyQuit", "companyDeposit", "companyWithdraw",
 *        "companyOrderStock", "companySetPrice", "companyFound" and
 *        "companySellToSystem" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.save.
 * Exposes: RC.companies.
 *
 * Torn numbers, with the page they came from:
 *   - Popularity is the company's weekly income as a percentage of the highest
 *     weekly income in its own type, whatever the ratings are.
 *   - The ranking is 0 to 10 stars. The stars are reviewed every Sunday just
 *     after 18:00 TCT against the other companies of the same type: the top
 *     three in the week's gross profit gain a star, the bottom three lose one,
 *     and the rest stay. A company can only reach a cap set by the gross
 *     revenue it has made over its lifetime. The wiki prints that lifetime cap
 *     as widely believed, not as a confirmed rule, so it is not a fact.
 *   - Ours: a type with fewer than six companies has no standing to read, so
 *     the review falls back to the gross steps and the lifetime cap, still one
 *     star at most either way.
 *   - Ours: the week's standings sit in s.world.companyStandings[type] as
 *     {id, weekGross} rows, written by the Sunday tick before the review, and
 *     popularity reads the best weekly income in the type from them.
 *   - Ours: a hire and a quit write one "company" line in the player's event
 *     log. The 18:00 report keeps its own screen and writes no event.
 *   - One star is one job point a day, for each employee and for the director.
 *   - The director gains 5 / 10 / 20 / 35 / 50 of every working stat a day at
 *     1 / 2 / 3 / 4 / 5 or more stars.
 *   - The daily report runs at about 18:00 TCT: effectiveness, the work stats,
 *     the wages, the job points and the trains all land in it.
 *   - Employee effectiveness is the working stats against the position's
 *     requirements: FLOOR(MIN(45, (45 / required) * stat) + MAX(0, 5 *
 *     LOG(stat / required, 2))) for each stat, so a match scores 45 a stat and
 *     90 for the position. Settled In adds 1 a day up to 10.
 *   - A company gains one train a day per star and holds at most 20. A trainer
 *     adds 0.1 trains for every 10 effectiveness. A director cannot train
 *     himself, and a train gives an employee 50 primary and 25 secondary work
 *     stats.
 *   - The special positions and what each does: Cleaner keeps the environment
 *     up, Manager lifts underperforming employees, Marketer makes the
 *     advertising budget go further, Secretary shows what each employee earns,
 *     Trainer generates the extra trains.
 *   - Each company hires its own five ranks or more, with a primary working
 *     stat, a secondary one that is half the primary, and the stats a day at
 *     that rank. Each company also has five job specials, one at 1, 3, 5, 7
 *     and 10 stars; the ones printed Passive cost no points, switch on by
 *     themselves once the stars allow, and stay on the player after they
 *     leave.
 *   - The paid specials are kept on the player too, and each one does what its
 *     sentence says: a number of energy, nerve or happiness lands at once, and
 *     every other sentence is stored as a named bonus for the place that reads
 *     it (see effectGrant below).
 *   - The report pays one job point a day for each star, at about 18:00 TCT
 *     with the report. The points add up in a store kept for each company
 *     type, so they move with the player and the star count never resets them.
 *     No more than 100 of them a day may go on an energy special.
 *   - A wage is at most 25,000,000.
 *   - A company has six size, staff room and warehouse stages, and stage k
 *     costs 10%, 2.5% and 5% of the purchase price, times k. The size stages
 *     also print the employees the company may hold after each one; those
 *     counts are in SIZE_LADDER, taken from each company page's own table.
 *   Source: https://wiki.torn.com/wiki/Company
 *           https://wiki.torn.com/wiki/Companies
 *           https://wiki.torn.com/wiki/Working_Stats
 *
 * Ours, not Torn's: the gross-profit thresholds for each star, the size of the
 * lifetime-revenue cap step, the number of customers a day (five for each
 * employee who serves, one sale each), the reading of the stock as the day's
 * income, the advertising ceiling of 40 per cent and its 0.5 per place step,
 * the point each of BUS2400, LAW2100 and TGP adds to that ceiling, the business-
 * course bonus, the addiction and inactivity penalties, and the report layout.
 * The pages print the shape of each rule, not its arithmetic. Also ours: the
 * environment can cut the day's income to two thirds and no lower, the stock
 * arrives at once when it is ordered, the vault moves cash with no fee, the
 * Intricate Hack takes 1 to 3 per cent of a target's vault and pays it to the
 * attacker, and the company sale price is three quarters of the purchase and
 * the upgrades paid, a twentieth of the lifetime revenue, and the vault. Also
 * ours: the week-of-wages and advertising condition on companyTrain, the
 * reading of a special's effect sentence (which words become a grant and which
 * become a stored bonus), and the 72-hour lock on a new employee.
 *
 * The wiki contradicts itself in three places, and the pages win over the
 * halving rule: the Detective Agency's Private Investigator has 22,500 of
 * secondary, the Mining Corporation's Site Manager 48,750, and the Private
 * Security Firm's Company Liaison prints 57,500 INT / 115,000 END with gains of
 * 34 INT / 68 END. Those three are stored exactly as printed and marked in
 * SECONDARY_EXCEPTIONS.
 *
 * Twelve company pages print no Warehouse Upgrades table: Amusement Park,
 * Cruise Line, Detective Agency, Fitness Center, Hair Salon, Law Firm, Logistics
 * Management, Nightclub, Private Security Firm, Property Broker, Pub and
 * Television Network. Every company page does print a stock table; on those
 * twelve the items read "Cannot be ordered" or "N/A", which means the stock
 * cannot be ordered, not that the table is missing. So no warehouse price is
 * invented for those twelve here, and upgradePrice returns null for them.
 *
 * The 39 company types are the Companies List table at the end of
 * https://wiki.torn.com/wiki/Company, imported whole: name, purchase cost and
 * employee size exactly as printed. Each type's own products and prices live on
 * that company's own article, not on the list, so they are not invented here.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* The company types, imported whole from the Companies List table on
     https://wiki.torn.com/wiki/Company: 39 types, each with its purchase cost
     and its employee size, exactly as printed.
     Cheapest is the Candle Shop at 500,000, dearest the Oil Rig at
     10,500,000,000, which is also the largest at 12 employees. */
  var COMPANY_TYPES = [
    { id: 'adult_novelties', name: 'Adult Novelties', cost: 1750000, size: 4 },
    { id: 'amusement_park', name: 'Amusement Park', cost: 100000000, size: 8 },
    { id: 'candle_shop', name: 'Candle Shop', cost: 500000, size: 4 },
    { id: 'car_dealership', name: 'Car Dealership', cost: 6000000, size: 4 },
    { id: 'clothing_store', name: 'Clothing Store', cost: 1000000, size: 5 },
    { id: 'cruise_line', name: 'Cruise Line', cost: 300000000, size: 6 },
    { id: 'cyber_cafe', name: 'Cyber Cafe', cost: 3000000, size: 4 },
    { id: 'detective_agency', name: 'Detective Agency', cost: 12000000, size: 4 },
    { id: 'farm', name: 'Farm', cost: 5250000, size: 5 },
    { id: 'firework_stand', name: 'Firework Stand', cost: 500000, size: 4 },
    { id: 'fitness_center', name: 'Fitness Center', cost: 17000000, size: 8 },
    { id: 'flower_shop', name: 'Flower Shop', cost: 500000, size: 4 },
    { id: 'furniture_store', name: 'Furniture Store', cost: 2500000, size: 4 },
    { id: 'game_shop', name: 'Game Shop', cost: 1250000, size: 4 },
    { id: 'gas_station', name: 'Gas Station', cost: 25000000, size: 4 },
    { id: 'gents_strip_club', name: 'Gents Strip Club', cost: 5000000, size: 4 },
    { id: 'grocery_store', name: 'Grocery Store', cost: 2000000, size: 5 },
    { id: 'gun_shop', name: 'Gun Shop', cost: 2500000, size: 4 },
    { id: 'hair_salon', name: 'Hair Salon', cost: 750000, size: 4 },
    { id: 'ladies_strip_club', name: 'Ladies Strip Club', cost: 5000000, size: 4 },
    { id: 'law_firm', name: 'Law Firm', cost: 4000000, size: 4 },
    { id: 'lingerie_store', name: 'Lingerie Store', cost: 1750000, size: 4 },
    { id: 'logistics_management', name: 'Logistics Management', cost: 1800000000, size: 6 },
    { id: 'meat_warehouse', name: 'Meat Warehouse', cost: 4000000, size: 5 },
    { id: 'mechanic_shop', name: 'Mechanic Shop', cost: 3000000, size: 4 },
    { id: 'mining_corporation', name: 'Mining Corporation', cost: 4500000000, size: 8 },
    { id: 'music_store', name: 'Music Store', cost: 1500000, size: 4 },
    { id: 'nightclub', name: 'Nightclub', cost: 7500000, size: 5 },
    { id: 'oil_rig', name: 'Oil Rig', cost: 10500000000, size: 12 },
    { id: 'private_security_firm', name: 'Private Security Firm', cost: 950000000, size: 6 },
    { id: 'property_broker', name: 'Property Broker', cost: 750000, size: 4 },
    { id: 'pub', name: 'Pub', cost: 1250000, size: 4 },
    { id: 'restaurant', name: 'Restaurant', cost: 1000000, size: 4 },
    { id: 'software_corporation', name: 'Software Corporation', cost: 6000000, size: 5 },
    { id: 'sweet_shop', name: 'Sweet Shop', cost: 1000000, size: 4 },
    { id: 'television_network', name: 'Television Network', cost: 8000000000, size: 8 },
    { id: 'theater', name: 'Theater', cost: 50000000, size: 6 },
    { id: 'toy_shop', name: 'Toy Shop', cost: 2000000, size: 5 },
    { id: 'zoo', name: 'Zoo', cost: 300000000, size: 6 }
  ];

  /* Torn: each company page prints a Stock table of Name, Cost and RRP. A
     cost written Cannot be ordered, N/A or ? is a service, so the row has no
     wholesale price and cannot be ordered; the table is complete all the same.
     A null cost below is one of those rows. */
  var STOCK = {
    adult_novelties: [
      ["Blow Up Doll", 4, 29], ["Magazine", 4, 14], ["Lubricant", 6, 14], ["Condoms", 6, 10],
      ["Whip", 7, 25], ["Handcuffs", 10, 22], ["Kama Sutra Book", 12, 42], ["Vibrator", 19, 75]
    ],
    amusement_park: [["Day Pass", null, 100]],
    candle_shop: [
      ["Tealight", 2, 4], ["Dinner Candle", 4, 10], ["Holder", 10, 80],
      ["Pillar Candle", 12, 25], ["Scented Candle", 19, 40]
    ],
    car_dealership: [
      ["Compact", 5000, 6750], ["Hatchback", 6500, 8000], ["Sedan", 9750, 12000],
      ["Coupe", 10500, 12500], ["SUV", 12500, 15000], ["Sports Car", 29000, 35000],
      ["Luxury Car", 82500, 99000]
    ],
    clothing_store: [
      ["Sandals", 15, 45], ["Sweat Pants", 15, 50], ["Underwear", 15, 40], ["T-Shirt", 20, 65],
      ["Shorts", 25, 80], ["Body Warmer", 33, 120], ["Jeans", 46, 150], ["Boots", 72, 200],
      ["Polo Shirt", 86, 275], ["Chinos", 99, 300], ["Jacket", 140, 425],
      ["Leather Shoes", 200, 600], ["Tuxedo", 697, 1250]
    ],
    cruise_line: [["Ticket", null, 3500]],
    cyber_cafe: [["Per Hour", null, 25], ["Venue Hire", null, 1000], ["Computer Repair", null, 250]],
    detective_agency: [
      ["Private Surveillance Contract", null, 8500], ["Insurance Fraud Contract", null, 12000],
      ["Corporate Surveillance Contract", null, 40000]
    ],
    farm: [
      ["Bushel of Crops", null, 8], ["Sheep", null, 200], ["Cow", null, 900],
      ["Gallon of Milk", null, 3], ["Chicken", null, 50], ["Box of Eggs", null, 5]
    ],
    firework_stand: [["Firework", null, 140]],
    fitness_center: [["Membership Fee", null, 500]],
    flower_shop: [
      ["Card", 1, 8], ["Vase", 25, 120], ["Bouquet", 26, 115], ["Box of Chocolates", 28, 60],
      ["Luxury Bouquet", 47, 650], ["Hamper", 50, 400]
    ],
    furniture_store: [
      ["Dining Chair", 50, 200], ["Bedside Table", 100, 400], ["Coffee Table", 200, 600],
      ["Entertainment Unit", 250, 800], ["Dining Table", 400, 1200], ["Display Cabinet", 450, 1400],
      ["Bed", 450, 1450], ["Sofa", 600, 1800]
    ],
    game_shop: [
      ["Handheld Game", 28, 49], ["PC Game", 46, 79], ["Controller", 55, 70],
      ["Console Game", 58, 89], ["Handheld", 350, 490], ["Console", 545, 855]
    ],
    gas_station: [["Gasoline (Gallon)", 2, 5], ["Diesel (Gallon)", 3, 6]],
    gents_strip_club: [
      ["Admission", null, 10], ["Lap Dance", null, 30], ["Tips", null, 1], ["Special", null, 150]
    ],
    grocery_store: [
      ["Fruit", 1, 4], ["Bread", 1, 3], ["Dairy", 1, 3], ["Vegetables", 2, 5],
      ["Fish", 3, 8], ["Meat", 4, 12]
    ],
    gun_shop: [
      ["Pistol", 250, 420], ["Hunting Rifle", 330, 600], ["Shotgun", 375, 650],
      ["Submachine Gun", 510, 950], ["Assault Rifle", 745, 1300]
    ],
    hair_salon: [
      ["Standard Treatment", null, 95], ["Full Treatment", null, 150], ["Luxury Treatment", null, 350]
    ],
    ladies_strip_club: [
      ["Admission", null, 10], ["Lap Dance", null, 30], ["Tips", null, 1], ["Special", null, 150]
    ],
    law_firm: [["Per Hour", null, 1500]],
    lingerie_store: [
      ["Knickers", 4, 20], ["Stockings", 8, 32], ["Thong", 10, 48], ["Bra", 21, 64],
      ["Suspenders", 30, 72], ["Corset", 40, 125]
    ],
    logistics_management: [
      ["Local Logistics contract", null, 1800000], ["National Logistics contract", null, 8000000],
      ["Global Logistics contract", null, 50000000]
    ],
    meat_warehouse: [["Meat", null, 15]],
    mechanic_shop: [
      ["Inspection", null, 200], ["Service", null, 250], ["Oil Change", null, 70],
      ["Minor Repair", null, 300], ["Moderate Repair", null, 710], ["Major Repair", null, 1750],
      ["Tyre", 30, 50]
    ],
    mining_corporation: [["Salt (ton)", null, 7500]],
    music_store: [
      ["Ukulele", 121, 260], ["Synthesizer", 280, 420], ["Violin", 389, 500], ["Flute", 499, 650],
      ["Guitar", 691, 900], ["Drum Kit", 923, 1200], ["Saxophone", 1000, 1360],
      ["Trumpet", 1311, 1680], ["Clarinet", 1692, 2200], ["Piano", 5400, 7000]
    ],
    nightclub: [
      ["Entry Fee", null, 30], ["Beer", null, 15], ["Wine", null, 35], ["Cocktail", null, 45],
      ["Shot", null, 6], ["Soft Drink", null, 7]
    ],
    oil_rig: [["Oil (Barrel)", null, 100]],
    private_security_firm: [
      ["Training Contract", null, 500000], ["Protection Contract", null, 3000000],
      ["Engagement Contract", null, 10000000], ["Military Contract", null, 25000000]
    ],
    property_broker: [
      ["Trailer Commission", null, 150], ["Apartment Commission", null, 750],
      ["Semi-Detached Commission", null, 2250], ["Detached Commission", null, 9000],
      ["Beach House Commission", null, 15000], ["Chalet Commission", null, 22500],
      ["Villa Commission", null, 37500], ["Penthouse Commission", null, 60000],
      ["Mansion Commission", null, 90000]
    ],
    pub: [
      ["Beer", null, 8], ["Cider", null, 9], ["Wine", null, 25], ["Cocktail", null, 30],
      ["Shot", null, 4], ["Soft Drink", null, 5], ["Coffee", null, 8]
    ],
    restaurant: [
      ["Starter Course", null, 20], ["Main Course", null, 95], ["Dessert Course", null, 30],
      ["Beverage", 1, 10], ["Bottle of Wine", 40, 100]
    ],
    software_corporation: [
      ["Website", null, 9500], ["Application", null, 40000], ["Game", null, 67500]
    ],
    sweet_shop: [
      ["Marshmallow Selection", 3, 50], ["Boiled Sweet Selection", 4, 60],
      ["Jelly Selection", 5, 50], ["Caramel Selection", 5, 60],
      ["Chocolate Selection", 8, 90], ["Liquorice Selection", 11, 90], ["Fudge Selection", 14, 120]
    ],
    television_network: [["Commercial Contract", null, 75000]],
    theater: [["Ticket", null, 175]],
    toy_shop: [
      ["Jigsaw", 6, 26], ["Plushie Toy", 12, 36], ["Craft Set", 16, 49],
      ["Action Figure", 17, 50], ["Board Game", 18, 59], ["Water Pistol", 22, 67],
      ["Model Kit", 23, 70], ["Doll", 31, 92], ["RC Car", 40, 120],
      ["RC Helicopter", 50, 125], ["Scooter", 90, 190], ["Bicycle", 112, 225],
      ["Trampoline", 462, 975], ["Game Console", 545, 855], ["Playhouse", 625, 1250]
    ],
    zoo: [["Entry Fee", null, 75], ["Animal Feed", 1, 10], ["Souvenir", 2, 25]]
  };

  var SPECIAL_POSITIONS = [
    { id: "cleaner", name: "Cleaner", effect: "Helps keep your environment up" },
    { id: "manager", name: "Manager", effect: "Increases the effectiveness of underperforming employees" },
    { id: "marketer", name: "Marketer", effect: "Increases the effectiveness of your advertising budget" },
    { id: "secretary", name: "Secretary", effect: "Shows how much each employee earns you, in detail" },
    { id: "trainer", name: "Trainer", effect: "Generates 0.1 trains for every 10 effectiveness, summed over all trainers" }
  ];

  var DIALS = ["popularity", "efficiency", "effectiveness", "environment", "advertising"];

  /* ------------------------------------------------------------- the ranks
     One row per position, on the page's own figures: name, primary stat and
     what it asks, secondary stat and what it asks, the two stats gained a day,
     and the company special the rank carries. Sorted below by the primary
     requirement, highest first. */
  var POSITION_ROWS = {
    adult_novelties: [
      ["Human Resources", "INT", 12000, "END", 6000, 50, 25, "Trainer"],
      ["Sexpert", "INT", 10000, "END", 5000, 49, 25, "None"],
      ["Store Manager", "END", 8000, "INT", 4000, 47, 24, "Manager"],
      ["Marketing Manager", "INT", 8000, "END", 4000, 47, 24, "Marketer"],
      ["Receptionist", "END", 6000, "INT", 3000, 45, 23, "Secretary"],
      ["Sales Assistant", "END", 4000, "MAN", 2000, 41, 21, "None"],
      ["Cleaner", "MAN", 2000, "END", 1000, 36, 18, "Cleaner"]
    ],
    amusement_park: [
      ["Inspector", "INT", 135000, "END", 67500, 70, 35, "Trainer"],
      ["Manager", "END", 90000, "INT", 45000, 66, 33, "Manager"],
      ["Marketer", "INT", 90000, "END", 45000, 66, 33, "Marketer"],
      ["Security Guard", "MAN", 79000, "END", 39500, 65, 33, "None"],
      ["Mechanic", "MAN", 67500, "INT", 33750, 64, 32, "None"],
      ["Accountant", "END", 67500, "INT", 33750, 64, 32, "Secretary"],
      ["Ride Attendant", "END", 45000, "INT", 22500, 61, 31, "None"],
      ["Entertainer", "MAN", 34000, "END", 17000, 58, 29, "None"],
      ["Ticket Agent", "END", 22500, "INT", 11250, 55, 28, "None"],
      ["Janitor", "MAN", 22500, "END", 11250, 55, 28, "Cleaner"]
    ],
    car_dealership: [
      ["Training Adviser", "INT", 63000, "END", 31500, 63, 32, "Trainer"],
      ["Manager", "END", 42000, "INT", 21000, 60, 30, "Manager"],
      ["Webmaster", "INT", 42000, "END", 21000, 60, 30, "Marketer"],
      ["Receptionist", "END", 31500, "INT", 15750, 58, 29, "Secretary"],
      ["Mechanic", "MAN", 26500, "END", 13250, 56, 28, "None"],
      ["Sales Executive", "INT", 21000, "END", 10500, 55, 28, "None"],
      ["Cleaner", "MAN", 10500, "END", 5250, 49, 25, "Cleaner"],
      ["Sales Apprentice", "INT", 5500, "END", 2750, 44, 22, "None"]
    ],
    candle_shop: [
      ["Chandler", "MAN", 4500, "INT", 2250, 42, 21, "None"],
      ["Trainer", "INT", 4500, "END", 2250, 42, 21, "Trainer"],
      ["Quality Control", "END", 3000, "INT", 1500, 39, 20, "Manager"],
      ["Bookkeeper", "END", 2500, "INT", 1250, 38, 19, "Secretary"],
      ["Salesperson", "END", 1500, "INT", 750, 34, 17, "None"],
      ["Cleaner", "MAN", 1000, "END", 500, 30, 15, "Cleaner"]
    ],
    clothing_store: [
      ["Line Manager", "INT", 6000, "END", 3000, 45, 23, "Trainer"],
      ["Store Manager", "END", 4000, "INT", 2000, 41, 21, "Manager"],
      ["Marketing Manager", "INT", 4000, "END", 2000, 41, 21, "Marketer"],
      ["Accountant", "END", 3000, "INT", 1500, 39, 20, "Secretary"],
      ["Security Guard", "MAN", 3000, "END", 1500, 39, 20, "None"],
      ["Salesperson", "INT", 2000, "END", 1000, 36, 18, "None"],
      ["Cashier", "END", 1500, "MAN", 750, 34, 17, "None"],
      ["Cleaner", "MAN", 1000, "END", 500, 30, 15, "Cleaner"],
      ["Sales Trainee", "INT", 500, "END", 250, 25, 13, "None"]
    ],
    cruise_line: [
      ["Captain", "INT", 154500, "END", 77250, 71, 36, "None"],
      ["First Officer", "INT", 105000, "END", 52500, 67, 34, "None"],
      ["Doctor", "INT", 103000, "END", 51500, 67, 34, "None"],
      ["Specialist", "INT", 90000, "END", 45000, 66, 33, "Trainer"],
      ["Bosun", "END", 74000, "INT", 37000, 65, 33, "Manager"],
      ["Marketer", "INT", 72000, "END", 36000, 64, 32, "Marketer"],
      ["Chef", "INT", 64500, "END", 32250, 64, 32, "None"],
      ["Engineer", "MAN", 54500, "INT", 27250, 62, 31, "None"],
      ["Receptionist", "END", 42000, "INT", 21000, 60, 30, "Secretary"],
      ["Steward", "END", 41500, "INT", 20750, 60, 30, "None"],
      ["Bartender", "END", 38500, "MAN", 19250, 59, 30, "None"],
      ["Deckhand", "MAN", 26000, "END", 13000, 56, 28, "Cleaner"],
      ["Ticket Agent", "END", 26000, "INT", 13000, 56, 28, "None"]
    ],
    cyber_cafe: [
      ["Teacher", "INT", 30000, "END", 15000, 57, 29, "Trainer"],
      ["Manager", "END", 20000, "INT", 10000, 54, 27, "Manager"],
      ["Marketer", "INT", 20000, "END", 10000, 54, 27, "Marketer"],
      ["Administrator", "INT", 20000, "END", 10000, 54, 27, "None"],
      ["Technician", "INT", 17500, "MAN", 8750, 53, 27, "None"],
      ["Receptionist", "END", 15000, "INT", 7500, 52, 26, "Secretary"],
      ["Cashier", "END", 10000, "INT", 5000, 49, 25, "None"],
      ["Cleaner", "MAN", 5000, "END", 2500, 43, 22, "Cleaner"]
    ],
    detective_agency: [
      ["Chief Investigator", "INT", 80000, "MAN", 40000, 65, 33, "None"],
      ["Client Liaison", "INT", 62000, "END", 31000, 63, 32, "None"],
      ["Intelligence Analyst", "INT", 58000, "END", 29000, 63, 32, "None"],
      ["Surveillance", "INT", 52000, "MAN", 26000, 62, 31, "None"],
      ["Private Investigator", "INT", 45500, "MAN", 22500, 61, 31, "None"],
      ["Trainee Investigator", "INT", 28000, "MAN", 14000, 57, 29, "None"],
      ["Secretary", "END", 25000, "MAN", 12500, 56, 28, "Secretary"]
    ],
    farm: [
      ["Consultant", "INT", 55500, "END", 27750, 62, 31, "Trainer"],
      ["Farm Manager", "END", 37000, "INT", 18500, 59, 30, "Manager"],
      ["Bookkeeper", "END", 28000, "INT", 14000, 57, 29, "Secretary"],
      ["Delivery Driver", "MAN", 23000, "END", 11500, 55, 28, "None"],
      ["Dairy Farmer", "MAN", 23000, "END", 11500, 55, 28, "None"],
      ["Herdsperson", "MAN", 18500, "END", 9250, 54, 27, "None"],
      ["Retailer", "INT", 18500, "END", 9250, 54, 27, "None"],
      ["Poultry Farmer", "MAN", 18500, "END", 9250, 54, 27, "None"],
      ["Harvester", "MAN", 14000, "END", 7000, 51, 26, "None"]
    ],
    firework_stand: [
      ["Pyrotechnician", "MAN", 3000, "INT", 1500, 39, 20, "None"],
      ["Trainer", "INT", 3000, "END", 1500, 39, 20, "Trainer"],
      ["Manager", "END", 2000, "INT", 1000, 36, 18, "Manager"],
      ["Advertising Manager", "INT", 2000, "END", 1000, 36, 18, "Marketer"],
      ["Bookkeeper", "END", 1500, "INT", 750, 34, 17, "Secretary"],
      ["Salesperson", "END", 1000, "INT", 500, 30, 15, "None"],
      ["Picker Packer", "MAN", 500, "END", 250, 25, 13, "None"]
    ],
    fitness_center: [
      ["Manager", "END", 62000, "INT", 31000, 63, 32, "Manager"],
      ["Marketer", "INT", 62000, "END", 31000, 63, 32, "Marketer"],
      ["Nutritionist", "INT", 54500, "MAN", 27250, 62, 31, "None"],
      ["Swimming Instructor", "END", 46500, "MAN", 23250, 61, 31, "None"],
      ["Human Resources", "END", 46500, "INT", 23250, 61, 31, "Secretary"],
      ["Fitness Instructor", "MAN", 46500, "END", 23250, 61, 31, "None"],
      ["Lifeguard", "END", 39000, "MAN", 19500, 60, 30, "None"],
      ["Personal Trainer", "MAN", 31000, "END", 15500, 58, 29, "None"],
      ["Cleaner", "MAN", 15500, "END", 7750, 52, 26, "Cleaner"],
      ["Receptionist", "END", 10000, "INT", 5000, 49, 25, "None"]
    ],
    flower_shop: [
      ["Manager", "END", 2000, "INT", 1000, 36, 18, "Manager"],
      ["Marketer", "INT", 2000, "END", 1000, 36, 18, "Marketer"],
      ["Accountant", "END", 1500, "INT", 750, 34, 17, "Secretary"],
      ["Florist", "END", 1000, "MAN", 500, 30, 15, "None"],
      ["Arranger", "INT", 1000, "MAN", 500, 30, 15, "None"],
      ["Apprentice", "END", 500, "MAN", 250, 25, 13, "None"],
      ["Cleaner", "MAN", 500, "END", 250, 25, 13, "Cleaner"]
    ],
    furniture_store: [
      ["Trainer", "INT", 19500, "END", 9750, 54, 27, "Trainer"],
      ["Manager", "END", 13000, "INT", 6500, 51, 26, "Manager"],
      ["Marketer", "INT", 13000, "END", 6500, 51, 26, "Marketer"],
      ["Receptionist", "END", 10000, "INT", 5000, 49, 25, "Secretary"],
      ["Delivery Driver", "MAN", 8000, "END", 4000, 47, 24, "None"],
      ["Sales Clerk", "END", 6500, "INT", 3250, 45, 23, "None"],
      ["Cleaner", "MAN", 3500, "END", 1750, 40, 20, "Cleaner"],
      ["Apprentice", "END", 1500, "INT", 750, 34, 17, "None"]
    ],
    game_shop: [
      ["Store Manager", "END", 6000, "INT", 3000, 45, 23, "Manager"],
      ["Marketer", "INT", 6000, "END", 3000, 45, 23, "Marketer"],
      ["Game Advisor", "INT", 4500, "END", 2250, 42, 21, "None"],
      ["Accountant", "END", 4500, "INT", 2250, 42, 21, "Secretary"],
      ["Clerk", "END", 3000, "MAN", 1500, 39, 20, "None"],
      ["Cleaner", "MAN", 1500, "END", 750, 34, 17, "Cleaner"]
    ],
    gas_station: [
      ["Trainer", "INT", 70500, "END", 35250, 64, 32, "Trainer"],
      ["Manager", "END", 60000, "INT", 30000, 63, 32, "Manager"],
      ["Marketer", "INT", 40000, "END", 20000, 60, 30, "Marketer"],
      ["Attendant", "END", 26000, "INT", 13000, 56, 28, "None"],
      ["Cleaner", "MAN", 17500, "END", 8750, 53, 27, "Cleaner"]
    ],
    gents_strip_club: [
      ["Security", "MAN", 29000, "END", 14500, 57, 29, "None"],
      ["Manager", "END", 29000, "INT", 14500, 57, 29, "Manager"],
      ["Photographer", "INT", 29000, "END", 14500, 57, 29, "Marketer"],
      ["Bookkeeper", "END", 22000, "INT", 11000, 55, 28, "Secretary"],
      ["Stripper", "END", 14500, "MAN", 7250, 52, 26, "None"],
      ["Cleaner", "MAN", 7500, "END", 3750, 46, 23, "Cleaner"]
    ],
    grocery_store: [
      ["Trainer", "INT", 18000, "END", 9000, 53, 27, "Trainer"],
      ["Manager", "END", 12000, "INT", 6000, 50, 25, "Manager"],
      ["Marketer", "INT", 12000, "END", 6000, 50, 25, "Marketer"],
      ["Accountant", "END", 9000, "INT", 4500, 48, 24, "Secretary"],
      ["Delivery Driver", "MAN", 7500, "END", 3750, 46, 23, "None"],
      ["Cashier", "END", 6000, "MAN", 3000, 45, 23, "None"],
      ["Stock Clerk", "MAN", 4500, "END", 2250, 42, 21, "None"],
      ["Cleaner", "MAN", 3000, "END", 1500, 39, 20, "Cleaner"],
      ["Cart Attendant", "MAN", 3000, "END", 1500, 39, 20, "None"]
    ],
    gun_shop: [
      ["Instructor", "INT", 22500, "END", 11250, 55, 28, "Trainer"],
      ["Gunsmith", "MAN", 15000, "INT", 7500, 52, 26, "None"],
      ["Manager", "END", 15000, "INT", 7500, 52, 26, "Manager"],
      ["Marketer", "INT", 15000, "END", 7500, 52, 26, "Marketer"],
      ["Bookkeeper", "END", 11500, "INT", 5750, 50, 25, "Secretary"],
      ["Clerk", "END", 7500, "MAN", 3750, 46, 23, "None"],
      ["Cleaner", "MAN", 4000, "END", 2000, 41, 21, "Cleaner"]
    ],
    hair_salon: [
      ["Trainer", "INT", 4500, "END", 2250, 42, 21, "Trainer"],
      ["Aesthetician", "INT", 4500, "END", 2250, 42, 21, "None"],
      ["Senior Stylist", "MAN", 3000, "END", 1500, 39, 20, "Manager"],
      ["Receptionist", "END", 2500, "INT", 1250, 38, 19, "Secretary"],
      ["Colorist", "MAN", 2000, "END", 1000, 36, 18, "None"],
      ["Stylist", "MAN", 1500, "END", 750, 34, 17, "None"],
      ["Nail Technician", "END", 1500, "MAN", 750, 34, 17, "None"],
      ["Shampooist", "MAN", 1000, "END", 500, 30, 15, "Cleaner"],
      ["Apprentice", "MAN", 500, "END", 250, 25, 13, "None"]
    ],
    ladies_strip_club: [
      ["Manager", "END", 33000, "INT", 16500, 58, 29, "Manager"],
      ["Photographer", "INT", 33000, "END", 16500, 58, 29, "Marketer"],
      ["Security", "MAN", 29000, "END", 14500, 57, 29, "None"],
      ["Bookkeeper", "END", 25000, "INT", 12500, 56, 28, "Secretary"],
      ["Male Stripper", "END", 14500, "MAN", 7250, 52, 26, "None"],
      ["Cleaner", "MAN", 8500, "END", 4250, 47, 24, "Cleaner"]
    ],
    law_firm: [
      ["Consultant", "INT", 33000, "END", 16500, 58, 29, "Trainer"],
      ["Marketer", "INT", 22000, "END", 11000, 55, 28, "Marketer"],
      ["Secretary", "END", 16500, "INT", 8250, 53, 27, "Secretary"],
      ["Attorney", "INT", 11000, "END", 5500, 49, 25, "None"],
      ["Cleaner", "MAN", 5500, "END", 2750, 44, 22, "Cleaner"],
      ["Assistant", "END", 5500, "INT", 2750, 44, 22, "None"]
    ],
    lingerie_store: [
      ["Human Resources", "INT", 13500, "END", 6750, 51, 26, "Trainer"],
      ["Store Manager", "END", 9000, "INT", 4500, 48, 24, "Manager"],
      ["Lingerie Model", "INT", 9000, "END", 4500, 48, 24, "Marketer"],
      ["Salesperson", "END", 4500, "INT", 2250, 42, 21, "None"],
      ["Cleaner", "MAN", 2500, "END", 1250, 38, 19, "Cleaner"],
      ["Trainee", "END", 1000, "INT", 500, 30, 15, "None"]
    ],
    logistics_management: [
      ["Procurement Manager", "INT", 140000, "END", 70000, 70, 35, "Marketer"],
      ["Supply Chain Manager", "INT", 125000, "END", 62500, 69, 35, "Manager"],
      ["Warehouse Manager", "INT", 115000, "END", 57500, 68, 34, "Cleaner"],
      ["Shift Manager", "INT", 90000, "END", 45000, 66, 33, "Secretary"],
      ["Transport Coordinator", "INT", 85000, "END", 42500, 66, 33, "None"],
      ["Forklift Operator", "END", 60000, "MAN", 30000, 63, 32, "None"],
      ["Driver", "END", 57500, "MAN", 28750, 63, 32, "None"],
      ["Lumper", "MAN", 45000, "END", 22500, 61, 31, "None"]
    ],
    meat_warehouse: [
      ["Supervisor", "INT", 37500, "END", 18750, 59, 30, "Trainer"],
      ["Quality Controller", "INT", 25000, "MAN", 12500, 56, 28, "None"],
      ["Manager", "END", 25000, "INT", 12500, 56, 28, "Manager"],
      ["Assistant", "END", 19000, "INT", 9500, 54, 27, "Secretary"],
      ["Butcher", "MAN", 12500, "END", 6250, 50, 25, "None"],
      ["Retailer", "INT", 12500, "END", 6250, 50, 25, "None"],
      ["Packer", "MAN", 9500, "END", 4750, 48, 24, "None"],
      ["Cleaner", "MAN", 6500, "END", 3250, 45, 23, "Cleaner"],
      ["Apprentice Butcher", "MAN", 3000, "END", 1500, 39, 20, "None"]
    ],
    mechanic_shop: [
      ["Trainer", "INT", 25500, "END", 12750, 56, 28, "Trainer"],
      ["Manager", "END", 17000, "INT", 8500, 53, 27, "Manager"],
      ["Receptionist", "END", 13000, "INT", 6500, 51, 26, "Secretary"],
      ["Technician", "MAN", 8500, "END", 4250, 47, 24, "None"],
      ["Cleaner", "MAN", 4500, "END", 2250, 42, 21, "Cleaner"],
      ["Apprentice Technician", "MAN", 2000, "END", 1000, 36, 18, "None"]
    ],
    mining_corporation: [
      ["Site Manager", "INT", 97000, "END", 48750, 67, 34, "Manager"],
      ["Safety Inspector", "INT", 95000, "MAN", 47500, 67, 34, "Cleaner"],
      ["Sales Executive", "INT", 83000, "END", 41500, 66, 33, "None"],
      ["Mine Engineer", "INT", 81000, "END", 40500, 65, 33, "None"],
      ["Production Foreman", "END", 79000, "MAN", 39500, 65, 33, "None"],
      ["Electrician", "END", 78000, "MAN", 39000, 65, 33, "None"],
      ["Secretary", "END", 78000, "INT", 39000, 65, 33, "Secretary"],
      ["Mill Operator", "MAN", 75000, "END", 37500, 65, 33, "None"]
    ],
    music_store: [
      ["Trainer", "INT", 10500, "END", 5250, 49, 25, "Trainer"],
      ["Musician", "INT", 9000, "MAN", 4500, 48, 24, "None"],
      ["Supervisor", "END", 7000, "INT", 3500, 46, 23, "Manager"],
      ["Bookkeeper", "END", 5500, "INT", 2750, 44, 22, "Secretary"],
      ["Sales Assistant", "END", 3500, "INT", 1750, 40, 20, "None"],
      ["Cleaner", "MAN", 2000, "END", 1000, 36, 18, "Cleaner"],
      ["Sales Apprentice", "END", 1000, "INT", 500, 30, 15, "None"]
    ],
    nightclub: [
      ["Trainer", "INT", 81000, "END", 40500, 65, 33, "Trainer"],
      ["Manager", "END", 54000, "INT", 27000, 62, 31, "Manager"],
      ["Promoter", "INT", 54000, "END", 27000, 62, 31, "Marketer"],
      ["Bouncer", "MAN", 48000, "END", 24000, 61, 31, "None"],
      ["Personal Assistant", "END", 40500, "INT", 20250, 60, 30, "Secretary"],
      ["Disk-jockey", "INT", 40500, "END", 20250, 60, 30, "None"],
      ["Bartender", "END", 27000, "MAN", 13500, 57, 29, "None"],
      ["Barback", "END", 20500, "MAN", 10250, 54, 27, "None"],
      ["Cleaner", "MAN", 13500, "END", 6750, 51, 26, "Cleaner"]
    ],
    oil_rig: [
      ["Inspector", "INT", 225000, "END", 112500, 74, 37, "Trainer"],
      ["Driller", "MAN", 150000, "INT", 75000, 70, 35, "None"],
      ["Sales Executive", "INT", 131500, "END", 65750, 69, 35, "None"],
      ["Secretary", "END", 112500, "INT", 56250, 68, 34, "Secretary"],
      ["Motor Hand", "MAN", 112500, "INT", 56250, 68, 34, "None"],
      ["Derrick Hand", "MAN", 94000, "END", 47000, 67, 34, "None"],
      ["Roughneck", "MAN", 75000, "END", 37500, 65, 33, "Cleaner"]
    ],
    private_security_firm: [
      ["Chief Strategist", "INT", 165000, "END", 82500, 71, 35, "None"],
      ["Defence Consultant", "INT", 135000, "END", 67500, 70, 35, "Trainer"],
      ["Team Leader", "MAN", 110000, "END", 55000, 68, 35, "Manager"],
      ["Medic", "INT", 90000, "END", 45000, 66, 33, "None"],
      ["Disposal Engineer", "INT", 85000, "END", 42500, 66, 33, "None"],
      ["Comms Engineer", "INT", 85000, "END", 42500, 66, 33, "None"],
      ["Spokesperson", "INT", 80000, "END", 40000, 65, 33, "Marketer"],
      ["Reconnaissance", "MAN", 80000, "INT", 40000, 65, 33, "None"],
      ["Armourer", "END", 80000, "MAN", 40000, 65, 33, "None"],
      ["Security Contractor", "MAN", 70000, "END", 35000, 64, 32, "None"],
      ["Company Liaison", "INT", 57500, "END", 115000, 34, 68, "Secretary"]
    ],
    property_broker: [
      ["Broker Support", "INT", 4500, "END", 2250, 42, 21, "Trainer"],
      ["Valuation Specialist", "INT", 3000, "END", 1500, 39, 20, "None"],
      ["Team Manager", "END", 3000, "INT", 1500, 39, 20, "Manager"],
      ["Graphic Designer", "INT", 3000, "END", 1500, 39, 20, "Marketer"],
      ["Receptionist", "END", 2500, "INT", 1250, 38, 19, "Secretary"],
      ["Property Broker", "END", 1500, "INT", 750, 34, 17, "None"],
      ["Cleaner", "MAN", 1000, "END", 500, 30, 15, "Cleaner"],
      ["Associate Broker", "END", 500, "INT", 250, 25, 13, "None"]
    ],
    pub: [
      ["Trainer", "INT", 9000, "END", 4500, 48, 24, "Trainer"],
      ["Bouncer", "MAN", 6000, "END", 3000, 45, 23, "None"],
      ["Manager", "END", 6000, "INT", 3000, 45, 23, "Manager"],
      ["Promoter", "INT", 6000, "END", 3000, 45, 23, "Marketer"],
      ["Bookkeeper", "END", 4500, "INT", 2250, 42, 21, "Secretary"],
      ["Bartender", "END", 3000, "MAN", 1500, 39, 20, "None"],
      ["Waiter", "END", 3000, "MAN", 1500, 39, 20, "None"],
      ["Cleaner", "MAN", 1500, "END", 750, 34, 17, "Cleaner"]
    ],
    restaurant: [
      ["Head Chef", "END", 5000, "INT", 2500, 43, 22, "Manager"],
      ["Sous Chef", "INT", 4000, "END", 2000, 41, 21, "Trainer"],
      ["Head Waiter", "END", 4000, "INT", 2000, 41, 21, "Secretary"],
      ["Chef", "INT", 3000, "MAN", 1500, 39, 20, "None"],
      ["Waiter", "END", 2500, "MAN", 1250, 38, 19, "None"],
      ["Line Cook", "INT", 2500, "MAN", 1250, 38, 19, "None"],
      ["Kitchen Assistant", "MAN", 1500, "END", 750, 34, 17, "Cleaner"],
      ["Apprentice Chef", "INT", 1500, "MAN", 750, 34, 17, "None"],
      ["Dishwasher", "MAN", 1500, "END", 750, 34, 17, "None"]
    ],
    software_corporation: [
      ["Consultant", "INT", 72000, "END", 36000, 64, 32, "Trainer"],
      ["Lead Developer", "END", 48000, "INT", 24000, 61, 31, "Manager"],
      ["Marketer", "INT", 48000, "END", 24000, 61, 31, "Marketer"],
      ["Analyst", "END", 36000, "INT", 18000, 59, 30, "Secretary"],
      ["Developer", "INT", 24000, "END", 12000, 56, 28, "None"],
      ["Graphic Designer", "INT", 18000, "END", 9000, 53, 27, "None"],
      ["Tester", "INT", 12000, "END", 6000, 50, 25, "None"],
      ["Cleaner", "MAN", 12000, "END", 6000, 50, 25, "Cleaner"],
      ["Apprentice", "INT", 6000, "END", 3000, 45, 23, "None"]
    ],
    sweet_shop: [
      ["Manager", "END", 4000, "INT", 2000, 41, 21, "Manager"],
      ["Marketer", "INT", 4000, "END", 2000, 41, 21, "Marketer"],
      ["Bookkeeper", "END", 3000, "INT", 1500, 39, 20, "Secretary"],
      ["Confectionist", "INT", 2500, "END", 1250, 38, 19, "None"],
      ["Clerk", "END", 2000, "MAN", 1000, 36, 18, "None"],
      ["Packager", "END", 1500, "MAN", 750, 34, 17, "None"],
      ["Cleaner", "MAN", 1000, "END", 500, 30, 15, "Cleaner"]
    ],
    television_network: [
      ["Attorney", "INT", 132000, "END", 66000, 69, 35, "None"],
      ["Marketer", "INT", 132000, "END", 66000, 69, 35, "Marketer"],
      ["Anchor", "INT", 132000, "END", 66000, 69, 35, "None"],
      ["Writer", "INT", 115500, "END", 57750, 68, 34, "None"],
      ["Producer", "INT", 99000, "END", 49500, 67, 34, "None"],
      ["Secretary", "END", 99000, "INT", 49500, 67, 34, "Secretary"],
      ["Reporter", "INT", 82500, "END", 41250, 66, 33, "None"],
      ["Programmer", "INT", 66000, "END", 33000, 64, 32, "None"],
      ["Camera Operator", "INT", 49500, "MAN", 24750, 61, 31, "None"],
      ["Sales Executive", "END", 49500, "INT", 24750, 61, 31, "None"],
      ["Cleaner", "MAN", 33000, "END", 16500, 58, 29, "Cleaner"],
      ["Stagehand", "MAN", 33000, "END", 16500, 58, 29, "None"]
    ],
    theater: [
      ["Manager", "END", 80000, "INT", 40000, 65, 33, "Manager"],
      ["Marketing Manager", "INT", 80000, "END", 40000, 65, 33, "Marketer"],
      ["Technician", "MAN", 60000, "INT", 30000, 63, 32, "None"],
      ["Accountant", "END", 60000, "INT", 30000, 63, 32, "Secretary"],
      ["Programmer", "INT", 50000, "END", 25000, 62, 31, "None"],
      ["Ticketing Agent", "END", 20000, "INT", 10000, 54, 27, "None"],
      ["Janitor", "MAN", 20000, "END", 10000, 54, 27, "Cleaner"],
      ["Usher", "END", 20000, "MAN", 10000, 54, 27, "None"]
    ],
    toy_shop: [
      ["Training Advisor", "INT", 15000, "END", 7500, 52, 26, "Trainer"],
      ["Store Manager", "END", 10000, "INT", 5000, 49, 25, "Manager"],
      ["Marketing Executive", "INT", 10000, "END", 5000, 49, 25, "Marketer"],
      ["Office Clerk", "END", 7500, "INT", 3750, 46, 23, "Secretary"],
      ["Sales Assistant", "END", 5000, "MAN", 2500, 43, 22, "None"],
      ["Stock Clerk", "MAN", 4000, "END", 2000, 41, 21, "None"],
      ["Cleaner", "MAN", 2500, "END", 1250, 38, 19, "Cleaner"]
    ],
    zoo: [
      ["Consultant", "INT", 174000, "END", 87000, 72, 36, "Trainer"],
      ["Manager", "END", 116000, "INT", 58000, 68, 34, "Manager"],
      ["Photographer", "INT", 116000, "END", 58000, 68, 34, "Marketer"],
      ["Veterinarian", "INT", 116000, "MAN", 58000, 68, 34, "None"],
      ["Bookkeeper", "END", 87000, "INT", 43500, 66, 33, "Secretary"],
      ["Animal Trainer", "INT", 72500, "MAN", 36250, 65, 33, "None"],
      ["Zoo Keeper", "MAN", 58000, "END", 29000, 63, 32, "Cleaner"],
      ["Aquarist", "END", 58000, "INT", 29000, 63, 32, "None"],
      ["Cashier", "END", 29000, "INT", 14500, 57, 29, "None"],
      ["Intern", "MAN", 14500, "END", 7250, 52, 26, "None"]
    ]
  };

  /* Torn: the secondary stat is half the primary. The three rows the wiki
     prints differently are stored as printed and listed here. */
  var SECONDARY_EXCEPTIONS = {
    detective_agency: { "Private Investigator": 22500 },
    mining_corporation: { "Site Manager": 48750 },
    private_security_firm: { "Company Liaison": 115000 }
  };

  /* The five job specials a company opens at 1 / 3 / 5 / 7 / 10 stars. A null
     cost is a Passive: no points, and it stays after the player leaves. */
  var SPECIAL_ROWS = {
    adult_novelties: [
      [1, "Blackmail", 1, "Money"],
      [3, "Voyeur", 20, "An Erotic DVD"],
      [5, "Party Supplies", 500, "A pack of Trojans"],
      [7, "Bondage", null, "25% enemy speed reduction"],
      [10, "Indecent", null, "100% bonus to Erotic DVDs"]
    ],
    amusement_park: [
      [1, "Dauntless", 1, "+2 nerve"],
      [3, "Free Ride", 10, "250 happiness for the target"],
      [5, "Unflinching", null, "10 maximum nerve"],
      [7, "Adrenaline Rush", null, "25% epinephrine effect and duration"],
      [10, "Thrill Seeker", null, "10% crime exp and skill gain"]
    ],
    car_dealership: [
      [1, "Test Drive", 5, "A racing point"],
      [3, "Discount parts", null, "75% cost discount on car parts"],
      [5, "Salesman", null, "Waive the anonymous item market listing fee"],
      [7, "Two-Faced", null, "15% fraud crime exp and skill gain"],
      [10, "Getaway car", null, "The escape button is always enabled"]
    ],
    candle_shop: [
      [1, "Warming Therapy", 1, "50 happiness"],
      [3, "Illumination", null, "+50% awareness"],
      [5, "Calming Therapy", 1, "2 nerve"],
      [7, "Reinvigorating Therapy", 1, "5 energy"],
      [10, "Meditation", 250, "View someone's true level if they are level holding"]
    ],
    clothing_store: [
      [1, "Fashion Show", 1, "Experience"],
      [3, "Nine to five", 10, "100 endurance"],
      [5, "Activewear", null, "+25% passive dexterity"],
      [7, "Secret pockets", null, "+75% mug protection"],
      [10, "Tailoring", null, "+20% armor bonus"]
    ],
    cruise_line: [
      [3, "Portage", null, "2 extra travel items"],
      [5, "R&R", 1, "Drug addiction reduction"],
      [7, "Destination Report", 1, "View stock analysis of all items in a chosen country"],
      [10, "Freight", null, "3 extra travel items"]
    ],
    cyber_cafe: [
      [1, "Ub3rg33k", null, "50% virus coding time reduction"],
      [3, "Clone Data", 25, "A virus"],
      [5, "Proxy Hacking", 25, "Cancel a target's virus programming"],
      [7, "IP Tracing", 25, "View the list of anonymous bounties"],
      [10, "Financial Phishing", 25, "View details of someone's investment account"]
    ],
    detective_agency: [
      [1, "References", 2, "View someone's employment and faction history"],
      [3, "Deputized", null, "Arrest those who meet the threshold after defeat"],
      [5, "Friend or Foe", 100, "See who friended or blacklisted you"],
      [7, "Watchlist", 50, "Extend a target's flight time by 1:30 to 2:00 hours"],
      [10, "Most Wanted", 25, "View the people with the highest wanted rewards"]
    ],
    farm: [
      [1, "Fulfillment", 1, "50 happiness"],
      [3, "Animal Instinct", null, "25% hunting reward"],
      [5, "Special K", 5, "Ketamine"],
      [7, "Fertilizer", 100, "A Small Explosive Device"],
      [10, "Early Riser", 1, "7 energy"]
    ],
    firework_stand: [
      [1, "Audaciousness", 1, "+2 nerve"],
      [3, "Illumination", null, "+50% awareness"],
      [5, "Pyromania", null, "+25% flamethrower damage and +10 flamethrower accuracy"],
      [7, "Explosives Expert", 5, "Random bomb parts (temporarily unavailable)"],
      [10, "Inferno", 25, "Random incendiary ammunition for the equipped weapon"]
    ],
    fitness_center: [
      [1, "Healthy Mind", 1, "30 minute education time reduction"],
      [3, "Goal Oriented", null, "50% less happiness lost in the gym"],
      [5, "Roid Rage", 1, "Strength"],
      [7, "Athlete", null, "3% life regeneration per tick"],
      [10, "Training Regime", null, "3% gym gains"]
    ],
    flower_shop: [
      [1, "Rare Import", 3, "A special flower"],
      [3, "Cultivation", null, "25% illegal production success and gain (temporarily unavailable)"],
      [5, "Herbal Cleansing", 1, "Drug addiction reduction"],
      [7, "Over Capacity", null, "Buy 5 extra special flowers abroad"],
      [10, "Floral Contacts", 1, "View stock analysis of flowers in all countries"]
    ],
    furniture_store: [
      [1, "Coffee Break", 1, "3 energy"],
      [3, "Heavy Lifting", 1, "Strength"],
      [5, "Removal", null, "15% theft crime exp and skill gain"],
      [7, "Beefcake", null, "25% passive strength"],
      [10, "Brute Force", null, "100% fist and kick damage"]
    ],
    game_shop: [
      [1, "Ub3rg33k", null, "50% virus coding time reduction"],
      [3, "Early Release", 100, "Money"],
      [5, "Gamer", null, "100% console happiness"],
      [7, "Power Levelling", 10, "View progress to the next level"],
      [10, "Overpowered", 1, "1 nerve, 5 energy and 50 happiness"]
    ],
    gas_station: [
      [1, "Molotov Cocktail", 3, "+1 molotov cocktail"],
      [3, "Fueled", null, "+25% speed"],
      [5, "Cauterize", null, "20% health regeneration, 10% chance a turn"],
      [7, "Fireproof", null, "50% less burning damage taken"],
      [10, "Blaze of Glory", null, "50% more burning damage dealt"]
    ],
    gents_strip_club: [
      [1, "Happy Ending", 1, "+50 happiness"],
      [3, "Dancer's Flair", null, "+25% passive dexterity"],
      [5, "Supple", null, "+50% tyrosine effect and duration"],
      [7, "Pilates", null, "+10% dexterity gym gains"],
      [10, "No Touching", null, "1 in 4 chance to dodge a melee attack"]
    ],
    grocery_store: [
      [1, "Bagged Down", 2, "A bag of candy"],
      [3, "Fast Metabolism", null, "10% consumable cooldown"],
      [5, "Bottled Up", 5, "A bottle of alcohol"],
      [7, "Absorption", null, "10% consumable boost"],
      [10, "Canned in", 12, "A can of premium energy drink"]
    ],
    gun_shop: [
      [1, "Sales Discount", null, "20% discount on standard ammo"],
      [3, "Surplus", 15, "Random special ammunition for the equipped weapon"],
      [5, "Skilled Analysis", null, "Target equipment and ammo is always visible"],
      [7, "Bandoleer", null, "1 extra clip for guns during attacks"],
      [10, "Firearms Expert", null, "10% primary and secondary weapon damage"]
    ],
    hair_salon: [
      [1, "Debate", 1, "Experience"],
      [3, "Gossip", 10, "View someone's money on hand"],
      [5, "Rumors", null, "Reduced enemy stealth"],
      [7, "Cutting corners", 1, "30 minute education time reduction"],
      [10, "Sweeney's Revenge", null, "20% slashing weapon damage"]
    ],
    ladies_strip_club: [
      [1, "Hot Flush", 1, "+50 happiness"],
      [3, "Hench", null, "+25% passive defense"],
      [5, "Hormonal", null, "+50% serotonin effect and duration"],
      [7, "Boxercise", null, "+10% defense gym gains"],
      [10, "Hardbody", null, "30% melee damage mitigation"]
    ],
    law_firm: [
      [1, "Bail Bondsman", null, "50% less bail cost"],
      [3, "Background Check", 10, "View someone's stats"],
      [5, "Closing Argument", null, "Bust more people at once"],
      [7, "Loophole", null, "20% organised crime skill"],
      [10, "Educated Decisions", null, "View the success chance of a bust"]
    ],
    lingerie_store: [
      [1, "Nine to Five", 10, "100 endurance"],
      [3, "Concealment", null, "2 extra travel items"],
      [5, "Born Free", null, "+50% speed and dexterity without armor"],
      [7, "Simp", null, "Waive all property upkeep and staff costs"],
      [10, "Sex Appeal", null, "Free business class travel"]
    ],
    logistics_management: [
      [1, "Efficiency", 1, "Speed"],
      [3, "Organized", null, "Open mission contracts rise from 3 to 5"],
      [5, "Repatriated", null, "Travel back to Torn from abroad while in hospital"],
      [7, "Contraband", 50, "A large quantity of a foreign item"],
      [10, "Logistics Report", 250, "A targeted company productivity boost"]
    ],
    meat_warehouse: [
      [1, "Blood Thirst", 1, "+2 nerve"],
      [3, "Blood Splatter", null, "50% reduction in crime penalty"],
      [5, "Carnage", null, "10 maximum nerve"],
      [7, "Huntsman", null, "25% hunting skill gain"],
      [10, "Vampiric", null, "3% life regeneration per tick"]
    ],
    mechanic_shop: [
      [1, "Machinist", 5, "A racing point"],
      [3, "Discount Parts", null, "75% cost discount on car parts"],
      [5, "Junkyard Dog", 10, "A random car"],
      [7, "Refurbish", null, "Lose no car parts after a crash"],
      [10, "Driver", null, "50% driving skill gain"]
    ],
    mining_corporation: [
      [1, "Mining Boom", 20, "Random excavation equipment"],
      [3, "Thirsty Work", null, "30% alcohol cooldown reduction"],
      [5, "Rock Salt", 1, "Defense"],
      [7, "Essential Salts", null, "10% maximum life"],
      [10, "Preserved Meat", 25, "Boost current life to 150% of maximum"]
    ],
    music_store: [
      [1, "Ambience", 1, "50 happiness"],
      [3, "Well Tuned", null, "30% more gym experience"],
      [5, "High-fidelity", null, "Reduced enemy stealth"],
      [7, "Deafened", 10, "Maximum stealth"],
      [10, "The Score", null, "+15% passive on all stats"]
    ],
    nightclub: [
      [1, "Criminal Connections", 1, "Experience"],
      [3, "Target Market", null, "+15% illicit service exp and skill gain"],
      [5, "Suppression", 1, "Drug addiction reduction"],
      [7, "Tolerance", null, "50% less chance of a drug overdose"],
      [10, "Restraint", null, "Education is unaffected by drug addiction"]
    ],
    oil_rig: [
      [1, "Danger Money", 1, "Money"],
      [3, "Embargo", 50, "Halve a target's happiness"],
      [5, "Oil Mogul", 3, "Reduce bank investment time by 1 hour"],
      [7, "Tax Haven", null, "10% more Cayman Islands interest"],
      [10, "Fat Cat", null, "50% more investment banking limit"]
    ],
    private_security_firm: [
      [1, "Off the Grid", 20, "72 hour bounty protection"],
      [3, "Tactical Breach", null, "+50% flash grenade intensity"],
      [5, "Open Arsenal", 75, "A primary or secondary weapon"],
      [7, "Regulation", null, "25% more full set armor mitigation"],
      [10, "Mercenary", 1, "3 mission credits"]
    ],
    property_broker: [
      [1, "Commission", 1, "Money"],
      [3, "Job Satisfaction", 1, "50 happiness"],
      [5, "Vendor", null, "Waive the anonymous item market listing fee"],
      [7, "Insider Trading", 150, "A random property up to a Castle"],
      [10, "Interior Connections", null, "10% less property upgrade cost"]
    ],
    pub: [
      [1, "Pub Lunch", 1, "3 energy"],
      [3, "Drunken Master", null, "10% melee weapon damage"],
      [5, "Liquid Courage", 25, "Refill the nerve bar"],
      [7, "Lightweight", null, "50% more bottle of alcohol boost"],
      [10, "Buzzed", null, "+15 maximum nerve"]
    ],
    restaurant: [
      [1, "Free Meals", 1, "3 energy"],
      [3, "Butcher", null, "10% melee weapon damage"],
      [5, "Flambayed", 50, "A flamethrower"],
      [7, "Healthy Diet", null, "2% life regeneration per tick"],
      [10, "Professional Metabolism", null, "25% consumable cooldown reduction"]
    ],
    software_corporation: [
      [1, "Ub3rg33k", null, "50% virus coding time reduction"],
      [3, "Proxy Hacking", 25, "Cancel a target's virus programming"],
      [5, "Intricate Hack", 250, "Steal 1 to 3% of a company's funds"],
      [7, "Hack the Planet", null, "15% cybercrime success and skill gain"],
      [10, "Corporate Espionage", 50, "View a company's financial details"]
    ],
    sweet_shop: [
      [1, "Sweet Tooth", 1, "50 happiness"],
      [3, "Sugar Rush", 2, "A bag of candy"],
      [5, "Gluttony", 10, "1,000 happiness"],
      [7, "Energy Rush", 15, "A can of premium energy drink"],
      [10, "Voracious", 30, "4,500 happiness"]
    ],
    television_network: [
      [1, "Propaganda", 5, "1 faction respect"],
      [3, "Scoop", null, "50% less newspaper advertising cost"],
      [5, "Inside Story", 15, "View someone's stats and money"],
      [7, "Bad Publicity", null, "25% more extortion success and skill gain (temporarily unavailable)"],
      [10, "Press Pass", 25, "Special privileges"]
    ],
    theater: [
      [1, "Stagecraft", 1, "Experience"],
      [3, "Dramatics", 10, "Maximum stealth"],
      [5, "Masked", null, "Cannot be targeted by spies"],
      [7, "Twinlike", null, "15% counterfeiting crime exp and skill gain"],
      [10, "Disguised", null, "Hidden travel status and destination"]
    ],
    toy_shop: [
      [1, "Memory Lane", 1, "50 happiness"],
      [3, "Jumble Sale", 3, "A special plushie"],
      [5, "Gamer", null, "100% console happiness"],
      [7, "Over Capacity", null, "Bring back 5 more plushies from abroad"],
      [10, "Toy Importer", 1, "View stock analysis of plushies in all countries"]
    ],
    zoo: [
      [1, "Fulfillment", 1, "50 happiness"],
      [3, "Animal Instinct", null, "25% hunting reward"],
      [5, "Special K", 5, "Ketamine"],
      [7, "Eye of the Tiger", null, "70% awareness"],
      [10, "Seasoned Poacher", null, "+3.00 accuracy"]
    ]
  };

  /* Torn: an energy special is capped at 100 points a day, by company and
     star. */
  var ENERGY_SPECIALS = {
    candle_shop: [7], farm: [10], furniture_store: [1], game_shop: [10],
    pub: [1], restaurant: [1]
  };

  /* The twelve company pages that print no Warehouse Upgrades table. Their
     stock table is there; the items read "Cannot be ordered" or "N/A". */
  var NO_WAREHOUSE_UPGRADES = [
    "amusement_park", "cruise_line", "detective_agency", "fitness_center",
    "hair_salon", "law_firm", "logistics_management", "nightclub",
    "private_security_firm", "property_broker", "pub", "television_network"
  ];

  /* Torn: the six size stages of each company, as its own page prints them: the
     employees the company may hold after that stage. The first row is the
     startup size, which is COMPANY_TYPES[id].size; the six numbers here are the
     stages after it, in order. The pages skip a number in places (Clothing
     Store 8 to 10, Cruise Line 7 to 9, Farm 8 to 10, Software Corporation 8 to
     10, Oil Rig steps by 3), and they are copied as printed. */
  var SIZE_LADDER = {
    adult_novelties: [5, 6, 7, 8, 9, 10],
    amusement_park: [10, 12, 14, 16, 18, 20],
    candle_shop: [5, 6, 7, 8, 9, 10],
    car_dealership: [5, 6, 7, 8, 9, 10],
    clothing_store: [6, 7, 8, 10, 11, 12],
    cruise_line: [7, 9, 10, 12, 13, 15],
    cyber_cafe: [5, 6, 7, 8, 9, 10],
    detective_agency: [5, 6, 7, 8, 9, 10],
    farm: [6, 7, 8, 10, 11, 12],
    firework_stand: [5, 6, 7, 8, 9, 10],
    fitness_center: [10, 12, 14, 16, 18, 20],
    flower_shop: [5, 6, 7, 8, 9, 10],
    furniture_store: [5, 6, 7, 8, 9, 10],
    game_shop: [5, 6, 7, 8, 9, 10],
    gas_station: [5, 6, 7, 8, 9, 10],
    gents_strip_club: [5, 6, 7, 8, 9, 10],
    grocery_store: [6, 7, 8, 10, 11, 12],
    gun_shop: [5, 6, 7, 8, 9, 10],
    hair_salon: [5, 6, 7, 8, 9, 10],
    ladies_strip_club: [5, 6, 7, 8, 9, 10],
    law_firm: [5, 6, 7, 8, 9, 10],
    lingerie_store: [5, 6, 7, 8, 9, 10],
    logistics_management: [7, 9, 10, 12, 13, 15],
    meat_warehouse: [6, 7, 8, 10, 11, 12],
    mechanic_shop: [5, 6, 7, 8, 9, 10],
    mining_corporation: [10, 12, 14, 16, 18, 20],
    music_store: [5, 6, 7, 8, 9, 10],
    nightclub: [6, 7, 8, 10, 11, 12],
    oil_rig: [15, 18, 21, 24, 27, 30],
    private_security_firm: [7, 9, 10, 12, 13, 15],
    property_broker: [5, 6, 7, 8, 9, 10],
    pub: [5, 6, 7, 8, 9, 10],
    restaurant: [5, 6, 7, 8, 9, 10],
    software_corporation: [6, 7, 8, 10, 11, 12],
    sweet_shop: [5, 6, 7, 8, 9, 10],
    television_network: [10, 12, 14, 16, 18, 20],
    theater: [7, 9, 10, 12, 13, 15],
    toy_shop: [6, 7, 8, 10, 11, 12],
    zoo: [7, 9, 10, 12, 13, 15]
  };

  /* Torn: six stages of each upgrade, priced off the purchase price. */
  var UPGRADE_STEPS = 6;
  var UPGRADE_SHARE = { size: 0.10, staff: 0.025, store: 0.05 };
  var WAGE_CAP = 25000000;
  var DAILY_POINTS_CAP = 100;
  /* Ours: a new hire cannot train or use a special for the first 72 hours. */
  var HIRE_LOCK = 72 * util.HOUR;
  /* Ours: the environment can cut income to two thirds, a company serves five
     customers a day for each employee, and advertising is capped at 40 per cent
     for the leader of the type, 0.5 less for each place below it. The three
     courses lift the cap by a point each. */
  var ENV_FLOOR = 0.67;
  var SERVE_PER_EMPLOYEE = 5;
  var AD_CAP = 40;
  var AD_STEP = 0.5;
  var AD_COURSES = { bus2400: 1, law2100: 1, tgp: 1 };
  /* The three dials the staff can lift. */
  var DIAL_SPECIALS = { cleaner: true, manager: true, marketer: true };

  /* Build the two tables: the ranks sorted down by the primary requirement,
     and the specials as rows with a passive flag. */
  var POSITIONS = {};
  var COMPANY_SPECIALS = {};
  (function () {
    var id, i, rows, out;
    for (id in POSITION_ROWS) {
      if (!Object.prototype.hasOwnProperty.call(POSITION_ROWS, id)) continue;
      rows = POSITION_ROWS[id];
      out = [];
      for (i = 0; i < rows.length; i++) {
        out.push({
          name: rows[i][0],
          primary: rows[i][1], reqPrimary: rows[i][2],
          secondary: rows[i][3], reqSecondary: rows[i][4],
          gainPrimary: rows[i][5], gainSecondary: rows[i][6],
          special: rows[i][7]
        });
      }
      out.sort(function (a, b) { return b.reqPrimary - a.reqPrimary; });
      POSITIONS[id] = out;
    }
    for (id in SPECIAL_ROWS) {
      if (!Object.prototype.hasOwnProperty.call(SPECIAL_ROWS, id)) continue;
      rows = SPECIAL_ROWS[id];
      out = [];
      for (i = 0; i < rows.length; i++) {
        out.push({
          company: id, stars: rows[i][0], name: rows[i][1],
          cost: rows[i][2], passive: rows[i][2] == null, effect: rows[i][3]
        });
      }
      COMPANY_SPECIALS[id] = out;
    }
  })();

  var STAR_MAX = 10;
  /* Ours: the gross profit a company needs in a week for each star. */
  var STAR_STEPS = [5000, 15000, 40000, 90000, 200000, 400000, 750000, 1300000, 2200000, 3500000];
  /* Ours: a type needs this many companies before its ranking says anything. */
  var STANDING_SIZE = 6;
  /* Ours: the top and the bottom of the standing that move a star. */
  var STANDING_MOVE = 3;
  /* Ours: each step of lifetime gross revenue lifts the star cap by one. */
  var CAP_STEP = 250000;
  /* Torn: the company day, and the Sunday review, turn at about 18:00 TCT. */
  var REPORT_HOUR = 18;
  var TRAIN_CAP = 20;
  var TRAIN_PRIMARY = 50;
  var TRAIN_SECONDARY = 25;
  var SETTLED_PER_DAY = 1;
  var SETTLED_MAX = 10;

  /* Torn: the director's daily working stats, by star. Zero stars gives none. */
  var DIRECTOR_STATS = [0, 5, 10, 20, 35, 50];

  /* Torn: two business courses lift a company's effectiveness, 5 and 7. */
  var DIRECTOR_COURSES = { bus2300: 5, bus2600: 7 };

  function companyType(id) {
    for (var i = 0; i < COMPANY_TYPES.length; i++) if (COMPANY_TYPES[i].id === id) return COMPANY_TYPES[i];
    return null;
  }

  function positionsOf(id) { return POSITIONS[id] || []; }

  function positionNamed(id, name) {
    var rows = positionsOf(id), i;
    for (i = 0; i < rows.length; i++) if (rows[i].name === name) return rows[i];
    return null;
  }

  function specialsOf(id) { return COMPANY_SPECIALS[id] || []; }

  function specialAt(id, stars) {
    var rows = specialsOf(id), i;
    for (i = 0; i < rows.length; i++) if (rows[i].stars === stars) return rows[i];
    return null;
  }

  function isEnergySpecial(id, stars) {
    var list = ENERGY_SPECIALS[id] || [];
    for (var i = 0; i < list.length; i++) if (list[i] === stars) return true;
    return false;
  }

  /* Every company page prints a stock table. On twelve of them every item
     reads "Cannot be ordered" or "N/A", so the table is there and the company
     cannot order that stock; nothing about the table is missing. */
  function hasStockTable(id) { return !!companyType(id); }

  /* Twelve pages print no Warehouse Upgrades table. */
  function hasWarehouseUpgrades(id) { return NO_WAREHOUSE_UPGRADES.indexOf(id) === -1; }

  /* The employees the company may hold after each size stage, as its page
     prints them. Stage 0 is the startup size. */
  function sizeLadder(id) { return (SIZE_LADDER[id] || []).slice(); }

  /* Torn: stage k of an upgrade costs its share of the purchase price, times k.
     The twelve pages with no warehouse table have no warehouse price. */
  function upgradePrice(companyId, kind, stage) {
    var t = companyType(companyId);
    var share = UPGRADE_SHARE[kind];
    if (!t || !share) return null;
    if (kind === "store" && !hasWarehouseUpgrades(companyId)) return null;
    var k = Math.floor(stage || 0);
    if (k < 1 || k > UPGRADE_STEPS) return null;
    return Math.round(t.cost * share * k);
  }

  /* The stages a company has bought so far, one counter per kind. */
  function stagesOf(company) {
    company.upgrades = company.upgrades || {};
    if (typeof company.upgrades.size !== "number") company.upgrades.size = 0;
    if (typeof company.upgrades.staff !== "number") company.upgrades.staff = 0;
    if (typeof company.upgrades.store !== "number") company.upgrades.store = 0;
    return company.upgrades;
  }

  function employeesAllowed(company) {
    var t = companyType(company.type);
    if (!t) return 0;
    var stage = stagesOf(company).size;
    if (!stage) return t.size;
    return (SIZE_LADDER[company.type] || [])[stage - 1] || t.size;
  }

  /* The next stage of one upgrade, paid out of the company balance. */
  function buyUpgrade(s, kind) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (!UPGRADE_SHARE[kind]) throw new util.Fail("That is not an upgrade.");
    if (kind === "store" && !hasWarehouseUpgrades(c.type)) {
      throw new util.Fail("That company page prints no warehouse upgrades.");
    }
    var up = stagesOf(c);
    var stage = up[kind] + 1;
    if (stage > UPGRADE_STEPS) throw new util.Fail("That upgrade is already at its last stage.");
    var price = upgradePrice(c.type, kind, stage);
    if (price == null) throw new util.Fail("That upgrade is not sold for this company.");
    if ((c.balance || 0) < price) {
      throw new util.Fail("The company balance cannot cover " + util.money(price) + ".");
    }
    /* Torn: the warehouse upgrades sit behind the BUS3130 course. */
    if (kind === "store" && (s.player.courses || []).indexOf("bus3130") < 0) {
      throw new util.Fail("The warehouse upgrades need the BUS3130 course first.");
    }
    c.balance -= price;
    c.upgradesPaid = (c.upgradesPaid || 0) + price;
    up[kind] = stage;
    return {
      ok: true, kind: kind, stage: stage, price: price, balance: c.balance,
      employees: employeesAllowed(c)
    };
  }

  /* Torn: a wage tops out at 25,000,000. */
  function wageCap() { return WAGE_CAP; }
  function clampWage(v) { return util.clamp(Math.floor(v || 0), 0, WAGE_CAP); }

  function setWage(s, employeeId, wage) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var emps = c.employees || [], emp = null, i;
    for (i = 0; i < emps.length; i++) if (emps[i].id === employeeId) emp = emps[i];
    if (!emp) throw new util.Fail("That employee is not on your staff.");
    emp.wage = clampWage(wage);
    return { ok: true, employee: emp.id, wage: emp.wage, cap: WAGE_CAP };
  }

  /* ------------------------------------------------------------ job points
     Torn: the daily report pays one job point a day for each star. The store
     belongs to the company type, so the points a player earns in one Candle
     Shop are there in the next one, and the star count never resets them: they
     add up. */
  function pointsPool(s, type) {
    s.player.companyPoints = s.player.companyPoints || {};
    var pool = s.player.companyPoints[type];
    if (!pool || typeof pool !== "object") {
      pool = s.player.companyPoints[type] = { points: 0, energy: 0, energyDay: null };
    }
    if (typeof pool.points !== "number") pool.points = 0;
    if (typeof pool.energy !== "number") pool.energy = 0;
    if (pool.energyDay == null) pool.energyDay = null;
    return pool;
  }

  /* The energy count is the only part that starts again each day; it turns
     with the report, at about 18:00 TCT, not at 00:00. */
  function rollEnergyDay(pool, now) {
    var day = RC.clock.dayKey(now == null ? RC.env.now() : now);
    if (pool.energyDay !== day) {
      pool.energyDay = day;
      pool.energy = 0;
    }
    return pool;
  }

  /* The report pays the stars into the store of the company type. */
  function payPoints(s, c, stars, now) {
    var pool = pointsPool(s, c.type);
    pool.points += Math.max(0, Math.floor(stars || 0));
    return rollEnergyDay(pool, now);
  }

  /* The points the player holds for the company type he works in. */
  function dailyPoints(s) {
    var c = s.player && s.player.company;
    if (!c) return 0;
    return pointsPool(s, c.type).points;
  }

  function spendCompanyPoints(s, now, cost, energy) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var pool = pointsPool(s, c.type);
    var n = Math.max(0, Math.floor(cost || 0));
    if (pool.points < n) throw new util.Fail("You need " + n + " company points.");
    if (energy) {
      rollEnergyDay(pool, now);
      if (pool.energy + n > DAILY_POINTS_CAP) {
        throw new util.Fail("Energy specials are capped at " + DAILY_POINTS_CAP + " company points a day.");
      }
      pool.energy += n;
    }
    pool.points -= n;
    return { ok: true, spent: n, points: pool.points, energy: pool.energy };
  }

  /* ------------------------------------------------------- the special effects
     The page prints an effect as a sentence. This reads the sentence: a number
     before energy, nerve or happiness is paid at once, a number before a
     working stat is added to that stat, and every other sentence is kept on the
     player as a named bonus, so the place that reads the thing it names can
     find it (see specialBonus and nerveBonus). */
  function effectGrant(text) {
    var t = String(text || "").toLowerCase();
    var m = /(\d[\d,]*)\s*(energy|nerve|happiness)/.exec(t);
    if (m) return { kind: m[2], amount: parseInt(m[1].replace(/,/g, ""), 10) };
    m = /^(\d[\d,]*)\s*(manual|intelligence|endurance)$/.exec(t.trim());
    if (m) return { kind: "work", stat: m[2], amount: parseInt(m[1].replace(/,/g, ""), 10) };
    if (/^\s*money\s*$/i.test(t)) return { kind: "money", amount: 1 };
    return { kind: "flag", amount: 0 };
  }

  function grantEffect(s, grant) {
    var p = s.player;
    if (grant.kind === "energy") {
      p.energy = Math.min(RC.clock.ENERGY_STORAGE, (p.energy || 0) + grant.amount);
    } else if (grant.kind === "nerve") {
      p.nerve = Math.min(100 + util.meritSpent(s, "nerveBar"), (p.nerve || 0) + grant.amount);
    } else if (grant.kind === "happiness") {
      p.happiness = (p.happiness || 0) + grant.amount;
    } else if (grant.kind === "work") {
      p.work = p.work || { manual: 0, intelligence: 0, endurance: 0 };
      p.work[grant.stat] = (p.work[grant.stat] || 0) + grant.amount;
    } else if (grant.kind === "money") {
      p.money = (p.money || 0) + grant.amount;
    }
    return grant;
  }

  /* Every special the player has bought or been given, kept by company type. */
  function ownedSpecials(s) {
    s.player.companySpecials = s.player.companySpecials || {};
    return s.player.companySpecials;
  }

  function ownSpecial(s, type, name, now) {
    var store = ownedSpecials(s);
    store[type] = store[type] || {};
    var held = store[type][name];
    if (!held) {
      held = store[type][name] = { day: RC.clock.dayKey(now == null ? RC.env.now() : now), count: 0 };
    }
    held.count += 1;
    return held;
  }

  function hasSpecial(s, type, name) {
    var store = s.player.companySpecials;
    return !!(store && store[type] && store[type][name]);
  }

  /* Every special the player holds, as its table row. */
  function heldRows(s) {
    var store = s.player && s.player.companySpecials, out = [], type, name, rows, i;
    if (!store) return out;
    for (type in store) {
      if (!Object.prototype.hasOwnProperty.call(store, type)) continue;
      rows = specialsOf(type);
      for (i = 0; i < rows.length; i++) {
        if (store[type][rows[i].name]) out.push(rows[i]);
      }
    }
    return out;
  }

  /* The percentage a held special prints against a keyword: "25% enemy speed"
     gives 25 for "speed". */
  function specialBonus(s, keyword) {
    var rows = heldRows(s), total = 0, i, m;
    var re = new RegExp("(\\d+)\\s*%", "i");
    for (i = 0; i < rows.length; i++) {
      if (String(rows[i].effect).toLowerCase().indexOf(String(keyword).toLowerCase()) === -1) continue;
      m = re.exec(rows[i].effect);
      if (m) total += parseInt(m[1], 10);
    }
    return total;
  }

  /* The nerve a held passive adds to the top of the bar: "10 maximum nerve". */
  function nerveBonus(s) {
    var rows = heldRows(s), total = 0, i, m;
    for (i = 0; i < rows.length; i++) {
      if (!/maximum nerve/i.test(rows[i].effect)) continue;
      m = /(\d+)/.exec(rows[i].effect);
      if (m) total += parseInt(m[1], 10);
    }
    return total;
  }

  /* A Passive special costs nothing and switches on by itself once the company
     holds its star. It stays on the player after he leaves the company. */
  function activatePassives(s, company, now) {
    var rows = specialsOf(company.type), stars = starCount(company.stars), i;
    for (i = 0; i < rows.length; i++) {
      if (!rows[i].passive || rows[i].stars > stars) continue;
      if (!hasSpecial(s, company.type, rows[i].name)) ownSpecial(s, company.type, rows[i].name, now);
    }
    return storeOf(s, company.type);
  }

  function storeOf(s, type) { return ownedSpecials(s)[type] || {}; }

  /* Ours, not Torn's: a new hire cannot train or use a special for 72 hours. */
  function hiredAt(employee) {
    return employee.hiredAt != null ? employee.hiredAt : employee.seatedAt;
  }

  function isLocked(employee, now) {
    var at = hiredAt(employee);
    if (at == null) return false;
    if (now == null) now = RC.env.now();
    return now - at < HIRE_LOCK;
  }

  /* Ours: the player who runs the company is held to the same 72 hours. His
     own clock starts when he takes the company, kept as c.hiredAt. A company
     with no hire date recorded is not new, so it is not locked. */
  function playerHiredAt(company) {
    if (!company) return null;
    if (company.hiredAt != null) return company.hiredAt;
    if (company.startedAt != null) return company.startedAt;
    return null;
  }

  function playerLocked(company, now) {
    var at = playerHiredAt(company);
    if (at == null) return false;
    if (now == null) now = RC.env.now();
    return now - at < HIRE_LOCK;
  }

  function employeeNamed(company, id) {
    var emps = company.employees || [], i;
    for (i = 0; i < emps.length; i++) if (emps[i].id === id) return emps[i];
    return null;
  }

  /* A special is bought once the company holds its star and the store holds
     its points. The effect lands at once and the special stays on the player.
     Ours: in the first 72 hours nobody may use a company special, the player
     included, whether or not the call names an employee. */
  function buySpecial(s, stars, now, employeeId, targetId) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (now == null) now = RC.env.now();
    var row = specialAt(c.type, stars);
    if (!row) throw new util.Fail("That company has no special at " + stars + " stars.");
    if ((c.stars || 0) < row.stars) throw new util.Fail("Your company needs " + row.stars + " stars for that.");
    if (row.passive) throw new util.Fail("That special is passive. It is always on.");
    if (playerLocked(c, now)) {
      throw new util.Fail("You are still in the first 72 hours of running this company, so no company special can be used yet.");
    }
    if (employeeId != null) {
      var emp = employeeNamed(c, employeeId);
      if (!emp) throw new util.Fail("That employee is not on your staff.");
      if (isLocked(emp, now)) throw new util.Fail(emp.name + " is still in the first 72 hours.");
    }
    if (HACK_POINTS_SPECIALS[row.name]) return hackCompany(s, c, row, targetId, now);
    var paid = spendCompanyPoints(s, now, row.cost, isEnergySpecial(c.type, row.stars));
    var grant = grantEffect(s, effectGrant(row.effect));
    ownSpecial(s, c.type, row.name, now);
    return {
      ok: true, special: row.name, cost: row.cost, effect: row.effect,
      granted: grant.kind, gained: grant.amount,
      points: paid.points, energySpent: paid.energy
    };
  }

  /* ------------------------------------------------------------------ hiring
     Torn: a company page lists its ranks and an Apply button, the director
     accepts or declines, and an employee can quit. Ours: the player's own
     applications sit in s.player.companyApplications, and the ones his company
     receives sit in c.applications. Each row is {id, name, companyId,
     position, at}. Ten pending applications at most, each one lasts 72 hours,
     and a row keeps cancelled, accepted or declined as a time stamp. */
  var APPLY_CAP = 10;
  var LEVEL_TO_WORK = 3;
  var LEVEL_TO_OWN = 10;
  var STAT_NAME = { MAN: "manual", INT: "intelligence", END: "endurance" };

  function statName(code) {
    var key = STAT_NAME[code];
    return key || String(code == null ? "" : code).toLowerCase();
  }

  function levelOf(s) { return (s.player && s.player.level) || 1; }

  function pendingApplications(list, now) {
    var out = [], i, row;
    list = list || [];
    if (now == null) now = RC.env.now();
    for (i = 0; i < list.length; i++) {
      row = list[i];
      if (!row || row.cancelled || row.accepted || row.declined) continue;
      if (now - (row.at || 0) >= HIRE_LOCK) continue;
      out.push(row);
    }
    return out;
  }

  function applicantNamed(company, id) {
    var rows = (company && company.applications) || [], i;
    for (i = 0; i < rows.length; i++) {
      if (!rows[i] || rows[i].cancelled || rows[i].accepted || rows[i].declined) continue;
      if (rows[i].id === id) return rows[i];
    }
    return null;
  }

  /* The player sends an application to one company's rank. */
  function companyApply(s, companyId, position, now) {
    var c = s.player && s.player.company;
    if (now == null) now = RC.env.now();
    var id = companyId || (c && c.type);
    if (!id) throw new util.Fail("Pick a company to apply to.");
    if (!companyType(id)) throw new util.Fail("That is not a company.");
    if (c && c.type === id) throw new util.Fail("You already run this company.");
    if (levelOf(s) < LEVEL_TO_WORK) throw new util.Fail("You need level " + LEVEL_TO_WORK + " to work in a company.");
    var pos = positionNamed(id, position);
    if (!pos) throw new util.Fail("That company has no " + position + " position.");
    var list = s.player.companyApplications || [];
    var open = pendingApplications(list, now), i;
    for (i = 0; i < open.length; i++) {
      if (open[i].companyId === id) throw new util.Fail("You already have a pending application there.");
    }
    var wait = (s.player.companyDeclined || {})[id];
    if (wait != null && now - wait < HIRE_LOCK) {
      throw new util.Fail("That company turned you down. You can apply there again after 72 hours.");
    }
    if (open.length >= APPLY_CAP) throw new util.Fail("You may hold " + APPLY_CAP + " pending applications at a time.");
    s.player.companyApplications = open;
    var row = { id: "player", name: (s.player.name || "You"), companyId: id, position: pos.name, at: now };
    s.player.companyApplications.push(row);
    return { ok: true, company: id, position: pos.name, at: now, expires: now + HIRE_LOCK,
      pending: s.player.companyApplications.length };
  }

  /* M23: a company's event goes in the player's own log. Ours: the row is the
     hire and the quit; the 18:00 report is on its own screen and writes none. */
  function noteCompany(s, text, at) {
    if (!RC.events) return null;
    var c = s.player && s.player.company;
    var name = (companyType(c && c.type) || {}).name || (c && c.type) || "your company";
    return RC.events.append(s, "company", text + " at " + name + ".", { at: at });
  }

  /* The director takes a person on: the seat is filled, hiredAt is written, and
     the person's other pending applications are cancelled. */
  function companyAccept(s, applicantId, position, now) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (levelOf(s) < LEVEL_TO_OWN) throw new util.Fail("You need level " + LEVEL_TO_OWN + " to run a company.");
    if (now == null) now = RC.env.now();
    var row = applicantNamed(c, applicantId);
    if (!row) throw new util.Fail("That person has not applied to your company.");
    if (now - (row.at || 0) >= HIRE_LOCK) throw new util.Fail("That application ran out after 72 hours.");
    var pos = positionNamed(c.type, position == null ? row.position : position);
    if (!pos) throw new util.Fail("That company has no " + position + " position.");
    c.employees = c.employees || [];
    if (c.employees.length >= employeesAllowed(c)) {
      throw new util.Fail("Your company has no free seat. Upgrade the size first.");
    }
    var cancelled = 0, i, o;
    var rows = c.applications || [];
    for (i = 0; i < rows.length; i++) {
      o = rows[i];
      if (!o || o === row || o.cancelled || o.accepted || o.declined) continue;
      if (o.id !== row.id) continue;
      o.cancelled = now;
      cancelled += 1;
    }
    var mine = s.player.companyApplications || [];
    for (i = 0; i < mine.length; i++) {
      o = mine[i];
      if (!o || o.cancelled || o.accepted || o.declined) continue;
      if (o.id !== row.id) continue;
      o.cancelled = now;
      cancelled += 1;
    }
    s.player.companyApplications = pendingApplications(mine, now);
    var emp = {
      id: row.id,
      name: row.name || row.id,
      position: pos.name,
      primary: statName(pos.primary),
      secondary: statName(pos.secondary),
      reqPrimary: pos.reqPrimary,
      reqSecondary: pos.reqSecondary,
      work: row.work && typeof row.work === "object" ? row.work : { manual: 0, intelligence: 0, endurance: 0 },
      wage: row.wage != null ? row.wage : 0,
      seatedAt: now,
      lastActiveAt: now,
      hiredAt: now,
      addiction: 0,
      effectiveness: 0,
      points: 0,
      trains: 0
    };
    row.accepted = now;
    c.employees.push(emp);
    noteCompany(s, "You hired " + emp.name + " as " + emp.position, now);
    return { ok: true, employee: emp.id, name: emp.name, position: emp.position,
      hiredAt: now, cancelled: cancelled, seats: c.employees.length };
  }

  /* The director turns a person down. That person cannot apply again for 72
     hours; the player's own wait is kept by company type. */
  function companyDecline(s, applicantId, now) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (levelOf(s) < LEVEL_TO_OWN) throw new util.Fail("You need level " + LEVEL_TO_OWN + " to run a company.");
    if (now == null) now = RC.env.now();
    var row = applicantNamed(c, applicantId);
    if (!row) throw new util.Fail("That person has not applied to your company.");
    row.declined = now;
    c.declined = c.declined || {};
    c.declined[row.id] = now;
    var target = row.companyId || c.type;
    if (row.id === "player") {
      s.player.companyDeclined = s.player.companyDeclined || {};
      s.player.companyDeclined[target] = now;
    }
    return { ok: true, declined: row.id, company: target, until: now + HIRE_LOCK };
  }

  /* An employee leaves by himself. Torn keeps no Quit Job link for the
     director, so the director cannot quit his own company. */
  function companyQuit(s, employeeId) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (employeeId == null || employeeId === "director" || employeeId === "player") {
      throw new util.Fail("You are the director. The director cannot quit.");
    }
    var emp = employeeNamed(c, employeeId);
    if (!emp) throw new util.Fail("That employee is not on your staff.");
    if (emp.isDirector) throw new util.Fail("The director cannot quit.");
    var keep = [], i;
    for (i = 0; i < (c.employees || []).length; i++) {
      if (c.employees[i] !== emp) keep.push(c.employees[i]);
    }
    c.employees = keep;
    noteCompany(s, emp.name + " quit as " + (emp.position || "staff"), RC.env.now());
    return { ok: true, left: emp.id, name: emp.name, seats: c.employees.length };
  }

  /* ------------------------------------------------------- the vault, the stock
     Ours: the vault moves cash between the player and c.balance with no fee
     (Torn prints no fee). Ordering stock is paid from c.balance and the
     delivery is instant; Torn prints no delivery time. */
  function companyDeposit(s, amount) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var n = Math.floor(amount || 0);
    if (n < 1) throw new util.Fail("Give an amount to deposit.");
    if ((s.player.cash || 0) < n) throw new util.Fail("You do not have " + util.money(n) + " on hand.");
    s.player.cash -= n;
    c.balance = (c.balance || 0) + n;
    return { ok: true, deposited: n, cash: s.player.cash, balance: c.balance };
  }

  function companyWithdraw(s, amount) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var n = Math.floor(amount || 0);
    if (n < 1) throw new util.Fail("Give an amount to withdraw.");
    if ((c.balance || 0) < n) throw new util.Fail("The company vault holds only " + util.money(c.balance || 0) + ".");
    c.balance -= n;
    s.player.cash = (s.player.cash || 0) + n;
    return { ok: true, withdrawn: n, cash: s.player.cash, balance: c.balance };
  }

  function stockOf(id) { return STOCK[id] || []; }

  function stockItem(id, item) {
    var rows = stockOf(id), i;
    for (i = 0; i < rows.length; i++) if (rows[i][0] === item) return rows[i];
    return null;
  }

  function companyOrderStock(s, item, qty) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var row = stockItem(c.type, item);
    if (!row) throw new util.Fail("Your company does not stock " + item + ".");
    if (row[1] == null) throw new util.Fail("That item cannot be ordered. The page prints no wholesale price.");
    var n = Math.floor(qty || 0);
    if (n < 1) throw new util.Fail("Give a quantity to order.");
    var total = row[1] * n;
    if ((c.balance || 0) < total) throw new util.Fail("The company balance cannot cover " + util.money(total) + ".");
    c.balance -= total;
    c.stock = c.stock || {};
    c.stock[item] = (c.stock[item] || 0) + n;
    return { ok: true, item: item, qty: n, paid: total, stock: c.stock[item], balance: c.balance };
  }

  function companySetPrice(s, item, price) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var row = stockItem(c.type, item);
    if (!row) throw new util.Fail("Your company does not stock " + item + ".");
    var p = Math.floor(price == null ? row[2] : price);
    if (p < 0) throw new util.Fail("A price cannot be under zero.");
    c.prices = c.prices || {};
    c.prices[item] = p;
    return { ok: true, item: item, price: p, rrp: row[2] };
  }

  /* Ours: one sale a customer, five customers a day for each employee who
     serves, and the stock on the shelf is what the day can sell. A service row
     with no wholesale price sells up to the same limit and is not deducted. */
  function sellStock(company, staffCount) {
    var rows = stockOf(company.type), prices = company.prices || {}, stock = company.stock || {};
    var capacity = Math.max(0, staffCount || 0) * SERVE_PER_EMPLOYEE;
    var units = 0, revenue = 0, sold = [], i, row, room, qty, price;
    for (i = 0; i < rows.length && capacity > 0; i++) {
      row = rows[i];
      room = row[1] == null ? capacity : Math.min(capacity, Math.max(0, Math.floor(stock[row[0]] || 0)));
      if (room <= 0) continue;
      qty = room;
      price = prices[row[0]] != null ? prices[row[0]] : row[2];
      if (row[1] != null) stock[row[0]] = Math.max(0, (stock[row[0]] || 0) - qty);
      capacity -= qty;
      units += qty;
      revenue += qty * Math.max(0, price);
      sold.push({ item: row[0], qty: qty, price: price });
    }
    company.stock = stock;
    return { units: units, revenue: revenue, rows: sold };
  }

  /* ------------------------------------------------------------ founding a
     company, and selling one back. Ours: the sale price is three quarters of
     the purchase and the upgrades paid, a twentieth of the lifetime revenue,
     and all of the vault. */
  function companyFound(s, type, now) {
    if (now == null) now = RC.env.now();
    if (s.player.company) throw new util.Fail("You already run a company. Sell it before you start another.");
    if (levelOf(s) < LEVEL_TO_OWN) throw new util.Fail("You need level " + LEVEL_TO_OWN + " to own a company.");
    var t = companyType(type);
    if (!t) throw new util.Fail("That is not a company.");
    if ((s.player.cash || 0) < t.cost) throw new util.Fail("You need " + util.money(t.cost) + " on hand.");
    s.player.cash -= t.cost;
    s.player.company = {
      type: t.id, stars: 0, gross: 0, weekGross: 0, balance: 0, adSpend: 0,
      trains: 0, points: 0, specials: {}, employees: [], stock: {}, prices: {},
      applications: [], declined: {}, upgradesPaid: 0, foundedAt: now
    };
    return { ok: true, type: t.id, name: t.name, cost: t.cost, cash: s.player.cash };
  }

  function companySellToSystem(s) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    var t = companyType(c.type);
    var paid = (c.upgradesPaid || 0);
    var amount = Math.round(
      0.75 * ((t ? t.cost : 0) + paid) +
      0.05 * Math.max(0, c.gross || 0) +
      Math.max(0, c.balance || 0)
    );
    s.player.cash = (s.player.cash || 0) + amount;
    s.player.company = null;
    return { ok: true, type: t ? t.id : null, amount: amount, cash: s.player.cash };
  }

  /* ----------------------------------------------------------------- the hack
     Ours: a company outside the player's own is a row in
     s.world.companyVaults {id: {balance, gross, upgrades, stars, sys}}. The
     Intricate Hack takes 1 to 3 per cent of that vault and the cash goes to the
     attacker; a target under SYS protection fails with no point spent.
     Corporate Espionage only reads the vault. */
  var HACK_POINTS_SPECIALS = { "Intricate Hack": true, "Corporate Espionage": true };

  function vaultOf(s, id) {
    var map = (s.world && s.world.companyVaults) || {};
    return map[id] || null;
  }

  function hackCompany(s, c, row, targetId, now) {
    if (!targetId) throw new util.Fail("Pick a company to use that special on.");
    var target = vaultOf(s, targetId);
    if (!target) throw new util.Fail("That company is not on the market.");
    if (String(targetId) === companyId(c)) throw new util.Fail("You cannot hack your own company.");
    if (row.name === "Intricate Hack") {
      if (target.sys) throw new util.Fail("That company is protected by SYS. The hack failed and no points were spent.");
      var pct = 0.01 + RC.env.rnd() * 0.02;
      if (pct > 0.03) pct = 0.03;
      var paid = spendCompanyPoints(s, now, row.cost, false);
      var amount = Math.round(Math.max(0, target.balance || 0) * pct);
      target.balance = Math.max(0, (target.balance || 0) - amount);
      s.player.cash = (s.player.cash || 0) + amount;
      return {
        ok: true, special: row.name, target: targetId, percent: Math.round(pct * 10000) / 100,
        amount: amount, balance: target.balance, points: paid.points
      };
    }
    var paid2 = spendCompanyPoints(s, now, row.cost, false);
    return {
      ok: true, special: row.name, target: targetId,
      balance: Math.max(0, target.balance || 0), gross: Math.max(0, target.gross || 0),
      upgrades: Math.max(0, target.upgrades || 0), stars: Math.max(0, target.stars || 0),
      points: paid2.points
    };
  }

  function clampDial(v) { return util.clamp(v == null ? 0 : v, 0, 100); }
  function starCount(v) { return util.clamp(Math.floor(v || 0), 0, STAR_MAX); }

  /* Torn: income against the best of the same type, as a percentage. */
  function popularity(weeklyIncome, bestOfType) {
    if (!bestOfType || bestOfType <= 0) return 0;
    return clampDial((weeklyIncome / bestOfType) * 100);
  }

  /* The dial the screen shows: the average of the effectiveness the last
     report stored, not a sum read live from the stats. */
  function efficiency(employees) {
    if (!employees || !employees.length) return 0;
    var total = 0, i;
    for (i = 0; i < employees.length; i++) total += clampDial(employees[i].effectiveness);
    return Math.round((total / employees.length) * 10) / 10;
  }

  /* The three dials below read a flag on the company. Something has to write
     those flags: the staff who hold the Cleaner, Manager and Marketer ranks.
     A cleaner with any effectiveness keeps the environment up, a manager lifts
     the underperformers and a marketer makes the advertising budget go further.
     The report writes the flags before it reads the dials. */
  function dialOf(employee, type) {
    var rows = positionsOf(type), i, key;
    var pos = String(employee.position || "").toLowerCase();
    for (i = 0; i < rows.length; i++) {
      if (rows[i].name.toLowerCase() !== pos) continue;
      key = String(rows[i].special || "").toLowerCase();
      return DIAL_SPECIALS[key] ? key : null;
    }
    key = String(employee.special || "").toLowerCase();
    return DIAL_SPECIALS[key] ? key : null;
  }

  function syncDialSpecials(company) {
    var emps = company.employees || [], specials = company.specials || {}, i, key;
    specials.cleaner = false;
    specials.manager = false;
    specials.marketer = false;
    for (i = 0; i < emps.length; i++) {
      key = dialOf(emps[i], company.type);
      if (key) specials[key] = true;
    }
    company.specials = specials;
    return specials;
  }

  /* Ours: the environment drifts down with staff and up with a cleaner. */
  function environment(company) {
    var staff = (company.employees || []).length;
    var base = 100 - staff * 2;
    if (company.specials && company.specials.cleaner) base += 15;
    return clampDial(base);
  }

  /* Ours: the spend buys a percentage, the Marketer lifts it, the courses add
     a point each, and the place in the type sets the ceiling. */
  function advertising(company, s) {
    var spend = company.adSpend || 0;
    var boost = company.specials && company.specials.marketer ? 1.25 : 1;
    var done = (s && s.player && s.player.courses) || [], courses = 0, i;
    for (i = 0; i < done.length; i++) courses += AD_COURSES[done[i]] || 0;
    var cap = AD_CAP;
    if (s) cap = util.clamp(AD_CAP - AD_STEP * (standingOf(s, company).rank - 1), 0, AD_CAP);
    var raw = Math.sqrt(spend / 1000) * 8 * boost + courses;
    /* M22: the TGP stock benefit raises the advertising ceiling by 10%. */
    if (s && RC.exchange && RC.exchange.bonus(s, "TGP") > 0) cap *= 1.10;
    return Math.round(Math.min(cap, Math.max(0, raw)) * 10) / 10;
  }

  /* Torn: one stat against its requirement. A match scores 45; more is worth a
     little more, to the log term. */
  function effPart(stat, required) {
    var s = Math.max(0, stat || 0), r = Math.max(0, required || 0);
    if (!r) return 0;
    var flat = Math.min(45, (45 / r) * s);
    var over = Math.max(0, 5 * Math.log(s / r) / Math.LN2);
    return Math.floor(flat + over);
  }

  function statOf(employee, key) {
    return (employee.work && employee.work[key]) || 0;
  }

  /* Torn: the director's business courses lift every employee's effectiveness. */
  function directorEducation(s) {
    var done = (s && s.player && s.player.courses) || [], total = 0, i;
    for (i = 0; i < done.length; i++) total += DIRECTOR_COURSES[done[i]] || 0;
    return total;
  }

  /* The manager's lift, applied once on the report, not on every read. */
  function employeeEffectiveness(company, employee) {
    var e = clampDial(employee.effectiveness);
    if (company.specials && company.specials.manager && e < 50) e = clampDial(e + 15);
    return e;
  }

  /* Torn: primary and secondary against their requirements, plus Settled In,
     the director's education and the merit, less addiction and inactivity.
     Called once a day by the report; nothing else recomputes it. */
  function efficiencyFor(s, company, employee, now) {
    if (now == null) now = RC.env.now();
    var base = effPart(statOf(employee, employee.primary), employee.reqPrimary) +
               effPart(statOf(employee, employee.secondary), employee.reqSecondary);
    var seated = employee.seatedAt == null ? now : employee.seatedAt;
    var settled = Math.min(SETTLED_MAX, Math.floor(Math.max(0, now - seated) / util.DAY)) * SETTLED_PER_DAY;
    var edu = directorEducation(s);
    var merit = util.meritSpent(s, "employeeEffectiveness");
    var addiction = Math.min(30, Math.floor(Math.max(0, employee.addiction || 0) / 10));
    var active = employee.lastActiveAt == null ? now : employee.lastActiveAt;
    var idleDays = Math.floor(Math.max(0, now - active) / util.DAY);
    var idle = Math.min(20, idleDays);
    var total = base + settled + edu + merit - addiction - idle;
    if (company.specials && company.specials.manager && total < 50) total += 15;
    /* M42: Brown-nosing The Boss greatly increases personal effectiveness
       (ours: 1.00, +100 on the 0-100 effectiveness scale). The merit key of
       the same name is already added above, so only the book slice is read. */
    if (total > 0 && RC.books && RC.books.bonusFor) total += Math.round(100 * Math.max(0, RC.books.bonusFor(s, "employee")));
    return util.clamp(Math.floor(total), 0, 100);
  }

  function trainerTrains(company) {
    var total = 0, i, emps = company.employees || [];
    for (i = 0; i < emps.length; i++) {
      if (emps[i].position !== "trainer") continue;
      total += clampDial(emps[i].effectiveness);
    }
    return Math.round((total / 10) * 0.1 * 100) / 100;
  }

  /* --------------------------------------------------------------- the rank */
  function directorStats(stars) {
    var n = starCount(stars);
    return n >= 5 ? 50 : DIRECTOR_STATS[n];
  }

  /* Torn: 1 job point per star, and the director's stats for the same star. */
  function ranking(stars) {
    var n = starCount(stars);
    return { stars: n, jobPoints: n, directorStats: directorStats(n) };
  }

  function starsFromGross(gross) {
    var g = Math.max(0, gross || 0), n = 0, i;
    for (i = 0; i < STAR_STEPS.length; i++) if (g >= STAR_STEPS[i]) n = i + 1;
    return n;
  }

  /* The wiki prints this cap as widely believed, not as a confirmed rule, so it
     is a model, not a fact: lifetime revenue lifts the star a company can
     reach. */
  function starCap(lifetimeGross) {
    return util.clamp(1 + Math.floor(Math.max(0, lifetimeGross || 0) / CAP_STEP), 1, STAR_MAX);
  }

  /* ------------------------------------------------------- the week's standing
     Ours: the state holds no list of other companies, so the standings are the
     table the ticks write into. The player's own row is written here; any
     other row is a company of the same type that another part of the state
     put in. Rank 1 is the highest gross profit of the week. */
  function standingsOf(s, type) {
    var world = s.world || (s.world = {});
    var all = world.companyStandings || (world.companyStandings = {});
    var rows = all[type] || (all[type] = []);
    return rows;
  }

  function standingsSort(rows) {
    rows.sort(function (a, b) {
      if ((b.weekGross || 0) !== (a.weekGross || 0)) return (b.weekGross || 0) - (a.weekGross || 0);
      return String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0;
    });
    return rows;
  }

  function companyId(company) {
    return String((company && company.id) || "player");
  }

  /* Ours: the player's row in the table of his own type, with this week's
     gross profit. The table is sorted, so rank 1 is the best of the type. */
  function recordStanding(s, company) {
    if (!company || !company.type) return [];
    var rows = standingsOf(s, company.type);
    var id = companyId(company), row = null, i;
    for (i = 0; i < rows.length; i++) if (String(rows[i].id) === id) { row = rows[i]; break; }
    if (!row) { row = { id: id, weekGross: 0 }; rows.push(row); }
    row.weekGross = Math.max(0, Math.round(company.weekGross || 0));
    return standingsSort(rows);
  }

  function standingOf(s, company) {
    var rows = recordStanding(s, company);
    var id = companyId(company), i;
    for (i = 0; i < rows.length; i++) {
      if (String(rows[i].id) !== id) continue;
      return { rows: rows, rank: i + 1, count: rows.length, best: rows.length ? rows[0].weekGross : 0 };
    }
    return { rows: rows, rank: rows.length + 1, count: rows.length, best: rows.length ? rows[0].weekGross : 0 };
  }

  /* Ours: one star at most in a review, never under 0 and never over the cap
     or 10. */
  function steppedStar(before, target, lifetimeGross) {
    var n = starCount(before);
    var top = Math.min(STAR_MAX, Math.max(n, starCap(lifetimeGross)));
    var t = starCount(target);
    if (t > n) return Math.min(n + 1, top);
    if (t < n) return Math.max(n - 1, 0);
    return n;
  }

  /* Ours: the star a company reaches from its place in the type. A type with
     fewer than six companies falls back to the gross steps; both ways move one
     star at most. */
  function rankedStars(before, rank, count, weekGross, lifetimeGross) {
    var n = starCount(before);
    if (!count || count < STANDING_SIZE) {
      return steppedStar(n, Math.min(starsFromGross(weekGross), starCap(lifetimeGross)), lifetimeGross);
    }
    if (rank <= STANDING_MOVE) {
      var top = Math.min(STAR_MAX, Math.max(n, starCap(lifetimeGross)));
      return Math.min(n + 1, top);
    }
    if (rank > count - STANDING_MOVE) return Math.max(n - 1, 0);
    return n;
  }

  /* Torn: the best weekly income in the type, read from the standings. The
     company's own gross is the floor, so a company that leads its type reads
     100 per cent, not zero. */
  function bestOfType(s, type, gross) {
    var rows = standingsOf(s, type), best = 0, i;
    for (i = 0; i < rows.length; i++) best = Math.max(best, rows[i].weekGross || 0);
    return Math.max(best, Math.max(0, gross || 0));
  }

  /* Torn: every Sunday just after 18:00 TCT the stars move up or down. Ours:
     the move is a place in the type, one star at most. */
  function weeklyReview(s, now) {
    var c = s.player && s.player.company;
    if (!c) return null;
    if (now == null) now = RC.env.now();
    var day = RC.clock.dayKey(now);
    if (c.lastStarWeek === day) return null;
    var d = new Date(now);
    if (d.getUTCDay() !== 0 || d.getUTCHours() < REPORT_HOUR) return null;
    var before = starCount(c.stars);
    var place = standingOf(s, c);
    var target = before;
    /* A company with no staff and no takings has no form to judge, so it keeps
       its star instead of falling to nothing. */
    if ((c.employees || []).length || (c.weekGross || 0) > 0) {
      target = rankedStars(before, place.rank, place.count, c.weekGross || 0, c.gross || 0);
    }
    c.stars = target;
    c.weekGross = 0;
    c.lastStarWeek = day;
    return {
      before: before, after: target,
      rank: place.rank, count: place.count,
      direction: target > before ? "up" : target < before ? "down" : "same"
    };
  }

  /* ------------------------------------------------------------- the report
     Torn: one report a day, at about 18:00 TCT. It works out effectiveness, the
     work stats, the wages, the job points and the trains once, and stores the
     snapshot; the screen reads the snapshot and never recomputes it. */
  function runReport(s, now) {
    var c = s.player && s.player.company;
    if (!c) return null;
    if (now == null) now = RC.env.now();
    var emps = c.employees || [], rows = [], i;
    var stars = starCount(c.stars);
    var wages = 0;

    /* The staff fill the three dials, and the passives the stars allow switch
       on, before anything reads them. */
    syncDialSpecials(c);
    activatePassives(s, c, now);

    for (i = 0; i < emps.length; i++) {
      var e = emps[i];
      e.effectiveness = efficiencyFor(s, c, e, now);
      var gainP = Math.round((e.reqPrimary || 0) * e.effectiveness / 100);
      var gainS = Math.round((e.reqSecondary || 0) * e.effectiveness / 100);
      e.work = e.work || {};
      e.work[e.primary] = (e.work[e.primary] || 0) + gainP;
      e.work[e.secondary] = (e.work[e.secondary] || 0) + gainS;
      e.points = (e.points || 0) + stars;
      /* Ours: a new hire's points add up from the first day. The 72-hour lock
         holds back training and specials, never the points, and nothing
         resets them when the lock ends. */
      var owed = Math.max(0, e.wage || 0);
      var paid = Math.min(owed, Math.max(0, c.balance || 0));
      c.balance = (c.balance || 0) - paid;
      wages += paid;
      rows.push({
        id: e.id, name: e.name, position: e.position,
        effectiveness: e.effectiveness, gained: [gainP, gainS],
        wage: owed, paid: paid, points: stars
      });
    }

    /* Ours: the customers are the units sold, the takings are the units at
       their price, and the takings land in the vault. */
    var sales = sellStock(c, emps.length);
    var envFactor = Math.max(ENV_FLOOR, environment(c) / 100);
    /* M22: the TCP stock benefit lifts the day's takings by 10%. */
    var tcp = RC.exchange && RC.exchange.bonus(s, "TCP") > 0 ? 1.10 : 1;
    var gross = Math.round(sales.revenue * envFactor * (1 + advertising(c, s) / 100) * tcp);
    c.balance = (c.balance || 0) + gross;
    c.gross = (c.gross || 0) + gross;
    c.weekGross = (c.weekGross || 0) + gross;
    /* The standings carry the week's gross for the Sunday review and the
       popularity dial. */
    recordStanding(s, c);
    c.bestOfType = bestOfType(s, c.type, c.weekGross || 0);
    var extra = Math.floor(trainerTrains(c));
    c.trains = Math.min(TRAIN_CAP, (c.trains || 0) + stars + extra);
    c.points = (c.points || 0) + stars;
    payPoints(s, c, stars, now);

    var ds = directorStats(stars);
    s.player.work = s.player.work || { manual: 0, intelligence: 0, endurance: 0 };
    s.player.work.manual += ds;
    s.player.work.intelligence += ds;
    s.player.work.endurance += ds;

    var report = {
      day: RC.clock.dayKey(now),
      at: now,
      stars: stars,
      rows: rows,
      wages: wages,
      gross: gross,
      customers: sales.units,
      sold: sales.rows,
      popularity: popularity(gross, c.bestOfType || 0),
      efficiency: efficiency(emps),
      environment: environment(c),
      advertising: advertising(c, s),
      jobPoints: stars,
      directorStats: ds,
      trains: { saved: c.trains, made: stars + extra, extra: extra }
    };
    c.report = report;
    c.lastReportDay = report.day;
    return report;
  }

  function reportFor(s) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (!c.report) return runReport(s, RC.env.now());
    return c.report;
  }

  /* Torn: a train is 50 primary and 25 secondary working stats. The director
     cannot train himself, and the balance must still cover a week of wages and
     advertising. */
  function weeklyReserve(company) {
    var emps = company.employees || [], bill = 0, i;
    for (i = 0; i < emps.length; i++) bill += Math.max(0, emps[i].wage || 0);
    return Math.round(7 * (bill + Math.max(0, company.adSpend || 0)));
  }

  function companyTrain(s, employeeId) {
    var c = s.player && s.player.company;
    if (!c) throw new util.Fail("You do not run a company.");
    if (employeeId === "director") throw new util.Fail("You cannot train yourself.");
    var emp = employeeNamed(c, employeeId);
    if (!emp) throw new util.Fail("That employee is not on your staff.");
    if (emp.isDirector) throw new util.Fail("You cannot train yourself.");
    if (isLocked(emp)) throw new util.Fail(emp.name + " is still in the first 72 hours and cannot train.");
    if ((c.trains || 0) < 1) throw new util.Fail("Your company has no trains saved.");
    var reserve = weeklyReserve(c);
    if ((c.balance || 0) < reserve) {
      throw new util.Fail("Keep a week of wages and advertising in the balance first (" + util.money(reserve) + ").");
    }
    emp.work = emp.work || {};
    emp.work[emp.primary] = (emp.work[emp.primary] || 0) + TRAIN_PRIMARY;
    emp.work[emp.secondary] = (emp.work[emp.secondary] || 0) + TRAIN_SECONDARY;
    emp.trains = (emp.trains || 0) + 1;
    c.trains -= 1;
    return {
      ok: true, employee: emp.name, primary: emp.primary, secondary: emp.secondary,
      gave: [TRAIN_PRIMARY, TRAIN_SECONDARY], trains: c.trains
    };
  }

  /* ------------------------------------------------------------ the day tick
     The Sunday review first, so the report of that evening pays the new star. */
  function dayTick(s, now) {
    if (now == null) now = RC.env.now();
    weeklyReview(s, now);
    var c = s.player && s.player.company;
    if (!c) return null;
    if (new Date(now).getUTCHours() < REPORT_HOUR) return null;
    var day = RC.clock.dayKey(now);
    if (c.lastReportDay === day) return null;
    return runReport(s, now);
  }

  RC.clock.onTick(function (s, dt, now) { dayTick(s, now); });

  /* A save from before M18 holds only {type, stars}; the fields the report
     writes are filled here so the first tick has somewhere to put them. */
  RC.save.onMigrate(function (s) {
    var c = s.player && s.player.company;
    if (!c) return s;
    if (!Array.isArray(c.employees)) c.employees = [];
    if (typeof c.stars !== "number") c.stars = 0;
    if (typeof c.balance !== "number") c.balance = 0;
    if (typeof c.gross !== "number") c.gross = 0;
    if (typeof c.weekGross !== "number") c.weekGross = 0;
    if (typeof c.trains !== "number") c.trains = 0;
    if (typeof c.points !== "number") c.points = 0;
    if (!c.specials || typeof c.specials !== "object") c.specials = {};
    if (!Array.isArray(c.applications)) c.applications = [];
    if (!c.declined || typeof c.declined !== "object") c.declined = {};
    if (!c.stock || typeof c.stock !== "object") c.stock = {};
    if (!c.prices || typeof c.prices !== "object") c.prices = {};
    if (typeof c.upgradesPaid !== "number") c.upgradesPaid = 0;
    if (!Array.isArray(s.player.companyApplications)) s.player.companyApplications = [];
    if (!s.player.companyDeclined || typeof s.player.companyDeclined !== "object") s.player.companyDeclined = {};
    stagesOf(c);
    syncDialSpecials(c);
    if (!s.player.companyPoints || typeof s.player.companyPoints !== "object") s.player.companyPoints = {};
    for (var key in s.player.companyPoints) {
      if (Object.prototype.hasOwnProperty.call(s.player.companyPoints, key)) pointsPool(s, key);
    }
    if (!s.player.companySpecials || typeof s.player.companySpecials !== "object") s.player.companySpecials = {};
    for (var i = 0; i < c.employees.length; i++) {
      var e = c.employees[i];
      if (!e.work || typeof e.work !== "object") e.work = { manual: 0, intelligence: 0, endurance: 0 };
      if (typeof e.points !== "number") e.points = 0;
      if (typeof e.trains !== "number") e.trains = 0;
    }
    return s;
  });

  RC.actions.register("companyReport", function (s) { return reportFor(s); });
  RC.actions.register("companyTrain", function (s, body) { return companyTrain(s, body.employeeId); });
  RC.actions.register("companyWage", function (s, body) { return setWage(s, body.employeeId, body.wage); });
  RC.actions.register("companySpecial", function (s, body) { return buySpecial(s, body.stars, null, body.employeeId, body.targetId); });
  RC.actions.register("companyUpgrade", function (s, body) { return buyUpgrade(s, body.kind); });
  RC.actions.register("companyApply", function (s, body) { return companyApply(s, body.companyId, body.position); });
  RC.actions.register("companyAccept", function (s, body) { return companyAccept(s, body.applicantId, body.position); });
  RC.actions.register("companyDecline", function (s, body) { return companyDecline(s, body.applicantId); });
  RC.actions.register("companyQuit", function (s, body) { return companyQuit(s, body.employeeId); });
  RC.actions.register("companyDeposit", function (s, body) { return companyDeposit(s, body.amount); });
  RC.actions.register("companyWithdraw", function (s, body) { return companyWithdraw(s, body.amount); });
  RC.actions.register("companyOrderStock", function (s, body) { return companyOrderStock(s, body.item, body.qty); });
  RC.actions.register("companySetPrice", function (s, body) { return companySetPrice(s, body.item, body.price); });
  RC.actions.register("companyFound", function (s, body) { return companyFound(s, body.type); });
  RC.actions.register("companySellToSystem", function (s) { return companySellToSystem(s); });

  RC.companies = {
    COMPANY_TYPES: COMPANY_TYPES,
    POSITIONS: POSITIONS,
    COMPANY_SPECIALS: COMPANY_SPECIALS,
    SECONDARY_EXCEPTIONS: SECONDARY_EXCEPTIONS,
    ENERGY_SPECIALS: ENERGY_SPECIALS,
    COMPANIES_WITHOUT_WAREHOUSE: NO_WAREHOUSE_UPGRADES,
    SIZE_LADDER: SIZE_LADDER,
    WAGE_CAP: WAGE_CAP,
    DAILY_POINTS_CAP: DAILY_POINTS_CAP,
    UPGRADE_STEPS: UPGRADE_STEPS,
    HIRE_LOCK: HIRE_LOCK,
    companyType: companyType,
    positionsOf: positionsOf,
    positionNamed: positionNamed,
    specialsOf: specialsOf,
    specialAt: specialAt,
    isEnergySpecial: isEnergySpecial,
    hasStockTable: hasStockTable,
    hasWarehouseUpgrades: hasWarehouseUpgrades,
    sizeLadder: sizeLadder,
    stagesOf: stagesOf,
    employeesAllowed: employeesAllowed,
    upgradePrice: upgradePrice,
    buyUpgrade: buyUpgrade,
    syncDialSpecials: syncDialSpecials,
    effectGrant: effectGrant,
    grantEffect: grantEffect,
    ownedSpecials: ownedSpecials,
    heldRows: heldRows,
    hasSpecial: hasSpecial,
    activatePassives: activatePassives,
    specialBonus: specialBonus,
    nerveBonus: nerveBonus,
    isLocked: isLocked,
    playerHiredAt: playerHiredAt,
    playerLocked: playerLocked,
    wageCap: wageCap,
    clampWage: clampWage,
    setWage: setWage,
    dailyPoints: dailyPoints,
    payPoints: payPoints,
    spendCompanyPoints: spendCompanyPoints,
    buySpecial: buySpecial,
    STOCK: STOCK,
    stockOf: stockOf,
    stockItem: stockItem,
    sellStock: sellStock,
    companyDeposit: companyDeposit,
    companyWithdraw: companyWithdraw,
    companyOrderStock: companyOrderStock,
    companySetPrice: companySetPrice,
    companyFound: companyFound,
    companySellToSystem: companySellToSystem,
    vaultOf: vaultOf,
    hackCompany: hackCompany,
    ENV_FLOOR: ENV_FLOOR,
    SERVE_PER_EMPLOYEE: SERVE_PER_EMPLOYEE,
    AD_CAP: AD_CAP,
    AD_STEP: AD_STEP,
    APPLY_CAP: APPLY_CAP,
    LEVEL_TO_WORK: LEVEL_TO_WORK,
    LEVEL_TO_OWN: LEVEL_TO_OWN,
    pendingApplications: pendingApplications,
    applicantNamed: applicantNamed,
    companyApply: companyApply,
    companyAccept: companyAccept,
    companyDecline: companyDecline,
    companyQuit: companyQuit,
    SPECIAL_POSITIONS: SPECIAL_POSITIONS,
    DIALS: DIALS,
    STAR_MAX: STAR_MAX,
    STAR_STEPS: STAR_STEPS,
    CAP_STEP: CAP_STEP,
    REPORT_HOUR: REPORT_HOUR,
    TRAIN_CAP: TRAIN_CAP,
    TRAIN_PRIMARY: TRAIN_PRIMARY,
    TRAIN_SECONDARY: TRAIN_SECONDARY,
    popularity: popularity,
    STANDING_SIZE: STANDING_SIZE,
    STANDING_MOVE: STANDING_MOVE,
    standingsOf: standingsOf,
    recordStanding: recordStanding,
    standingOf: standingOf,
    steppedStar: steppedStar,
    rankedStars: rankedStars,
    bestOfType: bestOfType,
    efficiency: efficiency,
    environment: environment,
    advertising: advertising,
    employeeEffectiveness: employeeEffectiveness,
    effPart: effPart,
    efficiencyFor: efficiencyFor,
    directorEducation: directorEducation,
    trainerTrains: trainerTrains,
    directorStats: directorStats,
    ranking: ranking,
    starsFromGross: starsFromGross,
    starCap: starCap,
    weeklyReview: weeklyReview,
    runReport: runReport,
    reportFor: reportFor,
    weeklyReserve: weeklyReserve,
    companyTrain: companyTrain,
    dayTick: dayTick
  };
})(typeof window !== "undefined" ? window : globalThis);
