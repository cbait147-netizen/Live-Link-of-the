/* The group room, tested where it lives: the engine on its own, then the HTTP
   endpoints over a stand-in for D1. The fight is decided on the server, so these
   are the checks that matter - the two friends see one fight, the target turns
   between them, and only a body on the floor pays a mug. */
const assert = require("assert");
const path = require("path");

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

/* A small D1 that only understands the four statements the worker writes. */
function fakeDB() {
  const rows = new Map();
  return {
    rows,
    prepare(sql) {
      const stmt = {
        sql,
        args: [],
        bind(...args) { stmt.args = args; return stmt; },
        async first() {
          if (/^SELECT body FROM rift_rooms WHERE code = \?1/i.test(sql)) {
            const row = rows.get(stmt.args[0]);
            return row ? { body: row } : null;
          }
          return null;
        },
        async run() {
          if (/^INSERT INTO rift_rooms/i.test(sql)) {
            rows.set(stmt.args[0], stmt.args[1]);
            return { success: true };
          }
          if (/^DELETE FROM rift_rooms WHERE updated_at/i.test(sql)) {
            return { success: true };
          }
          return { success: true };
        }
      };
      return stmt;
    },
    async batch(list) {
      for (const s of list) await s.run();
      return [];
    }
  };
}

const host = {
  name: "Rae Mercer", level: 7, hp: 300, maxHp: 300,
  stats: { strength: 100, defense: 10, speed: 50, dexterity: 50 },
  armor: { name: "Riot Vest", armor: 0 },
  lanes: [{ lane: "short", label: "Short", name: "Bat", damage: 10, strength: 100, speed: 50, ready: true, throw: false }]
};
const friend = {
  name: "Silas Ito", level: 5, hp: 240, maxHp: 240,
  stats: { strength: 80, defense: 8, speed: 40, dexterity: 40 },
  armor: { name: "Coat", armor: 0 },
  lanes: [{ lane: "long", label: "Long", name: "Pipe", damage: 6, strength: 80, speed: 40, ready: true, throw: false }]
};
function rival(hp, cash) {
  return {
    name: "Marla Voss", style: "brawler", level: 6, cash: cash == null ? 1000 : cash, hp: hp || 200,
    stats: { strength: 10, defense: 5, speed: 10, dexterity: 10 },
    weapon: { name: "Knife", damage: 2 }, armor: { name: "Jacket", armor: 0 }
  };
}
const steady = () => 0.5;      // hits, never crits, average variance

