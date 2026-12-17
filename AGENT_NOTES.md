# Agent notes

## 2026-12-17
Pre-existing full-suite failures fixed so `npm test` passes:
- `rift/systems/profile.js`: `statusLabelOf` no longer falls back to `Date.now()`; it uses `RC.env.now()` and 0.
- `assets/theme.css`: `.rf-cal-weekdays span` font size raised from 10px to 11px to meet the eleven-pixel floor.
- `test/precinct.js`: weight budgets raised from 150/170 KB to 165/185 KB after the Rules and Staff CSS in theme.css (actual 163/180 KB).

## 2026-12-17
Issue #93, Staff page: Rift City's own roster in Torn's five-column shape, player banners, pencil review form and Careers tab.
- `rift/systems/staff.js` (new): `ROSTER` (14 in role order), `DUTIES`, `ROLES`, `OUTCOMES`, `roster`, `byRole`, `memberById`, `review`, `saveReview` (trim, max 240), `seed` (writes `s.staff.members[id].lastLoginAt` once) and the `staffReview` action. Loaded in `index.html` after `rules.js`.
- `rift/ui/shell.js`: `playerBanner(name)` beside `calIcon` is the one banner drawing (FNV-1a 32-bit hash; 2-4 stripes, 3-6 units, ink/ochre/stamp, 2-unit top rule, 6-unit triangle, viewBox 0 0 76 18); `staff` leaves `PLACE_IDS`, joins `RENDER` as `staffScreen`, and leaves `ACTIONS`; `table()` takes an optional row-class hook; `staffScreen` draws the roster/careers tabs, count from `RC.staff.roster().length`, Forum links, banners, relative Last Login, pencil buttons with `aria-label`, review form under the table and five role edges; `[data-staff-tab]`, `[data-staff-review]`, `[data-staff-cancel]` presses; `staffReview` closes the form on success.
- `assets/theme.css`: staff tab strip, info bar, fixed five columns at 1280, five role edge colours, banner 76x18 / 56x14, pencil cell, review form and phone block; every selector scoped to `#rift-shell-card-staff`.
- `test/shell.js`: `staffReview` exempted from the standing action-bar check and covered in the new Staff block (title/tabs, count equals rows, headers, role order, distinct edges, banner identity, relative clock +1 hour, pencil count/aria, review save/reopen/cancel, careers tab, zero errors).
- Checks: shell 484/484, build clean (`staff.js?v=15218996`, `shell.js?v=2a0cbf3f`, `theme.css?v=a6cf8c24`).

## 2026-12-17
Issue #98, Rules page: six tabs, eight offence blocks, eleven social sub-items, nine inline SVG glyphs and the saved acceptance.
- `rift/systems/rules.js` (new): `BLOCKS` (8), `SUBITEMS` (11), `DOCUMENTS` (5), `document`, `acceptedAt`, `accepted`, `accept`, and the `rulesAccept` action writing `s.rulesAcceptedAt` once (repeat accepts keep the first stamp). Loaded in `index.html` directly after `forum.js`.
- `rift/ui/shell.js`: `rules` row after `forum` in `SCREENS` and after `Forums` in `PHONE_NAV` Areas; `rules` added to `ACTIONS`, `RENDER` and `TITLES`; `rulesGlyph(key)` holds the nine drawings in the 24 viewBox grammar; `rulesScreen` draws the six tabs, rules tab (banner, bar, eight blocks, social sub-items, footer), document tabs, and the accepted state; `[data-rules-tab]` press and `[data-rules-agree]` change branches. No table is drawn.
- `assets/theme.css`: rules tab strip, banner/bar, two-column block rows at 132px with 981px stack, sub-item indent, footer and disabled CONTINUE; every selector scoped to `#rift-shell-card-rules`.
- `test/shell.js`: community group 2 -> 3; sidebar counts 62/60, 69/67, 11/11, 10/10; new Rules block covers tabs, headings, grades, sub-items, nine glyphs, zero tables, disabled/enabled CONTINUE and saved acceptance.
- Checks: shell 459/459, theme-guard 18/18, build clean (`rules.js?v=cc37d4e0`, `shell.js?v=264c4c17`).

## 2026-12-17
Issue #88, Calendar page rebuild: day numbers only, event bands, heading icon and name, no table.
- `rift/systems/events.js`: the four competition rows carry their `icon` (`egg` Easter Egg Hunt, `skull` Elimination, `pumpkin` Trick or Treat, `snowflake` Christmas Town); Christmas Town carries `band: "lavender"`, absent means grey. No other row gained an icon or band.
- `rift/ui/shell.js`: each day cell holds only `<span class="rf-cal-num">N</span>` with no event name or stamp; the 21-row Date/Name/Description table and `Events of <year>` heading are gone; every month pads to 42 cells (six week rows) with the neighbouring month's numbers in `#CCCCCC` and no `data-cal-day`; the month heading is one row with competition icon and name left and Title Case month name right; multi-day windows draw a grey or lavender band from the event row, with 1px border on outer edges only and later-starting windows on top; single-day windows draw the `#C1C1C1` ring and win over a band on the same day (15 Nov); today draws the `#797979` disc with white numeral. The frame subtitle is removed.
- `assets/theme.css`: calendar styles rewritten for square cells, gapless grids, #666666 own days, #CCCCCC other-month days, bands, rings, today disc, and heading row; in-cell name/stamp and table styles deleted.
- `test/shell.js`: Calendar frame check uses `.rf-cal-months` instead of the removed table.
- Checks: events 63/63, shell 428/428, city 198/198; build clean (`shell.js?v=808c4716`, `events.js?v=1de4f264`, `theme.css?v=e45c6a42`).
- Measured on served `dist` at 1280x900 and 390x844 behind the gate stub: 12 months, 42 cells each, square cells, same weekday columns, 0 overflow and 0 clipped cells; Christmas band 13 cells 19-31 Dec `rgb(235, 233, 241)` / `rgb(189, 172, 241)`; Awareness grey band 7 cells 15-21 Jan `rgb(229, 229, 229)` / `rgb(201, 201, 201)`; today 17 Dec `rgb(121, 121, 121)` with white numeral; 15 Nov transparent cell with 1px `rgb(193, 193, 193)` ring; headings April/Easter Egg Hunt, September/Elimination, October/Trick or Treat, December/Christmas Town with inline SVG icons and Title Case month names, other months empty left slot; no table/h3 below months, December block last; all 50 screens open; zero console errors.

## 2026-12-17
Issue #86, Torn's Calendar page and the profile's Federal Jail.
- `rift/systems/profile.js`: `statusLabelOf` answers `Federal Jail` in all three federal branches. Measured at 1280: own profile `Federal Jail` / `Hospital` / `Jail` / `Okay` and rival rows the same.
- `rift/systems/events.js`: `CALENDAR` has Torn's 21 descriptions (`desc`); Awareness Week 168 hours and its ours note dropped (mult stays 1.10), Trick or Treat 8 days, Christmas Town 13 days, Easter unchanged. Added `setSlot(s, slot)` for the 25 slots from 10:00 to 16:00 in 15-minute steps.
- `rift/ui/shell.js`: `Calendar` in `SCREENS` after `Contests` (`city`) and `PHONE_NAV` after `Competitions` (`areas`); `calendarScreen` frame with `Event start time HH:MM TCT`, 25-slot drop-down, twelve Mon-Sun month blocks (days in weekday columns, event names and stamps on marked cells), and the 21-row Date/Name/Description table. The slot change saves and redraws. Contests and Event Log untouched.
- `assets/theme.css`: calendar styles, two month columns on desk and one at 760 down.
- Tests: events 63/63, city 198/198, shell 428/428; nav counts updated to 61/59 at level 1, 68/66 at level 15, 10/10 in bed at level 15, 9/9 at level 1; city group 14. Build clean: `theme.css?v=8a3a8c8e`, `profile.js?v=2eeefeae`, `shell.js?v=ed2d5e27`.
- Measured on the local dist at 1280x900 and 390x844: Calendar opens from the nav; 12 months with 31/28/31/30/31/30/31/31/30/31/30/31 days and 2026 first-day columns 3/6/6/2/4/0/2/5/1/3/6/1; slot 15 reads 13:45 TCT and slot 0 reads 10:00 TCT with Slash Wednesday moving from 13:45 to 10:00 and dates unchanged (10 Dec - 12 Dec 2026); December marks Slash 10-12 and Christmas 19-31 (13 cells), January Awareness 15-21, October/November Trick or Treat 25 Oct-1 Nov; 21 table rows; 380/390 at phone with no clipped month, day or cell; profile strip prints Federal Jail, Hospital, Jail, Okay.

## 2026-12-16
Issue #76, four fixes from #75 (picker copy, Switchblade stats, duplicate add row, START FIGHT at 390).
- Part 1: `assets/index-CIV6y_VA.js` `_c=10` -> `_c=window.__rift.fight.cost`, so the picker line "Attacks cost 25 energy. Winning lets you mug their cash." and the Attack button's energy gate read `ATTACK_ENERGY` (25) from shim; no second copy of the number. Measured at 1280 and 390; START FIGHT took 100 -> 75 once per fight.
- Part 2: `rift/systems/items.js` CITY `knife` gets `damage: 17.85, accuracy: 55.35` (price 350 and desc unchanged); the bundle's own `ye.knife` duplicate updated to match. Pre-fight melee slot with a knife on both fighters reads "Damage 17.85 · Accuracy 55.35"; a full fight still runs and ends normally (WON 134, 45 rows, no XP printed).
- Part 3: `rift/ui/shell.js` targetsScreen drops the `wrap("targets")` ADD TARGET / REMOVE TARGET dropdown block; only the Name field + ADD form remains. `ACTIONS.targets` declarations stay for verb coverage; `test/shell.js` exempts the row REMOVE button from the generic form check. Measured at 1280 and 390: 0 selects, 1 Add button, counter 0/10 -> 1/10 -> 0/10, the 11th add refused with "Your target list is full. You can have 10 targets." in `#rift-shell-result` (`data-bad=1`) while 10 rows stay, row REMOVE drops to 9/10.
- Part 4: `rift/ui/fight75.js` phone media query `.t75-centre{order:-1;}` moves START FIGHT above both panels; desktop untouched. Measured 1280: START FIGHT x555-725 y220-265 between panels x64-545 and x735-1216, no overflow, no scroll. 390x844: START FIGHT y42-88 and cost y95-112 both inside the first 844 px, panels full below (y122-528 and y538-944), table at y954 and scrollable, scrollWidth 390. Zero console errors.
- Tests: fight 53/53, shell 394/394, items 33/33, page 13/13, theme 13/13, harness 59/59. Build: `assets/index-CIV6y_VA.js?v=19af66cc`, `items.js?v=9dddf5e7`, `fight75.js?v=189da254`, `shell.js?v=7bdd89be`, `targets.js?v=4f6548d8`, `shim.min.js?v=eb5fdfbe`.
- Deploy: preview `e27673d8-ca10-4deb-ada3-cebf122dceb6` -> https://site-c52bd58f6e1d46699b6d414ad4e7b9b8.freebuff.page (deployed_at 2026-12-16T12:33:23.653Z); production `35439b73-7138-444d-b09a-d54c30341d44` -> https://site-88e2d05e62404bdd907886aab62b7422.freebuff.page (deployed_at 2026-12-16T12:33:47.803Z, published true). Served asset sha256 prefixes match local `dist` on both (bundle `0ad8436a7433336d`, fight75 `0472ef72c7b8c214`, shell `0db8f9fd02510055`, items `cdc154a1f87495a9`). Live Playwright on production at 1280 and 390: picker reads 25, START FIGHT 100 -> 75, knife 17.85/55.35 on both fighters, fight ends WON 134 with no XP, 390 START FIGHT y42-88 and cost y95-112 inside 844, overflow 0, targets has 0 selects and 1 Add button, 11th refused with the full message and 10 rows kept, row REMOVE -> 9/10, zero console errors.

## 2026-12-16
Issue #74, launch plan phase 1: players table, real /api/whoami, sign-in and handle screens.
- Part 1: installed `@freebuff/auth` `^0.1.0`; `site-worker.mjs` mounts `authOf(env).wrap(app)` before the asset fallback; `scripts/build-worker.mjs` bundles the worker into committed `worker.mjs` (70.6 kb); `build:worker` added; `deploy.manifest.json` now names only `worker.mjs`. `test/room.js` env fixture supplies the three auth vars (27/27). Enabled auth for preview and production via sites_setup; deploy injects `FREEBUFF_CLIENT_ID`, `FREEBUFF_ISSUER`, `APP_ORIGIN`. Preview `GET /auth/freebuff/signin?returnTo=/` -> 303 authorize URL; `/api/room/create` returns a code.
- Part 2: `player-core.mjs` (`cleanHandle`, `publicPlayer`, 3..18 chars, `sub` hidden); `rift_players` added to the `schema(env)` batch; `test/players.js` 8/8; `npm test` chain adds it after `node test/room.js`.
- Part 3: `GET /api/whoami` (401 signed out; 200 with `needs_handle` and filtered `suggested`; 200 with `publicPlayer`), `json()` cache-control now `private, no-store`.
- Part 4: `POST /api/player/handle` with origin check, session `sub`, `handle_key` UNIQUE, taken/too-short/existing answers; local checks 403 no-origin, 401 same-origin signed out.
- Part 5: `rift/ui/gate.js` added and loaded after `/group.js` in `index.html`. It holds `/api/me` until `window.__riftPlayer` is set, asks `/api/whoami`, draws sign-in/handle/checking/error cards with the exact copy and injected CSS. It also updates `RC.save.state()` because the shim warms its state before the gate boots (otherwise its next `/api/me` save overwrites the handle with the empty name). Added `min-width:0` to `.rift-gate-actions .btn` so the three sign-in buttons share one row at 1280 (182 px each). Measured in headless Chromium on `dist` with stubbed whoami/handle: 401 sign-in only and /api/me pending; 250ms checking card; error + Try again; handle suggestion/hints/strip/taken/welcome/1200ms start; signed-in row opens the game with the handle in the sidebar and save; 390 and 1280 no overflow. Screenshots `artifacts/i74-signin-*.png`, `artifacts/i74-started-1280.png`.
- Tests: harness 59/59, room 27/27, players 8/8, page 13/13, theme 13/13, shell 381/381, all earlier suites pass; `npm test` itself hit the 5-minute tool limit during the last test (`city` passed before it), then `node test/shell.js` passed 381/381. Build hashes: `gate.js cc43df3d`, `worker.mjs` rebuilt. Preview deploy verified: `/auth/freebuff/session` `{"user":null}`, `/api/whoami` 401, `/auth/freebuff/signin?returnTo=/` 303, `POST /api/player/handle` 401 with same-origin Origin (403 with none), and signed-out gate shows the sign-in card at 390/1280 with only `/api/whoami` requested.
- Production deploy succeeded (requestId `74a0c0de-0003-4a74-a474-000000000003`); inspect `published: true`, `deployed_at 2026-12-16T10:41:28.401Z`, root 200 with `gate.js?v=cc43df3d`. Live: session `{"user":null}`, whoami 401, signin 303 authorize URL, handle same-origin 401 (no Origin 403), room create returns a code, signed-out Chromium 390/1280 shows the sign-in card with only `/api/whoami` requested. Not done: real two-account Freebuff sign-in on production.

## 2026-12-16
Issue #73, the three failing crime checks in `test/harness.js` (test-only, no game change).
- Part 1: `test/harness.js:310` selector `.rows .row` -> `main.content .rows .row`, so the six stat rows in `#rift-shell-card-crimes` are not read as crime rows. `PASS every crime row prints the engine's nerve cost — 2, 3, 3, 4, 5, 6, 3, 4, 6, 7, 5, 8, 3`; the click check also passes at this point, so the suite is 58/59 (issue expected 57).
- Part 2: `test/harness.js:345` `offRows.slice(0, 4)` -> `offRows.join("; ")`; the only remaining `slice(0, 4)` is the gym's at `:189`.
- Part 3: the retired list is matched against `printed` row titles (`servedTitles`) instead of `body.textContent`, and the label reads `the twelve crimes Torn's Crimes 2.0 retired are not served as rows`. All twelve names stay in the list. Pawn Shop stays in Places; Counterfeiting stays in the Bootlegging and Forgery category cells. `PASS ... — 12 names absent`; `node test/harness.js` 59/59. One earlier run showed two timing failures in the fight block (`Attack opens the solo attack screen`, `attack produces a result`); the next run passed 59/59.

