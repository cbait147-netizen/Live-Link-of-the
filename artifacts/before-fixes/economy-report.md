# Rift City — 90-day economy simulation

Run: 2026-10-31 · engine: the shipped `shim.js` driven headlessly in jsdom on a virtual clock · 90 in-game days · 4 logins a day (6 h apart) · deterministic seeds.

All figures come from the real action handlers (work, crime, gym, bank, deeds, market). The simulation only chooses *what* a player does, never rewrites a rule, so every number below is what the current build pays.

## 1. Headline

| Run | Net worth day 90 | Start | Made in 90 days | Battle stats | Stats made | Level | $/day | stats/day |
|---|---|---|---|---|---|---|---|---|
| Clicker | $55.0M | $18k | $55.0M | 242,667 | +242,584 | 14 | $611k | 2,695 |
| Max Train | $17.1M | $15k | $17.1M | 205,586 | +205,524 | 14 | $190k | 2,284 |
| Investor | $58.1M | $19k | $58.0M | 239,140 | +239,099 | 14 | $645k | 2,657 |
| Casual (1 login/day) | $7.90M | $5k | $7.90M | 24,878 | +24,838 | 7 | $88k | 276 |

The headline for the standard run (**Clicker**, 4 logins a day): **$54,983,234 net worth** (up from $18,012 on day one), of which **$54,965,222 was made in 90 days**, and **242,667 total battle stats** (**+242,584**), split 60,882 str / 60,684 def / 60,681 spd / 60,420 dex.

## 2. Where the money comes from

Every cash movement logged by the game over the 90 days, grouped. Property purchases are listed but excluded from the net: they swap cash for a deed that keeps its value.

| Source / sink | Direction | Amount | Events | % of gross in |
|---|---|---|---|---|
| Job shifts | faucet | $47,239,630 | 7185 | 83.8% |
| Bank interest (created) | faucet | $5,194,593 | 1 | 9.2% |
| Crime payouts | faucet | $2,814,995 | 582 | 5.0% |
| Muggings lost | sink | $1,153,134 | 42 | — |
| Muggings won (NPC cash) | faucet | $1,128,351 | 82 | 2.0% |
| Shop and drug purchases | sink | $346,241 | 359 | — |
| Mission rewards | faucet | $11,300 | 5 | 0.0% |

**Gross money created: $56,388,869. Destroyed: $1,499,375 (2.7% of creation). Net: $54,889,494.**

Job shifts alone are **83.8% of every dollar created** ($47,239,630 over 90 days, 7,185 shifts = 80 a day at the top rank). Bank interest is second at $5,194,593, and it is money the game invents — there is no borrower on the other side.

### Why the job dominates

Job points regenerate one every 10 minutes and cap at 20, so 6 points an hour, 144 a day. Each point is a full shift at the current rank's pay. The top rank of the Education job pays $7,600 a shift:

| Job rank | Pay per shift | Shifts per day at cap | Pay per day |
|---|---|---|---|
| Bagger / Recruit (rank 1) | $220–$380 | 144 | $31k–$55k |
| Top rank (Store Manager … Principal) | $2,400–$7,600 | 144 | $345k–$1.09M |

The simulated player logs in four times a day and spends 20 points each time (80 shifts), which is $608k a day at the top rank. Crime, the "criminal" path, pays $31k a day — about 19× less.

## 3. Where the money goes — the sink problem

Total destroyed in 90 days: **$1,499,375**, against **$56,388,869 created**. That is a 97% surplus. The largest genuine sink is losing fights ($1,153,134 lost to NPC rivals, roughly cancelled out by $1,128,351 won). Shops and drugs took $346,241 — under 1% of income. The only large purchase in the game — property — holds its value and pays rent, so it works as a savings account rather than a sink.

The result: money accumulates with nothing to spend it on. By day 90 the Clicker is sitting on

- $54.8M in the bank, earning 0.25% a day ($5,194,593 over the run, and $137,070 *on the last day alone*, growing),
- $24k of property, $92k of gear and drugs,
- and $40,000 in cash.

Battle stats cost money only through happiness, and happiness is capped at 50,000. That cap is the entire money-to-power pipeline: about $50k buys the biggest stack the game allows, and it lasts hundreds of training sessions. Everything earned after the first day of a stack has nowhere to go.

## 4. Battle stats: the real bottleneck

| Run | Stats made | Stats/day | Training sessions | Happiness bought | Happiness $ | $ per stat |
|---|---|---|---|---|---|---|
| Clicker | +242,584 | 2,695 | 608 | 250,800 | $333k | 1.37 |
| Max Train | +205,524 | 2,284 | 654 | 12,466,080 | $34.5M | 167.84 |
| Investor | +239,099 | 2,657 | 601 | 252,000 | $331k | 1.38 |
| Casual (1 login/day) | +24,838 | 276 | 104 | 116,400 | $152k | 6.14 |

