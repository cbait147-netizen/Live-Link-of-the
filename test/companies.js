/* M18: the companies. This file checks the 39 types are untouched, the stars
   and their Sunday review, the 18:00 report and its snapshot, the efficiency
   formula, the director's stats, his trains and the 20-train cap. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.Response = w.Response || Response;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
w.scrollTo = () => {};

require(path.join(root, "test", "load"))(w);

const RC = w.RC;
const C = RC.companies;
const DAY = RC.util.DAY;
const HOUR = RC.util.HOUR;
/* 4 January 2026 is a Sunday, which is the day the stars are reviewed. */
const SUNDAY = Date.UTC(2026, 0, 4, 0, 0, 0);
let NOW = SUNDAY + 12 * HOUR;
RC.env.provide(() => NOW, () => 0.5);

const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const save = () => RC.save;
const act = (s, body) => RC.actions.apply(s, body);
const at = (h, dayOffset) => SUNDAY + (dayOffset || 0) * DAY + h * HOUR;

function refusal(fn) {
  try {
    const out = fn();
    return out && out.ok === false ? out : null;
  } catch (e) {
    return e && e.message ? { ok: false, message: e.message } : null;
  }
}
function tick(s, when) {
  s.lastTick = when - 60 * 1000;
  return RC.clock.tick(s, when);
}

/* ---- the fixture company ---------------------------------------------------
   The module owns no company creation yet, so the test builds the shape the
   report writes: a director, a staff list, a balance and the two dials it
   reads. */
function employee(over) {
  return Object.assign({
    id: "e1", name: "Ann", position: "sales",
    primary: "manual", secondary: "intelligence",
    reqPrimary: 100, reqSecondary: 50,
    work: { manual: 100, intelligence: 50, endurance: 0 },
    wage: 1000, seatedAt: NOW, lastActiveAt: NOW, addiction: 0, points: 0, trains: 0
  }, over);
}
function company(over) {
  return Object.assign({
    type: "pub", stars: 0, gross: 0, weekGross: 0, balance: 1000000,
    adSpend: 0, trains: 0, points: 0, specials: {}, employees: [employee()]
  }, over);
}
function fresh(over) {
  const s = save().newGame();
  s.player.company = company(over);
  return s;
}

// ---- 1. the type list and the header ---------------------------------------
expect("the table holds all 39 company types", C.COMPANY_TYPES.length === 39, String(C.COMPANY_TYPES.length));
const oil = C.companyType("oil_rig");
expect("the Oil Rig keeps its printed cost and size", oil && oil.cost === 10500000000 && oil.size === 12,
  oil && oil.cost + " / " + oil.size);
const candle = C.companyType("candle_shop");
expect("the Candle Shop is still the cheapest at 500,000 for 4",
  candle && candle.cost === 500000 && candle.size === 4);
const header = fs.readFileSync(path.join(root, "rift", "systems", "companies.js"), "utf8");
expect("the header no longer claims the 39 types are missing",
  header.indexOf("are not on this page") === -1 && header.indexOf("end of") !== -1);

// ---- 2. the stars ----------------------------------------------------------
expect("no gross profit is no star", C.starsFromGross(0) === 0, String(C.starsFromGross(0)));
expect("the first gross step is 1 star", C.starsFromGross(C.STAR_STEPS[0]) === 1);
expect("the last gross step is 10 stars", C.starsFromGross(C.STAR_STEPS[9]) === 10,
  String(C.starsFromGross(C.STAR_STEPS[9])));
expect("the lifetime cap starts at 1 star", C.starCap(0) === 1, String(C.starCap(0)));
expect("each lifetime step lifts the cap by one", C.starCap(C.CAP_STEP * 4) === 5, String(C.starCap(C.CAP_STEP * 4)));
expect("the cap stops at 10", C.starCap(1e12) === 10, String(C.starCap(1e12)));

const sStar = fresh({ stars: 1, gross: 5e6, weekGross: 400000 });
tick(sStar, at(17));
expect("no review before 18:00 on a Sunday", sStar.player.company.stars === 1, String(sStar.player.company.stars));
tick(sStar, at(18));
expect("the Sunday 18:00 tick reviews the star up one step", sStar.player.company.stars === 2,
  String(sStar.player.company.stars));
expect("the review records the week", sStar.player.company.lastStarWeek === "2026-1-4",
  sStar.player.company.lastStarWeek);

const sCap = fresh({ stars: 1, gross: 0, weekGross: 2e6 });
tick(sCap, at(18));
expect("the lifetime cap holds the star down", sCap.player.company.stars === 1,
  String(sCap.player.company.stars));

const sWeekday = fresh({ stars: 2, gross: 5e6, weekGross: 400000 });
tick(sWeekday, at(18, 1));
expect("a Monday tick reviews nothing", sWeekday.player.company.stars === 2,
  String(sWeekday.player.company.stars));

const sDown = fresh({ stars: 5, gross: 5e6, weekGross: 1000 });
tick(sDown, at(18));
expect("a poor week takes one star down on Sunday", sDown.player.company.stars === 4,
  String(sDown.player.company.stars));

// ---- 2b. the weekly standing between companies of one type --------------
/* Six rows make the type large enough for the ranking; the player's row is the
   one with the id "player". */
function ranked(over, others) {
  const s = fresh(over);
  const rows = others.map((g, i) => ({ id: "c" + (i + 1), weekGross: g }));
  rows.push({ id: "player", weekGross: s.player.company.weekGross });
  s.world = { companyStandings: { pub: rows } };
  return s;
}
const top = ranked({ stars: 5, gross: 1e7, weekGross: 900000 }, [500000, 400000, 300000, 200000, 100000]);
const topOut = C.weeklyReview(top, at(18));
expect("the top three of the type gain a star", top.player.company.stars === 6 && topOut.rank === 1,
  JSON.stringify(topOut));
const bottom = ranked({ stars: 5, gross: 1e7, weekGross: 10000 }, [900000, 500000, 400000, 300000, 200000]);
const bottomOut = C.weeklyReview(bottom, at(18));
expect("the bottom three of the type lose a star", bottom.player.company.stars === 4 && bottomOut.rank === 6,
  JSON.stringify(bottomOut));
const mid = ranked({ stars: 5, gross: 1e7, weekGross: 250000 },
  [900000, 500000, 400000, 300000, 200000, 150000, 100000]);
const midOut = C.weeklyReview(mid, at(18));
expect("the middle of the type keeps its star", mid.player.company.stars === 5 && midOut.rank === 5,
  JSON.stringify(midOut));
const jump = ranked({ stars: 5, gross: 1e7, weekGross: 900000 }, [1, 1, 1, 1, 1]);
C.weeklyReview(jump, at(18));
expect("a jump is still one star, not five", jump.player.company.stars === 6,
  String(jump.player.company.stars));
