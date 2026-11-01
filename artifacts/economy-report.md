# Rift City — 90-day economy simulation

Run: 2026-10-31 · engine: the shipped `shim.js` driven headlessly in jsdom on a virtual clock · 90 in-game days · 4 logins a day (6 h apart) · deterministic seeds.

All figures come from the real action handlers (work, crime, gym, bank, deeds, market). The simulation only chooses *what* a player does, never rewrites a rule, so every number below is what the current build pays.

## 1. Headline

| Run | Net worth day 90 | Start | Made in 90 days | Battle stats | Stats made | Level | $/day | stats/day |
|---|---|---|---|---|---|---|---|---|
| Clicker | $23.3M | $17k | $23.3M | 278,514 | +278,356 | 14 | $259k | 3,093 |
| Max Train | $22.9M | $16k | $22.9M | 461,387 | +461,263 | 14 | $254k | 5,125 |
| Investor | $22.6M | $12k | $22.6M | 248,177 | +248,092 | 14 | $251k | 2,757 |
| Casual (1 login/day) | $4.50M | $4k | $4.49M | 23,974 | +23,934 | 7 | $50k | 266 |

The headline for the standard run (**Clicker**, 4 logins a day): **$23,315,243 net worth** (up from $17,357 on day one), of which **$23,297,886 was made in 90 days**, and **278,514 total battle stats** (**+278,356**), split 69,502 str / 69,796 def / 69,698 spd / 69,518 dex.

## 2. Where the money comes from

Every cash movement logged by the game over the 90 days, grouped. Property purchases are listed but excluded from the net: they swap cash for a deed that keeps its value.

| Source / sink | Direction | Amount | Events | % of gross in |
|---|---|---|---|---|
| Job shifts | faucet | $20,183,622 | 5174 | 83.4% |
| Crime payouts | faucet | $3,007,788 | 600 | 12.4% |
| Muggings lost | sink | $640,932 | 40 | — |
| Muggings won (NPC cash) | faucet | $638,678 | 84 | 2.6% |
| Bank interest (created) | faucet | $354,837 | 1 | 1.5% |
| Shop and drug purchases | sink | $344,954 | 355 | — |
| Mission rewards | faucet | $11,300 | 5 | 0.0% |
| Property upkeep | sink | $1,699 | 12 | — |

**Gross money created: $24,196,225. Destroyed: $987,585 (4.1% of creation). Net: $23,208,640.**

Job shifts are **83.4% of every dollar created** ($20,183,622 over 90 days, 5,174 shifts = 57 a day). Bank interest is $354,837: since the rate fix it is a rounding error rather than the second-largest faucet in the game.

### The job: what a shift is worth

Points arrive one every 25 minutes (2.4 an hour, 58 a day), bank up to 20, and each one is a shift at 60% of the rank's listed wage:

| Job rank | Listed pay | Paid per shift | Shifts a day (regen) | Pay a day |
|---|---|---|---|---|
| Bagger / Recruit (rank 1) | $220–$380 | $420 | 58 | $24k |
| Top rank (Store Manager … Principal) | $7,600 | $4,560 | 58 | $263k |

Crime, the other steady earner, brings in $33k a day at the same activity level: the top job is about 8× crime, against 19× before the retune. It is still the largest faucet, because the simulated player works every point it can bank.

## 3. Where the money goes — the sink problem

Total destroyed in 90 days: **$987,585**, against **$24,196,225 created** — a 95.9% surplus. The largest genuine sink is losing fights ($640,932 lost, roughly cancelled out by $638,678 won); shops and drugs took $344,954. Property now costs something to hold: upkeep took $1,699 here, where the player keeps one cheap deed, and it scales with the portfolio.

By day 90 the Clicker is sitting on

- $23.1M in the bank, earning 0.28% a week ($9,270 a day),
- $24k of property, $104k of gear and drugs,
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

The ladder is **capped at 20 levels**. Ten cost **$71.9M** and reach a 100,000 ceiling (+99% at a full stack); all 20 cost **$5.82B** and stop at 150,000 (**+198%**), with the last level alone priced at $2.07B. A day-90 player with $23.2M can buy seven levels outright, which is where the surplus now goes: money buys a bigger multiplier, and a bigger multiplier buys stats.

