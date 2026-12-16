/* M14: the course tree is systems/education.js's. The screen's rows, the
   enrolment, the reductions and the finish handoff all come from the module,
   so this file checks the module and the page against each other. */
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
  const edu = () => w.RC.education;
  const rows = () => w.__rift.education.courses;

  await act("reset");
  let input = w.document.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await wait(100); input = w.document.querySelector("#street-name"); }
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Test Subject");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(50);
  w.document.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(400);

  // ---- the catalogue -----------------------------------------------------
  expect("the bridge serves the module's 131 courses", rows().length === 131, rows().length + " rows");
  const unknown = rows().filter((c) => !edu().courseById(c.id)).map((c) => c.id);
  expect("every row id resolves through courseById", unknown.length === 0, unknown.slice(0, 5).join(", ") || "all resolve");
  expect("no id is repeated", new Set(rows().map((c) => c.id)).size === 131,
    new Set(rows().map((c) => c.id)).size + " unique");
  expect("every row keeps the perks object the row prints",
    rows().every((c) => c.perks && typeof c.perks === "object"), "perks present");
  expect("every row carries the fields the page reads",
    rows().every((c) => c.name && c.code != null && c.fee != null && c.days != null &&
      c.minutes === (c.days || 0) * 1440 && typeof c.desc === "string" &&
      Array.isArray(c.req) && c.group && c.icon === ""), "name/code/fee/days/minutes/desc/req/group/icon");

  const history = edu().coursesOf("History");
  const historyDays = history.reduce((a, c) => a + c.days, 0);
  expect("History is eight courses and 175 days", history.length === 8 && historyDays === 175,
    history.length + " courses, " + historyDays + " days");

  // ---- the reduction -----------------------------------------------------
  p().meritSpent.eduLength = 10;       // 10 levels at 2% is 20%
  p().wsuBlock = true;                 // the stock block is 10%
  p().job = { id: "education", rank: 3 }; // the Principal's third rank is 10%
  await act("refresh");
  expect("the three cuts add up to 40%, not multiply",
    Math.abs(edu().reductionFor(w.__rift.state) - 0.4) < 1e-9,
    Math.round(edu().reductionFor(w.__rift.state) * 100) + "%");
  expect("175 days at 40% off is 105 days",
    Math.abs(175 * (1 - edu().reductionFor(w.__rift.state)) - 105) < 1e-9,
    175 * (1 - edu().reductionFor(w.__rift.state)) + " days");
  const bachHistory = edu().courseById("his3210");
  expect("remainingDays is the course's own days, cut",
    Math.abs(edu().remainingDays(w.__rift.state, bachHistory) - 25.2) < 1e-9,
    edu().remainingDays(w.__rift.state, bachHistory) + " of 42 days");

  p().job = { id: "education", rank: 2 };
  await act("refresh");
  expect("rank two of the education job gets no Principal cut",
    Math.abs(edu().reductionFor(w.__rift.state) - 0.3) < 1e-9,
    Math.round(edu().reductionFor(w.__rift.state) * 100) + "%");
  p().job = { id: "education", rank: 3 };
  await act("refresh");

  // ---- the prerequisite gate --------------------------------------------
  let r = await act("enroll", { id: "bio2360" });
  expect("Evolution is refused before Introduction to Biochemistry",
    !!r.error && /BIO1340/.test(r.error), r.error);
  expect("nothing was enrolled by the refusal", !p().education, p().education && p().education.id);

  const cashBefore = p().cash;
  r = await act("enroll", { id: "bio1340" });
  expect("the page's id field enrols the first course", !r.error && p().education && p().education.id === "bio1340",
    r.error || (p().education && p().education.id));
  expect("the fee leaves the wallet", !r.error && Math.round(cashBefore - p().cash) === 200,
    Math.round(cashBefore - p().cash) + " paid");
  const days = edu().remainingDays(w.__rift.state, edu().courseById("bio1340"));
  expect("the enrolment runs the module's cut days",
    Math.abs((p().education.endsAt - Date.now()) - days * 24 * 3600000) < 60000,
    Math.round((p().education.endsAt - Date.now()) / 3600000) + "h of " + days + " days");

  r = await act("enroll", { id: "bio2350" });
  expect("a second course is refused while one runs",
    !!r.error && /already enrolled/i.test(r.error), r.error);

  // ---- the finish handoff ------------------------------------------------
  const perkBefore = p().eduPerk || 0;
  p().education.endsAt = Date.now() - 1000;
  await act("refresh");
  expect("the tick hands the finish to the module", !p().education && p().courses.indexOf("bio1340") !== -1,
    p().courses.join(",") || "empty");
  expect("the graduate counter moves by one", (p().eduPerk || 0) === perkBefore + 1,
    perkBefore + " -> " + p().eduPerk);
  expect("the graduation is in the event log", /Course complete/.test(JSON.stringify(w.__rift.state.events || [])),
    "course complete logged");

  // ---- the page ----------------------------------------------------------
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(600);
  const nav = (label) => Array.from(w.document.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => b.textContent.trim() === label);
  nav("Education").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(300);
  const rowEls = w.document.querySelectorAll(".rows .row");
  expect("the page prints one row per module course", rowEls.length === 131, rowEls.length + " rows");
  const rowFor = (name) => Array.from(rowEls)
    .find((n) => n.querySelector(".row-title") && new RegExp(name).test(n.querySelector(".row-title").textContent));
  expect("the finished course says Done", /Done/.test(rowFor("Introduction to Biochemistry").textContent),
    rowFor("Introduction to Biochemistry").querySelector("button").textContent);
  const openCourse = edu().courseById("his1140");
  const openDays = edu().remainingDays(w.__rift.state, openCourse);
  expect("the days on the row are the module's remainingDays",
    new RegExp(openDays + " days").test(rowFor("Introduction To History").textContent),
    rowFor("Introduction To History").querySelector(".row-meta").textContent.trim() + " against " + openDays);
  // ---- the fee and the gate on the row ------------------------------------
  const historyRow = rowFor("Introduction To History");
  const openFee = edu().courseById("his1140").fee;
  expect("the row prints the course fee before any click",
    new RegExp("Fee\\s*\\$" + openFee.toLocaleString("en-US")).test(historyRow.textContent),
    historyRow.querySelector(".row-meta").textContent.trim());
  expect("an open course's Study button is enabled",
    historyRow.querySelector("button").textContent.trim() === "Study" && !historyRow.querySelector("button").disabled,
    historyRow.querySelector("button").textContent.trim());
  const blockedRow = rowFor("Bachelor of Biology");
  const missing = edu().courseById("bio3420").req.filter((id) => p().courses.indexOf(id) < 0);
  expect("a blocked row disables Study and names what it needs",
    blockedRow.querySelector("button").disabled &&
      missing.every((id) => new RegExp(edu().courseById(id).code).test(blockedRow.textContent)),
    missing.map((id) => edu().courseById(id).code).join(", ") + " / " +
      blockedRow.querySelector(".row-side").textContent.trim());
  expect("a blocked row still prints its fee",
    new RegExp("Fee\\s*\\$" + edu().courseById("bio3420").fee.toLocaleString("en-US")).test(blockedRow.textContent),
    blockedRow.querySelector(".row-meta").textContent.trim());

  r = await act("enroll", { id: "bio2350" });
  expect("a further course now opens", !r.error, r.error);

  expect("no render errors", errors.length === 0, errors[0]);
  console.log(results.join("\n"));
  const failed = results.filter((x) => x.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " education checks passed");
  process.exit(failed ? 1 : 0);
})();
