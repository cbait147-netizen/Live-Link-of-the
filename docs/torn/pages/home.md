# Page: Home

Status: `measured` at 1280 on 20 Dec 2026. Self-contained.

## 1. Address and entry

- Sidebar item: Home, or the game's logo. Address: `/index.php` `[measured]`.

## 2. Header

Heading "Home", with "Personal stats" and "Log" links beside it, and a Tutorial control
`[measured]`.

## 3. What the page states about itself

"This is your home, you can get here at any time by clicking it on the navigation panel. It shows
most of your details, for instance your attacking stats and the property you are living in. If
you ever need information about yourself, here's where to come." `[measured]`

## 4. The panels, in page order

Measured in this order on the account `[measured]`:

1. **Property Information** — the property name, its cost, and its fees. Measured: "Property
   Shack", "Cost $0", an empty fees line.
2. **Latest Attacks** — the last five fights as sentences, measured as "7abaleso mugged
   gubnajohn for $51", "7abaleso hospitalized 666yygr", "7abaleso attacked 666yygr". So each line
   is attacker, verb, target and the result `[measured]`.
3. **Equipped Weapons & Armor** — the equipped items with the same two numbers the items page
   shows on a weapon card, measured as 39.95 / 44.40, 14.38 / 56.36, 19.95 / 56.51 `[measured]`.
4. **Job Information** — job, rank, income and job points. Measured: "Job Army", "Rank Private",
   "Income + $125", "Army points 9" `[measured]`.
5. **Criminal Record** — a count per crime category, measured: Criminal offenses 102, Vandalism
   4, Theft 85, Counterfeiting 13, Fraud 0, Illicit services 0, Cybercrime 0, Extortion 0,
   Illegal production 0, Organized crimes 0 `[measured]`.
6. **Faction Information** — faction name and days in faction. Measured: "None" and "N/A"
   `[measured]`.
7. **Personal Perks** — a numbered list of active item and other perks, measured as
   "Personal Perks (3)" with "Enhancer: + 5% Search for cash crime exp & skill gain (Glasses)"
   `[measured]`.
8. **General Information** — Name with id, Money, Points, Level, Rank with position, Life, Age,
   Marital status, Networth. Measured: 7abaleso [4591124], $144,200, 0, 3, "#3 Inexperienced
   Accomplice", 150 / 150, 54, Single, $3,020,511 `[measured]`.
9. **Working Stats** — manual labor, intelligence, endurance and a total. Measured: 15, 5, 10,
   total 30 `[measured]`.
10. **Battle Stats** — strength, defense, speed, dexterity with a percentage each, and a total.
    Measured: strength 65 +0%, defense 11 +0%, speed 11 +0%, dexterity 11 +0%, total 98
    `[measured]`. The percentage is the modifier the API reports separately `[api]`.
11. **Skill Levels** — the crime skills with fractional levels, measured: Search for Cash 8.36,
    Shoplifting 3.40, Bootlegging 2.76, Pickpocketing 2.41, Graffiti 1.98 `[measured]`.
12. **Latest Events** — the last few events as sentences, measured as "You have received a Stock
    Ticker in exchange for 50 points", "Apocolypse_ successfully busted you out of jail"
    `[measured]`.

## 5. What the build must reproduce

Twelve panels on one screen, each a compact read of a system that has its own page: property,
attacks, equipment, job, criminal record, faction, perks, general, working stats, battle stats,
skill levels, events `[measured]`. The panel set is the build's home screen contract.

## 6. States

- **Everything populated**: the account measured above `[measured]`.
- **No faction, no property**: the panels stay and show "None" and "N/A" `[measured]`.
- **Empty attack or event list**: not reached `[gap]`.
