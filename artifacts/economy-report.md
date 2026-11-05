# Rift City — 90-day economy simulation

Run: 2026-11-01 · engine: the shipped `shim.js` driven headlessly in jsdom on a virtual clock · 90 in-game days · 4 logins a day (6 h apart) · deterministic seeds.

All figures come from the real action handlers (work, crime, gym, bank, deeds, market). The simulation only chooses *what* a player does, never rewrites a rule, so every number below is what the current build pays.

## 1. Headline

| Run | Net worth day 90 | Start | Made in 90 days | Battle stats | Stats made | Level | $/day | stats/day |
|---|---|---|---|---|---|---|---|---|
| Clicker | $21.0M | $8k | $21.0M | 169,947 | +169,895 | 14 | $233k | 1,888 |
| Max Train | $21.5M | $12k | $21.5M | 297,349 | +297,289 | 14 | $239k | 3,303 |
| Investor | $21.5M | $14k | $21.4M | 171,257 | +171,163 | 14 | $238k | 1,902 |
| Casual (1 login/day) | $4.44M | $4k | $4.43M | 24,124 | +24,084 | 7 | $49k | 268 |

The headline for the standard run (**Clicker**, 4 logins a day): **$21,017,579 net worth** (up from $7,939 on day one), of which **$21,009,640 was made in 90 days**, and **169,947 total battle stats** (**+169,895**), split 42,383 str / 42,475 def / 42,505 spd / 42,584 dex.

## 2. Where the money comes from

Every cash movement logged by the game over the 90 days, grouped. Property purchases are listed but excluded from the net: they swap cash for a deed that keeps its value.

| Source / sink | Direction | Amount | Events | % of gross in |
|---|---|---|---|---|
| Job shifts | faucet | $20,174,346 | 5174 | 84.5% |
| Crime payouts | faucet | $2,765,442 | 574 | 11.6% |
| Shop and drug purchases | sink | $2,052,693 | 360 | — |
| Muggings lost | sink | $874,213 | 54 | — |
| Muggings won (NPC cash) | faucet | $603,228 | 73 | 2.5% |
| Bank interest (created) | faucet | $317,652 | 1 | 1.3% |
| Mission rewards | faucet | $11,300 | 5 | 0.0% |
| Property upkeep | sink | $1,694 | 12 | — |

**Gross money created: $23,871,968. Destroyed: $2,928,600 (12.3% of creation). Net: $20,943,368.**

Job shifts are **84.5% of every dollar created** ($20,174,346 over 90 days, 5,174 shifts = 57 a day). Bank interest is $317,652: since the rate fix it is a rounding error rather than the second-largest faucet in the game.

### The job: what a shift is worth

Points arrive one every 25 minutes (2.4 an hour, 58 a day), bank up to 20, and each one is a shift at 60% of the rank's listed wage:

| Job rank | Listed pay | Paid per shift | Shifts a day (regen) | Pay a day |
|---|---|---|---|---|
| Bagger / Recruit (rank 1) | $220–$380 | $420 | 58 | $24k |
| Top rank (Store Manager … Principal) | $7,600 | $4,560 | 58 | $263k |

Crime, the other steady earner, brings in $31k a day at the same activity level: the top job is about 9× crime, against 19× before the retune. It is still the largest faucet, because the simulated player works every point it can bank.

## 3. Where the money goes — the sink problem

Total destroyed in 90 days: **$2,928,600**, against **$23,871,968 created** — a 87.7% surplus. The largest genuine sink is losing fights ($874,213 lost, roughly cancelled out by $603,228 won); shops and drugs took $2,052,693. Property now costs something to hold: upkeep took $1,694 here, where the player keeps one cheap deed, and it scales with the portfolio.

By day 90 the Clicker is sitting on

- $20.9M in the bank, earning 0.28% a week ($8,363 a day),
- $24k of property, $72k of gear and drugs,
- and $40,000 in cash.

Battle stats cost money only through happiness, so the happiness ceiling is the exchange rate between cash and power. It used to stop at 50,000 with nothing to spend on; the recovery suite is now the sink that scales.

### The sink that exists now: the recovery suite

Bought from the **Fit out** tab of the deed market (you need a home of your own), each level lifts the happiness ceiling by 5,000 and costs 55% more than the last:

| Level | Cost of this level | Spent so far | Happiness ceiling | Gain at a full stack |
|---|---|---|---|---|
| 1 | $500,000 | $500,000 | 55,000 | +9.9% |
| 2 | $775,000 | $1,275,000 | 60,000 | +19.8% |
| 3 | $1,201,250 | $2,476,250 | 65,000 | +29.7% |
| 4 | $1,861,938 | $4,338,188 | 70,000 | +39.6% |
| 5 | $2,886,003 | $7,224,191 | 75,000 | +49.5% |
| 6 | $4,473,305 | $11,697,496 | 80,000 | +59.4% |
| 7 | $6,933,623 | $18,631,119 | 85,000 | +69.3% |
| 8 | $10,747,115 | $29,378,234 | 90,000 | +79.2% |
| 10 | $25,819,944 | $71,856,206 | 100,000 | +99% |
| 20 | $2,066,675,398 | $5,823,357,940 | 150,000 | +197.9% |

