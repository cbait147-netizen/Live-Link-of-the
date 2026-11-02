/* The solo attack screen: Find Targets has to hand the fight to it instead of
   resolving it on the spot, both fighters have to be on it, and the energy may
   only be spent when Solo attack is pressed. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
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
w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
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

  const nameInput = $("#street-name");
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameInput, "Vex Marlow");
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  $("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const navItem = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => text(b) === label);
  click(navItem("Find Targets"));
  await wait(400);

  const attackBtn = $$("button").find((b) => text(b) === "Attack");
  expect("Find Targets lists a target with an Attack button", !!attackBtn, attackBtn ? text(attackBtn) : "none");

  const row = attackBtn && attackBtn.closest(".row");
  const rivals = st().rivals;
  const target = rivals.find((r) => text(row).indexOf(r.name) !== -1);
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
  expect("it shows your weapon slot", /Primary/.test(panel) && /Armour/.test(panel), panel.slice(0, 80));
  expect("it shows the four stats and power", /Str/.test(panel) && /Dex/.test(panel) && /Power/.test(panel));
  expect("the log starts empty", /Nothing thrown yet/.test(panel));
  expect("the energy cost is on the button's panel", /Energy/.test(panel) && panel.indexOf(String(st().player.energy)) !== -1);

  // The app's own result box would mean the fight resolved behind the screen.
  expect("the app's victory box stays shut", !$(".modal-scrim"));

  const solo = $('.rf-shell [data-rf="fight"]');
  expect("Solo attack is offered", !!solo && text(solo) === "Solo attack");
  click(solo);
  await wait(4200);

  expect("the fight happened once", st().player.stats.attacks === attacksBefore + 1,
    "attacks " + st().player.stats.attacks);
  // The tick regenerates energy while the screen is open, so the cost shows as
  // roughly the ten points it charges rather than exactly that.
  expect("energy was spent", st().player.energy <= energyBefore - 9 && st().player.energy > energyBefore - 12,
    energyBefore + " -> " + st().player.energy);
  expect("the log has rows", $$(".rf-rows li").length > 1, $$(".rf-rows li").length + " rows");
  expect("each row carries a time", $$(".rf-rows li time").length > 0);
  expect("the outcome is reported", !!$(".rf-outcome") && /Victory|Defeat/.test(text($(".rf-outcome"))),
    text($(".rf-outcome")).slice(0, 60));
  expect("the button becomes Close", text($('.rf-shell [data-rf="close"][class*="btn"]')) === "Close");

  click($('.rf-shell [data-rf="close"][class*="btn"]'));
  await wait(120);
  expect("Close removes the screen", !$(".rf-backdrop"));

  // A target in hospital cannot be attacked: the screen explains it instead of
  // opening a fight, and no energy moves.
  const hurt = st().rivals.find((r) => r.status !== "ok");
  if (hurt) {
    const rowAgain = $$(".row").find((r) => text(r).indexOf(hurt.name) !== -1);
    click(rowAgain);
    await wait(150);
    const blocked = $(".rf-banner");
    expect("a hospitalised target explains itself", !!blocked && /hospital|jail/i.test(text(blocked)), text(blocked));
    expect("and its fight button is disabled", !!$('.rf-shell [data-rf="fight"]') && $('.rf-shell [data-rf="fight"]').disabled);
    const before = st().player.energy;
    click($('.rf-shell [data-rf="fight"]'));
    await wait(150);
    expect("pressing it anyway spends nothing", st().player.energy === before);
    click($('.rf-x'));
    await wait(80);
  }

  console.log(results.join("\n"));
  const failed = results.filter((r) => /^FAIL/.test(r)).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " solo attack checks passed");
  process.exit(failed ? 1 : 0);
})();
