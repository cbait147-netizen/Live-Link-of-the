/* Builds artifacts/economy-report.md and artifacts/economy-report.html from
   the simulation and probe output. Usage: node sim/report.js */
"use strict";

const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const sim = JSON.parse(fs.readFileSync(path.join(ROOT, "artifacts/economy-sim.json"), "utf8"));
const probes = JSON.parse(fs.readFileSync(path.join(ROOT, "artifacts/economy-probes.json"), "utf8"));
const S = sim.scenarios;

// A scenario only carries the ledger categories it actually touched, so a run
// that never lost a fight has no "mugged" row at all. Fill the ones the prose
// reads with zeros instead of every sentence guarding its own lookup.
const LEDGER_CATS = ["work", "crime", "fence", "mission", "tax", "shop", "living", "property-buy",
  "upkeep", "vault-fee", "bail", "mug", "mugged", "bank-interest", "loan-interest", "rent-in",
  "rent-out", "arrears", "upgrade", "deed-buy", "deed-sale", "agent-buyback", "market-listing",
  "player-market-buy", "item-sale", "item-sale-x", "bust"];
for (const sc of Object.values(S)) {
  if (!sc.ledger) continue;
  for (const cat of LEDGER_CATS) if (!sc.ledger[cat]) sc.ledger[cat] = { in: 0, out: 0, n: 0 };
}
// The run captured before the economy fixes, kept for the before/after columns.
const BEFORE_PATH = path.join(ROOT, "artifacts", "before-fixes", "economy-sim.json");
const BEFORE = fs.existsSync(BEFORE_PATH) ? JSON.parse(fs.readFileSync(BEFORE_PATH, "utf8")) : null;

// The recovery-suite ladder, mirrored from shim.js (UPGRADES.suite).
const UPGRADE_BASE = 500000, UPGRADE_GROWTH = 1.55, UPGRADE_MAX = 20, UPGRADE_STEP = 1000;
// The unfitted stack the suite ladder is measured against.
const HAPPY_BASE = 10000;
const gainAt = cap => Math.round(((1 + cap / 520) / (1 + HAPPY_BASE / 520) - 1) * 1000) / 10;
const ladderCost = levels => {
  let sum = 0;
  for (let i = 0; i < levels; i++) sum += Math.round(UPGRADE_BASE * Math.pow(UPGRADE_GROWTH, i));
  return sum;
};

const money = n => "$" + Math.round(n).toLocaleString("en-US");
const short = n => {
  const a = Math.abs(n);
  if (a >= 1e6) return "$" + (n / 1e6).toFixed(a >= 1e7 ? 1 : 2) + "M";
  if (a >= 1e3) return "$" + Math.round(n / 1e3) + "k";
  return "$" + Math.round(n);
};
const num = n => Math.round(n).toLocaleString("en-US");
// Billions need their own unit: the suite ladder ends past $1B.
const bigMoney = n => (Math.abs(n) >= 1e9 ? "$" + (n / 1e9).toFixed(2) + "B" : short(n));
// Money that may be negative: a leading minus outside the currency symbol.
const signedShort = n => (n < 0 ? "\u2212" + short(-n) : "+" + short(n));
const pct = n => (n * 100).toFixed(1) + "%";

function ledger(s) {
  const rows = [];
  let fin = 0, fout = 0;
  const swap = new Set(["property-buy", "deed-buy"]);
  for (const cat of Object.keys(s.ledger)) {
    const r = s.ledger[cat];
    if (r.in) { rows.push({ cat, dir: "in", amount: r.in, n: r.n }); if (!swap.has(cat)) fin += r.in; }
    if (r.out) { rows.push({ cat, dir: "out", amount: r.out, n: r.n }); if (!swap.has(cat)) fout += r.out; }
  }
  rows.sort((a, b) => b.amount - a.amount);
  return { rows, fin, fout, net: fin - fout };
}
const LABEL = {
  work: "Job shifts", "bank-interest": "Bank interest (created)", crime: "Crime payouts",
  mug: "Muggings won (NPC cash)", "rent-in": "Rent from tenants", "market-listing": "Market listings sold",
  mission: "Mission rewards", "item-sale": "Instant item sales", "deed-sale": "Deed sales (player market)",
  "agent-buyback": "Agent deed buyback", bust: "Jail busts",
  shop: "Shop and drug purchases", mugged: "Muggings lost", "property-buy": "Property purchases (asset swap)",
  "loan-interest": "Loan interest", arrears: "Arrears seizures", bail: "Bail", "rent-out": "Rent paid",
  "upkeep": "Property upkeep",
  upgrade: "Home upgrades (sink)",
  "deed-buy": "Deed purchases (asset swap)", "player-market-buy": "Player-market purchases",
  "item-sale-x": "Item sales"
};

