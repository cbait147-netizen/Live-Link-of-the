# Page: Item Market and Bazaar Directory

Status: `measured` at 1280 on 20 Dec 2026.

Self-contained.

## 1. Addresses

- Item market: `/page.php?sid=ItemMarket` `[measured]`.
- Bazaar directory: `/page.php?sid=bazaar` `[measured]`.

## 2. Item market, top to bottom

A heading reading Item Market, with four controls on the right: Add Listings, View Your
Listings, City and Bazaar Directory, and a My Bazaar entry `[measured]`.

A sort strip, measured today as Most Popular `[measured]`.

Three category blocks, Equipment, Useful supplies and General shopping, each holding its
sub-categories as listed in `docs/torn/systems/markets.md` `[measured]`.

The listing list, one row per item: the item's name, its price, and a count in parentheses
`[measured]`. Measured rows: Box of Tissues $400 (143,285); MP3 Player $418 (132,975);
Gasoline $680 (524,479); Credit Card $590 (297,769) `[measured]`.

## 3. Bazaar directory

A directory of player shops ranked eight ways, with a tab or section per ranking, each
listing ten shops with their name, whether they are open, and the ranking's own number
`[api, measured as the same page]`.

## 4. Controls

- **Add Listings**: the form that puts items on the market `[measured as a control]`.
- **View Your Listings**: the player's own listings `[measured as a control]`.
- **My Bazaar**: the player's own shop front, which needs the 250-point bazaar `[measured]`.
- **Category**: filters the list `[measured]`.
- **Sort**: changes the order `[measured]`.

## 5. States

- **No listings for an item**: an empty list `[gap]`.
- **No bazaar of your own**: My Bazaar leads to the purchase, which costs 250 points
  `[wiki, measured price]`.

## 6. What the build must reproduce

The three category blocks with their sub-categories, the row of name, price and count, the
four header controls, the sort strip, and the eight bazaar rankings with their metrics.
The rules are in `docs/torn/systems/markets.md`.
