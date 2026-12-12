/* M17: the jobs. This file checks the six ladders and 41 positions, the daily
   shift, the 5 starting job points, the three-question interview, hiring at the
   first rank, the point-bought specials with their passives, and the 400-day
   rule. */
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
const DAY = RC.util.DAY;
const HOUR = RC.util.HOUR;
let NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
RC.env.provide(() => NOW, () => 0.5);

const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

const jobs = () => RC.jobs;
const save = () => RC.save;
const act = (s, body) => RC.actions.apply(s, body);
const answers = (ladder) => jobs().questionsFor(ladder).map(q => q.answer);
const A = (ladder) => answers(ladder);

function refuses(fn) {
  try { fn(); return null; } catch (e) { return e; }
}
function tick(s, at) {
  s.lastTick = at - 60 * 1000;
  return RC.clock.tick(s, at);
}

// ---- 1. the ladders, the positions and the shift ----------------------------
const ladders = jobs().JOB_LADDERS;
expect("there are six ladders", ladders.length === 6, String(ladders.length));
expect("the ladders are Army, Grocer, Casino, Medical, Education and Law",
  ladders.map(l => l.id).join(",") === "army,grocer,casino,medical,education,law");
const all = [].concat.apply([], ladders.map(l => l.positions));
expect("the ladders hold 41 positions", all.length === 41, String(all.length));
expect("a shift is 24 hours", jobs().SHIFT_MS === DAY, String(jobs().SHIFT_MS / HOUR) + "h");
expect("work is no longer an action", RC.actions.has("work") === false);
expect("the actions are interview, takeJob, quitJob, promote and jobSpecial",
  ["interview", "takeJob", "quitJob", "promote", "jobSpecial"].every(a => RC.actions.has(a)));
const firstRank = id => jobs().jobLadder(id).positions[0].req.join(",");
expect("Medical's first rank needs 0 / 300 / 0", firstRank("medical") === "0,300,0", firstRank("medical"));
expect("Law's first rank needs 0 / 0 / 1500", firstRank("law") === "0,0,1500", firstRank("law"));
expect("Education's first rank needs 0 / 500 / 0", firstRank("education") === "0,500,0", firstRank("education"));

// ---- 2 and 4. the hire: 5 points, first rank, no energy ---------------------
const s1 = save().newGame();
s1.player.work = { manual: 2, intelligence: 2, endurance: 2 };
const hireArmy = act(s1, { a: "interview", ladder: "army", answers: A("army") });
expect("the interview passes on the three right answers", hireArmy.ok === true, hireArmy.message);
const hired = act(s1, { a: "takeJob", ladder: "army", idx: 9 });
expect("a hire starts with 5 job points", s1.player.job && s1.player.job.points === 5, s1.player.job && String(s1.player.job.points));
expect("a hire starts at the first rank whatever idx says",
  s1.player.job && s1.player.job.idx === 0, s1.player.job && String(s1.player.job.idx));
expect("the hired position is Private", hired.position === "Private", hired.position);
const energyBefore = s1.player.energy;
const cashBefore = s1.player.cash;
tick(s1, NOW);
const paid = jobs().work(s1, NOW + DAY);
expect("a day's shift pays the position's wage", paid && paid.pay === 125 && s1.player.cash === cashBefore + 125,
  paid && String(paid.pay));
expect("a day's shift adds the position's stats",
  s1.player.work.manual === 5 && s1.player.work.intelligence === 3 && s1.player.work.endurance === 4,
  JSON.stringify(s1.player.work));
expect("a day's shift adds the position's job points", s1.player.job.points === 5 + 1, String(s1.player.job.points));
expect("the shift costs no energy", s1.player.energy === energyBefore, String(s1.player.energy));
const twice = jobs().work(s1, NOW + DAY + HOUR);
expect("a second shift in the same day pays nothing", twice === null && s1.player.cash === cashBefore + 125);
expect("the shift is counted", s1.player.stats.work === 1, String(s1.player.stats.work));
const secondDay = jobs().work(s1, NOW + 2 * DAY);
expect("the next day pays again", secondDay && s1.player.cash === cashBefore + 250, String(s1.player.cash - cashBefore));
expect("the clock runs the shift without a press",
  (function () {
    const s = save().newGame();
    s.player.work = { manual: 2, intelligence: 2, endurance: 2 };
    jobs().interview(s, "grocer", A("grocer"));
    jobs().takeJob(s, "grocer");
    const before = s.player.cash;
    tick(s, NOW);
    tick(s, NOW + DAY + HOUR);
    return s.player.cash === before + 150;
  })(), "Grocer Bag Boy $150");

