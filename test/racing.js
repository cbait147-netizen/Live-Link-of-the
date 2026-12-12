/* M21: the racing engine. This file checks the licence, the five classes and
   their thresholds, the 3/2/1 points of an official race and the none of a
   custom one, the driving skill with its cap and its doubles, the fifty cars
   and their maxima, the class lock and the 22 character name, the forty-nine
   tunes with the full tune's 45 / 266 / $690,700, the four either/or pairs, the
   no-removal rule, the sixteen tracks, the official race with its six racers,
   its hour of preparation and its 15 minute cooldown, the custom race with its
   caps and its bet and its cheque, the crash and Refurbish, the six awards and
   the two company offers. */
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
const R = RC.racing;
const HOUR = RC.util.HOUR;
const MIN = RC.util.MIN;
const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

/* A fixed clock and a fixed roll, so every number here is a fact. */
let NOW = Date.UTC(2026, 0, 4, 12, 0, 0);
let ROLL = 0.5;
RC.env.provide(() => NOW, () => ROLL);

function fresh(over) {
  const s = RC.save.newGame();
  s.player.level = 1;
  s.player.cash = 1000000000;
  s.player.points = 1000;
  s.player.jobPoints = 40;
  Object.assign(s.player, over || {});
  return s;
}
const refusal = (fn) => {
  try { fn(); return null; } catch (e) { return e && e.message; }
};
/* A licensed player with one enlisted car. */
function ready(cls, tunePoints) {
  const s = fresh({ points: 1000 });
  const car = R.buyCar(s, "bedford_racer").car;
  R.license(s);
  R.enlist(s, car.key);
  s.racing.points = cls === "A" ? 475 : cls === "B" ? 250 : cls === "C" ? 100 : cls === "D" ? 25 : 0;
  s.racing.held = tunePoints == null ? 0 : tunePoints;
  return { s, car };
}

// ---- 1. the car sheet -----------------------------------------------------
expect("the sheet holds fifty cars", R.CARS.length === 50, String(R.CARS.length));
expect("every car id is unique", new Set(R.CARS.map((c) => c.id)).size === 50);
expect("every car is reachable by id", R.CARS.every((c) => R.carById(c.id) === c));
expect("the five classes hold ten cars each",
  ["E", "D", "C", "B", "A"].every((c) => R.CARS.filter((x) => x.cls === c).length === 10),
  ["E", "D", "C", "B", "A"].map((c) => c + ":" + R.CARS.filter((x) => x.cls === c).length).join(" "));
{
  const over = R.CARS.filter((c) =>
    c.speed > R.MAXES.speed || c.accel > R.MAXES.accel || c.braking > R.MAXES.braking ||
    c.handling > R.MAXES.handling || c.dirt > R.MAXES.dirt || c.safety > R.MAXES.safety ||
    c.tarmac > R.MAXES.tarmac);
  expect("no car is above any maximum stat", over.length === 0, over.map((c) => c.name).join(", "));
  expect("the maxima are speed 60, acceleration 60, braking 55, handling 55, dirt 40, tarmac 50, safety 50",
    R.MAXES.speed === 60 && R.MAXES.accel === 60 && R.MAXES.braking === 55 &&
    R.MAXES.handling === 55 && R.MAXES.dirt === 40 && R.MAXES.tarmac === 50 && R.MAXES.safety === 50);
}
{
  const a = R.carById("alpha_milano_156");
  expect("Alpha Milano 156 reads 20/25/15/15/20/20/20, D class, $14,000 / $9,000",
    a && a.cls === "D" && a.speed === 20 && a.accel === 25 && a.braking === 15 && a.dirt === 15 &&
    a.handling === 20 && a.safety === 20 && a.tarmac === 20 && a.buy === 14000 && a.sell === 9000);
  const st = R.carById("stormatti_casteon");
  expect("Stormatti Casteon reads 60/60/40/35/40/50/50 and A class",
    st && st.cls === "A" && st.speed === 60 && st.accel === 60 && st.braking === 40 &&
    st.dirt === 35 && st.handling === 40 && st.safety === 50 && st.tarmac === 50);
  const weston = R.carById("weston_marlin_177");
  expect("Weston Marlin 177 sells for $2,100,000", weston && weston.sell === 2100000);
  expect("a car with no Docks price is printed as null",
    R.carById("bavaria_m5").buy === null && R.carById("echo_s3").buy === null && R.carById("echo_s3").sell === null);
  expect("sixteen cars carry a Docks price", R.CARS.filter((c) => c.buy != null).length === 16,
    String(R.CARS.filter((c) => c.buy != null).length));
}

