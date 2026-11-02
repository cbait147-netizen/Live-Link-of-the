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

  // The loadout strip is Torn's four boxes, and the temporary box is a live
  // item: bought cold, popped on the screen, spent one attack at a time.
  const ask = async (action, extra) => (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  })).json();

  let bought = await ask("buy", { id: "smoke", shop: "Bits 'n' Bobs" });
  expect("Bits 'n' Bobs stocks the smoke grenade", !bought.error, bought.error || "");
  expect("the grenade lands in the bag", w.__rift.mercenary.have("smoke") >= 1,
    "have " + w.__rift.mercenary.have("smoke"));

  // A lost fight can leave the player in a bed, and a bed hides the target
  // list, so the strip is read from a clean street.
  st().player.hospitalUntil = 0;
  st().player.jailUntil = 0;
  st().player.energy = 100;
  w.dispatchEvent(new w.Event("visibilitychange"));
  await wait(300);
  click(navItem("Find Targets"));
  await wait(400);
  expect("the target list is back", $$(".row").length > 0, $$(".row").length + " rows");

  click($$(".row")[0]);
  await wait(250);
  const mine = $$(".rf-side.is-me .rf-gearbox");
  expect("your strip is four boxes", mine.length === 4, mine.length + " boxes");
  const labels = $$(".rf-side.is-me .rf-gearbox-label").map(text);
  expect("labelled Primary, Secondary, Melee, Temporary",
    labels.join("|") === "Primary|Secondary|Melee|Temporary", labels.join("|"));
  expect("every box carries a weapon silhouette", $$(".rf-side.is-me .rf-gearbox-art svg").length === 4,
    $$(".rf-side.is-me .rf-gearbox-art svg").length + " glyphs");
  expect("the weapon that swings is marked", $$(".rf-side.is-me .rf-gearbox.is-hand").length === 1,
    $$(".rf-side.is-me .rf-gearbox.is-hand").length + " marked");
  expect("the target gets the same four boxes", $$(".rf-side.is-them .rf-gearbox").length === 4);

  const pop = $('.rf-gearbox [data-rf="smoke"]');
  expect("the carried grenade offers Pop", !!pop);
  if (pop) {
    click(pop);
    await wait(700);
    expect("popping it arms five fights", st().player.smoke === 5, "smoke " + st().player.smoke);
    const temp = $$(".rf-side.is-me .rf-gearbox").pop();
    expect("the temporary box now reads Smoke Grenade and 5 fights",
      /Smoke Grenade/.test(text(temp)) && /5 fights/.test(text(temp)), text(temp));
    expect("the grenade left the bag", w.__rift.mercenary.have("smoke") === 0,
      "have " + w.__rift.mercenary.have("smoke"));
    expect("the middle of the screen counts the cover", !!$(".rf-smoke") && /5/.test(text($(".rf-smoke"))),
      text($(".rf-smoke")));
    click($(".rf-x"));
    await wait(100);
  }

  const healthy = st().rivals.find((x) => x.status === "ok");
  if (healthy && st().player.smoke > 0) {
    const before = st().player.smoke;
    const fought = await ask("attack", { targetId: healthy.id });
    expect("a fight spends one charge of cover", st().player.smoke === before - 1,
      before + " -> " + st().player.smoke);
    expect("the log opens with the smoke",
      (fought.result && fought.result.log || []).some((l) => /Smoke blooms/.test(l)),
      (fought.result && fought.result.log || []).join(" | ").slice(0, 90));
  }

  console.log(results.join("\n"));
  const failed = results.filter((r) => /^FAIL/.test(r)).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " solo attack checks passed");
  process.exit(failed ? 1 : 0);
})();
