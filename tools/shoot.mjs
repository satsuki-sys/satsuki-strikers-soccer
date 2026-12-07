// Screenshot driver for Satsuki Strikers: loads each ?shot= scene in headless
// Chromium via file://, waits for window.__shotReady, and saves a 1280x480 JPEG.
// Reports console errors and any network requests (the game must make none).
import puppeteer from "/home/hatch/workspace/makefun/arcade-work/tools/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const POLICY = "/tmp/webgl-policy.txt";
const POLICY_SHA = createHash("sha256").update(readFileSync(POLICY)).digest("hex");

const SHOTS = [
  { name: "1-kickoff.jpg", query: "?shot=kickoff&seed=42" },
  { name: "2-goal.jpg", query: "?shot=goal&seed=42" },
  { name: "3-fulltime.jpg", query: "?shot=fulltime&seed=42" },
];

const OUT = "/home/hatch/workspace/makefun/satsuki-strikers-soccer/screenshots/";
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

let failures = 0;
for (const shot of SHOTS) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 480, deviceScaleFactor: 1 });
  const errors = [];
  const requests = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("requestfailed", (req) => requests.push(`FAILED ${req.url()} ${req.failure()?.errorText}`));
  page.on("request", (req) => {
    if (/^https?:\/\//.test(req.url())) requests.push(`NETWORK ${req.url()}`);
  });
  await page.goto(BASE + shot.query, { waitUntil: "load", timeout: 30000 });
  await page.waitForFunction("window.__shotReady === true", { timeout: 15000 });
  const path = `${OUT}${shot.name}`;
  await page.screenshot({ path, type: "jpeg", quality: 85 });
  console.log(`${shot.name}: consoleErrors=${errors.length} requests=${requests.length}`);
  for (const e of errors) console.log(`  ERROR: ${e}`);
  for (const r of requests) console.log(`  REQ: ${r}`);
  if (errors.length > 0 || requests.length > 0) failures += 1;
  await page.close();
}
await browser.close();
console.log(failures === 0 ? "ALL SHOTS CLEAN" : `FAILURES: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
