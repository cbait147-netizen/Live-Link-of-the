/* Loads the page's scripts into a jsdom window in head order: figure.js, shim.js
   and then every rift module up to group.js. A test window therefore sees the
   same set the browser sees, which phase B needs because shim reads RC. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");

function scripts() {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const out = [];
  const re = /<script src="([^"]+)"><\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    const src = m[1];
    if (src === "/group.js") break;
    out.push(src.replace(/^\//, ""));
  }
  return out;
}

module.exports = function load(w) {
  for (const file of scripts()) {
    // figure.js is copied into dist by the build; its source is in src.
    let at = path.join(root, file);
    if (file === "figure.js" && !fs.existsSync(at)) at = path.join(root, "src", "figure.js");
    w.eval(fs.readFileSync(at, "utf8"));
  }
};
module.exports.scripts = scripts;
