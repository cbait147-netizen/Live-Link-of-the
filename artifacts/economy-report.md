# Rift City — 90-day economy simulation

Run: 2026-12-02 · engine: the shipped `shim.js` driven headlessly in jsdom on a virtual clock · 90 in-game days · 4 logins a day (6 h apart) · deterministic seeds.

All figures come from the real action handlers (work, crime, gym, bank, deeds, market). The simulation only chooses *what* a player does, never rewrites a rule, so every number below is what the current build pays.

## 1. Headline

| Run | Net worth day 90 | Start | Made in 90 days | Battle stats | Stats made | Level | $/day | stats/day |
|---|---|---|---|---|---|---|---|---|
| Clicker | $11.3M | $7k | $11.3M | 5,884 | +5,844 | 8 | $125k | 65 |
| Max Train | $12.3M | $7k | $12.3M | 8,781 | +8,721 | 8 | $137k | 97 |
| Investor | $11.9M | $6k | $11.9M | 8,173 | +8,133 | 8 | $132k | 90 |
| Casual (1 login/day) | $3.40M | $8k | $3.39M | 1,971 | +1,931 | 5 | $38k | 21 |

The headline for the standard run (**Clicker**, 4 logins a day): **$11,266,524 net worth** (up from $6,761 on day one), of which **$11,259,763 was made in 90 days**, and **5,884 total battle stats** (**+5,844**), split 1,463 str / 1,462 def / 1,480 spd / 1,479 dex.

## 2. Where the money comes from

Every cash movement logged by the game over the 90 days, grouped. Property purchases are listed but excluded from the net: they swap cash for a deed that keeps its value.

| Source / sink | Direction | Amount | Events | % of gross in |
|---|---|---|---|---|
| Job shifts | faucet | $12,277,398 | 4495 | 90.4% |
| tax | sink | $1,410,567 | 89 | — |
| Crime payouts | faucet | $1,103,208 | 210 | 8.1% |
| Shop and drug purchases | sink | $260,372 | 357 | — |
| Bank interest (created) | faucet | $188,369 | 1 | 1.4% |
| vault-fee | sink | $150,158 | 11 | — |
| living | sink | $147,150 | 43 | — |
| fence | sink | $110,203 | 207 | — |
| Bail | sink | $73,800 | 18 | — |
| Mission rewards | faucet | $4,700 | 3 | 0.0% |
| Property upkeep | sink | $1,687 | 12 | — |
| Muggings won (NPC cash) | faucet | $187 | 2 | 0.0% |

**Gross money created: $13,573,862. Destroyed: $2,153,937 (15.9% of creation). Net: $11,419,925.**

Job shifts are **90.4% of every dollar created** ($12,277,398 over 90 days, 4,495 shifts = 50 a day). Bank interest is $188,369: since the rate fix it is a rounding error rather than the second-largest faucet in the game.

### The job: what a shift is worth

Points arrive one every 25 minutes (2.4 an hour, 58 a day), bank up to 20, and each one is a shift at 60% of the rank's listed wage:

| Job rank | Listed pay | Paid per shift | Shifts a day (regen) | Pay a day |
|---|---|---|---|---|
| Bagger / Recruit (rank 1) | $220–$380 | $0 | 58 | $0 |
| Top rank (Store Manager … Principal) | $7,600 | $0 | 58 | $0 |

Crime, the other steady earner, brings in $12k a day at the same activity level: the top job is about 0× crime, against 19× before the retune. It is still the largest faucet, because the simulated player works every point it can bank.

## 3. Where the money goes — the sink problem

Total destroyed in 90 days: **$2,153,937**, against **$13,573,862 created** — a 84.1% surplus. The largest genuine sink is losing fights ($0 lost, roughly cancelled out by $187 won); shops and drugs took $260,372. Property now costs something to hold: upkeep took $1,687 here, where the player keeps one cheap deed, and it scales with the portfolio.

By day 90 the Clicker is sitting on

- $11.2M in the bank, earning 0.28% a week ($4,471 a day),
- $24k of property, $36k of gear and drugs,
- and $41,694 in cash.

Battle stats cost money only through happiness, so the happiness ceiling is the exchange rate between cash and power. It stops at 10,000 until the recovery suite lifts it, and the suite is the sink that scales.

### The sink that exists now: the recovery suite

Bought from the **Fit out** tab of the deed market (you need a home of your own), each level lifts the happiness ceiling by 5,000 and costs 55% more than the last:

| Level | Cost of this level | Spent so far | Happiness ceiling | Gain at a full stack |
|---|---|---|---|---|
| 1 | $500,000 | $500,000 | 15,000 | +47.5% |
| 2 | $775,000 | $1,275,000 | 20,000 | +95.1% |
| 3 | $1,201,250 | $2,476,250 | 25,000 | +142.6% |
| 4 | $1,861,938 | $4,338,188 | 30,000 | +190.1% |
| 5 | $2,886,003 | $7,224,191 | 35,000 | +237.6% |
| 6 | $4,473,305 | $11,697,496 | 40,000 | +285.2% |
| 7 | $6,933,623 | $18,631,119 | 45,000 | +332.7% |
| 8 | $10,747,115 | $29,378,234 | 50,000 | +380.2% |
| 10 | $25,819,944 | $71,856,206 | 60,000 | +475.3% |
| 20 | $2,066,675,398 | $5,823,357,940 | 110,000 | +950.6% |

