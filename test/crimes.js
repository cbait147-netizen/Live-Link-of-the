/* The crimes page: ten jobs with payout, experience and jail risk, and no
   success percentage printed anywhere. The roll still happens behind the
   button; the figure is hidden in the page, not deleted from the app's tree. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push(e.message));
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
const doc = w.document;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};

const odds = () => Array.from(doc.querySelectorAll(".row-meta > span"))
  .filter((s) => /^\d+(?:\.\d+)?% success$/.test(s.textContent.trim()));
const seen = (s) => s.style.display !== "none" && !s.closest("[style*='display: none']");

(async () => {
  w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(300);

  const input = doc.querySelector("#street-name");
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const nav = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => b.textContent.trim() === label);
  nav("Crimes").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(450);

  const rows = Array.from(doc.querySelectorAll(".row-meta"));
  ok("the page lists every crime", rows.length === 10, rows.length + " rows");

  const figures = odds();
  ok("no crime prints a success rate", figures.length > 0 && figures.every((s) => !seen(s)),
    figures.length + " hidden");
  ok("the figure is hidden rather than cut out of the app's tree",
    figures.length === rows.length && figures.every((s) => s.parentNode && s.parentNode.classList.contains("row-meta")),
    figures.length + " nodes still in the page");

  const shown = (r) => Array.from(r.children).filter((c) => c.style.display !== "none").map((c) => c.textContent.trim());
  ok("each crime still shows its payout", rows.every((r) => shown(r).some((t) => /^\$[\d,]+ – \$[\d,]+$/.test(t))),
    shown(rows[0]).join(" · "));
  ok("each crime still shows experience and jail risk",
    rows.every((r) => shown(r).some((t) => /^\+\d+ XP$/.test(t)) && shown(r).some((t) => /^(Jail risk |No jail risk)/.test(t))),
    shown(rows[0]).join(" · "));
  // Level 1: the city does not hold you, and the row has to say so rather than
  // print a sentence that cannot happen.
  ok("a level 1 row says the cell is shut",
    rows.every((r) => shown(r).some((t) => t === "No jail risk below level 2")),
    shown(rows[0]).join(" · "));

  const visibleText = Array.from(doc.querySelectorAll(".content *"))
    .filter((e) => !e.children.length && e.style.display !== "none")
    .map((e) => e.textContent).join(" ");
  ok("no success figure is readable anywhere on the page", !/\d% success/.test(visibleText), "swept the page");
  ok("the doing-time panel is untouched", /How the city punishes bad luck/.test(visibleText));

  // ------------------------------------------------------- the first session
  // A failed job at level 1 used to end in a cell a quarter of the time: half
  // of every failure arrested, for two hours and a $1,140 bail. Walk forty
  // attempts and count the cells.
  const p = w.__rift.state.player;
  ok("the card carries no jail figure at level 1", p.level === 1 && w.__rift.crimeOdds().shoplift.jail === 0,
    "level " + p.level + ", " + w.__rift.crimeOdds().shoplift.jail + " minutes");
  let jailed = 0, failures = 0;
  for (let i = 0; i < 40; i++) {
    p.nerve = 100;
    p.level = 1;
    p.xp = 0;
    const r = await act("crime", { id: "shoplift" });
    if (!r.result) break;
    if (!r.result.success) failures++;
    if (r.result.jailedMs > 0 || p.jailUntil > 0) jailed++;
  }
  ok("forty jobs at level 1 never end in a cell",
    jailed === 0 && failures > 5, failures + " failed jobs, " + jailed + " arrests");

  // From level 2 the cell is back, and the card prints the sentence again.
  for (let i = 0; i < 4; i++) await act("grantLevel");
  ok("the card prints the sentence again from level 2",
    w.__rift.crimeOdds().shoplift.jail === 120, w.__rift.crimeOdds().shoplift.jail + " minutes");
  let caught = 0;
  for (let i = 0; i < 40; i++) {
    p.nerve = 100;
    const r = await act("crime", { id: "shoplift" });
    if (!r.result) break;
    if (r.result.jailedMs > 0) caught++;
    p.jailUntil = 0;
  }
  ok("and a failed job can still put you inside", caught > 0, caught + " of 40 attempts jailed");

  // A crime still runs, and the list stays clean afterwards.
  const before = w.__rift.state.player.stats.crimes;
  const res = await act("crime", { id: "shoplift" });
  ok("a crime can still be committed", !res.error, res.error);
  await wait(500);
  ok("the crime counted", w.__rift.state.player.stats.crimes === before + 1);
  const after = odds();
  ok("the rows come back without odds after committing",
    after.length === 10 && after.every((s) => !seen(s)), after.length + " figures");
  ok("nothing threw", errors.length === 0, errors[0]);

  console.log(out.join("\n"));
  const failed = out.filter((r) => r.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " crime checks passed");
  process.exit(failed ? 1 : 0);
})();
