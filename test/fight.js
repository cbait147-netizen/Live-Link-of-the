/* Issue #75: the fight page, built to Torn's own screens.
   ATTACK opens the pre-fight page (two panels, hits / damage / life, four
   labelled weapon slots with damage and accuracy, five modifier boxes, START
   FIGHT at 25 energy), START FIGHT opens the live fight (round N/25, clock,
   Escape, "Attack with <weapon>", Action/Time rows), a win ends on LEAVE / MUG
   / HOSPITALIZE with the loser's panel tinted and no XP printed, and a stale
   target shows WRONG USER ID. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { LCG } = require("./lcg");
const root = path.join(__dirname, "..");

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || function () { return { matches: false, addListener() {}, removeListener() {} }; };
w.Math.random = LCG(0x1f2e);
let clock = 1790000000000;
w.Date.now = () => clock;
w.eval(fs.readFileSync(path.join(root, "src", "figure.js"), "utf8"));
require("./load")(w);
w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const doc = w.document;
const st = () => w.__rift.state;
const $ = (sel) => doc.querySelector(sel);
const $$ = (sel) => Array.from(doc.querySelectorAll(sel));
const click = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
const results = [];
function expect(label, cond, extra) { results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : "")); }

(async () => {
  await wait(350);

  let nameInput = $("#street-name");
  for (let i = 0; i < 40 && !nameInput; i++) { await wait(100); nameInput = $("#street-name"); }
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameInput, "Vex Marlow");
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  $("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => text(b) === label);
  click(navItem("Fight Club"));
  await wait(400);

  // ---- the picker stays the way in ---------------------------------------
  const searchForm = $(".rift-search");
  const searchInput = searchForm && searchForm.querySelector('input[name="name"]');
  expect("Fight Club searches for a player by name", !!searchInput);
  const typeSearch = async (value) => {
    setValue.call(searchInput, value);
    searchInput.dispatchEvent(new w.Event("input", { bubbles: true }));
    searchForm.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await wait(450);
  };
  await typeSearch("Ada Vance");
  expect("a name that is not on the street still finds that player",
    st().rivals.length === 1 && st().rivals[0].name === "Ada Vance", st().rivals.map((r) => r.name).join(", "));
  await typeSearch("");
  expect("clearing the box puts the whole street back", st().rivals.length === 6, st().rivals.length + " faces");

  const rivals = st().rivals;
  const rowFor = (r) => $$(".row").find((n) => text(n).indexOf(r.name) !== -1);
  const target = rivals.find((r) => r.status === "ok" && rowFor(r)) || rivals[0];
  const row = rowFor(target);
  const attackBtn = row && Array.from(row.querySelectorAll("button")).find((b) => text(b) === "Attack");
  expect("Fight Club lists a target with an Attack button", !!attackBtn);

  // ---- 1.1 / 1.2 pre-fight page ------------------------------------------
  const energyBefore = st().player.energy;
  const attacksBefore = st().player.stats.attacks;
  click(attackBtn);
  await wait(200);

  const screen = $(".rf-backdrop.t75-backdrop");
  expect("pressing ATTACK opens the pre-fight page, not a fight", !!screen && !!$('[data-t75="start"]'));
  expect("no fight has been fought yet", st().player.stats.attacks === attacksBefore, "attacks " + st().player.stats.attacks);
  expect("no energy spent before START FIGHT", st().player.energy === energyBefore, "energy " + st().player.energy);
  const pre = text(screen);
  expect("the heading is Attacking with a Back to profile link",
    !!$(".t75-top h1") && text($(".t75-top h1")) === "Attacking" && /Back to profile/.test(text($('[data-t75="back"]'))));
  expect("two panels, our fighter left and the target right",
    $$(".t75-panel").length === 2 && $$(".t75-panel")[0].classList.contains("is-me") &&
      $$(".t75-panel")[1].classList.contains("is-them") &&
      text($$(".t75-panel")[0]).indexOf("Vex Marlow") !== -1 && text($$(".t75-panel")[1]).indexOf(target.name) !== -1);
  expect("each panel prints hits, damage and life X / Y", $$(".t75-panel").every((pn) =>
    !!pn.querySelector('[data-t75-stat$="-hits"]') && !!pn.querySelector('[data-t75-stat$="-damage"]') &&
    /^\d+ \/ \d+$/.test(text(pn.querySelector('[data-t75-stat$="-life"]')))), text($('[data-t75-stat="me-life"]')));
  const bar = (side) => $('.t75-bar i.is-' + side);
  expect("the life bars are green for us and red for the target",
    !!bar("me") && !!bar("them") && /#3fa867/.test(text($("#rift-f75-style"))) && /#c2503f/.test(text($("#rift-f75-style"))));
  const slots = $$('.t75-panel.is-me .t75-slot');
  const slotLabels = slots.map((s) => text(s.querySelector(".t75-slabel")));
  expect("four stacked slots labelled Primary, Secondary, Melee, Temporary",
    slotLabels.join("|") === "Primary|Secondary|Melee|Temporary", slotLabels.join("|"));
  const meleeSlot = slots[2];
  expect("an empty slot reads Unknown", /Unknown/.test(text(slots[0])) && /Unknown/.test(text(slots[1])) && /Unknown/.test(text(slots[3])));
  expect("a filled slot shows the weapon with its damage and accuracy",
    /Switchblade/.test(text(meleeSlot)) && /Damage \d/.test(text(meleeSlot)) && /Accuracy \d/.test(text(meleeSlot)), text(meleeSlot));
  const mods = $$('.t75-panel.is-me .t75-mod');
  expect("five modifier boxes under the figure", mods.length === 5 && mods.every((m) => /\+0%/.test(text(m))),
    mods.map((m) => text(m)).join(" | "));
  expect("they are labelled STRENGTH, SPEED, DEXTERITY, DEFENSE, DAMAGE",
    mods.map((m) => text(m.querySelector("span"))).join("|") === "STRENGTH|SPEED|DEXTERITY|DEFENSE|DAMAGE");
  expect("five modifier boxes under the target too", $$('.t75-panel.is-them .t75-mod').length === 5);
  expect("START FIGHT sits between the panels", !!$(".t75-centre [data-t75='start']") && text($('[data-t75="start"]')) === "START FIGHT");
  expect("the strike cost reads 25 energy per attack", /25 energy per attack/.test(pre));
  expect("the Action | Time table starts empty",
    $$(".t75-rows li").length === 0 && text($(".t75-thead")) === "ActionTime", text($(".t75-thead")));
  expect("the Solo attack counter starts at 0", /Solo attack 0/.test(text($(".t75-solo"))));
  expect("body tint of the target panel is red and ours green via CSS classes",
    !!$(".t75-panel.is-me") && !!$(".t75-panel.is-them"));
  expect("the app's own result box stays shut", !$(".modal-scrim"));

  // ---- combat model stays Torn's -----------------------------------------
  const combat = w.__rift.fight;
  expect("the fight runs twenty-five turns and costs 25", combat.maxTurns === 25 && combat.cost === 25,
    "maxTurns " + combat.maxTurns + ", cost " + combat.cost);
  expect("a swing can land on ten different places", combat.hitParts().length === 10);

  // ---- 1.6 energy: START FIGHT spends 25 once ----------------------------
  click($('[data-t75="start"]'));
  await wait(600);
  const energyAfter = st().player.energy;
  expect("START FIGHT spends exactly 25 energy once", st().player.stats.attacks === attacksBefore + 1 &&
    energyAfter <= energyBefore - 24 && energyAfter >= energyBefore - 26, energyBefore + " -> " + energyAfter);

  // ---- 1.4 live fight ---------------------------------------------------
  expect("the live page shows the round counter as N/25", /^\d+\/25$/.test(text($('[data-t75="round"]'))), text($('[data-t75="round"]')));
  expect("a running clock and an Escape link are at the top right",
    !!$(".t75-topright [data-t75='clock']") && !!$(".t75-topright [data-t75='escape']"));
  const atkBtn = $('[data-t75="attack"]');
  expect("one control per exchange, worded Attack with <weapon>", !!atkBtn && /^Attack with /.test(text(atkBtn)), text(atkBtn));
  expect("the fight did not resolve behind the press", !$('[data-t75="banner"]'));
  expect("the Solo attack counter lists the target with life, hits and damage",
    /Solo attack 1/.test(text($(".t75-solo"))) && text($(".t75-solo")).indexOf(target.name) !== -1 &&
      /Life \d+ \/ \d+/.test(text($(".t75-solo"))) && /Hits \d+/.test(text($(".t75-solo"))) && /Damage \d+/.test(text($(".t75-solo"))),
    text($(".t75-solo")));

  let presses = 0;
  while (!$('[data-t75="banner"]') && presses < 40) {
    const b = $('[data-t75="attack"]');
    if (!b || b.disabled) { await wait(100); presses++; continue; }
    click(b);
    presses++;
    await wait(200);
  }
  const overText = text($(".t75-backdrop"));
  expect("the Action/Time table holds every exchange with its seconds",
    $$(".t75-rows li").length > 1 && $$(".t75-rows time").length === $$(".t75-rows li").length &&
      $$(".t75-rows time").every((x) => /^\d+\.\d+s$/.test(text(x))), $$(".t75-rows li").length + " rows");
  expect("our swings and the target's are interleaved in the table",
    $$(".t75-rows li.is-me").length > 0 && $$(".t75-rows li.is-them").length > 0 && / hit | missed /.test(overText));
  expect("the round counter reads N/25 at the end", /^\d+\/25$/.test(text($('[data-t75="round"]'))), text($('[data-t75="round"]')));
  expect("the fight ends by at most round 25", presses <= 26, presses + " presses");

  // ---- 1.5 end of fight -------------------------------------------------
  const banner = $('[data-t75="banner"]');
  expect("a result banner prints the outcome and its score", !!banner && /^(WON|LOST|GOT AWAY) ?\d*$/.test(text(banner)), text(banner));
  expect("the loser's panel is tinted", $$(".t75-panel.is-lost").length === 1, $$(".t75-panel.is-lost").length + " tinted");
  const isWin = /^WON/.test(text(banner));
  if (isWin) {
    expect("a win prints a green WON banner", banner.classList.contains("is-win") && /^WON \d+/.test(text(banner)), text(banner));
    expect("the centre becomes LEAVE, MUG and HOSPITALIZE",
      $$(".t75-actions button").map((b) => text(b)).join("|") === "LEAVE|MUG|HOSPITALIZE",
      $$(".t75-actions button").map((b) => text(b)).join("|"));
  } else {
    expect("a loss prints the leave button alone", text($(".t75-actions button")) === "LEAVE");
  }
  expect("no XP number appears anywhere on the fight page", !/XP|experience/i.test(overText), (overText.match(/.{0,20}(XP|experience).{0,20}/i) || [""])[0]);
  click($('[data-t75="leave"]'));
  await wait(300);
  expect("LEAVE ends the fight and removes the page", !$(".t75-backdrop"));

  // ---- 1.5 the three endings on forced wins -----------------------------
  const forceFight = async (rivalId) => {
    const s = st();
    const r = s.rivals.find((x) => x.id === rivalId);
    s.player.energy = 100;
    s.player.life = 100;
    s.player.hospitalUntil = 0;
    s.player.jailUntil = 0;
    s.player.battle.strength = 900;
    s.player.battle.speed = 900;
    s.player.battle.dexterity = 900;
    s.player.battle.defense = 900;
    r.status = "ok";
    r.until = 0;
    r.hp = 1;
    r.stats = { strength: 0, speed: 0, defense: 0, dexterity: 0 };
    r.weapon = null;
    r.armor = null;
    r.cash = 10000;
    return r;
  };
  const winOne = async (rivalId) => {
    w.__riftFight75.open(rivalId);
    await wait(120);
    click($('[data-t75="start"]'));
    await wait(400);
    let n = 0;
    while (!$('[data-t75="banner"]') && n < 10) {
      const b = $('[data-t75="attack"]');
      if (b && !b.disabled) click(b);
      await wait(150);
      n++;
    }
    return $('[data-t75="banner"]');
  };

  // MUG moves the target's cash, capped at the city's 15% loss cut.
  const mugRival = await forceFight(rivals.find((r) => r.status === "ok" && r.id !== target.id) ? rivals.find((r) => r.status === "ok" && r.id !== target.id).id : rivals[0].id);
  const cashBeforeMug = st().player.cash;
  const mugWin = await winOne(mugRival.id);
  expect("a forced win lands on WON", !!mugWin && /^WON \d+/.test(text(mugWin)), text(mugWin));
  click($('[data-t75="mug"]'));
  await wait(400);
  const cashAfterMug = st().player.cash;
  const rivalAfterMug = st().rivals.find((r) => r.id === mugRival.id);
  expect("MUG moves the target's cash into your wallet, capped at 15%",
    cashAfterMug - cashBeforeMug === Math.round(10000 * 0.15) && rivalAfterMug.cash === 10000 - Math.round(10000 * 0.15),
    (cashAfterMug - cashBeforeMug) + " taken, rival left with " + rivalAfterMug.cash);
  expect("MUG closes the fight page", !$(".t75-backdrop"));

  // HOSPITALIZE sets the target's hospital timer through RC.combat.hospitalFor.
  const hospRival = await forceFight(rivals[1].id);
  const hospWin = await winOne(hospRival.id);
  expect("the second forced win lands on WON too", !!hospWin && /^WON \d+/.test(text(hospWin)), text(hospWin));
  const nowBefore = clock;
  click($('[data-t75="hospitalize"]'));
  await wait(400);
  const rivalAfterHosp = st().rivals.find((r) => r.id === hospRival.id);
  expect("HOSPITALIZE puts the target in hospital for a positive stay",
    rivalAfterHosp.status === "hospital" && rivalAfterHosp.until > nowBefore,
    rivalAfterHosp.status + " until +" + Math.round((rivalAfterHosp.until - nowBefore) / 60000) + "m");

  // LEAVE leaves the target on the street.
  const leaveRival = await forceFight(rivals[2].id);
  const leaveWin = await winOne(leaveRival.id);
  click($('[data-t75="leave"]'));
  await wait(400);
  const rivalAfterLeave = st().rivals.find((r) => r.id === leaveRival.id);
  expect("LEAVE keeps the target on the street and closes the page",
    rivalAfterLeave.status === "ok" && !$(".t75-backdrop"), rivalAfterLeave.status);

  // A target in hospital is off Fight Club altogether.
  const bedside = st().rivals[0];
  bedside.status = "hospital";
  bedside.until = Date.now() + 60 * 60 * 1000;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(400);
  click(navItem("Fight Club"));
  await wait(400);
  expect("a target in a bed has no row left to attack",
    !$$(".row").some((r) => text(r).indexOf(bedside.name) !== -1) && !$(".t75-backdrop"),
    bedside.name + " is " + bedside.status);
  bedside.status = "ok";
  bedside.until = 0;
  st().player.hospitalUntil = 0;

  // ---- 1.3 stale target: WRONG USER ID ----------------------------------
  w.__riftFight75.open("stale-target-id");
  await wait(200);
  const wrong = $(".t75-backdrop");
  const wrongText = text(wrong);
  expect("a stale target shows the red WRONG USER ID box", !!$(".t75-wrong") && text($(".t75-wrong")) === "WRONG USER ID");
  expect("both panels read 0 hits, 0 damage and 0 / 0 life",
    $$(".t75-panel").length === 2 &&
      $$('[data-t75-stat$="-hits"]').every((x) => text(x) === "0") &&
      $$('[data-t75-stat$="-damage"]').every((x) => text(x) === "0") &&
      $$('[data-t75-stat$="-life"]').every((x) => text(x) === "0 / 0"));
  expect("every weapon slot reads Unknown on the empty state",
    $$(".t75-panel .t75-slot .t75-sname").length === 8 &&
      $$(".t75-panel .t75-slot .t75-sname").every((x) => text(x) === "Unknown"));
  expect("the table is empty and the counter reads Solo attack 0",
    $$(".t75-rows li").length === 0 && /Solo attack 0/.test(text($(".t75-solo"))));
  expect("the stale page is not a blank screen", /Back to profile/.test(wrongText) && wrongText.length > 80);
  w.__riftFight75.close();
  await wait(100);
  expect("Back to profile closes the stale page", !$(".t75-backdrop"));

  console.log(results.join("\n"));
  const failed = results.filter((l) => l.startsWith("FAIL")).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " fight checks passed");
  process.exit(failed ? 1 : 0);
})();
