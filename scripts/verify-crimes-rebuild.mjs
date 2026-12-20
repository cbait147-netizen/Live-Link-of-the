import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';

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
for (const fn of ['crimeScreenShell', 'crimeRowBase', 'crimeStatsPanelHtml', 'crimeSkeleton',
  'crimeRowsBootlegging', 'crimeTabs', 'crimeHubCardHtml', 'crimeHub', 'crimeBanner',
  'crimeLevelStrip', 'drawPickTargetVisuals', 'drawPickpocketVisuals']) {
  if (!new RegExp('function ' + fn + '\\b').test(shell)) bad('missing: ' + fn);
}

// the seven objections, as source facts
if (/Back to Crimes/i.test(shell)) bad('old back label still present');
if (!/Back to Hub/.test(shell)) bad('Back to Hub missing');
if (/BEGINNER|DEMORALIZED/i.test(shell)) bad('level bar copy still present');
if (/Action\s*<\/?[a-z]*>?\s*Idle/i.test(shell) || /\/\+\\\$0/.test(shell)) bad('sell row action/amount still present');
if (/rf-crime-statstoggle/.test(shell)) bad('old floating stats toggle still present');

// issue #142: old hub tab bar and old card parts are gone
for (const old of ['rf-crime-tabnav', 'rf-crime-tabs', 'rf-crime-cellfoot', 'rf-crime-seg', 'rf-crime-cellnum']) {
  if (shell.includes(old)) bad('old hub markup still present: ' + old);
}
if (!/rf-cr-listhead/.test(shell) || !/href="\/city\.php"/.test(shell)) bad('new list header or City link missing');
if (/CRIMES_CSS[\s\S]*?grid-template-columns:repeat\(4,188px\)/.exec(shell) === null) bad('hub grid columns missing');
if (/\.rf-crime-hub \.grid\{[^}]*gap:10px/.exec(shell) === null) bad('hub grid gap missing');
if (/\.rf-hubcard \.rf-hubimg\{[^}]*width:188px;height:96px/.exec(shell) === null) bad('hub card image layer missing');

// rows: hairline only, no box
const css = shell.slice(shell.indexOf('var CRIMES_CSS'));
if (/\.rf-crime-row\{[^}]*border:1px/.test(css)) bad('row box border still in CSS');
if (!/\.rf-crime-row\{[^}]*border-bottom:1px/.test(css)) bad('row hairline missing from CSS');

// level strip geometry
for (const [w, h] of [['744px', '10px'], ['738px', '4px']]) {
  if (!css.includes(w) || !css.includes(h)) bad('level strip geometry missing: ' + w + 'x' + h);
}
if (/%\s*\)/.test(css) && /progress.*percent/i.test(css)) bad('percentage progress introduced');
if (!/Crime skill: /.test(shell) || !/searchDenseDay/.test(shell)) bad('day strip or skill tooltip missing');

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

// issue #142 item 8: every row photo cell resolves
let failedImageCells = 0;
const rowAssets = [
  'alley.jpg', 'subway.jpg', 'junk.jpg', 'beach.jpg', 'cemetery.jpg', 'fountain.jpg',
  'warehouse.jpg', 'graffiti.jpg', 'shop.jpg', 'atm.jpg', 'house.jpg', 'crowd.jpg',
  'hustle.jpg', 'papers.jpg', 'phone.jpg', 'fire.jpg'
];
for (const f of rowAssets) if (!existsSync('assets/crimes/' + f)) failedImageCells++;
for (const n of want) if (!existsSync(dir + '/' + n + '.jpg')) failedImageCells++;
const genreDir = 'assets/crimes/genres';
if (!existsSync(genreDir)) failedImageCells++;
else {
  for (const n of ['action','comedy','drama','fantasy','horror','romance','sci-fi','thriller']) {
    if (!existsSync(genreDir + '/' + n + '.png')) failedImageCells++;
  }
}
if (failedImageCells > 0) bad('image cells failed to load: ' + failedImageCells);

// issue #142 items 7 and 11: 78 banner images, six stages for each of 13 hyphen slugs
const slugs = ['search-for-cash','bootlegging','graffiti','shoplifting','pickpocketing','card-skimming',
  'burglary','hustling','disposal','cracking','forgery','scamming','arson'];