const C = {
  clicker: "#5ad1a0", maxtrain: "#e0b453", investor: "#7aa7ff", casual: "#f0778a"
};
const NAME = {
  clicker: "Clicker", maxtrain: "Max Train", investor: "Investor", casual: "Casual (1 login/day)"
};

function summaryRows() {
  return Object.keys(S).map(k => {
    const f = S[k].final, ser = S[k].series;
    const start = ser[0];
    return {
      key: k, name: NAME[k], days: f.day,
      netWorth: f.netWorth, made: f.netWorth - start.netWorth,
      battle: f.battle, battleMade: f.battle - start.battle,
      level: f.level, perDayMoney: (f.netWorth - start.netWorth) / f.day,
      perDayStats: (f.battle - start.battle) / f.day,
      interest: S[k].stats.interest,
      happyCost: S[k].stats.happyCost, happyBought: S[k].stats.happyBought,
      trains: S[k].stats.trains, trainStats: S[k].stats.trainStats,
      costPerStat: S[k].stats.trainStats ? S[k].stats.happyCost / S[k].stats.trainStats : 0
    };
  });
}

/* ------------------------------------------------------------------ markdown */
function buildMarkdown() {
  const rows = summaryRows();
  const L = [];
  const p = (...x) => L.push(...x, "");
  const c = S.clicker, f = c.final, ser = c.series;

  p("# Rift City — 90-day economy simulation",
    "",
    `Run: ${sim.generated.slice(0, 10)} · engine: the shipped \`shim.js\` driven headlessly in jsdom on a virtual clock · 90 in-game days · 4 logins a day (6 h apart) · deterministic seeds.`,
    "",
    "All figures come from the real action handlers (work, crime, gym, bank, deeds, market). The simulation only chooses *what* a player does, never rewrites a rule, so every number below is what the current build pays.");

  p("## 1. Headline",
    "",
    "| Run | Net worth day 90 | Start | Made in 90 days | Battle stats | Stats made | Level | $/day | stats/day |",
    "|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    p(`| ${r.name} | ${short(r.netWorth)} | ${short(r.netWorth - r.made)} | ${short(r.made)} | ${num(r.battle)} | +${num(r.battleMade)} | ${r.level} | ${short(r.perDayMoney)} | ${num(r.perDayStats)} |`);
  }
  p(`The headline for the standard run (**Clicker**, 4 logins a day): **${money(f.netWorth)} net worth** (up from ${money(ser[0].netWorth)} on day one), of which **${money(f.netWorth - ser[0].netWorth)} was made in 90 days**, and **${num(f.battle)} total battle stats** (**+${num(f.battle - ser[0].battle)}**), split ${num(f.str)} str / ${num(f.def)} def / ${num(f.spd)} spd / ${num(f.dex)} dex.`);

  p("## 2. Where the money comes from",
    "",
    "Every cash movement logged by the game over the 90 days, grouped. Property purchases are listed but excluded from the net: they swap cash for a deed that keeps its value.",
    "",
    "| Source / sink | Direction | Amount | Events | % of gross in |",
    "|---|---|---|---|---|");
  const lc = ledger(c);
  const lt = [];
  for (const r of lc.rows.filter(r => r.cat !== "property-buy")) {
    lt.push(`| ${LABEL[r.cat] || r.cat} | ${r.dir === "in" ? "faucet" : "sink"} | ${money(r.amount)} | ${r.n} | ${r.dir === "in" ? pct(r.amount / lc.fin) : "—"} |`);
  }
  p(...lt);
  const jobPerDay = c.ledger.work.n / 90;
  p(`**Gross money created: ${money(lc.fin)}. Destroyed: ${money(lc.fout)} (${pct(lc.fout / lc.fin)} of creation). Net: ${money(lc.net)}.**`,
    "",
    `Job shifts are **${pct(c.ledger.work.in / lc.fin)} of every dollar created** (${money(c.ledger.work.in)} over 90 days, ${num(c.ledger.work.n)} shifts = ${jobPerDay.toFixed(0)} a day). Bank interest is ${money(c.ledger["bank-interest"].in)}: since the rate fix it is a rounding error rather than the second-largest faucet in the game.`);

  const jr = probes.jobs.rows;
  const shiftsDay = probes.jobs.pointsPerHour * 24;
  p("### The job: what a shift is worth",
    "",
    `Points arrive one every ${probes.jobs.pointMinutes} minutes (${probes.jobs.pointsPerHour.toFixed(1)} an hour, ${Math.round(shiftsDay)} a day), bank up to ${probes.jobs.capPoints}, and each one is a shift at 60% of the rank's listed wage:`,
    "",
    "| Job rank | Listed pay | Paid per shift | Shifts a day (regen) | Pay a day |",
    "|---|---|---|---|---|",
    `| Bagger / Recruit (rank 1) | $220–$380 | ${money(jr[0].pay / jr[0].pointsSpent)} | ${Math.round(shiftsDay)} | ${short(jr[0].perDay)} |`,
    `| Top rank (Store Manager … Principal) | $7,600 | ${money(jr[1].pay / jr[1].pointsSpent)} | ${Math.round(shiftsDay)} | ${short(jr[1].perDay)} |`,
    "",
    `Crime, the other steady earner, brings in ${short(c.ledger.crime.in / 90)} a day at the same activity level: the top job is about ${(jr[1].perDay / (c.ledger.crime.in / 90)).toFixed(0)}× crime, against 19× before the retune. It is still the largest faucet, because the simulated player works every point it can bank.`);

  p("## 3. Where the money goes — the sink problem",
    "",
    `Total destroyed in 90 days: **${money(lc.fout)}**, against **${money(lc.fin)} created** — a ${pct((lc.fin - lc.fout) / lc.fin)} surplus. The largest genuine sink is losing fights (${money(c.ledger.mugged.out)} lost, roughly cancelled out by ${money(c.ledger.mug.in)} won); shops and drugs took ${money(c.ledger.shop.out)}. Property now costs something to hold: upkeep took ${money((c.ledger.upkeep || { out: 0 }).out)} here, where the player keeps one cheap deed, and it scales with the portfolio.`,
    "",
    "By day 90 the Clicker is sitting on",
    "",
    `- ${short(f.bank)} in the bank, earning ${probes.bonds[0].weeklyPct.toFixed(2)}% a week (${money(f.bank * probes.bonds[0].weeklyPct / 100 / 7)} a day),`,
    `- ${short(f.deeds)} of property, ${short(f.items)} of gear and drugs,`,
    `- and ${money(f.cash)} in cash.`,
    "",
    "Battle stats cost money only through happiness, so the happiness ceiling is the exchange rate between cash and power. It stops at 10,000 until the recovery suite lifts it, and the suite is the sink that scales.",
    "",
    "### The sink that exists now: the recovery suite",
    "",
    "Bought from the **Fit out** tab of the deed market (you need a home of your own), each level lifts the happiness ceiling by 1,000 and costs 55% more than the last:",
    "",
    "| Level | Cost of this level | Spent so far | Happiness ceiling | Gain at a full stack |",
    "|---|---|---|---|---|",
    ...probes.upgradeSink.rows.slice(0, 8).map(r =>
      `| ${r.level} | ${money(r.cost)} | ${money(r.spent)} | ${num(r.ceiling)} | +${r.gainPct}% |`),
    ...[10, 20].map(level => {
      const cost = Math.round(UPGRADE_BASE * Math.pow(UPGRADE_GROWTH, level - 1));
      let spent = 0;
      for (let i = 0; i < level; i++) spent += Math.round(UPGRADE_BASE * Math.pow(UPGRADE_GROWTH, i));
      const ceiling = HAPPY_BASE + level * UPGRADE_STEP;
      const gain = gainAt(ceiling);
      return `| ${level} | ${money(cost)} | ${money(spent)} | ${num(ceiling)} | +${gain}% |`;
    }),
    "",
    `The ladder is **capped at ${UPGRADE_MAX} levels**. Ten cost **${short(ladderCost(10))}** and reach a ${num(HAPPY_BASE + 10 * UPGRADE_STEP)} ceiling (+${gainAt(HAPPY_BASE + 10 * UPGRADE_STEP)}% at a full stack); all ${UPGRADE_MAX} cost **${bigMoney(ladderCost(UPGRADE_MAX))}** and stop at ${num(HAPPY_BASE + UPGRADE_MAX * UPGRADE_STEP)} (**+${gainAt(HAPPY_BASE + UPGRADE_MAX * UPGRADE_STEP)}%**), with the last level alone priced at ${bigMoney(Math.round(UPGRADE_BASE * Math.pow(UPGRADE_GROWTH, UPGRADE_MAX - 1)))}. A day-90 player with ${short(f.bank + f.cash)} can buy ${(() => { let n = 0, sum = 0; for (let c = Math.round(UPGRADE_BASE * Math.pow(UPGRADE_GROWTH, n)); sum + c <= f.bank + f.cash; c = Math.round(UPGRADE_BASE * Math.pow(UPGRADE_GROWTH, n))) { sum += c; n++; } return n; })()} levels outright, which is where the surplus now goes: money buys a bigger multiplier, and a bigger multiplier buys stats.`,
    "",
    "What is still missing is the other half of a sink: once bought, a suite costs nothing to keep. Section 8 has that and the remaining open items.");

  p("## 4. Battle stats: the real bottleneck",
    "",
    "| Run | Stats made | Stats/day | Training sessions | Happiness bought | Happiness $ | $ per stat |",
    "|---|---|---|---|---|---|---|");
  for (const r of rows) {
    p(`| ${r.name} | +${num(r.battleMade)} | ${num(r.perDayStats)} | ${num(r.trains)} | ${num(r.happyBought)} | ${short(r.happyCost)} | ${r.costPerStat.toFixed(2)} |`);
  }
  p(`Stats are gated by **energy**, and energy is gated by the size of the bar (100 base, up to 150 with merits and property), not by regen speed. Regen is fast — 80 energy an hour, a full bar in about two hours — but the tick only tops the bar up to its maximum, so anything beyond it is lost. Four logins a day gives 4 × ~130 = 520 energy, i.e. ~10 training sessions. One login a day gives 130. That single choice is worth a **10× difference in stats**:`,
    "",
    `| Login pattern | Battle stats after 90 days | Level | Net worth |`,
    "|---|---|---|---|",
    `| 4× a day | ${num(S.clicker.final.battle)} | ${S.clicker.final.level} | ${short(S.clicker.final.netWorth)} |`,
    `| 1× a day | ${num(S.casual.final.battle)} | ${S.casual.final.level} | ${short(S.casual.final.netWorth)} |`,
    "",
    "Gym tier jumps are the other spike: the multiplier is 1.0 / 1.4 / 1.9 / 2.6 at 600 / 6,000 / 40,000 total stats, and a player who trains at all crosses all three quickly:",
    "",
    "| Tier | Total stats needed | Clicker reaches it | Max Train reaches it |",
    "|---|---|---|---|",
    ...[[600, "Camp Vigil (×1.4)"], [6000, "Meridian Athletic (×1.9)"], [40000, "Project Vault (×2.6)"]].map(([need, name]) => {
      const dayFor = run => {
        const hit = run.series.find(x => x.battle >= need);
        return hit ? "day " + hit.day : "—";
      };
      return `| ${name} | ${num(need)} | ${dayFor(S.clicker)} | ${dayFor(S.maxtrain)} |`;
    }),
    "",
    "After that the curve is flat: no further gym, no stat-scaled cost. A player who reaches Project Vault spends the rest of the quarter at the best multiplier in the game.");

  const g = probes.gym;
  p("## 5. Max Train and clicking, after the rebalance",
    "",
    "Same 1,500 energy, same 10,000-point stack:",
    "",
    "| | Stats gained | Happiness spent | Happiness left |",
    "|---|---|---|---|",
    `| 30 × Train | +${num(g[0].gain)} | ${num(g[0].happySpent)} | ${num(g[0].happyLeft)} |`,
    `| 1 × Max Train | +${num(g[1].gain)} | ${num(g[1].happySpent)} | ${num(g[1].happyLeft)} |`,
    "",
    `Max Train runs the sessions the bars allow, pays each at the average the bar yields over the run, and spends ${num(g[1].happySpent)} happiness — exactly what 30 clicks cost — instead of dumping all 10,000 for nothing. With its one-per-run momentum it now returns **${pct(g[1].gain / g[0].gain)}** of what clicking returns, where the first pass measured 55%.`,
    "",
    `The 90-day runs agree: happiness bought ${num(S.clicker.stats.trainStats)} stats for $${rows[0].costPerStat.toFixed(2)} each when clicking, and ${num(S.maxtrain.stats.trainStats)} stats for $${rows[1].costPerStat.toFixed(2)} each when max training — no longer the 122× gap. A Max Train also still empties the bar completely when happiness is the shorter one, which is the case a stacked run normally hits.`);

  p("## 6. Spikes",
    "",
    `Daily net worth gain is steady once the job is maxed (median ${short(rows[0].perDayMoney)}). What is left is progression, not printing:`,
    "",
    "| Spike | What happens | Size |",
    "|---|---|---|",
    "| Day 1–5 job ladder | three promotions multiply pay | income ×8 in five days |",
    "| Day 10–33 gym tiers | ×1.4 → ×1.9 → ×2.6 at 600 / 6,000 / 40,000 stats | stats/day roughly doubles |",
    `| Day 21 & 31 (Investor) | loan principal lands in the bank | net worth unchanged: the debt is netted now |`,
    `| Day 85–90 | level and merit compound the gym multiplier; bank interest on ${short(f.bank)} | ${money(f.bank * probes.bonds[0].weeklyPct / 100 / 7)} a day from interest |`);

  const b = BEFORE ? ledger(BEFORE.scenarios.clicker) : null;
  const playBefore = BEFORE ? BEFORE.scenarios.clicker.final : null;
  p("## 7. What the fixes changed",
    "",
    "Every finding from the first pass was reproduced, fixed in the shipped handlers, and re-run. Before/after figures come from `artifacts/before-fixes/` and the current run.",
    "",
    "| # | Finding | Fix | Measured after |",
    "|---|---|---|---|",
      `| 1 | Listed deeds paid out with no buyer | a buyer pool per property type; a sale never pays more than the agent's price | pump cycle **${signedShort(probes.deedPump.netCycle)}** (was +$3,464,125) |`,
    `| 2 | Current account paid 148% a year | 0.04% a day (${probes.bonds[0].aprPct.toFixed(0)}% APR), below every term on the card | interest faucet ${short(c.ledger["bank-interest"].in)} (was $5,194,593) |`,
    `| 3 | Borrowing out-earned the loan | weekly interest is charged on the balance, the loan rate is above the deposit rate, and net worth nets the debt | deposit + $12M borrowed versus the same deposit alone: **${signedShort(probes.loanArbitrage.loanEffect)}** over 13 weeks (was +$8.1M) |`,
    `| 4 | Expensive listings never sold | every due listing fills on its own price-dependent timer | 15 plushies at market: **${probes.itemListing.curve.map(x => x.plush).join("/")}** left at 1/6/24/72 h (was 15/15/15/15) |`,
    `| 5 | Max Train was a trap | it spends only the happiness its sessions use and pays the run's average | +${num(g[1].gain)} vs +${num(g[0].gain)} for the same ${num(g[1].happySpent)} happiness |`,
    `| 6 | The job paid 19× crime | 0.6× wage and one point every ${probes.jobs.pointMinutes} min | ${short(probes.jobs.rows[1].perDay)} a day vs ${short(c.ledger.crime.in / 90)} from crime |`,
    `| 7 | Net worth hid the bank and the debt | both counted, debt subtracted, credit limit follows | the limit no longer rises when you borrow |`,
    `| 8 | Nothing scaled as a sink | weekly upkeep of 0.6% of each deed's value | ${short(24 * 620000 * 0.006 * 13)} a quarter on 24 semis |`,
    `| 9 | The shop counter paid 60% of the live price, so a pumped market was an ATM | half the item's base price, capped at half of what the shop charges | a buy-sell round trip on ${num(probes.marketImpact.dumpedQty)} weed: **${signedShort(probes.marketImpact.sellBack - probes.marketImpact.buyCost)}** for ${money(probes.marketImpact.buyCost)} spent |`,
    `| 10 | A gym session cost 5% of the happiness carried, so a full tank trained at about 8 happiness a stat and a thin one at dozens | four happiness per point of gain, the old 140 as the floor | ${num(g[0].sessions)} sessions on a full bar: **+${num(g[0].gain)} stats for ${num(g[0].happySpent)} happiness** (${(g[0].happySpent / g[0].gain).toFixed(1)} a stat) |`,
    `| 11 | Cannabis at $240 made a stat $4 of mood, so the bottle price was decoration | $400 a bottle, 240 happiness: $1.67 a point, about $6.70 a stat | the clicker spends ${money(c.ledger.shop.out)} at shop shelves over 90 days for ${num(f.battle)} stats |`,
    "",
    "### 7.1 The deed pump is closed",
    "",
    `Buying six semis still moves the resale price (${money(probes.deedPump.resaleStart)} → ${money(probes.deedPump.resalePumped)}), which is fine: it is a price, not a payment. A listing is only paid when a buyer is waiting, and never above the ${money(probes.deedPump.agentPrice)} the agent charges for a new deed. Six buys, five listings, three hours: **${probes.deedPump.sold} sold** for ${money(probes.deedPump.cashDelta)}, a net **${signedShort(probes.deedPump.netCycle)}** once the purchases are counted. The pump is now a way to lose money slowly.`,
    "",
    "### 7.2 No more free money from the bank",
    "",
    `The current account pays 0.04% a day (${probes.bonds[0].aprPct.toFixed(0)}% a year) and every term on the card pays more, so locking money is finally worth it. A loan costs ${probes.loanArbitrage.borrowApr.toFixed(0)}% a year at a maxed score, and the interest is now actually charged: the balance used to fall by the full instalment every week, so the loan cost nothing at all. Since net worth also counts the debt, the credit limit no longer grows as you borrow, and depositing borrowed money earns less than it costs.`,
    "",
    "### 7.3 The item market is an exit again",
    "",
    `Listings fill on their own timers instead of six a tick cheapest-first, so a fair asking price for an expensive item clears: the 15 plushies that never sold in the first pass are gone within ${probes.itemListing.curve.find(x => x.plush === 0).hours} hours.`,
    "",
    "### 7.4 Job pay and property upkeep",
    "",
    `The job still leads the faucet table, but at ${short(probes.jobs.rows[1].perDay)} a day for the top rank it is ${(probes.jobs.rows[1].perDay / (c.ledger.crime.in / 90)).toFixed(0)}× crime rather than 19×. Upkeep is the counterweight: 0.6% of a deed's value every week, home included, which is $${num(Math.round(620000 * 0.006))} a week for a semi and scales with however many you hold.`);

  p("## 8. What is still open",
    "",
    `- **The sink is a purchase, not a drain.** ${short(lc.fin)} created against ${short(lc.fout)} destroyed in these runs, because none of the four scenarios buys recovery suites; a player who does turns the surplus into stats instead (section 3). The suite is bought once and then costs nothing, so the next step is a recurring cost on it — upkeep that scales with the levels you own — rather than another one-off.`,
    "- **The happiness ceiling (10,000).** Every stat in the game is ultimately bought with happiness, and that number is the whole money-to-power exchange rate.",
    `- **Smuggling is closed.** A UK round trip pays ${money(probes.smuggling.instantSale)} for ${short(probes.smuggling.spentOnGoods)} of stock and ${short(probes.smuggling.travelFees)} of flights: **${signedShort(probes.smuggling.instantProfit)}**, or ${signedShort(probes.smuggling.perHour)} an hour. The counter pays half an item's normal price, so carrying goods home to dump them there loses money; travel stays a collectible system rather than a trade route, and profit lives on the player market.`,
    "- **Fight losses** are the only sink that grows with activity, and rival cash is generated with the rival, so the mug win/loss columns cancel.");

  p("## 9. Method and caveats",
    "",
    "- Engine: `sim/sim.js`. jsdom + the shipped `shim.js`, `Date.now` replaced with a controllable clock, `Math.random` seeded. Actions go through the real `/api/action` router, so validation, cooldowns, market impact and the tick all run as in production.",
    "- Player policy: 4 logins a day, all job points worked, nerve spent on the best-paying safe crime, 2 fights a session, one course at a time, best faction and job the level allows, merits into gym then energy, happiness stacked with weed, surplus banked, best affordable property bought.",
    "- Money is accounted from the event log the game itself writes (`logEvent`) plus the bank's transaction list, reconciled against the wealth change. `bank-interest` is computed from the account's daily rate as the running game reports it, because it is not logged.",
    "- Net worth here = cash + bank + deposit positions + inventory at market price + deeds at resale. The game's own `netWorth` now counts the bank and subtracts the debt, matching this definition.",
    "- Caveats: NPC behaviour (rival cash, tenant arrivals, listings) is the game's own random tables, so absolute numbers move a few percent between seeds; the directions and ratios do not. The probe for loan arbitrage sets a maxed credit score directly, which a real player reaches after a handful of repaid loans.");

  // collapse the blank line p() puts between table rows so the tables render
  const lines = L.join("\n").split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === "" && out.length && out[out.length - 1].startsWith("|") &&
        (lines[i + 1] || "").startsWith("|")) continue;
    out.push(lines[i]);
  }
  return out.join("\n");
}

