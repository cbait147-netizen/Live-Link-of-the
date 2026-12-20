# Properties

Status: `api` `measured` (1280) `wiki-only` for the upgrade tables.

Self-contained. Everything needed to rebuild properties is in this file.

## 1. What the system is

The player's home. Its whole purpose is to raise the maximum happiness the player can
hold, and happiness is what the gym multiplies gains by. A property also holds a vault,
takes daily upkeep, can be furnished and upgraded, can be leased out or sold, and can be
shared with a spouse.

Every player starts with a Shack, which cannot be sold `[wiki Properties]`.

## 2. The numbers that matter

- 25 properties in the API on 20 Dec 2026 `[api torn/properties]`.
- Each carries a purchase cost, a happiness value, a daily upkeep, a list of possible
  modifications and a list of staff roles `[api]`.
- The API's happiness is the property's base value. The wiki's table gives a higher
  figure for the same property because it counts staff: for example the API gives the
  Trailer 110 and the wiki's with-staff table gives 165 `[api, wiki Properties]`. Both are
  recorded; which one a screen shows has to be measured per screen.
- Upkeep is charged daily, and only while the property is in use, meaning the owner or
  their spouse lives in it `[wiki Properties, measured: the page states "You will only be
  charged upkeep if the property is in use"]`.
- Unpaid fees reduce the property's happiness. The threshold is 10 percent of the
  property's original value without upgrades, and the reduction follows
  `happy_reduction = (upkeep - 0.1 * property_cost) / property_cost * 2.5`
  `[wiki Properties]`.
- Upgrades and staff cost money on top of upkeep. The vault upgrade is not accessible in
  a rented property `[wiki Properties]`.
- Two things discount every home upgrade: the ELT stock benefit and a 10-star Property
  Broker, 10 percent each `[wiki Properties]`.
- Selling goes through the estate agents or the property market, and the property has to
  be vacant first. Unpaid upkeep and staff fees are deducted from the sale price
  `[wiki Properties]`.
- Moving out requires firing all staff and clearing the upkeep balance first
  `[wiki Properties]`.

## 3. The twenty-five properties

From the API on 20 Dec 2026. Modifications and staff are the API's own lists.

| id | property | cost | happy | upkeep | modifications | staff |
| --- | --- | --- | --- | --- | --- | --- |
| id | property | cost | happy | upkeep | modifications | staff |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Trailer | 5000 | 110 | 10 | Sufficient Interior Modification, Superior Interior Modification | - |
| 2 | Apartment | 25000 | 125 | 25 | Sufficient Interior Modification, Superior Interior Modification | - |
| 3 | Semi-Detached House | 75000 | 150 | 70 | Hot Tub, Sauna, Sufficient Interior Modification, Superior Interior Modification | - |
| 4 | Detached House | 300000 | 200 | 150 | Hot Tub, Sauna, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | - |
| 5 | Beach House | 500000 | 300 | 200 | Hot Tub, Sauna, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | - |
| 6 | Chalet | 750000 | 350 | 300 | Hot Tub, Sauna, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | - |
| 7 | Villa | 1250000 | 400 | 350 | Hot Tub, Sauna, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | - |
| 8 | Penthouse | 2000000 | 450 | 450 | Hot Tub, Sauna, Open Bar, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler |
| 9 | Mansion | 3000000 | 500 | 500 | Hot Tub, Sauna, Open Bar, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard |
| 10 | Ranch | 15000000 | 600 | 1000 | Hot Tub, Advanced Shooting Range, Sauna, Open Bar, Small Pool, Medium Pool, Large Pool, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard |
| 11 | Palace | 65000000 | 1000 | 3000 | Hot Tub, Sauna, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard |
| 12 | Castle | 200000000 | 1500 | 10000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 13 | Private Island | 500000000 | 2000 | 100000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Airstrip, Private Yacht, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor, Pilot |
| 14 | Eagle Island | 500000000 | 3500 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Airstrip, Private Yacht, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor, Pilot |
| 15 | Silo X17 | 500000000 | 3000 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Airstrip, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor, Pilot |
| 16 | Drakkar Sea Fort | 500000000 | 4000 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Private Yacht, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 17 | Queen Eleanor | 500000000 | 4500 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 18 | Cerium Temple | 500000000 | 4000 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 19 | Trekant Tower | 500000000 | 4000 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 20 | Iron Fist Hill | 500000000 | 3750 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Airstrip, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor, Pilot |
| 21 | USS Bloodbath | 500000000 | 3500 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 22 | Royal Penthouse | 500000000 | 4000 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |
| 23 | Presidential Bunker | 500000000 | 3500 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Airstrip, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor, Pilot |
| 24 | Maidengrave | 500000000 | 3500 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Airstrip, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor, Pilot |
| 25 | St. Pauls Abbey | 500000000 | 4000 | 250000 | Hot Tub, Advanced Shooting Range, Sauna, Medical Facility, Open Bar, Small Pool, Medium Pool, Large Pool, Small Vault, Medium Vault, Large Vault, Extra Large Vault, Sufficient Interior Modification, Superior Interior Modification | Maid, Butler, Guard, Doctor |

## 4. What the player does with a property

- **Buy** one from the estate agents, or **lease** one from another player. A lease is
  paid upfront, with no daily fee to the landlord, though the tenant still pays staff fees
  `[wiki Properties]`.
- **Move in.** Facilities only work while living there. A spouse can move in too and
  cannot hire staff `[wiki Properties]`.
- **Upgrade** the interior and add facilities, which raise happiness. Upgrades only work
  for the owner living in it, and cannot be applied to a Shack `[wiki Properties,
  measured: the page states this in its tutorial text]`.
- **Hire staff**, which raises happiness further and adds a daily staff cost `[api staff
  lists, wiki]`.
- **Pay upkeep**, from the upkeep panel on each property `[measured: page text]`.
- **Sell** or **lease out**, once vacant `[wiki Properties]`.

## 5. The measured page

The properties page lists the player's own properties in a table with five columns: Owner,
Market price, Upkeep, Happiness, Staff cost. The account's Shack reads: Owner 7abaleso,
Market price $0, Upkeep $0 per day, Happiness 100, Staff cost $0 per day, with the label
"You are living here" `[game 20 Dec 2026]`.

## 6. Rift City notes

Our build has properties, rentals and the estate agents, and our own happy cap rules.
This file is the source for the 25 properties, their costs, their happiness and their
upkeep, and for the rule that happiness is the reason the property exists.

Gym and properties are one unit in the build order: the gym reads happiness, and the
property sets it. The gym side is in `docs/torn/systems/gym.md`.

## 7. Open questions

- Which happiness figure the page shows per property: base, with staff, or fully upgraded.
- The full upgrade catalogue with each upgrade's cost and happiness, per property.
- The staff roles and their per-property happiness contribution.
- Whether the API's 25 properties are all of them, given the wiki's shorter ladder.

All four are lines in `gaps.md`.
