import { describe, expect, it } from "vitest";
import { analyseLine } from "@/lib/engine/optimise";
import { makeLine } from "./helpers";

describe("routing the easy requests", () => {
  it("moves the assumed easy share to the smallest model that works", () => {
    const result = analyseLine(
      makeLine({
        provider: "openai",
        modelId: "openai/gpt-6.3-astra",
        taskType: "classification",
        qualityRequirement: "good_enough",
      }),
    );
    const routing = result.levers.find((lever) => lever.key === "routing");
    // 65% of classification traffic moves from Mistral Small 4 ($0.0006/req)
    // to Ministral 3 8B ($0.000375/req).
    expect(result.recommendedModelId).toBe("mistral/mistral-small-4");
    expect(routing?.monthlySavings).toBeCloseTo(0.65 * 100_000 * (0.0006 - 0.000375), 6);
  });

  it("explains why agentic traffic keeps the strong model", () => {
    const result = analyseLine(
      makeLine({
        provider: "openai",
        modelId: "openai/gpt-6.2-sol",
        taskType: "agentic",
        qualityRequirement: "good_enough",
      }),
    );
    const routing = result.levers.find((lever) => lever.key === "routing");
    expect(routing?.detail.toLowerCase()).toContain("agentic");
    expect(routing?.monthlySavings ?? 0).toBeGreaterThanOrEqual(0);
  });
});
