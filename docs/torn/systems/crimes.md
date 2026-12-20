# Crimes

Status: `api` `js-read` `measured` (1280). The 390 layout is blocked today and is
recorded in `gaps.md`.

Self-contained: everything this file needs is in it. Sources are named on every line.

## 1. What the system is

The player's nerve loop. Every attempt costs nerve, and every attempt produces an
outcome: money, an item, crime experience, crime skill, a hospital stay, a jail stay, or
nothing. Crimes are the main early source of money and items, and the only source of
crime experience, which raises the natural nerve bar.

## 2. The loop, with sources

1. Nerve regenerates 1 per 5 minutes to the bar's maximum `[wiki Nerve]`.
2. An attempt costs the subcrime's nerve cost, between 0 and 14 `[api torn/subcrimes]`.
3. The outcome is decided by the server. The client never computes a success chance
   `[js: the app fetches page.php?sid=crimesData and posts the attempt; no chance
   formula exists in the client bundle]`.
4. Successes give crime experience (CE) and crime skill (CS) `[wiki Crimes 2.0]`.
   CE is hidden, drives the natural nerve bar and organised crime success; CS is per
   crime, shown as a level with a progress bar `[wiki Crimes 2.0]`.
5. The natural nerve bar grows in steps of 5 as CE rises, with no published cap
   `[wiki Nerve]`.
6. Happiness raises crime skill and crime experience gains in Crimes 2.0, and does not
   change success rates `[wiki Happy]`.
7. A failed attempt can send the player to jail `[wiki Jail, Nerve]`. The exact rule for
   when is not published and is a gap.

## 3. The thirteen crimes

Read from the API on 20 Dec 2026 (`/v2/torn/crimes`). Nerve range is the set of distinct
costs across that crime's subcrimes, also from the API. Enhancer is the item the API
names for the crime. Unique outcomes are the crime's special outcomes, which the API
also lists by id.

| id | crime | category | enhancer | subcrimes | nerve costs | unique outcomes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Search for Cash | Theft | Glasses | 6 | 2 | 34 |
| 2 | Bootlegging | Counterfeiting | High-Speed Drive | 4 | 1, 2, 5, 10 | 4 |
| 3 | Graffiti | Vandalism | Paint Mask | 7 | 3 | 41 |
| 4 | Shoplifting | Theft | Mountain Bike | 8 | 4 | 60 |
| 5 | Pickpocketing | Theft | Cut-Throat Razor | 22 | 5 | 22 |
| 6 | Card Skimming | Fraud | Duct Tape | 17 | 4, 6 | 0 |
| 7 | Burglary | Theft | Flashlight | 71 | 2, 3, 6 | 34 |
| 8 | Hustling | Fraud | Megaphone | 17 | 2, 4 | 0 |
| 9 | Disposal | Illicit services | Latex Gloves | 50 | 6, 8, 10, 12, 14 | 11 |
| 10 | Cracking | Cybercrime | Office Chair | 2 | 5, 7 | 0 |
| 11 | Forgery | Counterfeiting | Magnifying Glass | 121 | 0, 5 | 0 |
| 12 | Scamming | Fraud | Ergonomic Keyboard | 23 | 3, 8 | 0 |
| 13 | Arson | Vandalism | Windproof Lighter | 8 | 0, 2, 3, 5 | 16 |

Total subcrimes across the thirteen crimes: 356. The wiki says "twelve crimes"; the API
lists thirteen and our own build also has thirteen, so the wiki sentence is stale and is
not used.

The six categories `[wiki Crimes 2.0]`: Theft (Search for Cash, Shoplifting,
Pickpocketing, Burglary), Counterfeiting (Bootlegging, Forgery), Vandalism (Graffiti,
Arson), Fraud (Card Skimming, Hustling, Scamming), Illicit services (Disposal),
Cybercrime (Cracking). Committing 10,000 crimes in a category earns 15 medals.

## 4. The full subcrime catalogue