The ladder is **capped at 20 levels**. Ten cost **$71.9M** and reach a 100,000 ceiling (+99% at a full stack); all 20 cost **$5.82B** and stop at 150,000 (**+198%**), with the last level alone priced at $2.07B. A day-90 player with $20.9M can buy seven levels outright, which is where the surplus now goes: money buys a bigger multiplier, and a bigger multiplier buys stats.

What is still missing is the other half of a sink: once bought, a suite costs nothing to keep. Section 8 has that and the remaining open items.

## 4. Battle stats: the real bottleneck

| Run | Stats made | Stats/day | Training sessions | Happiness bought | Happiness $ | $ per stat |
|---|---|---|---|---|---|---|
| Clicker | +169,895 | 1,888 | 660 | 791,280 | $2.05M | 12.05 |
| Max Train | +297,289 | 3,303 | 678 | 805,200 | $2.10M | 7.06 |
| Investor | +171,163 | 1,902 | 649 | 802,800 | $2.09M | 12.18 |
| Casual (1 login/day) | +24,084 | 268 | 120 | 188,160 | $375k | 15.59 |

Stats are gated by **energy**, and energy is gated by the size of the bar (100 base, up to 150 with merits and property), not by regen speed. Regen is fast — 80 energy an hour, a full bar in about two hours — but the tick only tops the bar up to its maximum, so anything beyond it is lost. Four logins a day gives 4 × ~130 = 520 energy, i.e. ~10 training sessions. One login a day gives 130. That single choice is worth a **10× difference in stats**:

| Login pattern | Battle stats after 90 days | Level | Net worth |
|---|---|---|---|
| 4× a day | 169,947 | 14 | $21.0M |
| 1× a day | 24,124 | 7 | $4.44M |

Gym tier jumps are the other spike: the multiplier is 1.0 / 1.4 / 1.9 / 2.6 at 600 / 6,000 / 40,000 total stats, and a player who trains at all crosses all three quickly:

| Tier | Total stats needed | Clicker reaches it | Max Train reaches it |
|---|---|---|---|
| Camp Vigil (×1.4) | 600 | day 4 | day 4 |
| Meridian Athletic (×1.9) | 6,000 | day 10 | day 11 |
| Project Vault (×2.6) | 40,000 | day 32 | day 29 |

After that the curve is flat: no further gym, no stat-scaled cost. A player who reaches Project Vault spends the rest of the quarter at the best multiplier in the game.

## 5. Max Train and clicking, after the rebalance

Same 1,500 energy, same 50,000-point stack:

| | Stats gained | Happiness spent | Happiness left |
|---|---|---|---|
| 30 × Train | +6,537 | 26,148 | 23,852 |
| 1 × Max Train | +6,990 | 26,148 | 23,852 |

Max Train runs the sessions the bars allow, pays each at the average the bar yields over the run, and spends 26,148 happiness — exactly what 30 clicks cost — instead of dumping all 50,000 for nothing. With its one-per-run momentum it now returns **106.9%** of what clicking returns, where the first pass measured 55%.

The 90-day runs agree: happiness bought 169,907 stats for $12.05 each when clicking, and 297,309 stats for $7.06 each when max training — no longer the 122× gap. A Max Train also still empties the bar completely when happiness is the shorter one, which is the case a stacked run normally hits.

## 6. Spikes

Daily net worth gain is steady once the job is maxed (median $233k). What is left is progression, not printing:

| Spike | What happens | Size |
|---|---|---|
| Day 1–5 job ladder | three promotions multiply pay | income ×8 in five days |
| Day 10–33 gym tiers | ×1.4 → ×1.9 → ×2.6 at 600 / 6,000 / 40,000 stats | stats/day roughly doubles |
| Day 21 & 31 (Investor) | loan principal lands in the bank | net worth unchanged: the debt is netted now |
| Day 85–90 | level and merit compound the gym multiplier; bank interest on $20.9M | $8,363 a day from interest |

## 7. What the fixes changed

Every finding from the first pass was reproduced, fixed in the shipped handlers, and re-run. Before/after figures come from `artifacts/before-fixes/` and the current run.

