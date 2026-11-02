/* Probe: how the player's life bar and the street's life bars are actually
   built, at the levels and stat totals a long game reaches. */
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

  console.log("started");
  const st = w.__rift.state;
  const ask = async (action, extra) => (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  })).json();

  for (const lvl of [1, 25, 50, 100]) {
    for (const per of [10, 50, 150, 600]) {
      st.player.level = lvl;
      st.player.battle = { strength: per, defense: per, speed: per, dexterity: per };
      st.player.merits = 0;
      st.player.life = 1e9;               // full, so the bar is the ceiling
      st.targetsAt = 0;
      const res = await ask("refresh"); console.log("refresh ->", JSON.stringify(res).slice(0, 80));
      const rivals = (st.rivals || []).filter((r) => r.status === "ok");
      const hp = rivals.map((r) => r.hp);
      console.log(
        "level " + lvl + " stats " + per + "x4 (total " + per * 4 + ")" +
        " | your max life " + Math.round(w.__rift.state.player.life) +
        " | targets life " + (hp.join(", ") || "none") +
        " | their defence " + (rivals[0] ? rivals[0].stats.defense : "-")
      );
    }
  }
  process.exit(0);
})();
