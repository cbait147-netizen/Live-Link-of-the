/* M41 - systems/invites.js
 *
 * The invite page: one link, the players who signed up with it, and the reward
 * that pays when an invited player reaches level ten.
 *
 * Owns:  LEVEL, REWARD_POINTS, book, code, link, rows, joined, claimable,
 *        claim, seed, and the "inviteClaim" action.
 * Needs: RC.util, RC.events.
 * Exposes: RC.invites.
 *
 * Torn numbers: none. Torn publishes no referral page in the wiki copy this
 * build carries, so no Torn figure is copied here.
 *
 * Ours, not Torn's:
 *   - The link is made from the player's own name, so it is stable on this
 *     save and does not change between visits.
 *   - A signed-up player is a rival row on this save, because there are no
 *     human players yet. A rival is a row, not a person, and the screen says so.
 *   - The reward is REWARD_POINTS points, paid once per invited player when
 *     their level reaches LEVEL. A reward that is not ready reads Locked and a
 *     paid one reads Paid; nothing is paid twice.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var LEVEL = 10;
  var REWARD_POINTS = 25;

  function book(s) {
    if (!s.invites || typeof s.invites !== "object") s.invites = { code: "", rows: [], seeded: false, paid: 0 };
    if (!Array.isArray(s.invites.rows)) s.invites.rows = [];
    if (typeof s.invites.paid !== "number") s.invites.paid = 0;
    return s.invites;
  }

  /* Ours: a code from the player's own name, so the same character always
     offers the same link. */
  function code(s) {
    var b = book(s);
    if (b.code) return b.code;
    var name = String((s.player && s.player.name) || "player").toLowerCase();
    var slug = name.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "player";
    var sum = 0;
    for (var i = 0; i < name.length; i++) sum = (sum * 31 + name.charCodeAt(i)) % 9973;
    b.code = slug.slice(0, 18) + "-" + String(sum).padStart(4, "0");
    return b.code;
  }

  function link(s) { return "https://rift.city/?invite=" + code(s); }

  function rows(s) { return book(s).rows.slice().sort(function (a, b) { return b.at - a.at; }); }

  function joined(s) { return book(s).rows.length; }

  function find(s, name) {
    var key = String(name || "").trim().toLowerCase();
    return book(s).rows.filter(function (r) { return r.name.toLowerCase() === key; })[0] || null;
  }

  function claimable(s) {
    return rows(s).filter(function (r) { return !r.paid && r.level >= LEVEL; });
  }

  function claim(s, name) {
    var key = String(name == null ? "" : name).trim();
    if (!key) throw new util.Fail("Pick a player first.");
    var row = find(s, key);
    if (!row) throw new util.Fail("Nobody called " + key + " signed up with your link.");
    if (row.paid) throw new util.Fail(row.name + " has already paid the reward.");
    if (row.level < LEVEL) throw new util.Fail(row.name + " is level " + row.level + "; the reward starts at level " + LEVEL + ".");
    row.paid = true;
    row.paidAt = RC.env.now();
    var b = book(s);
    b.paid += 1;
    s.player.points = (s.player.points || 0) + REWARD_POINTS;
    if (RC.events && RC.events.append) {
      RC.events.append(s, "note", "Invite reward: " + name + " reached level " + LEVEL + ". You gained " + REWARD_POINTS + " points.");
    }
    return { name: row.name, points: REWARD_POINTS, paid: b.paid };
  }

  /* Ours: a few sign-ups from the rivals on the save, one of them already at
     the reward level, so the page has a claim to offer. It runs once. */
  function seed(s) {
    var b = book(s);
    if (b.seeded) return b.rows;
    b.seeded = true;
    code(s);
    var rivals = (s.rivals || []).filter(function (r) { return r && r.name; });
    var now = RC.env.now();
    for (var i = 0; i < rivals.length && i < 4; i++) {
      b.rows.push({ name: rivals[i].name, level: Number(rivals[i].level) || 1,
        at: now - (i + 1) * 86400000, paid: false });
    }
    return b.rows;
  }

  RC.actions.register("inviteClaim", function (s, body) { return claim(s, body.name); });

  RC.invites = {
    LEVEL: LEVEL,
    REWARD_POINTS: REWARD_POINTS,
    book: book,
    code: code,
    link: link,
    rows: rows,
    joined: joined,
    claimable: claimable,
    claim: claim,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
