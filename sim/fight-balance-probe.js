/* Probe: with both life bars built by the same recipe, how often does a street
   fight actually go the player's way? Roughly half is the intent. */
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
w.scrollTo = () => {};
w.matchMedia = w.matchMedia || function () { return { matches: false, addListener() {}, removeListener() {} }; };
w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));
w.eval(fs.readFileSync(path.join(root, "assets/index-CIV6y_VA.js"), "utf8"));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  await wait(300);
  const doc = w.document;
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(doc.querySelector("#street-name"), "Probe");
  doc.querySelector("#street-name").dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(50);
  doc.querySelector("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(600);

  const st = w.__rift.state;
  const ask = async (action, extra) => (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  })).json();

  for (const [lvl, per] of [[1, 10], [25, 60], [50, 200], [100, 600], [100, 1500]]) {
    let wins = 0, losses = 0, blocked = 0;
    for (let i = 0; i < 40; i++) {
      st.player.level = lvl;
      st.player.battle = { strength: per, defense: per, speed: per, dexterity: per };
      st.player.energy = 1000;
      st.player.life = 1e9;
      st.player.hospitalUntil = 0;
      st.player.jailUntil = 0;
      st.rivals = [];
      st.targetsAt = 0;
      await ask("refresh");
      const target = (st.rivals || []).find((r) => r.status === "ok");
      if (!target) { blocked++; if (i < 2) console.log("  no target, rivals", (st.rivals||[]).length, st.rivals && st.rivals[0] && st.rivals[0].status); continue; }
      const res = await ask("attack", { targetId: target.id });
      const out = (res && res.result) || {};
      if (out.error) { blocked++; if (i < 2) console.log("  blocked:", out.error); continue; }
      if (out.win) wins++; else losses++;
    }
    console.log("level " + lvl + " stats " + per + "x4 | wins " + wins + " losses " + losses +
      (blocked ? " blocked " + blocked : ""));
  }
  process.exit(0);
})();
