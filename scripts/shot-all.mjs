import { chromium } from "playwright";

// Regenerates every screenshot in docs/screenshots from the deployed site, so
// the README cannot show a build that no longer exists. Run from the repo root:
//   node scripts/shot-all.mjs
const BASE = process.env.BASE_URL ?? "https://burnline-teal.vercel.app";
const OUT = "docs/screenshots";

const twoLines = [
  {
    id: "line-1",
    label: "Support chatbot",
    provider: "anthropic",
    modelId: "anthropic/claude-sonnet-5.5",
    requestsPerMonth: 400000,
    avgInputTokens: 1800,
    avgOutputTokens: 250,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cacheablePrefixShare: 0.6,
    batchShare: 0.33,
  },
  {
    id: "line-2",
    label: "Invoice extraction",
    provider: "openai",
    modelId: "openai/gpt-6.3-astra",
    requestsPerMonth: 60000,
    avgInputTokens: 3200,
    avgOutputTokens: 400,
    taskType: "classification",
    qualityRequirement: "good_enough",
    cacheablePrefixShare: 0.1,
    batchShare: 1,
  },
];

// Already on the cheapest model that clears the bar, with nothing cacheable and
// nothing batchable: the honest "there is nothing to save" case.
const lean = [
  {
    id: "line-1",
    label: "Ticket triage",
    provider: "openai",
    modelId: "openai/gpt-6-luna",
    requestsPerMonth: 120000,
    avgInputTokens: 600,
    avgOutputTokens: 80,
    taskType: "classification",
    qualityRequirement: "cheapest",
    cacheablePrefixShare: 0,
    batchShare: 0,
  },
];

const browser = await chromium.launch();
const errors = [];

async function shot({ width, height, mobile = false, path, out, workload = null, wait = 700 }) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${out}: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`${out}: ${m.text()}`);
  });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  if (workload) {
    await page.evaluate((w) => localStorage.setItem("burnline:workload:v1", JSON.stringify(w)), workload);
    await page.goto(BASE + "/report", { waitUntil: "networkidle" });
  }
  await page.waitForTimeout(wait);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  await page.screenshot({ path: `${OUT}/${out}`, fullPage: true });
  console.log(`${out.padEnd(28)} overflow ${overflow}px`);
  await ctx.close();
}

await shot({ width: 1280, height: 900, path: "/", out: "00-home.png" });
await shot({ width: 1280, height: 900, path: "/build", out: "01-workload-form.png" });
await shot({ width: 1280, height: 900, path: "/build", out: "02-report-desktop.png", workload: twoLines });
await shot({ width: 390, height: 844, mobile: true, path: "/build", out: "03-report-mobile.png", workload: twoLines });
await shot({ width: 390, height: 844, mobile: true, path: "/build", out: "04-form-mobile.png" });
await shot({ width: 1280, height: 900, path: "/build", out: "05-already-efficient.png", workload: lean });

await browser.close();
if (errors.length) {
  console.error("console errors:", errors);
  process.exitCode = 1;
} else {
  console.log("no console errors");
}
