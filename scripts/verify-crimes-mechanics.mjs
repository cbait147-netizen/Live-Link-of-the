// Issue #148 verification script. Prints 0 when the mechanics module passes.
// The money-per-nerve table is printed in full; a falling row is reported in the
// issue comment as #148 section 4 requires (do not alter measured ranges to pass).
import { CRIMES, SUBCRIMES, UNKNOWNS, levelForXp, xpForLevel, arrestChance, successChance }
  from '../rift/systems/crime_mechanics.js';

let fail = 0;
const bad = (m) => { fail++; console.log('FAIL ' + m); };
const REPORTED_FALLS = ['shoplifting', 'pickpocketing', 'cardskimming', 'burglary', 'disposal', 'arson'];

if (CRIMES.length !== 13) bad('crime count ' + CRIMES.length);
if (SUBCRIMES.length !== 356) bad('subcrime count ' + SUBCRIMES.length);
for (const s of SUBCRIMES) {
  if (!s.crime) bad('no parent crime: ' + s.name);
  if (typeof s.nerve !== 'number') bad('no nerve: ' + s.name);
  if (s.moneyMin === 0 || s.moneyMax === 0) bad('zero money range, should be null: ' + s.name);
  if (typeof s.difficulty !== 'number' || s.difficulty < 1) bad('no difficulty: ' + s.name);
}

// the three blocks, each ours, each in one place
for (const k of ['CE_PER_NERVE', 'CE_LEVEL_FACTOR', 'ARREST_BASE', 'ARREST_SKILL_FALL',
                 'SUCCESS_SKILL_SLOPE', 'SUCCESS_FLOOR', 'SUCCESS_CEIL']) {
  if (!UNKNOWNS[k]) bad('missing constant ' + k);
  if (!/OURS, not Torn/.test(UNKNOWNS[k].comment || '')) bad('comment does not say ours: ' + k);
}

// the curve is written down, not implied
if (xpForLevel(2) !== 120) bad('L2 should be 120, got ' + xpForLevel(2));
if (xpForLevel(10) !== 3000) bad('L10 should be 3000, got ' + xpForLevel(10));
if (xpForLevel(100) !== 300000) bad('L100 should be 300000, got ' + xpForLevel(100));
if (levelForXp(xpForLevel(37)) !== 37) bad('level round-trip fails at 37');

// floors and ceilings hold
const first = CRIMES[0], last = CRIMES[CRIMES.length - 1];
if (Math.abs(arrestChance(first, first.subcrimes[0], 1) - 0.30) > 0.011) bad('arrest start not 30%');
if (arrestChance(first, first.subcrimes[0], 100) !== 0.02) bad('arrest floor not 2%');
if (arrestChance(last, last.subcrimes[0], 1) > 0.60) bad('arrest ceiling broken');
if (successChance(first, first.subcrimes[0], 0, 0) < 0.05) bad('success floor broken');
if (successChance(first, first.subcrimes[0], 100, 1) > 0.95) bad('success ceiling broken');

// money per nerve table: falling rows are reported on the issue, not hidden
let prev = 0;
for (const c of CRIMES) {
  const rows = c.subcrimes.filter((s) => s.moneyMax != null && s.nerve > 0)
    .map((s) => s.moneyMax / s.nerve);
  if (!rows.length) { console.log(c.key + ' best money per nerve null (skipped)'); continue; }
  const best = Math.max(...rows);
  console.log(c.key + ' best money per nerve ' + Math.round(best));
  if (best + 0.001 < prev) {
    if (REPORTED_FALLS.includes(c.key)) console.log('REPORTED on #148: money per nerve falls at ' + c.key);
    else bad('money per nerve falls at ' + c.key);
  }
  prev = best;
}

// jail must stay at or under the 4-hour hospital ceiling
const util = await import('../rift/core/util.js').catch(() => null);
const ceiling = util && util.HOSPITAL_CEIL != null ? util.HOSPITAL_CEIL : 240;
for (const s of SUBCRIMES) {
  if (s.jailMax != null && s.jailMax > ceiling) bad('jail above hospital ceiling: ' + s.name);
  if (s.jailMin != null && s.jailMin > ceiling) bad('jail min above hospital ceiling: ' + s.name);
}

console.log(fail);
process.exit(fail === 0 ? 0 : 1);