What is still missing is the other half of a sink: once bought, a suite costs nothing to keep. Section 8 has that and the remaining open items.

## 4. Battle stats: the real bottleneck

| Run | Stats made | Stats/day | Training sessions | Happiness bought | Happiness $ | $ per stat |
|---|---|---|---|---|---|---|
| Clicker | +278,356 | 3,093 | 691 | 264,720 | $340k | 1.22 |
| Max Train | +461,263 | 5,125 | 661 | 259,440 | $336k | 0.73 |
| Investor | +248,092 | 2,757 | 626 | 255,360 | $329k | 1.33 |
| Casual (1 login/day) | +23,934 | 266 | 100 | 115,200 | $143k | 5.96 |

Stats are gated by **energy**, and energy is gated by the size of the bar (100 base, up to 150 with merits and property), not by regen speed. Regen is fast — 80 energy an hour, a full bar in about two hours — but the tick only tops the bar up to its maximum, so anything beyond it is lost. Four logins a day gives 4 × ~130 = 520 energy, i.e. ~10 training sessions. One login a day gives 130. That single choice is worth a **10× difference in stats**:

| Login pattern | Battle stats after 90 days | Level | Net worth |
|---|---|---|---|
| 4× a day | 278,514 | 14 | $23.3M |
| 1× a day | 23,974 | 7 | $4.50M |

Gym tier jumps are the other spike: the multiplier is 1.0 / 1.4 / 1.9 / 2.6 at 600 / 6,000 / 40,000 total stats, and a player who trains at all crosses all three quickly:

| Tier | Total stats needed | Clicker reaches it | Max Train reaches it |
|---|---|---|---|
| Camp Vigil (×1.4) | 600 | day 3 | day 3 |
| Meridian Athletic (×1.9) | 6,000 | day 9 | day 10 |
| Project Vault (×2.6) | 40,000 | day 30 | day 28 |

After that the curve is flat: no further gym, no stat-scaled cost. A player who reaches Project Vault spends the rest of the quarter at the best multiplier in the game.

## 5. Max Train and clicking, after the rebalance

Same 1,500 energy, same 50,000-point stack:

| | Stats gained | Happiness spent | Happiness left |
|---|---|---|---|
| 30 × Train | +8,728 | 4,200 | 45,800 |
| 1 × Max Train | +8,970 | 4,200 | 45,800 |

Max Train runs the sessions the bars allow, pays each at the average the bar yields over the run, and spends 4,200 happiness — exactly what 30 clicks cost — instead of dumping all 50,000 for nothing. With its one-per-run momentum it now returns **102.8%** of what clicking returns, where the first pass measured 55%.

The 90-day runs agree: happiness bought 278,474 stats for $1.22 each when clicking, and 461,347 stats for $0.73 each when max training — no longer the 122× gap. A Max Train also still empties the bar completely when happiness is the shorter one, which is the case a stacked run normally hits.

## 6. Spikes

Daily net worth gain is steady once the job is maxed (median $259k). What is left is progression, not printing:

| Spike | What happens | Size |
|---|---|---|
| Day 1–5 job ladder | three promotions multiply pay | income ×8 in five days |
| Day 10–33 gym tiers | ×1.4 → ×1.9 → ×2.6 at 600 / 6,000 / 40,000 stats | stats/day roughly doubles |
| Day 21 & 31 (Investor) | loan principal lands in the bank | net worth unchanged: the debt is netted now |
| Day 85–90 | level and merit compound the gym multiplier; bank interest on $23.1M | $9,270 a day from interest |

## 7. What the fixes changed

Every finding from the first pass was reproduced, fixed in the shipped handlers, and re-run. Before/after figures come from `artifacts/before-fixes/` and the current run.

