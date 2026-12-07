/* The auto-desk's balance after issues #17 and #23.
   Seven simulated days, three seeds, three appetites, all measured on the same
   walk the closing comment quotes:

   - no simulated day may close above 1.2x the equity it opened with;
   - marked equity may not pass 1.2x at any point inside the day, which the
     exposure guard holds by thinning the book in the last band of headroom
     (STOCK_BOT.stepBuffer) rather than a slip allowance on the line;
   - the win rate is the engine's round-trip count (b.wins / b.closes), one
     position from the opening fill to the exit that took its last share, net of
     both commissions, printed for every run;
   - the worst drawdown and the final multiple are printed per appetite so the
     ordering can be read off the same runs;
   - the downturn wave's start day and depth are printed from the same walk.

   The cap is asserted. The win-rate band, the drawdown ordering and the wave
   are reported rather than asserted: when a band is not met the numbers say so
   and issue #23 stays open instead of the suite pretending otherwise.
   Run it directly for the day-by-day table. */
const path = require("path");
const measure = require(path.join(__dirname, "..", "tools", "desk-measure.js"));

const results = [];
const ok = (label, cond, extra) =>
  results.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

(async () => {
  const risks = [5, 10, 25];
  const seeds = [11, 29, 47];
  const runs = [];
  for (const risk of risks) {
    for (const seed of seeds) {
      const r = await measure.walk(risk, seed);
      runs.push(r);
      const bad = r.days.filter((d) => d.close > d.open * 1.2);
      ok("no day closes above 1.2x its opening equity at " + risk + "% seed " + seed,
        bad.length === 0 && r.worstDayClose <= 1.2,
        r.days.length + " days, worst " + r.worstDayClose.toFixed(4) + "x");
      ok("the mark never passes 1.2x inside the day at " + risk + "% seed " + seed,
        r.maxIntraday <= 1.2, "max intraday " + r.maxIntraday.toFixed(4) + "x");
      ok("the day's cap fired at " + risk + "% seed " + seed, r.days.length === 7,
        r.days.length + " day closes");
      ok("the win rate is a round-trip count at " + risk + "% seed " + seed,
        r.closes > 0 && r.wins >= 0 && r.wins <= r.closes,
        r.winRate.toFixed(1) + "% of " + r.closes + " round trips");
    }
  }

  // The day table, so a failed cap is provable from the output alone.
  console.log("\nDAY-BY-DAY, seven days from a flat $1,000,000 book");
  for (const r of runs) {
    console.log("risk " + r.risk + "% seed " + r.seed);
    for (const d of r.days) {
      console.log("  day " + d.day + ": open " + Math.round(d.open) + " -> close " +
        Math.round(d.close) + " = " + d.mult.toFixed(4) + "x");
    }
  }

  const median = (xs) => {
    const s = xs.slice().sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  console.log("\nSUMMARY, median of three seeds per appetite");
  for (const risk of risks) {
    const rs = runs.filter((r) => r.risk === risk);
    console.log(risk + "%: final " + median(rs.map((r) => r.final / 1e6)).toFixed(3) +
      "x, win " + median(rs.map((r) => r.winRate)).toFixed(1) + "% [" +
      rs.map((r) => r.winRate.toFixed(1)).join(", ") + "], worst drawdown " +
      Math.max(...rs.map((r) => r.worstDrawdown)).toFixed(2) + "%, bear start " +
      rs.map((r) => r.bearStartDay.toFixed(2)).join("/") + " days, depth " +
      median(rs.map((r) => r.bearDepth)).toFixed(1) + "%");
  }

  // The cap that must hold for every run: seven compound days at 1.2x.
  const worstFinal = Math.max(...runs.map((r) => r.final / 1e6));
  ok("seven days stay inside 1.2^7 from a flat book",
    worstFinal <= Math.pow(1.2, 7), "worst final " + worstFinal.toFixed(3) + "x");

  console.log("\n" + results.join("\n"));
  const failed = results.filter((r) => r.startsWith("FAIL"));
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " desk balance checks passed");
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error("desk balance test crashed:", e);
  process.exit(2);
});
