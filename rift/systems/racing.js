/* M21 - systems/racing.js
 *
 * The sixteen tracks, the five classes, and a race.
 *
 * Owns:  TRACKS, CLASSES, trackById, classFor, raceTime, race, and the "race"
 *        action.
 * Needs: RC.util, RC.clock, RC.actions.
 * Exposes: RC.racing.
 *
 * Torn numbers, with the page they came from:
 *   - Sixteen tracks, each with its own length in miles.
 *   - Five classes by racing points earned: E at 0, D at 25, C at 100, B at
 *     250, A at 475.
 *   - A car and a Racing License are both required, and the license is bought
 *     for 50 points at the Points Building.
 *   Source: https://wiki.torn.com/wiki/Racing
 *
 * Ours, not Torn's: the lap time model (length against driving skill and the
 * car's speed), the points a race pays, and the prize. Torn publishes the
 * tracks, the lengths and the class thresholds, not the timing arithmetic.
 */

(function (global) {
  "use strict";

  var RC = global.RC = global.RC || {};
  var util = RC.util;

  /* Torn: the class thresholds, in racing points earned. */
  var CLASSES = [
    { id: "E", name: "Class E", points: 0 },
    { id: "D", name: "Class D", points: 25 },
    { id: "C", name: "Class C", points: 100 },
    { id: "B", name: "Class B", points: 250 },
    { id: "A", name: "Class A", points: 475 }
  ];

  var TRACKS = [
    { id: 'uptown', name: 'Uptown', miles: 2.25 },
    { id: 'withdrawal', name: 'Withdrawal', miles: 3.4 },
    { id: 'underdog', name: 'Underdog', miles: 1.73 },
    { id: 'parkland', name: 'Parkland', miles: 3.43 },
    { id: 'docks', name: 'Docks', miles: 3.81 },
    { id: 'commerce', name: 'Commerce', miles: 1.09 },
    { id: 'two_islands', name: 'Two Islands', miles: 2.71 },
    { id: 'industrial', name: 'Industrial', miles: 1.35 },
    { id: 'vector', name: 'Vector', miles: 1.16 },
    { id: 'mudpit', name: 'Mudpit', miles: 1.06 },
    { id: 'hammerhead', name: 'Hammerhead', miles: 1.16 },
    { id: 'sewage', name: 'Sewage', miles: 1.5 },
    { id: 'meltdown', name: 'Meltdown', miles: 1.2 },
    { id: 'speedway', name: 'Speedway', miles: 0.9 },
    { id: 'stone_park', name: 'Stone Park', miles: 2.08 },
    { id: 'convict', name: 'Convict', miles: 1.64 },
  ];

  var BY_ID = {};
  (function () { for (var i = 0; i < TRACKS.length; i++) BY_ID[TRACKS[i].id] = TRACKS[i]; })();

  function trackById(id) { return BY_ID[id] || null; }

  function classFor(points) {
    var out = CLASSES[0], i;
    for (i = 0; i < CLASSES.length; i++) if ((points || 0) >= CLASSES[i].points) out = CLASSES[i];
    return out;
  }

  /* Ours: a lap in seconds. A mile takes 60 seconds at skill zero and comes down
     with driving skill and with the car's top speed. */
  function raceTime(track, skill, carSpeed) {
    var perMile = 60 / (1 + (skill || 0) / 100 + (carSpeed || 0) / 400);
    return Math.round(track.miles * perMile * 100) / 100;
  }

  function race(s, trackId) {
    var track = trackById(trackId);
    if (!track) throw new util.Fail("There is no such track.");
    if (!s.player.license) throw new util.Fail("You need a Racing License first.");
    if (!s.player.car) throw new util.Fail("You need a car to race.");
    var cls = classFor(s.player.racingPoints || 0);
    var idx = CLASSES.map(function (c) { return c.id; }).indexOf(cls.id);
    if (idx < 0) idx = 0;
    /* Ours: a race is open from the class of the track, which is its length
       band: short tracks are open to everyone, the longest need Class A. */
    var need = track.miles > 3 ? 3 : track.miles > 2 ? 2 : track.miles > 1.4 ? 1 : 0;
    if (idx < need) throw new util.Fail("That track needs " + CLASSES[need].name + ".");
    var time = raceTime(track, s.player.driving || 0, (s.player.car && s.player.car.speed) || 0);
    var points = Math.max(1, Math.round(track.miles * 3));
    s.player.racingPoints = (s.player.racingPoints || 0) + points;
    s.player.driving = Math.min(100, (s.player.driving || 0) + 0.5);
    var prize = Math.round(track.miles * 900);
    s.player.cash += prize;
    return { ok: true, track: track.id, seconds: time, points: points, prize: prize,
      class: classFor(s.player.racingPoints).id };
  }

  RC.actions.register("race", function (s, body) { return race(s, body.track); });

  RC.racing = {
    TRACKS: TRACKS,
    CLASSES: CLASSES,
    trackById: trackById,
    classFor: classFor,
    raceTime: raceTime,
    race: race
  };
})(typeof window !== "undefined" ? window : globalThis);
