/* The solo attack screen: Fight Club has to hand the fight to it instead of
   resolving it on the spot, both fighters have to be on it, and the energy may
   only be spent when Solo attack is pressed. */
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
// The street rolls its own faces, its stats and its crits, and it reshuffles
// them as the clock moves. Both are pinned before the shim loads, so a run is a
// run: one fixed seed for the dice, one fixed instant for the clock. A check
// that steers a fight still pins its own dice over this one and puts them back.
w.Math.random = LCG(0x1f2e);
let clock = 1790000000000;
w.Date.now = () => clock;
// Issue #39: a logged strike is a second apart on the page. The suite plays the
// same rows compressed and waits on them, so cadence never decides a check.
w.__riftRowMs = 40;
w.eval(fs.readFileSync(path.join(root, "src", "figure.js"), "utf8"));
require("./load")(w);
w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const doc = w.document;
const st = () => w.__rift.state;
// The same clock the page reads, so a bed or a deadline is judged on it too.
const now = () => w.Date.now();
const $ = (sel) => doc.querySelector(sel);
const $$ = (sel) => Array.from(doc.querySelectorAll(sel));
const click = (el) => el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
const results = [];
function expect(label, cond, extra) { results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : "")); }

(async () => {
  await wait(350);

  const nameInput = $("#street-name");
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameInput, "Vex Marlow");
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  $("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => text(b) === label);
  click(navItem("Fight Club"));
  await wait(400);

  // The roster used to be re-rolled with a New targets button. It is a search
  // box now: type a player's name, get that player.
  const searchForm = $(".rift-search");
  const searchInput = searchForm && searchForm.querySelector('input[name="name"]');
  expect("Fight Club searches for a player by name",
    !!searchInput && !$$("button").some((b) => text(b) === "New targets"),
    searchInput ? searchInput.getAttribute("placeholder") : "no search box");

  // The page is named for the knock at the door, and the panel wears the
  // hunter the player asked for rather than a redrawn copy of him.
  const clubPanel = searchForm && searchForm.closest(".panel");
  const clubTitle = clubPanel && clubPanel.querySelector(".panel-title");
  expect("the roster panel is titled Who's There...",
    !!clubTitle && text(clubTitle) === "Who's There...",
    clubTitle ? text(clubTitle) : "no panel title");
  const clubStyle = doc.getElementById("rift-club-style");
  expect("and the picture is set behind the whole page at 40%",
    !!clubStyle && doc.body.classList.contains("rf-club-open") &&
      /body\.rf-club-open::before/.test(clubStyle.textContent) &&
      /pvp-bg\.webp/.test(clubStyle.textContent) && /opacity:\.4/.test(clubStyle.textContent),
    clubStyle ? clubStyle.textContent.slice(0, 70) : "no club style");
  const typeSearch = async (value) => {
    setValue.call(searchInput, value);
    searchInput.dispatchEvent(new w.Event("input", { bubbles: true }));
    searchForm.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await wait(450);
  };
  await typeSearch("Ada Vance");
  expect("a name that is not on the street still finds that player",
    st().rivals.length === 1 && st().rivals[0].name === "Ada Vance",
    st().rivals.map((r) => r.name).join(", "));
  expect("and the street shows only the row that was searched for",
    $$(".row").length === 1 && text($(".row")).indexOf("Ada Vance") !== -1,
    $$(".row").length + " rows");
  await typeSearch("");
  expect("clearing the box puts the whole street back",
    st().rivals.length === 6, st().rivals.length + " faces");

  const rivals = st().rivals;
  // A target in a cell or a bed cannot be fought, so open the screen on one who
  // is actually out on the street.
  const rowFor = (r) => $$(".row").find((n) => text(n).indexOf(r.name) !== -1);
  const target = rivals.find((r) => r.status === "ok" && rowFor(r)) || rivals[0];
  const row = rowFor(target);
  const attackBtn = row && Array.from(row.querySelectorAll("button")).find((b) => text(b) === "Attack");
  expect("Fight Club lists a target with an Attack button", !!attackBtn, attackBtn ? text(attackBtn) : "none");
  expect("the row names one of the rivals", !!target, target ? target.name : "no match");

  const energyBefore = st().player.energy;
  const attacksBefore = st().player.stats.attacks;
  click(attackBtn);
  await wait(200);

  const screen = $(".rf-backdrop");
  expect("pressing Attack opens the solo attack screen", !!screen);
  expect("no fight has been fought yet", st().player.stats.attacks === attacksBefore,
    "attacks " + st().player.stats.attacks);
  expect("no energy spent until Solo attack", st().player.energy === energyBefore);

  const panel = text(screen);
  expect("both fighters are on it", !!target && panel.indexOf("Vex Marlow") !== -1 && panel.indexOf(target.name) !== -1);
  expect("it shows your weapon slot", /PRIMARY/.test(panel) && /SUIT/.test(panel), panel.slice(0, 80));
  expect("it shows the four stats and power", /Str/.test(panel) && /Dex/.test(panel) && /Power/.test(panel));
  expect("the log starts empty", /Nothing thrown yet/.test(panel));
  // The two strips at the foot of the cards are crit counters: one figure in the
  // middle, no label, no winnings, no log.
  const strip = (side) => $(".rf-side.is-" + side + " .rf-tally");
  const stripNum = (side) => text($(".rf-side.is-" + side + ' [data-rf="' + (side === "me" ? "critDmg" : "theirCritDmg") + '"]'));
  expect("both strips start at zero", stripNum("me") === "0" && stripNum("them") === "0",
    stripNum("me") + " / " + stripNum("them"));
  expect("and each shows the number alone", text(strip("me")) === "0" && text(strip("them")) === "0",
    text(strip("me")) + " | " + text(strip("them")));
  const cssText = text($("#rift-fight-style"));
  const bar = (side) => {
    // Your half is the base rule; only the target's half overrides it.
    const head = side === "me" ? "\\.rf-namebar\\{" : "\\.rf-side\\.is-them \\.rf-namebar\\{";
    const m = cssText.match(new RegExp(head + "[^}]*rgba\\((\\d+),(\\d+),(\\d+)"));
    return m ? [+m[1], +m[2], +m[3]] : null;
  };
  expect("the attacker's card is green", !!bar("me") && bar("me")[1] > bar("me")[0], bar("me") ? bar("me").join(",") : "no rule");
  expect("the defender's card is red", !!bar("them") && bar("them")[0] > bar("them")[1], bar("them") ? bar("them").join(",") : "no rule");
  expect("the energy cost is on the button's panel", /Energy/.test(panel) && panel.indexOf(String(st().player.energy)) !== -1);
  expect("the bar names the defender and nothing else",
    text($(".rf-title")) === target.name && !$(".rf-eyebrow"), text($(".rf-title")));

  // The app's own result box would mean the fight resolved behind the screen.
  expect("the app's victory box stays shut", !$(".modal-scrim"));

  // ---- Torn's combat model, as rebuilt ------------------------------------
  // A fight is 25 turns; a swing lands on a body part, and the part decides what
  // it is worth; armour is a percentage, not a flat subtraction.
  const combat = w.__rift.fight;
  expect("the fight runs Torn's twenty-five turns", combat.maxTurns === 25, "maxTurns " + combat.maxTurns);
  expect("the header shows the turn budget", /0 \/ 25/.test(text($(".rf-turns"))), text($(".rf-turns")));
  const parts = combat.hitParts();
  expect("a swing can land on ten different places", parts.length === 10,
    parts.map((p) => p.part).join(","));
  const byPart = {};
  parts.forEach((p) => { byPart[p.part] = p.mult; });
  expect("head, throat and heart are the criticals",
    byPart.head === 1.75 && byPart.throat === 1.75 && byPart.heart === 1.75,
    [byPart.head, byPart.throat, byPart.heart].join("/"));
  expect("chest, stomach and groin are the clean body shot",
    byPart.chest === 1 && byPart.stomach === 1 && byPart.groin === 1,
    [byPart.chest, byPart.stomach, byPart.groin].join("/"));
  expect("limbs are worth less and hands and feet are grazes",
    byPart.arm === 0.5 && byPart.leg === 0.5 && byPart.hand === 0.35 && byPart.foot === 0.35,
    [byPart.arm, byPart.leg, byPart.hand, byPart.foot].join("/"));
  expect("the parts keep Torn's 3.5-to-2-to-1-to-0.7 ladder",
    Math.abs(byPart.head / byPart.chest - 3.5 / 2) < 0.01 &&
      Math.abs(byPart.chest / byPart.arm - 2) < 0.01 &&
      Math.abs(byPart.arm / byPart.hand - 1 / 0.7) < 0.01,
    byPart.head + "/" + byPart.chest + "/" + byPart.arm + "/" + byPart.hand);
  expect("armour is read as a percentage the fight applies",
    typeof combat.armour() === "number" && combat.armour() >= 0 && combat.armour() <= 60,
    combat.armour() + "%");

  const solo = $('.rf-shell [data-rf="fight"]');
  expect("Solo attack is offered", !!solo && text(solo) === "Solo attack");
  click(solo);
  await wait(600);

  // The fight opens as a live session and waits for the player to pick a weapon.
  const picks = () => $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-live");
  const turnLine = () => $(".rf-turn");
  expect("the fight opens and waits for your pick",
    !!turnLine() && !turnLine().hidden && /your turn/i.test(text(turnLine())), text(turnLine()));
  expect("the lane you can swing is clickable", picks().length === 1 && !!picks()[0].getAttribute("data-pick"),
    picks().length + " live lanes");
  expect("an empty lane is not clickable", !$$(".rf-side.is-me .rf-gear > .rf-gearbox")[3].getAttribute("data-pick"));
  expect("the fight did not resolve behind the pick", !$(".rf-outcome"));
  expect("the button is a Flee while the fight is live",
    text($('.rf-shell [data-rf="flee"]')) === "Flee",
    text($('.rf-shell [data-rf="flee"]')));

  // Play it out: one click per round until somebody goes down. Each round is
  // given time to put its next lane or its outcome up, so a slow render is
  // waited out instead of being read as a stall.
  let rounds = 0;
  while (!$(".rf-outcome") && rounds < 60) {
    const pick = picks()[0];
    if (!pick) { await wait(120); rounds++; continue; }
    click(pick);
    rounds++;
    await wait(220);
    for (let t = 0; t < 40 && !$(".rf-outcome") && !picks().length; t++) await wait(100);
  }
  if (!$(".rf-outcome")) {
    console.log("STALL: reason=" + text($(".rf-reason")) + " | turn=" + text($(".rf-turn")) +
      " | rows=" + $$(".rf-rows li").length + " | live=" + picks().length);
  }

  expect("the fight happened once", st().player.stats.attacks === attacksBefore + 1,
    "attacks " + st().player.stats.attacks);
  // The tick regenerates energy while the screen is open, so the cost shows as
  // roughly the ten points it charges rather than exactly that.
  expect("energy was spent", st().player.energy <= energyBefore - 9 && st().player.energy > energyBefore - 12,
    energyBefore + " -> " + st().player.energy);
  expect("the log has rows", $$(".rf-rows li").length > 1, $$(".rf-rows li").length + " rows");
  expect("each row carries a time", $$(".rf-rows li time").length > 0);
  expect("every swing is its own round", rounds > 1, rounds + " rounds played");
  // A target who runs leaves no win and no loss behind, which is an outcome too.
  expect("the outcome is reported", !!$(".rf-outcome") && /WON|LOST|GOT AWAY|ESCAPED/.test(text($(".rf-outcome"))),
    text($(".rf-outcome")).slice(0, 60));
  // Issue #45: FIGHT AGAIN is gone; the strip carries one button, Close.
  expect("and the strip carries one button, Close, and no Fight again",
    !$('.rf-outcome [data-rf="again"]') &&
      $$('.rf-outcome button').length === 1 &&
      text($('.rf-outcome [data-rf="close"]')) === "Close",
    $$('.rf-outcome button').map((b) => text(b)).join(" | "));
  expect("the button becomes Close", text($('.rf-shell [data-rf="close"][class*="btn"]')) === "Close",
    text($('.rf-shell [data-rf="close"][class*="btn"]')) + " / " + $$(".rf-shell [data-rf]").map((b) => b.getAttribute("data-rf") + ":" + text(b)).join(" | "));
  expect("no lane stays clickable once the fight is over",
    $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-live").length === 0);

  click($('.rf-shell [data-rf="close"][class*="btn"]'));
  await wait(120);
  expect("Close removes the screen", !$(".rf-backdrop"));


  // A target in hospital is off Fight Club altogether, which is what the ward
  // is for. The test puts one there itself instead of waiting for a fight to
  // land one, so this check runs on every pass rather than on a lucky one.
  const bedside = st().rivals[0];
  bedside.status = "hospital";
  bedside.until = Date.now() + 60 * 60 * 1000;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(400);
  click(navItem("Fight Club"));
  await wait(400);
  expect("a target in a bed has no row left to attack",
    bedside.status === "hospital" &&
      !$$(".row").some((r) => text(r).indexOf(bedside.name) !== -1) &&
      !$(".rf-backdrop"),
    bedside.name + " is " + bedside.status);

  // A target in jail keeps a row, because the city still shows who is where,
  // but the screen behind it explains itself and the fight button is shut.
  const jailed = st().rivals[1] || st().rivals[0];
  jailed.status = "jail";
  jailed.until = Date.now() + 60 * 60 * 1000;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(400);
  click(navItem("Fight Club"));
  await wait(400);
  const jailedRow = $$(".row").find((r) => text(r).indexOf(jailed.name) !== -1);
  expect("a jailed target keeps a row", !!jailedRow, jailed.name + " is " + jailed.status);
  if (jailedRow) {
    click(jailedRow);
    await wait(200);
    const blocked = $(".rf-banner");
    expect("a jailed target explains itself", !!blocked && /hospital|jail/i.test(text(blocked)), text(blocked));
    expect("and its fight button is disabled", !!$('.rf-shell [data-rf="fight"]') && $('.rf-shell [data-rf="fight"]').disabled);
    const before = st().player.energy;
    click($('.rf-shell [data-rf="fight"]'));
    await wait(150);
    expect("pressing it anyway spends nothing", st().player.energy === before);
    const shut = $(".rf-x") || $('.rf-shell [data-rf="close"]');
    if (shut) click(shut);
    await wait(80);
  }
  // Hand both rivals back to the street, so the checks below start from the
  // same city every pass rather than one with two people stuck out for an hour.
  bedside.status = "ok";
  bedside.until = 0;
  jailed.status = "ok";
  jailed.until = 0;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(300);
  click(navItem("Fight Club"));
  await wait(400);

  // The strip is Torn's four boxes. The three weapon lanes show exactly what is
  // equipped in them - the armory piece with its own picture, or the shop
  // weapon, or nothing - and all three armory lanes are worn at once. The
  // temporary box only fills once a grenade has been used from the Items page.
  const ask = async (action, extra) => (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  })).json();

  // A lost fight can leave the player in a bed, and a bed hides the target
  // list, so the strip is read from a clean street.
  const street = async () => {
    st().player.hospitalUntil = 0;
    st().player.jailUntil = 0;
    st().player.energy = 100;
    // A lost fight leaves life at zero, and a fighter on zero cannot swing.
    if (!(st().player.life > 20)) st().player.life = 100;
    w.dispatchEvent(new w.Event("visibilitychange"));
    await wait(300);
    click(navItem("Fight Club"));
    await wait(400);
  };

  const lanes = ["long", "short", "melee"];
  const keys = ["w_long_red", "w_short_red", "w_melee_red"];
  const pieces = keys.map((key, i) => {
    const piece = { serial: "g_lane" + i, key, paid: 110, service: 0, at: now() };
    st().merc.gear.push(piece);
    return piece;
  });
  for (const piece of pieces) await ask("equipGear", { serial: piece.serial });

  expect("all three armory lanes are worn at the same time",
    lanes.every((lane) => st().merc.equipped[lane]) && lanes.length === 3,
    lanes.map((l) => (st().merc.equipped[l] ? l : "-")).join("/"));
  expect("one lane holds one piece, so equipping a second of the same lane replaces it",
    st().merc.equipped.long === pieces[0].serial, st().merc.equipped.long);

  const bonus = w.__rift.mercenary.bonus();
  const longGear = w.__rift.mercenary.gear[keys[0]];
  const shortGear = w.__rift.mercenary.gear[keys[1]];
  const meleeGear = w.__rift.mercenary.gear[keys[2]];
  const raceLanes = w.__rift.fight.lanes();
  const laneOfKind = (kind) => raceLanes.find((l) => l.lane === kind);
  const gearPerk = (key, kind) => {
    const lane = laneOfKind(kind);
    return !!lane && lane.accuracy === w.__rift.mercenary.gear[key].accuracy &&
      lane.damage >= w.__rift.mercenary.gear[key].damage;
  };
  expect("the three lanes carry their own accuracy and damage instead of a stat share",
    gearPerk(keys[0], "long") && gearPerk(keys[1], "short") && gearPerk(keys[2], "melee"),
    raceLanes.map((l) => l.lane + " " + (l.accuracy || 0) + "/" + l.damage).join(" "));
  expect("and none of them adds a percentage to the trained stats",
    bonus.strength === 0 && bonus.speed === 0,
    "+" + Math.round(bonus.strength * 1000) / 10 + "% strength");

  await street();
  expect("the target list is back", $$(".row").length > 0, $$(".row").length + " rows");
  click($$(".row")[0]);
  await wait(250);

  const mine = $$(".rf-side.is-me .rf-gear > .rf-gearbox");
  expect("your strip is four boxes", mine.length === 4, mine.length + " boxes");
  const labels = $$(".rf-side.is-me .rf-gear > .rf-gearbox .rf-gearbox-label").map(text);
  expect("labelled PRIMARY, SECONDARY, MELEE, TEMP",
    labels.map((l) => l.toUpperCase()).join("|") === "PRIMARY|SECONDARY|MELEE|TEMP", labels.join("|"));
  expect("every armed box carries a silhouette", $$(".rf-side.is-me .rf-gear > .rf-gearbox .rf-gearbox-art svg").length === 3,
    $$(".rf-side.is-me .rf-gear > .rf-gearbox .rf-gearbox-art svg").length + " glyphs");
  expect("the three equipped armory pieces fill the three weapon lanes",
    $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-gear").length === 3,
    $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-gear").length + " premium boxes");
  expect("a premium piece is drawn as itself, not as a generic glyph",
    $$(".rf-side.is-me .rf-gear > .rf-gearbox .rf-gearbox-art image").length === 3,
    $$(".rf-side.is-me .rf-gear > .rf-gearbox .rf-gearbox-art image").length + " pictures");
  expect("the primary lane names the equipped long piece",
    /Helios Beam Rifle/.test(text(mine[0])), text(mine[0]));
  expect("the secondary lane names the equipped short piece",
    /Singularity Cutter/.test(text(mine[1])), text(mine[1]));
  expect("the melee lane names the equipped blade",
    /Katana/.test(text(mine[2])), text(mine[2]));
  // Issue #30: one weapon per lane. All three lanes wear an armory piece, so no
  // shop weapon contributes there and no row claims to be the one in the hand.
  expect("no row claims the hand when a worn piece takes every lane",
    $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-hand").length === 0,
    $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-hand").length + " hand rows");
  expect("the fourth box is empty until a grenade is used",
    !mine[3].classList.contains("is-gear") && /Empty/.test(text(mine[3])), text(mine[3]));
  // The temp slot waits for the temp weapon section: with nothing used from the
  // Items page it must not even draw a grenade, or it reads as already equipped.
  expect("an unused temporary slot draws no grenade and no note",
    !mine[3].querySelector(".rf-gearbox-art svg") && !mine[3].querySelector(".rf-gearbox-note"),
    mine[3].innerHTML);
  expect("the target gets the same four boxes", $$(".rf-side.is-them .rf-gear > .rf-gearbox").length === 4);
  // Their temp slot is filled only when they actually brought something.
  const theirTempFilled = $$(".rf-side.is-them .rf-gear > .rf-gearbox[data-lane=\"temp\"]").length === 1 &&
    !$$(".rf-side.is-them .rf-gear > .rf-gearbox[data-lane=\"temp\"]")[0].classList.contains("is-empty");
  expect("a target with one weapon fills only its own lane",
    $$(".rf-side.is-them .rf-gear > .rf-gearbox.is-empty").length === (theirTempFilled ? 2 : 3),
    $$(".rf-side.is-them .rf-gear > .rf-gearbox.is-empty").length + " empty, temp " +
      (theirTempFilled ? "carried" : "none"));

  // The stats box is what the fight uses: the same gearBonus the attack call
  // multiplies, plus the cover once it is burning.
  const strStat = $$(".rf-side.is-me .rf-stat").find((el) => /^Str/.test(text(el)));
  const shownStr = strStat ? Number(text(strStat.querySelector("span"))) : NaN;
  expect("the stats box carries the lane bonuses into the fight numbers",
    shownStr === Math.round(st().player.battle.strength * (1 + bonus.strength)),
    shownStr + " vs base " + st().player.battle.strength);
  // Weapons add accuracy and damage now, not a share of the trained stats, so
  // nothing may print a percentage over the four figures.
  expect("and it prints no percentage over the trained stats",
    $$(".rf-side.is-me .rf-stat i").length === 0, $$(".rf-side.is-me .rf-stat i").map(text).join(" "));

  // One box per piece of armour, laid out above the stats: the suit off the
  // shelf, the coat the armory made, then the five set pieces under it. Every
  // box shows what is equipped in it, or says Empty.
  const helmet = { serial: "g_suit_0", key: "a_helmet_green", paid: 30, service: 0, at: now() };
  const chest = { serial: "g_suit_1", key: "a_chest_red", paid: 110, service: 0, at: now() };
  const boots = { serial: "g_suit_2", key: "a_boots_blue", paid: 50, service: 0, at: now() };
  for (const piece of [helmet, chest, boots]) {
    st().merc.gear.push(piece);
    await ask("equipGear", { serial: piece.serial });
  }
  await street();
  click($$(".row")[0]);
  await wait(250);

  // The card is the one the attack page has always used: the four lanes stacked
  // full width, the armour line under them, and the six pieces in two rows of
  // three. Three are worn, so three boxes carry a piece and three say Empty.
  const boxes = $$(".rf-side.is-me .rf-armour-set > .rf-kslot");
  expect("six gear slots under the figure", boxes.length === 6, boxes.length + " slots");
  const fightCss = w.document.getElementById("rift-fight-style").textContent;
  expect("six slots across on a desktop, three on a phone",
    /\.rf-armour-set\.rf-kit\{[^}]*repeat\(6,minmax\(0,1fr\)\)/.test(fightCss) &&
      /repeat\(3,minmax\(0,1fr\)\)/.test(fightCss),
    (fightCss.match(/\.rf-armour-set\.rf-kit\{[^}]*\}/) || ["missing"])[0] +
      " | media:" + /max-width:1023px/.test(fightCss) + " kit3:" +
      /rf-kit\{[^}]*repeat\(3/.test(fightCss) + " len:" + fightCss.length);
  // Issue #37: the cell carries its own height, 33px and 36px from 900 up, so
  // it cannot take the height of whatever card row happens to be taller.
  expect("the kit cell has the prototype's 33px height, 36px from 900 up",
    /\.rf-kit > \.rf-kslot\{height:33px/.test(fightCss) &&
      /@media \(min-width:900px\)\{[\s\S]*?rf-kslot\{height:36px/.test(fightCss),
    (fightCss.match(/\.rf-kit > \.rf-kslot\{[^}]*\}/) || ["missing"])[0]);
  expect("one slot per piece, dressed head to feet",
    $$(".rf-side.is-me .rf-armour-set .rf-klabel").map(text).join("|") ===
      "HEAD|SUIT|CHEST|HANDS|LEGS|FEET",
    $$(".rf-side.is-me .rf-armour-set .rf-klabel").map(text).join("|"));
  expect("the armour block sits inside the card body, under the lanes",
    !!$(".rf-side.is-me .rf-body > .rf-armour-set") &&
      $(".rf-side.is-me .rf-armour-set").previousElementSibling.classList.contains("rf-armour"),
    "under the armour line");
  expect("every slot says which part of the body it is",
    boxes.every((b) => !!b.dataset.kit), boxes.map((b) => b.dataset.kit).join(","));
  expect("the three worn pieces fill their own slots",
    boxes.filter((b) => !b.classList.contains("is-empty")).length === 3,
    boxes.filter((b) => !b.classList.contains("is-empty")).length + " worn");
  expect("a worn piece is drawn as its own picture behind the name",
    $$(".rf-side.is-me .rf-armour-set .rf-kart image").length === 3,
    $$(".rf-side.is-me .rf-armour-set .rf-kart image").length + " pictures");
  expect("the head slot names the equipped helmet", /Scrap Helm/.test(text(boxes[0])), text(boxes[0]));
  expect("the chest slot names the equipped chest", /Aegis Bastion/.test(text(boxes[2])), text(boxes[2]));
  // Issue #21: the strip carries names and slots, never a damage or armour number.
  expect("no slot prints a damage or armour number",
    boxes.every((b) => !/\b(ARM|DMG|ACC)\b\s*\d/.test(text(b))), text(boxes[0]));
  const bare = boxes.filter((b) => b.classList.contains("is-empty"));
  // Issue #28: the approved sheet draws an empty slot as its label and a dash,
  // not the word "Empty".
  expect("the bare slots are a dash, as the approved sheet draws them",
    bare.length === 3 && bare.every((b) => /\b-\s*$/.test(text(b).trim())),
    bare.map((b) => text(b)).join(" / "));
  expect("an empty slot is drawn as a bare outline, not a filled one",
    /\.rf-kslot\.is-empty\{[^}]*border-style:dashed/.test(fightCss),
    (fightCss.match(/\.rf-kslot\.is-empty\{[^}]*\}/) || ["missing"])[0]);
  // The line over the boxes is the count alone: the suit is named on its own
  // box and the boxes are the pieces, so nothing is said twice.
  const armourLine = $(".rf-side.is-me .rf-armour");
  expect("the gear line is the number of pieces worn out of six",
    !!armourLine && /(^|\D)3 \/ 6$/.test(text(armourLine).trim()), text(armourLine));
  expect("the count is the number of filled slots, not the suit's rating",
    Number((text(armourLine).match(/(\d+) \/ 6$/) || [])[1]) ===
      boxes.filter((b) => !b.classList.contains("is-empty")).length,
    text(armourLine) + " vs " + boxes.filter((b) => !b.classList.contains("is-empty")).length + " filled");
  expect("the line does not name the suit or say None",
    !/Armour|None|\bARM\b/i.test(text(armourLine)), text(armourLine));

  // The lanes are four boxes of one size whatever is in them: a grenade photo is
  // tall and a lane that also names the swung weapon carries an extra line, and
  // either one must not make its box taller than the others.
  expect("the four weapon rows share the column beside the figure",
    /\.rf-gear\{display:flex;flex-direction:column/.test(fightCss) &&
      /\.rf-gearbox\.rf-wrow\{[^}]*flex:1 1 0/.test(fightCss),
    (fightCss.match(/\.rf-gear\{[^}]*\}/) || ["missing"])[0]);
  expect("a picture on a row is capped, so it cannot size the row",
    /\.rf-wart svg[^{}]*\{[^}]*max-width:38px/.test(fightCss),
    (fightCss.match(/\.rf-wart svg[^}]*\}/) || ["missing"])[0]);
  expect("the body and the rows sit in the board, above the gear strip",
    !!$(".rf-side.is-me .rf-board") &&
      $(".rf-side.is-me .rf-body").children[0] === $(".rf-side.is-me .rf-board") &&
      $(".rf-side.is-me .rf-board").contains($(".rf-side.is-me .rf-gear")),
    $(".rf-side.is-me .rf-body").children[0].className);
  const rows = $$(".rf-side.is-me .rf-gear > .rf-gearbox");
  expect("four weapon rows, one per lane", rows.length === 4, rows.length + " rows");
  expect("the rows are labelled the way the reference labels them",
    $$(".rf-side.is-me .rf-gear .rf-wlabel").map(text).join("|") === "PRIMARY|SECONDARY|MELEE|TEMP",
    $$(".rf-side.is-me .rf-gear .rf-wlabel").map(text).join("|"));
  // The name is the one thing on a row that must never be cut: every weapon
  // name in the four rows fits its own line at both widths.
  expect("no weapon name is clipped by its row",
    $$(".rf-side.is-me .rf-gear .rf-wname").every((n) => n.scrollWidth <= n.clientWidth + 1),
    $$(".rf-side.is-me .rf-gear .rf-wname").map((n) => text(n) + " " + n.scrollWidth + "/" + n.clientWidth).join(", "));
  // Issue #30: the piece replaces the shop weapon in its lane, so a card whose
  // three lanes all wear a piece has no hand row - and the rule that marks the
  // one lane a shop-only loadout holds is still shipped.
  expect("the red bar rule is still shipped for a shop-only lane",
    /\.rf-gearbox\.rf-wrow\.is-hand\{[^}]*box-shadow:inset 4px 0 0 #d14a33/.test(fightCss) &&
      rows.filter((b) => b.classList.contains("is-hand")).length === 0,
    rows.filter((b) => b.classList.contains("is-hand")).length + " equipped");
  expect("no row prints a damage or accuracy number",
    rows.every((b) => !/\b(ARM|DMG|ACC)\b\s*\d/.test(text(b))),
    rows.map((b) => text(b)).join(" / "));
  expect("the target gets the same six slots, all of them empty",
    $$(".rf-side.is-them .rf-armour-set > .rf-kslot").length === 6 &&
      $$(".rf-side.is-them .rf-armour-set > .rf-kslot.is-empty").length === 6,
    $$(".rf-side.is-them .rf-armour-set > .rf-kslot").length + " slots");
  // Issue #21: each half draws the body from the page's own figure module.
  expect("both halves draw a body from RiftFigure",
    !!w.RiftFigure && typeof w.RiftFigure.create === "function" &&
      $$(".rf-side .rf-fig > svg.rff").length === 2,
    $$(".rf-side .rf-fig > svg.rff").length + " bodies");
  expect("the body carries the seven zones a swing can find",
    (w.RiftFigure.zones || []).join("|") === "head|chest|stomach|armL|armR|legL|legR",
    (w.RiftFigure.zones || []).join("|"));
  expect("a hit glows inside the body's own outline, not as a rectangle",
    !!$(".rf-side.is-me .rf-fig .rff-glow[clip-path]"));

  // The reference has no footer: the two halves fill the page. Everything that
  // is not a fighter - the log and the one button that starts or ends it - sits
  // under them, full width, in that order.
  const sheet = $("#rift-fight-style").textContent;
  // A stylesheet with one unclosed brace silently swallows every rule after it,
  // which is how the six boxes once stacked one per row. Count the braces.
  expect("the fight stylesheet is balanced",
    (sheet.match(/{/g) || []).length === (sheet.match(/}/g) || []).length,
    (sheet.match(/{/g) || []).length + " open, " + (sheet.match(/}/g) || []).length + " close");
  expect("and the chip bar is clipped by its own track, not the page",
    /\.rf-track\{[^}]*position:relative/.test(sheet), (sheet.match(/\.rf-track\{[^}]*\}/) || ["missing"])[0]);
  // Issue #28: six slots across at every width, as the approved sheet has them.
  expect("the gear strip is the six-slot grid at both widths",
    /\.rf-armour-set\.rf-kit\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\);?\}/.test(sheet) &&
      /\.rf-armour-set\.rf-kit\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\);?\}/.test(
        (sheet.match(/@media \(max-width:1023px\)\{[\s\S]*$/) || [""])[0]),
    (sheet.match(/\.rf-armour-set\.rf-kit\{[^}]*\}/g) || ["missing"]).join(" | "));
  expect("the action box sits directly under the duel",
    !!$(".rf-shell > .rf-duel") && !!$(".rf-shell > .rf-foot") &&
      $(".rf-shell > .rf-duel").nextElementSibling === $(".rf-shell > .rf-foot"),
    "duel then foot");
  expect("the log comes before the call",
    $(".rf-foot").children[0] === $(".rf-foot .rf-log") &&
      $(".rf-foot").children[1] === $(".rf-foot .rf-call"),
    "log then call");
  expect("the two halves are the same width as each other, with the VS between",
    /\.rf-duel\{display:grid;grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/.test(sheet) &&
      !!$(".rf-duel > .rf-vsbar"),
    (sheet.match(/\.rf-duel\{[^}]*\}/) || ["missing"])[0]);
  expect("the phone stacks the halves and draws the VS as a dashed rule",
    /\.rf-vsbar span::before[^{}]*\{[^}]*border-top:1px dashed/.test(sheet) &&
      /\.rf-duel\{grid-template-columns:minmax\(0,1fr\);/.test(sheet),
    (sheet.match(/\.rf-vsbar span::before[^}]*\}/) || ["missing"])[0]);
  expect("the bar carries the city mark, the round and a running clock",
    /RIFT CITY/.test(text($(".rf-brand"))) && /^ROUND \d\d/.test(text($(".rf-round b"))) &&
      !!$(".rf-head .rf-clock b"),
    text($(".rf-brand")) + " / " + text($(".rf-round")));

  // Cold grenade: two bought, in the bag, still not on the strip.
  const cold = await ask("buy", { id: "smoke", qty: 2, shop: "Night Pharmacy" });
  expect("Night Pharmacy stocks the smoke grenade", !cold.error, cold.error || "");
  expect("a carried grenade stays out of the temporary box",
    st().player.smoke === 0 && /Empty/.test(text($$(".rf-side.is-me .rf-gear > .rf-gearbox")[3])),
    "smoke " + st().player.smoke);
  expect("and it draws nothing there yet",
    !$$(".rf-side.is-me .rf-gear > .rf-gearbox")[3].querySelector(".rf-gearbox-art svg"),
    "empty temp slot");
  expect("only the Items page can arm it", !$('[data-rf="smoke"]'));

  const used = await ask("useItem", { id: "smoke" });
  expect("using it loads one throw of cover", !used.error && st().player.smoke === 1,
    used.error || "smoke " + st().player.smoke);

  // One temp item at a time: a second grenade cannot be popped over a loaded one.
  const again = await ask("useItem", { id: "smoke" });
  expect("a second temp item is refused while one is loaded",
    !!again.error && /already loaded/.test(again.error) && st().player.smoke === 1,
    again.error || "smoke " + st().player.smoke);
  expect("and the spare grenade stays in the bag",
    (st().player.inventory.find((i) => i.id === "smoke") || {}).qty === 1,
    ((st().player.inventory.find((i) => i.id === "smoke") || {}).qty || 0) + " left");

  // The Items page locks its own Use button while the slot is full.
  const toItems = async () => {
    if ($(".rf-x")) { click($(".rf-x")); await wait(140); }
    w.dispatchEvent(new w.Event("visibilitychange"));
    await wait(320);
    click(navItem("Items"));
    await wait(400);
  };
  const smokeRow = () => $$(".row").find((r) => /Smoke Grenade/.test(text(r)));
  const smokeBtn = () => {
    const row = smokeRow();
    return row && Array.from(row.querySelectorAll("button")).find((b) => /^(Use|Take)$/.test(text(b)));
  };
  await toItems();
  expect("the Items page lists the grenade", !!smokeRow(), smokeRow() ? text(smokeRow()).slice(0, 60) : "no row");
  expect("its Use button is locked while the temp slot is full",
    !!smokeBtn() && smokeBtn().disabled,
    smokeBtn() ? text(smokeBtn()) + (smokeBtn().disabled ? " (disabled)" : " (live)") : "no button");
  if (smokeBtn()) { click(smokeBtn()); await wait(200); }
  expect("and pressing it loads nothing extra", st().player.smoke === 1, "smoke " + st().player.smoke);

  await street();
  // Open on a target who is actually on the street: a hospitalised row opens a
  // blocked screen, and a blocked screen cannot show a fight.
  const openTarget = st().rivals.find((r) => r.status === "ok");
  const openRow = openTarget && $$(".row").find((r) => text(r).indexOf(openTarget.name) !== -1);
  if (openRow) click(openRow);
  await wait(250);
  // The list re-renders under the click, so give the screen a couple of tries.
  let openTries = 0;
  while (!$(".rf-backdrop") && openTries++ < 3) {
    const retry = st().rivals.find((r) => r.status === "ok");
    const retryRow = retry && $$(".row").find((r) => text(r).indexOf(retry.name) !== -1);
    if (retryRow) click(retryRow);
    await wait(300);
  }
  const temp = $$(".rf-side.is-me .rf-gear > .rf-gearbox")[3];
  expect("the temp row now reads Smoke Grenade",
    /Smoke Grenade/.test(text(temp)), text(temp));
  // Nothing is burning yet, so there is no badge over the fight and no clock
  // counting down to a time limit: the smoke's own timer is the only one.
  expect("no badge sits over the fight before a grenade is thrown",
    !$(".rf-smoke"), $(".rf-smoke") ? text($(".rf-smoke")) : "none");
  // Issue #21: the bar carries a clock that runs with the fight, not a ten
  // minute limit counting down.
  expect("and the clock on the bar starts at nothing",
    !!$(".rf-clock") && /^0:0\d/.test(text($(".rf-clock b"))) &&
      !/\b10:00\b/.test(text($(".rf-head"))), text($(".rf-clock")));

  // A temp item is a trade, and the trade is printed where it lands: green on
  // the stat it gives you, red on the stat it takes off them.
  const effCell = (side, key) => $('.rf-side.is-' + side + ' .rf-stat[data-stat="' + key + '"] .rf-eff');
  // Carrying the grenade is not using it: until it is thrown every stat box holds
  // one figure and one percentage, and that percentage is only the suit's.
  const gearSpeed = Math.round((w.__rift.mercenary.bonus().speed || 0) * 100);
  expect("a loaded grenade adds no percentage to the boxes",
    (gearSpeed ? text(effCell("me", "speed")) === "+" + gearSpeed + "%" : !effCell("me", "speed")) &&
      !effCell("them", "dexterity") &&
      !$(".rf-side.is-me .rf-eff-note") && !$(".rf-side.is-them .rf-eff-note"),
    text(effCell("me", "speed")) + " / " +
      (effCell("them", "dexterity") ? text(effCell("them", "dexterity")) : "clean"));
  // One mark per stat, not one for the suit and one for the item.
  expect("each stat box carries a single percentage",
    $$(".rf-side.is-me .rf-stat").every((el) => el.querySelectorAll("i").length <= 1),
    $$(".rf-side.is-me .rf-stat").map((el) => el.querySelectorAll("i").length).join(","));
  const tempPic = $('.rf-side.is-me .rf-gear > .rf-gearbox[data-lane="temp"] img');
  expect("the temp box shows the grenade itself, not a drawing",
    !!tempPic && /smoke-grenade\.png$/.test(tempPic.getAttribute("src") || ""),
    tempPic ? tempPic.getAttribute("src") : "no picture");

  // The fight is played by hand now, so the smoke is thrown by clicking the temp
  // box: that spends the loaded item and covers the swings that follow. Fixing
  // the dice makes the exchange repeatable: both sides land every swing.
  const barOf = (side) => {
    const n = $('.rf-side.is-' + side + ' [data-rf="hp"] b');
    if (!n) return NaN;
    return Number(text(n).split("/")[0]);
  };
  expect("both cards carry a life bar the fight can move",
    barOf("me") > 0 && barOf("them") > 0, barOf("me") + " vs " + barOf("them"));
  const startTotal = barOf("me") + barOf("them");
  const fightBtn = () => $('.rf-shell [data-rf="fight"]');
  const liveLane = (lane) => $('.rf-side.is-me .rf-gear > .rf-gearbox[data-lane="' + lane + '"].is-live');
  if (fightBtn() && !fightBtn().disabled) {
    const realRandom = w.Math.random;
    // Fixed dice for a repeatable exchange: 0.25 lands every swing on both sides
    // without rolling the 12% critical, so neither fighter can be dropped by one
    // lucky blow and the bars have several rounds to fall through.
    w.Math.random = () => 0.25;
    click(fightBtn());
    await wait(600);
    // Issue #21: the temp row is not a lane to equip, so it is not live; the
    // throw moved to its own button in the call box.
    expect("the temp row is not a lane you can equip", !liveLane("temp"),
      $$(".rf-side.is-me .rf-gear > .rf-gearbox.is-live").map((b) => b.getAttribute("data-lane")).join(","));
    const throwBtn = () => $('.rf-call [data-rf="throw"]');
    expect("a loaded grenade gets its own throw button", !!throwBtn() && !throwBtn().hidden,
      throwBtn() ? text(throwBtn()) : "no button");
    click(throwBtn());
    await wait(500);
    expect("throwing spends the loaded grenade", st().player.smoke === 0, "smoke " + st().player.smoke);
    expect("the throw is the turn in the log", /pull the pin/.test(text($(".rf-rows"))),
      text($(".rf-rows")).slice(0, 90));
    expect("and the cover counts down in seconds on the screen",
      /1[0-5]s/.test(text($(".rf-smoke") || w.document.createElement("b"))), text($(".rf-smoke")));
    expect("the grenade's box is empty once it has been thrown",
      ($$(".rf-side.is-me .rf-gear > .rf-gearbox")[3] || w.document.createElement("div")).classList.contains("is-empty") &&
        /Empty/.test(text($$(".rf-side.is-me .rf-gear > .rf-gearbox")[3])),
      text($$(".rf-side.is-me .rf-gear > .rf-gearbox")[3]));
    // It is only once thrown that the trade appears: green on the speed you
    // gained, red on the dexterity they lost, not a round before.
    // The suit's share and the grenade's share add up in the same box: one
    // figure, one percentage, and the figure is the speed the dice now use.
    const combinedSpeed = gearSpeed + 10;
    const spdCell = $('.rf-side.is-me .rf-stat[data-stat="speed"]');
    expect("the thrown grenade adds its share to the suit's, in one percentage",
      !!effCell("me", "speed") && text(effCell("me", "speed")) === "+" + combinedSpeed + "%" &&
        effCell("me", "speed").classList.contains("is-up") && spdCell.querySelectorAll("i").length === 1,
      effCell("me", "speed") ? text(effCell("me", "speed")) + " from suit +" + gearSpeed + "%" : "no marker");
    expect("and the figure beside it moves by the whole percentage",
      Number(text(spdCell.querySelector("span"))) ===
        Math.round((Number(spdCell.getAttribute("data-base")) || 0) * (1 + combinedSpeed / 100)),
      text(spdCell.querySelector("span")) + " on a base of " + spdCell.getAttribute("data-base"));
    expect("power is the four figures added up, buffed ones included",
      Number(text($('.rf-side.is-me .rf-stat [data-power="1"]'))) ===
        ["strength", "defense", "speed", "dexterity"]
          .map((k) => Number(text($('.rf-side.is-me .rf-stat[data-stat="' + k + '"] span'))))
          .reduce((a, b) => a + b, 0),
      text($('.rf-side.is-me .rf-stat [data-power="1"]')));
    expect("and the dexterity it took off the target shows red on their card",
      !!effCell("them", "dexterity") && /-10%/.test(text(effCell("them", "dexterity"))) &&
        effCell("them", "dexterity").classList.contains("is-down"),
      effCell("them", "dexterity") ? text(effCell("them", "dexterity")) : "no marker");
    expect("both stats boxes name the buff behind the numbers",
      /Smoke cover/.test(text($(".rf-side.is-me .rf-eff-note") || w.document.createElement("p"))) &&
        /Smoke cover/.test(text($(".rf-side.is-them .rf-eff-note") || w.document.createElement("p"))),
      text($(".rf-side.is-me .rf-eff-note") || w.document.createElement("p")));
    // The block under the lanes is why a chip on one card costs nothing on the
    // other: both cards carry the same slots, and the cover note is written
    // inside the block whose height the two cards are made to share.
    expect("the cover note sits inside the block the cards share a height for",
      !!$(".rf-side.is-me .rf-info > .rf-eff-note") && !!$(".rf-side.is-them .rf-info > .rf-eff-note"),
      !!$(".rf-side.is-me .rf-info > .rf-eff-note") + " / " + !!$(".rf-side.is-them .rf-info > .rf-eff-note"));
    expect("and both cards carry that block, and a banner slot, whether or not they use it",
      $$(".rf-side > .rf-info > .rf-stats").length === 2 && $$(".rf-side > .rf-alert").length === 2,
      $$(".rf-info").length + " info, " + $$(".rf-alert").length + " alert");

    let mid = null, guard = 0;
    while (!$(".rf-outcome") && guard < 80) {
      const pick = $(".rf-side.is-me .rf-gear > .rf-gearbox.is-live");
      if (!pick) { await wait(120); guard++; continue; }
      click(pick);
      guard++;
      await wait(240);
      if (!mid) mid = { me: barOf("me"), them: barOf("them") };
    }
    w.Math.random = realRandom;

    expect("the bars fall while the fight is still running",
      !!mid && mid.me + mid.them < startTotal,
      "start " + startTotal + " -> mid " + (mid ? mid.me + mid.them : "none"));
    expect("the life bar ends where the fight left it",
      Math.abs(barOf("me") - Math.round(st().player.life)) <= 1,
      barOf("me") + " on the bar vs " + Math.round(st().player.life) + " in the state");
    expect("and the target's bar ends on its own life",
      barOf("them") >= 0 && barOf("them") < startTotal, "them " + barOf("them"));
    // The temp share may not outlive the cover it describes: once the badge in
    // the middle is gone, the boxes fall back to the suit's percentage alone,
    // which is the only share that was ever permanent.
    const gearNow = Math.round((w.__rift.mercenary.bonus().speed || 0) * 100);
    const coverUp = !!$(".rf-smoke");
    expect("the temp share never outlives the cover it describes",
      coverUp
        ? Number(text(effCell("me", "speed")).replace(/[^\d-]/g, "")) > gearNow &&
          Number(text(effCell("them", "dexterity")).replace(/[^\d-]/g, "")) < 0
        : (gearNow ? text(effCell("me", "speed")) === "+" + gearNow + "%" : !effCell("me", "speed")) &&
          !effCell("them", "dexterity"),
      (coverUp ? "cover up" : "no cover badge") + ": mine " +
        (effCell("me", "speed") ? text(effCell("me", "speed")) : "none") + ", theirs " +
        (effCell("them", "dexterity") ? text(effCell("them", "dexterity")) : "none") +
        ", suit " + gearNow + "%");
  }

  // The next fight gets nothing: the cover was thrown into the last one.
  await street();
  const healthy = st().rivals.find((x) => x.status === "ok");
  if (healthy) {
    const fought = await ask("attack", { targetId: healthy.id });
    const res = (fought && fought.result) || {};
    expect("a spent temp item is not carried to the next fight", st().player.smoke === 0,
      "smoke " + st().player.smoke);
    expect("and its line is absent from the log",
      !(res.log || []).some((l) => /Smoke blooms/.test(l)), (res.log || []).slice(0, 2).join(" | "));
    expect("every line carries the life totals it left behind",
      Array.isArray(res.hp) && res.hp.length === (res.log || []).length,
      (res.hp || []).length + " snapshots for " + (res.log || []).length + " lines");
    const trace = res.hp || [];
    const steady = trace.every((p, i) => i === 0 ||
      (p.you <= trace[i - 1].you && p.them <= trace[i - 1].them));
    expect("life in the trace only ever falls", steady,
      trace.length ? "ends " + trace[trace.length - 1].you + "/" + trace[trace.length - 1].them : "no trace");

    // With the slot empty again the Items page button works.
    await toItems();
    expect("the Use button unlocks once the slot is empty",
      !!smokeBtn() && !smokeBtn().disabled,
      smokeBtn() ? text(smokeBtn()) + (smokeBtn().disabled ? " (disabled)" : " (live)") : "no button");
  }

  // ---- the turn engine itself, straight through the action layer ----
  await street();
  const fresh = () => st().rivals.find((r) => r.status === "ok" || r.status === undefined);
  const live = fresh();
  if (live) {
    // Pinned dice here too: a single critical on the reply can end the fight in
    // round one, which tells us nothing about a round being a swing and a reply.
    const realRandom = w.Math.random;
    w.Math.random = () => 0.25;
    const energyAtStart = st().player.energy;
    const opened = await ask("fightStart", { targetId: live.id });
    const fight0 = opened.result || {};
    expect("starting a fight spends the attack once and opens round zero",
      !opened.error && st().player.energy <= energyAtStart - 9 && fight0.round === 0 && fight0.rivalId === live.id,
      opened.error || "energy " + energyAtStart + " -> " + st().player.energy);
    expect("it opens on your turn with the lanes that can swing",
      Array.isArray(fight0.lanes) && fight0.lanes.some((l) => l.ready && !l.throw) &&
        !fight0.over && fight0.result === null,
      (fight0.lanes || []).map((l) => l.lane + (l.ready ? "+" : "-")).join(","));
    expect("the opening line arrives with both fighters at full life",
      (fight0.lines || []).length === 1 && fight0.trace && fight0.trace[0].them === fight0.theirMaxHp,
      (fight0.lines || []).join(" | "));

    const cold = (fight0.lanes || []).find((l) => !l.ready);
    if (cold) {
      const emptyLane = await ask("fightTurn", { lane: cold.lane });
      expect("an empty lane cannot be swung", !!emptyLane.error && /empty/i.test(emptyLane.error),
        emptyLane.error || "no error on " + cold.lane);
    }

    const first = (fight0.lanes || []).find((l) => l.ready && !l.throw);
    const one = await ask("fightTurn", { lane: first.lane });
    const turn1 = one.result || {};
    expect("one round is your swing and their reply",
      turn1.round === 1 && (turn1.lines || []).length === 2, (turn1.lines || []).join(" | "));
    expect("the log names the weapon in the lane you picked",
      (turn1.lines || [])[0].indexOf(first.name) !== -1, (turn1.lines || [])[0]);
    expect("every line carries the life totals behind it",
      (turn1.trace || []).length === (turn1.lines || []).length, (turn1.trace || []).length + " snapshots");

    // The first round can already be the last one - a strong swing on a weak
    // target settles it - so it starts as the answer and the walk only goes on
    // while the fight is still running.
    let final = turn1, guard = 0;
    while (guard++ < 40 && !final.over) {
      const next = (final.lanes || []).find((l) => l.ready && !l.throw);
      if (!next) break;
      const step = await ask("fightTurn", { lane: next.lane });
      if (step.error) break;
      final = step.result;
    }
    w.Math.random = realRandom;
    expect("the fight settles when somebody goes down",
      !!final && final.over === true && !!final.result && typeof final.result.win === "boolean",
      final ? "round " + final.round + " win " + (final.result && final.result.win) : "never ended");
    expect("and the settled fight says so in the log",
      !!final && /^You win|puts you down|breaks for the crowd/.test((final.lines || [])[(final.lines || []).length - 1] || ""),
      final ? (final.lines || []).slice(-1)[0] : "");
  }

  // The temp lane is a lane: it throws what is loaded, spends the turn, and the
  // cover then counts down on your swings.
  // A lost fight leaves you in a bed, so clear it before the next one.
  await street();
  const loaded = await ask("useItem", { id: "smoke" });
  const second = fresh();
  if (!loaded.error && second) {
    const openedTwo = await ask("fightStart", { targetId: second.id });
    expect("the loaded grenade is a lane you can throw", !openedTwo.error &&
      ((openedTwo.result || {}).lanes || []).some((l) => l.lane === "temp" && l.ready),
      openedTwo.error || "no temp lane");
    expect("holding it changes no numbers on the opening round",
      !((openedTwo.result || {}).effects || {}).me ||
        !(((openedTwo.result || {}).effects || {}).me || {}).speed,
      JSON.stringify((openedTwo.result || {}).effects || {}));
    const threw = await ask("fightTurn", { lane: "temp" });
    const view = threw.result || {};
    // The grenade buys fifteen seconds, not five swings: the cover is a deadline
    // the fight reads off the clock, so a swing does not spend it.
    expect("throwing the temp item buys fifteen seconds of cover",
      view.cover === 15 && view.coverMs === 15000 && st().player.smoke === 0,
      "cover " + view.cover + "ms " + view.coverMs + " smoke " + st().player.smoke);
    expect("the throw is the turn, not a free swing",
      /pull the pin/.test((view.lines || [])[0] || ""), (view.lines || [])[0]);
    expect("the temp box is empty once it has been thrown",
      !(view.lanes || []).some((l) => l.lane === "temp" && l.ready),
      (view.lanes || []).map((l) => l.lane + (l.ready ? "+" : "-")).join(","));
    expect("the thrown trade rides on the round it arrives in",
      ((view.effects || {}).me || {}).speed === 0.1 && ((view.effects || {}).them || {}).dexterity === -0.1,
      JSON.stringify(view.effects || {}));
    const swing = ((view.lanes || []).find((l) => l.ready && !l.throw));
    if (swing) {
      const covered = await ask("fightTurn", { lane: swing.lane });
      expect("a swing does not spend the cover, the clock does",
        (covered.result || {}).cover > 0 && (covered.result || {}).cover <= 15,
        "cover " + ((covered.result || {}).cover));
      expect("the trade is still on the numbers while the cover holds",
        ((covered.result || {}).effects || {}).me && ((covered.result.effects.me || {}).speed === 0.1),
        JSON.stringify((covered.result || {}).effects || {}));

      // Run the clock past the fifteen seconds: the trade has to come off the
      // numbers the moment the deadline passes, with no swing in between.
      const realNow = w.Date.now;
      w.Date.now = () => realNow() + 16000;
      const after = await ask("fightTurn", { lane: swing.lane });
      w.Date.now = realNow;
      expect("fifteen seconds later the cover is gone from the fight",
        !after.error && (after.result || {}).cover === 0,
        after.error || "cover " + ((after.result || {}).cover));
      expect("and the trade comes off both cards with it",
        !((((after.result || {}).effects || {}).me || {}).speed) &&
          !((((after.result || {}).effects || {}).them || {}).dexterity),
        JSON.stringify((after.result || {}).effects || {}));
      expect("a crit that landed leaves its damage on the strip that owns it",
        typeof (after.result || {}).critDmg === "number" && typeof (after.result || {}).theirCritDmg === "number",
        "damage " + (after.result || {}).critDmg + " / " + (after.result || {}).theirCritDmg);
    }
  }

  // ---- both life bars come off the same recipe ----
  // The street sizes a fighter off the weight in its four battle stats, so the
  // player's own ceiling has to carry that weight too. Built from level alone it
  // never moved as you trained, and a trained street walked all over it.
  await street();
  const ceiling = async (perStat) => {
    const p = st().player;
    p.hospitalUntil = 0; p.jailUntil = 0; p.energy = 1000; p.life = 1e9;
    p.battle = { strength: perStat, defense: perStat, speed: perStat, dexterity: perStat };
    st().rivals = [];
    st().targetsAt = 0;
    await ask("refresh");
    const target = st().rivals.find((r) => r.status === "ok");
    const view = w.__rift.fight.preview(target.id);
    return { mine: view.me.maxHp, theirs: view.them.maxHp };
  };
  const light = await ceiling(100);
  const heavy = await ceiling(600);
  const grown = heavy.mine - light.mine;
  expect("training raises your own life ceiling, not only the street's",
    grown > 0 && Math.abs(grown - 1000) <= 12,
    "max life " + light.mine + " -> " + heavy.mine + " for +2,000 stat points");
  const ratio = heavy.theirs / heavy.mine;
  expect("a trained body's bar is in the same class as the target's",
    ratio > 0.7 && ratio < 1.4,
    "yours " + heavy.mine + " vs theirs " + heavy.theirs + " (" + ratio.toFixed(2) + "x)");
  if ($(".rf-x")) { click($(".rf-x")); await wait(160); }

  // ---- Flee is a roll, not a door ----
  // The button used to just shut the screen, so the cheap way out of a lost fight
  // was to leave one. Walking away now goes through the fight's own dice: a good
  // roll gets you clear with nothing won, a bad one leaves your back to a target
  // who can finish the fight you were trying to escape.
  const dice = (vals) => {
    const real = w.Math.random;
    let i = 0;
    w.Math.random = () => (i < vals.length ? vals[i++] : vals[vals.length - 1]);
    return () => { w.Math.random = real; };
  };
  const ready = async () => {
    const p = st().player;
    p.energy = 1000; p.hospitalUntil = 0; p.jailUntil = 0;
    st().rivals = []; st().targetsAt = 0;
    await ask("refresh");
    const foe = st().rivals.find((r) => r.status === "ok");
    // A full bar of the size the fight would use, so the flee rolls are read
    // against the same life the screen would show.
    if (foe) {
      const view = w.__rift.fight.preview(foe.id);
      if (view && view.me) p.life = view.me.maxHp;
    }
    await street();
    return foe;
  };

  let foe = await ready();
  expect("the street offers someone to walk out on", !!foe, foe ? foe.name : "none");
  let unpin = dice([0]);          // every roll lands under the odds
  let opened2 = await ask("fightStart", { targetId: foe.id });
  unpin();
  expect("a fight opens for the flee test", !opened2.error && opened2.result && !opened2.result.over,
    opened2.error || "round " + ((opened2.result || {}).round));
  const hpAtStart = (opened2.result || {}).hp;
  const attacksAtStart = st().player.stats.attacks;
  const cashAtStart = st().player.cash;

  unpin = dice([0]);
  const ran = await ask("fightFlee", {});
  unpin();
  const ranView = ran.result || {}, ranOut = ranView.result || {};
  expect("a good roll gets you out of the fight", !ran.error && ranView.over === true && ranOut.fled === true,
    ran.error || JSON.stringify(ranOut).slice(0, 70));
  expect("walking out is not a win and wins you nothing",
    ranOut.win === false && !ranOut.cash && !ranOut.xp, "win " + ranOut.win + " cash " + ranOut.cash + " xp " + ranOut.xp);
  expect("and it costs no life", ranView.hp === hpAtStart, hpAtStart + " -> " + ranView.hp);
  expect("the target is left standing on the street",
    foe.status === "ok" && !(st().player.hospitalUntil > now()),
    "target " + foe.status + ", hospital " + (st().player.hospitalUntil > now()));
  expect("the attack is still spent, so fleeing is not free",
    st().player.stats.attacks === attacksAtStart && st().player.cash === cashAtStart,
    "attacks " + st().player.stats.attacks + ", cash " + st().player.cash);
  expect("the log says you got clear", /lose /.test((ranView.lines || []).join(" | ")),
    (ranView.lines || []).join(" | "));

  // The other side of the same roll: they read the break and swing into your back.
  foe = await ready();
  unpin = dice([0.99, 0]);        // the break fails, then their hit lands
  opened2 = await ask("fightStart", { targetId: foe.id });
  unpin();
  const lifeBeforeFlee = (opened2.result || {}).hp;
  unpin = dice([0.99, 0]);
  const broke = await ask("fightFlee", {});
  unpin();
  const failedView = broke.result || {};
  expect("a bad roll does not get you out", !broke.error && !failedView.over,
    broke.error || "over " + failedView.over);
  expect("the log admits they read the break", /reads it/.test((failedView.lines || []).join(" | ")),
    (failedView.lines || []).join(" | "));
  expect("a failed break costs you a hit", failedView.hp < lifeBeforeFlee,
    lifeBeforeFlee + " -> " + failedView.hp);
  expect("the attempt still spends the round", failedView.round === 1, "round " + failedView.round);
  expect("and it is still your turn afterwards",
    (failedView.lanes || []).some((l) => l.ready && !l.throw),
    (failedView.lanes || []).map((l) => l.lane + (l.ready ? "+" : "-")).join(","));

  // Keep pressing it with the dice against you and the swings add up: a fight you
  // tried to leave becomes a fight you lost, which is the point of the roll.
  let lastFlee = failedView, tries = 0;
  while (!lastFlee.over && tries++ < 40) {
    const pin = dice([0.99, 0]);   // the break fails and their hit lands, every time
    const step = await ask("fightFlee", {});
    pin();
    if (step.error) break;
    lastFlee = step.result || {};
  }
  expect("trying again and again can end in a loss", lastFlee.over === true && !!lastFlee.result &&
    lastFlee.result.win === false && lastFlee.result.fled === undefined,
    lastFlee.result ? JSON.stringify(lastFlee.result).slice(0, 70) : "never ended after " + tries);
  expect("and a flee gone wrong can put you in a bed",
    st().player.hospitalUntil > now(), "hospital " + (st().player.hospitalUntil > now()));

  // The screen's own button: it must send the roll, not close the overlay.
  const lastOne = await ready();
  const rowLast = lastOne && $$(".row").find((r) => text(r).indexOf(lastOne.name) !== -1);
  if (rowLast) click(rowLast);
  await wait(250);
  const openLive = $('.rf-shell [data-rf="fight"]');
  if (openLive && !openLive.disabled) {
    click(openLive);
    await wait(600);
    expect("the live button is a Flee that no longer closes the screen",
      !!$('.rf-shell [data-rf="flee"]') && text($('.rf-shell [data-rf="flee"]')) === "Flee" && !!$(".rf-backdrop"),
      text($('.rf-shell [data-rf="flee"]')));
    const real = w.Math.random;
    w.Math.random = () => 0;
    click($('.rf-shell [data-rf="flee"]'));
    await wait(900);
    w.Math.random = real;
    const boxed = $(".rf-outcome");
    expect("pressing Flee plays the roll and can walk you out", !!boxed && /ESCAPED/.test(text(boxed)),
      text(boxed || w.document.createElement("div")).slice(0, 70));
    expect("the screen stays open with a Close after it",
      !!$('.rf-shell [data-rf="close"]'), text($('.rf-shell [data-rf="close"]')));
    if ($('.rf-shell [data-rf="close"]')) { click($('.rf-shell [data-rf="close"]')); await wait(160); }
    expect("Close still shuts it afterwards", !$(".rf-backdrop"));
  }

  // ---- a rival's temp item is aimed at you ----
  // Their side of the table is the mirror of yours: the half that would be yours
  // when you throw it is theirs when they throw it, and the half that lands on
  // the other hand lands on you - in your own box, and in your own dice.
  // A previous block may have left the player in a bed; the smoke test needs
  // them on their feet so the rival gets a reply to throw into.
  st().player.hospitalUntil = 0;
  st().player.jailUntil = 0;
  st().player.energy = 100;
  st().player.life = 5000;
  const oddly = await ready();
  oddly.temp = "smoke";
  // A full bar that a single katana blow cannot empty, so the reply happens.
  oddly.hp = 90000;
  // A trickster opens with the item, so the throw lands on their first turn
  // instead of waiting for the health bar to make the decision for them.
  oddly.style = "tricky";
  const theirBox = () => $('.rf-side.is-them .rf-gear > .rf-gearbox[data-lane="temp"]');
  const rowTheirs = $$(".row").find((r) => text(r).indexOf(oddly.name) !== -1);
  if (rowTheirs) click(rowTheirs);
  await wait(280);
  expect("their temp slot names the item they brought",
    !!theirBox() && /Smoke Grenade/.test(text(theirBox())), text(theirBox()));
  expect("and draws the item itself, not a glyph",
    !!$('.rf-side.is-them .rf-gear > .rf-gearbox[data-lane="temp"] img'),
    theirBox() ? theirBox().innerHTML.slice(0, 60) : "no box");
  const gearDex = Math.round((w.__rift.mercenary.bonus().dexterity || 0) * 100);
  expect("carrying it marks nothing up yet",
    text(effCell("me", "dexterity")) === (gearDex ? (gearDex > 0 ? "+" : "") + gearDex + "%" : "") &&
      !effCell("them", "speed"),
    text(effCell("me", "dexterity")) + " / " +
      (effCell("them", "speed") ? text(effCell("them", "speed")) : "clean"));

  const startTheirs = $('.rf-shell [data-rf="fight"]');
  if (startTheirs && !startTheirs.disabled) {
    const real2 = w.Math.random;
    // The flee roll comes before the throw and reads the target's speed, so a
    // slow target keeps 0.25 above its odds and the turn goes to the throw.
    const saveRivalSpeed = oddly.stats.speed;
    oddly.stats.speed = 1;
    w.Math.random = () => 0.25;
    click(startTheirs);
    await wait(600);
    const myLane = $('.rf-side.is-me .rf-gear > .rf-gearbox.is-live:not([data-lane="temp"])');
    if (myLane) { click(myLane); await wait(900); }
    w.Math.random = real2;
    oddly.stats.speed = saveRivalSpeed;
    expect("they throw it on their first reply instead of swinging",
      /pulls a Smoke Grenade/.test(text($(".rf-rows"))), text($(".rf-rows")).slice(-90));
    expect("their box is empty once the item is thrown", /Empty/.test(text(theirBox())) &&
      theirBox().classList.contains("is-empty"), text(theirBox()));
    const want = gearDex - 10;
    expect("the cut they land on you shows in your own box, on top of the suit's",
      text(effCell("me", "dexterity")) === (want ? (want > 0 ? "+" : "") + want + "%" : ""),
      text(effCell("me", "dexterity")) + " (suit " + gearDex + "%, their smoke -10%)");
    expect("and the speed they bought shows on their card",
      text(effCell("them", "speed")) === "+10%", text(effCell("them", "speed")));
    expect("the line under the boxes names what is in the air",
      /Smoke cover/.test(text($(".rf-side.is-me .rf-eff-note") || w.document.createElement("p"))),
      text($(".rf-side.is-me .rf-eff-note") || w.document.createElement("p")));
    if ($('.rf-shell [data-rf="close"]')) { click($('.rf-shell [data-rf="close"]')); await wait(160); }
  }

  // Straight through the action layer: the trade is in the multipliers, spends
  // itself a swing at a time, and is gone when it has been paid for.
  const belt = await ready();
  belt.temp = "smoke";
  belt.style = "tricky";
  // The trade needs six rounds to burn through, so the rival is made harmless
  // rather than the player made immortal: their side of the table has to play
  // its part, and the fight must not end before the cover does.
  belt.hp = 90000;
  belt.stats.strength = 1;
  belt.stats.speed = 1;
  const opened3 = await ask("fightStart", { targetId: belt.id });
  const live0 = opened3.result || {};
  const firstLane = (live0.lanes || []).find((l) => l.ready && !l.throw);
  const pin = dice([0.25]);
  let view3 = (await ask("fightTurn", { lane: firstLane.lane })).result || {};
  pin();
  expect("an item thrown at you lands on your side of the table",
    view3.effects && view3.effects.me.dexterity === -0.1 && view3.effects.them.speed === 0.1,
    JSON.stringify((view3.effects || {})));
  expect("and it is counted in seconds on their side", view3.theirCover === 15, "their cover " + view3.theirCover);
  // Fifteen seconds, not five of their swings: swinging through it does not
  // spend it, and the clock running out does.
  const pin2 = dice([0.25]);
  const swung = (await ask("fightTurn", { lane: firstLane.lane })).result || {};
  pin2();
  expect("a swing does not spend their cover", swung.theirCover > 0, "their cover " + swung.theirCover);
  const realNow3 = w.Date.now;
  w.Date.now = () => realNow3() + 16000;
  const pin3 = dice([0.25]);
  const spent = (await ask("fightTurn", { lane: firstLane.lane })).result || {};
  pin3();
  w.Date.now = realNow3;
  expect("and it is gone once its fifteen seconds are up",
    spent.theirCover === 0 && !(spent.effects.me.dexterity),
    "their cover " + spent.theirCover + ", my dex " + ((spent.effects || {}).me || {}).dexterity);

  // ---- a rival plays the fight, not just the numbers ----
  // A target used to be a set of stats that swung on cue. They now walk in with
  // a suit, they decide when the thing in their pocket is worth spending, and
  // they decide when the fight is no longer worth the hospital bill - the same
  // decisions you make from the other side of the table.
  const person = await ready();
  person.style = "cautious";
  const theirCard = w.__rift.fight.preview(person.id).them;
  const rowPerson = $$(".row").find((r) => text(r).indexOf(person.name) !== -1);
  if (rowPerson) click(rowPerson);
  await wait(280);
  // The attitude word was only ever read by a group fight that was never built;
  // the board you pick a target on still names it.
  expect("their card gives their level and no attitude word",
    /Lv \d+/.test(text($(".rf-side.is-them .rf-namebar"))) &&
      !/Brawler|Trickster|Cautious/.test(text($(".rf-side.is-them .rf-namebar"))),
    text($(".rf-side.is-them .rf-namebar")));
  expect("and shows the suit they walked in with",
    person.armor ? (!!theirCard.armour && theirCard.armourValue > 0) : (!theirCard.armour && !theirCard.armourValue),
    (theirCard.armour || "none") + " ARM " + theirCard.armourValue);
  // A target walks in wearing nothing, so the count is zero and the six boxes
  // under it are all empty: the strip is a picture of what they are wearing.
  expect("their armour count is zero when they own no armour",
    /(^|\D)0 \/ 6$/.test(text($(".rf-side.is-them .rf-armour"))),
    text($(".rf-side.is-them .rf-armour")));
  expect("their purse stays on the board that lists them",
    !/Carrying|\$/.test(text($(".rf-side.is-them"))), text($(".rf-side.is-them")).slice(0, 120));
  expect("and their six slots are all empty",
    $$(".rf-side.is-them .rf-armour-set > .rf-kslot.is-empty").length === 6,
    $$(".rf-side.is-them .rf-armour-set > .rf-kslot.is-empty").length + " empty");
  if ($(".rf-x")) { click($(".rf-x")); await wait(160); }

  // Losing is a reason to leave. Their break is the same roll yours is, and a
  // good one ends the fight with nothing won and nothing lost.
  const runner = await ready();
  runner.style = "cautious";
  runner.temp = "";
  // Enough health that the fight cannot end before they have a reason to leave,
  // and no teeth, so the rounds are theirs to lose slowly.
  runner.hp = 6000;
  runner.stats.strength = 1;
  runner.stats.speed = 1;
  const opened4 = await ask("fightStart", { targetId: runner.id });
  const lane4 = (opened4.result.lanes || []).find((l) => l.ready && !l.throw);
  let away = null, guard4 = 0;
  const allIn = dice([0]);             // every roll lands: they see the door and take it
  while (guard4++ < 14 && lane4) {
    const step = await ask("fightTurn", { lane: lane4.lane });
    if (step.error) break;
    away = step.result || {};
    if (away.over) break;
  }
  allIn();
  const awayOut = (away && away.result) || {};
  expect("a target who is losing decides to leave",
    !!away && away.over === true && awayOut.escaped === true,
    JSON.stringify(awayOut).slice(0, 80));
  expect("and the log says they broke for the crowd",
    /breaks for the crowd/.test(((away || {}).lines || []).join(" | ")),
    ((away || {}).lines || []).join(" | "));
  expect("running away is not a win and pays you nothing",
    awayOut.win === false && !awayOut.cash && !awayOut.xp && !awayOut.item,
    "win " + awayOut.win + " cash " + awayOut.cash + " xp " + awayOut.xp);
  expect("and nobody ends up in a bed over it",
    !(st().player.hospitalUntil > now()), "hospital " + (st().player.hospitalUntil > now()));

  // The other side of that roll: you read the break and get a free swing at
  // their back, which is exactly the moment the fight can turn.
  const caught = await ready();
  caught.style = "cautious";
  caught.temp = "";
  caught.hp = 9000;
  caught.stats.strength = 1;
  caught.stats.speed = 1;
  const opened5 = await ask("fightStart", { targetId: caught.id });
  const lane5 = (opened5.result.lanes || []).find((l) => l.ready && !l.throw);
  const real5 = w.Math.random;
  const cycle = [0, 0.99, 0.5, 0.99, 0.99, 0.99];   // your swing lands, their break does not
  let ci = 0;
  w.Math.random = () => cycle[ci++ % cycle.length];
  let turn = null, guard5 = 0;
  while (guard5++ < 14 && lane5) {
    const step = await ask("fightTurn", { lane: lane5.lane });
    if (step.error) break;
    turn = step.result || {};
    if (/turns to run/.test((turn.lines || []).join(" | "))) break;
    if (turn.over) break;
  }
  w.Math.random = real5;
  const caughtLog = ((turn || {}).lines || []).join(" | ");
  expect("a target whose break is read is caught turning",
    /turns to run/.test(caughtLog) && /at their back/.test(caughtLog), caughtLog);
  expect("and that free swing is the only thing they give you",
    !(turn || {}).over && ((turn || {}).lanes || []).some((l) => l.ready && !l.throw),
    "over " + ((turn || {}).over) + ", live lanes " +
      ((turn || {}).lanes || []).filter((l) => l.ready && !l.throw).length);

  // ---- the street is a name and what they owe you ----
  // The row used to carry a full stat block and two money figures. What you pick
  // on is who they are and how much of your own cash they are sitting on, so that
  // is all the row keeps.
  await street();
  const streetText = $$(".row").map((r) => text(r)).join(" || ");
  expect("a target row shows no battle stats",
    !/Power |S \d|Sp \d|Dx \d/.test(streetText), streetText.slice(0, 120));
  expect("and does not say what they carry or what they are armed with",
    !/Carrying |Armed:/.test(streetText), streetText.slice(0, 120));

  expect("and the loadout and rules cards are gone from the page",
    !/Your loadout|How fights resolve/.test(w.document.body.textContent),
    "the old cards are still on the page");

  const holdFoe = st().rivals.find((r) => r.status === "ok");
  holdFoe.holds = 4321;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(320);
  const holdRow = $$(".row").find((r) => text(r).indexOf(holdFoe.name) !== -1);
  expect("the money of yours they are holding stays on the row",
    !!holdRow && text(holdRow).indexOf("Holding $4,321 of your cash") !== -1,
    holdRow ? text(holdRow) : "no row");
  const heldStyle = w.document.getElementById("rift-held-style");
  expect("and it is painted in the red badge, not plain text",
    !!$(".rift-holds") && !!heldStyle && /#ff2b2b/i.test(heldStyle.textContent || ""),
    heldStyle ? "badge up" : "no style");
  // The style tag existing is not the same as the row winning the cascade: the
  // app's own `.row-meta span` rule is in play on the real page.
  const heldPaint = $(".rift-holds") ? w.getComputedStyle($(".rift-holds")) : null;
  expect("and the row actually paints it red",
    !!heldPaint && heldPaint.color === "rgb(255, 43, 43)" && heldPaint.fontWeight === "800",
    heldPaint ? heldPaint.color + " / " + heldPaint.fontWeight : "no badge");

  // ---- a target in a bed leaves the street and turns up on the ward ----
  const hurtFoe = st().rivals.find((r) => r.status === "ok");
  hurtFoe.status = "hospital";
  hurtFoe.until = now() + 3 * 60 * 60 * 1000;
  w.dispatchEvent(new w.Event("visibilitychange"));
  // The list redraws on its own schedule, so wait for the row to go rather than
  // reading the screen on one fixed sleep.
  const rowGone = () => $$(".row").every((r) => text(r).indexOf(hurtFoe.name) === -1);
  for (let t = 0; t < 30 && !rowGone(); t++) await wait(100);
  expect("a hospitalised target leaves Fight Club", rowGone(),
    hurtFoe.name + " still on the street");

  click(navItem("Hospital"));
  await wait(420);
  const ward = $("#rift-ward-panel");
  expect("and turns up on the hospital page instead", !!ward, ward ? "panel up" : "no panel");
  expect("with the time they are due out",
    !!ward && text(ward).indexOf(hurtFoe.name) !== -1 && /Out in \dh/.test(text(ward)),
    ward ? text(ward).slice(0, 140) : "no ward");

  // ---- a bed lasts as long as the beating deserves, never a set number ----
  const stayOf = (taken) => w.__rift.hospitalMs(taken);
  const hour = 60 * 60 * 1000;
  expect("a scrap is about an hour, not a fixed stay",
    stayOf(150) >= hour && stayOf(150) < 3 * hour,
    Math.round(stayOf(150) / 60000) + "m for 150");
  expect("more damage means more time in the bed",
    stayOf(150) < stayOf(4000) && stayOf(4000) < stayOf(20000),
    [150, 4000, 20000].map((t) => Math.round(stayOf(t) / 60000) + "m").join(" < "));
  expect("and the worst beating is capped at ten hours",
    stayOf(1e9) === 10 * hour, Math.round(stayOf(1e9) / 60000) + "m");

  st().player.hospitalUntil = 0;
  st().player.jailUntil = 0;
  st().player.life = 300;
  st().player.energy = 100;
  const brute = st().rivals.find((r) => r.status === "ok");
  brute.stats.strength = 1e6;
  brute.stats.speed = 1e6;
  brute.stats.dexterity = 1e6;
  brute.hp = 1e6;
  const lost = await ask("attack", { targetId: brute.id });
  expect("losing puts you in a bed for one to ten hours",
    !!lost.result && lost.result.win === false &&
      lost.result.hospitalMs >= hour && lost.result.hospitalMs <= 10 * hour &&
      st().player.hospitalUntil > now(),
    lost.result ? Math.round(lost.result.hospitalMs / 60000) + "m" : lost.error);

  // ---- no clock over the fight ----
  // A fight used to be called at ten minutes on the bars. It is not any more: it
  // ends when one of you is down, and the only timer on the screen is the smoke.
  await street();
  const noClock = async () => {
    const list = st().rivals.filter((r) => (r.status === "ok" || !r.status) && rowFor(r));
    for (const r of list) {
      click(rowFor(r));
      await wait(260);
      if ($('.rf-shell [data-rf="fight"]')) return r;
      if ($(".rf-x")) { click($(".rf-x")); await wait(140); }
    }
    return null;
  };
  const openFoe = await noClock();
  if (openFoe) {
    expect("the fight screen carries a clock, not a deadline",
      !!$(".rf-clock") && !/\b10:00\b/.test(text($(".rf-head"))), text($(".rf-clock")));
    expect("and nothing can call it on time", /no fight|unknown/i.test(
      (await ask("fightTimeout", {})).error || ""), "the timeout action is gone");
    if ($(".rf-x")) { click($(".rf-x")); await wait(150); }
  }

  // ---- the crit strips on the cards ----
  // Pinned dice: 0.05 rolls the ten percent critical and lands it on the head,
  // so both fighters crit on the same exchange and each strip has a number to
  // count. The target is built to survive it, so the strike is not the last one.
  await street();
  const critFoe = st().rivals.find((r) => r.status === "ok");
  if (critFoe) {
    critFoe.hp = 1e6;
    critFoe.stats = { strength: 1, defense: 1, speed: 1, dexterity: 1 };
    st().player.hospitalUntil = 0;
    st().player.energy = 500;
    st().player.life = 1e9;
    click(rowFor(critFoe));
    await wait(320);
    const startBtn = $('.rf-shell [data-rf="fight"]');
    if (startBtn && !startBtn.disabled) {
      const realRandom3 = w.Math.random;
      w.Math.random = () => 0.05;
      click(startBtn);
      await wait(520);
      const lane = $(".rf-side.is-me .rf-gear > .rf-gearbox.is-live");
      if (lane) click(lane);
      // The log plays its lines one at a time, so read the strips only once both
      // crits have landed on the screen: a fixed wait reads them mid-animation.
      const bothCrits = () => {
        const rows = $$(".rf-rows li").map(text);
        const mine = $('.rf-side.is-me [data-rf="critDmg"]');
        const theirs = $('.rf-side.is-them [data-rf="theirCritDmg"]');
        return rows.filter((t) => /\(critical\)/.test(t) && /^You\b/.test(t)).length > 0 &&
          rows.filter((t) => /\(critical\)/.test(t) && !/^You\b/.test(t)).length > 0 &&
          Number((mine && mine.textContent.match(/(\d+)/) || [])[1] || 0) > 0 &&
          Number((theirs && theirs.textContent.match(/(\d+)/) || [])[1] || 0) > 0;
      };
      for (let cw = 0; cw < 25 && !bothCrits(); cw++) await wait(100);
      w.Math.random = realRandom3;
      const critStrip = (side) => text($('.rf-side.is-' + side + ' [data-rf="' + (side === "me" ? "critDmg" : "theirCritDmg") + '"]'));
      // Every crit the log has on one side, as the damage figures it reports.
      const critLog = (mine) => $$(".rf-log .rf-rows li").map(text)
        .filter((t) => /\(critical\)/.test(t) && (mine ? /^You\b/.test(t) : !/^You\b/.test(t)))
        .map((t) => Number((t.match(/for (\d+)\b/) || [])[1]) || 0)
        .filter((n) => n > 0);
      const mineCrit = critStrip("me");
      const theirCrit = critStrip("them");
      expect("a critical lands and its damage goes in the strip", critLog(true).indexOf(Number(mineCrit)) !== -1,
        mineCrit + " vs log " + critLog(true).join(","));
      expect("the defender's strip takes the damage of theirs", critLog(false).indexOf(Number(theirCrit)) !== -1,
        theirCrit + " vs log " + critLog(false).join(","));
      expect("both strips show the number and nothing else",
        /^\d+$/.test(mineCrit) && /^\d+$/.test(theirCrit) &&
          /^\d+$/.test(text($(".rf-side.is-me .rf-tally"))) &&
          /^\d+$/.test(text($(".rf-side.is-them .rf-tally"))),
        mineCrit + " | " + theirCrit);
      expect("the crit lights the strip it belongs to",
        $('.rf-side.is-me [data-rf="critDmg"]').classList.contains("is-hit"),
        $('.rf-side.is-me [data-rf="critDmg"]').className);
      // A second exchange on the same pinned dice: two crits land on each side,
      // which is where a running total would show itself. The strip has to hold
      // the newer figure alone.
      const realNow4 = w.Date.now;
      w.Date.now = () => realNow4() + 20000;
      w.Math.random = () => 0.05;
      const again = $(".rf-side.is-me .rf-gear > .rf-gearbox.is-live");
      if (again) click(again);
      await wait(520);
      w.Math.random = realRandom3;
      w.Date.now = realNow4;
      const mineLog = critLog(true), theirLog = critLog(false);
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      expect("a second crit on each side replaces the figure instead of adding to it",
        mineLog.length > 1 && theirLog.length > 1 &&
          critStrip("me") === String(mineLog[mineLog.length - 1]) &&
          Number(critStrip("me")) !== sum(mineLog) &&
          critStrip("them") === String(theirLog[theirLog.length - 1]) &&
          Number(critStrip("them")) !== sum(theirLog),
        "mine " + critStrip("me") + " of " + mineLog.join("+") +
          ", theirs " + critStrip("them") + " of " + theirLog.join("+"));
    }
  }

  // ---- the instant scrap crits on the same rule as the card fight ----
  // Pinned below the ten percent mark, both sides crit; pinned just above it,
  // neither does. One shared rule, not a player-only bonus.
  await street();
  const knuckle = st().rivals.find((r) => r.status === "ok");
  if (knuckle) {
    knuckle.hp = 1e6;
    knuckle.stats = { strength: 1, defense: 1, speed: 1, dexterity: 1 };
    st().player.hospitalUntil = 0;
    st().player.life = 1e9;
    st().player.energy = 500;
    const realRandom5 = w.Math.random;
    w.Math.random = () => 0.05;
    const critScrap = await ask("attack", { targetId: knuckle.id });
    w.Math.random = () => 0.11;
    knuckle.status = "ok";
    knuckle.until = 0;
    const plainScrap = await ask("attack", { targetId: knuckle.id });
    w.Math.random = realRandom5;
    const critLines = (critScrap.result && critScrap.result.log) || [];
    const plainLines = (plainScrap.result && plainScrap.result.log) || [];
    expect("a critical lands for you in an instant scrap",
      critLines.some((l) => /^You hit .* \(critical\)\.$/.test(l)),
      critLines.slice(0, 3).join(" | "));
    expect("and one lands for them on the same roll",
      critLines.some((l) => / hits you for \d+ \(critical\)\.$/.test(l)),
      critLines.slice(0, 4).join(" | "));
    expect("above ten percent neither side crits",
      plainLines.length > 0 && !plainLines.some((l) => /\(critical\)/.test(l)),
      plainLines.slice(0, 3).join(" | "));
  }

  console.log(results.join("\n"));
  const failed = results.filter((r) => /^FAIL/.test(r)).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " solo attack checks passed");
  process.exit(failed ? 1 : 0);
})();