Every subcrime with its nerve cost, from the API on 20 Dec 2026. This is Torn's whole
catalogue, not only what one account can reach.

### 1. Search for Cash (Theft)

Enhancer item: Glasses. Unique outcomes: 34. Subcrimes: 6.

| subcrime | nerve |
| --- | --- |
| Search the Beach | 2 |
| Search the Cemetery | 2 |
| Search the Fountain | 2 |
| Search the Junkyard | 2 |
| Search the Subway | 2 |
| Search the Trash | 2 |

### 2. Bootlegging (Counterfeiting)

Enhancer item: High-Speed Drive. Unique outcomes: 4. Subcrimes: 4.

| subcrime | nerve |
| --- | --- |
| Online Store | 1 |
| Copy DVDs | 2 |
| Sell Counterfeit DVDs | 5 |
| Set Up Online Store | 10 |

### 3. Graffiti (Vandalism)

Enhancer item: Paint Mask. Unique outcomes: 41. Subcrimes: 7.

| subcrime | nerve |
| --- | --- |
| City Center | 3 |
| East Side | 3 |
| Financial District | 3 |
| North Side | 3 |
| Red-Light District | 3 |
| Residential District | 3 |
| West Side | 3 |

### 4. Shoplifting (Theft)

Enhancer item: Mountain Bike. Unique outcomes: 60. Subcrimes: 8.

| subcrime | nerve |
| --- | --- |
| Big Al's Gun Shop | 4 |
| Bits 'n' Bobs | 4 |
| Cyber Force | 4 |
| Jewelry Store | 4 |
| Pharmacy | 4 |
| Sally's Sweet Shop | 4 |
| Super Store | 4 |
| TC Clothing | 4 |

### 5. Pickpocketing (Theft)

Enhancer item: Cut-Throat Razor. Unique outcomes: 22. Subcrimes: 22.

| subcrime | nerve |
| --- | --- |
| Businessman | 5 |
| Businesswoman | 5 |
| Classy lady | 5 |
| Cyclist | 5 |
| Drunk man | 5 |
| Drunk woman | 5 |
| Elderly man | 5 |
| Elderly woman | 5 |
| Gang member | 5 |
| Homeless person | 5 |
| Jogger | 5 |
| Junkie | 5 |
| Laborer | 5 |
| Mobster | 5 |
| Police officer | 5 |
| Postal worker | 5 |
| Rich kid | 5 |
| Sex worker | 5 |
| Student | 5 |
| Thug | 5 |
| Young man | 5 |
| Young woman | 5 |

### 6. Card Skimming (Fraud)

Enhancer item: Duct Tape. Unique outcomes: 0. Subcrimes: 17.

| subcrime | nerve |
| --- | --- |
| Recover Airport Terminal | 4 |
| Recover Bank Branch | 4 |
| Recover Bus Station | 4 |
| Recover Casino Lobby | 4 |
| Recover College Campus | 4 |
| Recover Gas Station | 4 |
| Recover Post Office | 4 |
| Recover Subway Station | 4 |
| Install Airport Terminal | 6 |
| Install Bank Branch | 6 |
| Install Bus Station | 6 |
| Install Casino Lobby | 6 |
| Install College Campus | 6 |
| Install Gas Station | 6 |
| Install Post Office | 6 |
| Install Subway Station | 6 |
| Sell Card Details | 6 |

### 7. Burglary (Theft)

Enhancer item: Flashlight. Unique outcomes: 34. Subcrimes: 71.

