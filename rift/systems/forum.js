/* M39 - systems/forum.js
 *
 * The forum: the sections, the threads inside them, the replies and the karma
 * a reader can give a thread.
 *
 * Owns:  SECTIONS, KARMA_STEP, forum, sections, threads, thread, replies,
 *        reply, vote, karmaOf, seed, and the "forumReply" and "forumVote"
 *        actions.
 * Needs: RC.util, RC.events.
 * Exposes: RC.forum.
 *
 * Torn numbers: none. Torn publishes no forum page this build can copy, so the
 * shape of a section, a thread and a karma point is ours.
 *
 * Ours, not Torn's:
 *   - Five sections, each with its own note. Every thread counts its replies
 *     and carries the stamp of its last reply, so a section can print both.
 *   - A thread is opened by its id and prints every reply in order. A reply is
 *     the player's own text and lands on the thread at once.
 *   - One vote moves a thread's karma by one step, up or down, and the author's
 *     karma by the same step. A vote is local to this save.
 *   - The forum is filled from the rivals this save already carries, because
 *     there are no human players yet. A rival is a row, not a person, and the
 *     screen says so.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var SECTIONS = [
    { id: "general", name: "General", note: "The street talks. Anything goes that the wardens allow." },
    { id: "crime", name: "Crime & Punishment", note: "Jobs, jail time and who walked out of both." },
    { id: "trade", name: "Trading Post", note: "Bazaars, auctions and the price of a knife." },
    { id: "crews", name: "Factions", note: "Who is hiring, who is recruiting and who is at war." },
    { id: "guides", name: "Help & Guides", note: "Questions from new players and answers from old ones." }
  ];

  var KARMA_STEP = 1;

  function sectionById(id) {
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i];
    return null;
  }

  function forum(s) {
    if (!s.forum || typeof s.forum !== "object") s.forum = { threads: [], karma: {}, seq: 0, seeded: false };
    if (!Array.isArray(s.forum.threads)) s.forum.threads = [];
    if (!s.forum.karma || typeof s.forum.karma !== "object") s.forum.karma = {};
    if (typeof s.forum.seq !== "number") s.forum.seq = s.forum.threads.length;
    return s.forum;
  }

  function threads(s) {
    return forum(s).threads.slice().sort(function (a, b) { return b.at - a.at; });
  }

  function thread(s, id) {
    var list = forum(s).threads, i;
    for (i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function replies(th) {
    return ((th && th.replies) || []).slice().sort(function (a, b) { return a.at - b.at; });
  }

  function lastReplyAt(th) {
    var list = replies(th);
    return list.length ? list[list.length - 1].at : th.at;
  }

  /* A section row carries its own thread count and the stamp of the last reply
     in it, so the screen prints the module's figures and keeps none of its own. */
  function sections(s) {
    var all = forum(s).threads;
    return SECTIONS.map(function (sec) {
      var mine = all.filter(function (t) { return t.section === sec.id; });
      var last = null;
      mine.forEach(function (t) {
        var at = lastReplyAt(t);
        if (!last || at > last.at) last = { at: at, title: t.title, author: (replies(t).length ? replies(t)[replies(t).length - 1].author : t.author) };
      });
      return { id: sec.id, name: sec.name, note: sec.note, threads: mine.length, last: last };
    });
  }

  function threadsOf(s, section) {
    return threads(s).filter(function (t) { return !section || t.section === section; });
  }

  function karmaOf(s, name) { return Number(forum(s).karma[name]) || 0; }

  function reply(s, id, text) {
    var th = thread(s, id);
    if (!th) throw new util.Fail("There is no such thread.");
    var body = String(text || "").trim().slice(0, 1000);
    if (body.length < 2) throw new util.Fail("Write the reply first.");
    var f = forum(s);
    f.seq += 1;
    var row = { id: "post" + f.seq, author: (s.player && s.player.name) || "You", at: RC.env.now(), text: body, mine: true };
    if (!Array.isArray(th.replies)) th.replies = [];
    th.replies.push(row);
    if (RC.events && RC.events.append) {
      RC.events.append(s, "note", "You replied on the forum thread " + th.title + ".");
    }
    return { id: row.id, thread: th.id, at: row.at };
  }

  /* One vote moves the thread and its author by one step. The same reader can
     move a thread both ways, so a vote is a nudge and not a locked ballot. */
  function vote(s, id, dir) {
    var th = thread(s, id);
    if (!th) throw new util.Fail("There is no such thread.");
    var step = dir === "down" ? -KARMA_STEP : dir === "up" ? KARMA_STEP : 0;
    if (!step) throw new util.Fail("A vote is up or down.");
    var f = forum(s);
    th.karma = (Number(th.karma) || 0) + step;
    f.karma[th.author] = karmaOf(s, th.author) + step;
    return { id: th.id, karma: th.karma, author: th.author, authorKarma: f.karma[th.author] };
  }

  /* Ours: the forum the city opens with, written by the rivals on the save, so
     no section is empty. It runs once. */
  function seed(s) {
    var f = forum(s);
    if (f.seeded) return f.threads;
    f.seeded = true;
    var names = (s.rivals || []).filter(function (r) { return r && r.name; }).map(function (r) { return r.name; });
    if (!names.length) names = ["A neighbour"];
    var now = RC.env.now();
    var titles = {
      general: ["Anyone seen the new patrol route?", "Cheap rooms near the docks"],
      crime: ["Got caught on Water Street", "How long is a hospital stay?"],
      trade: ["Knives moving fast this week", "Auction prices are soft"],
      crews: ["Our crew is short one driver", "Why join a faction at all?"],
      guides: ["New here, where do I start?", "The gym ladder, explained"]
    };
    var bodies = {
      general: ["Two more vans on the north road since Monday. Keep your head down.", "The rooms by the docks are cheap for a reason. The roof leaks."],
      crime: ["Snatched a wallet and paid for it. Learn from me.", "A bed is a bed. The bill is the part nobody warns you about."],
      trade: ["The bazaar prices are climbing. Sell now if you have stock.", "Nobody is bidding. A knife went for a third of its shelf price."],
      crews: ["We need one more driver for the weekend. Ask around.", "A crew shares the respect. A lone wolf keeps all of it and none of the cover."],
      guides: ["Start at the gym, then take a job. Do not borrow cash on the first day.", "The gym ladder pays by the skill it adds, not by the number of sessions."]
    };
    var seq = 0;
    SECTIONS.forEach(function (sec, si) {
      var list = titles[sec.id] || [];
      list.forEach(function (title, ti) {
        var author = names[(si + ti) % names.length];
        var at = now - ((si + 1) * 6 + ti * 3) * 3600000;
        seq += 1;
        var th = { id: "thread" + seq, section: sec.id, title: title,
          body: (bodies[sec.id] || [""])[ti] || "", author: author, at: at,
          karma: (si + 1) * 2 + ti, replies: [] };
        var count = 2;
        for (var r = 0; r < count; r++) {
          var who = names[(si + ti + r + 1) % names.length];
          th.replies.push({ id: "post" + (++seq), author: who, at: at + (r + 1) * 1800000,
            text: r === 0 ? "Same here. It is the season for it." : "Ask " + names[(si + 2) % names.length] + ", they know the street." });
        }
        th.karma += count;
        f.threads.push(th);
        f.karma[author] = karmaOf(s, author) + th.karma;
      });
    });
    f.seq = seq;
    return f.threads;
  }

  RC.actions.register("forumReply", function (s, body) { return reply(s, body.thread, body.text); });
  RC.actions.register("forumVote", function (s, body) { return vote(s, body.thread, body.dir); });

  RC.forum = {
    SECTIONS: SECTIONS,
    KARMA_STEP: KARMA_STEP,
    forum: forum,
    sectionById: sectionById,
    sections: sections,
    threads: threads,
    threadsOf: threadsOf,
    thread: thread,
    replies: replies,
    reply: reply,
    vote: vote,
    karmaOf: karmaOf,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
