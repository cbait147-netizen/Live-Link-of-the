/* The frame the player actually sees, measured in a real browser.
   The jsdom suites read the state; this one opens every rail page with a real
   click at 390 and 1280 and measures the DOM: the frame has height, its
   computed display is not none, its text is not empty, the top bar names the
   open page, nothing runs off the side, every visible button is whole, and
   every registered verb has a form on its page.

   Playwright is not a project dependency. Install it first:
     npm i -D playwright && npx playwright install chromium
   Then serve the build and run:
     npm start            (in another shell)
     node test/layout.mjs [baseUrl]
   Without Playwright the file prints SKIP and exits 0, so `npm test` never
   fails on a machine that has not installed it. */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const base = process.argv[2] || process.env.RC_BASE || "http://127.0.0.1:3000/";
const widths = [390, 1280, 360];

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (err) {
  console.log("SKIP layout: Playwright is not installed (npm i -D playwright && npx playwright install chromium)");
  process.exit(0);
}

const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

let browser;
try {
  browser = await chromium.launch();
} catch (err) {
  /* No browser binary or no system libraries on this machine. */
  console.log("SKIP layout: Chromium cannot start here (" + String((err && err.message) || err).split("\n")[0] + ")");
  process.exit(0);
}
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
try {
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);

  /* A fresh character, so the frame has a save to read. */
  const gate = page.locator("#street-name");
  if (await gate.count()) {
    await gate.fill("Vex Marlow");
    await page.locator("form.start-form").dispatchEvent("submit");
    await page.waitForTimeout(900);
  }

  const screens = await page.evaluate(() => (window.RC && RC.shell ? RC.shell.SCREENS : []));
  ok("the page carries the 22 rail screens", screens.length === 22, String(screens.length));

  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 360 ? 780 : 900 });
    await page.waitForTimeout(200);
    for (const sc of screens) {
      const tag = sc.id + "@" + width;
      /* A real click opens the menu, then the page. */
      const tab = page.locator("#rift-shell-tab");
      const menuOpen = await page.evaluate(() => {
        const n = document.getElementById("rift-shell-nav");
        return !!(n && n.classList.contains("is-open"));
      });
      if (!menuOpen && (await tab.count())) await tab.click();
      await page.waitForTimeout(120);
      await page.locator('#rift-shell-nav [data-rift-route="' + sc.id + '"]').click();
      await page.waitForTimeout(3000);

      const m = await page.evaluate((id) => {
        const host = document.getElementById("rift-shell-page");
        const vw = document.documentElement.clientWidth;
        if (!host) return { missing: true };
        const cs = getComputedStyle(host);
        const r = host.getBoundingClientRect();
        const text = host.textContent.replace(/\s+/g, " ").trim();
        const title = document.querySelector(".topbar-title h2");
        const visible = (el) => {
          const b = el.getBoundingClientRect(), s = getComputedStyle(el);
          if (!b.width || !b.height) return false;
          if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
          if (el.closest("#rift-shell-nav") && !document.getElementById("rift-shell-nav").classList.contains("is-open")) return false;
          if (el.closest("#rift-shell-page") === null && !el.closest(".content") && !el.closest("#rift-shell-page")) return false;
          return true;
        };
        const cut = [...host.querySelectorAll("button, select, input, .btn")]
          .filter(visible)
          .map((el) => ({ el, b: el.getBoundingClientRect() }))
          .filter(({ b }) => b.left < -0.6 || b.right > vw + 0.6)
          .map(({ el, b }) => (el.textContent || el.getAttribute("data-action") || el.tagName).trim().slice(0, 24) + " @" + Math.round(b.right));
        const actions = (RC.shell.ACTIONS[id] || []).map((a) => a.a);
        const missing = actions.filter((verb) => !host.querySelector('[data-action="' + verb + '"]'));
        const bad = ["NaN", "undefined", "Invalid Date"].filter((x) => text.includes(x));
        return {
          active: RC.shell.current(), h: Math.round(r.height), w: Math.round(r.width),
          top: Math.round(r.top), onScreen: r.top < window.innerHeight && r.bottom > 0,
          display: cs.display, text: text.length, bad, title: title ? title.textContent.trim() : "",
          label: (RC.shell.SCREENS.find((x) => x.id === id) || {}).label,
          docW: document.documentElement.scrollWidth, vw, cut, missing
        };
      }, sc.id);

      ok("page is drawn: " + tag, !m.missing && m.active === sc.id && m.h > 0 && m.display !== "none" && m.text > 40,
        m.missing ? "no #rift-shell-page" : "active=" + m.active + " h=" + m.h + " display=" + m.display + " text=" + m.text);
      ok("page is on screen: " + tag, !!m.onScreen, "top=" + m.top + " height=" + m.h);
      ok("top bar names the page: " + tag, m.title === m.label, "bar=" + m.title + " page=" + m.label);
      ok("no sideways overflow: " + tag, m.docW <= m.vw + 1, m.docW + " > " + m.vw);
      ok("every button is whole: " + tag, m.cut.length === 0, m.cut.join(", "));
      ok("every verb has a form: " + tag, m.missing.length === 0, m.missing.join(", "));
      ok("no broken numbers: " + tag, m.bad.length === 0, m.bad.join(", "));
    }
  }

  /* The client's own rail pages, Marketplace among them: no row may print a
     number that failed to compute. */
  const BROKEN = ["NaN", "undefined", "Invalid Date"];
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.waitForTimeout(200);
    const labels = await page.evaluate(() => {
      const seen = [];
      for (const el of document.querySelectorAll(".sb-nav .nav-item, .mobile-nav .mnav-item")) {
        const lbl = (el.textContent || "").trim().replace(/\s*\(\d+\)$/, "");
        if (lbl && !seen.includes(lbl)) seen.push(lbl);
      }
      return seen;
    });
    for (const label of labels) {
      const clicked = await page.evaluate((lbl) => {
        const lists = [document.querySelectorAll(".sb-nav .nav-item"), document.querySelectorAll(".mobile-nav .mnav-item")];
        for (const list of lists) {
          for (const el of list) {
            if ((el.textContent || "").trim().replace(/\s*\(\d+\)$/, "") === lbl) { el.click(); return true; }
          }
        }
        return false;
      }, label);
      await page.waitForTimeout(1500);
      const text = await page.evaluate(() => document.body.innerText || document.body.textContent || "");
      const bad = BROKEN.filter((x) => text.includes(x));
      ok("no broken numbers: " + label + "@" + width, clicked && bad.length === 0, bad.join(", "));
    }
  }
} finally {
  await browser.close();
}

console.log(out.join("\n"));
const failed = out.filter((l) => l.startsWith("FAIL")).length;
console.log("\n" + (out.length - failed) + "/" + out.length + " layout checks passed");
fs.writeFileSync(path.join(root, "run-layout.log"), out.join("\n") + "\n");
process.exit(failed ? 1 : 0);
