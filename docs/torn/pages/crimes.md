# Page: Crimes

Status: `measured` at 1280 on 20 Dec 2026, `js-read`. The 390 layout could not be
measured today and is recorded below with the exact error and in `gaps.md`.

Self-contained. Everything needed to rebuild this page is in this file.

## 1. Address and entry

- Sidebar item: Crimes.
- Address: `/crimes.php`, which lands on `/page.php?sid=crimes#/` `[measured]`.
- The app is a React bundle loaded into the page itself, not into a frame: it renders at
  `.content-wrapper > #react-root > .crimes-app`. A hidden Cloudflare challenge frame is
  also present in the page and is not part of the game `[measured]`.
- Each crime is its own hash route: `#/searchforcash`, `#/bootlegging`, `#/graffiti`,
  `#/shoplifting`, `#/pickpocketing`, `#/cardskimming`, `#/burglary`, `#/hustling`,
  `#/disposal`, `#/cracking`, `#/forgery`, `#/scamming`, `#/arson` `[js]`.

## 2. Page header

A heading with the word Crimes on the left. On the right, two links: one with a list
icon reading Criminal Record, going to `/page.php?sid=crimesRecord`, and one with a pin
icon reading City, going to `/city.php` `[measured]`.

## 3. The hub, at 1280

Measured geometry: the content area starts at x=337 and is 784 px wide. Cards are 188 by
134 px, four to a row with a 10 px gap, and the hub block is 784 by 566 px `[measured]`.

Sixteen slots in four rows of four: thirteen live crime cards and three locked slots at
the end `[measured]`.

A live card contains, in order:

1. A background image for the crime, filling the card.
2. A row of small round badge icons at the top left, up to five, each with a number or a
   glyph. Measured examples: Bootlegging shows 40, Pickpocketing shows 4, Disposal shows
   3, Arson shows 12 `[measured]`. What each badge counts is not stated anywhere in the
   client bundle and is a gap.
3. A small round button at the bottom left holding a question mark `[measured]`.
4. A thin horizontal progress bar across the bottom of the card `[measured]`.
5. The crime name in capitals along the bottom edge, in the page's display font
   `[measured]`.

A locked slot is a flat grey card with a padlock glyph centred and the word LOCKED along
the bottom edge `[measured]`.

The thirteen card names, in order: SEARCH FOR CASH, BOOTLEGGING, GRAFFITI, SHOPLIFTING,
PICKPOCKETING, CARD SKIMMING, BURGLARY, HUSTLING, DISPOSAL, CRACKING, FORGERY, SCAMMING,
ARSON `[measured]`.

## 4. A crime screen, at 1280

Measured geometry: the crime block starts at x=337, y=132 and is 784 px wide by 1004 px
tall. The level bar is 784 by 14 px at y=316. Each subcrime row is 784 by 51 px
`[measured]`.

Top to bottom:

1. A heading with the crime's name, and a Back to Hub link on the right carrying an icon
   `[measured]`.
2. A bordered panel holding the current crime:
   - a title bar with the crime name on the left and the three counters on the right:
     successes, fails and critical fails, each an icon plus a number `[measured, js]`;
   - a banner area with the crime's banner art, a button that toggles a sliding stats
     panel, and two arrow buttons for moving between crimes `[measured]`;
   - the sliding stats panel, closed by default `[measured]`;
   - a level bar: a track with three divider marks, a fill, and one or more level stars
     carrying a number `[measured]`;
   - the list of subcrime rows `[measured]`.
3. A preview of the next crime, shown as a silhouette: its title bar, banner, level bar,
   and rows of silhouetted figures with genre icons, so a locked crime is visible before
   it unlocks `[measured]`.

## 5. A subcrime row

Each row is 51 px tall at 1280 and holds, left to right: the subcrime name, then its
status text where the crime has one, then a strip of seven day letters where the crime
runs on a weekly window, then the action button, then the nerve cost `[measured]`.

The seven day letters are m t w t f s s, with the day the row is open shown lit
`[measured]`.

The button carries the action verb and its nerve cost, for example SEARCH with 2,
SHOPLIFT with 4, PICKPOCKET with 5, SPRAY with 3, FARM with 8, INSTALL with 6, SCOUT with
3, GATHER with 4, DEMO with 2, DISPOSE with the chosen method's cost, DRAFT with 5,
BREACH with 3, INQUIRE with 0 `[measured]`.

When the row cannot be used, the button carries the reason instead, and is disabled:
examples measured today are "You don't have the required item: Metal Detector", "You
don't have the required item: Cemetery Key", "You don't have the required items: Spy
Camera and Card Skimmer", "Requires crime level 75", "Requires crime level 50", "Requires
crime level 60", "Requires crime level 80", "You don't have enough nerve", "You haven't
collected any card details to sell", "There's no audience", "You haven't selected a
disposal method", "Click to select spray paint", "No spray paint selected", "Join a crew
to unlock this area", "Encounter Chase to unlock this area", "Encounter George to unlock
this area" `[measured]`.

