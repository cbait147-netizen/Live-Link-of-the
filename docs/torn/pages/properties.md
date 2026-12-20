# Page: Properties

Status: `measured` at 1280 on 20 Dec 2026. The row actions are `wiki-only` for now.

Self-contained. Everything needed to rebuild this screen is in this file.

## 1. Address and entry

- Sidebar item: Properties.
- Address: `/properties.php` `[measured]`.
- This page is server-rendered; it carries no app bundle of its own `[measured]`.

## 2. Page header

A heading reading "All Properties" on the left. On the right, a City link and a Tutorial
button, the same pair as the gym page `[measured]`.

## 3. Top to bottom, as measured

1. The heading row.
2. A tutorial block explaining the page in one paragraph: the player can sell a property on
   the real estate market, lease it out for a price and a length, upgrade and furnish it
   with things like a swimming pool or a better interior, that only the owner living in it
   can customise, that a Shack cannot be upgraded or shared, and that upkeep is charged
   daily and only while the property is in use `[measured]`.
3. A table of the player's properties with five columns, in this order: Owner, Market
   price, Upkeep, Happiness, Staff cost `[measured]`.
4. One row per property. Measured row on the account: Owner 7abaleso, Market price $0,
   Upkeep $0 per day, Happiness 100, Staff cost $0 per day, with the property's name and
   the label "You are living here" `[measured]`.

## 4. Controls

Measured on the page: none beyond the header links, because the account owns only the
starting Shack, which cannot be sold or upgraded `[measured]`.

Expected from the wiki, and to be measured when the account owns a second property:
move in, move out, upgrade and furnish, hire staff, pay upkeep from the property's upkeep
panel, put the property on the market, and lease it out `[wiki Properties]`.

## 5. States

- **Living there**: the row carries "You are living here" `[measured]`.
- **Vacant**: a property the player owns but does not live in, where facilities do not
  apply and the vault is not usable `[wiki Properties]`.
- **Upkeep owed**: unpaid fees accumulate and reduce happiness past a threshold, and block
  moving out until cleared `[wiki Properties]`.
- **Rented**: a leased property, where the vault cannot be accessed `[wiki Properties]`.

## 6. What the build must reproduce

The five-column table with exactly those column meanings, the living-here label, the
upkeep panel per property, and the actions in section 4 once they are measured. The
numbers behind the table are in `docs/torn/systems/properties.md`.