const topTen = ranked({ stars: 10, gross: 1e7, weekGross: 900000 }, [1, 1, 1, 1, 1]);
C.weeklyReview(topTen, at(18));
expect("a top place never goes over ten stars", topTen.player.company.stars === 10,
  String(topTen.player.company.stars));
const floor = ranked({ stars: 0, gross: 1e7, weekGross: 1 }, [900000, 1, 1, 1, 1]);
C.weeklyReview(floor, at(18));
expect("a bottom place never goes under zero stars", floor.player.company.stars === 0,
  String(floor.player.company.stars));
const capTop = ranked({ stars: 4, gross: 0, weekGross: 900000 }, [1, 1, 1, 1, 1]);
C.weeklyReview(capTop, at(18));
expect("a top place stops at the lifetime cap", capTop.player.company.stars === 4,
  String(capTop.player.company.stars));
const small = fresh({ stars: 4, gross: 1e7, weekGross: 2000000 });
small.world = { companyStandings: { pub: [
  { id: "c1", weekGross: 100 }, { id: "c2", weekGross: 200 },
  { id: "c3", weekGross: 300 }, { id: "c4", weekGross: 400 },
  { id: "player", weekGross: 2000000 }
] } };
const smallOut = C.weeklyReview(small, at(18));
expect("a type with fewer than six companies falls back to the gross steps, one star at most",
  small.player.company.stars === 5 && smallOut.count === 5, JSON.stringify(smallOut));

expect("rankedStars reads a top place as one star up",
  C.rankedStars(3, 2, 8, 900000, 1e7) === 4 && C.rankedStars(3, 4, 8, 1, 1e7) === 3 &&
  C.rankedStars(3, 7, 8, 1, 1e7) === 2, "ranked");
const sStand = fresh({ type: "pub", stars: 3, weekGross: 400000 });
tick(sStand, at(18, 1));
const rows = C.standingsOf(sStand, "pub");
const ownRow = rows.filter((r) => r.id === "player")[0];
expect("the 18:00 tick writes the week's gross into s.world.companyStandings",
  Array.isArray(rows) && !!ownRow && ownRow.weekGross > 0 && typeof ownRow.id === "string",
  JSON.stringify(rows));
expect("the standings sit on the company type",
  sStand.world && sStand.world.companyStandings && Array.isArray(sStand.world.companyStandings.pub), "world");
expect("popularity reads a number, not zero",
  sStand.player.company.report.popularity > 0 &&
  C.bestOfType(sStand, "pub", 0) > 0,
  String(sStand.player.company.report.popularity));
const sLeader = fresh({ type: "pub", stars: 3 });
sLeader.world = { companyStandings: { pub: [
  { id: "c1", weekGross: 100000 }, { id: "c2", weekGross: 50000 }
] } };
const leadRep = C.runReport(sLeader, at(18, 1));
expect("the best of the type comes from the standings and popularity is a number",
  sLeader.player.company.bestOfType >= 100000 && leadRep.popularity > 0 &&
  leadRep.popularity <= 100,
  sLeader.player.company.bestOfType + " / " + leadRep.popularity);

// ---- 3. the report at 18:00 and its snapshot -------------------------------
const sRep = fresh({ stars: 2 });
const beforeWork = (sRep.player.work && sRep.player.work.manual) || 0;
tick(sRep, at(17, 1));
expect("no report is written before 18:00", sRep.player.company.report == null);
tick(sRep, at(18, 1));
const rep = sRep.player.company.report;
expect("the 18:00 tick writes the report", !!rep && rep.day === "2026-1-5", rep && rep.day);
expect("the report pays a wage", !!rep && rep.wages === 1000 && rep.rows[0].paid === 1000,
  rep && String(rep.wages));
expect("the wage leaves the company balance and the day's takings land in it",
  sRep.player.company.balance === 1000000 - 1000 + rep.gross && rep.gross > 0,
  String(sRep.player.company.balance));
expect("the customers are the units sold", rep.customers === 5 && rep.sold.length === 1,
  rep.customers + " / " + JSON.stringify(rep.sold));
expect("the report hands out one job point per star", !!rep && rep.rows[0].points === 2 &&
  sRep.player.company.employees[0].points === 2, rep && String(rep.rows[0].points));
expect("the director earns his stars' stats", sRep.player.work.manual === beforeWork + 10,
  String(sRep.player.work.manual - beforeWork));
expect("the director earns one job point per star", sRep.player.company.points === 2,
  String(sRep.player.company.points));

const snap = act(sRep, { a: "companyReport" });
const kept = snap.rows[0].effectiveness;
sRep.player.company.employees[0].work.manual = 10000;
sRep.player.company.employees[0].work.intelligence = 10000;
const again = act(sRep, { a: "companyReport" });
expect("companyReport reads the snapshot, not the live stats",
  again.rows[0].effectiveness === kept && again.at === snap.at,
  kept + " vs " + again.rows[0].effectiveness);
expect("a second tick on the same day writes no new report",
  (function () {
    const old = sRep.player.company.report;
    tick(sRep, at(19, 1));
    return sRep.player.company.report === old;
  })());

// ---- 4. the efficiency formula --------------------------------------------
expect("a stat on its requirement scores 45", C.effPart(100, 100) === 45, String(C.effPart(100, 100)));
expect("half the requirement scores 22", C.effPart(50, 100) === 22, String(C.effPart(50, 100)));
expect("double the requirement scores 50", C.effPart(200, 100) === 50, String(C.effPart(200, 100)));
expect("matching stats give 90 for the position",
  (function () {
    const s = fresh();
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW) === 90;
  })(), String((function () {
    const s = fresh();
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW);
  })()));
expect("Settled In adds 1 after a day",
  (function () {
    const s = fresh({ employees: [employee({ seatedAt: NOW - DAY - 1000 })] });
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW) === 91;
  })());
expect("Settled In stops at 10",
  (function () {
    const s = fresh({ employees: [employee({ seatedAt: NOW - 40 * DAY })] });
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW) === 100;
  })());
const sEdu = fresh({ employees: [employee({ seatedAt: NOW - 40 * DAY })] });
sEdu.player.courses = ["bus1100", "bus2300", "bus2600"];
expect("the director's business courses add 12", C.directorEducation(sEdu) === 12, String(C.directorEducation(sEdu)));
expect("a merit adds one effectiveness each",
  (function () {
    const s = fresh();
    s.player.meritSpent.employeeEffectiveness = 3;
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW) === 93;
  })());
expect("addiction takes 5 off at 50",
  (function () {
    const s = fresh({ employees: [employee({ addiction: 50 })] });
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW) === 85;
  })());
expect("inactivity takes 3 off after three days",
  (function () {
    const s = fresh({ employees: [employee({ lastActiveAt: NOW - 3 * DAY })] });
    return C.efficiencyFor(s, s.player.company, s.player.company.employees[0], NOW) === 87;
  })());
