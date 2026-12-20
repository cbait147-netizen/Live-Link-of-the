# Gaps

Every number, rule or layout we do not have. One line each: what is missing, what it
blocks, how to get it. This file is the honest measure of how complete the reference is,
so it is short only when the reference is complete.

Last updated: 20 Dec 2026, first pass.

## A. Numbers Torn does not publish, and what we can do about it

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| A1 | closed 20 Dec 2026 | - | settled at 25 energy per attack: energy 75 of 100 at 06:18:36, three attacks fought to a win, energy 0 of 100 at 06:21:06, with no energy tick in the window. Measured by the play agent on the account |
| A2 | whether an attack can send the attacker or defender to jail, and under what rule | the jail path out of combat | read the fight result states on the account, and the attack screen JS |
| A3 | life regeneration rate in Torn | the life bar and hospital timing | watch the life bar over a known interval on the account; ours is 5% per 5 minutes by our own decision, which is not evidence |
| A4 | the XP curve: XP needed per level | level pacing and the level gate table timing | not published. Read the account's XP at two levels and fit nothing: record the pair and mark the rest unknown |
| A5 | how much happiness multiplies gym gains | the gym gain formula | the wiki says it is not revealed. Measure on the account: same gym, same energy, two happy levels, record both stat gains |
| A6 | crime success formula and per-crime rates | the crime screens' percentage lines | measure on the account per subcrime, or read the client JS of the crimes page |
| A7 | crime skill level thresholds | the crime progress bars | client JS of the crimes page |
| A8 | the full subcrime unlock table (which item unlocks which subcrime, which crime level unlocks which) | the crime screens | api torn/crimes and torn/subcrimes, then confirm each unlock on the account |
| A9 | battle stat damage and accuracy formulas | the fight screen's numbers | client JS of the attack screen; the wiki does not carry them |
| A10 | the exact medical cooldown table per item | the hospital and item screens | wiki has the shape, not every item. Read each medical item's effect from api torn/items |
| A11 | daily reset times for every daily action | the clock system | the wiki states some (job points 00:00 TCT, contracts at midnight); the rest need the account |

## B. Pages the account cannot reach yet

The account is level 3 with no faction, no company, no points and no car. Each line says
what it would take.

| # | page or system | gate | what it would take |
| --- | --- | --- | --- |
| B1 | Travel Agency and every destination page | level 15 | play to level 15. This is the single largest block: it also gates the import economy and the museum items |
| B2 | Museum | History bachelor | finish the History degree, which is 175 days at full length before any reductions `[wiki Education]` |
| B3 | closed 20 Dec 2026 | Stock Ticker | the account already owns the ticker and the market was measured. What is still missing is an Active holding, which needs shares bought |
| B4 | Racing | Racing Licence 50 points and a car | points, then a car |
| B5 | Bazaar (own shop) | 250 points | points |
| B6 | Auction House | level 5 | play |
| B7 | Casino games | level 4 to 7 per game | play. Not needed: the casino is excluded from our build |
| B8 | Company pages | level 3 to join, 10 to direct | join a company now that the account is level 3, then play to 10 to see the director view |
| B9 | Faction pages: armory, OC, territory, upgrades, ranked wars | faction membership | join a faction |
| B10 | Christmas Town | December only | it is December now, so this one is reachable; it needs a deliberate visit |
| B11 | Missions beyond George's | level 5 | play |

## C. Not measured yet at all

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C1 | the client JavaScript of every page | the standing rule: no page is done without its JS read | pull each page's scripts with the browser, unminify, read. Nothing is done here yet |
| C2 | every page layout at 390 | the phone build of every screen | measure each page at 390 on the account |
| C3 | the attack screen from the defender's side | the fight screen's other half | not reachable: the defender is another player. Record the gap unless a fight where we are attacked happens |
| C4 | every dialog behind a button | form and confirmation screens | open each one on the account and record it |
| C5 | the full personal stats counter list | the personal stats page | api user/personalstats, then map each counter to its page |

