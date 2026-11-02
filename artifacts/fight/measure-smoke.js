/* Measures what a smoke grenade is worth in the fight it is popped in: the same
   character, the same target, the same seeded-ish state, 400 fights with cover
   and 400 without. Prints the win rate both ways and the mug value that rides
   on the difference. Throwaway harness — it drives the shipped shim.js. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const root = path.join(__dirname, "..", "..");

const dom = new JSDOM(`<!doctype html><html><body></body></html>`, {
  url: "http://localhost:3000/", runScripts: "outside-only"
});
const w = dom.window;
w.Response = w.Response || Response;
w.fetch = () => Promise.reject(new Error("off"));
w.eval(fs.readFileSync(path.join(root, "shim.js"), "utf8"));

const act = async (action, extra) => {
  const res = await w.fetch("/api/action", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(Object.assign({ action }, extra))
  });
  return res.json();
};
const st = () => w.__rift.state;

async function arm(smoke) {
  const p = st().player;
  p.hospitalUntil = 0; p.jailUntil = 0; p.life = p.battle.strength * 0 + 100000;
  if (smoke) p.smoke = 5; else p.smoke = 0;
}

let maxLife = 200;

async function run(smoke, n) {
  const out = { wins: 0, fights: 0, mugged: 0, lost: 0 };
  for (let i = 0; i < n; i++) {
    const s = st(), p = s.player;
    const rival = s.rivals[0];
    rival.status = "ok"; rival.until = 0;
    rival.cash = 5000;
    p.energy = 500; p.life = maxLife; p.hospitalUntil = 0; p.jailUntil = 0;
    if (smoke) p.smoke = 5; else p.smoke = 0;
    const r = await act("attack", { targetId: rival.id });
    if (!r || r.error) throw new Error("attack failed: " + (r && r.error));
    out.fights++;
    if (r.result.win) { out.wins++; out.mugged += r.result.cash || 0; }
    else out.lost++;
  }
  out.rate = out.wins / out.fights;
  out.perWin = out.wins ? out.mugged / out.wins : 0;
  return out;
}

(async () => {
  await act("reset");
  await act("rename", { name: "Probe" });
  for (let i = 0; i < 8; i++) await act("grantLevel");
  const p = st().player;
  // A mid-game body; the rival is moved around it so the run covers a fight you
  // expect to win, one that is even, and one you expect to lose.
  p.battle = { strength: 320, defense: 300, speed: 340, dexterity: 330 };
  await act("refresh");
  maxLife = w.__rift.fight.preview(st().rivals[0].id).me.maxHp;

  const cases = [
    ["easy  ", { strength: 250, defense: 240, speed: 260, dexterity: 255 }],
    ["even  ", { strength: 320, defense: 300, speed: 340, dexterity: 330 }],
    ["hard  ", { strength: 400, defense: 380, speed: 420, dexterity: 410 }]
  ];
  for (const [name, stats] of cases) {
    const rival = st().rivals[0];
    rival.stats = stats;
    rival.hp = 110;
    const plain = await run(false, 400);
    const smoked = await run(true, 400);
    const rate = (smoked.rate - plain.rate) * 100;
    const cash = ((smoked.mugged - plain.mugged) / smoked.fights) * 5;
    console.log(name,
      "win " + (plain.rate * 100).toFixed(1) + "% -> " + (smoked.rate * 100).toFixed(1) + "%",
      "(" + rate.toFixed(1) + " pts)",
      "| mug/fight " + (plain.mugged / plain.fights).toFixed(0) + " -> " + (smoked.mugged / smoked.fights).toFixed(0),
      "| 5 fights " + (cash >= 0 ? "+" : "") + cash.toFixed(0));
  }
  process.exit(0);
})();