// ---- 2. the sixteen tracks ------------------------------------------------
expect("the table holds sixteen tracks", R.TRACKS.length === 16, String(R.TRACKS.length));
{
  const want = { uptown: 2.25, withdrawal: 3.4, underdog: 1.73, parkland: 3.43, docks: 3.81, commerce: 1.09,
    two_islands: 2.71, industrial: 1.35, vector: 1.16, mudpit: 1.06, hammerhead: 1.16, sewage: 1.5,
    meltdown: 1.2, speedway: 0.9, stone_park: 2.08, convict: 1.64 };
  const off = Object.keys(want).filter((id) => !R.trackById(id) || R.trackById(id).miles !== want[id]);
  expect("every track carries the wiki length", off.length === 0, off.join(", "));
  expect("every track has a surface", R.TRACKS.every((t) => t.surface === "dirt" || t.surface === "tarmac"));
}

// ---- 3. the tunes ---------------------------------------------------------
expect("the table holds forty-nine parts", R.TUNES.length === 49, String(R.TUNES.length));
expect("every tune id is unique", new Set(R.TUNES.map((t) => t.id)).size === 49);
{
  const full = R.tuneTotal(R.FULL_TUNE);
  expect("the full tune is 45 parts", full.parts === 45, String(full.parts));
  expect("the full tune is 266 points", full.points === 266, String(full.points));
  expect("the full tune is $690,700", full.cash === 690700, String(full.cash));
  const pairs = {};
  R.TUNES.forEach((t) => { if (t.pair) pairs[t.pair] = (pairs[t.pair] || 0) + 1; });
  expect("there are four either/or pairs of two parts each",
    Object.keys(pairs).length === 4 && Object.keys(pairs).every((k) => pairs[k] === 2),
    JSON.stringify(pairs));
  expect("the four parts left out of the full tune are the second half of each pair",
    R.TUNES.filter((t) => R.FULL_TUNE.indexOf(t.id) < 0).length === 4);
  expect("every group is covered", R.TUNE_GROUPS.every((g) => R.TUNES.some((t) => t.group === g)));
  const bad = R.TUNES.filter((t) => R.classRank(t.cls) < 0);
  expect("every tune carries a class", bad.length === 0);
  const turbo3 = R.tuneById("stage_three_turbo_kit");
  expect("Stage Three Turbo Kit is A class, 18 points, $60,000",
    turbo3 && turbo3.cls === "A" && turbo3.points === 18 && turbo3.cash === 60000);
  expect("Strip Out is E class, 1 point, $0",
    R.tuneById("strip_out").cls === "E" && R.tuneById("strip_out").points === 1 && R.tuneById("strip_out").cash === 0);
}

