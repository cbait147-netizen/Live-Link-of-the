/* === Group fight room engine ===
   A fight with more than one person on a side cannot live in a browser: two
   players would each have their own copy of the bars and the log, and the whole
   point of the link is that they are looking at the same fight. So the fight
   lives here instead, on the server, and the browsers only render what this
   file decides.

   Everything in this module is a pure function over a plain state object, so it
   runs identically in the Worker, in node tests, and anywhere else. The damage,
   the hit roll and the crit are the game's own numbers, copied so a group fight
   reads exactly like a solo one.

   The shape one room keeps:

     { code, createdAt, endsAt, status, round, cover,
       enemy: { name, style, cash, level, hp, maxHp, stats, weapon, armor },
       seats: [ { seat, name, level, hp, maxHp, stats, armor, lanes, pick,
                  down, fled, joinedAt } ],
       enemyTarget, log: [ { n, text, kind } ], result }

   status: "open" while one friend is seated, "live" once two are, "done" after
   the verdict. A room is never reopened - the fight is spent. */

export const ROOM_MS = 10 * 60 * 1000;
// A room may only take the rest of a fight that is already running, so the
// shortest usable clock is a minute rather than nothing at all.
export const MIN_ROOM_MS = 60 * 1000;
export const MUG_PCT = 0.15;
export const SMOKE_TURNS = 5;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (n) => Math.round(n);

/* The game's own dice, so a group round and a solo round agree. */
export function hitChance(spd, dex, acc) {
  const mine = spd + (+acc || 0);
  return clamp(0.55 + ((mine - dex) / Math.max(1, mine + dex)) * 0.4, 0.2, 0.94);
}

/* Torn's body table, at the game's own scale: a clean body shot is the
   baseline, a head/throat/heart is the critical, limbs are worth less and a
   hand or a foot is a graze. Two draws, in the order the old crit and spread
   used, so a seated round still replays the same way. */
export const HIT_PARTS = [
  { part: "head", mult: 1.75, label: "the head" },
  { part: "throat", mult: 1.75, label: "the throat" },
  { part: "heart", mult: 1.75, label: "the heart" },
  { part: "chest", mult: 1, label: "the chest" },
  { part: "stomach", mult: 1, label: "the stomach" },
  { part: "groin", mult: 1, label: "the groin" },
  { part: "arm", mult: 0.5, label: "an arm" },
  { part: "leg", mult: 0.5, label: "a leg" },
  { part: "hand", mult: 0.35, label: "a hand" },
  { part: "foot", mult: 0.35, label: "a foot" }
];

export function rollHitPart(crit, v) {
  if (crit) return v < 0.5 ? HIT_PARTS[0] : v < 0.8 ? HIT_PARTS[1] : HIT_PARTS[2];
  if (v < 0.37) return HIT_PARTS[3];
  if (v < 0.58) return HIT_PARTS[4];
  if (v < 0.65) return HIT_PARTS[5];
  if (v < 0.78) return HIT_PARTS[6];
  if (v < 0.90) return HIT_PARTS[7];
  if (v < 0.95) return HIT_PARTS[8];
  return HIT_PARTS[9];
}

/* Armour is a rating, and a rating is the percentage it takes off a hit. */
export function armourCut(armour) {
  return clamp((+armour || 0) / 100, 0, 0.6);
}

export function damage(str, weapon, def, armour, rnd = Math.random) {
  const crit = rnd() < 0.10;
  const v = rnd();
  const part = rollHitPart(crit, v);
  const raw = str * 1.15 + weapon * 2.2;
  const dmg = (raw * (0.85 + 0.3 * v) * part.mult - (def || 0) * 0.55) * (1 - armourCut(armour));
  return { dmg: Math.max(1, round(dmg)), crit: crit, part: part.part, label: part.label, mult: part.mult };
}

/* "While distracted": every extra friend on the other side halves the guard of
   the one they are all swinging at. One attacker, no change; two, half defence
   and half dexterity; three, a quarter of each. */
export function distracted(attackers) {
  return Math.pow(0.5, Math.max(0, (+attackers || 1) - 1));
}

function say(state, text, kind) {
  state.log.push({ n: state.log.length + 1, at: Date.now(), text: text, kind: kind || "line" });
}

function stats(raw) {
  const s = raw || {};
  return {
    strength: +s.strength || 1,
    defense: +s.defense || 1,
    speed: +s.speed || 1,
    dexterity: +s.dexterity || 1
  };
}