## C2. Crimes, after the pilot pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C6 | what the modifier percentage on a subcrime row measures (success chance, reward multiplier, or both) | the whole crime reward model | read the attempt response on the account, or the server's outcome payload; the client does not compute it |
| C7 | the success formula and the per-subcrime rates | the crime screens' expected-value display and any balance work | not published. Sample attempts per subcrime on the account and record the counts, or read the response payload |
| C8 | crime skill level thresholds and the progress curve | the level bar and the next-level numbers on every crime screen | sample the payload at several levels, or read the level bar's own numbers |
| C9 | when a failed attempt sends the player to jail, and for how long | the jail path out of crimes | not published. Record each jail event on the account with the crime and the outcome |
| C10 | reward tables per subcrime, and what the 34 unique outcomes pay | the reward side of every crime | the API gives the outcome ids but not their payouts; needs measured outcomes |
| C11 | what the up-to-five badges on each hub card count | the hub card design | not stated in the client bundle; compare the badges against the crime screen's own numbers |
| C12 | the 390 layout of the crimes hub and of a crime screen | the phone build of the whole crimes system | the app fails at 390 today with a data error, two loads in a row. Retry on another browser config, or measure after the next Torn deploy |
| C13 | the enhancer item's exact effect per crime | the item's value and the crime's balance | the API names the enhancer per crime but not its effect |

## C3. Gym and properties, after their pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C14 | the gym experience threshold for each gym, and the exp granted per train | the gym list's unlock pacing and the EXP bar's numbers | sample the gym exp value before and after a train on the account; the API gives no exp field |
| C15 | the exact happy-to-gain formula in the gym | the train result numbers, and any balance work | the wiki says the effect is significant and unpublished. Measure: same gym, same energy, two happy levels, record both gains |
| C16 | whether the train amount stepper is capped, and by what | the gym screen's amount control | click the stepper to its limit on the account and read the cap |
| C17 | which happiness figure the properties page shows per property: base, with staff, or fully upgraded | the properties table and the estate agents list | the API gives base (Trailer 110) and the wiki gives with-staff (Trailer 165). Buy or inspect a second property to see which the page prints |
| C18 | the full upgrade catalogue: each upgrade, its cost, and its happiness per property | the property upgrade screen | wiki carries partial tables; the property page's upgrade panel needs measuring once the account owns a property it can upgrade |
| C19 | staff roles and their per-property happiness contribution | the staff panel and the happiness total | the API lists staff roles per property but not their values; measure on a property with staff |

## C4. Education, after its pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C20 | which courses award an honour, and which honour | the honours set and the education awards | the API's rewards.honor field is null for the courses read so far; compare against the honours list once it is enumerated |
| C21 | the working stats a course actually grants on completion | the education reward numbers | the API gives the reward values; confirm one completion on the account to see whether the page prints the same figure |
| C22 | whether the prerequisite graph is complete for every degree's bachelor course | the degree completion path | the API lists prerequisites per course; check each degree's bachelor course has its full chain |

## C5. Items and shops, after their pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C23 | what each of the 34 enhancer items does to its crime | the enhancer mechanic in every crime | the API names the enhancer per crime but not its effect; measure by using one on the account, or read the crime payload with and without it |
| C24 | which of the 410 item effects are mechanical and which are flavour | the item package's effect work | the effect strings are short; sort them by pattern and confirm the mechanical ones on the account |
| C25 | whether the item requirement field is enforced by the item, the page, or both | item gating | try to use a gated item on the account and read the refusal |
| C26 | the refill rate and cap for each shop's stock | the shop stock model | sample the stock of one shop over time, or read the shop's payload for a refill field |
| C27 | what the buy-only counters (Pawn Shop, Recycling Center, Cyber Force) pay per item category | the sell path | sell one item of each category and record the price paid |

## C6. Combat, after its pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C28 | how the respect formula uses the seven modifiers | faction respect and the attack record's respect numbers | sample attacks against different targets and compare respect_gain against the modifiers block |
| C29 | the turn limit that produces a Timeout | the fight end condition | the fight screen carries a turn counter during a round; capture its maximum from a full fight. Not the same number as the 25 energy per attack |
| C30 | whether a mug can also hospitalise, and what decides it | the mug path and the hospital result | measure mugs on the account and record the defender's state after each |
| C31 | the group attack rules: who leads, who assists, and how the queue resolves | group attacks and the Assist result | needs a faction or a second player; record it when one exists |
| C32 | the hit location mechanic: how the body slider and hit locations change damage | the fight screen's body figure | the client sends a hit location; read the attack request payload |

