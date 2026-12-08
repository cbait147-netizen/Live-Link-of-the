# The theme

One palette, four skins. Every surface this theme paints reads a token in
`assets/theme.css` instead of carrying a hex of its own. The sheet is loaded
after the app bundle in `index.html`, so it wins the cascade without touching
the minified files; the minified sheet keeps the literal values it shipped with
for the parts the theme does not repaint.

## Tokens

| token | precinct file | meaning |
| --- | --- | --- |
| `--bg` | `#0a0908` | the desk the sheets lie on |
| `--bg-2` | `#0f0d0b` | a raised edge of the desk |
| `--panel`, `--panel-2`, `--panel-3` | `#ece4d3`, `#e3d9c4`, `#d8ccb2` | sheets, shaded sheets, boxed fields |
| `--line`, `--line-soft` | `#1a1714`, `#cdc1a8` | ink rules and the paper's own fold |
| `--text`, `--muted` | `#ece4d3`, `#6b6355` | copy on the desk, quiet copy on paper |
| `--accent`, `--accent-2`, `--accent-3` | `#a3201c`, `#8a6a22`, `#2c4a37` | stamp red, ochre, ledger green |
| `--good`, `--bad`, `--gold` | `#2c4a37`, `#a3201c`, `#8a6a22` | state colours |
| `--paper`, `--ink`, `--stamp`, `--ledger`, `--ochre` | the same values, named for what they are | the skin's own names |
| `--tabs-bg`, `--tabs-ink` | `#160e1f`, `#a293b4` | an unselected tab |
| `--tabs-on-bg`, `--tabs-on-edge`, `--tabs-on-ink` | the accent gradient | the selected tab |
| `--motion` | `140ms` | state change |

The surface tokens (`--body-bg`, `--topbar-bg`, `--panel-grad`, `--hero-bg`,
`--primary-bg` and the rest) hold complete gradients, so a palette can change
the glow as well as the flat colour.

## The four palettes

| skin | where | axis |
| --- | --- | --- |
| Precinct File | default, no `data-theme` (label `Record`) | paper, ink, stamp red |
| Neon Rift | `data-theme="neon"` | cyan, violet |
| Mint Money | `data-theme="mint"` | mint, gold |
| Arcade Punch | `data-theme="arcade"` | crimson, gold, violet |

The switcher sits in the sidebar foot (`.sb-theme`) and writes the choice to
`localStorage["rift.theme"]` and to `<html data-theme>`. `?theme=neon` also
works, which is how a link can open a skin. `heist` removes the attribute.

## The Precinct File

The default skin, and the only one that is more than a token swap: the three
palettes above still override nothing but tokens, while the precinct file also
puts things on the sheet.

- Type. `assets/fonts/` holds Archivo 800 (labels, 34,928 B) and Courier Prime
  400 and 700 (entries, 18,640 and 19,348 B), all woff2, latin subset, self
  hosted so the page makes no request to Google. `--font-form` and
  `--font-entry` name them.
- The file. The decoration lives at the end of `shim.js` in an IIFE: it inserts
  the mugshot plate, the `SUBJECT OF RECORD` kicker, the `ACTIVE` stamp, the
  ledger line and the faint map behind the vitals card, and it does all of that
  by reading the app's own state so every figure stays the app's figure. Every
  insert is guarded by a marker attribute, so a repaint never doubles it.
- Motion. `rf-land`, `rf-fill`, `rf-slam`, `rf-ring`, `rf-bleed`, `rf-busted`
  and `rf-turn` are transform, opacity and colour only, and the whole set is
  turned off under `prefers-reduced-motion`. The page turn is on a change of
  screen, not on a tab switch inside a screen.
- Images, all compressed and each credited where it came from:
  `assets/precinct/mugshot.jpg` (16,601 B) Swedish police photograph of John
  Filip Nordlund, public domain, Polismuseet via Wikimedia Commons;
  `assets/precinct/street.jpg` (17,180 B) Jackson Street, Seattle, 1950, Seattle
  Municipal Archives, CC BY 2.0; `assets/precinct/map.jpg` (24,280 B) Plan of the
  City of Cologne, 1800, John Stockdale, public domain. All three were fetched
  through `Special:FilePath?width=N`, which is the only resize endpoint Commons
  serves to a plain request.
- Weight, measured on the live page at 390x844: the whole skin on Home is
  119 KB of compressed transfer (theme.css 8 KB, three fonts 71 KB, mugshot
  16 KB, map 24 KB), against the 150 KB budget. The full page including the
  app's own CSS is 127 KB of CSS and images; the app's JavaScript is separate
  and unchanged at 454 KB.
