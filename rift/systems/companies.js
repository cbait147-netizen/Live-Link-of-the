/* M18 - systems/companies.js
 *
 * A company's stars, its four dials, its special positions, its daily report
 * and its director's trains.
 *
 * Owns:  COMPANY_TYPES, SPECIAL_POSITIONS, DIALS, popularity, efficiency,
 *        environment, advertising, employeeEffectiveness, trainerTrains,
 *        effPart, efficiencyFor, directorStats, ranking, starsFromGross,
 *        starCap, runReport, reportFor, weeklyReview, dayTick, companyTrain,
 *        weeklyReserve, and the "companyReport" and "companyTrain" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.save.
 * Exposes: RC.companies.
 *
 * Torn numbers, with the page they came from:
 *   - Popularity is the company's weekly income as a percentage of the highest
 *     weekly income in its own type, whatever the ratings are.
 *   - The ranking is 0 to 10 stars, read from gross profit. A company can only
 *     reach a cap set by the gross revenue it has made over its lifetime, and
 *     the stars are reviewed every Sunday just after 18:00 TCT.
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
 *   Source: https://wiki.torn.com/wiki/Company
 *           https://wiki.torn.com/wiki/Companies
 *           https://wiki.torn.com/wiki/Working_Stats
 *
 * Ours, not Torn's: the gross-profit thresholds for each star, the size of the
 * lifetime-revenue cap step, the exact weighting of the dials into a weekly
 * income, the wage share of gross, the business-course bonus, the addiction and
 * inactivity penalties, and the report layout. The pages print the shape of
 * each rule, not its arithmetic.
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

  var SPECIAL_POSITIONS = [
    { id: "cleaner", name: "Cleaner", effect: "Helps keep your environment up" },
    { id: "manager", name: "Manager", effect: "Increases the effectiveness of underperforming employees" },
    { id: "marketer", name: "Marketer", effect: "Increases the effectiveness of your advertising budget" },
    { id: "secretary", name: "Secretary", effect: "Shows how much each employee earns you, in detail" },
    { id: "trainer", name: "Trainer", effect: "Generates 0.1 trains for every 10 effectiveness, summed over all trainers" }
  ];

  var DIALS = ["popularity", "efficiency", "effectiveness", "environment", "advertising"];

  var STAR_MAX = 10;
  /* Ours: the gross profit a company needs in a week for each star. */
  var STAR_STEPS = [5000, 15000, 40000, 90000, 200000, 400000, 750000, 1300000, 2200000, 3500000];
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

  /* Torn: lifetime revenue caps the star a company can reach. */
  function starCap(lifetimeGross) {
    return util.clamp(1 + Math.floor(Math.max(0, lifetimeGross || 0) / CAP_STEP), 1, STAR_MAX);
  }

  /* Torn: every Sunday just after 18:00 TCT the stars move up or down. */
  function weeklyReview(s, now) {
    var c = s.player && s.player.company;
    if (!c) return null;
    if (now == null) now = RC.env.now();
    var day = RC.clock.dayKey(now);
    if (c.lastStarWeek === day) return null;
    var d = new Date(now);
    if (d.getUTCDay() !== 0 || d.getUTCHours() < REPORT_HOUR) return null;
    var before = starCount(c.stars);
    var target = before;
    /* A company with no staff and no takings has no form to judge, so it keeps
       its star instead of falling to nothing. */
    if ((c.employees || []).length || (c.weekGross || 0) > 0) {
      target = Math.min(starsFromGross(c.weekGross || 0), starCap(c.gross || 0));
    }
    c.stars = target;
    c.weekGross = 0;
    c.lastStarWeek = day;
    return { before: before, after: target, direction: target > before ? "up" : target < before ? "down" : "same" };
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
    var wages = 0, income = 0;

    for (i = 0; i < emps.length; i++) {
      var e = emps[i];
      e.effectiveness = efficiencyFor(s, c, e, now);
      var gainP = Math.round((e.reqPrimary || 0) * e.effectiveness / 100);
      var gainS = Math.round((e.reqSecondary || 0) * e.effectiveness / 100);
      e.work = e.work || {};
      e.work[e.primary] = (e.work[e.primary] || 0) + gainP;
      e.work[e.secondary] = (e.work[e.secondary] || 0) + gainS;
      e.points = (e.points || 0) + stars;
      var owed = Math.max(0, e.wage || 0);
      var paid = Math.min(owed, Math.max(0, c.balance || 0));
      c.balance = (c.balance || 0) - paid;
      wages += paid;
      income += Math.round(paid * (e.effectiveness / 100) * 3);
      rows.push({
        id: e.id, name: e.name, position: e.position,
        effectiveness: e.effectiveness, gained: [gainP, gainS],
        wage: owed, paid: paid, points: stars
      });
    }

    var gross = Math.round(income * (environment(c) / 100) * (1 + advertising(c) / 100));
    c.gross = (c.gross || 0) + gross;
    c.weekGross = (c.weekGross || 0) + gross;
    var extra = Math.floor(trainerTrains(c));
    c.trains = Math.min(TRAIN_CAP, (c.trains || 0) + stars + extra);
    c.points = (c.points || 0) + stars;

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
      popularity: popularity(gross, c.bestOfType || 0),
      efficiency: efficiency(emps),
      environment: environment(c),
      advertising: advertising(c),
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
    var emps = c.employees || [], emp = null, i;
    for (i = 0; i < emps.length; i++) if (emps[i].id === employeeId) emp = emps[i];
    if (!emp) throw new util.Fail("That employee is not on your staff.");
    if (emp.isDirector) throw new util.Fail("You cannot train yourself.");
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

  RC.companies = {
    COMPANY_TYPES: COMPANY_TYPES,
    companyType: companyType,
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
