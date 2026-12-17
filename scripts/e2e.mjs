import { chromium } from "playwright";

const base = "http://localhost:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message.slice(0, 200)));

const out = {};

await page.goto(`${base}/build`, { waitUntil: "networkidle" });
await page.fill("#intake-text", "We run about 400k support chats a month on Claude Sonnet 5.5. Prompts are around 1800 tokens because the policy document is pasted at the top, and answers are about 250. A third of the traffic is overnight tickets nobody reads until morning.");
await page.click('button:has-text("Read this")');
try {
  await page.waitForFunction(
    () => /Read it|rate limit|allowance|error|too long|could not/i.test(document.querySelector('[role="status"]')?.textContent ?? ""),
    { timeout: 60000 },
  );
} catch { /* report whatever the status says */ }
out.intakeStatus = (await page.locator('[role="status"]').first().textContent())?.trim();
out.guessedChips = await page.locator('span:has-text("guessed")').count();
out.modelValue = await page.locator("select").nth(1).inputValue().catch(() => null);

await page.click('button:has-text("Show me the savings")');
await page.waitForURL("**/report");
await page.waitForTimeout(600);
out.headline = await page.locator("p.tabular").first().textContent();

await page.click('button:has-text("Save and get a link")');
await page.waitForSelector("#share-url", { timeout: 15000 });
const shareUrl = await page.locator("#share-url").inputValue();
out.shareUrl = shareUrl;

const share = await ctx.newPage();
const shareResponse = await share.goto(shareUrl, { waitUntil: "networkidle" });
out.shareStatus = shareResponse?.status();
out.shareHeading = (await share.locator("h1").textContent())?.trim();
const og = await ctx.request.get(`${shareUrl}/opengraph-image`);
out.ogStatus = og.status();
out.ogType = og.headers()["content-type"];

await page.fill("#lead-email", "yadav.saurabh9012@gmail.com");
await page.fill("#lead-company", "Burnline test");
await page.click('button:has-text("Email me the report")');
await page.waitForFunction(
  () => /Sent|Saved|did not|Could not/.test(document.body.textContent ?? ""),
  { timeout: 20000 },
).catch(() => {});
out.leadStatus = (await page.locator('form p[role="status"]').textContent())?.trim();
out.errors = errors;
console.log(JSON.stringify(out, null, 1));
await browser.close();