- Tap targets are 44px, and no text a player has to read is under 11px. Small
  type below that is texture only: the grain, the plate's border, the stamp's
  ring.
- Direction. Labels sit above their values, so a right-to-left switch mirrors
  the plate and the stamp through one `[dir="rtl"]` rule each instead of a
  second copy of the sheet.

## Tab rows

Every shim page's tab row is a row of `.btn` with no variant class, so the
browser's own grey button used to show through. `theme.css` names all four rows
(`#rift-armory`, `#rift-bank`, `#rift-prop`, `#rift-industry`), and
`test/theme-guard.js` fails if any rule in `shim.js` forgets a background.
Adding a fifth shim page means adding its id to both the sheet and the guard.

## Adding a palette

1. Copy a `html[data-theme="..."]` block in `theme.css` and change the tokens.
2. Add the name to `NAMES` and its label to `LABELS` in the theme block at the
   end of `shim.js`.
3. Run `npm test`, then look at the pages below.

## Checks

- `npm test` runs `test/theme.js` (the title band and icons),
  `test/theme-guard.js` (the palette, the tab rows, the focus ring, motion) and
  `test/precinct.js` (the plate, the fields, the stamp, the ledger, the map, the
  surveillance frame, the arrest treatment, the type floor, the 44px taps, the
  RTL rules and the shipped weight).
- `npm run shots` walks every skin, six pages and both widths and writes the
  pictures to `artifacts/shots/`. It needs Playwright, which is not a project
  dependency: `npm i -D playwright && npx playwright install chromium`.
- `npm run build` rebuilds `dist/`, ships `shim.min.js` (940 KB to 665 KB,
  about 62 ms to 19 ms to parse and run in jsdom) and stamps every local
  asset with its own content hash. No version number is bumped by hand.
- Before a deploy, look at these pages at 390px and 1280px: Home, Items,
  Marketplace, Bank, Industry, Armory. The tab row must read as a dark pill in
  all four skins, and the selected tab must keep the accent.

## Screenshots

`docs/img/` holds the sunset pass: `sunset-mobile-home.png`,
`sunset-mobile-panels.png`, `sunset-desktop-home.png`,
`sunset-desktop-industry.png` and the fixed Industry tabs,
`industry-tabs-companies.png`, `industry-tabs-sectors.png`,
`industry-tabs-desk.png`.

Most of `artifacts/` is tracked in this repository and was left alone. The
untracked working files (raw Commons downloads, cut-outs and iteration
screenshots, about 470 MB) were deleted: the pictures the game actually ships
live in `assets/items/`, and the curated screenshots above live in `docs/img/`.
The raw material was only Commons photography, not project data.

## Item photographs

The 135 items that already had a product shot keep theirs. The 37 below had none
and fell back to an emoji; each now draws a photograph from `assets/items/`, cut
to 256 square, given the same 12% cream wash and faded into the paper at its
edges. The other 12 are CC0 or public domain and need no credit.