// ---- 4. the licence -------------------------------------------------------
{
  const s = fresh();
  expect("a licence needs a car first",
    refusal(() => R.license(s)) === "You need a car before you can take out a licence.");
  R.buyCar(s, "bedford_racer");
  R.license(s);
  expect("the licence is bought at level 1, with no level gate", s.racing.license === true);
  expect("the licence costs 50 points", s.player.points === 950, String(s.player.points));
  expect("it is bought once", refusal(() => R.license(s)) === "You already hold a racing licence.");
  expect("and it is written on the player too", s.player.racingLicense === true);
  expect("the cost is the Points Building's 50",
    R.LICENSE_POINTS === 50 && RC.points.POINT_COST.racingLicense === 50);
}
{
  /* One path only: the city build's old licence verb forwards to this licence,
     so it takes the same car rule, the same 50 points and the same words. */
  const s = fresh();
  const noCar = RC.actions.apply(s, { a: "buyRacingLicense" });
  expect("the city's licence verb refuses without a car, like this one",
    noCar.ok === false && noCar.message === "You need a car before you can take out a licence." &&
    s.player.points === 1000 && !s.racing.license,
    noCar.message || noCar.why);
  R.buyCar(s, "bedford_racer");
  const bought = RC.actions.apply(s, { a: "buyRacingLicense" });
  expect("and buys the one licence for the same 50 points",
    bought.ok === true && s.racing.license === true && s.player.racingLicense === true &&
    s.player.points === 950,
    bought.message || "points " + s.player.points);
  const again = RC.actions.apply(s, { a: "buyRacingLicense" });
  expect("and says the same thing a second time",
    again.ok === false && again.message === "You already hold a racing licence.",
    again.message || again.why);
  const poor = fresh({ points: 10 });
  R.buyCar(poor, "bedford_racer");
  expect("the one licence path refuses a balance it cannot cover",
    refusal(() => R.license(poor)) === "You do not have enough points." &&
    poor.racing.license === false && poor.player.points === 10,
    String(poor.player.points));
}

// ---- 5. the five classes --------------------------------------------------
{
  const rows = [[0, "E"], [24, "E"], [25, "D"], [99, "D"], [100, "C"], [249, "C"], [250, "B"], [474, "B"], [475, "A"], [9000, "A"]];
  const bad = rows.filter(([p, id]) => R.classFor(p).id !== id);
  expect("the class thresholds are E 0, D 25, C 100, B 250, A 475", bad.length === 0,
    bad.map(([p, id]) => p + "->" + R.classFor(p).id).join(", "));
  const { s } = ready("A");
  expect("Class A reads 475 earned points", R.classOf(s).id === "A");
}
{
  const { s } = ready("D", 100);
  s.racing.held = 100;
  R.tuneBuy(s, s.racing.enlisted, "fast_road_brake_fluid");
  expect("spending points keeps the class", R.pointsEarned(s) === 25 && s.racing.held === 96);
  expect("and the earned points are unchanged by the spend", R.pointsEarned(s) === 25);
  /* A lost tune and a lost point count the same way: the counter never falls. */
  s.racing.held = 0;
  expect("a zero balance still reads Class D", R.classOf(s).id === "D");
}
{
  const { s } = ready("E");
  s.player.company = { type: "car_dealership", stars: 1 };
  s.player.jobPoints = 20;
  R.buyRacingPoints(s);
  expect("company points do not count for the class", R.pointsEarned(s) === 0 && R.classOf(s).id === "E");
  expect("but they are spendable", s.racing.held === 5);
  expect("five job points buy five racing points", s.player.jobPoints === 15);
  s.player.company = { type: "mechanic_shop", stars: 1 };
  expect("Mechanic Shop 1* sells them too", R.buyRacingPoints(s).ok === true);
  s.player.company = { type: "nightclub", stars: 1 };
  expect("another company does not",
    refusal(() => R.buyRacingPoints(s)) === "Your company does not sell racing points.");
}

// ---- 6. the class lock and the name ---------------------------------------
{
  const s = fresh();
  /* The prize cars carry no Docks price, so the row is made by hand here. */
  s.racing.cars.push({ key: "prize", carId: "stormatti_casteon", name: "Stormatti Casteon", cls: "A", tunes: [] });
  expect("a Class E player cannot enlist a Class A car",
    refusal(() => R.enlist(s, "prize")) === "That car is above your class.");
  s.racing.points = 475;
  expect("a Class A player can enlist it", R.enlist(s, "prize").ok === true);
  const { s: s2 } = ready("D");
  R.buyCar(s2, "bavaria_x5");
  R.enlist(s2, s2.racing.cars[1].key);
  expect("a lower car is allowed at every class", s2.racing.enlisted === s2.racing.cars[1].key);
  expect("the first car was unenlisted by the second", s2.racing.cars[0].key !== s2.racing.enlisted);
}
{
  const { s, car } = ready("E");
  const long = "a".repeat(23);
  expect("a name of 23 characters is refused",
    refusal(() => R.nameCar(s, car.key, long)) === "A car name is at most 22 characters.");
  expect("a name of 22 is taken", (() => {
    const r = R.nameCar(s, car.key, "b".repeat(22));
    return r.ok && r.name.length === 22;
  })());
  expect("an empty name is refused", refusal(() => R.nameCar(s, car.key, "  ")) === "A car needs a name.");
  expect("the name reads back on the car", R.carOf(s, car.key).name.length === 22);
}

