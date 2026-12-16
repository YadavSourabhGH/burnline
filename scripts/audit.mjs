import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const axeSource = fs.readFileSync(
  path.join(process.cwd(), "node_modules", "axe-core", "axe.min.js"),
  "utf8",
);

const bigWin = [
  { id: "line-1", label: "Support chatbot", provider: "anthropic", modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 400000, avgInputTokens: 1800, avgOutputTokens: 250, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.6, batchShare: 0.33 },
  { id: "line-2", label: "Invoice extraction", provider: "openai", modelId: "openai/gpt-6.3-astra",
    requestsPerMonth: 60000, avgInputTokens: 3200, avgOutputTokens: 400, taskType: "classification",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0.1, batchShare: 1 },
];
// Already lean: cheapest model in its class, no cacheable prefix, no batch, tiny volume.
const lean = [
  { id: "line-1", label: "Tagging", provider: "mistral", modelId: "mistral/ministral-3-8b",
    requestsPerMonth: 20000, avgInputTokens: 400, avgOutputTokens: 20, taskType: "classification",
    qualityRequirement: "cheapest", cacheablePrefixShare: 0, batchShare: 0 },
];

const browser = await chromium.launch();
const out = {};

async function audit(name, { viewport, seed, path: url, zoom = 1, mobile = false, screenshot }) {
  const ctx = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  if (seed) {
    await page.addInitScript((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), seed);
  }
  await page.goto(`http://localhost:3000${url}`, { waitUntil: "networkidle" });
  if (zoom !== 1) {
    await page.evaluate((z) => { document.documentElement.style.fontSize = `${z * 100}%`; }, zoom);
    await page.waitForTimeout(200);
  }
  const metrics = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1: document.querySelectorAll("h1").length,
    tinyText: [...document.querySelectorAll("p,span,li,td,th,a,button")]
      .filter((el) => {
        const style = getComputedStyle(el);
        const size = parseFloat(style.fontSize);
        return el.textContent?.trim() && size < 12;
      })
      .length,
    smallTargets: [...document.querySelectorAll("a,button,input,select")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.height < 24 || r.width < 24);
      })
      .map((el) => `${el.tagName.toLowerCase()}:${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 24)}`),
  }));
  await page.addScriptTag({ content: axeSource });
  const axe = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    }));
  });
  if (screenshot) await page.screenshot({ path: `/downloads/${screenshot}.png`, fullPage: true });
  out[name] = { metrics, axe };
  await ctx.close();
}

await audit("home-desktop", { viewport: { width: 1280, height: 900 }, path: "/", screenshot: "audit-home" });
await audit("form-desktop", { viewport: { width: 1280, height: 900 }, path: "/build", screenshot: "audit-form" });
await audit("form-375", { viewport: { width: 375, height: 812 }, path: "/build", mobile: true, screenshot: "audit-form-375" });
await audit("report-desktop", { viewport: { width: 1280, height: 900 }, seed: bigWin, path: "/report", screenshot: "audit-report" });
await audit("report-375", { viewport: { width: 375, height: 812 }, seed: bigWin, path: "/report", mobile: true, screenshot: "audit-report-375" });
await audit("report-zoom200", { viewport: { width: 1280, height: 900 }, seed: bigWin, path: "/report", zoom: 2 });
await audit("report-lean", { viewport: { width: 1280, height: 900 }, seed: lean, path: "/report", screenshot: "audit-report-lean" });
await audit("report-empty", { viewport: { width: 1280, height: 900 }, path: "/report", screenshot: "audit-report-empty" });

console.log(JSON.stringify(out, null, 1));
await browser.close();
