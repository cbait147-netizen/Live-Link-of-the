/* Reads the life bar the home screen prints and the one a fight would start
   with, on the same account, to prove both come off one recipe. */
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

(async () => {
  await wait(350);
  const nameInput = $("#street-name");
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(nameInput, "Probe");
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(60);
  $("form.start-form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(700);

  const ask = async (action, extra) => (await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  })).json();
  const navItem = (label) => $$(".sb-nav .nav-item").find((b) => text(b) === label);
  const homeLife = () => {
    const m = /Life(\d+)\/(\d+)/.exec(text(doc.body));
    return m ? m[1] + "/" + m[2] : "not shown";
  };

  for (const perStat of [100, 600, 3000]) {
    const p = st().player;
    p.hospitalUntil = 0; p.jailUntil = 0; p.energy = 1000; p.life = 1e9;
    p.battle = { strength: perStat, defense: perStat, speed: perStat, dexterity: perStat };
    st().rivals = []; st().targetsAt = 0;
    await ask("refresh");
    w.dispatchEvent(new w.Event("visibilitychange"));
    click(navItem("Find Targets"));
    await wait(300);
    click(navItem("Home"));
    await wait(400);
    const target = st().rivals.find((r) => r.status === "ok");
    const view = w.__rift.fight.preview(target.id);
    console.log("stats " + perStat + " each: home bar", homeLife(), "|",
      "| fight page", view.me.maxHp, "| target", view.them.maxHp);
  }
  process.exit(0);
})();
