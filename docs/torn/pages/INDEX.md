# Torn pages: the index

Every Torn page we have to reproduce, with its address, how it is reached, its gate and
its status. A page gets its own file here when it is measured. The list itself is read
from the signed-in account on 20 Dec 2026: the sidebar navigation, the City map places
and the header menus, all captured live.

Status words are defined in `README.md`. Twenty-two pages now have their own file under
`pages/`; every other row is a real `gap` and says so, and the gap lines in `gaps.md`
carry what it would take to close them.

## Reached from the sidebar

| page | address | what it is | gate | status |
| --- | --- | --- | --- | --- |
| Home | `/index.php` | landing page, the home column layout | none | measured 1280 |
| Items | `/item.php` | inventory, equipment, use, sell | none | measured 1280 |
| City | `/city.php` | the city map, every place pin | none | measured 1280 |
| Job | `/jobs.php` | city jobs, ranks, job points | none | measured 1280 |
| Gym | `/gym.php` | thirty-three gyms, four stats, train | none | measured 1280 |
| Properties | `/properties.php` | owned property, move in, upgrades | none | measured 1280 |
| Education | `/page.php?sid=education`, `/education.php#/step=main` | twelve bachelor degrees, 131 courses | money, prerequisites | measured 1280 |
| Crimes | `/crimes.php` | Crimes 2.0, thirteen crimes in six categories (API, 20 Dec 2026), each with subcrimes | nerve | measured 1280 |
| Missions | `/page.php?sid=missions` | contract givers, difficulty tiers | level 2 for George's, level 5 beyond | measured 1280 |
| Newspaper | `/newspaper.php` | articles, job listings, personal ads | none | measured 1280 |
| Jail | `/jailview.php` | jail list, bust, buy out | none | measured 1280 |
| Hospital | `/hospitalview.php` | hospital list, revive | none | measured 1280 |
| Hall of Fame | `/page.php?sid=hof` | leaderboards by category | none | measured 1280 |
| Faction | `/factions.php` | faction home, armory, OC, territory, upgrades | not in a faction yet | measured 1280 |
| Recruit Citizens | `/bringafriend.php` | referral link and rewards | none | gap |
| Calendar | `/calendar.php` | twelve months, competition events | none | measured 1280 |
| Christmas Town | `/christmas_town.php` | seasonal event page | December only | gated |
| Friends | `/page.php?sid=list&type=friends` | friends list, up to a cap | none | measured 1280 |
| Enemies | `/page.php?sid=list&type=enemies` | enemies list | none | measured 1280 |
| Targets | `/page.php?sid=list&type=targets` | target list, capacity bought with points | none | measured 1280 |
| Personal stats | `/personalstats.php` | every counter in the game | none | measured 1280 |
| Log | `/page.php?sid=log` | activity log | none | measured 1280 |
| Stock Market | `/page.php?sid=stocks` | thirty-five stocks, benefit blocks | Stock Ticker, 50 points | measured 1280 |
| Rules | `/rules.php` | six tabs, offence blocks | none | gap |
| Forums | `/forums.php` | boards, threads, posts | none | measured 1280 |
| Staff | `/staff.php` | staff roster and duties | none | gap |
| Credits | `/credits.php` | game credits | none | gap |
| Profile | `/profiles.php?XID=` | any player's profile, own and other | none | measured 1280 |
| Settings | `/preferences.php` | general, display, navigation, API, security | none | measured 1280 |
| Users online | `/usersonline.php` | live player list | none | gap |
| Messages | `/messages.php` | inbox, compose, read | none | measured 1280 |
| Events | `/page.php?sid=events` | event feed | none | gap |
| Awards | `/page.php?sid=awards` | honours and medals, 532 honours | none | gap |
| Merits | `/page.php?sid=awards&tab=merits` | merit tree and upgrades | merits earned | measured 1280 |
| Bank | `/bank.php` | savings, investment, interest rates | none | measured 1280 |
| Item Market | `/page.php?sid=ItemMarket` | player item market, by category | none | measured 1280 |
| Bazaar Directory | `/page.php?sid=bazaar` | player bazaar list | a bazaar of your own costs 250 points | measured 1280 |
| Points Building | `/points.php` | spend points: refills, unlocks, resets | points | measured 1280 |
| Points Market | `/pmarket.php` | buy and sell points for cash | none | measured 1280 |
| Estate Agents | `/estateagents.php` | property market, rent, sell | none | gap |
| Chronicle Archives | `/archives.php` | in-world newspaper archive | none | gap |
| City Hall | `/citystats.php` | city statistics | none | gap |
| Community Center | `/fans.php` | fan club | none | gap |
| Player Committee | `/committee.php#/step=main` | elected players, proposals | none | gap |
| Donator House | `/donator.php` | donator status and perks | donator status | gap |
| Messaging Inc | `/messageinc.php` | anonymous messages | an education unlock | gated |
| Dump | `/dump.php` | the item dump | none | gap |
| Loan Shark | `/loan.php` | loans against future crime earnings | none | gap |
| Big Al's Gun Shop | `/bigalgunshop.php` | weapons and armour | none | measured 1280 |

