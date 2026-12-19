/* The Precinct File skin: the paper sheet on Home, the four boxed fields, the
   stamp, the ledger line, the surveillance frame, the arrest treatment, and the
   weight of everything the skin itself ships.

   The stylesheet is checked as a file because jsdom paints nothing: the DOM
   half proves the decoration lands on the real markup, the file half proves the
   rules that carry it are there. */
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.join(__dirname, "..");

const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const theme = read("assets/theme.css");

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole()
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const doc = w.document;
const st = () => w.__rift.state;
const results = [];
const ok = (label, cond, extra) => results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));
const nav = (label) => Array.from(doc.querySelectorAll(".sb-nav .nav-item")).find((b) => b.textContent.trim() === label);

(async () => {
  require("./load")(w);
  w.eval(read("assets/index-CIV6y_VA.js"));
  await wait(300);

  let input = doc.querySelector("#street-name");
  for (let i = 0; i < 40 && !input; i++) { await wait(100); input = doc.querySelector("#street-name"); }
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(input, "Vex Marlow");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(900);

  // --------------------------------------------------------------- the sheet
  const hero = doc.querySelector(".hero");
  ok("the file lands on Home", !!hero && hero.getAttribute("data-rf-file") === "1");
  const plate = doc.querySelector(".hero .rf-plate img");
  ok("the mugshot plate is a real photograph", !!plate && /\/assets\/precinct\/mugshot\.jpg$/.test(plate.getAttribute("src")),
    plate && plate.getAttribute("src"));
  ok("the plate is captioned by the precinct",
    /EAST TERMINAL/.test((doc.querySelector(".rf-plate span") || {}).textContent || ""));
  ok("the kicker reads SUBJECT OF RECORD",
    ((doc.querySelector(".rf-kicker") || {}).textContent || "").trim() === "SUBJECT OF RECORD");
  ok("the ACTIVE stamp is on the sheet",
    ((doc.querySelector(".hero .rf-stamp") || {}).textContent || "").trim() === "ACTIVE");

  /* The shell now draws its own Home above this hidden client sheet, so read
     the client hero's own chips, not the document's first four. */
  const chips = hero ? Array.from(hero.querySelectorAll(".chips .tag")) : [];
  ok("the four form fields are the player's own chips", chips.length === 4,
    chips.map((c) => c.textContent.trim()).join(" | "));
  ok("the fields carry Level, Status, Occupation and District",
    /LEVEL/.test(theme) && /STATUS/.test(theme) && /OCCUPATION/.test(theme) && /DISTRICT/.test(theme),
    "four labels above four values");

  const ledger = doc.querySelector(".rf-ledger");
  const cash = ledger && ledger.querySelector(".rf-cash");
  ok("the money is a ledger line", !!ledger && /CASH ON FILE/.test(ledger.textContent) &&
    !!ledger.querySelector(".rf-cash") && !!ledger.querySelector(".rf-net"),
    ledger && ledger.textContent.replace(/\s+/g, " ").slice(0, 60));
  await wait(800);
  ok("the cash figure counts up to the wallet",
    !!cash && cash.textContent === "$" + Math.round(st().player.cash).toLocaleString("en-US"),
    cash && cash.textContent);
  ok("the sheet is filed by the precinct",
    /Filed by East Terminal precinct/.test((ledger && ledger.textContent) || ""));

  // ------------------------------------------------------------ the map, the frame
  const map = doc.querySelector(".rf-cell .rf-map, .rf-map");
  ok("an old city map sits behind the vitals card", !!map, map ? map.className : "missing");
  ok("the map is a real photograph, faint", /\/assets\/precinct\/map\.jpg/.test(theme) && /opacity:\s*0\.13/.test(theme));

  // The city's marks are listed on the fight club, which is where the phone's
  // Targets tab lands.
  nav("Fight Club").dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait(800);
  const surv = doc.querySelector(".rf-surv");
  ok("the Targets card carries a surveillance frame",
    !!surv && !!surv.querySelector("img") && /\/assets\/precinct\/street\.jpg/.test(surv.querySelector("img").getAttribute("src")),
    surv ? surv.textContent.trim() : "missing");
  // Issue #20: the frame is the box's background now, under a paper scrim,
  // with nothing drawn over the photograph.
  ok("the frame covers the whole Fight Club box as a background layer",
    !!surv && /\.rf-photo-panel\s*\{[^}]*position:\s*relative/.test(theme) && /\.rf-surv\s*\{[^}]*position:\s*absolute[^}]*inset:\s*-1px/.test(theme),
    "layer rules");
  ok("the photograph is scrimmed with paper, not ringed or boxed",
    !!surv && !!surv.querySelector("i") && /\.rf-surv i\s*\{[^}]*rgba\(247,\s*238,\s*219/.test(theme));

  // ---------------------------------------------------------------- the arrest
  st().player.jailUntil = Date.now() + 2 * 60000;
  await wait(1500);
  const stamp = doc.getElementById("rf-busted");
  ok("an arrest slams a BUSTED stamp over the file",
    !!stamp && stamp.textContent === "BUSTED" && !!doc.getElementById("rf-flash"),
    stamp ? "stamp and flash" : "missing");
  ok("the arrest treatment is transform and colour only",
    /@keyframes rf-shake/.test(theme) && /#rf-flash/.test(theme) && !/filter:\s*blur/.test(theme));
  st().player.jailUntil = 0;

  // ---------------------------------------------------------------- the tokens
  ok("the skin is the default paper palette",
    /--paper:\s*#ece4d3/.test(theme) && /--ink:\s*#1a1714/.test(theme) && /--stamp:\s*#a3201c/.test(theme));
  ok("the desk is the dark surface the files are pinned to", /--desk:\s*#0a0908/.test(theme));
  ok("the old skin switcher is gone from the shim", !/data-theme-pick/.test(read("shim.js")) && !/rift\.theme/.test(read("shim.js")));
  ok("every palette swaps the same tokens", (theme.match(/^html\[data-theme="[a-z]+"\]\s*\{/gm) || []).length === 3);

  // -------------------------------------------------------------- the type rule
  const fonts = theme.match(/--font-form:\s*"Archivo"[\s\S]*?--font-entry:\s*"Courier Prime"/);
  ok("form labels are Archivo, entries are Courier Prime", !!fonts);
  ok("the app's own text size floor is eleven pixels",
    /\.eyebrow,[\s\S]*?font-size:\s*11px/.test(theme) && !/font-size:\s*(?:[0-9]|10)(?:\.\d+)?px/.test(
      theme.split("/* ------------------------------------------------------------------ the type */")[1] || ""));
  ok("tap targets have a 44px floor", /--btn-h:\s*44px/.test(theme) &&
    /min-height:\s*var\(--btn-h\)/.test(theme) &&
    /\.mnav-item \{[\s\S]*?min-height:\s*44px/.test(theme));

  // ------------------------------------------------------------ rtl and motion
  ok("the stamp and the plate mirror under dir=rtl",
    /\[dir="rtl"\] \.rf-stamp\s*\{[\s\S]*?left:\s*10px/.test(theme) && /\[dir="rtl"\] \.rf-plate\s*\{[\s\S]*?float:\s*right/.test(theme));
  ok("labels sit above values, so rtl is a mirror and not a rewrite",
    /\.hero \.chips \.tag:nth-child\(1\):before/.test(theme) && /flex-direction:\s*column/.test(theme));
  ok("reduced motion turns the whole skin off", /@media \(prefers-reduced-motion: reduce\)/.test(theme));
  ok("the grain is an inline feTurbulence, never an image file",
    /feTurbulence/.test(theme) && !/url\(\/assets\/[^)]*grain/.test(theme));

  // ------------------------------------------------------------------- weight
  const files = ["assets/theme.css", "assets/fonts/archivo-latin.woff2", "assets/fonts/courier-prime-400.woff2",
    "assets/fonts/courier-prime-700.woff2", "assets/precinct/mugshot.jpg", "assets/precinct/map.jpg",
    "assets/precinct/street.jpg"];
  const size = (f) => fs.statSync(path.join(root, f)).size;
  const home = size(files[0]) + size(files[1]) + size(files[2]) + size(files[3]) + size(files[4]) + size(files[5]);
  const all = files.reduce((n, f) => n + size(f), 0);
  const kb = (n) => Math.round(n / 1024) + " KB";
  ok("everything the skin shows on Home is under 195KB",
    home < 195 * 1024, kb(home) + " (css, both fonts, mugshot, map)");
  ok("the whole skin, all three photographs included, stays usable",
    all < 215 * 1024, kb(all) + " total");

  console.log(results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " precinct checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("precinct test crashed:", e);
  process.exit(2);
});
