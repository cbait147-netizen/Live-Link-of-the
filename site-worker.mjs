// Rift City host: the static game, plus the one thing a browser cannot hold on
// its own - a fight with two people on the same side. Rooms live in D1 so both
// friends read the same bars and the same log, whichever phone opened the link.
import {
  createRoom, joinRoom, pick, flee, view, timeout, findSeat
} from "./room-core.mjs";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode(n = 6) {
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  for (let i = 0; i < n; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function makeToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

let ready = null;
function schema(env) {
  if (!ready) {
    ready = env.DB.batch([
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS rift_rooms (code TEXT PRIMARY KEY, body TEXT NOT NULL, updated_at INTEGER NOT NULL)"
      )
    ]).catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

async function load(env, code) {
  const row = await env.DB.prepare("SELECT body FROM rift_rooms WHERE code = ?1")
    .bind(String(code || "").toUpperCase())
    .first();
  if (!row || !row.body) return null;
  try {
    return JSON.parse(row.body);
  } catch (e) {
    return null;
  }
}

async function store(env, state) {
  await env.DB.prepare(
    "INSERT INTO rift_rooms (code, body, updated_at) VALUES (?1, ?2, ?3) " +
    "ON CONFLICT(code) DO UPDATE SET body = ?2, updated_at = ?3"
  ).bind(state.code, JSON.stringify(state), Date.now()).run();
}

function seatFor(state, token) {
  if (!state || !token) return null;
  for (const s of state.seats) if (s.token && s.token === token) return s.seat;
  return null;
}

async function body(request) {
  try {
    return await request.json();
  } catch (e) {
    return {};
  }
}

async function roomApi(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "");
  await schema(env);

  if (path === "/api/room/create" && request.method === "POST") {
    const input = await body(request);
    if (!input.me || !input.rival) return json({ error: "Nothing to fight over." }, 400);
    const state = createRoom({
      code: makeCode(), host: input.me, rival: input.rival, remainingMs: input.remainingMs
    });
    state.seats[0].token = makeToken();
    await store(env, state);
    // Old rooms are swept on the way past so the table does not grow forever.
    await env.DB.prepare("DELETE FROM rift_rooms WHERE updated_at < ?1")
      .bind(Date.now() - 6 * 60 * 60 * 1000).run().catch(() => {});
    return json({
      code: state.code,
      seat: 0,
      token: state.seats[0].token,
      state: view(state, 0)
    });
  }

  if (path === "/api/room/join" && request.method === "POST") {
    const input = await body(request);
    const state = await load(env, input.code);
    if (!state) return json({ error: "That link has expired." }, 404);
    const joined = joinRoom(state, input.me);
    if (joined.error) return json({ error: joined.error }, 409);
    const seat = findSeat(state, joined.seat);
    seat.token = makeToken();
    await store(env, state);
    return json({ code: state.code, seat: joined.seat, token: seat.token, state: view(state, joined.seat) });
  }

  if (path === "/api/room/state" && request.method === "GET") {
    const state = await load(env, url.searchParams.get("code"));
    if (!state) return json({ error: "That fight has ended." }, 404);
    const seat = seatFor(state, url.searchParams.get("token"));
    if (seat == null) return json({ error: "You are not in this fight." }, 403);
    const before = state.status;
    if (before !== "done" && Date.now() >= state.endsAt) {
      timeout(state);
      await store(env, state);
    }
    return json({ state: view(state, seat) });
  }

  if (path === "/api/room/pick" && request.method === "POST") {
    const input = await body(request);
    const state = await load(env, input.code);
    if (!state) return json({ error: "That fight has ended." }, 404);
    const seat = seatFor(state, input.token);
    if (seat == null) return json({ error: "You are not in this fight." }, 403);
    if (state.status !== "done" && Date.now() >= state.endsAt) timeout(state);
    const out = pick(state, seat, input.lane);
    if (out.error) {
      await store(env, state);
      return json({ error: out.error }, 409);
    }
    await store(env, state);
    return json({ state: view(state, seat) });
  }

  if (path === "/api/room/flee" && request.method === "POST") {
    const input = await body(request);
    const state = await load(env, input.code);
    if (!state) return json({ error: "That fight has ended." }, 404);
    const seat = seatFor(state, input.token);
    if (seat == null) return json({ error: "You are not in this fight." }, 403);
    const out = flee(state, seat);
    if (out.error) return json({ error: out.error }, 409);
    await store(env, state);
    return json({ state: view(state, seat) });
  }

  return json({ error: "Unknown room call." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/room/")) {
      try {
        return await roomApi(request, env, url);
      } catch (err) {
        return json({ error: "The street is having trouble. Try again." }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