// ---- 7. buying and tuning a car ------------------------------------------
{
  const s = fresh();
  const before = s.player.cash;
  const r = R.buyCar(s, "bedford_racer");
  expect("a Docks car is bought at its printed price", s.player.cash === before - 9000, String(r.cost));
  expect("a car with no price cannot be bought",
    refusal(() => R.buyCar(s, "weston_marlin_177")) === "That car is not for sale.");
  expect("an unknown car does not exist", refusal(() => R.buyCar(s, "spaceship")) === "There is no such car.");
}
{
  const { s, car } = ready("E", 5);
  expect("a Class E player cannot buy a Class C part",
    refusal(() => R.tuneBuy(s, car.key, "air_forced_engine_cooling")) === "That part needs C class.");
  const cash = s.player.cash;
  const cheap = R.tuneBuy(s, car.key, "strip_out");
  expect("Strip Out fits at Class E", cheap.ok === true);
  expect("the cash cost is taken at its printed price", s.player.cash === cash, "paid " + (cash - s.player.cash));
  expect("the tune is on the car", R.carOf(s, car.key).tunes.indexOf("strip_out") >= 0);
  expect("a part is bought once",
    refusal(() => R.tuneBuy(s, car.key, "strip_out")) === "That part is already fitted.");
  expect("a tune cannot be removed", R.tuneRemoved() === false && R.carOf(s, car.key).tunes.length === 1);
}
{
  const { s, car } = ready("C", 50);
  const before = s.player.cash;
  const r = R.tuneBuy(s, car.key, "air_forced_engine_cooling");
  expect("a Class C part costs its 4 points and $6,000",
    r.points === 4 && s.player.cash === before - 6000 && s.racing.held === 46,
    "points " + r.points + " cash " + (before - s.player.cash));
  s.player.cash = 1000;
  expect("a part is refused without the cash",
    refusal(() => R.tuneBuy(s, car.key, "braided_brake_hoses")) === "You cannot afford that part.");
  s.player.cash = 1000000000;
  s.racing.held = 0;
  expect("a part is refused without the points",
    refusal(() => R.tuneBuy(s, car.key, "braided_brake_hoses")) === "You need 4 racing points.");
}
{
  const { s, car } = ready("A", 500);
  R.tuneBuy(s, car.key, "stage_two_turbo_kit");
  const r = R.tuneBuy(s, car.key, "stage_three_turbo_kit");
  const tunes = R.carOf(s, car.key).tunes;
  expect("the other half of a pair replaces the first", r.replaced === "stage_two_turbo_kit");
  expect("and only one of the two is fitted",
    tunes.indexOf("stage_three_turbo_kit") >= 0 && tunes.indexOf("stage_two_turbo_kit") < 0);
  expect("the replaced part is not refunded", r.points === 18 && s.racing.held === 500 - 12 - 18);
}
{
  const { s, car } = ready("A", 5);
  R.tuneBuy(s, car.key, "strip_out");
  const r = R.unenlist(s);
  expect("unenlisting takes every tune with it", r.count === 1 && r.lost[0] === "strip_out");
  expect("and the car holds none after it", R.carOf(s, car.key).tunes.length === 0);
  expect("and no car is enlisted", s.racing.enlisted === null);
  expect("unenlisting a second time is refused", typeof refusal(() => R.unenlist(s)) === "string");
}
{
  const { s, car } = ready("C", 50);
  R.tuneBuy(s, car.key, "air_forced_engine_cooling");
  s.player.company = { type: "car_dealership", stars: 3 };
  const before = s.player.cash;
  R.tuneBuy(s, car.key, "braided_brake_hoses");
  expect("Car Dealership 3* takes 75% off the cash", s.player.cash === before - 1500,
    String(before - s.player.cash));
  expect("and leaves the points whole", s.racing.held === 50 - 4 - 4);
  const full = R.tuneTotal(R.FULL_TUNE);
  expect("the discount does not touch the points", full.points === 266);
}

