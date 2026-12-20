# System: The bars (S2: energy, nerve, happy, life)

Status: `api`, `wiki`, `measured`. Self-contained.

## 1. What it is

Four bars sit in the sidebar's Information panel and are the game's rate limits: energy pays
for training, attacking, reviving and searching; nerve pays for crimes and busting; happy
multiplies training gains; life decides whether you survive an attack. Everything a player
does is a spend from one of these four.

## 2. The four bars, measured on the account

| bar | current | maximum | increment | interval | source |
| --- | --- | --- | --- | --- | --- |
| energy | 10 | 100 | 5 | 900 s | `[api]` |
| nerve | 8 | 17 | 1 | 300 s | `[api]` |
| happy | 100 | 100 | 5 | 900 s | `[api]` |
| life | 150 | 150 | none | none | `[api]` |

The account is a standard (non-donator) account at level 3, which is why energy caps at 100
and regenerates on the 15-minute interval rather than the donator's 10-minute one `[api]`
`[wiki Energy]`.

## 3. Energy

**Regeneration.** 5 every 15 minutes up to 100 for a standard account, or 5 every 10 minutes
up to 150 for a donator; the bar fills from empty in five hours either way `[wiki Energy]`.

**What refills it, and what each refill costs** `[wiki Energy]` unless marked otherwise:

| source | energy | cost or limit |
| --- | --- | --- |
| Xanax | 250 | a drug dose; overdose empties the bar |
| LSD | 50 | a drug dose |
| Energy drinks | 5 to 30 base, x1.5 in a faction | 2 hours of booster cooldown each |
| Feathery Hotel Coupon | fills the bar (150 donator, 250 with the Ugly Energy book) | 6 hours of booster cooldown |
| Green Easter Egg | 500 | 6 hours of booster cooldown, untradeable |
| Point refill | fills the bar to maximum | 30 points, once a day `[measured points page]` |
| Job points | 3 to 7 per job point depending on the company special | 100 job points a day on energy specials, reset at 00:00 TCT |
| MSC stock benefit | 100 per block, up to 1,000 | collectable every 7 days |
| Inactivity refills | a full refill | one per week of inactivity, maximum 100 held |
| Quarterly newsletter | 250 | one-time link per newsletter |
| Torn Anniversary logo | 50 | 15-minute cooldown, 10 uses |

The maximum energy a player can hold at any moment is 1,000 `[wiki Energy]`.

**What spends it** `[wiki Energy]`: gym training 5 to 50 per train depending on the gym;
attacking 25; reviving 25 to 75 depending on the faction's Fortitude branch; searching the
dump 5; praying 5; a games console 5; hunting in South Africa 10 plus $500.

**What empties it** `[wiki Energy]`: overdosing on certain drugs; Shrooms costs up to 25;
a Horse's Head parcel; radiation poisoning from a Dirty Bomb.

## 4. Nerve

**Regeneration.** 1 every 5 minutes until the bar is full `[wiki Nerve]`. Above the maximum it
neither resets nor increments, and there is an internal cap of 32,767 `[wiki Nerve]`.

**The bar's size.** The natural nerve bar grows with crime experience in steps of 5, and only
the natural part reflects crime experience `[wiki Nerve]`. On top of that: up to +10 from
merits, up to +40 from faction Nerve upgrades, and company specials (+10 Unflinching at a 5*
Amusement Park, +10 Carnage at a 5* Meat Warehouse, +15 Buzzed at a 10* Pub) `[wiki Nerve]`.
The bar updates when the crimes page is visited `[wiki Nerve]`. The measured account has a
maximum of 17 `[api]`.

**What refills it, and what each refill costs** `[wiki Nerve]`: 30 points for a full refill,
once a day; Cannabis 8 to 12; LSD 5; a Red Easter Egg 250; Herbal Releaf stock 50 per block
every 7 days; alcohol bottles; job specials at 1 to 25 job points; the 10* Pub "Liquid
Courage" refills the whole bar for 25 job points.

**What spends it** `[wiki Nerve]`: crimes, at the crime's nerve cost; busting yourself out of
jail costs half the bar; busting another player costs 5; organised crimes cost no nerve.

**What empties it** `[wiki Nerve]`: overdosing; a Dirty Bomb, unless a Hazmat Suit is equipped.

## 5. Happy

**Regeneration.** 5 every 15 minutes to the base maximum, 480 a day `[wiki Happy]`. Above the
base maximum happy is temporary and resets at :15, :30, :45 and :00 `[wiki Happy]`. The
temporary ceiling is 99,999 `[wiki Happy]`.

**The base maximum.** Every player starts at 100 and the property raises it `[wiki Happy]`.
With staff, the wiki gives: Shack 100, Trailer 165, Apartment 188, Semi-Detached House 275,
Detached House 500, Beach House 650, Chalet 725, Villa 800, Penthouse 1,150, Mansion 1,725,
Ranch 1,925, Palace 2,550, Castle 3,475, Private Island 5,025 `[wiki Happy]`. The API's
property endpoint carries its own base happy figure per property, which is the figure without
staff and is not reconciled here (see the properties file and the gap line below) `[api]`.

**What refills or raises it** `[wiki Happy]`: Box of Tissues 5 to 20 up to 20% of maximum;
Erotic DVD 2,500, or 5,000 at a 10* Adult Novelties; Yellow Easter Egg 10,000; Feathery Hotel
Coupon 500; Ecstasy doubles happy; a Strippogram Voucher gives a target 2,500; the EVL stock
benefit 1,000 per block every 7 days; a game console, television, CD or MP3 player converts
energy into happy; candies give 25 to 250; drugs give 50 to 500.

**What spends it** `[wiki Happy]`: every gym train costs 40 to 60 percent of the energy spent,
halved by the 3* Fitness Center passive `[wiki Happy]`; overdosing empties it; a property's
unpaid fees erode the maximum, measured as 1% per $50m of unpaid fees on a Private Island down
to zero at $250m `[wiki Happy]`.

## 6. Life

- Life is a current and maximum pair, measured at 150/150 on a level 3 account `[api]`.
- Life does not regenerate on a timer; healing is medical items and hospital `[api]` `[wiki
  Hospital]`.
- Opium recovers up to 50% of maximum life and is affected by medical effectiveness
  `[wiki Hospital]`.

## 7. Gates

- None. The bars exist from the first minute.
- Nerve gates crimes and busting; energy gates training, attacking and reviving; happy gates
  nothing directly but sets training gains; life gates surviving combat.

## 8. Open numbers

| # | missing | how to get it |
| --- | --- | --- |
| B1 | the life maximum formula (what raises it: level, merits, faction) | the wiki has no formula; sample the maximum across levels on the account |
| B2 | the exact happy-to-training-gain formula | the wiki says the effect is significant and unpublished |
| B3 | the API's base happy per property against the wiki's with-staff table | call the properties endpoint and compare row by row |
| B4 | the donator energy cap of 150 against the 1,000 ceiling: which applies to a donator at high level | measure on a donator account |
| B5 | whether energy and nerve refills share a daily reset moment or each have their own | refill both on the same day and watch the reset |
