/* Verifies the themed title band lands on the real markup: shop boxes,
   other titled panels, and gym cards. Reads back computed styles. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log("TIMEOUT"); process.exit(3); }, 25000);
const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

(async () => {
  w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
  w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));
  await wait(250);
  const input = w.document.querySelector("#street-name");
  const setter = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setter.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(50);
  w.document.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(350);
  const nav = (l) => Array.from(w.document.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === l);
  const go = async (l) => { nav(l).dispatchEvent(new w.MouseEvent("click", { bubbles: true })); await wait(200); };

  ok("theme style injected", !!w.document.getElementById("rift-panel-theme"));

  await go("Marketplace");
  const tab = Array.from(w.document.querySelectorAll("button")).find((b) => /^shops$/i.test(b.textContent.trim()));
  if (tab) tab.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
  const shopHeads = Array.from(w.document.querySelectorAll(".panel-head"));
  const head = shopHeads.find((h) => /Shops/i.test(h.textContent));
  ok("shop panel head present", !!head);
  const hcs = w.getComputedStyle(head);
  ok("shop head has accent band", /255,\s*107,\s*44/.test(hcs.backgroundImage), hcs.backgroundImage.slice(0, 60));
  ok("shop head keeps left accent edge", /(255|accent)/.test(hcs.boxShadow), hcs.boxShadow.slice(0, 50));
  const tcs = w.getComputedStyle(head.querySelector(".panel-title"));
  ok("shop title uses accent-2", /255,\s*179,\s*71|accent-2/.test(tcs.color), tcs.color);
  ok("every shop box is themed", shopHeads.length >= 1 && shopHeads.every((h) => /255,\s*107,\s*44/.test(w.getComputedStyle(h).backgroundImage)), shopHeads.length + " heads");

  await go("Items");
  const otherHeads = Array.from(w.document.querySelectorAll(".panel-head"));
  ok("table boxes themed too", otherHeads.length > 0 && otherHeads.every((h) => /255,\s*107,\s*44/.test(w.getComputedStyle(h).backgroundImage)), otherHeads.length + " heads");

  await go("Gym");
  const cards = Array.from(w.document.querySelectorAll(".train-card"));
  ok("gym cards themed", cards.length > 0 && cards.every((c) => /255,\s*107,\s*44/.test(w.getComputedStyle(c).backgroundImage)), cards.length + " cards");
  const thcs = cards[0] && w.getComputedStyle(cards[0].querySelector(".train-head"));
  ok("gym card title coloured", !!thcs && /255, 179, 71|accent-2/.test(thcs.color), thcs && thcs.color);

  await go("Missions");
  const missionHead = w.document.querySelector(".panel-head");
  ok("mission box themed", !!missionHead && /255,\s*107,\s*44/.test(w.getComputedStyle(missionHead).backgroundImage));

  /* The icon set: every glyph is drawn in the armour material, so no icon
     inherits a stroke colour and no thumbnail is still a character. Glow is
     reserved for premium gear, so nothing outside the armory may cast one. */
  await go("Home");
  const navIcons = Array.from(w.document.querySelectorAll(".sb-nav .nav-item svg"));
  ok("every sidebar icon is redrawn in the armour palette",
    navIcons.length >= 20 && navIcons.every((sv) => sv.getAttribute("data-rift-ic") &&
      /fill="#[0-9a-f]{6}"/i.test(sv.innerHTML) && !/currentColor/.test(sv.outerHTML)),
    navIcons.filter((sv) => sv.getAttribute("data-rift-ic")).length + "/" + navIcons.length + " redrawn");
  ok("the sidebar icons share one gunmetal and amber palette",
    navIcons.every((sv) => /#4b5563|#ff8a00/i.test(sv.innerHTML)),
    "palette locked");
  const thumbs = Array.from(w.document.querySelectorAll(".thumb"));
  const emojiLeft = thumbs.map((t) => t.textContent.trim()).filter((t) => /[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(t));
  ok("item and activity thumbnails are drawn, not emoji",
    thumbs.length > 0 && emojiLeft.length === 0,
    thumbs.length + " thumbnails, " + emojiLeft.length + " emoji left");
  const glowing = Array.from(w.document.querySelectorAll("svg")).filter((sv) => {
    if (sv.closest("#rift-armory")) return false;
    return /drop-shadow|glow/i.test((sv.getAttribute("style") || "") + (sv.getAttribute("filter") || ""));
  });
  ok("glow is limited to premium gear", glowing.length === 0, glowing.length + " glowing icons outside the armory");

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (out.length - failed.length) + "/" + out.length + " theme checks passed");
  process.exit(failed.length ? 1 : 0);
})();