(async () => {
  const core = await import(path.join(__dirname, "..", "room-core.mjs"));

  await ok("a room starts with one seat and the target in front of it", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival() });
    assert.strictEqual(s.status, "open");
    assert.strictEqual(s.seats.length, 1);
    assert.strictEqual(s.enemy.hp, 200);
    assert.strictEqual(s.endsAt - s.createdAt, core.ROOM_MS);
    assert.ok(/squares up with Marla Voss/.test(s.log[0].text));
  });

  await ok("a room takes the rest of the fight's clock, not a fresh ten minutes", () => {
    const now = Date.now();
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(), now: now, remainingMs: 4 * 60000 });
    assert.strictEqual(s.endsAt - now, 4 * 60000, "four minutes left is four minutes");
    assert.strictEqual(s.startedAt, now - 6 * 60000, "the fight started six minutes ago");
    assert.ok(core.view(s, 0, now).log.every((l) => typeof l.t === "number" && l.t >= 0),
      "every line carries its place in the fight");
  });

  await ok("a room never gets more than the ten minutes, or none at all", () => {
    const now = Date.now();
    assert.strictEqual(core.createRoom({ code: "A", host: host, rival: rival(), now: now, remainingMs: 99 * 60000 }).endsAt - now,
      core.ROOM_MS);
    assert.strictEqual(core.createRoom({ code: "A", host: host, rival: rival(), now: now, remainingMs: 4000 }).endsAt - now,
      core.MIN_ROOM_MS);
  });

  await ok("the second friend steps in and the room goes live", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival() });
    const out = core.joinRoom(s, friend);
    assert.strictEqual(out.seat, 1);
    assert.strictEqual(s.status, "live");
    assert.strictEqual(s.seats.length, 2);
    assert.strictEqual(s.seats[1].name, "Silas Ito");
  });

  await ok("a third body is turned away", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival() });
    core.joinRoom(s, friend);
    assert.ok(core.joinRoom(s, friend).error);
  });

  await ok("one friend's pick waits for the other before anything resolves", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(900) });
    core.joinRoom(s, friend);
    core.pick(s, 0, "short", steady);
    assert.strictEqual(s.round, 0);
    assert.strictEqual(s.enemy.hp, 900);
    core.pick(s, 1, "long", steady);
    assert.strictEqual(s.round, 1);
    assert.ok(s.enemy.hp < 900);
  });

  await ok("both swings land in seat order, then the target answers", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(900) });
    core.joinRoom(s, friend);
    core.pick(s, 0, "short", steady);
    core.pick(s, 1, "long", steady);
    const lines = s.log.map((l) => l.text);
    const rae = lines.findIndex((t) => /^Rae Mercer swings/.test(t));
    const silas = lines.findIndex((t) => /^Silas Ito swings/.test(t));
    const marla = lines.findIndex((t) => /^Marla Voss/.test(t));
    assert.ok(rae >= 0 && silas > rae && marla > silas, lines.join(" | "));
  });

  await ok("extra friends on him halve his guard (while distracted)", () => {
    assert.strictEqual(core.distracted(1), 1, "one attacker, no penalty");
    assert.strictEqual(core.distracted(2), 0.5, "two attackers, half guard");
    assert.strictEqual(core.distracted(3), 0.25, "three attackers, a quarter");
    assert.strictEqual(core.HIT_PARTS.length, 10, "the body table is there");
    assert.strictEqual(core.HIT_PARTS[0].mult, 1.75, "a head is the critical");
    assert.strictEqual(core.armourCut(40), 0.4, "armour 40 takes 40% off");
    assert.strictEqual(core.armourCut(999), 0.6, "and the cap holds");
  });

  await ok("the target turns to the other friend every round", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(9000, 0) });
    core.joinRoom(s, friend);
    core.pick(s, 0, "short", () => 0.1);
    core.pick(s, 1, "long", () => 0.1);
    const first = s.enemyTarget;
    core.pick(s, 0, "short", () => 0.1);
    core.pick(s, 1, "long", () => 0.1);
    assert.notStrictEqual(s.enemyTarget, first);
    const turns = s.log.filter((l) => /turns on/.test(l.text)).map((l) => l.text);
    assert.ok(/turns on Rae Mercer/.test(turns[0]), turns.join(" | "));
    assert.ok(/turns on Silas Ito/.test(turns[1]), turns.join(" | "));
  });

  await ok("zeroing the target pays a mug to the last hitter only", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(200, 1000) });
    core.joinRoom(s, friend);
    core.pick(s, 0, "short", steady);
    core.pick(s, 1, "long", steady);
    core.pick(s, 0, "short", steady);
    core.pick(s, 1, "long", steady);
    assert.strictEqual(s.status, "done");
    assert.strictEqual(s.result.kind, "win");
    assert.strictEqual(s.result.mug, 150);
    // Silas lands the blow that takes the last of the bar, so the mug is his.
    assert.strictEqual(s.result.mugSeat, 1);
    assert.strictEqual(s.result.seats.length, 2);
  });

  await ok("a bar that hits zero is a body on the floor", () => {
    const weak = { name: "Weak", level: 1, hp: 1, maxHp: 1, stats: { strength: 1, defense: 0, speed: 1, dexterity: 1 }, lanes: host.lanes };
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(9000) });
    core.joinRoom(s, weak);
    core.pick(s, 0, "short", () => 0.1);
    core.pick(s, 1, "short", () => 0.1);
    core.pick(s, 0, "short", () => 0.1);
    core.pick(s, 1, "short", () => 0.1);
    assert.ok(s.seats[1].down, "the weak friend should be down");
  });

  await ok("with nobody left standing the target keeps the prize", () => {
    const weak = (name) => ({ name: name, level: 1, hp: 1, maxHp: 1,
      stats: { strength: 1, defense: 0, speed: 1, dexterity: 1 }, lanes: host.lanes });
    const s = core.createRoom({ code: "AAA111", host: weak("Rae"), rival: rival(9000) });
    core.joinRoom(s, weak("Silas"));
    for (let i = 0; i < 6 && s.status !== "done"; i++) {
      if (!s.seats[0].down && !s.seats[0].fled) core.pick(s, 0, "short", () => 0.1);
      if (!s.seats[1].down && !s.seats[1].fled) core.pick(s, 1, "short", () => 0.1);
    }
    assert.strictEqual(s.status, "done");
    assert.strictEqual(s.result.kind, "loss");
    assert.strictEqual(s.result.mug, 0);
  });

  await ok("the clock compares friend one's bar with the target's, and pays no mug", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(200) });
    s.seats[0].hp = 150;              // 50% of 300
    s.enemy.hp = 60;                  // 30% of 200
    const out = core.timeout(s);
    assert.ok(out.done);
    assert.strictEqual(s.result.kind, "timeout");
    assert.strictEqual(s.result.win, true);
    assert.strictEqual(s.result.winner, 0);
    assert.strictEqual(s.result.mug, 0);
    assert.strictEqual(s.result.enemy.hospital, true);
    assert.strictEqual(s.result.seats[0].hospital, false);
  });

  await ok("the clock sends the weaker bar to hospital when it is yours", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(200) });
    s.seats[0].hp = 60;               // 20%
    s.enemy.hp = 180;                 // 90%
    core.timeout(s);
    assert.strictEqual(s.result.win, false);
    assert.strictEqual(s.result.seats[0].hospital, true);
    assert.strictEqual(s.result.enemy.hospital, false);
  });

  await ok("a break takes that friend out of the fight", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(9000) });
    core.joinRoom(s, friend);
    core.flee(s, 1);
    assert.ok(s.seats[1].fled);
    assert.strictEqual(s.status, "live");
    assert.ok(/breaks for the crowd/.test(s.log[s.log.length - 1].text));
  });

  await ok("a seat's view never carries the other seat's pick or token", () => {
    const s = core.createRoom({ code: "AAA111", host: host, rival: rival(9000) });
    core.joinRoom(s, friend);
    s.seats[0].token = "aaa";
    s.seats[1].token = "bbb";
    core.pick(s, 1, "long", steady);
    const v = core.view(s, 0);
    assert.strictEqual(v.others.length, 1);
    assert.deepStrictEqual(Object.keys(v.others[0]).sort(), ["down", "fled", "hp", "maxHp", "name", "seat"]);
    assert.strictEqual(JSON.stringify(v).indexOf("bbb"), -1);
    assert.strictEqual(v.you.lanes.length, 1);
  });

  /* ------------------------------------------------------------- over HTTP */
  const worker = (await import(path.join(__dirname, "..", "site-worker.mjs"))).default;
  const env = {
    DB: fakeDB(), ASSETS: { fetch: async () => new Response("asset") },
    FREEBUFF_CLIENT_ID: "test-client", FREEBUFF_ISSUER: "https://freebuff.com/oidc", APP_ORIGIN: "https://rift.test"
  };
  const call = (pathname, opts) => worker.fetch(new Request("https://rift.test" + pathname, opts), env);
  const post = (pathname, body) => call(pathname, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
  });

  const created = await (await post("/api/room/create", { me: host, rival: rival(400, 800) })).json();
  await ok("create hands back a code, a seat and a private token", () => {
    assert.ok(created.code && created.code.length === 6);
    assert.strictEqual(created.seat, 0);
    assert.ok(created.token && created.token.length > 20);
    assert.strictEqual(created.state.status, "open");
    assert.strictEqual(created.state.you.name, "Rae Mercer");
  });

  await ok("the host can read the fight back with the token", async () => {
    const res = await call("/api/room/state?code=" + created.code + "&token=" + created.token);
    assert.strictEqual(res.status, 200);
    const out = await res.json();
    assert.strictEqual(out.state.code, created.code);
  });

  await ok("the wrong token is locked out", async () => {
    const res = await call("/api/room/state?code=" + created.code + "&token=nope");
    assert.strictEqual(res.status, 403);
  });

  const joined = await (await post("/api/room/join", { code: created.code, me: friend })).json();
  await ok("the link puts the second friend in the same room", () => {
    assert.strictEqual(joined.seat, 1);
    assert.ok(joined.token && joined.token !== created.token);
    assert.strictEqual(joined.state.you.name, "Silas Ito");
    assert.strictEqual(joined.state.others.length, 1);
  });

  await ok("the host now sees the second bar in the same fight", async () => {
    const out = await (await call("/api/room/state?code=" + created.code + "&token=" + created.token)).json();
    assert.strictEqual(out.state.status, "live");
    assert.strictEqual(out.state.others[0].name, "Silas Ito");
    assert.strictEqual(out.state.others[0].maxHp, 240);
  });

  await ok("a third friend cannot squeeze in", async () => {
    const res = await post("/api/room/join", { code: created.code, me: friend });
    assert.strictEqual(res.status, 409);
  });

  await ok("one pick does not resolve until the other friend chooses", async () => {
    const first = await (await post("/api/room/pick", { code: created.code, token: created.token, lane: "short" })).json();
    assert.strictEqual(first.state.round, 0);
    assert.strictEqual(first.state.enemy.hp, 400);
    const second = await (await post("/api/room/pick", { code: created.code, token: joined.token, lane: "long" })).json();
    assert.strictEqual(second.state.round, 1);
    assert.ok(second.state.enemy.hp < 400);
  });

  await ok("the same friend cannot swing twice in a round", async () => {
    const first = await post("/api/room/pick", { code: created.code, token: created.token, lane: "short" });
    assert.strictEqual(first.status, 200);
    const again = await post("/api/room/pick", { code: created.code, token: created.token, lane: "short" });
    assert.strictEqual(again.status, 409);
    assert.ok(/already chose/.test((await again.json()).error));
    // Clear the committed pick so the rest of the checks start on their turn.
    await post("/api/room/pick", { code: created.code, token: joined.token, lane: "long" });
  });

  await ok("an empty lane is refused", async () => {
    const res = await post("/api/room/pick", { code: created.code, token: found(joined), lane: "temp" });
    assert.strictEqual(res.status, 409);
  });

  function found(seat) { return seat.token; }

  await ok("a stranger's token cannot drive someone else's seat", async () => {
    const res = await post("/api/room/pick", { code: created.code, token: "deadbeef", lane: "short" });
    assert.strictEqual(res.status, 403);
  });

  await ok("the static host still serves the game", async () => {
    const res = await call("/");
    assert.strictEqual(await res.text(), "asset");
  });

  console.log("\n" + pass + "/" + (pass + fail) + " group room checks passed");
  if (fail) process.exit(1);
})();