// ---- 3. the interview -------------------------------------------------------
const s3 = save().newGame();
s3.player.work = { manual: 2, intelligence: 2, endurance: 2 };
const wrong = act(s3, { a: "interview", ladder: "casino", answers: [2, 2, 2] });
expect("one wrong answer refuses the interview", wrong.ok === false, wrong.message);
expect("the refusal keeps a failed mark for the day", s3.player.jobInterview && s3.player.jobInterview.passed === false);
const retry = act(s3, { a: "interview", ladder: "casino", answers: A("casino") });
expect("a failed interview cannot be retried the same day", retry.ok === false, retry.message);
const noInterview = refuses(() => jobs().takeJob(s3, "casino"));
expect("a job needs a passed interview", !!noInterview, noInterview && noInterview.message);
NOW += DAY;
const later = act(s3, { a: "interview", ladder: "casino", answers: A("casino") });
expect("the next day the interview can be taken", later.ok === true, later.message);
act(s3, { a: "takeJob", ladder: "casino" });
expect("the passed interview hires the player", s3.player.job && s3.player.job.ladder === "casino");
const quit = act(s3, { a: "quitJob" });
expect("a player can leave the job", quit.ok === true && s3.player.job === null);
expect("leaving wipes the interview success mark", s3.player.jobInterview === undefined);
const back = act(s3, { a: "takeJob", ladder: "casino" });
expect("coming back needs the interview again", back.ok === false, back.message);
expect("every ladder has three questions", ladders.every(l => jobs().questionsFor(l.id).length === 3));
expect("every question has three options and an answer in range",
  ladders.every(l => jobs().questionsFor(l.id).every(q => q.options.length === 3 && q.answer >= 0 && q.answer < 3)));

// ---- 5. the specials --------------------------------------------------------
function specialShape(sp) {
  return sp && typeof sp.kind === "string" && typeof sp.cost === "number" && sp.effect !== undefined;
}
expect("every position's special is {kind, cost, effect}", all.every(p => specialShape(p.special)));
expect("every position keeps its Torn wording", all.every(p => typeof p.specialText === "string" && p.specialText.length > 0));
expect("17 positions have no special", all.filter(p => p.special.kind === "none").length === 17,
  String(all.filter(p => p.special.kind === "none").length));
expect("three specials are passive",
  all.filter(p => p.special.kind === "passive").map(p => p.name).join(",") === "Brain Surgeon,Principal,Federal Judge");

function inJob(ladder, idx, points) {
  const s = save().newGame();
  s.player.job = { ladder: ladder, idx: idx, points: points, hiredAt: NOW, lastShift: NOW };
  s.player.work = { manual: 20000, intelligence: 20000, endurance: 20000 };
  return s;
}
// Sergeant steals a weapon for 10 points.
const sg = inJob("army", 2, 20);
const weapon = jobs().jobSpecial(sg);
expect("Sergeant's special costs 10 points", weapon.ok === true && sg.player.job.points === 10, String(sg.player.job.points));
expect("Sergeant's special gives a weapon piece",
  !!weapon.weapon && !!sg.player.pieces[weapon.piece] && sg.player.pieces[weapon.piece].id === weapon.weapon);
// GP steals morphine for 7 points.
const gp = inJob("medical", 3, 10);
jobs().jobSpecial(gp);
expect("GP's special gives morphine and takes 7 points",
  RC.items.invCount(gp, "morphine") === 1 && gp.player.job.points === 3,
  RC.items.invCount(gp, "morphine") + " morphine, " + gp.player.job.points + " points");
// Bag Boy steals a day's wage for 1 point.
const bb = inJob("grocer", 0, 3);
const cash0 = bb.player.cash;
const tip = jobs().jobSpecial(bb);
expect("Bag Boy's special pays a day's wage for 1 point",
  tip.money === 150 && bb.player.cash === cash0 + 150 && bb.player.job.points === 2,
  String(tip.money));
// Law Student gains 3 nerve for 5 points.
const ls = inJob("law", 0, 6);
ls.player.nerve = 10;
jobs().jobSpecial(ls);
expect("Law Student's special gives 3 nerve for 5 points",
  ls.player.nerve === 13 && ls.player.job.points === 1, ls.player.nerve + " nerve");
// A position with no special refuses.
const corp = inJob("army", 1, 50);
const none = refuses(() => jobs().jobSpecial(corp));
expect("a position with no special refuses the action", !!none, none && none.message);
expect("no special is paid for", corp.player.job.points === 50);
// Too few points.
const privateJob = inJob("army", 0, 1);
const poor = refuses(() => jobs().jobSpecial(privateJob));
expect("a special needs its points", !!poor, poor && poor.message);
// A passive is not bought.
const brain = inJob("medical", 6, 50);
const passiveRefused = refuses(() => jobs().jobSpecial(brain));
expect("a passive special is not bought", !!passiveRefused, passiveRefused && passiveRefused.message);

