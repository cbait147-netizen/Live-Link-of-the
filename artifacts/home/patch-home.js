/* Drops the Equipment card from the home screen.

   The card repeated what the Items page already owns — the weapon in your hand,
   the armour on your back, the gym you train at and its bonus — and it was the
   widest thing on the page for what it said. Everything it read out still lives
   where it is acted on: the Items page for weapon and armour, the gym screen for
   the gym and its bonus, and the "Training at ..." line on the Battle stats card
   right above where the card used to sit. With it gone the row holds two cards
   (Criminal record, Active mission), so it becomes a two-column grid.

   Idempotent: the edit checks for itself first. Run against both the served
   bundle and the dist copy. */
const fs = require("fs");

const START = 's.jsxs("div",{className:"grid grid-3",children:[s.jsxs(Q,{title:"Equipment",children:[';
const END = 's.jsxs(Q,{title:"Criminal record"';
const MARK = 'className:"grid grid-2",children:[s.jsxs(Q,{title:"Criminal record"';

function patch(file) {
  let s = fs.readFileSync(file, "utf8");
  if (s.indexOf(MARK) >= 0) return file + ": already patched";
  const i = s.indexOf(START);
  if (i < 0) throw new Error(file + ": equipment card anchor not found");
  const j = s.indexOf(END, i);
  if (j < 0) throw new Error(file + ": criminal record card anchor not found");
  if (s.split(START).length - 1 !== 1) throw new Error(file + ": equipment card anchor is not unique");
  s = s.slice(0, i) + 's.jsxs("div",{className:"grid grid-2",children:[' + s.slice(j);
  fs.writeFileSync(file, s);
  return file + ": equipment card removed";
}

for (const f of ["assets/index-CIV6y_VA.js", "dist/assets/index-CIV6y_VA.js"]) {
  console.log(patch(f));
}