## 6. Every crime's rows, as measured today

- **Search for Cash**: six rows, all 2 nerve. Trash, Subway, Junkyard and Cemetery carry
  the day strip; Beach and Cemetery are item-locked; Fountain is level-locked at 75.
  Trash, Junkyard, Beach and Cemetery carry a time-window modifier with a percentage;
  Subway carries a status modifier.
- **Bootlegging**: three rows. Copy DVDs (2), Sell Counterfeit DVDs (5), Set Up Online
  Store (level-locked at 50). Copy DVDs needs Blank DVDs and shows the count unpacked.
- **Graffiti**: seven rows, all 3 nerve, one per district. Each shows a reputation line
  ("Reputation 0 out of 5 stars") and a spray status ("Orange spray selected, 78% left",
  or "No spray paint selected"). Four districts are locked: two by a crew, one by
  Encounter Chase, one by Encounter George.
- **Shoplifting**: eight rows, all 4 nerve, one per shop. Each shows a notoriety line ("No
  notoriety") and a camera and guard status that differs per shop.
- **Pickpocketing**: rows per target, all 5 nerve. Each row shows the target type, build,
  height, weight, current activity and a countdown in seconds.
- **Card Skimming**: two rows today. Install Skimmer (6) needs a Spy Camera and a Card
  Skimmer and a location; Sell Card Details (6) shows a count and refuses when the count
  is zero.
- **Burglary**: one row today, Scout for targets (3), with three target categories to
  choose between: residential, commercial, industrial.
- **Hustling**: Gather an audience (4); then one row per game (Cornhole, Snail Racing,
  Find the Lady, Shell Game) each with a technique count, a DEMO action and a payout
  figure; then Shill (level 60) and Pickpocket (level 80) locked.
- **Disposal**: one row per item held, each with five method buttons (Abandon, Bury, Burn,
  Sink, Dissolve) and a refuse state until a method is chosen.
- **Cracking**: no rows today. The screen shows the Cracking app frame with My Computer,
  a jobs list, Connect, Terminal and Netscan, and the two requirements: a Personal
  Computer or Laptop, and the Introduction to Computing module.
- **Forgery**: a Begin a New Project row, then the current project with its step list
  (Drafting, Printing, Cutting, Lamination) and a DRAFT action.
- **Scamming**: Farm Email Addresses (8) with a count, and Launch a Spam Wave (8) with a
  campaign type.
- **Arson**: one row per target, each with a name, a motive, a damage percentage, a
  required damage condition, the alarm state and a number of flames, then Inquire (0) or
  Breach (3).

## 7. States the page can be in

- **Loading**: grey placeholder bars in place of the banner, the level bar and every row
  `[measured, screenshot 20 Dec 2026]`.
- **Data error**: an orange banner across the top of the content area carrying the raw
  JavaScript error, measured today as: SyntaxError: Unexpected token '<', "<!DOCTYPE "...
  is not valid JSON `[measured at 390]`.
- **Locked crime**: a grey hub card with LOCKED, and on the crime screen a locked row
  whose button carries the reason `[measured]`.
- **Empty counters**: a crime with no attempts yet shows 0 / 0 / 0 `[measured]`.
- **No audience / no items / no method chosen**: the button refuses with its own message
  `[measured]`.

## 8. What the client JavaScript does that the DOM does not show

- The app fetches `page.php?sid=crimesData&step=hub` for the thirteen crime types with
  their level and next-level progress. The request needs the `rfcv` token: the page
  exposes `window.addRFC(url)`, and the same value is in the `rfc_v` cookie `[js,
  measured]`.
- Nerve changes arrive over the site websocket: a sidebar event named updateNerve, and a
  window event named syncRecoveringNerveWithSidebar `[js]`.
- Each counter's tooltip is built as `label: count (percent%)`, with the percent being
  the count over total attempts, and an aria-label of `count label` `[js]`.
- The row list is virtualised, so only the rows in view are in the DOM `[js: virtualList
  and virtualItem classes]`.
- The attempt itself is a server call; the client holds no success formula `[js]`.

## 9. At 390

The mobile shell renders: the compact top bar, the four bars in one row (energy, nerve,
happy, life), the money, points and merits row, and the page header with Criminal Record
and City `[measured, screenshot 20 Dec 2026]`.

The crime app itself does not render at 390 today. It fails with the data error above and
shows no cards and no rows, on two separate loads `[measured]`. So the 390 layout of the
hub and of a crime screen is unmeasured, and is a gap with what it would take.

## 10. What the build must reproduce

The two-level structure: a hub of thirteen cards plus locked slots, and a screen per
crime. The card anatomy in section 3. The crime screen anatomy in section 4, including
the three counters, the level bar with stars, the row list, and the next-crime silhouette
preview. The row anatomy in section 5, with the action verb and the nerve cost on the
button, the day strip where the crime has a weekly window, and a refused button that
carries the reason. The loading and error states in section 7. Nothing from Torn's copy
except the refusal behaviour and the button verbs, which the player reads as mechanics.
