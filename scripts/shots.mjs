/* Captures the theme matrix: every skin, every page, both widths.
   Playwright is not a dependency of the project, so install it first:
     npm i -D playwright && npx playwright install chromium
   Then serve the build and run:
     npm start            (in another shell, serves the source on :3000)
     npm run shots        (or: node scripts/shots.mjs http://127.0.0.1:3000/)
   The pictures land in artifacts/shots/ and are not committed. */
import fs from "node:fs";
import path from "node:path";

const base = process.argv[2] || "http://127.0.0.1:3000/";
const outDir = path.resolve(import.meta.dirname, "..", "artifacts", "shots");
const skins = ["Sunset", "Neon", "Mint", "Arcade"];
const pages = [["home", "Home"], ["items", "Items"], ["market", "Marketplace"], ["bank", "Bank"], ["industry", "Industry"], ["armory", "Mercenary"]];
const widths = [390, 1280];

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (err) {
  console.error("Playwright is not installed. Run:");
  console.error("  npm i -D playwright && npx playwright install chromium");
  process.exit(2);
}

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 950 } });
const shots = [];

try {
  await page.goto(base, { waitUntil: "networkidle" });
  for (const skin of skins) {
    const pick = page.locator(".sb-theme button", { hasText: new RegExp("^" + skin + "$", "i") }).first();
    await pick.click();
    for (const width of widths) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 950 });
      for (const [name, label] of pages) {
        await page.locator(".sb-nav .nav-item", { hasText: new RegExp("^" + label + "$", "i") }).first().click();
        await page.waitForTimeout(700);
        const file = path.join(outDir, skin.toLowerCase() + "-" + name + "-" + width + ".png");
        await page.screenshot({ path: file });
        shots.push(file);
      }
    }
  }
} finally {
  await browser.close();
}

console.log("captured " + shots.length + " screenshots in artifacts/shots/");
for (const file of shots) console.log("  " + path.relative(process.cwd(), file));
