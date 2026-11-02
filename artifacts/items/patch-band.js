/* Drops the Weapon / Armour / Life trio from the inventory header.

   The Items page opened with three counters reading back the weapon in your hand,
   the armour on your back and your life bar - none of which is an item, and all of
   which is already on screen: the equipped tags sit on the rows themselves, the
   armour and damage figures are in each row's description, and life is in the
   status strip at the top of every page. On a narrow phone the trio pushed the
   header to a second line for three numbers the page had just repeated.

   What is left is what the page is actually about: how many items you carry and
   what they are worth.

   Idempotent: the edit checks for itself first. Run against both the served
   bundle and the dist copy. */
const fs = require("fs");

const START = ',s.jsxs("div",{className:"band-stats",children:[s.jsxs("div",{children:[s.jsx("span",{className:"muted small",children:"Weapon"})';
const NEXT = ',k.travel&&s.jsx(Q,{title:"Your stash is in Rift City"';
const MARK = 'title:"Your stash is in Rift City"';

function patch(file) {
  const s = fs.readFileSync(file, "utf8");
  const i = s.indexOf(START);
  if (i < 0) return file + ": already patched";
  if (s.split(START).length - 1 !== 1) throw new Error(file + ": inventory counters are not unique");
  const j = s.indexOf(NEXT, i);
  if (j < 0) throw new Error(file + ": stash card anchor not found");
  if (!/^\]\}\)$/.test(s.slice(j - 3, j))) throw new Error(file + ": unexpected shape after counters: " + s.slice(j - 12, j));
  fs.writeFileSync(file, s.slice(0, i) + s.slice(j - 3));
  return file + ": weapon / armour / life counters removed (" + (j - i - 3) + " chars)";
}

for (const f of ["assets/index-CIV6y_VA.js", "dist/assets/index-CIV6y_VA.js"]) {
  console.log(patch(f));
}