expect("a manager lifts an underperforming employee past the report",
  (function () {
    const s = fresh({ specials: { manager: true }, employees: [employee({ work: { manual: 50, intelligence: 25, endurance: 0 } })] });
    const e = s.player.company.employees[0];
    return C.efficiencyFor(s, s.player.company, e, NOW) === 59;
  })());

// ---- 5. the trains and the training ---------------------------------------
expect("the train cap is 20", C.TRAIN_CAP === 20);
expect("the report makes one train per star and holds the cap",
  (function () {
    const s = fresh({ stars: 9, trains: 18 });
    tick(s, at(18, 1));
    return s.player.company.trains === 20;
  })(), "cap");
const sTr = fresh({ stars: 3, trains: 0, employees: [employee({ position: "trainer", seatedAt: NOW - 40 * DAY, lastActiveAt: NOW + 40 * DAY })] });
tick(sTr, at(18, 1));
expect("a trainer adds a train", sTr.player.company.trains === 4, String(sTr.player.company.trains));
expect("ranking gives 1 job point a star and the director's stats",
  C.ranking(3).jobPoints === 3 && C.ranking(3).directorStats === 20,
  JSON.stringify(C.ranking(3)));
expect("5 stars or more give the top director stats",
  C.directorStats(5) === 50 && C.directorStats(10) === 50 && C.directorStats(0) === 0);

const sTrain = fresh({ stars: 3, trains: 2, employees: [employee({ seatedAt: NOW - 4 * DAY, lastActiveAt: NOW })] });
const trainsBefore = sTrain.player.company.trains;
const tr = act(sTrain, { a: "companyTrain", employeeId: "e1" });
expect("a train gives 50 primary and 25 secondary",
  tr.ok === true && sTrain.player.company.employees[0].work.manual === 150 &&
  sTrain.player.company.employees[0].work.intelligence === 75,
  JSON.stringify(sTrain.player.company.employees[0].work));
expect("a train comes off the saved stock", sTrain.player.company.trains === trainsBefore - 1,
  String(sTrain.player.company.trains));
const self = refusal(() => act(sTrain, { a: "companyTrain", employeeId: "director" }));
expect("the director cannot train himself", !!self && /yourself/i.test(self.message),
  self && self.message);
const broke = fresh({ trains: 2, balance: 100, employees: [employee({ seatedAt: NOW - 4 * DAY, lastActiveAt: NOW })] });
const poor = refusal(() => act(broke, { a: "companyTrain", employeeId: "e1" }));
expect("a week of wages and ads must stay in the balance", !!poor && /week/.test(poor.message),
  poor && poor.message);
expect("weeklyReserve is seven days of wages and advertising", C.weeklyReserve(company({ adSpend: 100 })) === 7700,
  String(C.weeklyReserve(company({ adSpend: 100 }))));
const empty = fresh({ stars: 3, trains: 0, employees: [employee({ seatedAt: NOW - 4 * DAY, lastActiveAt: NOW })] });
const noTrain = refusal(() => act(empty, { a: "companyTrain", employeeId: "e1" }));
expect("no saved train means no training", !!noTrain && /train/i.test(noTrain.message),
  noTrain && noTrain.message);

// ---- 6. the old save -------------------------------------------------------
const old = save().migrate({ saveVersion: 3, player: { name: "Old Save", company: { type: "pub", stars: 3 } } });
expect("an old company keeps its star and gains the new fields",
  old.player.company.stars === 3 && Array.isArray(old.player.company.employees) &&
  old.player.company.balance === 0 && old.player.company.trains === 0,
  JSON.stringify(old.player.company));

// ---- 7. the ranks ----------------------------------------------------------
const noRanks = C.COMPANY_TYPES.filter((t) => C.positionsOf(t.id).length < 5);
expect("every company has its ranks", noRanks.length === 0, noRanks.map((t) => t.id).join(","));
expect("Candle Shop keeps its six printed ranks", C.positionsOf("candle_shop").length === 6,
  String(C.positionsOf("candle_shop").length));
expect("Cruise Line keeps its thirteen ranks", C.positionsOf("cruise_line").length === 13,
  String(C.positionsOf("cruise_line").length));
expect("Private Security Firm keeps its eleven ranks", C.positionsOf("private_security_firm").length === 11,
  String(C.positionsOf("private_security_firm").length));
const unsorted = [];
C.COMPANY_TYPES.forEach((t) => {
  const rows = C.positionsOf(t.id);
  for (let i = 1; i < rows.length; i++) {
    if (rows[i - 1].reqPrimary < rows[i].reqPrimary) unsorted.push(t.id + "/" + rows[i].name);
  }
});
expect("every rank list runs down by the primary stat", unsorted.length === 0, unsorted.join("; "));
const chandler = C.positionNamed("candle_shop", "Chandler");
expect("the Chandler asks 4,500 MAN / 2,250 INT and gains 42 / 21",
  chandler && chandler.reqPrimary === 4500 && chandler.primary === "MAN" &&
  chandler.reqSecondary === 2250 && chandler.secondary === "INT" &&
  chandler.gainPrimary === 42 && chandler.gainSecondary === 21,
  chandler && JSON.stringify(chandler));

// ---- 8. the halving rule and its three exceptions --------------------------
const offHalf = [];
C.COMPANY_TYPES.forEach((t) => {
  C.positionsOf(t.id).forEach((p) => {
    const ex = C.SECONDARY_EXCEPTIONS[t.id] && C.SECONDARY_EXCEPTIONS[t.id][p.name];
    const want = ex != null ? ex : p.reqPrimary / 2;
    if (p.reqSecondary !== want) offHalf.push(t.id + "/" + p.name + " " + p.reqSecondary + " vs " + want);
  });
});
expect("the secondary stat is half the primary, with three exceptions", offHalf.length === 0, offHalf.join("; "));
expect("the Detective Agency's Private Investigator has 22,500 secondary",
  C.positionNamed("detective_agency", "Private Investigator").reqSecondary === 22500);
expect("the Mining Corporation's Site Manager has 48,750 secondary",
  C.positionNamed("mining_corporation", "Site Manager").reqSecondary === 48750);
const liaison = C.positionNamed("private_security_firm", "Company Liaison");
expect("the Company Liaison keeps the page's 57,500 INT / 115,000 END and 34 / 68",
  liaison && liaison.primary === "INT" && liaison.reqPrimary === 57500 &&
  liaison.secondary === "END" && liaison.reqSecondary === 115000 &&
  liaison.gainPrimary === 34 && liaison.gainSecondary === 68,
  liaison && JSON.stringify(liaison));

