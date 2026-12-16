/* Bundles the host worker and its imports into one file the manifest can name. */
import path from "node:path";
import { buildSync } from "esbuild";

const root = path.resolve(import.meta.dirname, "..");

buildSync({
  entryPoints: [path.join(root, "site-worker.mjs")],
  outfile: path.join(root, "worker.mjs"),
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: ["es2022"],
  conditions: ["worker", "browser"],
  logLevel: "info",
});
