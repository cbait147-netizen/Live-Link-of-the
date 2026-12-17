/* M39 - systems/forum.js
 *
 * The forum: four sections, forty-six board rows, the threads inside a board,
 * the replies and the karma a reader can give a thread.
 *
 * Owns:  SECTIONS, NOTES, KARMA_STEP, forum, sections, threads, threadsOf,
 *        allBoards, sectionById, boardById, thread, replies, reply, vote,
 *        karmaOf, maxKarma, newThread, seed, and the "forumReply", "forumVote"
 *        and "forumNewThread" actions.
 * Needs: RC.util, RC.events.
 * Exposes: RC.forum.
 *
 * Issue #92: the board counts are the captured figures and do not move when a
 * thread is posted. A board's page strip follows the save's own threads at 30
 * a page. Every board is seeded with one thread and two replies from the
 * rivals on the save, so no board prints an empty Last Poster.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* The five notes the old sections carried stay in the module, undrawn, as
     issue #92 asks. Torn's board rows carry no note. */
  var NOTES = {
    general: "The street talks. Anything goes that the wardens allow.",
    crime: "Jobs, jail time and who walked out of both.",
    trade: "Bazaars, auctions and the price of a knife.",
    crews: "Who is hiring, who is recruiting and who is at war.",
    guides: "Questions from new players and answers from old ones."
  };

  var SECTIONS = [
    { id: "announcements", name: "Announcements", boards: [
      { id: "announcements", name: "Announcements", count: 860, glyph: "megaphone" }
    ] },
    { id: "myforums", name: "My Forums", boards: [
      { id: "newplayers", name: "New Players", count: 10087, glyph: "sprout" }
    ] },
    { id: "main", name: "Main Forums", boards: [
      { id: "general", name: "General Discussion", count: 28050, glyph: "bubble" },
      { id: "nonrelated", name: "Non-related Forums", count: 17034, glyph: "grid4" },
      { id: "crime", name: "Questions & Answers", count: 51307, glyph: "question" },
      { id: "guides", name: "Tutorials & Guides", count: 2420, glyph: "book" },
      { id: "trade", name: "Trading Post", count: 68985, glyph: "arrows" },
      { id: "fungames", name: "Fun & Games", count: 9338, glyph: "die" },
      { id: "communityevents", name: "Community Events", count: 314, glyph: "pennant" },
      { id: "achievements", name: "Achievements", count: 9918, glyph: "rosette" },
      { id: "crews", name: "Faction Discussion", count: 5308, glyph: "shieldchat" },
      { id: "factionrecruitment", name: "Faction Recruitment", count: 20102, glyph: "shieldplus" },
      { id: "companydiscussion", name: "Company Discussion", count: 19389, glyph: "towerchat" },
      { id: "companyrecruitment", name: "Company Recruitment", count: 77026, glyph: "towerplus" },
      { id: "attacking", name: "Attacking", count: 19376, glyph: "batons" },
      { id: "stockmarket", name: "Stock Market", count: 8953, glyph: "bars" },
      { id: "properties", name: "Properties", count: 10640, glyph: "house" },
      { id: "gambling", name: "Gambling", count: 3822, glyph: "chips" },
      { id: "poker", name: "Poker", count: 692, glyph: "card" },
      { id: "racing", name: "Racing", count: 2527, glyph: "chequer" },
      { id: "missions", name: "Missions", count: 1229, glyph: "target" },
      { id: "graphics", name: "Graphics", count: 8516, glyph: "frame" },
      { id: "tools", name: "Tools & Userscripts", count: 3284, glyph: "wrench" },
      { id: "discord", name: "Discord", count: 766, glyph: "headset" },
      { id: "api", name: "API Development", count: 1068, glyph: "code" },
      { id: "bugs", name: "Bugs & Issues", count: 69442, glyph: "beetle" },
      { id: "suggestions", name: "Suggestions", count: 26267, glyph: "bulb" },
      { id: "graveyard", name: "Graveyard", count: 35085, glyph: "headstone" }
    ] },
    { id: "other", name: "Other Forums", boards: [
      { id: "nonrelated", name: "Non-related Forums", count: 17034, glyph: "grid4" },
      { id: "politics", name: "Politics & Law", count: 6933, glyph: "balance" },
      { id: "generalnonrelated", name: "General Non-related", count: 4430, glyph: "shapes" },
      { id: "gaming", name: "Gaming", count: 2977, glyph: "gamepad" },
      { id: "music", name: "Music", count: 1456, glyph: "note" },
      { id: "roleplay", name: "Roleplay", count: 1261, glyph: "mask" },
      { id: "tv", name: "TV & Movies", count: 1215, glyph: "screen" },
      { id: "sports", name: "Sports", count: 985, glyph: "ball" },
      { id: "art", name: "Art & Literature", count: 747, glyph: "quill" },
      { id: "technology", name: "Technology", count: 690, glyph: "chip" },
      { id: "food", name: "Food & Cooking", count: 582, glyph: "cutlery" },
      { id: "hobbies", name: "Hobbies & Interests", count: 570, glyph: "kite" },
      { id: "health", name: "Health & Fitness", count: 432, glyph: "dumbbell" },
      { id: "paranormal", name: "Paranormal", count: 399, glyph: "ghost" },
      { id: "travelculture", name: "Travel & Culture", count: 395, glyph: "globe" },
      { id: "animals", name: "Animals & Nature", count: 330, glyph: "paw" },
      { id: "science", name: "Science", count: 329, glyph: "flask" },
      { id: "motoring", name: "Motoring", count: 236, glyph: "wheel" }
    ] }
  ];

  /* The one seeded thread each board opens with. Every title and body is
     player-facing copy written for that board's subject. */
  var TOPICS = {
    announcements: ["Welcome to the Rift City forums", "Read the posting rules before you start a thread. Keep reports in the right board and keep personal disputes out of the public boards."],
    newplayers: ["Just landed in Rift City, where do I start?", "Take a job, train a little and learn the streets before you pick a fight. Ask here if a page does not make sense."],
    general: ["What changed on the north road this week?", "The patrols moved closer to the docks and traffic is slower after dark. Has anyone else noticed the difference?"],
    nonrelated: ["A thread for anything that does not fit elsewhere", "Talk about the weather, the weekend or whatever is on your mind. Keep it civil and leave the city business in its own board."],
    crime: ["How do I clear a charge without doing the time?", "A friend says a good lawyer is cheaper than a week in a cell. What has worked for you?"],
    guides: ["A short guide to training and jobs", "Start with the gym, then take steady work. Save a buffer before you spend on gear and you will not have to borrow."],
    trade: ["Prices at the market this morning", "Knives moved up again and the bazaar is busy. Post what you are buying or selling, with the price you have in mind."],
    fungames: ["The word game thread", "Take the last letter of the word above and start a new one. Keep it to one word per post so the chain stays easy to follow."],
    communityevents: ["Clean-up at the park this Saturday", "Bring gloves and a bag. We meet by the east gate at ten and finish before noon."],
    achievements: ["Finally cleared the last badge in my set", "It took three weeks of small jobs and a lot of patience. Which award took you the longest?"],
    crews: ["Do factions help a new player?", "A crew can cover you when a fight goes wrong, but it also asks for loyalty. Share your experience."],
    factionrecruitment: ["Drivers wanted for weekend runs", "We need two reliable drivers for the weekend. Leave your name and the hours you can work."],
    companydiscussion: ["Which company pays the best for starter staff?", "Compare the wages, the hours and the bonus before you take a job. What has been steady for you?"],
    companyrecruitment: ["Hiring stock clerks for the morning shift", "No experience needed. We train on the first day and pay at the end of each shift."],
    attacking: ["How do you pick a fair fight?", "Check the target's level and gear before you attack. A win against a weaker player teaches you little and costs respect."],
    stockmarket: ["What are you watching on the exchange?", "The morning dip did not last. Share the ticker you hold and why you think it will move."],
    properties: ["Is a small lot worth the upkeep?", "The rent covers the taxes in a good month, but repairs can eat the rest. What has your experience been?"],
    gambling: ["Best odds on the casino floor", "The house always has an edge, so set a limit before you sit down. Which game has treated you best?"],
    poker: ["Tuesday night card table", "Low stakes and friendly hands. Post if you want a seat and say whether you can stay for the late game."],
    racing: ["Tyre choice for the wet track", "Soft tyres warm up fast but wear out before the last lap. What setup are you running in the rain?"],
    missions: ["Which contract is best for a beginner?", "Start with the short jobs from Duke. They pay less, but they teach you the city without a long trip."],
    graphics: ["Making a clean signature banner", "A simple layout with two colours and one clear name works better than a busy background. Share your best tips."],
    tools: ["A small helper for tracking your jobs", "I wrote a userscript that lists the next shift on one page. It only reads what the game already shows."],
    discord: ["Voice chat for the weekend raid", "We are using the city channel on Saturday evening. Check your headset before you join."],
    api: ["Reading your own stats safely", "Keep your key private and never paste it in a thread. Ask here if a response field is unclear."],
    bugs: ["A page that stalls after a reload", "The first click works and the second does nothing until I refresh. Has anyone else seen this?"],
    suggestions: ["Add a filter to the job list", "A filter by pay rate would save time when a player has only a few hours to work."],
    graveyard: ["For the friends we lost along the way", "Share a memory of a player who left the city. Keep it kind and keep the old arguments out of it."],
    politics: ["How should the city run its services?", "The hospital and the transit lines need steady money. What would you change first?"],
    generalnonrelated: ["What made you laugh today?", "A small story is enough. Keep it short and cheerful so the thread is easy to read."],
    gaming: ["Best co-op game for two players", "We want something that works on one screen and does not need a long setup. What do you recommend?"],
    music: ["Albums that still hold up", "Post an album you can play from start to finish without skipping a track."],
    roleplay: ["The kitchen at the old hotel", "Write your character walking into the kitchen and finding the stove still warm. Follow the scene from there."],
    tv: ["Shows that ended too soon", "Name one show you would bring back for a final season and say why."],
    sports: ["Weekend results and predictions", "Post the score you expect and the one player who will make the difference."],
    art: ["Sketching the city skyline", "Share a drawing, a poem or a short scene set in Rift City. Feedback is welcome but keep it useful."],
    technology: ["Keeping an old laptop cool", "A clean fan and a new layer of paste can buy another year. What have you tried?"],
    food: ["A cheap meal that feeds four", "Rice, onions and a little meat go a long way. Post your recipe and the cost."],
    hobbies: ["Building a kite in the evening", "Thin wood, paper and a steady hand are enough. Show the colours you chose."],
    health: ["A short walk after lunch", "Ten minutes outside clears the head. What small habit helps you keep your energy?"],
    paranormal: ["Lights in the old dock warehouse", "They flicker in the same order every night. Has anyone been inside to check?"],
    travelculture: ["A quiet place worth the trip", "Tell us about a town or a road that surprised you, and what made the stop memorable."],
    animals: ["The stray cat by the bakery", "She waits by the side door every morning. Share photos and tips for feeding her without causing trouble."],
    science: ["Why the harbour tide runs late", "The shape of the bay slows the water at the turn. Explain it simply for someone who is new."],
    motoring: ["Tyres that last through the season", "Check the pressure every month and rotate them on time. What brand has been reliable for you?"]
  };

  var KARMA_STEP = 1;

  function sectionById(id) {
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i];
    return null;
  }

  function boardById(id) {
    for (var i = 0; i < SECTIONS.length; i++) {
      var boards = SECTIONS[i].boards;
      for (var j = 0; j < boards.length; j++) if (boards[j].id === id) return boards[j];
    }
    return null;
  }

  function allBoards() {
    var out = [], seen = {};
    SECTIONS.forEach(function (sec) {
      sec.boards.forEach(function (b) {
        if (seen[b.id]) return;
        seen[b.id] = true;
        out.push(b);
      });
    });
    return out;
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

  /* Four section groups, each board with the captured count, the last poster
     on this save and the glyph key the shell draws. */
  function sections(s) {
    var all = forum(s).threads;
    return SECTIONS.map(function (sec) {
      return {
        id: sec.id,
        name: sec.name,
        boards: sec.boards.map(function (b) {
          var mine = all.filter(function (t) { return t.section === b.id; });
          var last = null;
          mine.forEach(function (t) {
            var rep = replies(t);
            var at = rep.length ? rep[rep.length - 1].at : t.at;
            var who = rep.length ? rep[rep.length - 1].author : t.author;
            if (!last || at > last.at) last = { at: at, author: who, title: t.title };
          });
          return { id: b.id, name: b.name, count: b.count, threads: b.count, glyph: b.glyph, last: last };
        })
      };
    });
  }

  function threadsOf(s, board) {
    return threads(s).filter(function (t) { return !board || t.section === board; });
  }

  function karmaOf(s, name) { return Number(forum(s).karma[name]) || 0; }

  function maxKarma(s) {
    var k = forum(s).karma, top = 0;
    Object.keys(k).forEach(function (n) { if (Number(k[n]) > top) top = Number(k[n]); });
    return top;
  }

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

  function newThread(s, board, title, text) {
    var b = boardById(board);
    if (!b) throw new util.Fail("There is no such board.");
    var head = String(title || "").trim().slice(0, 120);
    if (head.length < 2) throw new util.Fail("Write the thread title first.");
    var body = String(text || "").trim().slice(0, 1000);
    if (body.length < 2) throw new util.Fail("Write the first post first.");
    var f = forum(s);
    f.seq += 1;
    var th = {
      id: "thread" + f.seq, section: b.id, title: head, body: body,
      author: (s.player && s.player.name) || "You", at: RC.env.now(), karma: 0, replies: []
    };
    f.threads.push(th);
    if (RC.events && RC.events.append) {
      RC.events.append(s, "note", "You started the forum thread " + head + ".");
    }
    return { id: th.id, board: b.id, at: th.at };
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

  /* Every board opens with one thread written for its subject and two replies
     from the rivals on the save. It runs once. */
  function seed(s) {
    var f = forum(s);
    if (f.seeded) return f.threads;
    f.seeded = true;
    var names = (s.rivals || []).filter(function (r) { return r && r.name; }).map(function (r) { return r.name; });
    if (!names.length) names = ["A neighbour"];
    var now = RC.env.now();
    var seq = 0, seen = {};
    SECTIONS.forEach(function (sec) {
      sec.boards.forEach(function (b) {
        if (seen[b.id]) return;
        seen[b.id] = true;
        var topic = TOPICS[b.id] || ["A thread on " + b.name, "Share what you know about this board and keep the replies useful."];
        seq += 1;
        var author = names[(seq - 1) % names.length];
        var at = now - seq * 1800000;
        var karma = (seq % 7) - 2;
        var th = { id: "thread" + seq, section: b.id, title: topic[0], body: topic[1],
          author: author, at: at, karma: karma, replies: [] };
        for (var r = 0; r < 2; r++) {
          var who = names[(seq + r) % names.length];
          th.replies.push({ id: "post" + (++seq), author: who, at: at + (r + 1) * 900000,
            text: r === 0 ? "That matches what I have seen around the city." : "Good point. I will keep an eye on it." });
        }
        f.threads.push(th);
        f.karma[author] = karmaOf(s, author) + karma;
      });
    });
    f.seq = seq;
    return f.threads;
  }

  RC.actions.register("forumReply", function (s, body) { return reply(s, body.thread, body.text); });
  RC.actions.register("forumVote", function (s, body) { return vote(s, body.thread, body.dir); });
  RC.actions.register("forumNewThread", function (s, body) { return newThread(s, body.board, body.title, body.text); });

  RC.forum = {
    SECTIONS: SECTIONS,
    NOTES: NOTES,
    KARMA_STEP: KARMA_STEP,
    forum: forum,
    sectionById: sectionById,
    boardById: boardById,
    allBoards: allBoards,
    sections: sections,
    threads: threads,
    threadsOf: threadsOf,
    thread: thread,
    replies: replies,
    reply: reply,
    newThread: newThread,
    vote: vote,
    karmaOf: karmaOf,
    maxKarma: maxKarma,
    seed: seed
  };
})(typeof window !== "undefined" ? window : globalThis);
