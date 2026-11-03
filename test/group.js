/* The group fight, driven in a real DOM with a stubbed server. The point of
   these checks is not that markup exists but that the rules hold: the link puts
   a second body in the room, the fight is fought on the game's own fight screen
   with the friend's bar under yours and one shared Action/Time table, the
   Backup press both makes the link and copies it, and nothing on the page gets
   away from the fight until it is settled. */
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const SOURCE = fs.readFileSync(path.join(__dirname, "..", "group.js"), "utf8");
let pass = 0, fail = 0;

async function ok(name, fn) {
  try {
    await fn();
    pass++;
    console.log("PASS " + name);
  } catch (err) {
    fail++;
    console.log("FAIL " + name + " \u2014 " + (err && err.message));
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function save() {
  return {
    player: {
      name: "Rae Mercer", level: 7, life: 180, cash: 4000, xp: 0, hospitalUntil: 0,
      battle: { strength: 60, defense: 20, speed: 40, dexterity: 35 },
      equipped: { armor: "vest" }
    },
    rivals: [{ id: "r1", name: "Marla Voss", style: "brawler", level: 6, cash: 900, hp: 200,
      stats: { strength: 30, defense: 8, speed: 20, dexterity: 18 }, weapon: "knife", armor: "jacket" }]
  };
}

function fightApi() {
  return {
    maxLife: () => 300,
    armor: () => ({ name: "Riot Vest", armor: 6 }),
    item: (id) => id === "knife" ? { name: "Knife", damage: 4, armor: 0 }
      : id === "jacket" ? { name: "Jacket", damage: 0, armor: 3 } : null,
    lanes: () => [
      { lane: "short", label: "Short", name: "Bat", damage: 8, strength: 60, speed: 40, ready: true, throw: false },
      { lane: "temp", label: "Temporary", name: "Empty", damage: 0, strength: 0, speed: 0, ready: false, throw: true }
    ],
    css: () => {},
    close: () => {}
  };
}

function view(over) {
  return Object.assign({
    code: "ABC123", status: "live", round: 2, endsAt: Date.now() + 300000, serverNow: Date.now(),
    you: { seat: 0, name: "Rae Mercer", hp: 180, maxHp: 300, pick: null, down: false, fled: false,
      lanes: [{ lane: "short", label: "Short", name: "Bat", damage: 8, strength: 60, speed: 40, ready: true, throw: false }] },
    others: [{ seat: 1, name: "Silas Ito", hp: 200, maxHp: 240, down: false, fled: false }],
    enemy: { name: "Marla Voss", hp: 120, maxHp: 200, cash: 900 },
    cover: 0,
    log: [
      { n: 1, t: 0, text: "Rae Mercer squares up with Marla Voss.", kind: "meet" },
      { n: 2, t: 12, text: "Silas Ito pushes through the crowd and stands with Rae Mercer.", kind: "meet" },
      { n: 3, t: 46, text: "Rae Mercer swings the Bat at Marla Voss for 80.", kind: "hit" }
    ],
    result: null
  }, over || {});
}

function boot(opts) {
  const url = opts.url || "https://rift.test/";
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    url, runScripts: "outside-only", pretendToBeVisual: true
  });
  const w = dom.window;
  w.__rift = { state: save(), fight: fightApi() };
  // PvP ships 1v1 only: the group fight is reachable behind this switch, and
  // these checks are the engine's, so they open it first. The default - no
  // Backup, no room - is checked on its own at the end.
  if (!opts.solo) w.__riftGroupPvp = true;
  if (opts.lock) w.localStorage.setItem("rift.group", JSON.stringify(opts.lock));
  // jsdom has no clipboard; the fallback selection path is what a browser
  // without clipboard permission uses, and its success is what the note says.
  w.document.execCommand = () => true;
  const calls = [];
  w.fetch = (input, init) => {
    const url = String(input);
    const body = init && init.body ? JSON.parse(init.body) : null;
    calls.push({ url, method: (init && init.method) || "GET", body });
    const reply = opts.reply(url, body, calls);
    return Promise.resolve({ json: () => Promise.resolve(reply), ok: true, status: 200 });
  };
  w.eval(SOURCE);
  return { dom, w, calls, doc: w.document };
}

