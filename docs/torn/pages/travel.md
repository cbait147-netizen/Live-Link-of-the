# Page: Travel Agency

Status: `gated`. The page has NOT been opened: it unlocks at level 15 and the account is
level 3. This file records only what is known without opening it, and says so line by line.
It must be finished the day the account reaches level 15.

Self-contained.

## 1. What is known

- The gate: level 15 `[wiki Level, wiki Travel]`.
- Where it sits: the Travel Agency is a City Centre place, and its pin is on the city map
  `[measured: the City map's place list includes it]`.
- What it leads to: eleven destinations, each with a General Store, an Arms Dealer and a
  Black Market `[api torn/items, wiki Travel]`.
- What the destination pages must support, because the rules require it: a travel inventory
  with slots, buying and selling at each of the three shop types, and a return flight
  `[wiki Travel]`.

## 2. What is not known, and must not be invented

The layout at 1280 and at 390, the panel order, the button labels, the flight-time display,
the confirmation dialogs, the empty and refused states, and the client JavaScript for the
page. None of these are in this file, because none were measured.

## 3. What to do when the page opens

Open it at 1280 and at 390, record the layout section by section, pull its client bundle and
read it, then fill this file in the same shape as the other page files and remove the
`gated` status.
