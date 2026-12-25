// Saves docs/screenshots. Start the backend (port 5000) and frontend (port 5173) first, as in the README.
// Usage: node e2e/screenshots.js [folder] [--dark]
const { chromium } = require("playwright");
const { mkdirSync } = require("node:fs");
const path = require("node:path");

const folder = path.resolve(process.argv.slice(2).find((value) => !value.startsWith("--")) ?? "docs/screenshots");
const colorScheme = process.argv.includes("--dark") ? "dark" : "light";
const pages = [
  ["home", null],
  ["results", "laptop under 70000 for coding"],
  ["close-match", "1.5 ton split AC under 32000"],
  ["declined", "write me a poem"],
  ["not-covered", "guitar for beginners"],
  ["low-budget", "laptop under 5000"],
  ["cannot-check", "mummy ke liye 5000 ke andar mixer grinder"]
];

(async () => {
  mkdirSync(folder, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all([375, 768, 1280].map(async (width) => {
    const page = await (await browser.newContext({ viewport: { width, height: width === 375 ? 812 : 800 }, colorScheme, reducedMotion: "reduce" })).newPage();
    for (const [name, query] of pages) {
      await page.goto("http://localhost:5173");
      if (query) {
        await page.getByLabel("What are you shopping for?").fill(query);
        await page.getByRole("button", { name: "Find my options" }).click();
        await page.getByText("How your request was read").waitFor({ timeout: 60000 });
      }
      await page.waitForTimeout(700);
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      if (!fits) console.log(`${name} at ${width}px scrolls sideways`);
      await page.screenshot({ path: path.join(folder, `${name}-${width}.png`), fullPage: true });
      if (name === "results" || name === "home") await page.screenshot({ path: path.join(folder, `${name}-${width}-screen.png`) });
    }
  }));
  await browser.close();
})();
