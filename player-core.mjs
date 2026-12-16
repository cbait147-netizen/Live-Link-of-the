/* One player, one row. The handle rules are the game's own: the filter the
   rename action has always used, in the same order, so a name the game accepts
   is a name the server accepts. */

export const HANDLE_MIN = 3;
export const HANDLE_MAX = 18;
const ALLOWED = /[^A-Za-z0-9 _.\-']/g;

export function cleanHandle(raw) {
  const handle = String(raw == null ? "" : raw).replace(ALLOWED, "").trim().slice(0, HANDLE_MAX);
  if (handle.length < HANDLE_MIN) {
    return { ok: false, error: "Pick a name with at least three characters." };
  }
  return { ok: true, handle: handle };
}

export function publicPlayer(row) {
  return {
    id: row.id,
    handle: row.handle,
    created_at: row.created_at,
    donator_until: row.donator_until,
    banned: !!row.banned,
  };
}