| file | item | licence | credit |
| --- | --- | --- | --- |
| `knife.png` | Switchblade | CC BY-SA 2.0 | Joe Haupt from USA, Wikimedia Commons |
| `pistol.png` | Glock 17 | CC BY 2.0 | Askild Antonsen, Wikimedia Commons |
| `smg.png` | MP5 | CC BY-SA 4.0 | Domenjod, Wikimedia Commons |
| `chainsaw.png` | Chainsaw | CC BY-SA 3.0 | Flominator, Wikimedia Commons |
| `vest.png` | Kevlar Vest | CC BY-SA 3.0 | Nockson, Wikimedia Commons |
| `riot.png` | Riot Gear | CC BY-SA 2.0 | Tony Webster, Wikimedia Commons |
| `sfak.png` | Small First Aid Kit | CC BY-SA 3.0 | Owain Davies, Wikimedia Commons |
| `fak.png` | First Aid Kit | CC BY-SA 4.0 | KingaNBM, Wikimedia Commons |
| `morphine.png` | Morphine | CC BY-SA 4.0 | DanielTahar, Wikimedia Commons |
| `blood.png` | Blood Bag | CC BY-SA 4.0 | Ian Furst / Doc James, Wikimedia Commons |
| `beer.png` | Beer | CC BY 2.0 | Nenad Stojkovic, Wikimedia Commons |
| `weed.png` | Cannabis | CC BY-SA 4.0 | Plantlady223, Wikimedia Commons |
| `speed.png` | Amphetamine | CC BY-SA 4.0 | DMTrott, Wikimedia Commons |
| `edrink.png` | Energy Drink | CC BY-SA 4.0 | Junyu-K, Wikimedia Commons |
| `smoke-grenade.png` | Smoke Grenade | CC BY-SA 4.0 | KingaNBM, Wikimedia Commons |
| `fhc.png` | Feathery Hotel Coupon | CC BY-SA 4.0 | Solomon203, Wikimedia Commons, https://commons.wikimedia.org/wiki/File:Hotel_Cozzi_The_Lounge_coupon_from_Cathay_United_Bank_ATM_20151212.jpg |
| `uk_plush.png` | Union Jack Plushie | CC BY-SA 4.0 | Jacek Halicki, Wikimedia Commons |
| `uk_watch.png` | Pocket Watch | CC BY-SA 4.0 | LGLou, Wikimedia Commons |
| `mx_bracelet.png` | Silver Bracelet | CC BY-SA 4.0 | Earthsphere, Wikimedia Commons |
| `jp_neon.png` | Neon Sign | CC BY 2.0 | Felix Burton, Wikimedia Commons |
| `za_diamond.png` | Rough Diamond | CC BY-SA 3.0 | Robert M. Lavinsky, Wikimedia Commons |
| `mx_sombrero.png` | Charro Sombrero | CC BY-SA 4.0 | لا روسا, Wikimedia Commons |
| `jp_lacquer.png` | Lacquer Box | CC BY-SA 4.0 | Khalili Collections, Wikimedia Commons |
| `za_beads.png` | Trade Beads | CC BY 4.0 | Auckland Museum, Wikimedia Commons |
| `za_wine.png` | Pinotage Crate | CC BY-SA 2.0 | Anna and Michal, Brussels, Wikimedia Commons, https://commons.wikimedia.org/wiki/File:2008_Simonsig_Stellenbosch_Pinotage_Redhill_from_South_Africa_(5027222064).jpg |
| `ca_moose.png` | Canadian Moose | Public domain | Kickstart70, Wikimedia Commons, https://commons.wikimedia.org/wiki/File:Moose_standing.jpg |
| `jp_sword.png` | Japanese Sword | CC0 1.0 | Лапоть, Tula State Museum of Weapons, Wikimedia Commons, https://commons.wikimedia.org/wiki/File:Katana_1_-_Tula_State_Museum_of_Weapons.jpg |
| `ch_watch.png` | Chronograph | CC BY-SA 2.0 | Shane Lin, Wikimedia Commons |

Notes on the set. `fhc` shipped a British Museum admission-ticket scan in an
earlier build. The British Museum publishes that scan under CC BY-NC-SA: the NC
clause forbids the commercial use this game may see, so the file was replaced
with a hotel coupon photograph released CC BY-SA 4.0, and the credit above is the
one that applies. `za_wine` was planned from a Museums Victoria record, but that
host answers 403 to this machine for both the page and the image, so the row is
filled from a Commons photograph of the same wine and licence family; the credit
and the URL above are the ones that apply. `za_beads` carried no author on its
row, so the Auckland Museum attribution was read off the Commons record.

Every Commons record behind these files was re-checked through the API: 37 item
sources, each CC0, public domain, CC BY or CC BY-SA, none with an NC or ND
clause. `ca_moose` and `jp_sword` used to rest on Rawpixel's own page rather than
a licence record that can be checked independently, so issue #25 replaced both:
the moose is a public-domain photograph by Kickstart70 and the sword is a CC0
photograph of a katana in the Tula State Museum of Weapons. The per-file table
with the licence string Commons publishes, the source page and the verification
result is `docs/licences.md`, generated by `tools/licence-table.py`.

One correction to the #22 sweep comment: it lists the replacement `fhc` coupon
under CC BY-SA 2.0. Wikimedia Commons publishes that file as CC BY-SA 4.0, the
row above credits 4.0, and 4.0 is the licence that applies. The 2.0 in the sweep
line was an error.

## NOTICE

### Human body mesh

- Source page: https://commons.wikimedia.org/wiki/File:Body_male_realistic_by_Dan_Ulrich_(CC0).stl
- Licence: CC0 1.0 public domain (https://creativecommons.org/publicdomain/zero/1.0/)
- Credit line: "Human body mesh: Blender Studio, Human Base Meshes (CC0 1.0 public domain)"

The body render is shipped as `assets/precinct/body.webp`, drawn by
`src/figure.js` in its 200x400 SVG space rather than shipping the STL. The
render carries the same CC0 1.0 public domain dedication.
