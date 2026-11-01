# Rift City — local build

A working, self-contained copy of the Rift City app: the crime/gym/PvP sim
originally published at
`site-3cdb25f4b3ae42fab1b655d78ea9c88c.freebuff.page`.

## What is original and what is new

- `index.html`, `assets/index-*.js`, `assets/index-*.css` are the published
  app's own files. Every screen, label, colour and layout is therefore
  identical to the live site, including its phone layout. The bundle carries two
  small edits: shop rows and shop buy-back prices now read the market price
  map the UI already understood, and three sentences that claimed "fixed
  prices" say what actually happens. `assets/original/` holds the untouched
  bundle for comparison.
- `shim.js` is new. The live app was a thin client whose game logic and saves
  lived on its own server (`GET /api/me`, `POST /api/action`). That server was
  not published, so the shim implements the same contract in the browser. The
  React app is untouched and still believes it is talking to a server.

## Run it

```bash
python3 -m http.server 3000 --bind 0.0.0.0
# open http://localhost:3000
```

No build step and no dependencies. Any static host works.

## Prices

Every tradable item has its own market, held in the save as `market[id]` =
`{ d, s, p }` for demand, supply and price. Buying drains supply and fires
demand, so prices climb; selling restocks the shelves and cools demand, so they
fall. Both drift back toward normal on fixed half-lives (7 hours for demand, 11
for supply), and the price closes part of the gap to fair value on every tick
with a little momentum, so a run of buying overshoots instead of easing in and
stopping dead.

The rails at 0.45x and 2.8x the base price are now asymptotic: `softKnee()`
compresses the curve towards them instead of clamping it flat, so extra supply
or demand still shows up in the number even when the market is pinned. How hard
an item reacts is per category — cheap consumables are twitchy (drugs 1.3),
weapons and armour are sticky (0.62/0.66) — and a trade's own direction always
wins: a sale can never lift a price, a purchase can never cut one.

Listings are a real two-sided market. Every listing carries a `sellsAt`, set
from its own asking price against the live market: a fair ask fills in minutes,
a greedy one waits, and an ask above 2.2x the live price counts as a stale sell
order and is re-queued every 6 hours. Each listing then fills on its own timer,
so a shelf of cheap asks cannot starve an expensive but fairly priced one. Big
lots fill in tranches of 3-8 units rather than vanishing at once, a sale pays you
in cash, is logged in Events and fires demand on the market, and other sellers'
listings fill the same way, so the shelf churns and their stock moves the price.
A brand-new game starts with the shelf full but untouched: the world you walk
into has not been discounted for you.

The UI reads `state.prices[id]` (a multiplier per item), so shop rows, the
buy-back price, the assessment of item value and the duty-free list abroad all
move together.

## Shop shelves

Prices are one limit on a shop; stock is the other. Every shop keeps its own
count of every item it sells — `shopStock[shop][id]` in the save — with a cap
and a per-unit refill time, and the count climbs continuously as the clock runs.
A shop is therefore a rate limit rather than a wall: empty the shelf and the
next unit is minutes away, so the decision is *what to take now and what to
come back for*, not whether you can shop at all.

| category | shelf | one unit takes | full shelf |
| --- | --- | --- | --- |
| weapon | 3 | 45m | 2h15m |
| armour | 3 | 30m | 1h30m |
| medical | 15 | 5m | 1h15m |
| drug | 10 | 10m | 1h40m |
| booster | 8 | 8m | 1h04m |
| collectible | 4 | 20m | 1h20m |

