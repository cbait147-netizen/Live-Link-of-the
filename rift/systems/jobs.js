/* M17 - systems/jobs.js
 *
 * The six job ladders, the 41 positions in them, and a shift.
 *
 * Owns:  JOB_LADDERS, jobLadder, positionAt, currentPosition, takeJob, work,
 *        promote, and the "takeJob", "work" and "promote" actions.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.jobs.
 *
 * Torn numbers, with the page they came from: every position's required manual,
 * intelligence and endurance, the stats it pays per shift, its wage, its job
 * points, the points needed for promotion, and its special.
 * Source: https://wiki.torn.com/wiki/Jobs
 *
 * Ours, not Torn's: the eight-hour gap between shifts and the rule that a
 * shift pays the position's own stats once. Torn publishes the ladder and the
 * pay, not the shift clock.
 */
(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  var SHIFT_MS = 8 * util.HOUR;

  var JOB_LADDERS = [
    { id: 'army', name: 'Army', positions: [
        { name: 'Private', req: [2, 2, 2], gain: [3, 1, 2], pay: 125, points: 1, promo: 5, special: 'Strength boost for army points' },
        { name: 'Corporal', req: [50, 15, 20], gain: [5, 2, 3], pay: 150, points: 2, promo: 10, special: 'none' },
        { name: 'Sergeant', req: [120, 35, 50], gain: [8, 3, 5], pay: 180, points: 3, promo: 15, special: 'Steal weapon for 10 army points' },
        { name: 'Master Sergeant', req: [325, 60, 115], gain: [12, 4, 7], pay: 220, points: 4, promo: 20, special: 'none' },
        { name: 'Warrant Officer', req: [700, 160, 300], gain: [17, 7, 10], pay: 225, points: 5, promo: 25, special: 'none' },
        { name: 'Lieutenant', req: [1300, 360, 595], gain: [20, 9, 11], pay: 325, points: 6, promo: 30, special: 'Defence boost for army points' },
        { name: 'Major', req: [2550, 490, 900], gain: [24, 10, 13], pay: 550, points: 7, promo: 35, special: 'none' },
        { name: 'Colonel', req: [4150, 600, 1100], gain: [28, 12, 15], pay: 755, points: 8, promo: 40, special: 'none' },
        { name: 'Brigadier', req: [7500, 1350, 2530], gain: [33, 18, 15], pay: 1000, points: 9, promo: 45, special: 'none' },
        { name: 'General', req: [10000, 2000, 4000], gain: [40, 25, 20], pay: 2500, points: 10, promo: 0, special: "Spy a player's battle stats for 10 army points and $5,000" }
      ] },
    { id: 'grocer', name: 'Grocer', positions: [
        { name: 'Bag Boy', req: [2, 2, 2], gain: [2, 1, 3], pay: 150, points: 1, promo: 5, special: 'Steal cash for 1 Grocer point' },
        { name: 'Price Labeller', req: [30, 15, 50], gain: [3, 2, 5], pay: 175, points: 2, promo: 10, special: 'Steal a bag of Candy for 2 Grocer points' },
        { name: 'Cashier', req: [50, 35, 120], gain: [5, 3, 8], pay: 210, points: 3, promo: 15, special: 'Steal a bottle of Alcohol for 5 Grocer points' },
        { name: 'Food Delivery', req: [120, 60, 225], gain: [10, 5, 15], pay: 250, points: 4, promo: 20, special: 'none' },
        { name: 'Manager', req: [250, 200, 500], gain: [15, 10, 20], pay: 300, points: 5, promo: 0, special: 'Steal an Energy Drink for 25 Grocer points' }
      ] },
    { id: 'casino', name: 'Casino', positions: [
        { name: 'Dealer', req: [2, 2, 2], gain: [1, 2, 3], pay: 250, points: 1, promo: 5, special: 'Collect tips: + Money for 1 Casino point' },
        { name: 'Gaming Consultant', req: [35, 50, 120], gain: [2, 3, 5], pay: 350, points: 2, promo: 10, special: 'Pocket tokens: +25 Casino Tokens for 1 Casino point' },
        { name: 'Marketing Manager', req: [60, 115, 325], gain: [4, 7, 12], pay: 500, points: 3, promo: 15, special: 'none' },
        { name: 'Revenue Manager', req: [360, 595, 1300], gain: [9, 11, 20], pay: 1000, points: 4, promo: 20, special: 'Steal cash: + Money for 1 Casino point' },
        { name: 'Casino Manager', req: [490, 900, 2550], gain: [10, 13, 24], pay: 1750, points: 5, promo: 25, special: 'none' },
        { name: 'Casino President', req: [755, 1100, 4150], gain: [12, 15, 28], pay: 3500, points: 6, promo: 0, special: 'Count cards: + Money for 10 Casino points and $100,000 [1]' }
      ] },
    { id: 'medical', name: 'Medical', positions: [
        { name: 'Medical Student', req: [0, 300, 0], gain: [4, 12, 7], pay: 400, points: 1, promo: 5, special: 'none' },
        { name: 'Houseman', req: [100, 600, 150], gain: [7, 17, 10], pay: 600, points: 2, promo: 10, special: 'Steal small first aid kit for 2 Medical points' },
        { name: 'Senior Houseman', req: [175, 1000, 275], gain: [9, 20, 11], pay: 950, points: 3, promo: 15, special: 'Steal first aid kit for 4 Medical points' },
        { name: 'GP', req: [300, 1500, 500], gain: [10, 24, 13], pay: 1500, points: 4, promo: 20, special: 'Steal morphine for 7 Medical points.' },
        { name: 'Consultant', req: [600, 2500, 1000], gain: [12, 28, 15], pay: 3000, points: 5, promo: 25, special: 'none' },
        { name: 'Surgeon', req: [1300, 5000, 2000], gain: [18, 33, 15], pay: 5000, points: 6, promo: 30, special: 'none' },
        { name: 'Brain Surgeon', req: [2600, 10000, 4000], gain: [20, 40, 25], pay: 7000, points: 7, promo: 0, special: 'Revive someone for 75 energy (Passive)' }
      ] },
    { id: 'education', name: 'Education', positions: [
        { name: 'Recess Supervisor', req: [0, 500, 0], gain: [8, 10, 9], pay: 300, points: 1, promo: 5, special: '+100 Manual per 10 Education Points' },
        { name: 'Substitute Teacher', req: [300, 750, 500], gain: [13, 15, 14], pay: 400, points: 2, promo: 10, special: 'none' },
        { name: 'Elementary Teacher', req: [600, 1000, 700], gain: [15, 20, 17], pay: 600, points: 3, promo: 15, special: '+100 Endurance per 10 Education Points' },
        { name: 'Secondary Teacher', req: [1000, 1300, 1000], gain: [20, 25, 20], pay: 850, points: 4, promo: 20, special: 'none' },
        { name: 'Professor', req: [1500, 2000, 1500], gain: [25, 30, 25], pay: 1000, points: 5, promo: 25, special: '+100 Intel per 10 Education Points' },
        { name: 'Vice Principal', req: [1500, 3000, 1500], gain: [30, 35, 30], pay: 1750, points: 6, promo: 30, special: 'none' },
        { name: 'Principal', req: [1500, 5000, 1500], gain: [30, 40, 30], pay: 3250, points: 7, promo: 0, special: 'Gain 10% passive decrease in completion time for all future education courses (Passive)' }
      ] },
    { id: 'law', name: 'Law', positions: [
        { name: 'Law Student', req: [0, 0, 1500], gain: [15, 15, 20], pay: 150, points: 1, promo: 5, special: 'Gain 3 nerve for 5 law points.' },
        { name: 'Paralegal', req: [1750, 2500, 5000], gain: [17, 20, 23], pay: 600, points: 2, promo: 10, special: 'Gain money for 100 law points.' },
        { name: 'Probate Lawyer', req: [2500, 5000, 7500], gain: [19, 23, 30], pay: 750, points: 3, promo: 15, special: 'none' },
        { name: 'Trial Lawyer', req: [3500, 6500, 7750], gain: [25, 27, 35], pay: 1500, points: 4, promo: 20, special: 'Get someone out of jail for 15 law points' },
        { name: 'Circuit Court Judge', req: [4000, 7250, 10000], gain: [27, 30, 38], pay: 2500, points: 5, promo: 25, special: 'none' },
        { name: 'Federal Judge', req: [6000, 9000, 15000], gain: [30, 33, 45], pay: 5000, points: 6, promo: 0, special: '+5% in crime exp & skill gain (Passive)' }
      ] }
  ];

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

  function takeJob(s, ladderId, idx) {
    var L = jobLadder(ladderId);
    if (!L) throw new util.Fail("There is no such job.");
    var pos = positionAt(L, idx);
    if (!pos) throw new util.Fail("There is no such position.");
    if (!meets(s, pos)) throw new util.Fail("Your work stats are short for " + pos.name + ".");
    s.player.job = { ladder: ladderId, idx: idx || 0, points: 0 };
    return { ok: true, ladder: ladderId, position: pos.name };
  }

  function work(s) {
    var L = s.player.job ? jobLadder(s.player.job.ladder) : null;
    if (!L) throw new util.Fail("You do not have a job.");
    var pos = positionAt(L, s.player.job.idx);
    var now = RC.env.now();
    if ((s.player.shiftUntil || 0) > now) {
      throw new util.Fail("You are not due back at work yet. " + util.countdown(s.player.shiftUntil) + " left.");
    }
    s.player.shiftUntil = now + SHIFT_MS;
    s.player.cash += pos.pay;
    s.player.work = s.player.work || { manual: 0, intelligence: 0, endurance: 0 };
    s.player.work.manual += pos.gain[0];
    s.player.work.intelligence += pos.gain[1];
    s.player.work.endurance += pos.gain[2];
    s.player.job.points = (s.player.job.points || 0) + pos.points;
    s.player.stats = s.player.stats || {};
    s.player.stats.work = (s.player.stats.work || 0) + 1;
    return { ok: true, pay: pos.pay, points: s.player.job.points, gained: pos.gain };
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
    return { ok: true, position: next.name, points: s.player.job.points };
  }

  RC.actions.register("takeJob", function (s, body) { return takeJob(s, body.ladder, body.idx); });
  RC.actions.register("work", function (s) { return work(s); });
  RC.actions.register("promote", function (s) { return promote(s); });

  RC.jobs = {
    JOB_LADDERS: JOB_LADDERS,
    SHIFT_MS: SHIFT_MS,
    jobLadder: jobLadder,
    positionAt: positionAt,
    currentPosition: currentPosition,
    takeJob: takeJob,
    work: work,
    promote: promote
  };
})(typeof window !== "undefined" ? window : globalThis);