Stats are gated by **energy**, and energy is gated by the size of the bar (100 base, up to 150 with merits and property), not by regen speed. Regen is fast — 80 energy an hour, a full bar in about two hours — but the tick only tops the bar up to its maximum, so anything beyond the bar is lost. Four logins a day gives 4 × ~130 = 520 energy, i.e. ~10 training sessions. One login a day gives 130. That single design choice is worth a **10× difference in stats**:

| Login pattern | Battle stats after 90 days | Level | Net worth |
|---|---|---|---|
| 4× a day | 242,667 | 14 | $55.0M |
| 1× a day | 24,878 | 7 | $7.90M |

Gym tier jumps are the other spike: the tier multiplier is 1.0 / 1.4 / 1.9 / 2.6 and the thresholds are 600 / 6,000 / 40,000 total stats. A player who trains at all crosses all three quickly:

| Tier | Total stats needed | Clicker reaches it | Max Train reaches it |
|---|---|---|---|
| Camp Vigil (×1.4) | 600 | day 3 | day 6 |
| Meridian Athletic (×1.9) | 6,000 | day 10 | day 16 |
| Project Vault (×2.6) | 40,000 | day 33 | day 46 |

From there the curve is flat: no further gym, no stat-scaled cost, no reason to spend. A player who reaches Project Vault on day 33 is training with the best multiplier in the game for the remaining two thirds of the quarter.

## 5. The Max Train problem (from the last change)

Two runs are identical except for how the bar is spent: clicking the session button, or pressing Max Train. Both keep a 50,000 happiness stack.

| | Stats gained | Happiness spent | Happiness $ (base) | $ per stat |
|---|---|---|---|---|
| Clicking (30 × Train) | **+8,728** | 4,200 | $4,200 | $0.48 |
| Max Train (one run) | +4,830 | 50,000 | $50,000 | $10.35 |

Same 1,500 energy, same 50,000-point stack. Max Train pays **55.3%** of what clicking pays while burning **12×** the happiness — 22× worse per stat at base prices. At the prices the market actually charges for weed, the 90-day runs land at **$1.37 per stat clicking** against **$167.84 per stat with Max Train**, a **122× gap** ($34,499,699 for +205,546 versus $332,895 for +242,627).

Why: `trainMax` pays every session at the multiplier of *half the stack* (the average across a full drain) and then throws the entire stack away. Clicking pays every session at the multiplier of the *current* stack and only spends 140 happiness a session. Draining 50,000 happiness to buy 4,830 stats is the most expensive way to train in the game — and it is the button the UI pushes you towards.

The momentum cap (4 sessions of base gain) is the only compensation and it is small at a big stack: 240 of the 4,830. At a small stack it dominates, so the same button is efficient early and terrible late — the opposite of what a "spend it all" action should do.

## 6. Spikes worth smoothing

Daily net worth gain is remarkably steady once the job is maxed (median $611k, every day between $397k and $672k). The spikes are all front-loaded or structural:

| Spike | What happens | Size |
|---|---|---|
| Day 1–5 job ladder | Bagger ($220) → Private ($820) → Sergeant ($1,800): every promotion multiplies pay | income ×8 in 5 days |
| Day 10–33 gym tiers | ×1.4 → ×1.9 → ×2.6 multiplier at 600 / 6,000 / 40,000 stats, on top of level and merits | stats/day 2,694 → 5,624 |
| Day 21 & 31 (Investor) | Loans of $2M land in the current account and debt is never netted | +$2.47M / +$2.66M "wealth" in one day |
| Day 85–90 | Gym gains compound with level and merits; bank interest on $54.8M | stats/day 5,624 vs 2,694 median |
| Any day | Deed resale pump (section 7) | +$3.46M per 6 deeds per cycle |

## 7. Bugs and exploits found

Each of these was reproduced against the real handlers; the probe output is in `artifacts/economy-probes.json`.

### 7.1 Deed listings sell to a buyer who does not exist (critical)

`listDeed` stores a listing with a `sellsAt` time; `processPropertyHoldings` pays the seller at that time with no buyer check, no demand check and no competition. Meanwhile buying a deed from the agent raises the resale market by a fixed step each time. So: buy 6 Semi-Detached at the fixed $620,000 ask, watch resale climb $620,000 → $721,693, list at the new price, wait 3 hours. **$3,464,125 cash for 5 deeds that never found a buyer**, and the sixth is still yours. It scales with the property price — the same cycle on a Private Island clears over $50M — and it repeats forever.

Fix: route listed deeds through a buyer pool with a weekly budget and a real price test (like item listings), or cap the sale price at the agent's ask and remove the phantom payment.

### 7.2 The current account out-yields every term deposit (critical)

| Product | Lock | Weekly | APR |
|---|---|---|---|
| current account | none | 1.76% | 148% |
| 2-week bond | 2w | 0.45% | 26% |
| 4-week term | 4w | 0.70% | 44% |
| 8-week bond | 8w | 0.95% | 64% |
| 13-week bond | 13w | 1.20% | 86% |

The unlocked current account pays **148% a year**, more than the 13-week bond (86%) and 5× the 2-week bond. Locking money is strictly worse than leaving it alone, so three of the four bank products are traps. It also makes the bank the second-largest faucet in the game ($5.19M in 90 days for zero clicks).

