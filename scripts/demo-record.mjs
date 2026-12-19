import { chromium } from "playwright";
import { mkdirSync, readdirSync, renameSync } from "node:fs";

// Records the real deployed flow, end to end, with no narration and no edits.
// Run from the repo root: node scripts/demo-record.mjs
// Output: docs/demo-silent.webm, then convert to docs/demo.mp4 with ffmpeg.
const BASE = process.env.BASE_URL ?? "https://burnline-teal.vercel.app";
const RAW_DIR = "/tmp/demo-raw";
mkdirSync(RAW_DIR, { recursive: true });

const DESCRIPTION =
  "We run a support chatbot on Claude Sonnet 5.5, about 400k messages a month. " +
  "Each prompt is about 1800 tokens because we paste our policy doc at the top, and the answers " +
  "are around 250 tokens. Quality is fine. Maybe a third of the traffic is overnight tickets " +
  "nobody reads until morning.";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: RAW_DIR, size: { width: 1280, height: 800 } },
});
const page = await ctx.newPage();
page.on("console", (m) => {
  if (m.type() === "error") console.log("console error:", m.text());
});

const started = Date.now();
const mark = (label) => console.log(`${((Date.now() - started) / 1000).toFixed(1)}s ${label}`);

await page.goto(BASE + "/", { waitUntil: "networkidle" });
mark("landing");
await wait(4000);

await page.getByRole("link", { name: "Describe it in plain English" }).click();
await page.waitForURL("**/build**");
mark("build page");
await wait(2500);

await page.locator("#intake-text").click();
await page.locator("#intake-text").type(DESCRIPTION, { delay: 8 });
mark("typed");
await wait(1200);

await page.getByRole("button", { name: "Read this" }).click();
mark("asked for extraction");
await page.waitForFunction(
  () => document.body.innerText.includes("Read it. Check the fields marked as guessed"),
  null,
  { timeout: 55000 },
);
mark("extraction returned");
await wait(4500);

// Show the review step: the lines with the fields the model guessed, marked.
await page.mouse.wheel(0, 520);
await wait(4000);
await page.mouse.wheel(0, 420);
await wait(4000);

await page.getByRole("button", { name: "Show me the savings" }).click();
await page.waitForURL("**/report**");
mark("report");
await wait(4500);

for (const dy of [700, 700, 900]) {
  await page.mouse.wheel(0, dy);
  await wait(3200);
}

await page.getByRole("button", { name: "Save and get a link" }).click();
mark("asked for link");
await page.waitForFunction(
  () => {
    const input = document.querySelector('input[readonly], input[value*="/r/"]');
    return Boolean(input && input.value.includes("/r/"));
  },
  null,
  { timeout: 30000 },
);
const shareUrl = await page.evaluate(() => {
  const input = document.querySelector('input[readonly], input[value*="/r/"]');
  return input ? input.value : "";
});
mark("share link: " + shareUrl);
await wait(5000);

if (shareUrl) {
  await page.goto(shareUrl, { waitUntil: "networkidle" });
  mark("share page");
  await wait(6000);
  await page.mouse.wheel(0, 600);
  await wait(3000);
}

await ctx.close();
await browser.close();

const files = readdirSync(RAW_DIR).filter((f) => f.endsWith(".webm"));
const latest = files
  .map((f) => ({ f, t: Number(f.match(/\d+/)?.[0] ?? 0) }))
  .sort((a, b) => b.t - a.t)[0];
if (!latest) throw new Error("no recording produced");
renameSync(`${RAW_DIR}/${latest.f}`, "docs/demo-silent.webm");
console.log("saved docs/demo-silent.webm", "share:", shareUrl);