| subcrime | nerve |
| --- | --- |
| Advertising Agency - Case | 2 |
| Apartment - Case | 2 |
| Barbershop - Case | 2 |
| Beach Hut - Case | 2 |
| Brewery - Case | 2 |
| Bungalow - Case | 2 |
| Chiropractors - Case | 2 |
| Cleaning Agency - Case | 2 |
| Cottage - Case | 2 |
| Dentists Office - Case | 2 |
| Dockside Warehouse - Case | 2 |
| Farm Storage Unit - Case | 2 |
| Farmhouse - Case | 2 |
| Fertilizer Plant - Case | 2 |
| Foundry - Case | 2 |
| Funeral Parlor - Case | 2 |
| Lake House - Case | 2 |
| Liquor Store - Case | 2 |
| Luxury Villa - Case | 2 |
| Manor House - Case | 2 |
| Market - Case | 2 |
| Mobile Home - Case | 2 |
| Old Factory - Case | 2 |
| Paper Mill - Case | 2 |
| Postal Office - Case | 2 |
| Printing Works - Case | 2 |
| Recruitment Agency - Case | 2 |
| Secluded Cabin - Case | 2 |
| Self Storage Facility - Case | 2 |
| Shipyard - Case | 2 |
| Slaughterhouse - Case | 2 |
| Suburban Home - Case | 2 |
| Tool Shed - Case | 2 |
| Truckyard - Case | 2 |
| Commercial targets | 3 |
| Industrial targets | 3 |
| Residential targets | 3 |
| Advertisement Agency - Burgle | 6 |
| Apartment - Burgle | 6 |
| Barbershop - Burgle | 6 |
| Beach Hut - Burgle | 6 |
| Brewery - Burgle | 6 |
| Bungalow - Burgle | 6 |
| Chiropractors - Burgle | 6 |
| Cleaning Agency - Burgle | 6 |
| Cottage - Burgle | 6 |
| Dentists Office - Burgle | 6 |
| Dockside Warehouse - Burgle | 6 |
| Farm Storage Unit - Burgle | 6 |
| Farmhouse - Burgle | 6 |
| Fertilizer Plant - Burgle | 6 |
| Foundry - Burgle | 6 |
| Funeral Parlor - Burgle | 6 |
| Lake House - Burgle | 6 |
| Liquor Store - Burgle | 6 |
| Luxury Villa - Burgle | 6 |
| Manor House - Burgle | 6 |
| Market - Burgle | 6 |
| Mobile Home - Burgle | 6 |
| Old Factory - Burgle | 6 |
| Paper Mill - Burgle | 6 |
| Postal Office - Burgle | 6 |
| Printing Works - Burgle | 6 |
| Recruitment Agency - Burgle | 6 |
| Secluded Cabin - Burgle | 6 |
| Self Storage Facility - Burgle | 6 |
| Shipyard - Burgle | 6 |
| Slaughterhouse - Burgle | 6 |
| Suburban Home - Burgle | 6 |
| Tool Shed - Burgle | 6 |
| Truckyard - Burgle | 6 |

### 8. Hustling (Fraud)

Enhancer item: Megaphone. Unique outcomes: 0. Subcrimes: 17.

| subcrime | nerve |
| --- | --- |
| Cornhole - Introduction | 2 |
| Cornhole - Lose | 2 |
| Cornhole - Win | 2 |
| Find the Lady - Introduction | 2 |
| Find the Lady - Lose | 2 |
| Find the Lady - Win | 2 |
| Pickpocket collect | 2 |
| Shell Game - Introduction | 2 |
| Shell Game - Lose | 2 |
| Shell Game - Win | 2 |
| Shill Collect | 2 |
| Snail Racing - Introduction | 2 |
| Snail Racing - Lose | 2 |
| Snail Racing - Win | 2 |
| Audience | 4 |
| Recruit Pickpocket | 4 |
| Recruit Shill | 4 |

### 9. Disposal (Illicit services)

Enhancer item: Latex Gloves. Unique outcomes: 11. Subcrimes: 50.