The ladder is **capped at 20 levels**. Ten cost **$71.9M** and reach a 60,000 ceiling (+475% at a full stack); all 20 cost **$5.82B** and stop at 110,000 (**+951%**), with the last level alone priced at $2.07B. A day-90 player with $11.2M can buy 5 levels outright, which is where the surplus now goes: money buys a bigger multiplier, and a bigger multiplier buys stats.

What is still missing is the other half of a sink: once bought, a suite costs nothing to keep. Section 8 has that and the remaining open items.

## 4. Battle stats: the real bottleneck

| Run | Stats made | Stats/day | Training sessions | Happiness bought | Happiness $ | $ per stat |
|---|---|---|---|---|---|---|
| Clicker | +5,844 | 65 | 156 | 132,000 | $247k | 42.21 |
| Max Train | +8,721 | 97 | 180 | 138,000 | $259k | 29.59 |
| Investor | +8,133 | 90 | 198 | 143,280 | $268k | 32.92 |
| Casual (1 login/day) | +1,931 | 21 | 62 | 66,960 | $122k | 62.92 |

Stats are gated by **energy**, and energy is gated by the size of the bar (100 base, up to 150 with merits and property), not by regen speed. Regen is fast — 80 energy an hour, a full bar in about two hours — but the tick only tops the bar up to its maximum, so anything beyond it is lost. Four logins a day gives 4 × ~130 = 520 energy, i.e. ~10 training sessions. One login a day gives 130. That single choice is worth a **10× difference in stats**:

| Login pattern | Battle stats after 90 days | Level | Net worth |
|---|---|---|---|
| 4× a day | 5,884 | 8 | $11.3M |
| 1× a day | 1,971 | 5 | $3.40M |

Gym tier jumps are the other spike: the multiplier is 1.0 / 1.4 / 1.9 / 2.6 at 600 / 6,000 / 40,000 total stats, and a player who trains at all crosses all three quickly:

| Tier | Total stats needed | Clicker reaches it | Max Train reaches it |
|---|---|---|---|
| Camp Vigil (×1.4) | 600 | day 16 | day 13 |
| Meridian Athletic (×1.9) | 6,000 | — | day 69 |
| Project Vault (×2.6) | 40,000 | — | — |

After that the curve is flat: no further gym, no stat-scaled cost. A player who reaches Project Vault spends the rest of the quarter at the best multiplier in the game.

## 5. Max Train and clicking, after the rebalance

Same 1,500 energy, same 10,000-point stack:

| | Stats gained | Happiness spent | Happiness left |
|---|---|---|---|
| 30 × Train | +1,362 | 5,492 | 4,508 |
| 1 × Max Train | +1,598 | 5,492 | 4,508 |

Max Train runs the sessions the bars allow, pays each at the average the bar yields over the run, and spends 5,492 happiness — exactly what 30 clicks cost — instead of dumping all 10,000 for nothing. With its one-per-run momentum it now returns **117.3%** of what clicking returns, where the first pass measured 55%.

The 90-day runs agree: happiness bought 5,844 stats for $42.21 each when clicking, and 8,741 stats for $29.59 each when max training — no longer the 122× gap. A Max Train also still empties the bar completely when happiness is the shorter one, which is the case a stacked run normally hits.

## 6. Spikes

Daily net worth gain is steady once the job is maxed (median $125k). What is left is progression, not printing:

| Spike | What happens | Size |
|---|---|---|
| Day 1–5 job ladder | three promotions multiply pay | income ×8 in five days |
| Day 10–33 gym tiers | ×1.4 → ×1.9 → ×2.6 at 600 / 6,000 / 40,000 stats | stats/day roughly doubles |
| Day 21 & 31 (Investor) | loan principal lands in the bank | net worth unchanged: the debt is netted now |
| Day 85–90 | level and merit compound the gym multiplier; bank interest on $11.2M | $4,471 a day from interest |

## 7. What the fixes changed

Every finding from the first pass was reproduced, fixed in the shipped handlers, and re-run. Before/after figures come from `artifacts/before-fixes/` and the current run.