## C7. Markets, after their pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C33 | what the count in parentheses on an item market row measures | the item market row's third column | compare one item's count against its total listings and its circulation from the API |
| C34 | the fee structure on item market and bazaar sales | the money a seller actually receives | sell one item of each kind on the account and compare the payout with the asking price |
| C35 | the auction house rules and its level 5 gate | the auction house page and its package | play to level 5, then measure the page |

## C8. Jobs and companies, after their pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C36 | the job specials' exact effects and their point costs | the job specials in every rank table | the wiki gives a one-line description per special; measure one on the account by buying it |
| C37 | how often a promotion can happen | the promote action | try a second promotion on the same day and read the refusal |
| C38 | the full company list with star thresholds, salaries and specials | the whole company system | the API is per company id; read each id, or open the Companies List wiki page and the job listing page |
| C39 | the efficiency, popularity and environment formulas | company output and pay | the wiki describes them in prose without numbers; needs a company to measure |
| C40 | every company screen's layout | the company package | join a company at level 3, then reach level 10 for the director view |

## C9. Racing, after its pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C41 | how a race result is decided | the race outcome in the racing package | not in the wiki, the API or the reachable client bundle. Needs a race run on the account with the inputs recorded |
| C42 | the price of each car | the car shop and the racing package | the API gives stats and class, not price; read the car dealer page or the item catalogue entries for cars |
| C43 | whether car upgrades change race performance | the racing model | the API carries carupgrades as a selection; read one upgraded car and compare |
| C44 | the raceway screens | the racing page files | buy the licence and a car, then measure |

## C10. Missions, merits and honours, after their pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C45 | the full contract list per giver and per tier with rewards | the missions package | the page lists only George's tutorial contracts at this level; needs play to higher tiers |
| C46 | the mission shop's rotation and prices over time | the credit shop | sample the reward cards over several days |
| C47 | the 532-honour set with requirement text and merit value each | the honours package, which is 186 honours short of Torn today | api torn/honors gives name, type, circulation and rarity; the requirement text and merit value need the honours page per honour |
| C48 | whether every honour grants exactly one merit | the merit total a player can earn | compare a player's honour count against merits earned |

## C11. Records, events and calendar, after their pass

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C49 | the newspaper's inner sections: archive, job listing, properties, freebies, classified ads, comics, chronicles | the newspaper package | open each tab on the account and record it |
| C50 | how often each generated headline rotates | the newspaper's front page logic | sample the front page over a week |
| C51 | the full personal-stat counter list | the personal stats page | the API needs a category; read the page and its categories |
| C52 | the hall of fame's board list and each board's columns | the hall of fame page | open the page and record each board |
| C53 | the complete seasonal event list with effects, year to year | the events package | the API carries the current window; past years need the wiki or the page's own archive |

## C12. Social, and the two record pages closed on the way out

C51 and C52 are closed: the personal stats page and the hall of fame were opened and measured
on 20 Dec 2026, and both now have page files. What they leave open is the statistic list and
the board membership, below.

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C54 | the full statistic list behind "Add another statistic" on personal stats | the personal stats package | open the selector and record every entry |
| C55 | which boards make up the hall of fame's twelve, when the page draws fourteen labels | the hall of fame package | compare the board list against the twelve the page claims, on an account with activity in each |
| C56 | friend, target and enemy list caps beyond this account's ten, and whether they scale | the three lists | a wiki line or a points purchase in the game |
| C57 | the trade form itself: item and money slots, the accept flow, any fee | the trade package | open a live trade and record it |
| C58 | forum posting rules: post length, edit window, thread limits | the forums package | post on the account and read the refusals |
| C59 | the log page, the awards page, the chronicle archives and the events page have no file | four pages | measure them like the rest |

## C13. Clock, bars, money, levels, battle stats, after their pass