| subcrime | nerve |
| --- | --- |
| Biological Waste - Abandon | 6 |
| Body Part - Abandon | 6 |
| Broken Appliance - Abandon | 6 |
| Building Debris - Abandon | 6 |
| Dead Body - Abandon | 6 |
| Documents - Abandon | 6 |
| Firearm - Abandon | 6 |
| General Waste - Abandon | 6 |
| Industrial Waste - Abandon | 6 |
| Murder Weapon - Abandon | 6 |
| Old Furniture - Abandon | 6 |
| Vehicle - Abandon | 6 |
| Biological Waste - Bury | 8 |
| Body Part - Bury | 8 |
| Broken Appliance - Bury | 8 |
| Building Debris - Bury | 8 |
| Dead Body - Bury | 8 |
| Documents - Bury | 8 |
| Firearm - Bury | 8 |
| General Waste - Bury | 8 |
| Industrial Waste - Bury | 8 |
| Murder Weapon - Bury | 8 |
| Old Furniture - Bury | 8 |
| Biological Waste - Burn | 10 |
| Body Part - Burn | 10 |
| Dead Body - Burn | 10 |
| Documents - Burn | 10 |
| General Waste - Burn | 10 |
| Old Furniture - Burn | 10 |
| Vehicle - Burn | 10 |
| Biological Waste - Sink | 12 |
| Body Part - Sink | 12 |
| Broken Appliance - Sink | 12 |
| Building Debris - Sink | 12 |
| Dead Body - Sink | 12 |
| Documents - Sink | 12 |
| Firearm - Sink | 12 |
| General Waste - Sink | 12 |
| Industrial Waste - Sink | 12 |
| Murder Weapon - Sink | 12 |
| Old Furniture - Sink | 12 |
| Vehicle - Sink | 12 |
| Body Part - Dissolve | 14 |
| Broken Appliance - Dissolve | 14 |
| Dead Body - Dissolve | 14 |
| Documents - Dissolve | 14 |
| Firearm - Dissolve | 14 |
| General Waste - Dissolve | 14 |
| Murder Weapon - Dissolve | 14 |
| Old Furniture - Dissolve | 14 |

### 10. Cracking (Cybercrime)

Enhancer item: Office Chair. Unique outcomes: 0. Subcrimes: 2.

| subcrime | nerve |
| --- | --- |
| Crack | 5 |
| Brute force | 7 |

### 11. Forgery (Counterfeiting)

Enhancer item: Magnifying Glass. Unique outcomes: 0. Subcrimes: 121.