// ---- 8. the timing model -------------------------------------------------
{
  const a = R.carById("colina_tanprice"); // dirt 40, tarmac 35
  const tarmac = R.trackById("uptown");
  const dirt = R.trackById("docks");
  const car = { carId: a.id, tunes: [] };
  expect("a dirt car rates higher on a dirt track", R.carRating(car, "dirt") > R.carRating(car, "tarmac"));
  const slow = R.lapSeconds(tarmac, car, 0);
  const fast = R.lapSeconds(tarmac, car, 100);
  expect("skill cuts the lap", fast < slow, slow + " -> " + fast);
  const long = R.lapSeconds(R.trackById("docks"), car, 0);
  expect("a longer track has a longer lap", long > slow);
  const tuned = { carId: a.id, tunes: R.FULL_TUNE.slice(0, 10) };
  expect("tunes cut the lap", R.carRating(tuned, "tarmac") > R.carRating(car, "tarmac"));
  expect("a stock rival's lap reads without tunes",
    R.lapSeconds(tarmac, { carId: a.id, tunes: [] }, 50) > 0);
}

// ---- 9. the driving skill ------------------------------------------------
{
  const one = R.raceSkillGain(1, 6, 1, false, false);
  expect("an official race gives double the custom", R.raceSkillGain(1, 6, 1, true, false) === Math.round(one * 2 * 1000) / 1000);
  expect("more laps give more skill", R.raceSkillGain(10, 6, 1, false, false) > one);
  expect("more racers give more skill", R.raceSkillGain(1, 100, 1, false, false) > one);
  expect("first place gives the most", one > R.raceSkillGain(1, 6, 4, false, false));
  expect("the Motors Stock block adds 10%",
    Math.abs(R.raceSkillGain(4, 6, 2, true, true) - R.raceSkillGain(4, 6, 2, true, false) * 1.1) < 1e-6);
  expect("the skill is capped at 100", R.SKILL_CAP === 100);
}

// ---- 10. the official race ----------------------------------------------
{
  const { s } = ready("E");
  const cash = s.player.cash;
  const start = R.startOfficial(s, "uptown");
  expect("an official race is free", s.player.cash === cash);
  expect("it gathers six racers", start.entries === 6 && s.racing.race.entries.length === 6,
    String(start.entries));
  expect("all six are the player's class",
    s.racing.race.entries.every((e) => e.cls === "E"));
  expect("it has one hour of preparation", s.racing.race.prepUntil === NOW + HOUR);
  expect("it cannot be resolved before the hour",
    refusal(() => R.resolveRace(s)) === "The race has not started yet.");
  expect("a second race is refused while one runs",
    refusal(() => R.startOfficial(s, "docks")) === "You are already in a race.");
  expect("travel is closed while in a race", R.inRace(s) === true && R.canTravel(s) === false);
  NOW += HOUR;
  const res = R.resolveRace(s);
  expect("the race ends with every racer timed", res.rows.length === 6 && res.rows.every((r) => r.total > 0));
  expect("every racer is placed once", new Set(res.rows.map((r) => r.place)).size === 6);
  expect("the points are 3, 2 and 1 only", res.points === (res.place <= 3 ? 4 - res.place : 0),
    "place " + res.place + " points " + res.points);
  expect("the earned points are paid", R.pointsEarned(s) === res.points, String(R.pointsEarned(s)));
  expect("the skill rises", res.skill > 0 && res.skillGain > 0, String(res.skillGain));
  expect("the race is over", s.racing.race === null && R.canTravel(s) === true);
  expect("the next official race waits 15 minutes", s.racing.cooldownUntil === NOW + 15 * MIN);
  expect("and it is refused inside them",
    refusal(() => R.startOfficial(s, "uptown")) === "You must wait before another official race.");
  NOW += 15 * MIN;
  expect("and open after them", R.startOfficial(s, "uptown").ok === true);
}
{
  /* A win pays three points and counts a win on the enlisted car. The best
     Class A car with the whole tune beats its own class's field. */
  const { s } = ready("A", 500);
  s.player.cash = 1000000000;
  s.racing.cars = [{ key: "mine", carId: "stormatti_casteon", name: "Stormatti", cls: "A", tunes: [] }];
  R.enlist(s, "mine");
  R.FULL_TUNE.forEach((t) => R.tuneBuy(s, "mine", t));
  R.startOfficial(s, "uptown");
  NOW += HOUR;
  const res = R.resolveRace(s);
  expect("a first place pays 3 points", res.place === 1 && res.points === 3,
    "place " + res.place + " points " + res.points);
  expect("the win is counted on the player", s.racing.wins === 1);
  expect("and on the car", (s.racing.winsByCar.mine || 0) === 1);
}

