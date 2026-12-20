import { readFileSync, existsSync, readdirSync } from 'node:fs';

let fail = 0;
const bad = (m) => { fail++; console.log('FAIL ' + m); };
const shell = readFileSync('rift/ui/shell.js', 'utf8');

// deleted: the old renderers must be gone
for (const fn of ['crimeRowHtml', 'crimeSearchRows', 'crimeBootleggingCopyRow', 'crimeBootleggingRows',
  'crimeGraffitiRows', 'crimeShopliftingRows', 'crimePickpocketRowHtml', 'crimePickpocketRows',
  'crimeCardRows', 'crimeBurglaryRows', 'crimeHustlingRows', 'crimeDisposalRows', 'crimeCrackingPage',
  'crimeForgeryRows', 'crimeScammingRows', 'crimeArsonRows', 'crimeTargetList', 'crimeQueue',
  'crimeTerritory', 'crimeStatsExtras', 'crimeLevelBar', 'crimeStatsPanel', 'crimePanel']) {
  if (new RegExp('function ' + fn + '\\b').test(shell)) bad('still defined: ' + fn);
}

// built: the new shell and row base
for (const fn of ['crimeScreenShell', 'crimeRowBase', 'crimeStatsPanelHtml', 'crimeSkeleton']) {
  if (!new RegExp('function ' + fn + '\\b').test(shell)) bad('missing: ' + fn);
}

// the seven objections, as source facts
if (/Back to Crimes/i.test(shell)) bad('old back label still present');
if (!/Back to Hub/.test(shell)) bad('Back to Hub missing');
if (/BEGINNER|DEMORALIZED/i.test(shell)) bad('level bar copy still present');
if (/Action\s*<\/?[a-z]*>?\s*Idle/i.test(shell) || /\/\+\\\$0/.test(shell)) bad('sell row action/amount still present');
if (/rf-crime-statstoggle/.test(shell)) bad('old floating stats toggle still present');

// rows: hairline only, no box
const css = shell.slice(shell.indexOf('var CRIMES_CSS'));
if (/\.rf-crime-row\{[^}]*border:1px/.test(css)) bad('row box border still in CSS');
if (!/\.rf-crime-row\{[^}]*border-bottom:1px/.test(css)) bad('row hairline missing from CSS');

// level strip geometry
for (const [w, h] of [['744px', '10px'], ['738px', '4px']]) {
  if (!css.includes(w) || !css.includes(h)) bad('level strip geometry missing: ' + w + 'x' + h);
}
if (/%\s*\)/.test(css) && /progress.*percent/i.test(css)) bad('percentage progress introduced');

// portraits
const dir = 'assets/crimes/portraits';
const want = ['businessman','businesswoman','classy_lady','cyclist','drunk_man','drunk_woman','elderly_man',
  'elderly_woman','gang_member','homeless_person','jogger','junkie','laborer','mobster','police_officer',
  'postal_worker','rich_kid','sex_worker','student','thug','young_man','young_woman'];
if (!existsSync(dir)) bad('portraits folder missing');
else {
  const have = new Set(readdirSync(dir).map((f) => f.replace(/\.(jpg|jpeg|png|webp)$/i, '')));
  for (const n of want) if (!have.has(n)) bad('portrait missing: ' + n);
}

// engine untouched
const engine = readFileSync('rift/systems/crimes.js', 'utf8');
const ids = ['searchforcash','bootlegging','graffiti','shoplifting','pickpocketing','cardskimming',
  'burglary','hustling','disposal','cracking','forgery','scamming','arson'];
for (const id of ids) if (!engine.includes(id)) bad('crime missing from engine: ' + id);

console.log(fail);
process.exit(fail === 0 ? 0 : 1);
