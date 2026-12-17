import { chromium } from "playwright";
const base = "http://localhost:3000";
const workload = [
  { id: "line-1", label: "Support chatbot", provider: "anthropic", modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 400000, avgInputTokens: 1800, avgOutputTokens: 250, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.6, batchShare: 0.33 },
];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
await page.goto(`${base}/build`, { waitUntil: "networkidle" });
await page.evaluate((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), workload);
await page.goto(`${base}/report`, { waitUntil: "networkidle" });
await page.click('button:has-text("Save and get a link")');
await page.waitForSelector("#share-url", { timeout: 15000 });
const url = await page.locator("#share-url").inputValue();
await page.fill("#lead-email", "yadav.sourabh9012@gmail.com");
await page.fill("#lead-company", "Burnline verification");
await page.fill("#lead-role", "Engineering lead");
await page.click('button:has-text("Email me the report")');
await page.waitForFunction(() => /Sent|Saved|did not|Could not/.test(document.body.textContent ?? ""), { timeout: 20000 }).catch(() => {});
const status = (await page.locator('form p[role="status"]').textContent())?.trim();
console.log(JSON.stringify({ url, status }));
await browser.close();