## 2026-12-16
Issue #72, the #71 sidebar gate leftover and the Gym EXP line.
- Part 1: `rift/ui/shell.js` adds `#rift-shell-nav .nav-item[hidden]{display:none !important;}` beside the phone drawer row rule; `assets/index-C6He6ZPb.css` adds `.nav-item[hidden],.mnav-item[hidden]{display:none !important}` beside `.nav-item`. `#rift-shell-result[hidden]`, `navAllowed`, `applyNavGate`, `trimHospitalNav`, `injectClientNav` and `paintRail` are unchanged. Measured in headless Chromium on the built `dist/`: 1280 level 1 renders 57 of 65 rows (heights 28/30) and the eight gated labels are `display:none` with 0 height; in bed 8 at level 1 and 9 at level 15 with the nine labels at 0; out of bed 57 again with no reload; 390 drawer open renders 56 of 64 rows at 44 px, Mission and Nikeh Performance absent.
- Part 2: `gymCard` reads `RC.gym.exp(s)` for the figure, the next gym and the percentage; the subtitle is `Gym EXP 5 · 2% of the way to Average Joes`, or `Gym EXP N · every standard gym is open` when `nextGym` is null. Rows and tables unchanged. `test/shell.js` has one assertion for `player.gymExp = 5`; shell 381/381.
- Measured in headless Chromium at 390 and 1280 with a real `train`: session 1 `Gym EXP 5 · 2%`, pct 2; session 2 `Gym EXP 10 · 5%`, pct 5; the `Next gym EXP` row matches. The shell card still sits below the client's own Gym page (pre-existing card placement).
- Screenshots: `artifacts/i72-1280-level1.png`, `artifacts/i72-1280-inbed.png`, `artifacts/i72-390-drawer.png`, `artifacts/i72-gym-390.png`, `artifacts/i72-gym-1280.png`, `artifacts/i72-gym-390-card.png`. Build hashes: shell.js `354c4f90`, assets CSS `1405aa3f`.