| subcrime | nerve |
| --- | --- |
| Begin ATM Key project | 0 |
| Begin Bank Check project | 0 |
| Begin Birth Certificate project | 0 |
| Begin Collection Bucket project | 0 |
| Begin Concert Ticket project | 0 |
| Begin Court Order project | 0 |
| Begin Diploma project | 0 |
| Begin Driver's License project | 0 |
| Begin Government Contract project | 0 |
| Begin ID Badge project | 0 |
| Begin License Plate project | 0 |
| Begin Medical License project | 0 |
| Begin Ordination Certificate project | 0 |
| Begin Parking Permit project | 0 |
| Begin Passport project | 0 |
| Begin Police Badge project | 0 |
| Begin Prescription project | 0 |
| Begin Skeleton Key project | 0 |
| Begin Travel Visa project | 0 |
| Step #1 : Badge mold forming | 5 |
| Step #1 : Bank Check drafting | 5 |
| Step #1 : Birth certificate drafting | 5 |
| Step #1 : Contract drafting | 5 |
| Step #1 : Diploma drafting | 5 |
| Step #1 : ID drafting | 5 |
| Step #1 : Key mold forming | 5 |
| Step #1 : Key mold forming | 5 |
| Step #1 : License drafting | 5 |
| Step #1 : License drafting | 5 |
| Step #1 : Lid drafting | 5 |
| Step #1 : Order drafting | 5 |
| Step #1 : Ordination certificate drafting | 5 |
| Step #1 : Passport cover cutting | 5 |
| Step #1 : Permit drafting | 5 |
| Step #1 : Plate pressing | 5 |
| Step #1 : Prescription drafting | 5 |
| Step #1 : Ticket drafting | 5 |
| Step #1 : Travel Visa drafting | 5 |
| Step #10 : Passport cover gluing | 5 |
| Step #11 : Passport lamination | 5 |
| Step #12 : Passport quality check | 5 |
| Step #2 : Badge casting | 5 |
| Step #2 : Bank Check printing | 5 |
| Step #2 : Birth certificate printing | 5 |
| Step #2 : Contract printing | 5 |
| Step #2 : Diploma printing | 5 |
| Step #2 : ID printing | 5 |
| Step #2 : Key casting | 5 |
| Step #2 : Key casting | 5 |
| Step #2 : License printing | 5 |
| Step #2 : License signing | 5 |
| Step #2 : Lid printing | 5 |
| Step #2 : Order printing | 5 |
| Step #2 : Ordination certificate printing | 5 |
| Step #2 : Passport latex wrapping | 5 |
| Step #2 : Permit printing | 5 |
| Step #2 : Plate background painting | 5 |
| Step #2 : Prescription printing | 5 |
| Step #2 : Ticket printing | 5 |
| Step #2 : Travel Visa printing | 5 |
| Step #3 : Badge filing | 5 |
| Step #3 : Birth certificate typewriting | 5 |
| Step #3 : Check cutting | 5 |
| Step #3 : Contract embossing | 5 |
| Step #3 : Diploma sealing | 5 |
| Step #3 : ID extracting | 5 |
| Step #3 : Key filing | 5 |
| Step #3 : Key melding | 5 |
| Step #3 : License branding | 5 |
| Step #3 : License printing | 5 |
| Step #3 : Lid lamination | 5 |
| Step #3 : Order collating | 5 |
| Step #3 : Ordination certificate stamping | 5 |
| Step #3 : Passport cover embossing | 5 |
| Step #3 : Permit cutting | 5 |
| Step #3 : Plate rubbing | 5 |
| Step #3 : Prescription typewriting | 5 |
| Step #3 : Ticket cutting | 5 |
| Step #3 : Travel Visa embossing | 5 |
| Step #4 : Badge graving | 5 |
| Step #4 : Birth certificate sealing | 5 |
| Step #4 : Check embossing | 5 |
| Step #4 : Contract stamping | 5 |
| Step #4 : Diploma signing | 5 |
| Step #4 : ID Embedding | 5 |
| Step #4 : Key forging | 5 |
| Step #4 : Key polishing | 5 |
| Step #4 : License gluing | 5 |
| Step #4 : License lamination | 5 |
| Step #4 : Lid assembly | 5 |
| Step #4 : Order embossing | 5 |
| Step #4 : Ordination certificate signing | 5 |
| Step #4 : Passport logo stamping | 5 |
| Step #4 : Permit lamination | 5 |
| Step #4 : Plate stencil cutting | 5 |
| Step #4 : Prescription signing | 5 |
| Step #4 : Ticket perforation | 5 |
| Step #4 : Travel Visa holography | 5 |
| Step #5 : Badge firing | 5 |
| Step #5 : Birth certificate signing | 5 |
| Step #5 : Check perforation | 5 |
| Step #5 : Contract signing | 5 |
| Step #5 : ID Programming | 5 |
| Step #5 : Key carving | 5 |
| Step #5 : License lamination | 5 |
| Step #5 : Lid Cutting | 5 |
| Step #5 : Order signing | 5 |
| Step #5 : Ordination certificate framing | 5 |
| Step #5 : Passport photo page drafting | 5 |
| Step #5 : Plate letter painting | 5 |
| Step #5 : Visa lamination | 5 |
| Step #6 : Badge enamel grinding | 5 |
| Step #6 : Check signing | 5 |
| Step #6 : Contract collating | 5 |
| Step #6 : Key polishing | 5 |
| Step #6 : Passport page printing | 5 |
| Step #6 : Plate drilling | 5 |
| Step #7 : Badge final polishing | 5 |
| Step #7 : Passport page trimming | 5 |
| Step #8 : Passport page stacking & folding | 5 |
| Step #9 : Passport booklet sewing | 5 |

### 12. Scamming (Fraud)

Enhancer item: Ergonomic Keyboard. Unique outcomes: 0. Subcrimes: 23.

