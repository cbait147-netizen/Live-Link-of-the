# The theme

One palette, four skins. Every surface this theme paints reads a token in
`assets/theme.css` instead of carrying a hex of its own. The sheet is loaded
after the app bundle in `index.html`, so it wins the cascade without touching
the minified files; the minified sheet keeps the literal values it shipped with
for the parts the theme does not repaint.

## Tokens

| token | sunset | meaning |
| --- | --- | --- |
| `--bg` | `#0b0713` | page floor |
| `--bg-2` | `#0f0b1b` | raised floor |
| `--panel`, `--panel-2`, `--panel-3` | `#15122a`, `#1a1732`, `#1f1b3a` | cards and boxes |
| `--line`, `--line-soft` | `#2b2547`, `#1e1a35` | borders |
| `--text`, `--muted` | `#efecf4`, `#9d95b3` | copy and quiet copy |
| `--accent`, `--accent-2`, `--accent-3` | `#ff6b2c`, `#ffb347`, `#ec4899` | the sunset axis |
| `--good`, `--bad`, `--gold` | `#46d17f`, `#ff5f5f`, `#f2c14e` | state colours |
| `--tabs-bg`, `--tabs-ink` | `#160e1f`, `#a293b4` | an unselected tab |
| `--tabs-on-bg`, `--tabs-on-edge`, `--tabs-on-ink` | the accent gradient | the selected tab |
| `--motion` | `140ms` | state change |

The surface tokens (`--body-bg`, `--topbar-bg`, `--panel-grad`, `--hero-bg`,
`--primary-bg` and the rest) hold complete gradients, so a palette can change
the glow as well as the flat colour.

## The four palettes

| skin | where | axis |
| --- | --- | --- |
| Sunset Heist | default, no `data-theme` | orange, amber, pink |
| Neon Rift | `data-theme="neon"` | cyan, violet |
| Mint Money | `data-theme="mint"` | mint, gold |
| Arcade Punch | `data-theme="arcade"` | crimson, gold, violet |

The switcher sits in the sidebar foot (`.sb-theme`) and writes the choice to
`localStorage["rift.theme"]` and to `<html data-theme>`. `?theme=neon` also
works, which is how a link can open a skin. `heist` removes the attribute.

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

- `npm test` runs `test/theme.js` (the title band and icons) and
  `test/theme-guard.js` (the palette, the tab rows, the focus ring, motion).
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
