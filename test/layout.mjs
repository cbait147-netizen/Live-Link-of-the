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
  /* The phone drawer under a real finger. It fills the room between the header
     and the bottom bar over an opaque ground, it scrolls its own list, a drag
     never shuts it, and the last Community item can be reached and opened. */
  for (const width of [390, 360]) {
    const height = width === 390 ? 844 : 780;
    const tag = "drawer@" + width;
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    try {
      await p.goto(base, { waitUntil: "networkidle" });
      await p.waitForTimeout(1200);
      if (await p.locator("#street-name").count()) {
        await p.locator("#street-name").fill("Vex Marlow");
        await p.locator("form.start-form").dispatchEvent("submit");
        await p.waitForTimeout(900);
      }
      await p.locator("#rift-shell-tab").tap();
      await p.waitForTimeout(350);

      const box = await p.evaluate(() => {
        const n = document.getElementById("rift-shell-nav");
        if (!n) return null;
        const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
        const sc = n.querySelector("#rift-shell-scroll");
        const scs = sc ? getComputedStyle(sc) : null;
        const bar = document.querySelector(".mobile-nav");
        const items = [...n.querySelectorAll(".nav-item")];
        return {
          open: n.classList.contains("is-open"), top: Math.round(r.top), bottom: Math.round(r.bottom),
          vh: innerHeight, barh: bar ? Math.round(innerHeight - bar.getBoundingClientRect().top) : 0,
          z: cs.zIndex, barZ: bar ? getComputedStyle(bar).zIndex : "", navOverflow: cs.overflowY,
          height: cs.height, transform: cs.transform,
          bg: cs.backgroundColor, oy: scs ? scs.overflowY : "", touch: scs ? scs.touchAction : "",
          over: scs ? scs.overscrollBehaviorY : "", scrolled: sc ? sc.scrollTop : -1,
          lock: getComputedStyle(document.body).overflow,
          minH: items.length ? Math.round(Math.min(...items.map((b) => b.getBoundingClientRect().height))) : 0,
          count: items.length
        };
      });
      ok("drawer starts at the top of the screen: " + tag, !!box && box.open && box.top === 0,
        box ? "top=" + box.top : "no drawer");
      ok("drawer stops at the top of the bottom bar: " + tag, !!box && Math.abs(box.bottom - (box.vh - box.barh)) <= 1,
        box ? "bottom=" + box.bottom + " bar=" + box.barh + " vh=" + box.vh : "no drawer");
      ok("drawer is painted over the bottom bar: " + tag, !!box && Number(box.z) > Number(box.barZ),
        box ? box.z + " vs " + box.barZ : "");
      ok("drawer list opens at its first page: " + tag, !!box && box.scrolled === 0, box && "scrollTop=" + box.scrolled);
      ok("drawer ground is opaque: " + tag, !!box && !/rgba|transparent/.test(box.bg), box && box.bg);
      ok("only the list inside the drawer scrolls: " + tag, !!box && box.navOverflow === "hidden" &&
        box.oy === "auto" && box.touch === "pan-y" && box.over === "contain",
        box ? box.navOverflow + "/" + box.oy + "/" + box.touch + "/" + box.over : "");
      ok("page behind is locked: " + tag, !!box && box.lock === "hidden", box && box.lock);
      ok("every drawer item is 44px or taller: " + tag, !!box && box.count === 22 && box.minH >= 44,
        box ? box.minH + "px, " + box.count + " items" : "");

      /* A finger drag inside the list, sent as touch events and never as a
         programmatic scrollTop. */
      const cdp = await ctx.newCDPSession(p);
      const geo = await p.evaluate(() => {
        const r = document.getElementById("rift-shell-scroll").getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), from: Math.round(r.bottom - 40), to: Math.round(r.top + 40) };
      });
      const touch = async (type, y) => cdp.send("Input.dispatchTouchEvent", {
        type, touchPoints: type === "touchEnd" ? [] : [{ x: geo.x, y }]
      });
      const drag = async (from, to, steps) => {
        await touch("touchStart", from);
        for (let i = 1; i <= steps; i++) {
          await touch("touchMove", Math.round(from + (to - from) * (i / steps)));
          await p.waitForTimeout(25);
        }
        await touch("touchEnd");
        await p.waitForTimeout(450);
      };
      await drag(geo.from, geo.to, 12);
      let after = await p.evaluate(() => {
        const n = document.getElementById("rift-shell-nav");
        const sc = document.getElementById("rift-shell-scroll");
        return { scrolled: sc.scrollTop, page: n.scrollTop, win: window.scrollY,
          open: n.classList.contains("is-open"), lock: getComputedStyle(document.body).overflow };
      });
      ok("a finger drag scrolls the drawer list: " + tag, after.scrolled > 0, "scrollTop=" + after.scrolled);
      ok("the drag leaves the drawer open: " + tag, after.open && after.lock === "hidden");
      ok("the drag leaves the page still: " + tag, after.page === 0 && after.win === 0, JSON.stringify(after));

      /* Keep dragging until the last Community item is on screen. */
      for (let i = 0; i < 8 && !(await p.evaluate(() => {
        const sc = document.getElementById("rift-shell-scroll");
        return sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2;
      })); i++) {
        await drag(geo.from, geo.to, 10);
      }
      const last = await p.evaluate(() => {
        const n = document.getElementById("rift-shell-nav");
        const sc = document.getElementById("rift-shell-scroll");
        const group = n.querySelector('.nav-group[data-group="community"]');
        const items = group ? [...group.querySelectorAll(".nav-item")] : [];
        const el = items[items.length - 1];
        if (!el) return { missing: true };
        const r = el.getBoundingClientRect(), d = sc.getBoundingClientRect();
        const bar = document.querySelector(".mobile-nav");
        const barTop = bar ? bar.getBoundingClientRect().top : innerHeight;
        const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
        return {
          label: el.textContent.trim(), h: Math.round(r.height),
          inside: r.top >= d.top - 1 && r.bottom <= d.bottom + 1,
          aboveBar: r.bottom <= barTop + 1,
          clear: !!hit && (hit === el || el.contains(hit)),
          route: el.getAttribute("data-rift-route")
        };
      });
      ok("last Community item is on screen: " + tag, !last.missing && last.inside && last.aboveBar && last.clear, JSON.stringify(last));
      ok("last Community item is tappable at 44px: " + tag, !last.missing && last.h >= 44, last && last.h + "px");

      const box2 = await p.evaluate(() => {
        const n = document.getElementById("rift-shell-nav");
        const el = n.querySelector('.nav-group[data-group="community"] .nav-item:last-child');
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      });
      await p.touchscreen.tap(box2.x, box2.y);
      await p.waitForTimeout(600);
      const opened = await p.evaluate(() => ({
        page: window.RC && RC.shell ? RC.shell.current() : null,
        shut: !document.getElementById("rift-shell-nav").classList.contains("is-open"),
        lock: getComputedStyle(document.body).overflow
      }));
      ok("the last Community item opens its page: " + tag,
        opened.page === last.route && opened.shut && opened.lock !== "hidden", JSON.stringify(opened));
    } finally {
      await ctx.close();
    }
  }
  /* The client's own More drawer: a second phone list, drawn by the bundle,
     holding the pages from LIFE down. It gets the same room, ground and scroll
     as the rail, a finger drag scrolls it and never shuts it, and the last
     page after LIFE can be reached and opened. */
  for (const width of [390, 360]) {
    const height = width === 390 ? 844 : 780;
    const tag = "more@" + width;
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    try {
      await p.goto(base, { waitUntil: "networkidle" });
      await p.waitForTimeout(1200);
      if (await p.locator("#street-name").count()) {
        await p.locator("#street-name").fill("Vex Marlow");
        await p.locator("form.start-form").dispatchEvent("submit");
        await p.waitForTimeout(900);
      }
      await p.locator('.mnav-item', { hasText: "More" }).tap();
      await p.waitForTimeout(400);

      const box = await p.evaluate(() => {
        const s = document.querySelector(".app > .sidebar");
        if (!s) return null;
        const r = s.getBoundingClientRect(), cs = getComputedStyle(s);
        const nav = s.querySelector(".sb-nav");
        const ns = nav ? getComputedStyle(nav) : null;
        const bar = document.querySelector(".mobile-nav");
        const items = [...s.querySelectorAll(".nav-item")];
        const scr = document.querySelector(".scrim");
        let host = s.parentElement, bad = [];
        while (host && host !== document.documentElement) {
          const hs = getComputedStyle(host);
          if (hs.transform !== "none" || hs.filter !== "none" || hs.backdropFilter !== "none" ||
            hs.willChange !== "auto" || hs.perspective !== "none") bad.push(host.tagName);
          host = host.parentElement;
        }
        return {
          open: s.classList.contains("open"), top: Math.round(r.top), bottom: Math.round(r.bottom),
          vh: innerHeight, barh: bar ? Math.round(innerHeight - bar.getBoundingClientRect().top) : 0,
          z: cs.zIndex, barZ: bar ? getComputedStyle(bar).zIndex : "", own: cs.overflowY,
          bg: cs.backgroundColor, oy: ns ? ns.overflowY : "", touch: ns ? ns.touchAction : "",
          over: ns ? ns.overscrollBehaviorY : "", scrolled: nav ? nav.scrollTop : -1,
          bad: bad, lock: getComputedStyle(document.body).overflow,
          scrimBg: scr ? getComputedStyle(scr).backgroundColor : "",
          minH: items.length ? Math.round(Math.min(...items.map((b) => b.getBoundingClientRect().height))) : 0,
          count: items.length, labels: items.map((b) => b.textContent.trim())
        };
      });
      ok("More drawer starts at the top of the screen: " + tag, !!box && box.open && box.top === 0,
        box ? "top=" + box.top : "no drawer");
      ok("More drawer stops at the top of the bottom bar: " + tag, !!box && Math.abs(box.bottom - (box.vh - box.barh)) <= 1,
        box ? "bottom=" + box.bottom + " bar=" + box.barh + " vh=" + box.vh : "no drawer");
      ok("More drawer is painted over the bottom bar: " + tag, !!box && Number(box.z) > Number(box.barZ),
        box ? box.z + " vs " + box.barZ : "");
      ok("no ancestor moves the More drawer: " + tag, !!box && box.bad.length === 0, box ? box.bad.join(",") : "");
      ok("More list opens at its first page: " + tag, !!box && box.scrolled === 0, box && "scrollTop=" + box.scrolled);
      ok("More drawer ground is opaque: " + tag, !!box && !/rgba|transparent/.test(box.bg) &&
        !/rgba|transparent/.test(box.scrimBg), box ? box.bg + " / " + box.scrimBg : "");
      ok("only the More list scrolls: " + tag, !!box && box.own === "hidden" && box.oy === "auto" &&
        box.touch === "pan-y" && box.over === "contain",
        box ? box.own + "/" + box.oy + "/" + box.touch + "/" + box.over : "");
      ok("page behind the More drawer is locked: " + tag, !!box && box.lock === "hidden", box && box.lock);
      ok("every More item is 44px or taller: " + tag, !!box && box.count >= 18 && box.minH >= 44,
        box ? box.minH + "px, " + box.count + " items" : "");
      ok("the pages after LIFE are in the More list: " + tag, !!box &&
        ["Life", "Jail", "Hospital", "Hall of Fame"].every((x) => box.labels.includes(x)),
        box ? box.labels.join("|") : "");

      /* A finger drag inside the list, sent as touch events. */
      const cdp = await ctx.newCDPSession(p);
      const geo = await p.evaluate(() => {
        const r = document.querySelector(".app > .sidebar .sb-nav").getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), from: Math.round(r.bottom - 40), to: Math.round(r.top + 40) };
      });
      const touch = async (type, y) => cdp.send("Input.dispatchTouchEvent", {
        type, touchPoints: type === "touchEnd" ? [] : [{ x: geo.x, y }]
      });
      const drag = async (from, to, steps) => {
        await touch("touchStart", from);
        for (let i = 1; i <= steps; i++) {
          await touch("touchMove", Math.round(from + (to - from) * (i / steps)));
          await p.waitForTimeout(25);
        }
        await touch("touchEnd");
        await p.waitForTimeout(450);
      };
      await drag(geo.from, geo.to, 12);
      const after = await p.evaluate(() => {
        const s = document.querySelector(".app > .sidebar");
        const nav = s.querySelector(".sb-nav");
        return { scrolled: nav.scrollTop, page: s.scrollTop, win: window.scrollY,
          open: s.classList.contains("open"), lock: getComputedStyle(document.body).overflow };
      });
      ok("a finger drag scrolls the More list: " + tag, after.scrolled > 0, "scrollTop=" + after.scrolled);
      ok("the drag leaves the More drawer open: " + tag, after.open && after.lock === "hidden", JSON.stringify(after));
      ok("the drag leaves the page still: " + tag, after.page === 0 && after.win === 0, JSON.stringify(after));

      for (let i = 0; i < 8 && !(await p.evaluate(() => {
        const nav = document.querySelector(".app > .sidebar .sb-nav");
        return nav.scrollTop + nav.clientHeight >= nav.scrollHeight - 2;
      })); i++) {
        await drag(geo.from, geo.to, 10);
      }
      const last = await p.evaluate(() => {
        const s = document.querySelector(".app > .sidebar");
        const nav = s.querySelector(".sb-nav");
        const groups = [...nav.querySelectorAll(".nav-group")];
        const items = groups.length ? [...groups[groups.length - 1].querySelectorAll(".nav-item")] : [];
        const el = items[items.length - 1];
        if (!el) return { missing: true };
        const r = el.getBoundingClientRect(), d = nav.getBoundingClientRect();
        const bar = document.querySelector(".mobile-nav");
        const barTop = bar ? bar.getBoundingClientRect().top : innerHeight;
        const hit = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2));
        return {
          label: el.textContent.trim(), h: Math.round(r.height),
          inside: r.top >= d.top - 1 && r.bottom <= d.bottom + 1,
          aboveBar: r.bottom <= barTop + 1,
          clear: !!hit && (hit === el || el.contains(hit))
        };
      });
      ok("last More page is on screen: " + tag, !last.missing && last.inside && last.aboveBar && last.clear, JSON.stringify(last));
      ok("last More page is tappable at 44px: " + tag, !last.missing && last.h >= 44, last && last.h + "px");

      const at = await p.evaluate(() => {
        const s = document.querySelector(".app > .sidebar");
        const groups = [...s.querySelectorAll(".sb-nav .nav-group")];
        const items = [...groups[groups.length - 1].querySelectorAll(".nav-item")];
        const r = items[items.length - 1].getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      });
      await p.touchscreen.tap(at.x, at.y);
      await p.waitForTimeout(700);
      const opened = await p.evaluate(() => {
        const s = document.querySelector(".app > .sidebar");
        const on = document.querySelector(".sb-nav .nav-item.active");
        return {
          shut: !s.classList.contains("open"),
          lock: getComputedStyle(document.body).overflow,
          active: on ? on.textContent.trim() : null,
          title: document.querySelector(".topbar-title h2") ? document.querySelector(".topbar-title h2").textContent : ""
        };
      });
      ok("the last More page opens and the drawer shuts: " + tag,
        opened.shut && opened.lock !== "hidden" && /Hall of Fame/.test(opened.active + " " + opened.title),
        JSON.stringify(opened));
    } finally {
      await ctx.close();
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