| subcrime | nerve |
| --- | --- |
| Advance-fee Scam | 3 |
| Charity Scam | 3 |
| Delivery Scam | 3 |
| Family Scam | 3 |
| Investment Scam | 3 |
| Job Scam | 3 |
| Prize Scam | 3 |
| Romance Scam | 3 |
| Tax Scam | 3 |
| Tech support Scam | 3 |
| Vacation Scam | 3 |
| Email Farming | 8 |
| Spam : Advance-fee scam | 8 |
| Spam : Charity scam | 8 |
| Spam : Delivery scam | 8 |
| Spam : Family scam | 8 |
| Spam : Investment scam | 8 |
| Spam : Job scam | 8 |
| Spam : Prize scam | 8 |
| Spam : Romance scam | 8 |
| Spam : Tax scam | 8 |
| Spam : Tech support scam | 8 |
| Spam : Vacation scam | 8 |

### 13. Arson (Vandalism)

Enhancer item: Windproof Lighter. Unique outcomes: 16. Subcrimes: 8.

| subcrime | nerve |
| --- | --- |
| Inquire | 0 |
| Collect | 2 |
| Make Entry | 3 |
| Dampen Fire | 5 |
| Ignite Fire | 5 |
| Place Combustible | 5 |
| Plant Evidence | 5 |
| Stoke Fire | 5 |

## 5. Unlock rules, measured

A subcrime is locked until a condition is met, and the row says which `[game, measured on
the account 20 Dec 2026]`:

| crime | subcrime | unlock condition, as the row states it |
| --- | --- | --- |
| Search for Cash | Search the Beach | item: Metal Detector |
| Search for Cash | Search the Cemetery | item: Cemetery Key |
| Search for Cash | Search the Fountain | crime level 75 |
| Bootlegging | Set Up Online Store | crime level 50 |
| Graffiti | Residential District | Encounter Chase |
| Graffiti | Red-Light District | Encounter George |
| Graffiti | Financial District | Join a crew |
| Graffiti | City Center | Join a crew |
| Card Skimming | Install Skimmer | items: Spy Camera and Card Skimmer |
| Hustling | Shill | crime level 60 |
| Hustling | Pickpocket | crime level 80 |

The wiki names the same three unlock kinds for subcrimes: a special item, levelling up in
the crime, and (for Graffiti) story encounters `[wiki Crimes 2.0, game]`.

## 6. Dynamic modifiers

Several crimes carry a live modifier on each row, with a percentage in its tooltip. They
are time and status based, and they change what the same subcrime is worth at different
hours. Measured examples `[game 20 Dec 2026]`:

| crime | subcrime | modifier text | percentage |
| --- | --- | --- | --- |
| Search for Cash | Search the Trash | Trash Collection: Mondays 06:00 - 18:00 | 84% |
| Search for Cash | Search the Subway | Status: Standard | 34% |
| Search for Cash | Search the Junkyard | Crushing: Weekdays 09:00 - 16:00 | 58% |
| Search for Cash | Search the Beach | Tide: High-tide | 21% |
| Search for Cash | Search the Cemetery | Groundskeeping: Weekdays 09:00 - 17:00 | 75% |
| Shoplifting | each shop | Status: cameras recording, checkpoint enabled, guard patrolling | none shown |
| Pickpocketing | each target | build, height, weight, action, and a countdown | none shown |
| Arson | each target | alarm light, visible damage, motive, required damage | none shown |

What the percentage measures is not stated anywhere in the client bundle. That is a gap.

The shoplifting statuses measured on the eight shops: Camera recording; Both Cameras
recording; Camera recording, Checkpoint enabled; Both Cameras recording, Checkpoint
enabled; 3 Cameras recording, Checkpoint enabled; Both Cameras recording, Guard
patrolling; 3 Cameras disabled, Guard patrolling; 4 Cameras recording, Both Guards
patrolling `[game]`.

