# Torn systems: the index

Every system that has to exist in Rift City, where its numbers will come from, and its
status. A system gets its own file here when it is written. Status words are defined in
`README.md`.

The system list itself comes from two grounded places: the Torn API's own selection
tree, read from the account's key on 20 Dec 2026 (torn 55 selections, user 79, market
11, property 3, racing 8, forum 7, company 5, faction 6), and the live navigation of the
account. Nothing here is recalled from a previous conversation.

| id | system | numbers from | rules from | file | status |
| --- | --- | --- | --- | --- | --- |
| S1 | Clock, timers, daily resets | game | api + wiki | clock.md | api, wiki, measured |
| S2 | Bars: energy, nerve, happy, life | api user/bars | api + wiki | bars.md | api, wiki, measured |
| S3 | Money and bank | api user/money, torn/bank | api + measured | money.md | api, measured |
| S4 | XP, levels, ranks, level gates | api user/profile | wiki + api | levels.md | wiki, api, measured |
| S5 | Battle stats | api user/battlestats, skills | api + wiki | battlestats.md | api, wiki |
| S6 | Items, inventory, equipment, item effects | api torn/items, itemdetails, itembonuses | api + game | items.md | api, measured against our build |
| S7 | NPC shops and prices | api torn/cityshops, item values | api + game | shops.md | api, measured against our build |
| S8 | Crimes and subcrimes | api torn/crimes, subcrimes | api + game + js | crimes.md | api, js-read, measured 1280 |
| S9 | Jail and busting | api user/crimes | wiki + measured | jail.md | measured 1280, wiki for numbers |
| S10 | Hospital, revives, medical | api user/refills, revives | wiki + measured | hospital.md | measured 1280, wiki for numbers |
| S11 | Gym and training | api torn/gyms | api + wiki + js | gym.md | api, js-read, measured 1280 |
| S12 | Properties | api torn/properties, property/property | wiki + measured | properties.md | api, measured 1280 |
| S13 | Education | api torn/education | api + wiki + js | education.md | api, js-read, measured 1280 |
| S14 | Combat, PvP, fight log | api user/attacks, attacksfull, itemmods, itemammo | api + js + measured | combat.md | api, js-read, measured 1280 |
| S15 | Item market, bazaar, auction house | api market/bazaar | measured | markets.md | measured 1280, api for bazaar rankings |
| S16 | Points, points building, points market | api market/pointsmarket | measured + wiki | points.md | measured 1280, api |
| S17 | Stock market and benefits | api torn/stocks | api + measured | stocks.md | api, measured 1280 |
| S18 | Travel | api torn/items shop countries | wiki | travel.md | api + wiki, page gated |
| S19 | Museum | api torn/museum | api + wiki | - | gap: gated behind the History bachelor, no file |
| S20 | Faction, territory, OC | api torn/territory, organisedcrimes | wiki | faction.md | api + wiki, pages gated |
| S21 | Jobs | api user/job, user/jobpoints | wiki + measured | jobs.md | api, measured 1280 |
| S21b | Companies | api company/* (per id) | wiki | companies.md | wiki only, pages gated |
| S22 | Racing | api racing/cars, racing/tracks | wiki + measured gate | racing.md | api + wiki, pages gated |
| S23 | Missions | api user/missions | wiki + measured | missions.md | api, measured 1280 |
| S24 | Merits, honours, medals | api torn/honors, merits, medals, user/merits | api + measured | merits.md | api, measured 1280 |
| S25 | Hall of fame, personal stats, newspaper, chronicle, log | api torn/hof, user/personalstats, torn/stats, headlines | measured + api | records.md | api, measured 1280 (newspaper in depth) |
| S26 | Events and calendar | api torn/calendar, user/calendar | api + measured | events.md | api, measured 1280 |
| S27 | Messages, forums, friends, enemies, targets, trades | api user/messages, torn/forums | measured | social.md | measured 1280 + api |
| S28 | Casino | not needed | not needed | none | excluded |

`crimes.md` is done as the pilot: thirteen crimes, 356 subcrimes with nerve costs, the
unlock rules, the modifier system, the counters and the refusal strings, all sourced.

## Counts already known from the API, 20 Dec 2026

These replace every number recalled from earlier sessions. Where our build disagrees,
our build is the thing that changes.

| what | count | source |
| --- | --- | --- |
| items in the catalogue | 1,516 | api torn/items |
| crimes | 13, in six categories | api torn/crimes |
| bachelor degrees | 12 | api torn/education |
| honours | 532 | api torn/honors |
| stocks | 35 | api torn/stocks |

Two of these disagree with what our build carries today: our game has 1,514 items and
346 honours. The API is the authority, so both are open work, not settled numbers. The
crime count agrees with the API at 13, so the wiki's "twelve crimes" sentence is stale.