/* Lanes are the weapon boxes the player already knows: each one carries its own
   strength and speed because a bat and a rifle do not swing the same way. The
   temp lane throws instead of swinging. */
function lanesOf(raw) {
  const out = [];
  const list = Array.isArray(raw) ? raw : [];
  for (const l of list) {
    if (!l || !l.lane) continue;
    out.push({
      lane: String(l.lane),
      label: String(l.label || l.lane),
      name: String(l.name || "Empty"),
      damage: +l.damage || 0,
      accuracy: +l.accuracy || 0,
      strength: +l.strength || 1,
      speed: +l.speed || 1,
      ready: !!l.ready,
      throw: !!l.throw
    });
  }
  return out;
}

function seatOf(fighter, seat, now) {
  return {
    seat: seat,
    name: String((fighter && fighter.name) || (seat === 0 ? "Friend" : "Backup")).slice(0, 18),
    level: +(fighter && fighter.level) || 1,
    hp: Math.max(1, round(+(fighter && fighter.hp) || 100)),
    maxHp: Math.max(1, round(+(fighter && fighter.maxHp) || 100)),
    stats: stats(fighter && fighter.stats),
    armor: {
      name: String((fighter && fighter.armor && fighter.armor.name) || "No armour"),
      armor: +((fighter && fighter.armor && fighter.armor.armor) || 0)
    },
    lanes: lanesOf(fighter && fighter.lanes),
    pick: null,
    down: false,
    fled: false,
    joinedAt: now
  };
}

function enemyOf(rival) {
  const r = rival || {};
  const weapon = r.weapon || {};
  const armor = r.armor || {};
  const maxHp = Math.max(1, round(+r.hp || +r.maxHp || 110));
  return {
    name: String(r.name || "the target").slice(0, 24),
    style: String(r.style || "brawler"),
    cash: Math.max(0, round(+r.cash || 0)),
    level: +r.level || 1,
    hp: maxHp,
    maxHp: maxHp,
    stats: stats(r.stats),
    weapon: { name: String(weapon.name || "Bare hands"), damage: +weapon.damage || 0 },
    armor: { name: String(armor.name || "No armour"), armor: +armor.armor || 0 }
  };
}

export function createRoom(opts) {
  const now = (opts && opts.now) || Date.now();
  // The ten minutes belong to the fight, not to the room: a friend called in
  // five minutes into a scrap gets the five minutes that are left, and the
  // room's clock and the host's clock are the same clock.
  const asked = +((opts && opts.remainingMs) || 0);
  const span = clamp(asked || ROOM_MS, MIN_ROOM_MS, ROOM_MS);
  const state = {
    code: String((opts && opts.code) || ""),
    createdAt: now,
    startedAt: now - (ROOM_MS - span),
    endsAt: now + span,
    status: "open",
    round: 0,
    cover: 0,
    enemy: enemyOf(opts && opts.rival),
    seats: [seatOf(opts && opts.host, 0, now)],
    enemyTarget: 0,
    log: [],
    result: null
  };
  say(state, state.seats[0].name + " squares up with " + state.enemy.name + ".", "meet");
  return state;
}

/* The second friend steps in on the same terms as the first: their own body,
   their own bar, their own weapon boxes. A room holds two seats and no more. */
export function joinRoom(state, fighter, now = Date.now()) {
  if (!state) return { error: "That fight is gone." };
  if (state.status === "done") return { error: "That fight is already over." };
  if (state.seats.length >= 2) return { error: "Both seats in that fight are taken." };
  const seat = seatOf(fighter, 1, now);
  state.seats.push(seat);
  state.status = "live";
  say(state, seat.name + " pushes through the crowd and stands with " + state.seats[0].name + ".", "meet");
  return { seat: 1 };
}

export function findSeat(state, tokenSeat) {
  if (!state) return null;
  for (const s of state.seats) if (s.seat === tokenSeat) return s;
  return null;
}

function activeSeats(state) {
  return state.seats.filter((s) => !s.down && !s.fled && s.hp > 0);
}

function laneOf(seat, laneId) {
  for (const l of seat.lanes) if (l.lane === laneId) return l;
  return null;
}

/* A pick is a commitment, not a preview: it is stored until the other friend
   has also chosen, and then both swings resolve together. */
