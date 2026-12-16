import { chromium } from "playwright";
const workload = [
  { id: "line-1", label: "Support chatbot", provider: "anthropic", modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 400000, avgInputTokens: 1800, avgOutputTokens: 250, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.6, batchShare: 0.33 },
];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto("http://localhost:3000/build", { waitUntil: "networkidle" });
await page.evaluate((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), workload);
await page.goto("http://localhost:3000/report", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
await page.screenshot({ path: "/downloads/burnline-report-mobile.png", fullPage: true });
console.log("horizontal overflow px:", overflow);
await browser.close();