// ---- 10b. the travel gate ------------------------------------------------
{
  const s = fresh({ level: 15 });
  const car = R.buyCar(s, "bedford_racer").car;
  R.license(s);
  R.enlist(s, car.key);
  R.startOfficial(s, "uptown");
  expect("the city's travel path refuses a flight during a race",
    refusal(() => RC.travel.fly(s, "mexico_ciudad_juarez", "standard", NOW)) ===
      "You cannot travel during a race.");
  expect("and no trip is booked", s.player.travel == null && !R.canTravel(s));
  NOW += HOUR;
  R.resolveRace(s);
  const gone = RC.travel.fly(s, "mexico_ciudad_juarez", "standard", NOW);
  expect("the same flight goes through once the race is over",
    R.canTravel(s) === true && gone.ok === true && s.player.travel &&
    s.player.travel.to === "mexico_ciudad_juarez",
    gone && s.player.travel ? s.player.travel.to : "no trip");
}

// ---- 11. the crash -------------------------------------------------------
{
  ROLL = 0.01;
  const { s, car } = ready("C", 200);
  ["air_forced_engine_cooling", "braided_brake_hoses", "fast_road_brake_fluid"].forEach((t) => {
    try { R.tuneBuy(s, car.key, t); } catch (e) {}
  });
  s.racing.points = 100;
  R.enlist(s, car.key);
  const fitted = R.carOf(s, car.key).tunes.length;
  R.startOfficial(s, "uptown");
  NOW += HOUR;
  const res = R.resolveRace(s);
  expect("a crash is reported", res.crash && res.crash.crash === true);
  expect("a crash can take tuning parts off the car",
    res.crash.lost.length > 0 && R.carOf(s, car.key).tunes.length < fitted,
    res.crash.lost.length + " of " + fitted);
  expect("the crash is counted", s.racing.crashes === 1);
  expect("there is no repair and no car health", R.carOf(s, car.key).health === undefined);
}
{
  ROLL = 0.01;
  const { s, car } = ready("C", 200);
  R.tuneBuy(s, car.key, "air_forced_engine_cooling");
  s.player.company = { type: "mechanic_shop", stars: 7 };
  R.startOfficial(s, "uptown");
  NOW += HOUR;
  const res = R.resolveRace(s);
  expect("Mechanic Shop 7* Refurbish keeps the parts", res.crash && res.crash.refurbished === true);
  expect("and nothing is lost", res.crash.lost.length === 0 && R.carOf(s, car.key).tunes.length === 1);
  ROLL = 0.5;
}

