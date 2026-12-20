# Page: Points Building and Points Market

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained. Two pages, one system, so they are recorded together.

## 1. Addresses

- Points Building: `/points.php` `[measured]`.
- Points Market: `/pmarket.php` `[measured]`.

## 2. Points Building

A heading reading Points Building, with a Points Market link, a City link and a Tutorial
control on the right `[measured]`.

Below the heading, one paragraph: this is where points are spent on special upgrades, and
points are earned by donating or bought from the points market, with the energy refill
called out as the most popular upgrade and limited to once a day `[measured]`.

Then a grid of purchase cards, each with its name and its price in points, in the order in
`docs/torn/systems/points.md`. Entries already bought read OWNED. Unlock entries read
UNLOCK. Level-locked entries read Locked and sit under a ladder of level milestones from 5
to 100 `[measured]`.

## 3. Points Market

A heading reading Points Market, with a Points Building link and a City link
`[measured]`.

Then a listing form: a field for how many points to add, a note that the maximum price each
is $100,000, a line stating how many points the player has available, a field for the price
each, and an ADD LISTING button `[measured]`.

Then a price history chart with period tabs: Last month, Last 3 months, Last 6 months, Last
1 year, Last 3 years, All time, drawn against dated points `[measured]`.

Then the listings, each a card carrying the seller's name, the amount, the cost each and
the total price, with an action to buy `[measured]`.

## 4. States

- **No points to sell**: the form is present but the player has none available, stated on
  the page `[measured]`.
- **Price above the cap**: the form refuses above $100,000 each `[measured: the page states
  the cap]`.
- **No listings**: an empty board `[gap]`.

## 5. What the build must reproduce

The purchase grid with the exact prices, the OWNED, UNLOCK and Locked states, the level
ladder, the listing form with its cap, the history chart's periods, and the listing card.
The numbers are in `docs/torn/systems/points.md`.
