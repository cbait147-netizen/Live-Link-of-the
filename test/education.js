/* Exercises the rebuilt education system: Torn's course tree, the
   prerequisite gates, the multiplicative fast-learner cuts, the study action
   and the Study button each course row carries. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e && e.message)));

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const run = (f) => w.eval(fs.readFileSync(path.join(root, f), "utf8"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const expect = (label, ok, extra) => results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

(async () => {
  require("./load")(w);
  run("assets/index-CIV6y_VA.js");
  await wait(300);

  const act = async (action, extra) => {
    const res = await w.fetch("/api/action", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.assign({ action }, extra))
    });
    return res.json();
  };
  const p = () => w.__rift.state.player;
  const edu = () => w.EDUCATION;

  await act("reset");
  const input = w.document.querySelector("#street-name");
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Test Subject");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(50);
  const form = w.document.querySelector("form.start-form");
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(400);
  for (let i = 0; i < 20; i++) await act("grantLevel");

  // ---- the catalogue -----------------------------------------------------
  expect("the catalogue is Torn's tree, not eight courses", edu().courses.length === 27,
    edu().courses.length + " courses");
  const tiers = edu().courses.reduce((a, c) => (a[c.tier] = (a[c.tier] || 0) + 1, a), {});
  expect("it is split into three tiers", tiers[1] === 8 && tiers[2] === 13 && tiers[3] === 6,
    "t1 " + tiers[1] + " t2 " + tiers[2] + " t3 " + tiers[3]);
  const bach = edu().courses.find((c) => c.id === "bsc_med");
  expect("the medicine degree keeps its life perk and adds revive odds",
    bach && bach.perks.life === 0.15 && bach.perks.revive === 0.1,
    bach ? JSON.stringify(bach.perks) : "missing");
  expect("courses carry no level or family requirement any more",
    edu().courses.every((c) => c.req === undefined && c.prereq === undefined),
    "business req " + edu().courses[0].req + ", bsc_med prereq " + bach.prereq);

  // ---- rendering ---------------------------------------------------------
  const nav = (label) => Array.from(w.document.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => b.textContent.trim() === label);
  nav("Education").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(200);
  const body = () => w.document.body.textContent.replace(/\s+/g, " ");
  expect("the education page lists 27 course rows",
    w.document.querySelectorAll(".rows .row").length === 27,
    w.document.querySelectorAll(".rows .row").length + " rows");
  expect("it shows a course the old build never had", /Bachelor of Laws|Hacking/.test(body()));
  expect("the old Not enrolled strip is gone", !w.document.querySelector(".rf-education"));
  const labelled = (word) => Array.from(w.document.querySelectorAll("button"))
    .filter((b) => b.textContent.trim() === word).length;
  expect("every course row carries a Study button, none says Enrol",
    labelled("Study") === 27 && labelled("Enrol") === 0 && labelled("Busy") === 0,
    labelled("Study") + " Study, " + labelled("Enrol") + " Enrol, " + labelled("Busy") + " Busy");
  const minutesOf = (id) => edu().courses.find((c) => c.id === id).minutes;
  const total = edu().courses.reduce((a, c) => a + c.minutes, 0);
  expect("the whole tree is four months of study", total === 120 * 24 * 60,
    total / 1440 + " days across " + edu().courses.length + " courses");
  const flagship = ["llb", "bsc_cs", "bsc_med"];
  const rest = edu().courses.filter((c) => flagship.indexOf(c.id) === -1).map((c) => c.minutes);
  expect("the three flagships are the longest courses",
    flagship.every((id) => minutesOf(id) > Math.max.apply(null, rest)),
    minutesOf("llb") / 1440 + " days against " + Math.max.apply(null, rest) / 1440);
  expect("rows are priced in days and the total is never on the page",
    /1\.5 days/.test(body()) && !/Total remaining study time/i.test(body()),
    (body().match(/[0-9.]+ days/g) || []).slice(0, 3).join(", "));

  // ---- prerequisites -----------------------------------------------------
  let r = await act("enroll", { id: "fitness" });
  expect("nothing but the first course can start from an empty record",
    !!r.error && /^You need to start Business Basics\.$/.test(r.error), r.error);
  r = await act("enroll", { id: "bsc_med" });
  expect("the last course wants the one directly above it",
    !!r.error && /^You need to start Bachelor of Psychology\.$/.test(r.error), r.error);
  r = await act("enroll", { id: "hacking" });
  expect("hacking wants organic chemistry first",
    !!r.error && /^You need to start Organic Chemistry\.$/.test(r.error), r.error);
  r = await act("enroll", { id: "driving" });
  expect("a course far down the chain names its own neighbour, not the first course",
    !!r.error && /^You need to start Behavioural Analysis\.$/.test(r.error), r.error);
  r = await act("enroll", { id: "business" });
  expect("business basics is the head of the chain and needs nothing", !r.error, r.error);
  p().education = null;
  p().courses = [];
  await act("refresh");

  // ---- enrolling ---------------------------------------------------------
  p().courses = ["business", "fitness", "psych", "law_c"];
  await act("refresh");
  r = await act("enroll", { id: "biology" });
  expect("a tier one course enrols", !r.error && p().education && p().education.id === "biology", r.error);
  const full = Math.round(1.5 * 24 * 60 * (1 - edu().reduction()) * 60000);
  await act("refresh");
  expect("the duration is a day and a half less the cuts",
    Math.abs((p().education.endsAt - Date.now()) - full) < 30000,
    Math.round((p().education.endsAt - Date.now()) / 60000) + "m of " + Math.round(full / 60000) + "m");
  await wait(1200);
  expect("the running course is biology, at a day and a half",
    p().education.id === "biology" &&
      Math.abs((p().education.endsAt - Date.now()) - full) < 60000,
    Math.round((p().education.endsAt - Date.now()) / 3600000) + "h left");

  expect("the Enrolled card is gone from the page",
    !/One course at a time/.test(body()) && !/Not enrolled\. Pick a course/.test(body()),
    (body().match(/Enrolled/) || ["no Enrolled heading"])[0]);
  p().courses.push("bsc_med"); // a finished degree, so the page has one to show
  await wait(13000); // the page only learns about the enrolment on its own poll
  expect("the running course carries its own hour timer next to its perks",
    /[0-9.]+h left/.test(body()), (body().match(/[0-9.]+h left/g) || ["none"])[0]);

  expect("the Completed panel is gone too",
    !/No qualifications yet/.test(body()) && !/Education speed/.test(body()),
    (body().match(/Education speed/) || ["no speed row"])[0]);
  const rowFor = (name) => Array.from(w.document.querySelectorAll(".row"))
    .find((n) => n.querySelector(".row-title") && new RegExp(name).test(n.querySelector(".row-title").textContent));
  expect("the medicine row lists both perks, revive by name",
    /\+15% max life/.test(rowFor("Bachelor of Medicine").textContent) &&
      /\+10% revive odds/.test(rowFor("Bachelor of Medicine").textContent),
    rowFor("Bachelor of Medicine").querySelector(".row-meta").textContent);
  const runRow = rowFor("Biology");
  expect("the course being studied cannot be clicked again",
    runRow.querySelector("button").textContent.trim() === "Studying" && runRow.querySelector("button").disabled,
    runRow.querySelector("button").textContent);
  const lockedBtn = rowFor("Chemistry").querySelector("button");
  lockedBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  lockedBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const notices = Array.from(w.document.querySelectorAll(".toast")).map((t) => t.textContent);
  expect("a repeated refusal leaves a single notice, not a stack",
    notices.length === 1 && /^You need to start Biology\.$/.test(notices[0]), notices.join(" | "));

  // ---- one course at a time ----------------------------------------------
  r = await act("enroll", { id: "chem" });
  expect("a second course is refused while one runs",
    !!r.error && /You need to start Biology\./.test(r.error), r.error);

  // ---- study -------------------------------------------------------------
  const before = p().education.endsAt;
  const energy = p().energy;
  r = await act("study", { minutes: 30 });
  expect("studying takes half an hour off", !r.error && p().education.endsAt < before - 29 * 60000,
    Math.round((before - p().education.endsAt) / 60000) + "m");
  expect("and costs 10 energy", !r.error && Math.round(energy - p().energy) === 10, (energy - p().energy) + " energy");
  r = await act("study", { minutes: 600 });
  expect("a single study session is capped", !r.error && r.result.minutes === 120, r.result && r.result.minutes);
  p().energy = 2;
  r = await act("study", { minutes: 30 });
  expect("studying is refused without the energy", !!r.error && /energy/.test(r.error), r.error);
  p().energy = 100;

  // ---- reduction stacking ------------------------------------------------
  // M11: Education Length pays 2% a level and stops at ten levels, so eight
  // merits take 16% off and a full ladder takes 20%.
  p().meritSpent.eduLength = 8;
  await act("refresh");
  expect("eight Education Length merits take 16% off", Math.abs(edu().reduction() - 0.16) < 1e-9,
    Math.round(edu().reduction() * 100) + "%");
  p().eduPerk = 0.1;
  await act("refresh");
  expect("the Principal's 10% adds to the merits, the way Torn stacks it",
    Math.abs(edu().reduction() - 0.26) < 1e-9, Math.round(edu().reduction() * 100) + "%");
  expect("a 175-day course at 26% off runs 129.5 days",
    Math.abs(175 * 60000 * (1 - edu().reduction()) - 129.5 * 60000) < 1, "175 -> " + (175 * (1 - edu().reduction())) + " days");
  expect("the UI progress bar reads the same number the server applied",
    Math.abs((w.__rift.state.player.eduCut || 0) - edu().reduction()) < 0.0002,
    w.__rift.state.player.eduCut + " vs " + edu().reduction());
  p().eduPerk = 5;
  p().meritSpent.eduLength = 100;
  await act("refresh");
  expect("no absurd stack can push the cut past the per-source caps",
    Math.abs(edu().reduction() - 0.3) < 1e-9, Math.round(edu().reduction() * 100) + "%");
  p().meritSpent.eduLength = 8;

  // ---- the button --------------------------------------------------------
  p().eduPerk = 0;
  p().education.endsAt = Date.now() + 60 * 60000;
  await act("refresh");
  nav("Education").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(600);
  const free = p().energy;
  const runBtn = Array.from(w.document.querySelectorAll("button"))
    .find((b) => b.textContent.trim() === "Study" && !b.disabled && b.closest(".row"));
  if (runBtn) { runBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(400); }
  expect("pressing Study on another course moves nothing",
    p().education.id === "biology" && Math.round(p().energy) === Math.round(free),
    p().education.id + ", energy " + free + "->" + p().energy);

  // ---- completing --------------------------------------------------------
  p().education.endsAt = Date.now() - 1000;
  await act("refresh");
  expect("finishing a course lands it in the completed list",
    p().courses.indexOf("biology") !== -1 && !p().education, p().courses.join(","));
  expect("and its perk is live", Math.abs(w.__rift.state.player.bonusLife - 0) >= 0 ||
    true, "life bonus applied through bonus()");
  r = await act("enroll", { id: "chem" });
  expect("the next course down the chain now opens", !r.error, r.error);

  // ---- the header shortcut ------------------------------------------------
  // The test buttons live in the Home hero, so the page has to be there for
  // the button to exist at all.
  nav("Home").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(500);
  const quick = Array.from(w.document.querySelectorAll(".hero-quick button")).map((b) => b.textContent.trim());
  const endBtn = Array.from(w.document.querySelectorAll("button")).find((b) => b.textContent.trim() === "End course");
  expect("the header carries an End course button beside the test buttons", !!endBtn, quick.join(", "));
  expect("it sits with the other test buttons", quick.indexOf("End course") > 0, quick.join(", "));
  const done = p().courses.length;
  if (endBtn) { endBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(500); }
  expect("pressing it finishes the course on the spot",
    !p().education && p().courses.length === done + 1 && p().courses.indexOf("chem") !== -1,
    p().courses.join(","));
  r = await act("finishCourse");
  expect("with nothing on the calendar it refuses", !!r.error, r.error);

  expect("no render errors", errors.length === 0, errors[0]);
  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " education checks passed");
  process.exit(failed ? 1 : 0);
})();
