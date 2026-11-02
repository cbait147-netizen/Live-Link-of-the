/* Splices the solo-attack screen into shim.js: the preview helper inside the
   game closure, the two functions it needs on window.__rift for the UI, and the
   screen itself at the end of the file. Idempotent: re-running replaces both
   the helper and the expose block, so editing the blocks here is enough. */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const FILE = path.join(ROOT, "shim.js");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");

const previewBlock = read("preview-block.js");
const screenBlock = read("screen-block.js");
const lockBlock = read("temp-lock.js");
const previewStart = "  /* --------------------------------------------------------- solo attack view";
const previewEnd = "  /* === end solo attack preview === */";
const exposeBlock = `    fight: {
      cost: ATTACK_ENERGY,
      preview: function (id) { return fightPreview(state, id); },
      itemName: function (id) { return ITEMS[id] ? ITEMS[id].name : String(id || "").replace(/_/g, " "); },
      // The Items page lock asks which items occupy the temp slot rather than
      // hard-coding a name, so the temp weapon section can add its own.
      temps: function () {
        var out = [];
        for (var id in ITEMS) if (ITEMS[id] && ITEMS[id].smokeTurns) out.push(id);
        return out;
      }
    },
`;
// The weapon silhouettes live in the armory's closure, so that is where the
// glyph call has to be handed out from.
const iconAnchor = '  var ICON_WEAPON = { melee: "w_melee", long: "w_long", short: "w_short" };\n';
const iconExpose = iconAnchor +
  '  if (window.__rift) window.__rift.icon = function (key, size) { return iconSvg(key, size); };\n';

let src = fs.readFileSync(FILE, "utf8");

// 1. preview helper: replace the region between its banner and its sentinel,
//    or insert it after attackChance the first time.
const from = src.indexOf(previewStart);
if (from >= 0) {
  let to = src.indexOf(previewEnd, from), tail = 0;
  if (to < 0) {
    // a block spliced before the sentinel existed: it ends on its last field
    tail = "        bonus: { strength: 0, defense: 0, speed: 0, dexterity: 0 }\n      }\n    };\n  }\n".length;
    to = src.indexOf("        bonus: { strength: 0, defense: 0, speed: 0, dexterity: 0 }\n      }\n    };\n  }\n", from);
    if (to < 0) throw new Error("preview block end missing");
  } else {
    tail = previewEnd.length;
  }
  src = src.slice(0, from) + previewBlock + src.slice(to + tail);
} else {
  const anchor = "  function attackChance(s, rival) {\n";
  const at = src.indexOf(anchor);
  if (at < 0) throw new Error("attackChance anchor missing");
  const close = src.indexOf("\n  }\n", at) + "\n  }\n".length;
  src = src.slice(0, close) + previewBlock + src.slice(close);
}

// 2. what the screen reads off window.__rift: replace whatever fight object is
//    there now, so new fields arrive on a re-run.
const exposeAt = src.indexOf("    fight: {\n      cost: ATTACK_ENERGY,");
if (exposeAt < 0) {
  const at = src.indexOf("\n    reload: function () {");
  if (at < 0) throw new Error("__rift reload anchor missing");
  src = src.slice(0, at + 1) + exposeBlock + src.slice(at + 1);
} else {
  const end = src.indexOf("    },\n    reload: function () {", exposeAt);
  if (end < 0) throw new Error("__rift fight block end missing");
  src = src.slice(0, exposeAt) + exposeBlock + src.slice(end + "    },\n".length);
}

// 2b. weapon silhouettes for the loadout boxes
if (src.indexOf("window.__rift.icon =") < 0) {
  const at = src.indexOf(iconAnchor);
  if (at < 0) throw new Error("ICON_WEAPON anchor missing");
  src = src.slice(0, at) + iconExpose + src.slice(at + iconAnchor.length);
}

// 3. the screen itself
src = src.replace(/\n\/\* === Solo attack ===[\s\S]*$/, "\n");
src = src.replace(/\s*$/, "\n") + "\n" + screenBlock + lockBlock;

fs.writeFileSync(FILE, src);
console.log({
  bytes: src.length,
  previews: (src.match(/function fightPreview\(/g) || []).length,
  exposes: (src.match(/preview: function \(id\)/g) || []).length,
  screens: (src.match(/=== Solo attack ===/g) || []).length
});