The pickpocketing targets measured: each row gives a target type (Businesswoman, Drunk
woman, Young woman, Young man, Elderly man, Elderly woman, Businessman, Thug, Student,
Homeless person, Postal worker, Jogger, Gang member, Police officer, Drunk man, Cyclist,
Sex worker, Mobster, Junkie, Classy lady, Laborer, Rich kid), a build (Average, Skinny,
Heavyset, Athletic), a height in metres, a weight in kg, an activity (Walking, Running,
On Phone, Soliciting, Cycling) and a countdown in seconds `[game, api names the 22
targets]`.

The disposal methods measured on every disposal row: Abandon, Bury, Burn, Sink, Dissolve,
with different nerve costs per method `[game, api]`.

## 7. What a row shows and does

Each subcrime row shows: its name; its nerve cost; a cooldown strip of seven day letters
where the crime has a weekly window; a status or modifier line in its tooltip; and one
button that names the action and its nerve cost. When the row cannot be used, the button
carries the reason instead of the action: the exact strings are in section 8.

## 8. Refusal strings, verbatim

These are the strings the client bundle carries for a refused attempt. They are quoted
because they are what the player sees when a mechanic blocks them, not as copy to copy.

| constant | string |
| --- | --- |
| NERVE_INSUFFICIENT | "You don't have enough nerve" |
| CRIME_LEVEL_INSUFFICIENT | "Your skill level is not high enough" |
| MISSING_REQUIRED_ITEM | "You don't have the required item" |
| MISSING_REQUIRED_ITEMS_PLURAL | "You don't have the required items" |

Measured variants that carry the item name: "You don't have the required item: Metal
Detector", "You don't have the required item: Cemetery Key", "You don't have the required
items: Spy Camera and Card Skimmer" `[game]`. Measured variants that carry the level:
"Requires crime level 75", "Requires crime level 50", "Requires crime level 60",
"Requires crime level 80" `[game]`.

## 9. The counters

Each crime screen carries three counters: successes, fails and critical fails. Each has a
tooltip in the form `label: count (percent%)`, where the percent is the count divided by
total attempts, and an aria-label `count label` `[js]`. Measured values on 20 Dec 2026:
Search for Cash 67 / 20 / 2, Bootlegging 13 / 0 / 0, Graffiti 4 / 1 / 0, Shoplifting
9 / 1 / 0, Pickpocketing 9 / 8 / 1 `[game]`.

## 10. The data the client asks for

The crimes app is a React bundle loaded into the page, with hash routes per crime
(`#/searchforcash`, `#/bootlegging`, and so on for the thirteen routes). It reads its data
from `page.php?sid=crimesData&step=hub`, which returns the thirteen crime types with each
one's current level and next-level progress, plus the player's nerve, money and name. The
request needs the page's `rfcv` token, which the page exposes as `window.addRFC(url)` and
also as the `rfc_v` cookie `[js, measured]`.

Nerve changes arrive over the site websocket: the app listens for a `sidebar` event named
`updateNerve` and a `syncRecoveringNerveWithSidebar` window event `[js]`.

## 11. Rift City notes

Our build already has thirteen crimes in `rift/systems/crimes.js`, in the same six
categories, with our own names and numbers where Torn's are not readable. The rebuild in
front of us is the thirteen crime screens. This file is the numbers side of that work;
the page side is `docs/torn/pages/crimes.md`.

What the build has to reproduce from this file: the thirteen crimes and their categories;
every subcrime with its nerve cost; the unlock conditions; the three counters; the
refusal behaviour; and the dynamic modifier concept, even where the percentage's meaning
is still a gap.

## 12. Open questions

- What the modifier percentage measures (success chance, reward multiplier, or both).
- The success formula and the per-subcrime success rates.
- Crime skill level thresholds and the progress curve.
- When a failed attempt sends the player to jail, and for how long.
- The reward tables per subcrime, and what the unique outcomes pay.
- The enhancer item's exact effect per crime.
- Whether the three counters reset, and when.

Each is also a line in `gaps.md`.