const bannerDir = 'assets/crimes/banner';
let missingBanners = 0;
let bannerWebp = 0;
if (!existsSync(bannerDir)) { missingBanners = 78; bad('banner folder missing'); }
else {
  for (const slug of slugs) {
    for (let st = 1; st <= 6; st++) {
      const p = bannerDir + '/' + slug + '/stage-' + st + '.webp';
      if (!existsSync(p) || statSync(p).size === 0) missingBanners++;
      else bannerWebp++;
    }
  }
  for (const f of readdirSync(bannerDir, { recursive: true })) {
    if (String(f).endsWith('.webp')) bannerWebp += 0; // counted above
  }
  if (missingBanners > 0) bad('missing banner files: ' + missingBanners);
  if (!existsSync(bannerDir + '/MANIFEST.txt')) bad('banner MANIFEST.txt missing');
  if (!existsSync(bannerDir + '/banner-manifest.json')) bad('banner-manifest.json missing');
  if (!existsSync(bannerDir + '/CREDITS.txt')) bad('banner CREDITS.txt missing');
  try {
    const mf = JSON.parse(readFileSync(bannerDir + '/banner-manifest.json', 'utf8'));
    let entries = 0;
    for (const c of (mf.crimes || [])) {
      for (const st of (c.stages || [])) {
        entries++;
        const fp = st.path || '';
        if (!fp || !existsSync(fp)) { missingBanners++; continue; }
        const buf = readFileSync(fp);
        if (st.bytes && buf.length !== st.bytes) bad('banner byte count mismatch: ' + fp);
        if (st.sha256) {
          const h = createHash('sha256').update(buf).digest('hex');
          if (h !== st.sha256) bad('banner sha256 mismatch: ' + fp);
        }
      }
    }
    if (entries !== 78) bad('banner manifest entries: ' + entries);
  } catch (e) { bad('banner manifest unreadable'); }
  const count = readdirSync(bannerDir, { recursive: true }).filter((f) => String(f).endsWith('.webp')).length;
  if (count !== 78) bad('banner image count: ' + count);
}

// engine untouched except the #142 additions
const engine = readFileSync('rift/systems/crimes.js', 'utf8');
const ids = ['searchforcash','bootlegging','graffiti','shoplifting','pickpocketing','cardskimming',
  'burglary','hustling','disposal','cracking','forgery','scamming','arson'];
for (const id of ids) if (!engine.includes(id)) bad('crime missing from engine: ' + id);
if (!/function searchDenseDay\b/.test(engine)) bad('searchDenseDay missing from engine');
if (!/searchDenseDay: searchDenseDay/.test(engine)) bad('searchDenseDay not exported');

// issue #143: all six Search for Cash locations have a dense day, the nav gate compares before writing,
// nav hidden writes are shell-own, and the 390 card/header/genre rules exist
const denseLine = engine.match(/var SEARCH_DENSE_DAYS = \[([^\]]*)\]/);
if (!denseLine) bad('SEARCH_DENSE_DAYS missing');
else {
  const days = denseLine[1].split(',').map((v) => v.trim());
  if (days.length !== 6 || days.some((v) => !v || v === 'null')) bad('SEARCH_DENSE_DAYS must give all six locations a day');
}
if (!/function applyNavGate[\s\S]*?hasAttribute\("hidden"\)/.test(shell)) bad('applyNavGate does not compare hidden before writing');
if (!/m\.attributeName === "hidden"[^\n]*\.nav-item/.test(shell)) bad('shellOwnMutation does not treat nav hidden writes as its own');
for (const rule of ['.rf-crimes .rf-hubstar{display:flex;position:absolute;left:3px;top:11px;width:20px;height:20px;z-index:3}',
  '.rf-crimes .rf-hubexpbar{position:absolute;left:58px;right:16px;top:19px;display:block;width:auto;height:4px;margin:0;z-index:3}',
  '.rf-crimes .rf-cr-listlinks{gap:8px;padding-right:10px;flex:0 0 auto}',
  '.rf-crimes .rf-cr-listlink{flex:0 0 auto;width:auto;min-width:24px}',
  '.rf-crimes .rf-cr-genrename{flex:1 1 auto;width:auto;min-width:0}']) {
  if (!shell.includes(rule)) bad('issue #143 rule missing: ' + rule);
}

console.log(fail);
process.exit(fail === 0 ? 0 : 1);