// ---- 9. the five specials --------------------------------------------------
const badLadder = C.COMPANY_TYPES.filter((t) => {
  const rows = C.specialsOf(t.id);
  /* Issue #65 removed the Bursar perk (25 casino tokens), the only 1-star row
     of the Cruise Line; every other company keeps the five-step ladder. */
  if (t.id === "cruise_line") return rows.map((r) => r.stars).join(",") !== "3,5,7,10";
  return rows.length !== 5 || rows.map((r) => r.stars).join(",") !== "1,3,5,7,10";
});
expect("every company keeps its specials ladder; Cruise Line drops its 1-star Bursar", badLadder.length === 0,
  badLadder.map((t) => t.id).join(","));
const noPassive = C.COMPANY_TYPES.filter((t) => !C.specialsOf(t.id).some((r) => r.passive));
expect("all but the Sweet Shop have a passive special; its page lists none",
  noPassive.length === 1 && noPassive[0].id === "sweet_shop",
  noPassive.map((t) => t.id).join(","));
const paidNoCost = [];
C.COMPANY_TYPES.forEach((t) => C.specialsOf(t.id).forEach((r) => {
  if (!r.passive && !(r.cost > 0)) paidNoCost.push(t.id + "/" + r.name);
  if (r.passive && r.cost !== null) paidNoCost.push(t.id + "/" + r.name + " passive with a cost");
}));
expect("a paid special prints its cost and a passive one prints none", paidNoCost.length === 0,
  paidNoCost.join("; "));
const warming = C.specialAt("candle_shop", 1);
const meditation = C.specialAt("candle_shop", 10);
expect("the Candle Shop's 1 star costs 1 and its 10 star costs 250",
  warming && warming.name === "Warming Therapy" && warming.cost === 1 &&
  meditation && meditation.cost === 250, JSON.stringify([warming, meditation]));
expect("the Candle Shop's 3 star Illumination is passive",
  C.specialAt("candle_shop", 3).passive === true && C.specialAt("candle_shop", 3).cost === null);
expect("the Private Security Firm's 10 star is 3 mission credits",
  /3 mission credits/i.test(C.specialAt("private_security_firm", 10).effect));

// ---- 10. the job points ----------------------------------------------------
const sPts = fresh({ stars: 3 });
expect("a company starts with no job points", C.dailyPoints(sPts, NOW) === 0,
  String(C.dailyPoints(sPts, NOW)));
tick(sPts, at(18, 1));
expect("the 18:00 report pays one job point a star into the store", C.dailyPoints(sPts) === 3,
  String(C.dailyPoints(sPts)));
C.spendCompanyPoints(sPts, at(18, 1), 2, false);
expect("spending takes the points from the store", C.dailyPoints(sPts) === 1,
  String(C.dailyPoints(sPts)));
const sMoved = sPts;
sMoved.player.company = company({ type: "pub", stars: 3 });
expect("the points move to another company of the same type", C.dailyPoints(sMoved) === 1,
  String(C.dailyPoints(sMoved)));
sMoved.player.company = company({ type: "zoo", stars: 3 });
expect("a company of another type has its own store", C.dailyPoints(sMoved) === 0,
  String(C.dailyPoints(sMoved)));
const sAcc = fresh({ stars: 3 });
tick(sAcc, at(18, 1));
tick(sAcc, at(18, 2));
expect("the points add up over the days and the star count never resets them",
  C.dailyPoints(sAcc) === 6, String(C.dailyPoints(sAcc)));
tick(sAcc, at(0, 3));
expect("00:00 alone pays nothing; the points come with the report",
  C.dailyPoints(sAcc) === 6, String(C.dailyPoints(sAcc)));

const sEnergy = fresh({ stars: 1 });
sEnergy.player.companyPoints = { pub: { points: 500, energy: 99, energyDay: "2026-1-4" } };
const lastEnergy = C.spendCompanyPoints(sEnergy, NOW, 1, true);
expect("an energy special may use the last of its 100 points a day",
  lastEnergy.ok === true && lastEnergy.energy === 100, String(lastEnergy.energy));
const overEnergy = refusal(() => C.spendCompanyPoints(sEnergy, NOW, 1, true));
expect("an energy special is capped at 100 points a day", !!overEnergy && /100/.test(overEnergy.message),
  overEnergy && overEnergy.message);
sEnergy.player.companyPoints.pub.energy = 0;
const lunch = C.buySpecial(sEnergy, 1, NOW);
expect("a paid special costs its points and pays its effect",
  lunch.ok === true && lunch.cost === 1 && lunch.granted === "energy" && lunch.gained === 3,
  JSON.stringify(lunch));
const sGrant = fresh({ stars: 1 });
sGrant.player.energy = 10;
sGrant.player.companyPoints = { pub: { points: 50, energy: 0, energyDay: "2026-1-4" } };
const granted = C.buySpecial(sGrant, 1, NOW);
expect("the paid special lands on the player and stays there",
  granted.granted === "energy" && sGrant.player.energy === 13 &&
  C.hasSpecial(sGrant, "pub", "Pub Lunch") && C.dailyPoints(sGrant) === 49,
  JSON.stringify({ energy: sGrant.player.energy, points: C.dailyPoints(sGrant) }));
sGrant.player.company = null;
expect("the paid special is still on the player after he leaves",
  C.hasSpecial(sGrant, "pub", "Pub Lunch") === true, "left");
sEnergy.player.company.stars = 3;
const passive = refusal(() => C.buySpecial(sEnergy, 3, NOW));
expect("a passive special has nothing to buy", !!passive && /passive/i.test(passive.message),
  passive && passive.message);

// ---- 11. the wage cap and the upgrades -------------------------------------
const sWage = fresh();
const rWage = act(sWage, { a: "companyWage", employeeId: "e1", wage: 30000000 });
expect("a wage stops at 25,000,000", rWage.ok === true && sWage.player.company.employees[0].wage === 25000000,
  String(sWage.player.company.employees[0].wage));
expect("clampWage keeps a smaller wage", C.clampWage(1200) === 1200, String(C.clampWage(1200)));

expect("the Candle Shop's size stage 1 is 50,000 and stage 6 is 300,000",
  C.upgradePrice("candle_shop", "size", 1) === 50000 && C.upgradePrice("candle_shop", "size", 6) === 300000,
  String(C.upgradePrice("candle_shop", "size", 6)));
expect("a staff room stage 1 is 2.5% of the price and a warehouse stage 1 is 5%",
  C.upgradePrice("candle_shop", "staff", 1) === 12500 && C.upgradePrice("candle_shop", "store", 1) === 25000,
  C.upgradePrice("candle_shop", "staff", 1) + " / " + C.upgradePrice("candle_shop", "store", 1));
expect("the Oil Rig's size stage 6 is 10% of 10.5 billion times six",
  C.upgradePrice("oil_rig", "size", 6) === 6300000000, String(C.upgradePrice("oil_rig", "size", 6)));