## Reached from the City map

| page | address | what it is | gate | status |
| --- | --- | --- | --- | --- |
| Big Al's Gun Shop | `/bigalgunshop.php` | the city gun shop | none | measured 1280 |
| Bits 'n' Bobs | `/shops.php?step=bitsnbobs` | general goods | none | gap |
| Cyber Force | `/shops.php?step=cyberforce` | electronics | none | gap |
| Docks | `/shops.php?step=docks` | imports | none | gap |
| Jewelry Store | `/shops.php?step=jewelry` | jewellery | none | gap |
| Pawn Shop | `/shops.php?step=pawnshop` | sell items for cash | none | measured 1280 |
| Pharmacy | `/shops.php?step=pharmacy` | medical items, needles | none | gap |
| Post Office | `/shops.php?step=postoffice` | parcels, stamps | none | gap |
| Print Store | `/shops.php?step=printstore` | print jobs | none | gap |
| Recycling Center | `/shops.php?step=recyclingcenter` | recycling | none | gap |
| Super Store | `/shops.php?step=super` | groceries, boosters | none | measured 1280 |
| Sally's Sweet Shop | `/shops.php?step=candy` | candy | none | gap |
| TC Clothing | `/shops.php?step=clothes` | clothing | none | gap |
| Travel Agency | City Centre | travel destinations, travel inventory, foreign shops | level 15 | measured 1280 |
| Museum | City | exchange sets and artifacts for points | History bachelor | gap: gated |
| Raceway | City | tracks, cars, races | Racing Licence, 50 points, and a car | gated; refusal sentence measured, see pages/racing.md |
| Auction House | City | player auctions | level 5 | gated |
| Bazaar (own) | via Bazaar Directory | your own shop front | 250 points | measured 1280 |
| Company | via newspaper job listing | run or work a company | level 3 to join, 10 to direct | measured 1280 |

## Reached from the header

| page | address | what it is | gate | status |
| --- | --- | --- | --- | --- |
| Trade | header button | trades with other players | none | measured 1280 |
| New Players | header button | the new player feed | none | gap |
| People | header button | player search, lists, online | none | gap |
| Settings menu | header button | shortcuts into preferences | none | gap |
| Wiki | `/wiki/Home` | the in-game wiki | none | gap |

## Not reached from a menu, but a page

| page | address | what it is | gate | status |
| --- | --- | --- | --- | --- |
| Attack | `/page.php?sid=attack&user2ID=<id>` | the fight screen | a target who is not in hospital | measured 1280 |

## Still missing

- The fight screen from the defender's side.
- The fight log, as its own view inside a profile and inside the attack screen.
- Every dialog behind a button: confirmations, buy forms, sell forms, trade builder.
- The phone layout of every page above, at 390.

## Deliberately absent

The casino and the church are not documented here at all. Mohamed removed both from Rift
City for religious reasons (15 Dec 2026), and measuring them would be wasted work. Their
absence from this index is a decision, not an oversight; it is also recorded in
`gaps.md`.
