# Page: Items

Status: `measured` at 1280 on 20 Dec 2026. Self-contained. Item data and values are in
`docs/torn/systems/items.md`; this file is the page.

## 1. Address and entry

- Sidebar item: Items. Address: `/item.php` `[measured]`.

## 2. Header

Heading "Items", with two controls on the right: "Ammo" and "Trades", and a Tutorial control
`[measured]`.

## 3. The loadout block

Above the list, a "Loadout #1" block with a Melee slot, measured holding the account's equipped
melee weapon `[measured]`. The page's own copy states the four weapon classes a player can hold
at once: Primary (a rifle or big gun), Secondary (a pistol, smaller gun or specialist launcher),
Melee (hand to hand) and Temporary (throwable or utility) `[measured]`.

## 4. The list

- The list is headed "Your items - All", where "All" is the current filter `[measured]`.
- Under it, a "Load more All items" control pages the list `[measured]`.
- Each item is a card, not a table row: the item's name, then `xN` when there is more than one
  (measured as "Hammer x4", "Cell Phone x3"), then the action menu `[measured]`.
- Weapons show two numbers on the card, measured as 19.95 and 56.51 on the Hammer and 14.38 and
  56.36 on the Slingshot `[measured]`. What the two numbers mean is a gap.
- Armour and wearables offer "Equip this Item"; an equipped item offers "Unequip this Item"
  `[measured]`.

## 5. The action menu, item by item

The menu is per item and its verbs depend on the item's type `[measured]`:

| verb | seen on |
| --- | --- |
| Equip / Unequip | weapons, armour, wearables |
| Eat | candies and food |
| Drink | alcohol and cans |
| Open | parcels and containers |
| Turn on | the personal computer |
| Sell | items with a resale value, which weapons show and the Hammer does not |
| Send | every item |
| Trash | every item |

Measured verbs across the account's inventory: Unequip, Equip, Eat, Drink, Open, Turn on, Sell,
Send, Trash `[measured]`.

## 6. What the page states about itself

"Here you can view all of the items you own. You can look up information about the items, use
them or send them to people. If one of your items is a weapon or armor, you can equip it by
clicking the relevant icon next to it." `[measured]`

## 7. States

- **Full list**: the account's own inventory, measured `[measured]`.
- **More items than fit**: the "Load more All items" control `[measured]`.
- **Empty inventory**: not reachable on this account `[gap]`.
- **Category filter other than All**: the header shows "All" as a filter, but no control that
  changes it was found in the DOM, and forcing `#/category=Weapons` left the header at "All"
  `[gap]`. So the category structure the page implies could not be measured.

## 8. The sidebar panel this page sits inside

On this page the Information panel reads, in this order: name, then the four bars as
"Energy: 20/100 00:32", "Nerve: 14/17 00:32", "Happy: 100/100 FULL", "Life: 150/150 FULL"
`[measured]`. Each bar carries either a countdown to its next increment or the word FULL.
