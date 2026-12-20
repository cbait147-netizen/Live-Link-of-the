# Items

Status: `api` `measured against our own build`.

Self-contained. Everything needed to rebuild the item catalogue is in this file.

## 1. What the catalogue is

Torn's complete item list: 1,516 items on 20 Dec 2026 `[api torn/items]`. Everything in
the game that can be held is one of these rows: weapons, armour, medical items, drugs,
boosters, books, cars, flowers, plushies, artifacts, enhancers, supply packs, clothing,
collectibles, tools, materials, jewellery, candy, alcohol, energy drinks and specials.

## 2. The row schema

Every item carries these fields `[api torn/items]`:

| field | meaning |
| --- | --- |
| id | the item's id, stable, used by every other endpoint |
| name | the item's name |
| description | flavour text |
| effect | the mechanical effect, or null. This is the field that matters for the build |
| requirement | what is needed to use it, or null |
| image | the item's image URL |
| type | one of the 23 types below |
| sub_type | a second level, for weapons and armour |
| is_masked | whether the item is hidden from the catalogue view |
| is_tradable | whether it can be traded |
| is_found_in_city | whether it can be found in the city |
| value | the price block, below |
| circulation | how many exist in the game |
| details | the combat block, below |

The value block holds: the vendor that sells it, a list of shops with a buy price and a
sell price each, the item's own buy price, its own sell price, and a market price
`[api]`.

The details block holds, for weapons and armour: category, stealth level, base stats
(damage, accuracy, armour), ammo type, and a list of mods `[api]`.

## 3. The catalogue by type

| type | count |
| --- | --- |
| Collectible | 288 |
| Clothing | 237 |
| Other | 197 |
| Weapon | 185 |
| Armor | 79 |
| Tool | 76 |
| Material | 70 |
| Car | 50 |
| Book | 44 |
| Special | 40 |
| Supply Pack | 40 |
| Enhancer | 34 |
| Artifact | 21 |
| Flower | 20 |
| Booster | 20 |
| Candy | 19 |
| Medical | 19 |
| Jewelry | 18 |
| Alcohol | 15 |
| Plushie | 13 |
| Drug | 11 |
| Unused | 11 |
| Energy Drink | 9 |

Of the 1,516: 1,405 are tradable, 302 are found in the city, and 410 carry a non-null
effect `[api]`.

## 4. What our build already has, and the exact delta

Our build carries the catalogue in `rift/systems/torn-data.js`, generated from the same
endpoint, in the same schema, with each row keeping its source URL in a comment.

Compared id by id against the API on 20 Dec 2026:

- Our build has 1,514 rows; the API has 1,516.
- Exactly two are missing, and they are both clothing with no vendor price:
  - id 1570, Robin Mask '26
  - id 1571, Angel Halo
- No row we hold has a price the API does not, and no row we hold disagrees with the API
  on a price. Where Torn has no vendor price we store 0 and Torn stores null, which is a
  representation difference, not a disagreement.
- Our build does not carry Torn's `market_price`. Our market prices are our own model by
  design, so this is a deliberate difference, not a defect.

## 5. The mechanics that live in this data

- **Effects.** 410 items carry an effect string. Some are pure mechanics ("Gain a bonus of
  10% to medical item effectiveness") and some are flavour; the effect field is where the
  build must read, not the description.
- **Enhancers.** Each crime names one enhancer item in the API, for example Glasses for
  Search for Cash and Paint Mask for Graffiti `[api torn/crimes]`. The enhancer's effect
  on the crime is a gap.
- **Requirements.** The requirement field states what is needed to use the item, which is
  where item gating belongs.
- **Combat stats.** Weapons and armour carry damage, accuracy and armour, plus stealth,
  which the fight screen reads `[api details]`.
- **Ammo and mods.** Weapons carry an ammo type and a mod list, which the weapon-mod
  system reads `[api details]`.

## 6. Rift City notes

The item catalogue is step 2 of the build order, before crimes, combat, medical, travel
and the museum, because all of them read it. Our build is two rows short and otherwise
matches the API, so the item package is a small correction plus the effects work, not a
rebuild.

## 7. Open questions

- What each enhancer item does to its crime.
- Which of the 410 effects are mechanical and which are flavour, item by item.
- Whether the requirement field is enforced by the item, the page, or both.

All three are lines in `gaps.md`.
