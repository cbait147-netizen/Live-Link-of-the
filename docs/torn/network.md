# The dependency network

What needs what before it can be built. This is the file that decides the order of the
whole rebuild: every system's inputs and outputs, every gate, the cycles that cannot be
sorted in a straight line, and the build order that falls out of them at the end.

Status: first pass, 20 Dec 2026. Every edge below names its source. An edge that could
not be sourced is not written here; it is a line in `gaps.md`. Numbers in the edge notes
are there only as orientation, and each one lives in full in its own system file.

Source tags: `[api]` the Torn API, `[game]` measured on the signed-in account, `[js]`
client JavaScript, `[wiki]` the Torn wiki, `[mohamed]` his own play.

## 1. The nodes

A node is a game system. The id is used in the edge tables below.

| id | system | what it is | where its numbers come from |
| --- | --- | --- | --- |
| S1 | Clock and timers | the shared tick: regeneration, cooldowns, daily resets, event windows | `[game]` `[wiki]` |
| S2 | Bars | energy, nerve, happy, life, and their caps | `[api]` user/bars `[wiki]` |
| S3 | Money | cash on hand, bank, income and sinks | `[api]` user/money `[wiki]` |
| S4 | XP and level | experience, level, rank, and every level unlock | `[api]` user/profile `[wiki]` |
| S5 | Battle stats | strength, speed, defense, dexterity, and total | `[api]` user/battlestats `[wiki]` |
| S6 | Items and inventory | the item catalogue, inventory, equipment, item effects | `[api]` torn/items, itemdetails, itembonuses |
| S7 | NPC shops | city shop counters, buy and sell prices, stock | `[api]` torn/cityshops, item values `[game]` |
| S8 | Crimes | thirteen crimes, subcrimes, nerve cost, CE, CS | `[api]` torn/crimes, subcrimes `[wiki]` |
| S9 | Jail and busting | jail timers, bust, self bust, buy out | `[wiki]` `[api]` user/crimes |
| S10 | Hospital and life | hospital timers, revives, medical items, cooldown | `[api]` user/refills, revives `[wiki]` |
| S11 | Gym and training | thirty-three gyms, four stats, energy per train, gym EXP | `[api]` torn/gyms `[wiki]` |
| S12 | Properties | owned property, base happy, upkeep, upgrades, vault | `[api]` torn/properties, property/* `[wiki]` |
| S13 | Education | twelve bachelors, courses, cost, time, prerequisites, perks | `[api]` torn/education `[wiki]` |
| S14 | Combat and PvP | attacks, mugs, hospitalising, fight log, XP from fighting | `[api]` user/attacks, attacksfull `[wiki]` |
| S15 | Item market and bazaar | player selling: item market, bazaars, auctions | `[api]` market/* `[wiki]` |
| S16 | Points | the second currency, points building, points market | `[api]` market/pointsmarket `[wiki]` |
| S17 | Stock market | thirty-five stocks, benefit blocks, dividends | `[api]` torn/stocks `[wiki]` |
| S18 | Travel | destinations, flights, travel inventory, foreign shops | `[api]` user/travel, travelinventory `[wiki]` |
| S19 | Museum | sets and artifacts exchanged for points | `[api]` torn/museum `[wiki]` |
| S20 | Faction | membership, respect, territory, armory, organised crime | `[api]` faction/*, torn/territory, organisedcrimes `[wiki]` |
| S21 | Job and company | city jobs, companies, work stats, job points, specials | `[api]` company/*, user/job `[wiki]` |
| S22 | Racing | tracks, cars, races, racing skill | `[api]` racing/* `[wiki]` |
| S23 | Missions | contract givers, contracts, difficulty tiers, credits | `[api]` user/missions `[wiki]` |
| S24 | Merits and honours | honours and medals earned, merits spent on perks | `[api]` torn/honors, merits, medals `[wiki]` |
| S25 | Read-only views | hall of fame, personal stats, newspaper, chronicle, log | `[api]` torn/hof, user/personalstats |
| S26 | Events and calendar | competitions and their multipliers | `[api]` torn/calendar `[wiki]` |
| S27 | Social | messages, forums, friends, enemies, targets, trades | `[api]` forum/*, user/messages `[wiki]` |
| S28 | Casino | games of chance, each with its own level gate | `[api]` user/casino `[wiki]` (excluded from our build) |

## 2. The edges

Each node lists what it needs first and what it feeds. The arrow reads "is needed by".

### S1 Clock and timers
- Needs: nothing. It is the substrate.
- Feeds: everything timed. Energy regenerates 5 per 10 minutes for a donator up to 150,
  or 5 per 15 minutes up to 100 for a standard account `[wiki Energy]`; nerve
  regenerates 1 per 5 minutes `[wiki Nerve]`; happy regenerates 5 per 15 minutes and
  resets to its base maximum at :15, :30, :45 and :00 `[wiki Happy]`; medical cooldown,
  jail and hospital timers, travel flight times, education course completion, stock
  dividends every 7 or 31 days, mission contracts at midnight `[wiki]`.
- Build note: the tick has to exist before any bar does, and every daily reset
  (point refills, job points, contracts) hangs off it.

### S2 Bars
- Needs: S1.
- Feeds: S11 gym (5 or 10 energy per train `[wiki Gym]`), S14 combat (energy per attack,
  `gaps.md` for the exact figure), S8 crimes (nerve per crime `[wiki Crimes]`), S9 jail
  (bust costs 5 nerve, self bust costs half the bar `[wiki Nerve]`), S10 hospital (a
  revive costs the reviver 75 energy `[wiki Hospital]`), S20 territory (joining an
  empty wall slot costs 5 energy `[wiki Territory]`).
- Caps: energy maximum 1,000 at any moment `[wiki Energy]`; happy temporary maximum
  99,999 `[wiki Happy]`; nerve has no fixed cap and an internal one at 32,767
  `[wiki Nerve]`.

### S3 Money
- Needs: S1 (income over time), and a source: S8 crimes, S7 shop buy-back, S14 mugs,
  S21 salary, S22 race prizes.
- Feeds: S6 items, S7 shops, S12 property, S13 education (each course costs money
  `[wiki Education]`), S15 market, S16 points market, S17 stocks, S18 travel, S21
  company startup `[wiki Company]`, S24 merit resets (paid in points, not cash
  `[wiki Merits]`).

### S4 XP and level
- Needs: S5, S8, S11, S14, S21 as XP sources: attacking, mugging, hospitalising,
  committing crimes, training, working `[wiki Level]`.
- Feeds: the level gate table. Level 2 bookies; 3 join a company and the lottery;
  4 blackjack; 5 auction house, missions beyond George's, poker; 6 Russian roulette;
  7 spin the wheel; 10 company director; 13 global chat; 15 Travel Agency
  `[wiki Level]`.
- Build note: the gate table is data, not code. It belongs in one place and every page
  reads it.

### S5 Battle stats
- Needs: S11 to raise them; S13 for passive percentage boosts and weapon experience
  `[wiki Education]`; S24 for the merit boost of 3% per upgrade `[wiki Merits]`.
- Feeds: S14 combat, S20 respect, S25 hall of fame.

### S6 Items and inventory
- Needs: nothing but S3 to buy them.
- Feeds: nearly everything. S7 prices them; S8 subcrimes unlock by obtaining a special
  item `[wiki Crimes]`; S10 medical items cut hospital time `[wiki Hospital]`; S11
  nothing; S14 weapons and armour; S15 resale; S18 travel slots and the import trade
  `[wiki Travel]`; S19 museum sets `[wiki Museum]`; S21 company stock; S23 missions
  (`gaps.md` for which contracts ask for items).
- Size: 1,516 items in the catalogue `[api] torn/items, 20 Dec 2026`.

### S7 NPC shops
- Needs: S3 and S6.
- Feeds: S3 (buy-back), S6 (stock), S18 (foreign shops mirror the same three-counter
  model: general store, arms dealer, black market `[wiki Travel]`).
- Note: shops buy back what they sell, at 75% of the shop price for everything except
  black market goods, which buy back at their current price `[wiki Travel]`.

### S8 Crimes
- Needs: S2 nerve, S6 items for some subcrimes, S13 to unlock Bootlegging and Cracking
  `[wiki Education]`, S2 happy (in Crimes 2.0 happiness raises crime skill and
  experience gains, not success rates `[wiki Happy]`).
- Feeds: S3 money, S6 items, S4 XP, S2 nerve (crime experience raises the natural
  nerve bar in steps of 5 `[wiki Nerve]`), S9 jail (a failed crime can arrest you),
  S20 organised crimes (crime experience affects OC success `[wiki Crimes]`), S24
  medals (10,000 crimes in a category earns 15 medals `[wiki Crimes]`).
- This is a cycle: crimes need nerve, and crimes raise the nerve bar. The cut is the
  starting nerve bar, which is why crimes can be built before anything else that raises
  nerve.

### S9 Jail and busting
- Needs: S8 (crimes arrest you), S2 nerve.
- Feeds: S2 (busting raises the nerve bar and crime experience, exact amounts unknown
  `[wiki Nerve]`), S3 (buy out cost is 100 times remaining minutes times inmate level,
  reduced up to 57.25% by education and 50% by the Law Firm company special
  `[wiki Jail]`).

### S10 Hospital and life
- Needs: S2 life, S6 medical items.
- Feeds: S8 and S14 (both hospitalise), S6 (medical cooldown gates item use: once the
  cooldown passes 6 hours no more medical items, and faction upgrades raise the cap to
  9 hours `[wiki Hospital]`), S13 (education improves medical item effectiveness by up
  to 20% `[wiki Hospital]`).

### S11 Gym and training
- Needs: S2 energy (5 energy per train in the lightweight gyms, 10 from the
  middleweight gyms up `[wiki Gym]`), S2 happy (each train costs 40 to 60% of the
  energy used in happy `[wiki Happy]`), S12 for the happy cap, S13 for gym gain boosts
  `[wiki Education]`, S3 to unlock the next gym (from $10 at Premier Fitness to
  $100,000,000 at George's `[wiki Gym]`).
- Feeds: S5, S4 (training gives XP `[wiki Level]`), S11 itself (gym EXP unlocks the
  next gym; after George's, gym EXP stops `[wiki Gym]`).

### S12 Properties
- Needs: S3.
- Feeds: S11 (base maximum happy runs from 100 at a Shack to 3,475 at a Castle with
  staff `[wiki Happy]`), S3 (daily upkeep; the upkeep to happy relationship has a
  published formula `[wiki Properties]`), S6 (vault upgrades store items
  `[wiki Properties]`), S18 (an airstrip property shortens flight times
  `[wiki Travel]`).

### S13 Education
- Needs: S3 (course fees), time (S1), prerequisites (some courses require another
  course first `[wiki Education]`).
- Feeds: S11 (gym gains), S8 (unlocks Bootlegging and Cracking, raises crime success),
  S9 (bust success, self-bust ability, cheaper buy out), S14 (weapon experience, ammo
  effectiveness, kick attack), S19 (the Museum unlocks on the History bachelor
  `[wiki Museum]`), S10 (medical item effectiveness), S21 (business efficiency), S6
  (needles and blood bags), S27 (anonymous messages), S24 (16 awards across the twelve
  degrees `[wiki Education]`).
- Time reducers: merits up to 20%, Principal job 10%, the WSU stock block 10%, all
  additive up to 40% `[wiki Education]`.

### S14 Combat and PvP
- Needs: S5 stats, S6 weapons and armour, S2 energy, S10 (attacks hospitalise), S9
  (`gaps.md` for whether attacks can jail).
- Feeds: S4 XP (attacking, mugging, hospitalising all give XP at different rates
  `[wiki Level]`), S3 mugs, S20 respect, S6 loot, S24 medals.

### S15 Item market and bazaar
- Needs: S6 items, S3 money, S16 for the bazaar unlock (250 points `[wiki Bazaar]`).
- Feeds: S3, S6 (players supply each other).
- Note: the item market has no level requirement at all; a level 1 player can buy and
  sell as long as they are in Torn `[wiki Item Market]`.

### S16 Points
- Needs: a source: donator status, the points market, the museum exchange, events
  `[wiki Points]`.
- Feeds: S17 Stock Ticker at 50 points `[wiki Stock Market]`, S22 Racing Licence at 50
  points `[wiki Racing]`, S15 Bazaar at 250 points `[wiki Bazaar]`, S24 merit resets
  from 500 up to 5,000 points `[wiki Merits]`, target capacity at 50 points and other
  points building unlocks `[wiki Points]`, S2 daily refills of energy and nerve
  `[wiki Energy]` `[wiki Nerve]`.

### S17 Stock market
- Needs: S16 (Stock Ticker), S3.
- Feeds: S2 (Mc Smoogle Corp pays 100 energy per block up to 1,000 every 7 days
  `[wiki Energy]`; Herbal Releaf pays 50 nerve per block every 7 days `[wiki Nerve]`),
  S13 (WSU block shortens education by 10% `[wiki Education]`), S21 (stock benefits
  that touch companies `[wiki Company]`).
- Shape: passive benefits need the block held 7 days; active benefits pay every 7 or 31
  days; each further increment costs double the last `[wiki Stock Market]`.

### S18 Travel
- Needs: S4 level 15 `[wiki Level]`, S6 items (travel slots), S3.
- Feeds: S6 (foreign items and imports), S3 (buy abroad, sell at home), S19 (plushies,
  flowers and artifacts are collected abroad), S24 (travel awards).

### S19 Museum
- Needs: S13 (History bachelor `[wiki Museum]`), S18 (the items are collected abroad).
- Feeds: S16 (sets exchange for 10 to 500 points `[wiki Museum]`).

### S20 Faction
- Needs: S14 (respect comes from attacks), S4 (membership requires a level,
  `gaps.md`), S6 (armory).
- Feeds: S2 (faction upgrades raise nerve by 1 per upgrade up to 40 `[wiki Nerve]`, and
  raise the medical cooldown cap to 9 hours `[wiki Hospital]`), S5 (faction specials
  raise battle stats), S9 (Criminality upgrades cut bust cost), S10 (Fortitude cuts
  revive energy cost), S3 (territory income and rackets `[wiki Territory]`), S23
  (mission difficulty from Logistics companies, not factions `[wiki Missions]`).

### S21 Job and company
- Needs: S4 (join at 3, direct at 10 `[wiki Level]`), S3 (startup cost `[wiki Company]`),
  S5 work stats to rank up.
- Feeds: S3 salary, S4 XP from work `[wiki Level]`, S2 (job and company specials grant
  energy and nerve for job points `[wiki Energy]` `[wiki Nerve]`), S13 (Principal cuts
  education time 10% `[wiki Education]`), S10 (Law Firm cuts buy out cost 50%
  `[wiki Jail]`), S11 (Fitness Center halves happy loss `[wiki Happy]`).

### S22 Racing
- Needs: S16 (Racing Licence, 50 points `[wiki Racing]`), S6 (a car), S4
  (`gaps.md` for any level gate).
- Feeds: S3 prizes, S24 awards, S25 records.

### S23 Missions
- Needs: S4 (level 2 for George's, level 5 beyond `[wiki Level]`), S14 (many contracts
  ask for attacks), S6 (some contracts ask for items).
- Feeds: S3, S6 (mission credits and the mission shop), S24 honours.
- Shape: one contract per day from Duke at midnight, three active at a time, five in a
  3-star Logistics company; five difficulty tiers unlocked by special contracts
  `[wiki Missions]`.

### S24 Merits and honours
- Needs: everything that awards honours and medals: S4, S8, S11, S13, S14, S18, S22,
  S23.
- Feeds: S2 (nerve bar plus one per upgrade, up to 10 upgrades `[wiki Merits]`), S5 (3%
  per upgrade, 30% at ten `[wiki Merits]`), S13 (education length, 2% per upgrade up to
  20% `[wiki Education]`), S6 (weapon mastery), S14 (temporary weapon mastery)
  `[wiki Merits]`.

### S25 Read-only views
- Needs: every system it reports on.
- Feeds: nothing. Build last, cheap.

### S26 Events and calendar
- Needs: the systems they modify.
- Feeds: multipliers on happy, energy, nerve, crime gains, travel, shops.
- Build note: each event is a modifier on an existing number, so it can only be built
  once that number exists.

### S27 Social
- Needs: S6 for trades, S4 for some limits.
- Feeds: S15 (trades are a second way to move items), S24 (forum awards).

### S28 Casino (excluded)
- Removed from Rift City by Mohamed's decision on 15 Dec 2026, along with the church,
  for religious reasons. Torn has both. Nothing in our build depends on it.

## 3. Gates

One table, because the rebuild needs one source for "can this page be opened".

| gate | opens | source |
| --- | --- | --- |
| Level 2 | Bookies | `[wiki Level]` |
| Level 3 | join a company, the lottery | `[wiki Level]` |
| Level 4 | Blackjack | `[wiki Level]` |
| Level 5 | Auction House, missions beyond George's, Poker | `[wiki Level]` |
| Level 6 | Russian Roulette | `[wiki Level]` |
| Level 7 | Spin the Wheel | `[wiki Level]` |
| Level 10 | company director | `[wiki Level]` |
| Level 13 | global chat | `[wiki Level]` |
| Level 15 | Travel Agency | `[wiki Level]` |
| 50 points | Stock Ticker, Racing Licence | `[wiki Stock Market]` `[wiki Racing]` |
| 250 points | a bazaar of your own | `[wiki Bazaar]` |
| History bachelor | Museum | `[wiki Museum]` |
| Education courses | Bootlegging, Cracking, self bust, Museum, needles, blood bags, viruses, anonymous messages | `[wiki Education]` |
| Items | crime subcrimes (Metal Detector for the Beach, Cemetery Key for the Cemetery) | `[wiki Crimes]` |
| Crime level 75 | the Fountain subcrime in Search for Cash | `[wiki Crimes]` |
| Faction membership | armory, OC, territory, faction specials | `[wiki Faction]` |

## 4. The cycles

Four cycles mean a strict order does not exist. Each one is cut at its cheapest point.

1. **Crimes and nerve.** Crimes need nerve; crime experience raises the nerve bar. Cut
   at the starting nerve bar: build crimes with a fixed starting bar, then let CE raise
   it.
2. **Gym, happy and property.** Gym needs happy; happy cap needs property; property
   costs money; money comes from the gym's stats only indirectly. Cut at a starting
   happy (100 base `[wiki Happy]`) and build gym first, property immediately after, in
   the same package if possible.
3. **Education and crimes.** Education unlocks two crimes; crimes pay for education.
   Cut at a starting course list with no prerequisites, then let the unlocks follow.
4. **Travel, museum and points.** Travel at 15 supplies museum sets; the museum pays
   points; points buy the stock ticker and the racing licence. Cut at points from the
   donator path and the points market, then travel, then the museum.

## 5. The build order

This is the order the dependency edges produce. Each step says why it sits there and
what would have to be rebuilt if it moved later.

| # | step | why here | cost of moving it later |
| --- | --- | --- | --- |
| 1 | Shared state and clock | every system reads and writes bars, money, XP, stats, inventory; every timer hangs off the tick | every system built before it needs its state access rewritten |
| 2 | Items catalogue and inventory | items are an input to more systems than anything else: crimes subcrimes, combat, medical, travel, museum, shops, market | every system that touched items gets its item access rebuilt |
| 3 | City, places, navigation gates | every page hangs off a place, and the gate table is decided there | screens built before the gate table exist are redone |
| 4 | NPC shops and the price model | gives money a sink and items a source; the pawn shop, the item market and travel shops reuse the same prices | price logic duplicated in each shop and then pulled out again |
| 5 | Crimes and nerve | the main loop: money, items, XP, and the nerve bar itself | the pilot: everything downstream assumes its outputs |
| 6 | Jail and busting | crimes arrest you; bust costs nerve and raises the bar | jail built without the crime hooks needs the arrest path rewritten |
| 7 | Hospital, life and medical items | crimes and combat both hospitalise; the medical cooldown governs item use | item effects built before the cooldown are redone |
| 8 | Gym, happy and properties | gym consumes energy and happy, the happy cap is property | the happy cap gets rebuilt, and every gym formula with it |
| 9 | Education | gates crimes, the museum, busting, weapon XP; costs money and time | unlocks built before their gate exist as hard-coded checks |
| 10 | Combat and the fight log | needs stats, weapons, hospital and jail timers; feeds XP, mugs and respect | the fight log is the most expensive screen to rebuild |
| 11 | Points, points building, points market | points gate the stock ticker, the racing licence, the bazaar, target capacity | every points gate becomes a hard-coded number |
| 12 | Item market, bazaar, auction | needs items, prices and the bazaar unlock | the market price model gets built twice |
| 13 | Travel | needs level 15 from everything above, and items for slots and imports | travel built early ships a fake level gate |
| 14 | Museum | needs travel items and the History bachelor | the set catalogue has to be redone against the real item list |
| 15 | Stock market | needs points and money; its blocks feed energy and nerve | benefits wired to systems that do not exist yet |
| 16 | Faction, territory, OC | needs combat, respect and members | respect formulas rebuilt after combat changes |
| 17 | Job and company | needs levels and work stats; specials feed back into bars and education | specials wired to systems that are not finished |
| 18 | Racing | needs points and cars, otherwise self-contained | cheap either way, so it goes after the loops it pays into |
| 19 | Missions | needs combat, items and level 5 | difficulty tiers rebuilt against a changing combat model |
| 20 | Merits, honours, awards | merits are awarded by everything before, and spent on things already built | the merit tree gets rewritten once per system that awards |
| 21 | Read-only views | hall of fame, personal stats, newspaper, chronicle read everything | cheap, but only correct once the numbers are final |
| 22 | Events and calendar | event multipliers touch numbers that must already exist | every event modifier rewritten |

Two consequences worth stating plainly:

- The item catalogue is not a small early step that can be deferred. It is step 2,
  because crimes, combat, medical, travel, the museum and every shop all read it. The
  1,516-item catalogue with Torn's effects is the single largest data dependency in the
  game `[api] torn/items`.
- The happy cap is the one place where the order inside a step matters. Gym and
  property must ship together, or the gym is built against a happy number that then
  changes.