/* ---------------------------------------------------------------------- html */
function svgLine(series, key, opts) {
  const w = 860, h = 260, pad = { l: 66, r: 16, t: 16, b: 28 };
  const vals = [];
  for (const k of Object.keys(series)) for (const x of series[k]) vals.push(key(x));
  const max = Math.max(...vals), min = opts.log ? Math.min(...vals.filter(v => v > 0)) : 0;
  const lo = opts.log ? Math.log10(Math.max(1, min)) : 0;
  const hi = opts.log ? Math.log10(Math.max(2, max)) : max;
  const days = Math.max(...Object.keys(series).map(k => series[k].length));
  const X = d => pad.l + (w - pad.l - pad.r) * ((d - 1) / (days - 1));
  const Y = v => {
    const n = opts.log ? Math.log10(Math.max(1, v)) : v;
    return h - pad.b - (h - pad.t - pad.b) * ((n - lo) / (hi - lo || 1));
  };
  let out = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${opts.title}">`;
  out += `<rect x="0" y="0" width="${w}" height="${h}" fill="#0d1017"/>`;
  for (let i = 0; i <= 4; i++) {
    const v = lo + (hi - lo) * (i / 4);
    const y = h - pad.b - (h - pad.t - pad.b) * (i / 4);
    const lab = opts.log ? (Math.pow(10, v) >= 1e6 ? "$" + (Math.pow(10, v) / 1e6).toFixed(0) + "M" : "$" + Math.round(Math.pow(10, v) / 1000) + "k") : num(Math.pow(10, v));
    out += `<line x1="${pad.l}" y1="${y}" x2="${w - pad.r}" y2="${y}" stroke="#222a36"/>`;
    out += `<text x="${pad.l - 8}" y="${y + 4}" fill="#6b7789" font-size="11" text-anchor="end" font-family="ui-monospace,monospace">${lab}</text>`;
  }
  for (const d of [1, 15, 30, 45, 60, 75, 90]) {
    out += `<text x="${X(d)}" y="${h - 8}" fill="#6b7789" font-size="11" text-anchor="middle" font-family="ui-monospace,monospace">${d}d</text>`;
  }
  for (const k of Object.keys(series)) {
    const pts = series[k].map((x, i) => `${X(i + 1).toFixed(1)},${Y(key(x)).toFixed(1)}`).join(" ");
    out += `<polyline fill="none" stroke="${C[k]}" stroke-width="2" points="${pts}"/>`;
  }
  let lx = pad.l + 8;
  for (const k of Object.keys(series)) {
    out += `<rect x="${lx}" y="${pad.t + 2}" width="9" height="9" fill="${C[k]}"/>`;
    out += `<text x="${lx + 14}" y="${pad.t + 10}" fill="#9aa6b8" font-size="11" font-family="system-ui">${NAME[k]}</text>`;
    lx += 18 + NAME[k].length * 6.2;
  }
  return out + "</svg>";
}