(async () => {
  /* ------------------------------------------------------- the join link */
  let joinCall = null;
  const host = boot({
    url: "https://rift.test/?join=ABC123",
    reply: (url, body) => {
      if (url.indexOf("/api/room/join") === 0) { joinCall = body; return { code: "ABC123", seat: 1, token: "t2", state: view() }; }
      if (url.indexOf("/api/room/state") === 0) return { state: view() };
      if (url.indexOf("/api/action") === 0) return { result: { win: true } };
      return { error: "unexpected " + url };
    }
  });
  await sleep(80);

  await ok("the link sends this player's own body into the room", () => {
    assert.ok(joinCall, "no join call");
    assert.strictEqual(joinCall.code, "ABC123");
    assert.strictEqual(joinCall.me.name, "Rae Mercer");
    assert.strictEqual(joinCall.me.hp, 180);
    assert.strictEqual(joinCall.me.maxHp, 300);
    assert.strictEqual(joinCall.me.lanes.length, 2);
    assert.strictEqual(joinCall.me.armor.name, "Riot Vest");
  });

  await ok("the fight is fought on the game's own fight screen, not a second window", () => {
    assert.strictEqual(host.doc.querySelectorAll(".rf-backdrop").length, 1, "one fight screen");
    assert.ok(host.doc.querySelector(".rf-backdrop .rf-shell"), "the fight frame");
    assert.strictEqual(host.doc.querySelector(".rg-name").textContent, "Marla Voss");
    assert.strictEqual(host.doc.querySelector(".rf-side.is-them .rg-them-name").textContent, "Marla Voss");
    assert.strictEqual(host.doc.querySelector(".rf-side.is-me .rg-you-name").textContent, "Rae Mercer");
  });

  await ok("the friend's life bar sits under yours in the same card", () => {
    const body = host.doc.querySelector(".rf-side.is-me .rf-body");
    const mates = body.querySelector(".rg-mates");
    assert.ok(mates, "no friends' bars");
    assert.ok(mates.previousElementSibling.classList.contains("rf-vitals"), "the friend goes under your bar");
    assert.strictEqual(mates.querySelectorAll(".rg-mate").length, 1);
    assert.ok(/Silas Ito/.test(mates.textContent));
    assert.ok(/200/.test(mates.textContent), "their own life, not yours");
  });

  await ok("one Action/Time table, with every line the room has", () => {
    const rows = host.doc.querySelectorAll(".rf-log .rf-rows li");
    assert.strictEqual(rows.length, 3);
    assert.ok(/pushes through the crowd/.test(rows[1].textContent));
    assert.strictEqual(rows[1].querySelector("time").textContent, "0:12", "the line's own clock");
    assert.strictEqual(rows[2].querySelector("time").textContent, "0:46");
  });

  await ok("the clock is the fight's clock", () => {
    assert.strictEqual(host.doc.querySelector(".rf-clock b").textContent, "05:00");
  });

  await ok("the fight is written into the save as a lock, not just a screen", () => {
    const lock = JSON.parse(host.w.localStorage.getItem("rift.group"));
    assert.strictEqual(lock.code, "ABC123");
    assert.strictEqual(lock.token, "t2");
  });

  await ok("a weapon box can be clicked and goes to the server", async () => {
    const box = host.doc.querySelector('[data-lane="short"]');
    assert.ok(box && !box.disabled, "the lane should be clickable");
    box.click();
    await sleep(30);
    const pick = host.calls.filter((c) => c.url.indexOf("/api/room/pick") === 0)[0];
    assert.ok(pick, "no pick call");
    assert.strictEqual(pick.body.lane, "short");
    assert.strictEqual(pick.body.token, "t2");
  });

  /* ------------------------------------------------------- polling + end */
  let settled = null;
  const done = boot({
    url: "https://rift.test/?join=ABC123",
    reply: (url, body) => {
      if (url.indexOf("/api/room/join") === 0) return { code: "ABC123", seat: 1, token: "t2", state: view() };
      if (url.indexOf("/api/room/state") === 0) {
        return { state: view({ status: "done", result: {
          kind: "win", winner: 0, mugSeat: 1, mug: 135,
          seats: [{ seat: 0, name: "Rae Mercer", hp: 180, maxHp: 300, taken: 120, down: false },
                  { seat: 1, name: "Silas Ito", hp: 0, maxHp: 240, taken: 240, down: false }],
          enemy: { name: "Marla Voss", taken: 200 }
        } }) };
      }
      if (url.indexOf("/api/action") === 0) { settled = body; return { result: { win: true } }; }
      return {};
    }
  });
  await sleep(80);
  await sleep(1700);

  await ok("the verdict is written into this seat's save exactly once", () => {
    assert.ok(settled, "no outcome applied");
    assert.strictEqual(settled.action, "groupOutcome");
    assert.strictEqual(settled.seat, 1);
    assert.strictEqual(settled.win, true);
    assert.strictEqual(settled.mug, 135);
    assert.strictEqual(settled.mugSeat, 1);
    assert.strictEqual(settled.enemyTaken, 200);
    assert.strictEqual(settled.taken, 240);
    const count = done.calls.filter((c) => c.url.indexOf("/api/action") === 0).length;
    assert.strictEqual(count, 1, "the save must not be paid twice");
  });

  await ok("the outcome is shown on the fight screen and the fight can be left", () => {
    const out = done.doc.querySelector(".rg-outcome");
    assert.ok(out && !out.hidden, "no outcome box");
    assert.ok(/Victory/.test(out.textContent));
    assert.ok(done.doc.querySelector('.rf-call [data-rg="flee"]').hidden, "Flee is gone once it is settled");
    const leave = done.doc.querySelector('[data-rg="leave"]');
    assert.ok(leave && !leave.hidden, "no leave button");
    leave.click();
    assert.strictEqual(done.w.localStorage.getItem("rift.group"), null);
    assert.strictEqual(done.doc.querySelector(".rf-backdrop"), null);
  });

  /* ------------------------------------------------------- calling backup */
  const db = boot({
    url: "https://rift.test/",
    reply: (url) => {
      if (url.indexOf("/api/room/create") === 0) {
        return { code: "ZZZ999", seat: 0, token: "t1", state: view({ status: "open", others: [], code: "ZZZ999" }) };
      }
      if (url.indexOf("/api/room/state") === 0) return { state: view({ status: "open", others: [], code: "ZZZ999" }) };
      return {};
    }
  });
  await sleep(40);

  await ok("a live fight offers a Backup button and no room is made until it is pressed", () => {
    const head = db.doc.createElement("header");
    head.className = "rf-head";
    head.innerHTML = '<div class="rf-grow"></div><button class="rf-x"></button>';
    db.doc.body.appendChild(head);
    // The solo screen it was on: the group fight takes this frame over.
    const solo = db.doc.createElement("div");
    solo.className = "rf-backdrop";
    solo.innerHTML = '<div class="rf-shell"></div>';
    db.doc.body.appendChild(solo);
    assert.strictEqual(db.w.localStorage.getItem("rift.group"), null);
    db.w.__riftGroup.offer("r1", function () {
      return { hp: 120, maxHp: 300, theirHp: 150, endsAt: Date.now() + 240000 };
    });
    const btn = db.doc.querySelector(".rg-backup");
    assert.ok(btn, "no backup button");
    assert.strictEqual(btn.textContent, "Backup");
    assert.ok(!db.calls.some((c) => c.url.indexOf("/api/room/create") === 0));
  });

  await ok("pressing it carries the fight as it stands into the room", async () => {
    db.doc.querySelector(".rg-backup").click();
    await sleep(40);
    const call = db.calls.filter((c) => c.url.indexOf("/api/room/create") === 0)[0];
    assert.ok(call, "no create call");
    assert.strictEqual(call.body.me.hp, 120, "current life, not the opening total");
    assert.strictEqual(call.body.me.maxHp, 300);
    assert.strictEqual(call.body.rival.name, "Marla Voss");
    assert.strictEqual(call.body.rival.hp, 150, "current life, not the opening total");
    assert.strictEqual(call.body.rival.cash, 900);
    assert.strictEqual(call.body.rival.weapon.name, "Knife");
    assert.strictEqual(call.body.rival.armor.armor, 3);
    assert.ok(call.body.remainingMs > 230000 && call.body.remainingMs <= 240000,
      "the room takes the rest of the fight's ten minutes: " + call.body.remainingMs);
  });

  await ok("the link is made and copied on the one press, with no box to dismiss", async () => {
    assert.strictEqual(db.doc.querySelectorAll(".rg-share-note").length, 0, "no share box");
    assert.strictEqual(db.doc.querySelectorAll(".rf-call input").length, 0, "no link field");
    assert.strictEqual(db.doc.querySelectorAll('[data-rg="copy"]').length, 0, "no copy button");
    const turn = db.doc.querySelector(".rf-turn");
    assert.ok(/Link copied/.test(turn.textContent), turn.textContent);
    const lock = JSON.parse(db.w.localStorage.getItem("rift.group"));
    assert.strictEqual(lock.seat, 0);
    assert.strictEqual(lock.rivalId, "r1");
  });

  await ok("the fight carries on in the same screen, with your friend's slot empty", () => {
    assert.strictEqual(db.doc.querySelectorAll(".rf-backdrop").length, 1, "the solo screen was replaced, not stacked");
    assert.strictEqual(db.doc.querySelectorAll(".rg-mate").length, 0, "nobody has joined yet");
    assert.ok(/No one has taken the other side/.test(db.doc.querySelector(".rf-turn").textContent));
  });

  /* --------------------------------------------------------- clock + resume */
  let polls = 0;
  const expired = boot({
    url: "https://rift.test/",
    lock: { code: "OLD111", seat: 0, token: "t0" },
    reply: (url) => {
      if (url.indexOf("/api/room/state") === 0) {
        polls++;
        return polls === 1 ? { state: view({ code: "OLD111", status: "open", others: [] }) }
          : { error: "That fight has ended." };
      }
      return {};
    }
  });
  await sleep(80);

  await ok("a reopened tab walks back into the fight it was in", () => {
    assert.ok(expired.doc.querySelector(".rf-backdrop"), "the fight should be on the screen again");
    assert.ok(expired.w.localStorage.getItem("rift.group"), "lock kept while the fight is still live");
  });

  await ok("when the server says the fight is gone the lock goes with it", async () => {
    await sleep(1700);
    assert.strictEqual(expired.w.localStorage.getItem("rift.group"), null, "stale lock should be cleared");
    assert.strictEqual(expired.doc.querySelector(".rf-backdrop"), null);
  });

  /* ------------------------------------------------- the solo-only default */
  // No switch, no group fight: the screen offers no way in, and a ?join= link
  // that is still floating around opens the game and no room.
  let soloJoin = null;
  const solo = boot({
    url: "https://rift.test/?join=ABC123",
    solo: true,
    reply: (url, body) => {
      if (url.indexOf("/api/room/join") === 0) { soloJoin = body; return { code: "ABC123", seat: 1, token: "t2", state: view() }; }
      if (url.indexOf("/api/room/state") === 0) return { state: view() };
      return {};
    }
  });
  await sleep(80);

  await ok("PvP is 1v1 for now: the group fight is off by default", () => {
    assert.strictEqual(solo.w.__riftGroup.soloOnly(), true);
  });

  await ok("a live fight offers no Backup button while it is off", () => {
    const head = solo.doc.createElement("header");
    head.className = "rf-head";
    head.innerHTML = '<div class="rf-grow"></div><button class="rf-x"></button>';
    solo.doc.body.appendChild(head);
    solo.w.__riftGroup.offer("r1", () => ({ hp: 120, maxHp: 300, theirHp: 150, endsAt: Date.now() + 240000 }));
    assert.strictEqual(solo.doc.querySelector(".rg-backup"), null, "a Backup button was drawn");
  });

  await ok("and a ?join= link opens the game, not a room", () => {
    assert.strictEqual(soloJoin, null, "the link joined a room");
    assert.strictEqual(solo.doc.querySelector(".rf-backdrop"), null, "a group fight was mounted");
  });

  await ok("calling the join in by hand does nothing either", () => {
    solo.w.__riftGroup.joinCode("ABC123");
    assert.strictEqual(soloJoin, null, "joinCode still reached the server");
  });

  console.log("\n" + pass + "/" + (pass + fail) + " group fight checks passed");
  if (fail) process.exit(1);
  process.exit(0);
})();
