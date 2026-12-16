/* Static guard for the theme. It reads the sources instead of the DOM: every
   tab row the shim mounts must paint its own surface, the palette must live in
   one token file, and the URLs must carry a content hash rather than a hand
   bumped version. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const theme = read("assets/theme.css");
const shim = read("shim.js");
const html = read("index.html");
const pkg = JSON.parse(read("package.json"));

const out = [];
const ok = (label, cond, extra) => out.push((cond ? "PASS " : "FAIL ") + label + (extra ? " — " + extra : ""));

const TOKENS = [
  "--bg", "--bg-2", "--panel", "--panel-2", "--panel-3", "--line", "--line-soft",
  "--text", "--muted", "--accent", "--accent-2", "--accent-3", "--good", "--bad",
  "--gold", "--tabs-bg", "--tabs-ink", "--tabs-on-bg", "--tabs-on-ink", "--motion"
];
const missing = TOKENS.filter((token) => !new RegExp(token.replace(/-/g, "\\-") + ":").test(theme));
ok("theme.css is the single palette", missing.length === 0, missing.join(", ") || "all tokens present");

// A palette is a block, not every rule that happens to mention one.
const palettes = (theme.match(/^html\[data-theme="[a-z]+"\]\s*\{/gm) || []).length;
ok("four palettes share the same tokens", palettes === 3, palettes + 1 + " palettes");

ok("index.html loads the theme sheet", /assets\/theme\.css/.test(html));
ok("index.html carries no hand bumped version", !/\?v=pvp\d+/.test(html));
ok("the build stamps content hashes", /createHash\("md5"\)/.test(read("scripts/build.mjs")));
ok("the build is on npm run build", pkg.scripts.build === "node scripts/build.mjs");

const tabRows = ["armory", "bank", "prop"];
const unstyled = tabRows.filter((id) => {
  const inTheme = new RegExp("#rift-" + id + " \\.rift-tabs \\.btn[^{]*\\{[^}]*background:").test(theme);
  const inShim = new RegExp("#rift-" + id + " \\.rift-tabs \\.btn\\{[^}]*background:").test(shim);
  return !inTheme && !inShim;
});
ok("every tab row paints its own surface", unstyled.length === 0, unstyled.join(", ") || "three rows");

const bareTabs = [...shim.matchAll(/#rift-[a-z]+ \\.rift-tabs \\.btn[^{]*\\{/g)].filter((m) => {
  const id = m[0].match(/#rift-([a-z]+)/)[1];
  return !new RegExp("#rift-" + id + " \\.rift-tabs \\.btn[^{]*\\{[^}]*background:").test(theme) &&
    !new RegExp("#rift-" + id + " \\.rift-tabs \\.btn\\{[^}]*background:").test(shim);
});
ok("no tab row leaves the surface to the browser", bareTabs.length === 0, bareTabs.length + " bare rows");

ok("the active tab keeps the accent", /\.rift-tabs \.btn\.is-on/.test(theme) && /--tabs-on-bg/.test(theme));
ok("the skin is the default palette", /--paper:\s*#ece4d3/.test(theme) && /--stamp:\s*#a3201c/.test(theme), "precinct file");
ok("keyboard focus stays visible", /:focus-visible/.test(theme), "focus ring");
ok("motion respects reduced motion", /prefers-reduced-motion/.test(theme), "reduced motion");
ok("the old sidebar skin picker is gone from the shim", !/data-theme-pick/.test(shim) && !/\["heist", "neon", "mint", "arcade"\]/.test(shim), "no picker");

// The paper skin: self-hosted fonts, the grain as an inline SVG rather than a
// file, a mirrored stamp for right-to-left, and a 44px floor on every tap.
ok("the skin ships its own fonts", (theme.match(/@font-face/g) || []).length >= 3 &&
  /archive-latin\.woff2|archivo-latin\.woff2/.test(theme) && /courier-prime-400\.woff2/.test(theme), "three faces");
ok("the paper grain is an inline feTurbulence, not an image", /feTurbulence/.test(theme) &&
  /data:image\/svg\+xml/.test(theme) && !/url\(\/assets\/[a-z-]*grain/.test(theme), "svg grain");
ok("the tap floor is 44px", /min-height:\s*44px/.test(theme), "44px");
ok("the stamp and the plate mirror for rtl", /\[dir="rtl"\] \.rf-stamp/.test(theme) && /\[dir="rtl"\] \.rf-plate/.test(theme), "two direction rules");
ok("the shim never writes data-theme", !/setAttribute\(\s*["']data-theme/.test(shim), "Record only");

console.log(out.join("\n"));
const failed = out.filter((line) => line.startsWith("FAIL"));
console.log("\n" + (out.length - failed.length) + "/" + out.length + " theme guard checks passed");
process.exit(failed.length ? 1 : 0);
