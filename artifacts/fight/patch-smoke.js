/* Adds the Smoke Grenade and its five-fight cover to the game layer, and the
   same item to the React bundle's catalogue so the shop and the Items page
   list it. Idempotent: every edit checks for itself first. */
const fs = require("fs");

function patch(file, edits) {
  let s = fs.readFileSync(file, "utf8");
  const report = [];
  for (const e of edits) {
    if (s.indexOf(e.mark) >= 0) { report.push("have  " + e.name); continue; }
    const n = s.split(e.find).length - 1;
    if (n !== 1) throw new Error(e.name + ": anchor found " + n + " times in " + file);
    s = s.replace(e.find, e.replace);
    report.push("patch " + e.name);
  }
  fs.writeFileSync(file, s);
  return report;
}

const shim = [
  {
    name: "smoke item",
    mark: 'smoke: { id: "smoke"',
    find: '    edrink: { id: "edrink", name: "Energy Drink", cat: "booster", price: 1100, energy: 15, desc: "+15 energy." },',
    replace: '    edrink: { id: "edrink", name: "Energy Drink", cat: "booster", price: 1100, energy: 15, desc: "+15 energy." },\n' +
      '    /* Measured over 400 fights a side in artifacts/fight/measure-smoke.js:\n' +
      '       cover is worth +4.5 points of win rate against a harder target and\n' +
      '       +1.8 in an even fight, about $130-195 of extra mugging per grenade.\n' +
      '       Priced above that return, below a first aid kit, so it is a choice\n' +
      '       rather than a tax. */\n' +
      '    smoke: { id: "smoke", name: "Smoke Grenade", cat: "booster", price: 450, smokeFights: 5,\n' +
      '      desc: "Thrown at the start of your next 5 attacks: +10% speed, -10% target dexterity." },'
  },
  {
    name: "shop shelf",
    mark: '"edrink", "smoke"]',
    find: '    "Bits \'n\' Bobs": ["beer", "weed", "sfak", "edrink"],',
    replace: '    "Bits \'n\' Bobs": ["beer", "weed", "sfak", "edrink", "smoke"],'
  },
  {
    name: "use smoke",
    mark: "p.smoke = item.smokeFights;",
    find: '      if (item.cat === "collectible") fail("Collectibles are for selling, not eating.");\n',
    replace: '      if (item.cat === "collectible") fail("Collectibles are for selling, not eating.");\n' +
      "      if (item.smokeFights) {\n" +
      "        // A grenade buys a run of fights, not a stat: the count is spent by\n" +
      "        // the attack handler, so it can never be banked or sold on.\n" +
      "        p.smoke = item.smokeFights;\n" +
      "        takeItem(p.inventory, a.id, 1);\n" +
      '        logEvent(s, "good", "Popped a " + item.name + " \\u2014 cover for " + p.smoke + " fights.");\n' +
      "        return { item: a.id, smoke: p.smoke };\n" +
      "      }\n"
  },
  {
    name: "smoke in the fight",
    mark: "var theirDex = rival.stats.dexterity",
    find: "      var pDex = p.battle.dexterity * (1 + gb.dexterity);\n",
    replace: "      var pDex = p.battle.dexterity * (1 + gb.dexterity);\n" +
      "      // Cover burns one attack at a time and tilts the exchange both ways:\n" +
      "      // you move quicker, and they cannot pick you out of the haze.\n" +
      "      var smokeLeft = Math.max(0, p.smoke || 0);\n" +
      "      if (smokeLeft > 0) { p.smoke = smokeLeft - 1; pSpd *= 1.1; }\n" +
      "      var theirDex = rival.stats.dexterity * (smokeLeft > 0 ? 0.9 : 1);\n" +
      "      var theirSpd = rival.stats.speed;\n"
  },
  {
    name: "initiative",
    mark: "pSpd + pDex >= theirSpd + theirDex",
    find: "      var iGoFirst = pSpd + pDex >= rival.stats.speed + rival.stats.dexterity;",
    replace: "      var iGoFirst = pSpd + pDex >= theirSpd + theirDex;"
  },
  {
    name: "my hit chance",
    mark: "hitChance(pSpd, theirDex)",
    find: "            if (Math.random() < hitChance(pSpd, rival.stats.dexterity)) {",
    replace: "            if (Math.random() < hitChance(pSpd, theirDex)) {"
  },
  {
    name: "their hit chance",
    mark: "hitChance(theirSpd, pDex)",
    find: "            if (Math.random() < hitChance(rival.stats.speed, pDex)) {",
    replace: "            if (Math.random() < hitChance(theirSpd, pDex)) {"
  },
  {
    name: "smoke log line",
    mark: 'log.push("Smoke blooms',
    find: '      log.push(iGoFirst ? "You move first." : rival.name + " moves first.");\n',
    replace: '      log.push(iGoFirst ? "You move first." : rival.name + " moves first.");\n' +
      '      if (smokeLeft > 0) log.push("Smoke blooms across the street. " + rival.name + " loses sight of you.");\n'
  },
  {
    name: "new player field",
    mark: "        smoke: 0,\n        bustUntil",
    find: "        hospitalUntil: 0,\n        bustUntil: 0,",
    replace: "        hospitalUntil: 0,\n        smoke: 0,\n        bustUntil: 0,"
  },
  {
    name: "grenade glyph",
    mark: '"grenade":"s:',
    find: '"w_melee":"s:M3 20.8l4.2-4.2',
    replace: '"grenade":"s:M9.4 9.6h5.2c1.7 0 3 1.3 3 3v3.8c0 2.7-2.1 4.8-4.8 4.8h-1.1c-2.7 0-4.8-2.1-4.8-4.8v-3.8c0-1.7 1.3-3 3-3z|' +
      'h:M10.4 6.4h3.2v3.4h-3.2z|a:M13.4 3.8h5.4v1.8h-5.4z|t:M19 5.6h2.2v1.6h-2.2z|' +
      'm:M10.6 12.8h2.4v2.4h-2.4z|s:M8.6 7.6h7.4v1.6H8.6z","w_melee":"s:M3 20.8l4.2-4.2'
  }
];

const bundle = [
  {
    name: "bundle item",
    mark: 'smoke:{id:"smoke"',
    find: 'edrink:{id:"edrink",name:"Energy Drink",cat:"booster",price:1100,energy:15,desc:"+15 energy."},',
    replace: 'edrink:{id:"edrink",name:"Energy Drink",cat:"booster",price:1100,energy:15,desc:"+15 energy."},' +
      'smoke:{id:"smoke",name:"Smoke Grenade",cat:"booster",price:450,smokeFights:5,' +
      'desc:"Thrown at the start of your next 5 attacks: +10% speed, -10% target dexterity."},'
  },
  {
    name: "bundle shelf",
    mark: '"Bits \'n\' Bobs":["beer","weed","sfak","edrink","smoke"]',
    find: '"Bits \'n\' Bobs":["beer","weed","sfak","edrink"]',
    replace: '"Bits \'n\' Bobs":["beer","weed","sfak","edrink","smoke"]'
  }
];

console.log(patch("shim.js", shim).join("\n"));
console.log(patch("assets/index-CIV6y_VA.js", bundle).join("\n"));
