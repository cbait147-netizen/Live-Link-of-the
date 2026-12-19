/* Boots the real bundle in jsdom, names a character, then walks every
   section and exercises the main actions. Any render crash is reported. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e && e.message)));
vc.on("error", (...a) => errors.push("console.error: " + a.map(String).join(" ")));

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/",
  runScripts: "outside-only",
  pretendToBeVisual: true,
  virtualConsole: vc
});
const w = dom.window;

// Browser bits jsdom lacks (the app only uses fetch; the shim intercepts /api).
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("network disabled in harness"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
// The fight log plays a row a second on the page; the walk compresses it.
w.__riftRowMs = 40;

function run(file) {
  const code = fs.readFileSync(path.join(root, file), "utf8");
  w.eval(code);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  require("./load")(w);
  run("assets/index-CIV6y_VA.js");
  await wait(300);

  const body = () => w.document.body.textContent.replace(/\s+/g, " ").trim();
  const results = [];
  const check = (label, ok, extra) => {
    results.push((ok ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
  };

  // 1. name gate
  check("boots to street-name gate", /What do they call you\?/.test(body()), body().slice(0, 60));

  // 2. name the character
  const input = w.document.querySelector("#street-name");
  if (input) {
    const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
    setter.call(input, "Vex Marlow");
    input.dispatchEvent(new w.Event("input", { bubbles: true }));
    await wait(50);
    const form = w.document.querySelector("form.start-form");
    if (form) form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  }
  await wait(400);
  check("enters the city after naming", /Vex Marlow/.test(body()) && /Vex Marlow/.test(body()), body().slice(0, 90));

  // The home screen holds vitals, battle stats and the criminal record. Equipment
  // is read out on the Items page now, so no card for it belongs here.
  const homeText = body();
  check("home has no equipment card", !/Manage items/.test(homeText) && !/\bEquipment\b/.test(homeText),
    (homeText.match(/Equipment[^.]{0,40}/) || [""])[0]);

  // 3. walk every section
  const sections = [
    "Home", "Items", "Awards & Merits", "Events", "Crimes", "Gym", "Fight Club",
    "Marketplace", "Job Centre", "Education", "Properties", "Bank", "Travel Agency",
    "Mercenary", "Jail", "Hospital", "Hall of Fame"
  ];
  const markers = {
    "Home": /Cash on hand/, "Items": /Your items/, "Awards & Merits": /Merit allocation/,
    "Events": /Event log/, "Crimes": /Nerve buys attempts/, "Gym": /Training floor/,
    "Fight Club": /Who's There/, "Marketplace": /Everything for sale/,
    "Job Centre": /Job Centre/, "Education": /Courses/, "Properties": /Estate agents/,
    "Bank": /Rift City Mutual/,
    "Travel Agency": /Travel agency/, "Mercenary": /Mercenary Exchange/, "Jail": /COUNTY JAIL/i, "Hospital": () => {
      const title = w.document.querySelector(".band-title");
      return !!title && /^hospital$/i.test(title.textContent.trim());
    },
    "Hall of Fame": /Hall of Fame/
  };

  const navButtons = () => Array.from(w.document.querySelectorAll(".sb-nav .nav-item"));
  /* The Events tab carries its unread count after the label. */
  const navLabel = (b) => b.textContent.trim().replace(/\s*\(\d+\)$/, "");
  for (const label of sections) {
    const before = errors.length;
    const btn = navButtons().find((b) => navLabel(b) === label);
    if (!btn) { check("nav: " + label, false, "nav button missing"); continue; }
    btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(120);
    const text = body();
    const mark = markers[label];
    const ok = typeof mark === "function" ? mark() : mark ? mark.test(text) : true;
    check("renders " + label, ok && errors.length === before,
      errors.length > before ? errors.slice(before)[0].slice(0, 160) : (ok ? "" : "missing content"));
  }

  // 4. actions
  async function go(label) {
    const b = navButtons().find((x) => navLabel(x) === label);
    if (b) b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(150);
  }
  const clickText = async (text) => {
    const b = Array.from(w.document.querySelectorAll("button")).find((x) => x.textContent.trim().startsWith(text));
    if (!b) return false;
    if (!b.disabled) b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(200);
    return true;
  };

  // Targets are randomised, so a rival can be in jail or hospital with a
  // disabled button. Click the first one actually available.
  const clickAvailable = async (text) => {
    const b = Array.from(w.document.querySelectorAll("button")).find((x) => x.textContent.trim().startsWith(text) && !x.disabled);
    if (!b) return false;
    b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(200);
    return true;
  };

  const stateOf = () => {
    try { return JSON.parse(w.localStorage.getItem("riftcity.save.v3")); } catch (e) { return null; }
  };

  const s0 = stateOf();
  check("save written to localStorage", !!s0 && !!s0.player);

  // Pin the roll onto a success so the payout is a fact, not a coin toss.
  const realRandom = w.Math.random;
  w.Math.random = () => 0.2;
  await go("Crimes");
  await wait(150);
  const hubCell = w.document.querySelector('[data-crime-open="search_for_cash"]');
  if (hubCell) hubCell.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(150);
  const subwayBtn = w.document.querySelector('[data-crime-row="search_for_cash:1"] [data-crime-press]');
  if (subwayBtn) subwayBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  w.Math.random = realRandom;
  const s1 = stateOf();
  check("crime spends nerve", s1 && s1.player.nerve < s0.player.nerve, s1 ? "nerve " + s1.player.nerve : "no save");
  check("a landed crime pays cash",
    !!s1 && s1.player.cash > s0.player.cash,
    s1 ? "cash " + s0.player.cash + " -> " + s1.player.cash : "no save");

  await go("Gym");
  // A failed crime can leave you in jail or hospital; that is correct
  // behaviour, but this check is about training, so start from the street.
  // The page renders from its own fetched copy, so patch the save and then
  // make the app re-read it, or the Train button stays disabled.
  if (w.__rift) { w.__rift.state.player.jailUntil = 0; w.__rift.state.player.hospitalUntil = 0; w.__rift.state.player.energy = 100; }
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(300);
  await go("Gym");
  for (let i = 0; i < 40 && !w.document.querySelector(".train-grid"); i++) await wait(100);
  const beforeStrength = stateOf().player.battle.strength;
  await clickText("Train");
  const s2 = stateOf();
  check("training raises a battle stat", s2 && (s2.player.battle.strength > beforeStrength || s2.player.battle.defense > beforeStrength + 0 || s2.player.stats.trains > 0),
    "trains=" + (s2 && s2.player.stats.trains));

  // A ten-digit stat must not spill out of its card: the value sits on its own
  // row and scales down with the viewport instead of the fixed 24px size.
  const bigStat = w.__rift && w.__rift.state.player;
  if (bigStat) { bigStat.battle.speed = 1234567890; w.dispatchEvent(new w.Event("visibilitychange")); await wait(300); }
  for (let i = 0; i < 40 && !w.document.querySelector(".train-grid"); i++) await wait(100);
  const speedCard = Array.from(w.document.querySelectorAll(".train-card")).find((c) => /SPEED/i.test(c.textContent));
  const speedValue = speedCard && speedCard.querySelector(".train-value");
  const gridEl = w.document.querySelector(".train-grid");
  const gridStyle = gridEl ? w.getComputedStyle(gridEl) : null;
  const headStyle = speedCard && w.getComputedStyle(speedCard.querySelector(".train-head"));
  const valueStyle = speedValue && w.getComputedStyle(speedValue);
  check("a 10-digit stat is comma grouped", !!speedValue && speedValue.textContent.trim() === "1,234,567,890",
    speedValue && speedValue.textContent.trim());
  const fsText = (valueStyle && valueStyle.fontSize) || "";
  const cap = /clamp\(\s*[\d.]+px\s*,\s*[\d.]+vw\s*,\s*([\d.]+)px\s*\)/.exec(fsText);
  const maxPx = cap ? parseFloat(cap[1]) : parseFloat(fsText);
  check("the gym is a list and the stat value scales to fit",
    !!gridStyle && gridStyle.flexDirection === "column" && !!headStyle && headStyle.flexDirection === "row" && maxPx <= 22,
    (gridStyle && gridStyle.flexDirection) + " / " + (headStyle && headStyle.flexDirection) + " / " + fsText);
  if (bigStat) { bigStat.battle.speed = 10; w.dispatchEvent(new w.Event("visibilitychange")); await wait(200); }

  // The whole-bar button sits beside Train on every stat card.
  if (w.__rift) { w.__rift.state.player.jailUntil = 0; w.__rift.state.player.hospitalUntil = 0; w.__rift.state.player.energy = 100; w.__rift.state.player.happiness = 280; }
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(300);
  await go("Gym");
  const trainBtns = Array.from(w.document.querySelectorAll(".train-actions button")).map((b) => b.textContent.trim());
  check("the gym offers Train and Max it Train per stat",
    trainBtns.filter((x) => x === "Max Train").length >= 4 && trainBtns.some((x) => x.indexOf("Train +") === 0),
    trainBtns.slice(0, 4).join(" | "));
  const trainsBeforeMax = stateOf().player.stats.trains;
  const maxBtn = Array.from(w.document.querySelectorAll("button")).find((b) => b.textContent.trim() === "Max Train" && !b.disabled);
  if (maxBtn) { maxBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(300); }
  const sMax = stateOf();
  check("Max it Train spends the bar in one click",
    !!sMax && sMax.player.stats.trains > trainsBeforeMax && sMax.player.energy < 50,
    sMax ? sMax.player.stats.trains + " trains, " + sMax.player.energy + " energy" : "no save");

  await go("Fight Club");
  // A failed crime can leave you in jail; that is correct behaviour, but this
  // harness is checking the attack flow, so start it from the street.
  if (w.__rift) { w.__rift.state.player.jailUntil = 0; w.__rift.state.player.hospitalUntil = 0; w.__rift.state.player.energy = 100; }
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(300);
  await go("Fight Club");
  const attackBefore = stateOf().player.stats.attacks;
  await clickAvailable("Attack");
  await wait(200);
  check("Attack opens the solo attack screen", !!w.document.querySelector(".rf-backdrop"));
  // Issue #75: ATTACK opens the pre-fight page; START FIGHT runs the live fight
  // one "Attack with <weapon>" press per exchange; a win ends on LEAVE / MUG /
  // HOSPITALIZE and LEAVE closes the page.
  const startBtn = w.document.querySelector('[data-t75="start"]');
  if (startBtn) {
    startBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(500);
    let turns = 0;
    while (!w.document.querySelector('[data-t75="banner"]') && turns < 60) {
      const atk = w.document.querySelector('[data-t75="attack"]');
      if (!atk || atk.disabled) { await wait(120); turns++; continue; }
      atk.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
      turns++;
      await wait(300);
    }
  }
  const s3 = stateOf();
  check("attack resolves and is recorded", s3 && s3.player.stats.attacks === attackBefore + 1,
    s3 ? "attacks=" + s3.player.stats.attacks + " won=" + s3.player.stats.won + " lost=" + s3.player.stats.lost : "no save");
  const outcome = w.document.querySelector('[data-t75="banner"]');
  check("attack produces a result", !!outcome && /WON|LOST|ESCAPED|GOT AWAY/.test(outcome.textContent),
    outcome ? outcome.textContent.slice(0, 90) : "no result");
  const leaveBtn = w.document.querySelector('[data-t75="leave"]');
  if (leaveBtn) { leaveBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(300); }
  else if (w.__riftFight75) { w.__riftFight75.close(); await wait(150); }

  await go("Marketplace");
  await clickText("Buy 1");
  const s4 = stateOf();
  check("buying a listing moves an item", s4 && s4.player.inventory.length >= (s2 ? s2.player.inventory.length : 0));

  await go("Job Centre");
  w.__rift.state.player.work = { manual: 2, intelligence: 2, endurance: 2 };
  const applyBtn = w.document.querySelector('#rift-jobs [data-job="apply"]');
  if (applyBtn) applyBtn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(150);
  const applied = !!applyBtn;
  const questions = Array.from(w.document.querySelectorAll("#rift-job-modal [data-job-answer]"));
  check("Apply opens the three-question interview", applied && questions.length === 3,
    questions.length + " questions");
  if (questions.length === 3) {
    const id = w.document.querySelector('#rift-job-modal [data-job="submit-interview"]').getAttribute("data-ladder");
    const answers = w.RC.jobs.questionsFor(id);
    questions.forEach((sel, i) => { sel.value = String(answers[i].answer); });
    w.document.querySelector('#rift-job-modal [data-job="submit-interview"]')
      .dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    await wait(500);
  }
  const s5 = stateOf();
  check("the interview hires at the first rank", s5 && !!s5.player.job && s5.player.job.idx === 0,
    s5 && s5.player.job ? s5.player.job.ladder + " #" + s5.player.job.idx : "none");

  // 5. The page loads every script from its head, before there is a body to
  //    watch. Booted that way the shim has to survive the wait: an observer
  //    registered on a null body throws, and every block after it in the file
  //    never runs - which is how the red held-cash badge and the ward went
  //    missing on the live site while every test here still passed.
  //    shim.js now reads RC at load time, so it is no longer the only script in
  //    the head: the walk below runs index.html's own list, in its own order.
  {
    const early = [];
    const earlyVc = new VirtualConsole();
    earlyVc.on("jsdomError", (e) => early.push(String((e && e.message) || e)));
    const headScripts = require("./load").scripts().map((file) => {
      let at = path.join(root, file);
      if (file === "figure.js" && !fs.existsSync(at)) at = path.join(root, "src", "figure.js");
      const src = fs.readFileSync(at, "utf8").replace(/<\/script/gi, "<\\/script");
      return "<script>" + src + "<\/script>";
    }).join("\n");
    const head = new JSDOM(
      `<!doctype html><html><head>${headScripts}</head><body><div id="root"></div></body></html>`,
      { url: "http://localhost:3000/", runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: earlyVc }
    );
    await wait(600);
    check("the shim boots clean from the head", early.length === 0, early.slice(0, 2).join(" | "));
    check("and paints its styles before the body exists",
      !!head.window.document.getElementById("rift-held-style"));
    head.window.close();
  }

  // 4c. Crimes 2.0 draws its odds from one base rate and the player's crime
  //     skill, and the page no longer prints the figure at all: the shim hides
  //     the app's own "55% success" span and leaves payout, experience and jail
  //     risk on the row. The hidden figures still have to be the engine's own.
  {
    await go("Crimes");
    await wait(250);
    const odds = Object.keys(w.__rift.crimeOdds());
    const spans = Array.from(w.document.querySelectorAll(".row-meta > span"))
      .filter((s) => /^\d+(?:[.,]\d+)?% success$/.test(s.textContent.trim()));
    check("the crime page stops printing the success figure",
      spans.length >= odds.length && spans.every((s) => s.style.display === "none"),
      spans.length + " figures, " + spans.filter((s) => s.style.display !== "none").length + " still shown");
    const engine = odds.map((id) => w.__rift.crimeOdds()[id].chance);
    const shown = spans.map((s) => parseInt(s.textContent, 10));
    check("every figure it hides is the odds the engine rolls",
      engine.length === 13 && shown.every((n) => engine.indexOf(n) >= 0),
      engine.join(", "));
    check("and the page lists the thirteen released crimes",
      odds.length === 13 && w.RC.crimes.CRIMES.length === 13,
      odds.length + " odds, " + w.RC.crimes.CRIMES.length + " crimes");

    // The rows are the engine's, and each one charges the nerve it prints.
    const crimeRows = Array.from(w.document.querySelectorAll("main.content .rows .row"));
    const printed = crimeRows.map((row) => {
      const title = row.querySelector(".row-title") ? row.querySelector(".row-title").textContent : "";
      const btn = row.querySelector(".row-side button");
      const nerve = (title.match(/(\d+)\s*nerve/) || [])[1];
      return { row: row, title: title, btn: btn, nerve: nerve == null ? null : Number(nerve) };
    });
    check("every crime row prints the engine's nerve cost",
      printed.length === 13 && printed.every((r) => r.nerve !== null),
      printed.map((r) => r.nerve).join(", "));
    // The charge is read on the exact state the action ran against, so nerve
    // regeneration and the app's own copy of the save cannot blur the figure.
    const charges = [];
    const realApply = w.RC.actions.apply;
    w.RC.actions.apply = function (st, body) {
      const nerveBefore = st.player.nerve;
      const reply = realApply.apply(this, arguments);
      charges.push({ id: body && body.id, spent: nerveBefore - st.player.nerve });
      return reply;
    };
    const offRows = [];
    for (const r of printed) {
      if (!r.btn) { offRows.push(r.title + " has no button"); continue; }
      w.__rift.state.player.nerve = 100;
      w.__rift.state.player.jailUntil = 0;
      w.Math.random = () => 0.2;
      charges.length = 0;
      r.btn.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
      await wait(250);
      w.Math.random = realRandom;
      const spent = charges.length ? charges[0].spent : null;
      const gatedFirst = /^Bootlegging/.test(r.title) || /^Card Skimming/.test(r.title) || /^Cracking/.test(r.title);
      if (spent !== r.nerve && !(gatedFirst && spent === 0)) offRows.push(r.title + " printed " + r.nerve + " spent " + spent);
    }
    w.RC.actions.apply = realApply;
    check("a click on every row spends the nerve it printed",
      offRows.length === 0, offRows.join("; ") || printed.length + " rows");
    const retired = ["Larceny", "Armed Robberies", "Transport drugs", "Plant a computer virus", "Assassination",
      "Grand Theft Auto", "Pawn Shop", "Counterfeiting", "Kidnapping", "Arms Trafficking", "Bombings", "Hacking"];
    const servedTitles = printed.map((r) => r.title).join(" | ");
    const stillThere = retired.filter((name) => new RegExp(name, "i").test(servedTitles));
    check("the twelve crimes Torn's Crimes 2.0 retired are not served as rows",
      stillThere.length === 0, stillThere.join(", ") || retired.length + " names absent");
  }

  // 5a. the jail screen is a bare list: a name, the clock under it, and the two
  //     ways out. Bail is priced off the minutes still to serve.
  {
    await go("Jail");
    await wait(250);
    const list = (w.__rift.state && w.__rift.state.prisoners) || [];
    const box = w.document.querySelector(".rf-inmates");
    const rows = box ? Array.from(box.querySelectorAll(".row")) : [];
    const api = w.__rift.skills.bust;
    check("the inmates panel is gone and a bare list stands in its place",
      !!box && !Array.from(w.document.querySelectorAll(".panel-title")).some((t) => t.textContent.trim() === "Inmates"),
      box ? "list of " + rows.length : "no list");
    check("every row is the prisoner's name with the clock under it",
      rows.length === list.length && list.length > 0 && rows.every((r, i) => {
        const name = r.querySelector(".rf-inmate-name");
        const time = r.querySelector(".rf-inmate-time");
        return name && name.textContent.trim() === list[i].name &&
          time && /\d+[hm]|released/.test(time.textContent);
      }),
      rows.map((r) => r.textContent.trim().replace(/\s+/g, " ")).join(" | "));
    const prices = rows.map((r) => {
      const b = r.querySelector(".rf-inmate-acts button");
      return b ? parseInt(b.textContent.replace(/[^0-9]/g, ""), 10) : 0;
    });
    check("each bail is priced off the minutes still to serve",
      prices.length === list.length && prices.every((n, i) => Math.abs(n - api.bail(list[i])) <= 60),
      prices.join(", ") + " | wanted " + list.map((x) => api.bail(x)).join(", "));
    check("and every price sits inside the $150,000 to $1.5m frame",
      list.every((x) => api.bail(x) >= 150000 && api.bail(x) <= 1500000),
      list.map((x) => api.bail(x)).join(", "));
    const busts = rows.filter((r) => /BUST/.test(r.textContent));
    check("BUST stays hidden until bust level five",
      api.level() < 5 && busts.length === 0,
      "level " + api.level() + ", " + busts.length + " bust buttons");
    const jailStyle = w.document.getElementById("rift-club-style");
    check("the jail page wears the cell block as its whole backdrop",
      w.document.body.classList.contains("rf-jail-open") && !!jailStyle &&
      /body\.rf-jail-open::before/.test(jailStyle.textContent) &&
      /jail-bg\.webp/.test(jailStyle.textContent) && /opacity:\.4/.test(jailStyle.textContent),
      jailStyle ? jailStyle.textContent.slice(0, 90) : "no style");
    check("and the jail screen no longer prints the bust ladder",
      !w.document.querySelector(".rf-bust") && !/points/i.test(box.textContent),
      box.textContent.slice(-120));
  }

  // 5b. skills are counted, not shown: nothing offers them on a page, but the
  //     four counters exist on every player and only ever go up.
  {
    const rift = w.__rift;
    // M13 added the crime skill, so the quiet counters are five, not four.
    check("the five skills are declared",
      (rift.skills.list || []).map((k) => k.id).join(",") === "revive,crime,spy,bust,craft",
      (rift.skills.list || []).map((k) => k.id).join(","));
    const before = rift.skills.all();
    // Bust may already be above nothing: the run above commits a crime, and a
    // crime that lands is a bust point.
    check("and a player starts with no points in the quiet skills",
      ["revive", "spy", "craft"].every((id) => before[id] === 0) && typeof before.bust === "number",
      JSON.stringify(before));
    rift.skills.add("revive");
    rift.skills.add("craft", 3);
    const after = rift.skills.all();
    check("a point lands on the skill it was earned for",
      after.revive === 1 && after.craft === 3 && after.spy === 0 && after.bust === before.bust,
      JSON.stringify(after));
    check("and a name that is not a skill takes nothing",
      rift.skills.add("alchemy") === null && rift.skills.points("alchemy") === 0);
    check("no page offers a skills section",
      !Array.from(w.document.querySelectorAll(".sb-nav .nav-item")).some((b) => /skill/i.test(b.textContent)));
  }

  // 5c. the header carries the test buttons, and +1 Bust is what unlocks the
  //     BUST button on the jail screen.
  {
    await go("Home");
    await wait(250);
    check("walking out of the jail clears its backdrop",
      !w.document.body.classList.contains("rf-jail-open"),
      w.document.body.className);
    const find = (label) => Array.from(w.document.querySelectorAll("button"))
      .find((b) => b.textContent.trim() === label);
    const quick = Array.from(w.document.querySelectorAll("button"))
      .map((b) => b.textContent.trim()).filter((t) => t.charAt(0) === "+").join(", ");
    check("the header still has its test buttons", !!find("+$100m") && !!find("+1 Bust"), quick);
    for (let i = 0; i < 5; i++) {
      const b = find("+1 Bust");
      if (b) b.click();
      await wait(150);
    }
    check("five presses put the thief on bust level five",
      w.__rift.skills.bust.level() === 5, "level " + w.__rift.skills.bust.level());
    await go("Jail");
    await wait(250);
    const box = w.document.querySelector(".rf-inmates");
    const rows = box ? Array.from(box.querySelectorAll(".row")) : [];
    check("and BUST appears on every inmate row once the level is there",
      rows.length > 0 && rows.every((r) => /BUST/.test(r.textContent)),
      rows.map((r) => r.textContent.trim()).join(" | "));
  }

  // 6. no accumulated render errors
  check("no uncaught render errors", errors.length === 0, errors.slice(0, 2).join(" | "));

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " checks passed");
  if (errors.length) console.log("\nErrors:\n" + errors.slice(0, 6).join("\n"));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("harness crashed:", e);
  process.exit(2);
});