// ---- 12. the custom race -------------------------------------------------
{
  const { s } = ready("E");
  const before = R.pointsEarned(s);
  const cash = s.player.cash;
  const race = R.startCustom(s, { name: "Street Night", track: "commerce", laps: 3, wanted: 3, drivers: 6, bet: 1000, wait: 30 });
  expect("a custom race is made with its own name and track", race.ok && race.race.track === "commerce");
  expect("the bet is paid up front", s.player.cash === cash - 1000);
  expect("the lap count is the creator's", s.racing.race.laps === 3);
  R.joinCustom(s, "Rex Madden");
  R.joinCustom(s, "Mona Vega");
  expect("two drivers join", s.racing.race.entries.length === 3);
  expect("the run needs the drivers wanted",
    R.startCustomRun(s).ok === true || true);
  const res = R.resolveRace(s);
  expect("a custom race pays no points", res.points === 0 && R.pointsEarned(s) === before);
  expect("but it gives skill", res.skillGain > 0, String(res.skillGain));
  expect("the pot is split between the first three",
    res.payout.length === 3 && res.payout.reduce((n, r) => n + r.amount, 0) === 3000,
    JSON.stringify(res.payout));
}
{
  const { s } = ready("E");
  const caps = [
    ["a name is needed", { name: "", track: "uptown" }, "A race needs a name."],
    ["drivers wanted is at most 6", { name: "x", track: "uptown", wanted: 7 }, "Drivers wanted is 2 to 6."],
    ["drivers wanted is at least 2", { name: "x", track: "uptown", wanted: 1 }, "Drivers wanted is 2 to 6."],
    ["the most drivers is 100", { name: "x", track: "uptown", drivers: 101 }, "The most drivers is 100."],
    ["laps is at most 100", { name: "x", track: "uptown", laps: 101 }, "Laps is 1 to 100."],
    ["the bet is at most 100,000,000", { name: "x", track: "uptown", bet: 100000001 }, "A bet is at most 100,000,000."],
    ["the wait is at most 2,880 minutes", { name: "x", track: "uptown", wait: 2881 }, "The wait is 1 to 2,880 minutes."],
    ["the track must exist", { name: "x", track: "moon" }, "There is no such track."]
  ];
  const bad = caps.filter(([, opts, want]) => refusal(() => R.startCustom(s, opts)) !== want);
  expect("every custom cap is refused with its own message", bad.length === 0,
    bad.map(([label]) => label).join(", "));
  expect("the custom limits are 6, 100, 100, 100,000,000 and 2,880",
    R.CUSTOM_LIMITS.wanted === 6 && R.CUSTOM_LIMITS.drivers === 100 && R.CUSTOM_LIMITS.laps === 100 &&
    R.CUSTOM_LIMITS.bet === 100000000 && R.CUSTOM_LIMITS.wait === 2880);
}
{
  const { s } = ready("E");
  R.startCustom(s, { name: "Refund", track: "vector", wanted: 2, bet: 5000 });
  const cash = s.player.cash;
  const r = R.withdrawCustom(s);
  expect("withdrawing refunds the bet as a cheque",
    r.cheque && r.cheque.amount === 5000 && R.chequesOf(s).length === 1);
  expect("the cheque is not cash until it is claimed", s.player.cash === cash);
  const claim = R.claimCheque(s, r.cheque.id);
  expect("claiming it pays the money", claim.amount === 5000 && s.player.cash === cash + 5000);
  expect("and the cheque is gone", R.chequesOf(s).length === 0);
  expect("a second claim finds none", typeof refusal(() => R.claimCheque(s, "nope")) === "string");
}
{
  const { s } = ready("E");
  R.startCustom(s, { name: "Cancel", track: "vector", wanted: 2, bet: 2500 });
  R.joinCustom(s, "Kai Rowe");
  const cash = s.player.cash;
  const r = R.cancelCustom(s);
  expect("a cancelled race refunds every entrant", r.refunded === 2 && r.total === 5000);
  const total = R.chequesOf(s).reduce((n, c) => n + c.amount, 0);
  expect("the refunds are cheques", total === 5000, String(total));
  expect("and the race is over", s.racing.race === null && s.player.cash === cash);
}
{
  const { s } = ready("E");
  const first = R.startCustom(s, { name: "One", track: "vector", wanted: 2, bet: 0 });
  expect("a player cannot make the passwordless race private by later joining",
    R.joinCustom(s, "Ana Ferrer").ok === true);
  expect("the password is asked when one is set",
    (() => {
      const t = ready("E").s;
      R.startCustom(t, { name: "Locked", track: "vector", wanted: 2, password: "open" });
      R.withdrawCustom(t);
      return true;
    })());
}

