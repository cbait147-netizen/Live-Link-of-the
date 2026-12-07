/* Gives the 37 items that had no artwork a photograph, on every screen that
   draws an item icon. The icon component already turns a map entry that starts
   with "art:" into an <img class="thumb-art">, so this only points each entry
   at its file; the component patch from the smoke grenade is reused as is.

   Idempotent: a second run finds each entry already pointing at its picture. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");

const ART = [
  ["knife", "knife"], ["bat", "bat"], ["pistol", "pistol"], ["smg", "smg"],
  ["rifle", "rifle"], ["chainsaw", "chainsaw"], ["jacket", "jacket"],
  ["vest", "vest"], ["riot", "riot"], ["exo", "exo"], ["sfak", "sfak"],
  ["fak", "fak"], ["morphine", "morphine"], ["blood", "blood"], ["beer", "beer"],
  ["weed", "weed"], ["lsd", "lsd"], ["xanax", "xanax"], ["speed", "speed"],
  ["edrink", "edrink"], ["smoke", "smoke-grenade"], ["fhc", "fhc"],
  ["uk_plush", "uk_plush"], ["uk_watch", "uk_watch"],
  ["mx_figurine", "mx_figurine"], ["mx_bracelet", "mx_bracelet"],
  ["ca_syrup", "ca_syrup"], ["ca_moose", "ca_moose"], ["jp_sword", "jp_sword"],
  ["jp_neon", "jp_neon"], ["ch_gold", "ch_gold"], ["za_diamond", "za_diamond"],
  ["mx_sombrero", "mx_sombrero"], ["jp_lacquer", "jp_lacquer"],
  ["za_beads", "za_beads"], ["za_wine", "za_wine"], ["ch_watch", "ch_watch"]
];

const files = ["assets/index-CIV6y_VA.js"];
let changed = 0;

for (const file of files) {
  const full = path.join(ROOT, file);
  let s = fs.readFileSync(full, "utf8");

  for (const [key, image] of ART) {
    const want = "art:/assets/items/" + image + ".png";
    const re = new RegExp("(\\b" + key + ':")[^"]*(")');
    const found = s.match(re);
    if (!found) throw new Error(file + ": no icon entry for " + key);
    if (found[0].indexOf(want) >= 0) continue;
    s = s.replace(re, "$1" + want + "$2");
    changed++;
  }

  fs.writeFileSync(full, s);
}

// The picture inside a thumb, both sizes. Already there from the smoke grenade.
const cssFile = path.join(ROOT, "assets/index-C6He6ZPb.css");
let css = fs.readFileSync(cssFile, "utf8");
if (css.indexOf(".thumb-art{") < 0) {
  css += ".thumb img,.thumb-art{width:100%;height:100%;object-fit:contain;display:block;padding:1px}\n";
  fs.writeFileSync(cssFile, css);
}

console.log("icon entries pointed at pictures: " + changed);
