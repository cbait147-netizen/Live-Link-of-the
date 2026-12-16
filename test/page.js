/* The screen you are on survives a browser refresh. The app holds the page in
   React state, so the shim writes it down as you navigate and presses the same
   nav button once the sidebar has drawn. Each window here is a fresh load. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");
const shim = fs.readFileSync(path.join(root, "shim.js"), "utf8");
const app = fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const out = [];

function ok(label, cond, extra) { out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : "")); }

// One window: a fresh load, optionally with a page already remembered.
function load(remembered) {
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
  if (remembered) w.localStorage.setItem("riftcity.page", remembered);
  require("./load")(w);
  w.eval(app);
  return { w, errors };
}

const here = (w) => {
  const on = Array.from(w.document.querySelectorAll(".sb-nav .nav-item, .mobile-nav .mnav-item"))
    .find((b) => b.classList.contains("active"));
  return on ? on.textContent.trim() : "(nothing)";
};
const nav = (w, label) => Array.from(w.document.querySelectorAll(".sb-nav .nav-item"))
  .find((b) => b.textContent.trim() === label);
const press = async (w, label) => {
  nav(w, label).dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(250);
};
const enter = async (w) => {
  let input = w.document.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await wait(100); input = w.document.querySelector("#street-name"); }
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  w.document.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
};

(async () => {
  // A page you walk to is written down.
  let { w, errors } = load();
  await wait(250);
  await enter(w);
  await wait(700);
  ok("the game still opens on Home with nothing remembered", here(w) === "Home", here(w));
  await press(w, "Bank");
  ok("the page you navigate to is the one remembered",
    w.localStorage.getItem("riftcity.page") === "Bank", String(w.localStorage.getItem("riftcity.page")));

  // A reload carrying that memory puts you back on it.
  ({ w } = load("Bank"));
  await wait(250);
  await enter(w);
  await wait(1500);
  ok("a reload comes back to the page you left", here(w) === "Bank", here(w));
  ok("the sidebar is the real one, so the replay pressed a real button",
    !!nav(w, "Bank") && w.document.querySelectorAll(".sb-nav .nav-item").length >= 17,
    w.document.querySelectorAll(".sb-nav .nav-item").length + " nav items");

  // The home screen must never be what you see on the way: the page is held
  // back from the first line of the shim and only shown once the replay lands.
  ({ w } = load("Bank"));
  ok("the page is held back from the first paint",
    w.document.documentElement.classList.contains("rf-replaying"),
    w.document.documentElement.className);
  const holdStyle = w.document.getElementById("rift-page-style");
  ok("the hold hides the main column, not the frame around it",
    !!holdStyle && /\.content\{visibility:hidden/.test(holdStyle.textContent),
    holdStyle ? "rule present" : "no rule");
  await wait(250);
  await enter(w);
  await wait(1500);
  const content = w.document.querySelector(".content");
  ok("the hold is lifted once the page is back",
    !w.document.documentElement.classList.contains("rf-replaying"), w.document.documentElement.className);
  w.document.documentElement.classList.add("rf-replaying");
  const whileHeld = content && w.getComputedStyle(content).visibility;
  w.document.documentElement.classList.remove("rf-replaying");
  const after = content && w.getComputedStyle(content).visibility;
  ok("the main column really goes invisible while held", whileHeld === "hidden" && after === "visible",
    whileHeld + " held, " + after + " after");

  // A page remembered as Home needs no hold: Home is what the app opens on.
  ({ w } = load("Home"));
  ok("a remembered Home does not blank the page", !w.document.documentElement.classList.contains("rf-replaying"),
    w.document.documentElement.className || "(no class)");

  // Touching the page before the sidebar is drawn keeps the player in charge.
  ({ w } = load("Bank"));
  await wait(250);
  w.document.dispatchEvent(new w.MouseEvent("pointerdown", { bubbles: true }));
  await enter(w);
  await wait(1500);
  ok("a hand on the page stops the replay", here(w) === "Home", here(w));

  // A page that is gone is not chased forever.
  ({ w } = load("Atlantis"));
  await wait(250);
  await enter(w);
  await wait(1200);
  ok("a remembered page that no longer exists leaves you on Home", here(w) === "Home", here(w));
  ok("and is forgotten rather than retried every load",
    w.localStorage.getItem("riftcity.page") === null, String(w.localStorage.getItem("riftcity.page")));
  ok("nothing threw while replaying", errors.length === 0, errors[0]);

  console.log(out.join("\n"));
  const failed = out.filter((x) => x.startsWith("FAIL"));
  console.log("\n" + (out.length - failed.length) + "/" + out.length + " page checks passed");
  process.exit(failed.length ? 1 : 0);
})();
