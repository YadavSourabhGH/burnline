import { chromium } from "playwright";
const base = "http://localhost:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
const workload = [
  { id: "line-1", label: "Support chatbot", provider: "anthropic", modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 400000, avgInputTokens: 1800, avgOutputTokens: 250, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.6, batchShare: 0.33 },
];
await page.goto(`${base}/build`, { waitUntil: "networkidle" });
await page.evaluate((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), workload);
await page.goto(`${base}/report`, { waitUntil: "networkidle" });
await page.click('button:has-text("Save and get a link")');
await page.waitForSelector("#share-url", { timeout: 15000 });
const url = await page.locator("#share-url").inputValue();
await page.screenshot({ path: "/downloads/burnline-save-share.png", fullPage: true });
const share = await ctx.newPage();
await share.goto(url, { waitUntil: "networkidle" });
await share.screenshot({ path: "/downloads/burnline-share-page.png", fullPage: true });
const og = await ctx.request.get(`${url}/opengraph-image`);
const buf = await og.body();
const fs = await import("node:fs");
fs.writeFileSync("/downloads/burnline-og.png", buf);
console.log(JSON.stringify({ url, ogStatus: og.status(), ogBytes: buf.length }));
await browser.close();
