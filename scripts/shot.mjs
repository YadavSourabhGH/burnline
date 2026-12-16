import { chromium } from "playwright";
const workload = [
  { id: "line-1", label: "Support chatbot", provider: "anthropic", modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 400000, avgInputTokens: 1800, avgOutputTokens: 250, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.6, batchShare: 0.33 },
  { id: "line-2", label: "Invoice extraction", provider: "openai", modelId: "openai/gpt-6.3-astra",
    requestsPerMonth: 60000, avgInputTokens: 3200, avgOutputTokens: 400, taskType: "classification",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.1, batchShare: 1 },
];
const browser = await chromium.launch();
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto("http://localhost:3000/build", { waitUntil: "networkidle" });
await page.screenshot({ path: "/downloads/burnline-build.png", fullPage: true });
await page.evaluate((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), workload);
await page.goto("http://localhost:3000/report", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.screenshot({ path: "/downloads/burnline-report.png", fullPage: true });
const stats = await page.locator("p.text-4xl").allTextContents();
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
const mp = await m.newPage();
await mp.goto("http://localhost:3000/build", { waitUntil: "networkidle" });
await mp.screenshot({ path: "/downloads/burnline-build-mobile.png", fullPage: true });
await mp.evaluate((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), workload);
await mp.goto("http://localhost:3000/report", { waitUntil: "networkidle" });
await mp.waitForTimeout(400);
await mp.screenshot({ path: "/downloads/burnline-report-mobile.png", fullPage: true });
console.log(JSON.stringify({ stats, errors }, null, 1));
await browser.close();
