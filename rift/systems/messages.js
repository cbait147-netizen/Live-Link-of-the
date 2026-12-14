/* M38 - systems/messages.js
 *
 * The mailbox: what arrived, what you sent, and the four kinds of letter.
 *
 * Owns:  TYPES, mail, inbox, sent, unread, send, read, seed, and the
 *        "mailSend" and "mailRead" actions.
 * Needs: RC.util, RC.events, RC.settings.
 * Exposes: RC.messages.
 *
 * Torn numbers: none. Torn publishes no mailbox rule this build can copy, so
 * the shape of a letter here is ours.
 *
 * Ours, not Torn's:
 *   - Four kinds: a normal letter, a faction newsletter, a company newsletter
 *     and an anonymous letter. A newsletter needs the faction or the company
 *     it speaks for, and an anonymous letter hides the sender from the reader.
 *   - A blocked name cannot be written to, and a letter from a blocked name is
 *     never put in the inbox. The block list is the settings screen's own.
 *   - The inbox is filled from the rivals this save already carries, because
 *     there are no human players yet. A rival is a row, not a person, and the
 *     screen says so.
 *   - A letter is local to this save. Nothing is sent over a network.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var TYPES = [
    { id: "normal", name: "Normal" },
    { id: "faction", name: "Faction newsletter" },
    { id: "company", name: "Company newsletter" },
    { id: "anonymous", name: "Anonymous" }
  ];

  function typeById(id) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i];
    return null;
  }

  function mail(s) {
    if (!s.mail || typeof s.mail !== "object") s.mail = { inbox: [], sent: [], seq: 0, seeded: false };
    if (!Array.isArray(s.mail.inbox)) s.mail.inbox = [];
    if (!Array.isArray(s.mail.sent)) s.mail.sent = [];
    if (typeof s.mail.seq !== "number") s.mail.seq = s.mail.inbox.length + s.mail.sent.length;
    return s.mail;
  }

  function inbox(s) { return mail(s).inbox.slice().sort(function (a, b) { return b.at - a.at; }); }
  function sent(s) { return mail(s).sent.slice().sort(function (a, b) { return b.at - a.at; }); }
  function unread(s) { return mail(s).inbox.filter(function (m) { return !m.read; }).length; }

  function find(s, id) {
    var m = mail(s), i;
    for (i = 0; i < m.inbox.length; i++) if (m.inbox[i].id === id) return m.inbox[i];
    for (i = 0; i < m.sent.length; i++) if (m.sent[i].id === id) return m.sent[i];
    return null;
  }

  function rivalNamed(s, name) {
    var key = String(name || "").trim().toLowerCase(), rows = s.rivals || [], i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i] && String(rows[i].name || "").toLowerCase() === key) return rows[i];
    }
    return null;
  }

  function send(s, to, subject, body, type) {
    var kind = typeById(type || "normal");
    if (!kind) throw new util.Fail("There is no letter called " + type + ".");
    var who = String(to || "").trim();
    if (!who) throw new util.Fail("Say who the letter is for.");
    if (who.toLowerCase() === String((s.player && s.player.name) || "").toLowerCase()) {
      throw new util.Fail("You cannot write to yourself.");
    }
    if (!rivalNamed(s, who)) throw new util.Fail("There is no player called " + who + ".");
    if (RC.settings && RC.settings.isBlocked(s, who)) throw new util.Fail(who + " is on your block list.");
    if (kind.id === "faction" && !(s.faction && s.faction.name)) throw new util.Fail("You are not in a faction.");
    if (kind.id === "company" && !(s.player && s.player.company)) throw new util.Fail("You do not run a company.");
    var title = String(subject || "").trim().slice(0, 80);
    if (title.length < 2) throw new util.Fail("Give the letter a subject.");
    var text = String(body || "").trim().slice(0, 2000);
    if (text.length < 2) throw new util.Fail("Write the letter first.");
    var m = mail(s);
    m.seq += 1;
    var from = kind.id === "anonymous" ? "Anonymous" : ((s.player && s.player.name) || "You");
    var row = { id: "mail" + m.seq, from: from, to: who, subject: title, body: text,
      type: kind.id, at: RC.env.now(), read: true, mine: true };
    m.sent.push(row);
    return { id: row.id, to: who, type: kind.id };
  }

  function read(s, id) {
    var row = find(s, id);
    if (!row) throw new util.Fail("There is no such letter.");
    row.read = true;
    return { id: row.id };
  }

  /* Ours: the inbox the city starts with, written by the rivals on the save. */
  function seed(s) {
    var m = mail(s);
    if (m.seeded) return m.inbox;
    m.seeded = true;
    var rivals = (s.rivals || []).filter(function (r) { return r && r.name; });
    var now = RC.env.now();
    var letters = [
      { from: "The Editor", subject: "Welcome to the Rift", type: "normal",
        body: "The paper prints what the city does. Send us a line when something happens worth reading." },
      { from: rivals[0] ? rivals[0].name : "A neighbour", subject: "You owe me a drink", type: "normal",
        body: "I saw you at the gym. Buy me a drink and we forget the rest." },
      { from: rivals[1] ? rivals[1].name : "A stranger", subject: "A quiet word", type: "anonymous",
        body: "Somebody is watching your bazaar. Keep the good stock in the back." }
    ];
    for (var i = 0; i < letters.length; i++) {
      m.seq += 1;
      m.inbox.push({ id: "mail" + m.seq, from: letters[i].from, to: (s.player && s.player.name) || "You",
        subject: letters[i].subject, body: letters[i].body, type: letters[i].type,
        at: now - (i + 1) * 3600000, read: false, mine: false });
    }
    return m.inbox;
  }

  RC.actions.register("mailSend", function (s, body) {
    return send(s, body.to, body.subject, body.body, body.type);
  });
  RC.actions.register("mailRead", function (s, body) { return read(s, body.id); });

  RC.messages = {
    TYPES: TYPES,
    typeById: typeById,
    mail: mail,
    inbox: inbox,
    sent: sent,
    unread: unread,
    find: find,
    send: send,
    read: read,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
