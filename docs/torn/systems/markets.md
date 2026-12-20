# Item market and bazaar

Status: `measured` (1280) `api` for the bazaar directory.

Self-contained. Everything needed to rebuild player trading is in this file.

## 1. What the systems are

Two ways a player sells to another player.

- **Item market**: a shared exchange. Every listing is anonymous and the market shows, per
  item, a price and a count. Anyone can buy; the item market has no level requirement at
  all, and a level 1 player can trade as long as they are in Torn `[wiki Item Market]`.
- **Bazaar**: a player's own shop front, bought for 250 points, with a name and its own
  stock `[wiki Bazaar]`. The bazaar directory ranks shops by several measures.

Both sit on top of the item catalogue and the player's inventory, which is why they come
after items in the build order.

## 2. The item market, measured

The page carries a header with four controls: Add Listings, View Your Listings, City and
Bazaar Directory, plus a My Bazaar entry `[measured]`.

The sort control measured today offers Most Popular `[measured]`.

The categories are grouped in three blocks `[measured]`:

| group | categories |
| --- | --- |
| Equipment | Melee, Primary, Secondary, Temporary, Armor |
| Useful supplies | Medical, Drugs, Energy Drinks, Alcohol, Candy, Boosters, Enhancers, Special, Tools, Materials, Supply Packs |
| General shopping | Clothing, Jewelry, Flowers, Plushies, Cars, Artifacts, Collectibles, Miscellaneous |

Each row in the list is an item with a price and a count in parentheses, for example "Box
of Tissues $400 (143,285)", "MP3 Player $418 (132,975)", "Gasoline $680 (524,479)"
`[measured]`. What that count measures is a gap.

## 3. The bazaar directory, from the API

The directory ranks bazaars eight ways, ten per ranking `[api market/bazaar]`:

| ranking | metric it sorts by | top entry today |
| --- | --- | --- |
| busiest | weekly customers | Cheap Xanax Bulk E, 5,199 |
| most popular | total favourites | Clearance Sale!!, 6,985 |
| trending | recent favourites | Groonya CANS&XANS, 134 |
| top grossing | weekly income | Dede buy caches up to 99%, 216,141,101,885 |
| bulk | bulk sales | Xan.Can.Pack.FHC.DVD, 442 |
| advanced item | advanced item sales | The DogRoll - RW Armor, 45 |
| bargain | bargain sales | Cheap Xanax Bulk E, 6,469 |
| dollar sale | dollar sales | $1 Starter shop, 1,665, closed |

Each entry carries the bazaar's id, its name, whether it is open, and the metric for that
ranking `[api]`.

## 4. The rules

- A bazaar costs 250 points `[wiki Bazaar, measured on the Points Building]`.
- The item market has no level gate `[wiki Item Market]`.
- Listings are the seller's own: a bazaar's stock is the owner's items, and the item market
  shows anonymous listings `[wiki]`.
- Selling a bazaar item pays the owner and moves the item out of their inventory; the exact
  fee structure is a gap.

## 5. Rift City notes

Our build has an item market and a bazaar with our own listing model. What this file adds:
the category tree as Torn groups it, the eight bazaar rankings with their metrics, and the
rule that the item market has no level gate at all.

Markets are step 12 in the build order, after items, prices and points.

## 6. Open questions

- What the count in parentheses on an item market row measures.
- The fee structure on item market sales and bazaar sales.
- The auction house rules (level 5), which belong with this system.

All three are lines in `gaps.md`.
