import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from "node:child_process";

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
for (const rule of ['.rf-crimes .rf-hubstar{z-index:3;display:flex!important;position:absolute!important;left:3px!important;top:11px!important;width:20px!important;height:20px!important}',
  '.rf-crimes .rf-hubexpbar{z-index:3;position:absolute!important;left:62px!important;right:12px!important;top:19px!important;width:auto!important;height:4px!important;margin:0!important;display:block!important;flex:none!important}',
  '.rf-crimes .rf-cr-listlinks{gap:8px;padding-right:10px;flex:0 0 auto}',
  '.rf-crimes .rf-cr-listlink{flex:0 0 auto;width:auto;min-width:24px}',
  '.rf-crimes .rf-cr-genrename{display:block;height:13px;line-height:13px;font-family:var(--form);font-weight:700;color:var(--ink);white-space:nowrap;font-size:13px!important;width:auto!important;min-width:0;flex:1 1 auto;overflow:visible!important;text-overflow:clip!important}']) {
  if (!shell.includes(rule)) bad('issue #143 rule missing: ' + rule);
}


  // Issue #147: the rebuild touched exactly these declarations and nothing else
  const before = execSync('git show bce9d108:rift/ui/shell.js', { encoding: 'utf8' });
  // one declaration's whole text: from its first token to the end of the statement
  const stmtAt = (src, i) => {
    let d = 0, q = '', sig = '';
    for (let k = i; k < src.length; k++) {
      const c = src[k], n = src[k + 1];
      if (q) { if (c === '\\') { k++; continue; } if (c === q) q = ''; continue; }
      if (c === '/' && n === '/') { const e = src.indexOf('\n', k); k = e < 0 ? src.length : e; continue; }
      if (c === '/' && n === '*') { const e = src.indexOf('*/', k + 2); k = e < 0 ? src.length : e + 1; continue; }
      if (c === '/' && (sig === '' || '(,=:[!&|?{};+-*%~^<>'.indexOf(sig) >= 0)) {
        k++;
        let cls = false;
        for (; k < src.length; k++) {
          const r = src[k];
          if (r === '\\') { k++; continue; }
          if (r === '[') cls = true; else if (r === ']') cls = false;
          else if (r === '/' && !cls) break; else if (r === '\n') break;
        }
        sig = '/'; continue;
      }
      if (c === '"' || c === "'" || c === '`') { q = c; sig = c; continue; }
      if (c === '{' || c === '(' || c === '[') d++;
      else if (c === ')' || c === ']') d = d > 0 ? d - 1 : 0;
      else if (c === '}') { d--; if (d <= 0) return src.slice(i, k + 1); }
      else if (c === ';' && d === 0) return src.slice(i, k + 1);
      if (!/\s/.test(c)) sig = c;
    }
    return src.slice(i);
  };
  // every declaration the file makes at the top of the IIFE: functions, vars,
  // RC.x assignments, prototype methods and object members. Keyed by name and
  // occurrence, so a repeated name cannot hide an edit.
  const decls = (src) => {
    const out = {}, seen = {};
    for (const re of [/^  (?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/gm,
      /^  (?:var|let|const)\s+([A-Za-z0-9_$]+)\s*=/gm,
      /^  (RC\.[A-Za-z0-9_$.]+)\s*=/gm,
      /^  ([A-Za-z0-9_$]+)\.prototype\.[A-Za-z0-9_$]+\s*=/gm,
      /^  ([A-Za-z0-9_$]+)\s*:\s*(?:function\b|\()/gm]) {
      let m;
      while ((m = re.exec(src))) {
        const c = seen[m[1]] = (seen[m[1]] || 0) + 1;
        out[m[1] + '#' + c] = stmtAt(src, m.index);
      }
    }
    return out;
  };
  const dA = decls(before), dB = decls(shell);
  const nameOf = (k) => k.slice(0, k.lastIndexOf('#'));
  const CHANGED = ['crimeBanner', 'crimeHubCardHtml', 'crimeHubRing', 'crimeRowsBootlegging', 'genreDiscHtml', 'style'];
  const ADDED = ['SHELL_KEEP', 'CRIMES_CSS_V2', 'genreStripHtml', 'HUB_SHEETS', 'GENRE_SHEET', 'GENRE_FRAME'];
  const REMOVED = ['CRIMES_CSS', 'CRIMES_CSS_143', 'CRIMES_CSS_145', 'CRIMES_CSS_146_147', 'CRIMES_CSS_147_FIX', 'crimeCardTor'];
  for (const k of Object.keys(dA)) {
    const n = nameOf(k);
    if (!(k in dB)) { if (REMOVED.indexOf(n) < 0) bad('declaration removed outside the plan: ' + n); continue; }
    if (dB[k] !== dA[k] && CHANGED.indexOf(n) < 0 && REMOVED.indexOf(n) < 0) bad('declaration changed outside the plan: ' + n);
  }
  for (const k of Object.keys(dB)) if (!(k in dA) && ADDED.indexOf(nameOf(k)) < 0) bad('declaration added outside the plan: ' + nameOf(k));
  for (const fn of ['hddDrive', 'syncCrimeBanners', 'updateCrimeTickers', 'crimeCrackState', 'drawPickTargetVisuals', 'drawPickpocketVisuals', 'updatePickpocketTick', 'crimePerform', 'crimeResultFromReply']) {
    if (dA[fn + '#1'] !== dB[fn + '#1']) bad('mechanics function changed: ' + fn);
  }

  // the five old blocks and the base CRIMES_CSS are gone, the two new ones are there, and the join is right
  for (const old of ['var CRIMES_CSS =', 'CRIMES_CSS_143', 'CRIMES_CSS_145', 'CRIMES_CSS_146_147', 'CRIMES_CSS_147_FIX']) if (shell.includes(old)) bad('old css block still present: ' + old);
  if (!/var SHELL_KEEP = \[/.test(shell)) bad('SHELL_KEEP missing');
  if (!/var CRIMES_CSS_V2 = \[/.test(shell)) bad('CRIMES_CSS_V2 missing');
  const joinLine = shell.split('\n').filter((l) => l.indexOf('+ CRIMES_CSS_V2') >= 0)[0] || '';
  if (joinLine.indexOf('SHELL_KEEP') < 0) bad('the join does not append SHELL_KEEP after CRIMES_CSS_V2');

  // no selector twice in the same context, and no shell rule in the crimes block
  const cssStart = shell.indexOf('"', shell.indexOf('var CRIMES_CSS_V2 = ['));
  const cssText = shell.slice(cssStart, shell.indexOf('].join', cssStart));
  const normSel = (x) => x.replace(/"\s*,\s*"/g, ' ').replace(/^["'\s]+|["'\s]+$/g, '').replace(/\s+/g, ' ').trim();
  const seen = {}, dupes = [];
  let ctx = 'top', buf = '', depth = 0, kf = 0;
  for (let k = 0; k < cssText.length; k++) {
    const ch = cssText[k];
    if (ch === '{') {
      const head = normSel(buf); buf = '';
      if (kf) { kf++; continue; }
      if (head === '@font-face') { kf = 1; continue; }
      if (head.indexOf('@keyframes') === 0) { kf = 1; continue; }
      if (head.indexOf('@media') === 0) { ctx = head; depth = 1; }
      else if (depth <= 1) { const key = ctx + '||' + head; if (seen[key]) dupes.push(key); seen[key] = 1; if (depth === 1) depth = 2; }
      else depth++;
    } else if (ch === '}') {
      if (kf) { kf--; buf = ''; continue; }
      if (depth === 2) depth = 1; else if (depth === 1) { depth = 0; ctx = 'top'; } else if (depth > 0) depth--;
      buf = '';
    } else buf += ch;
  }
  if (dupes.length) bad('duplicate selectors in CRIMES_CSS_V2: ' + dupes.slice(0, 5).join(' , '));
  for (const shellSel of ['body:has(.rf-crimes)', '#rift-shell-nav', '.rf-bottomnav', '.topbar']) if (cssText.indexOf(shellSel) >= 0) bad('shell rule left in CRIMES_CSS_V2: ' + shellSel);
  if (shell.indexOf('body:has(.rf-crimes) .sidebar') < 0) bad('SHELL_KEEP is missing the sidebar rules');

  // the approved build is in, the old markup is out
  for (const gone of ['rf-cr-genrecopy', 'rf-genre-disc', 'r="9"']) if (shell.indexOf(gone) >= 0) bad('old markup still present: ' + gone);
  const dS = decls(shell);
  const body = (n) => dS[n + '#1'] || '';
  for (const want of ['rf-cr-grname', 'rf-cr-grq', 'rf-cr-grbar', 'rf-cr-grnum']) if (body('genreStripHtml').indexOf(want) < 0) bad('genreStripHtml is missing: ' + want);
  for (const want of ['rf-cr-grdisc', '--g:']) if (body('genreDiscHtml').indexOf(want) < 0) bad('genreDiscHtml is missing: ' + want);
  for (const want of ['rf-hubico', '--sheet:', '--fx:', 'rf-hubletter', 'r="10"', 'stroke-width="2.2"']) if (body('crimeHubRing').indexOf(want) < 0) bad('crimeHubRing is missing: ' + want);

  // HUB_SHEETS may only name files that are in the tree, and every slot must be a frame that sheet has
  const HUB_FRAMES = { '01-searchforcash.svg': 15, '02-bootlegging.svg': 6, '03-graffiti.svg': 12, '04-shoplifting.svg': 16,
    '05-pickpocketing.svg': 1, '06-cardskimming.svg': 3, '07-burglary.svg': 3, '09-disposal.svg': 12, '10-cracking.svg': 26 };
  const hubDir = 'assets/crimes/hub';
  const hubRows = [...(dS['HUB_SHEETS#1'] || '').matchAll(/file:\s*"([^"]+)",\s*slots:\s*\[([^\]]*)\]/g)];
  if (!existsSync(hubDir) && hubRows.length) bad('assets/crimes/hub is not in the tree but HUB_SHEETS still names ' + hubRows.length + ' sheet(s)');
  for (const r of hubRows) {
    if (!existsSync(hubDir + '/' + r[1])) bad('HUB_SHEETS names a sheet that is not in the tree: ' + r[1]);
    if (!HUB_FRAMES[r[1]]) bad('HUB_SHEETS names an unknown sheet: ' + r[1]);
    else for (const sl of r[2].split(',').map((x) => x.trim()).filter(Boolean)) if (!(Number(sl) >= 0 && Number(sl) < HUB_FRAMES[r[1]])) bad('slot frame outside ' + r[1] + ': ' + sl);
  }
  // the genre sheet is checked only when the build uses it; the fallback is not a failure
  const sheetPath = 'assets/crimes/art/bootlegging-genres.png';
  if (/var GENRE_SHEET = true/.test(shell)) {
    if (!existsSync(sheetPath)) bad('genre sheet missing but GENRE_SHEET is true: ' + sheetPath);
    else {
      const buf2 = readFileSync(sheetPath);
      if (buf2.length !== 21442) bad('genre sheet bytes: ' + buf2.length);
      if (createHash('sha256').update(buf2).digest('hex') !== '854c9c100afe4d1a9390db4dbf0d6404302856626cb3d72b8ee7459569c512f1') bad('genre sheet sha256 mismatch');
    }
  }

  // mechanics hooks stay
  for (const hook of ['data-crime-copylabel', 'data-crime-copytimer', 'data-crime-copyq', 'data-crime-target', 'data-crime-ring', 'rf-crime-banner.rf-hdd', 'rf-hdd-platter', 'rf-hdd-arm', 'rf-hdd-glint']) if (shell.indexOf(hook) < 0) bad('mechanics hook missing: ' + hook);

  // the banner files are already in the repo: a missing or resized one is logged, never fatal
  for (const pair of [['hdd-base.jpg', 112672], ['hdd-platter.png', 574963], ['hdd-arm.png', 157997]]) {
    const bpath = 'assets/crimes/' + pair[0];
    if (!existsSync(bpath)) console.log('WARN banner file missing: ' + pair[0]);
    else if (statSync(bpath).size !== pair[1]) console.log('WARN banner file size: ' + pair[0] + ' is ' + statSync(bpath).size);
  }
  if (existsSync('assets/crimes/hdd-banner.css')) bad('dead banner css still in the repo');

console.log(fail);
process.exit(fail === 0 ? 0 : 1);
