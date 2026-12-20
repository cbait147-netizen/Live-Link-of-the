# Page: Stock Market

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Address and entry

- Address: `/page.php?sid=stocks`, reached from the City map and from the sidebar once the
  Stock Ticker is owned `[measured]`.
- Gate: the Stock Ticker, 50 points `[wiki]`. Owned on the reference account `[measured]`.

## 2. Page header and text

A heading reading Stock Market, with a City link and a Tutorial control `[measured]`.

The tutorial block explains that money is invested in Torn's corporations under the TCSE,
that each corporation offers a bonus once a certain number of shares is owned, and that the
amount is often hundreds of millions of dollars `[measured]`.

## 3. The list

One row per stock, each carrying, in order: the stock's name, its current price, the 24-hour
change in dollars, the 24-hour change in percent, the amount the player owns, the dividend,
the benefit description, and a status word `[measured]`.

Measured rows on 20 Dec 2026: Torn & Shanghai Banking 1160.09, $1.37, 0.12 percent, $0
owned, no dividend, benefit shown as $50,000,000, Inactive. Mc Smoogle Corp 827.14, $4.59,
0.55 percent, benefit "100 energy", Inactive `[measured]`.

## 4. Controls

- **A stock row** opens the buy and sell panel for that stock `[wiki: the Owned column opens
  a panel]`.
- **Tutorial**: toggles the tutorial text `[measured]`.

## 5. States

- **Inactive**: the benefit is not yet earned `[measured]`.
- **Active**: the holding has met the threshold `[gap: not measurable without buying]`.
- **Blocked while in hospital, jail or travelling** `[wiki]`.

## 6. What the build must reproduce

The row with its eight columns, the Inactive and Active states, and the buy and sell panel.
The numbers are in `docs/torn/systems/stocks.md`.
