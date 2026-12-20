# Travel

Status: `api` `wiki-only`. The Travel Agency page is gated behind level 15 and has NOT been
opened. Nothing in this file describes that page's layout. Every line carries its source,
and every wiki line is marked so it can be confirmed or corrected the day the account
reaches level 15.

Self-contained.

## 1. What the system is

Leaving Torn for another country, buying what is cheap there, and bringing it home to sell.
Travel is the source of the import economy: plushies, flowers and artifacts that the museum
turns into points, plus weapons, drugs and goods that are cheaper abroad.

## 2. The gate and the rules

- Travel unlocks at level 15 `[wiki Level, wiki Travel]`.
- Everything carried abroad uses a travel slot, weapons and armour included; worn clothing
  does not count `[wiki Travel]`.
- While travelling, the player can only reach their travel inventory, and can use, sell,
  send or trash what they took `[wiki Travel]`.
- A travelling player cannot be attacked, and there is a 15 second grace period on arrival
  `[wiki Travel]`.
- Players in the same country can attack each other unless the target has been inactive for
  168 hours `[wiki Travel]`.
- Flight times carry a 3 percent variance `[wiki Travel]`.
- Shops abroad buy back what they sell at 75 percent of the shop price, except black market
  goods, which buy back at their current price; up to 100 of each weapon and armour item can
  be sold per trip `[wiki Travel]`.
- An airstrip property shortens flight time to 70 percent of standard `[wiki Travel]`.
- A player in a 10-star Theater company hides their travel destination from their profile
  `[wiki Travel]`.
- A Detective Agency watchlist special can extend another player's flight time
  `[wiki Travel]`.

## 3. The eleven destinations, from the API

Derived from the item catalogue's own shop list, which names a country for every shop that
sells an item `[api torn/items, 20 Dec 2026]`. Each destination has the same three shop
types: a General Store, an Arms Dealer and a Black Market.

| destination | general store items | arms dealer items | black market items |
| --- | --- | --- | --- |
| Argentina | 5 | 5 | 5 |
| Canada | 8 | 5 | 9 |
| Cayman Islands | 10 | 5 | 3 |
| China | 6 | 10 | 6 |
| Hawaii | 6 | 4 | 7 |
| Japan | 11 | 9 | 7 |
| Mexico | 10 | 21 | 5 |
| South Africa | 4 | 10 | 8 |
| Switzerland | 5 | 4 | 5 |
| UAE | 7 | 4 | 5 |
| United Kingdom | 10 | 9 | 6 |

Eleven destinations agrees with the wiki's own patch note, which speaks of "all 11 travel
destinations" `[wiki Travel]`.

## 4. Where the wiki and the API could disagree

- **Destination count.** The API's shop data gives 11. The wiki's older prose and some
  player guides speak of more destinations historically. I would trust the API, because it
  is the live catalogue and the wiki's own recent patch note matches it.
- **What each shop stocks.** The API gives the item list and the price per shop. The wiki
  gives the shop types and the buy-back rule. They do not conflict; the API is the list, the
  wiki is the rule.

## 5. Rift City notes

Our build has travel with foreign shops and a travel inventory. What this file adds: the
eleven destinations as the catalogue defines them, the per-destination shop inventory
counts, the 75 percent buy-back rule with its black market exception, and the travel slot
rule that weapons now consume.

Travel is step 13 in the build order because it needs level 15 from the systems before it,
and the museum depends on the items it brings back.

## 6. Open questions

- Flight times per destination.
- Travel item capacity per destination, and the tourism day mechanic.
- The Travel Agency page's layout, which cannot be described until the account reaches
  level 15.

All three are lines in `gaps.md`.