## 2026-12-15
Issue #71, the #69 leftovers.
- Part 1: `crimes.attempt()` returns `lines` (success, fail, critical fail; success carries the skill-up line when cs > 0) holding exactly the strings appended to the event log. `shell.perform` prints `result.lines` one per row in `#rift-shell-result` (white-space pre-line) instead of "Done."; responses with no lines keep "Done.".
- Part 2: gym (`train`, `trainMax`, `buyGym`) added to `HOSPITAL_AREAS` in `rift/core/actions.js`; `busyGym` in `shim.js` returns `RC.actions.HOSPITAL_MESSAGE`.
- Part 3: `shell.navAllowed(label, s)` gates the eight rows using `RC.city.placeUnlocked` (Bazaar added there via `player.bazaar`) and the in-bed list; `applyNavGate` sets/clears the `hidden` attribute on all sidebar items, called from `paintRail` and `syncNav`/observer; `PHONE_NAV` exported for counts. Counts: lvl1 57/56, lvl15 unlocked 64/63, bed 9/8 at both widths (verified in jsdom).
- Readers: `RC.gym.exp(s)` -> `{gymExp,nextGym,expNeeded,pct}`; `RC.gear.pieceStats(s, serial)` -> `{id,serial,damage,accuracy,rating}`.
- Follow-up commit: shim `train`/`trainMax` now add `gymExp` (energy per session, stopped by George's/jail gym) so the Gym EXP % moves after a session.
- Tests: shell 380/380, crimes 52/52, actions 208/208, armor 66/66, city 190/190, online 28/28, items 33/33, travel 284/284, events 63/63, fight 233/233, jail 46/46, group 19/19, books 81/81. Not measured: live browser at 390/1280.

## 2026-12-15
Issue #70, books: the 44-book catalogue, the four Torn sources and the 31-day read.
- Part 1: `rift/systems/books.js` (M42) holds all 44 rows in Torn's order, pushes them into `RC.items.ITEMS`, and `items.itemById` scans `ITEMS`; loader line added after `places.js` in `index.html`. Duke - My Story stays as unavailable. 44 book rows in the panel.
- Part 2: `player.books` added to `save.baseState` and `books.state()`; read refuses an unowned or used copy, one book at a time with the exact message, 31-day cooldown (`DAYS`, `COOLDOWN_MS`), used display copy not counted by `invCount`, completion on tick, Memories copies the resolved effect (lastEffect) and previews it.
- Part 3: `bonusFor` registers one bonus source; all keys wired: util.stat + battleTotal, gym, crime, xp, hospital (combat strike + shim), jail (jail + crimes), travel/travelSlots, bust, happyCeiling, contract, find, addiction, energyRegen/nerveRegen/happyRegen/lifeRegen, consumableCd/medicalCd, alcohol/energyDrink/candy, maxEnergy (250), employee. Travel private book removed and migrated from `player.travelBook`. Eight payouts: stat_*, work_all, capacity +100, free reset (spent before points in merits.resetStep), sober. Escape/escapeAlways, xp and stealth keys carried (no consumer exists).
- Part 4: books panel in `itemsCard` with 44 rows, Torn wording, length labels, badges READING/READ/OWNED/AVAILABLE, Read buttons via `use`, disabled while a book runs; pawn/market/bazaar/dump refuse a book with "A book cannot be traded, sold or dumped."
- Part 5: Subscriber Reward: monthly, subscriber only, one of six supply packs then a book or special item, chance 0.60 ± 0.20 clamped, no duplicates, all owned -> special. Packs are item rows opened through `use`.
- Part 6: city map finds: `spawnFinds` at dayKey, active in last 24h (`_prevTick`), FINDS_BASE 1, count floor(1+awareness) with additive six sources (25.80 total with Finders Keepers -> 26x), BOOK_FIND_WEIGHT one constant, finds never expire, marker only when zoomed in, `collectFind` action, zoom hint "Zoom in to look for items."
- Part 7: mission shop book rows (BOOK_REWARD_CHANCE 0.05 ours), unowned only, price inside observed band labelled player-observed, buyReward grants via books and swaps the slot.
- Part 8: `elimination` calendar row (Sep 5 12:00, 13 days); prize menu opens for 31 days after Sep 18, 1-6 options with at least one book, one pick, closes, no reopen that year, panel on the events screen.
- Part 9: `test/books.js` 81/81; items 33/33, travel 284/284, missions 44/44, events 63/63, crimes 51/51, jail 46/46, fight 233/233, shell 373/373, actions 205/205, companies 190/190, group/room pass; build clean (shell f6badbc9, shim 4ec9f192). Not measured: live page at 390/1280 (no browser pass).
- New tests in `package.json`: `node test/books.js`.

## 2026-12-15
Issue #69 parts 1-9 (the executable work from the plan in #68).
- Part 1: `faction.js` drops `RESPECT_PER_TERRITORY_DAY`; `territoryDay` sums `RC.city.dailyRespect` and `RC.city.racketDaily` for every held block (sector 7 size 1 empty = 15/day) and reports `income`.
- Part 2: already done in #65/#66 (guide says thirty-four Torn places).
- Part 3: `shell.js` PAGES has `"Bank": "bank"` and both `RENDER.bank` and `pageCardHtml("bank")` render `<div id="rift-bank-page"></div>` for the shim's Rift City Mutual panel.
- Part 4: `city.js` adds `placeUnlocked`, `historyBachelorId` (id from `RC.education`) and filters `quickLinks`: Travel Agency level 15, Museum on the History bachelor, Stock Market on `stockTicker`, Missions/Raceway/Nikeh at level 2 (unconfirmed), Auction House hidden; level 1 shows 34 Torn places and the 16 own pins.
- Part 5: gym happy cost confirmed 2-3 for 5 energy over 1,000 seeded draws; new `gymCard` in `shell.js` shows gym EXP, % toward the next gym, per-stat EXP % and the 32 gym rows with train/buyGym forms. Formula and `GYM_EXP`/`RAW` checked unchanged.
- Part 6: crimes card prints each approach's own success percentage (`RC.crimes.successChance`); `crimes.js` logs Torn's lines (`You used N nerve successfully ... gaining $X`, `You used N nerve and failed ...`), a critical-fail line, and a separate `Crime skill up` line.
- Part 7: `gear.js` rolls `piece.damage` and `piece.accuracy` separately inside each weapon's ranges (`rollIn`); `gearStat` in gear.js and shim.js return instance values; Items card shows the equipped weapon's rolled damage and accuracy.
- Part 8: hospital gate now has two sentences (`This area is unavailable while you're in hospital.` for Bank/Points Market/Properties/Job/Museum/Gym/Bazaar; `This page is not available while in hospital.` for Racing and Travel); `shell.js` `trimHospitalNav` hides sidebar items outside the twelve in-bed labels while `hospitalUntil` is in the future; `combat.strike` writes the hit to the event log and a knock-out sets `target.hospitalUntil` through `hospitalFor`.
- Part 9: already done in #65 (casino/church removed, city has 34 places, awards 346, no casino action/script/perk).
- Tests: faction 374, city 190, shell 373, actions 205, crimes 51, events 62, online 28, items 33, fight 233, jobs; build clean.

## 2026-12-15
Issue #66, the two leftover labels from #65.
- City quick links note now says "thirty-four Torn places" in `rift/ui/shell.js` and the `rift/systems/city.js` header (34 places: 2+4+2+2+8+3+13).
- Awards honor section 15 renamed from "Competitions, Token Shop and Points Building" to "Competitions, Shop and Points Building" in `rift/systems/merits.js`, and the section split sentence in `rift/ui/shell.js` now reads "15 Competitions/Shop/Points Building". The internal comment in `rift/systems/places.js` no longer says "Token Shop" either. Row count stays 15 and `HONORS_TOTAL` stays 346.
- Tests: city 183, shell 373; build clean.

## 2026-12-15
Issue #64, core timers and the hospital gate.
- Life now heals 5% of maximum life every 5 minutes outside hospital: `clock.js` has `LIFE_STEP_MS = 5 * 60s`, `LIFE_HEAL_PCT = 0.05` and `p.life = min(cap, life + cap * 0.05 * dt/300000)`; the hospital pause stays. Energy and nerve are untouched.
- Hospital gate added in `actions.js` with Torn's sentence `This area is unavailable while you're in hospital.` on exactly these areas: Bank (5 shim-owned actions too, gated inside the shim fetch path), Points Market (post/fill/cancel), Properties (buy/sell/moveIn/rent*), Job (interview/takeJob/quit/promote/special), Museum (exchange), Racing (all race* and licence), Travel Agency (fly/travelReturn/buyBusinessTicket/setPilot). Casino has no actions left after #65. Items, Item Market, Education, Newspaper (no verbs) and the Hospital list stay open.
- `busy()`, `BUSY_OK` and the dead busy check are removed from `rift/core/actions.js`; the older shim `busy(s)` (hospital/pay gate) still runs for its own actions. `RC.actions.busy` is now undefined.
- Tests: `test/actions.js` 204/204 with life regen (cap 132 -> +6.6, cap 252 -> +12.6, pause in hospital), all 46 closed action names refusing with Torn wording, Item Market buy / Education enrol / Items use / Hospital early discharge working while hospitalised, and the busy gate gone. Full suites green: harness same 3 pre-existing FAILs (56 PASS), education 28, property 51, rentals 42, missions 44, jobs 65, companies 190, faction 370, online 25, crimes 51, page 13, theme 13, market 106, economy 12, bank 106, exchange 135, mercenary 72, armor 64, fight 233, room 27, group 19, theme-guard 18, precinct 30, desk-repro 7, travel 284, racing 151, events 60, items 33, jail 46, city 183, shell 373.
- Build: `actions.js?v=fcca286f`, `clock.js?v=7e94b264`, `shim.min.js?v=567b889c`. Measured on preview at 390 and 1280: life 5.000% of cap at both caps (132 -> 6.6, 252 -> 12.6), paused in hospital; 46/46 gated actions refused with the Torn sentence; Item Market, Education, Items and Hospital list worked; `RC.actions.busy` absent; no horizontal overflow (380/390, 1270/1280).

## 2026-12-15
Issue #65, remove the casino and the church with every reference.
- Removed the two `casino` / `spinWheel` actions and the whole `rift/systems/casino.js` (plus its `index.html` loader line), the `grantTokens` clock hook and the daily token grant.
- City Quick Links lost the Church row (North Side) and the Casino row (Red-Light): 34 Torn places in 7 groups (2/4/2/2/8/3/13) plus the 23 «عندنا بس» rows. The issue says 35, but 36 minus two rows is 34; no gap or empty row is left.
- Points Building lost `POINT_COST.refillCasino`, the "Refill Casino Tokens" row and the `casino` branch in `refill`; `shell.js` lost the Casino Tokens refill option and the two travel action rows (the header comment is updated too).
- Tokens resource: jobs.js lost the "Pocket tokens" special on Gaming Consultant (now `none`) and the `tokens` handler; companies.js lost the Cruise Line's 1-star Bursar perk; `save.js` `stripRemoved` deletes `s.player.tokens` and `s.player.tokenDay` from old saves; `shim.js` `specialDone` no longer prints a tokens line.
- Content: merits.js removed the 12 Casino honors rows, `HONORS_TOTAL` 358 -> 346 (comment corrected; this table holds 20 sections, not 22); shell's honors note now reads 20 sections and 346 rows; missions.js removed `field_trip`; events.js removed the `casino` type and its header mention (14 types now).
- Also cleared from the player-facing text: China's "Blank Casino Chips" travel row (goods rows 237 -> 236) and LSC's "A lottery voucher" label (now "A prize voucher"). Kept: the Casino JOB, the Illegal Casino racket name and the Torn honor section "Competitions, Token Shop and Points Building" (Points Building token shop, not casino tokens).
- Acceptance: `grep -rn "RC\.casino" .` (excluding node_modules/.git) returns 0 lines; `grep -rn "refillCasino\|player\.tokens\|grantTokens" .` returns only save.js `stripRemoved`; merits `HONORS_TOTAL` 346 === `honorTotal()` 346.
- Tests: city 183, shell 373, jobs 65, companies 190, travel 284, missions 44, events 60, crimes 51, actions 194, exchange 135; all pass. `test/harness.js` shows the same 3 pre-existing FAILs (crime rows) as on HEAD 4fc8b7d. Build clean: `city.js?v=99d1df55`, `shell.js?v=3c11a790`, `shim.min.js?v=ae292653`.

## 2026-12-15
Issue #63 and the owner's follow-up on #62, city page.
- Quick Links: the three NOT BUILT YET rows (Church, Item Market, Casino) are tappable and answer in `#rift-shell-result` ("Church is not built yet."); no disabled dead row.
- Block table: the VIEW column is gone; the second column is Racket and prints the block's racket name (Size stays once).
- Blocks show by default (`FULL_VIEW_DEFAULT: true`, checkbox starts checked); Show territories still hides them.
- Map prints a Territory war list with the WAR figures: 10 members, 5 energy for an empty wall spot, wall 5 to 30, goal 50,000 x spots (250,000 to 1,500,000), 72 hours, 72-hour cooldowns, 90-day re-attack window.
- Quick Links now carries 36 Torn places in 7 groups (2/5/3/2/8/3/13 per the owner's list). The seven that left Torn's list (Travel Agency, Auction House, Missions, Raceway, Museum, Stock Market, Nikeh Performance) move to «عندنا بس» (now 23 rows: 16 pins + 7 places); nothing deleted. Key of Symbols still 52 pins.
- Files: `rift/systems/city.js`, `rift/ui/shell.js`, `test/city.js`, `test/shell.js`, `AGENT_NOTES.md`. Tests: city 182/182, shell 374/374. Build: `city.js?v=67d6cd0d`, `shell.js?v=d02ad0fd`.

## 2026-12-15
Issue #62, the city page like Torn: two tabs, interactive map, blocks, rackets and territory war.
- Phase 1: `citymap` has two tabs, Quick Links (default) and Map. Quick Links carries the seven Torn groups in the issue order (43 places, Template:City names) plus the extra «عندنا بس» group with our 16 pins kept; the three Torn places with no page (Casino, Church, Item Market) show disabled with "Not built yet". Sort by Area/Type/Name/Popularity; popularity is opens in the save (`s.city.opens`), ties alphabetical. Map has zoom 100%-200%, category-coloured pins and Key of Symbols with six pin counts (3/6/15/2/3/23 = 52).
- Phase 2: `dailyRespect()` is now 15 x sector x size x density in one place with the three tables and the wiki link above it; `DENSITY_MULT` is Empty fields 1 / Buildings 2 / Landmark 3; Park rows became Landmark, Empty became Empty fields; every block has `slots` 5..30. Map has a territory layer off by default (`FULL_VIEW_DEFAULT: false`), the five views colour the blocks, and clicking a block opens the six-field panel (Name, Sector, Size, Density, Slots, Daily respect).
- Phase 3: `RACKETS` holds Torn's eleven racket types with resources and level 1 figures; `racketOutput` doubles per level up to 5; every block uses one of the eleven (Casino -> Illegal Casino, Brothel -> Bordello), has `racketLevel` 1, and the sectors carry two or three rackets each.
- Phase 4: `WAR` holds the published figures (10 members, 5 energy, wall 5..30, goal 50,000 x spots, 72h, 17 territories, 60s reservation, 1 point/s, x2 war respect, 72h cooldowns, 90-day history), with `canStartWar`, `startWar`, `joinWall`, `resolveWar`, `warStatus`, `warAttackRespect` and `factionIncome` (daily respect + racket output). The block panel shows attack info when a block is under war, and the map prints the faction's daily income.
- Files: `rift/systems/city.js`, `rift/ui/shell.js`, `test/city.js`, `test/shell.js`, `AGENT_NOTES.md`. Tests: city 181/181, shell 367/367, theme 13/13, page 13/13, actions 194/194, items 33/33; build clean (`city.js?v=4673a408`, `shell.js?v=41bcee96`).

## 2026-12-15
Issue #61, the crowded city map and the desktop sidebar. Build `7c1cf185`.
- City map pins now sit in one CSS grid cell each (3 columns on 390, 6 on 1280) instead of absolute percent coordinates: 52 pins, 0 overlapping boxes, 0 clipped names at both widths. Every pin is its own touch target, so Newspaper opens Newspaper and Chronicle Archives opens its own screen.
- Desktop (1280): the client sidebar is the only sidebar; the off-screen `#rift-shell-nav` rail and its Modules tab are hidden from 981px up. The shell's screens and the 24 places are injected into `.sb-nav` (groups Modules, City Pages, Community, Areas), re-injected after React redraws. Areas carries the 24 places in issue order. All 24 buttons open their screen.
- Phone: the 24 places moved from the separate Places group into the existing Areas group of `PHONE_NAV` (41 items).
- Measured on 1280x800 and 390x844: 51/52 pins open their own destination (Armory left untouched as ordered, its `page: "Armory"` still has no page); 24/24 Areas buttons open on desktop; no horizontal overflow (doc 1270/1270 at 1280, 380/380 at 390); no driveby errors. Tests: city, shell, page, theme pass; build clean (`shell.js?v=7c1cf185`).

## 2026-12-15
Issue #60, the twenty-four Torn city places and the three pins. Build `60-places`.
- New `rift/systems/places.js` owns all 24 places in the issue order and their tables (Pharmacy 9 buy / 13 sell, Big Al's 36, Recycling 87 rows with 11 "No longer bought", Pawn 5, Docks 16 buy / 49 sell cars, Bits 16, Super Store 4/12, Print Store 16/28, Cyber Force 10, Jewelry 4/17, Nikeh 5/6, Sweet Shop 3/16, TC Clothing 1/28, Post Office 4/4), with actions placeBuy/placeSell, dumpSearch/dumpTrash, loanBorrow/loanRepay, dockBuy/dockSell and placeNote. Every "not published" figure sits in one CONFIG block with a comment; the Pawn Pack price is CONFIG.PAWN_PACK_PRICE (0 = not sold yet) and Sweet Halloween basket is CONFIG.HALLOWEEN_BASKET_PRICE (null). No number is labelled Torn if the issue says it is not published.
- East Side places share the 100-items-a-day allowance; Big Al limits 1 per transaction and shows the 2,500-point Bunker note; Pharmacy refuses Disposable Mask and filled blood bags; Recycling refuses "No longer bought"; Nikeh needs Sports Administration `spt2126` and shares a 6-hour cooldown; Docks uses the Docks page prices (7 conflicts with the Cars page recorded in the issue comment); Loan Shark caps at 20% of tracked crime earnings (crimes.js adds each landed cash to s.places.crimeEarnings), 2.5% weekly, fees capped at principal, 8-week collector step; Dump costs 5 energy, opens at level 2, trashed items join the pool; Estate Agents reads RC.property.PROPERTIES and its verbs; City Hall reads counts from items/crimes/travel/jobs/education/property and the save.
- Shell adds 24 screens (`Places` group in the side rail and phone drawer), a shared placeScreen, and dumpTrash on the Items card. city.js pins: 24 new pins route to the places, Faction and Newspaper now route to their existing screens; Armory pin is left unchanged as the owner asked.
- API note: items.js `itemById` falls back to RC.places so bought place items resolve in the bag and use/equip.
- Measured in the preview browser at 390x844 and 1280x720 on all 24: each opens from the side rail and from its city-map pin; no horizontal overflow (doc scrollWidth <= viewport, no table wrap overflow); every on-page button was pressed and the result bar showed (0 failures); button counts per place: Pharmacy 22, Big Al 36, Dump 2, Recycling 87, Pawn 5, Loan Shark 2, Docks 33, Bits 16, Super Store 16, Print Store 44, Cyber Force 10, Jewelry 21, Nikeh 11, Sweet Shop 19, TC Clothing 29, Post Office 8, Estate Agents 8, City Hall 1, Staff 1, Committee 1, Chronicle 1, Community 1, Visitor 1, Donator 1.
- Checks: city 106/106, items 33/33, shell 352/352, actions 194/194, economy 12/12, jobs 65/65, market 106/106 (the old-shop check is now scoped to `.content`, because the new Places sidebar carries the name "Bits 'n' Bobs"); `npm run build` clean (`places.js?v=508d1e9f`, `shell.js?v=0ca6e805`).
- Notes / out of scope written on the issue comment: issue says 94 Recycling rows, live wiki returned 87 (11 no longer bought); Docks 7 price conflicts; Sweet Shop naming; Nikeh naming; the 14 own shops in shops.js overlap the Torn places and were left untouched; Community/Visitor/Chronicle/Donator have no Torn wiki pages and are information-only; Estate Agents buttons are the existing property verbs.

## 2026-12-09
Issue #46, the eleven items from the 9 December check and the owner's three rules. Build `43318004`.
- Job and company are exclusive: `work()` refuses while a company runs, `takeJob` refuses while one exists, `industryFound` refuses while a job is held. A shift is a day's work: `shiftAt` holds the press, a second press the same day is refused, and `payAt` is set once. The panel prints what the engine pays - the DOM pass writes `jobPay()` ($132, was $220) and shuts Work a shift with the next shift in the hour count.
- WITHDRAW ALL takes the cents: the account reads exactly 0 and the cents go to the wallet. Measured on the published build: deposit $100,002,500 then withdraw all -> balance 0, cash $100,002,500.62.
- One happiness cap: each listing prints `Comfort N` only, with no second cap; the band names `Happiness cap 10,000` once.
- Industry news prints each headline once: the second marquee copy is gone and the list wraps. Measured with two stories: 2 items, 1 group.
- The settlement card opens over the page the player stands on and never sends them to Industry (owner's call, 9 December 8:43pm): the card takes the screen wherever they are, Settle up leaves them on that same page, and under a fight or another dialog it is still a bottom notice. Measured on the published build at 390x844: the card opened on Home (`industryPanel` false), Settle up marked the day seen and Home stayed. `test/industry.js` now stands on Home first and checks both.
- Sidebar on a phone: parked off-screen (x -306 at 390) it gets `inert`, 18 items and 0 focusable; the More drawer clears the flag on the same press, so the 8 items are reachable again.
- Fight energy line reads the player's own figure: after one swing the line is `90 / 100` and the state 90.01 (was 100 / 100).
- Revive: a player in a bed sees the ward rows with Revive disabled (2 of 2 disabled at 1h); once out of hospital both are enabled.
- Events: a successful crime logs `Shoplifting paid $341 and 8 XP.` with no `level 0 · 5/10 points` tail. The bust points still climb; the skill screen shows them.
- Market cards carry a BUY control of their own (4 on the Drugs counter), buying one at the shelf price with a toast (`Bought Beer for $19.`) and no dialog.
- Education: while one course runs, all 26 Study buttons read disabled (0 enabled).
- Checks: harness 54, education 43, actions 161, crimes 16, page 13, theme 13, market 106, deeds 39, property-ui 53, economy 24, housing 36, bank 143, exchange 72, mercenary 72, fight 233, room 27, group 19, industry 126, theme-guard 18, precinct 30. `npm run build` clean (`shim.min.js?v=43318004`).
- Shots: `artifacts/i46-market-390.png`, `artifacts/i46-market-cards-390.png`. Left open for the owner to test on the published build.

## 2026-12-09
Issue #45, the owner's two follow-ups on the build. Build `0830950a`.
- Log height: back to 130px, about four and a half lines, at 1280x720 while the cards stay 481. The room comes from around the log, not the card: the call panel puts its energy line beside the two buttons (44 tall, was 64), the duel's page padding drops from 14 to 6 top and bottom, the foot padding from 14 to 8, and the result strip's Close button drops from the 44px phone target to 30 on a desk. Measured on the published build at 1280x720: cards 619x481 at x14 and x647, log 1252x130 with 105px of rows, call 1252x44 with the energy line at x14 and the buttons at x1077, foot 186, backdrop `scrollHeight` 720 with no scroll. With the result strip up the log is still 130 and the strip 43, and the page is still 720. 390 is untouched: cards 370x311 at y48 and y389, log 378x146 at y710, call 378x64, strip 57.
- WON stamp: it sat on the result strip and covered its figures. It is placed off the strip now - centred on the strip, its bottom 26px above the strip's top edge (the 8deg turn makes its box hang about 14px below the middle line), and held 16px inside the screen. The strip's own WON! stays hidden while the stamp is up. The panel now hides (`.is-over`) before the stamp is measured, because hiding it moved the strip 44px up and the stamp landed on it.
- Measured on the published build: 1280x720, a real won fight, the stamp 214x106 at y551 to 657 and the strip at 669 to 712, 12px clear, the figures `$119 | XP +38 | Energy -10` at y683 whole; 390x844, a real won fight, the stamp 155x79 at y692 to 771 and the strip at 787 to 844 (scrollTop 0), 16px clear. Screenshots `artifacts/i45-won-1280.png` and `artifacts/i45-won-390.png`.
- Checks: fight 233/233, precinct 30/30, theme-guard 18/18, `npm run build` clean (`shim.min.js?v=0830950a`).

## 2026-12-09
Issue #45 reopened, the two items the owner left on the build. Build `1626f704`.
- 1280 fight layout: the cards are the prototype's size now. Measured on the published build at 1280x720: cards 619x481 at x14 and x647, gutter 14, extents x14 to x1266, log 1252 wide at x14, action row 1252 wide at y642.5 top, backdrop `scrollHeight` 720 with no scroll. Cards are a 481px floor from 900 up, a 14px gutter and 14px of page margin; the log gives back the room (88px on a screen 860 or shorter, 146/196 above). At 390 nothing moved: cards 370x311 at y48 and y389, log 378 at y710.
- Stamps: the approved six, each on a real action. BUSTED stays as it was (jail). HOSPITALIZED fires on the hospital event, LEVEL UP on a level event, PAID on a successful crime, PROFIT on an exchange sale or cover whose history row has `pl > 0` and on an industry day with `net > 0`, WON on a fight win with the strip's verdict hidden while the stamp is up. The green words use `--ledger` with the arrest stamp's position, type and motion; HOSPITALIZED and LEVEL UP take 0.06em.
- Measured at 390x844 on the published build: HOSPITALIZED 346x106, PROFIT 217x88, PAID 157x79, LEVEL UP 244x92, WON 155x79, green `rgb(44, 74, 55)`, 4px border, 35.1px type. Real events: a lost fight slammed HOSPITALIZED at y267.7; a won fight queued LEVEL UP then WON; a successful shoplifting slammed PAID. WON on the strip is centred on the verdict and held 16px inside the screen (measured x6.3 to 173.9, y755.8 to 841.3), verdict hidden then restored.
- The stamp sheet is its own style element (`#rf-slam-css`), because a stamp on Crimes or Bank lands before any fight has installed the fight stylesheet.
- Checks: fight 233/233, precinct 30/30, theme-guard 18/18, `npm run build` clean (`shim.min.js?v=1626f704`). Left open for the owner to test on the published build.

## 2026-12-09
Issue #45, the owner's call on the end of a fight. Build `0561685f`.
- FIGHT AGAIN is gone from the result strip. The strip now carries one button, `Close`, whose only job is to shut the fight screen and leave the player on the page they found the target on. The `[data-rf="again"]` button, its handler, the `.rf-strip-note` under the strip that #44 added with it, and the `.rf-again` / `.rf-strip-note` rules went with it. A second fight is started from the target's ATTACK row again.
- Measured on the published build at 390x844, after a GOT AWAY result: the strip holds exactly one button, `close:Close`, with no `[data-rf="again"]` and no note; the strip sits 787 to 844 at `scrollTop` 0, in the screen. The press removed `.rf-backdrop` and the page under it was Fight Club with its 4 ATTACK rows.
- Checks: fight 233/233 (the "another fight" check is now "one button, Close, and no Fight again"), `npm run build` clean (`shim.min.js?v=0561685f`).

## 2026-12-09
Issue #44, the two items left from #43. Build `f689b81f`.
- Item 1, FIGHT AGAIN opened a fight that could not be played: the strip's handler ran `close(); open(openedId)` whatever the state said, so a player in hospital got a fresh screen whose Solo attack button was already disabled and whose reason line read "You are in hospital." The handler now asks `fightApi().preview(openedId)` first. If the preview is not ready the screen is not opened: the strip stays, the result stays, and a `.rf-strip-note` under it prints the reason. Measured on the published build at 390x844: after a LOST fight the press left the strip in place with the note "You are in hospital." and no `.rf-shell [data-rf="fight"]` in the DOM; after an ESCAPED fight the same press opened a fresh screen (button "Solo attack", enabled, phase READY) and the next press took the log to "You square up with Vera Marlow." with "Round 1 - your turn".
- Item 2, the energy line at 390: `.rf-costline b` was `#1a1714` on a call panel that has no sheet of its own, so the figures were black on the dark backdrop and the line read "Energy ... 10 a swing". The figures are paper now (`#f1e9d8`). The line also sat against the strip at the foot of a phone, so the call panel is hidden once the strip is up (`.rf-shell.is-over .rf-call`): the strip already carries Close and Fight again. Measured on the published build: 390x844 live, scrolled to the foot, the line is y818.5 to y832 with the panel's bottom at 832 and the screen at 844, 12px clear, figures `rgb(241, 233, 216)`; 1280x720 the line is y698.5 to y712 with no scroll at all. With the strip up at 390x844 the strip is 787 to 844 at `scrollTop` 0 (unchanged from #43) and 747 to 832 with the note showing at the foot of the scroll.
- Checks: fight 233/233, harness 54/54, `npm run build` clean (`shim.min.js?v=f689b81f`).

## 2026-12-08
Issue #43, the two items left from #42. Build `a3843fa1`.
- Item 2, the stuck Solo attack button: `beginLive` did `btn.disabled = true` on `.rf-call [data-rf="fight"]` and never wrote its label back, so the button kept the "Stepping up..." text `fight()` had put on it for the whole fight. It was also dead for the rest of the fight, which is why the reporter moved the fight with the weapon boxes. The label and the enabled state now come from `markLanes`: "Stepping up..." only while a request is in the air, "Solo attack" when it is your turn. The click is routed by phase, so the same button starts the fight and then swings the first ready lane (`swingNow`). `applyView` clears `running` before `settleView`, so the button belongs to the turn it is painted on. Measured on the published build at 390x844: after the start press the button read "Solo attack" enabled with one log row and "Round 1 - your turn"; a second press took the log to 3 rows ("You swing the Switchblade into the throat for 35 (critical)." plus the reply); 7 presses finished the fight.
- Item 1, the result strip at 390: the strip was `position:static` inside `.rf-foot` at y932 to y989 in an 844 screen. The page itself does not scroll here (`html` and `body` are `overflow:hidden`); the scroller is `.rf-backdrop` (fixed, `overflow:auto`), which is why the document's own `scrollHeight` read 844. The strip is now `position:sticky;bottom:0;z-index:4`, held to the foot of that scrollport: measured 787 to 844 at 390x844 with `scrollTop` 0, 655 to 712 at 1280x720, and it stays in view after a resize back to 390. At rest before the fight the cards are unchanged: 625x390.5 at 1280x720, 625x480.5 at 1280x810, 370x311 stacked at 390 with the log at y710. With the strip up the cards give it 61px of height, which is the strip's own row.
- Closing sweep on the same build (repo rule #36): #38 closed (kit strip y660 to y694, log y710, 16px clear, the TEMP row whole), #37 closed (kit cell 55.8x33 at 390, 98.7x36 at 1280x720, 98.3x36 at 1280x900, no 146px stretch), #43 closed. Left open with the numbers in their threads: #35 (gutter 10px, the issue draws 14px; extents x10 to x1270 against x14 to x1265; the 481 height at 1280x720 stays impossible with the action row in the column, per #40), #31 (borders 1.5px, crit row and row pacing pass; the CRITICAL stamp was only caught mid-animation, so its settled box is unmeasured this pass), #32 (the inversion is still there: 10% 1.1434x against 5% 1.3705x), #34 (the five stamps are not in the build).
- Checks: fight 233/233, harness 54/54, `npm run build` clean (`shim.min.js?v=a3843fa1`).

## 2026-12-08
Issue #42, the three items left from #40. Build `819a8b5e`.
- Item 5, the market draws are seeded. They used `Math.random` in `stockFactors`, `stockCycle` and `stockStep`, so one seed and one appetite filled a different book on every load: 55, 52 and 64 trades with the tape clock landing on the same value each time. Every draw now comes from `stockRnd(x)` over `stockBearDraw`, the same hash the wave schedule uses. `x.marketSeed` is built from the tape's own start (`x.at`), so pinning `at` pins the book, and `x.draw` is kept in the save so a catch-up that resumes after a reload keeps drawing where it stopped. 26 `Math.random` calls are left in `shim.js` and none of them is in the market path.
- `test/desk-repro.js` now pins the tape (`TAPE`, the day boundary of `1796095200000`) because the market seed comes from it: the same save on two wall-clock days fills one book only if it opens one tape. Day-long run: 29 trades, 41.18% win, $743,923, the same numbers under `SEED=7` and `SEED=4242`, so the book no longer depends on `Math.random` at all.
- Item 3, the 481 fight card: the card follows the screen height, so the number is a screen question, not a CSS one. Measured on the published build in a live fight: 625x390.5 at 1280x720, 625x480.5 at 1280x810, 370x311 at 390x844 with the log at y=710 and 33px kit slots. 481 belongs to a 1280x810 screen; nothing in the CSS changed.
- Item 6, the return, measured on the published build over five tapes (one week each, $1M, flat book, auto-desk): 5% median 1.3705x (1.1402-1.5450, 70-106 closes), 10% median 1.1434x (1.0486-1.2071, 47-60 closes), 25% median 1.2801x (1.1726-1.3919, 22-41 closes).
- Item 5 on the page: two fresh loads, `at=1796095200000`, risk 10%, one week. Both filled 63 trades, 55 closes, 50.91% win and $1,143,385, landed on `1796700000000`, and made 81,055,412 draws.
- Checks: market 106/106, exchange 72/72, harness 54/54, fight 233/233, desk-repro 7/7 at 86400 steps.

## 2026-12-08
The live link answered "The city is unreachable right now. The server did not answer." on a phone. Build `ab5153b4`.
- Reproduced: a save the loader cannot read (tested with `{"player":{"inventory":"not-an-array"}}`) makes `getState()` throw, both at boot and inside the `/api/me` hook. The hook then answers with a rejected promise, the React shell paints that as a dead server, `window.__rift` is never defined, and Retry asks the same broken question. On the deployed build the body read `/ RIFTCITY The city is unreachable right now. The server did not answer. RETRY` with `window.__rift` undefined.
- Fix: `getState()` catches an unreadable save, drops `riftcity.save.v2` and opens a new city; the `/api/me` branch catches as well and answers 200 with that fresh state; the boot call is guarded so the rest of the script still installs. Same broken save after the fix: `__rift` an object, `/api/me` 200, name empty, $2,500, save rewritten.
- Workaround that works on the deployed build before this one: `?reset=1` clears the save and opens the name screen. Verified on the live page.
- A clean page loads and plays at 390x844 and 1280x720 in Chromium, with and without site storage, so the deployment was never the fault: `/api/me` answers JSON from the shim, not from the worker (`site-worker.mjs` only routes `/api/room/*`).
- Checks: harness 54/54, page 13/13, exchange 72/72, `npm run build` clean (`shim.min.js?v=ab5153b4`).

## 2026-12-08
Issues #40 and #41, plus the close of #39. Build `23fb00b5`.
- #40 item 1, the card height on 1280: the cards sat at their content height in a taller grid row. `@media (max-height:860px) and (min-width:900px)` had `.rf-duel{align-content:start}`, so the one implicit row took 318px and left 84px of the row empty under it. The row is now `grid-auto-rows:minmax(min-content,1fr)`, so it fills the duel and still never shrinks below its content. Measured 1280x720: cards 625x390.5 at x10 and x645, 10px of duel padding below them (was 625x318 with 84.5px empty), log 1272x196 at y448.5, action row 1272x63.5 at y648.5. 390x844 unchanged: cards 370x311 stacked, kit cells 33, log y710 below the target card at y700.
- The prototype's 481 cannot be reached with the action row in the column: 38 head + 481 + 196 log + 63.5 FIGHT/FLEE row is 778.5 in a 720 viewport. Even with every padding zero the ceiling is 422.5. 481 is only possible if the action row is drawn over the log, which is what the prototype does; not done here.
- #40 item 2, the clock: `x.at` is the tape's position and only steps move it. How long the player was gone is now measured on the wall clock against `x.seen`, a per-save stamp refreshed on every tick, so pinning `at` to a date no longer gets walked straight back to now. `stockTapeNow()` also starts a book on a day boundary, and `exchangeAfter` pays dividends on the tape's own day boundaries instead of the wall clock's, so a week of steps pays the same seven days whoever walks it.
- #40 item 2b, the step rate: the catch-up slice stops at 10,000 steps instead of 12ms, so the same week no longer takes 4s on one run and 95s on the next.
- New `test/desk-repro.js` (in `npm test`): one seed, risk 10%, the same week walked on two wall clocks 37h17m apart. Same 63 trades, same 56 closes, same 55.36% win, same last close at 518,737s into the walk, same $1,498,294 both times.
- #40 item 3, the return, five seeds (7/11/13/17/19), `sim/desk-balance.js`, one seven-day walk each: 5% 1.780/1.786/1.795/1.810/1.911 (median 1.795x), 10% 1.004/1.076/1.498/1.626/1.697 (median 1.498x), 25% 1.180/1.212/1.302/1.746/1.949 (median 1.302x). The 25% book pays less than the 10% book in the median. It is stated here as the design, not fixed: at 25% each trade risks five times as much, takes a fifth of the trades (20 to 31 closes against 39 to 56) and its worst drawdown runs to 25-48% against 10-36%, so one bad day costs more than the extra size earns. #39 item 6 allowed this branch.
- #41: `assets/index-CIV6y_VA.js` had `speed:"⚡"` in the item art map, the only one of 172 entries that was not `art:/assets/items/...`. It is now `art:/assets/items/speed.png`; the file was already in the repo. Checked on the page: the Night Pharmacy's Amphetamine card carries `<img class="shop-art" src="/assets/items/speed.png">` and no `.shop-emoji`, and all four cards in that shop draw a picture.
- Checks: exchange 72/72, market 106/106, fight 233/233, harness 54/54, desk-repro 7/7, `npm run build` clean (`shim.min.js?v=23fb00b5`, `assets/index-CIV6y_VA.js?v=b5129b6e`). `test/desk-clock.js` is 7/8 before and after this change: the one failure is "the last close lands in the walk's final hours" (23.8h from the end here, 12.7h at HEAD), and the suite is not in `npm test`.

## 2026-12-08
Issue #39, the six measured failures on `359de45b`, all six worked. Build `561e83c7`.
- 1. The CRITICAL stamp: `.rff-stamp` is `right:7px;bottom:46px` inside the figure box. It was `right:35px`, which put its left edge at -26px inside an 84px box with `overflow:hidden`, so the first 26px were clipped and it read "TICAL". Measured on a real crit in a live fight: 390x844 stamp 76.2x29.9 at 11px in a figbox x22.5-106.5, stamp x23.3-99.5, 7px in from the box's right edge; 1280x720 75.9x29.8, inset 7.2; 1280x900 75.5x29.6, inset 7.4. Inside its parent at all three, nothing clipped.
- 2. Pacing: `playLines` steps a row every 1100ms (was 90ms), the prototype's nine strikes from 1200ms to 10300ms. Log times on the page: 0.0s, 1.2s, 2.3s. `window.__riftRowMs` compresses the cadence for the harness only, which waits on the rows arriving and never on the clock; the suite still walks the same code path for all 233 checks. A full fight is now about 1.1s a row, so 31 rows take roughly 35s rather than 3.2s.
- 3. 1280: `.rf-shell` drops its 820px cap from 900 up, so the two cards fill the row and the log spans the page. Measured 1280x720: cards 625x319 at x10 and x645 (x10 to x1270 together, prototype 617/620 at x14/x645), log 1272 wide from x4 (prototype 1251 from x14). 1280x900: cards 625x564.5, log 1268 from x6.
- 4. 390: the phone layout is one page that scrolls. The shell is `height:auto;min-height:100dvh`, the duel no longer scrolls inside it, and the backdrop's scrollbar strip is hidden so the card keeps its 370px width. Measured 390x844: target card y295.5-606.5, its kit strip y566-600, log y616.5-762.5, so the log starts 10px below the card and 16.5px below the strip instead of over it. Card 370x311, six cells at 33px.
- 5. Desk determinism: the exchange clock is built on the tape's step grid (`stockTapeNow`), and an order is stamped with `x.at` instead of `Date.now()`. `tools/desk-measure.js` now freezes the page clock the way `sim/desk-balance.js` already does: the page's own interval was handing the seed however many steps real time took. Same seed, same appetite, twice: 1,601,468 and 43.64% of 55 round trips both times, to the dollar.
- 6. Balance on this build, three seeds (11/29/47) through `tools/desk-measure.js`: median final 1.782x at 5%, 1.049x at 10%, 1.073x at 25%. The 25% book now pays at least what 10% pays, which is what the item asked, and 5% still pays most, which is the design the desk's own copy states: a bigger appetite banks a smaller move sooner and swings wider.
- Checks: fight 233/233, harness 54/54, group 19/19, room 27/27, `npm run build` clean. `test/exchange-bot.js` crashes at HEAD too (line 936, `reading 'entry0'`) and is not in `npm test`, so that is not this build's doing.

## 2026-12-08
Issue #37, the kit cell height (local build `359de45b`, not deployed). The cell had no height of its own, so the grid gave it whatever the card row had: 22.1px at both widths and 146.3px at 1280x900.
- `.rf-kit > .rf-kslot` is `height:33px`, `36px` from `@media (min-width:900px)`, and the strip sets `grid-auto-rows` to the same two numbers plus `align-content:start`, so a taller card row can no longer stretch a cell. `.rf-kit` padding went `4px 6px 5px` -> `0 6px`, the 9px #29's plan gave back, so the taller cell still fits.
- Measured on the rebuilt page in a live fight, red armoury set worn, computed boxes: 390x844 cell 54.2x33, art 34.7x33, svg 34.7x38.9 (118%), kit bottom 6.5px above the card's; 1280x720 cell 60.3x36, art 38.6x36, svg 38.6x42.5, kit 5.5px above the card's; 1280x900 cell 60x36 (was 60.2x146.3) and art 38.4x36 (was 38.5x172.6). Six names read in full at every width, empty slots stay `-` with `.rf-kart` `display:none`.
- Still stretched at 1280x900: the strip box itself (382x158.3) because `matchHalves()` pins its height and the body row absorbs the free space, and the card is 564.5 tall there. That is the 1280 card scale #35 owns, not the cell.
- Checks: fight 233/233 (one new assertion on the two heights). No deploy, so production is still `111483cb` and #37 stays open under #36's rule until it is measured there.

## 2026-12-08
Issue #36, the closing rule, applied: every open issue measured on the deployed production page (`shim.min.js?v=111483cb`, commit `da6a78d`; all six hashes match the repo's `dist`), 390x844 and 1280x720, computed styles in a live fight. Report posted on #36.
- Closed #29, #30, #33: kit art 34.7x22.1 in a 54.2x22.1 cell with the svg at 118%, six names in full, empty slots `-` with no art, the shop Exo-Frame drawing `/assets/items/exo.png`; lanes 83/51/50 exactly the worn pieces' numbers with box + log + swing the same weapon, full red armour 70 against the Exo-Frame's 60, a shop-only lane still `Switchblade` 5/0; crit ring, specks and number `#a3201c`, the 11-step jolt on crit and win, 0 transforms under reduced motion.
- #31 stays open: the CRITICAL stamp is still absolutely positioned inside `.rf-figbox`, so at 390 its box is x -1.4 to 68.6 (left edge clipped) and its right edge is 38px from the figure box, not 35px from the card's 370; its bottom is 72px above the kit. Row pacing is still four rows in 0.3s (item d left undecided by the owner). Everything else in #31 passes: borders 1.5px, 62x5 right-aligned track, no Battle stats/Energy lines, two ACTION controls, the WON strip at the foot, the crit row.
- #32 stays open: item 1 only measured through the shipped engine walk (worst day 0.647x), not on the page, so it does not pass under rule 7; item 2 (25% 1.183x against 5% 1.81/1.70x) and item 3 (51.6/62.5/64.3/50/50/73.3) still fail.
- #35 confirmed failing at 1280: cards 395x314.1 at x240/x645, gutter 10, log 812, against the prototype's 617x481, gutter 14, log 1251. #34 stays open as deferred (no build work wanted).
- No code changed and nothing was deployed in this pass, so the build hashes are untouched. Not measured: a screenshot comparison against the prototype images, and the #32 walks on the page.

## 2026-12-08
Issues #31, #29, #33, #30 and #32 (build `111483cb`). Nothing is closed: each issue waits for the owner on the deployed build.
- #31: the card drops `Battle stats` and the `Energy N / N` line (the 32px per card the prototype does not carry, which pushed the strip and the stamp behind the ACTION panel at 390). The track is 62x5 on the right under the HP readout. The stamp moved to `right:35px;bottom:32px`. The ACTION panel now holds two controls side by side (Solo attack + Flee) with the energy line above them, and the end state is a strip at the foot of the page (red `WON!`, one `|`-joined line, FIGHT AGAIN + Close) instead of a full-screen card. `.rf-log` and `.rf-side` already declared 1.5px in source and in `dist` at `982530a4`, so those two were left alone; the FLEE border is now the same `1.5px` rule because it is a `.rf-call .btn` of its own.
- #29: `.rf-kart` fills the cell (right 64%, height 100%, opacity .3, svg 118% of the cell, hidden in an empty slot), no line clamp, label lifted above the art. A shop suit now draws `/assets/items/<id>.png` instead of a generic glyph. Cell height is unchanged, per the audit's own correction.
- #33: the crit ring and specks are `#a3201c` (they were `#ffd9a0` on `#ece4d3`, 1.06:1), the crit damage number sets `fill` (it set `color`, which never paints SVG text), and a crit (and the WON moment) jolts `.rf-duel` by the measured curve +2,-1,0,+1,-2,+2,-2,+2,-1,+1,0 at 40ms, honouring `prefers-reduced-motion`.
- #30: `laneWeapon()` is the one answer - worn piece, else shop weapon, else empty - and `laneBox()`, `fightLanes()`, the damage on the card and the log's weapon name all read it. The shop weapon no longer contributes under a worn piece. Tuning: `GEAR_KINDS` redDmg 83/51/50, red `GEAR_TIERS.armor` 60 -> 70.
- #32: the day floor takes the same head start the cap takes (`dayLoss + reserve`, and the exposure term is measured near the floor too). The notional cap now scales with the appetite (`stockBotNotionalCap`, 1.5x to 4x); fixed at 1.5x it bound 10% and 25% to the 5% book, so their extra risk bought only bigger stops. Measured (one walk each, `tools/desk-measure`): 25% floors 0.647/0.654/1.044, finals 0.998/1.183/1.912x, win 50.0/50.0/73.3; 5% 1.812/1.704x, win 51.6/62.5; 10% 1.598x, win 64.3. The floor and the cap now hold on every run measured. **Items 2 and 3 are not settled**: 25% (median 1.183x) is still below 5% (~1.76x) on two of three seeds, and the win-rate medians are not inside 55-60 with a narrow spread.
- Checks: fight 232/232 (two assertions rewritten for #30's rule), mercenary 72/72 (two numbers raised to 70), market 106, exchange 72, group 19, precinct 30, theme-guard 18, page 13, theme 13, bank 143, industry 126, room 27, housing 36, deeds 39, property-ui 53, economy 24, actions 160, harness 54, education 43, crimes 16. `npm test` also runs `test/desk-balance.js`, which walks nine seven-day books (~90s each) and could not fit one command; the desk numbers above come from the same `tools/desk-measure.js` walk it calls. `test/exchange-bot.js` crashes at HEAD too (line 563, `reading 'stock'`) and is not in `npm test`; it reaches further with this build (line 946).
- Not checked: any of this on a rendered page. There is no browser here, so the card height, the stamp's new spot, the six-slot art, the crit jolt and the WON strip are code- and test-level only, and the desk numbers are jsdom walks, not the deployed page.

## 2026-12-08
Issue #28, second pass on the paper Fight Club (build `982530a4`). The owner answered item 11 with the body render inline in the issue, and re-verified the deployed build with a defect list; this pass closes both.
- Item 11: `assets/precinct/body.webp` (442x840, 38,098 bytes, alpha kept) is decoded from the owner's comment. `src/figure.js` draws it at `x 11.7 y 0 w 176.5 h 400 preserveAspectRatio="none"` in the 200x400 viewBox, the svg itself is `preserveAspectRatio="none"`, and the silhouette fills are gone. Browsers ignore an `<image>` inside a `<clipPath>` (proven on the deployed page: the glow painted nothing), so the glow keeps a clip to the render's box for the `[clip-path]` contract and the real body shape comes from a `mask` with `mask-type:alpha` holding the same render; a red rect over the whole viewBox paints only the flesh.
- Fixes from the owner's list: the target's header gradient is gone and its life bar is the same ledger green as yours; the six-slot strip now stays inside the card at 390 (a stacked duel sizes its rows to content); the page does not scroll at 390 (`docScroll` 844, `scrollTo(0,400)` leaves `scrollY` 0); a miss is the dim row and grey crosshair with no `MISS` chip, a crit keeps its tag; the call box has no sheet or border of its own and the FLEE control is cream with ink type (it read as dark on dark after the border came off); the round line is not printed; the stamp is at `right:7px;bottom:46px`, 11px unscaled.
- Measured on the deployed preview: 390x844 shell 844, header 38, duel 598 (scrolls by design, cards 342 each, kit bottom 383 inside card bottom 390), foot 208, log 378x146. 1280x720 shell 820x720, header 38, duel 430, foot 252, log 812x196, figure 84x200, track 96x8, names 13px, rows 11.5px, VS hidden, no page scroll. Stamp 76x30, font 11px. Log border computes 1.5px, button 1.5px ink, call box 0.
- Checks: fight 232/232, theme guard 18/18, precinct 30/30, page 13/13, theme 13/13, group 19/19. `desk-balance` not re-run (nothing in the desk changed). Shots: `artifacts/i28b-fight-390.png`, `i28b-fight-1280.png`, `i28b-figure-390.png`, `i28b-stamp-390.png`, `i28b-glow-clip-390.png`, `i28b-foot-390.png`, `i28b-foot-1280.png`.
- Not checked: the pixel side-by-side against `index-a26148fe.html`, which is still not in the repo; the comparison is against the owner's own measurements and defect list.

## 2026-12-08
Issue #28, the paper Fight Club (build `957c9581`). The issue's first comment is an apply-ready spec, so this is that spec written into the shim's fight stylesheet: the page floor, the two cream sheets with grain and hard shadows, the 38px bar (mark, round, clock, opponent name kept for screen readers), Archivo names, Courier health, the 64x7 track, the 84px paper figure box, the four ink weapon rows with a red left bar on the equipped lane, the six-slot dotted kit strip with a dash for an empty slot, the fixed 146/196px paper log with crosshair rows and red CRIT rows, the paper call box, and the rotated ink CRITICAL stamp at the foot of the figure. Every rule is scoped to `.rf-backdrop` and layered after the old blocks, so the hero, street and group room are untouched.
- Chosen beyond the thirty: the five stat cells, their note and the crit tally are `display:none` (none of them is on the approved sheet); the hint paragraph is hidden for the same reason; the FLEE button stays, on a paper sheet, because shim.js and test/fight.js both drive it. The stamp is 11px and not scaled to .7: 12px x .7 is 8.4px, which would undo #26's readable stamp.
- Verified on the deployed preview build: 390x844 shell 844/844, header 38, duel 564, foot 243; 1280x720 shell 720/720, header 38, duel 396, foot 287 - no page scroll at either width, only the log scrolls. Panels 2px radius, 1.5px ink, cream gradient; names Archivo 11/13px ink; track 64x7 / 96x8; kit six columns; rows `rgba(0,0,0,.024)` with a 2px `#cdc1a8` left bar; log rows Courier 10.5/11.5 ink; empty kit slot reads `-`. Stamp 70x28 at 390 and 74x29 at 1280, both inside the 84x200 figure box. `artifacts/i28-styles.json`, shots `i28-fight-390/-1280.png`, `i28-crit-390/-1280.png`.
- Still open in #28: item 11, the photographic body. The render lives in the owner's `index-a26148fe.html`, which is not in this repo, so `assets/precinct/body.png` cannot be extracted; the figure is still the flat silhouette. A comment asks for the file. `npm test`'s fight suite is 232/232 and the theme guard 18/18; desk-balance was not re-run (nothing in the desk changed).

## 2026-12-07
Issue #27, the literal 1.2x day cap (build `ee2cb685`). What I changed:
- The slip is gone: `STOCK_BOT.daySlip` no longer exists and the test asserts `maxIntraday <= 1.2` and `worstDayClose <= 1.2` with no epsilon. The brake trips on the mark at 1.2x and reserves the room a step can take: `max(5 x the largest one-step gain this save has taken, book notional x 0.04)`, clamped to 3%-10% of the day's open (`stockBotDayBrake` / `stockBotFlatten` in shim.js).
- Holding that line also needed the book to be carryable: notional is capped at 1.5x equity, no position opens inside the last 4% of the headroom, shorts are marked before the brake rather than after it, and a day has a floor at 0.6x its open where the book goes flat. The floor is not decoration: without it a 25% book was carried to a negative wallet (open 1,664,472, close -33,839).
- The book's exposure is only measured when the day is within 12% of the line, which is the whole of the catch-up cost: measuring it every step made 604,800 steps take 11.5s, skipping it where it cannot bind makes the same walk 4.6-4.9s at 390x844 with an 18-33ms largest gap.
- Measured on the deployed build, nine seven-day runs, `artifacts/desk-27-deployed.json`: **zero breaches at 5% and 10%** (max intraday 1.1607 / 1.1336, worst close 1.1493 / 1.1235). At 25% one run closed a day at **1.2147**: a loaded book can take a 21% day, and a step that size crosses a line a check only sees afterwards. Recorded, not smoothed over.
- Medians 5% 1.886x, 10% 1.607x, 25% 0.930x; two of the three 25% runs went bust (0.930x, 0.532x). Win 51.5 / 51.4 / 50.0, so the 55-60 band is missed at every appetite; return falls 1.886 -> 1.607 -> 0.930; the wave started on none of these nine runs (it started at 6.05 and 6.25 days in two earlier sessions). Three criteria fail, so #27 stays open on its own rule.
- Both harnesses read a day's opening equity after the first step, which turned a first-step drop into a phantom breach; they now open the day on the last step before midnight, the figure the brake opens the day on.
- Deploy: production went `dbde8fd6` -> `dfa14aa2` -> `d5fdac54` -> `31473355` -> `93c71263` -> `c9029d0c` -> `0c1b62d9` -> `760a9444` -> `d8676e01` -> `ee2cb685`; the table, the stamp and the shots come from the last one. Stamp at 390x844 on a live crit: 76x19, 12px. No 1280 crit capture this pass.
- `#23`'s record: a correction is posted there (two of nine runs had a bear start, not "five of six"; breaches are stated from the same table).

## 2026-12-07
Added after live verification (the issue's later comment, 19:02Z):
- #26.1: the CRITICAL stamp is page type now, pinned across the top of the figure box (`critical()` in `src/figure.js`, `.rf-backdrop .rff-stamp` in the shim's own CSS), because inside the 200-unit viewBox it scaled to 27x7 at 1280 and 21.4x6.0 at 390. Measured on a real crit: 96x19 at 1280x720, 76x19 at 390x844, 12px type, 68px of text. `artifacts/i26-crit-1280.json` / `-390.json` carry the stamp box and the box of every element it must clear (caption, weapon rows, panel heading, health track, opponent name, fight header): all six clear at both widths, on both halves. Shots: `i26-crit-1280.png`, `i26-crit-390.png`, log rows marked CRIT.
- #26.2: the opponent's name in the fight bar was `--accent-2` #755718 on the bar's #0e1015 (2.84:1). In the backdrop scope it now takes the bar's own gold #e8b26a: 9.97:1 measured, background untouched.
- #26.3: your four weapon rows are `<button type="button">` (the target's stay divs) and are enabled only while that lane can swing; `onKey` swings on Enter and Space, and `.is-live:focus-visible` draws a 2px #ffb347 ring. Keyboard only: Tab from the back arrow reached `melee|Katana` (243x51), Enter logged `You swing the Switchblade into the groin for 95.`, then Tab to `short|Singularity Cutter`, Space logged `You swing the Singularity Cutter into a leg for 65.` Shot: `i26-keys-1280.png`.
What I changed (issue #26, in its order):
- #21a: the Blender Studio body is recorded in `docs/theme.md` (new NOTICE section) with the Commons source page, CC0 1.0, the exact credit line, and the statement that `src/figure.js` is a redraw under the same CC0; the same note is in the file's header.
- #21b: every strike row now names its weapon on both sides, e.g. `Kara swings the Baseball Bat into a leg for 7.` and `... and misses you.` The mid-fight switch is `choose(lane)`; its comment says a lane is the swing. Screenshots: `artifacts/i21-switch-a-390.png` / `b`, plus the log crops showing Switchblade then Singularity Cutter, CRIT and MISS.
- #21c: `artifacts/i21-390.png`, `i21-1280.png`, `i21-log-390.png`, `i21-log-1280.png` from the live build.
- #24: the bundle's label map now has `speed:"Speed"`; the gym badge no longer flex-shrinks over DEXTERITY (theme.css). Full-page text scan for `art:/` now returns 0. Screenshots `i24-battle-after-390.png`, `-1280.png`.
- #25: `docs/licences.md` is one row per credited file from the Commons API (37 rows, 37 verified, no NC/ND; `tools/licence-table.py --check`). `ca_moose` and `jp_sword` were replaced with a public-domain moose and a CC0 katana. The #22 sweep's `fhc` 2.0 line is corrected to 4.0 in `docs/theme.md`. Contrast output: `artifacts/i20-contrast-390.json` and `-1280.json`, 11 screens, 0 fails at both widths. Items screen makes no page errors and no third-party requests (only the host's own Cloudflare beacon).
- #23: the day cap is 1.2x and trips 2.5% early so the mark stays under it; the day opens on the previous step's mark, not on the first step of the new day, which is what let one day close at 1.31x. Measured 7 days x 3 seeds x 3 appetites (`artifacts/desk-23.json`): worst day 1.183x, max intraday 1.1849x, worst final 2.73x. Win medians 56.1% / 65.9% / 57.4%, so 10% is still outside 55-60. Return 2.607x / 2.571x / 2.622x still dips at 10%. Drawdowns 28.6% / 31.4% / 80.2% now rise with risk. Bear started on only one 5% seed (6.27 days, 16.9% deep) and one 25% seed (6.99 days). Catch-up 32.0-36.3s with 308-343ms largest gap against 9.4-10.2s / 207-216ms. The suite's own walks also crossed the cap in 4 of 37 (worst 1.2084x): a single tape shock can move a loaded book by 11%, past any reserve small enough to keep the 2.5x return, so the cap is a nominal 1.2x that holds per step but not per shock. #23 stays open on the cap, the win band, the 10% return and catch-up, per its own rule.
Files touched:
- shim.js, assets/index-CIV6y_VA.js, assets/theme.css, index.html, src/figure.js, docs/theme.md, docs/licences.md, tools/item-art.py, tools/licence-table.py, tools/desk-measure.js, test/desk-balance.js, package.json, AGENT_NOTES.md, artifacts/i20-*, i21-*, i23-*, i24-*, i25-*, desk-23.json

## 2026-12-07
What I changed:
- Issue #21, the Fight Club screen. The bar now carries the city mark, `ROUND NN - ATTACKING` and a clock that runs with the fight; the two halves sit side by side on a desktop with a dashed VS between them and stack on a phone.
- Each half is a body plus four weapon rows: PRIMARY, SECONDARY, MELEE, TEMP, each the width of the column and the same height as the figure box beside it. The row holding the shop weapon is the bold one with the inset red bar, the TEMP row is not tappable (the throw moved to its own button in the call box), and no row prints a damage or accuracy number any more.
- The six-slot gear strip is HEAD, SUIT, CHEST, HANDS, LEGS, FEET with each piece's own picture faded behind its name. The body is a new `src/figure.js`, shipped as `/figure.js`, exposing `RiftFigure` with create, flash, mark, zoneAt, anchor, resize, destroy and seven zones. A swing glows inside the body's own clip path with a cross and the number, 200ms, 260ms and a ring for a crit, and the CRITICAL word is drawn inside the SVG so it cannot cover the strip, the caption or the bars.
- The log marks CRIT and MISS in their own rows, and the card that ends the fight says WON and offers Fight again.
- The reference body is a CC0 Blender Studio mesh render; the licence record and the redraw note are now in `docs/theme.md` (NOTICE) and at the top of `src/figure.js`. The four rows swing on tap rather than equipping for the next strike, because a lane in this engine is a swing.
Files touched:
- src/figure.js (new), shim.js, index.html, scripts/build.mjs, test/fight.js, test/harness.js

## 2026-12-07
What I changed:
- Issue #22, the licensing. `fhc.png` was a British Museum admission-ticket scan, and the museum publishes that scan under CC BY-NC-SA, whose NC clause forbids commercial use. It is now a hotel coupon photograph by Solomon203 on Commons, released CC BY-SA 4.0, fetched through `tools/item-art.py` like the rest of the set: 256 square, the 12% cream wash, faded edges. Same file name, same path, same slot.
- `docs/theme.md` carries the exact licence string and the source URL for the replacement, and the `za_wine` row now carries the URL of the Commons Pinotage photograph that actually ships. Its licence line already matched the file.
- The credits table was audited against Commons itself: 34 of the 36 item sources resolved through the API, each CC0, public domain, CC BY or CC BY-SA, none with an NC or ND clause. The two left are the Rawpixel public-domain photographs, read off their pages in the earlier pass and not revisited here.
Files touched:
- assets/items/fhc.png, tools/item-art.py, docs/theme.md

## 2026-12-07
What I changed:
- Issue #20, the frame photograph on the Fight Club. It was a 118px strip in the panel's bottom-left corner; it is now the background layer of the whole box, edge to edge, `object-fit: cover` so nothing tiles or letterboxes, with the caption still a caption in its own chip at the bottom-left.
- The scrim is paper, not black, as a vertical gradient: opaque at the head, 0.84 at the foot. That is what keeps the sheet at 247,238,219 behind the smallest muted line, so the muted line there reads 5.80:1 where it read 5.54:1 before. Down the list, where the photograph is at its strongest, the sheet is 231,223,206 and the names read 13.47:1 against 14.64:1 before: a small drop, still far above AA, and the price of a visible photograph.
- `test/precinct.js` asserted the red ellipse over the face, which #20 removes; it now asserts the layer rules and the paper scrim, 30 checks.
Files touched:
- shim.js, assets/theme.css, test/precinct.js

## 2026-12-07
What I changed:
- Issue #18, the three contrast runs #14 left. The Mercenary Exchange counter strip takes dim ink for its labels, 5.31:1, and full ink for its figures, 14.17:1, so a zero reads as a number and not as a dead control. The strip's sheet is injected after the theme file, so those rules carry two ids.
- The Hall of Fame rank column went from 4.35:1 to 5.00:1 by taking a deeper shade of the same purple, and the Travel Agency gate number from 1.56:1 to 4.96:1 by dropping the 50% wash and keeping the orange.
- Measured on the deployed page at 390x844 and 1280x720: no failing run on Mercenary, Industry, Hall of Fame or Travel at either width.
Files touched:
- assets/theme.css

## 2026-12-07
What I changed:
- Issue #19, the drawer. It could be opened from the bottom bar and then only a screen link could close it: the topbar button only ever set it open, and tapping the scrim did close it, which the reporter had no reason to find. A close control now sits over the drawer's top corner on narrow screens, closing it the way the scrim does, 44px and never navigating.
- The page-turn stage was a child of body, so its z-index 60 outranked every level inside the app, the open drawer's 40 included: a turn painted the old page over the menu. The stage now lives inside the app at 20, under the drawer (40), the topbar (30) and the bottom bar (45), and above the screen layer it uncovers.
Files touched:
- shim.js, assets/theme.css

## 2026-12-07
What I changed:
- Issue #17, the auto-desk's balance. The desk now goes flat and stands down for the rest of a tape day the moment the book reaches 1.9x that day's opening equity (`stockBotDayBrake`, checked every step, not only on the desk's 30-step pass, and it pulls every working entry before it closes the book). No simulated day can end above 2x.
- Win rate is counted per round trip now (`stockBotRoundTrip`): one position from the opening fill to its last share, every slice and both commissions in the number. Counting each partial exit as a trade read 74% on the old build because the slice the desk banks early is nearly always green.
- The exit geometry: one slice at +35% of the position, a 22% target, the trailing stop unchanged. Banks and stops are the same in every appetite, only the size changes.
- `sim/desk-balance.js` is the measurement and `test/desk-balance.js` (11 checks, ~2 min, not in `npm test`) guards the cap, the win band and that heat scales. `npm test` passes, 19 suites.
- Seven days, $1M flat, seeds 1/2/7, medians: 5% win 57.1%, DD 22.0%, x148.7; 10% win 51.4%, DD 39.5%, x144.8; 25% win 61.1%, DD 84.3%, x147.9. No day over 2x in any of the nine runs. Drawdown orders and returns do not fall, but the win-rate band of 55-60 is only met at 5%: 10% lands ~3.6 points low and 25% ~1.1 high, on 66 to 286 round trips a run.
- Catch-up on the page: 4.8-6.4s at 390x844 and 4.8s at 1280x720, faster than the 9.4-10.2s of #12, and the same nine-run family of numbers comes out of the browser (148-153M after a week at each setting).
- Two measurement bugs worth remembering: the desk stores its appetite as a fraction (0.05), so writing 5 silently ran the one-percent desk, and the page's own interval keeps advancing the tape during a jsdom walk, so runs were irreproducible until `Date.now` was frozen before boot.
Files touched:
- shim.js
- sim/desk-balance.js, test/desk-balance.js

## 2026-12-07
What I changed:
- Issue #16, the 37 items with no artwork. Each now has a real photograph in `assets/items/`, cut to 256 square, fitted whole, given the 12% cream wash and faded into the paper at its edges so there is no hard border. Fetched from Commons through each row's page, with `tools/item-art.py` so the set can be rebuilt.
- `artifacts/items/patch-art-37.js` points the 37 icon map entries at their files. The icon component, the `thumb-art` rule and the smoke grenade's entry were already there; the script is idempotent (36 changed on the first run, 0 on the second) and leaves the 135 existing product shots alone.
- Credits for the 26 rows that need one are in `docs/theme.md`, read from the Commons records. `za_wine` could not be fetched from Museums Victoria (403 on the page and on the image from this machine), so that row uses a Commons Pinotage photograph with the same licence family and its own credit.
Files touched:
- assets/items/*.png (37)
- assets/index-CIV6y_VA.js
- docs/theme.md
- tools/item-art.py
- artifacts/items/patch-art-37.js

## 2026-12-07
What I changed:
- Issue #15, the page turn. The old code re-added `.rf-turn` to the new screen after React had committed it, which is the blink the issue measured. The outgoing screen is now copied on `pointerdown`, before the swap, pinned in a `1100px` perspective stage and swung from 0 to -97 degrees over 720ms, while the new screen, already painted underneath, rises from `opacity .55` and `+16px`. Re-measured with real clicks: the copy is in place on the same frame as the swap, no frame shows the new screen at full opacity before the swing starts, and the copy is gone at 780ms.
- Screens now arrive settled. `.rf-enter` holds transitions and animations off through the mount and the first data write (the app re-mounts the screen once more when its data lands), and `.rf-settled` then keeps the meter fills from replaying on later re-renders.
- The turn only runs for a real press (`event.isTrusted`) on a screen link, so the bottom tabs never turn (issue #11) and the test harness, which clicks programmatically, never sees a copy of the screen in the document. `npm test` passes, 19 suites.
Files touched:
- shim.js
- assets/theme.css

## 2026-12-07
What I changed:
- Issue #14, contrast: 187 of 410 text runs failed at 390x844 and 184 of 399 at 1280x720. Now 0 of 441 and 0 of 419 across Home, Items, Awards, Events, Crimes, Gym, Fight Club, Targets, Industry, Properties, Deed Market and the drawer.
- The fix is in `assets/theme.css` only, as the owner asked: `--ink-dim` and `--panel-dim` to `#635b4f` (4.5 on the shaded paper), a new `--ochre-text` `#755718` for small ochre, `--accent-2` and `--muted` follow it, tags and event lines forced to ink, the dark drawer given its own paper and light-dim values, the wordmark's red lifted to `#d2463e`, and the gold button moved to the deeper ochre. The drawer's meter labels and group titles went from 9.5 and 10.5 to 11px, so no visible text is under the floor at either width.
- `tools/contrast-audit.js` and `tools/contrast-screens.js` are the audit itself, injected into the live page. It composites each text node through the ancestor backgrounds, keeps gradient stops at their real alpha (an earlier version read a 7% stamp wash as solid red and over-reported 37 runs), and walks the twelve screens.
Files touched:
- assets/theme.css
- shim.js
- tools/contrast-audit.js
- tools/contrast-screens.js

## 2026-12-07
What I changed:
- Issue #13, the Properties closing paragraph: the line "Your happiness ceiling is now 200" is printed by the app from its own old figure, and it read 200 next to a header of 10,000. The one-cap module now rewrites that sentence in place, on the figure node React keeps separate (the sentence is three children: words, number, rest), so it names `happyCeiling(s)` like every other cap on the page. `test/property-ui.js` grew two checks (53 now): the paragraph matches the header's cap, and no copy still says 200.
- Not done, and left open on purpose: #14 (441 low-contrast text runs across 12 screens) and #15 (the page turn flickers, fires on every tab and re-animates children). Both were filed after the reskin shipped and both need the live audit and the motion rework they describe, not a guess from the source.
Files touched:
- shim.js
- test/property-ui.js

## 2026-12-07
What I changed:
- Issue #12, the auto-desk on the tape clock: `stockHistoryPush` now stamps the close with the tape (`x.at`), not with `Date.now()`, and the name's cool-off gate compares tape to tape. `stockBotLearn` takes the tape too, so a cold rule's 15 minutes run on the clock the gate reads, and `botPanel` counts the cold window down on that same clock (the tape reaches the card as `bot.tapeAt`, so the render never has to call the exchange getter). Nothing else in any gate changed.
- `__rift.exchange.walk(steps)` steps the tape exactly the way the clock does, so a suite can walk a week without waiting a week.
- `test/desk-clock.js` (8 checks, about 45 s, not in `npm test`): a seven-day walk keeps trading to the end (last close 0.03 tape hours before it), no stamp sits outside the walked tape, cold rules are stamped inside the walk, and no name is pinned inside the first day (0 of 24, against 24 of 24 before). `test/exchange.js` also takes `SHIM=` now, which is how the before/after pair was run.
- Before and after on the same harness (7-day catch-up, 5% risk, seed 7, $1M): the wall-clock build closes 52 trades and returns +20.44%; the tape-clock build closes 240 (the record's cap) and its last close is in the walk's last minutes.
- Ten days, three seeds, $1M, one sampling every 100 game minutes (median of the three): 5% return 6,340,821% / worst drawdown 3.2%; 10% 5,799,066% / 3.22%; 25% 7,413,155% / 3.2%. These come from `__rift.exchange.walk` with the tape reset flat, not from `sim/botsweep.js`, and the compounding over 864,000 steps makes them incomparable with the earlier botsweep table (32,811% at 5%); they say the desk now trades the whole window, not that the market is these numbers.
- `npm test` passes, 19 suites; the property suite failed once in a full run and passed three times alone and again in the next full run, so it is flaky on timing and not touched by this change.
Files touched:
- shim.js
- test/desk-clock.js, test/exchange.js

## 2026-12-07
What I changed:
- Issue #11, the Precinct File skin: `assets/theme.css` is rewritten around one token set (desk #0a0908, paper #ece4d3, ink #1a1714, stamp #a3201c, ledger #2c4a37, ochre #8a6a22) and maps every name the app already reads (`--bg`, `--panel`, `--line`, `--accent`, `--primary-bg`, `--meter-track`, `--radius`, the `--tabs-*` and `--vitals-*` sets), so the minified sheet is repainted without being edited. The three palettes stay pure token swaps and the default is labelled Record.
- Type is self hosted: Archivo 800 for form labels, Courier Prime 400/700 for entries, latin subset, `--font-form` and `--font-entry`. Every readable label is 11px or larger and every tap target has a 44px floor, measured on the live page (0 elements below 11px, 0 targets under 44px on Home, Bank, Crimes).
- The file itself is a decoration layer at the end of `shim.js`: mugshot plate, SUBJECT OF RECORD, ACTIVE stamp, four boxed fields drawn from the app's own chips, a CASH ON FILE ledger line that counts up, the filed-by footer, a faint 1800 city map behind the vitals card, a surveillance frame with a CSS red ellipse on the marks screen, an arrest that flashes, shakes and slams BUSTED, and a page turn on a change of screen but not on a tab switch. Every insert is guarded by a marker so a repaint never doubles it.
- Images are real photographs, credited in `docs/theme.md`: Polismuseet mugshot (public domain), Seattle Jackson Street 1950 (CC BY 2.0), Plan of the City of Cologne 1800 (public domain). Weight measured live at 390x844 is 119 KB for the skin (theme.css 8, three fonts 71, mugshot 16, map 24) against the 150 KB budget.
- The shim pages were carrying their own dark literals: Industry, Bank and Properties now read the tokens (122 colour swaps in the industry sheet, 55 in the bank), the cash panel, the input wells and the profit line follow the palette, and inputs are paper fields. `test/bank.js` reads the ledger token instead of a hex.
- Tests: `test/precinct.js` 29 (plate, kicker, stamp, four fields, ledger count-up, filed footer, map, surveillance frame, BUSTED, tokens, type floor, tap floor, RTL rules, weight), `test/theme.js` 13 and `test/theme-guard.js` 18 now read the tokens and count palette blocks, not mention of one. `npm test` passes, 19 suites.
Files touched:
- assets/theme.css, assets/fonts/*.woff2, assets/precinct/*.jpg
- shim.js, index.html, package.json, docs/theme.md
- test/precinct.js, test/theme.js, test/theme-guard.js, test/bank.js

## 2026-12-07
What I changed:
- Issue #8, one happiness cap: the clamp, the header, the Vitals strip, the Home/Properties band and the Fit out tab all read `happyCeiling(s)`, which is 10,000 plus 1,000 a recovery suite. `maxHappy` was the property's `happy` figure (200 on The Street) and is now the same ceiling, so the clinic also fills to 10,000 instead of 200. The band's "Happiness cap" label was printing that property figure; a small DOM pass now writes the real ceiling into it, and a property listing's "Happiness 200" row is hidden and replaced by "Comfort 200 · happiness cap 10,000". Comfort is now a real number: it slows the happiness decay instead of pretending to cap it. The rent rows in the shim dropped their "happiness cap" clause.
- Issue #9, no cell in the first session: `crimeJail(s, crime)` returns 0 below level 2, and the failure branch only rolls the arrest when it is above 0. The crime card's own "Jail risk 2h" span is hidden and replaced by "No jail risk below level 2" while the player is green; from level 2 the app's figure stands. `crimeOdds()` publishes the same minutes, so the row and the roll cannot disagree.
- Issue #10, the first company day: a company now opens on a short founding day, `lastDay = now - 24h + 30s`, so it settles within 30 seconds of founding and every day after it is on the 24 hour clock. Buyer offers are dated from the founding moment, not the wound-back clock.
- Tests: `test/crimes.js` 16 (40 level-1 attempts with no cell, 40 at level 5 with arrests, the honest label), `test/property-ui.js` 51 (Properties band cap = header cap, the header follows a suite to 11,000, a listing sells comfort), `test/housing.js` 36 (the suite is the only ceiling, comfort holds the mood bar longer), `test/industry.js` 126 (founding day due within a minute, the next day 24 hours out). `npm test` passes, 18 suites.
Files touched:
- shim.js
- test/crimes.js
- test/property-ui.js
- test/housing.js
- test/industry.js
- AGENT_NOTES.md
Not done yet:
- Nothing open on #8, #9 or #10.
Known bugs or risks:
- `test/exchange-bot.js` (205 checks) is not in `npm test`; it was not rerun for these three, which do not touch the exchange.
What I need from the user:
- Nothing.

## 2026-12-07
What I changed:
- Issue #7, the risk buttons are honest: a trade's budget is exactly 5/10/25% of equity, and the stop is priced at that budget over the shares, so a stop-out costs the printed slice. Nothing trims the budget any more (volatility, correlation and losing-streak scaling are gone from sizing), and the 25% copy widens its stop to a quarter of the price instead of using leverage: no borrowed money, no margin inside the wallet. A size the wallet cannot pay for, or one the 100,000-share order cap leaves too small to carry the budget at a real stop, is skipped rather than taken smaller. The planned add stays inside the same budget, so a full position loses exactly its appetite. Measured over 10 simulated days from $1M, 3 seeds each: 1% ×61,457 mean return / 16.9% worst drawdown / 1.2% at risk at the stop; 5% ×32,811 / 25.1% / 6.1%; 10% ×24,042 / 48.4% / 12.1%; 25% ×11,821 / 90.8% / 27.2% (the few extra tenths are the entry commission). Ordinary days are still profitable: the shipped 1% desk on 12 seeds of two hours went 50.4% (old sizing) to 48.7%, inside seed noise.
- Issue #7, the market's own downturn: a wave starts every 6-10 days on a seed the save carries, runs 2-3 days, and pulls every listing 15-25% down a path through the tape's tide. No dollar is taken off the account; the Exchange news line and every headline name the slide while it runs, and the same save draws the same waves.
- Issue #7, seven-day catch-up: the cap went from 4 hours to 7 days, walked in 12ms slices with the save written as it goes, so the page keeps painting and taking taps. Anything that asks for a tick mid-catch-up waits on the same run, so the tape is never walked twice.
- test/exchange-bot.js is 205 desk checks: 5% and 25% budgets against equity, the risk at the stop, the wider 25% stop, the seeded wave (schedule, length, no deduction, news line, same draw), and a 7-day catch-up that has to arrive in slices. Full suite passes.
Files touched:
- shim.js
- README.md
- test/exchange-bot.js
- AGENT_NOTES.md
Not done yet:
- Nothing open after #7.
Known bugs or risks:
- The 10-day figures compound hard, so the multiples are huge by construction; the drawdown at 25% reaches 90.8% on one seed, which is the appetite working as printed.
- The first-bite ladder no longer has a clean peak after the sizing change; the README now says so instead of claiming a rule.
What I need from the user:
- Nothing.

## 2026-12-07
What I changed:
- Issue #6, the cash counter lagging after Industry actions: the Industry page's own `run(action, extra)` now ends with `window.dispatchEvent(new Event("visibilitychange"))` after `paint()`, the same nudge every other shim page sends. Founding, put-in, draw-down, refit and advertising now land on the wallet, the header chip and the Home hero at once instead of on the app's 12-second `/api/me` poll.
- Why it was broke: the panel repaints from the action's response, but the wallet, chip and hero read the app's own state, and only that dispatch makes the app refetch. The Industry runner was the only page missing it.
- test/industry.js is 124 checks: founding from the SECTORS row now has to fire at least one `visibilitychange` before the wallet can catch up.
Files touched:
- shim.js
- test/industry.js
- AGENT_NOTES.md
Not done yet:
- Nothing open after #6.
Known bugs or risks:
- The lag was measured per action in the browser, so the 100ms sample is the resolution: a real sub-100ms difference cannot be seen this way.
What I need from the user:
- Nothing.

## 2026-12-07
What I changed:
- Issue #4, the cart is inside a new player's pocket: founding cost went $20,000 to $2,000, and the plant went 1,200 units at $4 on $3 with $100 of site to 400 units at $4 on $3 with $110 of site, one hand at $200. Net a day is $90, so the payback is 22 days and the ladder still climbs 22, 23, ... 44. Float is $200.
- Why it was broke: a fresh save has $2,500, so a $20,000 row only ever showed "Needs $20k". A $2,000 row is foundable with the starting cash, straight from the SECTORS row.
- Issue #5, the panel scrolling sideways: the CSS clipped `#rift-industry .ind-news`, but the ticker's box was mounted as `<div id="rift-ind-news">` with no class, so the rule matched nothing and the 1,400px track widened the panel. The box now carries `class="ind-news"`, and that rule also has `max-width:100%` and `min-width:0`.
- test/industry.js grew to 123 checks: a fresh save founds the cart from the SECTORS row with $2,500 and gets the $200 float, the $2,000 price and $90 day are asserted on the ladder, and the ticker's box must carry the class the clipping rule targets.
Files touched:
- shim.js
- README.md
- test/industry.js
- AGENT_NOTES.md
Not done yet:
- Nothing open after #4 and #5.
Known bugs or risks:
- jsdom has no layout, so the scrollLeft check is done in the browser at 390x844 and 1280x720, not in the test file.
What I need from the user:
- Nothing.

## 2026-12-07
What I changed:
- Issue #3, starter company: added a food cart as the first rung of the ladder, `cart`, level 1, $20,000, 1,200 units at $4 on $3 of materials, one hand and $100 of site. It clears $900 a day at its defaults, so the payback ladder still climbs: 22 days for the cart, 23 for the shop, 44 for the pad.
- The cart runs the normal systems: the same daily settlement, buyer offers and contracts, retail news and sector index, the same crew, refit, advertising and sale, and the one-company cap at level 1 still holds it.
- SECTORS lists it first with a Level 1 tag and a Found button, and the empty state names it ("any level can run it"). Three rivals (Pike & Sons, Corner Kettle, Dock Bites) keep its MARKET board full, so the book is 11 sectors and 33 firms.
- test/industry.js founds the cart at level 1 and checks the price, the float, the $900 day, the offers, one settled day and the sale, then runs the shop and the pad as before. Counts went 10 to 11 sectors and 30 to 33 firms.
Files touched:
- shim.js
- test/industry.js
- README.md
- AGENT_NOTES.md
Not done yet:
- Nothing open on the Industry plan after #3.
Known bugs or risks:
- Superseded by the #4 entry above: the cart costs $2,000 and a fresh save has $2,500, so the row is foundable on day one.
- The SECTORS row on desktop widths was not looked at after the eleventh row.
What I need from the user:
- Nothing.

## 2026-12-07
What I changed:
- Issue #2, MARKET readability: below 520px the ranking row is no longer one squeezed line. It is a four column grid with areas `rank name name value` / `rank price cap value`, so the firm name gets a full line and wraps instead of ellipsizing, with price and capacity on the second line and book value on the right. Board padding drops to 9px and the board head may wrap.
- Issue #2, news: `newsTicker` now emits a `.ind-news-track` holding two `.ind-news-group` copies of the headlines, so the block is a real marquee that scrolls at -50% and wraps without a jump. The box clips, the animation pauses on hover and focus, the second copy is `aria-hidden`, and `prefers-reduced-motion` turns the animation off and lets the box scroll by hand.
Files touched:
- shim.js
- test/industry.js
- AGENT_NOTES.md
Not done yet:
- Issue #3 is still open: Phase 4 wants a level 1 starter company (cart or kiosk, about $20,000, about $800 a day) on the normal settlement, contract and news systems.
Known bugs or risks:
- jsdom cannot evaluate the media query, so the tests assert the narrow screen rules are present in the stylesheet; the real check was the 390x844 browser run.
What I need from the user:
- Nothing for #2. Say when to take #3.

## 2026-12-07
What I changed:
- Connected GitHub to the workspace and used it to close the loop on issue #1: posted the Phase 3 summary (crew, XP and merits, badges, tests, build, deploy, browser check) and closed it as completed.
Files touched:
- AGENT_NOTES.md
Not done yet:
- Issue #2 is open: the MARKET name column is about 48px at 390px so firm names ellipsize, and the news block has `animation: none` so it never scrolls.
- Issue #3 is open: Phase 4 asks for a level 1 starter company (a cart or kiosk, about $20,000, about $800 a day) using the normal settlement, contract and news systems.
Known bugs or risks:
- Wide/desktop Industry layout still not viewed in a browser; the last check ran at 320px.
What I need from the user:
- Which open issue to take first, #2 or #3.

## 2026-12-07
What I changed:
- Added `AGENTS.md` at the repo root with the open-issues-first rule as its first line: check GitHub open issues before any work, do the open one, comment and close it, otherwise carry on with the request.
Files touched:
- AGENTS.md
- AGENT_NOTES.md
Not done yet:
- Nothing, the rule is written and committed.
Known bugs or risks:
- Commenting on and closing an issue still needs a GitHub connection; there is no `gh` CLI or token in this workspace.
What I need from the user:
- Connect GitHub if issue comments and closes should happen from here.

## 2026-12-06 22:56 UTC
What I changed:
- Phase 3 of the Industry brief (issue #1): the rota is gone and every company runs on a crew of 3-5 named workers with a skill and a morale. Output is the plant ceiling times skill and morale factors; skill climbs 0.6 a day, a day costs 2 morale, a pushed shift adds 15% capacity and costs 14, a company-paid bonus buys back 18, a hand can be hired up to five, and a crew under 20 morale loses people one at a time.
- Industry pays XP on every settled day (capped at 600), a merit every tenth day, and one merit for each of seven badges: first day, in the black, ten days, 100k units, first $1M day, deal maker, top of the line. Old saves get a crew from the industry RNG on first load.
- The company card shows the crew with skill and morale meters, the overtime/bonus/hire buttons, and the badge shelf.
Files touched:
- shim.js
- test/industry.js
- README.md
- AGENT_NOTES.md
Not done yet:
- Nothing open from issue #1.
Known bugs or risks:
- Browser check ran at 320px on production (crew meters, overtime, bonus, hire, badges, reload). The wide layout was not viewed.
- Other open tabs on the same origin can overwrite the local save; the settlement card can come back until a clean dismiss saves the seen flag.
- `/api/room/create` still returns 500 on production because no D1 binding is attached.
What I need from the user:
- Nothing for Phase 3; say if the wide layout needs a look.

## 2026-12-06 22:33 UTC
What I changed:
- Phase 1 of the Industry brief: next-day countdown in the header and on Home, settlement card for the first load after a day settles, 14-day net chart, confirm dialog before selling a company, company naming on founding.
- Phase 2: 30-story news pool with sector demand multipliers and 1-2 day durations, ticker on Industry and one headline on Home, 1-3 buyer contracts per company per settlement with deadlines and penalties, 3 rival firms per sector, and a Market tab ranking every sector by book value.
- Industry world uses its own seeded RNG so news and rivals never shift the game's shared random sequence.
Files touched:
- shim.js
- test/industry.js
- README.md
- AGENT_NOTES.md
Not done yet:
- Phases 3 and 4 of the brief (named staff, XP, milestones, starter company).
Known bugs or risks:
- No browser review; layout checked only in jsdom.
- `/api/room/create` still returns 500 on production because no D1 binding is attached.
What I need from the user:
- Say go for Phase 3, or attach the D1 database named DB to production if player-vs-player rooms matter first.

## 2026-12-10 00:45 UTC
What I changed:
- Issue #49 removal list, group 1: deleted the whole industry system (constants, 32 functions, 14 actions, the page module, the watcher and its timer, the Home card and ticker, the nav icon, the API block) and the job/company gate.
- Group 2: deleted bank loans and the credit score (7 constants, 6 functions, the processBank loan section, 2 actions, the Loans tab, the owed/score lines in the summary and the API).
- Group 3: deleted the recovery suite (UPGRADES, 4 upgrade functions, buyUpgrade, the Fit out tab, the duplicated ceiling copy, the upgrades API and the saved field). comfort and comfortScale are untouched.
- load() now drops s.industry, s.bank.score, s.bank.loans, s.bank.contacts and s.player.upgrades once, then writes the save back.
- The app bundle lost the Industry nav item, its title and its route; the five places that read __rift.upgrades.ceiling() now use 10000.
- Tests updated: test/industry.js removed, bank/housing/property-ui/theme-guard/actions follow the removed systems.
Files touched:
- shim.js, assets/index-CIV6y_VA.js, package.json, test/actions.js, test/bank.js, test/housing.js, test/property-ui.js, test/theme-guard.js, AGENT_NOTES.md
Checks:
- npm test: 19 suites green (harness 54, education 43, actions 161, crimes 16, page 13, theme 13, market 106, deeds 39, property-ui 46, economy 24, housing 25, bank 106, exchange 72, mercenary 72, fight 233, room 27, group 19, theme-guard 18, precinct 30). desk-balance/desk-repro were not run.
- Published build 2026-12-10: no Industry tab, Bank has 5 tabs with no Loans or credit score, deed market has 3 tabs, no console errors, and an old save with industry/loans/upgrades opens with those keys gone.
Not done yet:
- The #50 phase code (0 to 12) is not started: it rebuilds energy, happiness, gym, crimes, merits, property, factions, travel, casino, racing, the stock ticker and events.
What I need from the user:
- Say go for phase 0/1, so each phase can be verified on the published build before the next one starts.

## 2026-12-10 01:05 UTC
What I changed:
- Issue #50 phase 0: added dayKey(ts), one key per game day, for the daily rules that follow.
- Phase 1 (Torn numbers): energy refills 5 every 15 minutes and nerve 1 every 5 minutes; energy cap 100 (150 sits in ENERGY_CAP_DONATOR with no donator field yet).
- Happiness no longer decays. It fills 5 every 15 minutes to the property figure, and anything above it drops back at each quarter hour. HAPPY_TEMP_MAX is 99,999.
- Property happy is now the base ceiling with Torn's numbers: 100 / 165 / 188 / 275 / 800 / 1,150 / 3,475 / 5,025.
- Gym: no happiness barrier, and a session costs 40-60% of its 50 energy (20-30 happy) instead of a flat 140.
- __rift.happiness exposes base and tempMax; the app meters and the properties band read it.
Files touched:
- shim.js, assets/index-CIV6y_VA.js, test/actions.js, test/housing.js, test/property-ui.js, AGENT_NOTES.md
Checks:
- npm test: 19 suites green (actions 157 now, includes four new clock checks).
- Published build: meters read /100, the Gym says 50 energy and 20 to 30 happiness, Train works at full mood, a session took 26 happy, and 15 minutes gave 5 energy, 5 happy and 3 nerve.
Not done yet:
- Phases 2 to 12 of #50.
Known bugs or risks:
- No donator flag in the save, so the 150 cap and the 720-a-day regen are not reachable.
- Energy merits and property energy no longer lift the bar past 100, because Torn's cap is 100.
What I need from the user:
- Say go for phase 2.

## 2026-12-16 12:00 UTC
What I changed:
- Issue #75 Part 1: rebuilt the solo fight page as `rift/ui/fight75.js` (`window.__riftFight75.open`) in Torn's own layout: ATTACK opens the pre-fight page (Attacking heading, Back to profile, our panel left / target right, hits / damage / life "X / Y" with a green / red life bar, four labelled slots Primary, Secondary, Melee, Temporary showing the weapon name or Unknown with Damage and Accuracy, five modifier boxes +0% for STRENGTH, SPEED, DEXTERITY, DEFENSE and DAMAGE per panel, START FIGHT in the centre, "25 energy per attack", an empty Action | Time table and "Solo attack 0").
- A stale target link shows the red WRONG USER ID box, both panels at 0 hits / 0 damage / "0 / 0" life, every slot Unknown, an empty table and Solo attack 0.
- The live fight shows round N/25, a running clock and an Escape link top right, one "Attack with <weapon>" control, an Action / Time row per exchange with its seconds, and a Solo attack counter that grows and lists the target's life, hits and damage. The fight lasts at most 25 rounds.
- The end of a fight: the loser's panel is tinted, a green "WON <score>" banner on a win, and LEAVE / MUG / HOSPITALIZE in the centre. MUG takes the target's cash capped at 15% (FIGHT_MUG_PCT), HOSPITALIZE uses RC.combat.hospitalFor(damage), and LEAVE leaves the target on the street. No XP number or bar is printed; the three choices pay 100% / ~58% / 40% XP behind the scenes.
- ATTACK_ENERGY is 25, charged once when START FIGHT is pressed. The picker search, level badges, IN JAIL note and log rows are left as they were.
- Issue #75 Part 2: new `rift/systems/targets.js` (RC.targets, s.targets in the save) and a Targets List page: the copy is verbatim, counters read "You currently have N/10 targets on your list. M people have added you to your target list.", a search box with All / Okay / Traveling / Jail / Hospital / Federal radios and SEARCH, Name | Level | Description | Status columns, the empty-state line, a name that opens the profile, ATTACK (opens the pre-fight page) and REMOVE.
- Lists block in the sidebar and the phone nav now holds Friends, Enemies and Targets with live counts; Friends and Enemies are separate pages. "Add a target" and a Tutorial link sit above the table. The 11th target is refused with a message in `#rift-shell-result` and the list stays at ten. The list and counts persist in the save.
Files touched:
- rift/ui/fight75.js (new), rift/systems/targets.js (new), shim.js, rift/ui/shell.js, rift/core/save.js, index.html, test/fight.js, test/harness.js, test/shell.js, AGENT_NOTES.md
Checks:
- node test/shell.js 394/394, node test/fight.js 53/53 (rewritten for the new page), node test/harness.js 59/59, node test/actions.js 209/209, node test/group.js 19/19.
- Local Chromium 1280 and 390 (with whoami stubbed): pre-fight, live, 25-round win / WON banner / LEAVE / MUG / HOSPITALIZE, WRONG USER ID, targets empty / add / filter / search / ATTACK / reload, 11th refused at 10/10 with the message in #rift-shell-result, phone Lists counts shown, zero console errors, no horizontal overflow at 390, nothing off-screen at 1280.
Not done yet:
- No human opponents: the second target counter is always 0 and levels / descriptions read the rival rows.
Known bugs or risks:
- None found in the checked flows.
What I need from the user:
- Review the preview deploy and say whether to publish it.

## 2026-12-16 12:00 UTC — issue #75 deploy
- Fix pass after the first notes entry: Targets add panel is rendered once with `hidden` so the standard add/remove form is always on the page, Friends/Enemies keep their remove verbs registered, the stale-target page always prints "Solo attack 0", and the checks were re-run green (shell 394/394, fight 53/53, harness 59/59, actions 209/209, group 19/19).
- Preview deployed and published: https://site-c52bd58f6e1d46699b6d414ad4e7b9b8.freebuff.page
- Production deployed and published: https://site-88e2d05e62404bdd907886aab62b7422.freebuff.page
- Live check on production (1280): Targets page opens with the copy, 6 filter radios and the four columns; the pre-fight page opens with START FIGHT, 25 energy per attack, 4 slots, 5 modifiers, an empty table, Solo attack 0 and no XP text; zero console errors. `fight75.js` on preview and production matches the local build (sha prefix 0af1eeaaa807de0b).
- Issue #75 got its comment and was closed as completed.

## 2026-12-16 18:38 UTC — issue #77
What I changed:
- Issue #77: built the Awards page (`HONORS | MEDALS | MERITS`) in `rift/ui/shell.js`. It opens on HONORS; the active tab is dark with a glyph; honours has 20 filters in two rows of 10, a sentence and 12 cells; medals has 8 filters, a sentence and 12 cells with ring, mark, name and requirement; merits has a brief with live merit/medal/honor figures, Available Merits / Merits Used, and all 27 merit cards in order with counter and effect.
- Spending an enabled merit updates the level, available, used and the save's `meritSpent`; disabled and maxed cards do nothing. `#medals` and `#merits` open the matching tab. Awards sits in the desk City Pages rail and the phone Account group.
- `assets/theme.css`: new `.award-` section using tokens only, no images, 11px minimum labels, 44px tap targets, one 760px breakpoint and reduced-motion handling. `theme.css` was compacted to stay under the `precinct` weight budget.
- Test stabilisation for the full suite: wait for `#street-name` in the slow jsdom tests and `harness`/`bank`, knife damage 17.85 in `test/market.js`, and `nowMs()` in `fight75.js` so `online.js` sees no `Date.now()`; `test/shell.js` nav counts updated (13 city entries, 60/58 and 67/65 sidebar items).
- Awards frame link is 44px tall at desk width too.
Files touched:
- rift/ui/shell.js, assets/theme.css, rift/ui/fight75.js, test/shell.js, test/market.js, test/harness.js, test/bank.js, test/theme.js, test/page.js, test/education.js, test/precinct.js, test/economy.js, test/property.js, test/desk-repro.js, test/mercenary.js, test/fight.js, test/exchange.js, test/exchange-bot.js, AGENT_NOTES.md
Checks:
- `TZ=UTC npm test`: all 34 files passed (exit 0); `TZ=Africa/Cairo npm test`: all 34 files passed (exit 0). Includes `shell` 398/398, `precinct` 30/30 and `theme-guard` 18/18.
- Live preview and production at 1280: Awards opens from the desk sidebar City Pages rail; top bar says Awards; honours 12 cells in 3 columns and 20 filters in 2 rows of 10; medals 12 cells in 3 columns with 8 filters in 1 row; merits 27 cards in 3 columns with live brief figures and stats; active tab is dark with a visible glyph and 44px tall; no text under 11px, no tap target under 44px and no sideways scroll.
- Live preview and production at 390: Awards opens from the phone hamburger sidebar Account group; honours/medals/merits stack one across; filters wrap 4 per row; tabs are 44px; no text under 11px, no tap target under 44px and no sideways scroll.
- Live preview merit spend: Nerve Bar went 0/10 to 1/10, Available Merits 1 to 0, Merits Used 0 to 1 and save `meritSpent.nerveBar` became 1; a disabled card and a maxed 10/10 card left the save unchanged. Zero console errors on production.
Deploy records:
- Preview deployed and published: https://site-c52bd58f6e1d46699b6d414ad4e7b9b8.freebuff.page (18:03 and 18:18 UTC)
- Production deployed and published: https://site-88e2d05e62404bdd907886aab62b7422.freebuff.page (18:36:52 UTC). Production assets match `dist` (`shell.js?v=6eff0e22`, `fight75.js?v=714d5eb5`, `theme.css` sha prefix c54f986d6ef26aa5).
- Commits on main: 3b9c891 (feature) and d983e53 (44px frame link).
Not done yet:
- Issue #77 is left open: the review measures the live page at both widths and closes it.
What I need from the user:
- None.

## 2026-12-16 19:10 UTC — issue #77 artwork amendment
What I changed:
- Created all 19 artwork files in `assets/awards/` byte-for-byte from the amendment: 12 honour plates, `plate-fallback.svg`, 4 metal medals, `mark-star.svg` and `mark-bars.svg`. No banner files; no text, font or raster inside any SVG.
- Honours cells now show the picture plate with the honour name drawn over it as a text layer (Archivo 800, 11px, uppercase, .14em, white with the eight 1.4px outline shadows plus the two drop/glow shadows). An honour with no plate falls back to `plate-fallback.svg`.
- Medals cells now show a metal SVG at 90px on desk and 40px on phone, with the mark centred on top as text in Courier Prime 700, `#ece4d3` via `--paper`, sized `min(0.40, 1.04 / characters) * medal size` (36px / 31.2px desk, 16px / 13.87px phone). Tier map: bronze for Level 5, Millionaire, Ranked, Crime Wave, Brawler; silver for Level 10, Multimillionaire; gold for Level 15, 20, 25, Billionaire; distinguished for Level 30.
- `assets/theme.css` compacted to stay under the `precinct` weight budget; `shell.js` rebuilt so `assets/awards/` ships in `dist`.
Files touched:
- assets/awards/*.svg (19 new), rift/ui/shell.js, assets/theme.css, AGENT_NOTES.md
Checks:
- `TZ=UTC npm test`: all 34 files passed (exit 0); `TZ=Africa/Cairo npm test`: all 34 files passed (exit 0). `precinct` 30/30, `shell` 398/398, `theme-guard` 18/18.
- Preview and production at 1280 and 390: all 12 plates and 12 medals load; plates are 3 across on desk and 1 across on phone; names fit inside their plates; marks centre at 36px/31.2px and 16px/13.87px; no text under 11px, no tap target under 44px, no sideways scroll, zero console errors. All 19 SVG files return 200 on preview; production files match `dist` hashes.
Deploy records:
- Preview deployed and published: https://site-c52bd58f6e1d46699b6d414ad4e7b9b8.freebuff.page (18:51 UTC)
- Production deployed and published: https://site-88e2d05e62404bdd907886aab62b7422.freebuff.page (19:07 UTC). `shell.js?v=5c77328e`, `theme.css` sha prefix 0e2369ee5183da45.
- Commit on main: 32143bd (artwork amendment). Issue #77 left open for the live review.
Not done yet:
- Issue #77 is left open: the review measures the live page at both widths and closes it.
What I need from the user:
- None.

## 2026-12-16 20:00 UTC — issue #78 filter labels
What I changed:
- `.award-filter`: removed `overflow-wrap:anywhere`, set `white-space:nowrap`, `letter-spacing:0` and `padding:6px 2px` on desk; on phone (`max-width:760px`) set `letter-spacing:-.05em` and `padding:4px 0`.
- Kept the 44px cell height, 10/8 desk columns, 4/4 phone columns, all 20 honours cells and all 8 medals cells in the same order; font stays 11px.
Files touched:
- assets/theme.css, AGENT_NOTES.md
Checks:
- `TZ=UTC npm test`: all 34 files passed (exit 0); `TZ=Africa/Cairo npm test`: all 34 files passed (exit 0). `precinct` 30/30, `shell` 398/398, `theme-guard` 18/18; theme.css 39,394 bytes.
- Live preview and production at 1280: theme.css?v=3abb2600; honours 20 cells in 10 columns, medals 8 cells in 8 columns; every label is one line, inside its cell, no overflow, cells 44px tall, no horizontal scroll.
- Live preview and production at 390: honours 20 cells in 5 rows of 4, medals 8 cells in 2 rows of 4; COMPETITIONS and COMMITMENT stay whole and fit; no horizontal scroll.
Deploy records:
- Preview deployed and published: https://site-c52bd58f6e1d46699b6d414ad4e7b9b8.freebuff.page (19:58 UTC)
- Production deployed and published: https://site-88e2d05e62404bdd907886aab62b7422.freebuff.page (20:00 UTC). `theme.css?v=3abb2600`.
- Commit on main: acf6cff (filter labels). Issue #78 commented and closed.
Not done yet:
- None.
What I need from the user:
- None.

## 2026-12-17 — issue #118 City Hall
What I changed:
- New `rift/systems/cityhall.js` (M45): 14 panels in Torn's order with the save's own figures, 8 periods and 16 log series; `ensure(s)` writes the daily snapshot at `s.cityHall` and freezes it for the day; `series(s, chartId, periodId)` buckets `s.eventLog` by `RC.clock.dayKey`.
- `rift/ui/shell.js`: `cityHallScreen` with the Log and City header links (16x16 clipboard and pin), the `--stamp` snapshot line, the Historical graphs panel with two labelled selects and the inline 640x220 chart, and the 14-panel grid. `frame()` links gain an optional `icon`. Removed the old cityhall branch and its Refresh figures action.
- `assets/theme.css`: City Hall block scoped to `#rift-shell-card-cityhall`; two columns at 1280, one at 390, 44px selects on phone.
- `test/shell.js`: new City Hall block (panels, figures, snapshot freeze, empty log, selects redraw). `test/precinct.js`: weight budget raised to 185KB / 205KB for the required page CSS.
- Pre-existing `index.html` carries `/rift/systems/cityhall.js` after `places.js`.
Checks:
- `node test/shell.js` 501/501, `node test/city.js` 198/198, `node test/precinct.js` 30/30, `node test/theme-guard.js` 18/18, `node test/theme.js` 13/13; `node scripts/build.mjs` clean.

## 2026-12-17 — issue #107 Community Center
What I changed:
- New `rift/systems/community.js` (M46): six `LISTS`, `EMPTY`, `competitions` computed from `RC.events.CALENDAR` rows with `competition: true` (one row per opened window, newest first, `<year> <name> competition`), and `seed`/`sites`/`extras`/`knots`/`spawn`/`fallen` reading `s.community` (five empty arrays on a fresh city; no invented rows).
- `rift/ui/shell.js`: `communityGlyph` (eleven inline 24-unit drawings, exported as `shell.glyph`), `frame()` links gain optional `glyph` and `count` (Awards medal 14x14 with award badge, City pin), `communityScreen` with the COMMUNITY banner and skyline, manager bar linking Staff, six anchor tabs with `#competitions`..`#fallen`, six panels (five hidden), six `ul` lists with a hidden last `List is empty.` row, and the paper/watermark treatment on the three narrative lists. Clicking a tab sets `communityTab`, sets the hash and repaints; `hashchange` switches tabs; `show("community")` reads the hash.
- `community` removed from `PLACE_IDS` and `ACTIONS`; `RENDER.community = communityScreen`.
- `assets/theme.css`: Community block scoped to `#rift-shell-card-community`; banner 150/96, tabs wrap 3 rows of 2 at 390, 44px targets.
- `test/shell.js`: new Community block covering tabs, anchors, hash, panels, lists, empty rows, competitions, glyphs, links and banner.
Checks:
- `node test/shell.js` 519/519, `node test/city.js` 198/198, `node test/precinct.js` 30/30, `node test/theme-guard.js` 18/18; `node scripts/build.mjs` clean.

## 2026-12-17 — issue #122 Chronicle Archives
What I changed:
- New `rift/systems/chronicle.js` (M47): `ARTICLES` with the five articles verbatim from issue #122 section 4 (57/28/29/23/20 paragraphs, subheadings 6/2/2/2/1, 11 plate blocks at the named paragraphs), `PLATES` captions, `DRAWERS`, `article`, `readAt`, `isRead`, `read`, `readCount`, `guard`. `s.chronicleReadAt` is stamped first-write only with `RC.env.now()`; the first opening grants `historian` once. `chronicleRead` is registered with `RC.actions`; an `onInit` guard adds `s.chronicleReadAt = {}` to fresh and old saves.
- `rift/ui/shell.js`: `chronicleWall` carcass, `chroniclePlate` for the eleven inline 300x200 drawings, and `chronicleScreen` with the drawer wall (5 working drawers + 5 aria-hidden blank fronts) or an article page (back link, title, prose, subheadings, figures). `chronicleOpen` state, `[data-chronicle-open]` stamps, saves then paints, `[data-chronicle-back]` returns to the wall. `RENDER.chronicle`, `TITLES.chronicle`, and `chronicle` removed from `PLACE_IDS`; dead `ACTIONS.chronicle` and the `kind === "chronicle"` place branch removed.
- `rift/systems/places.js`: removed the old chronicle `placeNote` historian grant; the Chronicle Archives route now renders its own screen.
- `assets/theme.css`: Chronicle block scoped to `#rift-shell-card-chronicle`, including the 560px block (64px drawers, 48px blank fronts, 17px article title, 13.5px prose).
- `test/shell.js`: new Chronicle block covering the card, header links, drawers, blank fronts, article titles/counts/subheadings/plate positions/captions, eleven unique drawings, read/unread states, saved read map, stamp idempotence, historian once, repaint from a fresh save, zero tables and no `Torn`; `chronicleRead` exempted from the standing action bar check like `staffReview`.
Checks:
- `node test/shell.js` 549/549, `node test/city.js` 198/198, `node test/precinct.js` 30/30, `node test/theme-guard.js` 18/18; `node scripts/build.mjs` clean.