expect("there are six stages and no seventh",
  C.UPGRADE_STEPS === 6 && C.upgradePrice("candle_shop", "size", 7) === null);

// ---- 12. the pages with no warehouse table --------------------------------
const noStock = C.COMPANIES_WITHOUT_WAREHOUSE.filter((id) => C.hasWarehouseUpgrades(id));
expect("twelve companies publish no warehouse upgrade table",
  C.COMPANIES_WITHOUT_WAREHOUSE.length === 12 && noStock.length === 0,
  C.COMPANIES_WITHOUT_WAREHOUSE.join(","));
expect("the twelve are the ones the user listed",
  C.COMPANIES_WITHOUT_WAREHOUSE.join(",") ===
  "amusement_park,cruise_line,detective_agency,fitness_center,hair_salon,law_firm,logistics_management,nightclub,private_security_firm,property_broker,pub,television_network");
expect("every company page prints a stock table",
  C.COMPANY_TYPES.filter((t) => C.hasStockTable(t.id)).length === 39,
  String(C.COMPANY_TYPES.filter((t) => C.hasStockTable(t.id)).length));
expect("a company with no warehouse table has no warehouse price",
  C.upgradePrice("pub", "store", 1) === null && C.upgradePrice("candle_shop", "store", 1) === 25000,
  String(C.upgradePrice("pub", "store", 1)));
expect("the column header no longer claims the twelve have no stock table",
  header.indexOf("print no Warehouse Upgrades table") !== -1 &&
  header.indexOf("publish no stock table") === -1, "header");

// ---- 13. the size ladder from each company page ---------------------------
const badLadders = C.COMPANY_TYPES.filter((t) => {
  const rows = C.sizeLadder(t.id);
  return rows.length !== 6 || rows.some((n) => !(n > t.size));
});
expect("every company prints six size stages above its startup size", badLadders.length === 0,
  badLadders.map((t) => t.id).join(","));
expect("the Candle Shop goes 4 to 10 one at a time", C.sizeLadder("candle_shop").join(",") === "5,6,7,8,9,10",
  C.sizeLadder("candle_shop").join(","));
expect("the Oil Rig steps by three from 12 to 30", C.sizeLadder("oil_rig").join(",") === "15,18,21,24,27,30",
  C.sizeLadder("oil_rig").join(","));
expect("the Clothing Store page skips 9 as printed", C.sizeLadder("clothing_store").join(",") === "6,7,8,10,11,12",
  C.sizeLadder("clothing_store").join(","));
expect("the Cruise Line goes 6, 7, 9, 10, 12, 13, 15",
  C.sizeLadder("cruise_line").join(",") === "7,9,10,12,13,15", C.sizeLadder("cruise_line").join(","));

const sUp = fresh({ type: "pub", stars: 3 });
expect("a company starts at its startup size and stage zero",
  C.employeesAllowed(sUp.player.company) === 4 && C.stagesOf(sUp.player.company).size === 0,
  String(C.employeesAllowed(sUp.player.company)));
const up1 = act(sUp, { a: "companyUpgrade", kind: "size" });
expect("companyUpgrade buys stage one and stores it on the company",
  up1.ok === true && up1.stage === 1 && sUp.player.company.upgrades.size === 1 &&
  up1.price === 125000 && sUp.player.company.balance === 1000000 - 125000,
  JSON.stringify(up1));
expect("stage one lifts the staff the company may hold",
  C.employeesAllowed(sUp.player.company) === 5, String(C.employeesAllowed(sUp.player.company)));
act(sUp, { a: "companyUpgrade", kind: "size" });
const up3 = act(sUp, { a: "companyUpgrade", kind: "size" });
expect("the second and third calls buy the next stages",
  up3.ok === true && sUp.player.company.upgrades.size === 3 && up3.employees === 7,
  JSON.stringify(up3));
const noStore = refusal(() => act(sUp, { a: "companyUpgrade", kind: "store" }));
expect("the Pub has no warehouse stage to buy", !!noStore && /warehouse/i.test(noStore.message),
  noStore && noStore.message);
const poorUp = fresh({ type: "pub", balance: 10 });
const upPoor = refusal(() => act(poorUp, { a: "companyUpgrade", kind: "size" }));
expect("an upgrade needs the company balance to cover it", !!upPoor && /balance/i.test(upPoor.message),
  upPoor && upPoor.message);
const sMax = fresh({ type: "pub", balance: 1e9 });
for (let k = 0; k < 6; k++) act(sMax, { a: "companyUpgrade", kind: "size" });
const upLast = refusal(() => act(sMax, { a: "companyUpgrade", kind: "size" }));
expect("a sixth stage is the last and there is no seventh",
  sMax.player.company.upgrades.size === 6 && !!upLast && /last stage/i.test(upLast.message),
  upLast && upLast.message);

// ---- 14. the specials do something ----------------------------------------
expect("the effect sentence is read into a grant",
  C.effectGrant("3 energy").kind === "energy" && C.effectGrant("+2 nerve").amount === 2 &&
  C.effectGrant("50 happiness").kind === "happiness" && C.effectGrant("+25% speed").kind === "flag",
  JSON.stringify(C.effectGrant("+25% speed")));

const dialBad = fresh({ type: "candle_shop", employees: [employee({ position: "Chandler" })] });
C.syncDialSpecials(dialBad.player.company);
expect("a staff list with no dial rank leaves the dials off",
  dialBad.player.company.specials.cleaner === false &&
  dialBad.player.company.specials.manager === false &&
  dialBad.player.company.specials.marketer === false,
  JSON.stringify(dialBad.player.company.specials));
const sClean = fresh({ type: "candle_shop", employees: [employee({ position: "Cleaner" })] });
C.syncDialSpecials(sClean.player.company);
expect("a Cleaner on the staff writes the environment flag",
  sClean.player.company.specials.cleaner === true &&
  C.environment(sClean.player.company) > C.environment(fresh({ type: "candle_shop" }).player.company),
  JSON.stringify(sClean.player.company.specials));
const sMark = fresh({ type: "pub", adSpend: 10000, employees: [employee({ position: "Promoter" })] });
const plainMark = fresh({ type: "pub", adSpend: 10000, employees: [employee({ position: "Bartender" })] });
C.syncDialSpecials(sMark.player.company);
C.syncDialSpecials(plainMark.player.company);
expect("a Marketer on the staff lifts advertising",
  C.advertising(sMark.player.company) > C.advertising(plainMark.player.company),
  C.advertising(sMark.player.company) + " vs " + C.advertising(plainMark.player.company));
const sMgr = fresh({ type: "candle_shop", employees: [employee({ position: "Quality Control", work: { manual: 1200, intelligence: 600, endurance: 0 } })] });
C.syncDialSpecials(sMgr.player.company);
expect("a Manager on the staff writes the manager flag",
  sMgr.player.company.specials.manager === true, JSON.stringify(sMgr.player.company.specials));

