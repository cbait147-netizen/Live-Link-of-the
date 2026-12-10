/* M18 - systems/companies.js
 *
 * A company's four dials, its special positions, and the daily report.
 *
 * Owns:  SPECIAL_POSITIONS, DIALS, popularity, efficiency, environment,
 *        advertising, employeeEffectiveness, dailyReport, and the
 *        "companyReport" action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.companies.
 *
 * Torn numbers, with the page they came from:
 *   - Popularity is the company's weekly income as a percentage of the highest
 *     weekly income in its own type, whatever the ratings are.
 *   - The special positions and what each does: Cleaner keeps the environment
 *     up, Manager lifts underperforming employees, Marketer makes the
 *     advertising budget go further, Secretary shows what each employee earns,
 *     Trainer generates 0.1 trains for every 10 effectiveness.
 *   - Employee effectiveness, environment and advertising are the dials the
 *     page describes, and a company ranks against the others of its type.
 *   Source: https://wiki.torn.com/wiki/Companies
 *
 * Ours, not Torn's: the exact weighting of the dials into a weekly income, the
 * size of a shift in each dial, and the report layout. The page explains what
 * each dial does, not the arithmetic behind it.
 *
 * Named gap: the 39 company types are not on this page. Each type keeps its own
 * article with its own products and prices, so the type list is a separate
 * block, listed in the plan issue rather than guessed here.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: the five special positions and their effect, from the page's table. */
  /* The company types, imported whole from the Companies List table on
     https://wiki.torn.com/wiki/Company: 39 types, each with its purchase cost
     and its employee size, exactly as printed. Per-company detail (its special,
     its income curve, its stock effects) lives on that company's own article
     and is not on this page, so it is not invented here; the Company List and
     Special List pages are the next block's source if it is wanted.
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

  var SPECIAL_POSITIONS = [
    { id: "cleaner", name: "Cleaner", effect: "Helps keep your environment up" },
    { id: "manager", name: "Manager", effect: "Increases the effectiveness of underperforming employees" },
    { id: "marketer", name: "Marketer", effect: "Increases the effectiveness of your advertising budget" },
    { id: "secretary", name: "Secretary", effect: "Shows how much each employee earns you, in detail" },
    { id: "trainer", name: "Trainer", effect: "Generates 0.1 trains for every 10 effectiveness, summed over all trainers" }
  ];

  var DIALS = ["popularity", "efficiency", "effectiveness", "environment", "advertising"];

  function companyType(id) {
    for (var i = 0; i < COMPANY_TYPES.length; i++) if (COMPANY_TYPES[i].id === id) return COMPANY_TYPES[i];
    return null;
  }

  function clampDial(v) { return util.clamp(v == null ? 0 : v, 0, 100); }

  /* Torn: income against the best of the same type, as a percentage. */
  function popularity(weeklyIncome, bestOfType) {
    if (!bestOfType || bestOfType <= 0) return 0;
    return clampDial((weeklyIncome / bestOfType) * 100);
  }

  function efficiency(employees) {
    if (!employees || !employees.length) return 0;
    var total = 0, i;
    for (i = 0; i < employees.length; i++) total += clampDial(employees[i].effectiveness);
    return Math.round((total / employees.length) * 10) / 10;
  }

  /* Ours: the environment drifts down with staff and up with a cleaner. */
  function environment(company) {
    var staff = (company.employees || []).length;
    var base = 100 - staff * 2;
    if (company.specials && company.specials.cleaner) base += 15;
    return clampDial(base);
  }

  function advertising(company) {
    var spend = company.adSpend || 0;
    var boost = company.specials && company.specials.marketer ? 1.25 : 1;
    return clampDial(Math.sqrt(spend / 1000) * 8 * boost);
  }

  function employeeEffectiveness(company, employee) {
    var e = clampDial(employee.effectiveness);
    if (company.specials && company.specials.manager && e < 50) e = clampDial(e + 15);
    return e;
  }

  function trainerTrains(company) {
    var total = 0, i, emps = company.employees || [];
    for (i = 0; i < emps.length; i++) {
      if (emps[i].position !== "trainer") continue;
      total += clampDial(emps[i].effectiveness);
    }
    return Math.round((total / 10) * 0.1 * 100) / 100;
  }

  /* Ours: the daily report, one line per employee, read off the same dials the
     screen shows. */
  function dailyReport(company) {
    var emps = company.employees || [], rows = [], i, income = 0;
    for (i = 0; i < emps.length; i++) {
      var eff = employeeEffectiveness(company, emps[i]);
      var take = Math.round((emps[i].wage || 0) * (eff / 100) * 3);
      income += take;
      rows.push({ name: emps[i].name, position: emps[i].position, effectiveness: eff, earned: take });
    }
    var gross = Math.round(income * (environment(company) / 100) * (1 + advertising(company) / 100));
    return {
      rows: rows,
      gross: gross,
      popularity: popularity(gross, company.bestOfType || 0),
      efficiency: efficiency(emps),
      environment: environment(company),
      advertising: advertising(company),
      trains: trainerTrains(company)
    };
  }

  RC.actions.register("companyReport", function (s) {
    if (!s.player.company) throw new util.Fail("You do not run a company.");
    return dailyReport(s.player.company);
  });

  RC.companies = {
    COMPANY_TYPES: COMPANY_TYPES,
    companyType: companyType,
    SPECIAL_POSITIONS: SPECIAL_POSITIONS,
    DIALS: DIALS,
    popularity: popularity,
    efficiency: efficiency,
    environment: environment,
    advertising: advertising,
    employeeEffectiveness: employeeEffectiveness,
    trainerTrains: trainerTrains,
    dailyReport: dailyReport
  };
})(typeof window !== "undefined" ? window : globalThis);