The five files written to close the structural hole carry their own open numbers in their own
tables, numbered T, B, M, L and S1a to S1e. This section is the index to them, so nothing is
lost between files.

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C60 | the tick's anchor beyond the shared ticktime (T1), and the reset order at a quarter hour (T2) | exact regeneration feel | sample two calls seconds apart, and a bar across a quarter hour |
| C61 | the life maximum formula (B1) | life, hospital, combat | not in the wiki; sample the maximum across levels |
| C62 | the happy-to-training-gain formula (B2) | gym gains | unpublished; only measurable by controlled training |
| C63 | the API's base happy per property against the wiki's with-staff table (B3) | properties and happy | call the properties endpoint and compare row by row |
| C64 | donator energy cap against the 1,000 ceiling (B4), and whether the two refills share one daily reset (B5) | bars | a donator account |
| C65 | whether bank APR is rolled per player (M1), the holding caps (M2), the deposit limits (M3), what issues cashier's checks (M4) | the bank | the deposit form and several accounts |
| C66 | experience per level, per crime, per train, per work stat point (L1, L2) | levels | unpublished; the China Fortune Teller samples progress |
| C67 | the full rank ladder (L3) and whether experience is ever lost (L4) | levels | profiles across tiers |
| C68 | the damage formula and stat weighting (S1a, S1b), stat loss (S1c), stat caps (S1d), and the modifier sources (S1e) | combat and battle stats | not published; the modifier strings come from the API per player |

## C14. The gym train log

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C69 | the happiness bar's value at the moment of each train, which is the one field the log omits | the gym gain formula | train from a known happy value and log the bar before each train |
| C70 | the same series for speed, defense and dexterity, and for a gym of a different class | confidence that the modifier ratio is universal | train each stat in two gyms of different classes |

## C14. The gym train log

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C69 | the happiness bar's value at the moment of each train, which is the one field the log omits | the gym gain formula | train from a known happy value and log the bar before each train |
| C70 | the same series for speed, defense and dexterity, and for a gym of a different class | confidence that the modifier ratio is universal | train each stat in two gyms of different classes |

## C15. The last reachable pages

| # | missing | blocks | how to get it |
| --- | --- | --- | --- |
| C71 | what the two numbers on a weapon card mean (measured as 19.95 and 56.51) | the items page and every place a weapon is shown | open a weapon's detail view, or read the client JS for the item card |
| C72 | the item category structure behind the "All" filter on the items page | the items page filter | find the control that changes the filter, or read the client JS |
| C73 | the stock and prices of the ten shops not opened this run: Bits 'n' Bobs, Cyber Force, Docks, Jewelry Store, Pharmacy, Post Office, Print Store, Recycling Center, Sweet Shop, TC Clothing | the shop pages | open each, or read the API's city shop data into the page file |
| C74 | the City map's own artwork, pin positions and hit areas | the City page | screenshots of the map with the pin coordinates |
| C75 | an out-of-stock shop row, and an empty attack or event list on Home | the shop and home states | wait for a shop to run dry, or find one |

## D. Numbers our build carries that disagree with the API

| # | our build | Torn API | what it means |
| --- | --- | --- | --- |
| D1 | 1,514 items | 1,516 | the two missing are id 1570 Robin Mask '26 and id 1571 Angel Halo, both clothing with no vendor price. Everything else matches id by id, with no price disagreement |
| D2 | 346 honours | 532 | 186 honours missing, to be named in the merits package |

### D2 is a package-level gap, not a number

Torn has 532 honours; our build carries 346. The missing 186 are not one unknown value,
they are a set that has to be enumerated, with each honour's name, its category, its
requirement and its merit reward, before the awards package can be built. What it blocks:
the honours list, the medals list, the merit tree's entry points, and the awards screen.
How to get it: `api torn/honors` returns the full list with ids and names; each honour's
requirement text and merit value then need the honours page and the account. The honours
package cannot close until the set is complete, because a partial list shows a player
awards that do not exist and hides ones that do.
| D3 | 13 crimes | 13 | they agree. The wiki's "twelve crimes" sentence is stale and is not used anywhere |

## D3. Deliberately absent, not forgotten

The casino and the church are not documented anywhere in this reference. Mohamed removed
both from Rift City for religious reasons on 15 Dec 2026, so measuring Torn's versions
would be wasted work. Their absence is a decision, and this line is here so nobody later
reads it as an oversight.

## E. Open questions that only Mohamed can answer

| # | question | why it matters |
| --- | --- | --- |
| E1 | answered 20 Dec 2026: structure and numbers, not Torn's copy. Exact strings are quoted only where the string is a mechanic the player sees | closed |
| E2 | answered 20 Dec 2026: the casino and the church are not documented at all | closed |