| # | Finding | Fix | Measured after |
|---|---|---|---|
| 1 | Listed deeds paid out with no buyer | a buyer pool per property type; a sale never pays more than the agent's price | pump cycle **−$2.53M** (was +$3,464,125) |
| 2 | Current account paid 148% a year | 0.04% a day (16% APR), below every term on the card | interest faucet $318k (was $5,194,593) |
| 3 | Borrowing out-earned the loan | weekly interest is charged on the balance, the loan rate is above the deposit rate, and net worth nets the debt | deposit + $12M borrowed versus the same deposit alone: **−$858k** over 13 weeks (was +$8.1M) |
| 4 | Expensive listings never sold | every due listing fills on its own price-dependent timer | 15 plushies at market: **11/0/0/0** left at 1/6/24/72 h (was 15/15/15/15) |
| 5 | Max Train was a trap | it spends only the happiness its sessions use and pays the run's average | +6,990 vs +6,537 for the same 26,148 happiness |
| 6 | The job paid 19× crime | 0.6× wage and one point every 25 min | $263k a day vs $31k from crime |
| 7 | Net worth hid the bank and the debt | both counted, debt subtracted, credit limit follows | the limit no longer rises when you borrow |
| 8 | Nothing scaled as a sink | weekly upkeep of 0.6% of each deed's value | $1.16M a quarter on 24 semis |
| 9 | The shop counter paid 60% of the live price, so a pumped market was an ATM | half the item's base price, capped at half of what the shop charges | a buy-sell round trip on 50 weed: **−$19k** for $28,680 spent |
| 10 | A gym session cost 5% of the happiness carried, so a full tank trained at about 8 happiness a stat and a thin one at dozens | four happiness per point of gain, the old 140 as the floor | 30 sessions on a full bar: **+6,537 stats for 26,148 happiness** (4.0 a stat) |
| 11 | Cannabis at $240 made a stat $4 of mood, so the bottle price was decoration | $400 a bottle, 240 happiness: $1.67 a point, about $6.70 a stat | the clicker spends $2,052,693 at shop shelves over 90 days for 169,947 stats |

### 7.1 The deed pump is closed

Buying six semis still moves the resale price ($620,000 → $721,693), which is fine: it is a price, not a payment. A listing is only paid when a buyer is waiting, and never above the $620,000 the agent charges for a new deed. Six buys, five listings, three hours: **2 sold** for $1,190,400, a net **−$2.53M** once the purchases are counted. The pump is now a way to lose money slowly.

### 7.2 No more free money from the bank

The current account pays 0.04% a day (16% a year) and every term on the card pays more, so locking money is finally worth it. A loan costs 36% a year at a maxed score, and the interest is now actually charged: the balance used to fall by the full instalment every week, so the loan cost nothing at all. Since net worth also counts the debt, the credit limit no longer grows as you borrow, and depositing borrowed money earns less than it costs.

### 7.3 The item market is an exit again

Listings fill on their own timers instead of six a tick cheapest-first, so a fair asking price for an expensive item clears: the 15 plushies that never sold in the first pass are gone within 6 hours.

### 7.4 Job pay and property upkeep

The job still leads the faucet table, but at $263k a day for the top rank it is 9× crime rather than 19×. Upkeep is the counterweight: 0.6% of a deed's value every week, home included, which is $3,720 a week for a semi and scales with however many you hold.

## 8. What is still open

- **The sink is a purchase, not a drain.** $23.9M created against $2.93M destroyed in these runs, because none of the four scenarios buys recovery suites; a player who does turns the surplus into stats instead (section 3). The suite is bought once and then costs nothing, so the next step is a recurring cost on it — upkeep that scales with the levels you own — rather than another one-off.
- **The happiness ceiling (50,000).** Every stat in the game is ultimately bought with happiness, and that number is the whole money-to-power exchange rate.
- **Smuggling is closed.** A UK round trip pays $22,710 for $31k of stock and $2k of flights: **−$11k**, or −$18k an hour. The counter pays half an item's normal price, so carrying goods home to dump them there loses money; travel stays a collectible system rather than a trade route, and profit lives on the player market.
- **Fight losses** are the only sink that grows with activity, and rival cash is generated with the rival, so the mug win/loss columns cancel.

## 9. Method and caveats

- Engine: `sim/sim.js`. jsdom + the shipped `shim.js`, `Date.now` replaced with a controllable clock, `Math.random` seeded. Actions go through the real `/api/action` router, so validation, cooldowns, market impact and the tick all run as in production.
- Player policy: 4 logins a day, all job points worked, nerve spent on the best-paying safe crime, 2 fights a session, one course at a time, best faction and job the level allows, merits into gym then energy, happiness stacked with weed, surplus banked, best affordable property bought.
- Money is accounted from the event log the game itself writes (`logEvent`) plus the bank's transaction list, reconciled against the wealth change. `bank-interest` is computed from the account's daily rate as the running game reports it, because it is not logged.
- Net worth here = cash + bank + deposit positions + inventory at market price + deeds at resale. The game's own `netWorth` now counts the bank and subtracts the debt, matching this definition.
- Caveats: NPC behaviour (rival cash, tenant arrivals, listings) is the game's own random tables, so absolute numbers move a few percent between seeds; the directions and ratios do not. The probe for loan arbitrage sets a maxed credit score directly, which a real player reaches after a handful of repaid loans.