export function pick(state, seatNo, laneId, rnd = Math.random) {
  if (!state) return { error: "That fight is gone." };
  if (state.status === "done") return { error: "That fight is already over." };
  const seat = findSeat(state, seatNo);
  if (!seat) return { error: "You are not in this fight." };
  if (seat.down || seat.fled) return { error: "You are out of this fight." };
  const lane = laneOf(seat, laneId);
  if (!lane) return { error: "That lane is empty." };
  if (!lane.ready) return { error: "You have nothing in that lane." };
  if (seat.pick) return { error: "You already chose this round." };
  seat.pick = lane.lane;
  const waiting = activeSeats(state).filter((s) => !s.pick);
  if (waiting.length === 0) resolve(state, rnd);
  return { ok: true };
}

function swing(state, seat, lane, rnd) {
  const enemy = state.enemy;
  const onHim = distracted(activeSeats(state).filter((s) => !s.down && !s.fled).length);
  if (lane.throw) {
    state.cover = SMOKE_TURNS;
    say(state, seat.name + " throws the " + lane.name + ". " + enemy.name + " loses sight of the fight.", "throw");
    return;
  }
  if (rnd() < hitChance(lane.speed, enemy.stats.dexterity * onHim, lane.accuracy)) {
    const d = damage(lane.strength, lane.damage, enemy.stats.defense * onHim, enemy.armor.armor, rnd);
    enemy.hp = Math.max(0, enemy.hp - d.dmg);
    say(state, seat.name + " swings the " + lane.name + " into " + d.label + " of " + enemy.name +
      " for " + d.dmg + (d.crit ? " (critical)" : "") + ".", "hit");
    if (enemy.hp <= 0) state.lastHit = seat.seat;
  } else {
    say(state, seat.name + " swings the " + lane.name + " and misses " + enemy.name + ".", "miss");
  }
}

/* Their move: one swing a round at whoever they are facing, and they turn to the
   other friend next round - two people in front of you means you cannot keep
   your guard on one of them. */
function enemyMove(state, rnd) {
  const enemy = state.enemy;
  if (enemy.hp <= 0) return;
  const live = activeSeats(state);
  if (!live.length) return;
  let target = state.enemyTarget;
  if (!live.some((s) => s.seat === target)) target = live[0].seat;
  const seat = findSeat(state, target);
  const cover = state.cover > 0;
  if (cover) state.cover--;
  const chance = hitChance(enemy.stats.speed, seat.stats.dexterity) * (cover ? 0.7 : 1);
  if (rnd() < chance) {
    const d = damage(enemy.stats.strength, enemy.weapon.damage, seat.stats.defense, seat.armor.armor, rnd);
    seat.hp = Math.max(0, seat.hp - d.dmg);
    say(state, enemy.name + " turns on " + seat.name + " and catches them in " + d.label +
      " for " + d.dmg + (d.crit ? " (critical)" : "") + ".", "hit");
    if (seat.hp <= 0) {
      seat.down = true;
      say(state, seat.name + " goes down in the street.", "down");
    }
  } else {
    say(state, enemy.name + " swings at " + seat.name + " and misses.", "miss");
  }
  const next = live.filter((s) => s.seat !== seat.seat && s.hp > 0);
  state.enemyTarget = next.length ? next[0].seat : seat.seat;
}

function settleWin(state, winnerSeat) {
  const enemy = state.enemy;
  const mug = Math.max(0, round(enemy.cash * MUG_PCT));
  enemy.hp = 0;
  state.status = "done";
  state.result = {
    kind: "win",
    winner: winnerSeat,
    mugSeat: winnerSeat,
    mug: mug,
    seats: state.seats.map((s) => ({
      seat: s.seat,
      name: s.name,
      hp: s.hp,
      maxHp: s.maxHp,
      taken: Math.max(0, s.maxHp - s.hp),
      down: s.down
    })),
    enemy: { name: enemy.name, taken: enemy.maxHp }
  };
  say(state, enemy.name + " hits the ground. " + seatName(state, winnerSeat) + " takes the prize.", "end");
}

function seatName(state, seatNo) {
  const s = findSeat(state, seatNo);
  return s ? s.name : "Nobody";
}

function settleLoss(state) {
  state.status = "done";
  state.result = {
    kind: "loss",
    winner: null,
    mugSeat: null,
    mug: 0,
    seats: state.seats.map((s) => ({
      seat: s.seat,
      name: s.name,
      hp: s.hp,
      maxHp: s.maxHp,
      taken: Math.max(0, s.maxHp - s.hp),
      down: s.down || s.fled
    })),
    enemy: { name: state.enemy.name, taken: Math.max(0, state.enemy.maxHp - state.enemy.hp) }
  };
  say(state, "Nobody on your side is still standing. " + state.enemy.name + " walks off with it.", "end");
}

