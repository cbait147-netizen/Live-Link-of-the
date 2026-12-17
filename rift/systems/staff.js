/* M41 - systems/staff.js
 *
 * The Rift City staff roster: fourteen members in role order, the duty list
 * for each role, each member's seeded last-login timestamp, the reviews a
 * player can leave on a row and the Careers tab's role descriptions.
 *
 * Owns:  ROSTER, DUTIES, ROLES, OUTCOMES, roster, byRole, memberById, review,
 *        saveReview, seed and the "staffReview" action.
 * Needs: RC.util, RC.env, RC.actions.
 * Exposes: RC.staff.
 *
 * The roster is ours, in Rift City's voice. The shape follows Torn's staff
 * page: a flat table in role order with a coloured right edge per role.
 *
 * Ours:
 *   - Last login is a timestamp on the save, seeded once from each member's
 *     own offset and formatted at render. No formatted string is stored.
 *   - A review is { outcome, note, at } on s.staff.reviews[memberId], with
 *     the note trimmed and limited to 240 characters.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var OUTCOMES = ["Commended", "Noted", "Complaint"];

  var ROSTER = [
    { id: "wren-calloway", name: "Wren Calloway", role: "Admin", duty: "City Management", seenMs: 33 * 60000 },
    { id: "dell-marrow", name: "Dell Marrow", role: "Admin", duty: "Player Support", seenMs: 668 * 86400000 },
    { id: "iris-vane", name: "Iris Vane", role: "Officer", duty: "Player Security and Wellbeing", seenMs: 2 * 3600000 },
    { id: "tobias-kerr", name: "Tobias Kerr", role: "Officer", duty: "Script Moderation", seenMs: 86400000 },
    { id: "mirela-stang", name: "Mirela Stang", role: "Officer", duty: "Appeals", seenMs: 601 * 86400000 },
    { id: "cass-rooke", name: "Cass Rooke", role: "Moderator", duty: "Moderating User Content", seenMs: 24 * 60000 },
    { id: "nadia-fenn", name: "Nadia Fenn", role: "Moderator", duty: "Moderating User Content", seenMs: 12 * 1000 },
    { id: "bram-oduya", name: "Bram Oduya", role: "Moderator", duty: "Forum Karma Review", seenMs: 7 * 3600000 },
    { id: "pia-sandoval", name: "Pia Sandoval", role: "Helper", duty: "Assisting Players", seenMs: 3 * 3600000 },
    { id: "ozzie-trapp", name: "Ozzie Trapp", role: "Helper", duty: "Public Moderation", seenMs: 45 * 60000 },
    { id: "lin-qureshi", name: "Lin Qureshi", role: "Helper", duty: "Assisting Players", seenMs: 5 * 86400000 },
    { id: "hattie-boone", name: "Hattie Boone", role: "Helper", duty: "In Training", seenMs: 12 * 60000 },
    { id: "ada-voss", name: "Ada Voss", role: "Developer", duty: "Development", seenMs: 90 * 60000 },
    { id: "kit-mbeki", name: "Kit Mbeki", role: "Developer", duty: "Quality Assurance", seenMs: 2 * 86400000 }
  ];

  var DUTIES = {
    Admin: ["City Management", "Player Support", "Product Management", "Community Relations"],
    Officer: ["Player Security and Wellbeing", "Script Moderation", "Appeals"],
    Moderator: ["Moderating User Content", "Forum Karma Review"],
    Helper: ["Assisting Players", "Public Moderation", "In Training"],
    Developer: ["Development", "Quality Assurance", "Server Administration", "Economy"]
  };

  var ROLE_ORDER = ["Admin", "Officer", "Moderator", "Helper", "Developer"];
  var CAREER_ASKS = {
    Admin: "A clear head, a steady hand and the trust of every player.",
    Officer: "A fair read of the facts and the courage to act on them.",
    Moderator: "Patience, good judgment and a calm word in a heated thread.",
    Helper: "Time to answer questions and a wish to help new players.",
    Developer: "Care with the code, an eye for detail and a tested change."
  };
  var ROLES = ROLE_ORDER.map(function (role) {
    return { role: role, does: DUTIES[role].join(", "), asks: CAREER_ASKS[role] };
  });

  function roster() {
    return ROSTER.slice();
  }

  function memberById(id) {
    for (var i = 0; i < ROSTER.length; i++) if (ROSTER[i].id === id) return ROSTER[i];
    return null;
  }

  function byRole() {
    return ROLE_ORDER.map(function (role) {
      return { role: role, members: ROSTER.filter(function (m) { return m.role === role; }) };
    });
  }

  function book(s) {
    if (!s.staff || typeof s.staff !== "object") s.staff = {};
    if (!s.staff.members || typeof s.staff.members !== "object") s.staff.members = {};
    if (!s.staff.reviews || typeof s.staff.reviews !== "object") s.staff.reviews = {};
    return s.staff;
  }

  function seed(s) {
    var st = book(s);
    var at = RC.env.now();
    ROSTER.forEach(function (m) {
      var row = st.members[m.id];
      if (!row || typeof row !== "object") row = st.members[m.id] = {};
      if (typeof row.lastLoginAt !== "number" || !isFinite(row.lastLoginAt)) {
        row.lastLoginAt = at - (Number(m.seenMs) || 0);
      }
    });
    return st;
  }

  function review(s, id) {
    var st = book(s);
    var row = st.reviews[id];
    return row && typeof row === "object" ? row : null;
  }

  function saveReview(s, id, outcome, note) {
    var m = memberById(id);
    if (!m) throw new util.Fail("There is no such staff member.");
    var pick = String(outcome == null ? "" : outcome).trim();
    if (OUTCOMES.indexOf(pick) < 0) throw new util.Fail("Choose Commended, Noted or Complaint.");
    var text = String(note == null ? "" : note).trim().slice(0, 240);
    var row = { outcome: pick, note: text, at: RC.env.now() };
    book(s).reviews[id] = row;
    return {
      id: id,
      review: row,
      lines: ["Saved a " + pick.toLowerCase() + " review for " + m.name + "."]
    };
  }

  RC.actions.register("staffReview", function (s, body) {
    return saveReview(s, body && body.id, body && body.outcome, body && body.note);
  });

  RC.staff = {
    ROSTER: ROSTER,
    DUTIES: DUTIES,
    ROLES: ROLES,
    OUTCOMES: OUTCOMES,
    roster: roster,
    byRole: byRole,
    memberById: memberById,
    review: review,
    saveReview: saveReview,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