const sPass = fresh({ type: "pub", stars: 3 });
tick(sPass, at(18, 1));
expect("a passive switches on by itself once the stars allow",
  C.hasSpecial(sPass, "pub", "Drunken Master") === true, JSON.stringify(sPass.player.companySpecials));
const passiveBefore = C.hasSpecial(sPass, "pub", "Drunken Master");
sPass.player.company = null;
expect("the passive stays on the player after he leaves the company",
  passiveBefore === true && C.hasSpecial(sPass, "pub", "Drunken Master") === true, "left");
const sLow = fresh({ type: "pub", stars: 1 });
tick(sLow, at(18, 1));
expect("no passive at a star the company has not reached",
  C.hasSpecial(sLow, "pub", "Drunken Master") === false, "1 star");
const sNerve = fresh({ type: "pub", stars: 10 });
tick(sNerve, at(18, 1));
expect("the nerve passive lifts the top of the nerve bar",
  C.nerveBonus(sNerve) === 15 && RC.clock.maxNerve(sNerve) === 35,
  C.nerveBonus(sNerve) + " / " + RC.clock.maxNerve(sNerve));
const sFlag = fresh({ type: "pub", stars: 5 });
sFlag.player.companyPoints = { pub: { points: 30, energy: 0, energyDay: "2026-1-4" } };
const flag = C.buySpecial(sFlag, 5, NOW);
expect("a special with no number in its sentence is kept as a named bonus",
  flag.ok === true && flag.granted === "flag" && C.hasSpecial(sFlag, "pub", "Liquid Courage"),
  JSON.stringify(flag));

// ---- 15. the 72-hour lock --------------------------------------------------
const sLock = fresh({ type: "pub", stars: 3, trains: 2, employees: [employee({ hiredAt: NOW - DAY, seatedAt: NOW - DAY })] });
const lockedTrain = refusal(() => act(sLock, { a: "companyTrain", employeeId: "e1" }));
expect("a new hire cannot train in the first 72 hours", !!lockedTrain && /72 hours/.test(lockedTrain.message),
  lockedTrain && lockedTrain.message);
sLock.player.companyPoints = { pub: { points: 50, energy: 0, energyDay: "2026-1-4" } };
const lockedSpecial = refusal(() => act(sLock, { a: "companySpecial", stars: 1, employeeId: "e1" }));
expect("a new hire cannot use a special in the first 72 hours",
  !!lockedSpecial && /72 hours/.test(lockedSpecial.message), lockedSpecial && lockedSpecial.message);
sLock.player.company.employees[0].hiredAt = NOW - 73 * HOUR;
const freeTrain = act(sLock, { a: "companyTrain", employeeId: "e1" });
expect("after 72 hours the same employee trains", freeTrain.ok === true,
  JSON.stringify(freeTrain));
const freeSpecial = C.buySpecial(sLock, 1, NOW, "e1");
expect("after 72 hours the same employee uses a special", freeSpecial.ok === true,
  JSON.stringify(freeSpecial));

expect("the standings and the ranking are on the module",
  typeof C.standingsOf === "function" && typeof C.recordStanding === "function" &&
  typeof C.standingOf === "function" && typeof C.rankedStars === "function" &&
  typeof C.bestOfType === "function" && C.STANDING_SIZE === 6 && C.STANDING_MOVE === 3,
  "exports");

// ---- 16. the player's own 72 hours and a new hire's points ---------------
const sPlayerNew = fresh({ type: "pub", stars: 3, hiredAt: NOW - HOUR,
  employees: [employee({ hiredAt: NOW - 4 * DAY, seatedAt: NOW - 4 * DAY })] });
sPlayerNew.player.companyPoints = { pub: { points: 10, energy: 0, energyDay: "2026-1-4" } };
const namedLocked = refusal(() => C.buySpecial(sPlayerNew, 1, NOW, "e1"));
expect("the player's first 72 hours stop a special aimed at an old employee",
  !!namedLocked && /72 hours/.test(namedLocked.message), namedLocked && namedLocked.message);

expect("playerLocked reads the company's hire date",
  C.playerLocked(company({ hiredAt: NOW - HOUR }), NOW) === true &&
  C.playerLocked(company({ hiredAt: NOW - 73 * HOUR }), NOW) === false &&
  C.playerLocked(company(), NOW) === false, "lock");

const sNew = fresh({ type: "pub", stars: 3, hiredAt: NOW - HOUR,
  employees: [employee({ hiredAt: NOW - HOUR, seatedAt: NOW - HOUR })] });
sNew.player.companyPoints = { pub: { points: 50, energy: 0, energyDay: "2026-1-4" } };
const noAim = refusal(() => C.buySpecial(sNew, 1, NOW));
expect("a new hire cannot use a special that names nobody",
  !!noAim && /72 hours/.test(noAim.message), noAim && noAim.message);
expect("the refusal leaves the special store whole", C.dailyPoints(sNew) === 50,
  String(C.dailyPoints(sNew)));

tick(sNew, at(18, 1));
tick(sNew, at(18, 2));
expect("a new hire still earns his points in the first 72 hours",
  sNew.player.company.employees[0].points === 6, String(sNew.player.company.employees[0].points));
expect("the new hire's points add to the company store too", C.dailyPoints(sNew) === 56,
  String(C.dailyPoints(sNew)));

sNew.player.company.hiredAt = NOW - 73 * HOUR;
sNew.player.company.employees[0].hiredAt = NOW - 73 * HOUR;
const afterLock = C.buySpecial(sNew, 1, NOW);
expect("after 72 hours the same hire uses an unaimed special", afterLock.ok === true,
  JSON.stringify(afterLock));
expect("the points made in the 72 hours are still all there",
  sNew.player.company.employees[0].points === 6 &&
  C.dailyPoints(sNew) === 56 - afterLock.cost,
  sNew.player.company.employees[0].points + " / " + C.dailyPoints(sNew));

// ---- 17. hiring: apply, accept, decline, quit, and the levels -------------
const pubPos = C.positionsOf("pub")[0].name;
const casinoPos = C.positionsOf("adult_novelties")[0].name;

const sLevel = fresh();
sLevel.player.level = 2;
const young = refusal(() => C.companyApply(sLevel, "adult_novelties", casinoPos, NOW));
expect("a level 2 player cannot apply to a company", !!young && /level 3/.test(young.message), young && young.message);
sLevel.player.level = 3;
const applied = C.companyApply(sLevel, "adult_novelties", casinoPos, NOW);
expect("a level 3 player can apply", applied.ok === true && applied.position === casinoPos, JSON.stringify(applied));

