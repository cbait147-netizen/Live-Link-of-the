/* Builds dist/ and stamps each local asset with its own content hash.
   The version in the URL comes from the bytes, so nobody bumps a number. */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { buildSync } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const files = ["index.html", "shim.js", "group.js"];

function hash(file) {
  return createHash("md5").update(fs.readFileSync(file)).digest("hex").slice(0, 8);
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const name of files) {
  fs.copyFileSync(path.join(root, name), path.join(dist, name));
}
// The fighter's body lives in src/ (issue #21) and ships beside the shim.
fs.copyFileSync(path.join(root, "src", "figure.js"), path.join(dist, "figure.js"));
// Our own core, systems and UI, shipped beside the shim.
fs.cpSync(path.join(root, "rift"), path.join(dist, "rift"), { recursive: true });
fs.cpSync(path.join(root, "assets"), path.join(dist, "assets"), { recursive: true });
fs.cpSync(path.join(root, "data"), path.join(dist, "data"), { recursive: true });

let html = fs.readFileSync(path.join(dist, "index.html"), "utf8");

/* The shim is the largest file on first paint, so ship it minified. When
   esbuild cannot run, the source file ships as it is. */
try {
  buildSync({
    entryPoints: [path.join(root, "shim.js")],
    outfile: path.join(dist, "shim.min.js"),
    minify: true,
    target: ["es2020"],
    logLevel: "silent"
  });
  fs.rmSync(path.join(dist, "shim.js"), { force: true });
  html = html.replace('src="/shim.js"', 'src="/shim.min.js"');
} catch (err) {
  console.log("esbuild unavailable, shipping shim.js as it is");
}

const stamped = new Set();

html = html.replace(/\/(rift\/[^"']+\.js|shim(?:\.min)?\.js|group\.js|figure\.js|assets\/[^"']+)/g, (match, ref) => {
  const clean = ref.split("?")[0];
  const file = path.join(dist, clean);
  if (!fs.existsSync(file)) {
    return match;
  }
  stamped.add("/" + clean);
  return "/" + clean + "?v=" + hash(file);
});

if (!html.includes("assets/theme.css")) {
  console.error("index.html does not load assets/theme.css");
  process.exit(1);
}

fs.writeFileSync(path.join(dist, "index.html"), html);

console.log("dist rebuilt");
for (const ref of [...stamped].sort()) {
  console.log("  " + ref + "?v=" + hash(path.join(dist, ref)));
}
