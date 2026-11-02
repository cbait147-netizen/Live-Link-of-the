/* Makes the temp slot a one-at-a-time, one-fight resource.

   Using a temp item arms it; while it is armed nothing else can be loaded (the
   Items page button locks, and the action refuses), and the effect lands in the
   fight it is thrown into rather than leaking across a run of attacks. The smoke
   grenade covers five of your own swings inside that single fight, counted swing
   by swing, and is spent whether the fight is long, short, won or lost.

   The fight also records the two life totals after every log line so the screen
   can walk the bars down in step with the log instead of snapping at the end.

   Idempotent: every edit checks for itself first. Runs after patch-smoke.js and
   patch-fight.js, which own the code these edits sit in. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");

function patch(file, edits) {
  let s = fs.readFileSync(path.join(ROOT, file), "utf8");
  const report = [];
  for (const e of edits) {
    if (s.indexOf(e.mark) >= 0) { report.push("have  " + e.name + " (" + file + ")"); continue; }
    const n = s.split(e.find).length - 1;
    if (e.count !== undefined ? n !== e.count : n !== 1) {
      throw new Error(e.name + ": anchor found " + n + " times in " + file);
    }
    s = e.count === undefined ? s.replace(e.find, e.replace) : s.split(e.find).join(e.replace);
    report.push("patch " + e.name + " (" + file + ")");
  }
  fs.writeFileSync(path.join(ROOT, file), s);
  return report;
}

const shim = [
  {
    name: "five-turn constant",
    mark: "SMOKE_TURNS = 5",
    find: "  var GYM_ENERGY = 50, GYM_HAPPY = 140, GYM_HAPPY_PER_STAT = 4, ATTACK_ENERGY = 10;",
    replace: "  var GYM_ENERGY = 50, GYM_HAPPY = 140, GYM_HAPPY_PER_STAT = 4, ATTACK_ENERGY = 10;\n" +
      "  // How many of your own swings a smoke grenade covers. It is a fight's worth\n" +
      "  // of cover, not a run of fights: thrown once, spent in one bout.\n" +
      "  var SMOKE_TURNS = 5;"
  },
  {
    name: "smoke item",
    mark: 'smokeTurns: 5',
    find: '    smoke: { id: "smoke", name: "Smoke Grenade", cat: "booster", price: 450, smokeFights: 5,\n' +
      '      desc: "Thrown at the start of your next 5 attacks: +10% speed, -10% target dexterity." },',
    replace: '    smoke: { id: "smoke", name: "Smoke Grenade", cat: "booster", price: 450, smokeTurns: 5,\n' +
      '      desc: "Thrown into one fight: +10% speed and -10% target dexterity for your first 5 turns." },'
  },
  {
    name: "one temp at a time",
    mark: "A temp item is already loaded",
    find: "      if (item.smokeFights) {\n" +
      "        // A grenade buys a run of fights, not a stat: the count is spent by\n" +
      "        // the attack handler, so it can never be banked or sold on.\n" +
      "        p.smoke = item.smokeFights;\n" +
      "        takeItem(p.inventory, a.id, 1);\n" +
      '        logEvent(s, "good", "Popped a " + item.name + " \\u2014 cover for " + p.smoke + " fights.");\n' +
      "        return { item: a.id, smoke: p.smoke };\n" +
      "      }\n",
    replace: "      if (item.smokeTurns) {\n" +
      "        // The slot holds one temp item. A second one popped over the top of a\n" +
      "        // loaded grenade would be billed and then thrown away with it.\n" +
      '        if ((p.smoke || 0) > 0) fail(item.name + " is already loaded. Throw it in a fight first.");\n' +
      "        // The count lives on the player and is spent by the attack handler, so\n" +
      "        // it can never be banked, sold on, or stacked.\n" +
      "        p.smoke = item.smokeTurns;\n" +
      "        takeItem(p.inventory, a.id, 1);\n" +
      '        logEvent(s, "good", "Popped a " + item.name + " \\u2014 cover for your first " + p.smoke + " turns in the next fight.");\n' +
      "        return { item: a.id, smoke: p.smoke };\n" +
      "      }\n"
  },
  {
    name: "temp is thrown into one fight",
    mark: "var smokeTurns = Math.min(SMOKE_TURNS",
    find: "      // Cover burns one attack at a time and tilts the exchange both ways:\n" +
      "      // you move quicker, and they cannot pick you out of the haze.\n" +
      "      var smokeLeft = Math.max(0, p.smoke || 0);\n" +
      "      if (smokeLeft > 0) { p.smoke = smokeLeft - 1; pSpd *= 1.1; }\n" +
      "      var theirDex = rival.stats.dexterity * (smokeLeft > 0 ? 0.9 : 1);\n",
    replace: "      // A temp item is thrown once, into this fight, and what it buys is a run\n" +
      "      // of your own turns - counted swing by swing, so a long fight gets no\n" +
      "      // more of it than a short one and nothing carries to the next target.\n" +
      "      var smokeTurns = Math.min(SMOKE_TURNS, Math.max(0, p.smoke || 0));\n" +
      "      if (smokeTurns > 0) p.smoke = 0;\n" +
      "      var theirDex = rival.stats.dexterity;\n"
  },
  {
    name: "life trace",
    mark: "function note(line)",
    find: "      var log = [];\n      var rounds = 0;\n",
    replace: "      // Every line carries the two life totals it leaves behind, so the screen\n" +
      "      // can walk the bars down in step with the log instead of snapping them\n" +
      "      // at the end of the fight.\n" +
      "      var log = [], hpAt = [];\n      var rounds = 0;\n\n" +
      "      function note(line) {\n" +
      "        log.push(line);\n" +
      "        hpAt.push({ you: Math.max(0, Math.round(myHp)), them: Math.max(0, Math.round(theirHp)) });\n" +
      "      }\n"
  },
  {
    name: "opening turn",
    mark: "(pSpd * (opening ? 1.1 : 1)) + pDex",
    find: "      var iGoFirst = pSpd + pDex >= theirSpd + theirDex;\n" +
      '      log.push(iGoFirst ? "You move first." : rival.name + " moves first.");\n' +
      '      if (smokeLeft > 0) log.push("Smoke blooms across the street. " + rival.name + " loses sight of you.");\n',
    replace: "      var opening = smokeTurns > 0;\n" +
      "      var iGoFirst = (pSpd * (opening ? 1.1 : 1)) + pDex >= theirSpd + (theirDex * (opening ? 0.9 : 1));\n" +
      '      note(iGoFirst ? "You move first." : rival.name + " moves first.");\n' +
      '      if (opening) note("Smoke blooms across the street. " + rival.name + " loses sight of you.");\n'
  },
  {
    name: "cover counts your swings",
    mark: "var haze = smokeTurns > 0",
    find: "          if (order[o] === \"you\") {\n" +
      "            if (Math.random() < hitChance(pSpd, theirDex)) {\n",
    replace: "          if (order[o] === \"you\") {\n" +
      "            // The cover is spent on your swings only: it makes you quicker and\n" +
      "            // hard to pick out, and it does not shorten their turns.\n" +
      "            var haze = smokeTurns > 0;\n" +
      "            if (haze) smokeTurns--;\n" +
      "            if (Math.random() < hitChance(pSpd * (haze ? 1.1 : 1), theirDex * (haze ? 0.9 : 1))) {\n"
  },
  {
    name: "you hit line",
    mark: 'note("You hit "',
    find: '              log.push("You hit " + rival.name + " for " + r.dmg + (r.crit ? " (critical)" : "") + ".");',
    replace: '              note("You hit " + rival.name + " for " + r.dmg + (r.crit ? " (critical)" : "") + ".");'
  },
  {
    name: "you miss line",
    mark: 'note("You miss "',
    find: '              log.push("You miss " + rival.name + ".");',
    replace: '              note("You miss " + rival.name + ".");'
  },
  {
    name: "they hit line",
    mark: "note(rival.name + \" hits you for \"",
    find: '              log.push(rival.name + " hits you for " + t.dmg + (t.crit ? " (critical)" : "") + ".");',
    replace: '              note(rival.name + " hits you for " + t.dmg + (t.crit ? " (critical)" : "") + ".");'
  },
  {
    name: "they miss line",
    mark: 'note(rival.name + " misses you.")',
    find: '              log.push(rival.name + " misses you.");',
    replace: '              note(rival.name + " misses you.");'
  },
  {
    name: "win line",
    mark: 'note("You win. "',
    find: '        log.push("You win. " + fmt(mug) + " taken.");',
    replace: '        note("You win. " + fmt(mug) + " taken.");'
  },
  {
    name: "loss line",
    mark: 'note(dropped',
    find: "      log.push(dropped\n" +
      '        ? rival.name + " puts you down and takes " + fmt(dropped) + " from your pocket."\n' +
      '        : rival.name + " puts you down.");',
    replace: "      note(dropped\n" +
      '        ? rival.name + " puts you down and takes " + fmt(dropped) + " from your pocket."\n' +
      '        : rival.name + " puts you down.");'
  },
  {
    name: "hand the trace to the screen",
    mark: "hp: hpAt.slice(-40)",
    find: "log: log.slice(-40) }",
    replace: "log: log.slice(-40), hp: hpAt.slice(-40) }",
    count: 2
  }
];

// The React bundle carries its own copy of the catalogue for the shop and the
// Items page, so the grenade's one-line description has to agree with the shim.
const bundle = [
  {
    name: "bundle smoke copy",
    mark: "smokeTurns:5",
    find: 'smoke:{id:"smoke",name:"Smoke Grenade",cat:"booster",price:450,smokeFights:5,' +
      'desc:"Thrown at the start of your next 5 attacks: +10% speed, -10% target dexterity."}',
    replace: 'smoke:{id:"smoke",name:"Smoke Grenade",cat:"booster",price:450,smokeTurns:5,' +
      'desc:"Thrown into one fight: +10% speed and -10% target dexterity for your first 5 turns."}'
  }
];

const report = patch("shim.js", shim)
  .concat(patch("assets/index-CIV6y_VA.js", bundle))
  .concat(patch("dist/assets/index-CIV6y_VA.js", bundle));
console.log(report.join("\n"));
