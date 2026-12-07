// Live playtest: open the game with no ?shot=, click to kick off, hold D to run,
// press Space to kick, and save a frame. Fails on any console error or network
// request, so the loop is proven to run, not just paint a staged scene.
import puppeteer from "/home/hatch/workspace/makefun/arcade-work/tools/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const POLICY = "/tmp/webgl-policy.txt";
const POLICY_SHA = createHash("sha256").update(readFileSync(POLICY)).digest("hex");
const BASE = "file:///home/hatch/workspace/makefun/satsuki-strikers-soccer/game/index.html";

const browser = await puppeteer.launch({
  executablePath: "/opt/meta-chromium/chrome",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    "--disable-web-security",
    "--allow-file-access-from-files",
    `--hatch-webgl-allowed-domains-file=${POLICY}`,
    `--hatch-webgl-allowed-domains-sha256=${POLICY_SHA}`,
  ],
});

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 480, deviceScaleFactor: 1 });
const errors = [];
const requests = [];
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("pageerror", (err) => errors.push(String(err)));
page.on("requestfailed", (req) => requests.push(`FAILED ${req.url()}`));
page.on("request", (req) => {
  if (/^https?:\/\//.test(req.url())) requests.push(`NETWORK ${req.url()}`);
});
await page.goto(BASE + "?seed=7", { waitUntil: "load", timeout: 30000 });
await new Promise((r) => setTimeout(r, 500));
// Click to kick off, then run right and kick.
await page.mouse.click(640, 240);
await new Promise((r) => setTimeout(r, 300));
await page.keyboard.down("d");
await new Promise((r) => setTimeout(r, 1500));
await page.keyboard.up("d");
await page.keyboard.press("Space");
await new Promise((r) => setTimeout(r, 1200));
const state = await page.evaluate(() => {
  const status = document.getElementById("status")?.textContent ?? "";
  return { status };
});
console.log("status line:", JSON.stringify(state.status));
await page.screenshot({ path: "/tmp/playtest-live.jpg", type: "jpeg", quality: 85 });
console.log(`consoleErrors=${errors.length} requests=${requests.length}`);
for (const e of errors) console.log(`  ERROR: ${e}`);
for (const r of requests) console.log(`  REQ: ${r}`);
await browser.close();
process.exit(errors.length === 0 && requests.length === 0 ? 0 : 1);