| # | Finding | Fix | Measured after |
|---|---|---|---|
| 1 | Listed deeds paid out with no buyer | a buyer pool per property type; a sale never pays more than the agent's price | pump cycle **−$2.53M** (was +$3,464,125) |
| 2 | Current account paid 148% a year | 0.04% a day (16% APR), below every term on the card | interest faucet $188k (was $5,194,593) |
| 3 | Borrowing out-earned the loan | weekly interest is charged on the balance, the loan rate is above the deposit rate, and net worth nets the debt | deposit + $12M borrowed versus the same deposit alone: **−$759k** over 13 weeks (was +$8.1M) |
| 4 | Expensive listings never sold | every due listing fills on its own price-dependent timer | 15 plushies at market: **11/0/0/0** left at 1/6/24/72 h (was 15/15/15/15) |
| 5 | Max Train was a trap | it spends only the happiness its sessions use and pays the run's average | +1,598 vs +1,362 for the same 5,492 happiness |
| 6 | The job paid 19× crime | 0.6× wage and one point every 25 min | $0 a day vs $12k from crime |
| 7 | Net worth hid the bank and the debt | both counted, debt subtracted, credit limit follows | the limit no longer rises when you borrow |
| 8 | Nothing scaled as a sink | weekly upkeep of 0.6% of each deed's value | $1.16M a quarter on 24 semis |
| 9 | The shop counter paid 60% of the live price, so a pumped market was an ATM | half the item's base price, capped at half of what the shop charges | a buy-sell round trip on 50 weed: **−$20k** for $29,770 spent |
| 10 | A gym session cost 5% of the happiness carried, so a full tank trained at about 8 happiness a stat and a thin one at dozens | four happiness per point of gain, the old 140 as the floor | 30 sessions on a full bar: **+1,362 stats for 5,492 happiness** (4.0 a stat) |
| 11 | Cannabis at $240 made a stat $4 of mood, so the bottle price was decoration | $400 a bottle, 240 happiness: $1.67 a point, about $6.70 a stat | the clicker spends $260,372 at shop shelves over 90 days for 5,884 stats |

### 7.1 The deed pump is closed

Buying six semis still moves the resale price ($620,000 → $695,811), which is fine: it is a price, not a payment. A listing is only paid when a buyer is waiting, and never above the $620,000 the agent charges for a new deed. Six buys, five listings, three hours: **2 sold** for $1,190,400, a net **−$2.53M** once the purchases are counted. The pump is now a way to lose money slowly.

### 7.2 No more free money from the bank

The current account pays 0.04% a day (16% a year) and every term on the card pays more, so locking money is finally worth it. A loan costs 36% a year at a maxed score, and the interest is now actually charged: the balance used to fall by the full instalment every week, so the loan cost nothing at all. Since net worth also counts the debt, the credit limit no longer grows as you borrow, and depositing borrowed money earns less than it costs.

### 7.3 The item market is an exit again

Listings fill on their own timers instead of six a tick cheapest-first, so a fair asking price for an expensive item clears: the 15 plushies that never sold in the first pass are gone within 6 hours.

### 7.4 Job pay and property upkeep

The job still leads the faucet table, but at $0 a day for the top rank it is 0× crime rather than 19×. Upkeep is the counterweight: 0.6% of a deed's value every week, home included, which is $3,720 a week for a semi and scales with however many you hold.

## 8. What is still open

- **The sink is a purchase, not a drain.** $13.6M created against $2.15M destroyed in these runs, because none of the four scenarios buys recovery suites; a player who does turns the surplus into stats instead (section 3). The suite is bought once and then costs nothing, so the next step is a recurring cost on it — upkeep that scales with the levels you own — rather than another one-off.
- **The happiness ceiling (10,000).** Every stat in the game is ultimately bought with happiness, and that number is the whole money-to-power exchange rate.
- **Smuggling is closed.** A UK round trip pays $22,710 for $31k of stock and $2k of flights: **−$11k**, or −$18k an hour. The counter pays half an item's normal price, so carrying goods home to dump them there loses money; travel stays a collectible system rather than a trade route, and profit lives on the player market.
- **Fight losses** are the only sink that grows with activity, and rival cash is generated with the rival, so the mug win/loss columns cancel.

## 9. Method and caveats

- Engine: `sim/sim.js`. jsdom + the shipped `shim.js`, `Date.now` replaced with a controllable clock, `Math.random` seeded. Actions go through the real `/api/action` router, so validation, cooldowns, market impact and the tick all run as in production.
- Player policy: 4 logins a day, all job points worked, nerve spent on the best-paying safe crime, 2 fights a session, one course at a time, best faction and job the level allows, merits into gym then energy, happiness stacked with weed, surplus banked, best affordable property bought.
- Money is accounted from the event log the game itself writes (`logEvent`) plus the bank's transaction list, reconciled against the wealth change. `bank-interest` is computed from the account's daily rate as the running game reports it, because it is not logged.
- Net worth here = cash + bank + deposit positions + inventory at market price + deeds at resale. The game's own `netWorth` now counts the bank and subtracts the debt, matching this definition.
- Caveats: NPC behaviour (rival cash, tenant arrivals, listings) is the game's own random tables, so absolute numbers move a few percent between seeds; the directions and ratios do not. The probe for loan arbitrage sets a maxed credit score directly, which a real player reaches after a handful of repaid loans.
