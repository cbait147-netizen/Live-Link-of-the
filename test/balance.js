/* Balance probe: 120 fresh-level fights with energy topped up between them,
   and a 60-session gym check. Uses the same shim the app uses. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const root = path.join(__dirname, "..");

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only", pretendToBeVisual: true
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.scrollTo = () => {};
w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));

const KEY = "riftcity.save.v2";
const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const save = () => JSON.parse(w.localStorage.getItem(KEY));
const edit = (fn) => { const st = w.__rift.state; fn(st.player, st); };

(async () => {
  await act("rename", { name: "Test Subject" });
  let wins = 0, losses = 0, rounds = [], hospitalMinutes = [];
  for (let i = 0; i < 120; i++) {
    edit((p) => { p.energy = 1000; p.hospitalUntil = 0; p.life = 112; });
    const st = save();
    const target = st.rivals.find((r) => r.status === "ok");
    if (!target) { await act("refresh"); continue; }
    const out = await act("attack", { targetId: target.id });
    if (!out.result) continue;
    if (out.result.win) wins++; else { losses++; hospitalMinutes.push(Math.round(out.result.hospitalMs / 60000)); }
    rounds.push(out.result.log.length);
  }
  console.log("fights:", wins + losses, "wins:", wins, "losses:", losses, "win rate:", Math.round((wins / (wins + losses)) * 100) + "%");
  console.log("avg log lines:", (rounds.reduce((a, b) => a + b, 0) / rounds.length).toFixed(1));
  console.log("loss hospital minutes:", hospitalMinutes.slice(0, 8).join(", "));

  // Gym: 60 sessions at a full happiness bar.
  edit((p) => { p.energy = 1000; p.happiness = 800; p.hospitalUntil = 0; });
  const before = save().player.battle.strength;
  let sessions = 0;
  for (let i = 0; i < 60; i++) {
    edit((p) => { p.energy = 300; p.happiness = Math.max(p.happiness, 140); });
    const out = await act("train", { stat: "strength" });
    if (out.result) sessions++;
  }
  const after = save().player.battle.strength;
  console.log("gym sessions:", sessions, "strength", before, "->", after, "( +" + (after - before) + " )");
  console.log("level after grind:", save().player.level, "xp:", save().player.xp);
  process.exit(0);
})();
