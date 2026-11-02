/* Gives the Smoke Grenade its own photograph, on the Items page, the shop shelf
   and the player market, instead of an emoji standing in for it.

   The icon component takes whatever it is given as `children`, so the item's
   entry in the emoji map points at the picture with an `art:` prefix and the
   component turns that into an <img>. One place to change, and every listing
   that draws an item icon picks it up. Idempotent. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

const ART = "/assets/items/smoke-grenade.png";

function once(src, find, replace, label) {
  const n = src.split(find).length - 1;
  if (n !== 1) throw new Error(label + ": anchor found " + n + " times");
  return src.replace(find, replace);
}

// 1. the item's entry in the emoji map
for (const f of ["assets/index-CIV6y_VA.js", "dist/assets/index-CIV6y_VA.js"]) {
  let s = read(f);
  if (s.indexOf("art:" + ART) < 0) {
    s = once(s, 'edrink:"\u{1F964}",', 'edrink:"\u{1F964}",smoke:"art:' + ART + '",', f + " emoji map");
  }
  // 2. the icon component: a thumb holding a picture instead of a character
  if (s.indexOf("thumb-art") < 0) {
    s = once(s,
      'children:o}):null}',
      'children:typeof o==="string"&&o.indexOf("art:")===0?s.jsx("img",{className:"thumb-art",src:o.slice(4),alt:""}):o}):null}',
      f + " icon component");
  }
  write(f, s);
}

// 3. one rule for the picture inside a thumb, both sizes
const rule = ".thumb img,.thumb-art{width:100%;height:100%;object-fit:contain;display:block;padding:1px}\n";
for (const f of ["assets/index-C6He6ZPb.css", "dist/assets/index-C6He6ZPb.css"]) {
  let s = read(f);
  if (s.indexOf(".thumb-art{") < 0 && s.indexOf(".thumb img") < 0) s += rule;
  write(f, s);
}

console.log("smoke art wired");