| # | Finding | Fix | Measured after |
|---|---|---|---|
| 1 | Listed deeds paid out with no buyer | a buyer pool per property type; a sale never pays more than the agent's price | pump cycle **−$2.53M** (was +$3,464,125) |
| 2 | Current account paid 148% a year | 0.04% a day (16% APR), below every term on the card | interest faucet $355k (was $5,194,593) |
| 3 | Borrowing out-earned the loan | weekly interest is charged on the balance, the loan rate is above the deposit rate, and net worth nets the debt | deposit + $12M borrowed versus the same deposit alone: **−$858k** over 13 weeks (was +$8.1M) |
| 4 | Expensive listings never sold | every due listing fills on its own price-dependent timer | 15 plushies at market: **11/0/0/0** left at 1/6/24/72 h (was 15/15/15/15) |
| 5 | Max Train was a trap | it spends only the happiness its sessions use and pays the run's average | +8,970 vs +8,728 for the same 4,200 happiness |
| 6 | The job paid 19× crime | 0.6× wage and one point every 25 min | $263k a day vs $33k from crime |
| 7 | Net worth hid the bank and the debt | both counted, debt subtracted, credit limit follows | the limit no longer rises when you borrow |
| 8 | Nothing scaled as a sink | weekly upkeep of 0.6% of each deed's value | $1.16M a quarter on 24 semis |

### 7.1 The deed pump is closed

Buying six semis still moves the resale price ($620,000 → $721,693), which is fine: it is a price, not a payment. A listing is only paid when a buyer is waiting, and never above the $620,000 the agent charges for a new deed. Six buys, five listings, three hours: **2 sold** for $1,190,400, a net **−$2.53M** once the purchases are counted. The pump is now a way to lose money slowly.

### 7.2 No more free money from the bank

The current account pays 0.04% a day (16% a year) and every term on the card pays more, so locking money is finally worth it. A loan costs 36% a year at a maxed score, and the interest is now actually charged: the balance used to fall by the full instalment every week, so the loan cost nothing at all. Since net worth also counts the debt, the credit limit no longer grows as you borrow, and depositing borrowed money earns less than it costs.

### 7.3 The item market is an exit again

Listings fill on their own timers instead of six a tick cheapest-first, so a fair asking price for an expensive item clears: the 15 plushies that never sold in the first pass are gone within 6 hours.

### 7.4 Job pay and property upkeep

The job still leads the faucet table, but at $263k a day for the top rank it is 8× crime rather than 19×. Upkeep is the counterweight: 0.6% of a deed's value every week, home included, which is $3,720 a week for a semi and scales with however many you hold.

## 8. What is still open

- **The sink is a purchase, not a drain.** $24.2M created against $988k destroyed in these runs, because none of the four scenarios buys recovery suites; a player who does turns the surplus into stats instead (section 3). The suite is bought once and then costs nothing, so the next step is a recurring cost on it — upkeep that scales with the levels you own — rather than another one-off.
- **The happiness ceiling (50,000).** Every stat in the game is ultimately bought with happiness, and that number is the whole money-to-power exchange rate.
- **Smuggling.** A UK round trip still clears roughly a fifth of an hour of job pay for 36 minutes of travel, so travel remains a collectible system rather than a trade route.
- **Fight losses** are the only sink that grows with activity, and rival cash is generated with the rival, so the mug win/loss columns cancel.

## 9. Method and caveats

- Engine: `sim/sim.js`. jsdom + the shipped `shim.js`, `Date.now` replaced with a controllable clock, `Math.random` seeded. Actions go through the real `/api/action` router, so validation, cooldowns, market impact and the tick all run as in production.
- Player policy: 4 logins a day, all job points worked, nerve spent on the best-paying safe crime, 2 fights a session, one course at a time, best faction and job the level allows, merits into gym then energy, happiness stacked with weed, surplus banked, best affordable property bought.
- Money is accounted from the event log the game itself writes (`logEvent`) plus the bank's transaction list, reconciled against the wealth change. `bank-interest` is computed from the account's daily rate as the running game reports it, because it is not logged.
- Net worth here = cash + bank + deposit positions + inventory at market price + deeds at resale. The game's own `netWorth` now counts the bank and subtracts the debt, matching this definition.
- Caveats: NPC behaviour (rival cash, tenant arrivals, listings) is the game's own random tables, so absolute numbers move a few percent between seeds; the directions and ratios do not. The probe for loan arbitrage sets a maxed credit score directly, which a real player reaches after a handful of repaid loans.
