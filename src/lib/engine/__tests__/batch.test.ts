import { describe, expect, it } from "vitest";
import { analyseLine } from "@/lib/engine/optimise";
import { makeLine } from "./helpers";

describe("batch pricing", () => {
  it("discounts only the share of traffic that can wait", () => {
    const base = {
      provider: "mistral" as const,
      modelId: "mistral/ministral-3-8b",
      qualityRequirement: "cheapest" as const,
      taskType: "classification" as const,
    };
    const half = analyseLine(makeLine({ ...base, batchShare: 0.5 }));
    const none = analyseLine(makeLine({ ...base, batchShare: 0 }));
    const batchLever = half.levers.find((lever) => lever.key === "batch");
    // 100k requests at $0.000375 each = $37.50, half of it at 50% off.
    expect(batchLever?.monthlySavings).toBeCloseTo(0.5 * 37.5 * 0.5, 6);
    expect(none.levers.find((lever) => lever.key === "batch")?.monthlySavings).toBe(0);
  });

  it("follows the recommended model's batch policy, not the original's", () => {
    // Groq has no batch API, but nothing on Groq is cheap enough to survive the
    // swap: the recommendation is Ministral 3 8B, which does have a batch tier.
    const result = analyseLine(
      makeLine({
        provider: "groq",
        modelId: "groq/gpt-oss-20b",
        qualityRequirement: "cheapest",
        taskType: "classification",
        batchShare: 1,
      }),
    );
    expect(result.recommendedModelId).toBe("mistral/ministral-3-8b");
    expect(result.levers.find((lever) => lever.key === "batch")?.monthlySavings).toBeCloseTo(0.5 * 37.5, 6);
  });
});