// ---- 5. the passives outlive the job ---------------------------------------
const pr = inJob("medical", 5, 100);
jobs().promote(pr);
expect("reaching Brain Surgeon puts its passive on the player", jobs().hasPassive(pr, "brain_surgeon"));
act(pr, { a: "quitJob" });
expect("Brain Surgeon's passive stays after leaving", jobs().hasPassive(pr, "brain_surgeon"));
const fed = inJob("law", 4, 100);
jobs().promote(fed);
act(fed, { a: "quitJob" });
expect("Federal Judge's passive stays after leaving", jobs().hasPassive(fed, "federal_judge"));
expect("Federal Judge gives +5% crime bonus", Math.abs(RC.util.bonus(fed, "crime") - 0.05) < 1e-9,
  String(RC.util.bonus(fed, "crime")));
// Principal is the top rank, so it is reached by promotion from Vice Principal.
const vp = inJob("education", 5, 100);
act(vp, { a: "promote" });
expect("reaching Principal puts its passive on the player", jobs().hasPassive(vp, "principal"));
act(vp, { a: "quitJob" });
expect("Principal's passive stays after leaving", jobs().hasPassive(vp, "principal"));
expect("Principal gives 10% off education", Math.abs(RC.util.bonus(vp, "edu") - 0.10) < 1e-9,
  String(RC.util.bonus(vp, "edu")));
expect("a fresh player has no passives", save().newGame().player.passives.length === 0);
expect("Principal shortens a course",
  RC.education.remainingDays(vp, { days: 100 }) < RC.education.remainingDays(save().newGame(), { days: 100 }));

// ---- 6. the 400-day rule ---------------------------------------------------
const idle = save().newGame();
idle.player.work = { manual: 2, intelligence: 2, endurance: 2 };
jobs().interview(idle, "army", A("army"));
jobs().takeJob(idle, "army");
idle.player.lastSeenAt = NOW - 399 * DAY;
tick(idle, NOW);
expect("399 idle days keep the job", !!idle.player.job);
idle.player.lastSeenAt = NOW - 401 * DAY;
tick(idle, NOW + HOUR);
expect("400 idle days lose the job", idle.player.job === null);
expect("the tick stamps the player as seen", idle.player.lastSeenAt === NOW + HOUR, String(idle.player.lastSeenAt));
const fresh = save().newGame();
expect("a new player is stamped seen", typeof fresh.player.lastSeenAt === "number");

// ---- 7. the shim's door ----------------------------------------------------
// The shim now owns no job verb of its own: every one of them answers through
// RC.jobs, and the shim's tick runs RC.clock.tick instead of counting points.
(async () => {
  const post = (body) => w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  }).then((r) => r.json());

  let ticks = 0;
  const realClockTick = RC.clock.tick;
  RC.clock.tick = function () { ticks++; return realClockTick.apply(this, arguments); };
  let out = await post({ action: "rename", name: "Job Tester" });
  expect("the shim's tick calls RC.clock.tick", ticks > 0 && !out.error, out.error || ticks + " clock ticks");

  out = await post({ action: "work" });
  expect("the shim keeps no work verb of its own", !!out.error && /Unknown action/.test(out.error), out.error);

  w.__rift.state.player.work = { manual: 2, intelligence: 2, endurance: 2 };
  out = await post({ action: "takeJob", ladder: "army" });
  expect("takeJob through the shim is the module's, so it wants the interview",
    !!out.error && /interview/i.test(out.error), out.error);

  const qs = RC.jobs.questionsFor("army").map((q) => q.answer);
  out = await post({ action: "interview", ladder: "army", answers: qs });
  expect("the interview answers through the shim", !out.error, out.error);
  out = await post({ action: "takeJob", ladder: "army" });
  expect("and the hire lands on the module's state",
    !out.error && w.__rift.state.player.job && w.__rift.state.player.job.ladder === "army",
    out.error || JSON.stringify(w.__rift.state.player.job));
  expect("a fresh hire holds five job points", !!out.result && out.result.points === 5,
    out.result && String(out.result.points));
  expect("the shim stamps the player as seen on its tick", typeof w.__rift.state.player.lastSeenAt === "number");
  RC.clock.tick = realClockTick;

  // ---- report ---------------------------------------------------------------
  const failed = results.filter(r => r.startsWith("FAIL"));
  console.log(results.join("\n"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " passed");
  process.exit(failed.length ? 1 : 0);
})();
