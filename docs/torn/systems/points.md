# Points

Status: `measured` (1280) `api` for the live market.

Self-contained. Everything needed to rebuild points is in this file.

## 1. What the system is

A second currency, bought with real money through donation or with game cash on the points
market, and spent on the unlocks and refills that cannot be bought with cash. Points are
the gate in front of the stock ticker, the racing licence, the bazaar, target capacity and
the merit reset.

## 2. The Points Building, with every price measured

From the page on 20 Dec 2026 `[measured]`:

| item | price in points | notes |
| --- | --- | --- |
| Refill Energy Bar | 30 | once a day |
| Refill Nerve Bar | 30 | once a day |
| Refill Casino Tokens | 30 | casino is excluded from our build |
| Friend Capacity | 50 | |
| Enemy Capacity | 50 | |
| Target Capacity | 50 | |
| Loadout Capacity | 50 | |
| One Merit | 300 | |
| Reset Merits | 500 | rises with each reset, up to 5,000 `[wiki Merits]` |
| Stock Ticker | 50 | shows OWNED on this account |
| Racing License | 50 | |
| Display Case | 100 | |
| Bazaar | 250 | |
| Big Al's Bunker | 2,500 | |
| Hairstyles | 50 | an unlock, not a purchase |
| Backdrops | 100 | an unlock, not a purchase |

Below those, the page carries level-locked entries at level 5, 10, 15, 20, 25, 30, 35, 40,
45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95 and 100, each shown as Locked until the level is
reached `[measured]`. What each of those unlocks is a gap.

The page states plainly that the most popular upgrade is the energy refill, that it fills
the bar to the maximum, and that it can be used once a day `[measured]`.

## 3. Where points come from

- Donating to the game `[measured: the page's own text]`.
- The points market, buying from other players `[measured: same text]`.
- The museum, exchanging plushie, flower and artifact sets for 10 to 500 points each, which
  needs the History bachelor `[wiki Museum, wiki Points]`.
- Events and prizes `[wiki Points]`.

## 4. The points market, measured

The market is a listing board: each listing carries a seller, a quantity and a price each,
and a total `[measured, api market/pointsmarket]`. On 20 Dec 2026 there were 25 listings,
the cheapest at $33,359 each for a lot of 50 `[api]`.

The page's own rules, measured: a listing can be created from the page, the maximum price
each is $100,000, and the page shows the player's own available points next to the form
`[measured]`. The page also carries a price history chart with the average sell value over
the last month, 3 months, 6 months, 1 year, 3 years and all time `[measured]`.

## 5. Rift City notes

Our build has points and a points market. This file adds the full price list from the
building, which is the piece our build was guessing at, and the level-locked entries that
our build does not have.

Points is step 11 in the build order because four other systems need it before they can be
opened.

## 6. Open questions

- What each level-locked Points Building entry unlocks, at levels 5 to 100.
- Whether the refill prices change with level or donator status.

Both are lines in `gaps.md`.
