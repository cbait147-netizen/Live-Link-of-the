/* Puts the battle weight back into the bundle's max-life formula.

   shim.js sizes both life bars off the same recipe - level plus the weight you
   have trained into, plus merits and gear - but the served React bundle carried
   its own copy of that formula, written before the change and still built from
   level alone. The home screen, the gym card and the item buttons read that copy
   while the fight screen read shim's, so the same account had two different life
   bars: a level-sized one at home and a trained one in a fight.

   `ya` is the bundle's own battle total, so the copy now says what shim says.

   Idempotent: the edit checks for itself first. Run against both the served
   bundle and the dist copy. */
const fs = require("fs");

const OLD = 'Yt=o=>Math.round((100+o.player.level*12+bn(o,"life")*15)*(1+at(o,"life")))';
const NEW = 'Yt=o=>Math.round((100+o.player.level*12+ya(o)*.5+bn(o,"life")*15)*(1+at(o,"life")))';

function patch(file) {
  const s = fs.readFileSync(file, "utf8");
  if (s.indexOf(NEW) >= 0) return file + ": already patched";
  if (s.split(OLD).length - 1 !== 1) throw new Error(file + ": life formula anchor is not unique");
  fs.writeFileSync(file, s.replace(OLD, NEW));
  return file + ": life formula now carries battle weight";
}

for (const f of ["assets/index-CIV6y_VA.js", "dist/assets/index-CIV6y_VA.js"]) {
  console.log(patch(f));
}
