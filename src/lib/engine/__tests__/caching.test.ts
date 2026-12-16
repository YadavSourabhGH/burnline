import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/catalog";
import { effectiveInputPrice, monthlyCost } from "@/lib/engine/cost";
import { analyseLine } from "@/lib/engine/optimise";
import { makeLine } from "./helpers";

describe("prompt caching", () => {
  it("blends the cache-read price with the write premium on misses", () => {
    // GPT-6.2 Sol: $2 input, $0.10 cache read, $2.50 write, 90% hit rate.
    // cached token = 0.9*0.10 + 0.1*2.50 = 0.34
    // effective = 0.4*2 + 0.6*0.34 = 1.004
    const { effectiveInputPerMTok, cachingApplied } = effectiveInputPrice(getModel("openai/gpt-6.2-sol"), 0.6);
    expect(cachingApplied).toBe(true);
    expect(effectiveInputPerMTok).toBeCloseTo(1.004, 10);
  });

  it("charges nothing extra for providers that cache implicitly", () => {
    // Gemini 4 Carbon caches implicitly: no write step, so a miss costs list price.
    const { effectiveInputPerMTok } = effectiveInputPrice(getModel("google/gemini-4-carbon"), 0.5);
    expect(effectiveInputPerMTok).toBeCloseTo(0.5 * 4 + 0.5 * 0.2, 10);
  });

  it("warns when the recommended model cannot cache the prefix", () => {
    const result = analyseLine(
      makeLine({
        provider: "openai",
        modelId: "openai/gpt-6.3-astra",
        qualityRequirement: "good_enough",
        cacheablePrefixShare: 0.5,
      }),
    );
    expect(result.recommendedModelId).toBe("mistral/mistral-small-4");
    expect(result.levers.find((lever) => lever.key === "caching")?.monthlySavings).toBe(0);
    expect(result.warnings.join(" ")).toContain("does not bill cached input");
  });

  it("reports no saving when the model has no cache price", () => {
    const model = getModel("groq/gpt-oss-120b");
    const line = makeLine({ provider: "groq", modelId: model.id, cacheablePrefixShare: 0.8 });
    expect(effectiveInputPrice(model, 0.8).cachingApplied).toBe(false);
    expect(monthlyCost(model, line, { applyCaching: true })).toBeCloseTo(monthlyCost(model, line), 10);
  });
});
