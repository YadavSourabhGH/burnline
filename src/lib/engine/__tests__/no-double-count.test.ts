import { describe, expect, it } from "vitest";
import { getModel } from "@/lib/pricing/catalog";
import { monthlyCost } from "@/lib/engine/cost";
import { analyseLine, analyseWorkload } from "@/lib/engine/optimise";
import { makeLine } from "./helpers";

describe("levers are not double counted", () => {
  it("adds up to exactly the headline saving", () => {
    const report = analyseWorkload({
      lines: [
        makeLine({ id: "a", provider: "openai", modelId: "openai/gpt-6.3-astra", cacheablePrefixShare: 0.6, batchShare: 0.4 }),
        makeLine({ id: "b", provider: "anthropic", modelId: "anthropic/claude-opus-5.5", taskType: "rag_qa", cacheablePrefixShare: 0.5 }),
      ],
    });
    const summed = report.leverTotals.reduce((sum, lever) => sum + lever.monthlySavings, 0);
    expect(summed).toBeCloseTo(report.totals.monthlySavings, 9);
    expect(report.totals.optimisedMonthlyCost).toBeCloseTo(
      report.totals.currentMonthlyCost - report.totals.monthlySavings,
      9,
    );
  });

  it("prices caching on the recommended model, not the model being replaced", () => {
    const line = makeLine({
      provider: "openai",
      modelId: "openai/gpt-6.3-astra",
      qualityRequirement: "frontier",
      cacheablePrefixShare: 0.6,
    });
    const result = analyseLine(line);
    const recommended = getModel(result.recommendedModelId);
    const onRecommended =
      monthlyCost(recommended, line) - monthlyCost(recommended, line, { applyCaching: true });
    const onOriginal =
      monthlyCost(getModel("openai/gpt-6.3-astra"), line) -
      monthlyCost(getModel("openai/gpt-6.3-astra"), line, { applyCaching: true });

    const caching = result.levers.find((lever) => lever.key === "caching")?.monthlySavings ?? 0;
    expect(result.recommendedModelId).toBe("google/gemini-4-carbon");
    expect(caching).toBeCloseTo(onRecommended, 9);
    expect(caching).toBeLessThan(onOriginal);
  });

  it("never lets one request be both batched and routed", () => {
    const result = analyseLine(
      makeLine({
        provider: "openai",
        modelId: "openai/gpt-6.3-astra",
        taskType: "classification",
        qualityRequirement: "good_enough",
        batchShare: 1,
      }),
    );
    expect(result.levers.find((lever) => lever.key === "routing")?.monthlySavings).toBe(0);
    expect(result.levers.find((lever) => lever.key === "batch")?.monthlySavings ?? 0).toBeGreaterThan(0);
  });
});
