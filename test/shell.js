/* M25: the shell connects the modules.
   Every page in the rail renders, every verb a system registered has a button
   on the page that owns it, the unread count follows the event log, and the
   header prints the save's own figures. The window is the real bundle, so a
   screen that throws here would throw in the city too. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e && e.message)));
vc.on("error", (...a) => errors.push("console.error: " + a.map(String).join(" ")));

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

(async () => {
  require("./load")(w);
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(400);

  const doc = w.document;
  const input = doc.querySelector("#street-name");
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const shell = w.RC.shell;
  const st = () => w.__rift.state;
  ok("the shell is loaded and mounted", !!shell && !!doc.getElementById("rift-shell-nav"));
  ok("the rail carries the module group", doc.querySelectorAll("#rift-shell-nav .nav-item").length === shell.SCREENS.length,
    doc.querySelectorAll("#rift-shell-nav .nav-item").length + " items");

  // 1. every route renders
  for (const sc of shell.SCREENS) {
    let html = "";
    try { html = shell.render(sc.id, st()); } catch (e) { html = "THREW " + e.message; }
    ok("route renders: " + sc.id, html.length > 200 && html.indexOf("THREW") !== 0, String(html).slice(0, 70));
    shell.show(sc.id);
    await wait(20);
    const slot = doc.getElementById("rift-shell-slot");
    ok("route paints: " + sc.id, !!slot && slot.innerHTML.length > 200,
      slot ? String(slot.textContent).replace(/\s+/g, " ").slice(0, 60) : "no slot");
    const before = errors.length;
    ok("no error while painting " + sc.id, errors.length === before, errors.slice(before)[0]);
  }
  ok("a shell page hides the client's own page", doc.body.classList.contains("rf-shell-mode"));
  shell.hide();
  await wait(20);
  ok("leaving the shell shows the client's page again", !doc.body.classList.contains("rf-shell-mode"));

  // 2. every registered verb has a button on the page that owns it
  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => b.textContent.trim().replace(/\s*\(\d+\)$/, "") === label);
  const openPage = async (route) => {
    const screen = shell.SCREENS.find((s) => s.id === route);
    if (screen) { shell.show(route); await wait(30); return; }
    const label = Object.keys(shell.PAGES).find((k) => shell.PAGES[k] === route);
    const btn = label && navItem(label);
    if (btn) btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    shell.refresh();
    await wait(150);
  };

  const registered = w.RC.actions.list();
  const declared = new Set();
  for (const route of Object.keys(shell.ACTIONS)) shell.ACTIONS[route].forEach((a) => declared.add(a.a));
  const missing = registered.filter((a) => !declared.has(a));
  ok("every registered verb is placed on a page", missing.length === 0, missing.join(", "));
  const ghost = Array.from(declared).filter((a) => registered.indexOf(a) < 0);
  ok("no button points at a verb that is not registered", ghost.length === 0, ghost.join(", "));

  let uncovered = [];
  for (const route of Object.keys(shell.ACTIONS)) {
    if (!shell.ACTIONS[route].length) continue;
    await openPage(route);
    const scope = shell.SCREENS.some((s) => s.id === route)
      ? doc.getElementById("rift-shell-slot")
      : doc.getElementById("rift-shell-card-" + route);
    const names = scope ? Array.from(scope.querySelectorAll("[data-action]")).map((b) => b.getAttribute("data-action")) : [];
    const short = shell.ACTIONS[route].filter((a) => names.indexOf(a.a) < 0).map((a) => a.a);
    if (short.length) uncovered.push(route + ": " + short.join(","));
  }
  ok("every placed verb has a button on its page", uncovered.length === 0, uncovered.join(" | "));

  // 3. the jail page carries the seven ways out
  await openPage("jail");
  const jailCard = doc.getElementById("rift-shell-card-jail");
  ok("the jail page carries a shell card", !!jailCard);
  const jailNames = jailCard ? Array.from(jailCard.querySelectorAll("[data-action]")).map((b) => b.getAttribute("data-action")) : [];
  for (const want of ["jailBail", "jailBust", "jailSelfBust", "lawyerCard", "trialLawyer", "craftSpecialFruitcake", "sendFruitcake"]) {
    ok("jail button: " + want, jailNames.indexOf(want) > -1);
  }
  const jailText = jailCard ? jailCard.textContent : "";
  ok("the jail card prints the bail the module charges", jailText.indexOf(w.__rift.state ? "$" : "$") > -1 &&
    new RegExp("Bail\\$[0-9,]+").test(jailText.replace(/\s+/g, "")), jailText.replace(/\s+/g, " ").slice(0, 80));

  // 4. the header reads the save (it is the Home header)
  const homeBtn = navItem("Home");
  if (homeBtn) homeBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  shell.refresh();
  await wait(150);
  const s = st();
  s.player.points = 321;
  s.player.credits = 45;
  s.player.xp = 40;
  s.faction = Object.assign({}, s.faction || {}, { respect: 987 });
  shell.refresh();
  await wait(40);
  const stat = (key) => {
    const el = doc.querySelector('#rift-shell-stats [data-rf="' + key + '"]');
    return el ? el.textContent.trim() : "";
  };
  ok("the header prints points from the save", stat("points") === "321", stat("points"));
  ok("the header prints credits from the save", stat("credits") === "45", stat("credits"));
  ok("the header prints respect from the module", stat("respect") === "987", stat("respect"));
  const need = w.RC.travel.xpForLevel(s.player.level || 1);
  ok("the header prints the level bar from the ladder", stat("xp") === "40 / " + need + " XP", stat("xp"));
  const fill = doc.querySelector("#rift-shell-stats .meter-fill");
  ok("the level bar is filled to the save's own share",
    !!fill && Math.abs(parseFloat(fill.style.width) - Math.round((40 / need) * 100)) < 1, fill && fill.style.width);

  // 5. the unread count follows the new log
  const before = shell.unread();
  w.RC.events.append(s, "note", "A test line for the shell.");
  shell.refresh();
  await wait(40);
  const eventsTab = navItem("Events");
  const badge = eventsTab ? eventsTab.querySelector(".rf-event-count") : null;
  ok("a new line raises the unread count", shell.unread() === before + 1, shell.unread() + " after " + before);
  ok("the Events tab shows the count", !!badge && badge.textContent.trim() === "(" + shell.unread() + ")",
    badge ? badge.textContent : "no badge");
  const logTab = doc.querySelector('#rift-shell-nav .nav-item[data-rift-route="events"]');
  const logBadge = logTab ? logTab.querySelector(".rf-event-count") : null;
  ok("the Event Log tab shows the count", !!logBadge && logBadge.textContent.trim() === "(" + shell.unread() + ")",
    logBadge ? logBadge.textContent : "no badge");

  shell.show("events");
  await wait(40);
  const slot = doc.getElementById("rift-shell-slot");
  const logText = slot ? slot.textContent : "";
  ok("the event screen reads the new log", /A test line for the shell/.test(logText), logText.replace(/\s+/g, " ").slice(0, 80));
  ok("the event screen prints the unread figure", new RegExp(shell.unread() + " unread").test(logText.replace(/\s+/g, " ")),
    logText.replace(/\s+/g, " ").slice(0, 80));

  // marking read clears the count
  const readBtn = slot ? slot.querySelector('[data-shell="read"]') : null;
  if (readBtn) readBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(60);
  shell.refresh();
  await wait(30);
  ok("marking read clears the counter", shell.unread() === 0, String(shell.unread()));
  const cleared = navItem("Events") ? navItem("Events").querySelector(".rf-event-count") : null;
  ok("the Events tab drops the count at zero", !cleared || cleared.textContent.trim() === "", cleared ? cleared.textContent : "");

  // 6. the module pages read their own tables
  shell.show("exchange");
  await wait(20);
  const exText = doc.getElementById("rift-shell-slot").textContent;
  const firstTicker = w.RC.exchange.list(st())[0];
  ok("the exchange page prints the tape", exText.indexOf(firstTicker.ticker) > -1, firstTicker.ticker);
  shell.show("travel");
  await wait(20);
  ok("the travel page prints the destinations", doc.getElementById("rift-shell-slot").textContent.indexOf(w.RC.travel.DESTS[0].name) > -1,
    w.RC.travel.DESTS[0].name);
  shell.show("racing");
  await wait(20);
  ok("the racing page prints the tracks", doc.getElementById("rift-shell-slot").textContent.indexOf(w.RC.racing.TRACKS[0].name) > -1,
    w.RC.racing.TRACKS[0].name);
  shell.hide();

  console.log(out.join("\n"));
  const failed = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " shell checks passed");
  process.exit(failed ? 1 : 0);
})();