### 7.3 Borrowing is arbitrage, not a cost (critical)

At a maxed 850 credit score a loan costs 0.60% a week (36% APR) while the current account pays 149%. Borrowing $12M and depositing it is free money: 12M becomes 15.05M after a quarter at 0.25%/day while the loan costs about 12.96M, a **+$2.1M spread with no risk and no interaction**. The full probe (a $50M deposit plus the borrowed $12M) took wealth from $100.0M to $123.6M in 13 weeks. The credit limit also uses net worth (which counts the borrowed balance), so the facility grows as you borrow.

Fix: deposit rate below the loan rate (e.g. 0.05%/day and 0.8%/week), and exclude the bank balance from the credit limit.

### 7.4 Expensive listings never sell on the item market (major)

`processListings` sells at most six listings a tick, cheapest first. The NPC shelf is refilled to six cheap items, so a player listing at a realistic price for anything valuable never reaches the front of the queue. In the probe, 15 weed at market price cleared in 72 hours; **15 Union Jack Plushies at market price sold 0 in 72 hours** (15/15/15/15 left at 1/6/24/72 h). The only exit for a valuable item is the instant 60% sale.

Fix: reserve at least one sale per tick for a player listing, or sort the queue by price *relative to market* rather than absolute price.

### 7.5 Max Train is dominated by clicking (major)

See section 5. Pay per session at the current multiplier while draining (front-loaded), or cap the drain at one session's happiness, or stop halving the multiplier. Any of the three closes the gap without touching the energy economy.

### 7.6 The money sinks do not scale (major)

97% of created money is never destroyed, and the only purchase that scales — property — is a store of value that pays you rent. Happiness, the only money-to-power conversion, is capped at 50,000 (about $50k).

Fix ideas that fit the existing tables: property upkeep (a weekly % of resale), gym equipment that raises the gym multiplier for cash, happiness ceiling upgrades bought as property features, business investments with weekly returns, and luxury purchases that only eat money.

### 7.7 Smaller findings

- **Net worth ignores the bank and the debt.** `netWorth()` counts cash, items and deeds, never the current account and never loans, while the credit limit uses `netWorth + bankWealth` (no debt). Borrowing therefore raises your own limit.
- **Bulk drug buying is punished, splitting is not.** 200 weed bought in 40s cost $99k (unit price $412 → $662); the same amount one at a time keeps the price near base. A market UI that defaults to the quantity you can afford hands players the worst price.
- **Smuggling is barely worth it.** UK plushies: $75k of goods + $2,400 travel sells instantly for $84k → **$7k** for 36 minutes, about $11k/hour. The job pays $25k/hour.
- **Flights of 8–95 minutes and a 15-item bag** mean even a perfect smuggling loop cannot compete with a job; travel is a collectible trophy system.
- **Momentum is worth 240 stats on a 50,000-point stack** — less than one extra session. Its cap is doing almost all the work at any real stack size.
- **"Lose to an NPC" is the only working money sink** ($1.15M in 90 days), and it is cancelled by the equal amount won ($1.13M), because rival cash is generated with the rival.

## 8. Recommended order of work

1. **Fix the deed sale** (7.1) — it is unbounded, repeatable and trivial to trigger.
2. **Fix the bank rates** (7.2, 7.3): deposit ≤ loan rate, no free compounding above ~10% APR, and keep the bank balance out of the credit limit.
3. **Fix listing sales** (7.4) so the item market is a real exit.
4. **Rebalance Max Train** (7.5) so the button is not a trap.
5. **Add scaled sinks** (7.6): upkeep, gym equipment, happiness ceiling, business investment.
6. **Retune job pay** so 80 shifts a day are not worth 19× crime: pay per shift should scale with time (or cap points at ~8), and the top rank should need more than a few hundred shifts.

With those fixed the three-month curve becomes: money growth driven by activity rather than interest, stats growth driven by energy and happiness (both already gated), and property a decision instead of a printing press.

## 9. Method and caveats

- Engine: `sim/sim.js`. jsdom + the shipped `shim.js`, `Date.now` replaced with a controllable clock, `Math.random` seeded. Actions go through the real `/api/action` router, so validation, cooldowns, market impact and the tick all run as in production.
- Player policy: 4 logins a day, all job points worked, nerve spent on the best-paying safe crime, 2 fights a session, one course at a time, best faction and job the level allows, merits into gym then energy, happiness stacked with weed, surplus banked, best affordable property bought.
- Money is accounted from the event log the game itself writes (`logEvent`) plus the bank's transaction list, reconciled against the wealth change. `bank-interest` is computed from the 0.25%/day formula because it is not logged.
- Net worth here = cash + bank + deposit positions + inventory at market price + deeds at resale. The game's own `netWorth` excludes the bank and debt; both are noted above.
- Caveats: NPC behaviour (rival cash, tenant arrivals, listings) is the game's own random tables, so absolute numbers move a few percent between seeds; the directions and ratios do not. The probe for loan arbitrage sets a maxed credit score directly, which a real player reaches after a handful of repaid loans.
