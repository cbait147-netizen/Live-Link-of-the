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
  const out = fn();
  return out && out.ok === false ? out : null;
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
expect("the Sunday 18:00 tick reviews the star up", sStar.player.company.stars === 6,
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
expect("a poor week takes a star down on Sunday", sDown.player.company.stars === 0,
  String(sDown.player.company.stars));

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
expect("the wage leaves the company balance", sRep.player.company.balance === 1000000 - 1000,
  String(sRep.player.company.balance));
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

const sTrain = fresh({ stars: 3, trains: 2 });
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
const broke = fresh({ trains: 2, balance: 100 });
const poor = refusal(() => act(broke, { a: "companyTrain", employeeId: "e1" }));
expect("a week of wages and ads must stay in the balance", !!poor && /week/.test(poor.message),
  poor && poor.message);
expect("weeklyReserve is seven days of wages and advertising", C.weeklyReserve(company({ adSpend: 100 })) === 7700,
  String(C.weeklyReserve(company({ adSpend: 100 }))));
const empty = fresh({ trains: 0 });
const noTrain = refusal(() => act(empty, { a: "companyTrain", employeeId: "e1" }));
expect("no saved train means no training", !!noTrain && /train/i.test(noTrain.message),
  noTrain && noTrain.message);

// ---- 6. the old save -------------------------------------------------------
const old = save().migrate({ saveVersion: 3, player: { name: "Old Save", company: { type: "pub", stars: 3 } } });
expect("an old company keeps its star and gains the new fields",
  old.player.company.stars === 3 && Array.isArray(old.player.company.employees) &&
  old.player.company.balance === 0 && old.player.company.trains === 0,
  JSON.stringify(old.player.company));

const failed = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log("\n" + (results.length - failed.length) + "/" + results.length + " passed");
process.exit(failed.length ? 1 : 0);