const sCapApps = fresh();
sCapApps.player.level = C.LEVEL_TO_WORK;
const pool = C.COMPANY_TYPES.filter((t) => t.id !== "pub").slice(0, 11);
let added = 0;
pool.forEach((t, i) => {
  if (i >= 10) return;
  try { C.companyApply(sCapApps, t.id, C.positionsOf(t.id)[0].name, NOW); added += 1; } catch (e) { /* counted below */ }
});
expect("ten pending applications are allowed",
  added === 10 && C.pendingApplications(sCapApps.player.companyApplications, NOW).length === 10, String(added));
const over = refusal(() => C.companyApply(sCapApps, pool[10].id, C.positionsOf(pool[10].id)[0].name, NOW));
expect("the eleventh pending application is refused", !!over && /10 pending/.test(over.message), over && over.message);

const sExp = fresh();
sExp.player.level = 3;
C.companyApply(sExp, "adult_novelties", casinoPos, NOW);
expect("an application is still pending at 71 hours",
  C.pendingApplications(sExp.player.companyApplications, NOW + 71 * HOUR).length === 1);
expect("an application ends after 72 hours",
  C.pendingApplications(sExp.player.companyApplications, NOW + 73 * HOUR).length === 0);
const againAfter = C.companyApply(sExp, "adult_novelties", casinoPos, NOW + 73 * HOUR);
expect("the player can apply again after 72 hours", againAfter.ok === true, JSON.stringify(againAfter));

const sHire = fresh({ type: "pub" });
sHire.player.level = 9;
sHire.player.company.applications = [
  { id: "player", name: "Cody", position: pubPos, at: NOW - HOUR }
];
const tooYoung = refusal(() => C.companyAccept(sHire, "player", pubPos, NOW));
expect("a level 9 player cannot run the hiring", !!tooYoung && /level 10/.test(tooYoung.message), tooYoung && tooYoung.message);

sHire.player.level = 10;
sHire.player.company.applications = [
  { id: "player", name: "Cody", position: pubPos, at: NOW - HOUR },
  { id: "p2", name: "Bo", position: pubPos, at: NOW - HOUR }
];
sHire.player.companyApplications = [
  { id: "player", companyId: "adult_novelties", position: casinoPos, at: NOW - HOUR },
  { id: "player", companyId: "car_dealership", position: "any", at: NOW - HOUR }
];
const acc = C.companyAccept(sHire, "player", pubPos, NOW);
expect("the director accepts an applicant", acc.ok === true && sHire.player.company.employees.length === 2,
  JSON.stringify(acc));
const hired = sHire.player.company.employees[1];
expect("accept writes hiredAt on the employee", hired.hiredAt === NOW && hired.position === pubPos,
  hired.hiredAt + " / " + hired.position);
expect("the new hire is inside the 72-hour lock", C.isLocked(hired, NOW) === true);
expect("accept clears the player's other pending applications",
  C.pendingApplications(sHire.player.companyApplications, NOW).length === 0,
  String(C.pendingApplications(sHire.player.companyApplications, NOW).length));
expect("accept leaves another person's application pending",
  !!C.applicantNamed(sHire.player.company, "p2"));

const sNo = fresh();
sNo.player.level = 10;
sNo.player.company.applications = [
  { id: "player", name: "Cody", position: casinoPos, companyId: "adult_novelties", at: NOW - HOUR }
];
const dec = C.companyDecline(sNo, "player", NOW);
expect("the director declines an applicant", dec.ok === true && dec.company === "adult_novelties", JSON.stringify(dec));
const wait = refusal(() => C.companyApply(sNo, "adult_novelties", casinoPos, NOW + HOUR));
expect("a declined player waits 72 hours", !!wait && /72 hours/.test(wait.message), wait && wait.message);
const later = C.companyApply(sNo, "adult_novelties", casinoPos, NOW + 73 * HOUR);
expect("the wait ends after 72 hours", later.ok === true, JSON.stringify(later));

const quit = refusal(() => C.companyQuit(sHire));
expect("the director cannot quit", !!quit && /director/i.test(quit.message), quit && quit.message);
const left = C.companyQuit(sHire, "e1");
expect("an employee can quit", left.ok === true && sHire.player.company.employees.length === 1 &&
  sHire.player.company.employees[0].id === "player", JSON.stringify(left));
const quitAct = refusal(() => act(sHire, { a: "companyQuit" }));
expect("the companyQuit action is registered and refuses the director",
  !!quitAct && /director/i.test(quitAct.message), quitAct && quitAct.message);

// ---- 18. the vault, the stock, the sales, founding, selling and the hack ----
expect("every company type has its stock table",
  C.COMPANY_TYPES.every((t) => C.stockOf(t.id).length > 0), "stock");
expect("the Pub's beer cannot be ordered, so it has no wholesale price",
  C.stockItem("pub", "Beer")[1] === null && C.stockItem("pub", "Beer")[2] === 8, "pub");
expect("the Candle Shop tealight is 2 wholesale and 4 RRP",
  C.stockItem("candle_shop", "Tealight")[1] === 2 && C.stockItem("candle_shop", "Tealight")[2] === 4, "candle");
expect("a question mark cost is a service row too",
  C.stockItem("private_security_firm", "Training Contract")[1] === null, "psf");

const sVault = fresh({ type: "candle_shop" });
sVault.player.cash = 100000;
const dep = C.companyDeposit(sVault, 40000);
expect("a deposit moves cash into the vault", dep.ok === true && sVault.player.cash === 60000 &&
  sVault.player.company.balance === 1000000 + 40000, sVault.player.cash + " / " + sVault.player.company.balance);
const wed = C.companyWithdraw(sVault, 25000);
expect("a withdrawal moves the vault back to cash", wed.ok === true && sVault.player.cash === 85000 &&
  sVault.player.company.balance === 1015000, sVault.player.cash + " / " + sVault.player.company.balance);
expect("the vault refuses more than it holds",
  !!refusal(() => C.companyWithdraw(sVault, 5000000)), "over");
expect("a deposit needs the cash on hand",
  !!refusal(() => C.companyDeposit(sVault, 500000)), "cash");

const sShop = fresh({ type: "candle_shop" });
const badOrder = refusal(() => C.companyOrderStock(sShop, "No Such Candle", 1));
expect("an item the page does not stock cannot be ordered", !!badOrder, badOrder && badOrder.message);
const beforeBalance = sShop.player.company.balance;
const ord = C.companyOrderStock(sShop, "Tealight", 10);
expect("an order pays qty times the wholesale cost",
  ord.ok === true && ord.paid === 20 && sShop.player.company.balance === beforeBalance - 20 &&
  sShop.player.company.stock.Tealight === 10, JSON.stringify(ord));
const setP = C.companySetPrice(sShop, "Tealight", 6);
expect("a price can be set above the RRP", setP.ok === true && sShop.player.company.prices.Tealight === 6, JSON.stringify(setP));
expect("a service item cannot be ordered",
  !!refusal(() => C.companyOrderStock(fresh({ type: "pub" }), "Beer", 1)), "service");