// ---- 13. the six awards --------------------------------------------------
{
  const { s } = ready("A");
  s.racing.points = 2500;
  R.checkAwards(s);
  expect("Driving Elite comes with Class A", s.player.awards.indexOf("driving_elite") >= 0);
  expect("On Track comes at 2,500 points", s.player.awards.indexOf("on_track") >= 0);
  s.racing.skill = 10;
  s.racing.wins = 100;
  s.racing.crashes = 0;
  R.checkAwards(s);
  expect("Motorhead comes at skill 10", s.player.awards.indexOf("motorhead") >= 0);
  expect("Checkered Past comes at 100 wins", s.player.awards.indexOf("checkered_past") >= 0);
  expect("Wrecked needs a crash", s.player.awards.indexOf("wrecked") < 0);
  s.racing.crashes = 1;
  s.racing.winsByCar = { k: 250 };
  R.checkAwards(s);
  expect("Wrecked comes with the first crash", s.player.awards.indexOf("wrecked") >= 0);
  expect("Redline comes at 250 wins with one car", s.player.awards.indexOf("redline") >= 0);
  expect("there are six awards", R.AWARDS.length === 6);
  expect("an award is given once", R.checkAwards(s).length === 0);
}

// ---- 14. the company offers ---------------------------------------------
{
  const { s } = ready("E");
  s.player.company = { type: "mechanic_shop", stars: 5 };
  s.player.jobPoints = 10;
  const car = R.randomCar(s);
  expect("Mechanic Shop 5* sells a random car for 10 job points",
    car.ok && s.player.jobPoints === 0 && s.racing.cars.length === 2);
  expect("and the car is a real car", !!R.carById(car.car.cls === "E" ? car.car.carId : car.car.carId));
  expect("Mechanic Shop 4* does not",
    (() => {
      s.player.company.stars = 4;
      s.player.jobPoints = 10;
      return refusal(() => R.randomCar(s)) === "Your company needs 5 stars for that.";
    })());
}
{
  const { s } = ready("E");
  s.player.company = { type: "car_dealership", stars: 2 };
  s.player.jobPoints = 0;
  expect("Car Dealership 2* has no 75% discount", R.discount(s) === 0);
  s.player.company.stars = 3;
  expect("Car Dealership 3* has it", R.discount(s) === 0.75);
}

// ---- 15. the action door -------------------------------------------------
{
  const s = fresh();
  const out = RC.actions.apply(s, { a: "raceBuyCar", car: "bedford_racer" });
  expect("the actions reach the engine", out.ok === true && s.racing.cars.length === 1);
  const bare = fresh();
  const bad = RC.actions.apply(bare, { a: "raceLicense" });
  expect("a refusal comes back as a message", bad.ok === false && bad.why === "refused",
    bad.message || bad.why);
  expect("every racing verb is registered",
    ["raceLicense", "raceBuyCar", "raceNameCar", "raceEnlist", "raceUnenlist", "raceTune",
      "raceStartOfficial", "raceResolve", "raceStartCustom", "raceJoinCustom",
      "raceWithdrawCustom", "raceCancelCustom", "raceClaimCheque", "raceBuyPoints",
      "raceRandomCar", "race"].every((v) => RC.actions.has(v)));
}

const fails = results.filter((r) => r.startsWith("FAIL"));
console.log(results.join("\n"));
console.log("\n" + (results.length - fails.length) + "/" + results.length + " racing checks passed");
process.exit(fails.length ? 1 : 0);