/* The ten minutes run out. No one was dropped, so the fight is decided on the
   two bars that started it - friend one and the target - and the lower one goes
   to hospital. No prize changes hands without a body on the floor. */
export function timeout(state, rnd = Math.random) {
  if (!state || state.status === "done") return { done: state && state.status === "done" };
  const host = findSeat(state, 0);
  const enemy = state.enemy;
  const mine = host && !host.fled ? host.hp / Math.max(1, host.maxHp) : 0;
  const theirs = enemy.hp / Math.max(1, enemy.maxHp);
  // Level bars leave nobody lower, and a stalemate is not a loss.
  const win = mine >= theirs;
  state.status = "done";
  state.result = {
    kind: "timeout",
    win: win,
    winner: win ? 0 : null,
    mugSeat: null,
    mug: 0,
    seats: state.seats.map((s) => ({
      seat: s.seat,
      name: s.name,
      hp: s.hp,
      maxHp: s.maxHp,
      taken: Math.max(0, s.maxHp - s.hp),
      down: s.down || s.fled,
      hospital: win ? false : s.seat === 0 && !s.down
    })),
    enemy: {
      name: enemy.name,
      taken: Math.max(0, enemy.maxHp - enemy.hp),
      hospital: win
    }
  };
  say(state, "Ten minutes gone. The street empties out, and the doctors pick up " +
    (win ? enemy.name : (host ? host.name : "your side")) + ".", "end");
  return { done: true };
}

/* One round: every friend swings, then the target answers one of them. Round
   order is fixed and visible, the same way a solo fight is written. */
export function resolve(state, rnd = Math.random) {
  state.round++;
  const seats = activeSeats(state);
  for (const seat of seats) {
    const lane = laneOf(seat, seat.pick || "");
    if (lane) swing(state, seat, lane, rnd);
    seat.pick = null;
    if (state.enemy.hp <= 0) break;
  }
  if (state.enemy.hp <= 0) {
    settleWin(state, state.lastHit == null ? 0 : state.lastHit);
    return;
  }
  enemyMove(state, rnd);
  if (state.enemy.hp <= 0) {
    settleWin(state, state.lastHit == null ? 0 : state.lastHit);
    return;
  }
  if (!activeSeats(state).length) settleLoss(state);
}

/* A successful break leaves the fight; a friend leaving takes their bar with
   them, and the last one out ends the room. */
export function flee(state, seatNo) {
  if (!state) return { error: "That fight is gone." };
  if (state.status === "done") return { error: "That fight is already over." };
  const seat = findSeat(state, seatNo);
  if (!seat) return { error: "You are not in this fight." };
  seat.fled = true;
  seat.pick = null;
  say(state, seat.name + " breaks for the crowd and is gone.", "flee");
  if (!activeSeats(state).length) settleLoss(state);
  return { ok: true };
}

/* What one seat is allowed to see. Picks are hidden until the round resolves -
   otherwise the second friend can read the first one's move before choosing. */
export function view(state, seatNo, now = Date.now()) {
  if (!state) return null;
  const you = findSeat(state, seatNo) || null;
  return {
    code: state.code,
    status: state.status,
    round: state.round,
    endsAt: state.endsAt,
    now: now,
    serverNow: now,
    you: you ? {
      seat: you.seat,
      name: you.name,
      hp: Math.max(0, round(you.hp)),
      maxHp: round(you.maxHp),
      lanes: you.lanes,
      pick: you.pick,
      down: you.down,
      fled: you.fled
    } : null,
    others: state.seats.filter((s) => !you || s.seat !== you.seat).map((s) => ({
      seat: s.seat,
      name: s.name,
      hp: Math.max(0, round(s.hp)),
      maxHp: round(s.maxHp),
      down: s.down,
      fled: s.fled
    })),
    enemy: {
      name: state.enemy.name,
      hp: Math.max(0, round(state.enemy.hp)),
      maxHp: round(state.enemy.maxHp),
      cash: state.enemy.cash
    },
    cover: state.cover,
    log: state.log.slice(-40).map((l) => ({
      n: l.n,
      text: l.text,
      kind: l.kind,
      // Seconds into the fight, so a log line called at 4:12 into a scrap reads
      // the same on both phones.
      t: Math.max(0, Math.round(((l.at || state.createdAt) - (state.startedAt || state.createdAt)) / 1000))
    })),
    result: state.result
  };
}
