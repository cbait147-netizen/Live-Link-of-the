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
const RC = w.RC = w.RC || {};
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
  /* The bundle paints the start screen on its own clock, and the full suite
     can reach this file before that paint. Wait for the box instead of
     assuming one fixed delay. */
  let input = doc.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await wait(100); input = doc.querySelector("#street-name"); }
  if (!input) { console.log("FAIL the start screen did not paint"); process.exit(1); }
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const shell = w.RC.shell;
  const st = () => w.__rift.state;
  ok("the shell is loaded and mounted", !!shell && !!doc.getElementById("rift-shell-nav"));
  ok("the rail carries the module group",
    doc.querySelectorAll("#rift-shell-nav .nav-item:not([hidden])").length === shell.SCREENS.filter((sc) => shell.navAllowed(sc.label, st())).length,
    doc.querySelectorAll("#rift-shell-nav .nav-item:not([hidden])").length + " items");

  // 0a. the shell takes its time from RC.env, never from the machine's clock
  const shellSrc = fs.readFileSync(path.join(root, "rift/ui/shell.js"), "utf8");
  ok("the shell source never reads Date", !/Date\.now|new Date|Date\(/.test(shellSrc));
  ok("the shell's clock is RC.env.now", shell.now() === w.RC.env.now(), shell.now() + " vs " + w.RC.env.now());
  w.RC.env.provide(() => 424242, () => 0.5);
  ok("a host stamp moves the shell's clock", shell.now() === 424242, String(shell.now()));
  w.RC.env.provide(() => Date.now(), () => Math.random());

  // 0b. every module tab wears an icon from the shield palette
  const PALETTE = new Set(["#4b5563", "#232932", "#c2cbd6", "#8b95a3", "#ff8a00", "#ffc46b", "#0b0e12"]);
  /* The rail now carries two groups. The module checks below are about the
     seven module pages; the city pages are checked on their own frame. */
  const moduleTabs = () => Array.from(doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="modules"] .nav-item'));
  ok("all seven module tabs carry an icon",
    moduleTabs().length === 7 && moduleTabs().every((b) => !!b.querySelector("svg")),
    moduleTabs().filter((b) => !b.querySelector("svg")).map((b) => b.textContent.trim()).join(", "));
  const offPalette = [];
  const emptyIcon = [];
  for (const tab of moduleTabs()) {
    const svg = tab.querySelector("svg");
    if (!svg || svg.innerHTML.length < 40) { emptyIcon.push(tab.textContent.trim()); continue; }
    Array.from(svg.querySelectorAll("path")).forEach((p) => {
      const fill = p.getAttribute("fill");
      if (!PALETTE.has(fill)) offPalette.push(tab.textContent.trim() + ":" + fill);
    });
  }
  ok("every module icon is drawn", emptyIcon.length === 0, emptyIcon.join(", "));
  ok("every module icon uses the shield palette", offPalette.length === 0, offPalette.join(", "));
  const iconPaths = moduleTabs().reduce((n, b) => n + b.querySelectorAll("path").length, 0);
  ok("the module icons are not the rail's emoji stand-ins", iconPaths > 14, String(iconPaths) + " paths");
  const firstTab = moduleTabs()[0];
  const keptSvg = firstTab.querySelector("svg");
  if (keptSvg) keptSvg.remove();
  shell.refresh();
  await wait(20);
  ok("a tab without a drawing gets its icon on the next paint", !!firstTab.querySelector("svg"));

  // 0c. the Modules menu shuts four ways and never covers the page when shut
  const shellStyle = () => (doc.getElementById("rift-shell-style") || { textContent: "" }).textContent;
  const railEl = () => doc.getElementById("rift-shell-nav");
  const railTab = () => doc.getElementById("rift-shell-tab");
  const menuOpen = () => !!railEl() && railEl().classList.contains("is-open");
  const click = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  const openMenu = () => { if (!menuOpen()) click(railTab()); };

  openMenu();
  ok("the Modules tab opens the menu", menuOpen());
  ok("an open menu names the page's own room", doc.body.classList.contains("rf-rail-open"));
  ok("the page makes room for the open menu",
    /body\.rf-rail-open #rift-shell-page\{padding-right:210px/.test(shellStyle()), "padding rule");
  ok("the open tab tells the reader it is open", railTab().getAttribute("aria-expanded") === "true");
  click(moduleTabs()[0]);
  await wait(20);
  ok("choosing a page shuts the menu", !menuOpen());
  ok("a shut menu leaves the page its own room", !doc.body.classList.contains("rf-rail-open"));
  shell.hide();
  await wait(20);

  openMenu();
  doc.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await wait(20);
  ok("Escape shuts the menu", !menuOpen());

  openMenu();
  click(doc.getElementById("root"));
  await wait(20);
  ok("a click outside shuts the menu", !menuOpen());

  openMenu();
  click(railTab());
  await wait(20);
  ok("the Modules tab shuts it again", !menuOpen());
  ok("a shut menu is out of the way", !menuOpen() && !doc.body.classList.contains("rf-rail-open") &&
    /#rift-shell-nav\{[^}]*translate\(100%,-50%\)/.test(shellStyle()) &&
    /#rift-shell-nav\{[^}]*visibility:hidden/.test(shellStyle()), "closed rail rule");

  // 0d. a move to another page shuts the menu too
  openMenu();
  click(Array.from(doc.querySelectorAll(".sb-nav .nav-item"))
    .find((b) => b.textContent.trim().replace(/\s*\(\d+\)$/, "") === "Gym"));
  await wait(150);
  ok("moving to another page shuts the menu", !menuOpen());
  shell.hide();
  await wait(20);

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
    /* The top bar names the page that is open, not the client's own route. */
    const bar = doc.querySelector(".topbar-title h2");
    ok("the top bar names the open page: " + sc.id, !!bar && bar.textContent.trim() === sc.label,
      bar ? bar.textContent.trim() + " vs " + sc.label : "no bar");
    /* A table row carries its column name, so a phone can show it as a card. */
    if (sc.id === "bounty" || sc.id === "pointsmarket" || sc.id === "newspaper") {
      ok("a table cell carries its column name: " + sc.id,
        !!slot && !!slot.querySelector("td[data-th]"));
    }
    const before = errors.length;
    ok("no error while painting " + sc.id, errors.length === before, errors.slice(before)[0]);
  }
  ok("a shell page hides the client's own page", doc.body.classList.contains("rf-shell-mode"));
  shell.hide();
  await wait(20);
  ok("leaving the shell shows the client's page again", !doc.body.classList.contains("rf-shell-mode"));

  /* The frame is a body-level sibling of the client's page. The client hides
     .content on some routes, and the frame must not go with it. */
  const hostEl = doc.getElementById("rift-shell-page");
  ok("the frame is a child of body", !!hostEl && hostEl.parentNode === doc.body,
    hostEl ? (hostEl.parentNode.id || hostEl.parentNode.className) : "no frame");
  ok("the frame is not inside .content", !doc.querySelector(".content #rift-shell-page"));
  ok("hiding .content does not touch the frame",
    /body\.rf-shell-mode \.content\{display:none !important;\}/.test(shellStyle()) &&
    /body\.rf-shell-mode #rift-shell-page\{display:block;\}/.test(shellStyle()));
  /* The side rail stays on a city page, and the action card sits in the page's
     own column under its content instead of floating in a corner. */
  ok("the side rail stays on a city page",
    /body\.rf-shell-mode \.sidebar[^{]*\{[^}]*position:fixed/.test(shellStyle()) &&
    !/body\.rf-shell-mode \.sidebar\{display:none/.test(shellStyle()), "rail rule");
  ok("the page column keeps its width beside the rail",
    /body\.rf-shell-mode \.main[^{]*\{[^}]*margin-left:var\(--sidebar-w/.test(shellStyle()), "column rule");
  ok("the action card sits in the page column, not fixed",
    /#rift-shell-page\[data-rf-mode="card"\]\{padding:0 0 40px;\}/.test(shellStyle()) &&
    !/data-rf-mode="card"\]\{position:fixed/.test(shellStyle()), "card rule");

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
  /* Issue #93: staffReview sits in the review form opened by each row's pencil, not in a standing action bar.
     Issue #122: chronicleRead sits on each drawer press, not in a standing action bar. */
  const missing = registered.filter((a) => !declared.has(a) && a !== "staffReview" && a !== "chronicleRead");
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
    /* Issue #120: placeSell rows appear only for items the player actually
       holds, so an empty bag rightly has no Sell button. */
    /* Issue #146/#147: the Crimes hub opens crime detail pages, and the attempt
       buttons sit on those detail pages, not on the hub. */
    const short = shell.ACTIONS[route].filter((a) => names.indexOf(a.a) < 0 && a.a !== "placeSell" && !(route === "targets" && a.a === "targetRemove") && !(route === "forum" && a.a === "forumNewThread") && !(route === "crimes" && a.a === "crime") && !(route === "gym" && (a.a === "trainMax" || a.a === "buyGym"))).map((a) => a.a);
    if (short.length) uncovered.push(route + ": " + short.join(","));
  }
  ok("every placed verb has a button on its page", uncovered.length === 0, uncovered.join(" | "));

  // 2a. every placed verb sits in a form, so it has its own boxes
  const noForm = [];
  for (const route of Object.keys(shell.ACTIONS)) {
    if (!shell.ACTIONS[route].length) continue;
    await openPage(route);
    const scope = shell.SCREENS.some((s) => s.id === route)
      ? doc.getElementById("rift-shell-slot")
      : doc.getElementById("rift-shell-card-" + route);
    for (const spec of shell.ACTIONS[route]) {
      /* Issue #76: removing a target sits on each table row, not in a form.
         Issue #92: the new-thread form opens under a board table, not on the index. */
      if (route === "targets" && spec.a === "targetRemove") continue;
      if (route === "forum" && spec.a === "forumNewThread") continue;
      if (spec.a === "placeSell") continue;
      if (route === "crimes" && spec.a === "crime") continue;
      if (route === "gym" && (spec.a === "trainMax" || spec.a === "buyGym")) continue;
      const btns = scope ? Array.from(scope.querySelectorAll('[data-action="' + spec.a + '"]')) : [];
      if (!btns.some((b) => b.closest("[data-form]"))) noForm.push(route + ":" + spec.a);
    }
  }
  ok("every placed verb sits in a form", noForm.length === 0, noForm.join(", "));

  // 2b. the market's Buy verb sits on Items, not on the Marketplace page
  await openPage("items");
  const itemsCard = doc.getElementById("rift-shell-card-items");
  ok("the Items page carries the Buy verb", !!itemsCard && !!itemsCard.querySelector('[data-action="buy"]'),
    itemsCard ? itemsCard.textContent.replace(/\s+/g, " ").slice(0, 70) : "no card");
  await openPage("market");
  const marketCard = doc.getElementById("rift-shell-card-market");
  ok("the Marketplace page has no Buy button", !!marketCard && !marketCard.querySelector('[data-action="buy"]'),
    marketCard ? Array.from(marketCard.querySelectorAll("[data-action]")).map((b) => b.getAttribute("data-action")).join(",") : "no card");
  ok("the Marketplace page keeps its Pawn and List verbs", !!marketCard &&
    !!marketCard.querySelector('[data-action="pawn"]') && !!marketCard.querySelector('[data-action="list"]'));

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

  // 5a. the client's own feed is folded into the new log, once
  const legacy = { id: "e_legacy", kind: "crime", text: "A legacy line the client wrote.", at: w.RC.env.now() - 60000 };
  s.events = (s.events || []).concat([legacy]);
  const countLegacy = (page) => page.rows.filter((r) => r.text === "A legacy line the client wrote.").length;
  const firstPass = w.RC.events.entries(s, { limit: 200 });
  const secondPass = w.RC.events.entries(s, { limit: 200 });
  ok("a line from the client's own feed shows in the new log", countLegacy(firstPass) === 1, String(firstPass.total));
  ok("the fold never doubles a line", countLegacy(firstPass) === 1 && countLegacy(secondPass) === 1,
    countLegacy(firstPass) + "/" + countLegacy(secondPass));
  ok("an old client line counts as read", firstPass.rows.filter((r) => r.text === legacy.text).every((r) => r.seen === true));

  // a line from the client's own feed never raises the new counter
  const beforeLegacy = shell.unread();
  s.events = (s.events || []).concat([{ id: "e_legacy2", kind: "crime", text: "Only the old feed has this.", at: w.RC.env.now() }]);
  shell.refresh();
  await wait(50);
  ok("the old feed never raises the new counter", shell.unread() === beforeLegacy,
    shell.unread() + " after " + beforeLegacy);

  // marking read clears the count
  const readBtn = slot ? slot.querySelector('[data-shell="read"]') : null;
  if (readBtn) readBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(60);
  shell.refresh();
  await wait(30);
  ok("marking read clears the counter", shell.unread() === 0, String(shell.unread()));
  const cleared = navItem("Events") ? navItem("Events").querySelector(".rf-event-count") : null;
  ok("the Events tab drops the count at zero", !cleared || cleared.textContent.trim() === "", cleared ? cleared.textContent : "");

  // 5b. the Events tab opens the shell's log; the client's own log never shows
  const logEntryTab = navItem("Events");
  if (logEntryTab) logEntryTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(200);
  ok("the Events tab opens the shell log", shell.current() === "events", String(shell.current()));
  ok("the Events tab hides the client's own page", doc.body.classList.contains("rf-shell-mode"));
  const evSlot = doc.getElementById("rift-shell-slot");
  const evText = evSlot ? evSlot.textContent : "";
  ok("the Events tab prints the new log", /A test line for the shell/.test(evText), evText.replace(/\s+/g, " ").slice(0, 70));
  ok("the Event Log drawer tab opens the same screen", (() => {
    const logTab = doc.querySelector('#rift-shell-nav .nav-item[data-rift-route="events"]');
    if (!logTab) return false;
    logTab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    return shell.current() === "events";
  })());
  const styleText = (doc.getElementById("rift-shell-style") || { textContent: "" }).textContent;
  ok("the jail names sit on their own paper over the corridor",
    /\.rf-inmates \.rf-inmate\{[^}]*background:#f4efe2/.test(styleText), "jail rule");
  const homeAgain = navItem("Home");
  if (homeAgain) homeAgain.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(120);
  ok("the Home tab opens the shell Home screen", shell.current() === "home", String(shell.current()));
  const homeSlot = doc.getElementById("rift-shell-slot");
  const homeFlat = homeSlot ? homeSlot.textContent.replace(/\s+/g, " ") : "";
  ok("Home draws one cash card and one six-row figure block",
    !!homeSlot && homeSlot.querySelectorAll(".rf-home-cash").length === 1 &&
      homeSlot.querySelectorAll(".rf-home-figures .kv").length === 6 &&
      !!homeSlot.querySelector(".rf-home-figures .xp-line"),
    homeSlot ? homeSlot.querySelectorAll(".rf-home-cash").length + " cash / " + homeSlot.querySelectorAll(".rf-home-figures .kv").length + " rows" : "no slot");
  const cashText = "$" + Math.round(st().player.cash).toLocaleString("en-US");
  /* Events may tell the story of the money; count the page's own figures. */
  const homeNoEvents = homeSlot ? homeSlot.cloneNode(true) : null;
  if (homeNoEvents) homeNoEvents.querySelectorAll(".event-text").forEach((n) => n.remove());
  const moneyFlat = homeNoEvents ? homeNoEvents.textContent.replace(/\s+/g, " ") : "";
  ok("Home prints the wallet figure once and never prints both cash labels",
    moneyFlat.split(cashText).length - 1 === 1 && !/cash on file/i.test(homeFlat) && /cash on hand/i.test(homeFlat),
    cashText + " x" + (moneyFlat.split(cashText).length - 1));
  ok("Home prints the word Points once", (homeFlat.match(/\bPoints\b/g) || []).length === 1,
    String((homeFlat.match(/\bPoints\b/g) || []).length));
  const chipTexts = homeSlot ? Array.from(homeSlot.querySelectorAll(".hero .chips .tag")).map((b) => b.textContent.trim()) : [];
  ok("Home puts Level in the LEVEL chip and the state in the STATUS chip",
    /^Level \d+$/.test(chipTexts[0] || "") && /^(On the street|In jail|Hospitalised|Travelling)/.test(chipTexts[1] || ""),
    chipTexts.slice(0, 2).join(" | "));
  const quickLabels = homeSlot ? Array.from(homeSlot.querySelectorAll(".hero-quick button")).map((b) => b.textContent.trim()) : [];
  ok("Home keeps the six test buttons",
    ["Level +1", "+$100m", "+1 Bust", "+1 Revive", "+100 Merc", "End course"].every((x) => quickLabels.indexOf(x) > -1),
    quickLabels.join(" | "));
  const pageLinks = homeSlot ? Array.from(homeSlot.querySelectorAll("[data-open-page]")).map((b) => b.getAttribute("data-open-page")) : [];
  ok("Home shortcuts open Crimes, Gym and Fight Club",
    ["Crimes", "Gym", "Fight Club"].every((x) => pageLinks.indexOf(x) > -1), pageLinks.join(" | "));
  const homeOrder = ["Vitals", "Battle stats", "Criminal record", "Latest events", "Cash on hand"];
  ok("Home keeps the required order",
    homeOrder.every((x, i) => i === 0 || homeFlat.indexOf(x) > homeFlat.indexOf(homeOrder[i - 1])), homeFlat.slice(0, 180));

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

  // 7. the seven city pages: one frame, and every figure read from its module
  const CITY = ["citymap", "profile", "hunting", "bazaar", "museum", "contests", "calendar", "settings",
    "newspaper", "bounty", "pointsmarket", "messages", "forum", "friends", "enemies", "targets", "invites"];
  ok("the rail carries the city group", doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="city"] .nav-item').length === 13,
    String(doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="city"] .nav-item').length));
  ok("the rail carries the community group", doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="community"] .nav-item').length === 3,
    String(doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="community"] .nav-item').length));
  ok("the rail carries the Lists group with Friends, Enemies and Targets",
    doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="lists"] .nav-item').length === 3,
    String(doc.querySelectorAll('#rift-shell-nav .nav-group[data-group="lists"] .nav-item').length));
  for (const id of CITY) {
    const before = errors.length;
    shell.hide();
    await wait(10);
    shell.show(id);
    await wait(30);
    const slot = doc.getElementById("rift-shell-slot");
    const card = slot ? slot.querySelector(".rf-frame") : null;
    ok("city page wears the shared frame: " + id,
      !!card && !!card.querySelector(".rf-frame-head .rf-frame-title") &&
      (id === "forum" ? !!card.querySelector(".rf-frame-head .rf-frame-links") : !!card.querySelector(".rf-frame-head .rf-frame-links .rf-frame-link")) &&
      (id === "forum" ? !card.querySelector(".rf-frame-guide") : !!card.querySelector(".rf-frame-guide .rf-frame-i")) &&
      (id === "citymap" ? !!card.querySelector(".rf-city-tabs") : id === "settings" ? !!card.querySelector(".rf-frame-body .pref-panel") : id === "calendar" ? !!card.querySelector(".rf-frame-body .rf-cal-months") : !!card.querySelector(".rf-frame-body .rf-frame-table")),
      card ? String(card.textContent).replace(/\s+/g, " ").slice(0, 60) : "no frame");
    ok("city page paints without error: " + id, !!slot && slot.textContent.length > 120 && errors.length === before,
      errors.slice(before)[0] || String(slot && slot.textContent.length));
  }

  const cityText = async (id) => {
    shell.show(id);
    await wait(20);
    const slot = doc.getElementById("rift-shell-slot");
    return slot ? slot.textContent.replace(/\s+/g, " ") : "";
  };

  // the city page opens on the Quick Links tab: seven Torn groups plus ours
  let t = await cityText("citymap");
  ok("the city page defaults to the Quick Links tab",
    !!doc.querySelector('#rift-shell-slot [data-city-tab="quicklinks"][aria-selected="true"]') &&
    doc.querySelectorAll("#rift-shell-slot [data-qgroup]").length === 8,
    String(doc.querySelectorAll("#rift-shell-slot [data-qgroup]").length));
  ok("the unbuilt Torn places carry the Not built yet tag",
    doc.querySelectorAll("#rift-shell-slot .rf-qitem.is-off").length === 1 &&
    doc.querySelectorAll("#rift-shell-slot .rf-qitem.is-off[disabled]").length === 0,
    String(doc.querySelectorAll("#rift-shell-slot .rf-qitem.is-off").length));
  ok("Church and Casino are not in Quick Links",
    !doc.querySelector('#rift-shell-slot [data-unbuilt="church"]') &&
    !doc.querySelector('#rift-shell-slot [data-unbuilt="casino"]') &&
    !doc.querySelector('#rift-shell-slot [data-open-torn="church"]') &&
    !doc.querySelector('#rift-shell-slot [data-open-torn="casino"]'));
  // issue #63: tapping an unbuilt row answers in the result bar
  doc.querySelector('#rift-shell-slot [data-unbuilt="itemmarket"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  ok("tapping Item Market says it is not built yet in the result bar",
    doc.getElementById("rift-shell-result").textContent === "Item Market is not built yet.",
    doc.getElementById("rift-shell-result").textContent);
  ok("the Quick Links tab stays open after the unbuilt tap",
    !!doc.querySelector('#rift-shell-slot [data-city-tab="quicklinks"][aria-selected="true"]'));
  /* Issue #69 part 4: locked places hide at level 1, so the own group holds its
     sixteen pins only and the seven moved places wait for their conditions. */
  ok("the Quick Links list carries 34 Torn places and 16 own pins at level 1",
    doc.querySelectorAll("#rift-shell-slot [data-open-torn]").length === 33 &&
    doc.querySelectorAll('#rift-shell-slot [data-qgroup="ours"] [data-open-pin], #rift-shell-slot [data-qgroup="ours"] [data-rift-route], #rift-shell-slot [data-qgroup="ours"] [data-open-torn]').length === 16 &&
    doc.querySelectorAll("#rift-shell-slot [data-unbuilt]").length === 1,
    doc.querySelectorAll("#rift-shell-slot [data-open-torn]").length + " + " +
    doc.querySelectorAll("#rift-shell-slot [data-open-pin]").length + " + " +
    doc.querySelectorAll('#rift-shell-slot [data-qgroup="ours"] [data-rift-route]').length);
  const sortSel = doc.querySelector("#rift-shell-slot [data-city-sort]");
  sortSel.value = "name";
  sortSel.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(20);
  ok("the sort control re-sorts the Quick Links",
    doc.querySelectorAll("#rift-shell-slot [data-qgroup]").length === 1);
  const sortSel2 = doc.querySelector("#rift-shell-slot [data-city-sort]");
  sortSel2.value = "area";
  sortSel2.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(20);
  doc.querySelector('#rift-shell-slot [data-city-tab="map"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
  ok("the Map tab opens from its tab button",
    !!doc.querySelector('#rift-shell-slot [data-city-tab="map"][aria-selected="true"]') &&
    !!doc.querySelector("#rift-shell-slot .rf-map-viewport"));
  ok("the Key of Symbols prints the six classes",
    doc.querySelectorAll("#rift-shell-slot .rf-key-item").length === 6,
    String(doc.querySelectorAll("#rift-shell-slot .rf-key-item").length));
  const beforeZoom = doc.querySelector("#rift-shell-slot .rf-zoom-level").textContent;
  doc.querySelector('#rift-shell-slot [data-city-zoom="in"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  const afterZoom = doc.querySelector("#rift-shell-slot .rf-zoom-level").textContent;
  ok("the map zooms in and out", beforeZoom === "100%" && afterZoom === "125%", beforeZoom + " -> " + afterZoom);
  doc.querySelector('#rift-shell-slot [data-city-zoom="out"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  ok("zoom never drops below its floor", doc.querySelector("#rift-shell-slot .rf-zoom-level").textContent === "100%");
  // issue #63: the blocks show by default; unchecking hides them, checking shows them
  ok("the territory layer shows sixteen blocks by default",
    doc.querySelectorAll("#rift-shell-slot .rf-block").length === 16 &&
    doc.querySelector("#rift-shell-slot [data-city-territories]").checked === true,
    String(doc.querySelectorAll("#rift-shell-slot .rf-block").length));
  const terrBox = doc.querySelector("#rift-shell-slot [data-city-territories]");
  terrBox.checked = false;
  terrBox.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(20);
  ok("unchecking Show territories hides the blocks",
    doc.querySelectorAll("#rift-shell-slot .rf-block").length === 0,
    String(doc.querySelectorAll("#rift-shell-slot .rf-block").length));
  doc.querySelector("#rift-shell-slot [data-city-territories]").checked = true;
  doc.querySelector("#rift-shell-slot [data-city-territories]").dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait(20);
  ok("checking Show territories draws sixteen blocks again",
    doc.querySelectorAll("#rift-shell-slot .rf-block").length === 16,
    String(doc.querySelectorAll("#rift-shell-slot .rf-block").length));
  const warRules = doc.querySelector("#rift-shell-slot [data-war-rules]");
  const warRulesText = warRules ? warRules.textContent.replace(/\s+/g, " ") : "";
  ok("the map prints the territory war numbers on screen",
    !!warRules && warRulesText.indexOf("10 members") > -1 && warRulesText.indexOf("5 energy") > -1 &&
    warRulesText.indexOf("5 to 30") > -1 && warRulesText.indexOf("50,000") > -1 &&
    warRulesText.indexOf("72 hours") > -1 && warRulesText.indexOf("90-day") > -1,
    warRulesText.slice(0, 200));
  doc.querySelector('#rift-shell-slot [data-city-block="blk_14"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  const panel = doc.querySelector("#rift-shell-slot .rf-block-panel");
  const ptext = panel ? panel.textContent.replace(/\s+/g, " ") : "";
  ok("clicking a block opens the panel with the six fields",
    !!panel && ["Name", "Sector", "Size", "Density", "Slots", "Daily respect"].every((k) => ptext.indexOf(k) > -1),
    ptext.slice(0, 180));
  ok("the block panel prints the new daily respect",
    ptext.indexOf("150") > -1 && ptext.indexOf("Block 14") > -1 && ptext.indexOf("Buildings") > -1,
    ptext.slice(0, 180));
  // issue #63: the block table has a Racket column, not a repeated Size view
  const headers = Array.from(doc.querySelectorAll("#rift-shell-slot .rf-frame-table thead th")).map((th) => th.textContent);
  ok("the block table names the Racket column instead of repeating Size",
    headers.indexOf("Racket") > -1 && headers.indexOf("View") === -1 && headers.filter((x) => x === "Size").length === 1,
    headers.join("|"));
  // issue #62 phase 4: the panel carries war info when the block is attacked,
  // and the map prints the faction's daily income (respect + racket)
  const wst = st();
  const savedFaction = wst.faction;
  wst.faction = { name: "The Crew", members: new Array(10).fill(0).map((_, i) => ({ id: "m" + i })),
    territories: [{ id: "blk_14", since: 0 }, { id: "blk_08", since: 0 }] };
  wst.city = wst.city || {};
  wst.city.war = wst.city.war || { active: {}, lostAt: 0, lostWarAt: {}, history: {} };
  wst.city.war.active.blk_14 = { block: "blk_14", attacker: "Rivals", startedAt: w.RC.env.now() - 1000 * 3600,
    slots: 30, goal: RC.city.warGoal(RC.city.territoryById("blk_14")), wall: ["a", "b"], participants: 2, defenderPoints: 0 };
  shell.refresh();
  await wait(20);
  const warText = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
  ok("the block panel shows the attackers, the wall and the score when attacked",
    warText.indexOf("Under attack by Rivals") > -1 && warText.indexOf("2 on the wall") > -1 &&
    warText.indexOf("/ 1,500,000") > -1, warText.slice(warText.indexOf("Under attack"), warText.indexOf("Under attack") + 120));
  ok("the map prints the faction's daily income from respect and rackets",
    warText.indexOf("Daily faction income") > -1 && warText.indexOf("$35,000,000 racket cash") > -1,
    warText.slice(warText.indexOf("Daily faction income"), warText.indexOf("Daily faction income") + 120));
  delete wst.city.war.active.blk_14;
  wst.faction = savedFaction;
  // the map prints its own blocks and their respect
  ok("the map prints every block", RC.city.TERRITORIES.every((b) => t.indexOf(b.name) > -1), String(RC.city.TERRITORIES.length));
  ok("the map prints the respect of a block from the module",
    t.indexOf(String(RC.city.dailyRespect(RC.city.TERRITORIES[0]))) > -1, String(RC.city.dailyRespect(RC.city.TERRITORIES[0])));
  doc.querySelector('#rift-shell-slot [data-city-view="racket"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  const racketText = doc.getElementById("rift-shell-slot").textContent;
  ok("the racket view prints Torn's racket names",
    RC.city.TERRITORIES.every((b) => racketText.indexOf(b.racket) > -1) && racketText.indexOf("Illegal Casino") > -1,
    "Illegal Casino");
  doc.querySelector('#rift-shell-slot [data-city-view="territory"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(20);
  const pins = doc.querySelectorAll("#rift-shell-slot [data-place]");
  ok("every place is a pin on the map", pins.length === RC.city.PLACES.length, pins.length + " pins");
  doc.querySelector('#rift-shell-slot [data-place="museum"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(30);
  ok("a pin opens the place it names", shell.current() === "museum", String(shell.current()));

  // the profile reads the save's own level and the rival's row
  const stt = st();
  stt.player.level = 37;
  stt.player.name = "Vex Marlow";
  stt.rivals = [{ id: "rq", name: "Print Me", level: 12, status: "ok", battle: { strength: 44 } }];
  shell.refresh();
  await wait(20);
  t = await cityText("profile");
  ok("the profile prints the save's level", t.indexOf("37") > -1, t.slice(0, 80));
  ok("the profile lists the other players", t.indexOf("Print Me") > -1);
  doc.querySelector('#rift-shell-slot [data-profile="Print Me"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(30);
  t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
  ok("choosing a player opens their page", t.indexOf("Print Me") > -1);
  ok("and prints the rival's strength from their row", t.indexOf("44") > -1, t.slice(0, 80));

  // hunting reads the travel module's sessions and prices
  t = await cityText("hunting");
  ok("the hunting page prints every session", Object.keys(RC.travel.HUNT_ANIMALS).every((k) => t.indexOf(k.charAt(0).toUpperCase() + k.slice(1)) > -1));
  ok("the hunting page prints the module's cost", t.indexOf(w.RC.util.money(RC.travel.HUNT_COST)) > -1, String(RC.travel.HUNT_COST));

  // the bazaar reads the stall and its rows
  stt.player.points = 500;
  if (!RC.bazaar.owned(stt)) RC.bazaar.openStall(stt);
  if (!RC.bazaar.listings(stt).length) RC.bazaar.add(stt, "sfak", 1, 777);
  shell.refresh();
  await wait(20);
  t = await cityText("bazaar");
  ok("the bazaar prints the module's own price", t.indexOf("777") > -1, t.slice(0, 80));
  ok("the bazaar lists a player stall", t.indexOf("Print Me") > -1 || t.indexOf("Stall") > -1);
  const bag = stt.player.inventory.filter((r) => r.qty > 0).map((r) => r.id);
  const itemSel = doc.querySelector('#rift-shell-slot select[data-k="item"]');
  ok("the bazaar's item box is a list of the bag, not a typed id",
    !!itemSel && itemSel.options.length === bag.length && bag.every((id) => Array.from(itemSel.options).some((o) => o.value === id)),
    itemSel ? itemSel.options.length + " options for " + bag.length : "no select");
  ok("the item box prints names, not ids",
    !!itemSel && Array.from(itemSel.options).every((o) => o.textContent !== o.value || /[A-Z ]/.test(o.textContent)),
    itemSel ? itemSel.options[0].textContent : "no select");

  const rowSel = doc.querySelector('#rift-shell-slot select[data-k="id"]');
  ok("the take-down box lists the stall's own rows",
    !!rowSel && rowSel.options.length === RC.bazaar.listings(stt).length, rowSel ? rowSel.options.length + " rows" : "no select");
  const stallSel = doc.querySelector('#rift-shell-slot select[data-k="stall"]');
  const stalls = RC.bazaar.directory(stt).filter((d) => !d.mine).length;
  ok("the buy box lists the player stalls", !!stallSel && stallSel.options.length === stalls,
    stallSel ? stallSel.options.length + " stalls" : "no select");
  ok("the stall box prints the owner's name",
    !!stallSel && Array.from(stallSel.options).every((o) => /[A-Za-z]/.test(o.textContent) && o.textContent.indexOf("_") < 0),
    stallSel ? Array.from(stallSel.options).map((o) => o.textContent).join(",") : "no select");
  stt.player.bazaar = false;
  shell.refresh();
  await wait(20);
  t = await cityText("bazaar");
  ok("the stall's price prints as points, not dollars", /It costs 250 points/.test(t) && t.indexOf("$250 points") < 0, t.slice(0, 80));
  stt.player.bazaar = true;
  shell.refresh();
  await wait(20);

  // the museum reads its gate and its sets
  t = await cityText("museum");
  ok("a shut museum says so on its own page", t.indexOf("History") > -1);
  stt.player.courses = ["his1140"];
  shell.refresh();
  await wait(20);
  t = await cityText("museum");
  ok("an open museum prints its three tables", RC.museum.TABLES.every((x) => t.indexOf(x.name) > -1));
  ok("and a shut museum no longer names the gate", t.indexOf("shut until") < 0);

  // the contests read the calendar and the multipliers
  t = await cityText("contests");
  const contestNames = RC.contests.contestRows(stt).map((r) => r.name);
  ok("a contest page prints a calendar contest", contestNames.length === 0 || contestNames.some((n) => t.indexOf(n) > -1),
    contestNames.join(","));
  ok("the contest page prints the live multiplier table", RC.contests.multRows(stt).every((m) => t.indexOf(String(m.key)) > -1));

  // Issue #79/#80/#81: the preferences shell, its section list and its three working panels.
  {
    const SECTIONS = [
      ["settings", "General settings"], ["security-settings", "Security settings"],
      ["attack-preferences", "Attack settings"], ["icon-settings", "Icon settings"],
      ["navigation-settings", "Navigation settings"], ["email-subscriptions", "Email subscriptions"],
      ["api-keys", "API Keys"], ["change-name", "Change name"], ["change-email", "Change email"],
      ["change-password", "Change password"], ["sex-change", "Change gender"],
      ["profile-signature", "Profile signature"], ["forum-signature", "Forum signature"],
      ["uploaded-images", "Uploaded images"], ["close-account", "Close Account"]
    ];
    w.location.hash = "";
    shell.show("settings");
    await wait(30);
    const slot = doc.getElementById("rift-shell-slot");
    const trigger = () => slot.querySelector("[data-pref-menu-toggle]");
    ok("the section list sits beside the panel and carries all fifteen rows without opening",
      !!trigger() && trigger().textContent.trim() === "General settings" && !!slot.querySelector(".pref-menu") &&
        !slot.querySelector(".pref-menu").hasAttribute("hidden") &&
        !!slot.querySelector(".pref-shell .pref-menu-wrap") && !!slot.querySelector(".pref-shell .pref-panels"));
    const items = Array.from(slot.querySelectorAll(".pref-menu-item"));
    ok("the section list shows all fifteen rows in Torn's order and label only",
      items.length === 15 && items.every((b, i) => b.textContent.trim() === SECTIONS[i][1]) &&
        slot.querySelectorAll(".pref-menu-item img, .pref-menu-item svg").length === 0,
      items.length + " rows");
    ok("Security settings is the one red row",
      items.filter((b) => b.classList.contains("is-security")).length === 1 &&
        items[1].classList.contains("is-security") && items[1].textContent.trim() === "Security settings");
    const blocks = [[]];
    Array.from(slot.querySelector(".pref-menu").children).forEach((el) => {
      if (el.classList.contains("pref-menu-space")) blocks.push([]);
      else blocks[blocks.length - 1].push(el);
    });
    ok("the menu splits into four blocks with a gap after rows 7, 11 and 14",
      blocks.map((b) => b.length).join("/") === "7/4/3/1", blocks.map((b) => b.length).join("/"));

    click(items[10]);
    await wait(30);
    ok("picking Change gender writes its hash and closes the menu",
      w.location.hash === "#sex-change" && !slot.querySelector(".pref-menu").classList.contains("is-open") &&
        slot.querySelector(".rf-frame-title").textContent.trim() === "Change gender",
      w.location.hash + " / " + (slot.querySelector(".rf-frame-title") || {}).textContent);
    const genderPanel = slot.querySelector('[data-settings-panel="sex-change"]');
    ok("Change gender asks Torn's question and offers Male, Female and Enby",
      !!genderPanel && !genderPanel.hasAttribute("hidden") &&
        genderPanel.textContent.indexOf("Would you like to change your gender?") > -1 &&
        Array.from(genderPanel.querySelectorAll(".pref-option-label")).map((x) => x.textContent).join(",") === "Male,Female,Enby");
    ok("one panel is open at a time", slot.querySelectorAll(".pref-panel:not([hidden])").length === 1);
    click(trigger());
    await wait(10);
    ok("the phone trigger opens the section list and marks the shell so the panel hides",
      slot.querySelector(".pref-menu").classList.contains("is-open") && slot.querySelector(".pref-shell").classList.contains("is-menu-open"));
    doc.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(20);
    ok("Escape closes the preferences menu", !slot.querySelector(".pref-menu").classList.contains("is-open"));
    click(trigger());
    await wait(10);
    click(slot.querySelector(".rf-frame-head"));
    await wait(20);
    ok("a press outside closes the preferences menu", !slot.querySelector(".pref-menu").classList.contains("is-open"));

    const plain = {
      "security-settings": "This section arrives with accounts.",
      "icon-settings": "This section arrives when the city has more than one icon set to choose from.",
      "navigation-settings": "This section's panel is empty and was never recorded, so there is nothing to copy yet.",
      "email-subscriptions": "This section arrives with accounts.",
      "api-keys": "This section arrives with accounts.",
      "change-name": "This section arrives with accounts.",
      "change-email": "This section arrives with accounts.",
      "change-password": "This section arrives with accounts.",
      "profile-signature": "This section arrives when a profile can carry a signature.",
      "forum-signature": "This section arrives when a forum post can carry a signature.",
      "uploaded-images": "This section arrives with accounts.",
      "close-account": "This section arrives with accounts."
    };
    const plainBad = Object.keys(plain).filter((id) => {
      const p = slot.querySelector('[data-settings-panel="' + id + '"]');
      return !p || p.textContent.trim() !== plain[id] || p.querySelectorAll("button,input,select,textarea").length !== 0;
    });
    ok("the twelve deferred panels carry exactly one plain line and no controls", plainBad.length === 0, plainBad.join(","));

    const realFetch = w.fetch;
    w.fetch = (url, init) => {
      const body = JSON.parse((init && init.body) || "{}");
      const out = w.RC.actions.apply(stt, Object.assign({ a: body.action }, body));
      if (out && out.ok === false) return Promise.resolve({ json: () => Promise.resolve({ error: out.message || "refused" }) });
      return Promise.resolve({ json: () => Promise.resolve({ result: out }) });
    };
    w.location.hash = "#settings";
    shell.show("settings");
    await wait(20);
    const panel = (id) => slot.querySelector('[data-settings-panel="' + id + '"]');
    const optIn = (id, label) => Array.from(panel(id).querySelectorAll(".pref-option")).find((b) => b.textContent.trim() === label);
    ok("General settings has no save button",
      panel("settings").querySelectorAll(".pref-btn").length === 0 && panel("settings").textContent.indexOf("UPDATE SETTINGS") < 0);
    click(optIn("settings", "Off"));
    await wait(30);
    ok("Honor Names Off saves in the live state and a reload",
      w.RC.settings.get(stt).honorNames === false && w.RC.save.load().settings.honorNames === false,
      String(w.RC.settings.get(stt).honorNames));
    const loadHonor = w.RC.save.load();
    ok("the loaded save keeps the new preference fields", loadHonor && loadHonor.settings && loadHonor.settings.honorNames === false);
    click(optIn("settings", "On"));
    await wait(30);
    click(optIn("settings", "Topbar (legacy)"));
    await wait(30);
    ok("Topbar (legacy) saves and marks the root for the phone stylesheet",
      w.RC.settings.get(stt).touchscreenNav === "topbar" && doc.documentElement.getAttribute("data-rf-touchnav") === "topbar");
    click(optIn("settings", "Fly-out sidebar"));
    await wait(30);
    ok("Fly-out sidebar removes the topbar mark", !doc.documentElement.getAttribute("data-rf-touchnav"));

    w.location.hash = "#sex-change";
    shell.show("settings");
    await wait(20);
    ok("an unchosen gender marks no option", panel("sex-change").querySelectorAll(".pref-option.is-on").length === 0);
    click(optIn("sex-change", "Enby"));
    await wait(30);
    ok("Change gender stores Enby and marks the option chosen",
      stt.player.gender === "enby" && optIn("sex-change", "Enby").classList.contains("is-on"));
    shell.show("profile");
    await wait(20);
    let prof = slot.textContent.replace(/\s+/g, " ");
    ok("the profile prints the chosen Gender row word", prof.indexOf("Gender") > -1 && prof.indexOf("Enby") > -1, prof.slice(0, 100));

    w.location.hash = "#attack-preferences";
    shell.show("settings");
    await wait(20);
    const weight = (k) => panel("attack-preferences").querySelector('input[data-k="' + k + '"]');
    ok("Attack settings starts at Off and 100 / 100 / 100 / 0",
      w.RC.settings.get(stt).tempItems === "off" && [weight("primary"), weight("secondary"), weight("melee"), weight("temporary")].map((x) => x.value).join("/") === "100/100/100/0");
    ok("Attack settings has no save button",
      panel("attack-preferences").querySelectorAll(".pref-btn").length === 0 && panel("attack-preferences").textContent.indexOf("UPDATE SETTINGS") < 0);
    click(optIn("attack-preferences", "Re-equip after fight"));
    await wait(30);
    ok("Temporary Items Re-equip after fight saves", w.RC.settings.get(stt).tempItems === "re-equip");
    weight("primary").value = "50";
    weight("secondary").value = "0";
    weight("melee").value = "25";
    weight("temporary").value = "75";
    weight("temporary").dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(30);
    const savedW = w.RC.settings.weights(w.RC.save.load());
    ok("the four defending weights save and survive a reload",
      savedW.primary === 50 && savedW.secondary === 0 && savedW.melee === 25 && savedW.temporary === 75,
      JSON.stringify(savedW));

    w.RC.env.provide(() => 1800000000000, () => 0.5);
    w.RC.awards.bump(stt, "attacks.won", 5);
    w.RC.awards.bump(stt, "items.found", 50);
    ok("a medal grant stamps its earned date at the moment it is granted",
      stt.player.awardDates && stt.player.awardDates.m204 === 1800000000000, String(stt.player.awardDates && stt.player.awardDates.m204));
    w.RC.env.provide(() => Date.now(), () => Math.random());
    shell.show("awards");
    await wait(20);
    ok("the three Awards tabs carry their own category dropdowns",
      slot.querySelectorAll("[data-award-tab]").length === 3 &&
      !!slot.querySelector('#award-panel-honours [data-award-filter="honours"]') &&
      !!slot.querySelector('#award-panel-medals [data-award-filter="medals"]') &&
      !!slot.querySelector('#award-panel-merits [data-award-filter="merits"]'));
    ok("the honours dropdown reads the data's categories",
      slot.querySelectorAll('#award-panel-honours [data-award-filter="honours"] option').length === 19);
    ok("the honours list prints all 516 rows from data",
      slot.querySelectorAll("#award-panel-honours [data-award-key]").length === 516);
    const plates = slot.querySelectorAll("[data-award-honor]");
    ok("only earned honours are pickable and they carry their key", plates.length > 0 && plates.length < 516, String(plates.length));
    const camo = slot.querySelector('[data-award-honor="h39"]');
    ok("an earned honour draws its bar art with its name centred on the bar",
      !!camo && camo.querySelector("img").getAttribute("src") === "/assets/awards/honours/39.png" &&
      camo.querySelector(".award-plate-name").textContent === "Woodland Camo");
    const lockedCamo = slot.querySelector('[data-award-key="h40"]');
    ok("a locked honour has no bar art, a padlock, a fraction in its progress bar and its condition",
      !!lockedCamo && !lockedCamo.querySelector("img") && !!lockedCamo.querySelector(".award-hlock svg") &&
      lockedCamo.querySelector(".award-prog-text").textContent.trim() === "5 / 20" &&
      lockedCamo.textContent.indexOf("Win 20 attacks") > -1);
    const nullHonour = slot.querySelector('[data-award-key="h8"]');
    ok("a null-condition honour shows the padlock and condition with no fraction",
      !!nullHonour && !!nullHonour.querySelector(".award-hlock svg") &&
      nullHonour.textContent.indexOf("Achieve a high credit score with Duke") > -1 &&
      !nullHonour.querySelector(".award-prog") && !nullHonour.querySelector("img"));
    click(camo);
    await wait(20);
    ok("clicking a plate sets the chosen honour and draws it chosen",
      stt.player.honourBar === "h39" && stt.player.honor === "Woodland Camo" && slot.querySelector('[data-award-honor="h39"]').classList.contains("is-chosen"));
    click(slot.querySelector('[data-award-tab="medals"]'));
    await wait(20);
    ok("the medals tab lists seven families and no medals until a family opens",
      slot.querySelectorAll("#award-panel-medals [data-award-family]").length === 7 &&
      slot.querySelectorAll("#award-panel-medals [data-award-key]").length === 0);
    const famMisc = slot.querySelector('[data-award-family-toggle="miscellaneous"]');
    click(famMisc);
    await wait(20);
    const m204 = slot.querySelector('#award-panel-medals [data-award-key="m204"]');
    ok("tapping a family opens its medals: earned art with name and condition",
      !!m204 && m204.getAttribute("data-award-earned") === "1" &&
      m204.querySelector("img").getAttribute("src") === "/assets/awards/medals/204.png" &&
      m204.textContent.indexOf("Watchful") > -1 && m204.textContent.indexOf("Find 10 items in the city") > -1);
    const lockedMedal = Array.from(slot.querySelectorAll("#award-panel-medals .award-medalrow.is-locked"))[0];
    ok("a locked medal has no image, a grey padlock silhouette, Locked, name and condition",
      !!lockedMedal && !lockedMedal.querySelector("img") && !!lockedMedal.querySelector(".award-locksil") &&
      lockedMedal.textContent.indexOf("Locked") > -1 && lockedMedal.querySelector(".award-medalname").textContent.length > 0);
    click(slot.querySelector('[data-award-tab="merits"]'));
    await wait(20);
    ok("the merits tab lists available and used merits and 27 upgrade rows with level out of ten",
      slot.querySelector("#award-panel-merits").textContent.indexOf("Available Merits") > -1 &&
      slot.querySelector("#award-panel-merits").textContent.indexOf("Merits Used") > -1 &&
      slot.querySelectorAll("#award-panel-merits .award-meritrow").length === 27 &&
      slot.querySelector("#award-panel-merits .award-count").textContent.indexOf("/ 10") > -1);
    shell.show("profile");
    await wait(20);
    probar = slot.querySelector("[data-profile-honourbar]");
    ok("the profile name plate is the selected honour bar at 200x19 with the player name drawn on it",
      !!probar && probar.getAttribute("data-honour-id") === "h39" &&
      probar.querySelector("img").getAttribute("src") === "/assets/awards/honours/39.png" &&
      probar.querySelector("img").getAttribute("width") === "200" && probar.querySelector("img").getAttribute("height") === "19" &&
      probar.querySelector(".rf-profile-honour-name").textContent === "Vex Marlow");
    ok("the profile medals section is a swipe row of earned medal banners with name and date",
      !!slot.querySelector('[data-profile-medals] [data-medal-key="m204"]') &&
      slot.querySelector('[data-profile-medals] [data-medal-key="m204"] img').getAttribute("src") === "/assets/awards/medals/204.png" &&
      slot.querySelector('[data-profile-medals] [data-medal-key="m204"]').getAttribute("title").indexOf("Watchful") > -1 &&
      slot.querySelector('[data-profile-medals] [data-medal-key="m204"] .rf-profile-medal-date').textContent ===
        w.RC.events.stamp(stt.player.awardDates.m204).slice(0, 10));
    const gainedMedalAt = stt.player.awardDates.m204;
    delete stt.player.awardDates.m204;
    shell.show("profile");
    await wait(20);
    const viewDateEl = slot.querySelector('[data-profile-medals] [data-medal-key="m204"] .rf-profile-medal-date');
    ok("viewing a medal with no stored date does not write one",
      !Object.prototype.hasOwnProperty.call(stt.player.awardDates, "m204") && !!viewDateEl && viewDateEl.textContent === "Date not recorded",
      viewDateEl ? viewDateEl.textContent : "missing date element");
    stt.player.awardDates.m204 = gainedMedalAt;
    delete stt.player.awardDates.m204;
    w.RC.save.save(stt);
    const stampedOnLoad = w.RC.save.load();
    const stampedAt = stampedOnLoad && stampedOnLoad.player.awardDates.m204;
    ok("loading a save stamps a missing earned date once", stampedAt > 0, String(stampedAt));
    const loadedAgain = w.RC.save.load();
    ok("the stamped earned date is kept on the next load", loadedAgain && loadedAgain.player.awardDates.m204 === stampedAt,
      String(loadedAgain && loadedAgain.player.awardDates.m204));
    stt.player.awardDates.m204 = gainedMedalAt;
    w.RC.save.save(stt);
    stt.player.honourBar = null;
    shell.show("profile");
    await wait(20);
    probar = slot.querySelector("[data-profile-honourbar]");
    ok("the default honour bar carries the player name",
      !!probar && probar.classList.contains("is-default") && probar.textContent.replace(/\s+/g, " ").indexOf("Vex Marlow") > -1);
    shell.show("settings");
    await wait(20);
    click(optIn("settings", "Off"));
    await wait(30);
    shell.show("profile");
    await wait(20);
    prof = slot.textContent.replace(/\s+/g, " ");
    ok("Honor Names Off prints the name alone", prof.indexOf("Vex Marlow") > -1 && !slot.querySelector("[data-profile-honourbar]"));
    w.fetch = realFetch;
    w.location.hash = "";
    await wait(10);
  }

  // the five pages of this round read their own modules
  const st5 = st();
  st5.rivals = [{ id: "r1", name: "Dock Hand", level: 5, status: "ok" },
    { id: "r2", name: "Rival Two", level: 6, status: "ok" }];
  st5.player.cash = 500000;
  st5.player.points = 20;
  RC.events.append(st5, "crime", "A wallet left a pocket on Water Street.");
  RC.bounty.post(st5, "Dock Hand", 1000);
  RC.items.invAdd(st5, "knife", 1);
  RC.pointsMarket.seed(st5);
  RC.messages.seed(st5);
  shell.refresh();
  await wait(30);

  t = await cityText("newspaper");
  ok("the paper prints the newest log line", t.indexOf("Water Street") > -1, t.slice(0, 80));
  ok("the paper carries its six tabs", doc.querySelectorAll("#rift-shell-slot [data-news-tab]").length === RC.newspaper.TABS.length);
  doc.querySelector('#rift-shell-slot [data-news-tab="bounty"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(30);
  t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
  ok("the bounty tab prints the board", t.indexOf("Dock Hand") > -1, t.slice(0, 80));

  t = await cityText("bounty");
  ok("the bounty page prints the open bounty from the module", t.indexOf("Dock Hand") > -1 && t.indexOf("1,000") > -1, t.slice(0, 80));
  ok("the bounty page fills from the rivals on the save", RC.bounty.open(st5).some((b) => b.bot),
    RC.bounty.open(st5).map((b) => b.from + "→" + b.target).join(","));
  ok("the bounty page prints the fee from the module", t.indexOf(String(RC.bounty.FEE * 100)) > -1);

  ok("the auction house route and module are gone", !RC.auction && !RC.shell.SCREENS.auction);

  t = await cityText("pointsmarket");
  const firstOrder = RC.pointsMarket.orders(st5)[0];
  ok("the points market prints an order from the module", t.indexOf(w.RC.util.money(firstOrder.price)) > -1, t.slice(0, 80));

  t = await cityText("messages");
  const firstMail = RC.messages.inbox(st5)[0];
  ok("the inbox prints a letter from the module", t.indexOf(firstMail.subject) > -1, t.slice(0, 80));
  doc.querySelector('#rift-shell-slot [data-mail-open]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(30);
  t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
  ok("opening a letter prints its body", t.indexOf(firstMail.body.slice(0, 20)) > -1, t.slice(0, 80));

  /* The vacant screens are filled from the rivals the save carries, and the
     cartoon moves with the save instead of repeating one drawing. */
  ok("the points book holds a rival order", RC.pointsMarket.orders(st5).some((o) => !o.mine), String(RC.pointsMarket.orders(st5).length));
  ok("the inbox holds the rivals' letters", RC.messages.inbox(st5).some((m) => !m.mine), String(RC.messages.inbox(st5).length));
  const sceneOne = RC.newspaper.cartoon(st5).scene;
  ok("the cartoon carries a panel number", typeof sceneOne === "number", String(sceneOne));
  st5.eventSeq = (st5.eventSeq || 0) + 1;
  const sceneTwo = RC.newspaper.cartoon(st5).scene;
  ok("a new line draws a new cartoon panel", sceneOne !== sceneTwo, sceneOne + " -> " + sceneTwo);

  /* The three community pages read their own modules, and the replay of an
     action changes the module's own state. */
  st5.rivals = [
    { id: "c1", name: "Dock Hand", level: 5, status: "ok" },
    { id: "c2", name: "Rival Two", level: 6, status: "hospital" },
    { id: "c3", name: "Third Name", level: 12, status: "jail" },
    { id: "c4", name: "Fourth Name", level: 14, status: "ok" },
    { id: "c5", name: "Fifth Name", level: 11, status: "ok" },
    { id: "c6", name: "Sixth Name", level: 4, status: "ok" }
  ];
  st5.forum = undefined;
  st5.friendsBook = undefined;
  st5.invites = undefined;
  shell.refresh();
  await wait(20);
  const throws = (fn) => { try { fn(); return false; } catch (e) { return true; } };

  t = await cityText("forum");
  {
    const F = RC.forum;
    const errBefore = errors.length;
    const slot = () => doc.getElementById("rift-shell-slot");
    const card = () => doc.getElementById("rift-shell-card-forum");
    const secs = F.sections(st5);
    const SEC_NAMES = ["Announcements", "My Forums", "Main Forums", "Other Forums"];
    const SEC_COUNTS = [1, 1, 26, 18];
    ok("the forum card reads Forums with no sub line, no header links and no guide",
      !!card() && card().querySelector(".rf-frame-title").textContent.trim() === "Forums" &&
        !card().querySelector(".rf-frame-sub") && card().querySelectorAll(".rf-frame-links .rf-frame-link").length === 0 &&
        !card().querySelector(".rf-frame-guide") &&
        shell.SCREENS.find((s) => s.id === "forum").label === "Forums",
      card() ? card().querySelector(".rf-frame-title").textContent.trim() : "no card");
    ok("the forum has four sections with 46 board rows in order",
      secs.length === 4 && secs.map((x) => x.name).join("|") === SEC_NAMES.join("|") &&
        secs.map((x) => x.boards.length).join("|") === SEC_COUNTS.join("|") &&
        Array.from(card().querySelectorAll(".rf-forum-sec .rf-shell-h")).map((h) => h.textContent.trim()).join("|") === SEC_NAMES.join("|") &&
        card().querySelectorAll(".rf-forum-boardbtn").length === 46,
      secs.map((x) => x.boards.length).join("/"));
    const boardNames = secs.reduce((a, sec) => a.concat(sec.boards.map((b) => b.name)), []);
    ok("every board prints its name and its captured count without a thousands separator",
      boardNames.every((n) => t.indexOf(n) > -1) && t.indexOf("28050") > -1 && t.indexOf("28,050") < 0 &&
        t.indexOf("10087") > -1 && card().querySelector('.rf-forum-boardbtn[data-forum-section="general"] .rf-forum-count').textContent.trim() === "28050",
      boardNames.length + " boards");
    const nonRel = Array.from(card().querySelectorAll(".rf-forum-boardbtn")).filter((b) => b.querySelector(".rf-forum-bname").textContent.trim() === "Non-related Forums");
    ok("Non-related Forums appears once in Main and once in Other with the same count",
      nonRel.length === 2 && nonRel.every((b) => b.querySelector(".rf-forum-count").textContent.trim() === "17034") &&
        nonRel[0].closest(".rf-forum-sec").getAttribute("data-forum-sec") === "main" &&
        nonRel[1].closest(".rf-forum-sec").getAttribute("data-forum-sec") === "other");
    const tables = Array.from(card().querySelectorAll(".rf-forum-sec .rf-frame-table"));
    ok("each of the four section tables has exactly Threads and Last Poster headers",
      tables.length === 4 && tables.every((tb) => Array.from(tb.querySelectorAll("thead th")).map((h) => h.textContent.trim()).join("|") === "Threads|Last Poster"));
    const glyphs = Array.from(card().querySelectorAll(".rf-forum-boardbtn .rf-forum-glyph"));
    ok("every board row draws an 18x18 inline glyph and only the two Non-related rows share one",
      glyphs.length === 46 && glyphs.every((g) => g.tagName.toLowerCase() === "svg" && g.getAttribute("width") === "18" &&
        g.getAttribute("height") === "18" && g.getAttribute("viewBox") === "0 0 16 16" && g.innerHTML.length > 20) &&
        new Set(glyphs.map((g) => g.outerHTML)).size === 45,
      String(new Set(glyphs.map((g) => g.outerHTML)).size));
    const banners = Array.from(card().querySelectorAll(".rf-forum-brow .rf-player-banner"));
    ok("every board row prints a 76x18 player banner and a name beside it",
      banners.length === 46 && banners.every((b) => b.getAttribute("width") === "76" && b.getAttribute("height") === "18" &&
        b.getAttribute("viewBox") === "0 0 76 18") &&
        Array.from(card().querySelectorAll(".rf-forum-brow .rf-forum-poster")).every((p) => p.textContent.trim().length > 0),
      String(banners.length));
    const firstBanner = banners[0] ? banners[0].outerHTML : "";
    const railHeads = Array.from(card().querySelectorAll(".rf-forum-rail .rf-shell-h")).map((h) => h.textContent.trim());
    ok("the right rail prints the seven blocks in order",
      railHeads.length === 7 && railHeads[0] === "Search Forum" && railHeads[1] === "Karma Rating" &&
        railHeads[2] === "My Threads (0)" && railHeads[3] === "Subscribed Threads (0)" &&
        railHeads[4] === "Feed (0)" && /^Friends \(\d+\)$/.test(railHeads[5]) && railHeads[6] === "Popular Threads",
      railHeads.join("|"));
    const search = card().querySelector(".rf-forum-search");
    ok("Search Forum carries its two one-option selects, its field and its SEARCH button",
      !!search && Array.from(search.querySelectorAll("select")).map((s) => Array.from(s.options).map((o) => o.textContent).join("/")).join("|") === "All Forums|All Posts" &&
        search.querySelector("input").getAttribute("placeholder") === "Enter search term" &&
        search.querySelector("[data-forum-search]").textContent.trim() === "SEARCH");
    ok("the rail prints the captured empty sentences and the total post count word for word",
      t.indexOf("You have not made any threads recently.") > -1 && t.indexOf("You have no subscribed threads") > -1 &&
        t.indexOf("You do not have any recent feeds.") > -1 && t.indexOf("Total Post Count: 0") > -1);
    const popEntries = Array.from(card().querySelectorAll(".rf-forum-pop li"));
    const popCounts = popEntries.map((li) => { const m = /(\d+) replies/.exec(li.textContent); return m ? Number(m[1]) : -1; });
    ok("Popular Threads lists five entries with <n> replies in descending order",
      popEntries.length === 5 && popCounts.every((n) => n >= 0) &&
        popCounts.every((n, i) => i === 0 || popCounts[i - 1] >= n) &&
        popEntries.every((li) => li.querySelector(".rf-forum-link").textContent.trim().length > 0),
      popCounts.join(","));
    const q = card().querySelector("[data-forum-q]");
    q.value = "Poker";
    click(card().querySelector("[data-forum-search]"));
    await wait(20);
    const filtered = Array.from(slot().querySelectorAll(".rf-forum-boardbtn .rf-forum-bname")).map((n) => n.textContent.trim());
    ok("Search Forum filters the tables to the boards whose names contain the text",
      filtered.length === 1 && filtered[0] === "Poker", filtered.join(","));
    card().querySelector("[data-forum-q]").value = "";
    click(card().querySelector("[data-forum-search]"));
    await wait(20);
    ok("clearing Search Forum restores all 46 boards", slot().querySelectorAll(".rf-forum-boardbtn").length === 46);
    shell.refresh();
    await wait(20);
    ok("the same player draws a byte-identical banner on a refresh",
      card().querySelector(".rf-forum-brow .rf-player-banner").outerHTML === firstBanner);

    click(card().querySelector('[data-forum-section="general"]'));
    await wait(25);
    t = slot().textContent.replace(/\s+/g, " ");
    const genThread = F.threadsOf(st5, "general")[0];
    ok("a board opens with its two toolbar buttons, page strip, two tabs and five headers",
      !!card() && card().querySelector(".rf-frame-title").textContent.trim() === "Forums" && !card().querySelector(".rf-frame-sub") &&
        card().querySelectorAll(".rf-frame-links .rf-frame-link").length === 0 &&
        Array.from(card().querySelectorAll(".rf-forum-bar .btn")).map((b) => b.textContent.trim()).join("|") === "Back to Main|New Thread" &&
        card().querySelectorAll(".rf-forum-pager .rf-forum-pgnum").length >= 1 &&
        !!card().querySelector(".rf-forum-pgnum.is-on") && card().querySelectorAll(".rf-forum-pgbtn").length === 2 &&
        Array.from(card().querySelectorAll(".rf-forum-tabs .rf-forum-tab")).map((b) => b.textContent.trim()).join("|") === "Forum Main|General Discussion" &&
        card().querySelector(".rf-forum-tab.is-on").textContent.trim() === "General Discussion" &&
        Array.from(card().querySelectorAll(".rf-forum-table thead th")).map((h) => h.textContent.trim()).join("|") === "Threads|Rating|Replies|Starter|Last Post",
      card() ? slot().textContent.slice(0, 90) : "no card");
    ok("a board row carries the title link, speech icon, signed rating, reply count, starter and last post",
      t.indexOf(genThread.title) > -1 &&
        !!card().querySelector('.rf-forum-threadlink[data-forum-thread="' + genThread.id + '"]') &&
        card().querySelectorAll(".rf-forum-bubble[width=\"14\"][height=\"14\"]").length >= 1 &&
        card().querySelectorAll(".rf-forum-thumb[width=\"14\"][height=\"14\"]").length >= 1 &&
        card().querySelectorAll(".rf-forum-table tbody tr").length >= 1,
      t.slice(0, 100));
    ok("the forum is filled from the rivals on the save, every board with two replies",
      F.threads(st5).length === 45 && F.threads(st5).every((x) => x.replies.length === 2),
      String(F.threads(st5).length));
    const fresh = F.newThread(st5, "general", "A fresh thread with no replies", "First post body here.");
    F.thread(st5, genThread.id).karma = -2;
    shell.refresh();
    await wait(20);
    const freshRow = Array.from(card().querySelectorAll(".rf-forum-table tbody tr")).find((tr) => tr.textContent.indexOf("A fresh thread with no replies") > -1);
    const genRow = Array.from(card().querySelectorAll(".rf-forum-table tbody tr")).find((tr) => tr.textContent.indexOf(genThread.title) > -1);
    ok("a thread with zero replies prints No posts in Last Post as plain text with no banner",
      !!freshRow && freshRow.querySelector('td[data-th="Last Post"]').textContent.trim() === "No posts" &&
        !freshRow.querySelector('td[data-th="Last Post"] .rf-player-banner'),
      freshRow ? freshRow.querySelector('td[data-th="Last Post"]').textContent.trim() : "no row");
    ok("a rating prints signed with one thumb coloured by its sign",
      !!freshRow && freshRow.querySelector('td[data-th="Rating"]').textContent.trim() === "0" &&
        !!freshRow.querySelector('td[data-th="Rating"] .rf-forum-thumb.is-zero') &&
        !!genRow && genRow.querySelector('td[data-th="Rating"]').textContent.trim() === "-2" &&
        !!genRow.querySelector('td[data-th="Rating"] .rf-forum-thumb.is-neg') &&
        /is-pos/.test(fs.readFileSync(path.join(root, "assets/theme.css"), "utf8")),
      (freshRow ? freshRow.querySelector('td[data-th="Rating"]').textContent.trim() : "?") + " / " + (genRow ? genRow.querySelector('td[data-th="Rating"]').textContent.trim() : "?"));
    click(genRow.querySelector(".rf-forum-threadlink"));
    await wait(25);
    t = slot().textContent.replace(/\s+/g, " ");
    ok("the thread title link opens the existing thread page with its replies",
      t.indexOf(F.replies(genThread)[0].text.slice(0, 12)) > -1 && !!slot().querySelector("[data-forum-back]"), t.slice(0, 90));
    const repliesBefore = F.replies(genThread).length;
    F.reply(st5, genThread.id, "A test reply from the shell.");
    ok("a reply lands on the thread", F.replies(F.thread(st5, genThread.id)).length === repliesBefore + 1);
    const karmaBefore = F.thread(st5, genThread.id).karma;
    F.vote(st5, genThread.id, "up");
    ok("a vote moves the thread's karma", F.thread(st5, genThread.id).karma === karmaBefore + F.KARMA_STEP);
    click(slot().querySelector("[data-forum-back]"));
    await wait(20);
    ok("the thread Back button returns to the forum index", slot().querySelectorAll(".rf-forum-sec").length === 4 &&
      slot().querySelectorAll(".rf-forum-boardbtn").length === 46);

    click(slot().querySelector('[data-forum-section="general"]'));
    await wait(20);
    click(card().querySelector("[data-forum-new]"));
    await wait(20);
    let form = card().querySelector(".rf-forum-newform");
    ok("New Thread opens the form under the table with the board already selected",
      !!form && form.querySelector('select[data-k="board"]').value === "general" &&
        !!form.querySelector('input[data-k="title"]') && !!form.querySelector('textarea[data-k="text"]') &&
        !!form.querySelector('[data-action="forumNewThread"]'));
    click(card().querySelector("[data-forum-new]"));
    await wait(20);
    ok("pressing New Thread again closes the form", !card().querySelector(".rf-forum-newform"));
    click(card().querySelector("[data-forum-new]"));
    await wait(20);
    form = card().querySelector(".rf-forum-newform");
    form.querySelector('input[data-k="title"]').value = "A new thread from the form";
    form.querySelector('textarea[data-k="text"]').value = "The first post from the form.";
    const realFetchF = w.fetch;
    w.fetch = (url, init) => {
      const body = JSON.parse((init && init.body) || "{}");
      const out = w.RC.actions.apply(st5, Object.assign({ a: body.action }, body));
      if (out && out.ok === false) return Promise.resolve({ json: () => Promise.resolve({ error: out.message || "refused" }) });
      return Promise.resolve({ json: () => Promise.resolve({ result: out }) });
    };
    click(form.querySelector('[data-action="forumNewThread"]'));
    await wait(30);
    t = slot().textContent.replace(/\s+/g, " ");
    ok("submitting the form puts the new thread in the board list and closes the form",
      !card().querySelector(".rf-forum-newform") && t.indexOf("A new thread from the form") > -1 &&
        F.threadsOf(st5, "general").some((x) => x.title === "A new thread from the form"), t.slice(0, 110));
    w.fetch = realFetchF;
    ok("the forum page painted with zero console errors", errors.length === errBefore, errors.slice(errBefore)[0]);
  }

  // Issue #98: the Rules page, its six tabs, eight blocks, eleven sub-items and acceptance.
  {
    const R = w.RC.rules;
    const errBefore = errors.length;
    const RTABS = ["City rules", "Privacy policy", "Terms of use", "Acceptable use", "Terms of supply", "Odds disclosure"];
    const RHEAD = [
      "REAL MONEY TRADING: DELETION", "ACCOUNT TRADING: DELETION", "BUG / EXPLOIT ABUSE: GAME BAN",
      "MULTIPLE ACCOUNTS: GAME BAN", "ACCOUNT SHARING: GAME BAN", "ABETTING: GAME BAN",
      "SCRIPTING ABUSE: GAME BAN", "SOCIAL VIOLATIONS: AREA BAN"
    ];
    const RSUBS = ["Discrimination", "Harassment", "Extreme Flaming", "Obscene Content", "Compromising Security",
      "Ignoring Staff Warnings", "Impersonation", "Enticement", "Flooding / Spamming", "Advertising", "Language"];
    t = await cityText("rules");
    const rulesCard = doc.getElementById("rift-shell-card-rules");
    ok("the rules card wears Rift City Rules and the six tabs in order",
      !!rulesCard && rulesCard.querySelector(".rf-frame-title").textContent.trim() === "Rift City Rules" &&
        Array.from(doc.querySelectorAll("#rift-shell-slot [data-rules-tab]")).map((b) => b.textContent.trim()).join("|") === RTABS.join("|") &&
        !!doc.querySelector('#rift-shell-slot [data-rules-tab="rules"][aria-selected="true"]'),
      rulesCard ? rulesCard.querySelector(".rf-frame-title").textContent.trim() : "no card");
    ok("the rules tab prints the red banner then the orange bar above the first block",
      /READ THE CITY'S RULES, THEN TICK THE BOX AT THE FOOT OF THE PAGE AND PRESS CONTINUE/.test(t) &&
        t.indexOf("THE CITY'S OFFENCES AND THEIR PUNISHMENTS") > t.indexOf("READ THE CITY'S RULES"));
    const rHeads = Array.from(doc.querySelectorAll("#rift-shell-slot .rf-rules-heading")).map((h) => h.textContent.trim());
    ok("the eight offence headings print in order with their punishment words",
      rHeads.join("|") === RHEAD.join("|"), rHeads.join("|"));
    ok("the three grades appear twice, five times and once",
      rHeads.filter((h) => /DELETION$/.test(h)).length === 2 &&
        rHeads.filter((h) => /GAME BAN$/.test(h)).length === 5 &&
        rHeads.filter((h) => /AREA BAN$/.test(h)).length === 1);
    ok("the punishment word is inside its heading only, never a badge or chip",
      doc.querySelectorAll("#rift-shell-slot .rf-rules-block").length === 8 &&
        doc.querySelectorAll("#rift-shell-slot .rf-rules-block .rf-rules-heading").length === 8 &&
        doc.querySelectorAll("#rift-shell-slot .rf-rules-badge, #rift-shell-slot .rf-rules-chip").length === 0);
    const rSubs = Array.from(doc.querySelectorAll("#rift-shell-slot .rf-rules-subhead")).map((h) => h.textContent.trim());
    const rSocial = doc.querySelector('#rift-shell-slot [data-rules-block="social"] .rf-rules-body');
    ok("block eight prints its intro then the eleven sub-items in order",
      rSubs.join("|") === RSUBS.join("|") && !!rSocial && rSocial.textContent.indexOf("This covers everything a player writes") === 0,
      rSubs.join("|"));
    ok("the eight block icons and eleven sub-item glyphs are inline SVG",
      doc.querySelectorAll("#rift-shell-slot .rf-rules-glyph").length === 8 &&
        doc.querySelectorAll("#rift-shell-slot .rf-rules-subglyph").length === 11 &&
        Array.from(doc.querySelectorAll("#rift-shell-slot .rf-rules-glyph, #rift-shell-slot .rf-rules-subglyph")).every((s) => s.tagName.toLowerCase() === "svg" && s.getAttribute("viewBox") === "0 0 24 24"),
      doc.querySelectorAll("#rift-shell-slot .rf-rules-glyph").length + "/" + doc.querySelectorAll("#rift-shell-slot .rf-rules-subglyph").length);
    ok("the rules page draws zero tables", !!rulesCard && rulesCard.querySelectorAll("table").length === 0,
      rulesCard ? String(rulesCard.querySelectorAll("table").length) : "no card");
    const rBox = doc.querySelector('#rift-shell-slot [data-rules-agree]');
    const rBtn = doc.querySelector('#rift-shell-slot [data-action="rulesAccept"]');
    ok("the box starts unticked and CONTINUE is disabled and greyed",
      !!rBox && !rBox.checked && !!rBtn && rBtn.disabled && rBtn.closest("[data-form]") !== null);
    rBox.checked = true; rBox.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(20);
    ok("ticking the box enables CONTINUE", doc.querySelector('#rift-shell-slot [data-action="rulesAccept"]').disabled === false);
    const rBox2 = doc.querySelector('#rift-shell-slot [data-rules-agree]');
    rBox2.checked = false; rBox2.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(20);
    ok("unticking the box greys CONTINUE again", doc.querySelector('#rift-shell-slot [data-action="rulesAccept"]').disabled === true);
    const rBox3 = doc.querySelector('#rift-shell-slot [data-rules-agree]');
    rBox3.checked = true; rBox3.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(20);
    const realFetchR = w.fetch;
    w.fetch = (url, init) => {
      const body = JSON.parse((init && init.body) || "{}");
      const out = w.RC.actions.apply(st(), Object.assign({ a: body.action }, body));
      if (out && out.ok === false) return Promise.resolve({ json: () => Promise.resolve({ error: out.message || "refused" }) });
      return Promise.resolve({ json: () => Promise.resolve({ result: out }) });
    };
    doc.querySelector('#rift-shell-slot [data-action="rulesAccept"]').dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(30);
    t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
    const rStamp = R.acceptedAt(st());
    ok("CONTINUE writes the acceptance and the page shows the accepted line",
      rStamp > 0 && t.indexOf("You accepted the city's rules on " + RC.events.stamp(rStamp) + ".") > -1 &&
        !doc.querySelector("#rift-shell-slot .rf-rules-banner"), t.slice(0, 120));
    const rBox4 = doc.querySelector('#rift-shell-slot [data-rules-agree]');
    ok("after accepting the box is ticked and locked and CONTINUE is enabled",
      !!rBox4 && rBox4.checked && rBox4.disabled && doc.querySelector('#rift-shell-slot [data-action="rulesAccept"]').disabled === false);
    const rAgain = R.accept(st());
    ok("accepting twice keeps the original stamp", rAgain.acceptedAt === rStamp && R.accepted(st()) === true,
      rAgain.acceptedAt + " vs " + rStamp);
    ok("the acceptance survives a fresh read through RC.rules.accepted", R.accepted(JSON.parse(JSON.stringify(st()))) === true);
    w.fetch = realFetchR;
    for (const d of R.DOCUMENTS) {
      click(doc.querySelector('#rift-shell-slot [data-rules-tab="' + d.id + '"]'));
      await wait(20);
      const dt = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
      ok("the " + d.tab + " tab prints its own heading and two paragraphs",
        doc.querySelector('#rift-shell-slot [data-rules-tab="' + d.id + '"]').getAttribute("aria-selected") === "true" &&
          dt.indexOf(d.heading) > -1 && d.paragraphs.every((p) => dt.indexOf(p) > -1));
      ok("the " + d.tab + " tab prints no red banner, orange bar, offence block or footer",
        !doc.querySelector("#rift-shell-slot .rf-rules-banner, #rift-shell-slot .rf-rules-bar, #rift-shell-slot .rf-rules-block, #rift-shell-slot .rf-rules-footer"));
    }
    click(doc.querySelector('#rift-shell-slot [data-rules-tab="rules"]'));
    await wait(20);
    t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
    ok("pressing City rules brings the rules back", t.indexOf("THE CITY'S OFFENCES AND THEIR PUNISHMENTS") > -1 &&
      !!doc.querySelector('#rift-shell-slot [data-rules-tab="rules"][aria-selected="true"]'));
    ok("the rules page painted with zero console errors", errors.length === errBefore, errors.slice(errBefore)[0]);
  }

  // Issue #93: the Staff page, its roster, banners, pencil review form and Careers tab.
  {
    const S = w.RC.staff;
    const errBefore = errors.length;
    const roster = S.roster();
    const roleOrder = ["Admin", "Officer", "Moderator", "Helper", "Developer"];
    const edgeCols = ["#2c4a37", "#8a6a22", "#1a1714", "#635b4f", "#a3201c"];
    shell.show("staff");
    await wait(30);
    const slot = doc.getElementById("rift-shell-slot");
    const card = doc.getElementById("rift-shell-card-staff");
    const txt = () => slot.textContent.replace(/\s+/g, " ");
    t = txt();
    ok("the staff card reads Rift City Staff with no sub line, one City map link and the guide",
      !!card && card.querySelector(".rf-frame-title").textContent.trim() === "Rift City Staff" &&
        !card.querySelector(".rf-frame-sub") &&
        Array.from(card.querySelectorAll(".rf-frame-links .rf-frame-link")).map((b) => b.textContent.trim()).join("|") === "City map" &&
        !!card.querySelector(".rf-frame-guide") && t.indexOf("The people who run Rift City, what each of them does, and when they were last here.") > -1,
      card ? card.querySelector(".rf-frame-title").textContent.trim() : "no card");
    const sTabs = Array.from(slot.querySelectorAll("[data-staff-tab]"));
    ok("the two staff tabs read Rift City Staff and Careers at Rift City, first lit",
      sTabs.map((b) => b.textContent.trim()).join("|") === "Rift City Staff|Careers at Rift City" &&
        sTabs[0].getAttribute("aria-selected") === "true" && sTabs[0].classList.contains("is-on") &&
        sTabs[1].getAttribute("aria-selected") === "false");
    const sRows = Array.from(slot.querySelectorAll(".rf-frame-table tbody tr"));
    ok("the staff bar count equals the rendered rows and the roster length",
      sRows.length === roster.length && roster.length === 14 &&
        t.indexOf("Below is the staff of Rift City. There are " + sRows.length + " staff members working in Rift City.") > -1 &&
        shellSrc.indexOf("There are 14 staff members") < 0,
      sRows.length + " rows, roster " + roster.length);
    ok("the staff bar links to the Forum on the second line",
      t.indexOf("If you have an issue and you're not sure who to contact, open the Forum.") > -1 &&
        !!slot.querySelector('.rf-staff-bar [data-rift-route="forum"]'));
    const sHeads = Array.from(slot.querySelectorAll(".rf-frame-table thead th")).map((th) => th.textContent.trim());
    ok("the staff table has the five headers in order",
      sHeads.join("|") === "Name|Role|Specific Duties|Last Login|Review", sHeads.join("|"));
    const seq = roster.map((m) => m.role);
    ok("the rows run Admin, Officer, Moderator, Helper, Developer with role classes",
      sRows.length === 14 && sRows.every((r, i) => r.classList.contains("rf-staff-row") &&
        r.classList.contains("rf-staff-role-" + roster[i].role.toLowerCase())) &&
        roleOrder.every((role, i) => i === 0 || seq.indexOf(role) > seq.indexOf(roleOrder[i - 1])) &&
        new Set(seq).size === 5,
      seq.join(","));
    const themeCss = fs.readFileSync(path.join(root, "assets/theme.css"), "utf8");
    ok("the five staff role edges carry five distinct palette colours",
      edgeCols.every((hex) => themeCss.indexOf("box-shadow:inset -3px 0 0 " + hex) > -1) && new Set(edgeCols).size === 5 &&
        roleOrder.every((role, i) => themeCss.indexOf("#rift-shell-card-staff .rf-staff-role-" + role.toLowerCase() + "{box-shadow:inset -3px 0 0 " + edgeCols[i] + "}") > -1));
    const nameCells = Array.from(slot.querySelectorAll(".rf-staff-name"));
    ok("every Name cell draws its banner SVG and prints the player's name",
      nameCells.length === 14 && nameCells.every((cell, i) => {
        const svg = cell.querySelector("svg.rf-player-banner");
        return !!svg && svg.getAttribute("viewBox") === "0 0 76 18" &&
          svg.getAttribute("width") === "76" && svg.getAttribute("height") === "18" &&
          cell.textContent.trim() === roster[i].name &&
          svg.querySelectorAll("rect").length >= 4 && svg.querySelectorAll("path").length >= 1;
      }));
    ok("no staff cell prints a member id or key",
      roster.every((m) => slot.textContent.indexOf(m.id) < 0) &&
        slot.textContent.indexOf("staff-") < 0 && slot.textContent.indexOf("wren-calloway") < 0);
    const firstBanner = slot.querySelector(".rf-player-banner") ? slot.querySelector(".rf-player-banner").outerHTML : "";
    const secondBanner = slot.querySelectorAll(".rf-player-banner")[1] ? slot.querySelectorAll(".rf-player-banner")[1].outerHTML : "";
    const loginCells = Array.from(slot.querySelectorAll('td[data-th="Last Login"]')).map((td) => td.textContent.trim());
    ok("every Last Login cell matches the relative grammar with no date or time",
      loginCells.length === 14 && loginCells.every((v) => /^[0-9]+ (secs|mins|hrs|day|days)$/.test(v)) &&
        loginCells.every((v) => !/[-:]/.test(v)), loginCells.join(", "));
    const realNow = w.RC.env.now();
    const irisBefore = loginCells[2];
    w.RC.env.provide(() => realNow + 3600000, () => 0.5);
    shell.refresh();
    await wait(20);
    const loginAfter = Array.from(doc.querySelectorAll('#rift-shell-slot td[data-th="Last Login"]')).map((td) => td.textContent.trim());
    ok("moving the save clock forward an hour ages Last Login by an hour",
      irisBefore === "2 hrs" && loginAfter[2] === "3 hrs", irisBefore + " -> " + loginAfter[2]);
    const refreshedBanner = doc.querySelector("#rift-shell-slot .rf-player-banner") ? doc.querySelector("#rift-shell-slot .rf-player-banner").outerHTML : "";
    ok("the same player draws a byte-identical banner across renders and another name differs",
      refreshedBanner === firstBanner && secondBanner !== firstBanner);
    w.RC.env.provide(() => Date.now(), () => Math.random());
    shell.refresh();
    await wait(20);
    const pencils = Array.from(doc.querySelectorAll("#rift-shell-slot button[data-staff-review]"));
    ok("there is one pencil button per row with its aria label",
      pencils.length === 14 && pencils.every((b, i) => b.getAttribute("aria-label") === "Review " + roster[i].name));
    ok("each pencil draws the inline SVG pencil",
      doc.querySelectorAll("#rift-shell-slot .rf-staff-pencil").length === 14 &&
        Array.from(doc.querySelectorAll("#rift-shell-slot .rf-staff-pencil")).every((s) => s.tagName.toLowerCase() === "svg" && s.getAttribute("viewBox") === "0 0 16 16"));
    click(doc.querySelector('#rift-shell-slot button[data-staff-review="' + roster[0].id + '"]'));
    await wait(20);
    let form = doc.querySelector("#rift-shell-slot .rf-staff-reviewform");
    ok("pressing a pencil opens the review form with the member's name as heading, three outcomes and a note field",
      !!form && form.textContent.indexOf(roster[0].name) > -1 &&
        Array.from(form.querySelectorAll('select[data-k="outcome"] option')).map((o) => o.value).join("|") === "Commended|Noted|Complaint" &&
        !!form.querySelector('textarea[data-k="note"]') && !!form.querySelector('[data-action="staffReview"]'));
    click(doc.querySelector('#rift-shell-slot button[data-staff-review="' + roster[0].id + '"]'));
    await wait(20);
    ok("pressing the same pencil again closes the form", !doc.querySelector("#rift-shell-slot .rf-staff-reviewform"));
    click(doc.querySelector('#rift-shell-slot button[data-staff-review="' + roster[0].id + '"]'));
    await wait(20);
    form = doc.querySelector("#rift-shell-slot .rf-staff-reviewform");
    form.querySelector('select[data-k="outcome"]').value = "Noted";
    form.querySelector('textarea[data-k="note"]').value = "  A test note  ";
    const realFetchS = w.fetch;
    w.fetch = (url, init) => {
      const body = JSON.parse((init && init.body) || "{}");
      const out = w.RC.actions.apply(st(), Object.assign({ a: body.action }, body));
      if (out && out.ok === false) return Promise.resolve({ json: () => Promise.resolve({ error: out.message || "refused" }) });
      return Promise.resolve({ json: () => Promise.resolve({ result: out }) });
    };
    click(form.querySelector('[data-action="staffReview"]'));
    await wait(30);
    const savedRev = S.review(st(), roster[0].id);
    ok("Save review writes the trimmed review and closes the form",
      !!savedRev && savedRev.outcome === "Noted" && savedRev.note === "A test note" && typeof savedRev.at === "number" &&
        !doc.querySelector("#rift-shell-slot .rf-staff-reviewform"));
    const row0Text = doc.querySelector("#rift-shell-slot .rf-frame-table tbody tr").textContent.replace(/\s+/g, " ");
    ok("the row prints the review outcome and its relative age beside the pencil",
      /Noted · [0-9]+ (secs|mins|hrs|day|days)/.test(row0Text), row0Text);
    const resultTxt = doc.getElementById("rift-shell-result").textContent;
    ok("the review answers in the result bar and no unbuilt note is printed",
      /Saved a noted review for Wren Calloway\./.test(resultTxt) && !/not built/i.test(resultTxt), resultTxt);
    click(doc.querySelector('#rift-shell-slot button[data-staff-review="' + roster[0].id + '"]'));
    await wait(20);
    const form3 = doc.querySelector("#rift-shell-slot .rf-staff-reviewform");
    ok("reopening the form shows the saved outcome and note already filled in",
      !!form3 && form3.querySelector('select[data-k="outcome"]').value === "Noted" &&
        form3.querySelector('textarea[data-k="note"]').value === "A test note");
    click(form3.querySelector("[data-staff-cancel]"));
    await wait(20);
    ok("Cancel closes the review form", !doc.querySelector("#rift-shell-slot .rf-staff-reviewform"));
    w.fetch = realFetchS;
    click(doc.querySelector('#rift-shell-slot [data-staff-tab="careers"]'));
    await wait(20);
    const cSlot = doc.getElementById("rift-shell-slot");
    const cHeads = Array.from(cSlot.querySelectorAll(".rf-frame-table thead th")).map((th) => th.textContent.trim());
    const cRows = Array.from(cSlot.querySelectorAll(".rf-frame-table tbody tr"));
    ok("Careers at Rift City opens in the same card with three headers and five rows in role order",
      cSlot.querySelector(".rf-frame-title").textContent.trim() === "Rift City Staff" &&
        cHeads.join("|") === "Role|What the role does|What it asks for" && cRows.length === 5 &&
        cRows.every((r, i) => r.classList.contains("rf-staff-row") && r.classList.contains("rf-staff-role-" + roleOrder[i].toLowerCase())) &&
        cRows.map((r) => r.querySelector("td").textContent.trim()).join("|") === roleOrder.join("|") &&
        !!cSlot.querySelector('[data-staff-tab="careers"][aria-selected="true"]'),
      cHeads.join("|"));
    ok("the careers tab has its Forum link and no form, field or review control",
      !!cSlot.querySelector('.rf-staff-careers [data-rift-route="forum"]') &&
        cSlot.querySelectorAll(".rf-staff-careers select, .rf-staff-careers textarea, .rf-staff-careers input, .rf-staff-careers form, .rf-staff-careers [data-action], .rf-staff-careers [data-staff-review], .rf-staff-careers [data-staff-cancel]").length === 0);
    click(doc.querySelector('#rift-shell-slot [data-staff-tab="staff"]'));
    await wait(20);
    t = doc.getElementById("rift-shell-slot").textContent.replace(/\s+/g, " ");
    ok("pressing Rift City Staff returns to the roster and lights its tab",
      t.indexOf("Below is the staff of Rift City.") > -1 &&
        !!doc.querySelector('#rift-shell-slot [data-staff-tab="staff"][aria-selected="true"]') &&
        doc.querySelectorAll("#rift-shell-slot .rf-frame-table tbody tr").length === 14);
    ok("the staff page painted with zero console errors", errors.length === errBefore, errors.slice(errBefore)[0]);
  }

  // Issue #118: the City Hall page, its daily snapshot, graph and fourteen panels.
  {
    const H = w.RC.cityHall;
    const errBefore = errors.length;
    const s118 = st();
    const keep = {
      attacks: s118.player.stats.attacks, cash: s118.player.cash, drugsTaken: s118.player.drugsTaken,
      forum: s118.forum, eventLog: s118.eventLog, cityHall: s118.cityHall
    };
    const nowMs = w.RC.env.now();
    s118.eventLog = [
      { id: "ch1", type: "fight", at: nowMs, text: "a", seen: true },
      { id: "ch2", type: "fight", at: nowMs - 2 * 86400000, text: "b", seen: true },
      { id: "ch3", type: "crime", at: nowMs - 10 * 86400000, text: "c", seen: true },
      { id: "ch4", type: "trade", at: nowMs - 1 * 86400000, text: "d", seen: true },
      { id: "ch5", type: "note", at: nowMs - 100 * 86400000, text: "e", seen: true },
      { id: "ch6", type: "travel", at: nowMs - 200 * 86400000, text: "f", seen: true }
    ];
    s118.forum = { threads: [{ id: "t1", replies: [] }, { id: "t2", replies: [] }], karma: {}, seq: 2, seeded: true };
    s118.player.stats.attacks = 7;
    s118.player.cash = 12345;
    s118.player.drugsTaken = 3;
    delete s118.cityHall;
    shell.show("cityhall");
    await wait(30);
    const slot = () => doc.getElementById("rift-shell-slot");
    const card = () => doc.getElementById("rift-shell-card-cityhall");
    t = slot().textContent.replace(/\s+/g, " ");
    ok("the City Hall card reads City Hall with no sub line, the guide and two header links",
      !!card() && card().querySelector(".rf-frame-title").textContent.trim() === "City Hall" &&
        !card().querySelector(".rf-frame-sub") &&
        Array.from(card().querySelectorAll(".rf-frame-links .rf-frame-link")).map((b) => b.textContent.trim()).join("|") === "Log|City" &&
        t.indexOf("The city's own count of itself, written down once a day, with the graph the log can draw.") > -1,
      card() ? card().querySelector(".rf-frame-title").textContent.trim() : "no card");
    const hLinks = Array.from(card().querySelectorAll(".rf-frame-links .rf-frame-link"));
    ok("both City Hall header links draw their own 16x16 glyph",
      hLinks.length === 2 && hLinks.every((b, i) => {
        const svg = b.querySelector("svg.rf-ch-glyph");
        return !!svg && svg.getAttribute("width") === "16" && svg.getAttribute("height") === "16" &&
          svg.getAttribute("viewBox") === "0 0 24 24" &&
          svg.outerHTML !== hLinks[1 - i].querySelector("svg.rf-ch-glyph").outerHTML;
      }));
    const snapLine = card().querySelector(".rf-ch-snap");
    ok("the snapshot line sits above the graph panel, centred, with a stamp",
      !!snapLine && t.indexOf("These figures are not live. The city counts itself once a day and prints that count until the next one: taken ") > -1 &&
        /taken \d{4}-\d{2}-\d{2} \d{2}:\d{2}\./.test(t) &&
        snapLine.compareDocumentPosition(card().querySelector(".rf-ch-graphs")) & 4,
      snapLine ? snapLine.textContent.trim() : "no line");
    ok("the graph panel is headed Historical graphs with its caption and pick line",
      t.indexOf("Historical graphs") > -1 &&
        t.indexOf("One point per day, counted from the lines the city has written. The chart moves as the log moves, so it is not part of the daily count above.") > -1 &&
        t.indexOf("Pick a period and a kind of line. Both redraw the chart.") > -1);
    const periodsSel = slot().querySelector("select[data-ch-period]");
    const chartsSel = slot().querySelector("select[data-ch-chart]");
    const PERIOD_LABELS = ["1 month", "3 months", "6 months", "1 year", "3 years", "5 years", "10 years", "All"];
    const CHART_LABELS = ["Every line the city wrote", "Attacks", "Escapes", "Crimes", "Thefts", "Drug lines", "Book lines",
      "Travel", "Races", "Jail smuggling", "Bounties", "Organized crime", "Company lines", "Market trades",
      "Bazaar purchases", "Notes"];
    ok("Period lists the eight options in order with 1 year selected",
      !!periodsSel && Array.from(periodsSel.options).map((o) => o.textContent).join("|") === PERIOD_LABELS.join("|") &&
        periodsSel.value === "12");
    ok("Chart type lists the sixteen options in order with Every line the city wrote selected",
      !!chartsSel && Array.from(chartsSel.options).map((o) => o.textContent).join("|") === CHART_LABELS.join("|") &&
        chartsSel.value === "all");
    const chartHtml = () => (card().querySelector(".rf-ch-chart") || {}).outerHTML || "";
    const legendText = () => (card().querySelector(".rf-ch-legend-text") || {}).textContent || "";
    const xLabels = () => Array.from(card().querySelectorAll(".rf-ch-chart text")).map((n) => n.textContent).join("|");
    const firstChart = chartHtml();
    ok("the seeded log draws a polyline with the legend total",
      firstChart.indexOf("<polyline") > -1 && firstChart.indexOf("polyline class=\"rf-ch-line\"") > -1 &&
        legendText() === "Every line the city wrote · 6 in this window", legendText());
    const firstLabels = xLabels();
    const selA = slot().querySelector("select[data-ch-chart]");
    selA.value = "attacks";
    selA.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(20);
    ok("changing Chart type redraws the chart, its legend and its total",
      chartHtml() !== firstChart && legendText() === "Attacks · 2 in this window" &&
        slot().querySelector("select[data-ch-chart]").value === "attacks", legendText());
    const attackChart = chartHtml();
    const selP = slot().querySelector("select[data-ch-period]");
    selP.value = "1";
    selP.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(20);
    ok("changing Period changes the window, the X labels and the total",
      chartHtml() !== attackChart && xLabels() !== firstLabels &&
        legendText() === "Attacks · 2 in this window" &&
        slot().querySelector("select[data-ch-period]").value === "1");
    const allSel = slot().querySelector("select[data-ch-chart]");
    allSel.value = "all";
    allSel.dispatchEvent(new w.Event("change", { bubbles: true }));
    await wait(20);
    ok("the one-month window counts only the recent lines",
      H.series(s118, "all", "12").total === H.series(s118, "all", "1").total + 2 &&
        legendText() === "Every line the city wrote · " + H.series(s118, "all", "1").total + " in this window", legendText());
    const panelEls = Array.from(card().querySelectorAll(".rf-ch-panel"));
    const PANEL_NAMES = ["Citizen statistics", "Item statistics", "Trading statistics", "Currency statistics",
      "Attacking statistics", "Job statistics", "Jail statistics", "Hospital statistics", "Drug statistics",
      "Travel statistics", "Bounty statistics", "Crime statistics", "Communication statistics", "Other statistics"];
    ok("the fourteen panels appear in Torn's order with their title bars and captions",
      panelEls.length === 14 && H.PANELS.length === 14 &&
        panelEls.map((p) => p.querySelector(".rf-ch-panelhead").textContent.trim()).join("|") === PANEL_NAMES.join("|") &&
        panelEls.every((p, i) => p.textContent.indexOf(H.PANELS[i].caption) > -1) &&
        panelEls.every((p) => p.querySelectorAll(".rf-ch-row").length === H.PANELS[panelEls.indexOf(p)].rows.length),
      panelEls.map((p) => p.querySelector(".rf-ch-panelhead").textContent.trim()).join(","));
    const figVal = (key) => {
      const row = card().querySelector('.rf-ch-row[data-ch-fig="' + key + '"]');
      return row ? row.querySelector(".rf-ch-val").textContent.trim() : "";
    };
    ok("the panel figures match the save",
      figVal("attacks") === "7" && figVal("cash") === "$12,345" && figVal("taken") === "3" && figVal("threads") === "2",
      [figVal("attacks"), figVal("cash"), figVal("taken"), figVal("threads")].join(" / "));
    const firstStamp = (card().querySelector(".rf-ch-snap") || {}).textContent || "";
    s118.player.stats.attacks = 9;
    shell.refresh();
    await wait(20);
    ok("the snapshot holds for the day when the save changes",
      figVal("attacks") === "7" && ((card().querySelector(".rf-ch-snap") || {}).textContent || "") === firstStamp);
    delete s118.cityHall;
    shell.refresh();
    await wait(20);
    ok("deleting the snapshot and opening again reads the new figure", figVal("attacks") === "9", figVal("attacks"));
    ok("the City Hall page draws zero tables and no Refresh figures control",
      card().querySelectorAll("table").length === 0 && !/Refresh figures/i.test(t) &&
        !slot().querySelector(".rf-ch-graphs [data-action]") &&
        card().querySelectorAll("button").length === 2,
      String(card().querySelectorAll("button").length));
    const savedLog = s118.eventLog;
    s118.eventLog = [];
    shell.refresh();
    await wait(20);
    t = slot().textContent.replace(/\s+/g, " ");
    ok("an empty log draws the axis and the empty line with no console error",
      !!card().querySelector(".rf-ch-chart polyline") &&
        t.indexOf("The city has not written a line of this kind in this window.") > -1 &&
        errors.length === errBefore, errors.slice(errBefore)[0]);
    s118.eventLog = savedLog;
    s118.forum = keep.forum;
    s118.player.stats.attacks = keep.attacks;
    s118.player.cash = keep.cash;
    s118.player.drugsTaken = keep.drugsTaken;
    s118.eventLog = keep.eventLog;
    if (keep.cityHall === undefined) delete s118.cityHall; else s118.cityHall = keep.cityHall;
    ok("the City Hall page painted with zero console errors", errors.length === errBefore, errors.slice(errBefore)[0]);
  }

  // Issue #107: the Community Center page, six tabs, six lists and empty rows.
  {
    const C = w.RC.community;
    const errBefore = errors.length;
    const TAB_KEYS = ["competitions", "sites", "extras", "knots", "spawn", "fallen"];
    const TAB_LABELS = ["Competitions", "Fan Sites", "Extras", "Knots Tied", "Spawn of Rift City", "Fallen Players"];
    w.history.replaceState({}, "", "/");
    shell.show("community");
    await wait(30);
    const slot = () => doc.getElementById("rift-shell-slot");
    const card = () => doc.getElementById("rift-shell-card-community");
    t = slot().textContent.replace(/\s+/g, " ");
    ok("the community card reads Rift City Community with no sub line and the guide",
      !!card() && card().querySelector(".rf-frame-title").textContent.trim() === "Rift City Community" &&
        !card().querySelector(".rf-frame-sub") &&
        t.indexOf("Six lists about this city and its players, each on its own tab, and the tab's anchor in the address bar.") > -1,
      card() ? card().querySelector(".rf-frame-title").textContent.trim() : "no card");
    const cLinks = Array.from(card().querySelectorAll(".rf-frame-links .rf-frame-link"));
    const awardsCount = w.RC.profile.profileOf(st(), st().player.name).awards.length;
    ok("the header carries exactly two links, Awards with a 14x14 medal and badge, and City with a pin",
      cLinks.length === 2 && cLinks.map((b) => { const c = b.cloneNode(true); const badge = c.querySelector(".rf-frame-count"); if (badge) badge.remove(); return c.textContent.trim(); }).join("|") === "Awards|City" &&
        !!cLinks[0].querySelector('svg.rf-frame-glyph[width="14"][height="14"]') &&
        !!cLinks[1].querySelector('svg.rf-frame-glyph[width="14"][height="14"]') &&
        cLinks[0].querySelector(".rf-frame-count").textContent.trim() === String(awardsCount) &&
        !cLinks[1].querySelector(".rf-frame-count"),
      cLinks.map((b) => b.textContent.trim()).join("|") + " badge " + (cLinks[0] && cLinks[0].querySelector(".rf-frame-count") ? cLinks[0].querySelector(".rf-frame-count").textContent : "none"));
    const banner = card().querySelector(".rf-cc-banner");
    ok("the banner draws the word COMMUNITY as text over the inline skyline",
      !!banner && banner.querySelector(".rf-cc-word").tagName.toLowerCase() === "span" &&
        banner.querySelector(".rf-cc-word").textContent.trim() === "COMMUNITY" &&
        !!banner.querySelector('svg.rf-cc-skyline[viewBox="0 0 1200 150"]') &&
        banner.querySelector("img") === null);
    ok("the manager bar prints its sentence with Staff as a link",
      t.indexOf("For an addition or a change on this page, ask the city's staff. Staff") > -1 &&
        !!card().querySelector('.rf-cc-manager [data-rift-route="staff"]'));
    click(card().querySelector('.rf-cc-manager [data-rift-route="staff"]'));
    await wait(20);
    ok("pressing Staff opens the Staff page", shell.current() === "staff", String(shell.current()));
    shell.show("community");
    await wait(20);
    const tabs = Array.from(slot().querySelectorAll("a.rf-cc-tab"));
    ok("the tab strip carries six anchors in order with their hrefs and drawings",
      tabs.map((b) => b.getAttribute("data-cc-tab")).join("|") === TAB_KEYS.join("|") &&
        tabs.map((b) => b.getAttribute("href")).join("|") === TAB_KEYS.map((k) => "#" + k).join("|") &&
        tabs.map((b) => b.textContent.trim()).join("|") === TAB_LABELS.join("|") &&
        tabs.every((b) => !!b.querySelector('svg[viewBox="0 0 24 24"]')) &&
        tabs[0].classList.contains("is-on") && tabs[0].getAttribute("aria-selected") === "true",
      tabs.map((b) => b.getAttribute("data-cc-tab")).join("|"));
    const panels = () => Array.from(slot().querySelectorAll(".rf-cc-panel"));
    ok("six panels are in the page at once and exactly one is not hidden",
      panels().length === 6 && panels().filter((p) => !p.hasAttribute("hidden")).length === 1 &&
        !panels()[0].hasAttribute("hidden") && panels()[0].id === "competitions" &&
        panels().every((p) => p.getAttribute("role") === "tabpanel" && p.getAttribute("aria-labelledby") === "cc-tab-" + p.id));
    let tabsOk = true, panelOk = true;
    for (const key of TAB_KEYS) {
      click(slot().querySelector('[data-cc-tab="' + key + '"]'));
      await wait(20);
      const ps = panels();
      const shown = ps.filter((p) => !p.hasAttribute("hidden"));
      if (!(shown.length === 1 && shown[0].getAttribute("data-cc-panel") === key)) panelOk = false;
      const lit = slot().querySelector("a.rf-cc-tab.is-on");
      if (!(lit && lit.getAttribute("data-cc-tab") === key && lit.getAttribute("aria-selected") === "true")) tabsOk = false;
    }
    ok("pressing each tab shows its panel, hides the other five and lights the tab", tabsOk && panelOk);
    w.history.replaceState({}, "", "/#fallen");
    shell.show("community");
    await wait(20);
    ok("opening the page with #fallen shows the Fallen Players panel",
      !slot().querySelector('[data-cc-panel="fallen"]').hasAttribute("hidden") &&
        slot().querySelector('a.rf-cc-tab.is-on').getAttribute("data-cc-tab") === "fallen");
    w.location.hash = "extras";
    w.dispatchEvent(new w.Event("hashchange"));
    await wait(20);
    ok("typing #extras while the page is open switches to Extras",
      !slot().querySelector('[data-cc-panel="extras"]').hasAttribute("hidden") &&
        slot().querySelector('[data-cc-panel="competitions"]').hasAttribute("hidden") &&
        slot().querySelector('a.rf-cc-tab.is-on').getAttribute("data-cc-tab") === "extras");
    w.history.replaceState({}, "", "/");
    shell.show("community");
    await wait(20);
    ok("the page carries zero tables and six ul lists with li rows",
      card().querySelectorAll("table").length === 0 &&
        slot().querySelectorAll("ul.rf-cc-list").length === 6 &&
        Array.from(slot().querySelectorAll("ul.rf-cc-list")).every((ul) => ul.querySelectorAll("li.rf-cc-row").length >= 0));
    const empties = Array.from(slot().querySelectorAll("ul.rf-cc-list")).map((ul) => {
      const last = ul.lastElementChild;
      return { key: ul.getAttribute("data-cc-list"), text: last ? last.textContent.trim() : "", empty: !!last && last.classList.contains("rf-cc-empty"), hidden: !!last && last.hasAttribute("hidden"), rows: ul.querySelectorAll("li.rf-cc-row").length };
    });
    ok("every one of the six lists ends with the hidden List is empty. row",
      empties.length === 6 && empties.every((e) => e.empty && e.text === "List is empty." && e.hidden === (e.rows > 0)) &&
        empties.slice(1).every((e) => e.rows === 0 && !e.hidden),
      empties.map((e) => e.key + ":" + e.rows + ":" + e.hidden).join(" "));
    const compRows = Array.from(slot().querySelectorAll('[data-cc-list="competitions"] li.rf-cc-row'));
    const expectedComps = C.competitions(st(), w.RC.env.now());
    const fixed = C.competitions(st(), Date.UTC(2026, 11, 17, 12, 0));
    ok("the Competitions list holds one row per opened window, newest first",
      compRows.length === expectedComps.length &&
        compRows.map((r) => r.querySelector(".rf-cc-compname").textContent.trim()).join("|") === expectedComps.map((x) => x.name).join("|") &&
        expectedComps.every((x, i) => i === 0 || expectedComps[i - 1].start >= x.start),
      compRows.length + " rows: " + compRows.map((r) => r.querySelector(".rf-cc-compname").textContent.trim()).join(" | "));
    ok("on 17 December 2026 the Competitions list is seven rows from Trick or Treat to Easter Egg Hunt",
      fixed.length === 7 && fixed[0].name === "2026 Trick or Treat competition" &&
        fixed[6].name === "2025 Easter Egg Hunt competition",
      fixed.length + " rows: " + fixed[0].name + " ... " + fixed[fixed.length - 1].name);
    ok("each competition row draws the trophy at 18x18 and the chevron at 12x12",
      compRows.length > 0 && compRows.every((r) => {
        const g = r.querySelectorAll("svg");
        return g.length === 2 && g[0].getAttribute("width") === "18" && g[0].getAttribute("height") === "18" &&
          g[1].getAttribute("width") === "12" && g[1].getAttribute("height") === "12";
      }));
    click(slot().querySelector('[data-cc-list="competitions"] li.rf-cc-row [data-rift-route]'));
    await wait(20);
    ok("pressing a competition row opens the Contests & Events page", shell.current() === "contests", String(shell.current()));
    const keys = ["trophy", "globe", "dice", "rings", "bear", "rose", "site", "extra", "chevron", "medal", "pin"];
    const draws = keys.map((k) => shell.glyph(k));
    ok("shell.glyph returns a distinct inline SVG for every tab, row and header key",
      draws.every((s, i) => s.indexOf("<svg") === 0 && s.indexOf('viewBox="0 0 24 24"') > -1) &&
        new Set(draws).size === keys.length && shell.glyph("missing") === "", String(new Set(draws).size));
    ok("the community page carries no CONFIG. string or build note and no console error",
      t.indexOf("CONFIG.") < 0 && t.indexOf("Not published") < 0 && t.indexOf("Torn city place") < 0 &&
        errors.length === errBefore, errors.slice(errBefore)[0]);
    if (st().community) { /* seeded empty lists are the expected fresh state */ }
  }

  // Issue #122: the Chronicle Archives wall, five drawers, five blank fronts and five articles.
  {
    const C = w.RC.chronicle;
    const chronSrc = fs.readFileSync(path.join(root, "rift/systems/chronicle.js"), "utf8");
    const errBefore = errors.length;
    w.history.replaceState({}, "", "/");
    shell.show("chronicle");
    await wait(30);
    const slot = () => doc.getElementById("rift-shell-slot");
    const card = () => doc.getElementById("rift-shell-card-chronicle");
    const wallButtons = () => Array.from(slot().querySelectorAll(".rf-cr-drawers li > button"));
    ok("the chronicle card reads Chronicle Archives with no sub line and the guide",
      !!card() && card().querySelector(".rf-frame-title").textContent.trim() === "Chronicle Archives" &&
        !card().querySelector(".rf-frame-sub") &&
        card().textContent.indexOf("Five chronicles on the wall, and the drawers you have already opened.") > -1);
    const chronLinks = Array.from(card().querySelectorAll(".rf-frame-links .rf-frame-link"));
    ok("the chronicle header carries exactly two links reading Newspaper and City",
      chronLinks.length === 2 && chronLinks.map((b) => b.textContent.trim()).join("|") === "Newspaper|City");
    click(chronLinks[0]);
    await wait(20);
    ok("the Newspaper header link opens the Newspaper page", shell.current() === "newspaper", String(shell.current()));
    shell.show("chronicle");
    await wait(20);
    click(card().querySelectorAll(".rf-frame-links .rf-frame-link")[1]);
    await wait(20);
    ok("the City header link opens the City Map page", shell.current() === "citymap", String(shell.current()));
    shell.show("chronicle");
    await wait(20);
    ok("the chronicle module and its action are loaded, with an empty fresh read map",
      !!C && w.RC.actions.has("chronicleRead") && !!w.RC.save.newGame().chronicleReadAt &&
        Object.keys(w.RC.save.newGame().chronicleReadAt).length === 0);
    const freshState = w.RC.save.newGame();
    const fr1 = C.read(freshState, "founding");
    const atFresh = fr1 && fr1.at;
    const fr1b = C.read(freshState, "founding");
    const fr2 = C.read(freshState, "factions");
    ok("read stamps once, returns first only on the first opening, and grants historian once",
      fr1 && fr1.first === true && atFresh > 0 && fr1b.first === false && fr1b.at === atFresh &&
        fr2.first === true && freshState.chronicleReadAt.founding === atFresh &&
        freshState.player.awards.filter((a) => a === "historian").length === 1 &&
        w.RC.actions.apply(freshState, { a: "chronicleRead", id: "founding" }).ok !== false,
      JSON.stringify({ fr1, fr1b, fr2 }));
    const drawers = Array.from(slot().querySelectorAll(".rf-cr-drawers"));
    const lis = Array.from(slot().querySelectorAll(".rf-cr-drawers > li"));
    ok("the wall carries one list of exactly five drawers, one button each, in order",
      drawers.length === 1 && lis.length === 5 && lis.every((li) => li.querySelectorAll("button").length === 1) &&
        wallButtons().map((b) => b.querySelector(".rf-cr-label").textContent.trim()).join("|") === "Founding|Factions|Employment|Markets|Real Estate" &&
        wallButtons().map((b) => b.getAttribute("aria-label")).join("|") ===
          "Founding chronicle, unread|Factions chronicle, unread|Employment chronicle, unread|Markets chronicle, unread|Real Estate chronicle, unread");
    const blanks = Array.from(slot().querySelectorAll(".rf-cr-blanks .rf-cr-blank"));
    const blanksWrap = slot().querySelector(".rf-cr-blanks");
    ok("five blank fronts sit in one aria-hidden row with no text, no button and no tabindex",
      blanks.length === 5 && !!blanksWrap && blanksWrap.getAttribute("aria-hidden") === "true" &&
        blanks.every((b) => b.textContent.trim() === "" && b.tagName.toLowerCase() !== "button" &&
          !b.hasAttribute("tabindex") && !b.hasAttribute("role") && b.querySelector("button") === null));
    click(blanks[0]);
    await wait(20);
    ok("pressing a blank front changes nothing", !!slot().querySelector(".rf-cr-drawers") && wallButtons().length === 5);
    ok("all five drawers read Unread with an ochre dot, and only Founding carries the star",
      wallButtons().every((b) => b.querySelector(".rf-cr-state").textContent.trim() === "Unread" && !!b.querySelector(".rf-cr-dot")) &&
        slot().querySelectorAll(".rf-cr-star").length === 1 && wallButtons()[0].querySelector(".rf-cr-star") !== null);
    ok("the wall draws the carcass inline and carries zero tables",
      !!slot().querySelector('svg.rf-cr-carcass[viewBox="0 0 320 96"]') && card().querySelectorAll("table").length === 0);
    const EXPECT = [
      { id: "founding", title: "The Rift Opens", ps: 57, hs: ["The seam under the basin", "The first hundred", "The fire and the tin", "The charter nobody signed", "The eight wards", "The mutual and the paper"],
        plates: [["seam", "They called the crack the Rift", "The seam under the basin"], ["tin", "The tin survived.", "The tin and the ledger"], ["wards", "The Outskirts are not really a ward.", "The eight wards"]] },
      { id: "factions", title: "Who Holds the Corners", ps: 28, hs: ["Respect, and what it buys", "The wall, and the jobs that need a crew"],
        plates: [["corner", "That is the whole machine", "A corner and its racket"], ["wall", "So the crews hold the corners", "The wall"]] },
      { id: "employment", title: "What the City Pays For", ps: 29, hs: ["The six ladders", "Points, specials and the clock"],
        plates: [["ladders", "Every ladder is climbed the same way", "Six ladders"], ["clock", "The clock is the other rule.", "The Job Centre clock"]] },
      { id: "markets", title: "The Ticker and the Stall", ps: 23, hs: ["The stalls and the clock", "What the ticker does to a city"],
        plates: [["stall", "Every one of these places prints its prices", "A stall and its slate"], ["ticker", "The Exchange also loses.", "The board on the Exchange wall"]] },
      { id: "realestate", title: "From Shack to Island", ps: 20, hs: ["Upkeep, and the three-quarters rule"],
        plates: [["ladder", "Each rung costs more, holds more happiness", "The property ladder"], ["bill", "Upkeep is charged daily", "The bill on the door"]] }
    ];
    const plateDraws = [];
    let firstAt = 0;
    for (let idx = 0; idx < EXPECT.length; idx++) {
      const ex = EXPECT[idx];
      click(slot().querySelector('[data-chronicle-open="' + ex.id + '"]'));
      await wait(25);
      if (idx === 0) firstAt = C.readAt(st(), "founding");
      const article = slot().querySelector(".rf-cr-article");
      const back = slot().querySelector("[data-chronicle-back]");
      const ps = article ? Array.from(article.querySelectorAll(".rf-cr-p")) : [];
      const hs = article ? Array.from(article.querySelectorAll(".rf-cr-h")) : [];
      const figs = article ? Array.from(article.querySelectorAll(".rf-cr-platefig")) : [];
      const figsOk = figs.length === ex.plates.length && figs.every((f, j) => {
        const p = f.previousElementSibling;
        const svg = f.querySelector('svg.rf-cr-plateart[viewBox="0 0 300 200"][aria-hidden="true"]');
        if (svg) plateDraws.push(svg.innerHTML);
        return f.getAttribute("data-plate") === ex.plates[j][0] &&
          f.querySelector(".rf-cr-cap").textContent.trim() === ex.plates[j][2] &&
          !!p && p.classList.contains("rf-cr-p") && p.textContent.indexOf(ex.plates[j][1]) === 0 && !!svg;
      });
      ok("the " + ex.id + " drawer opens its article with its title, back link and blocks",
        !!article && article.querySelector(".rf-cr-articletitle").textContent.trim() === ex.title &&
          !!back && back.textContent.trim() === "Back to Chronicle Archives" &&
          ps.length === ex.ps && hs.map((h) => h.textContent.trim()).join("|") === ex.hs.join("|") && figsOk &&
          card().querySelector(".rf-frame-title").textContent.trim() === "Chronicle Archives" &&
          card().textContent.indexOf("Five chronicles on the wall, and the drawers you have already opened.") > -1 &&
          article.querySelectorAll("table").length === 0,
        ex.id + ": " + ps.length + "p/" + ex.ps + " " + hs.length + "h/" + ex.hs.length + " " + figs.length + "plates/" + ex.plates.length);
      click(back);
      await wait(25);
      ok("Back to Chronicle Archives returns to the wall from " + ex.id, !!slot().querySelector(".rf-cr-drawers"));
      if (idx === 0) {
        const loaded0 = w.RC.save.load();
        ok("opening the first drawer stamps s.chronicleReadAt, saves it, and the wall reads Read",
          firstAt > 0 && C.readAt(st(), "founding") === firstAt && loaded0 && loaded0.chronicleReadAt &&
            loaded0.chronicleReadAt.founding === firstAt &&
            wallButtons()[0].querySelector(".rf-cr-state").textContent.trim() === "Read" &&
            wallButtons()[0].getAttribute("aria-label") === "Founding chronicle, read" &&
            wallButtons()[0].querySelector(".rf-cr-dot") === null && wallButtons()[0].classList.contains("is-read") &&
            wallButtons()[0].querySelector(".rf-cr-star") !== null &&
            wallButtons()[1].querySelector(".rf-cr-state").textContent.trim() === "Unread" &&
            wallButtons()[1].getAttribute("aria-label") === "Factions chronicle, unread",
          "firstAt=" + firstAt + " saved=" + (loaded0 && loaded0.chronicleReadAt && loaded0.chronicleReadAt.founding));
      }
      if (idx === 1) {
        ok("opening a second article does not move the first article's stamp",
          C.readAt(st(), "founding") === firstAt && C.readAt(st(), "factions") > 0,
          firstAt + " vs " + C.readAt(st(), "founding"));
        click(slot().querySelector('[data-chronicle-open="founding"]'));
        await wait(25);
        const backAgain = slot().querySelector("[data-chronicle-back]");
        ok("reopening a read article keeps the wall open on it", !!backAgain);
        click(backAgain);
        await wait(25);
        ok("reopening a read article does not change its own stamp", C.readAt(st(), "founding") === firstAt);
      }
    }
    ok("all eleven plates are distinct inline drawings in the 300x200 grammar",
      plateDraws.length === 11 && new Set(plateDraws).size === 11 && plateDraws.every((s) => s.length > 80), String(new Set(plateDraws).size));
    const awardsNow = st().player.awards.filter((a) => a === "historian").length;
    ok("historian is on the player after the first opening and is not granted twice", awardsNow === 1, "count=" + awardsNow);
    ok("all five drawers read Read and a fresh load of the save keeps them read",
      C.readCount(st()) === 5 && C.readCount(w.RC.save.load()) === 5 &&
        wallButtons().every((b) => b.querySelector(".rf-cr-state").textContent.trim() === "Read" && b.getAttribute("aria-label").indexOf("chronicle, read") > -1 && !b.querySelector(".rf-cr-dot")) &&
        w.RC.save.load().player.awards.filter((a) => a === "historian").length === 1);
    const loadedWall = w.RC.shell.render("chronicle", w.RC.save.load());
    ok("a repaint from a fresh load opens the wall with the same drawers read",
      loadedWall.indexOf('data-chronicle-open="founding" aria-label="Founding chronicle, read"') > -1 &&
        loadedWall.indexOf('aria-label="Real Estate chronicle, read"') > -1);
    ok("the chronicle module and rendered page carry no word Torn and zero tables",
      !/\bTorn\b/.test(chronSrc) && card().textContent.indexOf("Torn") < 0 && card().querySelectorAll("table").length === 0 &&
        errors.length === errBefore, errors.slice(errBefore)[0]);
  }

  t = await cityText("friends");
  const FL = RC.friends.lists(st5);
  const tEnemies = await cityText("enemies");
  t = await cityText("friends");
  ok("the friends page prints the friends list and the enemies page prints the enemies list",
    FL.friends.length > 0 && FL.enemies.length > 0 &&
    FL.friends.every((r) => t.indexOf(r.name) > -1) && FL.enemies.every((r) => tEnemies.indexOf(r.name) > -1) &&
    FL.friends.every((r) => !FL.enemies.some((e) => e.name === r.name)),
    FL.friends.length + "/" + FL.enemies.length);
  ok("a friend row prints the level and the state", t.indexOf(String(FL.friends[0].level)) > -1 && t.indexOf(FL.friends[0].status) > -1,
    FL.friends[0].status);
  const bothText = t + " " + tEnemies;
  ok("the states come from the rival rows: free, hospital and jail",
    ["Free", "Hospital", "Jail"].every((x) => bothText.indexOf(x) > -1), bothText.slice(0, 90));
  const cand = RC.friends.candidates(st5, "friends")[0];
  RC.friends.add(st5, "friends", cand);
  ok("adding a name puts it on the list", RC.friends.rows(st5, "friends").some((r) => r.name === cand), cand);
  RC.friends.remove(st5, "friends", cand);
  ok("removing a name takes it off the list", !RC.friends.rows(st5, "friends").some((r) => r.name === cand));
  ok("a name cannot sit on both lists", throws(() => RC.friends.add(st5, "enemies", FL.friends[0].name)));
  var nameSelect = doc.querySelector('#rift-shell-slot select[data-k="name"]');
  ok("the add box is a list of the city's own names", !!nameSelect && nameSelect.options.length > 0,
    nameSelect ? nameSelect.options.length + " names" : "no select");

  t = await cityText("invites");
  ok("the invite page prints the module's own link", t.indexOf(RC.invites.link(st5)) > -1, RC.invites.link(st5));
  ok("the invite page prints the sign-up count", new RegExp("Signed up with your link\\s*" + RC.invites.joined(st5)).test(t),
    String(RC.invites.joined(st5)));
  const ready = RC.invites.claimable(st5);
  ok("an invited player at the reward level is ready to claim", ready.length > 0, String(ready.length));
  const pointsBefore = st5.player.points;
  RC.invites.claim(st5, ready[0].name);
  ok("a claim pays the module's reward once", st5.player.points === pointsBefore + RC.invites.REWARD_POINTS,
    st5.player.points + " from " + pointsBefore);
  ok("a reward is never paid twice", throws(() => RC.invites.claim(st5, ready[0].name)));
  ok("a player under the reward level pays nothing",
    RC.invites.rows(st5).filter((r) => r.level < RC.invites.LEVEL).every((r) => throws(() => RC.invites.claim(st5, r.name))));

  // Issue #71 part 3: the sidebar gate at both widths.
  {
    const s71 = w.RC.save.newGame();
    const clientLabels = Array.from(doc.querySelectorAll(".sb-nav .nav-item:not([data-rift-route])"))
      .map((b) => String(b.textContent || "").trim());
    const screenLabels = shell.SCREENS.map((sc) => sc.label);
    const deskLabels = clientLabels.concat(screenLabels);
    const phoneLabels = shell.PHONE_NAV.reduce((a, g) => a.concat(g.items.map((it) => it.label)), []);
    const count = (labels, st) => labels.filter((l) => shell.navAllowed(l, st)).length;
    ok("level 1: 62 sidebar items at 1280 and 60 at 390",
      count(deskLabels, s71) === 62 && count(phoneLabels, s71) === 60,
      count(deskLabels, s71) + " / " + count(phoneLabels, s71));
    const gated = ["Missions", "Racing", "Museum", "Stock Exchange", "Bazaar", "Nikeh Performance", "Travel Agency"];
    ok("level 1 hides the eight gated rows", gated.every((l) => !shell.navAllowed(l, s71)),
      gated.filter((l) => shell.navAllowed(l, s71)).join(", "));
    s71.player.level = 15;
    s71.player.courses = ["his3210"];
    s71.player.stockTicker = true;
    s71.player.bazaar = true;
    ok("level 15 unlocked: 69 sidebar items at 1280 and 67 at 390",
      count(deskLabels, s71) === 69 && count(phoneLabels, s71) === 67 &&
        gated.every((l) => shell.navAllowed(l, s71)),
      count(deskLabels, s71) + " / " + count(phoneLabels, s71));
    s71.player.hospitalUntil = Date.now() + 3600000;
    ok("in bed at level 15: 11 sidebar items at both widths",
      count(deskLabels, s71) === 11 && count(phoneLabels, s71) === 11,
      count(deskLabels, s71) + " / " + count(phoneLabels, s71));
    s71.player.level = 1;
    ok("in bed at level 1: 10 sidebar items at both widths",
      count(deskLabels, s71) === 10 && count(phoneLabels, s71) === 10,
      count(deskLabels, s71) + " / " + count(phoneLabels, s71));
  }

  // Issue #71 part 1: the result bar prints returned lines instead of "Done.".
  {
    const oldFetch = w.fetch;
    w.fetch = () => Promise.resolve({ json: () => Promise.resolve({ result: { lines: ["You used 2 nerve successfully searching the subway gaining $29", "Crime skill up: Shoplifting +0.3."] } }) });
    await shell.perform("crime", { id: "graffiti" });
    const box = doc.getElementById("rift-shell-result");
    ok("the result bar prints the crime lines instead of Done.",
      !!box && !box.hasAttribute("hidden") &&
        /You used 2 nerve successfully/.test(box.textContent) &&
        /Crime skill up: Shoplifting \+0\.3\./.test(box.textContent) &&
        box.textContent.indexOf("\n") > 0 && box.textContent !== "Done.",
      box && box.textContent);
    w.fetch = () => Promise.resolve({ json: () => Promise.resolve({ result: { ok: true } }) });
    await shell.perform("train", { stat: "strength" });
    const box2 = doc.getElementById("rift-shell-result");
    ok("a result with no lines prints nothing.", box2 && (box2.hasAttribute("hidden") || box2.textContent === ""), box2 && box2.textContent);
    w.fetch = oldFetch;
  }

  // Issue #109 / #127: the Gym screen reads RC.gym and the save.
  {
    const s72 = st();
    s72.player.gymExp = 5;
    s72.player.battle = { strength: 58.671, defense: 123.4, speed: 0, dexterity: 7.891 };
    s72.player.energy = 100;
    s72.player.happiness = 200;
    s72.player.jailUntil = 0;
    s72.player.hospitalUntil = 0;
    shell.refresh();
    await openPage("gym");
    await wait(150);
    const cardEl = doc.getElementById("rift-shell-card-gym");
    const gym = w.RC.gym.gymFor(s72);
    const title = cardEl && cardEl.querySelector(".rf-frame-title");
    ok("the Gym screen's title equals RC.gym.gymFor(state).name",
      !!title && title.textContent === gym.name && title.textContent !== "The Yard",
      title ? title.textContent : "no title");
    const statPanels = cardEl ? Array.from(cardEl.querySelectorAll(".rf-gym-stat")) : [];
    ok("the Gym screen prints the four stat panels in Strength, Defense, Speed, Dexterity order",
      statPanels.map((p) => p.getAttribute("data-gym-stat")).join(",") === "strength,defense,speed,dexterity",
      statPanels.map((p) => p.getAttribute("data-gym-stat")).join(","));
    ok("every stat panel prints its own energy per train line",
      statPanels.length === 4 && statPanels.every((p) => p.textContent.indexOf(gym.energy + " ENERGY PER TRAIN") > -1),
      statPanels.map((p) => p.textContent.replace(/\s+/g, " ").slice(0, 70)).join(" | "));
    const defaultCounts = statPanels.map((p) => p.querySelector("[data-gym-count]").value).join(",");
    ok("the count boxes default to 20/5/5/5", defaultCounts === "20,5,5,5", defaultCounts);
    const cells = cardEl ? Array.from(cardEl.querySelectorAll(".rf-gym-cell")) : [];
    ok("the gym grid has 32 cells and no jail cell",
      cells.length === 32 && !cardEl.querySelector('[data-gym-select="jail"]') && !cardEl.querySelector('[data-gym-locked="jail"]'),
      String(cells.length));
    ok("the Gym screen prints no MAX control and no summary figures",
      !/MAX/.test(cardEl.textContent) && !/Gym multiplier/i.test(cardEl.textContent) &&
        !/Gain per session/i.test(cardEl.textContent) && !/50 energy · 20 to 30 happy/.test(cardEl.textContent));
    const welcomeImg = cardEl.querySelector(".rf-gym-welcomeimg img");
    ok("the welcome strip carries the current gym's own image",
      !!welcomeImg && welcomeImg.getAttribute("src") === "/assets/gyms/" + gym.id + ".png",
      welcomeImg ? welcomeImg.getAttribute("src") : "no image");
    const statVals = statPanels.map((p) => (p.querySelector("[data-gym-statvalue]") || {}).textContent);
    ok("each stat panel shows the player's stat value to two decimals",
      statVals.join(",") === "58.67,123.40,0.00,7.89", statVals.join(","));
    ok("each stat value shares the header row with the stat name",
      statPanels.every((p) => {
        const head = p.querySelector(".rf-gym-stathead");
        return !!head && !!head.querySelector(".rf-gym-statname") && !!head.querySelector(".rf-gym-statvalue");
      }));
    ok("each stat panel puts minus, count, plus and TRAIN on one row with one TRAIN button",
      statPanels.every((p) => {
        const tr = p.querySelector(".rf-gym-trainrow");
        return !!tr && tr.querySelectorAll(".rf-gym-step").length === 2 && !!tr.querySelector("[data-gym-count]") &&
          tr.querySelectorAll('[data-action="train"]').length === 1 && p.querySelectorAll('[data-action="train"]').length === 1;
      }));
    const lockedCells = Array.from(cardEl.querySelectorAll(".rf-gym-cell.is-locked"));
    const nextId = w.RC.gym.exp(s72).nextGym;
    ok("locked gym cells show a bare padlock and no percentage, except the single next gym",
      lockedCells.length > 0 && lockedCells.every((c) => !!c.querySelector("svg")) &&
        cardEl.querySelectorAll("[data-gym-pct]").length === 1 &&
        cardEl.querySelectorAll("[data-gym-progress]").length === 1 &&
        Array.from(cardEl.querySelectorAll("[data-gym-pct]")).every((el) => !!el.closest('[data-gym-locked="' + nextId + '"]')),
      lockedCells.length + " locked, next " + nextId);
    const nextCell = cardEl.querySelector('[data-gym-locked="' + nextId + '"]');
    ok("the next gym carries the percentage and a thin progress bar under the padlock",
      !!nextCell && !!nextCell.querySelector("[data-gym-pct]") && !!nextCell.querySelector("[data-gym-progress]"));
    const curCell = cardEl.querySelector(".rf-gym-cell.is-current");
    ok("the current gym cell is highlighted and shows no percentage",
      !!curCell && curCell.getAttribute("data-gym-select") === gym.id && !curCell.querySelector("[data-gym-pct]"));
    ok("the Gym screen has no class row, cost line, multiplier bars or membership buttons",
      !cardEl.querySelector("[data-gym-member]") && !cardEl.querySelector("[data-gym-bar]") &&
        cardEl.textContent.indexOf("CLASS") < 0 && cardEl.textContent.indexOf("MEMBERSHIP COST") < 0 &&
        cardEl.textContent.indexOf("ENERGY USAGE") < 0 && cardEl.textContent.indexOf("ACTIVATE MEMBERSHIP") < 0 &&
        !cardEl.querySelector("[data-gym-cancel]") && !cardEl.querySelector("[data-gym-activate]") &&
        !!cardEl.querySelector("[data-gym-legend]") && !!cardEl.querySelector(".rf-gym-legendbox"));
    const band = w.RC.gym.gymHappyBand(gym.energy);
    ok("the last-train band starts with the prompt",
      (cardEl.querySelector("[data-gym-last]") || {}).textContent.trim() === "What would you like to train today?");
    click(doc.getElementById("rift-shell-card-gym").querySelector("[data-gym-tutorial]"));
    await wait(40);
    ok("TUTORIAL hides the welcome strip's tutorial text",
      !doc.getElementById("rift-shell-card-gym").querySelector(".rf-gym-tutorialtext"));
    s72.player.gymExp = 200;
    s72.player.gyms = ["premier", "averagejoes"];
    await openPage("gym");
    await wait(80);
    let cardSwitch = doc.getElementById("rift-shell-card-gym");
    const cashSwitch = s72.player.cash, energySwitch = s72.player.energy, expSwitch = s72.player.gymExp;
    click(cardSwitch.querySelector('[data-gym-select="averagejoes"]'));
    await wait(40);
    cardSwitch = doc.getElementById("rift-shell-card-gym");
    ok("tapping an unlocked gym cell makes it current and updates the stat panels",
      cardSwitch.querySelector(".rf-gym-title").textContent === "Average Joes" &&
        cardSwitch.querySelector(".rf-gym-cell.is-current").getAttribute("data-gym-select") === "averagejoes" &&
        cardSwitch.querySelectorAll(".rf-gym-cell.is-current").length === 1 &&
        Array.from(cardSwitch.querySelectorAll('[data-action="train"]')).every((b) => /"gym":"averagejoes"/.test(b.getAttribute("data-args") || "")),
      cardSwitch.querySelector(".rf-gym-title").textContent);
    ok("switching gyms takes no cash, energy or gym EXP",
      s72.player.cash === cashSwitch && s72.player.energy === energySwitch && s72.player.gymExp === expSwitch);
    click(cardSwitch.querySelector('[data-gym-select="averagejoes"]'));
    await wait(40);
    ok("tapping the current gym cell does nothing",
      doc.getElementById("rift-shell-card-gym").querySelector(".rf-gym-title").textContent === "Average Joes");
    click(cardSwitch.querySelector('[data-gym-locked="woodys"]'));
    await wait(40);
    ok("tapping a locked gym cell does nothing",
      doc.getElementById("rift-shell-card-gym").querySelector(".rf-gym-title").textContent === "Average Joes");
    await openPage("gym");
    await wait(80);
    const cardTrain = doc.getElementById("rift-shell-card-gym");
    const countIn = cardTrain.querySelector('[data-gym-count="strength"]');
    countIn.value = "1";
    countIn.dispatchEvent(new w.Event("input", { bubbles: true }));
    const eBefore = s72.player.energy, hBefore = s72.player.happiness;
    click(cardTrain.querySelector('[data-action="train"]'));
    await wait(350);
    const afterCard = doc.getElementById("rift-shell-card-gym");
    const lastBand = afterCard.querySelector("[data-gym-last]");
    const happyPaid = hBefore - s72.player.happiness;
    ok("TRAIN runs the module session and prints the two-line result and the kept count",
      s72.player.energy === eBefore - gym.energy && happyPaid >= band.min && happyPaid <= band.max &&
        /Strength \+\d+/.test(lastBand.textContent) && /You trained/.test(lastBand.textContent) &&
        afterCard.querySelector('[data-gym-count="strength"]').value === "1",
      "energy " + s72.player.energy + ", happy " + happyPaid + ", band " + lastBand.textContent.replace(/\s+/g, " "));
  }
  // The auction house route is not in the shell or the city place list.
  ok("the auction house route is not in the shell or the city",
    !shell.SCREENS.some((s) => s.id === "auction") &&
    !Object.keys(shell.PAGES).some((k) => /auction/i.test(k) || /^auction$/i.test(shell.PAGES[k])) &&
    !doc.querySelector('[data-rift-route="auction"]') &&
    !w.RC.city.PLACES.some((p) => p.id === "auctionhouse" || /auction/i.test(p.name || "")));

  shell.hide();

  console.log(out.join("\n"));
  const failed = out.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (out.length - failed) + "/" + out.length + " shell checks passed");
  process.exit(failed ? 1 : 0);
})();