const shopRep = C.runReport(sShop, NOW);
expect("the report sells five units for the one employee",
  shopRep.customers === 5 && shopRep.sold[0].qty === 5 && shopRep.sold[0].price === 6, JSON.stringify(shopRep.sold));
expect("the sold units leave the shelf", sShop.player.company.stock.Tealight === 5,
  String(sShop.player.company.stock.Tealight));
expect("the takings are the units at their price, times the environment and advertising",
  shopRep.gross === Math.round(30 * (C.environment(sShop.player.company) / 100) *
    (1 + C.advertising(sShop.player.company, sShop) / 100)), String(shopRep.gross));

const sFlat = fresh({ type: "candle_shop", employees: new Array(17).fill(0).map((_, i) => employee({ id: "e" + i, name: "E" + i })) });
C.companyOrderStock(sFlat, "Tealight", 200);
expect("a crowded company drops the environment under two thirds",
  C.environment(sFlat.player.company) < 67, String(C.environment(sFlat.player.company)));
const flatRep = C.runReport(sFlat, NOW);
const flatRevenue = flatRep.sold.reduce((sum, r) => sum + r.qty * r.price, 0);
expect("the environment floor keeps two thirds of the takings",
  flatRep.gross === Math.round(flatRevenue * 0.67 * (1 + C.advertising(sFlat.player.company, sFlat) / 100)) &&
  C.ENV_FLOOR === 0.67, flatRep.gross + " / " + flatRevenue);

const sAd = fresh({ type: "candle_shop", adSpend: 1000000000, weekGross: 1000000 });
sAd.world = { companyStandings: { candle_shop: [{ id: "r1", weekGross: 900000 }, { id: "r2", weekGross: 800000 }] } };
expect("the leader of the type is capped at 40 per cent", C.advertising(sAd.player.company, sAd) === 40,
  String(C.advertising(sAd.player.company, sAd)));
sAd.player.company.weekGross = 850000;
sAd.world.companyStandings.candle_shop.push({ id: "r3", weekGross: 700000 });
expect("the next place is capped 0.5 lower", C.advertising(sAd.player.company, sAd) === 39.5,
  String(C.advertising(sAd.player.company, sAd)));
sAd.player.courses = ["bus2400", "law2100"];
sAd.player.company.adSpend = 1000;
expect("BUS2400 and LAW2100 lift the advertising",
  C.advertising(sAd.player.company, sAd) === 10, String(C.advertising(sAd.player.company, sAd)));

const sWh = fresh({ type: "candle_shop" });
const noCourse = refusal(() => C.buyUpgrade(sWh, "store"));
expect("a warehouse upgrade needs BUS3130", !!noCourse && /BUS3130/.test(noCourse.message), noCourse && noCourse.message);
sWh.player.courses = ["bus3130"];
const wh = C.buyUpgrade(sWh, "store");
expect("with BUS3130 the warehouse stage is sold", wh.ok === true && sWh.player.company.upgrades.store === 1,
  JSON.stringify(wh));
expect("the paid upgrades add up for the sale price", sWh.player.company.upgradesPaid > 0,
  String(sWh.player.company.upgradesPaid));

const sFound = fresh({ type: "candle_shop" });
sFound.player.company = null;
sFound.player.level = 9;
sFound.player.cash = 600000;
expect("level 9 cannot found a company",
  !!refusal(() => C.companyFound(sFound, "candle_shop")), "level");
sFound.player.level = 10;
sFound.player.cash = 100;
expect("founding needs the cash", !!refusal(() => C.companyFound(sFound, "candle_shop")), "cash");
sFound.player.cash = 600000;
const founded = C.companyFound(sFound, "candle_shop");
const newCo = sFound.player.company;
expect("founding takes the cost and leaves an empty company",
  founded.ok === true && sFound.player.cash === 100000 && newCo.balance === 0 && newCo.stars === 0 &&
  newCo.employees.length === 0 && Object.keys(newCo.stock).length === 0, JSON.stringify(founded));
expect("a second company is refused",
  !!refusal(() => C.companyFound(sFound, "pub")), "twice");

const sSell = fresh({ type: "candle_shop", stars: 2, gross: 1000000, balance: 50000, upgradesPaid: 100000 });
sSell.player.cash = 1000;
const soldCo = C.companySellToSystem(sSell);
expect("the sale price is three quarters of the cost and upgrades, a twentieth of the revenue, and the vault",
  soldCo.amount === Math.round(0.75 * (500000 + 100000) + 0.05 * 1000000 + 50000) &&
  sSell.player.cash === 1000 + soldCo.amount && sSell.player.company === null,
  JSON.stringify(soldCo));

const sHack = fresh({ type: "software_corporation", stars: 5 });
sHack.player.cash = 0;
sHack.player.companyPoints = { software_corporation: { points: 300, energy: 0, energyDay: "2026-1-4" } };
sHack.world = { companyVaults: {
  rival: { balance: 1000000, gross: 4000000, upgrades: 250000, stars: 6, sys: false },
  guarded: { balance: 5000000, sys: true }
} };
const hacked = C.buySpecial(sHack, 5, NOW, null, "rival");
expect("the Intricate Hack takes 1 to 3 per cent of the target vault",
  hacked.ok === true && hacked.amount === 20000 && sHack.player.cash === 20000 &&
  sHack.world.companyVaults.rival.balance === 980000, JSON.stringify(hacked));
expect("the hack costs its 250 points", C.dailyPoints(sHack, "software_corporation") === 50,
  String(C.dailyPoints(sHack, "software_corporation")));
sHack.player.companyPoints.software_corporation.points = 300;
const blocked = refusal(() => C.buySpecial(sHack, 5, NOW, null, "guarded"));
expect("an SYS-protected target fails without spending a point",
  !!blocked && /SYS/.test(blocked.message) && C.dailyPoints(sHack, "software_corporation") === 300 &&
  sHack.world.companyVaults.guarded.balance === 5000000, blocked && blocked.message);
expect("a hack needs a target",
  !!refusal(() => C.buySpecial(sHack, 5, NOW)), "target");
expect("the player cannot hack his own company",
  !!refusal(() => C.buySpecial(sHack, 5, NOW, null, "player")), "own");

sHack.player.company.stars = 10;
sHack.player.companyPoints.software_corporation.points = 60;
const spy = C.buySpecial(sHack, 10, NOW, null, "rival");
expect("Corporate Espionage returns the target's vault, revenue, upgrades and stars",
  spy.ok === true && spy.balance === 980000 && spy.gross === 4000000 && spy.upgrades === 250000 &&
  spy.stars === 6 && C.dailyPoints(sHack, "software_corporation") === 10, JSON.stringify(spy));

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log("\n" + (results.length - failed.length) + "/" + results.length + " passed");
process.exit(failed.length ? 1 : 0);
