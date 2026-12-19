/* M17 - systems/jobs.js
 *
 * The six job ladders, the 41 positions in them, the interview and a day's
 * work.
 *
 * Owns:  JOB_LADDERS, INTERVIEWS, QUESTION_COUNT, SHIFT_MS, START_POINTS,
 *        IDLE_DAYS, jobLadder, positionAt, currentPosition, interview, takeJob,
 *        work, quit, promote, jobSpecial, passivesOf, hasPassive, and the
 *        "interview", "takeJob", "quitJob", "promote" and "jobSpecial" actions.
 * Needs: RC.util, RC.clock, RC.actions, RC.items, RC.gear.
 * Exposes: RC.jobs.
 *
 * Torn numbers, with the page they came from: every position's required manual,
 * intelligence and endurance, the stats it pays per shift, its wage, its job
 * points, the points needed for promotion, and its special.
 * Source: https://wiki.torn.com/wiki/Jobs
 *         https://wiki.torn.com/wiki/Working_Stats
 *
 * Torn rules this file keeps:
 *   - A shift is a day, not eight hours. The wage, the stats and the job points
 *     of the position arrive on the daily tick; there is no Work button and no
 *     energy cost.
 *   - A new hire starts with 5 job points.
 *   - Every hiring is an interview: three questions, one wrong answer turns the
 *     player away until the next day, and a player who leaves has to sit it
 *     again.
 *   - A player joins at the first rank. The ladder is climbed by promotion, not
 *     by being hired above it.
 *   - Each position has one special that costs job points. Three of them are
 *     Passive and keep working after the job is left.
 *   - 400 days without the player seen means the job is gone.
 *
 * Ours, not Torn's: the 18 interview questions, the effect of each special where
 * the wiki names it without a figure, and the amount paid by the cash specials.
 * The wiki prints the special's name and its point cost, not those figures.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: a shift is a day's work. */
  var SHIFT_MS = util.DAY;
  /* Torn: a new hire starts on 5 job points. */
  var START_POINTS = 5;
  /* Torn: 400 days with no sign of the player and the job is gone. */
  var IDLE_DAYS = 400;
  var QUESTION_COUNT = 3;

  var JOB_LADDERS = [
    { id: 'army', name: 'Army', positions: [
        { name: 'Private', req: [2, 2, 2], gain: [3, 1, 2], pay: 125, points: 1, promo: 5,
          special: { kind: 'stat', cost: 5, effect: { stat: 'strength', amount: 5 } },
          specialText: 'Strength boost for army points' },
        { name: 'Corporal', req: [50, 15, 20], gain: [5, 2, 3], pay: 150, points: 2, promo: 10,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Sergeant', req: [120, 35, 50], gain: [8, 3, 5], pay: 180, points: 3, promo: 15,
          special: { kind: 'weapon', cost: 10, effect: {} },
          specialText: 'Steal weapon for 10 army points' },
        { name: 'Master Sergeant', req: [325, 60, 115], gain: [12, 4, 7], pay: 220, points: 4, promo: 20,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Warrant Officer', req: [700, 160, 300], gain: [17, 7, 10], pay: 225, points: 5, promo: 25,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Lieutenant', req: [1300, 360, 595], gain: [20, 9, 11], pay: 325, points: 6, promo: 30,
          special: { kind: 'stat', cost: 5, effect: { stat: 'defense', amount: 5 } },
          specialText: 'Defence boost for army points' },
        { name: 'Major', req: [2550, 490, 900], gain: [24, 10, 13], pay: 550, points: 7, promo: 35,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Colonel', req: [4150, 600, 1100], gain: [28, 12, 15], pay: 755, points: 8, promo: 40,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Brigadier', req: [7500, 1350, 2530], gain: [33, 18, 15], pay: 1000, points: 9, promo: 45,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'General', req: [10000, 2000, 4000], gain: [40, 25, 20], pay: 2500, points: 10, promo: 0,
          special: { kind: 'spy', cost: 10, effect: { cash: 5000 } },
          specialText: "Spy a player's battle stats for 10 army points and $5,000" }
      ] },
    { id: 'grocer', name: 'Grocer', positions: [
        { name: 'Bag Boy', req: [2, 2, 2], gain: [2, 1, 3], pay: 150, points: 1, promo: 5,
          special: { kind: 'cash', cost: 1, effect: { shifts: 1 } },
          specialText: 'Steal cash for 1 Grocer point' },
        { name: 'Price Labeller', req: [30, 15, 50], gain: [3, 2, 5], pay: 175, points: 2, promo: 10,
          special: { kind: 'item', cost: 2, effect: { item: 'box_of_chocolate_bars', qty: 1 } },
          specialText: 'Steal a bag of Candy for 2 Grocer points' },
        { name: 'Cashier', req: [50, 35, 120], gain: [5, 3, 8], pay: 210, points: 3, promo: 15,
          special: { kind: 'item', cost: 5, effect: { item: 'bottle_of_beer', qty: 1 } },
          specialText: 'Steal a bottle of Alcohol for 5 Grocer points' },
        { name: 'Food Delivery', req: [120, 60, 225], gain: [10, 5, 15], pay: 250, points: 4, promo: 20,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Manager', req: [250, 200, 500], gain: [15, 10, 20], pay: 300, points: 5, promo: 0,
          special: { kind: 'item', cost: 25, effect: { item: 'can_of_goose_juice', qty: 1 } },
          specialText: 'Steal an Energy Drink for 25 Grocer points' }
      ] },
    { id: 'casino', name: 'Casino', positions: [
        { name: 'Dealer', req: [2, 2, 2], gain: [1, 2, 3], pay: 250, points: 1, promo: 5,
          special: { kind: 'cash', cost: 1, effect: { shifts: 1 } },
          specialText: 'Collect tips: + Money for 1 Casino point' },
        { name: 'Gaming Consultant', req: [35, 50, 120], gain: [2, 3, 5], pay: 350, points: 2, promo: 10,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Marketing Manager', req: [60, 115, 325], gain: [4, 7, 12], pay: 500, points: 3, promo: 15,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Revenue Manager', req: [360, 595, 1300], gain: [9, 11, 20], pay: 1000, points: 4, promo: 20,
          special: { kind: 'cash', cost: 1, effect: { shifts: 2 } },
          specialText: 'Steal cash: + Money for 1 Casino point' },
        { name: 'Casino Manager', req: [490, 900, 2550], gain: [10, 13, 24], pay: 1750, points: 5, promo: 25,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Casino President', req: [755, 1100, 4150], gain: [12, 15, 28], pay: 3500, points: 6, promo: 0,
          special: { kind: 'cash', cost: 10, effect: { shifts: 10, cash: 100000, fee: 100000 } },
          specialText: 'Count cards: + Money for 10 Casino points and $100,000 [1]' }
      ] },
    { id: 'medical', name: 'Medical', positions: [
        { name: 'Medical Student', req: [0, 300, 0], gain: [4, 12, 7], pay: 400, points: 1, promo: 5,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Houseman', req: [100, 600, 150], gain: [7, 17, 10], pay: 600, points: 2, promo: 10,
          special: { kind: 'item', cost: 2, effect: { item: 'sfak', qty: 1 } },
          specialText: 'Steal small first aid kit for 2 Medical points' },
        { name: 'Senior Houseman', req: [175, 1000, 275], gain: [9, 20, 11], pay: 950, points: 3, promo: 15,
          special: { kind: 'item', cost: 4, effect: { item: 'fak', qty: 1 } },
          specialText: 'Steal first aid kit for 4 Medical points' },
        { name: 'GP', req: [300, 1500, 500], gain: [10, 24, 13], pay: 1500, points: 4, promo: 20,
          special: { kind: 'item', cost: 7, effect: { item: 'morphine', qty: 1 } },
          specialText: 'Steal morphine for 7 Medical points.' },
        { name: 'Consultant', req: [600, 2500, 1000], gain: [12, 28, 15], pay: 3000, points: 5, promo: 25,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Surgeon', req: [1300, 5000, 2000], gain: [18, 33, 15], pay: 5000, points: 6, promo: 30,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Brain Surgeon', req: [2600, 10000, 4000], gain: [20, 40, 25], pay: 7000, points: 7, promo: 0,
          special: { kind: 'passive', cost: 0, effect: { id: 'brain_surgeon', skill: 'revive' } },
          specialText: 'Revive someone for 75 energy (Passive)' }
      ] },
    { id: 'education', name: 'Education', positions: [
        { name: 'Recess Supervisor', req: [0, 500, 0], gain: [8, 10, 9], pay: 300, points: 1, promo: 5,
          special: { kind: 'stat', cost: 10, effect: { stat: 'manual', amount: 100 } },
          specialText: '+100 Manual per 10 Education Points' },
        { name: 'Substitute Teacher', req: [300, 750, 500], gain: [13, 15, 14], pay: 400, points: 2, promo: 10,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Elementary Teacher', req: [600, 1000, 700], gain: [15, 20, 17], pay: 600, points: 3, promo: 15,
          special: { kind: 'stat', cost: 10, effect: { stat: 'endurance', amount: 100 } },
          specialText: '+100 Endurance per 10 Education Points' },
        { name: 'Secondary Teacher', req: [1000, 1300, 1000], gain: [20, 25, 20], pay: 850, points: 4, promo: 20,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Professor', req: [1500, 2000, 1500], gain: [25, 30, 25], pay: 1000, points: 5, promo: 25,
          special: { kind: 'stat', cost: 10, effect: { stat: 'intelligence', amount: 100 } },
          specialText: '+100 Intel per 10 Education Points' },
        { name: 'Vice Principal', req: [1500, 3000, 1500], gain: [30, 35, 30], pay: 1750, points: 6, promo: 30,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Principal', req: [1500, 5000, 1500], gain: [30, 40, 30], pay: 3250, points: 7, promo: 0,
          special: { kind: 'passive', cost: 0, effect: { id: 'principal', edu: -0.10 } },
          specialText: 'Gain 10% passive decrease in completion time for all future education courses (Passive)' }
      ] },
    { id: 'law', name: 'Law', positions: [
        { name: 'Law Student', req: [0, 0, 1500], gain: [15, 15, 20], pay: 150, points: 1, promo: 5,
          special: { kind: 'nerve', cost: 5, effect: { qty: 3 } },
          specialText: 'Gain 3 nerve for 5 law points.' },
        { name: 'Paralegal', req: [1750, 2500, 5000], gain: [17, 20, 23], pay: 600, points: 2, promo: 10,
          special: { kind: 'cash', cost: 100, effect: { shifts: 3 } },
          specialText: 'Gain money for 100 law points.' },
        { name: 'Probate Lawyer', req: [2500, 5000, 7500], gain: [19, 23, 30], pay: 750, points: 3, promo: 15,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Trial Lawyer', req: [3500, 6500, 7750], gain: [25, 27, 35], pay: 1500, points: 4, promo: 20,
          special: { kind: 'bust', cost: 15, effect: {} },
          specialText: 'Get someone out of jail for 15 law points' },
        { name: 'Circuit Court Judge', req: [4000, 7250, 10000], gain: [27, 30, 38], pay: 2500, points: 5, promo: 25,
          special: { kind: 'none', cost: 0, effect: null },
          specialText: 'none' },
        { name: 'Federal Judge', req: [6000, 9000, 15000], gain: [30, 33, 45], pay: 5000, points: 6, promo: 0,
          special: { kind: 'passive', cost: 0, effect: { id: 'federal_judge', crime: 0.05 } },
          specialText: '+5% in crime exp & skill gain (Passive)' }
      ] }
  ];

  /* Ours: three questions for each ladder, with the answer each one takes. The
     wiki prints the interview's shape, not the question bank. */
  var INTERVIEWS = {
    army: [
      { q: 'What comes first when an order and your own plan disagree?', options: ['The order', 'Your plan', 'Ask the others'], answer: 0 },
      { q: 'What does a unit do with a broken rifle in the field?', options: ['Leave it', 'Report it and draw another', 'Hide it'], answer: 1 },
      { q: 'Who counts as a casualty?', options: ['Only the dead', 'Anyone hurt and out of the fight', 'Only officers'], answer: 1 }
    ],
    grocer: [
      { q: 'A pallet arrives with a torn label. What do you do first?', options: ['Put it on the shelf', 'Report it to the manager', 'Throw it away'], answer: 1 },
      { q: 'Where does fresh produce go?', options: ['The coldest shelf', 'The front of the shop', 'The back room for a week'], answer: 0 },
      { q: 'A customer says a price is wrong. What do you check?', options: ['Nothing', 'The label and the till', 'Their receipt only'], answer: 1 }
    ],
    casino: [
      { q: 'A player wins a hand and asks for the payout. What decides it?', options: ['The dealer\u2019s mood', 'The table rules', 'The size of the bet'], answer: 1 },
      { q: 'What do you do with a card that shows its face?', options: ['Leave it', 'Take it out of the shoe', 'Turn it over'], answer: 1 },
      { q: 'House edge means what?', options: ['The house always wins today', 'The house wins over many plays', 'The house never loses'], answer: 1 }
    ],
    medical: [
      { q: 'An injured player arrives first. What do you check first?', options: ['Their name', 'Breathing and bleeding', 'Their insurance'], answer: 1 },
      { q: 'Before you give a drug, what do you check?', options: ['The dose and the patient', 'The price', 'The brand'], answer: 0 },
      { q: 'When must you call a senior?', options: ['Never', 'When the patient gets worse', 'Only at the end of the shift'], answer: 1 }
    ],
    education: [
      { q: 'A pupil cannot follow the lesson. What do you try first?', options: ['A harder test', 'Another way to explain it', 'Send them out'], answer: 1 },
      { q: 'What does a lesson plan need first?', options: ['A clear aim', 'A long handout', 'A quiz'], answer: 0 },
      { q: 'Who do you tell when a pupil is in danger at home?', options: ['Nobody', 'The school\u2019s named person', 'The whole class'], answer: 1 }
    ],
    law: [
      { q: 'What does a client\u2019s confidence cover?', options: ['Only what they write down', 'What they tell you in the case', 'Nothing'], answer: 1 },
      { q: 'A judge asks for the law you rely on. What do you give?', options: ['Your opinion', 'The rule and where it comes from', 'The other side\u2019s view'], answer: 1 },
      { q: 'A deadline is near and the work is not done. What do you do?', options: ['Miss it quietly', 'Tell the client and ask for more time', 'File it anyway'], answer: 1 }
    ]
  };

  var BY_ID = {};
  (function () { for (var i = 0; i < JOB_LADDERS.length; i++) BY_ID[JOB_LADDERS[i].id] = JOB_LADDERS[i]; })();

  function jobLadder(id) { return BY_ID[id] || null; }

  function positionAt(ladder, idx) {
    if (!ladder) return null;
    return ladder.positions[Math.max(0, Math.min(ladder.positions.length - 1, idx || 0))] || null;
  }

  function currentPosition(s) {
    if (!s.player.job) return null;
    var L = jobLadder(s.player.job.ladder);
    return L ? positionAt(L, s.player.job.idx) : null;
  }

  function meets(s, pos) {
    var w = s.player.work || { manual: 0, intelligence: 0, endurance: 0 };
    return w.manual >= pos.req[0] && w.intelligence >= pos.req[1] && w.endurance >= pos.req[2];
  }

  /* ------------------------------------------------------------- passives
     Torn: a Passive special keeps working after the job is left. The player
     keeps a list of them, and any system that asks util.bonus for the same key
     sees the share here. */
  function passivesOf(s) {
    if (!Array.isArray(s.player.passives)) s.player.passives = [];
    return s.player.passives;
  }

  function hasPassive(s, id) {
    return passivesOf(s).indexOf(id) >= 0;
  }

  function grantPassive(s, pos) {
    var sp = pos && pos.special;
    if (!sp || sp.kind !== 'passive' || !sp.effect || !sp.effect.id) return null;
    var list = passivesOf(s);
    if (list.indexOf(sp.effect.id) < 0) list.push(sp.effect.id);
    return sp.effect.id;
  }

  /* Torn: the Education Principal is 10% off every future course, and the
     Federal Judge is 5% on crime experience and skill. Both are read here
     through the bonus registry, so they outlive the job. */
  RC.registry.addBonusSource(function (s, key) {
    if (!s || !s.player) return 0;
    var out = 0;
    if (key === 'crime' && hasPassive(s, 'federal_judge')) out += 0.05;
    if (key === 'edu' && hasPassive(s, 'principal')) out += 0.10;
    return out;
  });

  /* ------------------------------------------------------------- interview */
  function questionsFor(ladderId) {
    return INTERVIEWS[ladderId] || null;
  }

  function interview(s, ladderId, answers) {
    var L = jobLadder(ladderId);
    if (!L) throw new util.Fail("There is no such job.");
    var day = RC.clock.dayKey(RC.env.now());
    var iv = s.player.jobInterview;
    if (iv && iv.day === day && iv.passed === false) {
      throw new util.Fail("You failed the interview today. Come back tomorrow.");
    }
    var qs = questionsFor(ladderId);
    if (!Array.isArray(answers) || answers.length !== QUESTION_COUNT) {
      throw new util.Fail("The interview has three questions.");
    }
    for (var i = 0; i < qs.length; i++) {
      if (answers[i] !== qs[i].answer) {
        s.player.jobInterview = { ladder: ladderId, day: day, passed: false };
        throw new util.Fail("You failed the interview. Come back tomorrow.");
      }
    }
    s.player.jobInterview = { ladder: ladderId, day: day, passed: true };
    return { ok: true, ladder: ladderId, passed: true };
  }

  /* ---------------------------------------------------------------- hiring
     Torn: a hire starts at the first rank. `idx` is ignored on purpose, so a
     player whose stats reach General still joins as a Private. */
  function takeJob(s, ladderId) {
    var L = jobLadder(ladderId);
    if (!L) throw new util.Fail("There is no such job.");
    var pos = positionAt(L, 0);
    if (!pos) throw new util.Fail("There is no such position.");
    if (!meets(s, pos)) throw new util.Fail("Your work stats are short for " + pos.name + ".");
    var now = RC.env.now();
    var iv = s.player.jobInterview;
    var day = RC.clock.dayKey(now);
    if (!iv || iv.ladder !== ladderId || iv.day !== day || !iv.passed) {
      throw new util.Fail("You must pass the interview first.");
    }
    s.player.job = { ladder: ladderId, idx: 0, points: START_POINTS, hiredAt: now, lastShift: now };
    grantPassive(s, pos);
    return { ok: true, ladder: ladderId, position: pos.name, points: START_POINTS };
  }

  /* Torn: leaving the job wipes the interview, so coming back means sitting it
     again. The passives already earned stay. */
  function quit(s) {
    if (!s.player.job) throw new util.Fail("You do not have a job.");
    var pos = currentPosition(s);
    s.player.job = null;
    delete s.player.jobInterview;
    return { ok: true, left: pos ? pos.name : null };
  }

  /* --------------------------------------------------------------- one day
     Torn: the wage, the stats and the job points of a position arrive once a
     day. This runs on the clock, so the player owes no press and no energy. */
  function work(s, now) {
    var job = s.player.job;
    if (!job) return null;
    var L = jobLadder(job.ladder);
    var pos = L ? positionAt(L, job.idx) : null;
    if (!pos) return null;
    if (now == null) now = RC.env.now();
    var last = job.lastShift || job.hiredAt || 0;
    if (last && now - last < SHIFT_MS) return null;
    job.lastShift = now;
    s.player.cash += pos.pay;
    s.player.work = s.player.work || { manual: 0, intelligence: 0, endurance: 0 };
    s.player.work.manual += pos.gain[0];
    s.player.work.intelligence += pos.gain[1];
    s.player.work.endurance += pos.gain[2];
    job.points = (job.points || 0) + pos.points;
    s.player.stats = s.player.stats || {};
    s.player.stats.work = (s.player.stats.work || 0) + 1;
    if (RC.awards) {
      RC.awards.bump(s, "jobs.pointsUsed", pos.points || 0);
      RC.awards.bump(s, "money.earned", pos.pay || 0);
      var best = Math.max(s.player.work.manual, s.player.work.intelligence, s.player.work.endurance);
      var prior = Number((s.player.counters && s.player.counters["stats.workingMax"]) || 0);
      if (best > prior) RC.awards.bump(s, "stats.workingMax", best - prior);
      var wstat = Number((s.player.counters && s.player.counters["stats.manual_labor"]) || 0);
      if (s.player.work.manual > wstat) RC.awards.bump(s, "stats.manual_labor", s.player.work.manual - wstat);
    }
    return { ok: true, pay: pos.pay, points: job.points, gained: pos.gain };
  }

  function promote(s) {
    var L = s.player.job ? jobLadder(s.player.job.ladder) : null;
    if (!L) throw new util.Fail("You do not have a job.");
    var pos = positionAt(L, s.player.job.idx);
    var next = positionAt(L, (s.player.job.idx || 0) + 1);
    if (next === pos) throw new util.Fail("You are already at the top of that ladder.");
    if ((s.player.job.points || 0) < pos.promo) {
      throw new util.Fail("You need " + pos.promo + " job points for promotion.");
    }
    if (!meets(s, next)) throw new util.Fail("Your work stats are short for " + next.name + ".");
    s.player.job.idx++;
    s.player.job.points -= pos.promo;
    grantPassive(s, next);
    return { ok: true, position: next.name, points: s.player.job.points };
  }

  /* -------------------------------------------------------------- specials
     One special per position, paid for with the position's own job points.
     The kinds are the ones the wiki's names imply; the figures are marked
     ours in the header. */
  function jobSpecial(s) {
    var pos = currentPosition(s);
    if (!pos) throw new util.Fail("You do not have a job.");
    var sp = pos.special;
    if (!sp || sp.kind === 'none') throw new util.Fail("This position has no special.");
    if (sp.kind === 'passive') throw new util.Fail("That special is passive. It is always on.");
    var job = s.player.job;
    var cost = sp.cost || 0;
    if ((job.points || 0) < cost) throw new util.Fail("You need " + cost + " job points for that.");
    var eff = sp.effect || {};
    if (eff.fee && (s.player.cash || 0) < eff.fee) {
      throw new util.Fail("That special also costs " + util.money(eff.fee) + ".");
    }
    if (eff.fee) s.player.cash -= eff.fee;
    job.points -= cost;

    var out = { ok: true, kind: sp.kind, cost: cost, points: job.points };
    if (sp.kind === 'stat') {
      if (eff.stat === 'manual' || eff.stat === 'intelligence' || eff.stat === 'endurance') {
        s.player.work = s.player.work || { manual: 0, intelligence: 0, endurance: 0 };
        s.player.work[eff.stat] += eff.amount;
      } else {
        s.player.battle = s.player.battle || { strength: 0, defense: 0, speed: 0, dexterity: 0 };
        s.player.battle[eff.stat] = (s.player.battle[eff.stat] || 0) + eff.amount;
      }
      out.stat = eff.stat;
      out.amount = eff.amount;
    } else if (sp.kind === 'cash') {
      var money = (pos.pay * (eff.shifts || 1)) + (eff.cash || 0);
      s.player.cash += money;
      out.money = money;
    } else if (sp.kind === 'item') {
      RC.items.invAdd(s, eff.item, eff.qty || 1);
      out.item = eff.item;
      out.qty = eff.qty || 1;
    } else if (sp.kind === 'weapon') {
      var list = (RC.gear && RC.gear.WEAPONS) || [];
      if (!list.length) throw new util.Fail("There is no weapon to take.");
      var w = list[Math.floor(RC.env.rnd() * list.length)];
      var piece = RC.gear.rollPiece(w);
      s.player.pieces = s.player.pieces || {};
      s.player.pieces[piece.serial] = piece;
      out.weapon = w.id;
      out.piece = piece.serial;
    } else if (sp.kind === 'nerve') {
      s.player.nerve = (s.player.nerve || 0) + (eff.qty || 0);
      out.nerve = eff.qty || 0;
    } else if (sp.kind === 'spy' || sp.kind === 'bust') {
      s.player.skills = s.player.skills || { revive: 0, spy: 0, bust: 0, craft: 0 };
      s.player.skills[sp.kind] = (s.player.skills[sp.kind] || 0) + 1;
      if (eff.cash) { s.player.cash += eff.cash; out.money = eff.cash; }
      out.skill = sp.kind;
    } else {
      throw new util.Fail("That special does nothing yet.");
    }
    return out;
  }

  /* ------------------------------------------------------------ the day tick
     One pass for the shift, then the 400-day rule. lastSeenAt is written after
     the check, so the gap a player comes back from is measured on their own
     last visit. */
  function dayTick(s, now) {
    work(s, now);
    var p = s.player;
    if (p.lastSeenAt == null) p.lastSeenAt = now;
    if (p.job && now - p.lastSeenAt >= IDLE_DAYS * util.DAY) {
      p.job = null;
      delete p.jobInterview;
    }
    p.lastSeenAt = now;
  }

  RC.clock.onTick(function (s, dt, now) { dayTick(s, now); });

  RC.save.onInit(function (s) {
    s.player.lastSeenAt = RC.env.now();
    s.player.passives = [];
    s.player.jobInterview = null;
  });

  RC.save.onMigrate(function (s) {
    var p = s.player;
    if (!p) return s;
    if (typeof p.lastSeenAt !== "number") p.lastSeenAt = RC.env.now();
    if (!Array.isArray(p.passives)) p.passives = [];
    /* A save from before M17 holds {id, rank} and a separate point counter.
       The ladder and the position are renamed here; a job none of the six
       ladders has is dropped rather than left pointing at nothing. */
    var RENAMED = { grocery: "grocer" };
    var old = p.job;
    if (old && old.ladder == null) {
      var id = RENAMED[old.id] || old.id;
      var L = jobLadder(id);
      if (!L) {
        p.job = null;
      } else {
        var idx = Math.max(0, Math.min(L.positions.length - 1, old.rank || 0));
        p.job = {
          ladder: id,
          idx: idx,
          points: typeof old.points === "number" ? old.points : (p.jobPoints || START_POINTS),
          hiredAt: old.hiredAt || RC.env.now(),
          lastShift: 0
        };
        grantPassive(s, positionAt(L, idx));
      }
    }
    /* Issue #97: jobPoints and jobAcc stay on the player: books and cityhall
       still read them, so a normal load must not remove them. */
    if (typeof p.jobPoints !== "number") p.jobPoints = START_POINTS;
    if (typeof p.jobAcc !== "number") p.jobAcc = 0;
    delete p.jobCooldownUntil;
    if (p.jobInterview && !p.jobInterview.ladder) p.jobInterview = null;
    return s;
  });

  RC.actions.register("interview", function (s, body) { return interview(s, body.ladder, body.answers); });
  /* The page's interview asks three questions; this verb takes the three picks
     as separate boxes so a plain form can answer them. */
  RC.actions.register("jobInterview", function (s, body) {
    /* Issue #58: an empty box is not an answer. The three picks are checked
       first, so a press with a missing box never burns the day's interview. */
    var raw = [body.a1, body.a2, body.a3];
    var picks = [];
    for (var i = 0; i < raw.length; i++) {
      var v = raw[i];
      if (v == null || String(v).replace(/\s+/g, "") === "") {
        throw new util.Fail("An answer is required for each of the three questions. Type 0, 1 or 2 in every box.");
      }
      var n = Number(v);
      if (n !== 0 && n !== 1 && n !== 2) {
        throw new util.Fail("An answer is required for each of the three questions. Type 0, 1 or 2 in every box.");
      }
      picks.push(n);
    }
    return interview(s, body.ladder, picks);
  });
  RC.actions.register("takeJob", function (s, body) { return takeJob(s, body.ladder); });
  RC.actions.register("quitJob", function (s) { return quit(s); });
  RC.actions.register("promote", function (s) { return promote(s); });
  RC.actions.register("jobSpecial", function (s) { return jobSpecial(s); });

  RC.jobs = {
    JOB_LADDERS: JOB_LADDERS,
    INTERVIEWS: INTERVIEWS,
    QUESTION_COUNT: QUESTION_COUNT,
    SHIFT_MS: SHIFT_MS,
    START_POINTS: START_POINTS,
    IDLE_DAYS: IDLE_DAYS,
    jobLadder: jobLadder,
    positionAt: positionAt,
    currentPosition: currentPosition,
    questionsFor: questionsFor,
    interview: interview,
    takeJob: takeJob,
    work: work,
    quit: quit,
    promote: promote,
    jobSpecial: jobSpecial,
    passivesOf: passivesOf,
    hasPassive: hasPassive,
    dayTick: dayTick
  };
})(typeof window !== "undefined" ? window : globalThis);