function svgBars(items, opts) {
  const w = 860, rowH = 26, pad = { l: 190, r: 90, t: 10, b: 10 };
  const h = pad.t + pad.b + items.length * rowH;
  const max = Math.max(...items.map(i => i.v));
  let out = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${opts.title}">`;
  out += `<rect width="${w}" height="${h}" fill="#0d1017"/>`;
  items.forEach((it, i) => {
    const y = pad.t + i * rowH;
    const bw = (w - pad.l - pad.r) * (it.v / max);
    out += `<text x="${pad.l - 10}" y="${y + 15}" fill="#9aa6b8" font-size="12" text-anchor="end" font-family="system-ui">${it.name}</text>`;
    out += `<rect x="${pad.l}" y="${y + 4}" width="${Math.max(1, bw)}" height="15" rx="2" fill="${it.c || "#5ad1a0"}"/>`;
    out += `<text x="${pad.l + bw + 8}" y="${y + 16}" fill="#c9d3e2" font-size="12" font-family="ui-monospace,monospace">${it.label}</text>`;
  });
  return out + "</svg>";
}

function buildHtml() {
  const rows = summaryRows();
  const series = {};
  for (const k of Object.keys(S)) series[k] = S[k].series;
  const lc = ledger(S.clicker);
  const flow = lc.rows.filter(r => r.cat !== "property-buy").map(r => ({
    name: LABEL[r.cat] || r.cat,
    v: r.amount,
    label: (r.dir === "in" ? "+" : "−") + short(r.amount),
    c: r.dir === "in" ? "#5ad1a0" : "#f0778a"
  }));
  const statTable = rows.map(r => `<tr><td>${r.name}</td><td>${num(r.battle)}</td><td>+${num(r.battleMade)}</td><td>${num(r.perDayStats)}</td><td>${short(r.perDayMoney)}</td></tr>`).join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>Rift City — 90-day economy report</title>
<style>
body{background:#080a0f;color:#c9d3e2;font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;margin:0;padding:40px 28px 80px}
main{max-width:900px;margin:0 auto}h1{font-size:30px;letter-spacing:-.02em;margin:0 0 6px}
h2{font-size:19px;margin:38px 0 10px;color:#e7edf7;letter-spacing:-.01em}
.sub{color:#6b7789;margin-bottom:28px;font-size:13px}
table{border-collapse:collapse;width:100%;margin:10px 0 6px;font-size:13px}
th,td{text-align:left;padding:7px 10px;border-bottom:1px solid #1b2230}
th{color:#8fa0b6;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
td:not(:first-child),th:not(:first-child){text-align:right;font-variant-numeric:tabular-nums}
.card{background:#0d1017;border:1px solid #1b2230;border-radius:10px;padding:14px 16px;margin:16px 0}
.k{display:flex;gap:22px;flex-wrap:wrap;margin:18px 0}
.k div{background:#0d1017;border:1px solid #1b2230;border-radius:10px;padding:12px 16px;min-width:150px}
.k b{display:block;font-size:21px;color:#e7edf7;font-variant-numeric:tabular-nums}
.k span{font-size:11px;color:#6b7789;text-transform:uppercase;letter-spacing:.07em}
code{background:#131926;padding:1px 5px;border-radius:4px;font-size:12.5px;color:#a9c0dd}
.bad{color:#f0778a}.good{color:#5ad1a0}
svg{width:100%;height:auto;border:1px solid #1b2230;border-radius:10px;display:block;margin:10px 0}
</style></head><body><main>
<h1>Rift City — 90-day economy simulation</h1>
<div class="sub">Shipped game code, headless, virtual clock · 90 in-game days · 4 logins/day · ${sim.generated.slice(0, 10)}</div>
<div class="k">
<div><span>Net worth made (clicker)</span><b>${short(rows[0].made)}</b></div>
<div><span>Battle stats made</span><b>+${num(rows[0].battleMade)}</b></div>
<div><span>Money created</span><b>${short(lc.fin)}</b></div>
<div><span>Money destroyed</span><b>${short(lc.fout)}</b></div>
<div><span>Interest, zero clicks</span><b>${short(rows[0].interest)}</b></div>
</div>

<h2>Net worth, 90 days</h2>
${svgLine(series, x => x.netWorth, { log: false, title: "net worth" })}

<h2>Battle stats, 90 days</h2>
${svgLine(series, x => x.battle, { log: true, title: "battle stats" })}

<h2>Results</h2>
<table><tr><th>Run</th><th>Stats</th><th>Stats made</th><th>Stats/day</th><th>$/day</th></tr>${statTable}</table>

<h2>Every dollar created and destroyed (clicker, 90 days)</h2>
${svgBars(flow, { title: "flows" })}

<h2>Max Train vs clicking (same energy, same bar)</h2>
<table>
<tr><th>Same 1,500 energy, 10,000 happiness</th><th>Stats</th><th>Happiness spent</th><th>Happiness left</th><th>Happiness per stat</th></tr>
<tr><td>30 × Train</td><td>+${num(probes.gym[0].gain)}</td><td>${num(probes.gym[0].happySpent)}</td><td>${num(probes.gym[0].happyLeft)}</td><td>${(probes.gym[0].happySpent / probes.gym[0].gain).toFixed(2)}</td></tr>
<tr><td>1 × Max Train</td><td>+${num(probes.gym[1].gain)}</td><td>${num(probes.gym[1].happySpent)}</td><td>${num(probes.gym[1].happyLeft)}</td><td>${(probes.gym[1].happySpent / probes.gym[1].gain).toFixed(2)}</td></tr>
</table>
<div class="sub">The run now spends what its sessions cost and pays the bar's average, so the button is no longer a trap. Momentum is still paid once per run.</div>

<h2>The sink: recovery suites</h2>
<table><tr><th>Level</th><th>Cost of this level</th><th>Spent so far</th><th>Happiness ceiling</th><th>Gain at a full stack</th></tr>
${probes.upgradeSink.rows.slice(0, 8).map(r => `<tr><td>${r.level}</td><td>${money(r.cost)}</td><td>${money(r.spent)}</td><td>${num(r.ceiling)}</td><td>+${r.gainPct}%</td></tr>`).join("")}
</table>
<div class="sub">Ten levels cost ${short(probes.upgradeSink.total)} and take a full-stack happiness multiplier to +${gainAt(HAPPY_BASE + 10 * UPGRADE_STEP)}%. Bought from the Fit out tab of the deed market, one level at a time.</div>

<h2>Bank rates</h2>
<table><tr><th>Product</th><th>Lock</th><th>Weekly</th><th>APR</th></tr>
${probes.bonds.map(b => `<tr><td>${b.name}</td><td>${b.lockWeeks ? b.lockWeeks + "w" : "none"}</td><td>${b.weeklyPct.toFixed(2)}%</td><td>${b.aprPct.toFixed(0)}%</td></tr>`).join("")}
</table>

<h2>Listings at market price</h2>
<table><tr><th>Hours listed</th><th>Weed left (of 15)</th><th>Union Jack Plushie left (of 15)</th></tr>
${probes.itemListing.curve.map(c => `<tr><td>${c.hours}h</td><td>${c.weed}</td><td>${c.plush}</td></tr>`).join("")}
</table>
<div class="sub">Every due listing fills on its own price-dependent timer, so the expensive-but-fair listing clears too: 15 Union Jack Plushies went from never selling to gone within six hours.</div>

<h2>Deed pump</h2>
<table><tr><th>Purchase</th><th>Paid</th><th>Resale before</th><th>Resale after</th></tr>
${probes.deedPump.buys.map((b, i) => `<tr><td>${i + 1}</td><td>${money(b.paid)}</td><td>${money(b.resaleBefore)}</td><td>${money(b.resaleAfter)}</td></tr>`).join("")}
</table>
<div class="card">Buy 6 semis at the fixed ${money(620000)} ask → resale climbs to ${money(probes.deedPump.resalePumped)} → list 5 → only <b>${probes.deedPump.sold}</b> find a buyer in 3 hours, and no buyer pays above ${money(probes.deedPump.agentPrice)}. The cycle nets <b class="bad">${signedShort(probes.deedPump.netCycle)}</b>.</div>
</main></body></html>`;
}

fs.writeFileSync(path.join(ROOT, "artifacts", "economy-report.md"), buildMarkdown());
fs.writeFileSync(path.join(ROOT, "artifacts", "economy-report.html"), buildHtml());
console.log("wrote artifacts/economy-report.md and .html");