Buying drains the shelf it came from, so the same item in two shops has two
counts — running Bits 'n' Bobs out of small first aid kits leaves the Night
Pharmacy's shelf untouched. The shop row shows `Stock 6/10`, a sold-out row
reads *Sold out — restocks in 8m* and disables its buttons, and the buy action
refuses an order the shelf cannot fill ("Only 4 Xanax left on the Night
Pharmacy shelf.") instead of silently giving you a partial one. The UI renders
straight from `state.shopView`, which the same tick that refills the shelf
rebuilds, so what the row says and what the action enforces cannot disagree.
Duty-free goods abroad are not shelved. A buy action that does not name a shop
comes off the first shelf that stocks the item.

## Selling to shops

The **Sell** button on a row in Items is the only counter that buys: shop pages
stay buy-only, so there is one price to reason about and no second screen to
keep in step. Shops are a dump, not a market — they buy to resell, so
`sellPrice()` pays **half of the item's base price**, and never more than half
of what the shop is charging right now:

    Math.round(min(itemPrice(s, id), ITEMS[id].price) * SELL_SHARE)   // 0.5

That single cap is the whole anti-farming rule, and it holds from both sides.
Buy anything at a counter and hand it straight back and you lose half, however
hot the market is: a purchase can push the price to 2.8x and the counter still
offers half of base. The cap also means a crash-and-rebuy loop cannot pay —
buying pushes demand and supply in the direction that makes your next sale
worse, so a repeated buy/sell cycle settles into a steady loss instead of a
gain (`test/market.js` runs eight of them and needs every one to end poorer).

What still pays is **trading**: catching a bargain on the player market (an
under-priced listing, or stock you bought before a spike) and flipping it pays
a slim margin — the counter offers half of base, so a bargain at 40% of base
nets about a quarter. Asking for the real price means listing it yourself and
waiting for a buyer, which is the point: profit belongs to the player market,
not to a shopkeeper. Both prices come from one function, `sellPrice()`, and the
UI mirrors the same arithmetic in `Or()` for the "Sells for" line, the Sell
button and the "Shop pays you" line on shop rows.

## Property

Properties are deeds, and deeds are tradable. The estate agent's price (the
"Buy" column on the Properties page, and each property's `buy` value) is fixed
for all time — supply and demand never touch it, so it is the anchor every
other number is measured against. What does move is the resale price: each
property type has its own `propertyMarket[id] = { d, s, p }`.

The agent sells deeds outright and **does not rent**: there is no hourly rent,
and its "Rent" column and button are gone. Rent exists only between players, in
the **Deed market** — a page of its own, opened from the Deed market panel on
the Properties page — where deeds can also be bought, sold and listed.

Supply there is not a running tally — it is the number of deeds of that type
already on the shelf (`100 + 6` per listing). That makes listing and withdrawing
exactly reversible: list a deed and the resale price eases by a fixed proportion,
cancel it and the price is restored to the cent, no matter how many times you do
it. Only a completed sale is demand. Resale follows the agent price through the
same soft knee, bounded at 0.6x-1.9x, and drifts back to 1x over the hours.

Other sellers' deeds find buyers too (cheapest ask first), so the shelf is not
wallpaper: it churns, and that churn moves the market.

You can own as many deeds as you like, and the agent has no one-per-customer
rule: it will sell you the same property as many times as you can pay for it.
Each purchase is a separate deed, so a second island can be lived in, listed or
rented out independently of the first. The **Deed market** panel under the
estate agents on the Properties page opens the market in its own page:

- **My deeds** — every deed, its resale value against what you paid, and
  whether it is empty, listed or tenanted. Live in any of them, list one for
  sale at your own asking price, or offer it for rent.
- **For sale** — deeds other players are selling, compared with the agent price
  and the current resale market. Buy at their asking price; it becomes your deed.
  Each row also has a **Move in** button: it is only live when you already own a
  free deed of that property, and moving in takes you to yours, not the listing.
- **For rent** — places other players rent out, with the market rent alongside.

Selling is not instant and not guaranteed: a listing is only paid when a buyer
is actually waiting. Each property type has a small pool of buyers, and a fresh
one turns up every 90 minutes; a due listing with nobody to sell to goes back in
the queue. A price at or under the market finds a buyer in minutes, a greedy one
can sit for days. No buyer pays more for a used deed than the agent charges for a
new one, so a pumped resale price cannot be cashed out: buy at the agent's price
and a round trip always loses the 4% fee. Buy low from another player and sell
into a hot market for a profit — or overpay and take the loss.

If you want out now, every deed has a **Sell now** button: the agent takes it
off your hands immediately for 80% of the current resale market, capped at 80%
of the agent's own price. The cap is what keeps the buyback honest — it means a
deed bought from the agent can never be sold straight back at a profit, and
repeated buy/sell cycles settle on a price rather than pumping it upward. It
also drives one unit of demand out of the market per buyback, exactly undoing
the demand that buying the deed created.

Every deed you hold also costs **upkeep**: 0.6% of its current resale value
every week, home included, taken from your pocket and then from the current
account. It is the one cost in the game that grows with a portfolio, so property
is a place to live and rent out rather than a free warehouse for cash.

### Fit out

The **Fit out** tab of the Deed market is where money turns into battle stats. A
**Recovery suite** lifts the happiness ceiling — the multiplier on every training
session — by 5,000 a level, and each level costs 55% more than the one before
($500,000, $775,000, $1.2M, and so on). The ladder is capped at 20 levels: the
last one costs $2.07B and the whole run of twenty is $5.82B, which takes the
ceiling from 50,000 to 150,000. You need a home of your own to install one, and
the suite is yours: sell the house and it stays with you.

Until you buy suites, happiness stops at 50,000 no matter how many drugs you
stack, because that cap is the exchange rate between cash and power. The tick,
the drugs that fill the bar and the training multiplier all read the bought
ceiling, so a suite turns cash into a permanently bigger stack. The price curve
is the brake: level 10 costs $25.8M on its own and the ceiling only reaches
100,000 by then, so each level buys a little less than the last. At level 20 the
ceiling stops at 150,000 — a full stack is worth **+198%** gym gains against the
unfitted 50,000 — and the button reads *Fully fitted* rather than offering a
level that does not exist.

A drug or booster that can no longer move either meter is refused instead of
being eaten: when energy is at the 1,500 stack cap and happiness is at the
ceiling, the Items page's Take button reads *Max cap hit* and tapping it only
notifies you. The action itself fails with `Max cap hit`, so no other path can
burn a pill for nothing.

Rent is weekly. A tenant pays a week up front when they move in, then every 7
days; if you rent from another player and cannot cover a week, you are evicted
to the street. The landlord's guarantee is the same in reverse: tenants can give
notice, so a rented-out deed is not an annuity.

## Bank

Rift City Mutual has its own tab in the side slider (**Bank**, under
**Properties**). It has a current account — deposit cash, withdraw it — with no
monthly fee.

Cash in your pocket is **muggable**: lose a fight and the winner takes **15% of
the cash you are carrying**. The money does not evaporate — it lands in the
winner's own wallet, and a rival holding any of your cash stays on the target
list (flagged "Holding $X of your cash") through **New targets** and the
two-minute roster top-up until you beat it back out of them. Each win against
them takes 10–25% of what they carry and reduces what they owe you by the same
amount, so a bad night is recoverable rather than a write-off. Money in the
current account, in a fixed-term plan or in the property market is untouched by
a beating, so the account doubles as a place to park a bankroll before you go
looking for trouble. (The interest below is the other reason to keep it there.)

**Transfers.** Send money to any player in the city by name: rivals, the Hall of
Fame, prisoners, landlords, tenants, deed sellers. The fee is 3% of the amount
with a $25 floor, charged on top, so the recipient receives every cent you sent
and your account is debited the amount plus the fee. It is irreversible and
there is no recall.

**Loans.** The bank lends against a credit score (300–850, starting at 620) and
your net worth — cash, items, deeds and the bank, minus what you already owe —
and the limit is half of that, scaled by the score, so borrowing does not raise
your own facility. Each week's interest is added to the balance before the
instalment is taken, which is why a loan is a real cost and not free credit. The rate runs
from 0.60% a week at 850 down to 2.00% at 300, and the money is paid into your
account over a 4, 12 or 26-week term at a level weekly instalment. Instalments
are direct-debited when due — the account first, then the cash in your pocket.
A missed instalment adds 3% to the balance, costs 35 credit points and puts you
in arrears, where the bank will not lend or take new investments and offsets 35%
of your deposits against the debt each week. Paying on time is +2 points,
clearing a loan is +10.

**Daily interest on the current account.** Whatever is deposited in the current
account earns **0.04% a day**, compounded daily and added by itself, whether you
are online or not (up to 120 days of offline time at once). It is paid on the
balance only — cash in your pocket earns nothing — and it is a safe place to
park a bankroll, not an investment: every fixed term pays more, and a loan
costs more per week than the account earns.

**Four plans.** On top of that, money can be locked into one of four fixed terms
for a better rate. On the day a term ends the principal plus the profit pays
itself into your current account — nothing to sell, no price to watch. The
longer the lock, the better the weekly rate.

| Plan | Locked | Pays | Profit on $10,000 |
| --- | --- | --- | --- |
| 2-week Bond | 2 weeks | 0.45% a week (≈26% a year) | +$90 |
| 4-week Term Deposit | 4 weeks | 0.70% a week (≈44% a year) | +$283 |
| 8-week City Bond | 8 weeks | 0.95% a week (≈64% a year) | +$786 |
| 13-week Long Bond | 13 weeks | 1.20% a week (≈86% a year) | +$1,677 |

Rates are quoted weekly because a week is this game's unit of time; the yearly
figure is what the weekly rate compounds to. Typing an amount into a plan's box
reprices its expected profit line before you commit. The minimum is $1,000.
Every plan is fixed-rate and cannot lose money. Breaking one before its term is
up returns the principal less 2% and forfeits the profit; leave one alone and it
pays out by itself, even while you are offline. Saves made before the funds were
removed are closed out at their last market value, and an old savings balance is
moved into the current account the first time the bank is opened.

## Gym

A session costs 50 energy and **4 happiness for every point of gain it pays,
with a floor of 140**, and the gain per session grows with level and with the
happiness you are holding at the time — then it is halved, so stats climb at half
the pace of the live site. Pricing the session off the gain it buys is what keeps
one exchange rate across the whole game: a point of battle stat costs about four
happiness, which at **$400 a bottle of Cannabis — 240 happiness, so $1.67 a
point — is about $6.70 of mood**, whatever your level and however big the bar
you are holding.

The stack therefore buys *size*, not a discount. A full 50,000 bar pays a 1,200
happiness session for 300 stats; a beginner's 500 bar pays the 140 floor for two.
Charging a share of the stack instead — the previous rule — quietly inverted
that: a full tank trained at about 8 happiness a stat and a thin one at dozens,
so stacking mood made training cheaper rather than bigger, and a player whose
money ran out mid-session was left with a half-empty bar and a third of the
stats. Energy is the throughput limit again, and cash is the price of the
happiness that fills it.

The shelf is the other limit, and it is the one that makes a bottle price a sink
rather than a wall: a drug shop stocks ten of something and refills one every ten
minutes, so how much a player can train in a day is set by supply, not by the
price. Raising the price of Cannabis moves money out of the economy without
costing anyone their gains; raising the happiness a session costs does the
opposite. The four stats are listed as
full-width rows rather than a grid of boxes: label and current value on one
line, the description under it, and the buttons beneath on a phone (beside the
text on a desktop). Each row carries two buttons: **Train +N** spends exactly
one session for 50 energy and that session's happiness price, and **Max Train**
spends the whole bar in a single action.

Max Train is deliberately different: it runs one session per 50 energy, and each
session is priced off the gain it would pay at the bar it meets — four happiness
a stat, never under 140 — so the price falls as the tank drains with the gain it
buys. When happiness is the shorter bar the run
empties it — down to the sliver too small to pay for another session — so the
multiplier drops and the player has to restock with drinks and drugs. When energy
is the shorter bar the run stops at what the energy can use and leaves the rest
of the bar alone: burning happiness it cannot turn into sessions would only
punish a player for stocking up. Every session in the
run is paid at the multiplier the bar averages over the run, not at the starting
peak, so one big train pays a steady amount per session instead of a burst on the
first and crumbs on the last. The gym tier multiplier is not touched: it comes
from the gym the player qualifies for and stays put.

**Momentum** is the second half of the reward: a Max Train also pays 2% of the
stat as it stood before the run, rounded down, on top of the session gains. It is
paid **once per run, never per click** — a single Train pays base gain only — so
the percentage cannot be farmed by clicking the bar down by hand. It is also
capped at four sessions of base gain, which keeps a huge stat from turning the
percentage into a runaway: above roughly two hundred sessions of base gain the
cap is what you get, and below it you get the full 2%.

Both actions go through the same rules: the per-train mission counter,
`stats.trains` and the training awards advance once per session, and neither can
run you past zero.

## Saving

Progress is saved in `localStorage` under `riftcity.save.v2`, so a phone and a
desktop browser each keep their own city. Open `/?reset=1` to start over.

## Differences from the live site

- **Accounts/PvP:** the live game authenticated with Freebuff and matched real
  players. Here there is no account and no server: rivals, prisoners, market
  sellers and the Hall of Fame are simulated locally. Every other system —
  crimes, nerve, gym/happiness maths, combat, hospital, jail/bail/busting,
  items, shops, player market, jobs, education, properties, travel, factions,
  missions, merits and awards — runs with the app's own numbers.
- **Sign out** does nothing, because there is no account to sign out of.
- Content tables (crimes, items, gyms, jobs, courses, properties, factions,
  destinations, merits, awards, missions) were recovered from the app's bundle
  and are reproduced exactly.

## Tests

```bash
node test/harness.js   # boots the real bundle in jsdom, walks all 19 sections, runs key actions
node test/actions.js   # all 28 server actions, including travel, jail, market and losing a fight
node test/theme.js     # titled boxes carry the themed accent band
node test/market.js    # buying raises prices, selling drops them, shelf stock and
                       # the counter's half-price cap, UI follows
node test/deeds.js     # deeds, resale market, weekly rent, eviction
node test/property-ui.js  # the Deed market page drives those actions
node test/economy.js   # listings sell to real buyers; list/cancel cannot ratchet a price
node test/housing.js   # no agent rent; sell-now buyback price, cap, and no farming
node test/bank.js      # transfers, loan servicing, the four plans, and the Bank tab
node test/balance.js   # fight win-rate and gym-progression probe
```

`node test/measure.js` breaks fights down into hit rates and damage per side.

## Economy simulation

`sim/` drives the real action handlers headlessly (jsdom, virtual clock, seeded
RNG) and produces a three-month report.

```bash
npm run sim          # 90 days x 4 logins, plus the exploit probes, then the report
```

- `sim/sim.js` — the runs: a clicking player, a Max Train player, an investor and
  a one-login-a-day casual player. Every cash movement is accounted from the
  game's own event log.
- `sim/probes.js` — targeted exploits (deed resale, loan/deposit spread, listing
  sales, smuggling, drug market impact, gym comparison, job pay).
- `sim/report.js` — writes `artifacts/economy-report.md` and a charted
  `artifacts/economy-report.html`.
